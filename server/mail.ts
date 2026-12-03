import nodemailer from 'nodemailer';

// How the server sends email.
//   smtp    a real mail server is configured: messages are sent, and verified email is required to post
//   console no mail server in development: messages are printed to the terminal so you can click the link
//   off     no mail server in production: email features are switched off and the site says so
export type MailMode = 'smtp' | 'console' | 'off';

export interface Mailer {
  mode: MailMode;
  appUrl: string; // public address of the site; every link in an email starts with this
  send(to: string, subject: string, text: string): Promise<void>;
  verify?(): Promise<void>; // smtp only: connects and signs in without sending anything
  describe?(): string;      // smtp only: where mail goes through, with no password in it
}

export function mailerFromEnv(isProduction: boolean, env: NodeJS.ProcessEnv = process.env): Mailer {
  const port = env.PORT || '3000';
  // Links in emails must never be built from the request's Host header (an attacker could set it),
  // so production needs APP_URL spelled out.
  const appUrl = (env.APP_URL || (isProduction ? '' : `http://localhost:${port}`)).replace(/\/+$/, '');
  const smtpUrl = env.SMTP_URL?.trim();
  const host = env.SMTP_HOST?.trim();
  const from = env.MAIL_FROM?.trim() || (env.SMTP_USER && env.SMTP_USER.includes('@') ? env.SMTP_USER : '');

  if ((smtpUrl || host) && appUrl && from) {
    const transport = nodemailer.createTransport(
      smtpUrl || {
        host,
        port: Number(env.SMTP_PORT) || 587,
        secure: env.SMTP_SECURE === '1' || Number(env.SMTP_PORT) === 465,
        auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      }
    );
    return {
      mode: 'smtp',
      appUrl,
      send: async (to, subject, text) => { await transport.sendMail({ from, to, subject, text }); },
      verify: async () => { await transport.verify(); },
      describe: () => (smtpUrl ? `${smtpUrl.split('@').pop()} (from SMTP_URL)` : `${host}:${Number(env.SMTP_PORT) || 587}${env.SMTP_USER ? ` as ${env.SMTP_USER}` : ' without a login'}`) + `, mail from ${from}`,
    };
  }

  if (smtpUrl || host) {
    console.warn('[mail] SMTP is set but MAIL_FROM' + (appUrl ? '' : ' and APP_URL are') + (appUrl ? ' is' : '') + ' missing, so email is off.');
  }
  if (isProduction) {
    console.warn('[mail] No mail server configured: password reset and email verification are off. See DEPLOY.md.');
    return { mode: 'off', appUrl, send: async () => {} };
  }
  return {
    mode: 'console',
    appUrl,
    send: async (to, subject, text) => {
      console.log(`\n[mail] to: ${to}\n[mail] subject: ${subject}\n${text.split('\n').map((l) => `[mail] ${l}`).join('\n')}\n`);
    },
  };
}
