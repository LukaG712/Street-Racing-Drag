// DynoScene.js
// Interactive Dynamometer & Telemetry Lab for testing car builds, tuning, and powerbands.

import * as save from '../save.js';
import { buildCar } from '../carBuilder.js';
import { runDynoPull, simulateQuarterMile } from '../dyno.js';
import SFX from '../sfx.js';

export default class DynoScene extends Phaser.Scene {
  constructor() {
    super({ key: 'DynoScene' });
  }

  init(data) {
    this.carId = data?.carId || save.getCurrentCarId();
  }

  create() {
    this.sfx = new SFX();
    this.sfx.init();
    this.sfx.setVolume(save.getVolume() / 100);
    this.sfx.setUiVolume(save.getUiVolume() / 100);

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const parts = this.registry.get('parts');

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x0f172a, 0x111827, 1);
    bg.fillRect(0, 0, width, height);

    // Header
    bg.fillStyle(0x090d16, 0.92);
    bg.fillRect(0, 0, width, 52);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.lineBetween(0, 52, width, 52);

    const backBtn = this.add.text(85, 26, '< GARAGE', {
      fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('GarageScene');
    });

    this.add.text(cx, 26, 'DYNO & TELEMETRY LAB', {
      fontSize: '20px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15'
    }).setOrigin(0.5);

    const tuneBtn = this.add.text(width - 85, 26, 'TUNING >', {
      fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color: '#facc15', backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    tuneBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('TuningScene', { carId: this.carId });
    });

    // Build current car stats
    const carDef = parts.cars.find(c => c.id === this.carId) || parts.cars[0];
    this.carId = carDef.id;
    const engineId = save.getInstalledEngineForCar(this.carId) || carDef.defaultEngine;
    const engineDef = parts.engines.find(e => e.id === engineId) || parts.engines[0];
    const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
      'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
      'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
    const upgrades = [];
    for (const slot of slots) {
      const uid = save.getInstalledUpgradeForCar(this.carId, slot);
      if (uid) {
        const up = parts.upgrades.find(u => u.id === uid);
        if (up) upgrades.push(up);
      }
    }
    const health = save.getEngineHealth(this.carId);
    const stats = buildCar(parts, this.carId, engineDef.id, upgrades, save.getCarTuning(this.carId), health, save.getCarChassis(this.carId), save.getCompletedAssemblyIds());
    stats.turbo = parts.turbos.find(t => t.id === save.getInstalledTurboForCar(this.carId)) || null;

    // Car subtitle
    const turboLabel = stats.turbo ? ` + ${stats.turbo.name}` : '';
    this.add.text(cx, 72, `${carDef.name}  |  ${engineDef.name}${turboLabel}  |  ${Math.round(stats.weight)} kg`, {
      fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
    }).setOrigin(0.5);

    // Run dyno & simulated 1/4 mile
    this.dynoData = runDynoPull(stats);
    this.simData = simulateQuarterMile(stats, false);
    this.simNosData = stats.nitrous ? simulateQuarterMile(stats, true) : null;

    // Graph area
    const graphW = Math.min(760, width - 80);
    const graphH = Math.min(270, Math.max(180, height - 340));
    const graphX = cx - graphW / 2;
    const graphY = 98;

    this.drawGraphFrame(graphX, graphY, graphW, graphH);
    this.curveGraphics = this.add.graphics();
    this.animateDynoPull(graphX, graphY, graphW, graphH);

    // Metric cards below graph
    const cardsY = graphY + graphH + 28;
    const cardW = Math.min(180, Math.floor((graphW - 36) / 4));
    const cardGap = 12;
    const startCardX = cx - (cardW * 4 + cardGap * 3) / 2;

    const metrics = [
      { title: 'PEAK POWER', value: `${this.dynoData.peakHp} HP`, sub: `@ ${this.dynoData.peakHpRpm} RPM`, color: '#38bdf8' },
      { title: 'PEAK TORQUE', value: `${this.dynoData.peakTorque} Nm`, sub: `@ ${this.dynoData.peakTorqueRpm} RPM`, color: '#f59e0b' },
      { title: 'EST. 1/4 MILE', value: `${this.simData.quarterTimeSec.toFixed(2)}s`, sub: `${this.simData.trapSpeedKmh} km/h trap`, color: '#22c55e' },
      { title: '0-100 KM/H', value: this.simData.zeroToHundredSec ? `${this.simData.zeroToHundredSec.toFixed(2)}s` : 'N/A', sub: `Shift @ ${this.dynoData.optimalShiftRpm} RPM`, color: '#c084fc' }
    ];

