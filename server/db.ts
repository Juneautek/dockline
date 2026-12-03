import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export type DB = Database.Database;

// Append-only list of schema versions. Each entry runs once, in order, inside a transaction; the
// database remembers how many have run (PRAGMA user_version). Never edit an entry that has shipped:
// add a new one instead.
export const MIGRATIONS: string[] = [
  `
  CREATE TABLE users (
    id             TEXT PRIMARY KEY,
    email          TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash  TEXT NOT NULL,
    name           TEXT NOT NULL,
    role           TEXT NOT NULL DEFAULT 'crew' CHECK (role IN ('crew','captain','vendor','admin')),
    captain_status TEXT CHECK (captain_status IS NULL OR captain_status IN ('pending','verified','rejected')),
    boat_name      TEXT,
    experience     TEXT,
    certifications TEXT,
    phone          TEXT,
    hide_phone     INTEGER NOT NULL DEFAULT 0,
    bio            TEXT,
    avatar_url     TEXT,
    created_at     TEXT NOT NULL,
    updated_at     TEXT NOT NULL,
    verified_at    TEXT,
    verified_by    TEXT
  );

  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  CREATE INDEX idx_sessions_user ON sessions(user_id);

  CREATE TABLE uploads (
    id            TEXT PRIMARY KEY,
    owner_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind          TEXT NOT NULL CHECK (kind IN ('avatar','image','resume')),
    content_type  TEXT NOT NULL,
    size          INTEGER NOT NULL,
    original_name TEXT,
    created_at    TEXT NOT NULL
  );

  CREATE TABLE jobs (
    id                 TEXT PRIMARY KEY,
    author_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title              TEXT NOT NULL,
    boat_name          TEXT NOT NULL,
    harbor_id          TEXT NOT NULL,
    pay                TEXT NOT NULL,
    description        TEXT NOT NULL,
    image_url          TEXT,
    hide_captain_phone INTEGER NOT NULL DEFAULT 0,
    posted_at          TEXT NOT NULL
  );
  CREATE INDEX idx_jobs_posted ON jobs(posted_at DESC);

  -- The captain's number is kept apart from the public job row, and only served through an
  -- endpoint that checks who is asking.
  CREATE TABLE job_contacts (
    job_id TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,
    phone  TEXT NOT NULL
  );

  CREATE TABLE crew_profiles (
    id                TEXT PRIMARY KEY,
    author_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name              TEXT NOT NULL,
    experience        TEXT NOT NULL DEFAULT '',
    location          TEXT NOT NULL DEFAULT '',
    skills            TEXT NOT NULL DEFAULT '[]',
    certifications    TEXT NOT NULL DEFAULT '[]',
    roles             TEXT NOT NULL DEFAULT '[]',
    personal_gear     TEXT NOT NULL DEFAULT '',
    available_date    TEXT NOT NULL DEFAULT '',
    references_text   TEXT NOT NULL DEFAULT '',
    preferred_methods TEXT NOT NULL DEFAULT '[]',
    bio               TEXT NOT NULL DEFAULT '',
    avatar_url        TEXT,
    posted_at         TEXT NOT NULL
  );
  CREATE INDEX idx_crew_posted ON crew_profiles(posted_at DESC);

  CREATE TABLE crew_resumes (
    crew_id   TEXT PRIMARY KEY REFERENCES crew_profiles(id) ON DELETE CASCADE,
    upload_id TEXT NOT NULL REFERENCES uploads(id),
    file_name TEXT
  );

  CREATE TABLE messages (
    id         TEXT PRIMARY KEY,
    from_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type       TEXT NOT NULL CHECK (type IN ('job_application','recruit_offer')),
    from_name  TEXT NOT NULL,
    from_email TEXT,
    to_name    TEXT,
    job_id     TEXT,
    job_title  TEXT,
    boat_name  TEXT,
    position   TEXT,
    experience TEXT,
    message    TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    is_read    INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX idx_messages_to ON messages(to_id, created_at DESC);
  CREATE INDEX idx_messages_from ON messages(from_id, type, created_at DESC);
  CREATE UNIQUE INDEX uq_one_application ON messages(from_id, job_id) WHERE type = 'job_application' AND job_id IS NOT NULL;

  CREATE TABLE saved_jobs (
    user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id    TEXT NOT NULL,
    title     TEXT NOT NULL,
    boat_name TEXT,
    pay       TEXT,
    saved_at  TEXT NOT NULL,
    PRIMARY KEY (user_id, job_id)
  );

  CREATE TABLE posts (
    id              TEXT PRIMARY KEY,
    author_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_name     TEXT NOT NULL,
    author_role     TEXT NOT NULL,
    author_avatar   TEXT,
    content         TEXT NOT NULL DEFAULT '',
    tags            TEXT NOT NULL DEFAULT '[]',
    vhf_channel     TEXT,
    image_url       TEXT,
    link_url        TEXT,
    is_price_report INTEGER NOT NULL DEFAULT 0,
    price_data      TEXT,
    quote_post      TEXT,
    status          TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending','approved','rejected')),
    is_repost       INTEGER NOT NULL DEFAULT 0,
    repost_of       TEXT,
    reposted_from   TEXT,
    reposted_by     TEXT,
    created_at      TEXT NOT NULL
  );
  CREATE INDEX idx_posts_feed ON posts(status, created_at DESC);
  CREATE UNIQUE INDEX uq_one_repost ON posts(author_id, repost_of) WHERE is_repost = 1;

  CREATE TABLE post_likes (
    post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, user_id)
  );

  CREATE TABLE post_replies (
    id            TEXT PRIMARY KEY,
    post_id       TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    author_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_name   TEXT NOT NULL,
    author_role   TEXT NOT NULL,
    author_avatar TEXT,
    content       TEXT NOT NULL,
    created_at    TEXT NOT NULL
  );
  CREATE INDEX idx_replies_post ON post_replies(post_id, created_at);
  `,
  // 2: messages to the site owner, and reports of posts. Read by admins in the Hub.
  `
  CREATE TABLE contact_messages (
    id         TEXT PRIMARY KEY,
    user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    topic      TEXT NOT NULL CHECK (topic IN ('general','bug','account','report')),
    reference  TEXT,
    message    TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','handled')),
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_contact_status ON contact_messages(status, created_at DESC);
  `,
  // 3: confirmed email addresses, and one-time links for confirming them and resetting passwords.
  // Everyone who signed up before this existed counts as confirmed.
  `
  ALTER TABLE users ADD COLUMN email_verified_at TEXT;
  UPDATE users SET email_verified_at = created_at;
  CREATE TABLE email_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL CHECK (kind IN ('verify','reset')),
    email      TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  CREATE INDEX idx_email_tokens_user ON email_tokens(user_id, kind);
  `,
  // 4: links for changing the email address. SQLite can't alter a CHECK, so the table is rebuilt
  // (links are short-lived, but anything still waiting is kept).
  `
  CREATE TABLE email_tokens_new (
    token_hash TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind       TEXT NOT NULL CHECK (kind IN ('verify','reset','email_change')),
    email      TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  INSERT INTO email_tokens_new SELECT token_hash, user_id, kind, email, created_at, expires_at FROM email_tokens;
  DROP TABLE email_tokens;
  ALTER TABLE email_tokens_new RENAME TO email_tokens;
  CREATE INDEX idx_email_tokens_user ON email_tokens(user_id, kind);
  `,
  // 5: the life of a job and of an application.
  //   jobs: what a deckhand needs to decide (role, fishery, gear, start, trip length, openings), whether it is still
  //         open, and when it lapses. Existing jobs get 60 days from the day they were posted.
  //   messages: where an application or offer stands, and a reply thread under each one.
  //   users: whether to send email about new applications, replies and decisions.
  `
  ALTER TABLE jobs ADD COLUMN position TEXT;
  ALTER TABLE jobs ADD COLUMN fishery TEXT;
  ALTER TABLE jobs ADD COLUMN gear TEXT;
  ALTER TABLE jobs ADD COLUMN season_start TEXT;
  ALTER TABLE jobs ADD COLUMN trip_length TEXT;
  ALTER TABLE jobs ADD COLUMN openings INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE jobs ADD COLUMN status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','filled','closed'));
  ALTER TABLE jobs ADD COLUMN expires_at TEXT;
  ALTER TABLE jobs ADD COLUMN updated_at TEXT;
  UPDATE jobs SET expires_at = strftime('%Y-%m-%dT%H:%M:%fZ', posted_at, '+60 days'), updated_at = posted_at;

  ALTER TABLE messages ADD COLUMN status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','shortlisted','declined','hired','accepted'));
  ALTER TABLE messages ADD COLUMN status_at TEXT;

  CREATE TABLE message_replies (
    id         TEXT PRIMARY KEY,
    message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    from_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    from_name  TEXT NOT NULL,
    body       TEXT NOT NULL,
    created_at TEXT NOT NULL,
    is_read    INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX idx_replies_message ON message_replies(message_id, created_at);
  CREATE INDEX idx_replies_to ON message_replies(to_id, is_read);

  ALTER TABLE users ADD COLUMN notify_email INTEGER NOT NULL DEFAULT 1;
  `,
  // 6: accounts and moderation.
  //   users: a suspended account can't sign in and its listings and posts are hidden from the public (nothing is deleted).
  //   admin_log: who did what to whom. The admin and the target are kept as plain text so the entry outlives either account.
  `
  ALTER TABLE users ADD COLUMN suspended_at TEXT;
  ALTER TABLE users ADD COLUMN suspended_reason TEXT;

  CREATE TABLE admin_log (
    id           TEXT PRIMARY KEY,
    admin_id     TEXT,
    admin_name   TEXT NOT NULL,
    action       TEXT NOT NULL,
    target_id    TEXT,
    target_label TEXT,
    detail       TEXT,
    created_at   TEXT NOT NULL
  );
  CREATE INDEX idx_admin_log_created ON admin_log(created_at DESC);
  `,
  // 7: crew profiles you can keep up to date.
  //   crew_profiles: whether the person will travel for work, whether the profile is listed at all (so a deckhand who has
  //                  found a boat can step out of the list without deleting it), and when it was last changed.
  //   saved_crew: a captain's shortlist, with a private note on each person.
  `
  ALTER TABLE crew_profiles ADD COLUMN willing_to_travel INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE crew_profiles ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE crew_profiles ADD COLUMN updated_at TEXT;
  UPDATE crew_profiles SET updated_at = posted_at;

  CREATE TABLE saved_crew (
    user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    crew_id  TEXT NOT NULL REFERENCES crew_profiles(id) ON DELETE CASCADE,
    note     TEXT NOT NULL DEFAULT '',
    saved_at TEXT NOT NULL,
    PRIMARY KEY (user_id, crew_id)
  );
  CREATE INDEX idx_saved_crew_user ON saved_crew(user_id, saved_at DESC);
  `,
  // 8: what kind of boat each AIS transmitter is, learned from the live feed (see server/ais.ts). AIS position
  //    messages do not carry the boat type, so without this a fishing vessel would stay unidentified after a restart.
  `
  CREATE TABLE ais_vessel_types (
    mmsi      TEXT PRIMARY KEY,
    name      TEXT NOT NULL DEFAULT '',
    ship_type INTEGER NOT NULL,
    seen_at   TEXT NOT NULL
  );
  `,
  // 9: Loop posts a person has bookmarked, kept on the account so they follow the person to another device.
  `
  CREATE TABLE saved_posts (
    user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id  TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    saved_at TEXT NOT NULL,
    PRIMARY KEY (user_id, post_id)
  );
  CREATE INDEX idx_saved_posts_user ON saved_posts(user_id, saved_at DESC);
  `,
  // 10: reviews, tied to real hires.
  //   engagements: a captain and a deckhand who were matched, written when an application is marked "hired" or an offer
  //                "accepted" (and removed again if that decision is changed before anyone reviewed). It is kept apart from the
  //                message, so deleting the conversation does not erase the fact that the two worked together.
  //   reviews:     one review per person per engagement, each way. Only the two people can write them, a week after the match.
  `
  CREATE TABLE engagements (
    id         TEXT PRIMARY KEY,
    crew_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    captain_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    context    TEXT NOT NULL DEFAULT '',
    started_at TEXT NOT NULL
  );
  CREATE INDEX idx_engagements_crew ON engagements(crew_id);
  CREATE INDEX idx_engagements_captain ON engagements(captain_id);

  INSERT OR IGNORE INTO engagements (id, crew_id, captain_id, context, started_at)
  SELECT m.id,
         CASE m.type WHEN 'job_application' THEN m.from_id ELSE m.to_id END,
         CASE m.type WHEN 'job_application' THEN m.to_id ELSE m.from_id END,
         TRIM(COALESCE(m.job_title, m.position, 'Crew position') || CASE WHEN m.boat_name IS NOT NULL AND m.boat_name != '' THEN ' on F/V ' || m.boat_name ELSE '' END),
         COALESCE(m.status_at, m.created_at)
  FROM messages m WHERE m.status IN ('hired', 'accepted');

  CREATE TABLE reviews (
    id            TEXT PRIMARY KEY,
    engagement_id TEXT NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
    reviewer_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewee_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewer_role TEXT NOT NULL CHECK (reviewer_role IN ('captain','crew')),
    rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    body          TEXT NOT NULL DEFAULT '',
    response      TEXT,
    response_at   TEXT,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL,
    UNIQUE (engagement_id, reviewer_id)
  );
  CREATE INDEX idx_reviews_reviewee ON reviews(reviewee_id, created_at DESC);
  CREATE INDEX idx_reviews_reviewer ON reviews(reviewer_id, created_at DESC);
  `,
  // 11: reminders.
  //   license_items:   licences, permits and certificates a person wants to be reminded about. The dates are the person's own.
  //   fishery_watches: fisheries from the Regulations page a person wants to hear about when the season opens.
  //   reminder_log:    which reminders were already emailed, so a reminder is never sent twice.
  //   users.notify_reminders: a separate switch from the activity emails.
  `
  CREATE TABLE license_items (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    state      TEXT NOT NULL DEFAULT '',
    expires_on TEXT NOT NULL,
    note       TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_license_items_user ON license_items(user_id, expires_on);

  CREATE TABLE fishery_watches (
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    state      TEXT NOT NULL,
    species    TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, state, species)
  );

  CREATE TABLE reminder_log (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    key     TEXT NOT NULL,
    sent_at TEXT NOT NULL,
    PRIMARY KEY (user_id, key)
  );

  ALTER TABLE users ADD COLUMN notify_reminders INTEGER NOT NULL DEFAULT 1;
  `,
  // Migration 12: job alerts.
  //   job_alerts: a saved search on the Jobs page. A new job that matches every filled-in field is emailed to the owner
  //   (unless email is off for that alert), and the Jobs page counts matches posted since seen_at.
  `
  CREATE TABLE job_alerts (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    keyword    TEXT NOT NULL DEFAULT '',
    harbor_id  TEXT NOT NULL DEFAULT '',
    position   TEXT NOT NULL DEFAULT '',
    gear       TEXT NOT NULL DEFAULT '',
    email      INTEGER NOT NULL DEFAULT 1,
    seen_at    TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_job_alerts_user ON job_alerts(user_id, created_at);
  `,
  // Migration 13: crew alerts, the captain's side of job alerts. A saved search over crew profiles; a new profile that
  // matches every filled-in field is emailed to the captain (unless email is off for that alert).
  `
  CREATE TABLE crew_alerts (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    keyword    TEXT NOT NULL DEFAULT '',
    harbor_id  TEXT NOT NULL DEFAULT '',
    role       TEXT NOT NULL DEFAULT '',
    travel     INTEGER NOT NULL DEFAULT 0,
    email      INTEGER NOT NULL DEFAULT 1,
    seen_at    TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_crew_alerts_user ON crew_alerts(user_id, created_at);
  `,
  // Migration 14: harbor services reported by the community.
  //   harbor_facility_entries:       a service someone says a harbor has ("Diesel at the city dock"). It shows to everyone only
  //                                  after an admin approves it. The author is set to NULL if their account is deleted, so an
  //                                  approved note outlives the person without carrying their name.
  //   harbor_facility_confirmations: "I saw this is still there", for a built-in listing (key s:kind:text) or a community
  //                                  entry (key c:id), with the date. One row per person per item; confirming again moves the date.
  `
  CREATE TABLE harbor_facility_entries (
    id          TEXT PRIMARY KEY,
    harbor_id   TEXT NOT NULL,
    kind        TEXT NOT NULL,
    detail      TEXT NOT NULL,
    user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
    status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    created_at  TEXT NOT NULL,
    reviewed_at TEXT
  );
  CREATE INDEX idx_facility_entries_harbor ON harbor_facility_entries(harbor_id, status);

  CREATE TABLE harbor_facility_confirmations (
    user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    harbor_id    TEXT NOT NULL,
    key          TEXT NOT NULL,
    confirmed_at TEXT NOT NULL,
    PRIMARY KEY (user_id, harbor_id, key)
  );
  CREATE INDEX idx_facility_confirmations_harbor ON harbor_facility_confirmations(harbor_id, key);
  `,
  // Migration 15: the name of the place a harbor note is about ("Petro Marine"), so its Google Maps link can go to that place.
  `
  ALTER TABLE harbor_facility_entries ADD COLUMN place TEXT;
  `,
];

export function openDb(file: string): DB {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  migrate(db);
  return db;
}

function migrate(db: DB) {
  const applied = db.pragma('user_version', { simple: true }) as number;
  for (let i = applied; i < MIGRATIONS.length; i++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[i]);
      db.pragma(`user_version = ${i + 1}`);
    })();
  }
}

export const nowIso = () => new Date().toISOString();
