// Retire the previous app on the next service-worker update. Only this
// installation's cache belongs to the old scope. Learner stores are shared.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await caches.delete("grammar-automaticity-v20-9-feedback-de");
    await self.registration.unregister();
  })());
});
