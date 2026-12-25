const CACHE_NAME = 'cashbook-tvb-v1';
const CORE_ASSETS = [
  '/Cashbook-TVB/',
  '/Cashbook-TVB/index.html',
  '/Cashbook-TVB/manifest.json',
  '/Cashbook-TVB/Icon-192.png',
  '/Cashbook-TVB/Icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Google Apps Script / external API calls: network-only (fail safely offline)
  if (url.origin.includes('script.google.com') || url.origin.includes('googleusercontent.com')) {
    return;
  }

  // Navigation requests (HTML): cache-first with background refresh
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('/Cashbook-TVB/index.html').then((cached) => {
        if (cached) {
          fetch(req)
            .then((res) => {
              if (res && res.ok) {
                caches.open(CACHE_NAME).then((c) => c.put('/Cashbook-TVB/index.html', res.clone()));
              }
            })
            .catch(() => {});
          return cached;
        }
        return fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put('/Cashbook-TVB/index.html', copy));
          return res;
        });
      })
    );
    return;
  }

  // Same-origin static assets: cache-first
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
  }
});
