import type { DB } from './db';

// Live fishing-vessel positions from AISStream (https://aisstream.io), a free websocket feed of AIS broadcasts.
// The API key stays on the server: browsers are not allowed to connect to AISStream, and the key must not reach them.
// With no AISSTREAM_API_KEY the feature is simply off and the Map falls back to a MarineTraffic link.
//
// AIS position messages do not say what kind of boat sent them. The boat type arrives in a separate, less frequent
// static message, so types are remembered in the database and only boats known to be fishing vessels (AIS type 30)
// are shown. A boat whose type has not been heard yet stays hidden until it is.

export const FISHING_TYPE = 30;
const STREAM_URL = 'wss://stream.aisstream.io/v0/stream';
const MAX_AGE_MS = 30 * 60_000;     // a boat not heard from for this long is dropped from the map
const MAX_CACHED = 60_000;
export const MAX_RETURNED = 500;

// [south, west, north, east] boxes over US fishing waters. AISStream wants each corner as [lat, lon].
export const REGIONS: Record<string, [number, number, number, number]> = {
  alaska: [51, -170, 72, -130],
  aleutians: [50, -180, 56, -170],
  west: [32, -130, 51, -116],
  hawaii: [18, -161, 23, -154],
  gulf: [24, -98, 31, -80],
  east: [24, -82, 46, -65],
};

export interface AisVessel {
  mmsi: string;
  name: string;
  lat: number;
  lon: number;
  sog: number | null;      // knots
  cog: number | null;      // degrees
  heading: number | null;  // degrees
  seenAt: number;          // ms since epoch
}

export type Parsed =
  | { kind: 'position'; mmsi: string; lat: number; lon: number; sog: number | null; cog: number | null; heading: number | null; name: string }
  | { kind: 'static'; mmsi: string; name: string; shipType: number | null };

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const clean = (s: unknown) => (typeof s === 'string' ? s.replace(/[@\0]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) : '');

// One AISStream message in, a position or a static record (or null) out. Written to tolerate missing fields.
export function parseAisMessage(raw: any): Parsed | null {
  if (!raw || typeof raw !== 'object') return null;
  const type = raw.MessageType as string | undefined;
  const body = type ? raw.Message?.[type] : undefined;
  const meta = raw.MetaData ?? {};
  if (!type || !body) return null;
  const mmsi = String(meta.MMSI ?? body.UserID ?? '').replace(/\D/g, '');
  if (mmsi.length !== 9) return null;
  const metaName = clean(meta.ShipName);

  if (type === 'PositionReport' || type === 'StandardClassBPositionReport' || type === 'ExtendedClassBPositionReport') {
    const lat = num(body.Latitude ?? meta.Latitude ?? meta.latitude);
    const lon = num(body.Longitude ?? meta.Longitude ?? meta.longitude);
    if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null; // 91 / 181 mean "not available"
    const sog = num(body.Sog);
    const cog = num(body.Cog);
    const heading = num(body.TrueHeading);
    return {
      kind: 'position', mmsi, lat, lon,
      sog: sog !== null && sog < 102.3 ? sog : null,
      cog: cog !== null && cog < 360 ? cog : null,
      heading: heading !== null && heading < 360 ? heading : null,
      name: clean(body.Name) || metaName,
    };
  }
  if (type === 'ShipStaticData') return { kind: 'static', mmsi, name: clean(body.Name) || metaName, shipType: num(body.Type) };
  if (type === 'StaticDataReport') {
    return { kind: 'static', mmsi, name: clean(body.ReportA?.Name) || metaName, shipType: num(body.ReportB?.ShipType) };
  }
  // The extended Class B report carries the boat type as well as a position, handled by the caller.
  return null;
}

export interface AisStatus {
  status: 'disabled' | 'connecting' | 'live' | 'error';
  message?: string;
  vessels: number;
  fishing: number;
  lastMessageAt: string | null;
}

export interface AisOptions {
  db: DB;
  apiKey?: string;
  url?: string;
  regions?: string[];
  now?: () => number;
  // Injectable for tests: anything shaped like the standard WebSocket constructor.
  WebSocketImpl?: typeof WebSocket;
}

