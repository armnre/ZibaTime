/* زبیا تایم — Service Worker
 *
 * Strategies
 *  - App shell / static assets (fonts, icons, images, build output): cache-first
 *  - Navigation requests (pages)          : network-first, fall back to cache/offline page
 *  - API GET (salons/categories/stories)  : network-first with cache fallback
 *  - API mutations & auth/payments        : never cached
 */

const VERSION = "bt-v5";
const STATIC_CACHE = `${VERSION}-static`;
const PAGES_CACHE = `${VERSION}-pages`;
const API_CACHE = `${VERSION}-api`;
const OFFLINE_URL = "/offline";

const PRECACHE = [
  OFFLINE_URL,
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/logo-mark.svg",
  "/fonts/Vazirmatn-Regular.woff2",
  "/fonts/Vazirmatn-Bold.woff2",
];

const CACHE_FIRST = ["/_next/static/", "/fonts/", "/images/", "/icons/"];
const CACHEABLE_API = [
  "/api/categories",
  "/api/salons",
  "/api/stories/featured",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE)),
    // the page shows an "update" button and sends SKIP_WAITING when the user taps it
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheFirst(url) {
  return CACHE_FIRST.some((prefix) => url.pathname.startsWith(prefix));
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // never touch sensitive or session-dependent endpoints
  if (
    url.pathname.startsWith("/api/auth") ||
    url.pathname.startsWith("/api/payments") ||
    url.pathname.startsWith("/api/admin") ||
    url.pathname.startsWith("/api/business")
  ) {
    return;
  }

  // 1) static assets → cache-first
  if (isCacheFirst(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            const copy = response.clone();
            if (response.ok) caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
    return;
  }

  // 2) API GET → network-first with cache fallback
  if (url.pathname.startsWith("/api/") && CACHEABLE_API.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(API_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached ?? Response.error())),
    );
    return;
  }

  // 3) navigations → network-first, offline page as last resort.
  //    Personal pages are never stored, so a shared phone never shows someone else's data.
  const PRIVATE_PAGES = ["/account", "/business", "/admin", "/auth", "/booking"];
  if (request.mode === "navigate" && PRIVATE_PAGES.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) ?? Response.error()));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          if (response.ok) caches.open(PAGES_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          const offline = await caches.match(OFFLINE_URL);
          return cached ?? offline ?? Response.error();
        }),
    );
  }
});

// allows the PWA install UI + in-app prompt to be driven by the SW readiness
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
