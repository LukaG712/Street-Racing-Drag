// Phaser is available globally via CDN script

import * as save from '../save.js';

export default class GarageScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GarageScene' });
  }

  create() {
    this.parts = this.registry.get('parts');
    this.moneyText = this.add.text(10, 10, '', { color: '#fff' });
    this.carsText = this.add.text(10, 40, '', { color: '#fff' });
    this.engineText = this.add.text(10, 70, '', { color: '#fff' });
    this.shopStartY = 120;
    this.updateMoneyDisplay();
    this.updateCarsDisplay();
     this.updateEngineDisplay();
     this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();
    this.createShopButtons();
    this.createSwapButton();
    this.createSwapTurboButton();
    this.createRaceButton();
  }

  updateMoneyDisplay() {
    const money = save.getMoney();
    this.moneyText.setText(`Money: $${money}`);
  }

  updateCarsDisplay() {
    const carIds = save.getOwnedCarIds();
    this.carsText.setText(`Cars: ${carIds.join(', ')}`);
  }

  updateEngineDisplay() {
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) {
      this.engineText.setText('Installed Engine: None');
      return;
    }
    const engineId = save.getInstalledEngineForCar(carIds[0]);
    const engine = this.parts.engines.find(e => e.id === engineId);
    this.engineText.setText(`Installed Engine: ${engine ? engine.name : 'None'}`);
  }

  updateTurboDisplay() {
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) {
      this.turboText = this.add.text(10, 100, 'Installed Turbo: None');
      return;
    }
    const turboId = save.getInstalledTurboForCar(carIds[0]);
    const turbo = this.parts.turbos.find(t => t.id === turboId);
    this.turboText = this.add.text(10, 100, `Installed Turbo: ${turbo ? turbo.name : 'None'}`);
  }
  updateInstalledUpgradesDisplay() {
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) return;
    const carId = carIds[0];
    const slots = ['intake', 'exhaust', 'ECU', 'tires', 'weight', 'finalDrive', 'nitrous'];
    let y = 120;
    slots.forEach(slot => {
      const installedId = save.getInstalledUpgradeForCar(carId, slot);
      const upgrade = this.parts.upgrades.find(u => u.id === installedId);
      const name = upgrade ? `${upgrade.name}` : 'None';
      const txt = this.add.text(200, y, `${slot}: ${name}`);
      y += 20;
    });
  }

   createShopButtons() {
     // Engine shop
     this.parts.engines.forEach((engine, idx) => {
       const btn = this.add.text(10, this.shopStartY + idx * 30, `${engine.name} - $${engine.price}`, {
         color: '#0f0',
         backgroundColor: '#222',
         padding: { x: 5, y: 2 },
       })
         .setInteractive()
         .on('pointerdown', () => this.buyEngine(engine));
     });
     // Turbo shop
     const turboStartY = this.shopStartY + this.parts.engines.length * 30 + 20;
     this.parts.turbos.forEach((turbo, idx) => {
       const btn = this.add.text(10, turboStartY + idx * 30, `${turbo.name} - $${turbo.price}`, {
         color: '#0f0',
         backgroundColor: '#222',
         padding: { x: 5, y: 2 },
       })
         .setInteractive()
         .on('pointerdown', () => this.buyTurbo(turbo));
     });
     // Upgrades shop
     const upgradeStartY = turboStartY + this.parts.turbos.length * 30 + 20;
     this.parts.upgrades.forEach((up, idx) => {
       const btn = this.add.text(10, upgradeStartY + idx * 30, `${up.name} (${up.slot}) - $${up.price}`, {
         color: '#0f0',
         backgroundColor: '#222',
         padding: { x: 5, y: 2 },
       })
         .setInteractive()
         .on('pointerdown', () => this.buyUpgrade(up));
     });
   }

  buyEngine(engine) {
    const current = save.getMoney();
    if (current < engine.price) {
      this.add.text(200, 200, 'Not enough money', { color: '#f00' });
      return;
    }
    const owned = save.getOwnedEngineIds();
    if (!owned.includes(engine.id)) {
      owned.push(engine.id);
      save.setOwnedEngineIds(owned);
    }
    save.setMoney(current - engine.price);
    this.updateMoneyDisplay();
    this.add.text(200, 200, `Bought ${engine.name}`, { color: '#0f0' });
  }
  buyTurbo(turbo) {
    const current = save.getMoney();
    if (current < turbo.price) {
      this.add.text(200, 200, 'Not enough money', { color: '#f00' });
      return;
    }
    const owned = save.getOwnedTurboIds();
    if (!owned.includes(turbo.id)) {
      owned.push(turbo.id);
      save.setOwnedTurboIds(owned);
    }
    // Set installed turbo for the first owned car if none installed yet
    const carIds = save.getOwnedCarIds();
    if (carIds.length > 0) {
      const currentInstalled = save.getInstalledTurboForCar(carIds[0]);
      if (!currentInstalled) {
        save.setInstalledTurboForCar(carIds[0], turbo.id);
      }
    }
    save.setMoney(current - turbo.price);
    this.updateMoneyDisplay();
    this.add.text(200, 200, `Bought ${turbo.name}`, { color: '#0f0' });
  }
  buyUpgrade(upgrade) {
    const current = save.getMoney();
    if (current < upgrade.price) {
      this.add.text(200, 200, 'Not enough money', { color: '#f00' });
      return;
    }
    const owned = save.getOwnedUpgradeIds();
    if (!owned.includes(upgrade.id)) {
      owned.push(upgrade.id);
      save.setOwnedUpgradeIds(owned);
    }
    // Set installed upgrade for the first owned car if none installed yet for that slot
    const carIds = save.getOwnedCarIds();
    if (carIds.length > 0) {
      const installed = save.getInstalledUpgradeForCar(carIds[0], upgrade.slot);
      if (!installed) {
        save.setInstalledUpgradeForCar(carIds[0], upgrade.slot, upgrade.id);
      }
    }
    save.setMoney(current - upgrade.price);
    this.updateMoneyDisplay();
    this.add.text(200, 200, `Bought ${upgrade.name}`, { color: '#0f0' });
    this.updateInstalledUpgradesDisplay();
  }

  createSwapButton() {
    const btn = this.add.text(10, 350, 'Swap Engine', {
      color: '#fff',
      backgroundColor: '#444',
      padding: { x: 5, y: 2 },
    })
      .setInteractive()
      .on('pointerdown', () => this.swapEngine());
  }

  swapEngine() {
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) return;
    const carId = carIds[0];
    const ownedEngines = save.getOwnedEngineIds();
    if (ownedEngines.length === 0) return;
    const currentEngine = save.getInstalledEngineForCar(carId);
    const newEngine = ownedEngines.find(id => id !== currentEngine);
    if (!newEngine) return;
    save.setInstalledEngineForCar(carId, newEngine);
    this.updateEngineDisplay();
    this.add.text(200, 200, 'Engine swapped', { color: '#0f0' });
  }
  swapTurbo() {
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) return;
    const carId = carIds[0];
    const ownedTurbos = save.getOwnedTurboIds();
    if (ownedTurbos.length === 0) return;
    const currentTurbo = save.getInstalledTurboForCar(carId);
    const newTurbo = ownedTurbos.find(id => id !== currentTurbo);
    if (!newTurbo) return;
    save.setInstalledTurboForCar(carId, newTurbo);
    this.updateTurboDisplay();
    this.add.text(200, 200, 'Turbo swapped', { color: '#0f0' });
  }

  createRaceButton() {
    const btn = this.add.text(10, 400, 'Race', {
      color: '#fff',
      backgroundColor: '#0066ff',
      padding: { x: 5, y: 2 },
    })
      .setInteractive()
      .on('pointerdown', () => {
        this.scene.start('RaceScene');
      });
  }
  createSwapTurboButton() {
    const btn = this.add.text(120, 350, 'Swap Turbo', {
      color: '#fff',
      backgroundColor: '#444',
      padding: { x: 5, y: 2 },
    })
      .setInteractive()
      .on('pointerdown', () => this.swapTurbo());
  }
}