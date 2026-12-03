// Dockline Maritime Service Worker
// Enables offline wheelhouse access for commercial fishermen at sea.
//
// Strategy:
//   - Page navigations: network first, refreshing the cached app shell; offline falls back to it.
//   - /assets/* (Vite output, content-hashed so immutable): cache first.
//   - Other same-origin files (logo, manifest): stale-while-revalidate.
//   - Cross-origin requests (map tiles, fonts) and /api/* are never touched.
// Bump CACHE_NAME to drop every older cache on the next activate.

const CACHE_NAME = 'dockline-v2';
const SHELL = '/index.html';
const PRECACHE_URLS = [SHELL, '/manifest.json', '/logo.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

const cacheable = (response) => response && response.ok && response.type === 'basic';

async function put(key, response) {
  const cache = await caches.open(CACHE_NAME);
  await cache.put(key, response);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (cacheable(response)) put(SHELL, response.clone());
          return response;
        })
        .catch(() => caches.match(SHELL).then((cached) => cached || Response.error()))
    );
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (cacheable(response)) put(request, response.clone());
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (cacheable(response)) put(request, response.clone());
          return response;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    })
  );
});
