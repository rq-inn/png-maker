const CACHE_NAME = "png-maker-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./service-worker.js",
  "./js/main.js",
  "./js/state.js",
  "./js/image_loader.js",
  "./js/canvas_view.js",
  "./js/bg_remove.js",
  "./js/eraser.js",
  "./js/shape_mask.js",
  "./js/transform.js",
  "./js/cropper.js",
  "./js/exporter.js",
  "./js/undo.js",
  "./js/ui.js",
  "./csv/language.csv",
  "./csv/message.csv",
  "./image/icon-64.png",
  "./image/icon-192.png",
  "./image/icon-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const requestUrl = new URL(event.request.url);
  const isSameOrigin = requestUrl.origin === self.location.origin;
  const isDocument = event.request.mode === "navigate" || event.request.destination === "document";

  if (!isSameOrigin) {
    return;
  }

  if (isDocument) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetchAndCache(event.request))
  );
});

async function fetchAndCache(request) {
  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request) {
  try {
    return await fetchAndCache(request);
  } catch (_) {
    const cached = await caches.match(request);
    return cached || caches.match("./index.html");
  }
}
