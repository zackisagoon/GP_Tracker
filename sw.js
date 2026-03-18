const APP_PREFIX = "go-postal-v";
const CACHE_VERSION = "1.0.1";

const CACHE_NAME = APP_PREFIX + CACHE_VERSION;


const FILES_TO_CACHE = [
  "/",           // The root URL (loads index.html)
  "/index.html",
  "/style.css",
  "/app.js",
  "/db.js",
  "/overview.js",
  "/manifest.json",
  "/img/192.png",
  "/img/512.png",
];

self.addEventListener("install", (event) => {
  console.log("[SW] Installing...");

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[SW] Caching app files");
      return cache.addAll(FILES_TO_CACHE);
    })
  );

  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  console.log("[SW] Activating...");

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log("[SW] Deleting old cache:", name);
            return caches.delete(name);
          })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request);
    })
  );
});
