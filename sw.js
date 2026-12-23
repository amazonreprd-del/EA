// Permite abrir el sistema sin internet después de la primera visita
const C = 'ea-srl-v8';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html'])));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k)))),
    clients.claim()
  ]));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.location.origin)) return;
  if (r.mode === 'navigate' || new URL(r.url).pathname.endsWith('/index.html') || new URL(r.url).pathname.endsWith('/')) {
    e.respondWith(fetch(r).then(x => {
      if (x.ok) caches.open(C).then(c => c.put(r, x.clone()));
      return x;
    }).catch(() => caches.open(C).then(c => c.match(r).then(hit => hit || c.match('./index.html')))));
    return;
  }
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(r);
    const net = fetch(r).then(x => { if (x.ok) c.put(r, x.clone()); return x; }).catch(() => hit);
    return hit || net;
  }));
});
