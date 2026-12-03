import crypto from 'node:crypto';
import type { DB } from './db';
import { nowIso } from './db';
import type { Mailer } from './mail';

// One-time links for confirming an email address and for resetting a password. Like sessions, only
// the token's hash is stored, so a copy of the database can't be used to take over an account.
export type TokenKind = 'verify' | 'reset' | 'email_change';

const TTL: Record<TokenKind, number> = { verify: 24 * 3600_000, reset: 3600_000, email_change: 3600_000 };
const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export function issueToken(db: DB, userId: string, kind: TokenKind, email: string): string {
  const token = crypto.randomBytes(32).toString('base64url');
  db.transaction(() => {
    db.prepare('DELETE FROM email_tokens WHERE user_id = ? AND kind = ?').run(userId, kind); // only the newest link works
    db.prepare('INSERT INTO email_tokens (token_hash, user_id, kind, email, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(sha256(token), userId, kind, email, nowIso(), new Date(Date.now() + TTL[kind]).toISOString());
  })();
  return token;
}

export function findToken(db: DB, token: unknown, kind: TokenKind): { user_id: string; email: string } | null {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return null;
  return (db.prepare('SELECT user_id, email FROM email_tokens WHERE token_hash = ? AND kind = ? AND expires_at > ?')
    .get(sha256(token), kind, nowIso()) as { user_id: string; email: string } | undefined) ?? null;
}

export const dropTokens = (db: DB, userId: string, kind: TokenKind) =>
  db.prepare('DELETE FROM email_tokens WHERE user_id = ? AND kind = ?').run(userId, kind);

export const dropAllTokens = (db: DB, userId: string) =>
  db.prepare('DELETE FROM email_tokens WHERE user_id = ?').run(userId);

export const sweepExpiredTokens = (db: DB) =>
  db.prepare('DELETE FROM email_tokens WHERE expires_at <= ?').run(nowIso());

interface Recipient { id: string; email: string; name: string }

export async function sendVerificationEmail(db: DB, mailer: Mailer, user: Recipient) {
  const token = issueToken(db, user.id, 'verify', user.email);
  await mailer.send(user.email, 'Confirm your email for Dockline',
    `Hi ${user.name},\n\nConfirm your email address to finish setting up your Dockline account:\n\n` +
    `${mailer.appUrl}/verify-email?token=${token}\n\nThis link works for 24 hours. If you didn't create a Dockline account, you can ignore this email.\n`);
}

export async function sendResetEmail(db: DB, mailer: Mailer, user: Recipient) {
  const token = issueToken(db, user.id, 'reset', user.email);
  await mailer.send(user.email, 'Reset your Dockline password',
    `Hi ${user.name},\n\nSomeone asked to reset the password for this Dockline account. To choose a new one, open:\n\n` +
    `${mailer.appUrl}/reset-password?token=${token}\n\nThis link works for 1 hour and only once. If it wasn't you, ignore this email: your password has not changed.\n`);
}

// The link goes to the NEW address, so only someone who can read that mailbox can claim it. The old address
// is told too, so a hijacked account can't quietly move its email without the real owner hearing about it.
export async function sendEmailChangeEmails(db: DB, mailer: Mailer, user: Recipient, newEmail: string) {
  const token = issueToken(db, user.id, 'email_change', newEmail);
  await mailer.send(newEmail, 'Confirm your new email for Dockline',
    `Hi ${user.name},\n\nTo use this address for your Dockline account, open:\n\n` +
    `${mailer.appUrl}/confirm-email-change?token=${token}\n\nThis link works for 1 hour and only once. Until you open it, your account keeps its current email. If you didn't ask for this, ignore this email.\n`);
  mailer.send(user.email, 'Someone asked to change your Dockline email',
    `Hi ${user.name},\n\nA request was made to change the email on your Dockline account to ${newEmail}. Nothing changes until that new address confirms.\n\n` +
    `If this wasn't you, sign in and change your password, or contact us.\n`).catch(() => {});
}

export const sendEmailChangedNotice = (mailer: Mailer, oldEmail: string, name: string, newEmail: string) =>
  mailer.send(oldEmail, 'Your Dockline email was changed',
    `Hi ${name},\n\nThe email on your Dockline account is now ${newEmail}. Sign-in emails will go there from now on.\n\n` +
    `If this wasn't you, contact us right away.\n`);
