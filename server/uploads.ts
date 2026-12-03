import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';
import type { Response } from 'express';
import type { DB } from './db';
import { nowIso } from './db';
import { badRequest, byUser, notFound, oneOf, rateLimit, route } from './http';
import { me, requireUser } from './auth';

// Files live on disk under <data>/uploads, named by a random id (never by the user's file name).
// What a file is gets decided from its first bytes, not from the name or Content-Type the browser
// claims, and SVG is never accepted because it can carry scripts.

export type UploadKind = 'avatar' | 'image' | 'resume';
export interface UploadRow { id: string; owner_id: string; kind: UploadKind; content_type: string; size: number; original_name: string | null }

const LIMITS: Record<UploadKind, number> = { avatar: 5 * 1024 * 1024, image: 5 * 1024 * 1024, resume: 10 * 1024 * 1024 };

export function sniff(buf: Buffer): { type: string; kind: 'image' | 'document' } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { type: 'image/jpeg', kind: 'image' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { type: 'image/png', kind: 'image' };
  if (buf.subarray(0, 4).toString('latin1') === 'GIF8') return { type: 'image/gif', kind: 'image' };
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return { type: 'image/webp', kind: 'image' };
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return { type: 'application/pdf', kind: 'document' };
  if (buf.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) {
    return { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', kind: 'document' };
  }
  if (buf.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))) return { type: 'application/msword', kind: 'document' };
  return null;
}

export const uploadPath = (dataDir: string, id: string) => path.join(dataDir, 'uploads', id);

export function deleteUpload(db: DB, dataDir: string, id: string | null | undefined) {
  if (!id) return;
  db.prepare('DELETE FROM uploads WHERE id = ?').run(id);
  fs.rmSync(uploadPath(dataDir, id), { force: true });
}

// "/uploads/<id>" -> "<id>" (only for files this server issued)
export const uploadIdFromUrl = (url: string | null | undefined) => url?.match(/^\/uploads\/([0-9a-f-]{36})$/)?.[1] ?? null;

// Turns an upload id the browser sent into a URL, after checking it belongs to that user and kind.
export function claimUpload(db: DB, id: unknown, ownerId: string, kind: UploadKind): UploadRow {
  if (typeof id !== 'string') throw badRequest('Upload not found.', 'bad_upload');
  const row = db.prepare('SELECT * FROM uploads WHERE id = ?').get(id) as UploadRow | undefined;
  if (!row || row.owner_id !== ownerId || row.kind !== kind) throw badRequest('Upload not found.', 'bad_upload');
  return row;
}

export function sendUpload(res: Response, dataDir: string, row: UploadRow, disposition: 'inline' | 'attachment') {
  const safeName = (row.original_name || 'file').replace(/[^\w.\- ]+/g, '_').slice(0, 100);
  res.setHeader('Content-Type', row.content_type);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
  res.sendFile(uploadPath(dataDir, row.id));
}

export function uploadRoutes(db: DB, dataDir: string) {
  const api = Router();
  const publicFiles = Router();
  fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });

  api.post(
    '/:kind',
    requireUser,
    rateLimit(60, 3600_000, byUser),
    (req, res, next) => {
      const kind = req.params.kind as string;
      if (!(kind in LIMITS)) return next(notFound());
      express.raw({ type: () => true, limit: LIMITS[kind as UploadKind] })(req, res, next);
    },
    route((req, res) => {
      const kind = oneOf(req.params.kind, 'Upload type', ['avatar', 'image', 'resume'] as const);
      const body = req.body as Buffer;
      if (!Buffer.isBuffer(body) || body.length === 0) throw badRequest('No file was sent.', 'bad_upload');

      const found = sniff(body);
      const wantImage = kind !== 'resume';
      if (!found || (wantImage && found.kind !== 'image') || (!wantImage && found.kind !== 'document')) {
        throw badRequest(
          wantImage ? 'That file is not a JPG, PNG, GIF or WebP image.' : 'Resumes must be a PDF or Word document.',
          'bad_upload'
        );
      }
      const id = crypto.randomUUID();
      const rawName = req.headers['x-file-name'];
      const name = typeof rawName === 'string' ? decodeURIComponent(rawName).slice(0, 120) : null;
      fs.writeFileSync(uploadPath(dataDir, id), body, { flag: 'wx' });
      db.prepare(
        'INSERT INTO uploads (id, owner_id, kind, content_type, size, original_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(id, me(res).id, kind, found.type, body.length, name, nowIso());
      res.status(201).json({ id, url: kind === 'resume' ? null : `/uploads/${id}` });
    })
  );

  // Photos are public (they appear on public pages). Resumes are never served from here.
  publicFiles.get('/:id', route((req, res) => {
    const row = db.prepare('SELECT * FROM uploads WHERE id = ?').get(req.params.id) as UploadRow | undefined;
    if (!row || row.kind === 'resume') throw notFound();
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    sendUpload(res, dataDir, row, 'inline');
  }));

  return { api, publicFiles };
}

// A file may be shown in several places (a repost shares the original's photo; old posts keep showing
// the avatar the author had then), so it is only deleted once nothing refers to it any more.
function isReferenced(db: DB, id: string): boolean {
  const url = `/uploads/${id}`;
  return !!db.prepare(
    `SELECT 1 WHERE EXISTS (SELECT 1 FROM crew_resumes WHERE upload_id = @id)
        OR EXISTS (SELECT 1 FROM users WHERE avatar_url = @url)
        OR EXISTS (SELECT 1 FROM crew_profiles WHERE avatar_url = @url)
        OR EXISTS (SELECT 1 FROM jobs WHERE image_url = @url)
        OR EXISTS (SELECT 1 FROM posts WHERE image_url = @url OR author_avatar = @url OR instr(COALESCE(quote_post, ''), @id) > 0)
        OR EXISTS (SELECT 1 FROM post_replies WHERE author_avatar = @url)`
  ).get({ id, url });
}

// Call after the row that used the file has been changed or deleted.
export function releaseUpload(db: DB, dataDir: string, id: string | null | undefined) {
  if (id && !isReferenced(db, id)) deleteUpload(db, dataDir, id);
}

// Uploads that were never attached to anything (a form abandoned after choosing a photo) are
// removed after a day, so the disk doesn't fill with orphans.
export function sweepOrphanUploads(db: DB, dataDir: string) {
  const cutoff = new Date(Date.now() - 86400_000).toISOString();
  const old = db.prepare('SELECT id FROM uploads WHERE created_at < ?').all(cutoff) as { id: string }[];
  let removed = 0;
  for (const { id } of old) {
    if (!isReferenced(db, id)) {
      deleteUpload(db, dataDir, id);
      removed++;
    }
  }
  return removed;
}
