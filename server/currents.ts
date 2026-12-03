// Tidal current predictions from NOAA CO-OPS for the stations nearest a harbor (see src/harborCurrentStations.ts).
// Two requests per station, both cached for hours because predictions do not change: the turning points (slack, strongest
// flood, strongest ebb) for about a day, and 6-minute speeds from which "right now" is read. Everything is predicted from tidal
// harmonics. Wind, river flow and storms change real currents, and this says so.

import { noaaFetch } from './noaa';

const API = 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter';
const HOUR = 3600_000;
const FRESH_MS = 6 * HOUR;

export interface CurrentEvent { type: 'slack' | 'flood' | 'ebb'; at: string; speedKt: number }
export interface CurrentNow { speedKt: number; phase: 'flood' | 'ebb' | 'slack'; setDeg: number | null; at: string; estimated: boolean }
export interface CurrentReading {
  station: { id: string; name: string; type: string; distanceNm: number; depthFt: number | null };
  floodDir: number | null; ebbDir: number | null;
  now: CurrentNow | null;
  events: CurrentEvent[];          // the next ones, in order
  strongestNext24h: { type: 'flood' | 'ebb'; at: string; speedKt: number } | null;
  nextSlack: string | null;
}

const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '');
// NOAA gives "2026-10-30 02:30" in the zone asked for; we ask for GMT.
const gmt = (t: string) => (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(String(t)) ? Date.parse(`${t.replace(' ', 'T')}:00Z`) : NaN); // strict: JS's date parser accepts odd strings

export interface RawCp { Type?: string; Time: string; Velocity_Major: number; meanFloodDir?: number | null; meanEbbDir?: number | null }

export function parseEvents(cp: RawCp[], now: number): { events: CurrentEvent[]; floodDir: number | null; ebbDir: number | null } {
  const events: CurrentEvent[] = [];
  let floodDir: number | null = null, ebbDir: number | null = null;
  for (const p of cp ?? []) {
    if (typeof p.meanFloodDir === 'number') floodDir = p.meanFloodDir;
    if (typeof p.meanEbbDir === 'number') ebbDir = p.meanEbbDir;
    const type = p.Type === 'flood' || p.Type === 'ebb' || p.Type === 'slack' ? p.Type : null;
    const at = gmt(p.Time);
    if (!type || !Number.isFinite(at) || !Number.isFinite(Number(p.Velocity_Major))) continue;
    events.push({ type, at: new Date(at).toISOString(), speedKt: Math.round(Math.abs(Number(p.Velocity_Major)) * 10) / 10 });
  }
  events.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return { events, floodDir, ebbDir };
}

// Positive velocity runs along the flood direction, negative along the ebb. Under 0.2 kt is called slack.
export function readNow(cp: RawCp[], now: number, floodDir: number | null, ebbDir: number | null): CurrentNow | null {
  let best: { t: number; v: number } | null = null;
  for (const p of cp ?? []) {
    const t = gmt(p.Time), v = Number(p.Velocity_Major);
    if (!Number.isFinite(t) || !Number.isFinite(v)) continue;
    if (!best || Math.abs(t - now) < Math.abs(best.t - now)) best = { t, v };
  }
  if (!best || Math.abs(best.t - now) > 30 * 60_000) return null; // the samples do not reach "now"
  const speed = Math.round(Math.abs(best.v) * 10) / 10;
  const phase = Math.abs(best.v) < 0.2 ? 'slack' : best.v > 0 ? 'flood' : 'ebb';
  return { speedKt: speed, phase, setDeg: phase === 'flood' ? floodDir : phase === 'ebb' ? ebbDir : null, at: new Date(best.t).toISOString(), estimated: false };
}

// Subordinate stations are predicted only as turning points. Between two of them the speed follows a half cosine, which is NOAA's
// own method for this, so "now" is worked out from the slack and the strongest flood or ebb on either side.
export function interpolateNow(events: CurrentEvent[], now: number, floodDir: number | null, ebbDir: number | null): CurrentNow | null {
  const signed = (e: CurrentEvent) => (e.type === 'flood' ? e.speedKt : e.type === 'ebb' ? -e.speedKt : 0);
  let before: CurrentEvent | null = null, after: CurrentEvent | null = null;
  for (const e of events) { const t = Date.parse(e.at); if (t <= now) before = e; else { after = e; break; } }
  if (!before || !after) return null;
  const t0 = Date.parse(before.at), t1 = Date.parse(after.at);
  if (t1 - t0 > 9 * HOUR) return null;
  const f = (now - t0) / (t1 - t0);
  const v = signed(before) + (signed(after) - signed(before)) * ((1 - Math.cos(Math.PI * f)) / 2);
  const phase = Math.abs(v) < 0.2 ? 'slack' : v > 0 ? 'flood' : 'ebb';
  return { speedKt: Math.round(Math.abs(v) * 10) / 10, phase, setDeg: phase === 'flood' ? floodDir : phase === 'ebb' ? ebbDir : null, at: new Date(now).toISOString(), estimated: true };
}

