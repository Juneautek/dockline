# Deploying Dockline

Dockline is one Node process plus one data folder. There is nothing else to set up: no database server, no
cloud account, no API keys.

## What you need

- A Linux server or VPS (1 vCPU and 1 GB of memory is plenty to start).
- A domain name pointing at it, for HTTPS.
- Node.js 22 or newer **or** Docker.

## Option A: Docker

> The Dockerfile has not been run in the environment this was built in (no Docker there), so do a first
> run and check `docker compose logs` before relying on it.

```bash
git clone <your repo> dockline && cd dockline
docker compose up -d --build
docker compose exec dockline npm run admin -- you@example.com "Your Name"
```

The data lives in the `dockline-data` volume (mounted at `/data`). The compose file publishes the app only on
`127.0.0.1:3000`, so put a reverse proxy in front (below).

## Option B: plain Node

A step-by-step for one Ubuntu server (users, firewall, systemd, Caddy, backups) is in [docs/GO-LIVE-VPS.md](docs/GO-LIVE-VPS.md).

```bash
npm ci
npm run build
PORT=3000 TRUST_PROXY=1 DATA_DIR=/var/lib/dockline npm start
npm run admin -- you@example.com "Your Name"
```

Run it under a process manager (systemd, pm2) so it restarts on boot and on failure. A minimal systemd unit:

```ini
[Service]
WorkingDirectory=/opt/dockline
Environment=PORT=3000 TRUST_PROXY=1 DATA_DIR=/var/lib/dockline
ExecStart=/usr/bin/npm start
Restart=always
User=dockline
```

## HTTPS with a reverse proxy

Caddy gets and renews certificates automatically. A whole `Caddyfile`:

```
dockline.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

With nginx, allow uploads up to 10 MB (resumes) with `client_max_body_size 11m;` and forward
`X-Forwarded-For` and `X-Forwarded-Proto`.

**Set `TRUST_PROXY=1`** whenever a proxy is in front. Without it every visitor looks like the proxy's own
address, so the sign-in rate limit becomes one shared limit for everyone, and cookies won't be marked Secure.

## Settings

| Variable | Meaning |
| --- | --- |
| `PORT` | Port to listen on (default 3000) |
| `DATA_DIR` | Where the database and uploads live (default `./data`; `/data` in Docker) |
| `TRUST_PROXY` | `1` when exactly one reverse proxy is in front |
| `APP_URL` | The public address, e.g. `https://dockline.example.com`. Every link in an email starts with it, and so do the sitemap and the share image |
| `OPERATOR_NAME`, `OPERATOR_EMAIL` | Who runs this copy: your name or your business, and an address that reaches you. The Terms and Privacy pages show them. Until both are set those pages say nobody has named themselves, and the server warns at start |
| `OPERATOR_LOCATION` | Optional. Where you are based (city, state or country), shown next to your name |
| `AISSTREAM_API_KEY` | Optional. A free key from aisstream.io turns on live fishing-vessel positions in the Docks Map's Vessel traffic view. Leave empty and that view links to MarineTraffic instead |
| `AIS_REGIONS` | Optional. Comma list of `alaska`, `aleutians`, `west`, `hawaii`, `gulf`, `east`. Empty listens to all of them. Narrow it to use less of AISStream's bandwidth |
| `SMTP_URL` | Your mail service as one address, e.g. `smtps://user:pass@smtp.example.com:465` (or use the next four) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | The same thing in pieces. Port 465 uses TLS; others start with STARTTLS |
| `MAIL_FROM` | The sender, e.g. `Dockline <no-reply@dockline.example.com>` |

## Email (confirmation and password reset)

