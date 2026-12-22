// Service worker: guarda la app en el móvil para que funcione sin conexión.
// Si cambias algún archivo de la app, sube el número de versión.
const CACHE = 'apoyos-v8';
// Los programas que leen fotos y PDF pesan mucho: se guardan aparte, solo si se usan
const CACHE_LECTOR = 'apoyos-lector-1';
const ARCHIVOS = [
  './', './index.html', './styles.css', './app.js', './lector.js', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== CACHE_LECTOR).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero responde desde el móvil (rápido y sin conexión) y, si hay internet,
// actualiza la copia en segundo plano para la próxima vez.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.includes('/lector/')) {
    e.respondWith(caches.open(CACHE_LECTOR).then(async cache => {
      const guardado = await cache.match(req);
      if (guardado) return guardado;
      const res = await fetch(req);
      if (res.ok) await cache.put(req, res.clone());
      return res;
    }));
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const guardado = await cache.match(req, { ignoreSearch: true });
      const red = fetch(req).then(res => {
        if (res && res.ok) cache.put(req.url.split('?')[0], res.clone());
        return res;
      }).catch(() => null);
      if (guardado) { e.waitUntil(red); return guardado; }
      const res = await red;
      return res || (req.mode === 'navigate' ? cache.match('./index.html') : Response.error());
    })
  );
});
