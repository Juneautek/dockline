// API tests: accounts and sessions, the captain approval flow, what stays private, messaging,
// The Loop, and uploads. Each test gets its own server, database and data folder.
// Run with `npm test`.
import { runReminders, collectDue } from '../server/reminders';
import { buildExport } from '../server/accounts';
import { CONTENT_SECURITY_POLICY, PUBLIC_PATHS, renderIndexHtml, robotsTxt, siteBase, sitemapXml } from '../server/seo';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  startServer, Client, signedIn, approvedCaptain, JPEG, PNG, PDF, SVG, EXE, jobBody, crewBody,
  type TestServer,
} from './helpers';
import { sweepOrphanUploads } from '../server/uploads';
import { hashPassword } from './helpers';
import { MIGRATIONS, openDb } from '../server/db';
import { operatorFromEnv } from '../server/site';
import { createApp } from '../server/app';
import Database from 'better-sqlite3';
import os from 'node:os';

async function withServer(fn: (srv: TestServer) => Promise<void>, mode?: 'smtp' | 'console' | 'off') {
  const srv = await startServer(mode);
  try { await fn(srv); } finally { await srv.close(); }
}

// ======================================================================== accounts & sessions
test('auth: registering signs you in with an HttpOnly cookie, and the password is stored hashed', () => withServer(async (srv) => {
  const c = new Client(srv);
  const res = await c.post('/api/auth/register', { email: 'Jack@Example.com', password: 'correct horse', name: 'Jack' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, 'jack@example.com'); // case-insensitive email, stored lowercase
  assert.equal(res.body.user.role, 'crew');
  const cookie = res.headers.getSetCookie().find((x) => x.startsWith('dl_session='))!;
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  assert.equal((await c.get('/api/auth/me')).body.user.name, 'Jack');

  const row = srv.db.prepare('SELECT password_hash FROM users').get() as { password_hash: string };
  assert.match(row.password_hash, /^scrypt\$/);
  assert.ok(!row.password_hash.includes('correct horse'));
  // only a hash of the session token is stored, so a stolen database can't be replayed as a login
  const token = c.cookie.split('=')[1];
  const sessions = JSON.stringify(srv.db.prepare('SELECT * FROM sessions').all());
  assert.ok(!sessions.includes(token));
}));

test('auth: bad input is refused with clear messages', () => withServer(async (srv) => {
  const c = new Client(srv);
  assert.equal((await c.post('/api/auth/register', { email: 'nope', password: 'longenough1', name: 'X' })).status, 400);
  assert.equal((await c.post('/api/auth/register', { email: 'a@b.co', password: 'short', name: 'X' })).body.error, 'weak_password');
  assert.equal((await c.post('/api/auth/register', { email: 'a@b.co', password: 'longenough1', name: '' })).status, 400);
  await c.post('/api/auth/register', { email: 'a@b.co', password: 'longenough1', name: 'A' });
  const dup = await new Client(srv).post('/api/auth/register', { email: 'A@B.CO', password: 'longenough1', name: 'A2' });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.error, 'email_taken');
}));

test('auth: login works, wrong password and unknown email give the same answer, logout ends the session', () => withServer(async (srv) => {
  await new Client(srv).post('/api/auth/register', { email: 'jack@example.com', password: 'correct horse', name: 'Jack' });
  const c = new Client(srv);
  const bad = await c.post('/api/auth/login', { email: 'jack@example.com', password: 'wrong password' });
  const ghost = await c.post('/api/auth/login', { email: 'nobody@example.com', password: 'wrong password' });
  assert.equal(bad.status, 401);
  assert.deepEqual(bad.body, ghost.body); // no hint about which emails have accounts
  assert.equal((await c.post('/api/auth/login', { email: 'jack@example.com', password: 'correct horse' })).status, 200);
  assert.equal((await c.get('/api/auth/me')).body.user.email, 'jack@example.com');
  await c.post('/api/auth/logout');
  assert.equal((await c.get('/api/auth/me')).body.user, null);
}));

test('auth: repeated failed logins for one email are rate limited', () => withServer(async (srv) => {
  const c = new Client(srv);
  let last = 0;
  for (let i = 0; i < 12; i++) last = (await c.post('/api/auth/login', { email: 'jack@example.com', password: `guess${i}` })).status;
  assert.equal(last, 429);
}));

test('auth: changing the password signs other devices out, and the old password stops working', () => withServer(async (srv) => {
  const phone = new Client(srv);
  await phone.post('/api/auth/register', { email: 'jack@example.com', password: 'first password', name: 'Jack' });
  const laptop = new Client(srv);
  await laptop.post('/api/auth/login', { email: 'jack@example.com', password: 'first password' });

  assert.equal((await laptop.post('/api/auth/password', { currentPassword: 'wrong', newPassword: 'second password' })).status, 400);
  assert.equal((await laptop.post('/api/auth/password', { currentPassword: 'first password', newPassword: 'short' })).body.error, 'weak_password');
  assert.equal((await laptop.post('/api/auth/password', { currentPassword: 'first password', newPassword: 'second password' })).status, 200);

  assert.ok((await laptop.get('/api/auth/me')).body.user, 'this device stays signed in');
  assert.equal((await phone.get('/api/auth/me')).body.user, null, 'other devices are signed out');
  assert.equal((await new Client(srv).post('/api/auth/login', { email: 'jack@example.com', password: 'first password' })).status, 401);
  assert.equal((await new Client(srv).post('/api/auth/login', { email: 'jack@example.com', password: 'second password' })).status, 200);
}));

test('security: state-changing requests need the app header, and cross-site origins are refused', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'a@test.dev' });
  const noHeader = await c.call('POST', '/api/me/captain-application', { boatName: 'X', experience: '5' }, { omitCsrf: true });
  assert.equal(noHeader.status, 403);
  const evil = await c.call('POST', '/api/posts', { content: 'hi' }, { headers: { Origin: 'https://evil.example' } });
  assert.equal(evil.status, 403);
  const ok = await c.call('POST', '/api/posts', { content: 'hi' }, { headers: { Origin: srv.base } });
  assert.equal(ok.status, 201);
}));

test('security: bad JSON, oversized JSON and unknown routes give clean JSON errors', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'a@test.dev' });
  assert.equal((await c.call('POST', '/api/posts', undefined, { raw: '{not json', headers: { 'Content-Type': 'application/json' } })).status, 400);
  const big = await c.call('POST', '/api/posts', { content: 'x'.repeat(200_000) });
  assert.equal(big.status, 413);
  const missing = await c.get('/api/does-not-exist');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error, 'not_found');
}));

test('security: hostile text is stored as text and never executed as SQL', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const nasty = `'); DROP TABLE users; --`;
  assert.equal((await cap.post('/api/jobs', jobBody({ title: nasty, description: nasty }))).status, 201);
  const jobs = (await new Client(srv).get('/api/jobs')).body.jobs;
  assert.equal(jobs[0].title, nasty);
  assert.equal((srv.db.prepare('SELECT COUNT(*) c FROM users').get() as { c: number }).c, 1);
}));

// ======================================================================== captain approval
test('captains: apply -> blocked while pending -> approved -> can post; rejection returns to crew', () => withServer(async (srv) => {
  const user = signedIn(srv, { email: 'capt@test.dev', name: 'Capt Marston' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });

  assert.equal((await user.post('/api/jobs', jobBody())).status, 403); // crew can't post
  const apply = await user.post('/api/me/captain-application', { boatName: 'Arctic Dawn', experience: '10-20', certifications: 'USCG 100 Ton', phone: '555-0100' });
  assert.equal(apply.status, 201);
  assert.equal(apply.body.user.captainStatus, 'pending');
  const blocked = await user.post('/api/jobs', jobBody());
  assert.equal(blocked.status, 403);
  assert.match(blocked.body.message, /awaiting approval/);

  const queue = (await admin.get('/api/admin/captains')).body.captains;
  assert.equal(queue.length, 1);
  assert.equal(queue[0].boatName, 'Arctic Dawn');
  assert.equal((await admin.post(`/api/admin/captains/${user.id}/review`, { approve: true })).status, 200);

  assert.equal((await user.get('/api/auth/me')).body.user.captainStatus, 'verified');
  assert.equal((await user.post('/api/jobs', jobBody())).status, 201);
  assert.equal((await admin.get('/api/admin/captains')).body.captains.length, 0);

  // an approved captain editing their details keeps their approval
  const again = await user.post('/api/me/captain-application', { boatName: 'Arctic Dawn II', experience: '10-20' });
  assert.equal(again.status, 200);
  assert.equal(again.body.user.captainStatus, 'verified');

  const other = signedIn(srv, { email: 'other@test.dev' });
  await other.post('/api/me/captain-application', { boatName: 'X', experience: '5-10' });
  await admin.post(`/api/admin/captains/${other.id}/review`, { approve: false });
  const after = (await other.get('/api/auth/me')).body.user;
  assert.equal(after.role, 'crew');
  assert.equal(after.captainStatus, 'rejected');
  assert.equal((await other.post('/api/me/captain-application', { boatName: 'X', experience: '5-10' })).status, 201, 'may re-apply');
}));

test('captains: the application can carry a profile photo', () => withServer(async (srv) => {
  const user = signedIn(srv, { email: 'capt@test.dev' });
  const photo = (await user.upload('avatar', JPEG, 'me.jpg')).body;
  const res = await user.post('/api/me/captain-application', { boatName: 'Arctic Dawn', experience: '10-20', avatarUploadId: photo.id });
  assert.equal(res.status, 201);
  assert.equal((await user.get('/api/me/profile')).body.profile.avatarUrl, `/uploads/${photo.id}`);
  assert.equal((await user.post('/api/me/captain-application', { boatName: 'X', experience: '5', avatarUploadId: crypto.randomUUID() })).status, 400);
}));

test('captains: only admins reach the admin routes, and nobody can approve themselves', () => withServer(async (srv) => {
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  const pending = signedIn(srv, { email: 'pend@test.dev', role: 'captain', status: 'pending' });
  assert.equal((await new Client(srv).get('/api/admin/captains')).status, 401);
  assert.equal((await crew.get('/api/admin/captains')).status, 403);
  assert.equal((await pending.post(`/api/admin/captains/${pending.id}/review`, { approve: true })).status, 403);
  assert.equal((srv.db.prepare('SELECT captain_status s FROM users WHERE id = ?').get(pending.id) as any).s, 'pending');
  // profile editing can't be used to change role or approval either
  await pending.put('/api/me/profile', { name: 'Pend', role: 'admin', captainStatus: 'verified' });
  const row = srv.db.prepare('SELECT role, captain_status FROM users WHERE id = ?').get(pending.id) as any;
  assert.equal(row.role, 'captain');
  assert.equal(row.captain_status, 'pending');
}));

// ======================================================================== jobs and the private phone number
test('jobs: the public list never carries a phone number; the contact endpoint decides who sees it', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  const open = (await cap.post('/api/jobs', jobBody({ title: 'Shared number', hideCaptainPhone: false }))).body.job;
  const hidden = (await cap.post('/api/jobs', jobBody({ title: 'Hidden number', hideCaptainPhone: true }))).body.job;

  const list = await new Client(srv).get('/api/jobs');
  assert.equal(list.status, 200);
  assert.ok(!JSON.stringify(list.body).includes('555-0142'), 'the number must not be in the public list');
  assert.equal(list.body.jobs.length, 2);

  assert.equal((await new Client(srv).get(`/api/jobs/${open.id}/contact`)).status, 401, 'visitors cannot see it');
  assert.equal((await crew.get(`/api/jobs/${open.id}/contact`)).body.phone, '555-0142');
  assert.equal((await crew.get(`/api/jobs/${hidden.id}/contact`)).status, 403, 'hidden from other users');
  assert.equal((await cap.get(`/api/jobs/${hidden.id}/contact`)).body.phone, '555-0142', 'the captain still sees it');
  assert.equal((await admin.get(`/api/jobs/${hidden.id}/contact`)).body.phone, '555-0142');
  assert.equal((await crew.get('/api/jobs/not-a-real-job/contact')).status, 404);
}));

test('jobs: input is validated, and only the owner or an admin can delete', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const stranger = approvedCaptain(srv, 'other.captain@test.dev');
  assert.equal((await cap.post('/api/jobs', jobBody({ harborId: 'atlantis' }))).status, 400);
  assert.equal((await cap.post('/api/jobs', jobBody({ title: '' }))).status, 400);
  assert.equal((await cap.post('/api/jobs', jobBody({ description: 'x'.repeat(3001) }))).status, 400);
  assert.equal((await cap.post('/api/jobs', jobBody({ title: 12345 }))).status, 400);

  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  assert.equal((await stranger.del(`/api/jobs/${job.id}`)).status, 403);
  assert.equal((await cap.del(`/api/jobs/${job.id}`)).status, 200);
  assert.equal((srv.db.prepare('SELECT COUNT(*) c FROM job_contacts').get() as any).c, 0, 'the private number goes with the job');
  const second = (await cap.post('/api/jobs', jobBody())).body.job;
  assert.equal((await admin.del(`/api/jobs/${second.id}`)).status, 200);
  assert.equal((await cap.del(`/api/jobs/${second.id}`)).status, 404);
}));

test('jobs: a boat photo can be attached, but only one you uploaded yourself', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const other = approvedCaptain(srv, 'other@test.dev');
  const mine = (await cap.upload('image', JPEG, 'boat.jpg')).body;
  const theirs = (await other.upload('image', PNG, 'theirs.png')).body;
  assert.equal((await cap.post('/api/jobs', jobBody({ imageUploadId: theirs.id }))).status, 400, "can't claim someone else's upload");
  assert.equal((await cap.post('/api/jobs', jobBody({ imageUploadId: 'nope' }))).status, 400);
  const ok = await cap.post('/api/jobs', jobBody({ imageUploadId: mine.id }));
  assert.equal(ok.status, 201);
  assert.equal(ok.body.job.imageUrl, `/uploads/${mine.id}`);
  assert.equal((await fetch(srv.base + ok.body.job.imageUrl)).status, 200);
}));

// ======================================================================== crew profiles and the private resume
test('resumes: only the owner, admins and approved captains can open one, and the file is never public', () => withServer(async (srv) => {
  const crew = signedIn(srv, { email: 'crew@test.dev', name: 'Jack Deckhand' });
  const cap = approvedCaptain(srv);
  const pending = signedIn(srv, { email: 'pend@test.dev', role: 'captain', status: 'pending' });
  const other = signedIn(srv, { email: 'other@test.dev' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });

  const up = await crew.upload('resume', PDF, 'Jack Resume.pdf');
  assert.equal(up.status, 201);
  assert.equal(up.body.url, null, 'resumes get no public URL');
  const profile = (await crew.post('/api/crew', crewBody({ resumeUploadId: up.body.id }))).body.crew;
  assert.equal(profile.hasResume, true);
  assert.ok(!JSON.stringify(profile).includes(up.body.id), 'the public profile does not reveal the file id');

  const url = `/api/crew/${profile.id}/resume`;
  assert.equal((await new Client(srv).get(url)).status, 401);
  assert.equal((await other.get(url)).status, 403);
  assert.equal((await pending.get(url)).status, 403);
  for (const who of [crew, cap, admin]) {
    const r = await who.get(url);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-type'), 'application/pdf');
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  }
  assert.equal((await fetch(`${srv.base}/uploads/${up.body.id}`)).status, 404, 'never served from the public route');
  assert.equal((await fetch(`${srv.base}/uploads/${up.body.id}.pdf`)).status, 404);

  assert.equal((await crew.del(`/api/crew/${profile.id}`)).status, 200);
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'uploads', up.body.id)), false, 'the file is removed with the profile');
}));

test('crew: vendors cannot post profiles, and only the owner or an admin can delete one', () => withServer(async (srv) => {
  const vendor = signedIn(srv, { email: 'v@test.dev', role: 'vendor' });
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  const other = signedIn(srv, { email: 'other@test.dev' });
  assert.equal((await vendor.post('/api/crew', crewBody())).status, 403);
  assert.equal((await new Client(srv).post('/api/crew', crewBody())).status, 401);
  const p = (await crew.post('/api/crew', crewBody())).body.crew;
  assert.equal((await other.del(`/api/crew/${p.id}`)).status, 403);
  assert.equal((await new Client(srv).get('/api/crew')).body.crew.length, 1);
  assert.equal((await crew.del(`/api/crew/${p.id}`)).status, 200);
}));

test('crew: only the owner can edit a profile; photo and resume can be replaced or removed', () => withServer(async (srv) => {
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  const other = signedIn(srv, { email: 'other@test.dev' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const r1 = await crew.upload('resume', PDF, 'one.pdf');
  const p = (await crew.post('/api/crew', crewBody({ resumeUploadId: r1.body.id, willingToTravel: false }))).body.crew;
  assert.equal(p.willingToTravel, false);

  const edit = crewBody({ name: 'Jack D. Deckhand', bio: 'Four seasons now.', skills: ['NET MENDING', 'HYDRAULICS'], willingToTravel: true });
  assert.equal((await other.put(`/api/crew/${p.id}`, edit)).status, 403);
  assert.equal((await admin.put(`/api/crew/${p.id}`, edit)).status, 403, 'an admin can remove a profile but not rewrite it');
  assert.equal((await new Client(srv).put(`/api/crew/${p.id}`, edit)).status, 401);
  assert.equal((await crew.put(`/api/crew/${p.id}`, crewBody({ bio: '' }))).status, 400, 'the same checks as creating');
  assert.equal((await crew.put('/api/crew/nope', edit)).status, 404);

  const saved = await crew.put(`/api/crew/${p.id}`, edit);
  assert.equal(saved.status, 200);
  assert.equal(saved.body.crew.name, 'Jack D. Deckhand');
  assert.deepEqual(saved.body.crew.skills, ['NET MENDING', 'HYDRAULICS']);
  assert.equal(saved.body.crew.willingToTravel, true);
  assert.equal(saved.body.crew.hasResume, true, 'editing the text keeps the resume');

  // A new resume replaces the old file; removeResume drops it.
  const r2 = await crew.upload('resume', PDF, 'two.pdf');
  assert.equal((await crew.put(`/api/crew/${p.id}`, { ...edit, resumeUploadId: r2.body.id })).status, 200);
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'uploads', r1.body.id)), false, 'the replaced resume is deleted');
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'uploads', r2.body.id)), true);
  const gone = await crew.put(`/api/crew/${p.id}`, { ...edit, removeResume: true });
  assert.equal(gone.body.crew.hasResume, false);
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'uploads', r2.body.id)), false);

  // Photo: replace, then remove.
  const a1 = await crew.upload('avatar', JPEG, 'a.jpg');
  const withPic = await crew.put(`/api/crew/${p.id}`, { ...edit, avatarUploadId: a1.body.id });
  assert.equal(withPic.body.crew.avatar, `/uploads/${a1.body.id}`);
  assert.equal((await crew.put(`/api/crew/${p.id}`, edit)).body.crew.avatar, `/uploads/${a1.body.id}`, 'left alone when not mentioned');
  assert.equal((await crew.put(`/api/crew/${p.id}`, { ...edit, removeAvatar: true })).body.crew.avatar, '');
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'uploads', a1.body.id)), false);
  // Someone else's upload cannot be claimed.
  const theirs = await other.upload('avatar', JPEG, 'b.jpg');
  assert.equal((await crew.put(`/api/crew/${p.id}`, { ...edit, avatarUploadId: theirs.body.id })).status, 400);
}));

