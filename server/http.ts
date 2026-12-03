import type { NextFunction, Request, RequestHandler, Response } from 'express';

// Errors carry the HTTP status and a stable machine-readable code the browser can switch on.
export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const badRequest = (message: string, code = 'invalid_input') => new HttpError(400, code, message);
export const unauthorized = (message = 'Please sign in.') => new HttpError(401, 'sign_in_required', message);
export const forbidden = (message = "You don't have permission to do that.") => new HttpError(403, 'forbidden', message);
export const notFound = (message = 'Not found.') => new HttpError(404, 'not_found', message);
export const conflict = (message: string, code: string) => new HttpError(409, code, message);

// Wraps an async route so a thrown HttpError (or any error) reaches the error handler.
export const route = (fn: (req: Request, res: Response) => unknown | Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve()
      .then(() => fn(req, res))
      .catch(next);
  };

// ---------------------------------------------------------------- validation
// Everything that comes from a browser is untrusted: check type and size before it goes near the database.

export interface StrOptions { min?: number; max: number; optional?: boolean }

export function str(value: unknown, name: string, opts: StrOptions & { optional: true }): string | null;
export function str(value: unknown, name: string, opts: StrOptions): string;
export function str(value: unknown, name: string, opts: StrOptions): string | null {
  if (value === undefined || value === null || value === '') {
    if (opts.optional) return null;
    throw badRequest(`${name} is required.`);
  }
  if (typeof value !== 'string') throw badRequest(`${name} must be text.`);
  const text = value.trim();
  if (!text) {
    if (opts.optional) return null;
    throw badRequest(`${name} is required.`);
  }
  if (text.length < (opts.min ?? 1)) throw badRequest(`${name} is too short.`);
  if (text.length > opts.max) throw badRequest(`${name} is too long (at most ${opts.max} characters).`);
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text)) throw badRequest(`${name} contains invalid characters.`);
  return text;
}

export function oneOf<T extends string>(value: unknown, name: string, allowed: readonly T[]): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw badRequest(`${name} must be one of: ${allowed.join(', ')}.`);
  }
  return value as T;
}

export const bool = (value: unknown) => value === true || value === 1 || value === 'true';

export function stringList(value: unknown, name: string, maxItems: number, maxLen: number): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw badRequest(`${name} must be a list.`);
  if (value.length > maxItems) throw badRequest(`${name} has too many items (at most ${maxItems}).`);
  return value.map((v) => str(v, name, { max: maxLen }));
}

// Only web links are stored; javascript: and data: URLs are refused.
export function httpUrl(value: unknown, name: string): string | null {
  const text = str(value, name, { max: 500, optional: true });
  if (!text) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('scheme');
    return url.href;
  } catch {
    throw badRequest(`${name} must be a web address starting with http or https.`);
  }
}

export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export const parseJson = <T>(text: string | null | undefined, fallback: T): T => {
  if (!text) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
};

// ---------------------------------------------------------------- rate limiting
// Fixed window, in memory, per server process. Good enough for a single-instance deployment.

export function rateLimit(max: number, windowMs: number, keyOf: (req: Request, res: Response) => string | null): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    const key = keyOf(req, res);
    if (key === null) return next();
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (++entry.count > max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      return next(new HttpError(429, 'rate_limited', 'Too many requests. Please wait a bit and try again.'));
    }
    next();
  };
}

export const byIp = (req: Request) => req.ip || 'unknown';
export const byUser = (_req: Request, res: Response) => (res.locals.user ? `u:${res.locals.user.id}` : null);

// ---------------------------------------------------------------- cookies
export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    if (key) out[key] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
