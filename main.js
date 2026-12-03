// === Service Worker Registration (deferred so precaching never slows initial boot) ===
function registerServiceWorkerLater() {
  if (!('serviceWorker' in navigator)) return;
  const register = () => {
    navigator.serviceWorker.register('./sw.js').then((registration) => {
      registration.update().catch(() => {});
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            newWorker.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });
    }).catch((err) => {
      console.warn('Service Worker registration failed:', err);
    });
  };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(register, { timeout: 4000 });
  } else {
    setTimeout(register, 2500);
  }
}

// === Loading Screen Control ===
const loadingBar = document.getElementById('loading-bar');
const loadingPercent = document.getElementById('loading-percent');
const loadingTip = document.getElementById('loading-tip');
const loadingScreen = document.getElementById('loading-screen');

const loadingTips = [
  'Tip: Master the staging light for the fastest launch!',
  'Tip: Shift at the right RPM for maximum acceleration.',
  'Tip: Nitrous gives a big boost - save it for the final stretch!',
  'Tip: Upgrade your engine before tackling harder races.',
  'Tip: Tuning your car can squeeze out extra horsepower.',
  'Tip: Reputation unlocks better parts and tougher rivals.',
  'Tip: Hold [L] at staging for 2-Step Anti-Lag Launch Control!',
  'Tip: Challenge Pink Slip Bosses to win their custom cars!',
];

// Rotate tips every 3 seconds
let tipIndex = 0;
const tipInterval = setInterval(() => {
  if (loadingTip) {
    tipIndex = (tipIndex + 1) % loadingTips.length;
    loadingTip.textContent = loadingTips[tipIndex];
  }
}, 3000);

// Expose loading progress function globally
window.updateLoadingProgress = (percent) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  if (loadingBar) loadingBar.style.width = `${clamped}%`;
  if (loadingPercent) loadingPercent.textContent = `${clamped}%`;
};

window.hideLoadingScreen = () => {
  clearInterval(tipInterval);
  if (loadingScreen) {
    loadingScreen.classList.add('hidden');
    setTimeout(() => loadingScreen.remove(), 300);
  }
};

// Timeout fallback: if loading takes > 10 seconds, show error
setTimeout(() => {
  if (loadingScreen && !loadingScreen.classList.contains('hidden')) {
    if (loadingPercent) {
      loadingPercent.textContent = 'TIMEOUT';
      loadingPercent.style.color = '#ef4444';
    }
    if (loadingTip) {
      loadingTip.textContent = 'Game failed to load. Press F12 to check the browser console for errors. You may also try clearing your browser cache.';
      loadingTip.style.color = '#ef4444';
    }
    if (loadingBar) {
      loadingBar.style.background = '#ef4444';
    }
  }
}, 10000);

// === Global Error Handler ===
const errorOverlay = document.getElementById('error-overlay');
const errorMessage = document.getElementById('error-message');
const errorRestart = document.getElementById('error-restart');

window.showError = (message) => {
  if (errorMessage) errorMessage.textContent = message || 'Something went wrong. Your progress has been saved.';
  if (errorOverlay) errorOverlay.classList.add('visible');
};

if (errorRestart) {
  errorRestart.addEventListener('click', async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch (_) {}
    window.location.reload();
  });
}

// Catch unhandled errors
window.addEventListener('error', (event) => {
  console.error('Unhandled error:', event.error);
  const msg = event.error?.message || 'Unknown error';
  const file = event.filename || '';
  const line = event.lineno || 0;
  window.showError(`Engine failure: ${msg}\n${file}:${line}`);
  if (loadingPercent) {
    loadingPercent.textContent = 'ERROR';
    loadingPercent.style.color = '#ef4444';
  }
  if (loadingTip) {
    loadingTip.textContent = `${msg} (${file}:${line})`;
    loadingTip.style.color = '#ef4444';
  }
});

// Catch unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled rejection:', event.reason);
  const msg = event.reason?.message || String(event.reason);
  window.showError(`Promise crash: ${msg}`);
  if (loadingPercent) {
    loadingPercent.textContent = 'CRASH';
    loadingPercent.style.color = '#ef4444';
  }
  if (loadingTip) {
    loadingTip.textContent = msg;
    loadingTip.style.color = '#ef4444';
  }
});

// === Only eagerly import startup scenes (cuts initial HTTP module waterfall by ~80%) ===
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import { initSaveSystem, getLanguage } from './save.js';
import { initI18n, preloadAllLanguages } from './i18n.js';

const LAZY_SCENE_LOADERS = {
  GarageScene: () => import('./scenes/GarageScene.js'),
  ShopScene: () => import('./scenes/ShopScene.js'),
  RaceScene: () => import('./scenes/RaceScene.js'),
  SettingsScene: () => import('./scenes/SettingsScene.js'),
  TuningScene: () => import('./scenes/TuningScene.js'),
  TournamentScene: () => import('./scenes/TournamentScene.js'),
  MultiplayerScene: () => import('./scenes/MultiplayerScene.js'),
  SaveSelectScene: () => import('./scenes/SaveSelectScene.js'),
  StatisticsScene: () => import('./scenes/StatisticsScene.js'),
  DynoScene: () => import('./scenes/DynoScene.js'),
  SponsorScene: () => import('./scenes/SponsorScene.js'),
  LaunchLabScene: () => import('./scenes/LaunchLabScene.js'),
  CrateScene: () => import('./scenes/CrateScene.js'),
  PinkSlipScene: () => import('./scenes/PinkSlipScene.js'),
};

const pendingSceneLoads = new Map();

