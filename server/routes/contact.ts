import crypto from 'node:crypto';
import { Router } from 'express';
import type { DB } from '../db';
import { nowIso } from '../db';
import { badRequest, byIp, byUser, notFound, oneOf, rateLimit, route, str, unauthorized } from '../http';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function contactRoutes(db: DB): Router {
  const r = Router();

  // Anyone can write to the site owner. Messages are read by admins in the Hub.
  // A hidden "website" field that people never see is filled only by form-spamming bots.
  r.post('/contact', rateLimit(10, 3600_000, byIp), route((req, res) => {
    const b = req.body ?? {};
    if (b.website) return res.status(201).json({ ok: true }); // pretend success; store nothing
    const user = res.locals.user;
    const email = str(b.email ?? user?.email, 'Email', { max: 254 }).toLowerCase();
    if (!EMAIL.test(email)) throw badRequest('Enter a valid email address so we can reply.');
    db.prepare(
      `INSERT INTO contact_messages (id, user_id, name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(crypto.randomUUID(), user?.id ?? null, str(b.name ?? user?.name, 'Name', { max: 100 }), email,
          oneOf(b.topic ?? 'general', 'Topic', ['general', 'bug', 'account'] as const),
          str(b.message, 'Message', { min: 10, max: 3000 }), nowIso());
    res.status(201).json({ ok: true });
  }));

  // Signed-in users can flag a post for the admins.
  r.post('/posts/:id/report', rateLimit(20, 3600_000, byUser), route((req, res) => {
    const user = res.locals.user;
    if (!user) throw unauthorized('Please sign in to report a post.');
    const post = db.prepare('SELECT id, author_name, content FROM posts WHERE id = ?').get(req.params.id) as any;
    if (!post) throw notFound('That post no longer exists.');
    const already = db.prepare(`SELECT 1 FROM contact_messages WHERE topic = 'report' AND reference = ? AND user_id = ?`).get(post.id, user.id);
    if (!already) {
      const reason = str(req.body?.reason, 'Reason', { max: 500, optional: true });
      db.prepare(
        `INSERT INTO contact_messages (id, user_id, name, email, topic, reference, message, created_at) VALUES (?, ?, ?, ?, 'report', ?, ?, ?)`
      ).run(crypto.randomUUID(), user.id, user.name, user.email, post.id,
            `Post by ${post.author_name}: "${String(post.content).slice(0, 200)}"${reason ? `\n\nReason: ${reason}` : ''}`, nowIso());
    }
    res.status(201).json({ ok: true });
  }));

  return r;
}
