// Team tasks service worker: offline app shell + web push notifications
const VERSION = 'tt-v6';
const SHELL = ['./', './index.html', './manifest.webmanifest?v=5', './config.js',
  './icons2/icon-192-30m.png', './icons2/icon-512-30m.png', './icons2/apple-touch-icon-30m.png', './icons2/favicon-30m.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
const put = (req, res) => { const c = res.clone(); caches.open(VERSION).then(x => x.put(req, c)); return res; };
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Our own files: always try the newest copy from GitHub first, fall back to the saved copy when offline.
    e.respondWith(fetch(req, { cache: 'no-store' }).then(r => (r.ok ? put(req, r) : r))
      .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
    return;
  }
  // Libraries and fonts: cache first (versioned URLs)
  if (['cdn.jsdelivr.net', 'fonts.gstatic.com', 'fonts.googleapis.com'].includes(url.host)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => put(req, n))));
  }
  // Supabase (the database) always goes to the network.
});

// ---- Push notifications ----
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  const title = d.title || 'Team tasks';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '', icon: 'icons2/icon-192-30m.png', badge: 'icons2/icon-192-30m.png',
    tag: d.tag || 'team-tasks', renotify: true, data: { url: d.url || './#today' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || './#today', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.startsWith(self.registration.scope) && 'focus' in c) { c.navigate && c.navigate(target); return c.focus(); } }
    return self.clients.openWindow(target);
  }));
});
