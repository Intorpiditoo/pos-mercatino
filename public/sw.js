// Service worker minimo: la prima visita salva i file dell'app, poi funziona anche offline.
// Pagine: prima la rete (per avere sempre l'ultima versione), poi la copia salvata.
// File statici (JS, CSS, immagini): prima la copia salvata, poi la rete.

const CACHE = 'pos-mercatino-v2';

// I caratteri di tutti i temi: si può cambiare aspetto anche senza rete.
const FONTS = ['public-sans', 'rubik', 'sofia-sans-semi-condensed'].flatMap((f) => [`./fonts/${f}-latin.woff2`, `./fonts/${f}-latin-ext.woff2`]);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(['./', './manifest.webmanifest', './logo-demo.svg', ...FONTS])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put('./', copy));
          return response;
        })
        .catch(() => caches.match('./')),
    );
    return;
  }

  event.respondWith(
    // ignoreVary: i caratteri si chiedono con l'intestazione Origin, ma si salvano senza.
    caches.match(request, { ignoreVary: true }).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
