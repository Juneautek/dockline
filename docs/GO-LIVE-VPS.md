# Going live on a small VPS

A step-by-step for one Ubuntu 24.04 server running Dockline as plain Node behind Caddy (automatic HTTPS). It matches
[DEPLOY.md](../DEPLOY.md), which explains each setting. Replace `dockline.example.com` and `you@example.com` throughout.

Nothing here puts a secret in a file you share or commit. The `.env` on the server is the only place keys and mail
passwords live.

## 0. Before you start

- A VPS with 1 vCPU, 1 GB of memory and 20 GB of disk (any provider), running Ubuntu 24.04, with SSH access.
- A domain you control. Add an **A record** (and an AAAA record if the server has IPv6) for `dockline.example.com`
  pointing at the server's IP. Wait until `dig +short dockline.example.com` shows that IP; Caddy cannot get a
  certificate before then.
- An SMTP service for email (Postmark, Mailgun, SES, Brevo, or your host's mail server). Without it the site runs, but
  there are no confirmation emails, password resets, reminders or alerts.
- Decide who the operator is (you or a business) and a contact address. They go in `.env` (step 3) and show on the Terms and Privacy pages.

## 1. Prepare the server

Log in as root (or a sudo user) and run:

```bash
apt update && apt -y upgrade
apt -y install ufw rsync curl ca-certificates gnupg
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable

# Node 24 (Dockline needs 22 or newer)
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt -y install nodejs build-essential python3   # build tools in case better-sqlite3 has no prebuilt binary
node -v

# A user that owns the app and the data, with no login of its own
adduser --system --group --home /opt/dockline dockline
mkdir -p /var/lib/dockline && chown dockline:dockline /var/lib/dockline && chmod 700 /var/lib/dockline
```

Only ports 22, 80 and 443 are open. The app listens on port 3000, which the firewall keeps closed to the outside: visitors reach it only through Caddy.

## 2. Put the code on the server

The working copy is on your Mac and is not a git repository, so send it from there (run this **on the Mac**, in the
project folder; it skips the heavy and private parts):

```bash
rsync -az --delete \
  --exclude node_modules --exclude data --exclude dist --exclude '.env*' --exclude .git \
  ./ root@SERVER_IP:/opt/dockline/
```

Then on the server:

```bash
chown -R dockline:dockline /opt/dockline
cd /opt/dockline
sudo -u dockline npm ci
sudo -u dockline npm run build
```

(If you later push this to GitHub, `git clone` and `git pull` replace the rsync step.)

## 3. Settings

Create `/opt/dockline/.env` (the app reads it from its own folder). Set it up with an editor on the server so the values
never pass through chat or a shell history:

```bash
sudo -u dockline nano /opt/dockline/.env
chmod 600 /opt/dockline/.env
```

```ini
PORT=3000
TRUST_PROXY=1
DATA_DIR=/var/lib/dockline
APP_URL=https://dockline.example.com

# Who runs this site (shown on the Terms and Privacy pages)
OPERATOR_NAME=Your Name or Business
OPERATOR_EMAIL=you@example.com
OPERATOR_LOCATION=Kodiak, Alaska

# Optional: live fishing-vessel positions on the Map (free key from aisstream.io). Leave empty to link to MarineTraffic.
AISSTREAM_API_KEY=

# Email (any SMTP service)
SMTP_HOST=smtp.your-mail-service.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=Dockline <no-reply@dockline.example.com>
```

`TRUST_PROXY=1` is required: without it every visitor looks like the proxy and the sign-in rate limit becomes one
shared limit. In your mail service's DNS settings, add the SPF and DKIM records it gives you, or mail will land in spam.

## 4. Run it as a service

`/etc/systemd/system/dockline.service`:

```ini
[Unit]
Description=Dockline
After=network.target

[Service]
User=dockline
Group=dockline
WorkingDirectory=/opt/dockline
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=3
# The app only needs its own folder and the data folder
ProtectSystem=full
ReadWritePaths=/var/lib/dockline
PrivateTmp=true
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable --now dockline
journalctl -u dockline -n 30 --no-pager      # should end with: Server running on http://localhost:3000
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000/api/harbors/kodiak-ak/facilities   # 200
```

## 5. HTTPS with Caddy

```bash
apt -y install debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list
apt update && apt -y install caddy
```

`/etc/caddy/Caddyfile` (the whole file):

```
dockline.example.com {
    request_body {
        max_size 11MB
    }
    reverse_proxy 127.0.0.1:3000
}
```

```bash
systemctl reload caddy
curl -sI https://dockline.example.com | head -5
```

Caddy gets and renews the certificate on its own. Uploads (resumes) are capped at 10 MB by the app; 11 MB at the proxy
leaves room for the form.

## 6. First admin

```bash
cd /opt/dockline && sudo -u dockline npm run admin -- you@example.com "Your Name"
```

It asks for a password (at least 8 characters, not shown as you type), then creates the admin or promotes an existing account and resets its password. The script reads `DATA_DIR` from `/opt/dockline/.env`, so run it from that folder as shown. Open the site,
sign in, then **User Hub > Admin Panel**: this is where captain applications, harbor service notes and people are
handled. Nobody can become an admin from the website.

## 7. Email check

```bash
cd /opt/dockline && sudo -u dockline npm run test:email -- you@example.com
```

It connects, signs in and sends a real message, and says what is wrong if it cannot. Then, in a browser: register a
throwaway account (a confirmation email should arrive), use "Forgot it?" (a reset link should arrive), and post a job from
a captain account while a second account has a saved job search that matches (an alert email should arrive).

## 8. Backups

The database and uploads are all in `/var/lib/dockline`. Schedule the verified backup and copy it off the server:

```bash
cat > /etc/cron.d/dockline-backup <<'EOF'
15 3 * * *  dockline  cd /opt/dockline && DATA_DIR=/var/lib/dockline /usr/bin/npm run backup
EOF
```

A backup on the same disk does not survive losing the server. Copy `/var/lib/dockline/backups/` somewhere else
regularly (your host's snapshot feature, `rsync` to another machine, or an object-storage bucket), and **do one test
restore** before launch: copy a backup to a scratch folder and start the app against it with `DATA_DIR=...`.

## 9. Before you tell anyone

- **Terms and Privacy**: check that both pages now name you (from `OPERATOR_NAME` and `OPERATOR_EMAIL` in `.env`). The
  wording in `src/pages/Terms.tsx` and `Privacy.tsx` is a starting point: add how long backups are kept and have a lawyer
  read it. If you change the wording, rebuild and redeploy.
- **Third-party services** (maps, tides, fonts): read [THIRD_PARTY.md](../THIRD_PARTY.md) and decide whether your use is allowed.
- **Fishing information** is reference only; keep the on-site notices.
- **Seed it**: a few real captains with real jobs and a few crew profiles, so the first visitor isn't looking at an empty board.
- **Run the smoke test below.**

## 10. Smoke test

```bash
curl -sI https://dockline.example.com | grep -iE "^HTTP|strict-transport|x-frame"
curl -s https://dockline.example.com/api/nope             # {"error":"not_found",...}
curl -s https://dockline.example.com/robots.txt | tail -3     # ends with your Sitemap: line
curl -sI https://dockline.example.com | grep -i content-security   # the CSP is present
```

In a browser, on a phone and a desktop: sign up, confirm the email, apply as a captain, approve it as admin, post a job,
apply from a second account, add a harbor service on the Map, and confirm the Docks Map loads tiles.

## Updating later

On the Mac, run the same `rsync` as step 2, then on the server:

```bash
cd /opt/dockline && sudo -u dockline npm ci && sudo -u dockline npm run build && systemctl restart dockline
journalctl -u dockline -n 20 --no-pager
```

Migrations run by themselves on start and only ever add. Take `npm run backup` first anyway.

## If something is wrong

| Symptom | Look at |
| --- | --- |
| Site is down | `systemctl status dockline`, `journalctl -u dockline -n 80` |
| Certificate error | DNS not pointing at the server yet, or ports 80/443 closed: `journalctl -u caddy -n 50` |
| "Too many attempts" for everyone | `TRUST_PROXY=1` missing from `.env` |
| No emails | `npm run test:email`; SMTP values; SPF/DKIM; check spam |
| Upload fails | Caddy `max_size`, and disk space (`df -h`) |
