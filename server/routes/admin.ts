import { Router } from 'express';
import type { DB } from '../db';
import { nowIso } from '../db';
import type { UserRow } from '../auth';
import { me, requireUser } from '../auth';
import { badRequest, forbidden, notFound, route, str } from '../http';
import type { Mailer } from '../mail';
import { toPosts } from '../shape';
import { deleteAccount, logAdmin, sendAccountEmail } from '../accounts';
import type { NextFunction, Request, Response } from 'express';

function requireAdmin(_req: Request, res: Response, next: NextFunction) {
  if (res.locals.user?.role !== 'admin') return next(forbidden('Admins only.'));
  next();
}

export function adminRoutes(db: DB, dataDir: string, mailer: Mailer): Router {
  const r = Router();
  r.use(requireUser, requireAdmin);

  r.get('/captains', route((_req, res) => {
    const rows = db.prepare(
      `SELECT id, name, email, boat_name, experience, certifications, phone, created_at, updated_at
       FROM users WHERE captain_status = 'pending' ORDER BY updated_at`
    ).all() as any[];
    res.json({
      captains: rows.map((c) => ({
        id: c.id, name: c.name, email: c.email, boatName: c.boat_name, experience: c.experience,
        certifications: c.certifications, phone: c.phone, createdAt: c.created_at, updatedAt: c.updated_at,
      })),
    });
  }));

  // Approve -> verified captain. Reject -> back to crew, marked rejected (they may apply again).
  r.post('/captains/:id/review', route((req, res) => {
    if (typeof req.body?.approve !== 'boolean') throw badRequest('Say whether to approve or reject.');
    const target = db.prepare('SELECT id, name, captain_status FROM users WHERE id = ?').get(req.params.id) as any;
    if (!target) throw notFound();
    if (target.captain_status !== 'pending') throw badRequest('That application is not pending.', 'not_pending');
    const now = nowIso();
    if (req.body.approve) {
      db.prepare(`UPDATE users SET captain_status = 'verified', verified_at = ?, verified_by = ?, updated_at = ? WHERE id = ?`)
        .run(now, me(res).id, now, target.id);
    } else {
      db.prepare(`UPDATE users SET role = 'crew', captain_status = 'rejected', updated_at = ? WHERE id = ?`).run(now, target.id);
    }
    logAdmin(db, me(res), req.body.approve ? 'approve_captain' : 'reject_captain', target.id, target.name);
    res.json({ ok: true });
  }));

  // Messages to the site owner and reported posts.
  r.get('/contact', route((_req, res) => {
    const rows = db.prepare(`SELECT * FROM contact_messages ORDER BY (status = 'new') DESC, created_at DESC LIMIT 200`).all() as any[];
    res.json({
      messages: rows.map((m) => ({
        id: m.id, name: m.name, email: m.email, topic: m.topic, reference: m.reference,
        message: m.message, status: m.status, createdAt: m.created_at,
      })),
    });
  }));

  r.post('/contact/:id/status', route((req, res) => {
    if (typeof req.body?.handled !== 'boolean') throw badRequest('Say whether it is handled.');
    const result = db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(req.body.handled ? 'handled' : 'new', req.params.id);
    if (!result.changes) throw notFound();
    res.json({ ok: true });
  }));

  r.delete('/contact/:id', route((req, res) => {
    if (!db.prepare('DELETE FROM contact_messages WHERE id = ?').run(req.params.id).changes) throw notFound();
    res.json({ ok: true });
  }));

  r.get('/posts/pending', route((_req, res) => {
    const rows = db.prepare(`SELECT * FROM posts WHERE status = 'pending' ORDER BY created_at`).all() as any[];
    res.json({ posts: toPosts(db, rows, me(res).id) });
  }));

  r.post('/posts/:id/approve', route((req, res) => {
    const result = db.prepare(`UPDATE posts SET status = 'approved' WHERE id = ?`).run(req.params.id);
    if (!result.changes) throw notFound();
    res.json({ ok: true });
  }));

  // ------------------------------------------------------------------ people
  const one = (sql: string, ...args: unknown[]) => (db.prepare(sql).get(...args) as { c: number }).c;

  r.get('/overview', route((_req, res) => {
    const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
    res.json({
      users: one('SELECT COUNT(*) c FROM users'),
      newThisWeek: one('SELECT COUNT(*) c FROM users WHERE created_at > ?', weekAgo),
      captains: one(`SELECT COUNT(*) c FROM users WHERE role = 'captain' AND captain_status = 'verified'`),
      pendingCaptains: one(`SELECT COUNT(*) c FROM users WHERE captain_status = 'pending'`),
      suspended: one('SELECT COUNT(*) c FROM users WHERE suspended_at IS NOT NULL'),
      unconfirmed: one('SELECT COUNT(*) c FROM users WHERE email_verified_at IS NULL'),
      openJobs: one(`SELECT COUNT(*) c FROM jobs WHERE status = 'open' AND expires_at > ?`, nowIso()),
      crewProfiles: one('SELECT COUNT(*) c FROM crew_profiles'),
      posts: one(`SELECT COUNT(*) c FROM posts WHERE status = 'approved'`),
    });
  }));

  const USER_FIELDS = `u.id, u.name, u.email, u.role, u.captain_status, u.email_verified_at, u.suspended_at, u.suspended_reason, u.created_at,
    (SELECT COUNT(*) FROM jobs WHERE author_id = u.id) AS job_count,
    (SELECT COUNT(*) FROM crew_profiles WHERE author_id = u.id) AS crew_count,
    (SELECT COUNT(*) FROM posts WHERE author_id = u.id) AS post_count`;
  const toPerson = (u: any) => ({
    id: u.id, name: u.name, email: u.email, role: u.role, captainStatus: u.captain_status,
    emailConfirmed: !!u.email_verified_at, suspended: !!u.suspended_at, suspendedAt: u.suspended_at, suspendedReason: u.suspended_reason,
    createdAt: u.created_at, jobs: u.job_count, crewProfiles: u.crew_count, posts: u.post_count,
  });

  // Search by name or email; `filter` narrows to one group. Newest accounts first.
  r.get('/users', route((req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    const filter = typeof req.query.filter === 'string' ? req.query.filter : 'all';
    const limit = Math.min(Math.max(parseInt(String(req.query.limit ?? '50'), 10) || 50, 1), 100);
    const offset = Math.max(parseInt(String(req.query.offset ?? '0'), 10) || 0, 0);
    const where: string[] = [];
    const args: unknown[] = [];
    if (q) {
      where.push(`(u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\')`);
      const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      args.push(like, like);
    }
    const filters: Record<string, string> = {
      captains: `u.role = 'captain'`,
      pending: `u.captain_status = 'pending'`,
      suspended: 'u.suspended_at IS NOT NULL',
      unconfirmed: 'u.email_verified_at IS NULL',
      admins: `u.role = 'admin'`,
    };
    if (filters[filter]) where.push(filters[filter]);
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = one(`SELECT COUNT(*) c FROM users u ${clause}`, ...args);
    const rows = db.prepare(`SELECT ${USER_FIELDS} FROM users u ${clause} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`).all(...args, limit, offset);
    res.json({ total, users: rows.map(toPerson) });
  }));

  // One person with their content, so an admin can see what they are acting on.
  r.get('/users/:id', route((req, res) => {
    const u = db.prepare(`SELECT ${USER_FIELDS}, u.boat_name, u.phone, u.bio FROM users u WHERE u.id = ?`).get(req.params.id) as any;
    if (!u) throw notFound();
    const jobs = db.prepare('SELECT id, title, boat_name, status, expires_at, posted_at FROM jobs WHERE author_id = ? ORDER BY posted_at DESC LIMIT 25').all(u.id) as any[];
    const crew = db.prepare('SELECT id, name, posted_at FROM crew_profiles WHERE author_id = ? ORDER BY posted_at DESC LIMIT 25').all(u.id) as any[];
    const posts = db.prepare('SELECT id, content, status, is_repost, created_at FROM posts WHERE author_id = ? ORDER BY created_at DESC LIMIT 25').all(u.id) as any[];
    const log = db.prepare('SELECT admin_name, action, detail, created_at FROM admin_log WHERE target_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 20').all(u.id) as any[];
    res.json({
      user: {
        ...toPerson(u), boatName: u.boat_name, phone: u.phone, bio: u.bio,
        applicationsSent: one(`SELECT COUNT(*) c FROM messages WHERE from_id = ? AND type = 'job_application'`, u.id),
        reports: one(`SELECT COUNT(*) c FROM contact_messages WHERE topic = 'report' AND reference IN (SELECT id FROM posts WHERE author_id = ?)`, u.id),
      },
      jobs: jobs.map((j) => ({ id: j.id, title: j.title, boatName: j.boat_name, status: j.status === 'open' && j.expires_at <= nowIso() ? 'expired' : j.status, postedAt: j.posted_at })),
      crew: crew.map((c) => ({ id: c.id, name: c.name, postedAt: c.posted_at })),
      posts: posts.map((p) => ({ id: p.id, content: p.content.slice(0, 160), status: p.status, isRepost: !!p.is_repost, createdAt: p.created_at })),
      log: log.map((l) => ({ admin: l.admin_name, action: l.action, detail: l.detail, at: l.created_at })),
    });
  }));

  // The person an action is aimed at: not yourself, and not another admin (admins are made and removed from the server console).
  const target = (req: Request, res: Response): UserRow => {
    const t = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id) as UserRow | undefined;
    if (!t) throw notFound();
    if (t.id === me(res).id) throw badRequest("You can't do that to your own account.", 'self');
    if (t.role === 'admin') throw forbidden('Admin accounts can only be changed from the server (npm run admin).');
    return t;
  };

  r.post('/users/:id/suspend', route((req, res) => {
    const t = target(req, res);
    if (t.suspended_at) throw badRequest('That account is already suspended.', 'already_suspended');
    const reason = str(req.body?.reason, 'Reason', { max: 300, optional: true });
    db.transaction(() => {
      db.prepare('UPDATE users SET suspended_at = ?, suspended_reason = ?, updated_at = ? WHERE id = ?').run(nowIso(), reason, nowIso(), t.id);
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(t.id); // signed out everywhere, now
      logAdmin(db, me(res), 'suspend', t.id, t.name, reason);
    })();
    sendAccountEmail(mailer, t.email, 'Your Dockline account has been suspended',
      `Hi ${t.name},\n\nA Dockline administrator has suspended your account${reason ? `: ${/[.!?]$/.test(reason) ? reason : `${reason}.`}` : '.'}\n\n` +
      `While it is suspended you can't sign in and your listings and posts are hidden. If you think this is a mistake, use ${mailer.appUrl}/contact.\n`);
    res.json({ ok: true });
  }));

  r.post('/users/:id/unsuspend', route((req, res) => {
    const t = target(req, res);
    if (!t.suspended_at) throw badRequest('That account is not suspended.', 'not_suspended');
    db.prepare('UPDATE users SET suspended_at = NULL, suspended_reason = NULL, updated_at = ? WHERE id = ?').run(nowIso(), t.id);
    logAdmin(db, me(res), 'unsuspend', t.id, t.name);
    sendAccountEmail(mailer, t.email, 'Your Dockline account is active again',
      `Hi ${t.name},\n\nYour Dockline account is active again. You can sign in at ${mailer.appUrl}/login and your listings and posts are visible.\n`);
    res.json({ ok: true });
  }));

  // Takes captain status away (it can be applied for again) and closes that captain's open jobs.
  r.post('/users/:id/revoke-captain', route((req, res) => {
    const t = target(req, res);
    if (t.role !== 'captain') throw badRequest('That person is not a captain.', 'not_captain');
    db.transaction(() => {
      db.prepare(`UPDATE users SET role = 'crew', captain_status = 'rejected', updated_at = ? WHERE id = ?`).run(nowIso(), t.id);
      db.prepare(`UPDATE jobs SET status = 'closed', updated_at = ? WHERE author_id = ? AND status = 'open'`).run(nowIso(), t.id);
      logAdmin(db, me(res), 'revoke_captain', t.id, t.name);
    })();
    res.json({ ok: true });
  }));

  // Deletes the account and everything on it. The admin has to type the person's email, so the wrong row can't be clicked through.
  r.post('/users/:id/delete', route((req, res) => {
    const t = target(req, res);
    if (typeof req.body?.confirm !== 'string' || req.body.confirm.trim().toLowerCase() !== t.email.toLowerCase()) {
      throw badRequest("Type the person's email address to confirm.", 'confirm_required');
    }
    logAdmin(db, me(res), 'delete_account', t.id, `${t.name} <${t.email}>`);
    deleteAccount(req.app, db, dataDir, t.id);
    sendAccountEmail(mailer, t.email, 'Your Dockline account was removed',
      `Hi ${t.name},\n\nA Dockline administrator removed your account and its content. If you think this is a mistake, use ${mailer.appUrl}/contact.\n`);
    res.json({ ok: true });
  }));

  r.get('/log', route((_req, res) => {
    const rows = db.prepare('SELECT * FROM admin_log ORDER BY created_at DESC, rowid DESC LIMIT 100').all() as any[];
    res.json({ entries: rows.map((l) => ({ id: l.id, admin: l.admin_name, action: l.action, targetId: l.target_id, target: l.target_label, detail: l.detail, at: l.created_at })) });
  }));

  return r;
}
