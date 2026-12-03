// Creates an admin account, or promotes (and resets the password of) an existing one.
//
//   npm run admin -- you@example.com "Your Name"            (asks for the password)
//   ADMIN_PASSWORD=... npm run admin -- you@example.com "Your Name"
//
// Admin is deliberately not something anyone can sign up for on the website: it can only be
// granted here, by someone with access to the server.
import "dotenv/config";
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { openDb, nowIso } from '../server/db';
import { hashPassword } from '../server/auth';

async function askPassword(): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const mute = rl as unknown as { _writeToOutput: (s: string) => void };
  return new Promise((resolve) => {
    process.stdout.write('Password (at least 8 characters): ');
    mute._writeToOutput = () => {}; // don't echo the password back
    rl.question('', (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function main() {
  const [emailArg, nameArg] = process.argv.slice(2);
  if (!emailArg || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailArg)) {
    console.error('Usage: npm run admin -- you@example.com "Your Name"');
    process.exit(1);
  }
  const email = emailArg.toLowerCase();
  const password = process.env.ADMIN_PASSWORD || (await askPassword());
  if (password.length < 8 || password.length > 128) {
    console.error('The password must be 8 to 128 characters.');
    process.exit(1);
  }

  const dataDir = path.resolve(process.env.DATA_DIR || 'data');
  const db = openDb(path.join(dataDir, 'dockline.db'));
  const hash = await hashPassword(password);
  const now = nowIso();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined;

  if (existing) {
    db.prepare(`UPDATE users SET role = 'admin', captain_status = NULL, password_hash = ?, email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?`).run(hash, now, now, existing.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(existing.id); // sign out any old sessions
    console.log(`${email} is now an admin (password reset, other sessions signed out).`);
  } else {
    db.prepare(
      `INSERT INTO users (id, email, password_hash, name, role, email_verified_at, created_at, updated_at) VALUES (?, ?, ?, ?, 'admin', ?, ?, ?)`
    ).run(crypto.randomUUID(), email, hash, nameArg || 'Admin', now, now, now);
    console.log(`Created admin account ${email}.`);
  }
  db.close();
}

main();
