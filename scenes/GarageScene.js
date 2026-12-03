// GarageScene.js
// AAA Tabbed Automotive Workshop, Live Showroom & Performance Shop
// Unified mobile-first & desktop 2-column layout with real buildCar()/dyno telemetry,
// drag-vs-tap touch scrolling, clipped viewport rendering, and live turntable previews.

import * as save from '../save.js';
import { getSignaturePaint } from '../signaturePaint.js';
import { getCurrentCarId, setCurrentCarId } from '../save.js';
import { GarageWorkshop } from '../garageWorkshop.js';
import { buildCar } from '../carBuilder.js';
import { simulateQuarterMile } from '../dyno.js';
import {
  registerCorePixelArt,
  getEngineSpriteKey,
  getTurboSpriteKey,
  createPixelCarTexture,
  getCarStyleForId,
  CAR_TEX_MULT,
} from '../pixelArt.js';
import { CHASSIS_UPGRADES, BODY_STYLES } from '../chassis.js';
import { WHEEL_STYLES, getWheelById } from '../pinkSlip.js';
import { SPOILER_STYLES, UNDERGLOW_COLORS, getUnderglowById } from '../cosmetics.js';
import { BARN_FINDS, getRestorationStageLabel } from '../barnFinds.js';
import { MULTI_PIECE_PARTS } from '../partsAssembly.js';
import SFX from '../sfx.js';

const ALL_SLOTS = [
  'intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
  'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
  'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous',
];

const SLOT_META = {
  intake:           { label: 'Intake',           group: 'engine',     accent: '#38bdf8' },
  exhaust:          { label: 'Exhaust',          group: 'engine',     accent: '#f97316' },
  ECU:              { label: 'ECU Flash',        group: 'engine',     accent: '#a855f7' },
  engineInternal:   { label: 'Internals',        group: 'engine',     accent: '#facc15' },
  forcedInduction:  { label: 'Boost Kit',        group: 'engine',     accent: '#ec4899' },
  fuelSystem:       { label: 'Fuel System',      group: 'engine',     accent: '#ef4444' },
  engineManagement: { label: 'Engine Mgmt',      group: 'engine',     accent: '#c084fc' },
  flywheel:         { label: 'Flywheel',         group: 'drivetrain', accent: '#38bdf8' },
  transmission:     { label: 'Transmission',     group: 'drivetrain', accent: '#22c55e' },
  finalDrive:       { label: 'Final Drive',      group: 'drivetrain', accent: '#f59e0b' },
  tires:            { label: 'Drag Tires',       group: 'chassis',    accent: '#22c55e' },
  weight:           { label: 'Weight Reduction', group: 'chassis',    accent: '#38bdf8' },
  suspension:       { label: 'Suspension',       group: 'chassis',    accent: '#f59e0b' },
  aero:             { label: 'Aero Kit',         group: 'chassis',    accent: '#a855f7' },
  brakes:           { label: 'Brakes',           group: 'chassis',    accent: '#ef4444' },
  nitrous:          { label: 'Nitrous (NOS)',    group: 'chassis',    accent: '#38bdf8' },
};

const PAINT_SWATCHES = [
  { name: 'Amber Gold',     color: 0xd97706 },
  { name: 'Sky Cyan',       color: 0x0284c7 },
  { name: 'Crimson Red',    color: 0xdc2626 },
  { name: 'Emerald',        color: 0x10b981 },
  { name: 'Hyper Violet',   color: 0x8b5cf6 },
  { name: 'Sunset Orange',  color: 0xea580c },
  { name: 'Neon Magenta',   color: 0xdb2777 },
  { name: 'Steel Silver',   color: 0x94a3b8 },
  { name: 'Midnight Black', color: 0x18181b },
  { name: 'Alpine White',   color: 0xf8fafc },
];

const LIVERY_STYLES = [
  { id: 'stock',   label: 'STOCK' },
  { id: 'racing',  label: 'RACING' },
  { id: 'sponsor', label: 'PRO TEAM' },
  { id: 'matte',   label: 'MATTE' },
  { id: 'chrome',  label: 'CHROME' },
];