export function createAis(opts: AisOptions) {
  const { db } = opts;
  const now = opts.now ?? Date.now;
  const regions = (opts.regions?.length ? opts.regions : Object.keys(REGIONS)).filter((r) => REGIONS[r]);
  const types = new Map<string, number>();       // mmsi -> AIS ship type, loaded from and saved to the database
  const positions = new Map<string, AisVessel>();
  let status: AisStatus['status'] = opts.apiKey ? 'connecting' : 'disabled';
  let message: string | undefined;
  let lastMessageAt = 0;
  let socket: WebSocket | null = null;
  let retry = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let sweeper: ReturnType<typeof setInterval> | null = null;
  let stopped = false;

  for (const row of db.prepare('SELECT mmsi, ship_type FROM ais_vessel_types').all() as { mmsi: string; ship_type: number }[]) {
    types.set(row.mmsi, row.ship_type);
  }
  const saveType = db.prepare(
    `INSERT INTO ais_vessel_types (mmsi, name, ship_type, seen_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(mmsi) DO UPDATE SET name = excluded.name, ship_type = excluded.ship_type, seen_at = excluded.seen_at`
  );

  function ingest(raw: any) {
    const p = parseAisMessage(raw);
    if (!p) return;
    lastMessageAt = now();
    if (status !== 'live') { status = 'live'; message = undefined; retry = 0; }
    const known = positions.get(p.mmsi);
    if (p.kind === 'static') {
      if (p.shipType !== null && p.shipType > 0 && types.get(p.mmsi) !== p.shipType) {
        types.set(p.mmsi, p.shipType);
        saveType.run(p.mmsi, p.name, p.shipType, new Date(now()).toISOString());
      }
      if (known && p.name) known.name = p.name;
      return;
    }
    // An extended Class B report carries both a position and the boat type.
    const embedded = raw?.MessageType === 'ExtendedClassBPositionReport' ? num(raw.Message?.ExtendedClassBPositionReport?.Type) : null;
    if (embedded && types.get(p.mmsi) !== embedded) {
      types.set(p.mmsi, embedded);
      saveType.run(p.mmsi, p.name, embedded, new Date(now()).toISOString());
    }
    if (positions.size >= MAX_CACHED && !known) return;
    positions.set(p.mmsi, { mmsi: p.mmsi, name: p.name || known?.name || '', lat: p.lat, lon: p.lon, sog: p.sog, cog: p.cog, heading: p.heading, seenAt: now() });
  }

  function sweep() {
    const cutoff = now() - MAX_AGE_MS;
    for (const [k, v] of positions) if (v.seenAt < cutoff) positions.delete(k);
  }

  function subscription() {
    return JSON.stringify({
      APIKey: opts.apiKey,
      BoundingBoxes: regions.map((r) => {
        const [s, w, n, e] = REGIONS[r];
        return [[s, w], [n, e]];
      }),
      FilterMessageTypes: ['PositionReport', 'StandardClassBPositionReport', 'ExtendedClassBPositionReport', 'ShipStaticData', 'StaticDataReport'],
    });
  }

  async function text(data: unknown): Promise<string> {
    if (typeof data === 'string') return data;
    if (data instanceof ArrayBuffer) return new TextDecoder().decode(data);
    if (ArrayBuffer.isView(data)) return new TextDecoder().decode(data as ArrayBufferView);
    if (data && typeof (data as Blob).text === 'function') return (data as Blob).text();
    return '';
  }

  function connect() {
    if (stopped || !opts.apiKey) return;
    const WS = opts.WebSocketImpl ?? globalThis.WebSocket;
    if (!WS) { status = 'error'; message = 'This version of Node has no WebSocket client.'; return; }
    status = status === 'live' ? 'live' : 'connecting';
    const ws = new WS(opts.url ?? STREAM_URL);
    socket = ws;
    ws.onopen = () => ws.send(subscription());
    ws.onmessage = async (event: MessageEvent) => {
      try {
        const body = JSON.parse(await text(event.data));
        if (body?.error) { status = 'error'; message = String(body.error).slice(0, 200); return; }
        ingest(body);
      } catch { /* one bad frame must not stop the feed */ }
    };
    ws.onerror = () => { if (status !== 'live') { status = 'error'; message = message ?? 'Could not reach AISStream.'; } };
    ws.onclose = () => {
      socket = null;
      if (stopped) return;
      if (status === 'live') { status = 'connecting'; message = 'Reconnecting to AISStream.'; }
      // Back off: 5 s, 10 s, 20 s ... up to 5 minutes. A rejected key keeps retrying slowly rather than hammering the service.
      const wait = Math.min(300_000, 5_000 * 2 ** Math.min(retry++, 6));
      timer = setTimeout(connect, wait);
      timer.unref?.();
    };
  }

  return {
    enabled: !!opts.apiKey,
    ingest,
    start() {
      if (!opts.apiKey) return;
      stopped = false;
      sweeper = setInterval(sweep, 60_000);
      sweeper.unref?.();
      connect();
    },
    stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
      if (sweeper) clearInterval(sweeper);
      try { socket?.close(); } catch { /* already closed */ }
    },
    status(): AisStatus {
      let fishing = 0;
      for (const v of positions.values()) if (types.get(v.mmsi) === FISHING_TYPE) fishing++;
      return { status, message, vessels: positions.size, fishing, lastMessageAt: lastMessageAt ? new Date(lastMessageAt).toISOString() : null };
    },
    // Fishing vessels inside a box, newest first, capped so a zoomed-out view stays light.
    query(south: number, west: number, north: number, east: number) {
      const cutoff = now() - MAX_AGE_MS;
      const out: AisVessel[] = [];
      let total = 0;
      for (const v of positions.values()) {
        if (v.seenAt < cutoff || types.get(v.mmsi) !== FISHING_TYPE) continue;
        if (v.lat < south || v.lat > north || v.lon < west || v.lon > east) continue;
        total++;
        out.push(v);
      }
      out.sort((a, b) => b.seenAt - a.seenAt);
      return { vessels: out.slice(0, MAX_RETURNED), total };
    },
  };
}

export type Ais = ReturnType<typeof createAis>;