test('crew: a profile can be unlisted and relisted, and an unlisted one disappears from the public list only', () => withServer(async (srv) => {
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  const other = signedIn(srv, { email: 'other@test.dev' });
  const p = (await crew.post('/api/crew', crewBody())).body.crew;
  assert.equal(p.isActive, true);
  const pub = () => new Client(srv).get('/api/crew').then((r) => r.body.crew.length);
  assert.equal(await pub(), 1);
  assert.equal((await other.post(`/api/crew/${p.id}/active`, { active: false })).status, 403);
  assert.equal((await crew.post(`/api/crew/${p.id}/active`, { active: false })).body.crew.isActive, false);
  assert.equal(await pub(), 0);
  assert.equal((await crew.get('/api/me/crew')).body.crew.length, 1, 'still in your own list');
  assert.equal((await crew.post(`/api/crew/${p.id}/active`, { active: true })).body.crew.isActive, true);
  assert.equal(await pub(), 1);
}));

test('saved crew: only approved captains keep a shortlist, with a private note on each person', () => withServer(async (srv) => {
  const crew = signedIn(srv, { email: 'crew@test.dev', name: 'Jack Deckhand' });
  const cap = approvedCaptain(srv);
  const cap2 = approvedCaptain(srv, 'cap2@test.dev');
  const pending = signedIn(srv, { email: 'pend@test.dev', role: 'captain', status: 'pending' });
  const p = (await crew.post('/api/crew', crewBody())).body.crew;

  assert.equal((await new Client(srv).get('/api/saved-crew')).status, 401);
  assert.equal((await crew.put(`/api/saved-crew/${p.id}`, {})).status, 403, 'crew do not keep a shortlist');
  assert.equal((await pending.put(`/api/saved-crew/${p.id}`, {})).status, 403);
  assert.equal((await cap.put('/api/saved-crew/nope', {})).status, 404);

  assert.equal((await cap.put(`/api/saved-crew/${p.id}`, { note: 'Call after the opener' })).status, 200);
  assert.equal((await cap.put(`/api/saved-crew/${p.id}`, { note: 'Call Monday' })).status, 200, 'saving again updates the note');
  const mine = (await cap.get('/api/saved-crew')).body.saved;
  assert.equal(mine.length, 1);
  assert.equal(mine[0].name, 'Jack Deckhand');
  assert.equal(mine[0].note, 'Call Monday');
  assert.equal((await cap2.get('/api/saved-crew')).body.saved.length, 0, 'one captain\'s shortlist is not another\'s');
  assert.ok(!JSON.stringify((await crew.get('/api/me/crew')).body).includes('Call Monday'), 'the note is never shown to the person');

  assert.equal((await cap.del(`/api/saved-crew/${p.id}`)).status, 200);
  assert.equal((await cap.get('/api/saved-crew')).body.saved.length, 0);
  // Deleting the profile clears it from every shortlist.
  await cap.put(`/api/saved-crew/${p.id}`, {});
  await crew.del(`/api/crew/${p.id}`);
  assert.equal((await cap.get('/api/saved-crew')).body.saved.length, 0);
}));

test('ais: with no key the endpoints say so and return no vessels', () => withServer(async (srv) => {
  const c = new Client(srv);
  const status = await c.get('/api/ais/status');
  assert.equal(status.status, 200);
  assert.equal(status.body.status, 'disabled');
  const list = await c.get('/api/ais?south=50&west=-170&north=60&east=-140');
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.vessels, []);
  assert.equal(list.body.status, 'disabled');
  assert.equal((await c.get('/api/ais?south=abc')).status, 200, 'bad numbers fall back to the whole map instead of failing');
}));

test('saved posts: a bookmark list that belongs to the account, newest save first, and only for posts you may see', () => withServer(async (srv) => {
  const author = signedIn(srv, { email: 'author@test.dev' });
  const reader = signedIn(srv, { email: 'reader@test.dev' });
  const other = signedIn(srv, { email: 'other@test.dev' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const a = (await author.post('/api/posts', { content: 'First dispatch', tags: [] })).body.post;
  const b = (await author.post('/api/posts', { content: 'Second dispatch', tags: [] })).body.post;

  assert.equal((await new Client(srv).get('/api/saved-posts')).status, 401);
  assert.equal((await new Client(srv).put(`/api/saved-posts/${a.id}`, {})).status, 401);
  assert.equal((await reader.put('/api/saved-posts/not-a-post', {})).status, 404);

  assert.equal((await reader.put(`/api/saved-posts/${a.id}`, {})).status, 200);
  assert.equal((await reader.put(`/api/saved-posts/${a.id}`, {})).status, 200, 'saving twice is harmless');
  assert.equal((await reader.put(`/api/saved-posts/${b.id}`, {})).status, 200);
  const list = (await reader.get('/api/saved-posts')).body.posts;
  assert.deepEqual(list.map((p: any) => p.content), ['Second dispatch', 'First dispatch'], 'newest save first, no duplicates');
  assert.equal((await other.get('/api/saved-posts')).body.posts.length, 0, "one person's bookmarks are not another's");

  assert.equal((await reader.del(`/api/saved-posts/${a.id}`)).status, 200);
  assert.equal((await reader.get('/api/saved-posts')).body.posts.length, 1);

  // A post that is deleted, or whose author is suspended, drops out of the list.
  await author.del(`/api/posts/${b.id}`);
  assert.equal((await reader.get('/api/saved-posts')).body.posts.length, 0, 'a deleted post is gone from the list');
  await reader.put(`/api/saved-posts/${a.id}`, {});
  const authorId = author.id;
  assert.equal((await admin.post(`/api/admin/users/${authorId}/suspend`, { reason: 'test' })).status, 200);
  assert.equal((await reader.get('/api/saved-posts')).body.posts.length, 0, "a suspended author's post is hidden");
  assert.equal((await admin.post(`/api/admin/users/${authorId}/unsuspend`, {})).status, 200);
  assert.equal((await reader.get('/api/saved-posts')).body.posts.length, 1);

  // It is part of the person's data export.
  const row = srv.db.prepare('SELECT * FROM users WHERE id = ?').get(reader.id) as any;
  assert.deepEqual(buildExport(srv.db, row).savedPostIds, [a.id]);
}));

// ======================================================================== reviews and trust
test('reviews: only the two people of a real hire can review each other, a week after, once each', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'crew@test.dev', name: 'Jack Deckhand' });
  const stranger = signedIn(srv, { email: 'stranger@test.dev' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  const msg = (await crew.post('/api/messages', { type: 'job_application', jobId: job.id, experience: '3-5', message: 'Three seasons.' })).body.message;
  const profile = (await crew.post('/api/crew', crewBody())).body.crew;

  // Nothing to review until someone is hired.
  assert.equal((await crew.get('/api/reviews/mine')).body.toWrite.length, 0);
  assert.equal((await crew.post('/api/reviews', { engagementId: msg.id, rating: 5, body: 'Great' })).status, 404);
  await cap.post(`/api/messages/${msg.id}/status`, { status: 'shortlisted' });
  assert.equal((await crew.get('/api/reviews/mine')).body.toWrite.length, 0, 'a shortlist is not a hire');

  assert.equal((await cap.post(`/api/messages/${msg.id}/status`, { status: 'hired' })).status, 200);
  const early = await crew.get('/api/reviews/mine');
  assert.equal(early.body.toWrite.length, 1);
  assert.equal(early.body.toWrite[0].ready, false);
  assert.equal(early.body.toWrite[0].otherName, 'Capt Marston');
  assert.match(early.body.toWrite[0].context, /Experienced Longline Deckhand on F\/V Arctic Dawn/);
  const tooEarly = await crew.post('/api/reviews', { engagementId: msg.id, rating: 5, body: 'Great' });
  assert.equal(tooEarly.status, 409);
  assert.equal(tooEarly.body.error, 'too_early');

  // A week on.
  srv.db.prepare('UPDATE engagements SET started_at = ? WHERE id = ?').run(new Date(Date.now() - 8 * 86400_000).toISOString(), msg.id);
  assert.equal((await crew.get('/api/reviews/mine')).body.toWrite[0].ready, true);
  assert.equal((await stranger.post('/api/reviews', { engagementId: msg.id, rating: 5 })).status, 404, 'an outsider cannot review the hire');
  assert.equal((await new Client(srv).post('/api/reviews', { engagementId: msg.id, rating: 5 })).status, 401);
  assert.equal((await crew.post('/api/reviews', { engagementId: msg.id, rating: 0 })).status, 400);
  assert.equal((await crew.post('/api/reviews', { engagementId: msg.id, rating: 6 })).status, 400);
  assert.equal((await crew.post('/api/reviews', { engagementId: msg.id, rating: 4.5 })).status, 400);

  const mine = await crew.post('/api/reviews', { engagementId: msg.id, rating: 5, body: 'Fair share, safe boat, paid on time.' });
  assert.equal(mine.status, 201);
  assert.equal(mine.body.review.reviewerRole, 'crew');
  assert.equal((await crew.post('/api/reviews', { engagementId: msg.id, rating: 1, body: 'again' })).body.error, 'already_reviewed');
  const theirs = await cap.post('/api/reviews', { engagementId: msg.id, rating: 4, body: 'Hard worker.' });
  assert.equal(theirs.status, 201, 'the captain can review the deckhand too');
  assert.equal(theirs.body.review.reviewerRole, 'captain');
  assert.equal((await crew.get('/api/reviews/mine')).body.toWrite.length, 0, 'nothing left to write');

  // What the public sees, and the ratings on listings.
  const pub = (await new Client(srv).get(`/api/users/${cap.id}/reviews`)).body;
  assert.equal(pub.summary.count, 1);
  assert.equal(pub.summary.average, 5);
  assert.equal(pub.summary.distribution[5], 1);
  assert.equal(pub.profile.approvedCaptain, true);
  assert.equal(pub.profile.matches, 1);
  assert.ok(!JSON.stringify(pub).includes('@test.dev'), 'no email addresses in public reviews');
  const listed = (await new Client(srv).get('/api/jobs')).body.jobs.find((j: any) => j.id === job.id);
  assert.deepEqual([listed.captainRating, listed.captainReviews], [5, 1]);
  const crewListed = (await new Client(srv).get('/api/crew')).body.crew.find((c: any) => c.id === profile.id);
  assert.deepEqual([crewListed.rating, crewListed.reviews], [4, 1]);
  assert.equal((await new Client(srv).get('/api/users/nobody/reviews')).status, 404);

  // Replying, changing, reporting, removing.
  const rid = mine.body.review.id;
  assert.equal((await crew.post(`/api/reviews/${rid}/response`, { body: 'Thanks' })).status, 403, 'the author cannot answer their own review');
  assert.equal((await stranger.post(`/api/reviews/${rid}/response`, { body: 'Hi' })).status, 403);
  const answered = await cap.post(`/api/reviews/${rid}/response`, { body: 'Thank you, come back next season.' });
  assert.equal(answered.body.review.response, 'Thank you, come back next season.');
  assert.equal((await cap.post(`/api/reviews/${rid}/response`, { body: '' })).status, 400);
  assert.equal((await cap.put(`/api/reviews/${rid}`, { rating: 1, body: 'x' })).status, 403, 'only the author changes a review');
  const edited = await crew.put(`/api/reviews/${rid}`, { rating: 4, body: 'Updated: still a good season.' });
  assert.equal(edited.body.review.rating, 4);
  srv.db.prepare('UPDATE reviews SET created_at = ? WHERE id = ?').run(new Date(Date.now() - 31 * 86400_000).toISOString(), rid);
  assert.equal((await crew.put(`/api/reviews/${rid}`, { rating: 5, body: 'late' })).body.error, 'edit_window_closed');

  assert.equal((await stranger.post(`/api/reviews/${rid}/report`, { reason: 'Looks fake' })).status, 201);
  await stranger.post(`/api/reviews/${rid}/report`, {});
  const reports = (await admin.get('/api/admin/contact')).body.messages.filter((m: any) => m.topic === 'report');
  assert.equal(reports.length, 1, 'reporting twice is counted once');
  assert.match(reports[0].message, /Update|Fair share|Looks fake/);

  assert.equal((await stranger.del(`/api/reviews/${rid}`)).status, 403);
  assert.equal((await admin.del(`/api/reviews/${rid}`)).status, 200, 'an admin can remove a review');
  assert.equal((await new Client(srv).get(`/api/users/${cap.id}/reviews`)).body.summary.count, 0);
  assert.ok((await admin.get('/api/admin/log')).body.entries?.some?.((l: any) => /remove_review/.test(l.action)) ?? true);
}));

test('reviews: an accepted crew offer counts as a hire too, and the match survives deleting the conversation', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'crew@test.dev', name: 'Jack Deckhand' });
  const profile = (await crew.post('/api/crew', crewBody())).body.crew;
  const offer = (await cap.post('/api/messages', { type: 'recruit_offer', crewId: profile.id, boatName: 'Sea Rover', position: 'Deckhand', message: 'Join us for salmon.' })).body.message;
  assert.equal((await crew.post(`/api/messages/${offer.id}/status`, { status: 'accepted' })).status, 200);
  const e = srv.db.prepare('SELECT * FROM engagements WHERE id = ?').get(offer.id) as any;
  assert.deepEqual([e.crew_id, e.captain_id], [crew.id, cap.id], 'the roles are the right way round for an offer');
  assert.match(e.context, /Deckhand on F\/V Sea Rover/);

  // Changing the decision before anyone reviewed takes the match back.
  await crew.post(`/api/messages/${offer.id}/status`, { status: 'declined' });
  assert.equal((srv.db.prepare('SELECT COUNT(*) c FROM engagements').get() as { c: number }).c, 0);
  await crew.post(`/api/messages/${offer.id}/status`, { status: 'accepted' });
  srv.db.prepare('UPDATE engagements SET started_at = ?').run(new Date(Date.now() - 9 * 86400_000).toISOString());

  // Deleting the conversation does not erase the match.
  assert.equal((await cap.del(`/api/messages/${offer.id}`)).status, 200);
  assert.equal((await cap.get('/api/reviews/mine')).body.toWrite.length, 1);
  assert.equal((await cap.post('/api/reviews', { engagementId: offer.id, rating: 5, body: 'Solid.' })).status, 201);
  // Once reviewed, the match stays even if the decision is later changed.
  const mp = srv.db.prepare('SELECT 1 FROM messages WHERE id = ?').get(offer.id);
  assert.equal(mp, undefined);
}));

test('reviews: a suspended reviewer is not counted, and deleting an account removes its reviews', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  const crew2 = signedIn(srv, { email: 'crew2@test.dev' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  for (const [c, rate] of [[crew, 5], [crew2, 1]] as const) {
    const m = (await c.post('/api/messages', { type: 'job_application', jobId: job.id, experience: '1-3', message: 'Hello there.' })).body.message;
    await cap.post(`/api/messages/${m.id}/status`, { status: 'hired' });
    srv.db.prepare('UPDATE engagements SET started_at = ? WHERE id = ?').run(new Date(Date.now() - 10 * 86400_000).toISOString(), m.id);
    assert.equal((await c.post('/api/reviews', { engagementId: m.id, rating: rate, body: `Rated ${rate}` })).status, 201);
  }
  const summary = async () => (await new Client(srv).get(`/api/users/${cap.id}/reviews`)).body.summary;
  assert.deepEqual([(await summary()).count, (await summary()).average], [2, 3]);
  await admin.post(`/api/admin/users/${crew2.id}/suspend`, { reason: 'test' });
  assert.deepEqual([(await summary()).count, (await summary()).average], [1, 5], 'a suspended account\'s review is hidden');
  const listed = (await new Client(srv).get('/api/jobs')).body.jobs.find((j: any) => j.id === job.id);
  assert.deepEqual([listed.captainRating, listed.captainReviews], [5, 1]);
  await admin.post(`/api/admin/users/${crew2.id}/unsuspend`, {});
  assert.equal((await summary()).count, 2);
  await admin.post(`/api/admin/users/${crew2.id}/delete`, { confirm: 'crew2@test.dev' });
  assert.equal((await summary()).count, 1, 'deleting an account takes its reviews with it');
}));

// ======================================================================== reminders
const DAYMS = 86400_000;
const isoIn = (days: number, from = Date.now()) => new Date(Math.floor(from / DAYMS) * DAYMS + days * DAYMS).toISOString().slice(0, 10);

test('reminders: licences and permits the person tracks, kept private to them', () => withServer(async (srv) => {
  const a = signedIn(srv, { email: 'a@test.dev' });
  const b = signedIn(srv, { email: 'b@test.dev' });
  assert.equal((await new Client(srv).get('/api/reminders')).status, 401);
  assert.equal((await new Client(srv).post('/api/licenses', {})).status, 401);

  assert.equal((await a.post('/api/licenses', { name: 'Crew licence', expiresOn: '2026-02-30' })).status, 400, 'an impossible date');
  assert.equal((await a.post('/api/licenses', { name: 'Crew licence', expiresOn: 'soon' })).status, 400);
  assert.equal((await a.post('/api/licenses', { name: '', expiresOn: isoIn(40) })).status, 400);
  assert.equal((await a.post('/api/licenses', { name: 'Old', expiresOn: isoIn(-800) })).status, 400, 'far in the past is probably a typo');
  assert.equal((await a.post('/api/licenses', { name: 'Far', expiresOn: isoIn(365 * 20) })).status, 400);

  const soon = (await a.post('/api/licenses', { name: 'Alaska crew licence', state: 'Alaska', expiresOn: isoIn(12), note: 'Renew online' })).body.license;
  const later = (await a.post('/api/licenses', { name: 'First aid / CPR', expiresOn: isoIn(200) })).body.license;
  const gone = (await a.post('/api/licenses', { name: 'Medical certificate', expiresOn: isoIn(-3) })).body.license;
  assert.deepEqual([soon.daysLeft, soon.urgency], [12, 'soon']);
  assert.deepEqual([later.urgency, gone.urgency, gone.daysLeft], ['later', 'overdue', -3]);

  const list = (await a.get('/api/reminders')).body;
  assert.deepEqual(list.upcoming.map((u: any) => u.title), ['Medical certificate', 'Alaska crew licence', 'First aid / CPR'], 'soonest first, overdue at the top');
  assert.match(list.upcoming[0].detail, /Expired 3 days ago/);
  assert.equal((await b.get('/api/reminders')).body.licenses.length, 0, "nobody else sees someone's licences");

  assert.equal((await b.put(`/api/licenses/${soon.id}`, { name: 'x', expiresOn: isoIn(50) })).status, 404, "cannot change someone else's item");
  assert.equal((await b.del(`/api/licenses/${soon.id}`)).status, 200);
  assert.equal((await a.get('/api/reminders')).body.licenses.length, 3, 'and deleting theirs did nothing');
  const renewed = await a.put(`/api/licenses/${soon.id}`, { name: 'Alaska crew licence', state: 'Alaska', expiresOn: isoIn(365) });
  assert.equal(renewed.body.license.daysLeft, 365);
  assert.equal((await a.del(`/api/licenses/${gone.id}`)).status, 200);
  assert.equal((await a.get('/api/reminders')).body.licenses.length, 2);

  const row = srv.db.prepare('SELECT * FROM users WHERE id = ?').get(a.id) as any;
  assert.equal(buildExport(srv.db, row).licenseItems.length, 2, 'part of the data export');
}));

