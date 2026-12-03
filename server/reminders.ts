import type { Application } from 'express';
import type { DB } from './db';
import { nowIso } from './db';
import { notifyUser } from './notify';
import { preloadedRegulations } from '../src/data';

// Two kinds of reminder, both built only from facts that are on file:
//   - a licence, permit or certificate the person entered, with the expiry date the person entered;
//   - a fishery from the Regulations page the person is watching. Only fisheries whose rule fixes the months of the season can be
//     counted down to an opening. The rest are "set by announcement": there is no date to count to, so those link to the agency.

const DAY = 86400_000;
export const LICENSE_STEPS = [30, 7, 1, 0, -1]; // days left at which an email goes out; -1 means "has now expired"
export const SEASON_LEAD_DAYS = 14;              // an email this many days before the month the season opens
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (m: number) => MONTHS[m - 1];

export const todayUtc = (now = Date.now()) => new Date(Math.floor(now / DAY) * DAY);
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export function validDate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && isoDate(d) === s;
}

export const daysUntil = (iso: string, today: Date) => Math.round((Date.parse(`${iso}T00:00:00Z`) - today.getTime()) / DAY);

export type SeasonOutlook =
  | { kind: 'announcement' }
  | { kind: 'year-round' }
  | { kind: 'fixed'; openNow: boolean; closesAfter: number | null; opensOn: string; opensMonth: number; daysUntilOpen: number };

// Months are 1-12. A season "opens" in a month that is active when the month before it is not.
export function seasonOutlook(activeMonths: number[] | undefined, today: Date): SeasonOutlook {
  const months = new Set((activeMonths ?? []).filter((m) => m >= 1 && m <= 12));
  if (months.size === 0) return { kind: 'announcement' };
  if (months.size === 12) return { kind: 'year-round' };
  const thisMonth = today.getUTCMonth() + 1;
  const openNow = months.has(thisMonth);
  let closesAfter: number | null = null;
  if (openNow) { let m = thisMonth; while (months.has(m === 12 ? 1 : m + 1)) m = m === 12 ? 1 : m + 1; closesAfter = m; }
  for (let k = openNow ? 1 : 0; k <= 12; k++) {
    const monthIndex = today.getUTCMonth() + k;                 // may run past 11, which rolls into next year
    const m = (monthIndex % 12) + 1;
    const prev = m === 1 ? 12 : m - 1;
    if (months.has(m) && !months.has(prev)) {
      const opens = new Date(Date.UTC(today.getUTCFullYear() + Math.floor(monthIndex / 12), monthIndex % 12, 1));
      if (opens.getTime() >= today.getTime()) return { kind: 'fixed', openNow, closesAfter, opensOn: isoDate(opens), opensMonth: m, daysUntilOpen: Math.round((opens.getTime() - today.getTime()) / DAY) };
    }
  }
  return { kind: 'announcement' };
}

export function findFishery(state: string, species: string) {
  return preloadedRegulations[state]?.fisheries.find((f) => f.species === species) ?? null;
}

export type Urgency = 'overdue' | 'soon' | 'later';
export const licenseUrgency = (daysLeft: number): Urgency => (daysLeft < 0 ? 'overdue' : daysLeft <= 30 ? 'soon' : 'later');

export interface Upcoming {
  type: 'license' | 'season' | 'announcement';
  title: string;
  detail: string;
  date: string | null;     // YYYY-MM-DD
  daysUntil: number | null;
  urgency: Urgency;
  link?: string;
}

export function upcomingFor(db: DB, userId: string, today: Date): Upcoming[] {
  const out: Upcoming[] = [];
  for (const l of db.prepare('SELECT * FROM license_items WHERE user_id = ? ORDER BY expires_on').all(userId) as any[]) {
    const left = daysUntil(l.expires_on, today);
    out.push({
      type: 'license',
      title: l.name,
      detail: left < 0 ? `Expired ${-left} ${-left === 1 ? 'day' : 'days'} ago${l.state ? ` (${l.state})` : ''}` : left === 0 ? `Expires today${l.state ? ` (${l.state})` : ''}` : `Expires in ${left} ${left === 1 ? 'day' : 'days'}${l.state ? ` (${l.state})` : ''}`,
      date: l.expires_on, daysUntil: left, urgency: licenseUrgency(left),
    });
  }
  for (const w of db.prepare('SELECT state, species FROM fishery_watches WHERE user_id = ?').all(userId) as any[]) {
    const f = findFishery(w.state, w.species);
    if (!f) continue; // the entry was removed from the data
    const o = seasonOutlook(f.activeMonths, today);
    const title = `${w.species} (${w.state})`;
    if (o.kind === 'fixed') {
      out.push({
        type: 'season', title, date: o.opensOn, daysUntil: o.daysUntilOpen, urgency: o.daysUntilOpen <= SEASON_LEAD_DAYS ? 'soon' : 'later',
        detail: `${o.openNow ? `In season now by the rule's months (through ${monthName(o.closesAfter!)}). Next opens ` : 'Opens in '}${monthName(o.opensMonth)}. ${f.season}`,
        link: f.source?.url,
      });
    } else {
      out.push({
        type: 'announcement', title, date: null, daysUntil: null, urgency: 'later',
        detail: o.kind === 'year-round' ? `No closed season in the months on file. ${f.season}` : `Dates are set by the agency, so there is nothing to count down to. ${f.season}`,
        link: f.source?.url ?? preloadedRegulations[w.state]?.department.websiteUrl,
      });
    }
  }
  const rank = (u: Upcoming) => (u.daysUntil === null ? 1e9 : u.daysUntil);
  return out.sort((a, b) => rank(a) - rank(b));
}

