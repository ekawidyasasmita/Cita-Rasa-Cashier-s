// Kasir Cita Rasa — service worker
// Halaman utama: ambil versi terbaru dari internet dulu (maks 4 detik), kalau gagal/offline pakai simpanan.
const C = 'kasir-cita-rasa-v6';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/version.json')) {
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(() => new Response('{}', { headers: { 'Content-Type': 'application/json' } })));
    return;
  }
  const isPage = req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html');
  if (isPage) {
    const net = fetch(u.pathname.endsWith('/') ? './index.html' : req, { cache: 'no-store' }).then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put('./index.html', cp)); }
      return r;
    });
    const fallback = () => caches.match('./index.html');
    e.respondWith(Promise.race([
      net.catch(fallback),
      new Promise(res => setTimeout(() => fallback().then(r => r && res(r)), 4000))
    ]).then(r => r || net));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const up = fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || up;
  }));
});