export function summarize(events: CurrentEvent[], now: number): Pick<CurrentReading, 'events' | 'strongestNext24h' | 'nextSlack'> {
  const upcoming = events.filter((e) => Date.parse(e.at) >= now).slice(0, 8);
  const day = upcoming.filter((e) => Date.parse(e.at) <= now + 24 * HOUR && e.type !== 'slack') as { type: 'flood' | 'ebb'; at: string; speedKt: number }[];
  const strongest = day.length ? day.reduce((a, b) => (b.speedKt > a.speedKt ? b : a)) : null;
  return { events: upcoming, strongestNext24h: strongest, nextSlack: upcoming.find((e) => e.type === 'slack')?.at ?? null };
}

export interface StationRef { id: string; bin: number; name: string; type: string; depthFt: number | null; distanceNm: number }

export function createCurrents(fetchImpl: typeof fetch = noaaFetch, contact = process.env.APP_URL ? `; +${process.env.APP_URL}` : '') {
  const headers = { 'User-Agent': `Dockline/1.0 (tidal currents${contact})`, Accept: 'application/json' };
  const cache = new Map<string, { at: number; reading: CurrentReading | null }>();
  const inflight = new Map<string, Promise<CurrentReading | null>>();

  async function ask(st: StationRef, interval: 'MAX_SLACK' | '6', from: number, to: number) {
    const url = `${API}?product=currents_predictions&application=Dockline&station=${st.id}&bin=${st.bin}&interval=${interval}` +
      `&begin_date=${ymd(from)}&end_date=${ymd(to)}&time_zone=gmt&units=english&format=json`;
    const res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(12_000) });
    if (!res.ok) throw new Error(`NOAA answered ${res.status}`);
    const body: any = await res.json();
    if (body?.error) throw new Error(String(body.error.message ?? 'NOAA returned an error').trim());
    return (body?.current_predictions?.cp ?? []) as RawCp[];
  }

  async function load(st: StationRef): Promise<CurrentReading | null> {
    const now = Date.now();
    // Subordinate stations answer only the turning-point request, so a refused 6-minute one is not an error.
    const [slackCp, sixCp] = await Promise.all([ask(st, 'MAX_SLACK', now - 12 * HOUR, now + 2 * 24 * HOUR), ask(st, '6', now - 2 * HOUR, now + 2 * HOUR).catch(() => [] as RawCp[])]);
    const { events, floodDir, ebbDir } = parseEvents(slackCp, now);
    if (!events.length) return null;
    return {
      station: { id: st.id, name: st.name, type: st.type, distanceNm: st.distanceNm, depthFt: st.depthFt },
      floodDir, ebbDir,
      now: readNow(sixCp, now, floodDir, ebbDir) ?? interpolateNow(events, now, floodDir, ebbDir),
      ...summarize(events, now),
    };
  }

  return {
    async forStation(st: StationRef): Promise<CurrentReading | null> {
      const key = `${st.id}:${st.bin}`;
      const hit = cache.get(key);
      // "Right now" must not be hours old, so the cache holds a station for 20 minutes, with a day-long fallback if NOAA is down.
      if (hit && Date.now() - hit.at < 20 * 60_000) return hit.reading;
      let p = inflight.get(key);
      if (!p) { p = load(st).finally(() => inflight.delete(key)); inflight.set(key, p); }
      try {
        const reading = await p;
        cache.set(key, { at: Date.now(), reading });
        return reading;
      } catch (e) {
        if (hit && Date.now() - hit.at < 24 * HOUR) return hit.reading;
        throw e;
      }
    },
  };
}
export type Currents = ReturnType<typeof createCurrents>;
export const CURRENT_FRESH_MS = FRESH_MS;
