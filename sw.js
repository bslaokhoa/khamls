const CACHE_NAME = "kham-ls-pwa-v30.9";
const ASSETS = [
  "./",
  "./style.css",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./data.js",
  "./core.js",
  "./medical-record.js",
  "./round-tools.js",
  "./rx-auditor.js",
  "./sync-init.js"
];

async function toNonRedirectedResponse(res) {
  if (!res || !res.redirected) return res;
  const body = await res.clone().arrayBuffer();
  return new Response(body, {
    status: res.status,
    statusText: res.statusText,
    headers: res.headers
  });
}

async function matchFromCache(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return toNonRedirectedResponse(cached);
  if (request.mode === "navigate") {
    const shell = (await caches.match("./")) || (await caches.match("./index.html"));
    if (shell) return toNonRedirectedResponse(shell);
  }
  return null;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map(async (asset) => {
          const res = await fetch(new Request(asset, { cache: "reload" }));
          if (!res || !res.ok) {
            throw new Error(`Failed to cache ${asset}: ${res ? res.status : "no response"}`);
          }
          const clean = await toNonRedirectedResponse(res);
          await cache.put(asset, clean);
        })
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    new Promise((resolve) => {
      let settled = false;

      const resolveWithCache = async () => {
        if (settled) return;
        const cached = await matchFromCache(event.request);
        if (cached && !settled) {
          settled = true;
          resolve(cached);
          return true;
        }
        return false;
      };

      const timer = setTimeout(() => {
        resolveWithCache();
      }, 1500);

      fetch(event.request)
        .then(async (res) => {
          clearTimeout(timer);
          if (res && res.ok) {
            const clean = await toNonRedirectedResponse(res);
            const clone = clean.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
            if (!settled) {
              settled = true;
              resolve(clean);
            }
            return;
          }
          const hit = await resolveWithCache();
          if (!hit && !settled) {
            settled = true;
            resolve(res || Response.error());
          }
        })
        .catch(async () => {
          clearTimeout(timer);
          if (settled) return;
          const hit = await resolveWithCache();
          if (!hit && !settled) {
            settled = true;
            resolve(Response.error());
          }
        });
    })
  );
});