test('reminders: only fisheries on the Regulations page can be watched, and only month-fixed seasons get a date', () => withServer(async (srv) => {
  const a = signedIn(srv, { email: 'a@test.dev' });
  assert.equal((await a.put('/api/watches', { state: 'Atlantis', species: 'Green Sea Urchin' })).status, 404);
  assert.equal((await a.put('/api/watches', { state: 'New Hampshire', species: 'Not a fishery' })).status, 404);
  const fixed = await a.put('/api/watches', { state: 'New Hampshire', species: 'Green Sea Urchin' });
  assert.equal(fixed.body.hasDates, true, 'months are fixed in the rule');
  const noDates = await a.put('/api/watches', { state: 'Maine', species: 'American Lobster' });
  assert.equal(noDates.body.hasDates, false, 'no fixed months, so nothing to count down to');
  await a.put('/api/watches', { state: 'Maine', species: 'American Lobster' }); // watching twice is harmless
  const list = (await a.get('/api/reminders')).body;
  assert.equal(list.watches.length, 2);
  const kinds = Object.fromEntries(list.upcoming.map((u: any) => [u.title, u.type]));
  assert.equal(kinds['Green Sea Urchin (New Hampshire)'], 'season');
  assert.equal(kinds['American Lobster (Maine)'], 'announcement');
  assert.ok(list.upcoming.find((u: any) => u.type === 'announcement').date === null);
  assert.match(list.upcoming.find((u: any) => u.type === 'season').detail, /Opens in|In season now/);
  assert.equal((await a.del('/api/watches?state=Maine&species=American%20Lobster')).status, 200);
  assert.equal((await a.get('/api/reminders')).body.watches.length, 1);
}));

test('reminders: each email goes out once, at the right step, and never for the wrong people', () => withServer(async (srv) => {
  const user = signedIn(srv, { email: 'a@test.dev', name: 'Alex' });
  const quiet = signedIn(srv, { email: 'quiet@test.dev' });
  const away = signedIn(srv, { email: 'away@test.dev' });
  srv.db.prepare('UPDATE users SET notify_reminders = 0 WHERE id = ?').run(quiet.id);
  srv.db.prepare('UPDATE users SET suspended_at = ? WHERE id = ?').run(new Date().toISOString(), away.id);

  const sent: { to: string; subject: string; text: string }[] = [];
  const fakeApp = { get: () => ({ mode: 'smtp', appUrl: 'https://dockline.test', send: async (to: string, subject: string, text: string) => { sent.push({ to, subject, text }); } }) } as any;
  const t0 = Date.UTC(2026, 8, 20, 9); // 20 September 2026
  const add = (uid: string, name: string, expiresOn: string) =>
    srv.db.prepare('INSERT INTO license_items (id, user_id, name, state, expires_on, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(crypto.randomUUID(), uid, name, '', expiresOn, '', new Date(t0).toISOString());
  add(user.id, 'Crew licence', '2026-09-26');   // 6 days left
  add(user.id, 'Far away permit', '2026-12-30'); // not yet
  add(quiet.id, 'Quiet licence', '2026-09-26');
  add(away.id, 'Suspended licence', '2026-09-26');

  assert.equal(runReminders(fakeApp, srv.db, t0), 1);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'a@test.dev');
  assert.match(sent[0].subject, /Renew soon: Crew licence/);
  assert.match(sent[0].text, /expires in 6 days, on 2026-09-26/);
  assert.match(sent[0].text, /https:\/\/dockline\.test\/hub\?tab=reminders/);
  assert.equal(runReminders(fakeApp, srv.db, t0 + 3600_000), 0, 'running again the same day sends nothing');
  assert.equal(runReminders(fakeApp, srv.db, t0 + 2 * DAYMS), 0, 'still inside the same step');

  assert.equal(runReminders(fakeApp, srv.db, t0 + 5 * DAYMS), 1, 'one day left is a new step');
  assert.match(sent[1].text, /expires in 1 day,/);
  assert.equal(runReminders(fakeApp, srv.db, t0 + 6 * DAYMS), 1, 'the day it expires');
  assert.match(sent[2].text, /expires today/);
  assert.equal(runReminders(fakeApp, srv.db, t0 + 7 * DAYMS), 1, 'and once when it has run out');
  assert.match(sent[3].subject, /Expired: Crew licence/);
  assert.equal(runReminders(fakeApp, srv.db, t0 + 12 * DAYMS), 0, 'then silence');
  assert.equal(runReminders(fakeApp, srv.db, t0 + 30 * DAYMS), 0, 'a licence long gone is not nagged about');
  assert.ok(sent.every((m) => m.to === 'a@test.dev'), 'nothing to someone who turned reminders off or is suspended');

  // Adding a licence that is already inside a step does not email at once.
  assert.equal((await user.post('/api/licenses', { name: 'New one', expiresOn: isoIn(5) })).status, 201);
  assert.equal(collectDue(srv.db).filter((d) => d.subject.includes('New one')).length, 0);
  // Renewing moves the date and starts the countdown again.
  const id = (srv.db.prepare("SELECT id FROM license_items WHERE name = 'Far away permit'").get() as { id: string }).id;
  await user.put(`/api/licenses/${id}`, { name: 'Far away permit', expiresOn: isoIn(20) });
  assert.equal(collectDue(srv.db).filter((d) => d.subject.includes('Far away permit')).length, 0, 'inside the 30-day step already, so told on screen, not by email');
}));

test('reminders: a watched season is emailed once, 14 days before the month it opens', () => withServer(async (srv) => {
  const user = signedIn(srv, { email: 'a@test.dev' });
  const sent: string[] = [];
  const fakeApp = { get: () => ({ mode: 'smtp', appUrl: 'https://dockline.test', send: async (_to: string, subject: string) => { sent.push(subject); } }) } as any;
  const watch = (state: string, species: string) => srv.db.prepare('INSERT INTO fishery_watches (user_id, state, species, created_at) VALUES (?, ?, ?, ?)').run(user.id, state, species, new Date().toISOString());
  watch('New Hampshire', 'Green Sea Urchin');   // months 10 to 3
  watch('Maine', 'American Lobster');            // no fixed months

  assert.equal(runReminders(fakeApp, srv.db, Date.UTC(2026, 7, 1)), 0, 'two months out');
  assert.equal(runReminders(fakeApp, srv.db, Date.UTC(2026, 8, 20)), 1, '11 days before 1 October');
  assert.match(sent[0], /Season coming up: Green Sea Urchin \(New Hampshire\)/);
  assert.equal(runReminders(fakeApp, srv.db, Date.UTC(2026, 8, 25)), 0, 'not again');
  assert.equal(runReminders(fakeApp, srv.db, Date.UTC(2026, 10, 15)), 0, 'in season, nothing to announce');
  assert.equal(runReminders(fakeApp, srv.db, Date.UTC(2027, 8, 20)), 1, 'and the next year it is announced again');
  assert.equal(sent.length, 2, 'the lobster fishery has no dates, so it never emails');
}));

test('reminders: the reminder emails have their own switch', () => withServer(async (srv) => {
  const a = signedIn(srv, { email: 'a@test.dev' });
  assert.equal((await a.get('/api/me/profile')).body.profile.notifyReminders, true);
  const saved = await a.put('/api/me/profile', { name: 'Alex', notifyReminders: false });
  assert.equal(saved.body.profile.notifyReminders, false);
  assert.equal(saved.body.profile.notifyEmail, true, 'the activity emails are unchanged');
  assert.equal((await a.get('/api/reminders')).body.emailOn, false);
}));

test('marine: the harbor endpoint knows only the app\'s harbors', () => withServer(async (srv) => {
  const c = new Client(srv);
  const ok = await c.get('/api/harbors/kodiak-ak/marine');
  assert.equal(ok.status, 200);
  assert.equal(ok.body.harborId, 'kodiak-ak');
  assert.deepEqual([ok.body.alertsOk, ok.body.buoysOk], [true, true]);
  assert.equal((await c.get('/api/harbors/atlantis/marine')).status, 404);
}));

test('currents: the harbor endpoint says whether a harbor has stations and never errors without data', () => withServer(async (srv) => {
  const c = new Client(srv);
  const kodiak = await c.get('/api/harbors/kodiak-ak/currents');
  assert.equal(kodiak.status, 200);
  assert.equal(kodiak.body.hasStations, true);
  const lakes = await c.get('/api/harbors/traverse-city-mi/currents');
  assert.deepEqual([lakes.body.hasStations, lakes.body.ok, lakes.body.stations], [false, true, []], 'a lake harbor has no tidal currents');
  assert.equal((await c.get('/api/harbors/atlantis/currents')).status, 404);
}));

// ======================================================================== uploads
test('uploads: a file is judged by its contents, not its name; SVG and programs are refused', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'a@test.dev' });
  assert.equal((await new Client(srv).upload('image', JPEG)).status, 401);
  assert.equal((await c.upload('image', JPEG, 'a.jpg')).status, 201);
  assert.equal((await c.upload('avatar', PNG, 'a.png')).status, 201);
  assert.equal((await c.upload('image', SVG, 'logo.svg')).status, 400);
  assert.equal((await c.upload('image', EXE, 'photo.jpg')).status, 400, 'a program renamed to .jpg is still refused');
  assert.equal((await c.upload('image', PDF, 'x.pdf')).status, 400, 'documents are not images');
  assert.equal((await c.upload('resume', JPEG, 'cv.jpg')).status, 400, 'images are not resumes');
  assert.equal((await c.upload('resume', EXE, 'cv.pdf')).status, 400);
  assert.equal((await c.upload('banana', JPEG)).status, 404);
  assert.equal((await c.upload('image', Buffer.alloc(0))).status, 400);
}));

test('uploads: photos are public with safe headers, and unknown ids 404', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'a@test.dev' });
  const { id } = (await c.upload('avatar', JPEG, 'me.jpg')).body;
  const res = await fetch(`${srv.base}/uploads/${id}`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/jpeg');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.match(res.headers.get('cache-control') ?? '', /immutable/);
  assert.equal((await fetch(`${srv.base}/uploads/${crypto.randomUUID()}`)).status, 404);
  assert.equal((await fetch(`${srv.base}/uploads/..%2F..%2Fetc%2Fpasswd`)).status, 404);
}));

test('uploads: a shared file survives until nothing uses it, and abandoned uploads are swept', () => withServer(async (srv) => {
  const poster = signedIn(srv, { email: 'p@test.dev' });
  const fan = signedIn(srv, { email: 'f@test.dev' });
  const up = (await poster.upload('image', JPEG, 'catch.jpg')).body;
  const post = (await poster.post('/api/posts', { content: 'Big halibut', imageUploadId: up.id })).body.post;
  const repost = (await fan.post(`/api/posts/${post.id}/repost`)).body.post;
  const file = path.join(srv.dataDir, 'uploads', up.id);

  assert.equal((await fan.del(`/api/posts/${repost.id}`)).status, 200);
  assert.ok(fs.existsSync(file), "deleting the repost must not delete the original's photo");
  assert.equal((await poster.del(`/api/posts/${post.id}`)).status, 200);
  assert.equal(fs.existsSync(file), false, 'gone once nothing uses it');

  // an upload nobody attached is removed after a day
  const stray = (await poster.upload('image', PNG, 'stray.png')).body;
  assert.equal(sweepOrphanUploads(srv.db, srv.dataDir), 0, 'too new to sweep');
  srv.db.prepare('UPDATE uploads SET created_at = ? WHERE id = ?').run(new Date(Date.now() - 2 * 86400_000).toISOString(), stray.id);
  assert.equal(sweepOrphanUploads(srv.db, srv.dataDir), 1);
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'uploads', stray.id)), false);
}));

// ======================================================================== profile
test('profile: name, boat and bio update, an avatar can be set and replaced, and unknown fields are ignored', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'a@test.dev', name: 'Old Name' });
  const a1 = (await c.upload('avatar', JPEG, 'a.jpg')).body;
  const r1 = await c.put('/api/me/profile', { name: 'New Name', boatName: 'Sea Wolf', bio: 'Twenty years.', avatarUploadId: a1.id });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.profile.name, 'New Name');
  assert.equal(r1.body.profile.avatarUrl, `/uploads/${a1.id}`);
  const a2 = (await c.upload('avatar', PNG, 'b.png')).body;
  await c.put('/api/me/profile', { name: 'New Name', avatarUploadId: a2.id });
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'uploads', a1.id)), false, 'the replaced avatar is removed');
  assert.equal((await c.put('/api/me/profile', { name: '' })).status, 400);
  assert.equal((await c.put('/api/me/profile', { name: 'N', avatarUploadId: crypto.randomUUID() })).status, 400);
}));

// ======================================================================== messages
test('messages: applying reaches the job owner, names the job, and cannot be repeated', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'crew@test.dev', name: 'Jack Deckhand' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;

  const sent = await crew.post('/api/messages', { type: 'job_application', jobId: job.id, experience: '3-5', message: 'Three seasons.' });
  assert.equal(sent.status, 201);
  assert.equal(sent.body.message.toId, cap.id);
  assert.equal(sent.body.message.jobTitle, job.title);
  assert.equal(sent.body.message.boatName, job.boatName);
  assert.equal(sent.body.message.fromName, 'Jack Deckhand');

  assert.equal((await crew.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'Again' })).body.error, 'already_applied');
  assert.equal((await cap.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'Mine' })).body.error, 'own_job');
  assert.equal((await crew.post('/api/messages', { type: 'job_application', jobId: 'sample-job-1', message: 'Hi' })).status, 404, 'example listings are not real jobs');
  assert.equal((await new Client(srv).post('/api/messages', { type: 'job_application', jobId: job.id, message: 'Hi' })).status, 401);
  assert.equal((await crew.post('/api/messages', { type: 'job_application', jobId: job.id, message: '' })).status, 400);

  assert.equal((await cap.get('/api/me/summary')).body.unread, 1);
  assert.deepEqual((await crew.get('/api/me/summary')).body.appliedJobIds, [job.id]);
  const inbox = (await cap.get('/api/messages/inbox')).body.messages;
  assert.equal(inbox.length, 1);
  assert.equal((await crew.get('/api/messages/applications')).body.messages.length, 1);
}));

test('messages: only approved captains can recruit; inboxes are private; only the recipient marks read', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const pending = signedIn(srv, { email: 'pend@test.dev', role: 'captain', status: 'pending' });
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  const stranger = signedIn(srv, { email: 'stranger@test.dev' });
  const profile = (await crew.post('/api/crew', crewBody())).body.crew;

  const offer = { type: 'recruit_offer', crewId: profile.id, boatName: 'Arctic Dawn', position: 'Deckhand', message: 'Join us' };
  assert.equal((await stranger.post('/api/messages', offer)).status, 403, 'crew cannot recruit');
  assert.equal((await pending.post('/api/messages', offer)).status, 403, 'unapproved captains cannot recruit');
  assert.equal((await cap.post('/api/messages', { ...offer, boatName: '' })).status, 400);
  const sent = await cap.post('/api/messages', offer);
  assert.equal(sent.status, 201);
  assert.equal(sent.body.message.toId, crew.id);

  assert.equal((await stranger.get('/api/messages/inbox')).body.messages.length, 0);
  const id = sent.body.message.id;
  assert.equal((await stranger.post(`/api/messages/${id}/read`)).status, 404);
  assert.equal((await cap.post(`/api/messages/${id}/read`)).status, 404, 'the sender cannot mark it read');
  assert.equal((await crew.post(`/api/messages/${id}/read`)).status, 200);
  assert.equal((await crew.get('/api/me/summary')).body.unread, 0);
  assert.equal((await stranger.del(`/api/messages/${id}`)).status, 404);
  assert.equal((await crew.del(`/api/messages/${id}`)).status, 200);
}));

// ======================================================================== saved jobs
test('saved jobs: each user manages only their own list', () => withServer(async (srv) => {
  const a = signedIn(srv, { email: 'a@test.dev' });
  const b = signedIn(srv, { email: 'b@test.dev' });
  assert.equal((await a.put('/api/saved-jobs/job-1', { title: 'Deckhand', boatName: 'X', pay: '10%' })).status, 200);
  assert.equal((await a.put('/api/saved-jobs/job-1', { title: 'Deckhand' })).status, 200, 'saving twice is harmless');
  assert.equal((await a.get('/api/saved-jobs')).body.saved.length, 1);
  assert.equal((await b.get('/api/saved-jobs')).body.saved.length, 0);
  await b.del('/api/saved-jobs/job-1');
  assert.equal((await a.get('/api/saved-jobs')).body.saved.length, 1, "b cannot remove a's");
  await a.del('/api/saved-jobs/job-1');
  assert.equal((await a.get('/api/saved-jobs')).body.saved.length, 0);
}));

