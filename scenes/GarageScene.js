// GarageScene.js
// Modern automotive workshop & showroom UI where players manage cars, engines, turbos, and upgrades.
// Uses global Phaser from the script tag and save.js for persistence.

import * as save from '../save.js';
import { getCurrentCarId, setCurrentCarId } from '../save.js';
import { GarageWorkshop } from '../garageWorkshop.js';

export default class GarageScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GarageScene' });
  }

  startTuningScene(carId) {
    this.scene.start('TuningScene', { carId });
  }

  create() {
    this.parts = this.registry.get('parts');

    // 1. Workshop Environment & Showroom Pedestal
    this.workshop = new GarageWorkshop(this);
    this.workshop.create();
    this.events.once('shutdown', () => {
      if (this.workshop) this.workshop.destroy();
    });

    // 2. Build UI Panels
    this.createHeader();
    this.createStatusCard();
    this.createCarShop();
    this.createUpgradeShop();
    this.createBottomDock();

    // 3. Update Displays and Initial Car Model
    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();

    const curCar = getCurrentCarId();
    if (this.workshop && curCar) {
      this.workshop.updateCar(curCar);
    }
  }

  createHeader() {
    const { width } = this.cameras.main;
    const bar = this.add.graphics();
    bar.fillStyle(0x090d16, 0.88);
    bar.fillRect(0, 0, width, 48);
    bar.lineStyle(1, 0x1e293b, 1);
    bar.lineBetween(0, 48, width, 48);

    // Menu button
    const menuBtn = this.add.text(70, 24, '◀ MENU', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#0f172a',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    menuBtn.on('pointerdown', () => this.scene.start('MenuScene'));
    menuBtn.on('pointerover', () => menuBtn.setStyle({ color: '#ffffff', backgroundColor: '#1e293b' }));
    menuBtn.on('pointerout', () => menuBtn.setStyle({ color: '#38bdf8', backgroundColor: '#0f172a' }));

    // Bank Account Text Badge
    this.moneyText = this.add.text(width - 25, 24, '', {
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(1, 0.5);
  }

  createStatusCard() {
    const card = this.add.graphics();
    card.fillStyle(0x0a0f1d, 0.88);
    card.fillRoundedRect(20, 60, 310, 235, 8);
    card.lineStyle(1, 0x1e293b, 1);
    card.strokeRoundedRect(20, 60, 310, 235, 8);

    this.add.text(175, 75, 'ACTIVE VEHICLE SPECS', {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    this.carsText = this.add.text(35, 96, '', { fontSize: '13px', color: '#e2e8f0', wordWrap: { width: 280 } });
    this.engineText = this.add.text(35, 126, '', { fontSize: '12px', color: '#facc15', wordWrap: { width: 280 } });
    this.turboText = this.add.text(35, 168, '', { fontSize: '12px', color: '#c084fc', wordWrap: { width: 280 } });
    this.upgradesText = this.add.text(35, 196, '', { fontSize: '11px', color: '#94a3b8', wordWrap: { width: 280 } });
    this.healthText = this.add.text(35, 260, '', { fontSize: '12px', fontStyle: 'bold', color: '#22c55e' });
  }

  createCarShop() {
    const { width } = this.cameras.main;
    const shopX = Math.max(width - 330, 560);
    const shopY = 60;

    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.88);
    bg.fillRoundedRect(shopX - 10, shopY, 320, 235, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(shopX - 10, shopY, 320, 235, 8);

    this.add.text(shopX + 150, shopY + 15, 'CAR SHOWROOM', {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    this.carShopItems = new Map();
    this.parts.cars.forEach((car, index) => {
      if (index > 7) return; // Keep visible items clean
      const y = shopY + 36 + index * 24;
      const btn = this.add.text(shopX + 6, y, '', {
        fontSize: '11px',
        color: '#22c55e'
      }).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.buyCar(car));
      this.carShopItems.set(car.id, { car, x: shopX + 6, y, button: btn });
    });
    this.refreshCarShop();
  }

  refreshCarShop() {
    const ownedCars = save.getOwnedCarIds();
    this.carShopItems.forEach((item, carId) => {
      const owned = ownedCars.includes(carId);
      item.button
        .setText(owned ? `${item.car.name} (Owned)` : `${item.car.name} - $${item.car.price}`)
        .setStyle({ color: owned ? '#94a3b8' : '#22c55e' });

      if (owned && !item.tuneButton) {
        item.tuneButton = this.add.text(item.x + 195, item.y, 'Tune', {
          fontSize: '11px',
          color: '#facc15'
        }).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.startTuningScene(item.car.id));

        item.sellButton = this.add.text(item.x + 245, item.y, 'Sell', {
          fontSize: '11px',
          color: '#ef4444'
        }).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.sellCar(item.car));
      } else if (!owned && item.tuneButton) {
        item.tuneButton.destroy();
        item.sellButton.destroy();
        item.tuneButton = null;
        item.sellButton = null;
      }
    });
  }

  createBottomDock() {
    const { width, height } = this.cameras.main;
    const dockY = Math.max(420, height - 55);
    const cx = width / 2;

    this.createDockButton(cx - 240, dockY, '🏁 RACE', '#38bdf8', '#0284c7', () => {
      this.scene.start('RaceScene');
    });

    this.createDockButton(cx - 120, dockY, '🔄 NEXT CAR', '#e2e8f0', '#1e293b', () => {
      this.switchCar();
    });

    this.createDockButton(cx, dockY, '⚡ SWAP ENGINE', '#facc15', '#1e293b', () => {
      this.swapEngine();
    });

    this.createDockButton(cx + 120, dockY, '🌀 SWAP TURBO', '#c084fc', '#1e293b', () => {
      this.swapTurbo();
    });

    this.createDockButton(cx + 240, dockY, '🛠️ REPAIR', '#ef4444', '#1e293b', () => {
      const current = getCurrentCarId();
      if (current) this.repairEngine(current);
    });
  }

  createDockButton(x, y, text, textColor, bgColor, onClick) {
    const btn = this.add.text(x, y, text, {
      fontSize: '12px',
      fontStyle: 'bold',
      color: textColor,
      backgroundColor: bgColor,
      padding: { x: 12, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', onClick);
    btn.on('pointerover', () => btn.setAlpha(0.85));
    btn.on('pointerout', () => btn.setAlpha(1));
    return btn;
  }

  showNotification(text, color = '#22c55e') {
    if (this.notifText) this.notifText.destroy();
    const { width } = this.cameras.main;
    this.notifText = this.add.text(width / 2, 88, text, {
      fontSize: '13px',
      fontStyle: 'bold',
      color: color,
      backgroundColor: '#030712',
      padding: { x: 14, y: 6 }
    }).setOrigin(0.5);
    this.time.delayedCall(2500, () => {
      if (this.notifText) {
        this.notifText.destroy();
        this.notifText = null;
      }
    });
  }

  repairEngine(carId) {
    const repairCost = 2000;
    if (!save.getOwnedCarIds().includes(carId)) return;
    if (save.getEngineHealth(carId) >= 100) {
      this.showNotification('Engine is in perfect condition', '#38bdf8');
      return;
    }
    const currentMoney = save.getMoney();
    if (currentMoney < repairCost) {
      this.showNotification('Not enough money to repair ($2,000)', '#ef4444');
      return;
    }
    save.setEngineHealth(carId, 100);
    save.setMoney(currentMoney - repairCost);
    this.updateMoneyDisplay();
    this.updateEngineDisplay();
    this.showNotification(`Repaired engine for $${repairCost}`, '#22c55e');
  }

  updateMoneyDisplay() {
    const money = save.getMoney();
    this.moneyText.setText(`💰 $${money.toLocaleString()}`);
  }

  updateCarsDisplay() {
    const carIds = save.getOwnedCarIds();
    const current = getCurrentCarId();
    const currentCar = this.parts.cars.find(c => c.id === current);
    const carNames = carIds.map(id => {
      const car = this.parts.cars.find(c => c.id === id);
      return car ? (id === current ? `[ ${car.name} ]` : car.name) : `#${id}`;
    });
    this.carsText.setText(`Current Car: ${currentCar ? currentCar.name : 'None'}\nGarage: ${carNames.join(', ')}`);
  }

  updateEngineDisplay() {
    const current = getCurrentCarId();
    if (!current) {
      this.engineText.setText('Installed Engine: None');
      return;
    }
    const engineId = save.getInstalledEngineForCar(current);
    const engine = this.parts.engines.find((e) => e.id === engineId);
    const typeBadge = engine && engine.type ? `[${engine.type}] ` : '';
    this.engineText.setText(`Engine: ${typeBadge}${engine ? engine.name : 'None'}\nPower: ${engine ? engine.power : 0} HP | Redline: ${engine ? engine.redline : 0}`);
    const health = save.getEngineHealth(current);
    if (this.healthText) {
      this.healthText.setText(`Health: ${health}% ${health < 40 ? '(NEEDS REPAIR)' : '(OK)'}`);
      this.healthText.setStyle({ color: health > 70 ? '#22c55e' : (health > 30 ? '#facc15' : '#ef4444') });
    }
  }

  updateTurboDisplay() {
    const current = getCurrentCarId();
    if (!current) {
      this.turboText.setText('Installed Turbo: None');
      return;
    }
    const turboId = save.getInstalledTurboForCar(current);
    const turbo = this.parts.turbos.find((t) => t.id === turboId);
    this.turboText.setText(`Turbo: ${turbo ? `${turbo.name} (x${turbo.powerMultiplier} Boost)` : 'Naturally Aspirated'}`);
  }

  updateInstalledUpgradesDisplay() {
    const current = getCurrentCarId();
    if (!current) {
      this.upgradesText.setText('Upgrades: None');
      return;
    }
    const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
      'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
      'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
    const active = [];
    slots.forEach((slot) => {
      const id = save.getInstalledUpgradeForCar(current, slot);
      const upgrade = this.parts.upgrades.find((u) => u.id === id);
      if (upgrade) active.push(`${slot}: ${upgrade.name}`);
    });
    this.upgradesText.setText(`Upgrades (${active.length}/${slots.length}): ${active.length > 0 ? active.join(', ') : 'Stock'}`);
  }

  createUpgradeShop() {
    const { width, height } = this.cameras.main;
    const shopX = 340;
    const shopY = 310;
    const shopW = 300;
    const shopH = 200;

    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.88);
    bg.fillRoundedRect(shopX, shopY, shopW, shopH, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(shopX, shopY, shopW, shopH, 8);
    this.add.text(shopX + shopW / 2, shopY + 14, 'UPGRADE SHOP', {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    const current = getCurrentCarId();
    if (!current) {
      this.add.text(shopX + 15, shopY + 34, 'No car selected', { fontSize: '11px', color: '#94a3b8' });
      return;
    }

    const ownedUpgrades = save.getOwnedUpgradeIds();
    const installedUpgrades = {};
    const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
      'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
      'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
    slots.forEach((slot) => {
      const id = save.getInstalledUpgradeForCar(current, slot);
      if (id) installedUpgrades[slot] = id;
    });

    let y = shopY + 34;
    const slotLabels = {
      intake: 'Intake', exhaust: 'Exhaust', ECU: 'ECU',
      engineInternal: 'Engine Internal', forcedInduction: 'Forced Induction',
      fuelSystem: 'Fuel System', engineManagement: 'Engine Mgmt',
      flywheel: 'Flywheel', transmission: 'Transmission', tires: 'Tires',
      weight: 'Weight Reduction', suspension: 'Suspension', aero: 'Aero',
      brakes: 'Brakes', finalDrive: 'Final Drive', nitrous: 'Nitrous'
    };

    this.upgradeShopButtons = [];
    slots.forEach((slot) => {
      const installedId = installedUpgrades[slot];
      const available = this.parts.upgrades.filter(u => u.slot === slot);
      if (available.length === 0) return;
      const nextUpgrade = available.find(u => !installedId || u.id > installedId);
      if (!nextUpgrade) return;

      const alreadyOwned = ownedUpgrades.includes(nextUpgrade.id);
      const cost = alreadyOwned ? 500 : nextUpgrade.price; // install fee if already owned
      const money = save.getMoney();
      const canAfford = money >= cost;

      const btnY = y;
      const label = slotLabels[slot] || slot;
      const btnText = `${label}: ${nextUpgrade.name} - $${cost}`;
      const btn = this.add.text(shopX + 10, btnY, btnText, {
        fontSize: '10px',
        color: canAfford ? '#22c55e' : '#ef4444',
        backgroundColor: '#0f172a',
        padding: { x: 4, y: 2 }
      }).setInteractive({ useHandCursor: true });

      if (canAfford) {
        btn.on('pointerdown', () => this.buyUpgrade(current, slot, nextUpgrade.id));
      }

      btn.on('pointerover', () => btn.setAlpha(0.8));
      btn.on('pointerout', () => btn.setAlpha(1));

      this.upgradeShopButtons.push(btn);
      y += 18;
    });
  }

  refreshUpgradeShop() {
    if (this.upgradeShopButtons) {
      this.upgradeShopButtons.forEach(b => b.destroy());
      this.upgradeShopButtons = [];
    }
    this.createUpgradeShop();
    this.updateInstalledUpgradesDisplay();
  }

  buyUpgrade(carId, slot, upgradeId) {
    if (save.getInstalledUpgradeForCar(carId, slot) === upgradeId) {
      this.showNotification('Already installed', '#38bdf8');
      return;
    }
    const upgrade = this.parts.upgrades.find(u => u.id === upgradeId);
    if (!upgrade) return;
    const ownedUpgrades = save.getOwnedUpgradeIds();
    const alreadyOwned = ownedUpgrades.includes(upgradeId);
    const cost = alreadyOwned ? 500 : upgrade.price;
    const money = save.getMoney();
    if (money < cost) {
      this.showNotification(`Not enough money ($${cost})`, '#ef4444');
      return;
    }
    save.setMoney(money - cost);
    if (!alreadyOwned) {
      ownedUpgrades.push(upgradeId);
      save.setOwnedUpgradeIds(ownedUpgrades);
    }
    save.setInstalledUpgradeForCar(carId, slot, upgradeId);
    this.showNotification(`Installed ${upgrade.name}`, '#22c55e');
    this.refreshUpgradeShop();
    this.updateMoneyDisplay();
    this.updateInstalledUpgradesDisplay();
  }

  swapEngine() {
    const SWAP_FEE = 200;
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) return;
    const carId = getCurrentCarId() || carIds[0];
    const currentEngineId = save.getInstalledEngineForCar(carId);
    const compatibleEngines = this.parts.engines.filter(
      (engine) => !engine.compatible_cars || engine.compatible_cars.includes(carId)
    );
    if (compatibleEngines.length <= 1) return;
    const currentIndex = compatibleEngines.findIndex((e) => e.id === currentEngineId);
    const newEngine = compatibleEngines[(currentIndex + 1) % compatibleEngines.length];
    if (!newEngine) return;

    const ownedEngines = save.getOwnedEngineIds();
    const isOwned = ownedEngines.includes(newEngine.id);
    const cost = isOwned ? SWAP_FEE : newEngine.price;
    const money = save.getMoney();
    if (money < cost) {
      this.showNotification(`Need $${cost} for ${newEngine.name}`, '#ef4444');
      return;
    }
    save.setMoney(money - cost);
    if (!isOwned) {
      ownedEngines.push(newEngine.id);
      save.setOwnedEngineIds(ownedEngines);
    }
    save.setInstalledEngineForCar(carId, newEngine.id);
    this.updateMoneyDisplay();
    this.updateEngineDisplay();
    this.refreshUpgradeShop();
    this.showNotification(`Installed ${newEngine.name} ($${cost})`, '#22c55e');
  }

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
    this.showNotification('Turbo swapped', '#c084fc');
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
    this.refreshUpgradeShop();
    if (this.workshop) {
      this.workshop.updateCar(next);
    }
  }

  buyCar(car) {
    if (save.getOwnedCarIds().includes(car.id)) return;
    const defaultEngine = this.parts.engines.find((e) => e.id === car.defaultEngine);
    const currentMoney = save.getMoney();
    if (currentMoney < car.price) {
      this.showNotification('Not enough money to buy car', '#ef4444');
      return;
    }
    const owned = save.getOwnedCarIds();
    owned.push(car.id);
    save.setOwnedCarIds(owned);
    save.setInstalledEngineForCar(car.id, defaultEngine.id);
    const ownedEngines = save.getOwnedEngineIds();
    if (!ownedEngines.includes(defaultEngine.id)) {
      ownedEngines.push(defaultEngine.id);
      save.setOwnedEngineIds(ownedEngines);
    }
    save.setEngineHealth(car.id, 100);
    save.setCurrentCarId(car.id);
    save.setMoney(currentMoney - car.price);

    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();
    this.refreshUpgradeShop();
    this.refreshCarShop();
    if (this.workshop) this.workshop.updateCar(car.id);
    this.showNotification(`Purchased ${car.name}!`, '#22c55e');
  }

  sellCar(car) {
    const ownedCars = save.getOwnedCarIds();
    if (!ownedCars.includes(car.id) || ownedCars.length <= 1) {
      this.showNotification('Cannot sell your only car', '#ef4444');
      return;
    }
    const confirmSale = window.confirm(`Sell ${car.name} for money?`);
    if (!confirmSale) return;
    const partsValue = this.calculateInstalledPartsValue(car.id);
    const sellPrice = Math.round(car.price * 0.7 + partsValue * 0.5);
    save.setMoney(save.getMoney() + sellPrice);
    const newOwned = ownedCars.filter((id) => id !== car.id);
    save.setOwnedCarIds(newOwned);
    if (getCurrentCarId() === car.id) {
      setCurrentCarId(newOwned[0]);
    }
    save.setInstalledEngineForCar(car.id, null);
    save.setInstalledTurboForCar(car.id, null);
    save.setEngineHealth(car.id, 0);

    const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
      'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
      'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
    slots.forEach((s) => save.setInstalledUpgradeForCar(car.id, s, null));

    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();
    this.refreshUpgradeShop();
    this.refreshCarShop();
    if (this.workshop) this.workshop.updateCar(getCurrentCarId());
    this.showNotification(`Sold ${car.name} for $${sellPrice}`, '#22c55e');
  }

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
    const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
      'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
      'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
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
