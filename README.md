# Dockline

A free, open-source network for commercial fishermen and deckhands: a harbor map, crew and job boards, a community
feed ("The Loop") with dock price reports and tides, and a state-by-state regulations reference.

Anyone can run their own copy, for a harbor, a co-op or a whole region. It is released under the
[MIT License](LICENSE). See [Contributing](CONTRIBUTING.md) if you'd like to help.

**Stack:** React 19, React Router 7, Tailwind 4, Leaflet, Framer Motion and Vite 6 on the front end.
One Express server (`server.ts`) serves the app and its API, and stores everything in a SQLite
database plus a folder of uploaded files. No third-party backend, and no API keys needed to run.

## Run locally

Needs Node.js 22 or newer (developed on 24).

```bash
npm install
npm run dev          # http://localhost:3000
```

The first run creates `./data/` (the database and uploads). Create yourself an admin account to approve
captains:

```bash
npm run admin -- you@example.com "Your Name"      # asks for a password
```

Then sign up normally on the site as a second account to try the crew and captain sides.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm start` | Serve the built app in production mode (run `npm run build` first) |
| `npm run lint` | Type check (`tsc --noEmit`) |
| `npm test` | 83 tests: the API (accounts, approvals, privacy, messages, posts, uploads), feed parsing, link safety |
| `npm run admin -- email "Name"` | Create an admin, or promote an existing account and reset its password |
| `npm run check:data` | Checks that every agency link in the data still answers (needs internet) |
| `npm run backup` | Safe copy of the database to `data/backups/` (keeps the newest 14) |

## How it works

- **Accounts:** email and password. Passwords are hashed with scrypt. Sessions are random tokens in an
  HttpOnly cookie, stored hashed on the server. State-changing requests also carry a header other sites
  cannot send, so another website can't act on a signed-in visitor's behalf. With a mail server set up
  (see DEPLOY.md), new accounts confirm their address and anyone can reset a forgotten password by email.
- **Roles:** everyone starts as **crew**. Applying as a captain makes an application a site admin approves
  (Hub > Admin Panel). Only approved captains can post jobs or send recruit offers. Jobs carry the details a deckhand decides on (position, fishery, gear, start date, trip length, openings),
  can be edited, marked filled or closed, and lapse after 60 days unless renewed. Captains shortlist, hire or
  decline each application, and both sides can reply under it; people are emailed about each step (they can turn
  that off in Edit Profile). The admin panel also holds
  messages sent through the Contact page and posts members have reported, and a People section to search
  members, suspend them (signed out at once, content hidden, reversible), take captain status away, remove their
  listings and posts, or delete an account. Every admin action is logged. Admins are created only
  with `npm run admin`, never through the website, and cannot be suspended or deleted from it.
- **Your data:** Edit Profile has *Download my data* (one JSON file) and *Delete my account* (password and the
  word DELETE; removes everything the person owns, see the Privacy page for what other people lose).
- **Private by design:** a captain's phone number and a crew member's resume are not part of the public job
  or profile. The server hands them out only to the people allowed to see them (see `server/routes/content.ts`).
- **Files:** photos and resumes are stored under `data/uploads` with random names. The server decides what
  a file is from its contents, refuses SVG and programs, and serves resumes only through an authorised route.
- **News and tides:** the news cards come from public feeds fetched and cached by the server; tides come
  from NOAA's published predictions; weather from Open-Meteo. All free and keyless.

## Layout

```
server.ts             Starts the app: database, API, then the page (Vite in dev, dist/ in production)
server/               The backend
  db.ts               SQLite schema and migrations
  auth.ts             Passwords, sessions, CSRF protection, account routes (sign-in, confirm email, reset password)
  mail.ts             Sends email by SMTP, or prints it in development
  emailTokens.ts      One-time confirmation and reset links
  http.ts             Errors, input validation, rate limiting
  uploads.ts          Uploaded files
  shape.ts            Database rows -> JSON
  feeds.ts            Cached news feeds (allowlisted sources only)
  routes/             content (jobs, crew, profile), social (messages, posts), contact (contact form, reports), admin, feeds
src/pages/            Route pages (Home, Map, Jobs, Crew, TheLoop, Regulations, Hub, Login, ...)
src/components/       Layout, Toaster, tide clock, map layers
src/lib/              api.ts (the browser's server client), hooks.ts, errors.ts, image.ts, toast.ts
src/data.ts           Harbors, built-in examples, preloaded regulations (every state's fisheries come from the sourced modules below)
src/crewLicensing.ts  Deckhand licensing by state, checked against agency pages with a date on each
src/alaskaFisheries.ts Alaska fisheries, read from ADF&G's regulation booklets and 50 CFR 679 (each cites its section)
src/washingtonFisheries.ts Washington fisheries, read from WAC Title 220 and 50 CFR 300/660 (each cites its section)
src/oregonFisheries.ts Oregon fisheries, read from OAR chapter 635 and 50 CFR 660 (each cites its rule)
src/californiaFisheries.ts California fisheries, read from 14 CCR chapter 6 and CDFW's season calendar (each cites its section)
src/hawaiiFisheries.ts Hawaii fisheries, read from HAR Title 13 and 50 CFR 665 (each cites its chapter)
src/{texas,louisiana,mississippi,alabama,florida}Fisheries.ts Gulf state fisheries, read from each state's administrative code (each cites its rule)
src/{georgia,southCarolina,northCarolina,virginia,maryland,delaware,newJersey,newYork,connecticut,rhodeIsland,massachusetts,newHampshire,maine}Fisheries.ts Atlantic state fisheries, same method
src/lockerContent.ts  The Locker: the first-timer guide, every point with its source; src/coastPilots.ts: NOAA Coast Pilot links
scripts/              create-admin.ts, backup.ts, harbor-history builder
tests/                API and unit tests
```

## Deploying

See [DEPLOY.md](DEPLOY.md): Docker or a plain Node host, HTTPS, backups, and the limits to know about.
If you are running your own copy for other people, read **Running your own copy** there first: the Terms and
Privacy pages are templates you must adapt. Set `OPERATOR_NAME` and `OPERATOR_EMAIL` so they say who runs your copy.

## Project

- [LICENSE](LICENSE): MIT. Use it, change it, host it.
- [CONTRIBUTING.md](CONTRIBUTING.md): how to set up, the house rules, and how to help even if you don't code.
- [SECURITY.md](SECURITY.md): how to report a vulnerability privately.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md): how we treat each other.
- [THIRD_PARTY.md](THIRD_PARTY.md): outside services the site contacts, the data it ships with and how far to trust it, and dependency licences.

The name "Dockline" and its logo identify this project. If you run a changed copy for the public, please give it a
name of your own so people can tell the two apart.

Dockline began as an earlier, private Firebase app. This repository is its rewrite on a single server with SQLite,
and starts its own history here.

## Fishing information is a reference only

Regulations, seasons, harbor histories and example listings that ship with the code are **not verified** and
must not be relied on for legal or safety decisions. Always check the agency's current rules and the marine
forecast. Details and how to help correct them are in [THIRD_PARTY.md](THIRD_PARTY.md).
