const CACHE_NOMBRE = "pwa-geo-modular-v2";

const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./geo-helper.js",
  "./app.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

// Instalación: precachea el App Shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NOMBRE).then((cache) => cache.addAll(APP_SHELL)),
  );
  self.skipWaiting();
});

// Activación: elimina cachés de versiones anteriores
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nombres) =>
        Promise.all(
          nombres
            .filter((nombre) => nombre !== CACHE_NOMBRE)
            .map((nombre) => caches.delete(nombre)),
        ),
      ),
  );
  self.clients.claim();
});

// Cache First: responde desde caché y, si no existe, va a la red
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then((respuestaCache) => {
      return respuestaCache || fetch(event.request);
    }),
  );
});
