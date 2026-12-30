
const CACHE_NAME = "eim-lab-v34";

const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./welcome.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./css/animated-theme.css",
  "./css/eim-v2.css",
  "./css/fdas-cctv.css",
  "./css/main.css",
  "./css/media-assets.css",
  "./css/multimeter.css",
  "./css/popup-close.css",
  "./js/animated-theme.js",
  "./js/eim-simulator.js",
  "./js/eim-v2-upgrades.js",
  "./js/fdas-cctv-simulator.js",
  "./js/learning-content.js",
  "./js/multimeter-simulator.js",
  "./multimeter.html",
  "./js/popup-close.js",
  "./js/ui-enhancements.js",
  "./js/video-data.js",
  "./assets/school-logo.webp"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;

        if (event.request.mode === "navigate") {
          return await caches.match("./index.html");
        }

        return new Response("Offline resource unavailable", {
          status: 503
        });
      })
  );
});