Dockline emails a link to confirm an address when someone signs up, and a link to choose a new password when
someone forgets theirs. Any ordinary SMTP service works (Postmark, Mailgun, SES, Brevo, Resend's SMTP, your
host's mail server). Set `APP_URL`, `MAIL_FROM` and either `SMTP_URL` or `SMTP_HOST` + `SMTP_USER` + `SMTP_PASS`,
restart, and it is on. Then:

- New accounts must confirm their address before they can post, apply, message or reply. Browsing, liking and
  saving stay open. Admins are exempt. Everyone who signed up before this was added counts as confirmed.
- "Forgot it?" on the sign-in page emails a one-hour, one-use link. Using it signs the account out everywhere.
- Signed-in people can change their email from Edit Profile. It needs their password, and the new address has to confirm (one-hour link) before it takes over. The old address is told both when it is requested and when it changes.
- In the sender's DNS, set up SPF and DKIM (your mail service walks you through it) or these emails will land in spam.

Without these settings in production, the site says plainly that email isn't set up: the forgot-password page
points people to the Contact form, nothing is enforced, and an admin can still reset a password with
`npm run admin`. In development (no mail server), emails are printed in the terminal instead so you can open the links.

## First admin and approving captains

`npm run admin -- you@example.com "Your Name"` creates the admin (or promotes and resets the password of an
existing account). Sign in with it, open **User Hub > Admin Panel**, and approve or reject captain applications
there. There is no way to become an admin from the website.

The same panel has a **People** section: search by name or email, then **Manage** someone to see what they have
posted and to suspend them, take their captain status away, remove a listing or post, or delete the account (you
type their email to confirm). A suspended person is signed out immediately, cannot sign in, and their listings and
posts are hidden until you lift the suspension; they get an email with your reason (when mail is set up). Everything
you do there is recorded under **Show admin activity log**. Admins themselves can only be changed with `npm run admin`.

## Running your own copy

Dockline is open source (MIT), and you are free to run it for your own community. If other people sign up on
your server, **you** are the operator, and that comes with a few jobs:

- **Terms and Privacy.** Set `OPERATOR_NAME` and `OPERATOR_EMAIL` (and optionally `OPERATOR_LOCATION`); the pages then
  name you and how to reach you, and drop the "not reviewed by a lawyer" notice. The wording itself
  (`src/pages/Terms.tsx`, `src/pages/Privacy.tsx`) is a plain-language starting point that describes what this software
  does by default. Setting your name means you stand behind it, so read it, adjust it for how long you keep backups and
  what the law where you live requires, and have a lawyer look at it.
- **A way to reach you.** The Contact page and the admin inbox are your support channel. Check the inbox, and tell
  people how to reach you if the site is down.
- **Email.** Set `APP_URL`, `MAIL_FROM` and an SMTP server so that sign-up confirmation and password reset work. The same
  settings send licence-expiry and season reminders. The server checks for due reminders when it starts and every six hours,
  and emails each one once, so the process has to stay running (a host that sleeps will miss them). Without email set up,
  reminders still appear in the Hub under Reminders. After setting the SMTP values, check them with
  `npm run test:email -- you@example.com`: it connects, signs in, sends a real message, and says what is wrong if it cannot.
  Job alerts use the same settings: when a captain posts a job, each person whose saved search on the Jobs page matches it is
  emailed once (unless they turned that alert, or all activity emails, off). Without SMTP the Jobs page still counts new matches.
  Approved captains get the same for crew profiles (crew alerts on the Crew page).
- **Outside services.** Maps, tides, weather and fonts load from other companies, each with its own terms. Read
  [THIRD_PARTY.md](THIRD_PARTY.md) and decide whether your use (especially a commercial one) is allowed.
- **Fishing information.** The built-in regulations and harbor histories are unverified. Either check what matters
  to your fishery or say clearly on your site that it is for reference only.
- **Moderation.** You decide who is approved as a captain and what gets removed. The admin panel's People
  section and activity log are there for that. People can also add harbor services on the Map; each note waits in the
  Hub's admin tab under "Harbor service notes" until you approve or reject it.


## People deleting their accounts

Anyone can download their data or delete their account from **Edit Profile** (it asks for their password again).
Deleting removes their rows, uploaded files and anything that carried a copy of their words; the Privacy page lists what
other people lose (their copy of applications they exchanged, reposts and quotes). **Backups are not rewritten**: a deleted
person still exists in older files made by `npm run backup`, so decide how long you keep those and say so on the
Privacy page if it matters to you.

## Backups

Everything is in the data folder. Two things to back up:

1. **The database.** `npm run backup` writes a verified copy to `data/backups/` without stopping the app.
   Schedule it, then copy that folder off the server:

   ```cron
   15 3 * * *  cd /opt/dockline && DATA_DIR=/var/lib/dockline npm run backup
   ```

2. **Uploads** (`data/uploads/`). Files are never edited after they're written, so a plain `rsync` or a
   disk snapshot is enough.

**Restore:** stop the app, copy a backup over `data/dockline.db` (delete `dockline.db-wal` and `dockline.db-shm`
if present), restore `uploads/`, start the app. Test a restore once before you need one.

## Updating

```bash
git pull && npm ci && npm run build && <restart the app>
```

Database changes ship as migrations that run automatically at start-up, once each.

## Moving from the Firebase version

The earlier Firebase version is not part of this repository. Its live
database held only test data, so nothing was migrated. If you have real data in Firestore you want to keep,
export it first; a one-off import script can be written against the new schema in `server/db.ts`.

## Smoke test after deploying

Use a throwaway account and your admin account.

1. Sign up, then sign out and sign in again. If email is set up, confirm you got the confirmation email and the link works.
2. Apply as a captain (Hub or `/register-captain`). Confirm "Awaiting approval", then approve it as admin.
3. As the captain, post a job with a phone number and a photo. Signed out, confirm the job shows no number.
4. As another account, show the number, apply, and confirm the captain gets the notification. As the captain, shortlist the applicant and reply; confirm the applicant sees the status and the reply. Mark the job filled and confirm it leaves the public list.
5. Post to The Loop, like, reply and repost. File a price report and check it shows signed out.
6. Post a crew profile with a PDF resume. As the approved captain, open it. As plain crew, confirm you can't.
7. As admin, open **People**, suspend the throwaway account with a reason, and confirm it is signed out, cannot sign in (the reason is shown) and its job leaves the public list. Lift the suspension.
8. From the throwaway account, download your data, then delete the account. Confirm it can't sign in and its job is gone.
9. Run `npm run backup` and confirm it reports OK.

## Known limits (worth knowing before launch)

- **Email needs a provider.** Confirmation and password-reset emails only work once you set the mail variables
  above. Until then an admin resets a password with `npm run admin -- email "Name"`.
- **One server only.** Rate limits and sessions' housekeeping run in memory, and SQLite is a single file. That
  comfortably covers a community site; scaling out across several servers would mean moving to Postgres and a
  shared rate limiter.
- **The Content-Security-Policy is a short allow-list.** In production the page is sent with a CSP (`server/seo.ts`): scripts
  only from your own site, and data requests only to NOAA tides and Open-Meteo. If you add a new outside service (a
  different weather or tile provider, say), add its host there or the browser will block it. Images may come from any
  https address because people can post a photo by link.
- **Uploads are not virus-scanned.** Files are identified by content and served with `nosniff`, but if you
  expect abuse, add scanning.
- Public reference data (regulations) was AI-generated in the original build and has not been independently
  verified. The page says so. Review it before relying on it.