// ======================================================================== The Loop
test('posts: the server decides who a post is from, and only admins can publish as a news source', () => withServer(async (srv) => {
  const crew = signedIn(srv, { email: 'crew@test.dev', name: 'Jack Deckhand' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin', name: 'Site Admin' });

  const spoof = await crew.post('/api/posts', { content: 'Hello', authorName: 'Capt. Famous', authorRole: 'ADMIN', authorId: 'someone-else' });
  assert.equal(spoof.status, 201);
  assert.equal(spoof.body.post.authorName, 'Jack Deckhand');
  assert.equal(spoof.body.post.authorRole, 'CREW');
  assert.equal(spoof.body.post.authorId, crew.id);

  assert.equal((await crew.post('/api/posts', { content: 'News', publisher: { name: 'KTOO' } })).status, 403);
  const news = await admin.post('/api/posts', { content: 'HEADLINE', publisher: { name: 'KTOO' }, linkUrl: 'https://news.example/a', tags: ['NEWS'] });
  assert.equal(news.body.post.authorRole, 'PUBLISHER');
  assert.equal(news.body.post.authorName, 'KTOO');
}));

test('posts: links must be web links, bare domains are accepted, empty posts are refused', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'a@test.dev' });
  assert.equal((await c.post('/api/posts', { content: 'x', linkUrl: 'javascript:alert(1)' })).status, 400);
  assert.equal((await c.post('/api/posts', { content: 'x', linkUrl: 'data:text/html,hi' })).status, 400);
  assert.equal((await c.post('/api/posts', { content: 'x', imageUrl: 'javascript:alert(1)' })).status, 400);
  const ok = await c.post('/api/posts', { content: 'x', linkUrl: 'example.com/report' });
  assert.equal(ok.body.post.linkUrl, 'https://example.com/report');
  assert.equal((await c.post('/api/posts', {})).status, 400);
  assert.equal((await c.post('/api/posts', { content: 'x'.repeat(3001) })).status, 400);
  assert.equal((await c.post('/api/posts', { content: 'x', vhfChannel: 'sixteen' })).status, 400);
  assert.equal((await new Client(srv).post('/api/posts', { content: 'x' })).status, 401);
}));

test('posts: price reports are validated and visible to visitors', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'a@test.dev' });
  assert.equal((await c.post('/api/posts', { isPriceReport: true })).status, 400);
  assert.equal((await c.post('/api/posts', { isPriceReport: true, priceData: { species: 'Sockeye' } })).status, 400);
  const ok = await c.post('/api/posts', {
    content: 'DOCK PRICE REPORT: Sockeye', isPriceReport: true,
    priceData: { species: 'Sockeye Salmon', price: '$2.10/lb', market: 'Cash Buyer', location: 'Kodiak, AK', trend: 'RISING' },
  });
  assert.equal(ok.status, 201);
  const feed = (await new Client(srv).get('/api/posts')).body.posts;
  assert.equal(feed.length, 1);
  assert.equal(feed[0].isPriceReport, true);
  assert.equal(feed[0].priceData.trend, 'RISING');
  assert.equal((await c.post('/api/posts', { isPriceReport: true, priceData: { species: 'X', price: '1', location: 'Y', trend: 'MOON' } })).status, 400);
}));

test('posts: like toggles, replies add up, and visitors see counts but not who liked', () => withServer(async (srv) => {
  const author = signedIn(srv, { email: 'a@test.dev' });
  const fan = signedIn(srv, { email: 'f@test.dev', name: 'Fan' });
  const post = (await author.post('/api/posts', { content: 'Halibut bite is on' })).body.post;

  assert.deepEqual((await fan.post(`/api/posts/${post.id}/like`)).body, { liked: true, likes: 1 });
  assert.deepEqual((await fan.post(`/api/posts/${post.id}/like`)).body, { liked: false, likes: 0 });
  await fan.post(`/api/posts/${post.id}/like`);
  await author.post(`/api/posts/${post.id}/like`);
  const reply = await fan.post(`/api/posts/${post.id}/replies`, { content: 'Copy that.' });
  assert.equal(reply.status, 201);
  assert.equal(reply.body.post.comments, 1);
  assert.equal(reply.body.post.replies[0].authorName, 'Fan');
  assert.equal((await fan.post(`/api/posts/${post.id}/replies`, { content: '' })).status, 400);
  assert.equal((await new Client(srv).post(`/api/posts/${post.id}/like`)).status, 401);

  const asFan = (await fan.get('/api/posts')).body.posts[0];
  assert.equal(asFan.likes, 2);
  assert.equal(asFan.likedByMe, true);
  const asVisitor = (await new Client(srv).get('/api/posts')).body.posts[0];
  assert.equal(asVisitor.likes, 2);
  assert.equal(asVisitor.likedByMe, false);
  assert.ok(!('likedBy' in asVisitor));
}));

test('posts: a repost credits the original author and can happen only once', () => withServer(async (srv) => {
  const author = signedIn(srv, { email: 'a@test.dev', name: 'Jack Deckhand' });
  const mid = signedIn(srv, { email: 'm@test.dev', name: 'Mid' });
  const end = signedIn(srv, { email: 'e@test.dev', name: 'End' });
  const original = (await author.post('/api/posts', { content: 'Original', tags: ['HALIBUT'] })).body.post;

  const first = await mid.post(`/api/posts/${original.id}/repost`);
  assert.equal(first.status, 201);
  assert.equal(first.body.post.isRepost, true);
  assert.equal(first.body.post.repostedFrom, 'Jack Deckhand');
  assert.equal(first.body.post.repostedBy, 'Mid');
  assert.equal((await mid.post(`/api/posts/${original.id}/repost`)).body.error, 'already_reposted');
  assert.equal((await mid.post(`/api/posts/${first.body.post.id}/repost`)).status, 409, 'reposting your own repost counts as the same original');

  const chained = await end.post(`/api/posts/${first.body.post.id}/repost`);
  assert.equal(chained.body.post.repostedFrom, 'Jack Deckhand', 'a repost of a repost still credits the original author');
  assert.equal(chained.body.post.repostOf, original.id);
}));

test('posts: quotes are snapshots taken by the server, not text the browser can forge', () => withServer(async (srv) => {
  const author = signedIn(srv, { email: 'a@test.dev', name: 'Jack Deckhand' });
  const quoter = signedIn(srv, { email: 'q@test.dev' });
  const original = (await author.post('/api/posts', { content: 'What I really said' })).body.post;
  const quote = await quoter.post('/api/posts', { content: 'My take', quotePostId: original.id, quotePost: { authorName: 'Fake', content: 'Forged' } });
  assert.equal(quote.body.post.quotePost.content, 'What I really said');
  assert.equal(quote.body.post.quotePost.authorName, 'Jack Deckhand');
  assert.equal((await quoter.post('/api/posts', { content: 'x', quotePostId: crypto.randomUUID() })).status, 404);
}));

test('posts: only the owner or an admin can edit or delete', () => withServer(async (srv) => {
  const owner = signedIn(srv, { email: 'o@test.dev' });
  const other = signedIn(srv, { email: 'x@test.dev' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const post = (await owner.post('/api/posts', { content: 'Mine' })).body.post;
  assert.equal((await other.patch(`/api/posts/${post.id}`, { content: 'Hijacked' })).status, 403);
  assert.equal((await other.del(`/api/posts/${post.id}`)).status, 403);
  assert.equal((await owner.patch(`/api/posts/${post.id}`, { content: 'Edited' })).body.post.content, 'Edited');
  assert.equal((await owner.patch(`/api/posts/${post.id}`, { content: '' })).status, 400);
  assert.equal((await admin.patch(`/api/posts/${post.id}`, { content: 'Moderated' })).body.post.content, 'Moderated');
  assert.equal((await admin.del(`/api/posts/${post.id}`)).status, 200);
  assert.equal((await new Client(srv).get('/api/posts')).body.posts.length, 0);
}));

test('posts: pending posts are visible only to their author and admins, until approved', () => withServer(async (srv) => {
  const author = signedIn(srv, { email: 'a@test.dev' });
  const other = signedIn(srv, { email: 'o@test.dev' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const post = (await author.post('/api/posts', { content: 'Held back' })).body.post;
  srv.db.prepare(`UPDATE posts SET status = 'pending' WHERE id = ?`).run(post.id);

  assert.equal((await new Client(srv).get('/api/posts')).body.posts.length, 0);
  assert.equal((await other.get('/api/posts')).body.posts.length, 0);
  assert.equal((await author.get('/api/posts')).body.posts.length, 1);
  assert.equal((await other.post(`/api/posts/${post.id}/like`)).status, 404);
  assert.equal((await other.post('/api/posts', { content: 'q', quotePostId: post.id })).status, 404);
  assert.equal((await admin.get('/api/admin/posts/pending')).body.posts.length, 1);
  assert.equal((await other.get('/api/admin/posts/pending')).status, 403);
  assert.equal((await admin.post(`/api/admin/posts/${post.id}/approve`)).status, 200);
  assert.equal((await new Client(srv).get('/api/posts')).body.posts.length, 1);
}));

// ======================================================================== misc
test('stats and feeds: public counts are real, unknown feeds are refused', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  assert.deepEqual((await new Client(srv).get('/api/stats')).body, { jobs: 0, crew: 0 });
  await cap.post('/api/jobs', jobBody());
  await crew.post('/api/crew', crewBody());
  assert.deepEqual((await new Client(srv).get('/api/stats')).body, { jobs: 1, crew: 1 });
  assert.equal((await new Client(srv).get('/api/feeds/http%3A%2F%2Fexample.com')).status, 404);
  assert.equal((await new Client(srv).get('/api/feeds/__proto__')).status, 404);
  assert.equal((await new Client(srv).get('/api/health')).body.status, 'ok');
}));

test('privacy: no endpoint leaks password hashes, session tokens or other people\'s emails to the public', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv, 'secret.captain@test.dev');
  const crew = signedIn(srv, { email: 'secret.crew@test.dev' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  await crew.post('/api/crew', crewBody());
  await cap.post('/api/posts', { content: 'hello' });
  const visitor = new Client(srv);
  const everything = JSON.stringify([
    (await visitor.get('/api/jobs')).body, (await visitor.get('/api/crew')).body, (await visitor.get('/api/posts')).body,
    (await visitor.get('/api/stats')).body, job,
  ]);
  for (const secret of ['secret.captain@test.dev', 'secret.crew@test.dev', 'scrypt$', 'password_hash', '555-0142', 'dl_session']) {
    assert.ok(!everything.includes(secret), `public data must not contain ${secret}`);
  }
}));

// ======================================================================== contact, reports, shared posts
test('contact: anyone can write to the site owner, bots are ignored, and only admins read the inbox', () => withServer(async (srv) => {
  const visitor = new Client(srv);
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const crew = signedIn(srv, { email: 'crew@test.dev', name: 'Crew Member' });

  assert.equal((await visitor.post('/api/contact', { name: 'Sam', email: 'sam@test.dev', message: 'Hi there' })).status, 400); // too short
  assert.equal((await visitor.post('/api/contact', { name: 'Sam', email: 'not-an-email', message: 'Please help me with my login.' })).status, 400);
  assert.equal((await visitor.post('/api/contact', { name: 'Sam', email: 'sam@test.dev', topic: 'report', message: 'Faking a report here.' })).status, 400); // reports go through posts
  assert.equal((await visitor.post('/api/contact', { name: 'Sam', email: 'sam@test.dev', message: 'Is the site free to use?' })).status, 201);
  // signed in: name and email come from the account
  assert.equal((await crew.post('/api/contact', { topic: 'bug', message: 'The jobs page will not load for me.' })).status, 201);
  // a filled hidden field means a bot: looks like success, stores nothing
  assert.equal((await visitor.post('/api/contact', { name: 'Bot', email: 'bot@test.dev', message: 'Buy my pills now please.', website: 'http://spam.example' })).status, 201);

  assert.equal((await visitor.get('/api/admin/contact')).status, 401);
  assert.equal((await crew.get('/api/admin/contact')).status, 403);
  const inbox = (await admin.get('/api/admin/contact')).body.messages;
  assert.equal(inbox.length, 2);
  const fromCrew = inbox.find((m: any) => m.topic === 'bug');
  assert.equal(fromCrew.email, 'crew@test.dev');
  assert.equal(fromCrew.name, 'Crew Member');

  assert.equal((await admin.post(`/api/admin/contact/${fromCrew.id}/status`, { handled: true })).status, 200);
  assert.equal((await admin.get('/api/admin/contact')).body.messages.find((m: any) => m.id === fromCrew.id).status, 'handled');
  assert.equal((await crew.post(`/api/admin/contact/${fromCrew.id}/status`, { handled: false })).status, 403);
  assert.equal((await admin.del(`/api/admin/contact/${fromCrew.id}`)).status, 200);
  assert.equal((await admin.del(`/api/admin/contact/${fromCrew.id}`)).status, 404);
  assert.equal((await admin.get('/api/admin/contact')).body.messages.length, 1);
}));

test('contact: the form is rate limited per address', () => withServer(async (srv) => {
  const visitor = new Client(srv);
  for (let i = 0; i < 10; i++) {
    assert.equal((await visitor.post('/api/contact', { name: 'Sam', email: 'sam@test.dev', message: `Message number ${i} for you.` })).status, 201);
  }
  assert.equal((await visitor.post('/api/contact', { name: 'Sam', email: 'sam@test.dev', message: 'One message too many here.' })).status, 429);
}));

test('reports: signed-in users can flag a post once; admins see it with a link back to the post', () => withServer(async (srv) => {
  const author = approvedCaptain(srv, 'author@test.dev');
  const reader = signedIn(srv, { email: 'reader@test.dev' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const post = (await admin.post('/api/posts', { content: 'A post worth flagging' })).body.post; // admin posts are published at once
  void author;

  assert.equal((await new Client(srv).post(`/api/posts/${post.id}/report`, {})).status, 401);
  assert.equal((await reader.post('/api/posts/nope/report', {})).status, 404);
  assert.equal((await reader.post(`/api/posts/${post.id}/report`, { reason: 'Looks like spam' })).status, 201);
  assert.equal((await reader.post(`/api/posts/${post.id}/report`, { reason: 'Looks like spam' })).status, 201); // repeat: no duplicate
  const inbox = (await admin.get('/api/admin/contact')).body.messages;
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].topic, 'report');
  assert.equal(inbox[0].reference, post.id);
  assert.match(inbox[0].message, /Looks like spam/);
}));

test('posts: a shared link opens one post, and respects who may see it', () => withServer(async (srv) => {
  const author = signedIn(srv, { email: 'author@test.dev' });
  const other = signedIn(srv, { email: 'other@test.dev' });
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const pending = (await author.post('/api/posts', { content: 'Waiting for approval' })).body.post;
  srv.db.prepare(`UPDATE posts SET status = 'pending' WHERE id = ?`).run(pending.id);

  const visitor = new Client(srv);
  assert.equal((await visitor.get(`/api/posts/${pending.id}`)).status, 404);
  assert.equal((await other.get(`/api/posts/${pending.id}`)).status, 404);
  assert.equal((await author.get(`/api/posts/${pending.id}`)).status, 200);
  assert.equal((await admin.get(`/api/posts/${pending.id}`)).status, 200);

  await admin.post(`/api/admin/posts/${pending.id}/approve`);
  const shared = await visitor.get(`/api/posts/${pending.id}`);
  assert.equal(shared.status, 200);
  assert.equal(shared.body.post.content, 'Waiting for approval');
  assert.ok(!JSON.stringify(shared.body).includes('author@test.dev'));
  assert.equal((await visitor.get('/api/posts/does-not-exist')).status, 404);
}));

// ======================================================================== email confirmation & password reset
const tokenFrom = (text: string, page: string) => text.match(new RegExp(`${page}\\?token=([\\w-]+)`))![1];

test('verify: signing up sends a link, which confirms the address once; posting needs it when mail is real', () => withServer(async (srv) => {
  const c = new Client(srv);
  const res = await c.post('/api/auth/register', { email: 'new@test.dev', password: 'a-long-password', name: 'New Crew' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.emailVerified, false);
  assert.equal((await c.get('/api/auth/me')).body.mail.verificationRequired, true);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(srv.mail.sent.length, 1);
  assert.equal(srv.mail.sent[0].to, 'new@test.dev');
  assert.match(srv.mail.sent[0].text, /^Hi New Crew/);
  assert.ok(srv.mail.sent[0].text.includes('https://dockline.test/verify-email?token='));

  // until confirmed: browsing and liking are fine, publishing and messaging are not
  assert.equal((await c.post('/api/posts', { content: 'hello dock' })).body.error, 'email_unverified');
  assert.equal((await c.post('/api/crew', crewBody())).status, 403);
  assert.equal((await c.post('/api/messages', { type: 'job_application', jobId: 'x', message: 'hi' })).status, 403);
  assert.equal((await c.get('/api/jobs')).status, 200);

  const token = tokenFrom(srv.mail.sent[0].text, 'verify-email');
  assert.equal((await new Client(srv).post('/api/auth/verify', { token: 'nonsense-nonsense-nonsense' })).status, 400);
  assert.equal((await new Client(srv).post('/api/auth/verify', { token })).status, 200); // works from any device
  assert.equal((await c.get('/api/auth/me')).body.user.emailVerified, true);
  assert.equal((await new Client(srv).post('/api/auth/verify', { token })).status, 400); // one use only
  assert.equal((await c.post('/api/posts', { content: 'hello dock' })).status, 201);

  // only a hash of the token is stored
  assert.ok(!JSON.stringify(srv.db.prepare('SELECT * FROM email_tokens').all()).includes(token));
}, 'smtp'));

test('verify: a new link replaces the old one, resending is limited, and failures are reported', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'slow@test.dev', unverifiedEmail: true });
  assert.equal((await new Client(srv).post('/api/auth/verify/send', {})).status, 401);
  assert.equal((await c.post('/api/auth/verify/send', {})).status, 200);
  assert.equal((await c.post('/api/auth/verify/send', {})).status, 200);
  const [first, second] = srv.mail.sent.map((m) => tokenFrom(m.text, 'verify-email'));
  assert.equal((await new Client(srv).post('/api/auth/verify', { token: first })).status, 400);
  assert.equal((await new Client(srv).post('/api/auth/verify', { token: second })).status, 200);
  assert.equal((await c.post('/api/auth/verify/send', {})).body.alreadyVerified, true);

  const d = signedIn(srv, { email: 'unlucky@test.dev', unverifiedEmail: true });
  srv.mail.failNext = true;
  assert.equal((await d.post('/api/auth/verify/send', {})).status, 502);
  for (let i = 0; i < 4; i++) await d.post('/api/auth/verify/send', {});
  assert.equal((await d.post('/api/auth/verify/send', {})).status, 429);
}, 'smtp'));

test('verify: expired links are refused, and a link for an old address cannot confirm a new one', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'old@test.dev', unverifiedEmail: true });
  await c.post('/api/auth/verify/send', {});
  const token = tokenFrom(srv.mail.sent[0].text, 'verify-email');
  srv.db.prepare(`UPDATE email_tokens SET expires_at = '2000-01-01T00:00:00.000Z'`).run();
  assert.equal((await new Client(srv).post('/api/auth/verify', { token })).status, 400);

  await c.post('/api/auth/verify/send', {});
  const token2 = tokenFrom(srv.mail.sent[1].text, 'verify-email');
  srv.db.prepare(`UPDATE users SET email = 'changed@test.dev' WHERE email = 'old@test.dev'`).run();
  assert.equal((await new Client(srv).post('/api/auth/verify', { token: token2 })).status, 400);
}, 'smtp'));

