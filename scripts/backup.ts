// Makes a consistent copy of the database while the app is running, and keeps the newest 14.
//
//   npm run backup
//
// Uploaded photos and resumes are plain files in <data>/uploads that are never edited after they are
// written, so copy that folder alongside (rsync, or your host's disk snapshot). The database copy is
// the part that needs this tool, because a database file copied mid-write can be corrupt.
import "dotenv/config";
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

async function main() {
  const dataDir = path.resolve(process.env.DATA_DIR || 'data');
  const source = path.join(dataDir, 'dockline.db');
  if (!fs.existsSync(source)) {
    console.error(`No database at ${source}`);
    process.exit(1);
  }
  const dir = path.join(dataDir, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
  const target = path.join(dir, `dockline-${stamp}.db`);

  const db = new Database(source, { readonly: true });
  await db.backup(target);
  db.close();

  // Prove the copy opens and passes SQLite's own integrity check.
  const check = new Database(target, { readonly: true });
  const result = check.pragma('integrity_check', { simple: true });
  check.close();
  if (result !== 'ok') {
    console.error(`Backup written but failed its integrity check: ${result}`);
    process.exit(1);
  }

  const old = fs.readdirSync(dir).filter((f) => /^dockline-.*\.db$/.test(f)).sort().slice(0, -14);
  for (const f of old) fs.rmSync(path.join(dir, f));
  console.log(`Backup OK: ${target}${old.length ? ` (removed ${old.length} old)` : ''}`);
}

main();
