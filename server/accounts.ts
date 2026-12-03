import crypto from 'node:crypto';
import fs from 'node:fs';
import type { Application } from 'express';
import type { DB } from './db';
import { nowIso } from './db';
import type { UserRow } from './auth';
import type { Mailer } from './mail';
import { notifyUser } from './notify';
import { uploadPath } from './uploads';

// ---------------------------------------------------------------- suspension
// SQL for "this row's author is not suspended". A suspended account's listings and posts are hidden from everyone but admins;
// nothing is deleted, so lifting the suspension brings it all back.
export const notSuspended = (authorColumn: string) =>
  `NOT EXISTS (SELECT 1 FROM users su WHERE su.id = ${authorColumn} AND su.suspended_at IS NOT NULL)`;

export const isSuspended = (db: DB, userId: string) =>
  !!db.prepare('SELECT 1 FROM users WHERE id = ? AND suspended_at IS NOT NULL').get(userId);

// ---------------------------------------------------------------- admin log
export function logAdmin(db: DB, admin: Pick<UserRow, 'id' | 'name'>, action: string, targetId: string | null, targetLabel: string | null, detail?: string | null) {
  db.prepare('INSERT INTO admin_log (id, admin_id, admin_name, action, target_id, target_label, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(crypto.randomUUID(), admin.id, admin.name, action, targetId, targetLabel, detail ?? null, nowIso());
}

// An admin took something down that somebody else wrote: write it in the log and tell the author.
export function noteRemoval(app: Application, db: DB, admin: UserRow, authorId: string, kind: string, label: string, targetId: string) {
  logAdmin(db, admin, `remove_${kind.replace(/\W+/g, '_')}`, targetId, label);
  notifyUser(app, db, authorId, `Your ${kind} was removed`,
    `A Dockline administrator removed your ${kind} "${label}". If you think this was a mistake, please contact us through the Contact page.`, '/contact?topic=account');
}

// ---------------------------------------------------------------- data export
// Everything the site holds that belongs to this person, as plain JSON they can keep. Raw database field names are used
// on purpose, so nothing is left out or renamed. Passwords, sessions and one-time links are not included: they are
// secrets, not data about you.
export function buildExport(db: DB, user: UserRow) {
  const id = user.id;
  const all = (sql: string, ...args: unknown[]) => db.prepare(sql).all(...args) as Record<string, any>[];

  const jobs = all('SELECT * FROM jobs WHERE author_id = ? ORDER BY posted_at', id).map((j) => ({
    ...j,
    contact_phone: (db.prepare('SELECT phone FROM job_contacts WHERE job_id = ?').get(j.id) as { phone: string } | undefined)?.phone ?? null,
  }));
  const crewProfiles = all('SELECT * FROM crew_profiles WHERE author_id = ? ORDER BY posted_at', id).map((c) => {
    const resume = db.prepare('SELECT upload_id, file_name FROM crew_resumes WHERE crew_id = ?').get(c.id) as { upload_id: string; file_name: string | null } | undefined;
    return { ...c, resume_file_name: resume?.file_name ?? null, resume_download: resume ? `/api/crew/${c.id}/resume` : null };
  });
  const withReplies = (m: Record<string, any>) => ({ ...m, replies: all('SELECT * FROM message_replies WHERE message_id = ? ORDER BY created_at', m.id) });

  return {
    about: 'Everything Dockline holds that belongs to this account, exported by you. Dates are UTC. Your password, sign-in sessions and one-time email links are left out because they are secrets, not data about you.',
    exportedAt: nowIso(),
    account: {
      id: user.id, email: user.email, name: user.name, role: user.role, captain_status: user.captain_status,
      email_confirmed_at: user.email_verified_at, boat_name: user.boat_name, experience: user.experience,
      certifications: user.certifications, phone: user.phone, hide_phone: !!user.hide_phone, bio: user.bio,
      avatar_url: user.avatar_url, email_notifications: !!user.notify_email, reminder_emails: !!user.notify_reminders, created_at: user.created_at, updated_at: user.updated_at,
    },
    jobs,
    crewProfiles,
    savedJobs: all('SELECT * FROM saved_jobs WHERE user_id = ? ORDER BY saved_at', id),
    posts: all('SELECT * FROM posts WHERE author_id = ? ORDER BY created_at', id),
    postReplies: all('SELECT * FROM post_replies WHERE author_id = ? ORDER BY created_at', id),
    likedPostIds: all('SELECT post_id FROM post_likes WHERE user_id = ?', id).map((r) => r.post_id),
    reviewsWritten: all('SELECT * FROM reviews WHERE reviewer_id = ? ORDER BY created_at', id),
    reviewsAboutMe: all('SELECT * FROM reviews WHERE reviewee_id = ? ORDER BY created_at', id),
    licenseItems: all('SELECT * FROM license_items WHERE user_id = ? ORDER BY expires_on', id),
    fisheryWatches: all('SELECT state, species, created_at FROM fishery_watches WHERE user_id = ? ORDER BY state, species', id),
    jobAlerts: all('SELECT id, keyword, harbor_id, position, gear, email, created_at FROM job_alerts WHERE user_id = ? ORDER BY created_at', id),
    crewAlerts: all('SELECT id, keyword, harbor_id, role, travel, email, created_at FROM crew_alerts WHERE user_id = ? ORDER BY created_at', id),
    harborNotes: all('SELECT id, harbor_id, kind, detail, place, status, created_at FROM harbor_facility_entries WHERE user_id = ? ORDER BY created_at', id),
    harborConfirmations: all('SELECT harbor_id, key, confirmed_at FROM harbor_facility_confirmations WHERE user_id = ? ORDER BY confirmed_at', id),
    savedPostIds: all('SELECT post_id FROM saved_posts WHERE user_id = ? ORDER BY saved_at', id).map((r) => r.post_id),
    messagesSent: all('SELECT * FROM messages WHERE from_id = ? ORDER BY created_at', id).map(withReplies),
    messagesReceived: all('SELECT * FROM messages WHERE to_id = ? ORDER BY created_at', id).map(withReplies),
    contactMessages: all('SELECT id, name, email, topic, reference, message, status, created_at FROM contact_messages WHERE user_id = ? ORDER BY created_at', id),
    files: all('SELECT id, kind, content_type, size, original_name, created_at FROM uploads WHERE owner_id = ? ORDER BY created_at', id).map((u) => ({
      ...u, download: u.kind === 'resume' ? null : `/uploads/${u.id}`,
    })),
  };
}

// ---------------------------------------------------------------- deleting an account
// Removes the person and everything that is theirs, and returns once the database changes have committed. What other people lose:
//   - applications and offers this person sent or received, with their replies (a message belongs to both sides)
//   - reposts and quotes of this person's posts, because they carry a copy of what the person wrote
// Applicants still waiting on this person's open jobs are emailed that the jobs are gone.
export function deleteAccount(app: Application, db: DB, dataDir: string, userId: string) {
  const waiting = db.prepare(
    `SELECT DISTINCT m.from_id, j.title, j.boat_name FROM jobs j JOIN messages m ON m.job_id = j.id AND m.type = 'job_application'
     WHERE j.author_id = ? AND j.status = 'open' AND m.status IN ('new','shortlisted')`
  ).all(userId) as { from_id: string; title: string; boat_name: string }[];

  const files = (db.prepare('SELECT id FROM uploads WHERE owner_id = ?').all(userId) as { id: string }[]).map((r) => r.id);

  db.transaction(() => {
    const postIds = (db.prepare('SELECT id FROM posts WHERE author_id = ?').all(userId) as { id: string }[]).map((r) => r.id);
    for (const pid of postIds) {
      db.prepare('DELETE FROM posts WHERE is_repost = 1 AND repost_of = ?').run(pid);
      const quoting = db.prepare(`SELECT id FROM posts WHERE quote_post IS NOT NULL AND instr(quote_post, ?) > 0`).all(pid) as { id: string }[];
      for (const q of quoting) {
        db.prepare('UPDATE posts SET quote_post = NULL WHERE id = ?').run(q.id);
        // A post that was only a quote has nothing left, so it goes too.
        db.prepare(`DELETE FROM posts WHERE id = ? AND content = '' AND image_url IS NULL AND price_data IS NULL AND vhf_channel IS NULL`).run(q.id);
      }
    }
    // What they sent us keeps no name or address. A report stays, because the post it is about may still need review.
    db.prepare(`DELETE FROM contact_messages WHERE user_id = ? AND topic != 'report'`).run(userId);
    db.prepare(`UPDATE contact_messages SET name = '(deleted account)', email = '' WHERE user_id = ?`).run(userId);
    // An approved harbor note is about the harbor, not the person, so it stays, with no name on it. One still waiting goes.
    db.prepare(`DELETE FROM harbor_facility_entries WHERE user_id = ? AND status != 'approved'`).run(userId);
    db.prepare('DELETE FROM crew_profiles WHERE author_id = ?').run(userId); // frees the resume rows before their files
    db.prepare('DELETE FROM users WHERE id = ?').run(userId); // jobs, posts, messages, sessions, uploads and tokens follow
  })();

  for (const id of files) fs.rmSync(uploadPath(dataDir, id), { force: true });
  for (const w of waiting) {
    notifyUser(app, db, w.from_id, `${w.title} is no longer open`,
      `The position "${w.title}" on F/V ${w.boat_name}, which you applied for, has been taken down because the captain closed their account.`, '/hub?tab=applications');
  }
}

export function sendAccountEmail(mailer: Mailer | undefined, to: string, subject: string, body: string) {
  if (!mailer || mailer.mode === 'off') return Promise.resolve();
  return mailer.send(to, subject, body).catch((e) => console.error('[mail] account notice failed:', e?.message ?? e));
}
