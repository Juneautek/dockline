import crypto from 'node:crypto';
import { Router } from 'express';
import type { DB } from '../db';
import { nowIso } from '../db';
import { me, requireUser } from '../auth';
import { badRequest, byUser, notFound, rateLimit, route, str } from '../http';
import { daysUntil, findFishery, isoDate, licenseKey, licenseUrgency, markPassed, seasonKey, seasonOutlook, stepsAlreadyPast, todayUtc, upcomingFor, validDate } from '../reminders';

const MAX_LICENSES = 50;
const MAX_WATCHES = 100;

export function reminderRoutes(db: DB): Router {
  const r = Router();
  const licenseJson = (l: any, today: Date) => {
    const left = daysUntil(l.expires_on, today);
    return { id: l.id, name: l.name, state: l.state, expiresOn: l.expires_on, note: l.note, daysLeft: left, urgency: licenseUrgency(left) };
  };

  r.get('/reminders', requireUser, route((_req, res) => {
    const u = me(res);
    const today = todayUtc();
    const licenses = (db.prepare('SELECT * FROM license_items WHERE user_id = ? ORDER BY expires_on').all(u.id) as any[]).map((l) => licenseJson(l, today));
    const watches = (db.prepare('SELECT state, species FROM fishery_watches WHERE user_id = ? ORDER BY state, species').all(u.id) as any[])
      .map((w) => ({ state: w.state, species: w.species, available: !!findFishery(w.state, w.species) }));
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ emailOn: !!u.notify_reminders, today: isoDate(today), licenses, watches, upcoming: upcomingFor(db, u.id, today) });
  }));

  // The one switch for reminder emails. (Edit Profile has the same switch, saved with the rest of the profile.)
  r.put('/reminders/settings', requireUser, route((req, res) => {
    if (typeof req.body?.emailOn !== 'boolean') throw badRequest('Say whether reminder emails should be on.');
    db.prepare('UPDATE users SET notify_reminders = ? WHERE id = ?').run(req.body.emailOn ? 1 : 0, me(res).id);
    res.json({ emailOn: req.body.emailOn });
  }));

  // ---------------------------------------------------------------- licences, permits and certificates the person tracks
  const licenseFields = (b: any) => {
    const expiresOn = b?.expiresOn;
    if (!validDate(expiresOn)) throw badRequest('Enter the expiry date as a real date.');
    const days = daysUntil(expiresOn, todayUtc());
    if (days < -365 || days > 365 * 15) throw badRequest('That expiry date looks wrong. Check the year.');
    return {
      name: str(b.name, 'Name', { max: 100 }),
      state: str(b.state, 'State', { max: 40, optional: true }) ?? '',
      note: str(b.note, 'Note', { max: 200, optional: true }) ?? '',
      expiresOn,
    };
  };

  r.post('/licenses', requireUser, rateLimit(60, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    if ((db.prepare('SELECT COUNT(*) c FROM license_items WHERE user_id = ?').get(u.id) as { c: number }).c >= MAX_LICENSES) throw badRequest(`You can track up to ${MAX_LICENSES} items.`);
    const f = licenseFields(req.body);
    const id = crypto.randomUUID();
    db.prepare('INSERT INTO license_items (id, user_id, name, state, expires_on, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, u.id, f.name, f.state, f.expiresOn, f.note, nowIso());
    markPassed(db, u.id, stepsAlreadyPast(daysUntil(f.expiresOn, todayUtc())).map((s) => licenseKey(id, f.expiresOn, s)));
    res.status(201).json({ license: licenseJson(db.prepare('SELECT * FROM license_items WHERE id = ?').get(id), todayUtc()) });
  }));

  r.put('/licenses/:id', requireUser, rateLimit(120, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const row = db.prepare('SELECT * FROM license_items WHERE id = ? AND user_id = ?').get(req.params.id, u.id) as any;
    if (!row) throw notFound('That item no longer exists.');
    const f = licenseFields(req.body);
    db.prepare('UPDATE license_items SET name = ?, state = ?, expires_on = ?, note = ? WHERE id = ?').run(f.name, f.state, f.expiresOn, f.note, row.id);
    // A renewed date starts the countdown again: thresholds already past for the new date are not re-sent.
    if (f.expiresOn !== row.expires_on) markPassed(db, u.id, stepsAlreadyPast(daysUntil(f.expiresOn, todayUtc())).map((s) => licenseKey(row.id, f.expiresOn, s)));
    res.json({ license: licenseJson(db.prepare('SELECT * FROM license_items WHERE id = ?').get(row.id), todayUtc()) });
  }));

  r.delete('/licenses/:id', requireUser, route((req, res) => {
    db.prepare('DELETE FROM license_items WHERE id = ? AND user_id = ?').run(req.params.id, me(res).id);
    res.json({ ok: true });
  }));

  // ---------------------------------------------------------------- fisheries to watch (they must exist on the Regulations page)
  r.put('/watches', requireUser, rateLimit(120, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const state = str(req.body?.state, 'State', { max: 60 });
    const species = str(req.body?.species, 'Fishery', { max: 200 });
    const f = findFishery(state, species);
    if (!f) throw notFound('That fishery is not on the Regulations page.');
    if ((db.prepare('SELECT COUNT(*) c FROM fishery_watches WHERE user_id = ?').get(u.id) as { c: number }).c >= MAX_WATCHES) throw badRequest(`You can watch up to ${MAX_WATCHES} fisheries.`);
    db.prepare('INSERT INTO fishery_watches (user_id, state, species, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').run(u.id, state, species, nowIso());
    // A season that opens within the email window is already on the person's screen, so it is not emailed as news.
    const o = seasonOutlook(f.activeMonths, todayUtc());
    if (o.kind === 'fixed') markPassed(db, u.id, [seasonKey(state, species, o.opensOn)]);
    res.json({ ok: true, hasDates: o.kind === 'fixed' });
  }));

  r.delete('/watches', requireUser, route((req, res) => {
    const state = String(req.query.state ?? '');
    const species = String(req.query.species ?? '');
    db.prepare('DELETE FROM fishery_watches WHERE user_id = ? AND state = ? AND species = ?').run(me(res).id, state, species);
    res.json({ ok: true });
  }));

  return r;
}
