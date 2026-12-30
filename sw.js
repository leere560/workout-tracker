// A release is cached together. Existing tabs opt in before activating an update.
const CACHE_NAME = 'workout-tracker-v52';
const ASSETS_TO_CACHE = [
  './design.css?v=52', './insights.css?v=52', './routine.css?v=52', './warmups.css?v=52', './src/focus.js?v=52', './src/warmups.js?v=52',
  './', './index.html', './styles.css?v=52', './routine-data.js?v=52',
  './src/migrations.js?v=52', './src/storage.js?v=52', './src/progression.js?v=52',
  './src/timer.js?v=52', './src/view-workout.js?v=52', './src/view-insights.js?v=52',
  './src/view-routine.js?v=52', './app.js?v=52', './update-manager.js?v=52',
  './accessibility.js?v=52', './manifest.json?v=52', './liftlog-180.png', './liftlog-maskable-512.png', './icon-192.png?v=52', './icon-512.png?v=52'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS_TO_CACHE)));
});
self.addEventListener('message', event => {
  if (event.data?.type === 'APPLY_UPDATE') self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('workout-tracker-') && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(event.request);
    if (cached) return cached;
    if (event.request.mode === 'navigate') {
      const shell = await cache.match('./index.html');
      if (shell) return shell;
    }
    return fetch(event.request);
  })());
});
