// Live marine safety data for a harbor, from two free US government sources, fetched here and cached so the browser never
// has to ask them and they are not hit once per visitor:
//   - National Weather Service active alerts (api.weather.gov), looked up at the harbor and at four points about 6 nautical
//     miles around it. A harbor on the shore sits in a land forecast zone, while small craft, gale and storm warnings are issued
//     for the coastal waters, so looking only at the harbor itself would miss them.
//   - NOAA National Data Buoy Center observations (ndbc.noaa.gov): the latest wind, waves, pressure and temperatures reported
//     by the nearest buoys and coastal stations. These are measurements, not model output.

const NWS = 'https://api.weather.gov/alerts/active';
const NDBC_OBS = 'https://www.ndbc.noaa.gov/data/latest_obs/latest_obs.txt';
const NDBC_STATIONS = 'https://www.ndbc.noaa.gov/activestations.xml';
const RING_NM = 6;
const MAX_BUOY_NM = 90;
const OBS_MAX_AGE_MS = 6 * 3600_000;
const FRESH = { alerts: 5 * 60_000, obs: 10 * 60_000, stations: 24 * 3600_000 };

const nmBetween = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const r = (x: number) => (x * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 3440.065 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
const bearing = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const r = (x: number) => (x * Math.PI) / 180;
  const y = Math.sin(r(lon2 - lon1)) * Math.cos(r(lat2));
  const x = Math.cos(r(lat1)) * Math.sin(r(lat2)) - Math.sin(r(lat1)) * Math.cos(r(lat2)) * Math.cos(r(lon2 - lon1));
  return (((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360;
};
const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export const compassOf = (deg: number) => COMPASS[Math.round(deg / 22.5) % 16];

export function ringPoints(lat: number, lon: number, nm = RING_NM): [number, number][] {
  const dLat = nm / 60;
  const dLon = nm / (60 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  return [[lat, lon], [lat + dLat, lon], [lat - dLat, lon], [lat, lon + dLon], [lat, lon - dLon]];
}

// ---------------------------------------------------------------- NWS alerts
export interface MarineAlert {
  id: string;
  event: string;
  severity: 'Extreme' | 'Severe' | 'Moderate' | 'Minor' | 'Unknown';
  headline: string;
  area: string;
  onset: string | null;
  ends: string | null;
  sender: string;
}
const SEVERITY_RANK: Record<string, number> = { Extreme: 0, Severe: 1, Moderate: 2, Minor: 3, Unknown: 4 };

export function parseAlerts(bodies: any[]): MarineAlert[] {
  const seen = new Map<string, MarineAlert>();
  for (const body of bodies) {
    for (const f of body?.features ?? []) {
      const p = f?.properties;
      if (!p?.event || seen.has(p.id ?? f.id)) continue;
      if (p.status && p.status !== 'Actual') continue; // not tests or exercises
      if (p.messageType === 'Cancel') continue;
      const ends = p.ends ?? p.expires ?? null;
      if (ends && Date.parse(ends) < Date.now()) continue;
      seen.set(p.id ?? f.id, {
        id: p.id ?? f.id,
        event: String(p.event),
        severity: SEVERITY_RANK[p.severity] !== undefined ? p.severity : 'Unknown',
        headline: String(p.headline ?? p.event).slice(0, 300),
        area: String(p.areaDesc ?? '').slice(0, 200),
        onset: p.onset ?? p.effective ?? null,
        ends,
        sender: String(p.senderName ?? 'National Weather Service'),
      });
    }
  }
  return [...seen.values()].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || (Date.parse(a.ends ?? '') || 9e15) - (Date.parse(b.ends ?? '') || 9e15)).slice(0, 8);
}

// ---------------------------------------------------------------- NDBC stations and observations
export interface Station { id: string; name: string; lat: number; lon: number; type: string; met: boolean }
export function parseStations(xml: string): Station[] {
  const out: Station[] = [];
  for (const m of xml.matchAll(/<station\s+([^>]*?)\/?>/g)) {
    const attr = (k: string) => m[1].match(new RegExp(`\\b${k}="([^"]*)"`))?.[1] ?? '';
    const lat = parseFloat(attr('lat')), lon = parseFloat(attr('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    out.push({ id: attr('id').toUpperCase(), name: attr('name').replace(/&amp;/g, '&'), lat, lon, type: attr('type'), met: attr('met') === 'y' });
  }
  return out;
}

export interface Obs {
  id: string; lat: number; lon: number; at: number;
  windDir: number | null; windMs: number | null; gustMs: number | null; waveM: number | null; periodS: number | null;
  pressureHpa: number | null; airC: number | null; waterC: number | null;
}
export function parseLatestObs(text: string): Map<string, Obs> {
  const out = new Map<string, Obs>();
  const num = (v: string | undefined) => (v === undefined || v === 'MM' ? null : Number.isFinite(Number(v)) ? Number(v) : null);
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const c = line.trim().split(/\s+/);
    if (c.length < 19) continue;
    const at = Date.UTC(+c[3], +c[4] - 1, +c[5], +c[6], +c[7]);
    const lat = num(c[1]), lon = num(c[2]);
    if (!Number.isFinite(at) || lat === null || lon === null) continue;
    out.set(c[0], {
      id: c[0], lat, lon, at,
      windDir: num(c[8]), windMs: num(c[9]), gustMs: num(c[10]), waveM: num(c[11]), periodS: num(c[12]),
      pressureHpa: num(c[15]), airC: num(c[17]), waterC: num(c[18]),
    });
  }
  return out;
}

export interface BuoyReading {
  id: string; name: string; type: string; distanceNm: number; bearing: string;
  observedAt: string; ageMinutes: number;
  windKt: number | null; windFrom: string | null; gustKt: number | null; wavesFt: number | null; periodSec: number | null;
  pressureHpa: number | null; airF: number | null; waterF: number | null;
}
const kt = (ms: number | null) => (ms === null ? null : Math.round(ms * 1.94384));
const ft = (m: number | null) => (m === null ? null : Math.round(m * 3.28084 * 10) / 10);
const f = (c: number | null) => (c === null ? null : Math.round((c * 9) / 5 + 32));

export function nearestBuoys(lat: number, lon: number, obs: Map<string, Obs>, stations: Station[], now = Date.now(), limit = 3): BuoyReading[] {
  const byId = new Map(stations.map((s) => [s.id, s]));
  const rows: BuoyReading[] = [];
  for (const o of obs.values()) {
    if (now - o.at > OBS_MAX_AGE_MS || o.at > now + 3600_000) continue;
    if (o.windMs === null && o.waveM === null) continue; // nothing a boat would use
    const d = nmBetween(lat, lon, o.lat, o.lon);
    if (d > MAX_BUOY_NM) continue;
    const s = byId.get(o.id);
    rows.push({
      id: o.id, name: s?.name || `Station ${o.id}`, type: s?.type || 'station', distanceNm: Math.round(d * 10) / 10,
      bearing: compassOf(bearing(lat, lon, o.lat, o.lon)),
      observedAt: new Date(o.at).toISOString(), ageMinutes: Math.max(0, Math.round((now - o.at) / 60000)),
      windKt: kt(o.windMs), windFrom: o.windDir === null ? null : compassOf(o.windDir), gustKt: kt(o.gustMs),
      wavesFt: ft(o.waveM), periodSec: o.periodS, pressureHpa: o.pressureHpa, airF: f(o.airC), waterF: f(o.waterC),
    });
  }
  // Closest first, but a station with waves is worth more than a nearer one without any.
  return rows.sort((a, b) => (a.distanceNm + (a.wavesFt === null ? 15 : 0)) - (b.distanceNm + (b.wavesFt === null ? 15 : 0))).slice(0, limit);
}

// ---------------------------------------------------------------- fetching with caches
export interface MarineSnapshot {
  checkedAt: string;
  alerts: MarineAlert[]; alertsOk: boolean;
  buoys: BuoyReading[]; buoysOk: boolean;
}

export function createMarine(fetchImpl: typeof fetch = fetch, contact = process.env.APP_URL ? `; +${process.env.APP_URL}` : '') {
  const headers = { 'User-Agent': `Dockline/1.0 (marine conditions${contact})`, Accept: 'application/geo+json, text/plain, application/xml;q=0.9, */*;q=0.5' };
  const get = async (url: string) => {
    const res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(12_000) });
    if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
    return res;
  };

  let stations: { at: number; list: Station[] } | null = null;
  let obs: { at: number; map: Map<string, Obs> } | null = null;
  const inflight = new Map<string, Promise<unknown>>();
  const once = <T>(key: string, run: () => Promise<T>): Promise<T> => {
    let p = inflight.get(key) as Promise<T> | undefined;
    if (!p) { p = run().finally(() => inflight.delete(key)); inflight.set(key, p); }
    return p;
  };

  const getStations = async () => {
    if (stations && Date.now() - stations.at < FRESH.stations) return stations.list;
    try { stations = { at: Date.now(), list: parseStations(await (await once('stations', () => get(NDBC_STATIONS))).text()) }; }
    catch (e) { if (!stations) throw e; }
    return stations.list;
  };
  const getObs = async () => {
    if (obs && Date.now() - obs.at < FRESH.obs) return obs.map;
    try { obs = { at: Date.now(), map: parseLatestObs(await (await once('obs', () => get(NDBC_OBS))).text()) }; }
    catch (e) { if (!obs || Date.now() - obs.at > OBS_MAX_AGE_MS) throw e; }
    return obs!.map;
  };

  const alertCache = new Map<string, { at: number; alerts: MarineAlert[] }>();
  const getAlerts = async (lat: number, lon: number) => {
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    const hit = alertCache.get(key);
    if (hit && Date.now() - hit.at < FRESH.alerts) return hit.alerts;
    const bodies = await once(`alerts:${key}`, () => Promise.all(ringPoints(lat, lon).map(async ([la, lo]) => (await get(`${NWS}?point=${la.toFixed(4)},${lo.toFixed(4)}`)).json())));
    const alerts = parseAlerts(bodies);
    alertCache.set(key, { at: Date.now(), alerts });
    if (alertCache.size > 500) for (const [k, v] of alertCache) if (Date.now() - v.at > FRESH.alerts) alertCache.delete(k);
    return alerts;
  };

  return {
    async forPoint(lat: number, lon: number): Promise<MarineSnapshot> {
      const [a, b] = await Promise.allSettled([getAlerts(lat, lon), Promise.all([getObs(), getStations()])]);
      if (a.status === 'rejected') console.warn('[marine] alerts unavailable:', a.reason?.message ?? a.reason);
      if (b.status === 'rejected') console.warn('[marine] buoys unavailable:', b.reason?.message ?? b.reason);
      return {
        checkedAt: new Date().toISOString(),
        alerts: a.status === 'fulfilled' ? a.value : [], alertsOk: a.status === 'fulfilled',
        buoys: b.status === 'fulfilled' ? nearestBuoys(lat, lon, b.value[0], b.value[1]) : [], buoysOk: b.status === 'fulfilled',
      };
    },
  };
}
export type Marine = ReturnType<typeof createMarine>;
