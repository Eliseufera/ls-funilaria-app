/* Service Worker (PWA offline) — Oficina white-label */
const VERSION = 'lp-v1.5.2-cloudflare-fix';
const CACHE = 'lataria-prime-' + VERSION;

const ASSETS = [
  './',
  './manifest.webmanifest',
  './css/styles.css',
  './assets/fonts/fonts.css',
  './assets/fonts/Barlow-400-normal.woff2',
  './assets/fonts/Barlow-500-normal.woff2',
  './assets/fonts/Barlow-600-normal.woff2',
  './assets/fonts/Barlow-700-normal.woff2',
  './assets/fonts/Barlow-600-italic.woff2',
  './assets/fonts/BarlowCondensed-600-normal.woff2',
  './assets/fonts/BarlowCondensed-700-normal.woff2',
  './assets/fonts/BarlowCondensed-800-normal.woff2',
  './assets/icons/favicon-32.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './vendor/lz-string.min.js',
  './vendor/qrcode.min.js',
  './vendor/html2canvas.min.js',
  './vendor/jspdf.umd.min.js',
  './js/util.js',
  './js/icons.js',
  './js/diagram.js',
  './js/demo.js',
  './js/calc.js',
  './js/store.js',
  './js/charts.js',
  './js/docgen.js',
  './js/ui.js',
  './js/views-dashboard.js',
  './js/views-jobs.js',
  './js/views-crm.js',
  './js/views-ops.js',
  './js/views-finance.js',
  './js/views-settings.js',
  './js/actions.js',
  './js/actions-crm.js',
  './js/actions-editor.js',
  './js/actions-ops.js',
  './js/actions-settings.js',
  './js/actions-public.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(ASSETS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('lataria-prime-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  // Navegações: tenta rede primeiro (evita bug de redirect 308 no Cloudflare) e usa cache se estiver offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && !res.redirected) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match('./')))
    );
    return;
  }

  // Demais arquivos locais: cache primeiro, rede como reforço
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
