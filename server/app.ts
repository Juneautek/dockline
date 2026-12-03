import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type { DB } from './db';
import { attachUser, authRoutes, csrfGuard } from './auth';
import { HttpError } from './http';
import { uploadRoutes } from './uploads';
import { contentRoutes } from './routes/content';
import { socialRoutes } from './routes/social';
import { adminRoutes } from './routes/admin';
import { feedRoutes } from './routes/feeds';
import { contactRoutes } from './routes/contact';
import { accountRoutes } from './routes/account';
import { aisRoutes } from './routes/ais';
import { reviewRoutes } from './routes/reviews';
import { reminderRoutes } from './routes/reminders';
import { jobAlertRoutes } from './routes/jobAlerts';
import { crewAlertRoutes } from './routes/crewAlerts';
import { facilityRoutes } from './routes/facilities';
import { marineRoutes } from './routes/marine';
import { currentRoutes } from './routes/currents';
import { createCurrents } from './currents';
import type { Currents } from './currents';
import { createMarine } from './marine';
import type { Marine } from './marine';
import { createAis } from './ais';
import type { Ais } from './ais';
import { mailerFromEnv } from './mail';
import type { Mailer } from './mail';
import { robotsTxt, siteBase, sitemapXml } from './seo';
import { operatorFromEnv } from './site';
import type { Operator } from './site';

export interface AppOptions {
  db: DB;
  dataDir: string;
  isProduction: boolean;
  mailer?: Mailer; // defaults to whatever the environment configures
  currents?: Currents; // tidal current predictions; defaults to NOAA CO-OPS
  marine?: Marine; // alerts and buoy readings; defaults to the live NWS and NDBC services
  operator?: Operator | null; // who runs this copy; defaults to OPERATOR_NAME / OPERATOR_EMAIL / OPERATOR_LOCATION
  ais?: Ais;       // live vessel feed; defaults to one built from AISSTREAM_API_KEY (off when that is empty). server.ts starts it.
}

// Builds the API. The page (Vite in development, the built files in production) is added by server.ts.
export function createApp({
  db, dataDir, isProduction, mailer = mailerFromEnv(isProduction),
  ais = createAis({ db, apiKey: process.env.AISSTREAM_API_KEY?.trim() || undefined, url: process.env.AISSTREAM_URL?.trim() || undefined, regions: process.env.AIS_REGIONS?.split(',').map((r) => r.trim()).filter(Boolean) }),
  marine = createMarine(),
  currents = createCurrents(),
  operator = operatorFromEnv(),
}: AppOptions) {
  const app = express();
  app.set('mailer', mailer);
  app.set('ais', ais);
  app.disable('x-powered-by');
  // The API reads only simple ?limit=50 style parameters, so skip the extended query parser (the `qs` package).
  app.set('query parser', 'simple');
  // Set TRUST_PROXY=1 when exactly one reverse proxy (nginx, Caddy, a load balancer) sits in front, so
  // client IPs, rate limits and Secure cookies see the real connection.
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    if (isProduction && req.secure) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
    next();
  });

  app.get('/robots.txt', (req, res) => { res.type('text/plain').send(robotsTxt(siteBase(req))); });
  app.get('/sitemap.xml', (req, res) => {
    const base = siteBase(req);
    if (!base) { res.status(404).type('text/plain').send('Not found'); return; }
    res.type('application/xml').send(sitemapXml(base));
  });

  // Public facts about this copy of the site: who runs it, for the Terms and Privacy pages.
  app.get('/api/site', (_req, res) => { res.setHeader('Cache-Control', 'public, max-age=300'); res.json({ operator }); });

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

  app.use('/api', express.json({ limit: '64kb' }), attachUser(db), csrfGuard);

  const uploads = uploadRoutes(db, dataDir);
  app.use('/api/auth', authRoutes(db, mailer));
  app.use('/api/account', accountRoutes(db, dataDir, mailer));
  app.use('/api/uploads', uploads.api);
  app.use('/api/admin', adminRoutes(db, dataDir, mailer));
  app.use('/api/feeds', feedRoutes());
  app.use('/api/ais', aisRoutes(ais));
  app.use('/api', contactRoutes(db));
  app.use('/api', contentRoutes(db, dataDir));
  app.use('/api', socialRoutes(db, dataDir));
  app.use('/api', reviewRoutes(db));
  app.use('/api', reminderRoutes(db));
  app.use('/api', jobAlertRoutes(db));
  app.use('/api', crewAlertRoutes(db));
  app.use('/api', facilityRoutes(db));
  app.use('/api', marineRoutes(marine));
  app.use('/api', currentRoutes(currents));
  app.use('/uploads', uploads.publicFiles);

  app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found', message: 'Not found.' }));

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.code, message: err.message });
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'too_large', message: 'That is too large to send.' });
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid_input', message: 'That request was not valid.' });
    console.error('[server error]', err);
    res.status(500).json({ error: 'server_error', message: 'Something went wrong on our side. Please try again.' });
  });

  return app;
}
