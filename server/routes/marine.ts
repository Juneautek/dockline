import { Router } from 'express';
import { byIp, notFound, rateLimit, route } from '../http';
import type { Marine } from '../marine';
import { harbors } from '../../src/data';

// Alerts and buoy readings for one of the app's harbors. Answers come from the server's cache (see server/marine.ts).
export function marineRoutes(marine: Marine): Router {
  const r = Router();
  r.get('/harbors/:id/marine', rateLimit(60, 60_000, byIp), route(async (req, res) => {
    const harbor = harbors.find((h) => h.id === req.params.id);
    if (!harbor) throw notFound('That harbor was not found.');
    res.setHeader('Cache-Control', 'public, max-age=120');
    res.json({ harborId: harbor.id, ...(await marine.forPoint(harbor.coordinates[0], harbor.coordinates[1])) });
  }));
  return r;
}
