import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { DB } from './db';
import { nowIso } from './db';
import {
  badRequest, byIp, conflict, forbidden, HttpError, parseCookies, rateLimit, route, str, unauthorized,
} from './http';
import type { Mailer } from './mail';
import { dropAllTokens, dropTokens, findToken, sendEmailChangeEmails, sendEmailChangedNotice, sendResetEmail, sendVerificationEmail } from './emailTokens';

const scrypt = promisify(crypto.scrypt) as (pw: string, salt: Buffer, len: number, opts: crypto.ScryptOptions) => Promise<Buffer>;

// ---------------------------------------------------------------- passwords
// scrypt with a random salt per password. The stored string carries its own parameters, so they
// can be raised later without locking anyone out.
const SCRYPT = { N: 16384, r: 8, p: 1 };

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await scrypt(password, Buffer.from(salt, 'base64'), expected.length, { N: +n, r: +r, p: +p });
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

// Used when the email is unknown, so "no such account" costs the same time as "wrong password".
const DUMMY_HASH = `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${Buffer.alloc(16).toString('base64')}$${Buffer.alloc(64).toString('base64')}`;

// ---------------------------------------------------------------- sessions
export const SESSION_COOKIE = 'dl_session';
const SESSION_DAYS = 30;
const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export interface UserRow {
  id: string; email: string; password_hash: string; name: string;
  role: 'crew' | 'captain' | 'vendor' | 'admin';
  captain_status: 'pending' | 'verified' | 'rejected' | null;
  boat_name: string | null; experience: string | null; certifications: string | null; phone: string | null;
  hide_phone: number; bio: string | null; avatar_url: string | null;
  created_at: string; updated_at: string; verified_at: string | null; verified_by: string | null;
  email_verified_at: string | null;
  notify_email: number;
  notify_reminders: number;
  suspended_at: string | null; suspended_reason: string | null;
}

// Only the token's hash is stored, so a copy of the database can't be used to hijack a session.
export function createSession(db: DB, userId: string): { token: string; expires: Date } {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(sha256(token), userId, nowIso(), expires.toISOString());
  return { token, expires };
}

function setSessionCookie(req: Request, res: Response, token: string, expires: Date) {
  const attrs = [`${SESSION_COOKIE}=${token}`, 'HttpOnly', 'Path=/', 'SameSite=Lax', `Expires=${expires.toUTCString()}`];
  if (req.secure) attrs.push('Secure');
  res.append('Set-Cookie', attrs.join('; '));
}

