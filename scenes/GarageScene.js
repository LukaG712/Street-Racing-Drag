// Phaser is available globally via CDN script

import * as save from '../save.js';
import { getCurrentCarId, setCurrentCarId } from '../save.js';

export default class GarageScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GarageScene' });
  }

  startTuningScene(carId) {
    this.scene.start('TuningScene', { carId });
  }
  create() {
    this.parts = this.registry.get('parts');
    this.moneyText = this.add.text(10, 10, '', { color: '#fff' });
    this.carsText = this.add.text(10, 40, '', { color: '#fff' });
    this.engineText = this.add.text(10, 70, '', { color: '#fff' });
    this.shopStartY = 120;
    this.updateMoneyDisplay();
      this.updateEngineDisplay();
      this.updateTurboDisplay();
      this.updateInstalledUpgradesDisplay();
    this.updateInstalledUpgradesDisplay();
     this.createSwapButton();
     this.createCarShop();
     this.createSwapTurboButton();
     this.createRaceButton();
    this.createSwitchButton();
    this.createCarShop();
    this.addRepairButton();
  }

  // --- Repair functionality ---
  repairEngine(carId) {
    const repairCost = 2000; // fixed cost
    const currentMoney = save.getMoney();
    if (currentMoney < repairCost) {
      this.add.text(200, 200, 'Not enough money to repair', { color: '#f00' });
      return;
    }
    // Reset engine health to full
    save.setEngineHealth(carId, 100);
    // Deduct cost
    save.setMoney(currentMoney - repairCost);
    this.updateMoneyDisplay();
    this.add.text(200, 200, `Repaired engine for $${repairCost}`, { color: '#0f0' });
  }

  // Add a repair button for the current car
  addRepairButton() {
    const current = getCurrentCarId();
    if (!current) return;
    const btn = this.add.text(260, 200, 'Repair', {
      color: '#00f',
      backgroundColor: '#222',
      padding: { x: 5, y: 2 },
    })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.repairEngine(current));
  }

  updateMoneyDisplay() {
    const money = save.getMoney();
    this.moneyText.setText(`Money: $${money}`);
  }

  updateCarsDisplay() {
    const carIds = save.getOwnedCarIds();
    const carNames = carIds.map(id => {
      const car = this.parts.cars.find(c => c.id === id);
      return car ? car.name : `#${id}`;
    });
    const current = getCurrentCarId();
    const display = carNames.map((name, idx) => {
      const id = carIds[idx];
      return id === current ? `> ${name} <` : name;
    }).join(', ');
    this.carsText.setText(`Cars: ${display}`);
  }

  updateEngineDisplay() {
    const current = getCurrentCarId();
    if (!current) {
      this.engineText.setText('Installed Engine: None');
      return;
    }
    const engineId = save.getInstalledEngineForCar(current);
    const engine = this.parts.engines.find(e => e.id === engineId);
    this.engineText.setText(`Installed Engine: ${engine ? engine.name : 'None'}`);
  }

  updateTurboDisplay() {
    const current = getCurrentCarId();
    if (!current) {
      this.turboText = this.add.text(10, 100, 'Installed Turbo: None');
      return;
    }
    const turboId = save.getInstalledTurboForCar(current);
    const turbo = this.parts.turbos.find(t => t.id === turboId);
    this.turboText = this.add.text(10, 100, `Installed Turbo: ${turbo ? turbo.name : 'None'}`);
  }
  updateInstalledUpgradesDisplay() {
    const current = getCurrentCarId();
    if (!current) return;
    const carId = current;
    const slots = ['intake', 'exhaust', 'ECU', 'tires', 'weight', 'finalDrive', 'nitrous'];
    let y = 120;
    slots.forEach(slot => {
      const installedId = save.getInstalledUpgradeForCar(carId, slot);
      const upgrade = this.parts.upgrades.find(u => u.id === installedId);
      const name = upgrade ? `${upgrade.name}` : 'None';
      const txt = this.add.text(200, y, `${slot}: ${name}`);
      y += 20;
    });
  createShopButtons() {
    const current = getCurrentCarId();
    if (!current) return;
    const compatibleEngines = this.parts.engines.filter(e => e.compatible_cars && e.compatible_cars.includes(current));
    compatibleEngines.forEach((engine, idx) => {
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
     const current = getCurrentCarId();
     if (!current) {
       this.add.text(200, 200, 'Select a car first', { color: '#f00' });
       return;
     }
     if (!engine.compatible_cars || !engine.compatible_cars.includes(current)) {
       this.add.text(200, 200, 'Engine does not fit this car', { color: '#f00' });
       return;
     }
     const money = save.getMoney();
     if (money < engine.price) {
       this.add.text(200, 200, 'Not enough money', { color: '#f00' });
       return;
     }
     const owned = save.getOwnedEngineIds();
     if (!owned.includes(engine.id)) {
       owned.push(engine.id);
       save.setOwnedEngineIds(owned);
     }
     save.setMoney(money - engine.price);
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
     const SWAP_FEE = 200;
     const carIds = save.getOwnedCarIds();
     if (carIds.length === 0) return;
     const carId = carIds[0];
     const ownedEngines = save.getOwnedEngineIds();
     if (ownedEngines.length === 0) return;
     const currentEngine = save.getInstalledEngineForCar(carId);
     const newEngineId = ownedEngines.find(id => id !== currentEngine);
     if (!newEngineId) return;
     const newEngine = this.parts.engines.find(e => e.id === newEngineId);
     if (!newEngine) return;
     // Check compatibility
     if (!newEngine.compatible_cars || !newEngine.compatible_cars.includes(carId)) {
       this.add.text(200, 200, 'Engine does not fit this car', { color: '#f00' });
       return;
     }
     const money = save.getMoney();
     if (money < SWAP_FEE) {
       this.add.text(200, 200, 'Not enough money for swap fee', { color: '#f00' });
       return;
     }
     save.setMoney(money - SWAP_FEE);
     save.setInstalledEngineForCar(carId, newEngineId);
     this.updateEngineDisplay();
     this.add.text(200, 200, `Engine swapped (fee $${SWAP_FEE})`, { color: '#0f0' });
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

  // New: Car shop UI
    this.parts.cars.forEach((car, idx) => {
      const owned = save.getOwnedCarIds().includes(car.id);
      const label = owned ? `${car.name} - Owned` : `${car.name} - $${car.price}`;
      const btn = this.add.text(10, startY + idx * 30, label, {
      const label = owned ? `${car.name} - Owned` : `${car.name} - $${car.price}`;
      const btn = this.add.text(10, startY + idx * 30, label, {
        color: owned ? '#aaa' : '#0f0',
        backgroundColor: '#222',
        padding: { x: 5, y: 2 },
      })
      // Tune button for owned cars
      if (owned) {
        const tuneBtn = this.add.text(200, startY + idx * 30, 'Tune', {
          color: '#ff0',
          backgroundColor: '#222',
          padding: { x: 5, y: 2 },
        })
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.startTuningScene(car.id));
      }
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => { if (!owned) this.buyCar(car); });
      // If the car is owned, add a Sell button
      if (owned) {
        const sellBtn = this.add.text(200, startY + idx * 30, 'Sell', {
          color: '#f00',
          backgroundColor: '#222',
          padding: { x: 5, y: 2 },
        })
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.sellCar(car));
      }
    });
  }

  // --- Selling logic ---------------------------------------------------
  sellCar(car) {
    const ownedCars = save.getOwnedCarIds();
    if (ownedCars.length <= 1) {
      this.add.text(200, 200, 'Cannot sell the last car', { color: '#f00' });
      return;
    }
    const confirmSale = window.confirm(`Sell ${car.name} for money?`);
    if (!confirmSale) return;
    // Calculate parts value
    const partsValue = this.calculateInstalledPartsValue(car.id);
    const sellPrice = Math.round(car.price * 0.7 + partsValue * 0.5);
    const currentMoney = save.getMoney();
    save.setMoney(currentMoney + sellPrice);
    // Remove car from owned list
    const newOwned = ownedCars.filter(id => id !== car.id);
    save.setOwnedCarIds(newOwned);
    // If the sold car was the current car, switch to a new one
    if (getCurrentCarId() === car.id) {
      if (newOwned.length > 0) {
        setCurrentCarId(newOwned[0]);
      } else {
        setCurrentCarId(null);
      }
    }
     // Remove installed parts for this car
     save.setInstalledEngineForCar(car.id, null);
     save.setInstalledTurboForCar(car.id, null);
     // Remove engine health entry
     save.setEngineHealth(car.id, 0);
    // Remove all upgrades for this car
    const slots = ['intake', 'exhaust', 'ECU', 'tires', 'weight', 'finalDrive', 'nitrous'];
    slots.forEach(slot => save.setInstalledUpgradeForCar(car.id, slot, null));
    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();
    this.add.text(200, 200, `Sold ${car.name} for $${sellPrice}`, { color: '#0f0' });
  }

  // Helper to sum prices of all installed parts for a car
  calculateInstalledPartsValue(carId) {
    let value = 0;
    const engineId = save.getInstalledEngineForCar(carId);
    if (engineId) {
      const engine = this.parts.engines.find(e => e.id === engineId);
      if (engine) value += engine.price;
    }
    const turboId = save.getInstalledTurboForCar(carId);
    if (turboId) {
      const turbo = this.parts.turbos.find(t => t.id === turboId);
      if (turbo) value += turbo.price;
    }
    const slots = ['intake', 'exhaust', 'ECU', 'tires', 'weight', 'finalDrive', 'nitrous'];
    slots.forEach(slot => {
      const upgradeId = save.getInstalledUpgradeForCar(carId, slot);
      if (upgradeId) {
        const upgrade = this.parts.upgrades.find(u => u.id === upgradeId);
        if (upgrade) value += upgrade.price;
      }
    });
    return value;
  }

  buyCar(car) {
    const current = save.getMoney();
    if (current < car.price) {
      this.add.text(200, 200, 'Not enough money', { color: '#f00' });
      return;
    }
    const owned = save.getOwnedCarIds();
    if (!owned.includes(car.id)) {
      owned.push(car.id);
      save.setOwnedCarIds(owned);
    }
    // set default engine
    save.setInstalledEngineForCar(car.id, car.defaultEngine);
    // initialize engine health
    save.setEngineHealth(car.id, 100);
    // set as current car if none set
    if (!getCurrentCarId()) {
      setCurrentCarId(car.id);
    }
    // Deduct money
    save.setMoney(current - car.price);
    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();
    this.add.text(200, 200, `Bought ${car.name}`, { color: '#0f0' });
  }

  // Switch between owned cars
  createSwitchButton() {
    const btn = this.add.text(250, 350, 'Next Car', {
      color: '#fff',
      backgroundColor: '#444',
      padding: { x: 5, y: 2 },
    })
      .setInteractive()
      .on('pointerdown', () => this.switchCar());
  }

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
}