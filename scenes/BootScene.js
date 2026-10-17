// Phaser is available globally via CDN script
import * as save from '../save.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    console.log('BootScene preload started');
    // Track loading progress
    this.load.on('progress', (progress) => {
      const percent = Math.round(25 + progress * 55); // 25% base + 55% for assets
      console.log('BootScene progress:', percent);
      if (window.updateLoadingProgress) {
        window.updateLoadingProgress(percent);
      }
    });

    this.load.on('complete', () => {
      console.log('BootScene load complete');
      if (window.updateLoadingProgress) {
        window.updateLoadingProgress(80);
      }
    });

    this.load.on('error', (fileLoadType, key, msg) => {
      console.error('BootScene load error:', fileLoadType, key, msg);
      if (window.updateLoadingProgress) {
        window.updateLoadingProgress(50);
      }
    });

    // Load game data
    this.load.json('parts', 'data/parts.json');
    this.load.json('races', 'data/races.json');
  }

  create() {
    console.log('BootScene create started');
    // Small delay to show 100% before transitioning
    this.time.delayedCall(300, () => {
      this.bootComplete();
    });
  }

  bootComplete() {
    try {
      console.log('BootScene bootComplete started');
      if (window.updateLoadingProgress) window.updateLoadingProgress(90);
      
      // Store parts data in registry for later use
      const parts = this.cache.json.get('parts');
      const races = this.cache.json.get('races');
      this.registry.set('parts', parts);
      this.registry.set('races', races);

      // Initialize save data if missing
      const ownedCars = save.getOwnedCarIds();
      if (ownedCars.length === 0) {
        save.setMoney(5000);
        save.setOwnedCarIds([parts.cars[0].id]);
        save.setOwnedEngineIds([parts.engines[0].id]);
        save.setInstalledEngineForCar(parts.cars[0].id, parts.engines[0].id);
        save.setEngineHealth(parts.cars[0].id, 100);
        save.setCurrentCarId(parts.cars[0].id);
      } else if (!ownedCars.includes(save.getCurrentCarId())) {
        save.setCurrentCarId(ownedCars[0]);
      }

      // Apply saved volume
      const volume = save.getVolume();
      this.sound.setVolume(volume / 100);

      if (window.updateLoadingProgress) window.updateLoadingProgress(100);

      // Hide loading screen and transition to menu
      if (window.hideLoadingScreen) {
        window.hideLoadingScreen();
      }

      // After boot, go to menu
      this.time.delayedCall(400, () => {
        this.scene.start('MenuScene');
      });
    } catch (err) {
      console.error('BootScene error:', err);
      if (window.showError) {
        window.showError(`Failed to load game data: ${err.message}`);
      }
    }
  }
}