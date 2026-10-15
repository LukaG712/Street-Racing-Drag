// GarageScene.js
// The main garage UI where players can buy/sell cars, manage parts, and navigate to other scenes.
// This file assumes the global `Phaser` object is available via a CDN script tag.
// All data is stored via the `save.js` module.

// Import all helpers from save.js (the module uses CommonJS/ES module syntax).
import * as save from '../save.js';
import { getCurrentCarId, setCurrentCarId } from '../save.js';

export default class GarageScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GarageScene' });
  }

  /**
   * Navigate to the tuning scene for a given car.
   */
  startTuningScene(carId) {
    this.scene.start('TuningScene', { carId });
  }

  create() {
    // Parts are stored in the registry by the DataLoader.
    this.parts = this.registry.get('parts');
    this.shopStartY = 120;

    // UI text objects
    this.moneyText = this.add.text(10, 10, '', { color: '#fff' });
    this.carsText = this.add.text(10, 40, '', { color: '#fff' });
    this.engineText = this.add.text(10, 70, '', { color: '#fff' });
    this.turboText = this.add.text(10, 100, '', { color: '#fff' });
    this.upgradesText = this.add.text(10, 130, '', { color: '#fff' });

    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();

    this.createCarShop();
    this.createSwapButton();
    this.createSwapTurboButton();
    this.createRaceButton();
    this.createSwitchButton();
    this.createRepairButton();
  }

  /**
   * Add a repair button for the current car.
   */
  createRepairButton() {
    if (save.getOwnedCarIds().length === 0) return;
    this.add
      .text(250, 400, 'Repair', {
        color: '#00f',
        backgroundColor: '#222',
        padding: { x: 5, y: 2 },
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        const current = getCurrentCarId();
        if (current) this.repairEngine(current);
      });
  }

  /**
   * Repair the engine of a car. Deducts a fixed amount of money.
   */
  repairEngine(carId) {
    const repairCost = 2000;
    if (!save.getOwnedCarIds().includes(carId)) return;
    if (save.getEngineHealth(carId) >= 100) {
      this.add.text(200, 200, 'Engine does not need repair', { color: '#ff0' });
      return;
    }
    const currentMoney = save.getMoney();
    if (currentMoney < repairCost) {
      this.add.text(200, 200, 'Not enough money to repair', {
        color: '#f00',
      });
      return;
    }
    save.setEngineHealth(carId, 100);
    save.setMoney(currentMoney - repairCost);
    this.updateMoneyDisplay();
    this.add.text(200, 200, `Repaired engine for $${repairCost}`, {
      color: '#0f0',
    });
  }

  /**
   * Update the displayed money.
   */
  updateMoneyDisplay() {
    const money = save.getMoney();
    this.moneyText.setText(`Money: $${money}`);
  }

  /**
   * Update the list of owned cars.
   */
  updateCarsDisplay() {
    const carIds = save.getOwnedCarIds();
    const carNames = carIds.map((id) => {
      const car = this.parts.cars.find((c) => c.id === id);
      return car ? car.name : `#${id}`;
    });
    const current = getCurrentCarId();
    const display = carNames
      .map((name, idx) => {
        const id = carIds[idx];
        return id === current ? `> ${name} <` : name;
      })
      .join(', ');
    this.carsText.setText(`Cars: ${display}`);
  }

  /**
   * Update the currently installed engine display.
   */
  updateEngineDisplay() {
    const current = getCurrentCarId();
    if (!current) {
      this.engineText.setText('Installed Engine: None');
      return;
    }
    const engineId = save.getInstalledEngineForCar(current);
    const engine = this.parts.engines.find((e) => e.id === engineId);
    this.engineText.setText(`Installed Engine: ${engine ? engine.name : 'None'}`);
  }

  /**
   * Update the currently installed turbo display.
   */
  updateTurboDisplay() {
    const current = getCurrentCarId();
    if (!current) {
      this.turboText.setText('Installed Turbo: None');
      return;
    }
    const turboId = save.getInstalledTurboForCar(current);
    const turbo = this.parts.turbos.find((t) => t.id === turboId);
    this.turboText.setText(`Installed Turbo: ${turbo ? turbo.name : 'None'}`);
  }

  /**
   * Update the display of installed upgrades.
   */
  updateInstalledUpgradesDisplay() {
    const current = getCurrentCarId();
    if (!current) {
      this.upgradesText.setText('Installed Upgrades: None');
      return;
    }
    const slots = [
      'intake',
      'exhaust',
      'ECU',
      'tires',
      'weight',
      'finalDrive',
      'nitrous',
    ];
    const upgrades = slots.map((slot) => {
      const id = save.getInstalledUpgradeForCar(current, slot);
      const upgrade = this.parts.upgrades.find((u) => u.id === id);
      return upgrade ? `${slot}: ${upgrade.name}` : `${slot}: None`;
    });
    this.upgradesText.setText(`Installed Upgrades: ${upgrades.join(', ')}`);
  }

  /**
   * Create the car shop UI.
   */
  createCarShop() {
    const startY = this.shopStartY;
    this.carShopItems = new Map();
    this.parts.cars.forEach((car, index) => {
      const column = Math.floor(index / 6);
      const row = index % 6;
      const x = 10 + column * 400;
      const y = startY + row * 30;
      const btn = this.add
        .text(x, y, '', {
          color: '#0f0',
          backgroundColor: '#222',
          padding: { x: 5, y: 2 },
        })
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.buyCar(car));
      this.carShopItems.set(car.id, { car, x, y, button: btn });
    });
    this.refreshCarShop();
  }

  refreshCarShop() {
    const ownedCars = save.getOwnedCarIds();
    this.carShopItems.forEach((item, carId) => {
      const owned = ownedCars.includes(carId);
      item.button
        .setText(owned ? `${item.car.name} - Owned` : `${item.car.name} - $${item.car.price}`)
        .setStyle({ color: owned ? '#aaa' : '#0f0' });
      if (owned && !item.tuneButton) {
        item.tuneButton = this.add
          .text(item.x + 200, item.y, 'Tune', {
            color: '#ff0',
            backgroundColor: '#222',
            padding: { x: 5, y: 2 },
          })
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.startTuningScene(item.car.id));
        item.sellButton = this.add
          .text(item.x + 260, item.y, 'Sell', {
            color: '#f00',
            backgroundColor: '#222',
            padding: { x: 5, y: 2 },
          })
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.sellCar(item.car));
      } else if (!owned && item.tuneButton) {
        item.tuneButton.destroy();
        item.sellButton.destroy();
        item.tuneButton = null;
        item.sellButton = null;
      }
    });
  }

  /**
   * Create the button to swap the installed engine.
   */
  createSwapButton() {
    this.add
      .text(10, 350, 'Swap Engine', {
        color: '#fff',
        backgroundColor: '#444',
        padding: { x: 5, y: 2 },
      })
      .setInteractive()
      .on('pointerdown', () => this.swapEngine());
  }

  /**
   * Swap the installed engine to the first available alternative.
   */
  swapEngine() {
    const SWAP_FEE = 200;
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) return;
    const carId = getCurrentCarId() || carIds[0];
    const ownedEngines = save.getOwnedEngineIds();
    if (ownedEngines.length === 0) return;
    const currentEngine = save.getInstalledEngineForCar(carId);
    const newEngine = ownedEngines
      .filter((id) => id !== currentEngine)
      .map((id) => this.parts.engines.find((engine) => engine.id === id))
      .find((engine) => engine
        && (!engine.compatible_cars || engine.compatible_cars.includes(carId)));
    if (!newEngine) {
      this.add.text(200, 200, 'Engine does not fit this car', { color: '#f00' });
      return;
    }
    const money = save.getMoney();
    if (money < SWAP_FEE) {
      this.add.text(200, 200, 'Not enough money for swap fee', { color: '#f00' });
      return;
    }
    save.setMoney(money - SWAP_FEE);
    save.setInstalledEngineForCar(carId, newEngine.id);
    this.updateMoneyDisplay();
    this.updateEngineDisplay();
    this.add.text(200, 200, `Engine swapped (fee $${SWAP_FEE})`, { color: '#0f0' });
  }

  /**
   * Create the button to swap the installed turbo.
   */
  createSwapTurboButton() {
    this.add
      .text(120, 350, 'Swap Turbo', {
        color: '#fff',
        backgroundColor: '#444',
        padding: { x: 5, y: 2 },
      })
      .setInteractive()
      .on('pointerdown', () => this.swapTurbo());
  }

  /**
   * Swap the installed turbo to the first available alternative.
   */
  swapTurbo() {
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) return;
    const carId = getCurrentCarId() || carIds[0];
    const ownedTurbos = save.getOwnedTurboIds();
    if (ownedTurbos.length === 0) return;
    const currentTurbo = save.getInstalledTurboForCar(carId);
    const newTurboId = ownedTurbos.find((id) => id !== currentTurbo);
    if (!newTurboId) return;
    save.setInstalledTurboForCar(carId, newTurboId);
    this.updateTurboDisplay();
    this.add.text(200, 200, 'Turbo swapped', { color: '#0f0' });
  }

  /**
   * Create the race button.
   */
  createRaceButton() {
    this.add
      .text(10, 400, 'Race', {
        color: '#fff',
        backgroundColor: '#0066ff',
        padding: { x: 5, y: 2 },
      })
      .setInteractive()
      .on('pointerdown', () => this.scene.start('RaceScene'));
  }

  /**
   * Create the button to switch to the next owned car.
   */
  createSwitchButton() {
    this.add
      .text(250, 350, 'Next Car', {
        color: '#fff',
        backgroundColor: '#444',
        padding: { x: 5, y: 2 },
      })
      .setInteractive()
      .on('pointerdown', () => this.switchCar());
  }

  /**
   * Switch to the next owned car in the list.
   */
  switchCar() {
    const owned = save.getOwnedCarIds();
    if (owned.length === 0) return;
    let current = getCurrentCarId();
    if (!current) {
      setCurrentCarId(owned[0]);
      return;
    }
    const idx = owned.indexOf(current);
    const next = owned[(idx + 1) % owned.length];
    setCurrentCarId(next);
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();
  }

  /**
   * Purchase a car if the player has enough money.
   */
  buyCar(car) {
    if (save.getOwnedCarIds().includes(car.id)) {
      return;
    }
    if (!Number.isFinite(car.price) || car.price < 0) {
      throw new Error(`Invalid price for car ${car.id}`);
    }
    const defaultEngine = this.parts.engines.find((engine) => engine.id === car.defaultEngine);
    if (!defaultEngine || (defaultEngine.compatible_cars
      && !defaultEngine.compatible_cars.includes(car.id))) {
      throw new Error(`No compatible default engine for car ${car.id}`);
    }
    const currentMoney = save.getMoney();
    if (currentMoney < car.price) {
      this.add.text(200, 200, 'Not enough money', { color: '#f00' });
      return;
    }
    const owned = save.getOwnedCarIds();
    if (!owned.includes(car.id)) {
      owned.push(car.id);
      save.setOwnedCarIds(owned);
    }
    // set default engine
    save.setInstalledEngineForCar(car.id, defaultEngine.id);
    const ownedEngines = save.getOwnedEngineIds();
    if (!ownedEngines.includes(defaultEngine.id)) {
      ownedEngines.push(defaultEngine.id);
      save.setOwnedEngineIds(ownedEngines);
    }
    // initialize engine health
    save.setEngineHealth(car.id, 100);
    // set as current car if none set
    if (!getCurrentCarId()) {
      setCurrentCarId(car.id);
    }
    // Deduct money
    save.setMoney(currentMoney - car.price);
    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();
    this.refreshCarShop();
    this.add.text(200, 200, `Bought ${car.name}`, { color: '#0f0' });
  }

  /**
   * Sell a car.
   */
  sellCar(car) {
    const ownedCars = save.getOwnedCarIds();
    if (!ownedCars.includes(car.id)) {
      return;
    }
    if (ownedCars.length <= 1) {
      this.add.text(200, 200, 'Cannot sell the last car', { color: '#f00' });
      return;
    }
    const confirmSale = window.confirm(`Sell ${car.name} for money?`);
    if (!confirmSale) return;
    const partsValue = this.calculateInstalledPartsValue(car.id);
    const sellPrice = Math.round(car.price * 0.7 + partsValue * 0.5);
    const currentMoney = save.getMoney();
    save.setMoney(currentMoney + sellPrice);
    const newOwned = ownedCars.filter((id) => id !== car.id);
    save.setOwnedCarIds(newOwned);
    if (getCurrentCarId() === car.id) {
      if (newOwned.length > 0) setCurrentCarId(newOwned[0]);
      else setCurrentCarId(null);
    }
    save.setInstalledEngineForCar(car.id, null);
    save.setInstalledTurboForCar(car.id, null);
    save.setEngineHealth(car.id, 0);
    const slots = [
      'intake',
      'exhaust',
      'ECU',
      'tires',
      'weight',
      'finalDrive',
      'nitrous',
    ];
    slots.forEach((slot) =>
      save.setInstalledUpgradeForCar(car.id, slot, null)
    );
    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();
    this.refreshCarShop();
    this.add.text(200, 200, `Sold ${car.name} for $${sellPrice}`, { color: '#0f0' });
  }

  /**
   * Helper to sum prices of all installed parts for a car.
   */
  calculateInstalledPartsValue(carId) {
    let value = 0;
    const engineId = save.getInstalledEngineForCar(carId);
    if (engineId) {
      const engine = this.parts.engines.find((e) => e.id === engineId);
      if (engine) value += engine.price;
    }
    const turboId = save.getInstalledTurboForCar(carId);
    if (turboId) {
      const turbo = this.parts.turbos.find((t) => t.id === turboId);
      if (turbo) value += turbo.price;
    }
    const slots = [
      'intake',
      'exhaust',
      'ECU',
      'tires',
      'weight',
      'finalDrive',
      'nitrous',
    ];
    slots.forEach((slot) => {
      const upgradeId = save.getInstalledUpgradeForCar(carId, slot);
      if (upgradeId) {
        const upgrade = this.parts.upgrades.find((u) => u.id === upgradeId);
        if (upgrade) value += upgrade.price;
      }
    });
    return value;
  }
}
