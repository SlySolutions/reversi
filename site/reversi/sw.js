/* SlyReversi service worker: makes the app installable and usable offline.
   The page itself: straight from the stored copy (no waiting on a slow connection), while a fresh copy is fetched in
   the background; if that one differs, the page gets a message and shows a button to load it. Without a stored copy
   simply from the network. Only requests to this site's own address are handled; nothing from elsewhere is stored. */
const CACHE = 'slyreversi-v1';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('slyreversi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const stamp = r => r && (r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length'));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    /* One page, also with a share link behind it: always stored under './' */
    const net = fetch(e.request).then(async r => {
      if (r.ok) { const c = await caches.open(CACHE), old = await c.match('./'); await c.put('./', r.clone());
        if (old && stamp(old) !== stamp(r)) { const cl = await self.clients.matchAll({type: 'window'}); cl.forEach(w => w.postMessage({type: 'updated'})); } }
      return r;
    });
    e.waitUntil(net.catch(() => {}));
    e.respondWith(caches.match('./').then(hit => hit || net).catch(() => net));
    return;
  }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request)));
});
