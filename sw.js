// Offline support: always try the network first (so new questions show up),
// fall back to the last saved copy when offline.
const CACHE = 'quizbank-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

function key(url) {
  const u = new URL(url);
  if (u.origin === self.location.origin) u.search = '';   // week files are loaded with ?v=<time>
  return u.href;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key(req.url), copy)); }
      return res;
    }).catch(() => caches.match(key(req.url)).then(r => r || Response.error()))
  );
});