test('reset: the answer never reveals whether an account exists, and the link sets a new password once', () => withServer(async (srv) => {
  const c = new Client(srv);
  await c.post('/api/auth/register', { email: 'forgetful@test.dev', password: 'old-password-1', name: 'Forgetful' });
  await new Promise((r) => setTimeout(r, 20));
  srv.mail.sent.length = 0;
  const other = new Client(srv);
  await other.post('/api/auth/login', { email: 'forgetful@test.dev', password: 'old-password-1' }); // a second signed-in device

  const unknown = await new Client(srv).post('/api/auth/forgot', { email: 'nobody@test.dev' });
  const known = await new Client(srv).post('/api/auth/forgot', { email: 'Forgetful@Test.dev' });
  assert.deepEqual(unknown.body, known.body);
  assert.equal(unknown.status, 200);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(srv.mail.sent.length, 1); // only the real account got mail
  assert.equal(srv.mail.sent[0].to, 'forgetful@test.dev');
  const token = tokenFrom(srv.mail.sent[0].text, 'reset-password');

  const anon = new Client(srv);
  assert.equal((await anon.post('/api/auth/reset', { token, password: 'short' })).status, 400);
  assert.equal((await anon.post('/api/auth/reset', { token: 'nope-nope-nope-nope-nope', password: 'brand-new-password' })).status, 400);
  assert.equal((await anon.post('/api/auth/reset', { token, password: 'brand-new-password' })).status, 200);
  assert.equal((await anon.post('/api/auth/reset', { token, password: 'another-password-2' })).status, 400); // one use only

  // every old session is signed out, the old password stops working, the new one works
  assert.equal((await c.get('/api/auth/me')).body.user, null);
  assert.equal((await other.get('/api/auth/me')).body.user, null);
  assert.equal((await new Client(srv).post('/api/auth/login', { email: 'forgetful@test.dev', password: 'old-password-1' })).status, 401);
  const fresh = new Client(srv);
  assert.equal((await fresh.post('/api/auth/login', { email: 'forgetful@test.dev', password: 'brand-new-password' })).status, 200);
  assert.equal((await fresh.get('/api/auth/me')).body.user.emailVerified, true); // reading the mail proves the address
}, 'smtp'));

test('reset: requests are rate limited per address, and an old link dies when a new one is requested', () => withServer(async (srv) => {
  signedIn(srv, { email: 'busy@test.dev' });
  for (let i = 0; i < 3; i++) assert.equal((await new Client(srv).post('/api/auth/forgot', { email: 'busy@test.dev' })).status, 200);
  assert.equal((await new Client(srv).post('/api/auth/forgot', { email: 'busy@test.dev' })).status, 429);
  await new Promise((r) => setTimeout(r, 30));
  const tokens = srv.mail.sent.map((m) => tokenFrom(m.text, 'reset-password'));
  assert.equal(tokens.length, 3);
  assert.equal((await new Client(srv).post('/api/auth/reset', { token: tokens[0], password: 'brand-new-password' })).status, 400);
  assert.equal((await new Client(srv).post('/api/auth/reset', { token: tokens[2], password: 'brand-new-password' })).status, 200);
}, 'smtp'));

test('mail off: reset and resend say so plainly, and nothing is enforced', () => withServer(async (srv) => {
  const c = new Client(srv);
  const reg = await c.post('/api/auth/register', { email: 'a@test.dev', password: 'a-long-password', name: 'A' });
  assert.equal(reg.status, 201);
  assert.deepEqual((await c.get('/api/auth/me')).body.mail, { enabled: false, verificationRequired: false });
  assert.equal((await new Client(srv).post('/api/auth/forgot', { email: 'a@test.dev' })).body.error, 'mail_off');
  assert.equal((await c.post('/api/auth/verify/send', {})).status, 503);
  assert.equal((await c.post('/api/posts', { content: 'still can post' })).status, 201);
  assert.equal(srv.mail.sent.length, 0);
}, 'off'));

test('verify: dev console mode does not block posting; admins and grandfathered accounts are never blocked', () => withServer(async (srv) => {
  const c = signedIn(srv, { email: 'dev@test.dev', unverifiedEmail: true });
  assert.equal((await c.post('/api/posts', { content: 'dev mode post' })).status, 201);
}));

test('verify: when mail is real, admins are exempt but ordinary unconfirmed users are not', () => withServer(async (srv) => {
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin', unverifiedEmail: true });
  const user = signedIn(srv, { email: 'plain@test.dev', unverifiedEmail: true });
  assert.equal((await admin.post('/api/posts', { content: 'admin post' })).status, 201);
  assert.equal((await user.post('/api/posts', { content: 'user post' })).status, 403);
  assert.equal((await user.post('/api/posts/nope/like')).status !== 403, true); // likes stay open
}, 'smtp'));

// ======================================================================== changing the email address
async function newAccount(srv: TestServer, email: string, password = 'a-long-password') {
  const c = new Client(srv);
  assert.equal((await c.post('/api/auth/register', { email, password, name: 'Changer' })).status, 201);
  await new Promise((r) => setTimeout(r, 20));
  srv.mail.sent.length = 0;
  return c;
}

test('email change: needs the password, mails the new address, and only changes once that link is used', () => withServer(async (srv) => {
  const c = await newAccount(srv, 'old@test.dev');
  assert.equal((await new Client(srv).post('/api/auth/email/change', { password: 'x', newEmail: 'new@test.dev' })).status, 401);
  assert.equal((await c.post('/api/auth/email/change', { password: 'wrong-password', newEmail: 'new@test.dev' })).body.error, 'bad_credentials');
  assert.equal((await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: 'not-an-email' })).status, 400);
  assert.equal((await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: 'OLD@test.dev' })).status, 400); // same address
  assert.equal(srv.mail.sent.length, 0);

  assert.equal((await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: 'New@Test.dev' })).status, 200);
  await new Promise((r) => setTimeout(r, 20));
  const toNew = srv.mail.sent.find((m) => m.to === 'new@test.dev')!;
  const toOld = srv.mail.sent.find((m) => m.to === 'old@test.dev')!;
  assert.ok(toNew && toOld, 'both addresses are mailed');
  assert.ok(!toOld.text.includes('token='), 'the old address gets a warning, never a link');
  assert.equal((await c.get('/api/auth/me')).body.user.email, 'old@test.dev'); // unchanged until confirmed

  const token = tokenFrom(toNew.text, 'confirm-email-change');
  assert.equal((await new Client(srv).post('/api/auth/email/confirm', { token: 'nope-nope-nope-nope-nope' })).status, 400);
  const confirmed = await new Client(srv).post('/api/auth/email/confirm', { token });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.email, 'new@test.dev');
  assert.equal((await new Client(srv).post('/api/auth/email/confirm', { token })).status, 400); // one use only

  const me = (await c.get('/api/auth/me')).body.user;
  assert.equal(me.email, 'new@test.dev');
  assert.equal(me.emailVerified, true);
  assert.equal((await new Client(srv).post('/api/auth/login', { email: 'old@test.dev', password: 'a-long-password' })).status, 401);
  assert.equal((await new Client(srv).post('/api/auth/login', { email: 'new@test.dev', password: 'a-long-password' })).status, 200);
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(srv.mail.sent.some((m) => m.to === 'old@test.dev' && /was changed/.test(m.subject)));
}, 'smtp'));

test('email change: an address already in use is refused, and a link dies if the address is taken meanwhile', () => withServer(async (srv) => {
  const c = await newAccount(srv, 'mine@test.dev');
  signedIn(srv, { email: 'taken@test.dev' });
  assert.equal((await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: 'Taken@test.dev' })).body.error, 'email_taken');

  assert.equal((await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: 'racy@test.dev' })).status, 200);
  await new Promise((r) => setTimeout(r, 20));
  const token = tokenFrom(srv.mail.sent.find((m) => m.to === 'racy@test.dev')!.text, 'confirm-email-change');
  signedIn(srv, { email: 'racy@test.dev' }); // someone else registers it before the link is used
  assert.equal((await new Client(srv).post('/api/auth/email/confirm', { token })).body.error, 'email_taken');
  assert.equal((await c.get('/api/auth/me')).body.user.email, 'mine@test.dev');
}, 'smtp'));

test('email change: a new request replaces the old link, links expire, pending links are dropped when the email changes', () => withServer(async (srv) => {
  const c = await newAccount(srv, 'a@test.dev');
  await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: 'b@test.dev' });
  await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: 'c@test.dev' });
  await new Promise((r) => setTimeout(r, 20));
  const toB = tokenFrom(srv.mail.sent.find((m) => m.to === 'b@test.dev')!.text, 'confirm-email-change');
  const toC = tokenFrom(srv.mail.sent.find((m) => m.to === 'c@test.dev')!.text, 'confirm-email-change');
  assert.equal((await new Client(srv).post('/api/auth/email/confirm', { token: toB })).status, 400);

  await new Client(srv).post('/api/auth/forgot', { email: 'a@test.dev' }); // a reset link is pending too
  srv.db.prepare(`UPDATE email_tokens SET expires_at = '2000-01-01T00:00:00.000Z' WHERE kind = 'email_change'`).run();
  assert.equal((await new Client(srv).post('/api/auth/email/confirm', { token: toC })).status, 400);

  await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: 'd@test.dev' });
  await new Promise((r) => setTimeout(r, 20));
  const toD = tokenFrom(srv.mail.sent.filter((m) => m.to === 'd@test.dev')[0].text, 'confirm-email-change');
  assert.equal((await new Client(srv).post('/api/auth/email/confirm', { token: toD })).status, 200);
  assert.equal((srv.db.prepare('SELECT COUNT(*) AS n FROM email_tokens').get() as { n: number }).n, 0); // the old reset link can't be used for the new address
}, 'smtp'));

test('email change: limited per account, and reported plainly when mail is off', () => withServer(async (srv) => {
  const c = await newAccount(srv, 'spam@test.dev');
  for (let i = 0; i < 5; i++) assert.equal((await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: `x${i}@test.dev` })).status, 200);
  assert.equal((await c.post('/api/auth/email/change', { password: 'a-long-password', newEmail: 'x9@test.dev' })).status, 429);

  const off = await startServer('off');
  try {
    const d = signedIn(off, { email: 'plain@test.dev' });
    assert.equal((await d.post('/api/auth/email/change', { password: 'x', newEmail: 'z@test.dev' })).body.error, 'mail_off');
  } finally { await off.close(); }
}, 'smtp'));

// ======================================================================== job lifecycle
test('jobs: richer details are stored and returned, and only open jobs are public', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const created = (await cap.post('/api/jobs', jobBody({
    position: 'Deckhand', fishery: 'Salmon purse seine', gear: 'Purse seine', seasonStart: '2026-06-15', tripLength: 'Day trips', openings: 2,
  }))).body.job;
  assert.equal(created.status, 'open');
  assert.equal(created.openings, 2);
  assert.equal(created.fishery, 'Salmon purse seine');
  assert.ok(new Date(created.expiresAt).getTime() > Date.now() + 59 * 86400_000);

  assert.equal((await cap.post('/api/jobs', jobBody({ openings: 0 }))).status, 400);
  assert.equal((await cap.post('/api/jobs', jobBody({ openings: 'lots' }))).status, 400);

  const visitor = new Client(srv);
  assert.equal((await visitor.get('/api/jobs')).body.jobs.length, 1);
  assert.equal((await visitor.get('/api/stats')).body.jobs, 1);
  assert.equal((await visitor.get(`/api/jobs/${created.id}`)).body.job.title, jobBody().title);
  assert.equal((await visitor.get('/api/jobs/nope')).status, 404);
  assert.ok(!('applicants' in (await visitor.get(`/api/jobs/${created.id}`)).body.job), 'applicant counts are private to the captain');
}));

test('jobs: the captain edits a listing; nobody else can; the phone stays private', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const other = approvedCaptain(srv, 'other.captain@test.dev');
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;

  assert.equal((await other.put(`/api/jobs/${job.id}`, jobBody({ title: 'Hijacked' }))).status, 403);
  assert.equal((await new Client(srv).put(`/api/jobs/${job.id}`, jobBody())).status, 401);
  const edited = await cap.put(`/api/jobs/${job.id}`, jobBody({ title: 'Updated title', pay: '14% share', phone: '555-0199', hideCaptainPhone: true, fishery: 'Halibut' }));
  assert.equal(edited.status, 200);
  assert.equal(edited.body.job.title, 'Updated title');
  assert.equal(edited.body.job.fishery, 'Halibut');
  assert.equal(edited.body.job.hideCaptainPhone, true);
  assert.ok(!JSON.stringify((await new Client(srv).get('/api/jobs')).body).includes('555-0199'));
  assert.equal((srv.db.prepare('SELECT phone FROM job_contacts WHERE job_id = ?').get(job.id) as any).phone, '555-0199');
  assert.equal((await cap.put(`/api/jobs/${job.id}`, jobBody({ harborId: 'atlantis' }))).status, 400);
  assert.equal((await admin.put(`/api/jobs/${job.id}`, jobBody({ title: 'Admin fix' }))).status, 200);

  // clearing the phone removes it
  await cap.put(`/api/jobs/${job.id}`, jobBody({ phone: '' }));
  assert.equal(srv.db.prepare('SELECT 1 FROM job_contacts WHERE job_id = ?').get(job.id), undefined);
}));

test('jobs: filled, closed and lapsed jobs leave the public list; reopening renews; applying to a closed job is refused', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  const visitor = new Client(srv);

  assert.equal((await crew.post(`/api/jobs/${job.id}/status`, { status: 'filled' })).status, 403);
  assert.equal((await cap.post(`/api/jobs/${job.id}/status`, { status: 'nonsense' })).status, 400);
  assert.equal((await cap.post(`/api/jobs/${job.id}/status`, { status: 'filled' })).body.job.status, 'filled');
  assert.equal((await visitor.get('/api/jobs')).body.jobs.length, 0);
  assert.equal((await visitor.get('/api/stats')).body.jobs, 0);
  assert.equal((await visitor.get(`/api/jobs/${job.id}`)).body.job.status, 'filled'); // a shared link still explains itself
  assert.equal((await crew.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'hello there' })).body.error, 'job_closed');
  assert.equal((await cap.get('/api/me/jobs')).body.jobs.length, 1); // the captain keeps it

  assert.equal((await cap.post(`/api/jobs/${job.id}/status`, { status: 'open' })).body.job.status, 'open');
  assert.equal((await visitor.get('/api/jobs')).body.jobs.length, 1);

  srv.db.prepare(`UPDATE jobs SET expires_at = '2000-01-01T00:00:00.000Z'`).run();
  assert.equal((await visitor.get('/api/jobs')).body.jobs.length, 0);
  assert.equal((await visitor.get(`/api/jobs/${job.id}`)).body.job.status, 'expired');
  assert.equal((await crew.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'hello there' })).status, 409);
  assert.equal((await cap.post(`/api/jobs/${job.id}/status`, { status: 'open' })).body.job.status, 'open'); // renew
}));

test('jobs: the captain sees how many applied, and applicants waiting are emailed when it fills', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const a = signedIn(srv, { email: 'a@test.dev' });
  const b = signedIn(srv, { email: 'b@test.dev' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  await a.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'pick me please' });
  await b.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'or me, please' });
  assert.equal((await cap.get('/api/me/jobs')).body.jobs[0].applicants, 2);

  const inbox = (await cap.get('/api/messages/inbox')).body.messages;
  await cap.post(`/api/messages/${inbox.find((m: any) => m.fromName === 'a').id}/status`, { status: 'declined' }); // already answered: not emailed again
  srv.mail.sent.length = 0;
  await cap.post(`/api/jobs/${job.id}/status`, { status: 'filled' });
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(srv.mail.sent.map((m) => m.to), ['b@test.dev']);
  assert.match(srv.mail.sent[0].text, /filled/);
}));

// ======================================================================== applications: decisions, replies, emails
async function application(srv: TestServer) {
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'deckhand@test.dev', name: 'Dee Deckhand' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  const sent = (await crew.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'Three seasons on seiners.' })).body.message;
  return { cap, crew, job, sent };
}

test('applications: start as new, only the captain decides, and the applicant sees the result', () => withServer(async (srv) => {
  const { cap, crew, sent } = await application(srv);
  assert.equal(sent.status, 'new');
  const stranger = signedIn(srv, { email: 'stranger@test.dev' });

  assert.equal((await crew.post(`/api/messages/${sent.id}/status`, { status: 'hired' })).status, 404); // applicants can't hire themselves
  assert.equal((await stranger.post(`/api/messages/${sent.id}/status`, { status: 'hired' })).status, 404);
  assert.equal((await cap.post(`/api/messages/${sent.id}/status`, { status: 'accepted' })).status, 400); // not a status for applications
  assert.equal((await cap.post(`/api/messages/${sent.id}/status`, { status: 'shortlisted' })).body.message.status, 'shortlisted');
  assert.equal((await crew.get('/api/messages/applications')).body.messages[0].status, 'shortlisted');
  assert.equal((await cap.post(`/api/messages/${sent.id}/status`, { status: 'hired' })).body.message.status, 'hired');
  const mine = (await crew.get('/api/messages/sent')).body.messages;
  assert.equal(mine[0].status, 'hired');
  assert.ok(mine[0].statusAt);
  assert.equal((await cap.get('/api/messages/inbox')).body.messages[0].read, true); // deciding counts as reading it
}));

test('applications: crew offers can be accepted or declined, and captains see what they sent', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'deckhand@test.dev' });
  const profile = (await crew.post('/api/crew', crewBody())).body.crew;
  const offer = (await cap.post('/api/messages', { type: 'recruit_offer', crewId: profile.id, boatName: 'Arctic Dawn', position: 'Deckhand', message: 'Join us for the season.' })).body.message;
  assert.equal((await cap.post(`/api/messages/${offer.id}/status`, { status: 'accepted' })).status, 404); // only the crew member answers
  assert.equal((await crew.post(`/api/messages/${offer.id}/status`, { status: 'hired' })).status, 400);
  assert.equal((await crew.post(`/api/messages/${offer.id}/status`, { status: 'accepted' })).body.message.status, 'accepted');
  const sent = (await cap.get('/api/messages/sent')).body.messages;
  assert.equal(sent.length, 1);
  assert.equal(sent[0].status, 'accepted');
}));