    metrics.forEach((m, i) => {
      const mx = startCardX + i * (cardW + cardGap);
      const card = this.add.graphics();
      card.fillStyle(0x0a0f1d, 0.92);
      card.fillRoundedRect(mx, cardsY, cardW, 82, 8);
      card.lineStyle(1, 0x1e293b, 1);
      card.strokeRoundedRect(mx, cardsY, cardW, 82, 8);

      this.add.text(mx + cardW / 2, cardsY + 16, m.title, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', color: '#64748b'
      }).setOrigin(0.5);
      this.add.text(mx + cardW / 2, cardsY + 42, m.value, {
        fontSize: '20px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: m.color
      }).setOrigin(0.5);
      this.add.text(mx + cardW / 2, cardsY + 66, m.sub, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
      }).setOrigin(0.5);
    });

    // Gear top speeds strip
    const gearY = cardsY + 102;
    const gearStr = this.dynoData.gearMaxSpeedsKmh
      .map((spd, idx) => `G${idx + 1}: ${spd} km/h`)
      .join('   |   ');
    this.add.text(cx, gearY, `GEAR TOP SPEEDS:   ${gearStr}`, {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#cbd5e1'
    }).setOrigin(0.5);

    if (this.simNosData) {
      this.add.text(cx, gearY + 20, `WITH NITROUS: ${this.simNosData.quarterTimeSec.toFixed(2)}s @ ${this.simNosData.trapSpeedKmh} km/h  |  Power-to-Weight: ${this.dynoData.powerToWeight} HP/ton`, {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8'
      }).setOrigin(0.5);
    } else {
      this.add.text(cx, gearY + 20, `Power-to-Weight: ${this.dynoData.powerToWeight} HP/ton  |  60ft Est: ${this.simData.split60ftSec ?? '--'}s`, {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#64748b'
      }).setOrigin(0.5);
    }

    // Re-run Pull button
    const pullBtn = this.add.text(cx, Math.min(height - 34, gearY + 56), 'RE-RUN DYNO PULL', {
      fontSize: '14px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
      backgroundColor: '#0284c7', padding: { x: 20, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    pullBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.animateDynoPull(graphX, graphY, graphW, graphH);
    });
  }

  drawGraphFrame(x, y, w, h) {
    const g = this.add.graphics();
    g.fillStyle(0x0a0f1d, 0.94);
    g.fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(1, 0x334155, 1);
    g.strokeRoundedRect(x, y, w, h, 8);

    // Grid lines
    g.lineStyle(1, 0x1e293b, 0.7);
    for (let i = 1; i < 5; i++) {
      const gy = y + (h / 5) * i;
      g.lineBetween(x + 48, gy, x + w - 16, gy);
    }
    for (let i = 1; i < 6; i++) {
      const gx = x + 48 + ((w - 64) / 6) * i;
      g.lineBetween(gx, y + 16, gx, y + h - 26);
    }

    // Legend
    this.add.text(x + 56, y + 10, '— HORSEPOWER (HP)', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    });
    this.add.text(x + 225, y + 10, '— TORQUE (Nm)', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#f59e0b'
    });

    // Axis labels
    this.add.text(x + 48, y + h - 14, `${this.dynoData.idleRPM} RPM`, {
      fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', color: '#64748b'
    }).setOrigin(0, 0.5);
    this.add.text(x + w - 16, y + h - 14, `${this.dynoData.redline} RPM`, {
      fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', color: '#ef4444'
    }).setOrigin(1, 0.5);
  }

  animateDynoPull(x, y, w, h) {
    if (this.pullTimer) {
      this.pullTimer.remove();
      this.pullTimer = null;
    }

    const samples = this.dynoData.samples;
    if (!samples || samples.length < 2) return;

    const maxVal = Math.max(this.dynoData.peakHp, this.dynoData.peakTorque, 100) * 1.15;
    const plotX = x + 48;
    const plotY = y + 26;
    const plotW = w - 64;
    const plotH = h - 54;

    let progress = 1;
    this.pullTimer = this.time.addEvent({
      delay: 24,
      repeat: samples.length - 2,
      callback: () => {
        progress++;
        this.curveGraphics.clear();

        // Draw Torque curve (amber)
        this.curveGraphics.lineStyle(3, 0xf59e0b, 0.95);
        this.curveGraphics.beginPath();
        for (let i = 0; i < progress; i++) {
          const px = plotX + (i / (samples.length - 1)) * plotW;
          const py = plotY + plotH - (samples[i].torqueNm / maxVal) * plotH;
          if (i === 0) this.curveGraphics.moveTo(px, py);
          else this.curveGraphics.lineTo(px, py);
        }
        this.curveGraphics.strokePath();

        // Draw HP curve (cyan)
        this.curveGraphics.lineStyle(3, 0x38bdf8, 1);
        this.curveGraphics.beginPath();
        for (let i = 0; i < progress; i++) {
          const px = plotX + (i / (samples.length - 1)) * plotW;
          const py = plotY + plotH - (samples[i].powerHp / maxVal) * plotH;
          if (i === 0) this.curveGraphics.moveTo(px, py);
          else this.curveGraphics.lineTo(px, py);
        }
        this.curveGraphics.strokePath();
      }
    });
  }
}
