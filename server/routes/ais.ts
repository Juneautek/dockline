import { Router } from 'express';
import { byIp, rateLimit } from '../http';
import type { Ais } from '../ais';

// Reads from the in-memory cache that server/ais.ts keeps filled, so this never calls AISStream itself.
export function aisRoutes(ais: Ais): Router {
  const r = Router();
  const limit = rateLimit(120, 60_000, byIp);

  r.get('/status', limit, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(ais.status());
  });

  r.get('/', limit, (req, res) => {
    const n = (k: string, lo: number, hi: number, fallback: number) => {
      const v = Number(req.query[k]);
      return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
    };
    const south = n('south', -90, 90, -90), north = n('north', -90, 90, 90);
    const west = n('west', -180, 180, -180), east = n('east', -180, 180, 180);
    const now = Date.now();
    const { vessels, total } = ais.query(Math.min(south, north), Math.min(west, east), Math.max(south, north), Math.max(west, east));
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ...ais.status(),
      total,
      shown: vessels.length,
      vessels: vessels.map((v) => ({
        mmsi: v.mmsi, name: v.name, lat: v.lat, lon: v.lon, sog: v.sog, cog: v.cog, heading: v.heading,
        ageSeconds: Math.max(0, Math.round((now - v.seenAt) / 1000)),
      })),
    });
  });

  return r;
}
