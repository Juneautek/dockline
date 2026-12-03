import crypto from 'node:crypto';
import { Router } from 'express';
import type { DB } from '../db';
import { nowIso } from '../db';
import { isAdmin, isApprovedCaptain, me, publicUser, requireUser, requireVerified } from '../auth';
import type { UserRow } from '../auth';
import {
  badRequest, bool, byUser, forbidden, notFound, oneOf, rateLimit, route, str, stringList,
} from '../http';
import { JOB_LIFETIME_DAYS, toCrew, toJob } from '../shape';
import { claimUpload, releaseUpload, sendUpload, uploadIdFromUrl } from '../uploads';
import type { UploadRow } from '../uploads';
import { harbors } from '../../src/data';
import { notifyUser } from '../notify';
import { notifyJobAlerts } from '../jobAlerts';
import { notifyCrewAlerts } from '../crewAlerts';
import { noteRemoval, notSuspended } from '../accounts';

const HARBOR_IDS = new Set(harbors.map((h) => h.id));

// The average and count of reviews about a person, counting only reviews from accounts that are not suspended.
const RATING_OF = (userColumn: string) => `
  (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv WHERE rv.reviewee_id = ${userColumn} AND ${notSuspended('rv.reviewer_id')}) AS rating_avg,
  (SELECT COUNT(*) FROM reviews rv WHERE rv.reviewee_id = ${userColumn} AND ${notSuspended('rv.reviewer_id')}) AS review_count`;
const JOB_SELECT = `SELECT j.*, u.name AS captain_name, ${RATING_OF('j.author_id')} FROM jobs j JOIN users u ON u.id = j.author_id`;
// Same, plus how many people have applied (shown only to the job's own captain).
const MY_JOB_SELECT = `SELECT j.*, u.name AS captain_name, ${RATING_OF('j.author_id')},
  (SELECT COUNT(*) FROM messages m WHERE m.job_id = j.id AND m.type = 'job_application') AS applicant_count
  FROM jobs j JOIN users u ON u.id = j.author_id`;
const expiryFromNow = () => new Date(Date.now() + JOB_LIFETIME_DAYS * 86400_000).toISOString();
const CREW_SELECT = `SELECT c.*, EXISTS(SELECT 1 FROM crew_resumes r WHERE r.crew_id = c.id) AS has_resume, ${RATING_OF('c.author_id')} FROM crew_profiles c`;

