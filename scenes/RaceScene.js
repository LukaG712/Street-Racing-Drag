// Phaser is available globally via CDN script
import * as save from '../save.js'; // optional, can be used later
import { getInstalledTurboForCar, getInstalledUpgradeForCar, getCurrentCarId, setCurrentCarId } from '../save.js';
import { CarPhysics } from '../physics.js';
import { buildCar } from '../carBuilder.js';
import { EngineAudio } from '../engineAudio.js';
import { RaceTrack } from '../raceTrack.js';
import { RaceHUD } from '../raceHud.js';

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
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      if (this.engineAudio) this.engineAudio.stop();
      if (this.raceTrack) this.raceTrack.destroy();
      if (this.raceHud) this.raceHud.destroy();
    });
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
      const slots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
        'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
        'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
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
      this.engineAudio = new EngineAudio(this.sound.context);
      this.engineAudio.setEngineConfig(selectedEngine);
      this.engineAudio.start();
      this.raceTrack = new RaceTrack(this);
      this.raceTrack.create(this.startDistance, this.finishDistance, this.car);
      this.raceHud = new RaceHUD(this);
      this.raceHud.create();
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
    this.updateFinishDistance();
    if (this.raceTrack) this.raceTrack.drawFinishLine(this.finishDistance);
  }

  updateFinishDistance() {
    const isDistanceRace = this.raceConfig && this.raceConfig.distance_km;
    if (isDistanceRace) {
      const pixelPerKm = this.cameras.main.width / 1.609;
      this.finishDistance = this.startDistance + this.raceConfig.distance_km * pixelPerKm;
    } else {
      this.finishDistance = Infinity;
    }
    this.finishLine.setVisible(false);
    if (this.raceTrack) this.raceTrack.drawFinishLine(this.finishDistance);
  }
   updateCountdown() {
     this.countdown--;
     if (this.countdown > 0) {
       this.countdownText.setText(`Amber ${this.countdown}`);
       if (this.raceTrack) this.raceTrack.setCountdown(this.countdown);
     } else {
       this.countdownText.setText('Go!');
       this.countdownEvent.remove();
       this.raceStarted = true;
       if (this.raceTrack) this.raceTrack.setGreen();
       if (this.startTimer) {
         this.raceStartTime = performance.now();
       }
       this.countdownText.setAlpha(0); // hide after start
       // Reset physics with launch tuning at race start
       if (this.physicsScene) {
         this.physicsScene.reset();
         this.physicsScene.setThrottle(0);
       }
     }
   }

  update() {
    if (!this.raceStarted && !this.falseStart && !this.raceFinished && this.throttleKey.isDown) {
      this.falseStart = true;
      if (this.engineAudio) this.engineAudio.stop();
      if (this.raceTrack) this.raceTrack.setFalseStart();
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

    if (!this.raceStarted || this.raceFinished) {
      if (this.engineAudio && !this.raceFinished && !this.falseStart) {
        this.engineAudio.update(0, 0, 1.0, this.game.loop.delta);
      }
      return;
    }

    const now = performance.now();
    const pixelPerKm = this.cameras.main.width / 1.609;
    const speedKmh = this.physicsScene.speed * 3600 / pixelPerKm;
    if (!this.startTimer && this.raceConfig.target_speed_kmh) {
      const startSpeedKmh = this.raceConfig.start_speed_kmh || 0;
      if (speedKmh >= startSpeedKmh) {
        this.startTimer = true;
        this.raceStartTime = now;
        this.engineTemp = 180;
      }
    }
    if (this.startTimer && this.reactionTime === null && this.throttleKey.isDown) {
      this.reactionTime = now - this.raceStartTime;
    }

    this.physicsScene.setThrottle(this.throttleKey.isDown ? 1 : 0);
    if (this.shiftKey.isDown && !this.prevShiftDown) {
      this.physicsScene.shiftUp();
      if (this.engineAudio) this.engineAudio.shiftUp();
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
    if (this.engineAudio) {
      this.engineAudio.update(
        this.physicsScene.rpm,
        this.physicsScene.throttle,
        this.physicsScene.turboMultiplier,
        this.game.loop.delta
      );
    }
    if (this.raceTrack) {
      const isRevLimiter = this.physicsScene.rpm >= this.physicsScene.redline * 0.985;
      this.raceTrack.update(this.car.x, this.physicsScene.throttle, this.nitrousActive, isRevLimiter);
    }

    // Engine temperature simulation
    this.engineTemp = this.engineTemp ?? 180;
    const load = this.physicsScene.throttle * this.physicsScene.turboMultiplier;
    const tempChange = load * 0.5 - (200 - this.engineTemp) * 0.02; // heat up under load, cool down when idle
    this.engineTemp = Math.max(160, Math.min(300, this.engineTemp + tempChange * (this.game.loop.delta / 1000)));

    // Wheelspin detection (low speed, high throttle, low traction)
    const wheelspin = this.physicsScene.throttle > 0.5
      && this.physicsScene.speed < 50
      && Math.random() < (1 - this.physicsScene.traction) * 0.3;

    const elapsed = this.raceStartTime !== null ? (performance.now() - this.raceStartTime) / 1000 : null;
    if (this.raceHud) {
      this.raceHud.update({
        rpm: this.physicsScene.rpm,
        redline: this.physicsScene.redline,
        speedKmh,
        gearIndex: this.physicsScene.gearIndex,
        turboMultiplier: this.physicsScene.turboMultiplier,
        nitrousActive: this.nitrousActive,
        elapsedTime: elapsed,
        engineTemp: Math.round(this.engineTemp),
        wheelspin
      });
    }

    const distanceReached = this.raceConfig.distance_km
      && this.car.x >= this.finishDistance;
    const targetSpeedReached = this.raceConfig.target_speed_kmh
      && this.physicsScene.speed * 3600 / pixelPerKm >= this.raceConfig.target_speed_kmh;
    if (!distanceReached && !targetSpeedReached) return;

    this.raceFinished = true;
    if (this.engineAudio) this.engineAudio.stop();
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
    this.engineTemp = 180;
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
    if (this.engineAudio) {
      this.engineAudio.stop();
      this.engineAudio.start();
    }
    if (this.raceTrack) {
      this.raceTrack.setCountdown(3);
      this.raceTrack.drawFinishLine(this.finishDistance);
    }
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
       if (this.engineAudio) this.engineAudio.stop();
       this.scene.start('GarageScene');
       this.scene.stop();
     });
     this.resultsContainer.add(garageBtn);
   }
}