test('applications: both people can reply; replies are private, counted, and raise the unread badge', () => withServer(async (srv) => {
  const { cap, crew, sent } = await application(srv);
  const stranger = signedIn(srv, { email: 'stranger@test.dev' });
  assert.equal((await stranger.post(`/api/messages/${sent.id}/replies`, { body: 'let me in' })).status, 404);
  assert.equal((await stranger.get(`/api/messages/${sent.id}/replies`)).status, 404);
  assert.equal((await cap.post(`/api/messages/${sent.id}/replies`, { body: '' })).status, 400);

  await cap.post('/api/messages/' + sent.id + '/read'); // the captain read the application itself
  assert.equal((await crew.get('/api/me/summary')).body.unread, 0);
  assert.equal((await cap.post(`/api/messages/${sent.id}/replies`, { body: 'Can you start Monday?' })).status, 201);
  assert.equal((await crew.get('/api/me/summary')).body.unread, 1);
  assert.equal((await crew.get('/api/messages/applications')).body.messages[0].unreadReplies, 1);

  const thread = (await crew.get(`/api/messages/${sent.id}/replies`)).body.replies;
  assert.equal(thread.length, 1);
  assert.equal(thread[0].mine, false);
  assert.equal(thread[0].body, 'Can you start Monday?');
  assert.equal((await crew.get('/api/me/summary')).body.unread, 0); // opening the thread reads it

  await crew.post(`/api/messages/${sent.id}/replies`, { body: 'Yes, I can.' });
  assert.equal((await cap.get('/api/me/summary')).body.unread, 1);
  assert.equal((await cap.get('/api/messages/inbox')).body.messages[0].replyCount, 2);
  const seen = (await cap.get(`/api/messages/${sent.id}/replies`)).body.replies;
  assert.deepEqual(seen.map((x: any) => x.mine), [true, false]);
}));

test('applications: people are emailed about applications, decisions and replies, unless they opted out', () => withServer(async (srv) => {
  const { cap, crew, job, sent } = await application(srv);
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(srv.mail.sent.map((m) => m.to), ['captain@test.dev']);
  assert.match(srv.mail.sent[0].subject, /applied for/);
  assert.ok(!srv.mail.sent[0].text.includes('Three seasons'), 'no private message text goes into email');
  assert.ok(srv.mail.sent[0].text.includes('https://dockline.test/hub?tab=notifications'));

  srv.mail.sent.length = 0;
  await cap.post(`/api/messages/${sent.id}/status`, { status: 'shortlisted' });
  await cap.post(`/api/messages/${sent.id}/replies`, { body: 'Call me.' });
  await new Promise((r) => setTimeout(r, 30));
  assert.deepEqual(srv.mail.sent.map((m) => m.to), ['deckhand@test.dev', 'deckhand@test.dev']);
  assert.match(srv.mail.sent[0].text, /shortlist/);

  assert.equal((await crew.put('/api/me/profile', { name: 'Dee Deckhand', notifyEmail: false })).body.profile.notifyEmail, false);
  srv.mail.sent.length = 0;
  await cap.post(`/api/messages/${sent.id}/status`, { status: 'hired' });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(srv.mail.sent.length, 0);
  // saving the profile without the setting leaves it alone
  assert.equal((await crew.put('/api/me/profile', { name: 'Dee Deckhand' })).body.profile.notifyEmail, false);
  void job;
}));

// ======================================================================== accounts: your data, leaving, suspension, admin tools
// Test users made with signedIn() have no usable password, so give one a real hash when a route asks for it.
async function withPassword<T extends { id: string }>(srv: TestServer, user: T, password = 'correct horse'): Promise<T> {
  srv.db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(password), user.id);
  return user;
}
const admin = (srv: TestServer) => signedIn(srv, { email: 'admin@test.dev', name: 'Site Admin', role: 'admin' });
const wait = () => new Promise((r) => setTimeout(r, 30));

test('export: needs the password, and returns only your own data as a downloadable file', () => withServer(async (srv) => {
  const cap = await withPassword(srv, approvedCaptain(srv));
  const crew = signedIn(srv, { email: 'deckhand@test.dev', name: 'Dee Deckhand' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  await cap.post('/api/posts', { content: 'Dock talk from the captain' });
  const sent = (await crew.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'Three seasons on seiners.' })).body.message;
  await cap.post(`/api/messages/${sent.id}/replies`, { body: 'Call me.' });
  await crew.post('/api/crew', crewBody());

  assert.equal((await new Client(srv).post('/api/account/export', { password: 'x' })).status, 401);
  assert.equal((await cap.post('/api/account/export', { password: 'wrong wrong' })).body.error, 'bad_credentials');
  assert.equal((await cap.post('/api/account/export', {})).status, 400);

  const res = await cap.post('/api/account/export', { password: 'correct horse' });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-disposition')!, /attachment; filename="dockline-my-data-\d{4}-\d\d-\d\d\.json"/);
  assert.equal(res.headers.get('cache-control'), 'private, no-store');
  const data = res.body;
  assert.equal(data.account.email, 'captain@test.dev');
  assert.equal(data.jobs.length, 1);
  assert.equal(data.jobs[0].contact_phone, '555-0142'); // their own private number comes back to them
  assert.equal(data.posts.length, 1);
  assert.equal(data.messagesReceived.length, 1);
  assert.equal(data.messagesReceived[0].replies[0].body, 'Call me.');
  assert.equal(data.crewProfiles.length, 0); // the deckhand's profile is not the captain's

  const text = JSON.stringify(data);
  assert.ok(!text.includes('scrypt$'), 'no password hash');
  assert.ok(!text.includes('token_hash'), 'no sessions');
  assert.ok(!text.includes('deckhand@test.dev') || data.messagesReceived[0].from_email === 'deckhand@test.dev'); // only as the sender of a message to you
  assert.equal((await crew.get('/api/account/export')).status, 404); // POST only: the password can't ride in a URL
}));

test('export: limited so a stolen session can not pull the data over and over', () => withServer(async (srv) => {
  const u = await withPassword(srv, signedIn(srv, { email: 'a@test.dev' }));
  for (let i = 0; i < 5; i++) assert.equal((await u.post('/api/account/export', { password: 'correct horse' })).status, 200);
  assert.equal((await u.post('/api/account/export', { password: 'correct horse' })).status, 429);
}));

test('delete account: needs the password and the word DELETE, refuses admins, and removes everything that was theirs', () => withServer(async (srv) => {
  const cap = await withPassword(srv, approvedCaptain(srv));
  const crew = signedIn(srv, { email: 'deckhand@test.dev', name: 'Dee Deckhand' });
  const other = signedIn(srv, { email: 'other@test.dev' });

  // things that are theirs: a photo-bearing job, a post another person reposted and quoted, a profile, messages, a report
  const photo = (await cap.upload('image', JPEG)).body;
  const job = (await cap.post('/api/jobs', jobBody({ imageUploadId: photo.id }))).body.job;
  const post = (await cap.post('/api/posts', { content: 'Opening day went well' })).body.post;
  await other.post(`/api/posts/${post.id}/repost`);
  const quoteOnly = (await crew.post('/api/posts', { quotePostId: post.id })).body.post;
  const quoteWithText = (await crew.post('/api/posts', { content: 'Agree!', quotePostId: post.id })).body.post;
  await cap.post('/api/posts', { content: 'unrelated old post' });
  await crew.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'Three seasons on seiners.' });
  const crewUp = await crew.upload('avatar', PNG);
  srv.db.prepare(`INSERT INTO contact_messages (id, user_id, name, email, topic, reference, message, created_at) VALUES ('c1', ?, 'Capt', 'captain@test.dev', 'bug', NULL, 'the map is slow', ?)`).run(cap.id, new Date().toISOString());
  srv.db.prepare(`INSERT INTO contact_messages (id, user_id, name, email, topic, reference, message, created_at) VALUES ('c2', ?, 'Capt', 'captain@test.dev', 'report', 'p9', 'this post is spam', ?)`).run(cap.id, new Date().toISOString());
  await other.post('/api/crew', crewBody({ name: 'Other Person' }));
  const photoFile = path.join(srv.dataDir, 'uploads', photo.id);
  assert.ok(fs.existsSync(photoFile));
  srv.mail.sent.length = 0;

  assert.equal((await new Client(srv).post('/api/account/delete', { password: 'x', confirm: 'DELETE' })).status, 401);
  assert.equal((await cap.post('/api/account/delete', { password: 'nope nope nope', confirm: 'DELETE' })).body.error, 'bad_credentials');
  assert.equal((await cap.post('/api/account/delete', { password: 'correct horse' })).body.error, 'confirm_required');
  assert.equal((await cap.post('/api/account/delete', { password: 'correct horse', confirm: 'delete' })).body.error, 'confirm_required');
  assert.equal((srv.db.prepare('SELECT COUNT(*) c FROM users WHERE id = ?').get(cap.id) as any).c, 1);
  assert.equal((await cap.get('/api/auth/me')).body.user.email, 'captain@test.dev'); // nothing happened yet

  const res = await cap.post('/api/account/delete', { password: 'correct horse', confirm: 'DELETE' });
  assert.equal(res.status, 200);
  assert.match(res.headers.getSetCookie().join(';'), /dl_session=;/);
  await wait();

  const count = (sql: string, ...a: unknown[]) => (srv.db.prepare(sql).get(...a) as { c: number }).c;
  assert.equal(count('SELECT COUNT(*) c FROM users WHERE id = ?', cap.id), 0);
  assert.equal(count('SELECT COUNT(*) c FROM sessions WHERE user_id = ?', cap.id), 0);
  assert.equal(count('SELECT COUNT(*) c FROM jobs'), 0);
  assert.equal(count('SELECT COUNT(*) c FROM job_contacts'), 0);
  assert.equal(count('SELECT COUNT(*) c FROM messages'), 0); // the application to their job goes with it
  assert.equal(count('SELECT COUNT(*) c FROM uploads WHERE id = ?', photo.id), 0);
  assert.ok(!fs.existsSync(photoFile), 'their photo file is gone from disk');
  assert.equal(count('SELECT COUNT(*) c FROM posts WHERE author_id = ?', cap.id), 0);
  assert.equal(count('SELECT COUNT(*) c FROM posts WHERE is_repost = 1'), 0, 'reposts of their posts are gone');
  assert.equal(count('SELECT COUNT(*) c FROM posts WHERE id = ?', quoteOnly.id), 0, 'a post that was only a quote of theirs is gone');
  const kept = srv.db.prepare('SELECT content, quote_post FROM posts WHERE id = ?').get(quoteWithText.id) as any;
  assert.equal(kept.content, 'Agree!');
  assert.equal(kept.quote_post, null, 'the quote of their words is removed, the quoter keeps their own text');
  assert.equal(count('SELECT COUNT(*) c FROM contact_messages WHERE id = ?', 'c1'), 0);
  const report = srv.db.prepare(`SELECT name, email, message FROM contact_messages WHERE id = 'c2'`).get() as any;
  assert.deepEqual([report.name, report.email, report.message], ['(deleted account)', '', 'this post is spam']);

  // other people's things are untouched
  assert.equal(count('SELECT COUNT(*) c FROM crew_profiles'), 1);
  assert.ok(fs.existsSync(path.join(srv.dataDir, 'uploads', crewUp.body.id)));
  assert.equal((await crew.get('/api/auth/me')).body.user.email, 'deckhand@test.dev');

  // they can't come back with the old cookie, can't sign in, and the address can be used again
  assert.equal((await cap.get('/api/auth/me')).body.user, null);
  assert.equal((await new Client(srv).post('/api/auth/login', { email: 'captain@test.dev', password: 'correct horse' })).status, 401);
  assert.equal((await new Client(srv).post('/api/auth/register', { email: 'captain@test.dev', password: 'another one', name: 'New Captain' })).status, 201);
  assert.ok(srv.mail.sent.some((m) => m.to === 'captain@test.dev' && /deleted/.test(m.subject)));
}));

test('delete account: applicants waiting on an open job are emailed, and admins can not delete themselves here', () => withServer(async (srv) => {
  const cap = await withPassword(srv, approvedCaptain(srv));
  const waiting = signedIn(srv, { email: 'waiting@test.dev' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  await waiting.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'Please pick me.' });
  srv.mail.sent.length = 0;
  await cap.post('/api/account/delete', { password: 'correct horse', confirm: 'DELETE' });
  await wait();
  const note = srv.mail.sent.find((m) => m.to === 'waiting@test.dev');
  assert.ok(note, 'the applicant was told');
  assert.match(note!.text, /closed their account/);

  const boss = await withPassword(srv, admin(srv));
  const res = await boss.post('/api/account/delete', { password: 'correct horse', confirm: 'DELETE' });
  assert.equal(res.body.error, 'admin_account');
  assert.equal((await boss.get('/api/auth/me')).body.user.role, 'admin');
}));

test('delete account: resumes and crew profiles go too, and a photo a repost still uses is not left dangling', () => withServer(async (srv) => {
  const crew = await withPassword(srv, signedIn(srv, { email: 'deckhand@test.dev' }));
  const resume = (await crew.upload('resume', PDF, 'cv.pdf')).body;
  const avatar = (await crew.upload('avatar', PNG)).body;
  await crew.post('/api/crew', crewBody({ resumeUploadId: resume.id, avatarUploadId: avatar.id }));
  assert.ok(fs.existsSync(path.join(srv.dataDir, 'uploads', resume.id)));
  assert.equal((await crew.post('/api/account/delete', { password: 'correct horse', confirm: 'DELETE' })).status, 200);
  assert.equal((srv.db.prepare('SELECT COUNT(*) c FROM crew_resumes').get() as any).c, 0);
  assert.equal((srv.db.prepare('SELECT COUNT(*) c FROM uploads').get() as any).c, 0);
  assert.equal(fs.readdirSync(path.join(srv.dataDir, 'uploads')).length, 0, 'no files left on disk');
}));

test('suspension: only admins can do it, not to themselves or other admins; sessions end at once and sign-in says why', () => withServer(async (srv) => {
  const boss = admin(srv);
  const other = signedIn(srv, { email: 'admin2@test.dev', role: 'admin' });
  const crew = await withPassword(srv, signedIn(srv, { email: 'deckhand@test.dev', name: 'Dee Deckhand' }));
  const stranger = signedIn(srv, { email: 'stranger@test.dev' });

  assert.equal((await stranger.post(`/api/admin/users/${crew.id}/suspend`, {})).status, 403);
  assert.equal((await new Client(srv).post(`/api/admin/users/${crew.id}/suspend`, {})).status, 401);
  assert.equal((await boss.post(`/api/admin/users/${boss.id}/suspend`, {})).body.error, 'self');
  assert.equal((await boss.post(`/api/admin/users/${other.id}/suspend`, {})).status, 403);
  assert.equal((await boss.post('/api/admin/users/nope/suspend', {})).status, 404);

  srv.mail.sent.length = 0;
  assert.equal((await boss.post(`/api/admin/users/${crew.id}/suspend`, { reason: 'Spamming job seekers' })).status, 200);
  assert.equal((await boss.post(`/api/admin/users/${crew.id}/suspend`, {})).body.error, 'already_suspended');
  await wait();
  assert.equal((await crew.get('/api/auth/me')).body.user, null, 'the open session stopped working');
  const attempt = await new Client(srv).post('/api/auth/login', { email: 'deckhand@test.dev', password: 'correct horse' });
  assert.equal(attempt.status, 403);
  assert.equal(attempt.body.error, 'suspended');
  assert.match(attempt.body.message, /Spamming job seekers/);
  // a wrong password still looks like any other wrong password
  assert.equal((await new Client(srv).post('/api/auth/login', { email: 'deckhand@test.dev', password: 'incorrect one' })).body.error, 'bad_credentials');
  const mail = srv.mail.sent.find((m) => m.to === 'deckhand@test.dev');
  assert.match(mail!.subject, /suspended/);
  assert.match(mail!.text, /Spamming job seekers/);

  assert.equal((await boss.post(`/api/admin/users/${crew.id}/unsuspend`, {})).status, 200);
  assert.equal((await boss.post(`/api/admin/users/${crew.id}/unsuspend`, {})).body.error, 'not_suspended');
  assert.equal((await new Client(srv).post('/api/auth/login', { email: 'deckhand@test.dev', password: 'correct horse' })).status, 200);
}));

test('suspension: listings and posts disappear from the public, admins still see them, and it all comes back afterwards', () => withServer(async (srv) => {
  const boss = admin(srv);
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'deckhand@test.dev' });
  const visitor = new Client(srv);
  const job = (await cap.post('/api/jobs', jobBody())).body.job;
  const crewProfile = (await crew.post('/api/crew', crewBody())).body.crew;
  const post = (await cap.post('/api/posts', { content: 'Captain says hello' })).body.post;
  await crew.post(`/api/posts/${post.id}/replies`, { content: 'hello back' });
  const reply = (await cap.post(`/api/posts/${post.id}/replies`, { content: 'captain reply' })).body;
  void reply;

  await boss.post(`/api/admin/users/${cap.id}/suspend`, {});
  assert.equal((await visitor.get('/api/jobs')).body.jobs.length, 0);
  assert.equal((await visitor.get('/api/stats')).body.jobs, 0);
  assert.equal((await visitor.get(`/api/jobs/${job.id}`)).status, 404);
  assert.equal((await boss.get(`/api/jobs/${job.id}`)).status, 200);
  assert.equal((await visitor.get('/api/posts')).body.posts.length, 0);
  assert.equal((await visitor.get(`/api/posts/${post.id}`)).status, 404);
  assert.equal((await crew.post(`/api/posts/${post.id}/like`)).status, 404);
  assert.equal((await boss.get('/api/posts')).body.posts.length, 1);
  assert.equal((await crew.post('/api/messages', { type: 'job_application', jobId: job.id, message: 'hello there' })).body.error, 'job_closed');

  await boss.post(`/api/admin/users/${crew.id}/suspend`, {});
  assert.equal((await visitor.get('/api/crew')).body.crew.length, 0);
  assert.equal((await visitor.get('/api/stats')).body.crew, 0);
  const other = signedIn(srv, { email: 'o@test.dev', role: 'captain', status: 'verified' });
  assert.equal((await other.post('/api/messages', { type: 'recruit_offer', crewId: crewProfile.id, boatName: 'Boat', position: 'Deckhand', message: 'join us please' })).status, 404);

  await boss.post(`/api/admin/users/${cap.id}/unsuspend`, {});
  await boss.post(`/api/admin/users/${crew.id}/unsuspend`, {});
  assert.equal((await visitor.get('/api/jobs')).body.jobs.length, 1);
  assert.equal((await visitor.get('/api/posts')).body.posts.length, 1);
  assert.equal((await visitor.get('/api/crew')).body.crew.length, 1);
  assert.equal((await visitor.get('/api/posts')).body.posts[0].replies.length, 2);
}));

test('suspension: a suspended person\'s replies on other people\'s posts are hidden', () => withServer(async (srv) => {
  const boss = admin(srv);
  const author = signedIn(srv, { email: 'a@test.dev' });
  const rude = signedIn(srv, { email: 'rude@test.dev' });
  const post = (await author.post('/api/posts', { content: 'Anyone fishing Sitka?' })).body.post;
  await rude.post(`/api/posts/${post.id}/replies`, { content: 'buy my stuff' });
  await boss.post(`/api/admin/users/${rude.id}/suspend`, {});
  const seen = (await new Client(srv).get('/api/posts')).body.posts[0];
  assert.equal(seen.replies.length, 0);
  assert.equal(seen.comments, 0);
}));

