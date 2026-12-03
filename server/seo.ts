import type { Request } from 'express';

// Pages a search engine may list. Everything behind a sign-in, a form, or a one-use email link stays out.
export const PUBLIC_PATHS = ['/', '/map', '/jobs', '/crew', '/regulations', '/the-loop', '/locker', '/settlement', '/contact', '/terms', '/privacy'];

// Where the site lives, for absolute links in the sitemap and the share image. APP_URL when it is set; otherwise what the
// visitor asked for, if it looks like a plain host name (the value goes into HTML, so anything odd is dropped).
export function siteBase(req: Pick<Request, 'protocol' | 'get'>, appUrl = process.env.APP_URL): string {
  const fromEnv = (appUrl || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?$/.test(fromEnv)) return fromEnv;
  const host = req.get('host') || '';
  return /^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(host) ? `${req.protocol}://${host}` : '';
}

export function robotsTxt(base: string): string {
  return [
    'User-agent: *',
    'Disallow: /api/',
    'Disallow: /hub',
    'Disallow: /messages',
    'Disallow: /login',
    'Disallow: /signup',
    'Disallow: /edit-profile',
    'Disallow: /post-job',
    'Disallow: /post-crew',
    'Disallow: /register-captain',
    'Disallow: /verify-email',
    'Disallow: /confirm-email-change',
    'Disallow: /forgot-password',
    'Disallow: /reset-password',
    ...(base ? ['', `Sitemap: ${base}/sitemap.xml`] : []),
    '',
  ].join('\n');
}

export function sitemapXml(base: string): string {
  const urls = PUBLIC_PATHS.map((p) => `  <url><loc>${base}${p === '/' ? '/' : p}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

// The built index.html carries __APP_URL__ where an absolute address is needed (the share image).
export function renderIndexHtml(template: string, base: string): string {
  return template.split('__APP_URL__').join(base);
}

// What the page may load. Scripts only from the site itself. The rest is the short list of outside services the app uses:
// Google Fonts, map tiles and chart overlays, NOAA tides and Open-Meteo weather, Google's PDF viewer and YouTube embeds in
// The Loop. Images may come from any https address because people can post a photo by link.
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://api.open-meteo.com https://marine-api.open-meteo.com https://api.tidesandcurrents.noaa.gov",
  "frame-src https://docs.google.com https://www.youtube.com",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');
