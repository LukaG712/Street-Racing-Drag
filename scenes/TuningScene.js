// Tuning scene for a specific car. Allows adjustment of final drive, gear ratios,
// tire pressure and displays a dyno graph of power and torque.
//
// The tuning settings are persisted per car via save.js and applied when the
// car is built in carBuilder.js.

import * as save from '../save.js';
import { buildCar } from '../carBuilder.js';

export default class TuningScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TuningScene' });
  }

  init(data) {
    this.carId = data.carId;
  }

  create() {
    this.parts = this.registry.get('parts');
    this.car = this.parts.cars.find(c => c.id === this.carId);
    if (!this.car) {
      this.add.text(10, 10, 'Car not found', { color: '#f00' });
      return;
    }
    const installedEngineId = save.getInstalledEngineForCar(this.carId);
    const isCompatible = (engine) => engine
      && (!engine.compatible_cars || engine.compatible_cars.includes(this.carId));
    this.engine = this.parts.engines.find((engine) =>
      engine.id === installedEngineId && isCompatible(engine))
      || this.parts.engines.find((engine) =>
        engine.id === this.car.defaultEngine && isCompatible(engine))
      || this.parts.engines.find(isCompatible);
    if (!this.engine) {
      this.add.text(10, 10, 'No compatible engine found', { color: '#f00' });
      return;
    }
    this.turbo = this.parts.turbos.find(t => t.id === save.getInstalledTurboForCar(this.carId));
    this.upgrades = this.parts.upgrades;

    // Load current tuning
    this.tuning = save.getCarTuning(this.carId) || {
      finalDriveMultiplier: 1.0,
      gearRatiosOverrides: null,
      tirePressure: 30,
    };
    if (!Array.isArray(this.tuning.gearRatiosOverrides)
      || this.tuning.gearRatiosOverrides.length !== 5) {
      this.tuning.gearRatiosOverrides = (
        this.car.gearRatios
        || this.engine.gearRatios
        || [3.5, 2.1, 1.4, 1.0, 0.8]
      ).slice();
    }

    // UI layout constants
    const margin = 20;
    const labelX = 50;
    const valueX = 200;
    const buttonX = 300;
    let y = 20;

    // Final drive
    this.add.text(labelX, y, 'Final Drive:').setOrigin(0, 0.5);
    this.finalDriveText = this.add.text(valueX, y, this.tuning.finalDriveMultiplier.toFixed(2)).setOrigin(0, 0.5);
    this.add.text(buttonX, y, '-').setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.changeFinalDrive(-0.05));
    this.add.text(buttonX + 20, y, '+').setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.changeFinalDrive(0.05));
    y += 30;

    // Gear ratios
    this.gearTexts = [];
    this.gearButtons = [];
    this.add.text(labelX, y, 'Gear Ratios:').setOrigin(0, 0.5);
    y += 20;
    for (let i = 0; i < 5; i++) {
      const columnX = 20 + i * 110;
      this.add.text(columnX, y, `G${i + 1}`);
      const valText = this.add.text(columnX + 30, y, this.tuning.gearRatiosOverrides[i].toFixed(2));
      const btnMinus = this.add.text(columnX + 70, y, '-').setInteractive({ useHandCursor: true }).on('pointerdown', () => this.changeGearRatio(i, -0.05));
      const btnPlus = this.add.text(columnX + 90, y, '+').setInteractive({ useHandCursor: true }).on('pointerdown', () => this.changeGearRatio(i, 0.05));
      this.gearTexts[i] = valText;
      this.gearButtons.push({ minus: btnMinus, plus: btnPlus });
      y += 25;
    }

    // Tire pressure
    y += 10;
    this.add.text(labelX, y, 'Tire Pressure (psi):').setOrigin(0, 0.5);
    this.tireText = this.add.text(valueX, y, this.tuning.tirePressure).setOrigin(0, 0.5);
    this.add.text(buttonX, y, '-').setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.changeTirePressure(-1));
    this.add.text(buttonX + 20, y, '+').setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.changeTirePressure(1));
    y += 40;

    // Dyno graph area
    this.graph = this.add.graphics();
    this.graph.setPosition(margin, y);
    this.graph.setSize(600, 300);
    this.add.text(margin + 570, y + 315, 'RPM');
    this.add.text(margin, y + 10, 'Power (kW)');
    this.add.text(margin, y + 25, 'Torque (Nm)');
    this.updateDynoGraph();

    // Back button
    const backBtn = this.add.text(10, 10, 'Back', { color: '#0f0', backgroundColor: '#222', padding: { x: 5, y: 2 } })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.start('GarageScene'));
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
    this.tireText.setText(newVal.toString());
    this.saveAndRefresh();
  }

  saveAndRefresh() {
    save.setCarTuning(this.carId, this.tuning);
    this.updateDynoGraph();
  }

  updateDynoGraph() {
    this.graph.clear();
    const width = 600;
    const height = 300;
    const peak = this.engine.peakRPM;
    // Axes
    this.graph.lineStyle(1, 0xffffff);
    this.graph.strokeRect(0, 0, width, height);
    // Scale factors
    const powerScale = height / this.engine.power;
    const torqueScale = height / this.engine.torque;
    // Plot power
    this.graph.lineStyle(2, 0x00ff00);
    this.graph.beginPath();
    this.graph.moveTo(0, height - this.engine.power * powerScale);
    this.graph.lineTo(width, height - this.engine.power * powerScale);
    this.graph.strokePath();
    // Plot torque
    this.graph.lineStyle(2, 0xff0000);
    this.graph.beginPath();
    this.graph.moveTo(0, height - this.engine.torque * torqueScale);
    this.graph.lineTo(width, height - this.engine.torque * torqueScale);
    this.graph.strokePath();
  }
}
