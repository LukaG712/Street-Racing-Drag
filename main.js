// === Service Worker Registration (PWA Offline Support) ===
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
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
  });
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
  'Tip: Rain reduces grip - ease off the throttle on corner exits.',
  'Tip: Time Attack mode tests your pure speed - no opponent!',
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
    setTimeout(() => loadingScreen.remove(), 500);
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
  // Also show on loading screen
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
    loadingPercent.textContent = 'ERROR';
    loadingPercent.style.color = '#ef4444';
  }
  if (loadingTip) {
    loadingTip.textContent = msg;
    loadingTip.style.color = '#ef4444';
  }
});

// === Phaser Game Config ===
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import GarageScene from './scenes/GarageScene.js';
import RaceScene from './scenes/RaceScene.js';
import SettingsScene from './scenes/SettingsScene.js';
import TuningScene from './scenes/TuningScene.js';
import TournamentScene from './scenes/TournamentScene.js';
import MultiplayerScene from './scenes/MultiplayerScene.js';
import SaveSelectScene from './scenes/SaveSelectScene.js';
import StatisticsScene from './scenes/StatisticsScene.js';
import DynoScene from './scenes/DynoScene.js';
import SponsorScene from './scenes/SponsorScene.js';
import CrateScene from './scenes/CrateScene.js';
import PinkSlipScene from './scenes/PinkSlipScene.js';
import { initSaveSystem, getLanguage } from './save.js';
import { initI18n, preloadAllLanguages } from './i18n.js';

async function startGame() {
  try {
    if (window.updateLoadingProgress) window.updateLoadingProgress(5);
    await initSaveSystem();
    if (window.updateLoadingProgress) window.updateLoadingProgress(15);
    const savedLang = getLanguage();
    await initI18n(savedLang);
    await preloadAllLanguages();
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    }
    if (window.updateLoadingProgress) window.updateLoadingProgress(25);
  } catch (err) {
    console.warn('Failed to initialize save/i18n:', err);
    if (loadingTip) {
      loadingTip.textContent = `Init error: ${err.message}`;
      loadingTip.style.color = '#ef4444';
    }
  }

  console.log('Phaser available:', typeof Phaser !== 'undefined');

  const config = {
    type: Phaser.AUTO,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: 0x060913,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [BootScene, SaveSelectScene, MenuScene, GarageScene, RaceScene, SettingsScene, TuningScene, TournamentScene, MultiplayerScene, StatisticsScene, DynoScene, SponsorScene, CrateScene, PinkSlipScene]
  };

  const game = new Phaser.Game(config);

  // Resize the game canvas when the window size changes
  window.addEventListener('resize', () => {
    const { innerWidth, innerHeight } = window;
    game.scale.resize(innerWidth, innerHeight);
  });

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