// Retire only the former Habits worker. Keep Auth, IndexedDB and caches intact.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.registration.unregister()));
// No fetch/push handlers: the next navigation follows the Journal redirect.
