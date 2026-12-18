// Pamela's Catalog service worker — offline-capable (Dec 11, 2026).
// Caches: app shell + Supabase JS library + item photos she has loaded.
// Catalog DATA is snapshotted by the page itself (localStorage) under her
// sign-in; Supabase API/auth responses are NEVER cached here.
const CACHE = "pamela-catalog-shell-v13";
const PHOTOS = "pamela-catalog-photos-v1";
const PHOTO_LIMIT = 300;
const SHELL = ["./", "./index.html", "./admin.html", "./seat.js", "./manifest.webmanifest", "./admin.webmanifest", "./favicon.ico", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-192.png", "./icons/maskable-512.png",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== PHOTOS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Access turned off / sign-out: page asks us to drop cached photos.
self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "purge-offline") {
    e.waitUntil(caches.delete(PHOTOS));
  }
});

async function trimPhotos(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - PHOTO_LIMIT; i++) await cache.delete(keys[i]);
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // Supabase API/auth: straight to network, never cached.
  // Public catalog photos are the one exception (cache below).
  if (url.hostname.endsWith(".supabase.co") &&
      !url.pathname.includes("/storage/v1/object/public/")) return;
  const isImage = e.request.destination === "image" || /\.(jpe?g|png|webp|gif)$/i.test(url.pathname);
  if (isImage && url.origin !== self.location.origin) {
    // Item photos: cache-first so viewed photos show offline.
    e.respondWith(
      caches.open(PHOTOS).then(async (cache) => {
        const hit = await cache.match(e.request);
        if (hit) return hit;
        const res = await fetch(e.request);
        if (res.ok || res.type === "opaque") {
          cache.put(e.request, res.clone()).then(() => trimPhotos(cache));
        }
        return res;
      })
    );
    return;
  }
  if (url.origin !== self.location.origin && !SHELL.includes(e.request.url)) return;
  // App shell + library: network-first, cache fallback (offline open).
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(async () => (await caches.match(e.request)) ||
        (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))
  );
});
