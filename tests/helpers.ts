import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import crypto from 'node:crypto';
import { openDb } from '../server/db';
import type { DB } from '../server/db';
import { createApp } from '../server/app';
import { createSession, hashPassword } from '../server/auth';
import type { Mailer, MailMode } from '../server/mail';

export interface TestServer {
  base: string;
  db: DB;
  dataDir: string;
  mail: { sent: { to: string; subject: string; text: string }[]; failNext: boolean };
  close: () => Promise<void>;
}

// A fresh server, database and data folder per test, so tests can't affect each other
// (rate-limit counters included).
export async function startServer(mode: MailMode = 'console'): Promise<TestServer> {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dockline-test-'));
  const db = openDb(path.join(dataDir, 'dockline.db'));
  // Mail is captured instead of sent. 'smtp' mode behaves like a real mail server (verified email required).
  const mail: TestServer['mail'] = { sent: [], failNext: false };
  const mailer: Mailer = {
    mode, appUrl: 'https://dockline.test',
    send: async (to, subject, text) => {
      if (mail.failNext) { mail.failNext = false; throw new Error('smtp down'); }
      mail.sent.push({ to, subject, text });
    },
  };
  // Marine alerts and buoy readings are canned too, so tests never reach the live weather services.
  const marine = { forPoint: async () => ({ checkedAt: '2026-10-30T00:00:00.000Z', alerts: [], alertsOk: true, buoys: [], buoysOk: true }) };
  const currents = { forStation: async () => null };
  const app = createApp({ db, dataDir, isProduction: false, mailer, marine, currents });
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', () => r()));
  const { port } = server.address() as AddressInfo;
  return {
    base: `http://127.0.0.1:${port}`,
    db,
    dataDir,
    mail,
    close: () => new Promise<void>((resolve) => server.close(() => { db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); resolve(); })),
  };
}

export interface ApiResult<T = any> {
  status: number;
  body: T;
  headers: Headers;
}

// A tiny browser: keeps cookies between calls and sends the header the API requires.
export class Client {
  cookie = '';
  constructor(public srv: TestServer) {}

  async call(method: string, url: string, body?: unknown, extra: { headers?: Record<string, string>; raw?: Buffer | string; omitCsrf?: boolean } = {}): Promise<ApiResult> {
    const headers: Record<string, string> = { ...(extra.headers ?? {}) };
    if (!extra.omitCsrf) headers['X-Requested-With'] = 'dockline';
    if (this.cookie) headers.Cookie = this.cookie;
    let payload: any;
    if (extra.raw !== undefined) payload = extra.raw;
    else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(this.srv.base + url, { method, headers, body: payload });
    const set = res.headers.getSetCookie?.() ?? [];
    for (const c of set) {
      const [pair] = c.split(';');
      if (pair.startsWith('dl_session=')) this.cookie = pair.endsWith('=') ? '' : pair;
    }
    const text = await res.text();
    let parsed: any = text;
    try { parsed = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, body: parsed, headers: res.headers };
  }
  get = (url: string) => this.call('GET', url);
  post = (url: string, body?: unknown) => this.call('POST', url, body ?? {});
  put = (url: string, body?: unknown) => this.call('PUT', url, body ?? {});
  patch = (url: string, body?: unknown) => this.call('PATCH', url, body ?? {});
  del = (url: string) => this.call('DELETE', url);
  upload = (kind: string, bytes: Buffer, name = 'file') =>
    this.call('POST', `/api/uploads/${kind}`, undefined, { raw: bytes, headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(name) } });
}

// Creates a user straight in the database and signs them in, skipping the (deliberately slow)
// password hashing so tests that aren't about sign-in stay fast.
export function signedIn(srv: TestServer, opts: { email: string; name?: string; role?: 'crew' | 'captain' | 'vendor' | 'admin'; status?: 'pending' | 'verified' | 'rejected' | null; unverifiedEmail?: boolean }): Client & { id: string } {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  srv.db.prepare(
    `INSERT INTO users (id, email, password_hash, name, role, captain_status, email_verified_at, created_at, updated_at) VALUES (?, ?, 'x', ?, ?, ?, ?, ?, ?)`
  ).run(id, opts.email, opts.name ?? opts.email.split('@')[0], opts.role ?? 'crew', opts.status ?? null, opts.unverifiedEmail ? null : now, now, now);
  const { token } = createSession(srv.db, id);
  const c = new Client(srv) as Client & { id: string };
  c.cookie = `dl_session=${token}`;
  c.id = id;
  return c;
}

export const approvedCaptain = (srv: TestServer, email = 'captain@test.dev') => signedIn(srv, { email, role: 'captain', status: 'verified', name: 'Capt Marston' });

// Minimal valid files, identified by their first bytes the way the server does.
export const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16]), Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0'), Buffer.alloc(40, 1)]);
export const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 2)]);
export const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
export const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
export const EXE = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(40, 3)]);

export { hashPassword };

export const jobBody = (over: Record<string, unknown> = {}) => ({
  title: 'Experienced Longline Deckhand', boatName: 'Arctic Dawn', harborId: 'kodiak-ak', pay: '12% crew share',
  description: 'Halibut and blackcod longlining out of Kodiak.', phone: '555-0142', hideCaptainPhone: false, ...over,
});
export const crewBody = (over: Record<string, unknown> = {}) => ({
  name: 'Jack Deckhand', experience: '3-5 YEARS', location: 'kodiak-ak', skills: ['NET MENDING'], certifications: ['CPR'],
  roles: ['DECKHAND'], bio: 'Three seasons longlining.', ...over,
});
