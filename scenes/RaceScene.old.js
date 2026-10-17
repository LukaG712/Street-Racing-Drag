// Phaser is available globally via CDN script
import * as save from '../save.js';
import {
  getInstalledTurboForCar, getInstalledUpgradeForCar,
  getCurrentCarId, setCurrentCarId,
  addReputation, getReputation, addCareerRace, getCareerProgress,
  setPersonalBest, getPersonalBest, degradePartsWear, getPartsWear
} from '../save.js';
import { CarPhysics } from '../physics.js';
import { buildCar } from '../carBuilder.js';
import { EngineAudio } from '../engineAudio.js';
import { RaceTrack } from '../raceTrack.js';
import { RaceHUD } from '../raceHud.js';
import TournamentScene from './TournamentScene.js';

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
     // Apply parts wear multiplier (average wear across all installed parts)
     const allSlots = ['intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
       'fuelSystem', 'engineManagement', 'flywheel', 'transmission', 'tires',
       'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'];
     let totalWear = 100;
     let wearCount = 0;
     allSlots.forEach((slot) => {
       const w = getPartsWear(selectedCar, slot);
       if (w !== undefined && w !== 100) {
         totalWear += w;
         wearCount++;
       }
     });
     totalWear += health;
     wearCount++;
     const avgWear = totalWear / Math.max(1, wearCount);
     this.physicsScene.setWearMultiplier(avgWear / 100);
      this.engineAudio = new EngineAudio(this.sound.context);
      this.engineAudio.setEngineConfig(selectedEngine);
      this.engineAudio.start();
      this.raceTrack = new RaceTrack(this);
      this.raceTrack.create(this.startDistance, this.finishDistance, this.car);
      this.raceHud = new RaceHUD(this);
      this.raceHud.create();

      // Position indicator (1st/2nd place)
      const { width } = this.cameras.main;
      this.positionText = this.add.text(width / 2 + 160, 35, '1st', {
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#facc15'
      }).setOrigin(0.5);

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
    // AI Opponent simulation
    if (!this.aiPhysics && this.raceStarted && !this.raceFinished) {
      // Create AI opponent with slightly randomized stats based on player's car
      const aiStats = {
        power: this.physicsScene.power * (0.85 + Math.random() * 0.3), // 85-115% of player power
        torque: this.physicsScene.torque * (0.85 + Math.random() * 0.3),
        weight: this.physicsScene.weight * (0.9 + Math.random() * 0.2),
        redline: this.physicsScene.redline,
        gearRatios: this.physicsScene.gearRatios.slice(),
        traction: this.physicsScene.traction * (0.9 + Math.random() * 0.2),
        launchRPM: this.physicsScene.launchRPM || 0,
        launchBoost: this.physicsScene.launchBoost || 1.0,
      };
      this.aiCar = this.add.rectangle(this.startDistance, 300, 32, 64, 0xff0000).setVisible(false);
      this.aiPhysics = new CarPhysics(this, this.aiCar, aiStats);
      this.aiPhysics.reset();
      this.aiNitrousActive = false;
      this.aiShiftTimer = 0;
    }

    let aiX = this.startDistance;
    let aiThrottle = 0;
    let aiNitrous = false;
    let aiRevLimiter = false;

    if (this.aiPhysics && this.raceStarted && !this.raceFinished) {
      // AI throttle control - always near full throttle
      aiThrottle = 0.9 + Math.random() * 0.1;
      this.aiPhysics.setThrottle(aiThrottle);

      // AI shift logic - shift at 85-95% of redline
      this.aiShiftTimer += this.game.loop.delta;
      if (this.aiPhysics.rpm >= this.aiPhysics.redline * (0.85 + Math.random() * 0.1) && this.aiShiftTimer > 200) {
        this.aiPhysics.shiftUp();
        this.aiShiftTimer = 0;
        // Screen shake on AI shift
        if (this.raceTrack) this.raceTrack.shakeScreen(2, 100);
      }

      // AI nitrous usage at random point
      if (this.aiPhysics.nitrous && !this.aiNitrousActive && Math.random() < 0.005 && this.aiPhysics.gearIndex >= 1) {
        this.aiPhysics.activateNitrous();
        this.aiNitrousActive = true;
      }

      aiNitrous = this.aiNitrousActive;
      aiRevLimiter = this.aiPhysics.rpm >= this.aiPhysics.redline * 0.985;
      this.aiPhysics.update(this.game.loop.delta);
      aiX = this.aiCar.x;
    }

    // Screen shake on player shift
    if (this.shiftKey.isDown && !this.prevShiftDown && this.raceTrack) {
      this.raceTrack.shakeScreen(3, 150);
    }

    if (this.raceTrack) {
      const isRevLimiter = this.physicsScene.rpm >= this.physicsScene.redline * 0.985;
      const speedRatio = this.physicsScene.speed / Math.max(1, this.physicsScene.topSpeed);
      this.raceTrack.update(
        this.car.x, this.physicsScene.throttle, this.nitrousActive, isRevLimiter,
        aiX, aiThrottle, aiNitrous, aiRevLimiter,
        Math.min(1, speedRatio)
      );
    }

    // Update position indicator
    if (this.positionText && this.aiPhysics && this.raceStarted && !this.raceFinished) {
      const playerDist = this.car.x - this.startDistance;
      const aiDist = this.aiCar.x - this.startDistance;
      if (playerDist >= aiDist) {
        this.positionText.setText('1st');
        this.positionText.setColor('#facc15');
      } else {
        this.positionText.setText('2nd');
        this.positionText.setColor('#ef4444');
      }
    }

    // Split timing: 60ft (18.288m), 330ft (100.584m), 1/8 mile (201.168m)
    const raceStartX = this.startDistance;
    const splitMarkers = [
      { label: '60ft', distanceMeters: 18.288 },
      { label: '330ft', distanceMeters: 100.584 },
      { label: '1/8mi', distanceMeters: 201.168 },
    ];
    const elapsed = this.raceStartTime !== null ? (performance.now() - this.raceStartTime) / 1000 : null;
    if (elapsed !== null) {
      const raceDistMeters = (this.car.x - raceStartX) / (this.cameras.main.width / 1.609) * 1000;
      splitMarkers.forEach((m) => {
        if (raceDistMeters >= m.distanceMeters) {
          this.physicsScene.recordSplit(m.label, m.distanceMeters, elapsed);
        }
      });
    }

    // Engine temperature simulation (from physics, but also track here for HUD)
    this.engineTemp = this.physicsScene.engineTemp;
    const oilTemp = this.physicsScene.oilTemp;
    const transTemp = this.physicsScene.transTemp;

    // Wheelspin detection
    const wheelspin = this.physicsScene.throttle > 0.5
      && this.physicsScene.speed < 50
      && Math.random() < (1 - this.physicsScene.traction) * 0.3;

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
        oilTemp: Math.round(oilTemp),
        transTemp: Math.round(transTemp),
        wheelspin,
        split60ft: this.physicsScene.getSplitTime('60ft')?.time ?? null,
        split330ft: this.physicsScene.getSplitTime('330ft')?.time ?? null,
        split18mi: this.physicsScene.getSplitTime('1/8mi')?.time ?? null,
      });
    }

    const distanceReached = this.raceConfig.distance_km
      && this.car.x >= this.finishDistance;
    const targetSpeedReached = this.raceConfig.target_speed_kmh
      && this.physicsScene.speed * 3600 / pixelPerKm >= this.raceConfig.target_speed_kmh;
    if (!distanceReached && !targetSpeedReached) return;

    this.raceFinished = true;
    if (this.engineAudio) this.engineAudio.stop();
    const totalTime = this.raceStartTime !== null ? (performance.now() - this.raceStartTime) / 1000 : 0;
    this.timerText.setText(`Finish! ${totalTime.toFixed(2)}s`);
    this.physicsScene.setThrottle(0);

    // Calculate AI finish time for comparison
    let aiFinishTime = null;
    if (this.aiPhysics) {
      // AI finish time is the current elapsed time (AI races alongside player)
      aiFinishTime = totalTime;
      // Check if AI finished before player
      const aiDistance = this.aiCar.x - this.startDistance;
      const playerDistance = this.car.x - this.startDistance;
      this.aiWon = aiDistance >= playerDistance;
    }

    // Parts wear degradation from racing
    const wearSlots = ['engineInternal', 'forcedInduction', 'transmission', 'tires', 'brakes'];
    wearSlots.forEach((slot) => {
      degradePartsWear(this.carId, slot, 5); // 5% wear per race
    });

    // Calculate reward
    const baseReward = Math.max(0, Math.floor(20000 / totalTime));
    let reward = baseReward;
    let repReward = 0;

    // Career mode integration
    const raceModes = this.cache.json.get('races');
    const careerData = raceModes.career;
    const isCareerRace = careerData && careerData.series.some((s) => s.race === this.raceMode);
    const careerProgress = getCareerProgress();
    const currentRep = getReputation();

    if (isCareerRace && !careerProgress.includes(this.raceMode)) {
      // Find the career event for this race type
      const careerEvent = careerData.series.find((s) => s.race === this.raceMode && s.requiredRep <= currentRep);
      if (careerEvent) {
        addCareerRace(this.raceMode);
        reward += careerEvent.reward;
        repReward += careerEvent.repReward;
        addReputation(careerEvent.repReward);
      }
    } else {
      // Regular race rep gain
      repReward = Math.floor(totalTime < 12 ? 25 : 10);
      addReputation(repReward);
    }

    // Personal best tracking
    const isNewBest = setPersonalBest(this.raceMode, totalTime);

    // Tournament mode integration
    const tournamentRound = this.registry.get('tournamentRound');
    if (tournamentRound !== undefined && tournamentRound !== null) {
      const tournamentReward = this.registry.get('tournamentReward') || 0;
      const tournamentRepReward = this.registry.get('tournamentRepReward') || 0;
      // Player wins if they finished the race (completed = true)
      TournamentScene.recordTournamentResult(true, tournamentReward, tournamentRepReward);
      this.registry.set('tournamentRound', undefined);
    }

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
    this.showResultsPanel(totalTime, this.physicsScene.topSpeed, this.reactionTime, reward, repReward, isNewBest, this.physicsScene.splitTimes);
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
    // Reset AI opponent
    if (this.aiPhysics) {
      this.aiPhysics.reset();
      if (this.aiCar) this.aiCar.x = this.startDistance;
    }
    this.aiNitrousActive = false;
    this.aiShiftTimer = 0;
    this.aiWon = false;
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

   showResultsPanel(totalTime, topSpeed, reactionTime, reward, repReward, isNewBest, splitTimes) {
     if (this.resultsContainer) this.resultsContainer.destroy();
     this.resultsContainer = this.add.container(0, 0);
     const bg = this.add.rectangle(400, 300, 600, 460, 0x000000, 0.85);
     this.resultsContainer.add(bg);

     // Get personal best for this race mode
     const personalBest = getPersonalBest(this.raceMode);

     const texts = [
       { text: `${this.raceConfig.name} Result`, color: '#facc15', size: '26px' },
       { text: '', color: '#fff', size: '24px' }, // spacer
       { text: `Race Time: ${totalTime.toFixed(2)} s`, color: '#fff', size: '24px' },
       { text: `60ft: ${splitTimes && splitTimes['60ft']?.time ? splitTimes['60ft'].time.toFixed(3) : '---'} s`, color: '#38bdf8', size: '20px' },
       { text: `330ft: ${splitTimes && splitTimes['330ft']?.time ? splitTimes['330ft'].time.toFixed(3) : '---'} s`, color: '#38bdf8', size: '20px' },
       { text: `1/8mi: ${splitTimes && splitTimes['1/8mi']?.time ? splitTimes['1/8mi'].time.toFixed(3) : '---'} s`, color: '#38bdf8', size: '20px' },
       { text: `Top Speed: ${topSpeed.toFixed(2)} units/s`, color: '#e2e8f0', size: '20px' },
       { text: `Reaction Time: ${reactionTime !== null ? (reactionTime/1000).toFixed(3) : 'N/A'} s`, color: '#e2e8f0', size: '20px' },
       { text: '', color: '#fff', size: '24px' }, // spacer
       { text: `Payout: $${reward}`, color: '#22c55e', size: '22px' },
       { text: `Rep: +${repReward}`, color: '#facc15', size: '22px' },
     ];

     // Add win/loss indicator
     if (this.aiPhysics) {
       const won = !this.aiWon;
       texts.push({ text: won ? '🏆 YOU WON!' : '💀 AI WON', color: won ? '#22c55e' : '#ef4444', size: '26px' });
     }

     // Add personal best info
     if (isNewBest) {
       texts.push({ text: '⭐ PERSONAL BEST!', color: '#facc15', size: '24px' });
     } else if (personalBest !== null) {
       texts.push({ text: `Best: ${personalBest.toFixed(3)}s`, color: '#94a3b8', size: '18px' });
     }

     let yPos = 160;
     texts.forEach((item) => {
       const txt = this.add.text(400, yPos, item.text, {
         fontSize: item.size,
         fontStyle: item.text.includes('WON') || item.text.includes('BEST') ? 'bold' : 'normal',
         color: item.color
       }).setOrigin(0.5);
       this.resultsContainer.add(txt);
       yPos += item.text === '' ? 10 : 30;
     });

     // Retry button with styled background
     const retryBg = this.add.graphics();
     retryBg.fillStyle(0x0284c7, 0.9);
     retryBg.fillRoundedRect(240, yPos + 10, 130, 40, 8);
     this.resultsContainer.add(retryBg);
     const retryBtn = this.add.text(305, yPos + 30, 'Retry', { fontSize: '20px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
     retryBtn.on('pointerdown', () => this.restartRace());
     retryBtn.on('pointerover', () => retryBg.setAlpha(0.8));
     retryBtn.on('pointerout', () => retryBg.setAlpha(1));
     this.resultsContainer.add(retryBtn);

     // Garage button with styled background
     const garageBg = this.add.graphics();
     garageBg.fillStyle(0x0f172a, 0.9);
     garageBg.fillRoundedRect(385, yPos + 10, 130, 40, 8);
     garageBg.lineStyle(1, 0x334155, 1);
     garageBg.strokeRoundedRect(385, yPos + 10, 130, 40, 8);
     this.resultsContainer.add(garageBg);
     const garageBtn = this.add.text(450, yPos + 30, 'Garage', { fontSize: '20px', fontStyle: 'bold', color: '#facc15' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
     garageBtn.on('pointerdown', () => {
       if (this.engineAudio) this.engineAudio.stop();
       this.scene.start('GarageScene');
       this.scene.stop();
     });
     garageBtn.on('pointerover', () => garageBg.setAlpha(0.8));
     garageBtn.on('pointerout', () => garageBg.setAlpha(1));
     this.resultsContainer.add(garageBtn);

     // Menu button
     const menuBg = this.add.graphics();
     menuBg.fillStyle(0x0f172a, 0.9);
     menuBg.fillRoundedRect(530, yPos + 10, 130, 40, 8);
     menuBg.lineStyle(1, 0x334155, 1);
     menuBg.strokeRoundedRect(530, yPos + 10, 130, 40, 8);
     this.resultsContainer.add(menuBg);
     const menuBtn = this.add.text(595, yPos + 30, 'Menu', { fontSize: '20px', fontStyle: 'bold', color: '#38bdf8' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
     menuBtn.on('pointerdown', () => {
       if (this.engineAudio) this.engineAudio.stop();
       this.scene.start('MenuScene');
       this.scene.stop();
     });
     menuBtn.on('pointerover', () => menuBg.setAlpha(0.8));
     menuBtn.on('pointerout', () => menuBg.setAlpha(1));
     this.resultsContainer.add(menuBtn);
   }
}