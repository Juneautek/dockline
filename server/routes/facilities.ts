import crypto from 'node:crypto';
import { Router } from 'express';
import type { DB } from '../db';
import { nowIso } from '../db';
import { isAdmin, me, requireUser, requireVerified } from '../auth';
import { badRequest, byUser, forbidden, notFound, oneOf, rateLimit, route, str } from '../http';
import { logAdmin, notSuspended } from '../accounts';
import { notifyUser } from '../notify';
import { builtInItems, communityKey, FACILITY_KIND_IDS, FACILITY_KINDS, findHarbor, hasLink, MAX_PENDING_PER_USER, staticKey } from '../facilities';
import { harbors } from '../../src/data';

export function facilityRoutes(db: DB): Router {
  const r = Router();
  const harborOr404 = (id: string) => { const h = findHarbor(id); if (!h) throw notFound('That harbor was not found.'); return h; };
  const adminOnly = (u: any) => { if (!isAdmin(u)) throw forbidden('Admins only.'); };

  // Everything one harbor shows: approved community entries, how often each item was confirmed and when, and the
  // signed-in person's own entries (including ones still waiting for review).
  r.get('/harbors/:id/facilities', route((req, res) => {
    const harbor = harborOr404(req.params.id);
    const entries = db.prepare(
      `SELECT id, kind, detail, place, created_at FROM harbor_facility_entries e
       WHERE e.harbor_id = ? AND e.status = 'approved' AND (e.user_id IS NULL OR ${notSuspended('e.user_id')}) ORDER BY e.created_at`
    ).all(harbor.id) as any[];
    const conf = db.prepare(
      `SELECT key, COUNT(*) AS n, MAX(confirmed_at) AS last FROM harbor_facility_confirmations c
       WHERE c.harbor_id = ? AND ${notSuspended('c.user_id')} GROUP BY key`
    ).all(harbor.id) as any[];
    const user = res.locals.user;
    const mine = user
      ? (db.prepare(`SELECT id, kind, detail, place, status, created_at FROM harbor_facility_entries WHERE harbor_id = ? AND user_id = ? AND status != 'approved' ORDER BY created_at DESC`).all(harbor.id, user.id) as any[])
          .map((e) => ({ id: e.id, kind: e.kind, detail: e.detail, place: e.place, status: e.status, createdAt: e.created_at }))
      : [];
    const myConfirmed = user ? (db.prepare('SELECT key FROM harbor_facility_confirmations WHERE harbor_id = ? AND user_id = ?').all(harbor.id, user.id) as any[]).map((c) => c.key) : [];
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({
      kinds: FACILITY_KINDS,
      entries: entries.map((e) => ({ id: e.id, kind: e.kind, detail: e.detail, place: e.place, createdAt: e.created_at })),
      confirmations: Object.fromEntries(conf.map((c) => [c.key, { count: c.n, last: c.last }])),
      mine, myConfirmed,
    });
  }));

  // Which service kinds each harbor has from the community, for the Map's service filter.
  r.get('/facilities/summary', route((_req, res) => {
    const rows = db.prepare(
      `SELECT DISTINCT harbor_id, kind FROM harbor_facility_entries e WHERE e.status = 'approved' AND (e.user_id IS NULL OR ${notSuspended('e.user_id')})`
    ).all() as any[];
    const out: Record<string, string[]> = {};
    for (const x of rows) (out[x.harbor_id] ??= []).push(x.kind);
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ harbors: out });
  }));

  // Add a service. It waits for an admin unless an admin added it. The same thing already listed is confirmed instead.
  r.post('/harbors/:id/facilities', requireUser, requireVerified, rateLimit(20, 86400_000, byUser), route((req, res) => {
    const u = me(res);
    const harbor = harborOr404(req.params.id);
    const kind = oneOf(req.body?.kind, 'Service', FACILITY_KIND_IDS);
    const detail = str(req.body?.detail, 'Details', { min: 3, max: 140 });
    if (hasLink(detail)) throw badRequest('Describe it in words. Links are not allowed here.');
    // Optional: who or where it is, as you would type it into Google Maps. Only used to find the place; never a link.
    const place = req.body?.place == null || String(req.body.place).trim() === '' ? null : str(req.body.place, 'Place name', { min: 2, max: 80 });
    if (place && hasLink(place)) throw badRequest('Give the name of the place in words. Links are not allowed here.');
    const same = (text: string) => text.trim().toLowerCase() === detail.toLowerCase();
    const builtIn = builtInItems(harbor, kind).find(same);
    const existing = db.prepare(`SELECT id, detail FROM harbor_facility_entries WHERE harbor_id = ? AND kind = ? AND status IN ('approved','pending')`).all(harbor.id, kind) as any[];
    const dup = existing.find((e) => same(e.detail));
    if (builtIn || dup) {
      // Already known: count it as this person's confirmation (a pending duplicate is not public yet, so it is just kept).
      const key = builtIn ? staticKey(kind, builtIn) : communityKey(dup.id);
      if (builtIn || db.prepare(`SELECT 1 FROM harbor_facility_entries WHERE id = ? AND status = 'approved'`).get(dup.id)) {
        db.prepare(`INSERT INTO harbor_facility_confirmations (user_id, harbor_id, key, confirmed_at) VALUES (?, ?, ?, ?)
                    ON CONFLICT(user_id, harbor_id, key) DO UPDATE SET confirmed_at = excluded.confirmed_at`).run(u.id, harbor.id, key, nowIso());
      }
      res.json({ alreadyListed: true });
      return;
    }
    if (!isAdmin(u) && (db.prepare(`SELECT COUNT(*) c FROM harbor_facility_entries WHERE user_id = ? AND status = 'pending'`).get(u.id) as { c: number }).c >= MAX_PENDING_PER_USER) {
      throw badRequest(`You have ${MAX_PENDING_PER_USER} notes waiting for review. Please wait for an admin to look at them.`);
    }
    const id = crypto.randomUUID();
    const status = isAdmin(u) ? 'approved' : 'pending';
    db.prepare('INSERT INTO harbor_facility_entries (id, harbor_id, kind, detail, place, user_id, status, created_at, reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, harbor.id, kind, detail, place, u.id, status, nowIso(), status === 'approved' ? nowIso() : null);
    res.status(201).json({ entry: { id, kind, detail, place, status, createdAt: nowIso() } });
  }));

  // "I saw this is still there." One per person per item; doing it again moves the date forward.
  r.post('/harbors/:id/facilities/confirm', requireUser, requireVerified, rateLimit(60, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const harbor = harborOr404(req.params.id);
    const key = str(req.body?.key, 'Item', { max: 300 });
    let valid = false;
    if (key.startsWith('c:')) {
      valid = !!db.prepare(`SELECT 1 FROM harbor_facility_entries WHERE id = ? AND harbor_id = ? AND status = 'approved'`).get(key.slice(2), harbor.id);
    } else {
      const m = /^s:([A-Za-z]+):([\s\S]+)$/.exec(key);
      valid = !!m && FACILITY_KIND_IDS.includes(m[1] as any) && builtInItems(harbor, m[1]).includes(m[2]);
    }
    if (!valid) throw notFound('That item is not listed for this harbor.');
    const now = nowIso();
    db.prepare(`INSERT INTO harbor_facility_confirmations (user_id, harbor_id, key, confirmed_at) VALUES (?, ?, ?, ?)
                ON CONFLICT(user_id, harbor_id, key) DO UPDATE SET confirmed_at = excluded.confirmed_at`).run(u.id, harbor.id, key, now);
    const c = db.prepare(`SELECT COUNT(*) AS n, MAX(confirmed_at) AS last FROM harbor_facility_confirmations c WHERE c.harbor_id = ? AND c.key = ? AND ${notSuspended('c.user_id')}`).get(harbor.id, key) as any;
    res.json({ key, count: c.n, last: c.last });
  }));

  // The author can withdraw their own note; an admin can remove any.
  r.delete('/facilities/:entryId', requireUser, route((req, res) => {
    const u = me(res);
    const e = db.prepare('SELECT * FROM harbor_facility_entries WHERE id = ?').get(req.params.entryId) as any;
    if (!e) throw notFound('That note no longer exists.');
    if (e.user_id !== u.id && !isAdmin(u)) throw forbidden();
    db.transaction(() => {
      db.prepare('DELETE FROM harbor_facility_confirmations WHERE key = ?').run(communityKey(e.id));
      db.prepare('DELETE FROM harbor_facility_entries WHERE id = ?').run(e.id);
      if (e.user_id !== u.id) logAdmin(db, u, 'remove_harbor_note', e.id, `${findHarbor(e.harbor_id)?.name ?? e.harbor_id}: ${e.detail}`);
    })();
    res.json({ ok: true });
  }));

  // ---------------------------------------------------------------- admin review
  r.get('/admin/facilities', requireUser, route((req, res) => {
    adminOnly(me(res));
    const status = oneOf(req.query.status ?? 'pending', 'Status', ['pending', 'approved'] as const);
    const rows = db.prepare(
      `SELECT e.*, u.name AS author_name FROM harbor_facility_entries e LEFT JOIN users u ON u.id = e.user_id
       WHERE e.status = ? ORDER BY e.created_at DESC LIMIT 200`
    ).all(status) as any[];
    const pendingCount = (db.prepare(`SELECT COUNT(*) c FROM harbor_facility_entries WHERE status = 'pending'`).get() as { c: number }).c;
    res.json({
      pendingCount,
      entries: rows.map((e) => ({
        id: e.id, harborId: e.harbor_id, harbor: harbors.find((h) => h.id === e.harbor_id)?.name ?? e.harbor_id, state: harbors.find((h) => h.id === e.harbor_id)?.state ?? '',
        kind: e.kind, detail: e.detail, place: e.place, status: e.status, author: e.author_name ?? '(deleted account)', createdAt: e.created_at,
      })),
    });
  }));

  r.post('/admin/facilities/:id/review', requireUser, route((req, res) => {
    const u = me(res);
    adminOnly(u);
    if (typeof req.body?.approve !== 'boolean') throw badRequest('Say whether to approve or reject.');
    const e = db.prepare('SELECT * FROM harbor_facility_entries WHERE id = ?').get(req.params.id) as any;
    if (!e) throw notFound('That note no longer exists.');
    if (e.status !== 'pending') throw badRequest('That note was already reviewed.', 'not_pending');
    const approve: boolean = req.body.approve;
    const harbor = findHarbor(e.harbor_id);
    if (approve) db.prepare(`UPDATE harbor_facility_entries SET status = 'approved', reviewed_at = ? WHERE id = ?`).run(nowIso(), e.id);
    else db.prepare('DELETE FROM harbor_facility_entries WHERE id = ?').run(e.id);
    logAdmin(db, u, approve ? 'approve_harbor_note' : 'reject_harbor_note', e.id, `${harbor?.name ?? e.harbor_id}: ${e.detail}`);
    if (e.user_id) {
      notifyUser(req.app, db, e.user_id, approve ? 'Your harbor note was added' : 'Your harbor note was not added',
        approve
          ? `Thanks. Your note about ${harbor?.name ?? 'the harbor'} ("${e.detail}") is now shown on its Services card.`
          : `An administrator did not add your note about ${harbor?.name ?? 'the harbor'} ("${e.detail}"). It may have been unclear or already covered. You are welcome to try again.`,
        `/map?harbor=${e.harbor_id}`);
    }
    res.json({ ok: true, status: approve ? 'approved' : 'rejected' });
  }));

  return r;
}