function ensureSceneLoaded(game, key) {
  if (game.scene.getScene(key)) return Promise.resolve(true);
  const loader = LAZY_SCENE_LOADERS[key];
  if (!loader) return Promise.resolve(false);
  if (!pendingSceneLoads.has(key)) {
    pendingSceneLoads.set(
      key,
      loader().then((mod) => {
        if (!game.scene.getScene(key) && mod?.default) {
          game.scene.add(key, mod.default, false);
        }
        return true;
      })
    );
  }
  return pendingSceneLoads.get(key);
}

function installLazySceneRouter(game) {
  const ScenePluginProto = Phaser?.Scenes?.ScenePlugin?.prototype;
  if (!ScenePluginProto || ScenePluginProto.__lazyPatched) return;
  const origStart = ScenePluginProto.start;
  ScenePluginProto.start = function patchedStart(key, data) {
    if (typeof key === 'string' && LAZY_SCENE_LOADERS[key] && !game.scene.getScene(key)) {
      ensureSceneLoaded(game, key)
        .then(() => origStart.call(this, key, data))
        .catch((err) => {
          console.error(`Failed to load scene ${key}:`, err);
          if (window.showError) window.showError(`Failed to load ${key}: ${err.message}`);
        });
      return this;
    }
    return origStart.call(this, key, data);
  };
  ScenePluginProto.__lazyPatched = true;
}

function warmPreloadScenes(game) {
  const keys = Object.keys(LAZY_SCENE_LOADERS);
  const run = () => {
    // Warm the most common scenes first (Race & Garage), then the rest quietly in background
    Promise.all([
      ensureSceneLoaded(game, 'RaceScene'),
      ensureSceneLoaded(game, 'GarageScene'),
    ]).then(() => {
      keys.forEach((k) => {
        if (k !== 'RaceScene' && k !== 'GarageScene') {
          ensureSceneLoaded(game, k).catch(() => {});
        }
      });
    }).catch(() => {});
  };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    setTimeout(run, 1200);
  }
}

function installHiDpiTextPatch() {
  const FactoryProto = Phaser?.GameObjects?.GameObjectFactory?.prototype;
  if (!FactoryProto || FactoryProto.__hiDpiTextPatched) return;
  const origText = FactoryProto.text;
  // Cap at 2x (our 500px logical mobile canvas already gives >2.5x effective density!)
  // Prevents 3x-DPR phones from uploading 9x-area textures on every text update.
  const textRes = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
  FactoryProto.text = function patchedText(x, y, text, style) {
    const enhancedStyle = style ? { resolution: textRes, ...style } : { resolution: textRes };
    return origText.call(this, x, y, text, enhancedStyle);
  };
  FactoryProto.__hiDpiTextPatched = true;
}

function getSharpGameDimensions() {
  const cssW = window.visualViewport ? Math.round(window.visualViewport.width) : window.innerWidth;
  const cssH = window.visualViewport ? Math.round(window.visualViewport.height) : window.innerHeight;
  const safeW = Math.max(320, cssW || 390);
  const safeH = Math.max(320, cssH || 740);
  // Guarantee at least 500px logical width on narrow phones (exact aspect match = zero black bars, ~2x sharper!)
  if (safeW < 500) {
    const scale = 500 / safeW;
    return { width: 500, height: Math.round(safeH * scale) };
  }
  return { width: safeW, height: safeH };
}

async function startGame() {
  try {
    if (window.updateLoadingProgress) window.updateLoadingProgress(10);

    // Run save DB init, JSON game data prefetch, and web font readiness in parallel!
    const [, partsData, racesData] = await Promise.all([
      initSaveSystem(),
      fetch('data/parts.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('data/races.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      document.fonts?.ready
        ? Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 350))])
        : Promise.resolve(),
    ]);

    if (partsData && racesData) {
      window.__PREFETCHED_DATA__ = { parts: partsData, races: racesData };
    }

    if (window.updateLoadingProgress) window.updateLoadingProgress(45);
    const savedLang = getLanguage();
    await initI18n(savedLang);
    // Preload other languages quietly in the background without blocking startup
    preloadAllLanguages().catch(() => {});
    if (window.updateLoadingProgress) window.updateLoadingProgress(65);
  } catch (err) {
    console.warn('Failed to initialize save/i18n:', err);
    if (loadingTip) {
      loadingTip.textContent = `Init error: ${err.message}`;
      loadingTip.style.color = '#ef4444';
    }
  }

  installHiDpiTextPatch();
  const dims = getSharpGameDimensions();

  const config = {
    type: Phaser.AUTO,
    width: dims.width,
    height: dims.height,
    backgroundColor: 0x060913,
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
    },
    input: {
      activePointers: 4,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [BootScene, MenuScene]
  };

  const game = new Phaser.Game(config);
  installLazySceneRouter(game);
  warmPreloadScenes(game);
  registerServiceWorkerLater();

  // Resize the game canvas smoothly on window resize or mobile orientation change
  const handleViewportChange = () => {
    const next = getSharpGameDimensions();
    game.scale.setGameSize(next.width, next.height);
    game.scale.refresh();
  };
  window.addEventListener('resize', handleViewportChange);
  window.addEventListener('orientationchange', () => setTimeout(handleViewportChange, 150));

  // Workaround for browsers that block AudioContext autoplay.
  const resumeAudio = () => {
    const audioCtx = game.sound?.context;
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    document.removeEventListener('click', resumeAudio);
    document.removeEventListener('keydown', resumeAudio);
  };
  document.addEventListener('click', resumeAudio);
  document.addEventListener('keydown', resumeAudio);
}

startGame();