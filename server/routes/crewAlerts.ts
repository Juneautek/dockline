import crypto from 'node:crypto';
import { Router } from 'express';
import type { DB } from '../db';
import { nowIso } from '../db';
import { isApprovedCaptain, me, requireUser } from '../auth';
import { badRequest, bool, byUser, forbidden, notFound, rateLimit, route, str } from '../http';
import { harbors } from '../../src/data';
import { POSITIONS } from '../../src/lib/jobOptions';
import { notSuspended } from '../accounts';
import { crewAlertLabel, crewMatches, MAX_CREW_ALERTS } from '../crewAlerts';
import type { CrewAlertRow } from '../crewAlerts';

const HARBOR_IDS = new Set(harbors.map((h) => h.id));

export function crewAlertRoutes(db: DB): Router {
  const r = Router();
  const captainOnly = (u: any) => { if (!isApprovedCaptain(u)) throw forbidden('Crew alerts are for approved captains.'); };

  // Active crew profiles that match this alert and were posted after the captain last looked.
  const newMatches = (a: CrewAlertRow) =>
    (db.prepare(`SELECT name, location, skills, roles, willing_to_travel FROM crew_profiles c
                 WHERE c.is_active = 1 AND c.posted_at > ? AND c.author_id != ? AND ${notSuspended('c.author_id')}`)
      .all(a.seen_at, a.user_id) as any[]).filter((c) => crewMatches(a, c)).length;
  const toJson = (a: CrewAlertRow) => ({
    id: a.id, keyword: a.keyword, harborId: a.harbor_id, role: a.role, travel: !!a.travel, email: !!a.email,
    label: crewAlertLabel(a), newCount: newMatches(a), createdAt: a.created_at,
  });
  const mine = (userId: string, id: string) => {
    const a = db.prepare('SELECT * FROM crew_alerts WHERE id = ? AND user_id = ?').get(id, userId) as CrewAlertRow | undefined;
    if (!a) throw notFound('That alert was not found.');
    return a;
  };

  r.get('/crew-alerts', requireUser, route((_req, res) => {
    captainOnly(me(res));
    res.setHeader('Cache-Control', 'private, no-store');
    const rows = db.prepare('SELECT * FROM crew_alerts WHERE user_id = ? ORDER BY created_at').all(me(res).id) as CrewAlertRow[];
    res.json({ alerts: rows.map(toJson), max: MAX_CREW_ALERTS });
  }));

  r.post('/crew-alerts', requireUser, rateLimit(30, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    captainOnly(u);
    const b = req.body ?? {};
    const keyword = str(b.keyword, 'Keyword', { max: 60, optional: true }) ?? '';
    const harborId = typeof b.harborId === 'string' && b.harborId !== 'all' ? b.harborId : '';
    const role = typeof b.role === 'string' && b.role !== 'all' ? b.role : '';
    const travel = bool(b.travel) ? 1 : 0;
    if (harborId && !HARBOR_IDS.has(harborId)) throw badRequest('Pick a harbor from the list.');
    if (role && !POSITIONS.includes(role)) throw badRequest('Pick a position from the list.');
    if (!keyword && !harborId && !role && !travel) throw badRequest('Choose at least one filter (a keyword, harbor, position or willing to travel) to alert on.');
    if ((db.prepare('SELECT COUNT(*) c FROM crew_alerts WHERE user_id = ?').get(u.id) as { c: number }).c >= MAX_CREW_ALERTS) {
      throw badRequest(`You can keep up to ${MAX_CREW_ALERTS} crew alerts. Delete one to add another.`);
    }
    const same = (db.prepare('SELECT * FROM crew_alerts WHERE user_id = ?').all(u.id) as CrewAlertRow[])
      .find((a) => a.keyword.toLowerCase() === keyword.toLowerCase() && a.harbor_id === harborId && a.role === role && a.travel === travel);
    if (same) { res.json({ alert: toJson(same) }); return; }
    const id = crypto.randomUUID();
    const now = nowIso();
    db.prepare('INSERT INTO crew_alerts (id, user_id, keyword, harbor_id, role, travel, email, seen_at, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)')
      .run(id, u.id, keyword, harborId, role, travel, now, now);
    res.status(201).json({ alert: toJson(db.prepare('SELECT * FROM crew_alerts WHERE id = ?').get(id) as CrewAlertRow) });
  }));

  // Turn the email for one alert on or off, and/or mark its matches as seen.
  r.put('/crew-alerts/:id', requireUser, rateLimit(240, 3600_000, byUser), route((req, res) => {
    const a = mine(me(res).id, req.params.id);
    if (req.body?.email !== undefined) db.prepare('UPDATE crew_alerts SET email = ? WHERE id = ?').run(bool(req.body.email) ? 1 : 0, a.id);
    if (bool(req.body?.seen)) db.prepare('UPDATE crew_alerts SET seen_at = ? WHERE id = ?').run(nowIso(), a.id);
    res.json({ alert: toJson(db.prepare('SELECT * FROM crew_alerts WHERE id = ?').get(a.id) as CrewAlertRow) });
  }));

  r.delete('/crew-alerts/:id', requireUser, route((req, res) => {
    db.prepare('DELETE FROM crew_alerts WHERE id = ? AND user_id = ?').run(req.params.id, me(res).id);
    res.json({ ok: true });
  }));

  return r;
}
