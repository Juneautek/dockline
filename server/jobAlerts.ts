import type { Application } from 'express';
import type { DB } from './db';
import { notifyUser } from './notify';
import { notSuspended } from './accounts';
import { harbors } from '../src/data';

// A saved search on the Jobs page. Every filled-in field has to match; an empty field matches anything. The keyword
// is looked for in the title, description and boat name, the same fields the Jobs page search looks in.
export interface JobAlertRow { id: string; user_id: string; keyword: string; harbor_id: string; position: string; gear: string; email: number; seen_at: string; created_at: string }
export interface JobLike { title: string; description: string; boat_name: string; harbor_id: string; position: string | null; gear: string | null }

export const MAX_JOB_ALERTS = 10;

export function jobMatches(a: Pick<JobAlertRow, 'keyword' | 'harbor_id' | 'position' | 'gear'>, j: JobLike): boolean {
  if (a.harbor_id && a.harbor_id !== j.harbor_id) return false;
  if (a.position && a.position !== (j.position ?? '')) return false;
  if (a.gear && a.gear !== (j.gear ?? '')) return false;
  if (a.keyword) {
    const k = a.keyword.toLowerCase();
    if (![j.title, j.description, j.boat_name].some((t) => (t ?? '').toLowerCase().includes(k))) return false;
  }
  return true;
}

// "Deckhand · Purse seine · Kodiak, AK · "crab"" — how an alert is named in lists and emails.
export function alertLabel(a: Pick<JobAlertRow, 'keyword' | 'harbor_id' | 'position' | 'gear'>): string {
  const h = harbors.find((x) => x.id === a.harbor_id);
  return [a.position, a.gear, h ? `${h.name}, ${h.state}` : '', a.keyword ? `"${a.keyword}"` : ''].filter(Boolean).join(' · ') || 'Any job';
}

// Emails each person whose alerts match a newly posted job: one email per person, however many of their alerts match.
// Never to the captain who posted it, never to suspended accounts, and never able to fail the request that posted the job.
export function notifyJobAlerts(app: Application, db: DB, job: JobLike & { id: string; author_id: string }) {
  try {
    const rows = db.prepare(
      `SELECT a.* FROM job_alerts a WHERE a.email = 1 AND a.user_id != ? AND ${notSuspended('a.user_id')}`
    ).all(job.author_id) as JobAlertRow[];
    const byUserId = new Map<string, JobAlertRow[]>();
    for (const a of rows) if (jobMatches(a, job)) byUserId.set(a.user_id, [...(byUserId.get(a.user_id) ?? []), a]);
    const harbor = harbors.find((h) => h.id === job.harbor_id);
    for (const [userId, hits] of byUserId) {
      const names = hits.map(alertLabel).join('; ');
      notifyUser(app, db, userId, `New job: ${job.title}`,
        `A new job matches your alert (${names}):\n\n${job.title}\nBoat: ${job.boat_name}${harbor ? `\nPort: ${harbor.name}, ${harbor.state}` : ''}`,
        `/jobs?job=${job.id}`);
    }
  } catch (e: any) {
    console.error('[job alerts] failed:', e?.message ?? e);
  }
}
