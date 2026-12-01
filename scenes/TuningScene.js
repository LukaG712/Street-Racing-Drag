// TuningScene.js
// Dyno room tuning interface for adjusting gear ratios, final drive, and tire pressure.
// Uses global Phaser and save.js for persistence.

import * as save from '../save.js';
import { buildCar } from '../carBuilder.js';
import { runDynoPull, simulateQuarterMile } from '../dyno.js';

export default class TuningScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TuningScene' });
  }

  init(data) {
    this.carId = data.carId;
  }

  create() {
    const { width, height } = this.cameras.main;
    this.parts = this.registry.get('parts');
    this.car = this.parts.cars.find(c => c.id === this.carId);
    if (!this.car) {
      this.add.text(20, 20, 'Car not found', { color: '#f00' });
      return;
    }

    const installedEngineId = save.getInstalledEngineForCar(this.carId);
    const isCompatible = (e) => e && (!e.compatible_cars || e.compatible_cars.includes(this.carId));
    this.engine = this.parts.engines.find((e) => e.id === installedEngineId && isCompatible(e))
      || this.parts.engines.find((e) => e.id === this.car.defaultEngine && isCompatible(e))
      || this.parts.engines.find(isCompatible);

    this.tuning = save.getCarTuning(this.carId) || {
      finalDriveMultiplier: 1.0,
      gearRatiosOverrides: null,
      tirePressure: 30,
      launchRPM: 3000,
      launchBoost: 1.0,
      revLimiter: null,
      shiftPoints: null,
      boostPressure: 0,
      fuelMixture: 0,
      ignitionTiming: 0,
      nosDelivery: 1.0,
    };
    if (!Array.isArray(this.tuning.gearRatiosOverrides) || this.tuning.gearRatiosOverrides.length !== 5) {
      this.tuning.gearRatiosOverrides = (
        this.car.gearRatios || (this.engine && this.engine.gearRatios) || [3.5, 2.1, 1.4, 1.0, 0.8]
      ).slice();
    }

    // 1. Dyno Room Cyber Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x0f172a, 0x111827, 1);
    bg.fillRect(0, 0, width, height);

    // Top Header Bar
    bg.fillStyle(0x090d16, 0.88);
    bg.fillRect(0, 0, width, 48);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.lineBetween(0, 48, width, 48);

    const backBtn = this.add.text(70, 24, '◀ GARAGE', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#0f172a',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('GarageScene'));

    // Track that player has tuned
    save.setHasTuned();
    
    this.add.text(width / 2, 24, `DYNO ROOM • ${this.car.name.toUpperCase()} TUNING`, {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);

    // 2. Left Panel: Tuning Adjustments Card
    const panelX = 25;
    const panelY = 65;
    const panelW = 340;
    const cardBg = this.add.graphics();
    cardBg.fillStyle(0x0a0f1d, 0.88);
    cardBg.fillRoundedRect(panelX, panelY, panelW, 520, 8);
    cardBg.lineStyle(1, 0x1e293b, 1);
    cardBg.strokeRoundedRect(panelX, panelY, panelW, 520, 8);

    this.add.text(panelX + panelW / 2, panelY + 16, 'TRANSMISSION & SETUP', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    // Final Drive
    let curY = panelY + 45;
    this.add.text(panelX + 20, curY, 'Final Drive Ratio:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    this.finalDriveText = this.add.text(panelX + 175, curY, this.tuning.finalDriveMultiplier.toFixed(2), { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15' });
    this.createAdjBtn(panelX + 235, curY + 6, '-', () => this.changeFinalDrive(-0.05));
    this.createAdjBtn(panelX + 270, curY + 6, '+', () => this.changeFinalDrive(0.05));

    // Gear Ratios
    curY += 35;
    this.add.text(panelX + 20, curY, 'Gear Ratios (1-5):', { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#94a3b8' });
    this.gearTexts = [];
    for (let i = 0; i < 5; i++) {
      curY += 28;
      this.add.text(panelX + 25, curY, `Gear ${i + 1}:`, { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#cbd5e1' });
      const valText = this.add.text(panelX + 175, curY, this.tuning.gearRatiosOverrides[i].toFixed(2), { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8' });
      this.createAdjBtn(panelX + 235, curY + 6, '-', () => this.changeGearRatio(i, -0.05));
      this.createAdjBtn(panelX + 270, curY + 6, '+', () => this.changeGearRatio(i, 0.05));
      this.gearTexts.push(valText);
    }

    // Tire Pressure
    curY += 36;
    this.add.text(panelX + 20, curY, 'Tire Pressure:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    this.tireText = this.add.text(panelX + 175, curY, `${this.tuning.tirePressure} PSI`, { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#c084fc' });
    this.createAdjBtn(panelX + 235, curY + 6, '-', () => this.changeTirePressure(-1));
    this.createAdjBtn(panelX + 270, curY + 6, '+', () => this.changeTirePressure(1));

    // Launch RPM
    curY += 36;
    this.add.text(panelX + 20, curY, 'Launch RPM:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    this.launchRPMText = this.add.text(panelX + 175, curY, `${this.tuning.launchRPM} RPM`, { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15' });
    this.createAdjBtn(panelX + 235, curY + 6, '-', () => this.changeLaunchRPM(-500));
    this.createAdjBtn(panelX + 270, curY + 6, '+', () => this.changeLaunchRPM(500));

    // Launch Boost
    curY += 36;
    this.add.text(panelX + 20, curY, 'Launch Boost:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    this.launchBoostText = this.add.text(panelX + 175, curY, `${this.tuning.launchBoost.toFixed(1)}x`, { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#c084fc' });
    this.createAdjBtn(panelX + 235, curY + 6, '-', () => this.changeLaunchBoost(-0.1));
    this.createAdjBtn(panelX + 270, curY + 6, '+', () => this.changeLaunchBoost(0.1));

    // Rev Limiter
    curY += 36;
    this.add.text(panelX + 20, curY, 'Rev Limiter:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    this.revLimiterText = this.add.text(panelX + 175, curY, this.tuning.revLimiter ? `${this.tuning.revLimiter} RPM` : 'Stock', { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8' });
    this.createAdjBtn(panelX + 235, curY + 6, '-', () => this.changeRevLimiter(-500));
    this.createAdjBtn(panelX + 270, curY + 6, '+', () => this.changeRevLimiter(500));

    // Shift Points
    curY += 36;
    this.add.text(panelX + 20, curY, 'Shift Points:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    this.shiftPointsText = this.add.text(panelX + 175, curY, this.tuning.shiftPoints ? 'Custom' : 'Stock', { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8' });
    this.createAdjBtn(panelX + 235, curY + 6, '-', () => this.changeShiftPoints(-1));
    this.createAdjBtn(panelX + 270, curY + 6, '+', () => this.changeShiftPoints(1));

    // Boost Pressure
    curY += 36;
    this.add.text(panelX + 20, curY, 'Boost Pressure:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    this.boostPressureText = this.add.text(panelX + 175, curY, `${this.tuning.boostPressure} PSI`, { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#a855f7' });
    this.createAdjBtn(panelX + 235, curY + 6, '-', () => this.changeBoostPressure(-1));
    this.createAdjBtn(panelX + 270, curY + 6, '+', () => this.changeBoostPressure(1));

    // NOS Delivery
    curY += 36;
    this.add.text(panelX + 20, curY, 'NOS Delivery:', { 
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0' });
    this.nosDeliveryText = this.add.text(panelX + 175, curY, `${(this.tuning.nosDelivery * 100).toFixed(0)}%`, { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8' });
    this.createAdjBtn(panelX + 235, curY + 6, '-', () => this.changeNosDelivery(-0.1));
    this.createAdjBtn(panelX + 270, curY + 6, '+', () => this.changeNosDelivery(0.1));

    // 3. Right Panel: Dyno Power Graph Card
    const dynoX = Math.max(panelX + panelW + 25, 400);
    const dynoW = Math.min(620, width - dynoX - 25);
    const dynoH = 360;

    const dynoBg = this.add.graphics();
    dynoBg.fillStyle(0x0a0f1d, 0.88);
    dynoBg.fillRoundedRect(dynoX, panelY, dynoW, dynoH, 8);
    dynoBg.lineStyle(1, 0x1e293b, 1);
    dynoBg.strokeRoundedRect(dynoX, panelY, dynoW, dynoH, 8);

    this.add.text(dynoX + dynoW / 2, panelY + 16, `LIVE DYNO • ${this.engine ? this.engine.name : 'ENGINE'}`, {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    // Dyno Legends
    this.add.text(dynoX + 30, panelY + 38, '■ Horsepower (HP)', { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#22c55e' });
    this.add.text(dynoX + 180, panelY + 38, '■ Torque (Nm)', { 
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ef4444' });

    this.graph = this.add.graphics();
    this.graphX = dynoX + 30;
    this.graphY = panelY + 65;
    this.graphW = dynoW - 60;
    this.graphH = dynoH - 95;

    // 4. Live Telemetry & Quick Actions Card below Dyno Graph
    const teleY = panelY + dynoH + 16;
    const teleBg = this.add.graphics();
    teleBg.fillStyle(0x0a0f1d, 0.88);
    teleBg.fillRoundedRect(dynoX, teleY, dynoW, 144, 8);
    teleBg.lineStyle(1, 0x1e293b, 1);
    teleBg.strokeRoundedRect(dynoX, teleY, dynoW, 144, 8);

    this.add.text(dynoX + dynoW / 2, teleY + 16, 'LIVE TUNING TELEMETRY', {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);

    this.telemetryText = this.add.text(dynoX + dynoW / 2, teleY + 52, 'Calculating...', {
      fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color: '#e2e8f0', align: 'center'
    }).setOrigin(0.5);

    // Action buttons: Auto-Tune Drag, Reset Stock, Full Dyno Lab
    const btnY = teleY + 108;
    const autoBtn = this.add.text(dynoX + dynoW * 0.2, btnY, 'AUTO-TUNE DRAG', {
      fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#0a0f1d',
      backgroundColor: '#22c55e', padding: { x: 10, y: 7 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    autoBtn.on('pointerdown', () => this.autoTuneForDrag());

    const resetBtn = this.add.text(dynoX + dynoW * 0.5, btnY, 'RESET STOCK', {
      fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
      backgroundColor: '#475569', padding: { x: 10, y: 7 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    resetBtn.on('pointerdown', () => this.resetToStock());

    const dynoLabBtn = this.add.text(dynoX + dynoW * 0.8, btnY, 'FULL DYNO LAB >', {
      fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
      backgroundColor: '#0284c7', padding: { x: 10, y: 7 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    dynoLabBtn.on('pointerdown', () => this.scene.start('DynoScene', { carId: this.carId }));

    this.updateDynoGraph();
  }

  autoTuneForDrag() {
    this.tuning.tirePressure = 24;
    this.tuning.launchRPM = Math.round((this.engine?.redline || 7000) * 0.55);
    this.tuning.launchBoost = 1.3;
    this.tuning.finalDriveMultiplier = 1.08;
    this.tuning.gearRatiosOverrides = [3.4, 2.15, 1.48, 1.08, 0.82];
    this.tuning.boostPressure = Math.max(this.tuning.boostPressure || 0, 8);
    this.tuning.nosDelivery = 1.0;
    this.saveAndRefresh();
    this.scene.restart({ carId: this.carId });
  }

  resetToStock() {
    this.tuning = {
      finalDriveMultiplier: 1.0,
      gearRatiosOverrides: (this.car.gearRatios || (this.engine && this.engine.gearRatios) || [3.5, 2.1, 1.4, 1.0, 0.8]).slice(),
      tirePressure: 32,
      launchRPM: 3000,
      launchBoost: 1.0,
      revLimiter: null,
      shiftPoints: null,
      boostPressure: 0,
      fuelMixture: 1.0,
      ignitionTiming: 0,
      nosDelivery: 1.0,
    };
    this.saveAndRefresh();
    this.scene.restart({ carId: this.carId });
  }

  createAdjBtn(x, y, text, onClick) {
    const btn = this.add.text(x, y, text, {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#1e293b',
      padding: { x: 8, y: 2 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', onClick);
    btn.on('pointerover', () => btn.setAlpha(0.8));
    btn.on('pointerout', () => btn.setAlpha(1));
    return btn;
  }

  changeFinalDrive(delta) {
    const newVal = Phaser.Math.Clamp(this.tuning.finalDriveMultiplier + delta, 0.5, 3.0);
    this.tuning.finalDriveMultiplier = newVal;
    this.finalDriveText.setText(newVal.toFixed(2));
    this.saveAndRefresh();
  }

  changeGearRatio(index, delta) {
    const newVal = Phaser.Math.Clamp(this.tuning.gearRatiosOverrides[index] + delta, 0.1, 5.0);
    this.tuning.gearRatiosOverrides[index] = newVal;
    this.gearTexts[index].setText(newVal.toFixed(2));
    this.saveAndRefresh();
  }

  changeTirePressure(delta) {
    const newVal = Phaser.Math.Clamp(this.tuning.tirePressure + delta, 20, 45);
    this.tuning.tirePressure = newVal;
    this.tireText.setText(`${newVal} PSI`);
    this.saveAndRefresh();
  }

  changeLaunchRPM(delta) {
    const newVal = Phaser.Math.Clamp(this.tuning.launchRPM + delta, 1000, this.engine.redline);
    this.tuning.launchRPM = newVal;
    this.launchRPMText.setText(`${newVal} RPM`);
    this.saveAndRefresh();
  }

  changeLaunchBoost(delta) {
    const newVal = Phaser.Math.Clamp(this.tuning.launchBoost + delta, 1.0, 2.0);
    this.tuning.launchBoost = newVal;
    this.launchBoostText.setText(`${newVal.toFixed(1)}x`);
    this.saveAndRefresh();
  }

  changeRevLimiter(delta) {
    const newVal = Phaser.Math.Clamp(this.tuning.revLimiter ? this.tuning.revLimiter + delta : this.engine.redline + delta, 1000, this.engine.redline * 1.2);
    this.tuning.revLimiter = newVal;
    this.revLimiterText.setText(`${newVal} RPM`);
    this.saveAndRefresh();
  }

  changeShiftPoints(delta) {
    const newVal = Phaser.Math.Clamp((this.tuning.shiftPoints || 0) + delta, 0, 1);
    this.tuning.shiftPoints = newVal;
    this.shiftPointsText.setText(newVal > 0 ? 'Custom' : 'Stock');
    this.saveAndRefresh();
  }

  changeBoostPressure(delta) {
    const newVal = Phaser.Math.Clamp(this.tuning.boostPressure + delta, 0, 30);
    this.tuning.boostPressure = newVal;
    this.boostPressureText.setText(`${newVal} PSI`);
    this.saveAndRefresh();
  }

  changeNosDelivery(delta) {
    const newVal = Phaser.Math.Clamp(this.tuning.nosDelivery + delta, 0.5, 2.0);
    this.tuning.nosDelivery = newVal;
    this.nosDeliveryText.setText(`${(newVal * 100).toFixed(0)}%`);
    this.saveAndRefresh();
  }

  saveAndRefresh() {
    save.setCarTuning(this.carId, this.tuning);
    this.updateDynoGraph();
  }

  updateDynoGraph() {
    if (!this.graph || !this.engine) return;
    this.graph.clear();

    // Plot Grid background
    this.graph.fillStyle(0x030712, 0.95);
    this.graph.fillRect(this.graphX, this.graphY, this.graphW, this.graphH);
    this.graph.lineStyle(1, 0x1e293b, 0.8);
    this.graph.strokeRect(this.graphX, this.graphY, this.graphW, this.graphH);

    // Grid subdivision lines
    this.graph.lineStyle(1, 0x1e293b, 0.4);
    for (let i = 1; i < 4; i++) {
      const gy = this.graphY + (this.graphH / 4) * i;
      this.graph.lineBetween(this.graphX, gy, this.graphX + this.graphW, gy);
    }

    const maxRPM = this.engine.redline || 8000;
    const peakRPM = this.engine.peakRPM || 6000;
    const maxVal = Math.max(this.engine.power || 400, this.engine.torque || 500) * 1.15;

    // Plot Realistic Curved Torque Line (Red)
    this.graph.lineStyle(3, 0xef4444, 1);
    this.graph.beginPath();
    for (let px = 0; px <= this.graphW; px += 6) {
      const rpm = (px / this.graphW) * maxRPM;
      // Authentic torque bell-curve profile peaking at peakRPM
      const tNorm = Math.exp(-Math.pow((rpm - peakRPM * 0.75) / (maxRPM * 0.4), 2));
      const torque = (this.engine.torque || 400) * (0.65 + 0.35 * tNorm);
      const py = this.graphY + this.graphH - (torque / maxVal) * this.graphH;
      if (px === 0) this.graph.moveTo(this.graphX + px, py);
      else this.graph.lineTo(this.graphX + px, py);
    }
    this.graph.strokePath();

    // Plot Realistic Curved Power Line (Green)
    this.graph.lineStyle(3, 0x22c55e, 1);
    this.graph.beginPath();
    for (let px = 0; px <= this.graphW; px += 6) {
      const rpm = (px / this.graphW) * maxRPM;
      // Power rises linearly with RPM and reaches peak at peakRPM
      const pNorm = Math.min(1.0, rpm / peakRPM) * (1 - 0.15 * Math.max(0, (rpm - peakRPM) / (maxRPM - peakRPM)));
      const power = (this.engine.power || 300) * pNorm;
      const py = this.graphY + this.graphH - (power / maxVal) * this.graphH;
      if (px === 0) this.graph.moveTo(this.graphX + px, py);
      else this.graph.lineTo(this.graphX + px, py);
    }
    this.graph.strokePath();

    // Update live telemetry summary from real physics/dyno model
    if (this.telemetryText && this.parts && this.car && this.engine) {
      const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
        'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
        'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
      const ups = [];
      for (const slot of slots) {
        const uid = save.getInstalledUpgradeForCar(this.carId, slot);
        if (uid) {
          const found = this.parts.upgrades.find(u => u.id === uid);
          if (found) ups.push(found);
        }
      }
      const stats = buildCar(this.parts, this.carId, this.engine.id, ups, this.tuning, save.getEngineHealth(this.carId));
      stats.turbo = this.parts.turbos.find(t => t.id === save.getInstalledTurboForCar(this.carId)) || null;
      const dyno = runDynoPull(stats);
      const sim = simulateQuarterMile(stats, false);
      this.telemetryText.setText(
        `PEAK: ${dyno.peakHp} HP  |  ${dyno.peakTorque} Nm  |  ${dyno.powerToWeight} HP/t\n` +
        `EST. 1/4 MILE: ${sim.quarterTimeSec.toFixed(2)}s @ ${sim.trapSpeedKmh} km/h  |  0-100: ${sim.zeroToHundredSec ? sim.zeroToHundredSec.toFixed(2) + 's' : '--'}`
      );
    }
  }
}
