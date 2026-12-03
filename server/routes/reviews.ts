import crypto from 'node:crypto';
import { Router } from 'express';
import type { DB } from '../db';
import { nowIso } from '../db';
import { isAdmin, me, requireUser, requireVerified } from '../auth';
import { badRequest, byUser, conflict, forbidden, notFound, rateLimit, route, str } from '../http';
import { notifyUser } from '../notify';
import { isSuspended, noteRemoval, notSuspended } from '../accounts';
import { REVIEW_EDIT_DAYS, REVIEW_WAIT_DAYS, eligibleOn, toReview } from '../reviews';

const REVIEW_SELECT = `SELECT rv.*, e.context, ru.name AS reviewer_name, eu.name AS reviewee_name
  FROM reviews rv
  JOIN engagements e ON e.id = rv.engagement_id
  JOIN users ru ON ru.id = rv.reviewer_id
  JOIN users eu ON eu.id = rv.reviewee_id`;

const rating = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 5) throw badRequest('Choose a rating from 1 to 5 stars.');
  return n;
};

export function reviewRoutes(db: DB): Router {
  const r = Router();

  // ---------------------------------------------------------------- what the public sees about one person
  r.get('/users/:id/reviews', route((req, res) => {
    const id = String(req.params.id);
    const user = db.prepare('SELECT id, name, role, captain_status, created_at, suspended_at FROM users WHERE id = ?').get(id) as any;
    if (!user || user.suspended_at) throw notFound('That person was not found.');
    const rows = db.prepare(`${REVIEW_SELECT} WHERE rv.reviewee_id = ? AND ${notSuspended('rv.reviewer_id')} ORDER BY rv.created_at DESC LIMIT 100`).all(id) as any[];
    const dist: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const x of rows) dist[x.rating]++;
    const count = rows.length;
    const hires = (db.prepare('SELECT COUNT(*) c FROM engagements WHERE crew_id = ? OR captain_id = ?').get(id, id) as { c: number }).c;
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      profile: {
        id: user.id, name: user.name, role: user.role === 'captain' ? 'captain' : 'crew',
        approvedCaptain: user.role === 'captain' && user.captain_status === 'verified',
        memberSince: user.created_at, matches: hires,
      },
      summary: { count, average: count ? Math.round((rows.reduce((n, x) => n + x.rating, 0) / count) * 10) / 10 : null, distribution: dist },
      reviews: rows.map(toReview),
    });
  }));

  // ---------------------------------------------------------------- your own: what you can write, what was said about you
  r.get('/reviews/mine', requireUser, route((_req, res) => {
    const u = me(res);
    const now = Date.now();
    const pending = db.prepare(
      `SELECT e.*, cu.name AS crew_name, ku.name AS captain_name FROM engagements e
       JOIN users cu ON cu.id = e.crew_id JOIN users ku ON ku.id = e.captain_id
       WHERE (e.crew_id = ? OR e.captain_id = ?)
         AND NOT EXISTS (SELECT 1 FROM reviews rv WHERE rv.engagement_id = e.id AND rv.reviewer_id = ?)
       ORDER BY e.started_at DESC`
    ).all(u.id, u.id, u.id) as any[];
    const toWrite = pending.map((e) => {
      const iAmCrew = e.crew_id === u.id;
      const when = eligibleOn(e.started_at);
      return {
        engagementId: e.id,
        otherId: iAmCrew ? e.captain_id : e.crew_id,
        otherName: iAmCrew ? e.captain_name : e.crew_name,
        otherRole: iAmCrew ? 'captain' : 'crew',
        context: e.context,
        startedAt: e.started_at,
        eligibleOn: when,
        ready: Date.parse(when) <= now,
      };
    });
    const about = db.prepare(`${REVIEW_SELECT} WHERE rv.reviewee_id = ? AND ${notSuspended('rv.reviewer_id')} ORDER BY rv.created_at DESC LIMIT 200`).all(u.id) as any[];
    const written = db.prepare(`${REVIEW_SELECT} WHERE rv.reviewer_id = ? ORDER BY rv.created_at DESC LIMIT 200`).all(u.id) as any[];
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ waitDays: REVIEW_WAIT_DAYS, editDays: REVIEW_EDIT_DAYS, toWrite, about: about.map(toReview), written: written.map(toReview) });
  }));

  // ---------------------------------------------------------------- writing, changing and removing a review
  r.post('/reviews', requireUser, requireVerified, rateLimit(20, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const b = req.body ?? {};
    const e = db.prepare('SELECT * FROM engagements WHERE id = ?').get(String(b.engagementId ?? '')) as any;
    if (!e || (e.crew_id !== u.id && e.captain_id !== u.id)) throw notFound('There is no hire between you and that person to review.');
    const when = eligibleOn(e.started_at);
    if (Date.parse(when) > Date.now()) {
      throw conflict(`You can review this hire from ${new Date(when).toLocaleDateString('en-US')}, ${REVIEW_WAIT_DAYS} days after it was made.`, 'too_early');
    }
    if (db.prepare('SELECT 1 FROM reviews WHERE engagement_id = ? AND reviewer_id = ?').get(e.id, u.id)) {
      throw conflict('You have already reviewed this hire.', 'already_reviewed');
    }
    const iAmCrew = e.crew_id === u.id;
    const revieweeId = iAmCrew ? e.captain_id : e.crew_id;
    const stars = rating(b.rating);
    const body = str(b.body, 'Review', { max: 1500, optional: true }) ?? '';
    const id = crypto.randomUUID();
    const now = nowIso();
    db.prepare(
      `INSERT INTO reviews (id, engagement_id, reviewer_id, reviewee_id, reviewer_role, rating, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, e.id, u.id, revieweeId, iAmCrew ? 'crew' : 'captain', stars, body, now, now);
    notifyUser(req.app, db, revieweeId, `${u.name} reviewed you`, `${u.name} left you a review for ${e.context}. You can reply to it.`, '/hub?tab=reviews');
    res.status(201).json({ review: toReview(db.prepare(`${REVIEW_SELECT} WHERE rv.id = ?`).get(id) as any) });
  }));

  const loadReview = (id: string) => {
    const rv = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as any;
    if (!rv) throw notFound('That review no longer exists.');
    return rv;
  };

  r.put('/reviews/:id', requireUser, rateLimit(60, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const rv = loadReview(req.params.id);
    if (rv.reviewer_id !== u.id) throw forbidden('You can only change your own review.');
    if (Date.parse(rv.created_at) + REVIEW_EDIT_DAYS * 86400_000 < Date.now()) throw conflict(`A review can be changed for ${REVIEW_EDIT_DAYS} days after it is written.`, 'edit_window_closed');
    db.prepare('UPDATE reviews SET rating = ?, body = ?, updated_at = ? WHERE id = ?')
      .run(rating(req.body?.rating), str(req.body?.body, 'Review', { max: 1500, optional: true }) ?? '', nowIso(), rv.id);
    res.json({ review: toReview(db.prepare(`${REVIEW_SELECT} WHERE rv.id = ?`).get(rv.id) as any) });
  }));

  // The author can take a review back at any time; an admin can remove one that breaks the rules.
  r.delete('/reviews/:id', requireUser, route((req, res) => {
    const u = me(res);
    const rv = db.prepare(`${REVIEW_SELECT} WHERE rv.id = ?`).get(req.params.id) as any;
    if (!rv) throw notFound('That review no longer exists.');
    if (rv.reviewer_id !== u.id && !isAdmin(u)) throw forbidden();
    db.prepare('DELETE FROM reviews WHERE id = ?').run(rv.id);
    if (rv.reviewer_id !== u.id) noteRemoval(req.app, db, u, rv.reviewer_id, 'review', `about ${rv.reviewee_name}`, rv.id);
    res.json({ ok: true });
  }));

  // ---------------------------------------------------------------- the person reviewed may answer once (and change or remove the answer)
  r.post('/reviews/:id/response', requireUser, requireVerified, rateLimit(30, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const rv = loadReview(req.params.id);
    if (rv.reviewee_id !== u.id) throw forbidden('Only the person who was reviewed can reply.');
    const text = str(req.body?.body, 'Reply', { min: 1, max: 1000 });
    db.prepare('UPDATE reviews SET response = ?, response_at = ? WHERE id = ?').run(text, nowIso(), rv.id);
    notifyUser(req.app, db, rv.reviewer_id, `${u.name} replied to your review`, `${u.name} answered the review you left.`, '/hub?tab=reviews');
    res.json({ review: toReview(db.prepare(`${REVIEW_SELECT} WHERE rv.id = ?`).get(rv.id) as any) });
  }));

  r.delete('/reviews/:id/response', requireUser, route((req, res) => {
    const rv = loadReview(req.params.id);
    if (rv.reviewee_id !== me(res).id) throw forbidden();
    db.prepare('UPDATE reviews SET response = NULL, response_at = NULL WHERE id = ?').run(rv.id);
    res.json({ ok: true });
  }));

  // ---------------------------------------------------------------- reporting a review to the admins
  r.post('/reviews/:id/report', requireUser, rateLimit(20, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const rv = db.prepare(`${REVIEW_SELECT} WHERE rv.id = ?`).get(req.params.id) as any;
    if (!rv) throw notFound('That review no longer exists.');
    if (isSuspended(db, u.id)) throw forbidden();
    const already = db.prepare(`SELECT 1 FROM contact_messages WHERE topic = 'report' AND reference = ? AND user_id = ?`).get(rv.id, u.id);
    if (!already) {
      const reason = str(req.body?.reason, 'Reason', { max: 500, optional: true });
      db.prepare(
        `INSERT INTO contact_messages (id, user_id, name, email, topic, reference, message, created_at) VALUES (?, ?, ?, ?, 'report', ?, ?, ?)`
      ).run(crypto.randomUUID(), u.id, u.name, u.email, rv.id,
            `Review by ${rv.reviewer_name} about ${rv.reviewee_name} (${rv.rating} stars): "${String(rv.body).slice(0, 300)}"${reason ? `\n\nReason: ${reason}` : ''}`, nowIso());
    }
    res.status(201).json({ ok: true });
  }));

  return r;
}
