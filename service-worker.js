const CACHE_NAME = "rateio-pwa-v14";
const ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./src/domain/money.mjs",
  "./src/domain/ledger.mjs",
  "./src/domain/allocation.mjs",
  "./src/domain/settlement.mjs",
  "./src/infrastructure/state-codec.mjs",
  "./src/application/drafts.mjs",
  "./manifest.json",
  "./icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("rateio-pwa-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const assetUrls = ASSETS.map(path => new URL(path, self.registration.scope).href);
  if (request.mode !== "navigate" && !assetUrls.includes(request.url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Keep the app shell from one release together until the user updates.
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === "navigate") {
      try { return await fetch(request); }
      catch { return (await cache.match("./index.html")) || Response.error(); }
    }
    try { return await fetch(request); }
    catch { return Response.error(); }
  })());
});
