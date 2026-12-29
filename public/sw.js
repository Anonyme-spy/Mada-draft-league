// Versioned service worker: network-only, never caches app, API or auth responses.
const SW_VERSION = "v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

// No respondWith: every request goes straight to the network, including offline failures.
self.addEventListener("fetch", () => {});

console.debug(`Service worker ${SW_VERSION} active (network-only)`);
