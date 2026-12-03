import { Router } from 'express';
import { byIp, notFound, rateLimit, route } from '../http';
import type { Currents, CurrentReading } from '../currents';
import { harborCurrentStations } from '../../src/harborCurrentStations';
import { harbors } from '../../src/data';

export function currentRoutes(currents: Currents): Router {
  const r = Router();
  r.get('/harbors/:id/currents', rateLimit(60, 60_000, byIp), route(async (req, res) => {
    const harbor = harbors.find((h) => h.id === req.params.id);
    if (!harbor) throw notFound('That harbor was not found.');
    const stations = harborCurrentStations[harbor.id] ?? [];
    const settled = await Promise.allSettled(stations.map((s) => currents.forStation(s)));
    const readings = settled.flatMap((s) => (s.status === 'fulfilled' && s.value ? [s.value as CurrentReading] : []));
    const failed = stations.length > 0 && readings.length === 0 && settled.every((s) => s.status === 'rejected');
    if (failed) console.warn('[currents] unavailable for', harbor.id);
    res.setHeader('Cache-Control', 'public, max-age=120');
    res.json({ harborId: harbor.id, checkedAt: new Date().toISOString(), hasStations: stations.length > 0, ok: !failed, stations: readings });
  }));
  return r;
}