const clearSessionCookie = (res: Response) =>
  res.append('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT`);

// Looks up the signed-in user, if any, for every request.
export function attachUser(db: DB) {
  const find = db.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? AND u.suspended_at IS NULL`
  );
  return (req: Request, res: Response, next: NextFunction) => {
    const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
    res.locals.user = token ? (find.get(sha256(token), nowIso()) as UserRow | undefined) ?? null : null;
    res.locals.sessionToken = token ?? null;
    next();
  };
}

// State-changing requests must carry a header a cross-site page can't add without our permission
// (CORS is not enabled), and any Origin sent must be this site. This stops other websites from
// making a signed-in visitor's browser act on Dockline.
export function csrfGuard(req: Request, _res: Response, next: NextFunction) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  if (req.headers['x-requested-with'] !== 'dockline') return next(forbidden('Missing request header.'));
  const origin = req.headers.origin;
  if (origin) {
    let host = '';
    try { host = new URL(origin).host; } catch { /* falls through to refusal */ }
    if (host !== req.headers.host) return next(forbidden('Cross-site request refused.'));
  }
  next();
}

export function requireUser(_req: Request, res: Response, next: NextFunction) {
  if (!res.locals.user) return next(unauthorized());
  next();
}

export const me = (res: Response): UserRow => res.locals.user as UserRow;

// When the site can really send email, posting and messaging need a confirmed address. That keeps throwaway
// and mistyped addresses out, and means a captain's applicants can actually be answered.
export function requireVerified(req: Request, res: Response, next: NextFunction) {
  const u = res.locals.user as UserRow | null;
  const mailer = req.app.get('mailer') as Mailer | undefined;
  if (u && mailer?.mode === 'smtp' && !u.email_verified_at && u.role !== 'admin') {
    return next(new HttpError(403, 'email_unverified', 'Please confirm your email address first. We sent you a link; you can ask for a new one from the banner at the top of the page.'));
  }
  next();
}

// A reason typed by an admin, ended with a full stop so it can sit in the middle of a message.
const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

export const isAdmin = (u: UserRow | null | undefined) => u?.role === 'admin';
// Admins, and captains an admin has approved, may post jobs and recruit crew.
export const isApprovedCaptain = (u: UserRow | null | undefined) =>
  !!u && (u.role === 'admin' || (u.role === 'captain' && u.captain_status === 'verified'));

export function publicUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    captainStatus: u.captain_status,
    avatarUrl: u.avatar_url,
    emailVerified: !!u.email_verified_at,
  };
}

// ---------------------------------------------------------------- routes
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function authRoutes(db: DB, mailer: Mailer): Router {
  const r = Router();

  const perIpRegister = rateLimit(10, 3600_000, byIp);
  const perIpLogin = rateLimit(30, 15 * 60_000, byIp);
  const perEmailLogin = rateLimit(10, 15 * 60_000, (req) => {
    const e = (req.body as { email?: unknown } | undefined)?.email;
    return typeof e === 'string' ? `login:${e.trim().toLowerCase()}` : null;
  });

  r.post('/register', perIpRegister, route(async (req, res) => {
    const body = req.body ?? {};
    const email = str(body.email, 'Email', { max: 254 }).toLowerCase();
    if (!EMAIL.test(email)) throw badRequest('Enter a valid email address.');
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8) throw badRequest('Choose a password with at least 8 characters.', 'weak_password');
    if (password.length > 128) throw badRequest('That password is too long (at most 128 characters).', 'weak_password');
    const name = str(body.name, 'Name', { max: 100 });

    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
      throw conflict('That email already has an account. Sign in instead.', 'email_taken');
    }
    const id = crypto.randomUUID();
    const now = nowIso();
    db.prepare(
      `INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at) VALUES (?, ?, ?, ?, 'crew', ?, ?)`
    ).run(id, email, await hashPassword(password), name, now, now);

    const { token, expires } = createSession(db, id);
    setSessionCookie(req, res, token, expires);
    if (mailer.mode !== 'off') {
      sendVerificationEmail(db, mailer, { id, email, name }).catch((e) => console.error('[mail] verification email failed:', e?.message ?? e));
    }
    res.status(201).json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow) });
  }));

  r.post('/login', perIpLogin, perEmailLogin, route(async (req, res) => {
    const email = str(req.body?.email, 'Email', { max: 254 }).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
    const ok = await verifyPassword(password.slice(0, 128), user?.password_hash ?? DUMMY_HASH);
    if (!user || !ok) throw new HttpError(401, 'bad_credentials', 'That email and password do not match.');
    // Said only after the password is right, so it can't be used to find out who has an account.
    if (user.suspended_at) {
      throw new HttpError(403, 'suspended', `This account has been suspended${user.suspended_reason ? `: ${sentence(user.suspended_reason)}` : '.'} If you think that is a mistake, use the Contact page.`);
    }

    const { token, expires } = createSession(db, user.id);
    setSessionCookie(req, res, token, expires);
    res.json({ user: publicUser(user) });
  }));

  r.post('/logout', route((req, res) => {
    const token = res.locals.sessionToken as string | null;
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
    clearSessionCookie(res);
    res.json({ ok: true });
  }));

  r.get('/me', route((_req, res) => {
    res.json({
      user: res.locals.user ? publicUser(res.locals.user as UserRow) : null,
      mail: { enabled: mailer.mode !== 'off', verificationRequired: mailer.mode === 'smtp' },
    });
  }));

  // ---- confirming an email address
  const mailOff = () => new HttpError(503, 'mail_off', 'Email is not set up on this site yet. Please contact the site owner.');

  r.post('/verify/send', requireUser, rateLimit(5, 3600_000, (_req, res) => `vsend:${res.locals.user?.id}`), route(async (_req, res) => {
    const user = me(res);
    if (user.email_verified_at) return res.json({ ok: true, alreadyVerified: true });
    if (mailer.mode === 'off') throw mailOff();
    try {
      await sendVerificationEmail(db, mailer, user);
    } catch (e: any) {
      console.error('[mail] verification email failed:', e?.message ?? e);
      throw new HttpError(502, 'mail_failed', "We couldn't send that email right now. Try again in a few minutes.");
    }
    res.json({ ok: true });
  }));

  // A POST, so mail scanners that "click" links in messages can't use the link up.
  r.post('/verify', rateLimit(30, 15 * 60_000, byIp), route((req, res) => {
    const found = findToken(db, req.body?.token, 'verify');
    const user = found && (db.prepare('SELECT id, email FROM users WHERE id = ?').get(found.user_id) as { id: string; email: string } | undefined);
    if (!found || !user || user.email.toLowerCase() !== found.email.toLowerCase()) {
      throw new HttpError(400, 'invalid_token', 'That link has expired or was already used. Sign in and ask for a new one.');
    }
    db.prepare('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?').run(nowIso(), nowIso(), user.id);
    dropTokens(db, user.id, 'verify');
    res.json({ ok: true });
  }));

  // ---- changing the email address
  // Needs the current password, then a link sent to the NEW address. The account keeps its old email until that link is used.
  r.post('/email/change', requireUser, rateLimit(5, 3600_000, (_req, res) => `echange:${res.locals.user?.id}`), route(async (req, res) => {
    const user = me(res);
    if (mailer.mode === 'off') throw mailOff();
    const current = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!(await verifyPassword(current.slice(0, 128), user.password_hash))) {
      throw new HttpError(400, 'bad_credentials', 'Your password is not correct.');
    }
    const newEmail = str(req.body?.newEmail, 'New email', { max: 254 }).toLowerCase();
    if (!EMAIL.test(newEmail)) throw badRequest('Enter a valid email address.');
    if (newEmail === user.email.toLowerCase()) throw badRequest('That is already your email address.');
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(newEmail)) {
      throw conflict('That email already has a Dockline account.', 'email_taken');
    }
    try {
      await sendEmailChangeEmails(db, mailer, user, newEmail);
    } catch (e: any) {
      console.error('[mail] email-change email failed:', e?.message ?? e);
      throw new HttpError(502, 'mail_failed', "We couldn't send that email right now. Try again in a few minutes.");
    }
    res.json({ ok: true });
  }));

  // A POST (like the other links), so mail scanners can't use the link up. Works from any device.
  r.post('/email/confirm', rateLimit(30, 15 * 60_000, byIp), route((req, res) => {
    const found = findToken(db, req.body?.token, 'email_change');
    const user = found && (db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(found.user_id) as { id: string; email: string; name: string } | undefined);
    if (!found || !user) throw new HttpError(400, 'invalid_token', 'That link has expired or was already used. Ask for a new one from your profile.');
    const newEmail = found.email.toLowerCase();
    try {
      db.transaction(() => {
        db.prepare('UPDATE users SET email = ?, email_verified_at = ?, updated_at = ? WHERE id = ?').run(newEmail, nowIso(), nowIso(), user.id);
        dropAllTokens(db, user.id); // anything still pending was for the old address
      })();
    } catch (e: any) {
      if (String(e.code).startsWith('SQLITE_CONSTRAINT')) throw conflict('That email now belongs to another account.', 'email_taken');
      throw e;
    }
    sendEmailChangedNotice(mailer, user.email, user.name, newEmail).catch(() => {});
    res.json({ ok: true, email: newEmail });
  }));

  // ---- forgotten password
  const perIpForgot = rateLimit(10, 3600_000, byIp);
  const perEmailForgot = rateLimit(3, 3600_000, (req) => {
    const e = (req.body as { email?: unknown } | undefined)?.email;
    return typeof e === 'string' ? `forgot:${e.trim().toLowerCase()}` : null;
  });

  // Always answers the same way, so it can't be used to find out who has an account.
  r.post('/forgot', perIpForgot, perEmailForgot, route((req, res) => {
    if (mailer.mode === 'off') throw mailOff();
    const email = str(req.body?.email, 'Email', { max: 254 }).toLowerCase();
    const user = db.prepare('SELECT id, email, name FROM users WHERE email = ?').get(email) as { id: string; email: string; name: string } | undefined;
    if (user) sendResetEmail(db, mailer, user).catch((e) => console.error('[mail] reset email failed:', e?.message ?? e));
    res.json({ ok: true });
  }));

  r.post('/reset', rateLimit(20, 15 * 60_000, byIp), route(async (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) throw badRequest('Choose a password with at least 8 characters.', 'weak_password');
    if (password.length > 128) throw badRequest('That password is too long (at most 128 characters).', 'weak_password');
    const found = findToken(db, req.body?.token, 'reset');
    const user = found && (db.prepare('SELECT id, email FROM users WHERE id = ?').get(found.user_id) as { id: string; email: string } | undefined);
    if (!found || !user || user.email.toLowerCase() !== found.email.toLowerCase()) {
      throw new HttpError(400, 'invalid_token', 'That link has expired or was already used. Ask for a new one.');
    }
    const hash = await hashPassword(password);
    db.transaction(() => {
      // Following the link proves they own the mailbox, so the address counts as confirmed too.
      db.prepare('UPDATE users SET password_hash = ?, email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?')
        .run(hash, nowIso(), nowIso(), user.id);
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id); // whoever had access before is signed out everywhere
      dropTokens(db, user.id, 'reset');
    })();
    res.json({ ok: true });
  }));

  // Changing the password signs every other device out.
  r.post('/password', requireUser, rateLimit(10, 15 * 60_000, (_req, res) => `pw:${res.locals.user?.id}`), route(async (req, res) => {
    const user = me(res);
    const current = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const next = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!(await verifyPassword(current.slice(0, 128), user.password_hash))) {
      throw new HttpError(400, 'bad_credentials', 'Your current password is not correct.');
    }
    if (next.length < 8) throw badRequest('Choose a password with at least 8 characters.', 'weak_password');
    if (next.length > 128) throw badRequest('That password is too long (at most 128 characters).', 'weak_password');

    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(await hashPassword(next), nowIso(), user.id);
    const keep = sha256(res.locals.sessionToken as string);
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(user.id, keep);
    res.json({ ok: true });
  }));

  return r;
}

export function sweepExpiredSessions(db: DB) {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso());
}
