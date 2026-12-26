const C = 'chagritok-3', F = ['./', 'local.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('chagritok-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET') return; const font = /fonts\.(googleapis|gstatic)\.com$/.test(u.host); if (u.origin !== location.origin && !font) return;
  e.respondWith(font ? caches.match(e.request).then(r => r || fetch(e.request).then(x => { const y = x.clone(); caches.open(C).then(c => c.put(e.request, y)); return x; }))
    : fetch(e.request).then(x => { if (x.ok) { const y = x.clone(); caches.open(C).then(c => c.put(e.request, y)); } return x; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./')))); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l[0] ? l[0].focus() : clients.openWindow('./'))); });
