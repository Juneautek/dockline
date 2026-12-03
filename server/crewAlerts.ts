import type { Application } from 'express';
import type { DB } from './db';
import { notifyUser } from './notify';
import { notSuspended } from './accounts';
import { parseJson } from './http';
import { harbors } from '../src/data';

// A captain's saved search over crew profiles. Every filled-in field has to match; an empty field matches anything.
//   keyword: in the person's name or one of their skills (what the Crew page search looks in)
//   role:    one of the roles they listed
//   harbor:  where they are now ("Kodiak, AK" or the harbor id)
//   travel:  only people who said they will travel
export interface CrewAlertRow { id: string; user_id: string; keyword: string; harbor_id: string; role: string; travel: number; email: number; seen_at: string; created_at: string }
export interface CrewLike { name: string; location: string | null; skills: string | null; roles: string | null; willing_to_travel: number | null }

export const MAX_CREW_ALERTS = 10;
const list = (json: string | null) => parseJson<string[]>(json, []).map((x) => String(x).toLowerCase());

export function crewMatches(a: Pick<CrewAlertRow, 'keyword' | 'harbor_id' | 'role' | 'travel'>, c: CrewLike): boolean {
  if (a.travel && !c.willing_to_travel) return false;
  if (a.role && !list(c.roles).includes(a.role.toLowerCase())) return false;
  if (a.harbor_id) {
    const h = harbors.find((x) => x.id === a.harbor_id);
    const where = (c.location ?? '').toLowerCase();
    if (where !== a.harbor_id && !(h && where.includes(h.name.toLowerCase()))) return false;
  }
  if (a.keyword) {
    const k = a.keyword.toLowerCase();
    if (!c.name.toLowerCase().includes(k) && !list(c.skills).some((s) => s.includes(k))) return false;
  }
  return true;
}

export function crewAlertLabel(a: Pick<CrewAlertRow, 'keyword' | 'harbor_id' | 'role' | 'travel'>): string {
  const h = harbors.find((x) => x.id === a.harbor_id);
  return [a.role, h ? `${h.name}, ${h.state}` : '', a.travel ? 'will travel' : '', a.keyword ? `"${a.keyword}"` : ''].filter(Boolean).join(' · ') || 'Any crew';
}

// Emails each captain whose alerts match a newly posted crew profile, once per captain. Never to the person who posted it,
// never to suspended accounts or people who are no longer approved captains, and never able to fail the request.
export function notifyCrewAlerts(app: Application, db: DB, crew: CrewLike & { id: string; author_id: string }) {
  try {
    const rows = db.prepare(
      `SELECT a.* FROM crew_alerts a JOIN users u ON u.id = a.user_id
       WHERE a.email = 1 AND a.user_id != ? AND ${notSuspended('a.user_id')} AND (u.role = 'admin' OR (u.role = 'captain' AND u.captain_status = 'verified'))`
    ).all(crew.author_id) as CrewAlertRow[];
    const byUserId = new Map<string, CrewAlertRow[]>();
    for (const a of rows) if (crewMatches(a, crew)) byUserId.set(a.user_id, [...(byUserId.get(a.user_id) ?? []), a]);
    const roles = parseJson<string[]>(crew.roles, []).join(', ');
    for (const [userId, hits] of byUserId) {
      notifyUser(app, db, userId, `New crew profile: ${crew.name}`,
        `A new crew profile matches your alert (${hits.map(crewAlertLabel).join('; ')}):\n\n${crew.name}${roles ? `\nRoles: ${roles}` : ''}${crew.location ? `\nLocation: ${crew.location}` : ''}`,
        `/crew?id=${crew.id}`);
    }
  } catch (e: any) {
    console.error('[crew alerts] failed:', e?.message ?? e);
  }
}
