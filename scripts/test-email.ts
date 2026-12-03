// Sends a real test email through the mail settings in .env, and says plainly what is wrong if it cannot.
//   npm run test:email -- you@example.com
// Nothing here prints your password.
import "dotenv/config";
import { mailerFromEnv } from "../server/mail";

const to = process.argv[2];
if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) {
  console.error("Say where to send it:  npm run test:email -- you@example.com");
  process.exit(2);
}

// Production rules, so a missing APP_URL or MAIL_FROM shows up here and not on launch day.
const mailer = mailerFromEnv(process.env.NODE_ENV === "production" || process.argv.includes("--prod"));
const missing = ["SMTP_HOST (or SMTP_URL)", "MAIL_FROM", "APP_URL"].filter((k) => {
  if (k.startsWith("SMTP")) return !(process.env.SMTP_URL?.trim() || process.env.SMTP_HOST?.trim());
  if (k === "MAIL_FROM") return !(process.env.MAIL_FROM?.trim() || process.env.SMTP_USER?.includes("@"));
  return false; // APP_URL has a development default, so it only matters with --prod
});
if (mailer.mode !== "smtp") {
  console.error(`Email is in "${mailer.mode}" mode, so nothing would really be sent.`);
  if (missing.length) console.error(`Still to fill in .env: ${missing.join(", ")}.`);
  if (process.argv.includes("--prod") || process.env.NODE_ENV === "production") console.error("In production APP_URL must be set too (the public address of the site).");
  process.exit(1);
}

const hint = (e: any): string => {
  const code = String(e?.code ?? "");
  const text = String(e?.response ?? e?.message ?? e);
  if (code === "EAUTH" || /535|534|auth/i.test(text)) return "The server refused the login. Check SMTP_USER and SMTP_PASS. Gmail and Outlook need an app password, not your normal one, and Gmail only offers app passwords once 2-step verification is on.";
  if (code === "ECONNREFUSED") return "Nothing is listening at that host and port. Check SMTP_HOST and SMTP_PORT (587 for STARTTLS, 465 for SSL).";
  if (code === "ETIMEDOUT" || code === "ESOCKET" || code === "ECONNECTION") return "Could not connect. Check SMTP_HOST and SMTP_PORT, and whether your network blocks outgoing mail ports.";
  if (/wrong version number|ssl|tls|certificate/i.test(text)) return "A secure-connection mismatch. Port 465 needs SMTP_SECURE=1 (set automatically for 465); ports 587 and 25 should not.";
  if (/550|553|554|sender|from address|not allowed|not verified/i.test(text)) return "The server will not send as MAIL_FROM. Many providers only allow a verified address or domain: use the address you signed up with, or verify your domain with them.";
  return "See the message above.";
};

console.log(`Mail goes through ${mailer.describe?.() ?? "SMTP"}`);
try {
  await mailer.verify?.();
  console.log("Connected and signed in.");
} catch (e: any) {
  console.error(`Could not connect or sign in: ${e?.message ?? e}\n${hint(e)}`);
  process.exit(1);
}
try {
  await mailer.send(
    to,
    "Dockline test email",
    `This is a test from Dockline, sent ${new Date().toISOString()}.\n\nIf you can read this, password reset, email confirmation and reminder emails will reach people.\n` +
    `Check that it landed in your inbox and not in spam, and that the "from" name looks right.\n\n${mailer.appUrl}\n`
  );
  console.log(`Sent to ${to}. Check the inbox (and the spam folder).`);
} catch (e: any) {
  console.error(`Connected, but sending failed: ${e?.message ?? e}\n${hint(e)}`);
  process.exit(1);
}
