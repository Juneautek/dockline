import { Router } from 'express';
import type { DB } from '../db';
import { me, requireUser, verifyPassword } from '../auth';
import { HttpError, rateLimit, route } from '../http';
import type { Mailer } from '../mail';
import { buildExport, deleteAccount, sendAccountEmail } from '../accounts';

// Things a person can do with their own account: take their data, or leave. Both ask for the password again,
// so someone who finds a signed-in phone can't empty or copy an account.
export function accountRoutes(db: DB, dataDir: string, mailer: Mailer): Router {
  const r = Router();
  r.use(requireUser);

  const checkPassword = async (body: any, hash: string) => {
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!(await verifyPassword(password.slice(0, 128), hash))) {
      throw new HttpError(400, 'bad_credentials', 'Your password is not correct.');
    }
  };

  // A POST so it can carry the password; answers with a JSON file the browser saves.
  r.post('/export', rateLimit(5, 3600_000, (_req, res) => `export:${res.locals.user?.id}`), route(async (req, res) => {
    const user = me(res);
    await checkPassword(req.body, user.password_hash);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="dockline-my-data-${stamp}.json"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(JSON.stringify(buildExport(db, user), null, 2));
  }));

  r.post('/delete', rateLimit(5, 3600_000, (_req, res) => `delete:${res.locals.user?.id}`), route(async (req, res) => {
    const user = me(res);
    if (user.role === 'admin') {
      throw new HttpError(403, 'admin_account', 'Admin accounts are managed from the server (npm run admin), not from the site.');
    }
    await checkPassword(req.body, user.password_hash);
    if (req.body?.confirm !== 'DELETE') throw new HttpError(400, 'confirm_required', 'Type DELETE to confirm.');

    deleteAccount(req.app, db, dataDir, user.id);
    res.append('Set-Cookie', 'dl_session=; HttpOnly; Path=/; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT');
    sendAccountEmail(mailer, user.email, 'Your Dockline account was deleted',
      `Hi ${user.name},\n\nYour Dockline account and everything on it has been deleted, as you asked.\n\n` +
      `If this wasn't you, someone had your password. Contact us right away at ${mailer.appUrl}/contact.\n`);
    res.json({ ok: true });
  }));

  return r;
}
