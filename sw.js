// Service Worker for Street Racing: Drag
// Caches all game assets for offline play

const CACHE_NAME = 'drag-racing-v13';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './main.js',
  './manifest.json',
  './data/parts.json',
  './data/races.json',
  './data/translations/en.json',
  './data/translations/de.json',
  './physics.js',
  './dyno.js',
  './sponsors.js',
  './pixelArt.js',
  './crates.js',
  './chassis.js',
  './pinkSlip.js',
  './cosmetics.js',
  './raceTrack.js',
  './raceHud.js',
  './engineAudio.js',
  './carBuilder.js',
  './save.js',
  './db.js',
  './i18n.js',
  './touchControls.js',
  './sfx.js',
  './balance.js',
  './network.js',
  './gameState.js',
  './uiComponents.js',
  './aiRivals.js',
  './achievements.js',
  './garageWorkshop.js',
  './replaySystem.js',
  './dailyChallenges.js',
  './tracks.js',
  './scenes/BootScene.js',
  './scenes/SaveSelectScene.js',
  './scenes/MenuScene.js',
  './scenes/RaceScene.js',
  './scenes/GarageScene.js',
  './scenes/TuningScene.js',
  './scenes/DynoScene.js',
  './scenes/SponsorScene.js',
  './scenes/CrateScene.js',
  './scenes/PinkSlipScene.js',
  './scenes/SettingsScene.js',
  './scenes/TournamentScene.js',
  './scenes/MultiplayerScene.js',
  './scenes/StatisticsScene.js',
];

// Install event - cache all assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        console.warn('Service Worker: Partial cache failure', err);
      });
    })
  );
  self.skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Return cached response immediately and update cache in background
        event.waitUntil(
          fetch(event.request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              return caches.open(CACHE_NAME).then((cache) => {
                return cache.put(event.request, responseToCache);
              });
            }
          }).catch(() => {})
        );

        return cachedResponse;
      }

      // Not in cache, fetch from network
      return fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => {
        // Nothing we can do
        return new Response('Offline and not cached', {
          status: 503,
          statusText: 'Service Unavailable',
        });
      });
    })
  );
});

// Message event - handle updates from main thread
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
