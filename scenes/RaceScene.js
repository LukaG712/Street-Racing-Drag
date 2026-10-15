// Phaser is available globally via CDN script
import * as save from '../save.js'; // optional, can be used later
import { getInstalledTurboForCar, getInstalledUpgradeForCar, getCurrentCarId, setCurrentCarId } from '../save.js';
import { CarPhysics } from '../physics.js';
import { buildCar } from '../carBuilder.js';

export default class RaceScene extends Phaser.Scene {
  constructor() {
    super({ key: 'RaceScene' });
  }

  preload() {
    // Load assets if any
    this.load.json('races', 'data/races.json');
  }

   create() {
    this.startDistance = 100;
    // Place finish line near the right edge, leaving a margin
    this.finishDistance = this.cameras.main.width - 100;
     // Car sprite
     this.car = this.add.rectangle(this.startDistance, 300, 32, 64, 0xff0000);
     // Visual finish line
     const finishY = this.cameras.main.height / 2;
     this.finishLine = this.add.line(this.finishDistance, finishY, 0, -50, 0, 50, 0xffffff).setLineWidth(4);
     // Update finish line Y on resize
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.handleResize, this));
    // Check engine health before starting race
    const parts = this.registry.get('parts');
    const ownedCars = save.getOwnedCarIds();
    const currentCar = save.getCurrentCarId();
    const selectedCar = ownedCars.includes(currentCar)
      ? currentCar
      : ownedCars[0] || parts.cars[0].id;
    this.carId = selectedCar;
    if (currentCar !== selectedCar) {
      setCurrentCarId(selectedCar);
    }
    const health = save.getEngineHealth(selectedCar);
    if (health <= 0) {
      this.add.text(200, 200, 'Engine needs repair before racing', { color: '#f00' });
      this.scene.start('GarageScene');
      this.scene.stop();
      return;
    }
    const carDefinition = parts.cars.find((car) => car.id === selectedCar);
    const isCompatible = (engine) => engine
      && (!engine.compatible_cars || engine.compatible_cars.includes(selectedCar));
    const selectedEngine = parts.engines.find((engine) =>
      engine.id === save.getInstalledEngineForCar(selectedCar) && isCompatible(engine))
      || parts.engines.find((engine) => engine.id === carDefinition.defaultEngine && isCompatible(engine))
      || parts.engines.find(isCompatible);
    if (!selectedEngine) {
      this.add.text(200, 200, 'No compatible engine is available', { color: '#f00' });
      this.scene.start('GarageScene');
      return;
    }
     // Build stats for the car
      // Gather installed upgrades for selected car
      const slots = ['intake', 'exhaust', 'ECU', 'tires', 'weight', 'finalDrive', 'nitrous'];
      const upgrades = [];
      for (const slot of slots) {
        const upgradeId = getInstalledUpgradeForCar(selectedCar, slot);
        if (upgradeId) {
          const up = parts.upgrades.find(u => u.id === upgradeId);
          if (up) upgrades.push(up);
        }
      }
      const stats = buildCar(
        parts,
        selectedCar,
        selectedEngine.id,
        upgrades,
        save.getCarTuning(selectedCar),
        health,
      );
      stats.turbo = parts.turbos.find(
        (turbo) => turbo.id === getInstalledTurboForCar(selectedCar),
      ) || null;
      // Create physics handler
      this.physicsScene = new CarPhysics(this, this.car, stats);
     // If turbo present, inform physics
      if (stats.turbo) {
        this.physicsScene.setTurbo(stats.turbo);
      }
      if (stats.nitrous) {
        this.physicsScene.setNitrous(stats.nitrous);
      }
     this.throttleKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
      this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.nitrousKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.N);
      this.nitrousActive = false;
      this.nitrousUsed = false;
     this.prevShiftDown = false;
     // New flags for staged start
     this.reactionTime = null;
     this.falseStart = false;
     this.retryButton = null;
     this.resultsContainer = null;
     this.countdownText = this.add.text(400, 300, '', { fontSize: '64px', color: '#fff' }).setOrigin(0.5);
     this.countdownText.setText('Amber 3');
     this.timerText = this.add.text(10, 10, '', { color: '#fff' });
     this.countdown = 3;
     this.countdownEvent = this.time.addEvent({
       delay: 1000,
       callback: this.updateCountdown,
       callbackScope: this,
       loop: true
     });
     this.raceStarted = false;
     // this.raceFinished = false; // already set above
     // this.raceStartTime = 0;   // already set above
    this.raceFinished = false;
    this.raceStartTime = null;
    // Load selected race mode from registry (set by MenuScene)
    const raceModes = this.cache.json.get('races');
    this.raceMode = this.registry.get('raceMode') || 'quartermile';
    this.raceConfig = raceModes[this.raceMode] || raceModes.quartermile;
    this.updateFinishDistance();
    // Timer control for speed-based modes
    this.startTimer = this.raceConfig.target_speed_kmh ? (this.raceMode !== 'roll') : true;
  }
  handleResize() {
    this.finishLine.setY(this.cameras.main.height / 2);
    this.updateFinishDistance();
  }

  updateFinishDistance() {
    const isDistanceRace = this.raceConfig && this.raceConfig.distance_km;
    if (isDistanceRace) {
      const pixelPerKm = this.cameras.main.width / 1.609;
      this.finishDistance = this.startDistance + this.raceConfig.distance_km * pixelPerKm;
    } else {
      this.finishDistance = Infinity;
    }
    this.finishLine.setVisible(Boolean(isDistanceRace));
    this.finishLine.setX(Number.isFinite(this.finishDistance)
      ? this.finishDistance
      : this.cameras.main.width - 100);
  }
   updateCountdown() {
     this.countdown--;
     if (this.countdown > 0) {
       this.countdownText.setText(`Amber ${this.countdown}`);
     } else {
       this.countdownText.setText('Go!');
       this.countdownEvent.remove();
      this.raceStarted = true;
      if (this.startTimer) {
        this.raceStartTime = performance.now();
      }
       this.countdownText.setAlpha(0); // hide after start
     }
   }

  update() {
    if (!this.raceStarted && !this.falseStart && !this.raceFinished && this.throttleKey.isDown) {
      this.falseStart = true;
      this.countdownEvent.remove();
      this.countdownText.setText('False start');
      if (!this.retryButton) {
        this.retryButton = this.add
          .text(400, 400, 'Retry', { fontSize: '28px', color: '#ffcc00' })
          .setOrigin(0.5)
          .setInteractive({ useHandCursor: true });
        this.retryButton.on('pointerdown', () => this.restartRace());
      }
      return;
    }

    if (!this.raceStarted || this.raceFinished) return;

    const now = performance.now();
    const pixelPerKm = this.cameras.main.width / 1.609;
    const speedKmh = this.physicsScene.speed * 3600 / pixelPerKm;
    if (!this.startTimer && this.raceConfig.target_speed_kmh) {
      const startSpeedKmh = this.raceConfig.start_speed_kmh || 0;
      if (speedKmh >= startSpeedKmh) {
        this.startTimer = true;
        this.raceStartTime = now;
      }
    }
    if (this.startTimer && this.reactionTime === null && this.throttleKey.isDown) {
      this.reactionTime = now - this.raceStartTime;
    }

    this.physicsScene.setThrottle(this.throttleKey.isDown ? 1 : 0);
    if (this.shiftKey.isDown && !this.prevShiftDown) {
      this.physicsScene.shiftUp();
    }
    if (this.nitrousKey.isDown && !this.nitrousActive) {
      this.physicsScene.activateNitrous();
      if (this.physicsScene.nitrous) this.nitrousUsed = true;
      this.nitrousActive = true;
    }
    if (!this.nitrousKey.isDown) {
      this.nitrousActive = false;
    }
    this.prevShiftDown = this.shiftKey.isDown;
    this.physicsScene.update(this.game.loop.delta);

    if (this.raceStartTime !== null) {
      const elapsed = (performance.now() - this.raceStartTime) / 1000;
      this.timerText.setText(`Time: ${elapsed.toFixed(2)}s`);
    }

    const distanceReached = this.raceConfig.distance_km
      && this.car.x >= this.finishDistance;
    const targetSpeedReached = this.raceConfig.target_speed_kmh
      && this.physicsScene.speed * 3600 / pixelPerKm >= this.raceConfig.target_speed_kmh;
    if (!distanceReached && !targetSpeedReached) return;

    this.raceFinished = true;
    const totalTime = (performance.now() - this.raceStartTime) / 1000;
    this.timerText.setText(`Finish! ${totalTime.toFixed(2)}s`);
    this.physicsScene.setThrottle(0);

    const reward = Math.max(0, Math.floor(20000 / totalTime));
    save.setMoney(save.getMoney() + reward);

    let health = save.getEngineHealth(this.carId);
    if (this.nitrousUsed) {
      health -= 5;
    }
    if (this.physicsScene.turbo && this.physicsScene.turboMultiplier > 1) {
      health -= 3;
    }
    health = Math.max(0, Math.floor(health));
    save.setEngineHealth(this.carId, health);
    if (health === 0) {
      this.add.text(200, 220, 'Engine damaged, repair required', { color: '#f00' });
    }

    const garage = this.scene.get('GarageScene');
    if (garage && typeof garage.updateMoneyDisplay === 'function') {
      garage.updateMoneyDisplay();
    }
    this.showResultsPanel(totalTime, this.physicsScene.topSpeed, this.reactionTime, reward);
  }

   restartRace() {
     this.raceStarted = false;
     this.falseStart = false;
     this.reactionTime = null;
     this.raceFinished = false;
    this.raceStartTime = null;
     this.countdown = 3;
     this.countdownText.setText('Amber 3');
     this.countdownText.setAlpha(1);
     this.countdownEvent = this.time.addEvent({
       delay: 1000,
       callback: this.updateCountdown,
       callbackScope: this,
       loop: true
     });
     if (this.retryButton) {
       this.retryButton.destroy();
       this.retryButton = null;
     }
     if (this.resultsContainer) {
       this.resultsContainer.destroy();
       this.resultsContainer = null;
     }
    // Reset car position, velocity and physics state
    this.car.x = this.startDistance;
    // Reset physics state for a clean restart
    if (this.physicsScene) this.physicsScene.reset();
    this.nitrousActive = false;
    this.nitrousUsed = false;
    this.startTimer = this.raceConfig.target_speed_kmh ? (this.raceMode !== 'roll') : true;
   }

   showResultsPanel(totalTime, topSpeed, reactionTime, reward) {
     if (this.resultsContainer) this.resultsContainer.destroy();
     this.resultsContainer = this.add.container(0, 0);
     const bg = this.add.rectangle(400, 300, 600, 400, 0x000000, 0.8);
     this.resultsContainer.add(bg);
     const texts = [
      `${this.raceConfig.name} Result`,
       `Race Time: ${totalTime.toFixed(2)} s`,
       `Top Speed: ${topSpeed.toFixed(2)} units/s`,
       `Reaction Time: ${reactionTime !== null ? reactionTime.toFixed(2) : 'N/A'} ms`,
       `Payout: $${reward}`
     ];
     texts.forEach((t, i) => {
       const txt = this.add.text(400, 200 + i * 40, t, { fontSize: '28px', color: '#fff' }).setOrigin(0.5);
       this.resultsContainer.add(txt);
     });
     // Retry button
     const retryBtn = this.add.text(300, 450, 'Retry', { fontSize: '28px', color: '#ffcc00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
     retryBtn.on('pointerdown', () => this.restartRace());
     this.resultsContainer.add(retryBtn);
     // Garage button
     const garageBtn = this.add.text(500, 450, 'Garage', { fontSize: '28px', color: '#ffcc00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
     garageBtn.on('pointerdown', () => {
       this.scene.start('GarageScene');
       this.scene.stop();
     });
     this.resultsContainer.add(garageBtn);
   }
}