import crypto from 'node:crypto';
import { Router } from 'express';
import type { DB } from '../db';
import { nowIso } from '../db';
import { isAdmin, isApprovedCaptain, me, requireUser, requireVerified } from '../auth';
import {
  badRequest, bool, byUser, conflict, forbidden, httpUrl, isObject, notFound, oneOf, rateLimit, route, str,
} from '../http';
import { toMessage, toPosts } from '../shape';
import { claimUpload, releaseUpload, uploadIdFromUrl } from '../uploads';
import { notifyUser } from '../notify';
import { isSuspended, noteRemoval, notSuspended } from '../accounts';
import { recordEngagement, retractEngagement } from '../reviews';

export function socialRoutes(db: DB, dataDir: string): Router {
  const r = Router();

  // ================================================================== messages
  // A message plus how many replies it has and how many of them the viewer hasn't read (the viewer's id is the one parameter).
  const MSG_SELECT = `SELECT m.*,
    (SELECT COUNT(*) FROM message_replies r WHERE r.message_id = m.id) AS reply_count,
    (SELECT COUNT(*) FROM message_replies r WHERE r.message_id = m.id AND r.to_id = ? AND r.is_read = 0) AS unread_replies
    FROM messages m`;
  r.post('/messages', requireUser, requireVerified, rateLimit(30, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const b = req.body ?? {};
    const type = oneOf(b.type, 'Message type', ['job_application', 'recruit_offer'] as const);
    const message = str(b.message, 'Message', { max: 2000 });
    const id = crypto.randomUUID();
    const fromName = str(b.name, 'Name', { max: 100, optional: true }) ?? u.name;

    if (type === 'job_application') {
      const job = db.prepare('SELECT id, author_id, title, boat_name, status, expires_at FROM jobs WHERE id = ?').get(b.jobId) as any;
      if (!job) throw notFound('That job no longer exists.');
      if (job.status !== 'open' || job.expires_at <= nowIso() || isSuspended(db, job.author_id)) throw conflict('That position is no longer open.', 'job_closed');
      if (job.author_id === u.id) throw badRequest("You can't apply to your own job.", 'own_job');
      const owner = db.prepare('SELECT name FROM users WHERE id = ?').get(job.author_id) as { name: string };
      try {
        db.prepare(
          `INSERT INTO messages (id, from_id, to_id, type, from_name, from_email, to_name, job_id, job_title, boat_name, experience, message, created_at)
           VALUES (?, ?, ?, 'job_application', ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(id, u.id, job.author_id, fromName, u.email, owner.name, job.id, job.title, job.boat_name,
              str(b.experience, 'Experience', { max: 60, optional: true }), message, nowIso());
      } catch (e: any) {
        if (String(e.code).startsWith('SQLITE_CONSTRAINT')) throw conflict('You already applied to this job.', 'already_applied');
        throw e;
      }
    } else {
      if (!isApprovedCaptain(u)) throw forbidden('Only approved captains can send recruitment offers.');
      const crew = db.prepare('SELECT id, author_id, name FROM crew_profiles WHERE id = ?').get(b.crewId) as any;
      if (!crew) throw notFound('That profile no longer exists.');
      if (crew.author_id === u.id) throw badRequest("You can't recruit yourself.", 'own_profile');
      if (isSuspended(db, crew.author_id)) throw notFound('That profile no longer exists.');
      db.prepare(
        `INSERT INTO messages (id, from_id, to_id, type, from_name, from_email, to_name, boat_name, position, message, created_at)
         VALUES (?, ?, ?, 'recruit_offer', ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, u.id, crew.author_id, fromName, u.email, crew.name, str(b.boatName, 'Vessel name', { max: 100 }),
            str(b.position, 'Position', { max: 100 }), message, nowIso());
    }
    const sent = db.prepare(`${MSG_SELECT} WHERE m.id = ?`).get(u.id, id) as any;
    notifyUser(req.app, db, sent.to_id,
      type === 'job_application' ? `${fromName} applied for ${sent.job_title}` : `${fromName} sent you a crew offer`,
      type === 'job_application'
        ? `${fromName} applied for your position "${sent.job_title}" (F/V ${sent.boat_name}).`
        : `Capt. ${fromName} of F/V ${sent.boat_name} would like you for the position "${sent.position}".`);
    res.status(201).json({ message: toMessage(sent) });
  }));

  r.get('/messages/inbox', requireUser, route((_req, res) => {
    const u = me(res);
    const rows = db.prepare(`${MSG_SELECT} WHERE m.to_id = ? ORDER BY m.created_at DESC LIMIT 200`).all(u.id, u.id) as any[];
    res.json({ messages: rows.map(toMessage) });
  }));

  // Everything I have sent: my job applications, and (for captains) the offers I made to crew.
  r.get('/messages/sent', requireUser, route((_req, res) => {
    const u = me(res);
    const rows = db.prepare(`${MSG_SELECT} WHERE m.from_id = ? ORDER BY m.created_at DESC LIMIT 200`).all(u.id, u.id) as any[];
    res.json({ messages: rows.map(toMessage) });
  }));

  r.get('/messages/applications', requireUser, route((_req, res) => {
    const u = me(res);
    const rows = db.prepare(`${MSG_SELECT} WHERE m.from_id = ? AND m.type = 'job_application' ORDER BY m.created_at DESC LIMIT 200`).all(u.id, u.id) as any[];
    res.json({ messages: rows.map(toMessage) });
  }));

  // The person an application or offer was sent TO decides what happens with it, and the sender is told.
  const STATUSES = { job_application: ['new', 'shortlisted', 'declined', 'hired'], recruit_offer: ['new', 'accepted', 'declined'] } as const;
  r.post('/messages/:id/status', requireUser, rateLimit(120, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const msg = db.prepare('SELECT * FROM messages WHERE id = ? AND to_id = ?').get(req.params.id, u.id) as any;
    if (!msg) throw notFound();
    const status = oneOf(req.body?.status, 'Status', STATUSES[msg.type as keyof typeof STATUSES]);
    if (status !== msg.status) {
      db.prepare('UPDATE messages SET status = ?, status_at = ?, is_read = 1 WHERE id = ?').run(status, nowIso(), msg.id);
      // "Hired" or "accepted" means the two people are matched, which is what lets them review each other.
      if (status === 'hired' || status === 'accepted') recordEngagement(db, msg);
      else retractEngagement(db, msg.id);
      if (status !== 'new') {
        const app = msg.type === 'job_application';
        const text = app
          ? { shortlisted: `${msg.to_name} has put you on the shortlist for "${msg.job_title}".`,
              declined: `${msg.to_name} has declined your application for "${msg.job_title}".`,
              hired: `${msg.to_name} has hired you for "${msg.job_title}". Congratulations!` }[status as string]
          : { accepted: `${msg.to_name} accepted your crew offer for F/V ${msg.boat_name}.`,
              declined: `${msg.to_name} declined your crew offer for F/V ${msg.boat_name}.` }[status as string];
        notifyUser(req.app, db, msg.from_id, app ? `Update on your application: ${msg.job_title}` : 'Update on your crew offer',
          text!, app ? '/hub?tab=applications' : '/hub?tab=notifications');
      }
    }
    res.json({ message: toMessage(db.prepare(`${MSG_SELECT} WHERE m.id = ?`).get(u.id, msg.id) as any) });
  }));

  // A conversation under each application or offer, between the two people it involves.
  const participantMessage = (id: string, userId: string) => {
    const msg = db.prepare('SELECT * FROM messages WHERE id = ? AND (from_id = ? OR to_id = ?)').get(id, userId, userId) as any;
    if (!msg) throw notFound();
    return msg;
  };

  r.get('/messages/:id/replies', requireUser, route((req, res) => {
    const u = me(res);
    const msg = participantMessage(req.params.id, u.id);
    db.prepare('UPDATE message_replies SET is_read = 1 WHERE message_id = ? AND to_id = ?').run(msg.id, u.id);
    const rows = db.prepare('SELECT * FROM message_replies WHERE message_id = ? ORDER BY created_at').all(msg.id) as any[];
    res.json({ replies: rows.map((x) => ({ id: x.id, fromId: x.from_id, fromName: x.from_name, body: x.body, createdAt: x.created_at, mine: x.from_id === u.id })) });
  }));

  r.post('/messages/:id/replies', requireUser, requireVerified, rateLimit(60, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const msg = participantMessage(req.params.id, u.id);
    const body = str(req.body?.body, 'Reply', { max: 2000 });
    const toId = msg.from_id === u.id ? msg.to_id : msg.from_id;
    const id = crypto.randomUUID();
    db.prepare('INSERT INTO message_replies (id, message_id, from_id, to_id, from_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(id, msg.id, u.id, toId, u.name, body, nowIso());
    const about = msg.type === 'job_application' ? `the application for "${msg.job_title}"` : `the crew offer for F/V ${msg.boat_name}`;
    notifyUser(req.app, db, toId, `${u.name} replied to ${about}`, `${u.name} sent you a reply about ${about}.`,
      msg.from_id === toId ? '/hub?tab=applications' : '/hub?tab=notifications');
    res.status(201).json({ reply: { id, fromId: u.id, fromName: u.name, body, createdAt: nowIso(), mine: true } });
  }));

  r.post('/messages/:id/read', requireUser, route((req, res) => {
    const result = db.prepare('UPDATE messages SET is_read = 1 WHERE id = ? AND to_id = ?').run(req.params.id, me(res).id);
    if (!result.changes) throw notFound();
    res.json({ ok: true });
  }));

  r.delete('/messages/:id', requireUser, route((req, res) => {
    const u = me(res);
    const result = db.prepare('DELETE FROM messages WHERE id = ? AND (to_id = ? OR from_id = ?)').run(req.params.id, u.id, u.id);
    if (!result.changes) throw notFound();
    res.json({ ok: true });
  }));

  // ================================================================== posts (The Loop)
  const POST_ROLE = (role: string) => role.toUpperCase();

  r.get('/posts', route((req, res) => {
    const viewer = res.locals.user;
    const limit = Math.min(Math.max(parseInt(String(req.query.limit ?? '100'), 10) || 100, 1), 200);
    const rows = isAdmin(viewer)
      ? db.prepare('SELECT * FROM posts ORDER BY created_at DESC LIMIT ?').all(limit)
      : db.prepare(`SELECT * FROM posts p WHERE (p.status = 'approved' AND ${notSuspended('p.author_id')}) OR p.author_id = ? ORDER BY p.created_at DESC LIMIT ?`).all(viewer?.id ?? '', limit);
    res.json({ posts: toPosts(db, rows as any[], viewer?.id ?? null) });
  }));

  // One post by id: what a shared link opens.
  r.get('/posts/:id', route((req, res) => {
    const viewer = res.locals.user;
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id) as any;
    if (!post || (post.status !== 'approved' && post.author_id !== viewer?.id && !isAdmin(viewer))) throw notFound('That post is no longer available.');
    if (!isAdmin(viewer) && isSuspended(db, post.author_id)) throw notFound('That post is no longer available.');
    res.json({ post: toPosts(db, [post], viewer?.id ?? null)[0] });
  }));

  const loadVisiblePost = (id: string, viewer: any) => {
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(id) as any;
    if (!post || (post.status !== 'approved' && post.author_id !== viewer.id && !isAdmin(viewer))) throw notFound('That post is no longer available.');
    if (!isAdmin(viewer) && isSuspended(db, post.author_id)) throw notFound('That post is no longer available.');
    return post;
  };
  const sendPost = (res: any, id: string, status = 200) => {
    const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(id) as any;
    res.status(status).json({ post: toPosts(db, [row], me(res).id)[0] });
  };

  r.post('/posts', requireUser, requireVerified, rateLimit(30, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const b = req.body ?? {};
    const content = str(b.content, 'Post', { max: 3000, optional: true }) ?? '';

    // Who a post is "from" is decided here, never taken from the browser. Only admins can publish as a news source.
    let authorName = u.name;
    let authorRole = POST_ROLE(u.role);
    if (isObject(b.publisher)) {
      if (!isAdmin(u)) throw forbidden('Only admins can publish as a news source.');
      authorName = str(b.publisher.name, 'Publisher', { max: 100 });
      authorRole = 'PUBLISHER';
    }

    const tags = Array.isArray(b.tags) ? b.tags.slice(0, 12).map((t: unknown) => String(t).replace(/[^\w]/g, '').slice(0, 40)).filter(Boolean) : [];
    const vhf = str(b.vhfChannel, 'VHF channel', { max: 3, optional: true });
    if (vhf && !/^\d{1,2}[A-Za-z]?$/.test(vhf)) throw badRequest('Enter a valid VHF channel.');

    let imageUrl: string | null = null;
    if (b.imageUploadId) imageUrl = `/uploads/${claimUpload(db, b.imageUploadId, u.id, 'image').id}`;
    else if (b.imageUrl) imageUrl = httpUrl(b.imageUrl, 'Image address');
    const linkUrl = httpUrl(b.linkUrl, 'Link');

    let priceData: string | null = null;
    const isPriceReport = bool(b.isPriceReport);
    if (isPriceReport) {
      if (!isObject(b.priceData)) throw badRequest('Enter the species and price.');
      priceData = JSON.stringify({
        species: str(b.priceData.species, 'Species', { max: 80 }),
        price: str(b.priceData.price, 'Price', { max: 30 }),
        market: str(b.priceData.market, 'Buyer', { max: 80, optional: true }) ?? 'Local Offloader',
        location: str(b.priceData.location, 'Location', { max: 80 }),
        trend: oneOf(b.priceData.trend ?? 'FIRM', 'Trend', ['RISING', 'FIRM', 'EASING'] as const),
      });
    }

    // A quote embeds a snapshot the server takes itself, so a quote can't be forged.
    let quotePost: string | null = null;
    if (b.quotePostId) {
      const q = loadVisiblePost(String(b.quotePostId), u);
      quotePost = JSON.stringify({
        id: q.id, authorName: q.author_name, authorRole: q.author_role, authorAvatar: q.author_avatar ?? null,
        content: q.content, imageUrl: q.image_url ?? null, postedAt: q.created_at,
      });
    }

    if (!content && !imageUrl && !priceData && !quotePost && !vhf) throw badRequest('Write something, add a photo, or report a price.');

    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO posts (id, author_id, author_name, author_role, author_avatar, content, tags, vhf_channel, image_url, link_url,
         is_price_report, price_data, quote_post, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?)`
    ).run(id, u.id, authorName, authorRole, u.avatar_url, content, JSON.stringify(tags), vhf, imageUrl, linkUrl,
          isPriceReport ? 1 : 0, priceData, quotePost, nowIso());
    sendPost(res, id, 201);
  }));

  r.patch('/posts/:id', requireUser, route((req, res) => {
    const u = me(res);
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id) as any;
    if (!post) throw notFound();
    if (post.author_id !== u.id && !isAdmin(u)) throw forbidden();
    db.prepare('UPDATE posts SET content = ? WHERE id = ?').run(str(req.body?.content, 'Post', { max: 3000 }), post.id);
    sendPost(res, post.id);
  }));

  // ------------------------------------------------------------------ saved posts (a bookmark list that follows the account)
  const MAX_SAVED_POSTS = 500;
  r.get('/saved-posts', requireUser, route((_req, res) => {
    const u = me(res);
    const rows = db.prepare(
      `SELECT p.* FROM saved_posts s JOIN posts p ON p.id = s.post_id
       WHERE s.user_id = ? AND ((p.status = 'approved' AND ${notSuspended('p.author_id')}) OR p.author_id = ?)
       ORDER BY s.saved_at DESC LIMIT ?`
    ).all(u.id, u.id, MAX_SAVED_POSTS) as any[];
    res.json({ posts: toPosts(db, rows, u.id) });
  }));

  r.put('/saved-posts/:id', requireUser, rateLimit(120, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const post = loadVisiblePost(req.params.id, u);
    const count = (db.prepare('SELECT COUNT(*) c FROM saved_posts WHERE user_id = ?').get(u.id) as { c: number }).c;
    if (count >= MAX_SAVED_POSTS && !db.prepare('SELECT 1 FROM saved_posts WHERE user_id = ? AND post_id = ?').get(u.id, post.id)) {
      throw badRequest(`You can keep up to ${MAX_SAVED_POSTS} saved posts. Remove some to save more.`);
    }
    db.prepare('INSERT INTO saved_posts (user_id, post_id, saved_at) VALUES (?, ?, ?) ON CONFLICT(user_id, post_id) DO NOTHING').run(u.id, post.id, nowIso());
    res.json({ ok: true });
  }));

  r.delete('/saved-posts/:id', requireUser, route((req, res) => {
    db.prepare('DELETE FROM saved_posts WHERE user_id = ? AND post_id = ?').run(me(res).id, req.params.id);
    res.json({ ok: true });
  }));

  r.delete('/posts/:id', requireUser, route((req, res) => {
    const u = me(res);
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id) as any;
    if (!post) throw notFound();
    if (post.author_id !== u.id && !isAdmin(u)) throw forbidden();
    db.prepare('DELETE FROM posts WHERE id = ?').run(post.id);
    releaseUpload(db, dataDir, uploadIdFromUrl(post.image_url));
    if (post.author_id !== u.id) noteRemoval(req.app, db, u, post.author_id, 'post', post.content.slice(0, 60) || 'your post', post.id);
    res.json({ ok: true });
  }));

  // Toggles the signed-in user's like.
  r.post('/posts/:id/like', requireUser, rateLimit(120, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const post = loadVisiblePost(req.params.id, u);
    const removed = db.prepare('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?').run(post.id, u.id).changes;
    if (!removed) db.prepare('INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)').run(post.id, u.id);
    const likes = (db.prepare('SELECT COUNT(*) c FROM post_likes WHERE post_id = ?').get(post.id) as { c: number }).c;
    res.json({ liked: !removed, likes });
  }));

  r.post('/posts/:id/replies', requireUser, requireVerified, rateLimit(60, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const post = loadVisiblePost(req.params.id, u);
    db.prepare(
      `INSERT INTO post_replies (id, post_id, author_id, author_name, author_role, author_avatar, content, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(crypto.randomUUID(), post.id, u.id, u.name, POST_ROLE(u.role), u.avatar_url, str(req.body?.content, 'Reply', { max: 1000 }), nowIso());
    sendPost(res, post.id, 201);
  }));

  // One repost per person per original post. Reposting a repost credits the original author.
  r.post('/posts/:id/repost', requireUser, requireVerified, rateLimit(30, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const target = loadVisiblePost(req.params.id, u);
    const originalId = target.is_repost && target.repost_of ? target.repost_of : target.id;
    const original = db.prepare('SELECT * FROM posts WHERE id = ?').get(originalId) as any ?? target;
    if (db.prepare('SELECT 1 FROM posts WHERE author_id = ? AND is_repost = 1 AND repost_of = ?').get(u.id, original.id)) {
      throw conflict('You have already reposted this.', 'already_reposted');
    }
    const id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO posts (id, author_id, author_name, author_role, author_avatar, content, tags, vhf_channel, image_url, link_url,
         is_price_report, price_data, quote_post, status, is_repost, repost_of, reposted_from, reposted_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', 1, ?, ?, ?, ?)`
    ).run(id, u.id, u.name, POST_ROLE(u.role), u.avatar_url, original.content, original.tags, original.vhf_channel, original.image_url,
          original.link_url, original.is_price_report, original.price_data, original.quote_post, original.id, original.author_name, u.name, nowIso());
    sendPost(res, id, 201);
  }));

  return r;
}
