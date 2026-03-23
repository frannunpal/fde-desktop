const CACHE_NAME = 'fran-desktop-v2';

// Detect development mode: check hostname (no access to window in Service Worker)
const isDev = () => {
  return self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1';
};

const log = (...args) => {
  if (isDev()) {
    console.log('[SW]', ...args);
  }
};

self.addEventListener('install', event => {
  log('Installing service worker v2');
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  log('Activating service worker v2, cleaning old caches');
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Never cache API requests - they must always be fresh
  // This prevents caching stale filesystem data and CORS errors from Docker sessions
  if (url.pathname.startsWith('/api/')) {
    log('Skipping cache for API request:', url.pathname);
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith(caches.match(event.request).then(cached => cached ?? fetch(event.request)));
});
