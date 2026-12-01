// Phaser is available globally via CDN script
import * as save from '../save.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    const prefetched = window.__PREFETCHED_DATA__;
    if (prefetched?.parts && prefetched?.races) {
      this.cache.json.add('parts', prefetched.parts);
      this.cache.json.add('races', prefetched.races);
      if (window.updateLoadingProgress) window.updateLoadingProgress(85);
      return;
    }

    this.load.on('progress', (progress) => {
      const percent = Math.round(65 + progress * 25);
      if (window.updateLoadingProgress) window.updateLoadingProgress(percent);
    });

    this.load.on('loaderror', (file) => {
      console.error('BootScene load error:', file?.type, file?.key, file?.url);
    });

    this.load.json('parts', 'data/parts.json');
    this.load.json('races', 'data/races.json');
  }

  create() {
    this.bootComplete();
  }

  bootComplete() {
    try {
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
      if (this.sound?.setVolume) this.sound.setVolume(volume / 100);

      if (window.updateLoadingProgress) window.updateLoadingProgress(100);
      if (window.hideLoadingScreen) window.hideLoadingScreen();

      this.scene.start('MenuScene');
    } catch (err) {
      console.error('BootScene error:', err);
      if (window.showError) {
        window.showError(`Failed to load game data: ${err.message}`);
      }
    }
  }
}