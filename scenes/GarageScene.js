// GarageScene.js
// Modern automotive workshop & showroom UI where players manage cars, engines, turbos, and upgrades.
// Uses global Phaser from the script tag and save.js for persistence.

import * as save from '../save.js';
import { getCurrentCarId, setCurrentCarId } from '../save.js';
import { GarageWorkshop } from '../garageWorkshop.js';
import { buildCar } from '../carBuilder.js';
import { registerCorePixelArt, getEngineSpriteKey, getTurboSpriteKey, createPixelCarTexture, getCarStyleForId } from '../pixelArt.js';
import { CHASSIS_UPGRADES, BODY_STYLES } from '../chassis.js';
import { WHEEL_STYLES, getWheelById } from '../pinkSlip.js';
import { SPOILER_STYLES, UNDERGLOW_COLORS, getUnderglowById } from '../cosmetics.js';
import SFX from '../sfx.js';

export default class GarageScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GarageScene' });
  }

  refreshWorkshopCar(carId) {
    if (!this.workshop || !carId) return;
    const wheelColor = getWheelById(save.getCarWheelStyle(carId)).color;
    const spoilerId = save.getCarSpoiler(carId);
    const underglowHex = getUnderglowById(save.getCarUnderglow(carId)).hex;
    this.workshop.updateCar(carId, save.getCarPaint(carId), save.getCarBodyStyle(carId), wheelColor, spoilerId, underglowHex);
  }

  startTuningScene(carId) {
    this.scene.start('TuningScene', { carId });
  }

  async create() {
    this.cameras.main.fadeIn(220, 4, 7, 17);
    this.parts = this.registry.get('parts');
    registerCorePixelArt(this, this.parts);
    // Initialize SFX
    this.sfx = new SFX();
    this.sfx.init();
    const savedVol = await save.getVolume();
    this.sfx.setVolume(savedVol / 100);
    const savedUiVol = await save.getUiVolume();
    this.sfx.setUiVolume(savedUiVol / 100);

    // 1. Workshop Environment & Showroom Pedestal
    this.workshop = new GarageWorkshop(this);
    this.workshop.create();
    this.events.once('shutdown', () => {
      if (this.workshop) this.workshop.destroy();
    });

    // 2. Build UI Panels (clean vertical column on mobile, full workshop dashboard on desktop)
    const isMobile = this.cameras.main.width < 760;
    this.createHeader();
    this.createStatusCard();
    this.createCarShop();
    this.createUpgradeShop();
    this.createPaintShop();
    if (!isMobile) {
      this.createUsedPartsMarket();
      this.createAuctionHouse();
      this.createVehicleTrading();
      this.createCarComparison();
      this.createBuildPresets();
    }
    this.createBottomDock();

    // 3. Update Displays and Initial Car Model
    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();

    const curCar = getCurrentCarId();
    this.refreshWorkshopCar(curCar);

    // Enable smooth wheel + mobile touch-drag vertical scrolling
    const { width, height } = this.cameras.main;
    const contentHeight = isMobile ? 1560 : 960;
    const maxScrollY = Math.max(0, contentHeight - height);
    if (maxScrollY > 0) {
      this.cameras.main.setBounds(0, 0, width, contentHeight);
      this.input.on('wheel', (_pointer, _gameObjects, _dx, dy) => {
        this.cameras.main.scrollY = Phaser.Math.Clamp(this.cameras.main.scrollY + dy * 0.6, 0, maxScrollY);
      });
      let dragStartY = null;
      let dragStartScroll = 0;
      this.input.on('pointerdown', (p) => {
        if (this.chassisModal || this.engineModal || this.turboModal) return;
        dragStartY = p.y;
        dragStartScroll = this.cameras.main.scrollY;
      });
      this.input.on('pointermove', (p) => {
        if (p.isDown && dragStartY !== null) {
          this.cameras.main.scrollY = Phaser.Math.Clamp(dragStartScroll + (dragStartY - p.y), 0, maxScrollY);
        }
      });
      this.input.on('pointerup', () => { dragStartY = null; });
    }
  }

  createHeader() {
    const { width } = this.cameras.main;
    const bar = this.add.graphics().setScrollFactor(0).setDepth(50);
    bar.fillStyle(0x090d16, 0.92);
    bar.fillRect(0, 0, width, 48);
    bar.lineStyle(1, 0x1e293b, 1);
    bar.lineBetween(0, 48, width, 48);

    // Menu button
    const menuBtn = this.add.text(64, 24, '◀ MENU', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#0f172a',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(55).setInteractive({ useHandCursor: true });
    menuBtn.on('pointerdown', () => this.scene.start('MenuScene'));
    menuBtn.on('pointerover', () => menuBtn.setStyle({ color: '#ffffff', backgroundColor: '#1e293b' }));
    menuBtn.on('pointerout', () => menuBtn.setStyle({ color: '#38bdf8', backgroundColor: '#0f172a' }));

    // Bank Account Text Badge
    this.moneyText = this.add.text(width - 18, 24, '', {
      fontFamily: '"JetBrains Mono", "Chakra Petch", monospace',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(55);
  }

  createStatusCard() {
    const { width } = this.cameras.main;
    const isMobile = width < 760;
    const cardX = isMobile ? 12 : 20;
    const cardY = isMobile ? 395 : 60;
    const cardW = isMobile ? width - 24 : 310;
    const card = this.add.graphics();
    card.fillStyle(0x0a0f1d, 0.9);
    card.fillRoundedRect(cardX, cardY, cardW, 235, 8);
    card.lineStyle(1, 0x1e293b, 1);
    card.strokeRoundedRect(cardX, cardY, cardW, 235, 8);

    this.add.text(cardX + cardW / 2, cardY + 15, 'ACTIVE VEHICLE SPECS', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    const wrapW = cardW - 28;
    this.carsText = this.add.text(cardX + 14, cardY + 34, '', {
      fontSize: isMobile ? '12px' : '13px',
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0', wordWrap: { width: wrapW } });
    this.engineText = this.add.text(cardX + 14, cardY + 66, '', {
      fontSize: isMobile ? '12px' : '13px',
      fontFamily: '"Chakra Petch", sans-serif', color: '#facc15', wordWrap: { width: wrapW } });
    this.turboText = this.add.text(cardX + 14, cardY + 106, '', {
      fontSize: isMobile ? '12px' : '13px',
      fontFamily: '"Chakra Petch", sans-serif', color: '#c084fc', wordWrap: { width: wrapW } });
    this.upgradesText = this.add.text(cardX + 14, cardY + 132, '', {
      fontSize: isMobile ? '11px' : '12px',
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8', wordWrap: { width: wrapW } });
    this.healthText = this.add.text(cardX + 14, cardY + 188, '', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#22c55e' });
    this.repText = this.add.text(cardX + 14, cardY + 206, '', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15' });
    this.classText = this.add.text(cardX + cardW - 14, cardY + 206, '', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#a855f7' }).setOrigin(1, 0);
  }
  createCarShop() {
    const { width } = this.cameras.main;
    const isMobile = width < 760;
    const shopX = isMobile ? 12 : Math.max(width - 330, 560);
    const shopY = isMobile ? 642 : 60;
    const shopW = isMobile ? width - 24 : 320;

    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.9);
    const panelH = Math.max(255, 42 + this.parts.cars.length * 20);
    bg.fillRoundedRect(isMobile ? shopX : shopX - 10, shopY, shopW, panelH, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(isMobile ? shopX : shopX - 10, shopY, shopW, panelH, 8);

    this.add.text((isMobile ? shopX : shopX - 10) + shopW / 2, shopY + 15, 'CAR SHOWROOM', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    this.carShopItems = new Map();
    this.parts.cars.forEach((car, index) => {
      const y = shopY + 34 + index * 20;
      const btn = this.add.text(shopX + 8, y, '', {
        fontSize: '12px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#22c55e'
      }).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.buyCar(car));
      this.carShopItems.set(car.id, { car, x: shopX + 8, y, button: btn });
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
          fontSize: '12px',
          fontFamily: '"Chakra Petch", sans-serif',
          color: '#facc15'
        }).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.startTuningScene(item.car.id));

        item.sellButton = this.add.text(item.x + 245, item.y, 'Sell', {
          fontSize: '12px',
          fontFamily: '"Chakra Petch", sans-serif',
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
    const cx = width / 2;
    const isMobile = width < 760;

    const actions = [
      { label: 'RACE', color: '#ffffff', bg: '#0284c7', fn: () => this.scene.start('RaceScene') },
      { label: 'NEXT CAR', color: '#e2e8f0', bg: '#1e293b', fn: () => this.switchCar() },
      { label: 'ENGINES', color: '#facc15', bg: '#1e293b', fn: () => this.swapEngine() },
      { label: 'TURBOS', color: '#c084fc', bg: '#1e293b', fn: () => this.swapTurbo() },
      { label: 'CHASSIS', color: '#38bdf8', bg: '#1e293b', fn: () => { const c = getCurrentCarId(); if (c) this.showChassisShopModal(c, 'upgrades'); } },
      { label: 'CRATES', color: '#fbbf24', bg: '#312e81', fn: () => this.scene.start('CrateScene') },
      { label: 'DYNO', color: '#22c55e', bg: '#1e293b', fn: () => this.scene.start('DynoScene', { carId: getCurrentCarId() }) },
      { label: 'REPAIR', color: '#ef4444', bg: '#1e293b', fn: () => { const c = getCurrentCarId(); if (c) this.repairEngine(c); } },
    ];

    if (isMobile) {
      // Responsive 2x4 touch-friendly grid dock pinned at the bottom of phone screens
      const dockH = 88;
      const dockTop = height - dockH;
      const dockBg = this.add.rectangle(0, dockTop, width, dockH, 0x060913, 0.96).setOrigin(0, 0).setScrollFactor(0).setDepth(55);
      dockBg.setStrokeStyle(1, 0x1e293b);

      const cols = 4;
      const cellW = Math.floor((width - 20) / cols);
      actions.forEach((act, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const bx = 10 + col * cellW + cellW / 2;
        const by = dockTop + 23 + row * 40;
        this.createDockButton(bx, by, act.label, act.color, act.bg, act.fn, true);
      });
    } else {
      const dockY = Math.max(420, height - 38);
      const dockBg = this.add.rectangle(0, dockY - 26, width, 54, 0x060913, 0.92).setOrigin(0, 0).setScrollFactor(0).setDepth(55);
      dockBg.setStrokeStyle(1, 0x1e293b);

      const xs = [cx - 380, cx - 295, cx - 190, cx - 90, cx + 15, cx + 120, cx + 225, cx + 325];
      actions.forEach((act, idx) => {
        this.createDockButton(xs[idx], dockY, act.label, act.color, act.bg, act.fn, false);
      });
    }
  }

  showChassisShopModal(carId, activeTab = 'upgrades') {
    if (this.chassisModal) {
      this.chassisModal.destroy(true);
      this.chassisModal = null;
    }
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;
    const modal = this.add.container(0, 0).setDepth(200).setScrollFactor(0);
    this.chassisModal = modal;

    const backdrop = this.add.rectangle(cx, cy, width, height, 0x000000, 0.8).setInteractive();
    backdrop.on('pointerdown', () => {
      modal.destroy(true);
      this.chassisModal = null;
    });
    modal.add(backdrop);

    const panelW = Math.min(640, width - 20);
    const panelH = Math.min(440, height - 40);
    const panel = this.add.graphics();
    panel.fillStyle(0x0a0f1d, 0.98);
    panel.fillRoundedRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH, 12);
    panel.lineStyle(2, 0x38bdf8, 1);
    panel.strokeRoundedRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH, 12);
    modal.add(panel);

    modal.add(this.add.text(cx, cy - panelH / 2 + 22, 'PIXEL CHASSIS & BODY SHOP', {
      fontSize: width < 480 ? '14px' : '18px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#38bdf8'
    }).setOrigin(0.5));

    // Tabs: evenly spaced inside panelW so all 4 tabs fit cleanly on 360px phones
    const tabY = cy - panelH / 2 + 54;
    const tabStep = (panelW - 24) / 4;
    const tabLeft = cx - panelW / 2 + 12 + tabStep / 2;
    const tabs = [
      { id: 'upgrades', label: 'CHASSIS', color: '#38bdf8', x: tabLeft },
      { id: 'bodies', label: width < 480 ? 'BODIES' : 'BODIES (10)', color: '#facc15', x: tabLeft + tabStep },
      { id: 'wheels', label: width < 480 ? 'WHEELS' : `WHEELS (${WHEEL_STYLES.length})`, color: '#22c55e', x: tabLeft + tabStep * 2 },
      { id: 'aero', label: 'AERO', color: '#ec4899', x: tabLeft + tabStep * 3 },
    ];
    tabs.forEach((tb) => {
      const tBtn = this.add.text(tb.x, tabY, tb.label, {
        fontSize: width < 480 ? '9px' : '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
        color: activeTab === tb.id ? '#0a0f1d' : '#94a3b8',
        backgroundColor: activeTab === tb.id ? tb.color : '#1e293b',
        padding: { x: width < 480 ? 6 : 9, y: 6 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      tBtn.on('pointerdown', () => this.showChassisShopModal(carId, tb.id));
      modal.add(tBtn);
    });

    const curWheelColor = getWheelById(save.getCarWheelStyle(carId)).color;
    const curSpoilerId = save.getCarSpoiler(carId);

    if (activeTab === 'upgrades') {
      const ownedChassis = save.getOwnedChassisIds();
      const installedId = save.getCarChassis(carId);

      CHASSIS_UPGRADES.forEach((ch, idx) => {
        const ry = cy - 115 + idx * 48;
        const owned = ownedChassis.includes(ch.id) || ch.price === 0;
        const installed = installedId === ch.id;

        modal.add(this.add.text(cx - panelW / 2 + 24, ry - 8, ch.name, {
          fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: ch.accentColor
        }).setOrigin(0, 0.5));

        const statStr = ch.weightDelta === 0
          ? ch.description
          : `${ch.weightDelta} kg  |  +${Math.round(ch.tractionDelta * 100)}% Launch Grip  —  ${ch.description}`;
        modal.add(this.add.text(cx - panelW / 2 + 24, ry + 10, statStr.slice(0, 62), {
          fontSize: '9px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
        }).setOrigin(0, 0.5));

        const actionLabel = installed ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY $${ch.price.toLocaleString()}`;
        const actionBg = installed ? '#1e293b' : owned ? '#0284c7' : '#047857';
        const btn = this.add.text(cx + panelW / 2 - 22, ry, actionLabel, {
          fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
          backgroundColor: actionBg, padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
          if (installed) return;
          if (!owned) {
            const money = save.getMoney();
            if (money < ch.price) {
              this.showNotification(`Need $${ch.price.toLocaleString()} for ${ch.name}`, '#ef4444');
              return;
            }
            save.setMoney(money - ch.price);
            save.addOwnedChassis(ch.id);
          }
          save.setCarChassis(carId, ch.id);
          this.updateMoneyDisplay();
          this.showNotification(`Installed ${ch.name}!`, '#22c55e');
          this.showChassisShopModal(carId, 'upgrades');
        });
        modal.add(btn);
      });
    } else if (activeTab === 'bodies') {
      // 10 Pixel-Art Car Body Styles in a 2x5 grid with live sprites!
      const currentStyle = save.getCarBodyStyle(carId) || getCarStyleForId(carId);
      const paint = save.getCarPaint(carId) || 0x38bdf8;
      const cols = 2;
      const cellW = Math.floor((panelW - 48) / cols);
      const cellH = 56;
      const startX = cx - panelW / 2 + 24 + cellW / 2;
      const startY = cy - 110;

      BODY_STYLES.forEach((style, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const bx = startX + c * cellW;
        const by = startY + r * (cellH + 4);
        const selected = currentStyle === style.id;

        const cellBg = this.add.rectangle(bx, by, cellW - 10, cellH - 4, selected ? 0x0f2a4a : 0x090d16)
          .setStrokeStyle(selected ? 2 : 1, selected ? 0xfacc15 : 0x1e293b)
          .setInteractive({ useHandCursor: true });
        modal.add(cellBg);

        const texKey = createPixelCarTexture(this, style.id, paint, 2, curWheelColor, curSpoilerId);
        if (texKey) {
          modal.add(this.add.image(bx - cellW / 2 + 64, by, texKey).setScale(0.95));
        }

        modal.add(this.add.text(bx + 18, by, style.name, {
          fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: selected ? '#facc15' : '#e2e8f0'
        }).setOrigin(0, 0.5));

        cellBg.on('pointerdown', () => {
          save.setCarBodyStyle(carId, style.id);
          this.refreshWorkshopCar(carId);
          this.showNotification(`Body style: ${style.name}`, '#facc15');
          this.showChassisShopModal(carId, 'bodies');
        });
      });
    } else if (activeTab === 'wheels') {
      // Custom Pixel Wheels / Rims Shop (7 styles with live car preview)
      const currentWheelId = save.getCarWheelStyle(carId);
      const ownedWheels = save.getOwnedWheelIds();
      const currentStyle = save.getCarBodyStyle(carId) || getCarStyleForId(carId);
      const paint = save.getCarPaint(carId) || 0x38bdf8;

      WHEEL_STYLES.forEach((wheel, idx) => {
        const ry = cy - 122 + idx * 44;
        const owned = ownedWheels.includes(wheel.id) || wheel.price === 0;
        const equipped = currentWheelId === wheel.id;

        const texKey = createPixelCarTexture(this, currentStyle, paint, 2, wheel.color, curSpoilerId);
        if (texKey) {
          modal.add(this.add.image(cx - panelW / 2 + 66, ry, texKey).setScale(0.85));
        }

        const swatchHex = parseInt(wheel.color.replace('#', ''), 16);
        modal.add(this.add.circle(cx - panelW / 2 + 132, ry, 8, swatchHex).setStrokeStyle(2, 0xffffff));

        modal.add(this.add.text(cx - panelW / 2 + 150, ry, wheel.name, {
          fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: equipped ? '#22c55e' : '#e2e8f0'
        }).setOrigin(0, 0.5));

        const actionLabel = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY $${wheel.price.toLocaleString()}`;
        const actionBg = equipped ? '#1e293b' : owned ? '#0284c7' : '#047857';
        const btn = this.add.text(cx + panelW / 2 - 22, ry, actionLabel, {
          fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
          backgroundColor: actionBg, padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
          if (equipped) return;
          if (!owned) {
            const money = save.getMoney();
            if (money < wheel.price) {
              this.showNotification(`Need $${wheel.price.toLocaleString()} for ${wheel.name}`, '#ef4444');
              return;
            }
            save.setMoney(money - wheel.price);
            save.addOwnedWheel(wheel.id);
          }
          save.setCarWheelStyle(carId, wheel.id);
          this.updateMoneyDisplay();
          this.refreshWorkshopCar(carId);
          this.showNotification(`Wheels equipped: ${wheel.name}`, '#22c55e');
          this.showChassisShopModal(carId, 'wheels');
        });
        modal.add(btn);
      });
    } else {
      // Aero Spoilers (5) + Neon Underglow Kits (7)
      const ownedSpoilers = save.getOwnedSpoilerIds();
      const currentStyle = save.getCarBodyStyle(carId) || getCarStyleForId(carId);
      const paint = save.getCarPaint(carId) || 0x38bdf8;

      modal.add(this.add.text(cx - panelW / 2 + 24, cy - 134, 'REAR SPOILERS & WINGS', {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15'
      }).setOrigin(0, 0.5));

      SPOILER_STYLES.forEach((sp, idx) => {
        const ry = cy - 108 + idx * 38;
        const owned = ownedSpoilers.includes(sp.id) || sp.price === 0;
        const equipped = curSpoilerId === sp.id;

        const texKey = createPixelCarTexture(this, currentStyle, paint, 2, curWheelColor, sp.id);
        if (texKey) {
          modal.add(this.add.image(cx - panelW / 2 + 64, ry, texKey).setScale(0.75));
        }
        modal.add(this.add.text(cx - panelW / 2 + 124, ry, sp.name, {
          fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: equipped ? '#22c55e' : sp.accentColor
        }).setOrigin(0, 0.5));

        const label = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY $${sp.price.toLocaleString()}`;
        const bg = equipped ? '#1e293b' : owned ? '#0284c7' : '#047857';
        const btn = this.add.text(cx + panelW / 2 - 22, ry, label, {
          fontSize: '10px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
          backgroundColor: bg, padding: { x: 9, y: 4 }
        }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
          if (equipped) return;
          if (!owned) {
            const money = save.getMoney();
            if (money < sp.price) {
              this.showNotification(`Need $${sp.price.toLocaleString()} for ${sp.name}`, '#ef4444');
              return;
            }
            save.setMoney(money - sp.price);
            save.addOwnedSpoiler(sp.id);
          }
          save.setCarSpoiler(carId, sp.id);
          this.updateMoneyDisplay();
          this.refreshWorkshopCar(carId);
          this.showNotification(`Spoiler: ${sp.name}`, '#22c55e');
          this.showChassisShopModal(carId, 'aero');
        });
        modal.add(btn);
      });

      // Neon Underglow Swatch Row
      const glowY = cy + 106;
      const curGlowId = save.getCarUnderglow(carId);
      const ownedGlows = save.getOwnedUnderglowIds();
      modal.add(this.add.text(cx - panelW / 2 + 24, glowY - 22, 'NEON UNDERGLOW KITS', {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ec4899'
      }).setOrigin(0, 0.5));

      const spacing = Math.floor((panelW - 48) / UNDERGLOW_COLORS.length);
      UNDERGLOW_COLORS.forEach((gl, i) => {
        const gx = cx - panelW / 2 + 24 + i * spacing + spacing / 2;
        const owned = ownedGlows.includes(gl.id) || gl.price === 0;
        const equipped = curGlowId === gl.id;
        const fillHex = gl.hex !== null ? gl.hex : 0x1e293b;

        const pill = this.add.rectangle(gx, glowY + 8, spacing - 8, 44, 0x090d16)
          .setStrokeStyle(equipped ? 2 : 1, equipped ? 0xfacc15 : fillHex)
          .setInteractive({ useHandCursor: true });
        modal.add(pill);

        modal.add(this.add.rectangle(gx, glowY - 2, spacing - 22, 6, fillHex));
        modal.add(this.add.text(gx, glowY + 14, equipped ? 'ON' : owned ? gl.id.toUpperCase() : `$${gl.price}`, {
          fontSize: '9px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: equipped ? '#facc15' : '#e2e8f0'
        }).setOrigin(0.5));

        pill.on('pointerdown', () => {
          if (equipped) return;
          if (!owned) {
            const money = save.getMoney();
            if (money < gl.price) {
              this.showNotification(`Need $${gl.price.toLocaleString()} for ${gl.name}`, '#ef4444');
              return;
            }
            save.setMoney(money - gl.price);
            save.addOwnedUnderglow(gl.id);
          }
          save.setCarUnderglow(carId, gl.id);
          this.updateMoneyDisplay();
          this.refreshWorkshopCar(carId);
          this.showNotification(`Underglow: ${gl.name}`, gl.css);
          this.showChassisShopModal(carId, 'aero');
        });
      });
    }

    const closeBtn = this.add.text(cx, cy + panelH / 2 - 22, 'CLOSE', {
      fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#94a3b8',
      backgroundColor: '#1e293b', padding: { x: 18, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      modal.destroy(true);
      this.chassisModal = null;
    });
    modal.add(closeBtn);
  }

  createDockButton(x, y, text, textColor, bgColor, onClick, isMobile = false) {
    const btn = this.add.text(x, y, text, {
      fontSize: isMobile ? '10px' : '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: textColor,
      backgroundColor: bgColor,
      padding: isMobile ? { x: 6, y: 7 } : { x: 10, y: 7 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(60).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', onClick);
    btn.on('pointerover', () => btn.setAlpha(0.85));
    btn.on('pointerout', () => btn.setAlpha(1));
    return btn;
  }

  showNotification(text, color = '#22c55e') {
    if (this.notifText) this.notifText.destroy();
    const { width } = this.cameras.main;
    this.notifText = this.add.text(width / 2, 88, text, {
      fontFamily: '"Chakra Petch", sans-serif',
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
    if (this.repText) {
      const rep = save.getReputation();
      this.repText.setText(`Reputation: ${rep} ${rep >= 1000 ? '(CHAMPION)' : rep >= 600 ? '(ELITE)' : rep >= 300 ? '(PRO)' : rep >= 100 ? '(STREET)' : '(NOVICE)'}`);
    }
    if (this.classText) {
      const carDef = this.parts.cars.find(c => c.id === current);
      const engineId = save.getInstalledEngineForCar(current);
      const engine = this.parts.engines.find(e => e.id === engineId);
      if (carDef && engine) {
        const pwr = engine.power * (1 + 0.2); // approximate with upgrades
        const pwrToWeight = pwr / (carDef.weight + engine.weight);
        let cls = 'D Class';
        let clsColor = '#94a3b8';
        if (pwrToWeight > 0.5) { cls = 'S Class'; clsColor = '#facc15'; }
        else if (pwrToWeight > 0.35) { cls = 'A Class'; clsColor = '#38bdf8'; }
        else if (pwrToWeight > 0.25) { cls = 'B Class'; clsColor = '#22c55e'; }
        else if (pwrToWeight > 0.15) { cls = 'C Class'; clsColor = '#f59e0b'; }
        this.classText.setText('Class: ' + cls);
        this.classText.setStyle({ color: clsColor });
      }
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
    const { width } = this.cameras.main;
    const isMobile = width < 760;
    const shopX = isMobile ? 12 : 340;
    const shopY = isMobile ? 1015 : 310;
    const shopW = isMobile ? width - 24 : 300;
    const shopH = 200;

    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.88);
    bg.fillRoundedRect(shopX, shopY, shopW, shopH, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(shopX, shopY, shopW, shopH, 8);
    this.add.text(shopX + shopW / 2, shopY + 14, 'UPGRADE SHOP', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    const current = getCurrentCarId();
    if (!current) {
      this.add.text(shopX + 15, shopY + 34, 'No car selected', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8' });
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
      fontFamily: '"Chakra Petch", sans-serif',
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
    save.incrementTotalUpgrades();
    this.showNotification(`Installed ${upgrade.name}`, '#22c55e');
    if (this.sfx) this.sfx.purchase();
    this.refreshUpgradeShop();
    this.updateMoneyDisplay();
    this.updateInstalledUpgradesDisplay();
  }

  swapEngine() {
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) return;
    const carId = getCurrentCarId() || carIds[0];
    this.showEngineShopModal(carId, 0);
  }

  showEngineShopModal(carId, page = 0) {
    if (this.engineModal) {
      this.engineModal.destroy(true);
      this.engineModal = null;
    }
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;
    const modal = this.add.container(0, 0).setDepth(200).setScrollFactor(0);
    this.engineModal = modal;

    const backdrop = this.add.rectangle(cx, cy, width, height, 0x000000, 0.78).setInteractive();
    backdrop.on('pointerdown', () => {
      modal.destroy(true);
      this.engineModal = null;
    });
    modal.add(backdrop);

    const panelW = Math.min(560, width - 40);
    const panelH = 420;
    const panel = this.add.graphics();
    panel.fillStyle(0x0a0f1d, 0.97);
    panel.fillRoundedRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH, 12);
    panel.lineStyle(2, 0xfacc15, 1);
    panel.strokeRoundedRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH, 12);
    modal.add(panel);

    modal.add(this.add.text(cx, cy - panelH / 2 + 24, 'PIXEL ENGINE SWAP & SHOP', {
      fontSize: '18px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15'
    }).setOrigin(0.5));

    const ownedEngines = save.getOwnedEngineIds();
    const installedId = save.getInstalledEngineForCar(carId);
    const compatible = this.parts.engines.filter((e) => !e.compatible_cars || e.compatible_cars.includes(carId));
    // Show owned engines first, then sorted by power
    compatible.sort((a, b) => {
      const ao = ownedEngines.includes(a.id) ? 0 : 1;
      const bo = ownedEngines.includes(b.id) ? 0 : 1;
      if (ao !== bo) return ao - bo;
      return a.power - b.power;
    });

    const pageSize = 5;
    const totalPages = Math.max(1, Math.ceil(compatible.length / pageSize));
    const safePage = Math.max(0, Math.min(totalPages - 1, page));
    const slice = compatible.slice(safePage * pageSize, (safePage + 1) * pageSize);

    slice.forEach((eng, idx) => {
      const ry = cy - 125 + idx * 60;
      const owned = ownedEngines.includes(eng.id);
      const installed = installedId === eng.id;

      // Pixel-art engine icon
      const iconKey = getEngineSpriteKey(eng);
      if (this.textures.exists(iconKey)) {
        modal.add(this.add.image(cx - panelW / 2 + 42, ry, iconKey).setScale(0.85));
      }

      modal.add(this.add.text(cx - panelW / 2 + 80, ry - 10, eng.name, {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff'
      }).setOrigin(0, 0.5));

      modal.add(this.add.text(cx - panelW / 2 + 80, ry + 10, `${eng.power} HP  |  ${eng.torque} Nm  |  ${eng.redline} RPM`, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
      }).setOrigin(0, 0.5));

      const actionLabel = installed ? 'EQUIPPED' : owned ? 'EQUIP ($200)' : `BUY $${eng.price.toLocaleString()}`;
      const actionBg = installed ? '#1e293b' : owned ? '#0284c7' : '#047857';
      const btn = this.add.text(cx + panelW / 2 - 20, ry, actionLabel, {
        fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
        backgroundColor: actionBg, padding: { x: 10, y: 6 }
      }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

      btn.on('pointerdown', () => {
        if (installed) return;
        const cost = owned ? 200 : eng.price;
        const money = save.getMoney();
        if (money < cost) {
          this.showNotification(`Need $${cost.toLocaleString()} for ${eng.name}`, '#ef4444');
          return;
        }
        save.setMoney(money - cost);
        if (!owned) save.addOwnedEngine(eng.id);
        save.setInstalledEngineForCar(carId, eng.id);
        this.updateMoneyDisplay();
        this.updateEngineDisplay();
        this.refreshUpgradeShop();
        this.showNotification(`Installed ${eng.name}`, '#22c55e');
        this.showEngineShopModal(carId, safePage);
      });
      modal.add(btn);
    });

    // Pagination + Close
    if (safePage > 0) {
      const prevBtn = this.add.text(cx - 120, cy + panelH / 2 - 26, '< PREV', {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8',
        backgroundColor: '#1e293b', padding: { x: 10, y: 5 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      prevBtn.on('pointerdown', () => this.showEngineShopModal(carId, safePage - 1));
      modal.add(prevBtn);
    }

    const closeBtn = this.add.text(cx, cy + panelH / 2 - 26, `CLOSE (${safePage + 1}/${totalPages})`, {
      fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#94a3b8',
      backgroundColor: '#1e293b', padding: { x: 14, y: 5 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      modal.destroy(true);
      this.engineModal = null;
    });
    modal.add(closeBtn);

    if (safePage < totalPages - 1) {
      const nextBtn = this.add.text(cx + 120, cy + panelH / 2 - 26, 'NEXT >', {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8',
        backgroundColor: '#1e293b', padding: { x: 10, y: 5 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      nextBtn.on('pointerdown', () => this.showEngineShopModal(carId, safePage + 1));
      modal.add(nextBtn);
    }
  }

  swapTurbo() {
    const carIds = save.getOwnedCarIds();
    if (carIds.length === 0) return;
    const carId = getCurrentCarId() || carIds[0];
    this.showTurboShopModal(carId);
  }

  showTurboShopModal(carId) {
    if (this.turboModal) {
      this.turboModal.destroy(true);
      this.turboModal = null;
    }
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;
    const modal = this.add.container(0, 0).setDepth(200).setScrollFactor(0);
    this.turboModal = modal;

    const backdrop = this.add.rectangle(cx, cy, width, height, 0x000000, 0.78).setInteractive();
    backdrop.on('pointerdown', () => {
      modal.destroy(true);
      this.turboModal = null;
    });
    modal.add(backdrop);

    const panelW = Math.min(540, width - 40);
    const panelH = 400;
    const panel = this.add.graphics();
    panel.fillStyle(0x0a0f1d, 0.97);
    panel.fillRoundedRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH, 12);
    panel.lineStyle(2, 0xc084fc, 1);
    panel.strokeRoundedRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH, 12);
    modal.add(panel);

    modal.add(this.add.text(cx, cy - panelH / 2 + 24, 'PIXEL TURBO SHOP & INSTALL', {
      fontSize: '18px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#c084fc'
    }).setOrigin(0.5));

    const ownedTurbos = save.getOwnedTurboIds();
    const installedId = save.getInstalledTurboForCar(carId);
    const turbos = this.parts.turbos || [];

    turbos.forEach((turbo, idx) => {
      const ry = cy - 125 + idx * 50;
      const owned = ownedTurbos.includes(turbo.id);
      const installed = installedId === turbo.id;

      // Pixel-art turbo snail sprite
      const tKey = getTurboSpriteKey(turbo);
      if (this.textures.exists(tKey)) {
        modal.add(this.add.image(cx - panelW / 2 + 38, ry, tKey).setScale(0.85));
      }

      const label = `${turbo.name} (x${turbo.powerMultiplier} boost, ${turbo.lag}s lag)`;
      modal.add(this.add.text(cx - panelW / 2 + 70, ry, label, {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0'
      }).setOrigin(0, 0.5));

      const actionLabel = installed ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY $${turbo.price.toLocaleString()}`;
      const actionBg = installed ? '#1e293b' : owned ? '#0284c7' : '#047857';
      const btn = this.add.text(cx + panelW / 2 - 20, ry, actionLabel, {
        fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
        backgroundColor: actionBg, padding: { x: 10, y: 5 }
      }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

      btn.on('pointerdown', () => {
        if (installed) return;
        if (!owned) {
          const money = save.getMoney();
          if (money < turbo.price) {
            this.showNotification('Not enough money for turbo', '#ef4444');
            return;
          }
          save.setMoney(money - turbo.price);
          save.addOwnedTurbo(turbo.id);
        }
        save.setInstalledTurboForCar(carId, turbo.id);
        this.updateMoneyDisplay();
        this.updateTurboDisplay();
        this.showNotification(`Installed ${turbo.name}`, '#c084fc');
        this.showTurboShopModal(carId);
      });
      modal.add(btn);
    });

    const closeBtn = this.add.text(cx, cy + panelH / 2 - 24, 'CLOSE', {
      fontSize: '13px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#94a3b8',
      backgroundColor: '#1e293b', padding: { x: 18, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      modal.destroy(true);
      this.turboModal = null;
    });
    modal.add(closeBtn);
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
      const wheelColor = getWheelById(save.getCarWheelStyle(next)).color;
      this.workshop.updateCar(next, save.getCarPaint(next), save.getCarBodyStyle(next), wheelColor);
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
    if (this.sfx) this.sfx.purchase();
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

  // ============ PAINT & LIVERY SHOP ============
  createPaintShop() {
    const { width } = this.cameras.main;
    const isMobile = width < 760;
    const x = isMobile ? 12 : 340;
    const y = isMobile ? 1315 : 520;
    const w = isMobile ? width - 24 : 300;
    const h = 130;
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.88);
    bg.fillRoundedRect(x, y, w, h, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(x, y, w, h, 8);
    this.add.text(x + w / 2, y + 12, 'PAINT & LIVERY', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);
    const current = getCurrentCarId();
    if (!current) {
      this.add.text(x + 15, y + 34, 'No car selected', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8' });
      return;
    }
    const paints = [
      { name: 'Amber Gold', color: 0xd97706 },
      { name: 'Sky Blue', color: 0x0284c7 },
      { name: 'Crimson Red', color: 0xdc2626 },
      { name: 'Emerald Green', color: 0x10b981 },
      { name: 'Violet', color: 0x8b5cf6 },
      { name: 'Midnight Black', color: 0x18181b },
      { name: 'Alpine White', color: 0xffffff }
    ];
    const liveries = ['stock', 'racing', 'sponsor', 'matte', 'chrome'];
    let yy = y + 34;
    this.add.text(x + 15, yy, 'Paint Color:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    paints.forEach((p, i) => {
      const btn = this.add.rectangle(x + 15 + i * 32, yy + 16, 24, 14, p.color).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        save.setCarPaint(current, p.color);
        save.setHasCustomPaint();
        this.showNotification(`Paint: ${p.name}`, '#22c55e');
        if (this.workshop) {
          const wheelColor = getWheelById(save.getCarWheelStyle(current)).color;
          this.workshop.updateCar(current, p.color, save.getCarBodyStyle(current), wheelColor);
        }
      });
    });
    yy += 40;
    this.add.text(x + 15, yy, 'Livery:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    liveries.forEach((l, i) => {
      const btn = this.add.text(x + 15 + i * 42, yy + 16, l, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8', backgroundColor: '#0f172a', padding: { x: 3, y: 1 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        save.setCarLivery(current, l);
        this.showNotification(`Livery: ${l}`, '#22c55e');
      });
    });
  }

  // ============ USED PARTS MARKET ============
  createUsedPartsMarket() {
    const { width } = this.cameras.main;
    const x = 660;
    const y = 310;
    const w = width - x - 20;
    const h = 340;
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.88);
    bg.fillRoundedRect(x, y, w, h, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(x, y, w, h, 8);
    this.add.text(x + w / 2, y + 12, 'USED PARTS MARKET', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#f59e0b'
    }).setOrigin(0.5);
    this.add.text(x + 15, y + 34, 'Cheaper, worn parts (wear applied)', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
    });
    const current = getCurrentCarId();
    if (!current) {
      this.add.text(x + 15, y + 50, 'No car selected', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8' });
      return;
    }
    const slots = ['intake', 'exhaust', 'ECU', 'tires', 'weight', 'finalDrive', 'nitrous'];
    let yy = y + 50;
    this.usedPartsButtons = [];
    slots.forEach((slot) => {
      const available = this.parts.upgrades.filter(u => u.slot === slot);
      if (available.length === 0) return;
      const up = available[0];
      const usedPrice = Math.floor(up.price * 0.6);
      const usedWear = 40 + Math.floor(Math.random() * 40);
      const btn = this.add.text(x + 15, yy, `${slot}: ${up.name} - $${usedPrice} (${usedWear}% wear)`, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#f59e0b', backgroundColor: '#0f172a', padding: { x: 3, y: 1 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        const money = save.getMoney();
        if (money < usedPrice) {
          this.showNotification('Not enough money', '#ef4444');
          return;
        }
        save.setMoney(money - usedPrice);
        save.setInstalledUpgradeForCar(current, slot, up.id);
        save.setPartsWear(current, slot, usedWear);
        this.showNotification(`Installed used ${up.name}`, '#22c55e');
        this.refreshUpgradeShop();
        this.updateMoneyDisplay();
      });
      this.usedPartsButtons.push(btn);
      yy += 20;
    });
  }

  refreshUsedPartsMarket() {
    if (this.usedPartsButtons) {
      this.usedPartsButtons.forEach(b => b.destroy());
      this.usedPartsButtons = [];
    }
    this.createUsedPartsMarket();
  }
  // ============ AUCTION HOUSE ============
  createAuctionHouse() {
    const { width } = this.cameras.main;
    const x = 340;
    const y = 660;
    const w = width - x - 20;
    const h = 120;
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.88);
    bg.fillRoundedRect(x, y, w, h, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(x, y, w, h, 8);
    this.add.text(x + w / 2, y + 12, 'AUCTION HOUSE (AI)', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#a855f7'
    }).setOrigin(0.5);
    const listings = save.getAuctionListings();
    if (listings.length === 0) {
      this.add.text(x + 15, y + 34, 'No listings available', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8' });
      this.seedAuctionListings();
      return;
    }
    let yy = y + 34;
    this.auctionButtons = [];
    listings.slice(0, 4).forEach((listing, idx) => {
      const car = this.parts.cars.find(c => c.id === listing.carId);
      if (!car) return;
      const btnText = `Buy ${car.name} - ₿${listing.price} (Rep ${listing.requiredRep || 0})`;
      const canAfford = save.getMoney() >= listing.price && save.getReputation() >= (listing.requiredRep || 0);
      const btn = this.add.text(x + 15, yy, btnText, {
      fontFamily: '"Chakra Petch", sans-serif', color: canAfford ? '#22c55e' : '#ef4444',
        backgroundColor: '#0f172a', padding: { x: 3, y: 1 }
      }).setInteractive({ useHandCursor: true });
      if (canAfford) {
        btn.on('pointerdown', () => this.buyAuctionCar(idx, listing, car));
      }
      this.auctionButtons.push(btn);
      yy += 18;
    });
  }

  seedAuctionListings() {
    const listings = [];
    const aiCars = [2, 4, 6, 8];
    aiCars.forEach((id, i) => {
      const car = this.parts.cars.find(c => c.id === id);
      if (car) {
        listings.push({
          carId: id, price: Math.floor(car.price * 0.8), requiredRep: i * 50,
          seller: `AI_Seller_${id}`
        });
      }
    });
    save.setAuctionListings(listings);
    this.createAuctionHouse();
  }

  buyAuctionCar(index, listing, car) {
    const money = save.getMoney();
    const rep = save.getReputation();
    if (money < listing.price) { this.showNotification('Not enough money', '#ef4444'); return; }
    if (rep < (listing.requiredRep || 0)) { this.showNotification('Need Rep ' + (listing.requiredRep || 0), '#ef4444'); return; }
    save.setMoney(money - listing.price);
    const owned = save.getOwnedCarIds();
    if (!owned.includes(car.id)) owned.push(car.id);
    save.setOwnedCarIds(owned);
    save.setEngineHealth(car.id, 100);
    save.setInstalledEngineForCar(car.id, car.defaultEngine);
    save.removeAuctionListing(index);
    this.showNotification('Won auction: ' + car.name + '!', '#22c55e');
    this.updateMoneyDisplay();
    this.updateCarsDisplay();
    this.createAuctionHouse();
  }

  // ============ CAR COMPARISON TOOL ============
  createCarComparison() {
    const { width } = this.cameras.main;
    const x = 20;
    const y = 660;
    const w = 300;
    const h = 140;
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.88);
    bg.fillRoundedRect(x, y, w, h, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(x, y, w, h, 8);
    this.add.text(x + w / 2, y + 12, 'COMPARE CARS', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15'
    }).setOrigin(0.5);

    const ownedCars = save.getOwnedCarIds();
    if (ownedCars.length < 2) {
      this.add.text(x + 15, y + 34, 'Own 2+ cars to compare', { 
        fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8' });
      return;
    }

    // Two dropdown selectors
    this.compareCar1 = ownedCars[0];
    this.compareCar2 = ownedCars[1];

    const sel1 = this.add.text(x + 15, y + 30, `Car 1: ${this.parts.cars.find(c => c.id === this.compareCar1)?.name || ''}`, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8',
      backgroundColor: '#0f172a', padding: { x: 6, y: 3 }
    }).setInteractive({ useHandCursor: true });
    sel1.on('pointerdown', () => this.cycleCompareCar(1));

    const sel2 = this.add.text(x + 15, y + 52, `Car 2: ${this.parts.cars.find(c => c.id === this.compareCar2)?.name || ''}`, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8',
      backgroundColor: '#0f172a', padding: { x: 6, y: 3 }
    }).setInteractive({ useHandCursor: true });
    sel2.on('pointerdown', () => this.cycleCompareCar(2));

    // Compare button
    const cmpBtn = this.add.text(x + w / 2, y + 78, 'COMPARE', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#22c55e',
      backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    cmpBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.showCarComparison(this.compareCar1, this.compareCar2);
    });

    // Stats display area
    this.compareStatsText = this.add.text(x + 15, y + 100, '', {
      fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8',
      wordWrap: { width: w - 30 }
    });
  }

  cycleCompareCar(slot) {
    const ownedCars = save.getOwnedCarIds();
    const current = slot === 1 ? this.compareCar1 : this.compareCar2;
    const idx = ownedCars.indexOf(current);
    const next = ownedCars[(idx + 1) % ownedCars.length];
    if (slot === 1) this.compareCar1 = next;
    else this.compareCar2 = next;
    this.createCarComparison(); // Refresh
  }

  showCarComparison(carId1, carId2) {
    if (this.compareModal) {
      this.compareModal.destroy(true);
      this.compareModal = null;
    }

    const car1 = this.parts.cars.find(c => c.id === carId1);
    const car2 = this.parts.cars.find(c => c.id === carId2);
    if (!car1 || !car2) return;

    const getBuiltStats = (carDef) => {
      const engId = save.getInstalledEngineForCar(carDef.id) || carDef.defaultEngine;
      const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
        'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
        'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
      const ups = [];
      for (const slot of slots) {
        const uid = save.getInstalledUpgradeForCar(carDef.id, slot);
        if (uid) {
          const found = this.parts.upgrades.find(u => u.id === uid);
          if (found) ups.push(found);
        }
      }
      return buildCar(this.parts, carDef.id, engId, ups, save.getCarTuning(carDef.id), save.getEngineHealth(carDef.id));
    };

    const s1 = getBuiltStats(car1);
    const s2 = getBuiltStats(car2);
    const estTopSpeed = (s) => Math.round((s.redline / (60 * s.gearRatios[s.gearRatios.length - 1] * 3.7)) * (2 * Math.PI * 0.33) * 3.6);

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;

    const modal = this.add.container(0, 0).setDepth(200).setScrollFactor(0);
    this.compareModal = modal;

    const overlay = this.add.rectangle(cx, cy, width, height, 0x000000, 0.85)
      .setInteractive({ useHandCursor: true });
    overlay.on('pointerdown', () => {
      modal.destroy(true);
      this.compareModal = null;
    });
    modal.add(overlay);

    const panel = this.add.graphics();
    panel.fillStyle(0x0a0f1d, 0.96);
    panel.fillRoundedRect(cx - 250, cy - 180, 500, 360, 12);
    panel.lineStyle(2, 0x38bdf8, 1);
    panel.strokeRoundedRect(cx - 250, cy - 180, 500, 360, 12);
    modal.add(panel);

    modal.add(this.add.text(cx, cy - 158, 'CAR COMPARISON', {
      fontSize: '18px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5));

    const col1 = cx - 190;
    const col2 = cx + 10;
    const col3 = cx + 170;
    let rowY = cy - 125;

    modal.add(this.add.text(col1, rowY, car1.name, {
      fontSize: '14px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0, 0.5));
    modal.add(this.add.text(col2, rowY, car2.name, {
      fontSize: '14px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0, 0.5));
    modal.add(this.add.text(col3, rowY, 'STAT', {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#94a3b8'
    }).setOrigin(0, 0.5));
    rowY += 26;

    const stats = [
      { label: 'HP', v1: Math.round(s1.power), v2: Math.round(s2.power), higherBetter: true },
      { label: 'Torque', v1: Math.round(s1.torque), v2: Math.round(s2.torque), higherBetter: true },
      { label: 'Weight', v1: Math.round(s1.weight), v2: Math.round(s2.weight), higherBetter: false },
      { label: 'Gears', v1: s1.gearRatios.length, v2: s2.gearRatios.length, higherBetter: true },
      { label: 'Est. Top', v1: estTopSpeed(s1), v2: estTopSpeed(s2), higherBetter: true, suffix: ' km/h' },
      { label: 'Price', v1: `$${car1.price}`, v2: `$${car2.price}` },
    ];

    stats.forEach(s => {
      const suffix = s.suffix || '';
      const c1 = typeof s.v1 === 'number' ? `${s.v1}${suffix}` : s.v1;
      const c2 = typeof s.v2 === 'number' ? `${s.v2}${suffix}` : s.v2;
      const isNum = typeof s.v1 === 'number' && typeof s.v2 === 'number';
      const better1 = isNum && (s.higherBetter ? s.v1 > s.v2 : s.v1 < s.v2);
      const better2 = isNum && (s.higherBetter ? s.v2 > s.v1 : s.v2 < s.v1);

      modal.add(this.add.text(col1, rowY, c1, {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif',
        color: better1 ? '#22c55e' : better2 ? '#ef4444' : '#e2e8f0'
      }));
      modal.add(this.add.text(col2, rowY, c2, {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif',
        color: better2 ? '#22c55e' : better1 ? '#ef4444' : '#e2e8f0'
      }));
      modal.add(this.add.text(col3, rowY, s.label, {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#64748b'
      }));
      rowY += 24;
    });

    rowY += 8;
    const eng1 = save.getInstalledEngineForCar(carId1) || car1.defaultEngine;
    const eng2 = save.getInstalledEngineForCar(carId2) || car2.defaultEngine;
    const e1 = this.parts.engines.find(e => e.id === eng1);
    const e2 = this.parts.engines.find(e => e.id === eng2);
    modal.add(this.add.text(col1, rowY, e1 ? e1.name.slice(0, 18) : 'N/A', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#facc15'
    }));
    modal.add(this.add.text(col2, rowY, e2 ? e2.name.slice(0, 18) : 'N/A', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#facc15'
    }));
    modal.add(this.add.text(col3, rowY, 'Engine', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#64748b'
    }));
    rowY += 22;

    const turb1 = save.getInstalledTurboForCar(carId1);
    const turb2 = save.getInstalledTurboForCar(carId2);
    const t1 = this.parts.turbos.find(t => t.id === turb1);
    const t2 = this.parts.turbos.find(t => t.id === turb2);
    modal.add(this.add.text(col1, rowY, t1 ? t1.name : 'None', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#c084fc'
    }));
    modal.add(this.add.text(col2, rowY, t2 ? t2.name : 'None', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#c084fc'
    }));
    modal.add(this.add.text(col3, rowY, 'Turbo', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#64748b'
    }));

    modal.add(this.add.text(cx, cy + 150, 'CLICK ANYWHERE TO CLOSE', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#94a3b8'
    }).setOrigin(0.5));
  }

  // ============ BUILD PRESETS ============
  createBuildPresets() {
    const { width } = this.cameras.main;
    const x = width - 320;
    const y = 660;
    const w = 300;
    const h = 140;
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.88);
    bg.fillRoundedRect(x, y, w, h, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(x, y, w, h, 8);
    this.add.text(x + w / 2, y + 12, 'ENGINE BUILD PRESETS', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#a855f7'
    }).setOrigin(0.5);

    const presets = save.getBuildPresets();
    if (presets.length === 0) {
      this.add.text(x + 15, y + 34, 'No saved presets', { 
        fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8' });
    } else {
      let yy = y + 30;
      presets.slice(0, 3).forEach((preset, idx) => {
        const btn = this.add.text(x + 15, yy, `📋 ${preset.name}`, {
          fontFamily: '"Chakra Petch", sans-serif', color: '#a855f7',
          backgroundColor: '#0f172a', padding: { x: 6, y: 3 }
        }).setInteractive({ useHandCursor: true });
        btn.on('pointerdown', () => {
          if (this.sfx) this.sfx.click();
          this.loadBuildPreset(preset);
        });
        yy += 22;
      });
    }

    // Save preset button
    const saveBtn = this.add.text(x + 15, y + 80, '💾 SAVE CURRENT BUILD', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#22c55e',
      backgroundColor: '#0f172a', padding: { x: 6, y: 3 }
    }).setInteractive({ useHandCursor: true });
    saveBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.saveBuildPreset();
    });

    // Share preset button
    const shareBtn = this.add.text(x + 15, y + 100, '🔗 SHARE PRESET', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8',
      backgroundColor: '#0f172a', padding: { x: 6, y: 3 }
    }).setInteractive({ useHandCursor: true });
    shareBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.shareBuildPreset();
    });
  }

  saveBuildPreset() {
    const currentCar = save.getCurrentCarId();
    const preset = {
      name: `${this.parts.cars.find(c => c.id === currentCar)?.name || 'Unknown'} Build`,
      carId: currentCar,
      engine: save.getInstalledEngineForCar(currentCar),
      turbo: save.getInstalledTurboForCar(currentCar),
      upgrades: {},
      tuning: save.getCarTuning(currentCar),
    };

    const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
      'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
      'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
    slots.forEach(slot => {
      const up = save.getInstalledUpgradeForCar(currentCar, slot);
      if (up) preset.upgrades[slot] = up;
    });

    // Ask for name
    const name = prompt('Enter preset name:', preset.name);
    if (!name) return;
    preset.name = name;

    const presets = save.getBuildPresets();
    presets.push(preset);
    save.setBuildPresets(presets);
    this.showNotification('Build preset saved!', '#22c55e');
    this.createBuildPresets();
  }

  loadBuildPreset(preset) {
    const currentCar = save.getCurrentCarId();
    if (preset.carId !== currentCar) {
      this.showNotification(`Preset is for ${preset.name}, not your current car`, '#ef4444');
      return;
    }

    if (preset.engine) save.setInstalledEngineForCar(currentCar, preset.engine);
    if (preset.turbo) save.setInstalledTurboForCar(currentCar, preset.turbo);
    if (preset.tuning) save.setCarTuning(currentCar, preset.tuning);

    const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
      'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
      'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
    slots.forEach(slot => {
      if (preset.upgrades[slot]) {
        save.setInstalledUpgradeForCar(currentCar, slot, preset.upgrades[slot]);
      }
    });

    this.showNotification(`Loaded preset: ${preset.name}`, '#22c55e');
    this.updateEngineDisplay();
    this.updateTurboDisplay();
    this.updateInstalledUpgradesDisplay();
    this.refreshUpgradeShop();
    this.createBuildPresets();
  }

  shareBuildPreset() {
    const currentCar = save.getCurrentCarId();
    const preset = {
      carId: currentCar,
      engine: save.getInstalledEngineForCar(currentCar),
      turbo: save.getInstalledTurboForCar(currentCar),
      upgrades: {},
      tuning: save.getCarTuning(currentCar),
    };

    const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
      'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
      'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
    slots.forEach(slot => {
      const up = save.getInstalledUpgradeForCar(currentCar, slot);
      if (up) preset.upgrades[slot] = up;
    });

    // Encode as base64 string
    const encoded = btoa(JSON.stringify(preset));
    const shareText = `Drag Racing Build: ${encoded}`;

    // Try Web Share API, fallback to clipboard
    if (navigator.share) {
      navigator.share({ text: shareText }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareText).then(() => {
        this.showNotification('Build code copied to clipboard!', '#38bdf8');
      }).catch(() => {
        this.showNotification('Failed to copy build code', '#ef4444');
      });
    }
  }

  // ============ VEHICLE TRADING ============
  createVehicleTrading() {
    const { width } = this.cameras.main;
    const x = width - 320;
    const y = 795;
    const w = 300;
    const h = 120;
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0f1d, 0.88);
    bg.fillRoundedRect(x, y, w, h, 8);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.strokeRoundedRect(x, y, w, h, 8);
    this.add.text(x + w / 2, y + 12, 'QUICK GARAGE SWITCH', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);
    const ownedCars = save.getOwnedCarIds();
    const current = getCurrentCarId();
    const tradeables = ownedCars.filter(id => id !== current && ownedCars.length > 1);
    if (tradeables.length === 0) {
      this.add.text(x + 15, y + 34, 'Buy more cars to switch here', {
        fontFamily: '"Chakra Petch", sans-serif', fontSize: '11px', color: '#94a3b8'
      });
      return;
    }
    let yy = y + 34;
    this.tradeButtons = [];
    tradeables.forEach((id) => {
      const car = this.parts.cars.find(c => c.id === id);
      if (!car) return;
      const btn = this.add.text(x + 15, yy, 'Switch to ' + car.name, {
        fontFamily: '"Chakra Petch", sans-serif', fontSize: '11px', color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 4, y: 2 }
      }).setInteractive({ useHandCursor: true });
      btn.on('pointerdown', () => {
        setCurrentCarId(id);
        this.showNotification('Switched to ' + car.name, '#22c55e');
        this.updateCarsDisplay();
        this.updateEngineDisplay();
        this.updateTurboDisplay();
        this.updateInstalledUpgradesDisplay();
        this.refreshUpgradeShop();
        if (this.workshop) {
          const wheelColor = getWheelById(save.getCarWheelStyle(id)).color;
          this.workshop.updateCar(id, save.getCarPaint(id), save.getCarBodyStyle(id), wheelColor);
        }
      });
      this.tradeButtons.push(btn);
      yy += 20;
    });
  }
}

