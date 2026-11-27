// This app does not use offline caching. Remove workers left by a previous app
// on this origin without touching cookies, sessions, or local storage.
(async function recoverBrowserCache() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    if (!registrations.length) return;
    const wasControlled = Boolean(navigator.serviceWorker.controller);
    await Promise.all(registrations.map((registration) => registration.unregister()));
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
    }
    if (wasControlled) window.location.reload();
  } catch (error) {
    console.warn('Could not remove an old offline cache. Try a hard refresh.', error);
  }
})();
