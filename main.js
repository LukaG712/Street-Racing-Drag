// === Service Worker Registration (PWA Offline Support) ===
// Register after game loads to avoid blocking startup
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    setTimeout(() => {
      navigator.serviceWorker.register('./sw.js').then((registration) => {
        console.log('Service Worker registered:', registration.scope);
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('New version available! Refresh to update.');
            }
          });
        });
      }).catch((err) => {
        console.warn('Service Worker registration failed:', err);
      });
    }, 2000);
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
setInterval(() => {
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
  errorRestart.addEventListener('click', () => {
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
import { initSaveSystem } from './save.js';
import { initI18n, preloadAllLanguages } from './i18n.js';

// Initialize save system and i18n before game starts
(async () => {
  try {
    if (window.updateLoadingProgress) window.updateLoadingProgress(5);
    await initSaveSystem();
    if (window.updateLoadingProgress) window.updateLoadingProgress(15);
    await preloadAllLanguages();
    if (window.updateLoadingProgress) window.updateLoadingProgress(25);
  } catch (err) {
    console.warn('Failed to initialize save/i18n:', err);
    if (loadingTip) {
      loadingTip.textContent = `Init error: ${err.message}`;
      loadingTip.style.color = '#ef4444';
    }
  }
})();

// Log when Phaser is available
console.log('Phaser available:', typeof Phaser !== 'undefined');

const config = {
  type: Phaser.AUTO,
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: 0x0a0f1d,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [BootScene, SaveSelectScene, MenuScene, GarageScene, RaceScene, SettingsScene, TuningScene, TournamentScene, MultiplayerScene, StatisticsScene]
};

const game = new Phaser.Game(config);

// === Animated Scene Transitions ===
// Add fade-in/fade-out transitions between scenes
game.events.on('shutdown', () => {
  // Fade out before scene shutdown
  const camera = game.scene.getActiveScene()?.cameras?.main;
  if (camera) {
    camera.fadeOut(300, 0, 0, 0);
  }
});

// Apply fade-in on scene create
const originalSceneCreate = Phaser.Scene.prototype.create;
Phaser.Scene.prototype.create = function (...args) {
  originalSceneCreate.apply(this, args);
  const camera = this.cameras?.main;
  if (camera && this.scene.key !== 'BootScene') {
    camera.fadeIn(300, 0, 0, 0);
  }
};

// Resize the game canvas when the window size changes
window.addEventListener('resize', () => {
  const { innerWidth, innerHeight } = window;
  game.scale.resize(innerWidth, innerHeight);
});

// Workaround for browsers that block AudioContext autoplay.
// Phaser creates its own AudioContext internally. We resume it after the first user gesture.
const resumeAudio = () => {
  const audioCtx = game.sound.context;
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  // Remove listeners after first resume to avoid overhead
  document.removeEventListener('click', resumeAudio);
  document.removeEventListener('keydown', resumeAudio);
};
document.addEventListener('click', resumeAudio);
document.addEventListener('keydown', resumeAudio);