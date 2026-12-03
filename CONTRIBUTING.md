# Contributing to Dockline

Dockline is a free, open-source network for commercial fishermen and deckhands. Fixes, features, bug
reports and corrections to the fishing information are all welcome, from people who write code and
people who work on boats.

## Not a programmer?

The most useful thing you can do is tell us where the app is wrong or confusing: a harbor in the wrong
place, a season or rule that has changed, a screen that makes no sense on a phone at the dock. Open an
issue and say what you saw. You don't need to know how to fix it.

## Set up

Needs Node.js 22 or newer.

```bash
git clone https://github.com/Juneautek/dockline.git
cd dockline
npm install
npm run dev          # http://localhost:3000
npm run admin -- you@example.com "Your Name"   # an admin account, to approve captains
```

In development no mail server is needed: confirmation and reset emails are printed in the terminal.
Your database and uploads live in `./data/` and are never committed.

Before you open a pull request, all three of these must pass:

```bash
npm run lint     # type check
npm test         # API and unit tests
npm run build    # production build
```

The same checks run automatically on every pull request.

## How the code is arranged

[README.md](README.md) has the folder map. The short version: `server/` is an Express API over SQLite,
`src/` is the React app, `tests/` runs the real API against a throwaway database.

## House rules

- **Database changes are new migrations.** Add an entry to the end of `MIGRATIONS` in `server/db.ts`. Never
  edit one that has shipped: other people's databases have already run it. Add a test if the change moves data.
- **Authorization belongs on the server.** The browser is never trusted: check who is asking in the route,
  and add a test that the wrong person is refused.
- **Private things stay private.** Phone numbers, resumes and email addresses are served only to the people
  allowed to see them. Don't put them in list responses.
- **No made-up data.** The app shows real information or says it has none. Don't add invented prices, ratings,
  headlines, people or organizations. Built-in examples must be flagged as examples.
- **Fishing information must be sourced.** A regulation, season, tide or species fact needs a source an
  operator can check (an agency page or notice). Say where it came from in the pull request. Don't write fees,
  fines, quotas or dates for one particular year into the data: they go stale. Link to the agency page instead.
  If the agency's page doesn't make the answer clear, say so in the entry rather than guessing.
- **Fishery entries with a `source` are checked entries.** Alaska's are in `src/alaskaFisheries.ts`. To check another state:
  download its agency's current regulation booklets, read the season, gear and limit sections, and write only what they say,
  with the section number and the date you checked. The booklets are PDFs; any PDF-to-text tool works.
- **Crew licensing entries** live in `src/crewLicensing.ts`. When you check one, update its `checkedOn` date.
  `npm run check:data` lists agency links that have died.
- **Keep it small.** Think twice before adding a dependency. Prefer what the platform already gives you.
- **Plain words.** Messages shown to people should read like a person wrote them, and make sense on a small
  screen with a weak signal.
- **Accessible.** Buttons are buttons, inputs have labels, and nothing depends on colour alone.

## Pull requests

- Keep each one focused on a single change, and say what and why.
- Add or update tests for behaviour you change.
- For anything visible, say how you checked it (a screenshot on a phone-width screen helps).
- Be patient: this is a volunteer project.

By contributing you agree that your work is released under the [MIT License](LICENSE).

## Reporting security problems

Please don't open a public issue. See [SECURITY.md](SECURITY.md).

## Conduct

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