export function contentRoutes(db: DB, dataDir: string): Router {
  const r = Router();

  // ------------------------------------------------------------------ public numbers
  r.get('/stats', route((_req, res) => {
    res.json({
      jobs: (db.prepare(`SELECT COUNT(*) c FROM jobs j WHERE j.status = 'open' AND j.expires_at > ? AND ${notSuspended('j.author_id')}`).get(nowIso()) as { c: number }).c,
      crew: (db.prepare(`SELECT COUNT(*) c FROM crew_profiles c WHERE ${notSuspended('c.author_id')}`).get() as { c: number }).c,
    });
  }));

  // ------------------------------------------------------------------ my account
  r.get('/me/summary', requireUser, route((_req, res) => {
    const u = me(res);
    res.json({
      unread:
        (db.prepare('SELECT COUNT(*) c FROM messages WHERE to_id = ? AND is_read = 0').get(u.id) as { c: number }).c +
        (db.prepare('SELECT COUNT(*) c FROM message_replies WHERE to_id = ? AND is_read = 0').get(u.id) as { c: number }).c,
      appliedJobIds: (db.prepare(`SELECT job_id FROM messages WHERE from_id = ? AND type = 'job_application' AND job_id IS NOT NULL`).all(u.id) as { job_id: string }[]).map((x) => x.job_id),
    });
  }));

  const profileOf = (u: UserRow) => ({
    ...publicUser(u),
    boatName: u.boat_name ?? '',
    experience: u.experience ?? '',
    certifications: u.certifications ?? '',
    phone: u.phone ?? '',
    hidePhone: !!u.hide_phone,
    bio: u.bio ?? '',
    notifyEmail: !!u.notify_email,
    notifyReminders: !!u.notify_reminders,
    createdAt: u.created_at,
  });

  r.get('/me/profile', requireUser, route((_req, res) => res.json({ profile: profileOf(me(res)) })));

  r.put('/me/profile', requireUser, route((req, res) => {
    const u = me(res);
    const b = req.body ?? {};
    const fields = {
      name: str(b.name, 'Name', { max: 100 }),
      boat_name: str(b.boatName, 'Boat name', { max: 100, optional: true }),
      experience: str(b.experience, 'Experience', { max: 60, optional: true }),
      certifications: str(b.certifications, 'Certifications', { max: 300, optional: true }),
      phone: str(b.phone, 'Phone', { max: 40, optional: true }),
      hide_phone: bool(b.hidePhone) ? 1 : 0,
      bio: str(b.bio, 'Bio', { max: 1500, optional: true }),
      notify_email: typeof b.notifyEmail === 'boolean' ? (b.notifyEmail ? 1 : 0) : u.notify_email,
      notify_reminders: typeof b.notifyReminders === 'boolean' ? (b.notifyReminders ? 1 : 0) : u.notify_reminders,
    };

    let avatar = u.avatar_url;
    if (b.removeAvatar === true) avatar = null;
    if (b.avatarUploadId) avatar = `/uploads/${claimUpload(db, b.avatarUploadId, u.id, 'avatar').id}`;

    db.prepare(
      `UPDATE users SET name=@name, boat_name=@boat_name, experience=@experience, certifications=@certifications,
         phone=@phone, hide_phone=@hide_phone, bio=@bio, notify_email=@notify_email, notify_reminders=@notify_reminders, avatar_url=@avatar, updated_at=@now WHERE id=@id`
    ).run({ ...fields, avatar, now: nowIso(), id: u.id });
    if (avatar !== u.avatar_url) releaseUpload(db, dataDir, uploadIdFromUrl(u.avatar_url));
    res.json({ profile: profileOf(db.prepare('SELECT * FROM users WHERE id = ?').get(u.id) as UserRow) });
  }));

  // Anyone can apply to be a captain; an admin approves it. Approved captains keep their status
  // when they edit their details here.
  r.post('/me/captain-application', requireUser, requireVerified, rateLimit(10, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    if (u.role === 'admin') throw badRequest('Admins already have full access.', 'already_admin');
    const b = req.body ?? {};
    const boat = str(b.boatName, 'Vessel name', { max: 100 });
    const experience = str(b.experience, 'Experience', { max: 60 });
    const certs = str(b.certifications, 'Certifications', { max: 300, optional: true });
    const phone = str(b.phone, 'Phone', { max: 40, optional: true });
    const name = str(b.name ?? u.name, 'Name', { max: 100 });

    let avatar = u.avatar_url;
    if (b.avatarUploadId) avatar = `/uploads/${claimUpload(db, b.avatarUploadId, u.id, 'avatar').id}`;

    const applying = u.role !== 'captain';
    db.prepare(
      `UPDATE users SET name=?, boat_name=?, experience=?, certifications=?, phone=?, hide_phone=?, avatar_url=?, updated_at=?,
         role = 'captain', captain_status = ? WHERE id = ?`
    ).run(name, boat, experience, certs, phone, bool(b.hidePhone) ? 1 : 0, avatar, nowIso(), applying ? 'pending' : u.captain_status, u.id);
    if (avatar !== u.avatar_url) releaseUpload(db, dataDir, uploadIdFromUrl(u.avatar_url));
    res.status(applying ? 201 : 200).json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(u.id) as UserRow) });
  }));

  r.get('/me/jobs', requireUser, route((_req, res) => {
    res.json({ jobs: (db.prepare(`${MY_JOB_SELECT} WHERE j.author_id = ? ORDER BY j.posted_at DESC`).all(me(res).id) as any[]).map(toJob) });
  }));
  r.get('/me/crew', requireUser, route((_req, res) => {
    res.json({ crew: (db.prepare(`${CREW_SELECT} WHERE c.author_id = ? ORDER BY c.posted_at DESC`).all(me(res).id) as any[]).map(toCrew) });
  }));

  // ------------------------------------------------------------------ jobs
  // The public list is jobs that are still open. A filled, closed or lapsed job is looked up by its link instead.
  r.get('/jobs', route((_req, res) => {
    res.json({ jobs: (db.prepare(`${JOB_SELECT} WHERE j.status = 'open' AND j.expires_at > ? AND ${notSuspended('j.author_id')} ORDER BY j.posted_at DESC LIMIT 300`).all(nowIso()) as any[]).map(toJob) });
  }));

  r.get('/jobs/:id', route((req, res) => {
    const job = db.prepare(`${JOB_SELECT} WHERE j.id = ?`).get(req.params.id) as any;
    const hidden = job && !isAdmin(res.locals.user) && db.prepare('SELECT 1 FROM users WHERE id = ? AND suspended_at IS NOT NULL').get(job.author_id);
    if (!job || hidden) throw notFound('That job no longer exists.');
    res.json({ job: toJob(job) });
  }));

  // What a deckhand needs to decide, parsed the same way when a job is posted and when it is edited.
  const jobFields = (b: any) => {
    const harborId = str(b.harborId, 'Harbor', { max: 60 });
    if (!HARBOR_IDS.has(harborId)) throw badRequest('Choose a harbor from the list.');
    const openings = b.openings === undefined || b.openings === '' ? 1 : Number(b.openings);
    if (!Number.isInteger(openings) || openings < 1 || openings > 50) throw badRequest('Openings must be a whole number from 1 to 50.');
    const seasonStart = str(b.seasonStart, 'Start date', { max: 30, optional: true });
    return {
      title: str(b.title, 'Title', { max: 120 }),
      boatName: str(b.boatName, 'Boat name', { max: 100 }),
      harborId,
      pay: str(b.pay, 'Pay', { max: 80 }),
      description: str(b.description, 'Description', { max: 3000 }),
      position: str(b.position, 'Position', { max: 60, optional: true }),
      fishery: str(b.fishery, 'Fishery', { max: 80, optional: true }),
      gear: str(b.gear, 'Gear', { max: 80, optional: true }),
      seasonStart,
      tripLength: str(b.tripLength, 'Trip length', { max: 60, optional: true }),
      openings,
      phone: str(b.phone, 'Phone', { max: 40, optional: true }),
      hidePhone: bool(b.hideCaptainPhone),
    };
  };

  const requireCaptain = (u: UserRow) => {
    if (!isApprovedCaptain(u)) {
      throw forbidden(u.role === 'captain' && u.captain_status === 'pending'
        ? 'Your captain registration is awaiting approval.'
        : 'Only approved captains can post jobs.');
    }
  };

  r.post('/jobs', requireUser, requireVerified, rateLimit(10, 86400_000, byUser), route((req, res) => {
    const u = me(res);
    requireCaptain(u);
    const f = jobFields(req.body ?? {});
    const id = crypto.randomUUID();

    let imageUrl: string | null = null;
    if (req.body?.imageUploadId) imageUrl = `/uploads/${claimUpload(db, req.body.imageUploadId, u.id, 'image').id}`;

    db.transaction(() => {
      db.prepare(
        `INSERT INTO jobs (id, author_id, title, boat_name, harbor_id, pay, description, image_url, hide_captain_phone,
           position, fishery, gear, season_start, trip_length, openings, status, expires_at, updated_at, posted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`
      ).run(id, u.id, f.title, f.boatName, f.harborId, f.pay, f.description, imageUrl, f.hidePhone ? 1 : 0,
            f.position, f.fishery, f.gear, f.seasonStart, f.tripLength, f.openings, expiryFromNow(), nowIso(), nowIso());
      if (f.phone) db.prepare('INSERT INTO job_contacts (job_id, phone) VALUES (?, ?)').run(id, f.phone);
    })();
    notifyJobAlerts(req.app, db, db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) as any);
    res.status(201).json({ job: toJob(db.prepare(`${JOB_SELECT} WHERE j.id = ?`).get(id)) });
  }));

  // Edit a listing. Changing the text doesn't touch who has applied. A new photo replaces the old one; `removeImage` drops it.
  r.put('/jobs/:id', requireUser, requireVerified, rateLimit(60, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id) as any;
    if (!job) throw notFound('That job no longer exists.');
    if (job.author_id !== u.id && !isAdmin(u)) throw forbidden();
    const f = jobFields(req.body ?? {});

    let imageUrl: string | null = job.image_url;
    if (req.body?.imageUploadId) imageUrl = `/uploads/${claimUpload(db, req.body.imageUploadId, job.author_id, 'image').id}`;
    else if (bool(req.body?.removeImage)) imageUrl = null;

    db.transaction(() => {
      db.prepare(
        `UPDATE jobs SET title = ?, boat_name = ?, harbor_id = ?, pay = ?, description = ?, image_url = ?, hide_captain_phone = ?,
           position = ?, fishery = ?, gear = ?, season_start = ?, trip_length = ?, openings = ?, updated_at = ? WHERE id = ?`
      ).run(f.title, f.boatName, f.harborId, f.pay, f.description, imageUrl, f.hidePhone ? 1 : 0,
            f.position, f.fishery, f.gear, f.seasonStart, f.tripLength, f.openings, nowIso(), job.id);
      db.prepare('DELETE FROM job_contacts WHERE job_id = ?').run(job.id);
      if (f.phone) db.prepare('INSERT INTO job_contacts (job_id, phone) VALUES (?, ?)').run(job.id, f.phone);
    })();
    if (imageUrl !== job.image_url) releaseUpload(db, dataDir, uploadIdFromUrl(job.image_url));
    res.json({ job: toJob(db.prepare(`${MY_JOB_SELECT} WHERE j.id = ?`).get(job.id)) });
  }));

  // open (also renews for another 60 days), filled, or closed. Applicants who are waiting are told when it is filled or closed.
  r.post('/jobs/:id/status', requireUser, route((req, res) => {
    const u = me(res);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id) as any;
    if (!job) throw notFound('That job no longer exists.');
    if (job.author_id !== u.id && !isAdmin(u)) throw forbidden();
    const status = oneOf(req.body?.status, 'Status', ['open', 'filled', 'closed'] as const);
    if (status === 'open') {
      db.prepare(`UPDATE jobs SET status = 'open', expires_at = ?, updated_at = ? WHERE id = ?`).run(expiryFromNow(), nowIso(), job.id);
    } else {
      db.prepare('UPDATE jobs SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso(), job.id);
      if (job.status === 'open') {
        const waiting = db.prepare(`SELECT DISTINCT from_id FROM messages WHERE job_id = ? AND type = 'job_application' AND status IN ('new','shortlisted')`).all(job.id) as { from_id: string }[];
        for (const w of waiting) {
          notifyUser(req.app, db, w.from_id, `${job.title} is no longer open`,
            `The captain of F/V ${job.boat_name} has ${status === 'filled' ? 'filled' : 'closed'} the position "${job.title}" that you applied for.`, '/hub?tab=applications');
        }
      }
    }
    res.json({ job: toJob(db.prepare(`${MY_JOB_SELECT} WHERE j.id = ?`).get(job.id)) });
  }));

  r.delete('/jobs/:id', requireUser, route((req, res) => {
    const u = me(res);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id) as any;
    if (!job) throw notFound('That job no longer exists.');
    if (job.author_id !== u.id && !isAdmin(u)) throw forbidden();
    db.prepare('DELETE FROM jobs WHERE id = ?').run(job.id); // the private contact row goes with it
    releaseUpload(db, dataDir, uploadIdFromUrl(job.image_url));
    if (job.author_id !== u.id) noteRemoval(req.app, db, u, job.author_id, 'job listing', job.title, job.id);
    res.json({ ok: true });
  }));

  // The captain's number is only given to people who are signed in, and not at all to others when the
  // captain chose to hide it. It is fetched on request and never sent with the job list.
  r.get('/jobs/:id/contact', requireUser, route((req, res) => {
    const u = me(res);
    const job = db.prepare('SELECT author_id, hide_captain_phone FROM jobs WHERE id = ?').get(req.params.id) as any;
    if (!job) throw notFound();
    if (job.hide_captain_phone && job.author_id !== u.id && !isAdmin(u)) throw forbidden('The captain prefers in-app messages.');
    const row = db.prepare('SELECT phone FROM job_contacts WHERE job_id = ?').get(req.params.id) as { phone: string } | undefined;
    res.json({ phone: row?.phone ?? null });
  }));

  // ------------------------------------------------------------------ crew profiles
  r.get('/crew', route((_req, res) => {
    res.json({ crew: (db.prepare(`${CREW_SELECT} WHERE c.is_active = 1 AND ${notSuspended('c.author_id')} ORDER BY COALESCE(c.updated_at, c.posted_at) DESC LIMIT 300`).all() as any[]).map(toCrew) });
  }));

  // The text of a crew profile, checked once for both creating and editing.
  const crewFields = (b: any) => ({
    name: str(b.name, 'Name', { max: 100 }),
    experience: str(b.experience, 'Experience', { max: 60, optional: true }) ?? '',
    location: str(b.location, 'Location', { max: 100, optional: true }) ?? '',
    skills: JSON.stringify(stringList(b.skills, 'Skills', 30, 60)),
    certifications: JSON.stringify(stringList(b.certifications, 'Certifications', 30, 80)),
    roles: JSON.stringify(stringList(b.roles, 'Roles', 20, 60)),
    personalGear: str(b.personalGear, 'Personal gear', { max: 300, optional: true }) ?? '',
    availableDate: str(b.availableDate, 'Available date', { max: 30, optional: true }) ?? '',
    references: str(b.references, 'References', { max: 1000, optional: true }) ?? '',
    methods: JSON.stringify(stringList(b.preferredFishingMethods, 'Fishing methods', 20, 60)),
    bio: str(b.bio, 'Bio', { max: 2000 }),
    willingToTravel: bool(b.willingToTravel) ? 1 : 0,
  });

  r.post('/crew', requireUser, requireVerified, rateLimit(10, 86400_000, byUser), route((req, res) => {
    const u = me(res);
    if (u.role === 'vendor') throw forbidden('Vendors cannot post crew profiles.');
    const b = req.body ?? {};
    const id = crypto.randomUUID();
    const f = crewFields(b);

    let avatarUrl: string | null = null;
    if (b.avatarUploadId) avatarUrl = `/uploads/${claimUpload(db, b.avatarUploadId, u.id, 'avatar').id}`;
    let resume: UploadRow | null = null;
    if (b.resumeUploadId) resume = claimUpload(db, b.resumeUploadId, u.id, 'resume');

    db.transaction(() => {
      db.prepare(
        `INSERT INTO crew_profiles (id, author_id, name, experience, location, skills, certifications, roles, personal_gear,
           available_date, references_text, preferred_methods, bio, avatar_url, willing_to_travel, posted_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id, u.id, f.name, f.experience, f.location, f.skills, f.certifications, f.roles, f.personalGear,
        f.availableDate, f.references, f.methods, f.bio, avatarUrl, f.willingToTravel, nowIso(), nowIso()
      );
      if (resume) db.prepare('INSERT INTO crew_resumes (crew_id, upload_id, file_name) VALUES (?, ?, ?)').run(id, resume.id, resume.original_name);
    })();
    notifyCrewAlerts(req.app, db, db.prepare('SELECT * FROM crew_profiles WHERE id = ?').get(id) as any);
    res.status(201).json({ crew: toCrew(db.prepare(`${CREW_SELECT} WHERE c.id = ?`).get(id)) });
  }));

  // Edit your own profile. A new photo or resume replaces the old one; `removeAvatar` / `removeResume` drop them.
  // Only the owner can edit: an admin can remove a profile but not rewrite someone's words.
  r.put('/crew/:id', requireUser, requireVerified, rateLimit(60, 3600_000, byUser), route((req, res) => {
    const u = me(res);
    const crew = db.prepare('SELECT * FROM crew_profiles WHERE id = ?').get(req.params.id) as any;
    if (!crew) throw notFound('That profile no longer exists.');
    if (crew.author_id !== u.id) throw forbidden('You can only edit your own profile.');
    const b = req.body ?? {};
    const f = crewFields(b);

    let avatarUrl: string | null = crew.avatar_url;
    if (b.avatarUploadId) avatarUrl = `/uploads/${claimUpload(db, b.avatarUploadId, u.id, 'avatar').id}`;
    else if (bool(b.removeAvatar)) avatarUrl = null;

    const oldResume = db.prepare('SELECT upload_id FROM crew_resumes WHERE crew_id = ?').get(crew.id) as { upload_id: string } | undefined;
    let newResume: UploadRow | null = null;
    if (b.resumeUploadId) newResume = claimUpload(db, b.resumeUploadId, u.id, 'resume');
    const dropResume = !!newResume || bool(b.removeResume);

    db.transaction(() => {
      db.prepare(
        `UPDATE crew_profiles SET name = ?, experience = ?, location = ?, skills = ?, certifications = ?, roles = ?, personal_gear = ?,
           available_date = ?, references_text = ?, preferred_methods = ?, bio = ?, avatar_url = ?, willing_to_travel = ?, updated_at = ?
         WHERE id = ?`
      ).run(f.name, f.experience, f.location, f.skills, f.certifications, f.roles, f.personalGear,
            f.availableDate, f.references, f.methods, f.bio, avatarUrl, f.willingToTravel, nowIso(), crew.id);
      if (dropResume) db.prepare('DELETE FROM crew_resumes WHERE crew_id = ?').run(crew.id);
      if (newResume) db.prepare('INSERT INTO crew_resumes (crew_id, upload_id, file_name) VALUES (?, ?, ?)').run(crew.id, newResume.id, newResume.original_name);
    })();
    if (avatarUrl !== crew.avatar_url) releaseUpload(db, dataDir, uploadIdFromUrl(crew.avatar_url));
    if (dropResume) releaseUpload(db, dataDir, oldResume?.upload_id);
    res.json({ crew: toCrew(db.prepare(`${CREW_SELECT} WHERE c.id = ?`).get(crew.id)) });
  }));

  // List or unlist your profile without deleting it (for example once you have found a boat).
  r.post('/crew/:id/active', requireUser, route((req, res) => {
    const u = me(res);
    const crew = db.prepare('SELECT author_id FROM crew_profiles WHERE id = ?').get(req.params.id) as any;
    if (!crew) throw notFound('That profile no longer exists.');
    if (crew.author_id !== u.id) throw forbidden();
    db.prepare('UPDATE crew_profiles SET is_active = ?, updated_at = ? WHERE id = ?').run(bool(req.body?.active) ? 1 : 0, nowIso(), req.params.id);
    res.json({ crew: toCrew(db.prepare(`${CREW_SELECT} WHERE c.id = ?`).get(req.params.id)) });
  }));

  r.delete('/crew/:id', requireUser, route((req, res) => {
    const u = me(res);
    const crew = db.prepare('SELECT * FROM crew_profiles WHERE id = ?').get(req.params.id) as any;
    if (!crew) throw notFound('That profile no longer exists.');
    if (crew.author_id !== u.id && !isAdmin(u)) throw forbidden();
    const resume = db.prepare('SELECT upload_id FROM crew_resumes WHERE crew_id = ?').get(crew.id) as { upload_id: string } | undefined;
    db.prepare('DELETE FROM crew_profiles WHERE id = ?').run(crew.id);
    releaseUpload(db, dataDir, resume?.upload_id);
    releaseUpload(db, dataDir, uploadIdFromUrl(crew.avatar_url));
    if (crew.author_id !== u.id) noteRemoval(req.app, db, u, crew.author_id, 'crew profile', crew.name, crew.id);
    res.json({ ok: true });
  }));

  // A resume is private: only its owner, admins and approved captains may open it.
  r.get('/crew/:id/resume', requireUser, route((req, res) => {
    const u = me(res);
    const crew = db.prepare('SELECT author_id FROM crew_profiles WHERE id = ?').get(req.params.id) as any;
    if (!crew) throw notFound();
    if (crew.author_id !== u.id && !isApprovedCaptain(u)) throw forbidden('Resumes are visible to approved captains.');
    const row = db.prepare(
      `SELECT u.*, r.file_name FROM crew_resumes r JOIN uploads u ON u.id = r.upload_id WHERE r.crew_id = ?`
    ).get(req.params.id) as (UploadRow & { file_name: string | null }) | undefined;
    if (!row) throw notFound('No resume on file.');
    res.setHeader('Cache-Control', 'private, no-store');
    sendUpload(res, dataDir, { ...row, original_name: row.file_name ?? row.original_name }, row.content_type === 'application/pdf' ? 'inline' : 'attachment');
  }));

  // ------------------------------------------------------------------ saved crew (a captain's shortlist)
  r.get('/saved-crew', requireUser, route((_req, res) => {
    const u = me(res);
    if (!isApprovedCaptain(u)) throw forbidden('Saving crew is for approved captains.');
    const rows = db.prepare(
      `SELECT c.*, s.note AS saved_note, s.saved_at AS saved_at,
         EXISTS(SELECT 1 FROM crew_resumes r WHERE r.crew_id = c.id) AS has_resume
       FROM saved_crew s JOIN crew_profiles c ON c.id = s.crew_id
       WHERE s.user_id = ? AND ${notSuspended('c.author_id')} ORDER BY s.saved_at DESC`
    ).all(u.id) as any[];
    res.json({ saved: rows.map((x) => ({ ...toCrew(x), note: x.saved_note, savedAt: x.saved_at })) });
  }));

  // Saves a person, or updates the private note on someone already saved.
  r.put('/saved-crew/:crewId', requireUser, route((req, res) => {
    const u = me(res);
    if (!isApprovedCaptain(u)) throw forbidden('Saving crew is for approved captains.');
    const crew = db.prepare('SELECT id, author_id FROM crew_profiles WHERE id = ?').get(req.params.crewId) as any;
    if (!crew) throw notFound('That profile no longer exists.');
    if (crew.author_id === u.id) throw badRequest("That's your own profile.");
    const note = str(req.body?.note, 'Note', { max: 500, optional: true }) ?? '';
    db.prepare(
      `INSERT INTO saved_crew (user_id, crew_id, note, saved_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, crew_id) DO UPDATE SET note = excluded.note`
    ).run(u.id, crew.id, note, nowIso());
    res.json({ ok: true });
  }));

  r.delete('/saved-crew/:crewId', requireUser, route((req, res) => {
    db.prepare('DELETE FROM saved_crew WHERE user_id = ? AND crew_id = ?').run(me(res).id, req.params.crewId);
    res.json({ ok: true });
  }));

  // ------------------------------------------------------------------ saved jobs
  r.get('/saved-jobs', requireUser, route((_req, res) => {
    const rows = db.prepare('SELECT * FROM saved_jobs WHERE user_id = ? ORDER BY saved_at DESC').all(me(res).id) as any[];
    res.json({ saved: rows.map((s) => ({ id: s.job_id, title: s.title, boatName: s.boat_name, pay: s.pay, savedAt: s.saved_at })) });
  }));

  r.put('/saved-jobs/:jobId', requireUser, route((req, res) => {
    const b = req.body ?? {};
    db.prepare(
      `INSERT INTO saved_jobs (user_id, job_id, title, boat_name, pay, saved_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, job_id) DO NOTHING`
    ).run(me(res).id, str(req.params.jobId, 'Job', { max: 100 }), str(b.title, 'Title', { max: 120 }),
          str(b.boatName, 'Boat', { max: 100, optional: true }), str(b.pay, 'Pay', { max: 80, optional: true }), nowIso());
    res.json({ ok: true });
  }));

  r.delete('/saved-jobs/:jobId', requireUser, route((req, res) => {
    db.prepare('DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?').run(me(res).id, req.params.jobId);
    res.json({ ok: true });
  }));

  return r;
}
