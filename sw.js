// LLS - Porter HQE II Pager — Service Worker (v6)
// Developed & Maintained by PPK George Chan, Unit Porter HQE II
const CACHE_NAME = "lls-porter-pager-v5";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(
        STATIC_ASSETS.map(url =>
          fetch(new Request(url, { cache: "no-cache" })).then(res => {
            if (res && res.ok && res.status === 200) {
              return cache.put(url, res);
            }
          })
        )
      )
    )
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML & manifest.json so GitHub renames/updates apply immediately
  if (
    req.mode === "navigate" ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("manifest.json")
  ) {
    event.respondWith(
      fetch(new Request(req.url, { cache: "no-cache" }))
        .then(res => {
          if (res && res.ok && res.status === 200) {
            const clone = res.clone();
            const key = url.pathname.endsWith("manifest.json") ? "./manifest.json" : "./index.html";
            caches.open(CACHE_NAME).then(cache => cache.put(key, clone));
          }
          return res;
        })
        .catch(() => caches.match(url.pathname.endsWith("manifest.json") ? "./manifest.json" : "./index.html"))
    );
    return;
  }

  // Cache-first for PNG icons — strictly never cache 404 responses
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.ok && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
        }
        return res;
      });
    })
  );
});