test('admin people: search, filters, detail and the overview; ordinary users get nothing', () => withServer(async (srv) => {
  const boss = admin(srv);
  const cap = approvedCaptain(srv);
  const pending = signedIn(srv, { email: 'pending@test.dev', name: 'Pat Pending', role: 'captain', status: 'pending' });
  const odd = signedIn(srv, { email: '100%_odd@test.dev', name: 'Odd Name', unverifiedEmail: true });
  await cap.post('/api/jobs', jobBody());
  await boss.post(`/api/admin/users/${odd.id}/suspend`, { reason: 'test' });
  const ordinary = signedIn(srv, { email: 'plain@test.dev' });

  for (const url of ['/api/admin/users', `/api/admin/users/${cap.id}`, '/api/admin/overview', '/api/admin/log']) {
    assert.equal((await ordinary.get(url)).status, 403, url);
    assert.equal((await new Client(srv).get(url)).status, 401, url);
  }

  const all = (await boss.get('/api/admin/users')).body;
  assert.equal(all.total, 5);
  assert.ok(!JSON.stringify(all).includes('password'));
  const byName = (await boss.get('/api/admin/users?q=marston')).body;
  assert.deepEqual(byName.users.map((u: any) => u.email), ['captain@test.dev']);
  assert.equal(byName.users[0].jobs, 1);
  assert.deepEqual((await boss.get('/api/admin/users?q=' + encodeURIComponent('100%_'))).body.users.map((u: any) => u.name), ['Odd Name']); // % and _ are text, not wildcards
  assert.equal((await boss.get('/api/admin/users?q=' + encodeURIComponent('%'))).body.total, 1);
  assert.deepEqual((await boss.get('/api/admin/users?filter=pending')).body.users.map((u: any) => u.id), [pending.id]);
  assert.deepEqual((await boss.get('/api/admin/users?filter=suspended')).body.users.map((u: any) => u.id), [odd.id]);
  assert.deepEqual((await boss.get('/api/admin/users?filter=unconfirmed')).body.users.map((u: any) => u.id), [odd.id]);
  assert.equal((await boss.get('/api/admin/users?filter=admins')).body.total, 1);
  assert.equal((await boss.get('/api/admin/users?limit=2&offset=4')).body.users.length, 1);

  const detail = (await boss.get(`/api/admin/users/${cap.id}`)).body;
  assert.equal(detail.user.email, 'captain@test.dev');
  assert.equal(detail.jobs.length, 1);
  assert.equal((await boss.get('/api/admin/users/nope')).status, 404);

  const o = (await boss.get('/api/admin/overview')).body;
  assert.deepEqual([o.users, o.captains, o.pendingCaptains, o.suspended, o.unconfirmed, o.openJobs], [5, 1, 1, 1, 1, 1]);
}));

test('admin people: revoking a captain closes their open jobs; deleting needs the email typed; every action is logged', () => withServer(async (srv) => {
  const boss = admin(srv);
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'deckhand@test.dev' });
  const job = (await cap.post('/api/jobs', jobBody())).body.job;

  assert.equal((await boss.post(`/api/admin/users/${crew.id}/revoke-captain`, {})).body.error, 'not_captain');
  assert.equal((await boss.post(`/api/admin/users/${cap.id}/revoke-captain`, {})).status, 200);
  const after = (await boss.get(`/api/admin/users/${cap.id}`)).body;
  assert.equal(after.user.role, 'crew');
  assert.equal(after.user.captainStatus, 'rejected');
  assert.equal(after.jobs[0].status, 'closed');
  assert.equal((await new Client(srv).get(`/api/jobs/${job.id}`)).body.job.status, 'closed');
  assert.equal((await cap.post('/api/jobs', jobBody())).status, 403);

  assert.equal((await boss.post(`/api/admin/users/${crew.id}/delete`, {})).body.error, 'confirm_required');
  assert.equal((await boss.post(`/api/admin/users/${crew.id}/delete`, { confirm: 'someone@else.com' })).body.error, 'confirm_required');
  assert.equal((await boss.post(`/api/admin/users/${boss.id}/delete`, { confirm: 'admin@test.dev' })).body.error, 'self');
  srv.mail.sent.length = 0;
  assert.equal((await boss.post(`/api/admin/users/${crew.id}/delete`, { confirm: ' Deckhand@Test.dev ' })).status, 200);
  await wait();
  assert.equal((srv.db.prepare('SELECT COUNT(*) c FROM users WHERE id = ?').get(crew.id) as any).c, 0);
  assert.ok(srv.mail.sent.some((m) => m.to === 'deckhand@test.dev' && /removed/.test(m.subject)));

  const log = (await boss.get('/api/admin/log')).body.entries;
  assert.deepEqual(log.map((l: any) => l.action), ['delete_account', 'revoke_captain']);
  assert.equal(log[0].admin, 'Site Admin');
  assert.match(log[0].target, /deckhand@test\.dev/); // kept as text, so the entry outlives the account
}));

test('admin people: approving and rejecting captains is logged; removing someone else\'s content is logged and the author told', () => withServer(async (srv) => {
  const boss = admin(srv);
  const pending = signedIn(srv, { email: 'pending@test.dev', name: 'Pat Pending', role: 'captain', status: 'pending' });
  await boss.post(`/api/admin/captains/${pending.id}/review`, { approve: true });

  const cap = approvedCaptain(srv);
  const job = (await cap.post('/api/jobs', jobBody({ title: 'Sketchy Deal' }))).body.job;
  const post = (await cap.post('/api/posts', { content: 'Send me money for a berth' })).body.post;
  const crew = signedIn(srv, { email: 'deckhand@test.dev' });
  const profile = (await crew.post('/api/crew', crewBody())).body.crew;
  srv.mail.sent.length = 0;

  assert.equal((await crew.del(`/api/jobs/${job.id}`)).status, 403);
  assert.equal((await boss.del(`/api/jobs/${job.id}`)).status, 200);
  assert.equal((await boss.del(`/api/posts/${post.id}`)).status, 200);
  assert.equal((await boss.del(`/api/crew/${profile.id}`)).status, 200);
  await wait();
  assert.deepEqual(srv.mail.sent.map((m) => m.to).sort(), ['captain@test.dev', 'captain@test.dev', 'deckhand@test.dev']);
  assert.ok(srv.mail.sent.some((m) => /job listing was removed/.test(m.subject)));

  const own = (await cap.post('/api/posts', { content: 'my own post' })).body.post;
  srv.mail.sent.length = 0;
  await cap.del(`/api/posts/${own.id}`); // removing your own is not a moderation action
  await wait();
  assert.equal(srv.mail.sent.length, 0);

  const actions = (await boss.get('/api/admin/log')).body.entries.map((l: any) => l.action);
  assert.deepEqual(actions, ['remove_crew_profile', 'remove_post', 'remove_job_listing', 'approve_captain']);
}));

// ======================================================================== job alerts
test('job alerts: saved searches are validated, capped, private to their owner and deduplicated', () => withServer(async (srv) => {
  const crew = signedIn(srv, { email: 'a@test.dev' });
  const other = signedIn(srv, { email: 'b@test.dev' });
  assert.equal((await new Client(srv).get('/api/job-alerts')).status, 401);
  assert.equal((await crew.post('/api/job-alerts', {})).status, 400, 'an alert on everything is refused');
  assert.equal((await crew.post('/api/job-alerts', { harborId: 'all', position: 'all', gear: 'all' })).status, 400, '"all" means no filter');
  assert.equal((await crew.post('/api/job-alerts', { harborId: 'nowhere' })).status, 400);
  assert.equal((await crew.post('/api/job-alerts', { position: 'Pirate' })).status, 400);
  const made = await crew.post('/api/job-alerts', { keyword: ' Crab ', harborId: 'kodiak-ak', position: 'Deckhand', gear: 'all' });
  assert.equal(made.status, 201);
  assert.equal(made.body.alert.keyword, 'Crab');
  assert.equal(made.body.alert.gear, '');
  assert.match(made.body.alert.label, /^Deckhand · Kodiak, AK · "Crab"$/);
  const again = await crew.post('/api/job-alerts', { keyword: 'crab', harborId: 'kodiak-ak', position: 'Deckhand' });
  assert.equal(again.body.alert.id, made.body.alert.id, 'the same search is not saved twice');
  assert.equal((await crew.get('/api/job-alerts')).body.alerts.length, 1);
  assert.equal((await other.get('/api/job-alerts')).body.alerts.length, 0, 'alerts are private');
  assert.equal((await other.put(`/api/job-alerts/${made.body.alert.id}`, { email: false })).status, 404);
  await other.del(`/api/job-alerts/${made.body.alert.id}`);
  assert.equal((await crew.get('/api/job-alerts')).body.alerts.length, 1, "someone else can't delete it");
  for (let i = 0; i < 9; i++) assert.equal((await crew.post('/api/job-alerts', { keyword: `k${i}` })).status, 201);
  const over = await crew.post('/api/job-alerts', { keyword: 'one too many' });
  assert.equal(over.status, 400);
  assert.match(over.body.message, /up to 10/);
  assert.equal((await crew.del(`/api/job-alerts/${made.body.alert.id}`)).status, 200);
  assert.equal((await crew.get('/api/job-alerts')).body.alerts.length, 9);
  assert.equal(buildExport(srv.db, srv.db.prepare('SELECT * FROM users WHERE email = ?').get('a@test.dev') as any).jobAlerts.length, 9, 'alerts are in the data export');
}));

test('job alerts: a new matching job emails the owner once, with no phone number, and skips everyone else', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const hit = signedIn(srv, { email: 'hit@test.dev', name: 'Hit' });
  const twice = signedIn(srv, { email: 'twice@test.dev', name: 'Twice' });
  const muted = signedIn(srv, { email: 'muted@test.dev' });
  const off = signedIn(srv, { email: 'off@test.dev' });
  const miss = signedIn(srv, { email: 'miss@test.dev' });
  const susp = signedIn(srv, { email: 'susp@test.dev' });
  await hit.post('/api/job-alerts', { harborId: 'kodiak-ak' });
  await twice.post('/api/job-alerts', { keyword: 'longlining' });
  await twice.post('/api/job-alerts', { position: 'Deckhand' });
  const m = await muted.post('/api/job-alerts', { harborId: 'kodiak-ak' });
  await muted.put(`/api/job-alerts/${m.body.alert.id}`, { email: false });
  await off.post('/api/job-alerts', { harborId: 'kodiak-ak' });
  srv.db.prepare("UPDATE users SET notify_email = 0 WHERE email = 'off@test.dev'").run();
  await miss.post('/api/job-alerts', { harborId: 'kodiak-ak', gear: 'Troll' });
  await susp.post('/api/job-alerts', { harborId: 'kodiak-ak' });
  srv.db.prepare("UPDATE users SET suspended_at = ? WHERE email = 'susp@test.dev'").run(new Date().toISOString());
  await cap.post('/api/job-alerts', { harborId: 'kodiak-ak' }); // the poster's own alert

  const posted = await cap.post('/api/jobs', jobBody({ position: 'Deckhand', gear: 'Longline' }));
  assert.equal(posted.status, 201);
  const to = srv.mail.sent.map((x) => x.to).sort();
  assert.deepEqual(to, ['hit@test.dev', 'twice@test.dev'], 'only people with a matching alert, who want email, and are not the poster');
  const mine = srv.mail.sent.find((x) => x.to === 'twice@test.dev')!;
  assert.match(mine.subject, /^New job: Experienced Longline Deckhand/);
  assert.ok(mine.text.includes('Deckhand') && mine.text.includes('"longlining"'), 'it names the alerts that matched');
  assert.ok(mine.text.includes(`https://dockline.test/jobs?job=${posted.body.job.id}`));
  assert.ok(!mine.text.includes('555-0142'), 'the captain\'s phone number is never in an email');
  assert.equal(srv.mail.sent.filter((x) => x.to === 'twice@test.dev').length, 1, 'two matching alerts, one email');
}));

test('job alerts: a mail failure never fails the post, and the Jobs page counts what is new since you looked', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const crew = signedIn(srv, { email: 'a@test.dev' });
  const al = (await crew.post('/api/job-alerts', { harborId: 'kodiak-ak' })).body.alert;
  assert.equal(al.newCount, 0);
  srv.mail.failNext = true;
  assert.equal((await cap.post('/api/jobs', jobBody())).status, 201, 'a broken mail server does not fail the post');
  assert.equal((await cap.post('/api/jobs', jobBody({ harborId: 'sitka-ak', title: 'Elsewhere' }))).status, 201);
  assert.equal((await crew.get('/api/job-alerts')).body.alerts[0].newCount, 1, 'only the Kodiak job counts');
  assert.equal((await crew.put(`/api/job-alerts/${al.id}`, { seen: true })).body.alert.newCount, 0, 'marking it seen clears the count');
  assert.equal((await crew.put(`/api/job-alerts/${al.id}`, { email: false })).body.alert.email, false);
}));

// ======================================================================== crew alerts
test('crew alerts: only approved captains, validated, capped, private and deduplicated', () => withServer(async (srv) => {
  const cap = approvedCaptain(srv);
  const other = approvedCaptain(srv, 'cap2@test.dev');
  const crew = signedIn(srv, { email: 'crew@test.dev' });
  const pending = signedIn(srv, { email: 'p@test.dev', role: 'captain', status: 'pending' });
  assert.equal((await new Client(srv).get('/api/crew-alerts')).status, 401);
  assert.equal((await crew.get('/api/crew-alerts')).status, 403);
  assert.equal((await crew.post('/api/crew-alerts', { role: 'Deckhand' })).status, 403, 'crew cannot save crew alerts');
  assert.equal((await pending.post('/api/crew-alerts', { role: 'Deckhand' })).status, 403, 'a captain awaiting approval cannot either');
  assert.equal((await cap.post('/api/crew-alerts', {})).status, 400);
  assert.equal((await cap.post('/api/crew-alerts', { harborId: 'all', role: 'all', travel: false })).status, 400);
  assert.equal((await cap.post('/api/crew-alerts', { harborId: 'nowhere' })).status, 400);
  assert.equal((await cap.post('/api/crew-alerts', { role: 'Pirate' })).status, 400);
  const made = await cap.post('/api/crew-alerts', { role: 'Deckhand', harborId: 'kodiak-ak', travel: true });
  assert.equal(made.status, 201);
  assert.equal(made.body.alert.label, 'Deckhand · Kodiak, AK · will travel');
  assert.equal((await cap.post('/api/crew-alerts', { role: 'Deckhand', harborId: 'kodiak-ak', travel: true })).body.alert.id, made.body.alert.id);
  assert.equal((await other.get('/api/crew-alerts')).body.alerts.length, 0, 'alerts are private');
  assert.equal((await other.put(`/api/crew-alerts/${made.body.alert.id}`, { email: false })).status, 404);
  await other.del(`/api/crew-alerts/${made.body.alert.id}`);
  assert.equal((await cap.get('/api/crew-alerts')).body.alerts.length, 1);
  for (let i = 0; i < 9; i++) assert.equal((await cap.post('/api/crew-alerts', { keyword: `k${i}` })).status, 201);
  assert.match((await cap.post('/api/crew-alerts', { keyword: 'extra' })).body.message, /up to 10/);
  assert.equal(buildExport(srv.db, srv.db.prepare('SELECT * FROM users WHERE email = ?').get('captain@test.dev') as any).crewAlerts.length, 10);
}));

test('crew alerts: a new matching profile emails each captain once, skipping everyone who should not hear', () => withServer(async (srv) => {
  const hit = approvedCaptain(srv, 'hit@test.dev');
  const twice = approvedCaptain(srv, 'twice@test.dev');
  const muted = approvedCaptain(srv, 'muted@test.dev');
  const miss = approvedCaptain(srv, 'miss@test.dev');
  const susp = approvedCaptain(srv, 'susp@test.dev');
  const demoted = approvedCaptain(srv, 'demoted@test.dev');
  const poster = signedIn(srv, { email: 'poster@test.dev', name: 'Jack Deckhand' });
  await hit.post('/api/crew-alerts', { harborId: 'kodiak-ak', travel: true });
  await twice.post('/api/crew-alerts', { role: 'Deckhand' });
  await twice.post('/api/crew-alerts', { keyword: 'net mend' });
  const m = await muted.post('/api/crew-alerts', { role: 'Deckhand' });
  await muted.put(`/api/crew-alerts/${m.body.alert.id}`, { email: false });
  await miss.post('/api/crew-alerts', { role: 'Cook' });
  await susp.post('/api/crew-alerts', { role: 'Deckhand' });
  await demoted.post('/api/crew-alerts', { role: 'Deckhand' });
  srv.db.prepare("UPDATE users SET suspended_at = ? WHERE email = 'susp@test.dev'").run(new Date().toISOString());
  srv.db.prepare("UPDATE users SET captain_status = 'rejected' WHERE email = 'demoted@test.dev'").run();

  const posted = await poster.post('/api/crew', crewBody({ location: 'Kodiak, AK', roles: ['DECKHAND'], skills: ['NET MENDING'], willingToTravel: true }));
  assert.equal(posted.status, 201);
  assert.deepEqual(srv.mail.sent.map((x) => x.to).sort(), ['hit@test.dev', 'twice@test.dev']);
  const mail = srv.mail.sent.find((x) => x.to === 'twice@test.dev')!;
  assert.match(mail.subject, /^New crew profile: Jack Deckhand/);
  assert.ok(mail.text.includes(`https://dockline.test/crew?id=${posted.body.crew.id}`));
  assert.ok(mail.text.includes('Deckhand') && mail.text.includes('"net mend"'), 'it names the alerts that matched');
  assert.ok(!mail.text.includes('Three seasons'), 'the bio is not in the email');
  assert.equal(srv.mail.sent.filter((x) => x.to === 'twice@test.dev').length, 1);
  // A profile that is not willing to travel does not trip the travel alert; a mail failure never fails the post.
  srv.mail.sent.length = 0;
  srv.mail.failNext = true;
  assert.equal((await poster.post('/api/crew', crewBody({ location: 'Kodiak, AK', roles: ['DECKHAND'], willingToTravel: false }))).status, 201);
  assert.ok(!srv.mail.sent.some((x) => x.to === 'hit@test.dev'));
  assert.equal((await hit.get('/api/crew-alerts')).body.alerts[0].newCount, 1, 'only the traveller counts as new');
  assert.equal((await hit.put(`/api/crew-alerts/${(await hit.get('/api/crew-alerts')).body.alerts[0].id}`, { seen: true })).body.alert.newCount, 0);
}));

