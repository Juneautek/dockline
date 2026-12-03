import crypto from 'node:crypto';
import { Router } from 'express';
import type { DB } from '../db';
import { nowIso } from '../db';
import { me, requireUser } from '../auth';
import { badRequest, bool, byUser, notFound, rateLimit, route, str } from '../http';
import { harbors } from '../../src/data';
import { GEARS, POSITIONS } from '../../src/lib/jobOptions';
import { notSuspended } from '../accounts';
import { alertLabel, jobMatches, MAX_JOB_ALERTS } from '../jobAlerts';
import type { JobAlertRow } from '../jobAlerts';

const HARBOR_IDS = new Set(harbors.map((h) => h.id));

export function jobAlertRoutes(db: DB): Router {
  const r = Router();

  // Open jobs that match this alert and were posted after the person last looked.
  const newMatches = (a: JobAlertRow) =>
    (db.prepare(`SELECT title, description, boat_name, harbor_id, position, gear FROM jobs j
                 WHERE j.status = 'open' AND j.expires_at > ? AND j.posted_at > ? AND j.author_id != ? AND ${notSuspended('j.author_id')}`)
      .all(nowIso(), a.seen_at, a.user_id) as any[]).filter((j) => jobMatches(a, j)).length;
  const toJson = (a: JobAlertRow) => ({
    id: a.id, keyword: a.keyword, harborId: a.harbor_id, position: a.position, gear: a.gear, email: !!a.email,
    label: alertLabel(a), newCount: newMatches(a), createdAt: a.created_at,
  });
  const mine = (userId: string, id: string) => {
    const a = db.prepare('SELECT * FROM job_alerts WHERE id = ? AND user_id = ?').get(id, userId) as JobAlertRow | undefined;
    if (!a) throw notFound('That alert was not found.');
    return a;
  };

  r.get('/job-alerts', requireUser, route((_req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const rows = db.prepare('SELECT * FROM job_alerts WHERE user_id = ? ORDER BY created_at').all(me(res).id) as JobAlertRow[];
    res.json({ alerts: rows.map(toJson), max: MAX_JOB_ALERTS });
  }));

  r.post('/job-alerts', requireUser, rateLimit(30, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const b = req.body ?? {};
    const keyword = str(b.keyword, 'Keyword', { max: 60, optional: true }) ?? '';
    const harborId = typeof b.harborId === 'string' && b.harborId !== 'all' ? b.harborId : '';
    const position = typeof b.position === 'string' && b.position !== 'all' ? b.position : '';
    const gear = typeof b.gear === 'string' && b.gear !== 'all' ? b.gear : '';
    if (harborId && !HARBOR_IDS.has(harborId)) throw badRequest('Pick a harbor from the list.');
    if (position && !POSITIONS.includes(position)) throw badRequest('Pick a position from the list.');
    if (gear && !GEARS.includes(gear)) throw badRequest('Pick a gear type from the list.');
    if (!keyword && !harborId && !position && !gear) throw badRequest('Choose at least one filter (a keyword, harbor, position or gear) to alert on.');
    if ((db.prepare('SELECT COUNT(*) c FROM job_alerts WHERE user_id = ?').get(u.id) as { c: number }).c >= MAX_JOB_ALERTS) {
      throw badRequest(`You can keep up to ${MAX_JOB_ALERTS} job alerts. Delete one to add another.`);
    }
    const same = (db.prepare('SELECT * FROM job_alerts WHERE user_id = ?').all(u.id) as JobAlertRow[])
      .find((a) => a.keyword.toLowerCase() === keyword.toLowerCase() && a.harbor_id === harborId && a.position === position && a.gear === gear);
    if (same) { res.json({ alert: toJson(same) }); return; }
    const id = crypto.randomUUID();
    const now = nowIso();
    db.prepare('INSERT INTO job_alerts (id, user_id, keyword, harbor_id, position, gear, email, seen_at, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)')
      .run(id, u.id, keyword, harborId, position, gear, now, now);
    res.status(201).json({ alert: toJson(db.prepare('SELECT * FROM job_alerts WHERE id = ?').get(id) as JobAlertRow) });
  }));

  // Turn the email for one alert on or off, and/or mark its matches as seen.
  r.put('/job-alerts/:id', requireUser, rateLimit(240, 3600_000, byUser), route((req, res) => {
    const a = mine(me(res).id, req.params.id);
    if (req.body?.email !== undefined) db.prepare('UPDATE job_alerts SET email = ? WHERE id = ?').run(bool(req.body.email) ? 1 : 0, a.id);
    if (bool(req.body?.seen)) db.prepare('UPDATE job_alerts SET seen_at = ? WHERE id = ?').run(nowIso(), a.id);
    res.json({ alert: toJson(db.prepare('SELECT * FROM job_alerts WHERE id = ?').get(a.id) as JobAlertRow) });
  }));

  r.delete('/job-alerts/:id', requireUser, route((req, res) => {
    db.prepare('DELETE FROM job_alerts WHERE id = ? AND user_id = ?').run(req.params.id, me(res).id);
    res.json({ ok: true });
  }));

  return r;
}
