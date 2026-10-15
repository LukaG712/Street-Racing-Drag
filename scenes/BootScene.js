// Phaser is available globally via CDN script
import * as save from '../save.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Load the parts data for car builder
    this.load.json('parts', 'data/parts.json');
  }

  create() {
    // Store parts data in registry for later use
    const parts = this.cache.json.get('parts');
    this.registry.set('parts', parts);
    // Initialize save data if missing
    const currentMoney = save.getMoney();
    if (currentMoney === 0) {
      save.setMoney(5000);
      save.setOwnedCarIds([parts.cars[0].id]);
      save.setOwnedEngineIds([parts.engines[0].id]);
      save.setInstalledEngineForCar(parts.cars[0].id, parts.engines[0].id);
    }
    // After boot, go to menu
    this.scene.start('MenuScene');
  }
}