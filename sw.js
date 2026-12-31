/* دليل بلدي — Service Worker (النسخة بتتغيّر مع كل بناء) */
const V = 'dbtest-v229-20261231-1314';
const CORE = ['v210-selfsignup.js', 'v209-areas.js', 'v208-signup.js', 'v205-family.js', 'v207-guardian.js', 'v200-attendance.js', 'jsqr.min.js', 'qrcode.min.js', 'v191-notify.js', 'v185-verified.js', 'forms-guard.js', 'media-store.js', 'v178-teachers4.js', 'v177-teachers3.js', 'v176-teachers2.js', 'v175-teachers.js', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'cairo-400-ar.woff2', 'cairo-600-ar.woff2', 'cairo-700-ar.woff2', 'cairo-900-ar.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.allSettled(CORE.map((u) => c.add(new Request(u, { cache: 'reload' }))));
    try { await self.skipWaiting(); } catch (err) {}
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k)));
    try { await self.clients.claim(); } catch (err) {}
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') { try { self.skipWaiting(); } catch (err) {} }
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        if (r && r.ok) { const c = await caches.open(V); c.put('index.html', r.clone()); }
        return r;
      } catch (err) {
        const c = await caches.open(V);
        return (await c.match('index.html')) || (await c.match('/')) || Response.error();
      }
    })());
    return;
  }

  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      const net = fetch(req).then((r) => {
        if (r && r.ok) caches.open(V).then((c) => c.put(req, r.clone()));
        return r;
      }).catch(() => null);
      return hit || (await net) || Response.error();
    })());
    return;
  }

  if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) {
        fetch(req).then((r) => { if (r && r.ok) caches.open(V).then((c) => c.put(req, r.clone())); }).catch(() => {});
        return hit;
      }
      try {
        const r = await fetch(req);
        if (r && r.ok) caches.open(V).then((c) => c.put(req, r.clone()));
        return r;
      } catch (err) { return Response.error(); }
    })());
  }
});

/* ---------- الإشعارات ---------- */
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'دليل بلدي', body: (e.data && e.data.text()) || '' }; }
  const title = d.title || 'دليل بلدي';
  const body = d.body || '';
  e.waitUntil(self.registration.showNotification(title, {
    body,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    data: { url: d.url || '/' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) {
        try { await c.focus(); } catch (err) {}
        /* v98: لو التطبيق مفتوح، نروح على الشاشة اللي في اللينك (مثلاً الطلبات) */
        try { if ('navigate' in c && c.url !== url) await c.navigate(url); } catch (err) {}
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(url);
  })());
});