export default class GarageScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GarageScene' });
  }

  create() {
    this.cameras.main.fadeIn(200, 4, 7, 17);
    this.parts = this.registry.get('parts');
    registerCorePixelArt(this, this.parts);

    // Reset per-visit instance state cleanly (Phaser reuses Scene instances)
    this.activeTab = this.activeTab || 'parts';
    this.subTab = this.subTab || {
      parts: 'all',
      power: 'engines',
      cars: 'all',
      style: 'paint',
      market: 'used',
    };
    this.scrollY = 0;
    this.maxScrollY = 0;
    this.isPointerDragging = false;
    this.wasDrag = false;
    this.dragStartY = null;
    this.dragStartScroll = 0;
    this.confirmModal = null;
    this.notifContainer = null;
    this.notifTimer = null;
    this.usedDeals = null;
    this.compareCar1 = null;
    this.compareCar2 = null;

    // Ensure valid current car is selected
    const owned = save.getOwnedCarIds();
    let currentCar = getCurrentCarId();
    if (!currentCar || !owned.includes(currentCar)) {
      currentCar = owned[0] || this.parts.cars[0].id;
      setCurrentCarId(currentCar);
    }

    // Initialize SFX
    this.sfx = new SFX();
    this.sfx.init();
    this.sfx.setVolume(save.getVolume() / 100);
    this.sfx.setSfxVolume(save.getSfxVolume() / 100);
    this.sfx.setUiVolume(save.getUiVolume() / 100);

    // Compute responsive layout geometry
    this.layout = this.computeLayout();

    // Base dark canvas backdrop
    const { width, height } = this.cameras.main;
    this.add.rectangle(width / 2, height / 2, width, height, 0x050812, 1).setDepth(0);

    // 1. Live Showroom Workshop Stage
    this.workshop = new GarageWorkshop(this);
    this.workshop.create(this.layout.stage);
    this.workshop.container.setDepth(50);

    // 2. Build Static Chrome Layers (all above depth 50 so scroll content at depth 20 clips cleanly!)
    this.createHeader();
    this.createShowroomOverlay();
    this.createTelemetryPanel();
    this.createTabBar();
    this.createSubTabBar();
    this.createBottomDock();

    // 3. Scrollable Content Layer (depth 20) + Scrollbar Indicator (depth 70)
    this.scrollContainer = this.add.container(0, 0).setDepth(20);
    this.scrollbarGfx = this.add.graphics().setDepth(70);

    // 4. Input handlers (mouse wheel + touch drag with 10px tap protection)
    this.setupScrollInput();

    // 5. Render initial data
    this.refreshAllDisplays(false);
    this.renderActiveTabContent(true);

    // Handle viewport resize / mobile orientation changes cleanly
    this.handleResize = () => {
      if (this.scene.isActive('GarageScene')) {
        this.scene.restart();
      }
    };
    this.scale.on('resize', this.handleResize, this);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      if (this.workshop) {
        this.workshop.destroy();
        this.workshop = null;
      }
      if (this.confirmModal) {
        this.confirmModal.destroy(true);
        this.confirmModal = null;
      }
      if (this.notifTimer) {
        this.notifTimer.remove();
        this.notifTimer = null;
      }
      if (this.notifContainer) {
        this.notifContainer.destroy(true);
        this.notifContainer = null;
      }
    });
  }

  computeLayout() {
    const { width, height } = this.cameras.main;
    const isMobile = width < 820;
    const headerH = 52;
    const dockH = isMobile ? 64 : 60;

    if (isMobile) {
      const stageH = height < 760 ? 154 : 176;
      const teleH = 62;
      const tabBarH = 44;
      const subBarH = 38;
      const stageY = headerH;
      const teleY = stageY + stageH;
      const tabY = teleY + teleH;
      const subY = tabY + tabBarH;
      const viewY = subY + subBarH;
      const viewBottom = height - dockH;
      return {
        isMobile: true,
        width,
        height,
        headerH,
        dockH,
        stage: {
          stageX: 0,
          stageY,
          stageW: width,
          stageH,
          wallHeight: Math.round(stageH * 0.62),
          pedestalY: stageY + Math.round(stageH * 0.72),
          carScale: height < 760 ? 2.8 : 3.2,
        },
        tele: { x: 0, y: teleY, w: width, h: teleH },
        tabs: { x: 0, y: tabY, w: width, h: tabBarH },
        subTabs: { x: 0, y: subY, w: width, h: subBarH },
        viewport: { x: 0, y: viewY, w: width, h: Math.max(120, viewBottom - viewY), bottom: viewBottom },
      };
    }

    // Desktop / wide landscape 2-column AAA Workshop layout
    const leftW = Math.round(Phaser.Math.Clamp(width * 0.39, 340, 440));
    const rightX = leftW;
    const rightW = width - leftW;
    const stageH = Math.min(276, Math.round((height - headerH - dockH) * 0.44));
    const stageY = headerH;
    const teleY = stageY + stageH;
    const teleH = height - dockH - teleY;
    const tabBarH = 46;
    const subBarH = 40;
    const viewY = headerH + tabBarH + subBarH;
    const viewBottom = height - dockH;

    return {
      isMobile: false,
      width,
      height,
      headerH,
      dockH,
      stage: {
        stageX: 0,
        stageY,
        stageW: leftW,
        stageH,
        wallHeight: Math.round(stageH * 0.62),
        pedestalY: stageY + Math.round(stageH * 0.72),
        carScale: 3.7,
      },
      tele: { x: 0, y: teleY, w: leftW, h: teleH },
      tabs: { x: rightX, y: headerH, w: rightW, h: tabBarH },
      subTabs: { x: rightX, y: headerH + tabBarH, w: rightW, h: subBarH },
      viewport: { x: rightX, y: viewY, w: rightW, h: Math.max(160, viewBottom - viewY), bottom: viewBottom },
    };
  }

  // =========================================================================
  // REAL VEHICLE TELEMETRY & STATS CALCULATOR
  // =========================================================================
  getInstalledUpgradesList(carId) {
    const list = [];
    for (const slot of ALL_SLOTS) {
      const uid = save.getInstalledUpgradeForCar(carId, slot);
      if (uid) {
        const up = this.parts.upgrades.find((u) => u.id === uid);
        if (up) list.push(up);
      }
    }
    return list;
  }

  computeVehicleMetrics(carId) {
    const carDef = this.parts.cars.find((c) => c.id === carId) || this.parts.cars[0];
    const engineId = save.getInstalledEngineForCar(carId) || carDef.defaultEngine;
    const engine = this.parts.engines.find((e) => e.id === engineId)
      || this.parts.engines.find((e) => e.id === carDef.defaultEngine)
      || this.parts.engines[0];
    const turboId = save.getInstalledTurboForCar(carId);
    const turbo = this.parts.turbos.find((t) => t.id === turboId) || null;
    const upgrades = this.getInstalledUpgradesList(carId);
    const health = save.getEngineHealth(carId);
    const tuning = save.getCarTuning(carId);
    const chassisId = save.getCarChassis(carId);

    const stats = buildCar(
      this.parts,
      carDef.id,
      engine.id,
      upgrades,
      tuning,
      health,
      chassisId,
      save.getCompletedAssemblyIds()
    );
    stats.turbo = turbo;

    const turboMult = turbo ? turbo.powerMultiplier : 1;
    const effectiveHp = Math.round(stats.power * turboMult);
    const effectiveTorque = Math.round(stats.torque * turboMult);
    const weightKg = Math.round(stats.weight);
    const pwrToWeight = effectiveHp / Math.max(400, weightKg);

    let perfClass = 'D';
    let classColor = '#94a3b8';
    if (pwrToWeight >= 0.85) { perfClass = 'S+'; classColor = '#ec4899'; }
    else if (pwrToWeight >= 0.55) { perfClass = 'S'; classColor = '#facc15'; }
    else if (pwrToWeight >= 0.38) { perfClass = 'A'; classColor = '#38bdf8'; }
    else if (pwrToWeight >= 0.26) { perfClass = 'B'; classColor = '#22c55e'; }
    else if (pwrToWeight >= 0.18) { perfClass = 'C'; classColor = '#f59e0b'; }

    const sim = simulateQuarterMile(stats, false);

    return {
      carDef,
      engine,
      turbo,
      upgrades,
      health,
      stats,
      effectiveHp,
      effectiveTorque,
      weightKg,
      traction: stats.traction,
      perfClass,
      classColor,
      quarterTimeSec: sim.quarterTimeSec,
      trapSpeedKmh: sim.trapSpeedKmh,
    };
  }

  getEffectiveCarPaint(carId) {
    const custom = save.getCarPaint(carId);
    if (typeof custom === 'string' && custom.startsWith('#')) {
      return parseInt(custom.slice(1), 16);
    }
    if (typeof custom === 'number') return custom;
    const defaultPalette = [
      0xd97706, 0x0284c7, 0xdc2626, 0x10b981, 0x8b5cf6,
      0xf59e0b, 0x06b6d4, 0x64748b, 0xec4899, 0xffffff,
      0x18181b, 0x2563eb, 0xb91c1c, 0x14b8a6, 0xfacc15,
    ];
    return defaultPalette[((carId || 1) - 1) % defaultPalette.length] || 0xd97706;
  }

  formatModifierBadges(upgrade) {
    const m = upgrade?.modifiers || {};
    const badges = [];
    if (m.power) badges.push(`+${Math.round(m.power * 100)}% HP`);
    if (m.torque) badges.push(`+${Math.round(m.torque * 100)}% TQ`);
    if (m.redline) {
      badges.push(Math.abs(m.redline) <= 2 ? `+${Math.round(m.redline * 100)}% RPM` : `+${m.redline} RPM`);
    }
    if (m.traction) badges.push(`+${Math.round(m.traction * 100)}% GRIP`);
    if (m.weight) badges.push(`${m.weight > 0 ? '+' : ''}${m.weight} KG`);
    if (m.gearRatio) badges.push(`${m.gearRatio > 0 ? '+' : ''}${Math.round(m.gearRatio * 100)}% GEARING`);
    if (m.powerMultiplier) {
      badges.push(m.duration ? `${m.powerMultiplier}x BOOST (${m.duration}s)` : `${m.powerMultiplier}x BOOST`);
    }
    if (upgrade?.nitrous && !m.powerMultiplier) {
      const n = upgrade.nitrous;
      badges.push(n.powerMultiplier ? `${n.powerMultiplier}x NOS (${n.duration}s)` : 'NOS BOOST');
    }
    return badges.length > 0 ? badges.join('  •  ') : 'Performance Upgrade';
  }

  // =========================================================================
  // PINNED HEADER, SHOWROOM CONTROLS & TELEMETRY PANEL
  // =========================================================================
  createHeader() {
    const { width, headerH } = this.layout;
    const bar = this.add.graphics().setDepth(90);
    bar.fillGradientStyle(0x091020, 0x091020, 0x050914, 0x050914, 0.98);
    bar.fillRect(0, 0, width, headerH);
    bar.lineStyle(1.5, 0x1e293b, 1);
    bar.lineBetween(0, headerH, width, headerH);

    // Menu button (glossy 3D pill)
    this.makePillButton(12, 9, 92, 34, '◀ MENU', '#38bdf8', 0x0f172a, 0x38bdf8, () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('MenuScene');
    }, 95, '12px');

    // Center Garage title on desktop
    if (!this.layout.isMobile) {
      this.add.text(width / 2, headerH / 2, 'GARAGE & PERFORMANCE SHOP', {
        fontSize: '18px',
        fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: '#facc15',
      }).setOrigin(0.5).setDepth(95);
    }

    // Bankroll & Rep badges on right
    this.moneyText = this.add.text(width - 14, 17, '$0', {
      fontSize: '15px',
      fontFamily: '"JetBrains Mono", monospace',
      fontStyle: 'bold',
      color: '#facc15',
    }).setOrigin(1, 0.5).setDepth(95);

    this.repText = this.add.text(width - 14, 37, '0 REP', {
      fontSize: '10px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8',
    }).setOrigin(1, 0.5).setDepth(95);
  }

  createShowroomOverlay() {
    const { stage, isMobile } = this.layout;
    const cx = stage.stageX + stage.stageW / 2;

    // Active Car Name + Class Pill at top of showroom stage
    this.stageCarTitle = this.add.text(cx, stage.stageY + 18, '', {
      fontSize: isMobile ? '17px' : '19px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: '#ffffff',
      stroke: '#040711',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(58);

    this.stageClassBadge = this.add.text(stage.stageX + stage.stageW - 12, stage.stageY + 18, '', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#040711',
      backgroundColor: '#facc15',
      padding: { x: 7, y: 3 },
    }).setOrigin(1, 0.5).setDepth(58);

    this.stageGarageCount = this.add.text(stage.stageX + 12, stage.stageY + 18, '', {
      fontSize: '10px',
      fontFamily: '"JetBrains Mono", monospace',
      fontStyle: 'bold',
      color: '#94a3b8',
      backgroundColor: '#091020',
      padding: { x: 6, y: 3 },
    }).setOrigin(0, 0.5).setDepth(58);

    // Quick Prev / Next Car Switcher Arrows flanking the turntable (big 42x42 touch hit boxes!)
    const arrowY = stage.pedestalY - 6;
    this.prevCarBtn = this.makePillButton(stage.stageX + 10, arrowY - 21, 40, 42, '◀', '#e2e8f0', 0x0b1326, 0x334155, () => {
      this.switchCar(-1);
    }, 58, '15px');
    this.nextCarBtn = this.makePillButton(stage.stageX + stage.stageW - 50, arrowY - 21, 40, 42, '▶', '#e2e8f0', 0x0b1326, 0x334155, () => {
      this.switchCar(1);
    }, 58, '15px');
  }

  createTelemetryPanel() {
    const { tele, isMobile } = this.layout;
    this.teleContainer = this.add.container(0, 0).setDepth(56);
    this.teleBg = this.add.graphics().setDepth(55);
    this.teleBg.fillStyle(0x070c18, 0.98);
    this.teleBg.fillRect(tele.x, tele.y, tele.w, tele.h);
    this.teleBg.lineStyle(1, 0x1e293b, 1);
    this.teleBg.lineBetween(tele.x, tele.y + tele.h, tele.x + tele.w, tele.y + tele.h);
    if (!isMobile) {
      // Vertical divider between left showroom column & right shop column
      this.teleBg.lineBetween(tele.x + tele.w, this.layout.headerH, tele.x + tele.w, this.layout.height - this.layout.dockH);
    }
  }

  refreshTelemetryPanel() {
    this.teleContainer.removeAll(true);
    const carId = getCurrentCarId();
    const m = this.computeVehicleMetrics(carId);
    const { tele, isMobile } = this.layout;

    // Update showroom header badges
    const owned = save.getOwnedCarIds();
    const idx = Math.max(0, owned.indexOf(carId));
    this.stageCarTitle.setText(m.carDef.name.toUpperCase());
    this.stageClassBadge.setText(`${m.perfClass} CLASS`).setStyle({ backgroundColor: m.classColor, color: '#040711' });
    this.stageGarageCount.setText(`CAR ${idx + 1}/${owned.length}`);
    const multiCar = owned.length > 1;
    this.prevCarBtn.setVisible(multiCar);
    this.nextCarBtn.setVisible(multiCar);

    if (isMobile) {
      // 4 sleek live stat tiles in a crisp single row
      const pad = 8;
      const gap = 6;
      const tileW = Math.floor((tele.w - pad * 2 - gap * 3) / 4);
      const tileH = tele.h - 12;
      const tileY = tele.y + 6;

      const healthColor = m.health > 70 ? '#22c55e' : m.health > 35 ? '#facc15' : '#ef4444';
      const tiles = [
        { label: 'POWER',    val: `${m.effectiveHp} HP`,     sub: m.turbo ? `x${m.turbo.powerMultiplier} TURBO` : m.engine.type || 'N/A', color: '#38bdf8' },
        { label: 'WEIGHT',   val: `${m.weightKg} KG`,        sub: `GRIP ${Math.round(m.traction * 100)}%`,                                 color: '#facc15' },
        { label: '1/4 MILE', val: `${m.quarterTimeSec}s`,    sub: `${m.trapSpeedKmh} KM/H`,                                               color: '#a855f7' },
        { label: 'HEALTH',   val: `${m.health}%`,            sub: m.health < 45 ? 'REPAIR!' : `${m.upgrades.length}/16 MODS`,             color: healthColor },
      ];

      tiles.forEach((t, i) => {
        const tx = tele.x + pad + i * (tileW + gap);
        const g = this.add.graphics();
        g.fillStyle(0x0c1428, 0.96);
        g.fillRoundedRect(tx, tileY, tileW, tileH, 7);
        g.lineStyle(1, 0x1e293b, 1);
        g.strokeRoundedRect(tx, tileY, tileW, tileH, 7);
        this.teleContainer.add(g);

        this.teleContainer.add(this.add.text(tx + tileW / 2, tileY + 10, t.label, {
          fontSize: '9px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#64748b',
        }).setOrigin(0.5));
        this.teleContainer.add(this.add.text(tx + tileW / 2, tileY + 26, t.val, {
          fontSize: '13px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: t.color,
        }).setOrigin(0.5));
        this.teleContainer.add(this.add.text(tx + tileW / 2, tileY + 41, t.sub, {
          fontSize: '8.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#94a3b8',
        }).setOrigin(0.5));
      });
      return;
    }

    // Desktop Left-Column Rich Telemetry Spec Sheet with progress bars
    const pad = 16;
    const innerW = tele.w - pad * 2;
    let y = tele.y + 14;

    // Engine + Turbo Summary Chip
    const chipBg = this.add.graphics();
    chipBg.fillStyle(0x0c1428, 0.96);
    chipBg.fillRoundedRect(tele.x + pad, y, innerW, 56, 8);
    chipBg.lineStyle(1, 0x1e293b, 1);
    chipBg.strokeRoundedRect(tele.x + pad, y, innerW, 56, 8);
    this.teleContainer.add(chipBg);

    this.teleContainer.add(this.add.text(tele.x + pad + 12, y + 16, `ENGINE: ${m.engine.name}`, {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15',
    }).setOrigin(0, 0.5));

    this.teleContainer.add(this.add.text(tele.x + pad + 12, y + 38, `TURBO: ${m.turbo ? `${m.turbo.name} (x${m.turbo.powerMultiplier})` : 'Naturally Aspirated'}`, {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#c084fc',
    }).setOrigin(0, 0.5));
    y += 68;

    // Live 1/4 Mile & Trap Speed Strip
    const etBg = this.add.graphics();
    etBg.fillStyle(0x0f1d38, 0.95);
    etBg.fillRoundedRect(tele.x + pad, y, innerW, 44, 8);
    etBg.lineStyle(1, 0x38bdf8, 0.5);
    etBg.strokeRoundedRect(tele.x + pad, y, innerW, 44, 8);
    this.teleContainer.add(etBg);

    this.teleContainer.add(this.add.text(tele.x + pad + 12, y + 22, `EST. 1/4 MILE: ${m.quarterTimeSec}s`, {
      fontSize: '13px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#38bdf8',
    }).setOrigin(0, 0.5));
    this.teleContainer.add(this.add.text(tele.x + pad + innerW - 12, y + 22, `${m.trapSpeedKmh} KM/H`, {
      fontSize: '12px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#facc15',
    }).setOrigin(1, 0.5));
    y += 56;

    // Visual Stat Bars
    const healthColor = m.health > 70 ? 0x22c55e : m.health > 35 ? 0xfacc15 : 0xef4444;
    const bars = [
      { label: 'POWER',  valText: `${m.effectiveHp} HP`,                  ratio: Math.min(1, m.effectiveHp / 1500),     color: 0x38bdf8 },
      { label: 'TORQUE', valText: `${m.effectiveTorque} Nm`,              ratio: Math.min(1, m.effectiveTorque / 1600), color: 0xa855f7 },
      { label: 'GRIP',   valText: `${Math.round(m.traction * 100)}%`,     ratio: Math.min(1, m.traction / 1.5),         color: 0x22c55e },
      { label: 'WEIGHT', valText: `${m.weightKg} kg`,                     ratio: Math.max(0.12, 1 - (m.weightKg - 700) / 1400), color: 0xf59e0b },
      { label: 'HEALTH', valText: `${m.health}%`,                         ratio: m.health / 100,                        color: healthColor },
    ];

    const rowGap = Math.min(34, Math.max(24, Math.floor((tele.y + tele.h - y - 28) / bars.length)));
    bars.forEach((b) => {
      this.teleContainer.add(this.add.text(tele.x + pad, y, b.label, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#94a3b8',
      }));
      this.teleContainer.add(this.add.text(tele.x + pad + innerW, y, b.valText, {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#e2e8f0',
      }).setOrigin(1, 0));

      const barG = this.add.graphics();
      barG.fillStyle(0x111a2e, 1);
      barG.fillRoundedRect(tele.x + pad, y + 14, innerW, 7, 3);
      barG.fillStyle(b.color, 0.95);
      barG.fillRoundedRect(tele.x + pad, y + 14, Math.max(6, Math.round(innerW * b.ratio)), 7, 3);
      this.teleContainer.add(barG);
      y += rowGap;
    });

    this.teleContainer.add(this.add.text(tele.x + pad, Math.min(y + 4, tele.y + tele.h - 20), `INSTALLED UPGRADES: ${m.upgrades.length} / ${ALL_SLOTS.length} SLOTS`, {
      fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#64748b',
    }));
  }

  // =========================================================================
  // CATEGORY TAB BAR + SUB-FILTER BAR
  // =========================================================================
  createTabBar() {
    this.tabContainer = this.add.container(0, 0).setDepth(65);
    this.renderTabBar();
  }

  renderTabBar() {
    this.tabContainer.removeAll(true);
    const { tabs } = this.layout;

    const bg = this.add.graphics();
    bg.fillStyle(0x060b16, 0.98);
    bg.fillRect(tabs.x, tabs.y, tabs.w, tabs.h);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.lineBetween(tabs.x, tabs.y + tabs.h, tabs.x + tabs.w, tabs.y + tabs.h);
    this.tabContainer.add(bg);

    const items = [
      { id: 'parts',  label: 'PARTS',   accent: 0x38bdf8, textColor: '#38bdf8' },
      { id: 'power',  label: 'ENGINES', accent: 0xfacc15, textColor: '#facc15' },
      { id: 'cars',   label: 'CARS',    accent: 0x22c55e, textColor: '#22c55e' },
      { id: 'style',  label: 'STYLE',   accent: 0xec4899, textColor: '#ec4899' },
      { id: 'market', label: 'MARKET',  accent: 0xa855f7, textColor: '#a855f7' },
    ];

    const pad = 8;
    const gap = 6;
    const btnW = Math.floor((tabs.w - pad * 2 - gap * (items.length - 1)) / items.length);
    const btnH = tabs.h - 10;
    const btnY = tabs.y + 5;

    items.forEach((item, idx) => {
      const bx = tabs.x + pad + idx * (btnW + gap);
      const isActive = this.activeTab === item.id;

      const g = this.add.graphics();
      g.fillStyle(isActive ? item.accent : 0x0e172c, isActive ? 0.96 : 0.95);
      g.fillRoundedRect(bx, btnY, btnW, btnH, 8);
      if (isActive) {
        g.fillStyle(0xffffff, 0.2);
        g.fillRoundedRect(bx + 3, btnY + 2, btnW - 6, 9, 5);
      } else {
        g.lineStyle(1, 0x1e293b, 1);
        g.strokeRoundedRect(bx, btnY, btnW, btnH, 8);
      }

      const hit = this.add.rectangle(bx + btnW / 2, btnY + btnH / 2, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      const txt = this.add.text(bx + btnW / 2, btnY + btnH / 2, item.label, {
        fontSize: this.layout.isMobile ? '11px' : '12px',
        fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: isActive ? '#050812' : item.textColor,
      }).setOrigin(0.5);

      hit.on('pointerdown', () => {
        if (this.activeTab === item.id) return;
        if (this.sfx) this.sfx.click();
        this.activeTab = item.id;
        this.renderTabBar();
        this.renderSubTabBar();
        this.renderActiveTabContent(true);
      });

      this.tabContainer.add([g, hit, txt]);
    });
  }

  createSubTabBar() {
    this.subTabContainer = this.add.container(0, 0).setDepth(65);
    this.renderSubTabBar();
  }

  getSubTabOptions(tabId) {
    if (tabId === 'parts') {
      return [
        { id: 'all',        label: 'ALL (16)' },
        { id: 'engine',     label: 'ENGINE' },
        { id: 'drivetrain', label: 'DRIVE' },
        { id: 'chassis',    label: 'GRIP' },
        { id: 'workbench',  label: 'WORKBENCH' },
      ];
    }
    if (tabId === 'power') {
      return [
        { id: 'engines',   label: 'ENGINES' },
        { id: 'crateonly', label: 'CRATE ONLY' },
        { id: 'owned',     label: 'MY ENGINES' },
        { id: 'turbos',    label: 'TURBOS (6)' },
      ];
    }
    if (tabId === 'cars') {
      const ownedCount = save.getOwnedCarIds().length;
      return [
        { id: 'all',       label: `SHOWROOM (${this.parts.cars.length})` },
        { id: 'owned',     label: `MY GARAGE (${ownedCount})` },
        { id: 'barnfinds', label: `BARNFINDS (${BARN_FINDS.length})` },
      ];
    }
    if (tabId === 'style') {
      return [
        { id: 'paint',   label: 'PAINT' },
        { id: 'chassis', label: 'CHASSIS' },
        { id: 'bodies',  label: 'BODIES' },
        { id: 'wheels',  label: 'WHEELS' },
        { id: 'aero',    label: 'AERO' },
      ];
    }
    return [
      { id: 'used',    label: 'USED PARTS' },
      { id: 'auction', label: 'AUCTIONS' },
      { id: 'compare', label: 'COMPARE' },
      { id: 'presets', label: 'PRESETS' },
    ];
  }

  renderSubTabBar() {
    this.subTabContainer.removeAll(true);
    const { subTabs } = this.layout;

    const bg = this.add.graphics();
    bg.fillStyle(0x091020, 0.98);
    bg.fillRect(subTabs.x, subTabs.y, subTabs.w, subTabs.h);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.lineBetween(subTabs.x, subTabs.y + subTabs.h, subTabs.x + subTabs.w, subTabs.y + subTabs.h);
    this.subTabContainer.add(bg);

    const opts = this.getSubTabOptions(this.activeTab);
    const activeSub = this.subTab[this.activeTab] || opts[0].id;
    const pad = 8;
    const gap = 5;
    const btnW = Math.floor((subTabs.w - pad * 2 - gap * (opts.length - 1)) / opts.length);
    const btnH = subTabs.h - 10;
    const btnY = subTabs.y + 5;

    opts.forEach((opt, idx) => {
      const bx = subTabs.x + pad + idx * (btnW + gap);
      const selected = activeSub === opt.id;
      const isSpecial = opt.id === 'workbench' || opt.id === 'crateonly' || opt.id === 'barnfinds';
      const borderCol = selected ? (isSpecial ? 0xfacc15 : 0x38bdf8) : (isSpecial ? 0x4338ca : 0x1e293b);
      const fillCol = selected ? (isSpecial ? 0x2e1f4d : 0x17294a) : 0x0b1222;
      const g = this.add.graphics();
      g.fillStyle(fillCol, 1);
      g.fillRoundedRect(bx, btnY, btnW, btnH, 6);
      g.lineStyle(1.5, borderCol, 1);
      g.strokeRoundedRect(bx, btnY, btnW, btnH, 6);

      const hit = this.add.rectangle(bx + btnW / 2, btnY + btnH / 2, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      const txt = this.add.text(bx + btnW / 2, btnY + btnH / 2, opt.label, {
        fontSize: this.layout.isMobile ? (opts.length >= 5 ? '8.5px' : '9.5px') : '11px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: selected ? '#ffffff' : (isSpecial ? '#facc15' : '#94a3b8'),
      }).setOrigin(0.5);

      hit.on('pointerdown', () => {
        if (this.sfx) this.sfx.click();
        this.subTab[this.activeTab] = opt.id;
        this.renderSubTabBar();
        this.renderActiveTabContent(true);
      });

      this.subTabContainer.add([g, hit, txt]);
    });
  }

  // =========================================================================
  // PINNED BOTTOM ACTION DOCK
  // =========================================================================
  createBottomDock() {
    const { width, height, dockH, isMobile } = this.layout;
    const dockTop = height - dockH;
    const bg = this.add.graphics().setDepth(90);
    bg.fillGradientStyle(0x080f20, 0x080f20, 0x040711, 0x040711, 0.98);
    bg.fillRect(0, dockTop, width, dockH);
    bg.lineStyle(1.5, 0x1e293b, 1);
    bg.lineBetween(0, dockTop, width, dockTop);

    const actions = [
      { key: 'race',   label: '🏁 RACE',   color: '#ffffff', fill: 0x0284c7, border: 0x38bdf8, weight: 1.35, fn: () => {
        if (this.sfx) this.sfx.click();
        this.registry.set('isSecretVaultRace', false);
        this.registry.set('isTournamentRace', false);
        this.registry.set('pinkSlipBossId', null);
        this.registry.set('careerStageId', null);
        this.scene.start('RaceScene');
      } },
      { key: 'shop',   label: 'SHOP',      color: '#040711', fill: 0xfacc15, border: 0xfef08a, weight: 1.25, fn: () => { if (this.sfx) this.sfx.click(); this.scene.start('ShopScene', { tab: 'parts' }); } },
      { key: 'tune',   label: 'TUNE',      color: '#38bdf8', fill: 0x111a33, border: 0x334155, weight: 0.95, fn: () => { if (this.sfx) this.sfx.click(); this.startTuningScene(getCurrentCarId()); } },
      { key: 'dyno',   label: 'DYNO',      color: '#22c55e', fill: 0x111a33, border: 0x334155, weight: 0.95, fn: () => { if (this.sfx) this.sfx.click(); this.scene.start('DynoScene', { carId: getCurrentCarId() }); } },
      { key: 'repair', label: 'REPAIR',    color: '#ef4444', fill: 0x111a33, border: 0x334155, weight: 1.0,  fn: () => { const c = getCurrentCarId(); if (c) this.repairEngine(c); } },
    ];

    const pad = 10;
    const gap = 8;
    const totalWeight = actions.reduce((s, a) => s + a.weight, 0);
    const availW = width - pad * 2 - gap * (actions.length - 1);
    const btnH = dockH - 16;
    const btnY = dockTop + 8;

    let curX = pad;
    this.dockRepairLabel = null;
    actions.forEach((act) => {
      const bw = Math.floor((availW * act.weight) / totalWeight);
      const btn = this.makePillButton(
        curX,
        btnY,
        bw,
        btnH,
        act.label,
        act.color,
        act.fill,
        act.border,
        act.fn,
        95,
        act.key === 'race' ? (isMobile ? '13px' : '15px') : (isMobile ? '11px' : '12px')
      );
      if (act.key === 'repair') {
        this.dockRepairLabel = btn.getAt(2);
      }
      curX += bw + gap;
    });
  }

  // =========================================================================
  // TOUCH-SAFE SCROLLING ENGINE (WHEEL + DRAG WITH 10px TAP THRESHOLD)
  // =========================================================================
  setupScrollInput() {
    this.input.on('wheel', (pointer, _objs, _dx, dy) => {
      if (this.confirmModal) return;
      if (!this.isInsideViewport(pointer.x, pointer.y)) return;
      this.setScrollY(this.scrollY + dy * 0.55);
    });

    this.input.on('pointerdown', (pointer) => {
      if (this.confirmModal) return;
      this.wasDrag = false;
      if (this.isInsideViewport(pointer.x, pointer.y)) {
        this.isPointerDragging = true;
        this.dragStartY = pointer.y;
        this.dragStartScroll = this.scrollY;
      } else {
        this.isPointerDragging = false;
        this.dragStartY = null;
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (!pointer.isDown || !this.isPointerDragging || this.dragStartY === null) return;
      const dy = this.dragStartY - pointer.y;
      if (Math.abs(dy) > 10) {
        this.wasDrag = true;
      }
      if (this.wasDrag) {
        this.setScrollY(this.dragStartScroll + dy);
      }
    });

    this.input.on('pointerup', () => {
      this.isPointerDragging = false;
      this.dragStartY = null;
    });
  }

  isInsideViewport(x, y) {
    const vp = this.layout.viewport;
    return x >= vp.x && x <= vp.x + vp.w && y >= vp.y && y <= vp.bottom;
  }

  setScrollY(nextY) {
    this.scrollY = Phaser.Math.Clamp(nextY, 0, this.maxScrollY);
    if (this.scrollContainer) {
      this.scrollContainer.setY(-this.scrollY);
    }
    this.drawScrollbar();
  }

  drawScrollbar() {
    if (!this.scrollbarGfx) return;
    this.scrollbarGfx.clear();
    if (this.maxScrollY <= 4) return;

    const vp = this.layout.viewport;
    const trackX = vp.x + vp.w - 6;
    const trackY = vp.y + 6;
    const trackH = vp.h - 12;
    const totalContentH = vp.h + this.maxScrollY;
    const thumbH = Math.max(28, Math.round((vp.h / totalContentH) * trackH));
    const thumbY = trackY + Math.round((this.scrollY / this.maxScrollY) * (trackH - thumbH));

    this.scrollbarGfx.fillStyle(0x1e293b, 0.55);
    this.scrollbarGfx.fillRoundedRect(trackX, trackY, 4, trackH, 2);
    this.scrollbarGfx.fillStyle(0x38bdf8, 0.85);
    this.scrollbarGfx.fillRoundedRect(trackX, thumbY, 4, thumbH, 2);
  }

  // Tap helper for items inside the scrollable viewport (ignores drags & clicks outside viewport!)
  bindScrollTap(gameObject, callback) {
    gameObject.setInteractive({ useHandCursor: true });
    gameObject.on('pointerup', (pointer) => {
      if (this.confirmModal) return;
      if (this.wasDrag) return;
      if (!this.isInsideViewport(pointer.x, pointer.y)) return;
      callback();
    });
    return gameObject;
  }

  // =========================================================================
  // MAIN TAB ROUTER & CONTENT BUILDERS
  // =========================================================================
  renderActiveTabContent(resetScroll = false) {
    const prevScroll = resetScroll ? 0 : this.scrollY;
    this.scrollContainer.removeAll(true);

    const vp = this.layout.viewport;
    const padX = 12;
    const contentX = vp.x + padX;
    const contentW = vp.w - padX * 2 - 6; // leave clean gutter for scrollbar
    let endY = vp.y + 10;

    if (this.activeTab === 'parts') {
      endY = this.renderPartsTab(contentX, endY, contentW);
    } else if (this.activeTab === 'power') {
      endY = this.renderPowertrainTab(contentX, endY, contentW);
    } else if (this.activeTab === 'cars') {
      endY = this.renderShowroomTab(contentX, endY, contentW);
    } else if (this.activeTab === 'style') {
      endY = this.renderStyleTab(contentX, endY, contentW);
    } else if (this.activeTab === 'market') {
      endY = this.renderMarketTab(contentX, endY, contentW);
    }

    const totalH = (endY + 14) - vp.y;
    this.maxScrollY = Math.max(0, totalH - vp.h);
    this.setScrollY(prevScroll);
  }

  // --- TAB 1: GARAGE PARTS INVENTORY (SEPARATE STANDALONE PIECES + SHOP LINKS) ---
  renderPartsTab(x, startY, w) {
    const carId = getCurrentCarId();
    const filter = this.subTab.parts || 'all';
    if (filter === 'workbench') {
      return this.renderWorkbenchSubTab(x, startY, w);
    }

    const ownedUpgrades = save.getOwnedUpgradeIds();
    const slots = ALL_SLOTS.filter((slot) => filter === 'all' || SLOT_META[slot]?.group === filter);
    let y = startY;

    // Prominent Parts Shop Banner
    const bannerH = 50;
    const bgB = this.add.graphics();
    bgB.fillGradientStyle(0x1e293b, 0x0f172a, 0x0b1222, 0x0f172a, 0.96);
    bgB.fillRoundedRect(x, y, w, bannerH, 10);
    bgB.lineStyle(1.4, 0xfacc15, 0.85);
    bgB.strokeRoundedRect(x, y, w, bannerH, 10);
    this.scrollContainer.add(bgB);

    this.scrollContainer.add(this.add.text(x + 12, y + 16, `🔧 MY PARTS INVENTORY (${ownedUpgrades.length} OWNED)`, {
      fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15',
    }).setOrigin(0, 0.5));
    this.scrollContainer.add(this.add.text(x + 12, y + 35, 'Equip any separate piece you own, or visit the Parts Shop to buy new pieces!', {
      fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', color: '#cbd5e1',
    }).setOrigin(0, 0.5));
    this.addScrollActionButton(x + w - 96, y + 8, 86, 34, '🛒 SHOP', '#040711', 0xfacc15, 0xfef08a, () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('ShopScene', { tab: 'parts' });
    });
    y += bannerH + 10;

    const gap = 8;

    slots.forEach((slot) => {
      const meta = SLOT_META[slot] || { label: slot, accent: '#38bdf8' };
      const allSlotParts = this.parts.upgrades.filter((u) => u.slot === slot).sort((a, b) => a.price - b.price);
      if (allSlotParts.length === 0) return;

      const ownedSlotParts = allSlotParts.filter((u) => ownedUpgrades.includes(u.id));
      const installedId = save.getInstalledUpgradeForCar(carId, slot);
      const installedPart = allSlotParts.find((u) => u.id === installedId) || null;
      const accentInt = Phaser.Display.Color.HexStringToColor(meta.accent).color;

      const rowH = 34;
      const rowGap = 5;
      const listH = ownedSlotParts.length > 0 ? ownedSlotParts.length * (rowH + rowGap) + 4 : 26;
      const cardH = 44 + listH + 6;

      const g = this.add.graphics();
      g.fillStyle(installedPart ? 0x0b1a2a : 0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.2, installedPart ? accentInt : 0x1e293b, 0.9);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      g.fillStyle(accentInt, 0.92);
      g.fillRoundedRect(x + 2, y + 8, 4, cardH - 16, 2);
      this.scrollContainer.add(g);

      // Header row: Slot Name + Installed Summary + Go to Shop button
      this.scrollContainer.add(this.add.text(x + 14, y + 16, meta.label.toUpperCase(), {
        fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: meta.accent,
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 14, y + 32, installedPart
        ? `EQUIPPED: ${installedPart.name} (${this.formatModifierBadges(installedPart)})`
        : `STOCK  •  ${ownedSlotParts.length} OWNED / ${allSlotParts.length} IN SHOP`, {
        fontSize: '9px', fontFamily: '"JetBrains Mono", monospace',
        color: installedPart ? '#86efac' : '#94a3b8',
        wordWrap: { width: w - 122 },
      }).setOrigin(0, 0.5));

      this.addScrollActionButton(x + w - 98, y + 7, 88, 30, `🛒 SHOP (${allSlotParts.length})`, '#facc15', 0x0f172a, 0xfacc15, () => {
        if (this.sfx) this.sfx.click();
        this.scene.start('ShopScene', { tab: 'parts', slot });
      });

      // Owned separate parts list (tap EQUIP or REMOVE freely — zero sequential lock!)
      let ry = y + 46;
      if (ownedSlotParts.length === 0) {
        this.scrollContainer.add(this.add.text(x + 14, ry + 8, 'No parts owned yet — tap SHOP to buy any standalone piece.', {
          fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', color: '#64748b',
        }).setOrigin(0, 0.5));
      } else {
        ownedSlotParts.forEach((part) => {
          const isEq = installedId === part.id;
          const rg = this.add.graphics();
          rg.fillStyle(isEq ? 0x0b2520 : 0x111a2e, 0.96);
          rg.fillRoundedRect(x + 12, ry, w - 24, rowH, 6);
          rg.lineStyle(1, isEq ? 0x22c55e : 0x334155, 0.9);
          rg.strokeRoundedRect(x + 12, ry, w - 24, rowH, 6);
          this.scrollContainer.add(rg);

          this.scrollContainer.add(this.add.text(x + 20, ry + 11, part.name, {
            fontSize: '10.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
            color: isEq ? '#86efac' : '#ffffff',
          }).setOrigin(0, 0.5));

          this.scrollContainer.add(this.add.text(x + 20, ry + 24, this.formatModifierBadges(part), {
            fontSize: '8.5px', fontFamily: '"JetBrains Mono", monospace', color: '#38bdf8',
          }).setOrigin(0, 0.5));

          this.addScrollActionButton(
            x + w - 94,
            ry + 3,
            76,
            rowH - 6,
            isEq ? 'REMOVE' : 'EQUIP',
            isEq ? '#fca5a5' : '#ffffff',
            isEq ? 0x3f1d24 : 0x0284c7,
            isEq ? 0xef4444 : 0x38bdf8,
            () => {
              if (isEq) {
                save.setInstalledUpgradeForCar(carId, slot, null);
                if (this.sfx) this.sfx.click();
                this.showNotification(`Removed ${part.name} (Stock)`, '#94a3b8');
              } else {
                save.setInstalledUpgradeForCar(carId, slot, part.id);
                save.incrementTotalUpgrades();
                if (this.sfx) this.sfx.installPart();
                this.showNotification(`Equipped ${part.name}!`, '#22c55e');
              }
              this.refreshAllDisplays(false);
              this.renderActiveTabContent(false);
            }
          );

          ry += rowH + rowGap;
        });
      }

      y += cardH + gap;
    });

    return y;
  }

  // --- MULTI-PIECE PARTS ASSEMBLY WORKBENCH ---
  renderWorkbenchSubTab(x, startY, w) {
    const ownedMap = save.getAssemblyPieces();
    const workStepsMap = save.getAssemblyWorkSteps();
    const completedIds = save.getCompletedAssemblyIds();
    const money = save.getMoney();
    let y = startY;

    // Intro Banner
    const bannerH = 54;
    const bgB = this.add.graphics();
    bgB.fillGradientStyle(0x172554, 0x1e1b4b, 0x0f172a, 0x1e1b4b, 0.96);
    bgB.fillRoundedRect(x, y, w, bannerH, 10);
    bgB.lineStyle(1.4, 0x38bdf8, 0.85);
    bgB.strokeRoundedRect(x, y, w, bannerH, 10);
    this.scrollContainer.add(bgB);

    this.scrollContainer.add(this.add.text(x + 12, y + 17, `🔧 MASTERWORK WORKBENCH  (${completedIds.length}/${MULTI_PIECE_PARTS.length} BUILT)`, {
      fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15',
    }).setOrigin(0, 0.5));
    this.scrollContainer.add(this.add.text(x + 12, y + 37, 'Collect salvage pieces from Races, Crates, or scrap buys — then machine & assemble!', {
      fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', color: '#cbd5e1',
      wordWrap: { width: w - 24 },
    }).setOrigin(0, 0.5));
    y += bannerH + 10;

    MULTI_PIECE_PARTS.forEach((kit) => {
      const ownedPieces = Array.isArray(ownedMap[kit.id]) ? ownedMap[kit.id] : [];
      const workDone = Number(workStepsMap[kit.id]) || 0;
      const isCompleted = completedIds.includes(kit.id);
      const allPiecesOwned = kit.pieces.every((p) => ownedPieces.includes(p.id));
      const accentInt = Phaser.Display.Color.HexStringToColor(kit.accentColor || '#38bdf8').color;

      const cols = 2;
      const pieceRows = Math.ceil(kit.pieces.length / cols);
      const chipH = 30;
      const chipGap = 6;
      const chipsBlockH = pieceRows * (chipH + chipGap);
      const footerH = isCompleted ? 34 : (allPiecesOwned ? 56 : 36);
      const cardH = 54 + chipsBlockH + footerH + 8;

      const g = this.add.graphics();
      g.fillStyle(isCompleted ? 0x091d17 : 0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.5, isCompleted ? 0x22c55e : (allPiecesOwned ? 0xfacc15 : 0x1e293b), 1);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      g.fillStyle(isCompleted ? 0x22c55e : accentInt, 0.95);
      g.fillRoundedRect(x + 2, y + 8, 4, cardH - 16, 2);
      this.scrollContainer.add(g);

      // Header row: Category + Kit Name + Bonus pill
      this.scrollContainer.add(this.add.text(x + 14, y + 15, `${kit.category}  •  ${kit.bonusLabel}`, {
        fontSize: '9.5px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold',
        color: isCompleted ? '#22c55e' : kit.accentColor,
      }).setOrigin(0, 0.5));

      const statusBadge = isCompleted
        ? '✓ ACTIVE'
        : allPiecesOwned
          ? `WORK ${workDone}/${kit.workSteps.length}`
          : `PIECES ${ownedPieces.length}/${kit.pieces.length}`;
      this.scrollContainer.add(this.add.text(x + w - 12, y + 15, statusBadge, {
        fontSize: '9.5px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold',
        color: isCompleted ? '#22c55e' : (allPiecesOwned ? '#facc15' : '#94a3b8'),
      }).setOrigin(1, 0.5));

      this.scrollContainer.add(this.add.text(x + 14, y + 34, kit.name, {
        fontSize: '13.5px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
      }).setOrigin(0, 0.5));

      // Piece checklist chips (tap missing piece to buy salvage scrap!)
      const chipStartY = y + 48;
      const chipPadX = 12;
      const chipW = Math.floor((w - chipPadX * 2 - chipGap * (cols - 1)) / cols);

      kit.pieces.forEach((piece, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = x + chipPadX + col * (chipW + chipGap);
        const cy = chipStartY + row * (chipH + chipGap);
        const hasPiece = isCompleted || ownedPieces.includes(piece.id);
        const canBuy = money >= piece.scrapPrice;

        const cg = this.add.graphics();
        cg.fillStyle(hasPiece ? 0x0b2520 : 0x111a2e, 0.96);
        cg.fillRoundedRect(cx, cy, chipW, chipH, 6);
        cg.lineStyle(1, hasPiece ? 0x22c55e : (canBuy ? 0x38bdf8 : 0x334155), 0.9);
        cg.strokeRoundedRect(cx, cy, chipW, chipH, 6);
        this.scrollContainer.add(cg);

        const labelStr = hasPiece
          ? `✓ ${piece.name}`
          : `+ ${piece.name}`;
        this.scrollContainer.add(this.add.text(cx + 7, cy + chipH / 2, labelStr, {
          fontSize: '9px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: hasPiece ? '#86efac' : '#e2e8f0',
        }).setOrigin(0, 0.5));

        if (!hasPiece) {
          this.scrollContainer.add(this.add.text(cx + chipW - 6, cy + chipH / 2, `$${piece.scrapPrice.toLocaleString()}`, {
            fontSize: '8.5px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold',
            color: canBuy ? '#facc15' : '#ef4444',
          }).setOrigin(1, 0.5));

          const hit = this.add.rectangle(cx + chipW / 2, cy + chipH / 2, chipW, chipH, 0x000000, 0);
          this.bindScrollTap(hit, () => {
            const curMoney = save.getMoney();
            if (curMoney < piece.scrapPrice) {
              if (this.sfx) this.sfx.error();
              this.showNotification(`Need $${piece.scrapPrice.toLocaleString()} for ${piece.name} (or win races/crates!)`, '#ef4444');
              return;
            }
            save.setMoney(curMoney - piece.scrapPrice);
            save.addAssemblyPiece(kit.id, piece.id);
            if (this.sfx) this.sfx.installPart();
            this.showNotification(`Salvaged ${piece.name}!`, '#38bdf8');
            this.refreshAllDisplays(false);
            this.renderActiveTabContent(false);
          });
          this.scrollContainer.add(hit);
        }
      });

      // Footer: Workshop build steps OR completion badge OR salvage hint
      const footY = chipStartY + chipsBlockH + 4;
      if (isCompleted) {
        this.scrollContainer.add(this.add.text(x + 14, footY + 14, '✓ MASTERWORK COMPLETE — PERMANENT BONUS ACTIVE ON ALL CARS', {
          fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#22c55e',
        }).setOrigin(0, 0.5));
      } else if (allPiecesOwned) {
        const nextStep = kit.workSteps[workDone] || kit.workSteps[kit.workSteps.length - 1];
        const isFinalStep = workDone + 1 >= kit.workSteps.length;
        const canAffordWork = money >= nextStep.cost;
        const btnW = 104;

        // Progress bar for work steps
        const barW = w - btnW - 36;
        const bgBar = this.add.graphics();
        bgBar.fillStyle(0x111a2e, 1);
        bgBar.fillRoundedRect(x + 14, footY + 34, barW, 7, 3);
        const fillRatio = workDone / kit.workSteps.length;
        if (fillRatio > 0) {
          bgBar.fillStyle(0xfacc15, 0.95);
          bgBar.fillRoundedRect(x + 14, footY + 34, Math.max(8, Math.round(barW * fillRatio)), 7, 3);
        }
        this.scrollContainer.add(bgBar);

        this.scrollContainer.add(this.add.text(x + 14, footY + 14, `STEP ${workDone + 1}/${kit.workSteps.length}: ${nextStep.label}`, {
          fontSize: '10.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15',
          wordWrap: { width: barW },
        }).setOrigin(0, 0.5));

        const actLabel = isFinalStep
          ? `FINISH\n$${nextStep.cost.toLocaleString()}`
          : `WORK\n$${nextStep.cost.toLocaleString()}`;
        const fill = canAffordWork ? (isFinalStep ? 0x16a34a : 0xd97706) : 0x1e293b;
        const border = canAffordWork ? (isFinalStep ? 0x4ade80 : 0xfacc15) : 0x475569;

        this.addScrollActionButton(x + w - btnW - 10, footY + 4, btnW, 42, actLabel, canAffordWork ? '#ffffff' : '#ef4444', fill, border, () => {
          const curMoney = save.getMoney();
          if (curMoney < nextStep.cost) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${nextStep.cost.toLocaleString()} for ${nextStep.label}`, '#ef4444');
            return;
          }
          save.setMoney(curMoney - nextStep.cost);
          save.advanceAssemblyWorkStep(kit.id, kit.workSteps.length);
          if (workDone + 1 >= kit.workSteps.length) {
            save.completeAssemblyPart(kit.id);
            if (this.sfx) this.sfx.achievement();
            this.showNotification(`★ ${kit.name} BUILT! ${kit.bonusLabel} active on ALL cars!`, '#22c55e');
          } else {
            if (this.sfx) this.sfx.installPart();
            this.showNotification(`Completed: ${nextStep.label}`, '#facc15');
          }
          this.refreshAllDisplays(false);
          this.renderActiveTabContent(false);
        });
      } else {
        const missingCount = kit.pieces.length - ownedPieces.length;
        this.scrollContainer.add(this.add.text(x + 14, footY + 14, `Need ${missingCount} more piece${missingCount > 1 ? 's' : ''} — tap a piece above to buy scrap, or win races & crates`, {
          fontSize: '9px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8',
          wordWrap: { width: w - 28 },
        }).setOrigin(0, 0.5));
      }

      y += cardH + 10;
    });

    return y;
  }

  // --- TAB 2: POWERTRAIN (ENGINES, CRATE-EXCLUSIVES & TURBOS) ---
  renderPowertrainTab(x, startY, w) {
    const carId = getCurrentCarId();
    const sub = this.subTab.power || 'engines';
    const money = save.getMoney();
    let y = startY;

    if (sub === 'turbos') {
      const ownedTurbos = save.getOwnedTurboIds();
      const installedId = save.getInstalledTurboForCar(carId);
      const turbos = this.parts.turbos || [];

      // Naturally Aspirated (Unequip) option if a turbo is currently installed
      if (installedId) {
        const naH = 50;
        const g = this.add.graphics();
        g.fillStyle(0x0b1222, 0.96);
        g.fillRoundedRect(x, y, w, naH, 10);
        g.lineStyle(1, 0x334155, 1);
        g.strokeRoundedRect(x, y, w, naH, 10);
        this.scrollContainer.add(g);

        this.scrollContainer.add(this.add.text(x + 14, y + naH / 2, 'Remove Turbocharger (Naturally Aspirated)', {
          fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#94a3b8',
        }).setOrigin(0, 0.5));

        this.addScrollActionButton(x + w - 108, y + 7, 98, 36, 'REMOVE', '#e2e8f0', 0x1e293b, 0x475569, () => {
          save.setInstalledTurboForCar(carId, null);
          if (this.sfx) this.sfx.click();
          this.showNotification('Removed turbocharger (N/A)', '#38bdf8');
          this.refreshAllDisplays(false);
          this.renderActiveTabContent(false);
        });
        y += naH + 8;
      }

      turbos.forEach((turbo) => {
        const cardH = 70;
        const owned = ownedTurbos.includes(turbo.id);
        const installed = installedId === turbo.id;
        const canAfford = owned || money >= turbo.price;

        const g = this.add.graphics();
        g.fillStyle(installed ? 0x1c1238 : 0x0c1428, 0.96);
        g.fillRoundedRect(x, y, w, cardH, 10);
        g.lineStyle(1.5, installed ? 0xc084fc : 0x1e293b, 1);
        g.strokeRoundedRect(x, y, w, cardH, 10);
        this.scrollContainer.add(g);

        const tKey = getTurboSpriteKey(turbo);
        if (this.textures.exists(tKey)) {
          this.scrollContainer.add(this.add.image(x + 36, y + cardH / 2, tKey).setScale(0.95));
        }

        this.scrollContainer.add(this.add.text(x + 70, y + 22, turbo.name, {
          fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
        }).setOrigin(0, 0.5));

        this.scrollContainer.add(this.add.text(x + 70, y + 44, `${turbo.powerMultiplier}x BOOST   •   ${turbo.lag}s SPOOL LAG`, {
          fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#c084fc',
        }).setOrigin(0, 0.5));

        const label = installed ? 'EQUIPPED' : owned ? 'EQUIP\nFREE' : '🛒 BUY\nAT SHOP';
        const fill = installed ? 0x1e293b : owned ? 0x0284c7 : 0x0f172a;
        const border = installed ? 0x475569 : owned ? 0x38bdf8 : 0xfacc15;
        const color = installed ? '#94a3b8' : owned ? '#ffffff' : '#facc15';

        this.addScrollActionButton(x + w - 118, y + 13, 108, 44, label, color, fill, border, () => {
          if (installed) return;
          if (!owned) {
            if (this.sfx) this.sfx.click();
            this.scene.start('ShopScene', { tab: 'turbos' });
            return;
          }
          save.setInstalledTurboForCar(carId, turbo.id);
          if (this.sfx) this.sfx.installPart();
          this.showNotification(`Installed ${turbo.name}!`, '#c084fc');
          this.refreshAllDisplays(false);
          this.renderActiveTabContent(false);
        });

        y += cardH + 8;
      });
      return y;
    }

    // ENGINES (all compatible, crate-only legends, or owned-only)
    const ownedEngines = save.getOwnedEngineIds();
    const installedId = save.getInstalledEngineForCar(carId);
    const totalEngines = this.parts.engines.length;
    const crateExclusiveCount = this.parts.engines.filter((e) => e.crateOnly).length;

    let engines = this.parts.engines.filter((e) => !e.compatible_cars || e.compatible_cars.includes(carId));
    if (sub === 'crateonly') {
      engines = this.parts.engines.filter((e) => e.crateOnly);
    } else if (sub === 'owned') {
      engines = engines.filter((e) => ownedEngines.includes(e.id));
    }
    engines.sort((a, b) => {
      if (a.id === installedId) return -1;
      if (b.id === installedId) return 1;
      const ao = ownedEngines.includes(a.id) ? 0 : 1;
      const bo = ownedEngines.includes(b.id) ? 0 : 1;
      if (ao !== bo) return ao - bo;
      return a.power - b.power;
    });

    // Crate Engine Promo Banner
    const bannerH = 50;
    const bgB = this.add.graphics();
    bgB.fillGradientStyle(0x2e1065, 0x1e1b4b, 0x1e1b4b, 0x0f172a, 0.96);
    bgB.fillRoundedRect(x, y, w, bannerH, 9);
    bgB.lineStyle(1.4, 0xfacc15, 0.85);
    bgB.strokeRoundedRect(x, y, w, bannerH, 9);
    this.scrollContainer.add(bgB);

    this.scrollContainer.add(this.add.text(x + 12, y + 16, `📦 ${totalEngines} REAL ENGINES • ${crateExclusiveCount} CRATE-EXCLUSIVE LEGENDS`, {
      fontSize: '10.5px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15',
    }).setOrigin(0, 0.5));
    this.scrollContainer.add(this.add.text(x + 12, y + 35, 'Buy shop blocks at the Parts Shop, or pull Crate-Only legends from Crates!', {
      fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', color: '#e0e7ff',
    }).setOrigin(0, 0.5));
    this.addScrollActionButton(x + w - 90, y + 8, 80, 34, 'CRATES', '#ffffff', 0x6d28d9, 0xc4b5fd, () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('CrateScene');
    });
    y += bannerH + 10;

    if (engines.length === 0) {
      this.scrollContainer.add(this.add.text(x + w / 2, y + 30, 'No compatible engines found for this filter.', {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8',
      }).setOrigin(0.5));
      return y + 60;
    }

    engines.forEach((eng) => {
      const cardH = eng.crateOnly ? 78 : 72;
      const owned = ownedEngines.includes(eng.id);
      const installed = installedId === eng.id;
      const isCrateLocked = Boolean(eng.crateOnly && !owned);
      const swapCost = 200;
      const canAffordSwap = money >= swapCost;

      const g = this.add.graphics();
      g.fillStyle(installed ? 0x162238 : (eng.crateOnly ? 0x1a1033 : 0x0c1428), 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.5, installed ? 0xfacc15 : (eng.crateOnly ? 0xa855f7 : 0x1e293b), 1);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      if (eng.crateOnly) {
        g.fillStyle(0xfacc15, 0.95);
        g.fillRoundedRect(x + 2, y + 8, 4, cardH - 16, 2);
      }
      this.scrollContainer.add(g);

      const iconKey = getEngineSpriteKey(eng);
      if (this.textures.exists(iconKey)) {
        this.scrollContainer.add(this.add.image(x + 36, y + cardH / 2, iconKey).setScale(0.46));
      }

      if (eng.crateOnly) {
        this.scrollContainer.add(this.add.text(x + 70, y + 13, owned ? '★ CRATE EXCLUSIVE • UNLOCKED' : '★ CRATE EXCLUSIVE • DROP ONLY', {
          fontSize: '8.5px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold',
          color: owned ? '#22c55e' : '#facc15',
        }).setOrigin(0, 0.5));
      }

      const typeBadge = eng.type ? `[${eng.type}] ` : '';
      const nameY = eng.crateOnly ? y + 32 : y + 21;
      const specY = eng.crateOnly ? y + 57 : y + 48;
      this.scrollContainer.add(this.add.text(x + 70, nameY, `${typeBadge}${eng.name}`, {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
        color: installed ? '#facc15' : '#ffffff',
        wordWrap: { width: w - 196 },
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 70, specY, `${eng.power} HP  •  ${eng.torque} Nm  •  ${eng.redline} RPM`, {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#94a3b8',
      }).setOrigin(0, 0.5));

      if (isCrateLocked) {
        this.addScrollActionButton(x + w - 116, y + 17, 106, 44, '🔒 CRATE\nONLY', '#facc15', 0x3b0764, 0xc084fc, () => {
          if (this.sfx) this.sfx.click();
          this.showNotification(`${eng.name} is Crate-Exclusive! Opening Crates...`, '#c084fc');
          this.scene.start('CrateScene');
        });
      } else if (!owned) {
        this.addScrollActionButton(x + w - 116, y + 14, 106, 44, `🛒 SHOP\n$${eng.price.toLocaleString()}`, '#facc15', 0x0f172a, 0xfacc15, () => {
          if (this.sfx) this.sfx.click();
          this.scene.start('ShopScene', { tab: 'engines' });
        });
      } else {
        const label = installed ? 'EQUIPPED' : `SWAP\n$${swapCost}`;
        const fill = installed ? 0x1e293b : canAffordSwap ? 0x0284c7 : 0x1e293b;
        const border = installed ? 0x475569 : canAffordSwap ? 0x38bdf8 : 0x475569;
        const color = installed ? '#facc15' : canAffordSwap ? '#ffffff' : '#ef4444';

        this.addScrollActionButton(x + w - 116, y + (eng.crateOnly ? 17 : 14), 106, 44, label, color, fill, border, () => {
          if (installed) return;
          const curMoney = save.getMoney();
          if (curMoney < swapCost) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${swapCost} swap labor for ${eng.name}`, '#ef4444');
            return;
          }
          save.setMoney(curMoney - swapCost);
          save.setInstalledEngineForCar(carId, eng.id);
          if (this.sfx) this.sfx.installPart();
          this.showNotification(`Swapped in ${eng.name}!`, '#22c55e');
          this.refreshAllDisplays(false);
          this.renderActiveTabContent(false);
        });
      }

      y += cardH + 8;
    });

    return y;
  }

  // --- TAB 3: CAR SHOWROOM, MY GARAGE & BARNFINDS ---
  renderShowroomTab(x, startY, w) {
    const ownedCars = save.getOwnedCarIds();
    const activeCarId = getCurrentCarId();
    const money = save.getMoney();
    const sub = this.subTab.cars || 'all';
    if (sub === 'barnfinds') {
      return this.renderBarnFindsSubTab(x, startY, w);
    }

    const cars = sub === 'owned'
      ? this.parts.cars.filter((c) => ownedCars.includes(c.id))
      : this.parts.cars;

    let y = startY;
    const cardH = 82;

    cars.forEach((car) => {
      const owned = ownedCars.includes(car.id);
      const isDriving = car.id === activeCarId;
      const defEng = this.parts.engines.find((e) => e.id === car.defaultEngine);
      const canAfford = money >= car.price;

      const g = this.add.graphics();
      g.fillStyle(isDriving ? 0x112542 : 0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.5, isDriving ? 0x38bdf8 : owned ? 0x1e3a5f : 0x1e293b, 1);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      this.scrollContainer.add(g);

      // Live Pixel-Art Car Thumbnail!
      const style = owned ? (save.getCarBodyStyle(car.id) || getCarStyleForId(car.id)) : getCarStyleForId(car.id);
      const defaultPalette = [
        0xd97706, 0x0284c7, 0xdc2626, 0x10b981, 0x8b5cf6, 0xf59e0b, 0x06b6d4, 0x64748b, 0xec4899, 0xffffff,
        0x334155, 0x2563eb, 0xb91c1c, 0x14b8a6, 0xfacc15, 0xea580c, 0x0ea5e9, 0xe11d48, 0x22c55e, 0x6366f1,
        0x9333ea, 0xd946ef, 0xf43f5e, 0x10b981, 0xfacc15,
      ];
      const paint = (owned && save.getCarPaint(car.id)) || getSignaturePaint(car.id) || defaultPalette[(car.id - 1) % defaultPalette.length];
      const wheelColor = owned ? getWheelById(save.getCarWheelStyle(car.id)).color : '#94a3b8';
      const spoilerId = owned ? save.getCarSpoiler(car.id) : 'none';
      const texKey = createPixelCarTexture(this, style, paint, 2, wheelColor, spoilerId);
      if (texKey) {
        this.scrollContainer.add(this.add.image(x + 56, y + cardH / 2, texKey).setScale((0.95) / CAR_TEX_MULT));
      }

      // Car Name + Base Specs
      const titleColor = isDriving ? '#38bdf8' : owned ? '#facc15' : '#ffffff';
      this.scrollContainer.add(this.add.text(x + 114, y + 24, car.name, {
        fontSize: '14px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: titleColor,
      }).setOrigin(0, 0.5));

      const specLine = defEng
        ? `${defEng.power} HP STOCK  •  ${car.weight} KG`
        : `${car.weight} KG`;
      this.scrollContainer.add(this.add.text(x + 114, y + 46, specLine, {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#94a3b8',
      }).setOrigin(0, 0.5));

      if (owned) {
        const statusStr = isDriving ? '★ CURRENTLY DRIVING' : 'OWNED — TAP DRIVE';
        this.scrollContainer.add(this.add.text(x + 114, y + 65, statusStr, {
          fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: isDriving ? '#22c55e' : '#64748b',
        }).setOrigin(0, 0.5));

        // Action buttons: DRIVE (if not driving) + TUNE + SELL
        const rightEdge = x + w - 10;
        if (!isDriving) {
          this.addScrollActionButton(rightEdge - 172, y + 20, 62, 42, 'DRIVE', '#ffffff', 0x0284c7, 0x38bdf8, () => {
            this.selectCar(car.id);
          });
        }
        this.addScrollActionButton(rightEdge - 104, y + 20, 52, 42, 'TUNE', '#facc15', 0x0f172a, 0x334155, () => {
          if (this.sfx) this.sfx.click();
          this.startTuningScene(car.id);
        });
        this.addScrollActionButton(rightEdge - 46, y + 20, 46, 42, 'SELL', '#ef4444', 0x1a0b12, 0x7f1d1d, () => {
          this.promptSellCar(car);
        });
      } else {
        this.scrollContainer.add(this.add.text(x + 114, y + 65, `DEALERSHIP PRICE: $${car.price.toLocaleString()}`, {
          fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold',
          color: canAfford ? '#22c55e' : '#ef4444',
        }).setOrigin(0, 0.5));

        this.addScrollActionButton(x + w - 118, y + 19, 108, 44, `🛒 SHOP\n$${car.price.toLocaleString()}`, '#facc15', 0x0f172a, 0xfacc15, () => {
          if (this.sfx) this.sfx.click();
          this.scene.start('ShopScene', { tab: 'cars' });
        });
      }

      y += cardH + 8;
    });

    return y;
  }

  // --- BARNFINDS: DISCOVER & RESTORE ABANDONED CLASSICS ---
  renderBarnFindsSubTab(x, startY, w) {
    const barnState = save.getBarnFindsState();
    const money = save.getMoney();
    const rep = save.getReputation();
    const activeCarId = getCurrentCarId();
    const restoredCount = BARN_FINDS.filter((b) => barnState[b.id]?.claimed).length;
    let y = startY;

    // Intro Banner
    const bannerH = 54;
    const bgB = this.add.graphics();
    bgB.fillGradientStyle(0x451a03, 0x29150b, 0x1c1917, 0x0f172a, 0.96);
    bgB.fillRoundedRect(x, y, w, bannerH, 10);
    bgB.lineStyle(1.4, 0xf59e0b, 0.9);
    bgB.strokeRoundedRect(x, y, w, bannerH, 10);
    this.scrollContainer.add(bgB);

    this.scrollContainer.add(this.add.text(x + 12, y + 17, `🏚️ BARNFINDS RESTORATION  (${restoredCount}/${BARN_FINDS.length} RESTORED)`, {
      fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15',
    }).setOrigin(0, 0.5));
    this.scrollContainer.add(this.add.text(x + 12, y + 37, 'Scout dusty classic shells, restore them in 4 stages, and claim custom cars + engines!', {
      fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', color: '#fed7aa',
      wordWrap: { width: w - 24 },
    }).setOrigin(0, 0.5));
    y += bannerH + 10;

    BARN_FINDS.forEach((barn) => {
      const st = barnState[barn.id] || { discovered: false, stage: 0, claimed: false };
      const totalSteps = barn.steps.length;
      const stage = Math.min(totalSteps, Number(st.stage) || 0);
      const isDiscovered = Boolean(st.discovered);
      const isClaimed = Boolean(st.claimed);
      const isReadyToClaim = isDiscovered && stage >= totalSteps && !isClaimed;
      const rewardEng = this.parts.engines.find((e) => e.id === barn.rewardEngineId);
      const accentInt = Phaser.Display.Color.HexStringToColor(barn.accentColor || '#f59e0b').color;

      const cardH = 122;
      const g = this.add.graphics();
      g.fillStyle(isClaimed ? 0x091d17 : (isReadyToClaim ? 0x1e1b0a : 0x0c1428), 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.5, isClaimed ? 0x22c55e : (isReadyToClaim ? 0xfacc15 : (isDiscovered ? accentInt : 0x1e293b)), 1);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      g.fillStyle(isClaimed ? 0x22c55e : accentInt, 0.95);
      g.fillRoundedRect(x + 2, y + 8, 4, cardH - 16, 2);
      this.scrollContainer.add(g);

      // Dusty barn shell vs Gleaming restored pixel car thumbnail!
      const isGleaming = isClaimed || stage >= 3;
      const previewPaint = isGleaming ? barn.paintColor : (stage === 2 ? 0x78716c : 0x57534e);
      const previewWheel = isGleaming ? getWheelById(barn.wheelStyle).color : '#64748b';
      const previewSpoiler = isGleaming ? barn.spoilerId : 'none';
      const texKey = createPixelCarTexture(this, barn.bodyStyle, previewPaint, 2, previewWheel, previewSpoiler);
      if (texKey) {
        const img = this.add.image(x + 56, y + 44, texKey).setScale((0.95) / CAR_TEX_MULT);
        if (!isDiscovered) img.setAlpha(0.55);
        this.scrollContainer.add(img);
      }

      // Title + Location + Bonus Engine
      this.scrollContainer.add(this.add.text(x + 112, y + 18, barn.name, {
        fontSize: '13px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: isClaimed ? '#22c55e' : (isReadyToClaim ? '#facc15' : '#ffffff'),
        wordWrap: { width: w - 124 },
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 112, y + 36, `📍 ${barn.location}`, {
        fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8',
      }).setOrigin(0, 0.5));

      const rewardLine = rewardEng
        ? `REWARD: Custom Car + ${rewardEng.name} + $${barn.cashBonus.toLocaleString()}`
        : `REWARD: Custom Car + $${barn.cashBonus.toLocaleString()}`;
      this.scrollContainer.add(this.add.text(x + 112, y + 52, rewardLine, {
        fontSize: '8.5px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#38bdf8',
        wordWrap: { width: w - 124 },
      }).setOrigin(0, 0.5));

      // 4-Segment Restoration Progress Bar
      const btnW = 106;
      const leftW = w - btnW - 28;
      const barY = y + 72;
      const segGap = 4;
      const segW = Math.floor((leftW - segGap * (totalSteps - 1)) / totalSteps);
      const barG = this.add.graphics();
      for (let i = 0; i < totalSteps; i++) {
        const sx = x + 12 + i * (segW + segGap);
        const done = isClaimed || (isDiscovered && i < stage);
        barG.fillStyle(done ? (isClaimed ? 0x22c55e : 0xfacc15) : 0x1e293b, 1);
        barG.fillRoundedRect(sx, barY, segW, 7, 3);
      }
      this.scrollContainer.add(barG);

      // Stage status + next step text
      const stageLabel = !isDiscovered
        ? (rep < barn.requiredRep ? `🔒 REQUIRES ${barn.requiredRep} REP (YOU: ${rep})` : `SCOUTABLE BARN SHELL • ${barn.requiredRep} REP`)
        : isClaimed
          ? '✓ SHOWROOM RESTORED & CLAIMED'
          : isReadyToClaim
            ? '★ RESTORATION 100% — READY TO CLAIM!'
            : `STEP ${stage + 1}/${totalSteps}: ${barn.steps[stage].label}`;

      this.scrollContainer.add(this.add.text(x + 12, y + 92, stageLabel, {
        fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
        color: isClaimed ? '#22c55e' : (isReadyToClaim ? '#facc15' : (isDiscovered ? '#fde68a' : '#94a3b8')),
        wordWrap: { width: leftW },
      }).setOrigin(0, 0.5));

      const subStageText = isDiscovered && !isClaimed
        ? `${getRestorationStageLabel(stage, totalSteps)} (${stage}/${totalSteps})`
        : (!isDiscovered ? `4 restoration jobs after scouting` : 'Custom paint, aero, wheels & engine installed');
      this.scrollContainer.add(this.add.text(x + 12, y + 109, subStageText, {
        fontSize: '8.5px', fontFamily: '"JetBrains Mono", monospace', color: '#64748b',
      }).setOrigin(0, 0.5));

      // Action Button (right side)
      const btnX = x + w - btnW - 10;
      const btnY = y + 68;
      if (!isDiscovered) {
        const repLocked = rep < barn.requiredRep;
        const canScout = !repLocked && money >= barn.scoutCost;
        const lbl = repLocked ? `LOCKED\n${barn.requiredRep} REP` : `SCOUT\n$${barn.scoutCost.toLocaleString()}`;
        const fill = canScout ? 0xb45309 : 0x1e293b;
        const border = canScout ? 0xf59e0b : 0x475569;
        this.addScrollActionButton(btnX, btnY, btnW, 44, lbl, canScout ? '#ffffff' : '#ef4444', fill, border, () => {
          if (repLocked) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Earn ${barn.requiredRep} REP to unlock ${barn.name}!`, '#ef4444');
            return;
          }
          const curMoney = save.getMoney();
          if (curMoney < barn.scoutCost) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${barn.scoutCost.toLocaleString()} to tow ${barn.name}`, '#ef4444');
            return;
          }
          save.setMoney(curMoney - barn.scoutCost);
          save.discoverBarnFind(barn.id);
          if (this.sfx) this.sfx.purchase();
          this.showNotification(`Towed ${barn.name} to your workshop!`, '#f59e0b');
          this.refreshAllDisplays(false);
          this.renderActiveTabContent(false);
        });
      } else if (stage < totalSteps) {
        const step = barn.steps[stage];
        const canWork = money >= step.cost;
        const lbl = `RESTORE\n$${step.cost.toLocaleString()}`;
        const fill = canWork ? 0xd97706 : 0x1e293b;
        const border = canWork ? 0xfacc15 : 0x475569;
        this.addScrollActionButton(btnX, btnY, btnW, 44, lbl, canWork ? '#ffffff' : '#ef4444', fill, border, () => {
          const curMoney = save.getMoney();
          if (curMoney < step.cost) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${step.cost.toLocaleString()} for ${step.label}`, '#ef4444');
            return;
          }
          save.setMoney(curMoney - step.cost);
          save.advanceBarnFindStep(barn.id, totalSteps);
          if (this.sfx) this.sfx.installPart();
          const doneNow = stage + 1 >= totalSteps;
          this.showNotification(
            doneNow ? `${barn.name} fully restored! Tap CLAIM CAR!` : `Done: ${step.label}`,
            doneNow ? '#22c55e' : '#facc15'
          );
          this.refreshAllDisplays(false);
          this.renderActiveTabContent(false);
        });
      } else if (!isClaimed) {
        this.addScrollActionButton(btnX, btnY, btnW, 44, 'CLAIM\nCAR!', '#040711', 0xfacc15, 0xfef08a, () => {
          const cid = barn.rewardCarId;
          save.addOwnedCar(cid);
          save.setCarBodyStyle(cid, barn.bodyStyle);
          save.setCarPaint(cid, barn.paintColor);
          save.setHasCustomPaint();
          if (barn.wheelStyle) {
            save.addOwnedWheel(barn.wheelStyle);
            save.setCarWheelStyle(cid, barn.wheelStyle);
          }
          if (barn.spoilerId) {
            save.addOwnedSpoiler(barn.spoilerId);
            save.setCarSpoiler(cid, barn.spoilerId);
          }
          if (barn.underglowId && barn.underglowId !== 'none') {
            save.addOwnedUnderglow(barn.underglowId);
            save.setCarUnderglow(cid, barn.underglowId);
          }
          if (barn.rewardEngineId) {
            save.addOwnedEngine(barn.rewardEngineId);
            save.setInstalledEngineForCar(cid, barn.rewardEngineId);
          }
          save.setEngineHealth(cid, 100);
          save.setMoney(save.getMoney() + (barn.cashBonus || 0));
          save.markBarnFindClaimed(barn.id);
          setCurrentCarId(cid);
          if (this.sfx) this.sfx.achievement();
          this.showNotification(`★ Claimed ${barn.name} + $${barn.cashBonus.toLocaleString()}!`, '#22c55e');
          this.renderSubTabBar();
          this.refreshAllDisplays(true);
          this.renderActiveTabContent(false);
        });
      } else {
        const isDriving = activeCarId === barn.rewardCarId;
        this.addScrollActionButton(
          btnX,
          btnY,
          btnW,
          44,
          isDriving ? '✓ DRIVING' : 'DRIVE',
          isDriving ? '#86efac' : '#ffffff',
          isDriving ? 0x14532d : 0x0284c7,
          isDriving ? 0x22c55e : 0x38bdf8,
          () => {
            if (!isDriving) this.selectCar(barn.rewardCarId);
          }
        );
      }

      y += cardH + 10;
    });

    return y;
  }

  // --- TAB 4: LIVE STYLE & CHASSIS CUSTOMIZER ---
  renderStyleTab(x, startY, w) {
    const carId = getCurrentCarId();
    const sub = this.subTab.style || 'paint';
    const money = save.getMoney();
    const curStyle = save.getCarBodyStyle(carId) || getCarStyleForId(carId);
    const curPaint = this.getEffectiveCarPaint(carId);
    const curWheelId = save.getCarWheelStyle(carId);
    const curWheelColor = getWheelById(curWheelId).color;
    const curSpoilerId = save.getCarSpoiler(carId);
    let y = startY;

    if (sub === 'paint') {
      // Paint Swatches Grid (5 columns x 2 rows)
      this.scrollContainer.add(this.add.text(x, y + 8, 'FACTORY & CUSTOM PAINT', {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8',
      }));
      y += 26;

      const cols = 5;
      const gap = 8;
      const swW = Math.floor((w - gap * (cols - 1)) / cols);
      const swH = 54;

      PAINT_SWATCHES.forEach((p, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const sx = x + col * (swW + gap);
        const sy = y + row * (swH + gap);
        const selected = curPaint === p.color;

        const g = this.add.graphics();
        g.fillStyle(0x0c1428, 0.96);
        g.fillRoundedRect(sx, sy, swW, swH, 9);
        g.lineStyle(selected ? 2.5 : 1, selected ? 0xfacc15 : 0x1e293b, 1);
        g.strokeRoundedRect(sx, sy, swW, swH, 9);
        // Glossy color pill
        g.fillStyle(p.color, 1);
        g.fillRoundedRect(sx + 8, sy + 8, swW - 16, 22, 5);
        g.fillStyle(0xffffff, 0.22);
        g.fillRoundedRect(sx + 10, sy + 9, swW - 20, 7, 3);
        this.scrollContainer.add(g);

        this.scrollContainer.add(this.add.text(sx + swW / 2, sy + 41, p.name.split(' ')[0].toUpperCase(), {
          fontSize: '9px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: selected ? '#facc15' : '#cbd5e1',
        }).setOrigin(0.5));

        const hit = this.add.rectangle(sx + swW / 2, sy + swH / 2, swW, swH, 0x000000, 0);
        this.bindScrollTap(hit, () => {
          const activeId = getCurrentCarId();
          save.setCarPaint(activeId, p.color);
          save.setHasCustomPaint();
          if (this.sfx) this.sfx.click();
          this.refreshWorkshopCar(activeId, true);
          this.showNotification(`Paint applied: ${p.name}`, '#22c55e');
          this.renderActiveTabContent(false);
        });
        this.scrollContainer.add(hit);
      });

      y += Math.ceil(PAINT_SWATCHES.length / cols) * (swH + gap) + 14;

      // Livery Style Selector
      this.scrollContainer.add(this.add.text(x, y, 'FINISH & LIVERY', {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15',
      }));
      y += 22;

      const curLivery = save.getCarLivery(carId) || 'stock';
      const lGap = 8;
      const lW = Math.floor((w - lGap * (LIVERY_STYLES.length - 1)) / LIVERY_STYLES.length);
      LIVERY_STYLES.forEach((liv, i) => {
        const lx = x + i * (lW + lGap);
        const sel = curLivery === liv.id;
        this.addScrollActionButton(lx, y, lW, 40, liv.label, sel ? '#040711' : '#e2e8f0', sel ? 0xfacc15 : 0x0e172c, sel ? 0xfef08a : 0x334155, () => {
          const activeId = getCurrentCarId();
          save.setCarLivery(activeId, liv.id);
          if (this.sfx) this.sfx.click();
          this.showNotification(`Livery finish: ${liv.label}`, '#facc15');
          this.renderActiveTabContent(false);
        });
      });

      return y + 54;
    }

    if (sub === 'chassis') {
      const ownedChassis = save.getOwnedChassisIds();
      const installedId = save.getCarChassis(carId);

      CHASSIS_UPGRADES.forEach((ch) => {
        const cardH = 68;
        const owned = ownedChassis.includes(ch.id) || ch.price === 0;
        const installed = installedId === ch.id;
        const canAfford = owned || money >= ch.price;

        const g = this.add.graphics();
        g.fillStyle(installed ? 0x10253f : 0x0c1428, 0.96);
        g.fillRoundedRect(x, y, w, cardH, 10);
        g.lineStyle(1.5, installed ? 0x38bdf8 : 0x1e293b, 1);
        g.strokeRoundedRect(x, y, w, cardH, 10);
        this.scrollContainer.add(g);

        this.scrollContainer.add(this.add.text(x + 14, y + 18, ch.name, {
          fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: ch.accentColor,
        }).setOrigin(0, 0.5));

        const statLine = ch.weightDelta === 0
          ? 'Factory steel unibody baseline'
          : `${ch.weightDelta} KG   •   +${Math.round(ch.tractionDelta * 100)}% LAUNCH GRIP`;
        this.scrollContainer.add(this.add.text(x + 14, y + 38, statLine, {
          fontSize: '10.5px', fontFamily: '"JetBrains Mono", monospace', color: '#38bdf8',
        }).setOrigin(0, 0.5));

        this.scrollContainer.add(this.add.text(x + 14, y + 54, ch.description, {
          fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8',
          wordWrap: { width: w - 140 },
        }).setOrigin(0, 0.5));

        const label = installed ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY\n$${ch.price.toLocaleString()}`;
        const fill = installed ? 0x1e293b : owned ? 0x0284c7 : canAfford ? 0x047857 : 0x1e293b;
        const border = installed ? 0x475569 : owned ? 0x38bdf8 : canAfford ? 0x22c55e : 0x475569;

        this.addScrollActionButton(x + w - 116, y + 12, 106, 44, label, installed ? '#38bdf8' : canAfford ? '#ffffff' : '#ef4444', fill, border, () => {
          if (installed) return;
          if (!owned) {
            if (save.getMoney() < ch.price) {
              if (this.sfx) this.sfx.error();
              this.showNotification(`Need $${ch.price.toLocaleString()} for ${ch.name}`, '#ef4444');
              return;
            }
            save.setMoney(save.getMoney() - ch.price);
            save.addOwnedChassis(ch.id);
          }
          save.setCarChassis(carId, ch.id);
          if (this.sfx) this.sfx.purchase();
          this.showNotification(`Installed ${ch.name}!`, '#22c55e');
          this.refreshAllDisplays(true);
          this.renderActiveTabContent(false);
        });

        y += cardH + 8;
      });
      return y;
    }

    if (sub === 'bodies') {
      const cols = 2;
      const gap = 8;
      const cellW = Math.floor((w - gap) / cols);
      const cellH = 68;

      BODY_STYLES.forEach((style, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const bx = x + col * (cellW + gap);
        const by = y + row * (cellH + gap);
        const selected = curStyle === style.id;

        const g = this.add.graphics();
        g.fillStyle(selected ? 0x122947 : 0x0c1428, 0.96);
        g.fillRoundedRect(bx, by, cellW, cellH, 10);
        g.lineStyle(selected ? 2 : 1, selected ? 0xfacc15 : 0x1e293b, 1);
        g.strokeRoundedRect(bx, by, cellW, cellH, 10);
        this.scrollContainer.add(g);

        const texKey = createPixelCarTexture(this, style.id, curPaint, 2, curWheelColor, curSpoilerId);
        if (texKey) {
          this.scrollContainer.add(this.add.image(bx + 54, by + cellH / 2, texKey).setScale((0.88) / CAR_TEX_MULT));
        }

        this.scrollContainer.add(this.add.text(bx + 106, by + cellH / 2 - 7, style.name, {
          fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: selected ? '#facc15' : '#e2e8f0',
          wordWrap: { width: cellW - 114 },
        }).setOrigin(0, 0.5));

        this.scrollContainer.add(this.add.text(bx + 106, by + cellH / 2 + 12, selected ? 'ACTIVE KIT' : 'TAP TO FIT', {
          fontSize: '9px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: selected ? '#22c55e' : '#64748b',
        }).setOrigin(0, 0.5));

        const hit = this.add.rectangle(bx + cellW / 2, by + cellH / 2, cellW, cellH, 0x000000, 0);
        this.bindScrollTap(hit, () => {
          save.setCarBodyStyle(carId, style.id);
          if (this.sfx) this.sfx.click();
          this.refreshWorkshopCar(carId, true);
          this.showNotification(`Body kit fitted: ${style.name}`, '#facc15');
          this.renderActiveTabContent(false);
        });
        this.scrollContainer.add(hit);
      });

      return y + Math.ceil(BODY_STYLES.length / cols) * (cellH + gap);
    }

    if (sub === 'wheels') {
      const ownedWheels = save.getOwnedWheelIds();

      WHEEL_STYLES.forEach((wheel) => {
        const cardH = 64;
        const owned = ownedWheels.includes(wheel.id) || wheel.price === 0;
        const equipped = curWheelId === wheel.id;
        const canAfford = owned || money >= wheel.price;

        const g = this.add.graphics();
        g.fillStyle(equipped ? 0x0f2720 : 0x0c1428, 0.96);
        g.fillRoundedRect(x, y, w, cardH, 10);
        g.lineStyle(1.5, equipped ? 0x22c55e : 0x1e293b, 1);
        g.strokeRoundedRect(x, y, w, cardH, 10);
        this.scrollContainer.add(g);

        const texKey = createPixelCarTexture(this, curStyle, curPaint, 2, wheel.color, curSpoilerId);
        if (texKey) {
          this.scrollContainer.add(this.add.image(x + 54, y + cardH / 2, texKey).setScale((0.86) / CAR_TEX_MULT));
        }

        const swatchHex = parseInt(wheel.color.replace('#', ''), 16);
        this.scrollContainer.add(this.add.circle(x + 114, y + cardH / 2, 9, swatchHex).setStrokeStyle(2, 0xffffff));

        this.scrollContainer.add(this.add.text(x + 132, y + cardH / 2, wheel.name, {
          fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: equipped ? '#22c55e' : '#ffffff',
        }).setOrigin(0, 0.5));

        const label = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY\n$${wheel.price.toLocaleString()}`;
        const fill = equipped ? 0x1e293b : owned ? 0x0284c7 : canAfford ? 0x047857 : 0x1e293b;
        const border = equipped ? 0x475569 : owned ? 0x38bdf8 : canAfford ? 0x22c55e : 0x475569;

        this.addScrollActionButton(x + w - 114, y + 10, 104, 44, label, equipped ? '#22c55e' : canAfford ? '#ffffff' : '#ef4444', fill, border, () => {
          if (equipped) return;
          if (!owned) {
            if (save.getMoney() < wheel.price) {
              if (this.sfx) this.sfx.error();
              this.showNotification(`Need $${wheel.price.toLocaleString()} for ${wheel.name}`, '#ef4444');
              return;
            }
            save.setMoney(save.getMoney() - wheel.price);
            save.addOwnedWheel(wheel.id);
          }
          save.setCarWheelStyle(carId, wheel.id);
          if (this.sfx) this.sfx.purchase();
          this.refreshAllDisplays(true);
          this.showNotification(`Wheels equipped: ${wheel.name}`, '#22c55e');
          this.renderActiveTabContent(false);
        });

        y += cardH + 8;
      });
      return y;
    }

    // AERO SPOILERS & NEON UNDERGLOW
    const ownedSpoilers = save.getOwnedSpoilerIds();
    this.scrollContainer.add(this.add.text(x, y + 4, 'REAR SPOILERS & WINGS', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15',
    }));
    y += 24;

    SPOILER_STYLES.forEach((sp) => {
      const cardH = 58;
      const owned = ownedSpoilers.includes(sp.id) || sp.price === 0;
      const equipped = curSpoilerId === sp.id;
      const canAfford = owned || money >= sp.price;

      const g = this.add.graphics();
      g.fillStyle(equipped ? 0x0f2720 : 0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 9);
      g.lineStyle(1.5, equipped ? 0x22c55e : 0x1e293b, 1);
      g.strokeRoundedRect(x, y, w, cardH, 9);
      this.scrollContainer.add(g);

      const texKey = createPixelCarTexture(this, curStyle, curPaint, 2, curWheelColor, sp.id);
      if (texKey) {
        this.scrollContainer.add(this.add.image(x + 52, y + cardH / 2, texKey).setScale((0.8) / CAR_TEX_MULT));
      }
      this.scrollContainer.add(this.add.text(x + 106, y + cardH / 2, sp.name, {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
        color: equipped ? '#22c55e' : sp.accentColor,
      }).setOrigin(0, 0.5));

      const label = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `BUY $${sp.price.toLocaleString()}`;
      const fill = equipped ? 0x1e293b : owned ? 0x0284c7 : canAfford ? 0x047857 : 0x1e293b;
      const border = equipped ? 0x475569 : owned ? 0x38bdf8 : canAfford ? 0x22c55e : 0x475569;

      this.addScrollActionButton(x + w - 114, y + 8, 104, 42, label, equipped ? '#22c55e' : canAfford ? '#ffffff' : '#ef4444', fill, border, () => {
        if (equipped) return;
        if (!owned) {
          if (save.getMoney() < sp.price) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${sp.price.toLocaleString()} for ${sp.name}`, '#ef4444');
            return;
          }
          save.setMoney(save.getMoney() - sp.price);
          save.addOwnedSpoiler(sp.id);
        }
        save.setCarSpoiler(carId, sp.id);
        if (this.sfx) this.sfx.purchase();
        this.refreshAllDisplays(true);
        this.showNotification(`Spoiler equipped: ${sp.name}`, '#22c55e');
        this.renderActiveTabContent(false);
      });
      y += cardH + 7;
    });

    y += 10;
    this.scrollContainer.add(this.add.text(x, y, 'NEON UNDERGLOW KITS', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ec4899',
    }));
    y += 22;

    const curGlowId = save.getCarUnderglow(carId);
    const ownedGlows = save.getOwnedUnderglowIds();
    const gCols = 4;
    const gGap = 8;
    const gW = Math.floor((w - gGap * (gCols - 1)) / gCols);
    const gH = 54;

    UNDERGLOW_COLORS.forEach((gl, i) => {
      const col = i % gCols;
      const row = Math.floor(i / gCols);
      const gx = x + col * (gW + gGap);
      const gy = y + row * (gH + gGap);
      const owned = ownedGlows.includes(gl.id) || gl.price === 0;
      const equipped = curGlowId === gl.id;
      const fillHex = gl.hex !== null ? gl.hex : 0x334155;

      const g = this.add.graphics();
      g.fillStyle(equipped ? 0x1c1238 : 0x0c1428, 0.96);
      g.fillRoundedRect(gx, gy, gW, gH, 9);
      g.lineStyle(equipped ? 2 : 1.2, equipped ? 0xfacc15 : fillHex, 1);
      g.strokeRoundedRect(gx, gy, gW, gH, 9);
      g.fillStyle(fillHex, 1);
      g.fillRoundedRect(gx + 10, gy + 10, gW - 20, 8, 4);
      this.scrollContainer.add(g);

      const subLabel = equipped ? 'ACTIVE' : owned ? gl.id.toUpperCase() : `$${gl.price.toLocaleString()}`;
      this.scrollContainer.add(this.add.text(gx + gW / 2, gy + 36, subLabel, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
        color: equipped ? '#facc15' : '#e2e8f0',
      }).setOrigin(0.5));

      const hit = this.add.rectangle(gx + gW / 2, gy + gH / 2, gW, gH, 0x000000, 0);
      this.bindScrollTap(hit, () => {
        if (equipped) return;
        if (!owned) {
          if (save.getMoney() < gl.price) {
            if (this.sfx) this.sfx.error();
            this.showNotification(`Need $${gl.price.toLocaleString()} for ${gl.name}`, '#ef4444');
            return;
          }
          save.setMoney(save.getMoney() - gl.price);
          save.addOwnedUnderglow(gl.id);
        }
        save.setCarUnderglow(carId, gl.id);
        if (this.sfx) this.sfx.purchase();
        this.refreshAllDisplays(true);
        this.showNotification(`Underglow: ${gl.name}`, gl.css || '#ec4899');
        this.renderActiveTabContent(false);
      });
      this.scrollContainer.add(hit);
    });

    return y + Math.ceil(UNDERGLOW_COLORS.length / gCols) * (gH + gGap);
  }

  // --- TAB 5: MARKET (USED PARTS, AUCTIONS, COMPARE, PRESETS — NOW 100% MOBILE-FRIENDLY!) ---
  renderMarketTab(x, startY, w) {
    const sub = this.subTab.market || 'used';
    if (sub === 'used') return this.renderUsedPartsSubTab(x, startY, w);
    if (sub === 'auction') return this.renderAuctionSubTab(x, startY, w);
    if (sub === 'compare') return this.renderCompareSubTab(x, startY, w);
    return this.renderPresetsSubTab(x, startY, w);
  }

  generateUsedDeals() {
    const dealSlots = ['intake', 'exhaust', 'ECU', 'tires', 'weight', 'finalDrive', 'nitrous', 'transmission'];
    this.usedDeals = [];
    dealSlots.forEach((slot) => {
      const available = this.parts.upgrades.filter((u) => u.slot === slot);
      if (available.length === 0) return;
      const pick = available[Math.floor(Math.random() * Math.min(3, available.length))];
      const condition = 45 + Math.floor(Math.random() * 40); // 45% to 84% condition
      const usedPrice = Math.floor(pick.price * 0.58);
      this.usedDeals.push({ slot, upgrade: pick, price: usedPrice, condition, sold: false });
    });
  }

  renderUsedPartsSubTab(x, startY, w) {
    if (!this.usedDeals) this.generateUsedDeals();
    const carId = getCurrentCarId();
    const money = save.getMoney();
    let y = startY;

    // Header strip with Refresh Deals button
    this.scrollContainer.add(this.add.text(x, y + 14, '42% OFF SWAP-MEET PARTS (USED CONDITION)', {
      fontSize: '10.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#f59e0b',
    }).setOrigin(0, 0.5));
    this.addScrollActionButton(x + w - 96, y, 96, 30, 'REFRESH', '#facc15', 0x1e293b, 0x475569, () => {
      if (this.sfx) this.sfx.click();
      this.generateUsedDeals();
      this.renderActiveTabContent(false);
    });
    y += 38;

    this.usedDeals.forEach((deal) => {
      const cardH = 62;
      const meta = SLOT_META[deal.slot] || { label: deal.slot };
      const canAfford = money >= deal.price;

      const g = this.add.graphics();
      g.fillStyle(deal.sold ? 0x09121e : 0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 9);
      g.lineStyle(1.2, deal.sold ? 0x1e293b : 0x78350f, 1);
      g.strokeRoundedRect(x, y, w, cardH, 9);
      this.scrollContainer.add(g);

      this.scrollContainer.add(this.add.text(x + 12, y + 18, `${meta.label.toUpperCase()}: ${deal.upgrade.name}`, {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
        color: deal.sold ? '#64748b' : '#ffffff',
      }).setOrigin(0, 0.5));

      const condColor = deal.condition >= 70 ? '#22c55e' : '#f59e0b';
      this.scrollContainer.add(this.add.text(x + 12, y + 40, `CONDITION: ${deal.condition}%   •   SAVE $${(deal.upgrade.price - deal.price).toLocaleString()}`, {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: condColor,
      }).setOrigin(0, 0.5));

      const label = deal.sold ? 'SOLD' : `BUY\n$${deal.price.toLocaleString()}`;
      const fill = deal.sold ? 0x1e293b : canAfford ? 0xb45309 : 0x1e293b;
      const border = deal.sold ? 0x334155 : canAfford ? 0xf59e0b : 0x475569;

      this.addScrollActionButton(x + w - 110, y + 9, 100, 44, label, deal.sold ? '#64748b' : canAfford ? '#ffffff' : '#ef4444', fill, border, () => {
        if (deal.sold) return;
        if (save.getMoney() < deal.price) {
          if (this.sfx) this.sfx.error();
          this.showNotification(`Need $${deal.price.toLocaleString()}`, '#ef4444');
          return;
        }
        save.setMoney(save.getMoney() - deal.price);
        save.addOwnedUpgrade(deal.upgrade.id);
        save.setInstalledUpgradeForCar(carId, deal.slot, deal.upgrade.id);
        save.setPartsWear(carId, deal.slot, deal.condition);
        deal.sold = true;
        if (this.sfx) this.sfx.purchase();
        this.showNotification(`Installed used ${deal.upgrade.name} (${deal.condition}%)`, '#22c55e');
        this.refreshAllDisplays(false);
        this.renderActiveTabContent(false);
      });

      y += cardH + 8;
    });
    return y;
  }

  seedAuctionListings() {
    const listings = [];
    const aiCars = [2, 4, 6, 8, 10, 12];
    aiCars.forEach((id, i) => {
      const car = this.parts.cars.find((c) => c.id === id);
      if (car) {
        listings.push({
          carId: id,
          price: Math.floor(car.price * 0.8),
          requiredRep: i * 50,
          seller: `StreetSeller_${id}`,
        });
      }
    });
    save.setAuctionListings(listings);
    return listings;
  }

  renderAuctionSubTab(x, startY, w) {
    let listings = save.getAuctionListings();
    if (!listings || listings.length === 0) {
      listings = this.seedAuctionListings();
    }
    const money = save.getMoney();
    const rep = save.getReputation();
    const ownedCars = save.getOwnedCarIds();
    let y = startY;

    this.scrollContainer.add(this.add.text(x, y + 14, '20% OFF DEALER AUCTIONS (REP UNLOCKED)', {
      fontSize: '10.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#a855f7',
    }).setOrigin(0, 0.5));
    this.addScrollActionButton(x + w - 96, y, 96, 30, 'RESTOCK', '#c084fc', 0x1e293b, 0x6366f1, () => {
      if (this.sfx) this.sfx.click();
      this.seedAuctionListings();
      this.renderActiveTabContent(false);
    });
    y += 38;

    listings.forEach((listing, idx) => {
      const car = this.parts.cars.find((c) => c.id === listing.carId);
      if (!car) return;
      const cardH = 68;
      const alreadyOwned = ownedCars.includes(car.id);
      const reqRep = listing.requiredRep || 0;
      const hasRep = rep >= reqRep;
      const canAfford = money >= listing.price;
      const canBuy = !alreadyOwned && hasRep && canAfford;

      const g = this.add.graphics();
      g.fillStyle(0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 10);
      g.lineStyle(1.2, canBuy ? 0x7e22ce : 0x1e293b, 1);
      g.strokeRoundedRect(x, y, w, cardH, 10);
      this.scrollContainer.add(g);

      const texKey = createPixelCarTexture(this, getCarStyleForId(car.id), 0x8b5cf6, 2);
      if (texKey) {
        this.scrollContainer.add(this.add.image(x + 48, y + cardH / 2, texKey).setScale((0.82) / CAR_TEX_MULT));
      }

      this.scrollContainer.add(this.add.text(x + 100, y + 22, car.name, {
        fontSize: '13px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 100, y + 46, `REQ REP: ${reqRep}   •   SAVE $${(car.price - listing.price).toLocaleString()}`, {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: hasRep ? '#c084fc' : '#ef4444',
      }).setOrigin(0, 0.5));

      const label = alreadyOwned ? 'OWNED' : !hasRep ? `REP ${reqRep}` : `BID\n$${listing.price.toLocaleString()}`;
      const fill = canBuy ? 0x7e22ce : 0x1e293b;
      const border = canBuy ? 0xc084fc : 0x475569;

      this.addScrollActionButton(x + w - 114, y + 12, 104, 44, label, canBuy ? '#ffffff' : '#94a3b8', fill, border, () => {
        if (alreadyOwned) {
          this.showNotification('You already own this car!', '#38bdf8');
          return;
        }
        if (!hasRep) {
          if (this.sfx) this.sfx.error();
          this.showNotification(`Need ${reqRep} Reputation to bid`, '#ef4444');
          return;
        }
        if (save.getMoney() < listing.price) {
          if (this.sfx) this.sfx.error();
          this.showNotification(`Need $${listing.price.toLocaleString()}`, '#ef4444');
          return;
        }
        save.setMoney(save.getMoney() - listing.price);
        save.addOwnedCar(car.id);
        save.setEngineHealth(car.id, 100);
        save.setInstalledEngineForCar(car.id, car.defaultEngine);
        save.addOwnedEngine(car.defaultEngine);
        save.removeAuctionListing(idx);
        setCurrentCarId(car.id);
        if (this.sfx) this.sfx.purchase();
        this.showNotification(`Won auction: ${car.name}!`, '#22c55e');
        this.refreshAllDisplays(true);
        this.renderSubTabBar();
        this.renderActiveTabContent(false);
      });

      y += cardH + 8;
    });

    return y;
  }

  renderCompareSubTab(x, startY, w) {
    const ownedCars = save.getOwnedCarIds();
    let y = startY;

    if (ownedCars.length < 2) {
      const g = this.add.graphics();
      g.fillStyle(0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, 96, 10);
      g.lineStyle(1, 0x1e293b, 1);
      g.strokeRoundedRect(x, y, w, 96, 10);
      this.scrollContainer.add(g);

      this.scrollContainer.add(this.add.text(x + w / 2, y + 36, 'Own 2 or more cars to compare builds side-by-side.', {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#94a3b8',
      }).setOrigin(0.5));
      this.addScrollActionButton(x + w / 2 - 80, y + 54, 160, 32, 'BROWSE SHOWROOM', '#ffffff', 0x0284c7, 0x38bdf8, () => {
        this.activeTab = 'cars';
        this.renderTabBar();
        this.renderSubTabBar();
        this.renderActiveTabContent(true);
      });
      return y + 106;
    }

    if (!ownedCars.includes(this.compareCar1)) this.compareCar1 = ownedCars[0];
    if (!ownedCars.includes(this.compareCar2) || this.compareCar2 === this.compareCar1) {
      this.compareCar2 = ownedCars.find((id) => id !== this.compareCar1) || ownedCars[0];
    }

    const m1 = this.computeVehicleMetrics(this.compareCar1);
    const m2 = this.computeVehicleMetrics(this.compareCar2);

    // Two tap-to-cycle Car Selectors
    const halfW = Math.floor((w - 10) / 2);
    this.addScrollActionButton(x, y, halfW, 40, `CAR A: ${m1.carDef.name} ↻`, '#38bdf8', 0x0e1a33, 0x38bdf8, () => {
      const idx = ownedCars.indexOf(this.compareCar1);
      this.compareCar1 = ownedCars[(idx + 1) % ownedCars.length];
      if (this.sfx) this.sfx.click();
      this.renderActiveTabContent(false);
    });
    this.addScrollActionButton(x + halfW + 10, y, halfW, 40, `CAR B: ${m2.carDef.name} ↻`, '#facc15', 0x1d1b10, 0xfacc15, () => {
      const idx = ownedCars.indexOf(this.compareCar2);
      this.compareCar2 = ownedCars[(idx + 1) % ownedCars.length];
      if (this.sfx) this.sfx.click();
      this.renderActiveTabContent(false);
    });
    y += 50;

    // Live Comparison Table Card
    const rows = [
      { label: 'POWER',     v1: m1.effectiveHp,     v2: m2.effectiveHp,     fmt: (v) => `${v} HP`,   higher: true },
      { label: 'TORQUE',    v1: m1.effectiveTorque, v2: m2.effectiveTorque, fmt: (v) => `${v} Nm`,   higher: true },
      { label: 'WEIGHT',    v1: m1.weightKg,        v2: m2.weightKg,        fmt: (v) => `${v} kg`,   higher: false },
      { label: 'TRACTION',  v1: Math.round(m1.traction * 100), v2: Math.round(m2.traction * 100), fmt: (v) => `${v}%`, higher: true },
      { label: '1/4 MILE',  v1: m1.quarterTimeSec,  v2: m2.quarterTimeSec,  fmt: (v) => `${v}s`,     higher: false },
      { label: 'TRAP SPD',  v1: m1.trapSpeedKmh,    v2: m2.trapSpeedKmh,    fmt: (v) => `${v} km/h`, higher: true },
      { label: 'CLASS',     v1: m1.perfClass,       v2: m2.perfClass,       fmt: (v) => `${v}`,      higher: null },
      { label: 'MOD SLOTS', v1: m1.upgrades.length, v2: m2.upgrades.length, fmt: (v) => `${v}/16`,   higher: true },
    ];

    const tableH = rows.length * 32 + 16;
    const g = this.add.graphics();
    g.fillStyle(0x0c1428, 0.96);
    g.fillRoundedRect(x, y, w, tableH, 10);
    g.lineStyle(1, 0x1e293b, 1);
    g.strokeRoundedRect(x, y, w, tableH, 10);
    this.scrollContainer.add(g);

    rows.forEach((r, i) => {
      const ry = y + 20 + i * 32;
      if (i > 0) {
        g.lineStyle(1, 0x1e293b, 0.5);
        g.lineBetween(x + 12, ry - 16, x + w - 12, ry - 16);
      }
      const isNum = typeof r.v1 === 'number' && typeof r.v2 === 'number' && r.higher !== null;
      const win1 = isNum && (r.higher ? r.v1 > r.v2 : r.v1 < r.v2);
      const win2 = isNum && (r.higher ? r.v2 > r.v1 : r.v2 < r.v1);

      this.scrollContainer.add(this.add.text(x + 16, ry, r.fmt(r.v1), {
        fontSize: '12px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold',
        color: win1 ? '#22c55e' : win2 ? '#ef4444' : '#e2e8f0',
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + w / 2, ry, r.label, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#64748b',
      }).setOrigin(0.5));

      this.scrollContainer.add(this.add.text(x + w - 16, ry, r.fmt(r.v2), {
        fontSize: '12px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold',
        color: win2 ? '#22c55e' : win1 ? '#ef4444' : '#e2e8f0',
      }).setOrigin(1, 0.5));
    });

    return y + tableH + 10;
  }

  renderPresetsSubTab(x, startY, w) {
    const carId = getCurrentCarId();
    const presets = save.getBuildPresets();
    let y = startY;

    // Save + Share action row (zero browser prompt() popups!)
    const halfW = Math.floor((w - 10) / 2);
    this.addScrollActionButton(x, y, halfW, 42, '💾 SAVE CURRENT BUILD', '#ffffff', 0x047857, 0x22c55e, () => {
      this.saveBuildPreset();
    });
    this.addScrollActionButton(x + halfW + 10, y, halfW, 42, '🔗 SHARE BUILD CODE', '#38bdf8', 0x0f172a, 0x38bdf8, () => {
      this.shareBuildPreset();
    });
    y += 54;

    if (presets.length === 0) {
      this.scrollContainer.add(this.add.text(x + w / 2, y + 24, 'No saved build presets yet. Tap Save Current Build above!', {
        fontSize: '11.5px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8',
      }).setOrigin(0.5));
      return y + 54;
    }

    presets.forEach((preset, idx) => {
      const cardH = 60;
      const sameCar = preset.carId === carId;
      const g = this.add.graphics();
      g.fillStyle(0x0c1428, 0.96);
      g.fillRoundedRect(x, y, w, cardH, 9);
      g.lineStyle(1.2, sameCar ? 0x6366f1 : 0x1e293b, 1);
      g.strokeRoundedRect(x, y, w, cardH, 9);
      this.scrollContainer.add(g);

      const eng = this.parts.engines.find((e) => e.id === preset.engine);
      const upCount = preset.upgrades ? Object.keys(preset.upgrades).length : 0;

      this.scrollContainer.add(this.add.text(x + 14, y + 20, `📋 ${preset.name}`, {
        fontSize: '12.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#e2e8f0',
      }).setOrigin(0, 0.5));

      this.scrollContainer.add(this.add.text(x + 14, y + 41, `${eng ? eng.name : 'Stock'}  •  ${upCount} upgrades`, {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#94a3b8',
      }).setOrigin(0, 0.5));

      this.addScrollActionButton(x + w - 134, y + 10, 74, 40, 'LOAD', sameCar ? '#ffffff' : '#64748b', sameCar ? 0x4f46e5 : 0x1e293b, sameCar ? 0xa5b4fc : 0x334155, () => {
        this.loadBuildPreset(preset);
      });
      this.addScrollActionButton(x + w - 54, y + 10, 44, 40, '✕', '#ef4444', 0x1a0b12, 0x7f1d1d, () => {
        const next = save.getBuildPresets().filter((_, i) => i !== idx);
        save.setBuildPresets(next);
        if (this.sfx) this.sfx.click();
        this.showNotification(`Deleted preset "${preset.name}"`, '#f59e0b');
        this.renderActiveTabContent(false);
      });

      y += cardH + 8;
    });

    return y;
  }

  // =========================================================================
  // ACTIONS & GAME LOGIC
  // =========================================================================
  refreshWorkshopCar(carId, animate = false) {
    if (!this.workshop || !carId) return;
    const wheelColor = getWheelById(save.getCarWheelStyle(carId)).color;
    const spoilerId = save.getCarSpoiler(carId);
    const underglowHex = getUnderglowById(save.getCarUnderglow(carId)).hex;
    this.workshop.updateCar(carId, save.getCarPaint(carId), save.getCarBodyStyle(carId), wheelColor, spoilerId, underglowHex, animate);
  }

  refreshAllDisplays(animateCar = false) {
    const carId = getCurrentCarId();
    this.moneyText.setText(`💰 $${save.getMoney().toLocaleString()}`);
    this.repText.setText(`★ ${save.getReputation().toLocaleString()} REP`);
    this.refreshWorkshopCar(carId, animateCar);
    this.refreshTelemetryPanel();

    if (this.dockRepairLabel) {
      const health = save.getEngineHealth(carId);
      this.dockRepairLabel.setText(health >= 100 ? 'OK 100%' : `FIX ${health}%`);
      this.dockRepairLabel.setColor(health >= 100 ? '#22c55e' : health > 40 ? '#facc15' : '#ef4444');
    }
  }

  startTuningScene(carId) {
    this.scene.start('TuningScene', { carId });
  }

  selectCar(carId) {
    const owned = save.getOwnedCarIds();
    if (!owned.includes(carId)) return;
    setCurrentCarId(carId);
    if (this.sfx) this.sfx.click();
    const carDef = this.parts.cars.find((c) => c.id === carId);
    this.showNotification(`Selected ${carDef?.name || 'Car'}`, '#38bdf8');
    this.refreshAllDisplays(true);
    this.renderActiveTabContent(false);
  }

  switchCar(dir = 1) {
    const owned = save.getOwnedCarIds();
    if (owned.length <= 1) return;
    const current = getCurrentCarId();
    const idx = Math.max(0, owned.indexOf(current));
    const next = owned[(idx + dir + owned.length) % owned.length];
    this.selectCar(next);
  }

  buyUpgrade(carId, slot, upgradeId) {
    if (save.getInstalledUpgradeForCar(carId, slot) === upgradeId) {
      this.showNotification('Already installed', '#38bdf8');
      return;
    }
    const upgrade = this.parts.upgrades.find((u) => u.id === upgradeId);
    if (!upgrade) return;
    const ownedUpgrades = save.getOwnedUpgradeIds();
    const alreadyOwned = ownedUpgrades.includes(upgradeId);
    const cost = alreadyOwned ? 500 : upgrade.price;
    const money = save.getMoney();
    if (money < cost) {
      if (this.sfx) this.sfx.error();
      this.showNotification(`Need $${(cost - money).toLocaleString()} more for ${upgrade.name}`, '#ef4444');
      return;
    }
    save.setMoney(money - cost);
    if (!alreadyOwned) {
      ownedUpgrades.push(upgradeId);
      save.setOwnedUpgradeIds(ownedUpgrades);
    }
    save.setInstalledUpgradeForCar(carId, slot, upgradeId);
    save.incrementTotalUpgrades();
    if (this.sfx) this.sfx.purchase();
    this.showNotification(`Installed ${upgrade.name}!`, '#22c55e');
    this.refreshAllDisplays(false);
    this.renderActiveTabContent(false);
  }

  buyCar(car) {
    if (save.getOwnedCarIds().includes(car.id)) {
      this.selectCar(car.id);
      return;
    }
    const currentMoney = save.getMoney();
    if (currentMoney < car.price) {
      if (this.sfx) this.sfx.error();
      this.showNotification(`Need $${(car.price - currentMoney).toLocaleString()} more for ${car.name}`, '#ef4444');
      return;
    }
    const defaultEngine = this.parts.engines.find((e) => e.id === car.defaultEngine) || this.parts.engines[0];
    const owned = save.getOwnedCarIds();
    owned.push(car.id);
    save.setOwnedCarIds(owned);
    save.setInstalledEngineForCar(car.id, defaultEngine.id);
    save.addOwnedEngine(defaultEngine.id);
    save.setEngineHealth(car.id, 100);
    save.setCurrentCarId(car.id);
    save.setMoney(currentMoney - car.price);

    if (this.sfx) this.sfx.purchase();
    this.showNotification(`Purchased ${car.name}!`, '#22c55e');
    this.refreshAllDisplays(true);
    this.renderSubTabBar();
    this.renderActiveTabContent(false);
  }

  promptSellCar(car) {
    const ownedCars = save.getOwnedCarIds();
    if (!ownedCars.includes(car.id) || ownedCars.length <= 1) {
      if (this.sfx) this.sfx.error();
      this.showNotification('Cannot sell your only car!', '#ef4444');
      return;
    }
    const partsValue = this.calculateInstalledPartsValue(car.id);
    const sellPrice = Math.round(car.price * 0.7 + partsValue * 0.5);
    this.showConfirmModal(
      `SELL ${car.name.toUpperCase()}?`,
      `You will receive $${sellPrice.toLocaleString()} (70% car + 50% installed parts).`,
      'SELL CAR',
      0xdc2626,
      () => this.executeSellCar(car, sellPrice)
    );
  }

  executeSellCar(car, sellPrice) {
    const ownedCars = save.getOwnedCarIds();
    if (!ownedCars.includes(car.id) || ownedCars.length <= 1) return;

    save.setMoney(save.getMoney() + sellPrice);
    const newOwned = ownedCars.filter((id) => id !== car.id);
    save.setOwnedCarIds(newOwned);
    if (getCurrentCarId() === car.id) {
      setCurrentCarId(newOwned[0]);
    }
    save.setInstalledEngineForCar(car.id, null);
    save.setInstalledTurboForCar(car.id, null);
    save.setEngineHealth(car.id, 0);
    ALL_SLOTS.forEach((s) => save.setInstalledUpgradeForCar(car.id, s, null));

    if (this.sfx) this.sfx.purchase();
    this.showNotification(`Sold ${car.name} for $${sellPrice.toLocaleString()}`, '#22c55e');
    this.refreshAllDisplays(true);
    this.renderSubTabBar();
    this.renderActiveTabContent(false);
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
    ALL_SLOTS.forEach((slot) => {
      const upgradeId = save.getInstalledUpgradeForCar(carId, slot);
      if (upgradeId) {
        const upgrade = this.parts.upgrades.find((u) => u.id === upgradeId);
        if (upgrade) value += upgrade.price;
      }
    });
    return value;
  }

  repairEngine(carId) {
    const repairCost = 2000;
    if (!save.getOwnedCarIds().includes(carId)) return;
    if (save.getEngineHealth(carId) >= 100) {
      if (this.sfx) this.sfx.click();
      this.showNotification('Engine is already at 100% health!', '#38bdf8');
      return;
    }
    const currentMoney = save.getMoney();
    if (currentMoney < repairCost) {
      if (this.sfx) this.sfx.error();
      this.showNotification(`Need $${repairCost.toLocaleString()} to repair engine`, '#ef4444');
      return;
    }
    save.setEngineHealth(carId, 100);
    save.setMoney(currentMoney - repairCost);
    if (this.sfx) this.sfx.purchase();
    this.showNotification(`Engine repaired to 100% (-$${repairCost.toLocaleString()})`, '#22c55e');
    this.refreshAllDisplays(false);
  }

  saveBuildPreset() {
    const currentCar = getCurrentCarId();
    const carName = this.parts.cars.find((c) => c.id === currentCar)?.name || 'Custom';
    const presets = save.getBuildPresets();
    const sameCarCount = presets.filter((p) => p.carId === currentCar).length + 1;

    const preset = {
      name: `${carName} Spec #${sameCarCount}`,
      carId: currentCar,
      engine: save.getInstalledEngineForCar(currentCar),
      turbo: save.getInstalledTurboForCar(currentCar),
      upgrades: {},
      tuning: save.getCarTuning(currentCar),
    };
    ALL_SLOTS.forEach((slot) => {
      const up = save.getInstalledUpgradeForCar(currentCar, slot);
      if (up) preset.upgrades[slot] = up;
    });

    presets.push(preset);
    save.setBuildPresets(presets);
    if (this.sfx) this.sfx.purchase();
    this.showNotification(`Saved "${preset.name}"!`, '#22c55e');
    this.renderActiveTabContent(false);
  }

  loadBuildPreset(preset) {
    const currentCar = getCurrentCarId();
    if (preset.carId !== currentCar) {
      if (this.sfx) this.sfx.error();
      const targetCar = this.parts.cars.find((c) => c.id === preset.carId);
      this.showNotification(`Switch to ${targetCar?.name || 'matching car'} to load this preset`, '#ef4444');
      return;
    }
    if (preset.engine) save.setInstalledEngineForCar(currentCar, preset.engine);
    if (preset.turbo !== undefined) save.setInstalledTurboForCar(currentCar, preset.turbo);
    if (preset.tuning) save.setCarTuning(currentCar, preset.tuning);
    ALL_SLOTS.forEach((slot) => {
      if (preset.upgrades && preset.upgrades[slot]) {
        save.setInstalledUpgradeForCar(currentCar, slot, preset.upgrades[slot]);
      }
    });
    if (this.sfx) this.sfx.purchase();
    this.showNotification(`Loaded preset: ${preset.name}`, '#22c55e');
    this.refreshAllDisplays(true);
    this.renderActiveTabContent(false);
  }

  shareBuildPreset() {
    const currentCar = getCurrentCarId();
    const preset = {
      carId: currentCar,
      engine: save.getInstalledEngineForCar(currentCar),
      turbo: save.getInstalledTurboForCar(currentCar),
      upgrades: {},
      tuning: save.getCarTuning(currentCar),
    };
    ALL_SLOTS.forEach((slot) => {
      const up = save.getInstalledUpgradeForCar(currentCar, slot);
      if (up) preset.upgrades[slot] = up;
    });
    const encoded = btoa(JSON.stringify(preset));
    const shareText = `Street Racing Drag Build: ${encoded}`;

    if (navigator.share) {
      navigator.share({ text: shareText }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText).then(() => {
        this.showNotification('Build code copied to clipboard!', '#38bdf8');
      }).catch(() => {
        this.showNotification('Could not copy build code', '#ef4444');
      });
    } else {
      this.showNotification('Build code ready!', '#38bdf8');
    }
  }

  // =========================================================================
  // UI HELPERS (GLOSSY 3D BUTTONS, CONFIRMATION MODAL, HIGH-DEPTH TOAST)
  // =========================================================================
  makePillButton(x, y, w, h, label, textColor, fillColor, borderColor, onClick, depth = 95, fontSize = '12px') {
    const container = this.add.container(x, y).setDepth(depth);
    const g = this.add.graphics();
    const draw = (pressed) => {
      g.clear();
      g.fillStyle(0x02040a, 0.55);
      g.fillRoundedRect(0, pressed ? 1 : 3, w, h, 9);
      g.fillStyle(fillColor, 0.96);
      g.fillRoundedRect(0, 0, w, h, 9);
      g.fillStyle(0xffffff, pressed ? 0.16 : 0.1);
      g.fillRoundedRect(3, 2, w - 6, Math.max(7, Math.floor(h * 0.28)), 5);
      g.lineStyle(1.5, borderColor, 0.95);
      g.strokeRoundedRect(0, 0, w, h, 9);
    };
    draw(false);

    const hit = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
    const txt = this.add.text(w / 2, h / 2, label, {
      fontSize,
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: textColor,
      align: 'center',
    }).setOrigin(0.5);

    hit.on('pointerdown', () => draw(true));
    hit.on('pointerup', () => { draw(false); onClick(); });
    hit.on('pointerout', () => draw(false));

    container.add([g, hit, txt]);
    return container;
  }

  addScrollActionButton(x, y, w, h, label, textColor, fillColor, borderColor, onTap) {
    const g = this.add.graphics();
    g.fillStyle(fillColor, 0.96);
    g.fillRoundedRect(x, y, w, h, 8);
    g.fillStyle(0xffffff, 0.1);
    g.fillRoundedRect(x + 3, y + 2, w - 6, Math.max(6, Math.floor(h * 0.28)), 4);
    g.lineStyle(1.4, borderColor, 0.95);
    g.strokeRoundedRect(x, y, w, h, 8);

    const hit = this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x000000, 0);
    this.bindScrollTap(hit, onTap);
    hit.on('pointerover', () => g.setAlpha(0.84));
    hit.on('pointerout', () => g.setAlpha(1));

    const txt = this.add.text(x + w / 2, y + h / 2, label, {
      fontSize: label.includes('\n') ? '10.5px' : '11.5px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: textColor,
      align: 'center',
      lineSpacing: 1,
    }).setOrigin(0.5);

    this.scrollContainer.add([g, hit, txt]);
    return hit;
  }

  showConfirmModal(title, message, confirmLabel, confirmFill, onConfirm) {
    if (this.confirmModal) {
      this.confirmModal.destroy(true);
      this.confirmModal = null;
    }
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;
    const modal = this.add.container(0, 0).setDepth(300);
    this.confirmModal = modal;

    const backdrop = this.add.rectangle(cx, cy, width, height, 0x020617, 0.8).setInteractive();
    backdrop.on('pointerdown', () => {
      modal.destroy(true);
      this.confirmModal = null;
    });
    modal.add(backdrop);

    const pw = Math.min(380, width - 32);
    const ph = 190;
    const card = this.add.graphics();
    card.fillStyle(0x091020, 0.98);
    card.fillRoundedRect(cx - pw / 2, cy - ph / 2, pw, ph, 12);
    card.lineStyle(2, 0x38bdf8, 0.95);
    card.strokeRoundedRect(cx - pw / 2, cy - ph / 2, pw, ph, 12);
    modal.add(card);

    modal.add(this.add.text(cx, cy - 54, title, {
      fontSize: '18px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15',
    }).setOrigin(0.5));

    modal.add(this.add.text(cx, cy - 10, message, {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#cbd5e1',
      align: 'center', wordWrap: { width: pw - 36 },
    }).setOrigin(0.5));

    const btnW = Math.floor((pw - 44) / 2);
    const btnY = cy + 32;

    const cancelBtn = this.makePillButton(cx - pw / 2 + 16, btnY, btnW, 42, 'CANCEL', '#e2e8f0', 0x1e293b, 0x475569, () => {
      modal.destroy(true);
      this.confirmModal = null;
    }, 305, '13px');
    const okBtn = this.makePillButton(cx + 6, btnY, btnW, 42, confirmLabel, '#ffffff', confirmFill, 0xfca5a5, () => {
      modal.destroy(true);
      this.confirmModal = null;
      onConfirm();
    }, 305, '13px');

    modal.add([cancelBtn, okBtn]);
  }

  showNotification(text, color = '#22c55e') {
    if (this.notifTimer) {
      this.notifTimer.remove();
      this.notifTimer = null;
    }
    if (this.notifContainer) {
      this.notifContainer.destroy(true);
      this.notifContainer = null;
    }
    const { width } = this.cameras.main;
    const toast = this.add.container(width / 2, 68).setDepth(500);
    this.notifContainer = toast;

    const txt = this.add.text(0, 0, text, {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color,
    }).setOrigin(0.5);

    const bw = Math.min(width - 24, Math.max(180, txt.width + 28));
    const bh = 32;
    const bg = this.add.graphics();
    bg.fillStyle(0x040711, 0.96);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
    bg.lineStyle(1.5, Phaser.Display.Color.HexStringToColor(color).color, 0.9);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);

    toast.add([bg, txt]);
    toast.setAlpha(0);
    this.tweens.add({ targets: toast, alpha: 1, y: 74, duration: 140, ease: 'Cubic.easeOut' });

    this.notifTimer = this.time.delayedCall(2200, () => {
      if (!this.notifContainer) return;
      this.tweens.add({
        targets: this.notifContainer,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          if (this.notifContainer) {
            this.notifContainer.destroy(true);
            this.notifContainer = null;
          }
        },
      });
    });
  }
}
