// A release is cached together. Existing tabs opt in before activating an update.
const CACHE_NAME = 'workout-tracker-v53';
const ASSETS_TO_CACHE = [
  './design.css?v=53', './insights.css?v=53', './routine.css?v=53', './warmups.css?v=53', './src/focus.js?v=53', './src/warmups.js?v=53',
  './', './index.html', './styles.css?v=53', './routine-data.js?v=53',
  './src/migrations.js?v=53', './src/storage.js?v=53', './src/progression.js?v=53',
  './src/timer.js?v=53', './src/view-workout.js?v=53', './src/view-insights.js?v=53',
  './src/view-routine.js?v=53', './app.js?v=53', './update-manager.js?v=53',
  './accessibility.js?v=53', './manifest.json?v=53', './liftlog-180.png', './liftlog-maskable-512.png', './icon-192.png?v=53', './icon-512.png?v=53'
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
