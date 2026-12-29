// Der bisherige Service Worker war ausschließlich für Einladungen zuständig.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.registration.unregister()));
