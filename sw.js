// Service worker — Contrato Fiestas del Retorno al Día
const VERSION = 'retorno463-v1.0.1';
const BASE = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.json',
  'img/afiche.jpg', 'img/escenario.jpg', 'img/artistas.jpg', 'img/noche.jpg', 'img/logo-fiestas.jpg', 'img/icon-192.png', 'img/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Datos y APIs: siempre red primero (para que "Hoy" esté al día), copia local de respaldo
  if (url.pathname.includes('/data/') || url.hostname !== location.hostname) {
    e.respondWith(fetch(e.request).then(r => {
      if (url.hostname === location.hostname && r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); }
      return r;
    }).catch(() => caches.match(e.request)));
    return;
  }
  // HTML: red primero; estáticos: caché primero
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); return r; })));
});
