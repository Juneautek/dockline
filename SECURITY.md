# Security

Dockline holds people's names, email addresses, phone numbers and resumes, so security problems matter.

## Reporting a vulnerability

Please **don't open a public issue** for a security problem. Use GitHub's private reporting instead: open the
repository's **Security** tab and choose **Report a vulnerability**. Include what you found, how to reproduce it,
and what you think the impact is.

You'll get a reply as soon as a maintainer can, usually within a week. This is a volunteer project, so there
is no bug bounty.

## What counts

For example: reading someone's phone number or resume without permission, acting as another user, getting
admin access, running code through an upload, or getting around the sign-in and rate limits.

## Running your own copy

If you host Dockline, you are responsible for that server. Keep Node and the dependencies up to date
(`npm audit`), use HTTPS, set `TRUST_PROXY=1` behind a reverse proxy, and back up `data/`.
[DEPLOY.md](DEPLOY.md) covers this.

## Supported versions

Only the latest commit on the default branch gets fixes.