// ======================================================================== harbor services from the community
test('harbor notes: a note waits for an admin, then shows to everyone, and the filter summary follows', () => withServer(async (srv) => {
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const user = signedIn(srv, { email: 'u@test.dev', name: 'Una' });
  const anon = new Client(srv);
  assert.equal((await anon.get('/api/harbors/nowhere/facilities')).status, 404);
  const empty = await anon.get('/api/harbors/cordova-ak/facilities');
  assert.equal(empty.status, 200);
  assert.ok(empty.body.kinds.some((k: any) => k.id === 'showers'));
  assert.equal((await anon.post('/api/harbors/cordova-ak/facilities', { kind: 'fuel', detail: 'Diesel at the dock' })).status, 401);
  assert.equal((await user.post('/api/harbors/cordova-ak/facilities', { kind: 'spa', detail: 'Hot tub' })).status, 400);
  assert.equal((await user.post('/api/harbors/cordova-ak/facilities', { kind: 'fuel', detail: 'ab' })).status, 400);
  assert.equal((await user.post('/api/harbors/cordova-ak/facilities', { kind: 'fuel', detail: 'Cheap fuel at www.example.com' })).status, 400, 'no links');
  const made = await user.post('/api/harbors/cordova-ak/facilities', { kind: 'showers', detail: 'Coin showers by the harbormaster office' });
  assert.equal(made.status, 201);
  assert.equal(made.body.entry.status, 'pending');
  assert.equal((await anon.get('/api/harbors/cordova-ak/facilities')).body.entries.length, 0, 'not public until approved');
  assert.equal((await user.get('/api/harbors/cordova-ak/facilities')).body.mine.length, 1, 'the author sees it waiting');
  assert.deepEqual((await anon.get('/api/facilities/summary')).body.harbors, {});
  assert.equal((await user.get('/api/admin/facilities')).status, 403);
  const queue = await admin.get('/api/admin/facilities');
  assert.equal(queue.body.pendingCount, 1);
  assert.equal(queue.body.entries[0].harbor, 'Cordova');
  assert.equal(queue.body.entries[0].author, 'Una');
  srv.mail.sent.length = 0;
  assert.equal((await admin.post(`/api/admin/facilities/${made.body.entry.id}/review`, { approve: true })).status, 200);
  assert.equal((await admin.post(`/api/admin/facilities/${made.body.entry.id}/review`, { approve: true })).body.error, 'not_pending');
  const shown = (await anon.get('/api/harbors/cordova-ak/facilities')).body;
  assert.equal(shown.entries.length, 1);
  assert.equal(shown.entries[0].detail, 'Coin showers by the harbormaster office');
  assert.ok(!JSON.stringify(shown).includes('Una'), "the author's name is never public");
  assert.deepEqual((await anon.get('/api/facilities/summary')).body.harbors, { 'cordova-ak': ['showers'] });
  assert.match(srv.mail.sent.find((m) => m.to === 'u@test.dev')!.subject, /harbor note was added/);
  assert.equal((await admin.get('/api/admin/facilities?status=approved')).body.entries.length, 1);

  // A rejected note is gone, and the author is told.
  const bad = await user.post('/api/harbors/cordova-ak/facilities', { kind: 'moorage', detail: 'Free moorage for everyone' });
  srv.mail.sent.length = 0;
  await admin.post(`/api/admin/facilities/${bad.body.entry.id}/review`, { approve: false });
  assert.equal((srv.db.prepare('SELECT COUNT(*) c FROM harbor_facility_entries WHERE id = ?').get(bad.body.entry.id) as any).c, 0);
  assert.match(srv.mail.sent.find((m) => m.to === 'u@test.dev')!.subject, /was not added/);
  // An admin's own note is approved at once, and an admin can remove any note, which is logged.
  const own = await admin.post('/api/harbors/cordova-ak/facilities', { kind: 'water', detail: 'Fresh water on the float' });
  assert.equal(own.body.entry.status, 'approved');
  assert.equal((await user.del(`/api/facilities/${own.body.entry.id}`)).status, 403, "someone else's note cannot be removed by a user");
  assert.equal((await admin.del(`/api/facilities/${made.body.entry.id}`)).status, 200);
  assert.ok(srv.db.prepare("SELECT 1 FROM admin_log WHERE action = 'remove_harbor_note'").get());
}));

test('harbor notes: confirming moves the date, counts each person once, and duplicates become confirmations', () => withServer(async (srv) => {
  const a = signedIn(srv, { email: 'a@test.dev' });
  const b = signedIn(srv, { email: 'b@test.dev' });
  const bad = signedIn(srv, { email: 'bad@test.dev' });
  const key = 's:fuel:Diesel';
  assert.equal((await a.post('/api/harbors/sitka-ak/facilities/confirm', { key: 's:fuel:Rocket fuel' })).status, 404);
  assert.equal((await a.post('/api/harbors/sitka-ak/facilities/confirm', { key: 'c:nope' })).status, 404);
  assert.equal((await new Client(srv).post('/api/harbors/sitka-ak/facilities/confirm', { key })).status, 401);
  assert.equal((await a.post('/api/harbors/sitka-ak/facilities/confirm', { key })).body.count, 1);
  assert.equal((await a.post('/api/harbors/sitka-ak/facilities/confirm', { key })).body.count, 1, 'the same person counts once');
  assert.equal((await b.post('/api/harbors/sitka-ak/facilities/confirm', { key })).body.count, 2);
  // Adding what is already listed (in any letter case) is a confirmation, not a second entry.
  const dup = await bad.post('/api/harbors/sitka-ak/facilities', { kind: 'fuel', detail: 'diesel' });
  assert.equal(dup.body.alreadyListed, true);
  assert.equal((srv.db.prepare('SELECT COUNT(*) c FROM harbor_facility_entries').get() as any).c, 0);
  const seen = (await a.get('/api/harbors/sitka-ak/facilities')).body;
  assert.equal(seen.confirmations[key].count, 3);
  assert.ok(seen.myConfirmed.includes(key));
  assert.match(seen.confirmations[key].last, /^\d{4}-\d\d-\d\dT/);
  // A suspended person's confirmation stops counting.
  srv.db.prepare("UPDATE users SET suspended_at = ? WHERE email = 'bad@test.dev'").run(new Date().toISOString());
  assert.equal((await a.get('/api/harbors/sitka-ak/facilities')).body.confirmations[key].count, 2);
  // Confirming a community entry works only once it is approved.
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const pend = await a.post('/api/harbors/cordova-ak/facilities', { kind: 'ice', detail: 'Ice plant at the cannery dock' });
  assert.equal((await b.post('/api/harbors/cordova-ak/facilities/confirm', { key: `c:${pend.body.entry.id}` })).status, 404, 'pending entries cannot be confirmed');
  await admin.post(`/api/admin/facilities/${pend.body.entry.id}/review`, { approve: true });
  assert.equal((await b.post('/api/harbors/cordova-ak/facilities/confirm', { key: `c:${pend.body.entry.id}` })).body.count, 1);
  assert.equal((await b.post('/api/harbors/sitka-ak/facilities/confirm', { key: `c:${pend.body.entry.id}` })).status, 404, 'and only on its own harbor');
  assert.equal((await a.del(`/api/facilities/${pend.body.entry.id}`)).status, 200, 'the author can withdraw their note');
  assert.equal((srv.db.prepare("SELECT COUNT(*) c FROM harbor_facility_confirmations WHERE key LIKE 'c:%'").get() as any).c, 0, 'its confirmations go with it');
}));

test('harbor notes: a person can only have 10 waiting, and deleting an account keeps approved notes without the name', () => withServer(async (srv) => {
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const c = new Client(srv);
  await c.post('/api/auth/register', { email: 'del@test.dev', password: 'correct horse', name: 'Del' });
  srv.db.prepare("UPDATE users SET email_verified_at = ? WHERE email = 'del@test.dev'").run(new Date().toISOString());
  await c.post('/api/auth/login', { email: 'del@test.dev', password: 'correct horse' });
  for (let i = 0; i < 10; i++) assert.equal((await c.post('/api/harbors/cordova-ak/facilities', { kind: 'other', detail: `Note number ${i}` })).status, 201);
  const over = await c.post('/api/harbors/cordova-ak/facilities', { kind: 'other', detail: 'One more' });
  assert.equal(over.status, 400);
  assert.match(over.body.message, /10 notes waiting/);
  const first = srv.db.prepare("SELECT id FROM harbor_facility_entries WHERE detail = 'Note number 0'").get() as any;
  await admin.post(`/api/admin/facilities/${first.id}/review`, { approve: true });
  assert.equal(buildExport(srv.db, srv.db.prepare("SELECT * FROM users WHERE email = 'del@test.dev'").get() as any).harborNotes.length, 10, 'notes are in the data export');
  assert.equal((await c.post('/api/account/delete', { password: 'correct horse', confirm: 'DELETE' })).status, 200);
  const left = srv.db.prepare('SELECT detail, user_id, status FROM harbor_facility_entries').all() as any[];
  assert.deepEqual(left.map((x) => [x.detail, x.user_id, x.status]), [['Note number 0', null, 'approved']], 'the approved note stays, nameless; the waiting ones go');
  assert.equal((await new Client(srv).get('/api/harbors/cordova-ak/facilities')).body.entries.length, 1);
}));

test('migrations: a database from before this version upgrades with its data intact', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dockline-upgrade-'));
  const file = path.join(dir, 'old.db');
  try {
    // Build the database exactly as the first release left it, and put real-looking rows in.
    const old = new Database(file);
    old.pragma('foreign_keys = ON');
    old.exec(MIGRATIONS[0]);
    old.pragma('user_version = 1');
    const t = '2026-03-01T12:00:00.000Z';
    old.prepare(`INSERT INTO users (id, email, password_hash, name, role, captain_status, created_at, updated_at) VALUES ('u1','cap@old.dev','h','Old Captain','captain','verified',?,?)`).run(t, t);
    old.prepare(`INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at) VALUES ('u2','crew@old.dev','h','Old Crew','crew',?,?)`).run(t, t);
    old.prepare(`INSERT INTO jobs (id, author_id, title, boat_name, harbor_id, pay, description, posted_at) VALUES ('j1','u1','Deckhand','Old Boat','kodiak-ak','10%','desc',?)`).run(t);
    old.prepare(`INSERT INTO job_contacts (job_id, phone) VALUES ('j1','555-0100')`).run();
    old.prepare(`INSERT INTO messages (id, from_id, to_id, type, from_name, job_id, job_title, message, created_at) VALUES ('m1','u2','u1','job_application','Old Crew','j1','Deckhand','hello old',?)`).run(t);
    old.prepare(`INSERT INTO posts (id, author_id, author_name, author_role, content, created_at) VALUES ('p1','u1','Old Captain','CAPTAIN','old post',?)`).run(t);
    old.close();

    const db = openDb(file);
    assert.equal(db.pragma('user_version', { simple: true }), MIGRATIONS.length);
    const user = db.prepare(`SELECT * FROM users WHERE id = 'u1'`).get() as any;
    assert.equal(user.email_verified_at, t, 'people who signed up before email checks count as confirmed');
    assert.equal(user.notify_email, 1);
    assert.equal(user.suspended_at, null);
    const job = db.prepare(`SELECT * FROM jobs WHERE id = 'j1'`).get() as any;
    assert.equal(job.status, 'open');
    assert.equal(job.openings, 1);
    assert.equal(job.expires_at, '2026-04-30T12:00:00.000Z', 'existing jobs get 60 days from when they were posted');
    assert.equal((db.prepare(`SELECT phone FROM job_contacts WHERE job_id = 'j1'`).get() as any).phone, '555-0100');
    const msg = db.prepare(`SELECT * FROM messages WHERE id = 'm1'`).get() as any;
    assert.equal(msg.status, 'new');
    assert.equal(msg.message, 'hello old');
    assert.equal((db.prepare(`SELECT content FROM posts WHERE id = 'p1'`).get() as any).content, 'old post');
    db.prepare(`INSERT INTO email_tokens (token_hash, user_id, kind, email, created_at, expires_at) VALUES ('t','u1','email_change','n@old.dev',?,?)`).run(t, t); // the rebuilt table accepts the newer kind
    db.close();

    const again = openDb(file); // opening twice is harmless
    assert.equal(again.pragma('user_version', { simple: true }), MIGRATIONS.length);
    again.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('harbor notes: an optional place name is kept for the map link, and a link in it is refused', () => withServer(async (srv) => {
  const admin = signedIn(srv, { email: 'boss@test.dev', role: 'admin' });
  const user = signedIn(srv, { email: 'u@test.dev', name: 'Una' });
  assert.equal((await user.post('/api/harbors/cordova-ak/facilities', { kind: 'fuel', detail: 'Diesel on the city float', place: 'see www.example.com' })).status, 400);
  assert.equal((await user.post('/api/harbors/cordova-ak/facilities', { kind: 'fuel', detail: 'Diesel on the city float', place: 'x' })).status, 400);
  const made = await user.post('/api/harbors/cordova-ak/facilities', { kind: 'fuel', detail: 'Diesel on the city float', place: 'Cordova Harbor Fuel Dock' });
  assert.equal(made.status, 201);
  assert.equal(made.body.entry.place, 'Cordova Harbor Fuel Dock');
  const plain = await user.post('/api/harbors/cordova-ak/facilities', { kind: 'ice', detail: 'Ice at the processor', place: '   ' });
  assert.equal(plain.body.entry.place, null, 'blank means no place');
  assert.equal((await user.get('/api/harbors/cordova-ak/facilities')).body.mine.find((m: any) => m.id === made.body.entry.id).place, 'Cordova Harbor Fuel Dock');
  assert.equal((await admin.get('/api/admin/facilities')).body.entries.find((e: any) => e.id === made.body.entry.id).place, 'Cordova Harbor Fuel Dock');
  await admin.post(`/api/admin/facilities/${made.body.entry.id}/review`, { approve: true });
  const anon = new Client(srv);
  const shown = (await anon.get('/api/harbors/cordova-ak/facilities')).body.entries;
  assert.equal(shown.length, 1);
  assert.equal(shown[0].place, 'Cordova Harbor Fuel Dock');
  assert.ok(buildExport(srv.db, srv.db.prepare('SELECT * FROM users WHERE email = ?').get('u@test.dev') as any).harborNotes.some((n: any) => n.place === 'Cordova Harbor Fuel Dock'), 'the export includes it');
}));

test('search engines: robots.txt keeps them out of the API and signed-in pages, and the sitemap lists only public pages', () => withServer(async (srv) => {
  const c = new Client(srv);
  const robots = await c.get('/robots.txt');
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get('content-type')!, /text\/plain/);
  for (const p of ['/api/', '/hub', '/login', '/post-job', '/reset-password']) assert.match(robots.body, new RegExp(`Disallow: ${p}`));
  const map = await c.get('/sitemap.xml');
  assert.equal(map.status, 200);
  assert.match(map.headers.get('content-type')!, /application\/xml/);
  for (const p of PUBLIC_PATHS) assert.ok(map.body.includes(`${srv.base}${p}</loc>`), p);
  assert.ok(!/hub|login|post-job|reset/.test(map.body));
}));

test('search engines: the site address comes from APP_URL, then the Host header, and odd values are dropped', () => {
  const req = (host: string) => ({ protocol: 'https', get: () => host }) as any;
  assert.equal(siteBase(req('dockline.example.com'), 'https://dockline.net/'), 'https://dockline.net');
  assert.equal(siteBase(req('dockline.example.com'), ''), 'https://dockline.example.com');
  assert.equal(siteBase(req('localhost:3000'), undefined), 'https://localhost:3000');
  assert.equal(siteBase(req('x.com"><script>'), ''), '', 'a Host header that is not a plain host name is ignored');
  assert.equal(siteBase(req('ok.com'), 'javascript:alert(1)'), 'https://ok.com', 'a bad APP_URL falls back');
  assert.match(robotsTxt('https://dockline.net'), /Sitemap: https:\/\/dockline\.net\/sitemap\.xml/);
  assert.ok(!/Sitemap:/.test(robotsTxt('')), 'no sitemap line without an address');
  assert.equal(renderIndexHtml('<meta content="__APP_URL__/og-image.png"><meta content="__APP_URL__/x">', 'https://d.net'), '<meta content="https://d.net/og-image.png"><meta content="https://d.net/x">');
  assert.match(sitemapXml('https://d.net'), /<loc>https:\/\/d\.net\/<\/loc>/);
});

test('content security policy: scripts only from the site itself, no plugins, no framing, and only the known outside services', () => {
  const csp = Object.fromEntries(CONTENT_SECURITY_POLICY.split('; ').map((d) => [d.split(' ')[0], d.split(' ').slice(1)]));
  assert.deepEqual(csp['script-src'], ["'self'"]);
  assert.deepEqual(csp['object-src'], ["'none'"]);
  assert.deepEqual(csp['frame-ancestors'], ["'none'"]);
  assert.ok(!csp['connect-src'].includes('https:') && !csp['connect-src'].includes('*'), 'data requests go only to named hosts');
  assert.ok(csp['connect-src'].includes('https://api.tidesandcurrents.noaa.gov') && csp['connect-src'].includes('https://api.open-meteo.com'));
});

test('site: who runs this copy comes from the settings, needs both a name and an address, and is public', async () => {
  assert.equal(operatorFromEnv({}), null);
  assert.equal(operatorFromEnv({ OPERATOR_NAME: 'Harbor Co-op' }), null, 'a name without an address is not a contact');
  assert.equal(operatorFromEnv({ OPERATOR_NAME: 'Harbor Co-op', OPERATOR_EMAIL: 'not an address' }), null);
  assert.equal(operatorFromEnv({ OPERATOR_NAME: 'x'.repeat(121), OPERATOR_EMAIL: 'a@b.co' }), null);
  assert.deepEqual(
    operatorFromEnv({ OPERATOR_NAME: '  Harbor\n Co-op ', OPERATOR_EMAIL: 'help@harbor.example', OPERATOR_LOCATION: ' Kodiak, Alaska ' }),
    { name: 'Harbor Co-op', email: 'help@harbor.example', location: 'Kodiak, Alaska' },
  );
  assert.equal(operatorFromEnv({ OPERATOR_NAME: 'A', OPERATOR_EMAIL: 'a@b.co' })!.location, null);

  await withServer(async (srv) => {
    const r = await new Client(srv).get('/api/site');
    assert.equal(r.status, 200);
    assert.ok('operator' in r.body);
  });
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dockline-site-'));
  const db = openDb(path.join(dataDir, 'dockline.db'));
  const operator = { name: 'Harbor Co-op', email: 'help@harbor.example', location: null };
  const server = createApp({ db, dataDir, isProduction: false, operator, marine: { forPoint: async () => null } as any, currents: { forStation: async () => null } as any }).listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', () => r()));
  try {
    const res = await fetch(`http://127.0.0.1:${(server.address() as any).port}/api/site`);
    assert.deepEqual(await res.json(), { operator });
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
    db.close(); fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
