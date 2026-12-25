const CACHE_NAME = 'finanzas-cache-v0.9.1';
const ASSETS = ['./', './index.html', './app.js', './styles.css', './config.json', './manifest.json', './icon-192.png', './icon-512.png', './icon-512-maskable.png'];
// Solo se guardan nuestros archivos, las fuentes y las librerías de Excel/PDF. Nunca la API de Drive.
const CACHEABLE = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => Promise.all(ASSETS.map((a) => cache.add(a).catch(() => {}))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Primero intenta la red (así siempre ves la última versión) y si no hay internet usa lo guardado.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin && !CACHEABLE.includes(url.hostname)) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        return response;
      })
      .catch(() =>
        caches.match(event.request, { ignoreSearch: true }).then((r) =>
          r || (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())
        )
      )
  );
});
