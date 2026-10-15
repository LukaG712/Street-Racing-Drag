// Phaser is available globally via CDN script
import * as save from '../save.js'; // optional, can be used later
import { getInstalledTurboForCar, getInstalledUpgradeForCar, getCurrentCarId } from '../save.js';
import { CarPhysics } from '../physics.js';
import { buildCar } from '../carBuilder.js';

export default class RaceScene extends Phaser.Scene {
  constructor() {
    super({ key: 'RaceScene' });
  }

  preload() {
    // Load assets if any
  }

   create() {
    this.startDistance = 0;
    // Place finish line near the right edge, leaving a margin
    this.finishDistance = this.cameras.main.width - 100;
     // Car sprite
     this.car = this.add.rectangle(100, 300, 32, 64, 0xff0000);
     // Visual finish line
     const finishY = this.cameras.main.height / 2;
     this.finishLine = this.add.line(this.finishDistance, finishY, 0, -50, 0, 50, 0xffffff).setLineWidth(4);
     // Update finish line Y on resize
      this.scale.on('resize', () => {
        const newY = this.cameras.main.height / 2;
        this.finishLine.setY(newY);
        // Reposition finish line horizontally when canvas width changes
        this.finishDistance = this.cameras.main.width - 100;
        this.finishLine.setX(this.finishDistance);
      });
    this.physics.add.existing(this.car);
    this.car.body.setCollideWorldBounds(false);
    // Check engine health before starting race
    const parts = this.registry.get('parts');
    const ownedCars = save.getOwnedCarIds();
    const currentCar = save.getCurrentCarId();
    const selectedCar = currentCar || ownedCars[0] || parts.cars[0].id;
    const health = save.getEngineHealth(selectedCar);
    if (health <= 0) {
      this.add.text(200, 200, 'Engine needs repair before racing', { color: '#f00' });
      this.scene.start('GarageScene');
      this.scene.stop();
      return;
    }
    const selectedEngine = save.getInstalledEngineForCar(selectedCar) || parts.engines[0].id;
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
      const stats = buildCar(parts, selectedCar, selectedEngine, upgrades);
      // Add nitrous stats if installed
      const nitrousUp = upgrades.find(u => u.slot === 'nitrous');
      if (nitrousUp) {
        stats.nitrous = {
          powerMultiplier: nitrousUp.modifiers.powerMultiplier,
          duration: nitrousUp.modifiers.duration || 3,
        };
      }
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
    this.raceStartTime = 0;
  }
   updateCountdown() {
     this.countdown--;
     if (this.countdown > 0) {
       this.countdownText.setText(`Amber ${this.countdown}`);
     } else {
       this.countdownText.setText('Go!');
       this.countdownEvent.remove();
       this.raceStarted = true;
       this.raceStartTime = performance.now();
       this.countdownText.setAlpha(0); // hide after start
     }
   }

   update() {
     // Handle false start detection before race starts
     if (!this.raceStarted && !this.falseStart && !this.raceFinished) {
       if (this.throttleKey.isDown) {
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
     }

     if (!this.raceStarted || this.raceFinished) return;

     // Capture reaction time on first throttle after start
     if (this.reactionTime === null && this.throttleKey.isDown) {
       this.reactionTime = performance.now() - this.raceStartTime;
     }

     const throttle = this.throttleKey.isDown ? 1 : 0;
     this.physicsScene.setThrottle(throttle);
      if (this.shiftKey.isDown && !this.prevShiftDown) {
        this.physicsScene.shiftUp();
      }
      // Nitrous activation
      if (this.nitrousKey.isDown && !this.nitrousActive) {
        this.physicsScene.activateNitrous();
        this.nitrousActive = true;
      }
      if (!this.nitrousKey.isDown) {
        this.nitrousActive = false;
      }
     this.prevShiftDown = this.shiftKey.isDown;
     this.physicsScene.update(this.game.loop.delta);
     // Timer display
     const elapsed = (performance.now() - this.raceStartTime) / 1000;
     this.timerText.setText(`Time: ${elapsed.toFixed(2)}s`);
     // Finish detection
     if (!this.raceFinished && this.car.x >= this.finishDistance) {
       this.raceFinished = true;
       const totalTime = (performance.now() - this.raceStartTime) / 1000;
       this.timerText.setText(`Finish! ${totalTime.toFixed(2)}s`);
       // stop car movement
       this.car.body.setVelocity(0, 0);
        // Award money based on time (inverse relationship)
        const reward = Math.max(0, Math.floor(20000 / totalTime));
        const current = save.getMoney();
        save.setMoney(current + reward);
        // Reduce engine health based on nitrous usage and turbo activity
        const carId = getCurrentCarId();
        let health = save.getEngineHealth(carId);
        // Nitro usage
        if (this.physicsScene.nitrousActive) {
          health -= 5; // 5% per race
        }
        // Turbo boost
        if (this.physicsScene.turbo && this.physicsScene.turboMultiplier > 1) {
          health -= 3; // 3% per race
        }
        health = Math.max(0, Math.floor(health));
        save.setEngineHealth(carId, health);
        if (health === 0) {
          this.add.text(200, 220, 'Engine damaged, repair required', { color: '#f00' });
        }
       // Notify GarageScene to update UI if active
       const garage = this.scene.get('GarageScene');
       if (garage && typeof garage.updateMoneyDisplay === 'function') {
         garage.updateMoneyDisplay();
       }
       // Show results panel
       this.showResultsPanel(totalTime, this.physicsScene.topSpeed, this.reactionTime, reward);
     }
   }

   restartRace() {
     this.raceStarted = false;
     this.falseStart = false;
     this.reactionTime = null;
     this.raceFinished = false;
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
    this.car.body.setVelocity(0, 0);
    // Reset physics state for a clean restart
    if (this.physicsScene) {
      this.physicsScene.setThrottle(0);
      this.physicsScene.rpm = 0;
      this.physicsScene.gearIndex = 0;
      this.physicsScene.topSpeed = 0;
    }
   }

   showResultsPanel(totalTime, topSpeed, reactionTime, reward) {
     if (this.resultsContainer) this.resultsContainer.destroy();
     this.resultsContainer = this.add.container(0, 0);
     const bg = this.add.rectangle(400, 300, 600, 400, 0x000000, 0.8);
     this.resultsContainer.add(bg);
     const texts = [
       `Race Time: ${totalTime.toFixed(2)} s`,
       `Top Speed: ${topSpeed.toFixed(2)} units/s`,
       `Reaction Time: ${reactionTime ? reactionTime.toFixed(2) : 'N/A'} ms`,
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