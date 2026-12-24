/* ============================================================
   ECONQUEST — Service Worker
   Cache-first for static assets, network-first for HTML
   ============================================================ */

const CACHE_NAME = 'econquest-v7';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './static/css/reset.css',
  './static/css/screens.css',
  './static/css/components.css',
  './static/css/responsive.css',
  './static/js/config.js',
  './static/js/config.local.js',
  './static/js/util.js',
  './static/js/figures.js',
  './static/js/learning.js',
  './static/js/modal-core.js',
  './static/js/quiz.js',
  './static/js/cards.js',
  './static/js/specials.js',
  './static/js/main.js',
  './static/js/game-engine.js',
  './static/js/game-data.js',
  './static/js/audio.js',
  './static/js/screen-manager.js',
  './static/js/registration.js',
  './static/js/board-renderer.js',
  './static/js/dice.js',
  './static/js/modal.js',
  './static/js/story.js',
  './static/js/leaderboard.js',
  './static/js/api-client.js',
  './images/board-illustrated.jpg',
  './images/board-illustrated-375.jpg',
  './images/board-illustrated-768.jpg',
  './images/board-illustrated-1024.jpg',
  './images/econquest-hero.jpg',
  './images/victory-screen.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // API se nikdy necachuje.
  if (url.pathname.includes('/api/')) return;
  // Network-first pro HTML a herní data (aby studenti viděli aktuální otázky).
  if (event.request.destination === 'document' || url.pathname.includes('/data/')) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-first for static assets
  event.respondWith(
    caches.match(event.request)
      .then(cached => cached || fetch(event.request))
  );
});
