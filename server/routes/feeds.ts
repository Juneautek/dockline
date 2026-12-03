import { Router } from 'express';
import { byIp, rateLimit } from '../http';
import { getFeed, isFeedId } from '../feeds';

export function feedRoutes(): Router {
  const r = Router();
  // Upstream answers are cached, so a generous per-IP limit is cheap.
  r.get('/:id', rateLimit(120, 60_000, byIp), async (req, res) => {
    const id = req.params.id;
    if (!isFeedId(id)) return res.status(404).json({ error: 'unknown_feed', message: 'Unknown feed.' });
    try {
      const { items, stale } = await getFeed(id);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json({ status: 'ok', stale, items });
    } catch (err) {
      console.warn(`[feeds] ${id} unavailable:`, err instanceof Error ? err.message : err);
      res.status(502).json({ status: 'error', error: 'feed_unavailable', message: 'That feed is unavailable right now.' });
    }
  });
  return r;
}
