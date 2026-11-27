// Replaces a stale Vite PWA development worker at /dev-sw.js?dev-sw.
// No fetch handler: requests must go to the current Next.js server.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      const windows = await self.clients.matchAll({ type: 'window' });
      await self.registration.unregister();
      await Promise.all((await caches.keys()).map((name) => caches.delete(name)));
      await Promise.all(windows.map((client) => client.navigate(client.url)));
    })(),
  );
});
