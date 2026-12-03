import type { Application } from 'express';
import type { DB } from './db';
import type { Mailer } from './mail';

// Emails people about things that happened to them (a new application, a reply, a decision). It never blocks or fails
// the request that caused it, only goes to people who haven't turned it off, and carries no private message text: it
// says what happened and links back to the site.
export function notifyUser(app: Application, db: DB, userId: string, subject: string, body: string, path = '/hub?tab=notifications', topic: 'activity' | 'reminders' = 'activity') {
  const mailer = app.get('mailer') as Mailer | undefined;
  if (!mailer || mailer.mode === 'off') return;
  const user = db.prepare('SELECT email, name, notify_email, notify_reminders FROM users WHERE id = ?').get(userId) as { email: string; name: string; notify_email: number; notify_reminders: number } | undefined;
  if (!user || !(topic === 'reminders' ? user.notify_reminders : user.notify_email)) return;
  mailer.send(user.email, subject,
    `Hi ${user.name},\n\n${body}\n\n${mailer.appUrl}${path}\n\nYou can turn these emails off under Edit Profile on Dockline.\n`)
    .catch((e) => console.error('[mail] notification failed:', e?.message ?? e));
}
