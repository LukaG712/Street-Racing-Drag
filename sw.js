// Service Worker for Street Racing: Drag
// Caches all game assets for offline play

const CACHE_NAME = 'drag-racing-v36';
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
  './carSprites.js',
  './carSpritesReal.js',
  './signaturePaint.js',
  './engineSignatures.js',
  './engineSprites.js',
  './crates.js',
  './chassis.js',
  './pinkSlip.js',
  './cosmetics.js',
  './barnFinds.js',
  './partsAssembly.js',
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
  './secretVault.js',
  './ranks.js',
  './scenes/BootScene.js',
  './scenes/SaveSelectScene.js',
  './scenes/MenuScene.js',
  './scenes/RaceScene.js',
  './scenes/GarageScene.js',
  './scenes/ShopScene.js',
  './scenes/TuningScene.js',
  './scenes/DynoScene.js',
  './scenes/SponsorScene.js',
  './scenes/LaunchLabScene.js',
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

// Fetch event:
// - Cache-First for immutable CDN assets (versioned Phaser & Google Fonts) for instant repeat loads
// - Network-First for same-origin app files so new deploys take effect immediately, with offline cache fallback
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const isImmutableCdn =
    url.hostname === 'cdn.jsdelivr.net' ||
    url.hostname === 'fonts.gstatic.com';

  if (isImmutableCdn) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res && (res.status === 200 || res.type === 'opaque')) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return res;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && url.origin === self.location.origin) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseToCache));
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          return new Response('Offline and not cached', {
            status: 503,
            statusText: 'Service Unavailable',
          });
        })
      )
  );
});

// Message event - handle updates from main thread
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
