/* Offline cache for Number Clash. Bump VERSION when files change. */
const CACHE_PREFIX = "number-clash-v";
const VERSION = `${CACHE_PREFIX}14`;
const FILES = [
  "./",
  "index.html",
  "privacy.html",
  "css/style.css",
  "js/i18n.js",
  "js/questions.js",
  "js/practice.js",
  "js/rewards.js",
  "js/avatars.js",
  "js/game.js",
  "fonts/baloo-arabic.woff2",
  "fonts/baloo-latin.woff2",
  "fonts/baloo-latin-ext.woff2",
  "fonts/baloo-vietnamese.woff2",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-maskable.svg",
  "icons/favicon-32.png",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => {
      const fresh = FILES.map(
        (file) => new Request(new URL(file, self.registration.scope), { cache: "reload" }),
      );
      return cache.addAll(fresh);
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== VERSION)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const hit = await cache.match(event.request);
      if (hit) return hit;
      const res = await fetch(event.request);
      if (res.ok && new URL(event.request.url).origin === location.origin) {
        await cache.put(event.request, res.clone()).catch(() => {});
      }
      return res;
    }),
  );
});
