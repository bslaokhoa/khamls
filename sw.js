const CACHE_NAME = "kham-ls-pwa-v28.4";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./data.js",
  "./core.js",
  "./medical-record.js",
  "./round-tools.js",
  "./sync-init.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        caches.match(event.request).then((cached) => {
          if (cached && !settled) { settled = true; resolve(cached); }
        });
      }, 1500);

      fetch(event.request)
        .then((res) => {
          clearTimeout(timer);
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          if (!settled) { settled = true; resolve(res); }
        })
        .catch(() => {
          clearTimeout(timer);
          if (settled) return;
          caches.match(event.request).then((cached) => {
            if (cached) { settled = true; resolve(cached); }
            else if (event.request.mode === "navigate") {
              caches.match("./index.html").then((idx) => { settled = true; resolve(idx || Response.error()); });
            } else { settled = true; resolve(Response.error()); }
          });
        });
    })
  );
});