// The thresholds a new item has already passed, so adding something due in five days does not email at once about "7 days".
export function markPassed(db: DB, userId: string, keys: string[]) {
  const ins = db.prepare('INSERT OR IGNORE INTO reminder_log (user_id, key, sent_at) VALUES (?, ?, ?)');
  for (const k of keys) ins.run(userId, k, nowIso());
}
export const licenseKey = (id: string, expiresOn: string, step: number) => `license:${id}:${expiresOn}:${step}`;
export const seasonKey = (state: string, species: string, opensOn: string) => `season:${state}|${species}:${opensOn}`;
export const stepsAlreadyPast = (left: number) => LICENSE_STEPS.filter((s) => s >= left);

export interface DueReminder { userId: string; key: string; subject: string; body: string }

export function collectDue(db: DB, now = Date.now()): DueReminder[] {
  const today = todayUtc(now);
  const due: DueReminder[] = [];
  const sent = (userId: string, key: string) => !!db.prepare('SELECT 1 FROM reminder_log WHERE user_id = ? AND key = ?').get(userId, key);

  for (const l of db.prepare(
    `SELECT l.* FROM license_items l JOIN users u ON u.id = l.user_id WHERE u.suspended_at IS NULL AND u.notify_reminders = 1`
  ).all() as any[]) {
    const left = daysUntil(l.expires_on, today);
    if (left < -14) continue; // long gone; the Hub still shows it
    const crossed = LICENSE_STEPS.filter((s) => s >= left);
    if (!crossed.length) continue;
    const step = Math.min(...crossed);
    const key = licenseKey(l.id, l.expires_on, step);
    if (sent(l.user_id, key)) continue;
    const what = left < 0 ? `has expired (it ran out on ${l.expires_on})` : left === 0 ? 'expires today' : `expires in ${left} ${left === 1 ? 'day' : 'days'}, on ${l.expires_on}`;
    due.push({
      userId: l.user_id, key,
      subject: left < 0 ? `Expired: ${l.name}` : `Renew soon: ${l.name}`,
      body: `Your ${l.name}${l.state ? ` (${l.state})` : ''} ${what}. This is a reminder from the date you entered. Check with the issuing agency for how and when to renew.`,
    });
  }

  for (const w of db.prepare(
    `SELECT w.* FROM fishery_watches w JOIN users u ON u.id = w.user_id WHERE u.suspended_at IS NULL AND u.notify_reminders = 1`
  ).all() as any[]) {
    const f = findFishery(w.state, w.species);
    if (!f) continue;
    const o = seasonOutlook(f.activeMonths, today);
    if (o.kind !== 'fixed' || o.daysUntilOpen > SEASON_LEAD_DAYS) continue;
    const key = seasonKey(w.state, w.species, o.opensOn);
    if (sent(w.user_id, key)) continue;
    due.push({
      userId: w.user_id, key,
      subject: `Season coming up: ${w.species} (${w.state})`,
      body: `The ${w.species} season in ${w.state} opens in ${monthName(o.opensMonth)} by the months on file. Season rule: ${f.season} The exact dates and any emergency orders come from the agency, so check its notices before you go.${f.source ? ` Source: ${f.source.url}` : ''}`,
    });
  }
  return due;
}

// Sends what is due and remembers it. Meant to run every few hours; running it more often changes nothing.
export function runReminders(app: Application, db: DB, now = Date.now()): number {
  const due = collectDue(db, now);
  const log = db.prepare('INSERT OR IGNORE INTO reminder_log (user_id, key, sent_at) VALUES (?, ?, ?)');
  for (const d of due) {
    log.run(d.userId, d.key, new Date(now).toISOString());
    notifyUser(app, db, d.userId, d.subject, d.body, '/hub?tab=reminders', 'reminders');
  }
  return due.length;
}
