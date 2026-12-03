// RaceScene - Main racing scene with AI rivals, weather, and achievements
import * as save from '../save.js';
import {
  getInstalledTurboForCar, getInstalledUpgradeForCar,
  getCurrentCarId, setCurrentCarId,
  addReputation, getReputation, addCareerRace, getCareerProgress,
  setPersonalBest, getPersonalBest, degradePartsWear, getPartsWear,
  incrementTotalRaces, incrementTotalWins, incrementWinStreak, resetWinStreak,
  getWinStreak, setBestQuarterTime, setBestReactionTime, unlockAchievement,
  getDifficulty, getWeather, incrementTotalUpgrades, getReducedMotion,
  getKonamiUnlocked, setKonamiUnlocked,
  unlockHiddenAchievement, isHiddenAchievementUnlocked,
  addWeatherWin, addNightWin, setAllTimeTopSpeed, getAllTimeTopSpeed
} from '../save.js';
import { CarPhysics } from '../physics.js';
import { buildCar } from '../carBuilder.js';
import { EngineAudio } from '../engineAudio.js';
import { RaceTrack } from '../raceTrack.js';
import { RaceHUD } from '../raceHud.js';
import { getRandomRival, getTaunt, buildAIStats, getAIBehavior, getWagerDifficultyProfile } from '../aiRivals.js';
import { getGameState } from '../gameState.js';
import { ACHIEVEMENTS, getAchievement, checkAchievementConditions } from '../achievements.js';
import TouchControls from '../touchControls.js';
import SFX from '../sfx.js';
import { checkChallengeCompletion, completeChallenge, getChallengeReward, getStreakBonus } from '../dailyChallenges.js';
import { evaluateSponsorRace, getSponsorById } from '../sponsors.js';
import { getBossById, getWheelById } from '../pinkSlip.js';
import { streakBonus as winStreakBonus } from '../ranks.js';
import { getUnderglowById } from '../cosmetics.js';
import { rollRandomSalvagePiece } from '../partsAssembly.js';

export default class RaceScene extends Phaser.Scene {
  constructor() {
    super({ key: 'RaceScene' });
  }

  preload() {
    if (!this.cache.json.exists('races')) {
      this.load.json('races', 'data/races.json');
    }
  }

  clearTouchEventListeners() {
    const touchEvents = [
      'touchThrottleDown',
      'touchThrottleUp',
      'touchBrakeDown',
      'touchBrakeUp',
      'touchBurnoutDown',
      'touchBurnoutUp',
      'touchTwoStepDown',
      'touchTwoStepUp',
      'touchShift',
      'touchShiftDown',
      'touchNitrousDown',
      'touchNitrousUp',
    ];
    touchEvents.forEach((ev) => this.events.removeAllListeners(ev));
  }

  async create() {
    this.cameras.main.fadeIn(220, 4, 7, 17);
    this.isReady = false;

    // Reset ALL per-race instance state (Phaser reuses Scene instances across restarts!)
    this.aiPhysics = null;
    this.aiCar = null;
    this.aiNitrousActive = false;
    this.aiShiftTimer = 0;
    this.aiSpeedFinishTime = null;
    this.physicsScene = null;
    this.countdownEvent = null;
    this.retryButton = null;
    this.resultsContainer = null;
    this.timeSlipModal = null;
    this.fpsText = null;
    this.rainGraphics = null;
    this.weatherOverlay = null;
    this.lastShiftTime = 0;

    // Ensure no stale touch listeners survive from a previous race
    this.clearTouchEventListeners();

    const gameState = getGameState();

    // Apply saved settings
    gameState.setDifficulty(getDifficulty());
    gameState.setWeather(getWeather());

    this.startDistance = 100;
    this.finishDistance = Math.max(220, this.cameras.main.width - 70);

    // Race mode configuration (must be initialized before physics & rival intro)
    const raceModes = this.cache.json.get('races');
    this.raceMode = this.registry.get('raceMode') || 'quartermile';
    this.raceConfig = raceModes[this.raceMode] || raceModes.quartermile;
    this.isSpeedRace = Boolean(this.raceConfig.target_speed_kmh);
    this.isRollRace = this.raceMode === 'roll';
    this.isTopSpeedRace = this.raceMode === 'topspeed';
    this.rollStartKmh = Number(this.raceConfig.start_speed_kmh) || 0;
    this.targetSpeedKmh = Number(this.raceConfig.target_speed_kmh) || 0;
    this.targetDistanceMeters = this.raceConfig.distance_m
      || (this.raceConfig.distance_km ? this.raceConfig.distance_km * 1000 : 402.336);
    this.pixelsPerMeter = (this.finishDistance - this.startDistance) / Math.max(50, this.targetDistanceMeters);
    this.pinkSlipBoss = getBossById(this.registry.get('pinkSlipBossId'));
    this.isSecretVaultRace = Boolean(this.registry.get('isSecretVaultRace'));
    this.isTournamentRace = Boolean(this.registry.get('isTournamentRace'));
    this.tournamentRound = Number(this.registry.get('tournamentRound')) || 0;
    this.tournamentOpponent = this.registry.get('tournamentOpponent') || 'Tournament Rival';
    this.tournamentReward = Number(this.registry.get('tournamentReward')) || 2500;
    this.tournamentRepReward = Number(this.registry.get('tournamentRepReward')) || 50;

    // Car sprite (hidden, used for physics)
    this.car = this.add.rectangle(this.startDistance, 300, 32, 64, 0xff0000).setVisible(false);

    // Visual finish line
    const finishY = this.cameras.main.height / 2;
    this.finishLine = this.add.line(this.finishDistance, finishY, 0, -50, 0, 50, 0xffffff).setLineWidth(4).setVisible(false);

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.isReady = false;
      this.scale.off('resize', this.handleResize, this);
      this.clearTouchEventListeners();
      if (this.countdownEvent) {
        this.countdownEvent.remove();
        this.countdownEvent = null;
      }
      if (this.engineAudio) this.engineAudio.stop();
      if (this.raceTrack) this.raceTrack.destroy();
      if (this.raceHud) this.raceHud.destroy();
      if (this.touchControls) this.touchControls.destroy();
      if (this.timeSlipModal) {
        this.timeSlipModal.destroy(true);
        this.timeSlipModal = null;
      }
      this.aiPhysics = null;
      this.aiCar = null;
      this.physicsScene = null;
      this.retryButton = null;
      this.resultsContainer = null;
    });

    // Check engine health
    const parts = this.registry.get('parts');
    this.parts = parts;
    const ownedCars = save.getOwnedCarIds();
    const currentCar = save.getCurrentCarId();
    const selectedCar = ownedCars.includes(currentCar) ? currentCar : ownedCars[0] || parts.cars[0].id;
    this.carId = selectedCar;
    if (currentCar !== selectedCar) setCurrentCarId(selectedCar);

    const health = save.getEngineHealth(selectedCar);
    if (health <= 0) {
      this.showEngineBrokenMessage();
      return;
    }

    const carDefinition = parts.cars.find((car) => car.id === selectedCar);
    const isCompatible = (engine) => engine && (!engine.compatible_cars || engine.compatible_cars.includes(selectedCar));
    const selectedEngine = parts.engines.find((engine) => engine.id === save.getInstalledEngineForCar(selectedCar) && isCompatible(engine))
      || parts.engines.find((engine) => engine.id === carDefinition.defaultEngine && isCompatible(engine))
      || parts.engines.find(isCompatible);

    if (!selectedEngine) {
      this.showEngineBrokenMessage();
      return;
    }

    this.carDefinition = carDefinition;
    this.selectedEngine = selectedEngine;

    // Build car stats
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

    const stats = buildCar(parts, selectedCar, selectedEngine.id, upgrades, save.getCarTuning(selectedCar), health, save.getCarChassis(selectedCar), save.getCompletedAssemblyIds());
    stats.turbo = parts.turbos.find((turbo) => turbo.id === getInstalledTurboForCar(selectedCar)) || null;
    stats.pixelsPerMeter = this.pixelsPerMeter;

    // Apply weather traction modifier
    const weatherMod = gameState.getWeatherModifiers();
    stats.traction *= weatherMod.traction;

    // Create physics
    this.physicsScene = new CarPhysics(this, this.car, stats);
    if (stats.turbo) this.physicsScene.setTurbo(stats.turbo);
    if (stats.nitrous) this.physicsScene.setNitrous(stats.nitrous);

    // Apply parts wear (average of worn parts + engine health)
    let totalWear = 0;
    let wearCount = 0;
    slots.forEach((slot) => {
      const w = getPartsWear(selectedCar, slot);
      if (w !== undefined && w < 100) { totalWear += w; wearCount++; }
    });
    totalWear += health;
    wearCount++;
    this.physicsScene.setWearMultiplier((totalWear / Math.max(1, wearCount)) / 100);

    // Audio
    this.engineAudio = new EngineAudio(this.sound.context);
    this.engineAudio.setEngineConfig(selectedEngine);
    this.engineAudio.start();

    // SFX - Initialize sound effects
    this.sfx = new SFX();
    this.sfx.init();
    const savedVol = save.getVolume();
    this.sfx.setVolume(savedVol / 100);
    const savedSfxVol = save.getSfxVolume();
    this.sfx.setSfxVolume(savedSfxVol / 100);
    const savedUiVol = save.getUiVolume();
    this.sfx.setUiVolume(savedUiVol / 100);

    // === CASH WAGER & AI RIVAL DIFFICULTY SCALING ===
    const requestedWager = (this.pinkSlipBoss || this.isSecretVaultRace || this.isTournamentRace)
      ? 0
      : (this.registry.get('raceWager') || 0);
    this.activeWager = 0;
    if (requestedWager > 0 && save.getMoney() >= requestedWager) {
      this.activeWager = requestedWager;
      save.setMoney(save.getMoney() - this.activeWager);
    }
    this.wagerProfile = getWagerDifficultyProfile(this.activeWager);
    this.aiReactionTimer = 0;

    // === AI RIVAL (initialized BEFORE RaceTrack so opponent car sprite matches current rival) ===
    const rep = getReputation();
    if (this.isSecretVaultRace) {
      this.rival = {
        id: 'secret_vault_van',
        name: "RUSTY'S ARMORED CASH VAN",
        requiredRep: 0,
        taunts: {
          before: ['Whoa, this gold is heavy... go easy on me!'],
          win: ['Wait... how did my rusty van win?!'],
          lose: ['Take the $250,000! My transmission just fell out!'],
        },
        difficulty: 0.25,
      };
      this.rivalBehavior = {
        throttleBase: 0.45,
        throttleVariance: 0.05,
        shiftPoint: 0.56,
        reactionTime: 1.15,
        nitrousGear: 9,
        nitrousChance: 0,
      };
    } else if (this.pinkSlipBoss) {
      this.rival = {
        id: this.pinkSlipBoss.id,
        name: `PINK SLIP BOSS: ${this.pinkSlipBoss.name}`,
        requiredRep: this.pinkSlipBoss.requiredRep,
        taunts: { before: [this.pinkSlipBoss.taunt], win: [this.pinkSlipBoss.taunt], lose: ['You earned those keys!'] },
        difficulty: 1.0,
      };
      this.rivalBehavior = { throttleBase: 0.96, throttleVariance: 0.04, shiftPoint: 0.94, reactionTime: 0.16, nitrousGear: 2, nitrousChance: 0.25 };
    } else if (this.isTournamentRace) {
      const roundScale = [0.88, 0.95, 1.03][Math.min(2, this.tournamentRound)] || 0.92;
      this.rival = {
        id: `tournament_r${this.tournamentRound}`,
        name: `BRACKET R${this.tournamentRound + 1}: ${this.tournamentOpponent.toUpperCase()}`,
        requiredRep: this.tournamentRound * 150,
        taunts: {
          before: ['Only one car advances in this bracket!'],
          win: ['Better luck next tournament!'],
          lose: ['Clean run — go win the trophy!'],
        },
        difficulty: roundScale,
      };
      this.rivalBehavior = {
        throttleBase: 0.88 + this.tournamentRound * 0.04,
        throttleVariance: 0.05,
        shiftPoint: 0.89 + this.tournamentRound * 0.025,
        reactionTime: Math.max(0.16, 0.34 - this.tournamentRound * 0.08),
        nitrousGear: 2,
        nitrousChance: 0.08 + this.tournamentRound * 0.06,
      };
    } else {
      this.rival = getRandomRival(rep);
      const storyStage = this.registry.get('careerStageId');
      const storyEvent = storyStage ? this.cache.json.get('races')?.career?.series?.find((s) => s.id === storyStage) : null;
      if (storyEvent?.rival) this.rival = { ...this.rival, name: storyEvent.rival };
      this.rivalBehavior = getAIBehavior(this.rival, this.activeWager);
    }

    // Track & HUD - Apply visual settings, custom car paint, body style, wheels, spoiler & neon underglow
    this.raceTrack = new RaceTrack(this);
    const trackId = save.getTrack();
    const timeOfDay = save.getTimeOfDay();
    const weatherId = save.getWeather();
    const bloomEnabled = save.getBloom();
    const motionBlurEnabled = save.getMotionBlur();
    const chromaticEnabled = save.getChromaticAberration();
    this.reducedMotion = getReducedMotion();

    this.raceTrack.customBodyStyle = save.getCarBodyStyle(selectedCar);
    this.raceTrack.customWheelColor = getWheelById(save.getCarWheelStyle(selectedCar)).color;
    this.raceTrack.customSpoilerId = save.getCarSpoiler(selectedCar);
    this.raceTrack.customUnderglowHex = getUnderglowById(save.getCarUnderglow(selectedCar)).hex;
    const customPaint = save.getCarPaint(selectedCar);
    if (customPaint) {
      this.raceTrack.setCustomCarColor(customPaint);
    } else if (getKonamiUnlocked()) {
      this.raceTrack.setCustomCarColor(0xffd700);
    }

    this.raceTrack.setTrack(trackId);
    this.raceTrack.setTimeOfDay(timeOfDay);
    this.raceTrack.setWeather(weatherId);
    this.raceTrack.setBloom(bloomEnabled);
    this.raceTrack.setMotionBlur(motionBlurEnabled);
    this.raceTrack.setChromaticAberration(chromaticEnabled);
    this.raceTrack.setReducedMotion(this.reducedMotion);
    this.raceTrack.create(this.startDistance, this.finishDistance, this.car);

    this.raceHud = new RaceHUD(this);
    await this.raceHud.create();

    // FPS Counter
    this.fpsEnabled = save.getFpsCounter();
    if (this.fpsEnabled) {
      this.fpsText = this.add.text(this.cameras.main.width - 10, 50, 'FPS: 60', {
        fontSize: '12px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#22c55e'
      }).setOrigin(1, 0.5);
      this.fpsFrames = 0;
      this.fpsLastTime = this.time.now;
    }

    // === INPUT (Keyboard + Mouse + Touch) ===
    this.throttleKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.altThrottleKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.brakeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    this.altBrakeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.altShiftUpKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.rightShiftUpKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.shiftDownKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.altShiftDownKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    this.leftShiftDownKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.nitrousKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.N);
    this.burnoutKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.twoStepKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);
    this.antiLagCharge = 0;
    this.brakeLaunchCharge = 0;

    this.pointerThrottleDown = false;
    this.pointerBrakeDown = false;
    this.pointerBurnoutDown = false;
    this.pointerTwoStepDown = false;
    this.prevShiftUpDown = false;
    this.prevShiftDownPressed = false;
    this.queuedReplayShift = false;

    // Mouse wheel quick-shift support (scroll up = shift up, scroll down = shift down)
    this.input.on('wheel', (_pointer, _gameObjects, _dx, dy) => {
      if (!this.raceStarted || this.raceFinished) return;
      if (dy < 0) this.performShiftUp();
      else if (dy > 0) this.performShiftDown();
    });

    // Universal Mouse & Touch On-Screen Driving Controls
    this.touchControls = new TouchControls(this);
    this.touchControls.create();

    // Mouse / Touch pedal & paddle listeners (cleaned up in shutdown)
    this.events.on('touchThrottleDown', () => { this.pointerThrottleDown = true; });
    this.events.on('touchThrottleUp', () => { this.pointerThrottleDown = false; });
    this.events.on('touchBrakeDown', () => { this.pointerBrakeDown = true; });
    this.events.on('touchBrakeUp', () => { this.pointerBrakeDown = false; });
    this.events.on('touchBurnoutDown', () => { this.pointerBurnoutDown = true; });
    this.events.on('touchBurnoutUp', () => { this.pointerBurnoutDown = false; });
    this.events.on('touchTwoStepDown', () => { this.pointerTwoStepDown = true; });
    this.events.on('touchTwoStepUp', () => { this.pointerTwoStepDown = false; });
    this.events.on('touchShift', () => { this.performShiftUp(); });
    this.events.on('touchShiftDown', () => { this.performShiftDown(); });
    this.events.on('touchNitrousDown', () => {
      if (!this.nitrousActive && this.physicsScene && this.raceStarted && !this.raceFinished) {
        this.physicsScene.activateNitrous();
        if (this.physicsScene.nitrous) this.nitrousUsed = true;
        this.nitrousActive = true;
        if (this.sfx) this.sfx.nitrous();
        if (this.raceTrack && !this.reducedMotion) {
          this.raceTrack.pulseCameraZoom(1.045, 280);
          this.raceTrack.spawnShiftSparks(this.car.x, 0x38bdf8);
        }
      }
    });
    this.events.on('touchNitrousUp', () => { this.nitrousActive = false; });

    // Show rival info banner
    this.showRivalIntro();

    // === KONAMI CODE ===
    // ↑↑↓↓←→←→BA
    this.konamiSequence = ['UP', 'UP', 'DOWN', 'DOWN', 'LEFT', 'RIGHT', 'LEFT', 'RIGHT', 'B', 'A'];
    this.konamiIndex = 0;
    this.input.keyboard.on('keydown', (event) => {
      const expected = this.konamiSequence[this.konamiIndex];
      let matched = false;
      if (expected === 'UP' && event.code === 'ArrowUp') matched = true;
      else if (expected === 'DOWN' && event.code === 'ArrowDown') matched = true;
      else if (expected === 'LEFT' && event.code === 'ArrowLeft') matched = true;
      else if (expected === 'RIGHT' && event.code === 'ArrowRight') matched = true;
      else if (expected === 'B' && event.code === 'KeyB') matched = true;
      else if (expected === 'A' && event.code === 'KeyA') matched = true;

      if (matched) {
        this.konamiIndex++;
        if (this.konamiIndex === this.konamiSequence.length) {
          this.konamiIndex = 0;
          this.onKonamiCode();
        }
      } else {
        this.konamiIndex = 0;
      }
    });

    this.nitrousActive = false;
    this.nitrousUsed = false;
    this.prevShiftDown = false;
    this.reactionTime = null;
    this.falseStart = false;
    this.retryButton = null;
    this.resultsContainer = null;
    this.unlockedAchievements = [];
    this.challengeCompleted = false;

    // Event / Stakes / Mode Badge
    let badgeText = null;
    let badgeColor = '#38bdf8';
    if (this.isSecretVaultRace) {
      badgeText = '💰 SECRET VAULT HEIST • $250,000 JACKPOT';
      badgeColor = '#facc15';
    } else if (this.isTournamentRace) {
      badgeText = `🏆 TOURNAMENT R${this.tournamentRound + 1}/3 • PRIZE $${this.tournamentReward.toLocaleString()}`;
      badgeColor = '#c084fc';
    } else if (!this.pinkSlipBoss && this.wagerProfile) {
      badgeText = this.activeWager > 0
        ? `BET $${this.activeWager.toLocaleString()} • ${this.wagerProfile.tier} AI (${this.wagerProfile.payoutMultiplier}x)`
        : `${this.wagerProfile.tier} AI (NO BET)`;
      badgeColor = this.wagerProfile.color;
    }
    if (badgeText) {
      this.add.text(14, 34, badgeText, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
        color: badgeColor, backgroundColor: '#090d16', padding: { x: 7, y: 3 }
      }).setOrigin(0, 0.5);
    }

    // Tire warming / Transbrake staging state
    this.baseTraction = this.physicsScene.traction;
    this.tireTemp = 0; // 0 to 100
    const isPortraitMobile = this.cameras.main.width < 640;
    const roadY = this.raceTrack?.roadY || 280;
    const hintY = isPortraitMobile ? roadY + 106 : 152;
    const defaultHint = this.isRollRace
      ? 'ROLLING START AT 60 KM/H  •  SLAM GAS ON GREEN!'
      : 'STAGE UP, THEN HOLD BRAKE + GAS  •  RELEASE BRAKE ON GREEN!';
    this.burnoutHintText = this.add.text(
      this.cameras.main.width / 2,
      hintY,
      defaultHint,
      {
        fontSize: isPortraitMobile ? '13px' : '11px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#38bdf8',
        backgroundColor: '#090d16',
        padding: { x: 10, y: 6 },
        align: 'center',
        wordWrap: { width: this.cameras.main.width - 24 }
      }
    ).setOrigin(0.5);

    // Live strip progress bar at top of screen
    this.createProgressBar();

    // Staging system: PRE-STAGE (waiting for you) -> STAGED -> 3-2-1 tree -> GO
    // Nothing starts until the driver stages (STAGE button, ENTER/SPACE, or tap the prompt).
    this.countdown = 3;
    this.stagePhase = 'prestage';
    this.countdownText = this.add.text(this.cameras.main.width / 2, Math.max(195, roadY - 76), 'STAGE UP', {
      fontSize: '44px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#22d3ee',
      stroke: '#060913', strokeThickness: 6
    }).setOrigin(0.5).setDepth(1150).setInteractive({ useHandCursor: true });
    this.countdownText.on('pointerdown', () => this.beginStaging());
    this.tweens.add({ targets: this.countdownText, alpha: { from: 1, to: 0.55 }, duration: 700, yoyo: true, repeat: -1 });
    if (this.raceTrack) this.raceTrack.setCountdown(4);
    this.events.off('touchStage');
    this.events.on('touchStage', () => this.beginStaging());
    this.input.keyboard.on('keydown-ENTER', () => this.beginStaging());
    this.input.keyboard.on('keydown-SPACE', () => this.beginStaging());
    if (this.touchControls) this.touchControls.setStagePhase('prestage');
    this.raceStarted = false;
    this.raceFinished = false;
    this.raceStartTime = null;

    this.updateFinishDistance();

    // Timer starts immediately on GO!! for every mode (including rolling 60 km/h launch!)
    this.startTimer = true;
    this.isReady = true;
  }

  createProgressBar() {
    const { width } = this.cameras.main;
    const barW = Math.min(440, width - 160);
    const barX = (width - barW) / 2;
    const barY = 64;
    this.progressBarBounds = { x: barX, y: barY, w: barW };
    this.progressBarGfx = this.add.graphics();
    this.gapText = this.add.text(barX + barW + 12, barY + 5, '', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#22c55e'
    }).setOrigin(0, 0.5);
    this.updateProgressBar(0, 0);
  }

  updateProgressBar(playerRatio, opponentRatio) {
    if (!this.progressBarGfx || !this.progressBarBounds) return;
    const { x, y, w } = this.progressBarBounds;
    const g = this.progressBarGfx;
    g.clear();
    g.fillStyle(0x0f172a, 0.85);
    g.fillRoundedRect(x, y, w, 10, 5);
    g.lineStyle(1, 0x334155, 1);
    g.strokeRoundedRect(x, y, w, 10, 5);

    const pX = x + Phaser.Math.Clamp(playerRatio, 0, 1) * w;
    const oX = x + Phaser.Math.Clamp(opponentRatio, 0, 1) * w;

    // Opponent dot (gold for secret van, red for rivals)
    g.fillStyle(this.isSecretVaultRace ? 0xfacc15 : 0xef4444, 1);
    g.fillCircle(oX, y + 5, 5);
    // Player dot (cyan)
    g.fillStyle(0x38bdf8, 1);
    g.fillCircle(pX, y + 5, 6);

    if (this.gapText && this.raceStarted && !this.raceFinished) {
      let gapStr;
      let gapPositive;
      if (this.isSpeedRace) {
        const spanKmh = Math.max(1, (this.targetSpeedKmh || 100) - (this.rollStartKmh || 0));
        const gapKmh = Math.round((playerRatio - opponentRatio) * spanKmh);
        gapPositive = gapKmh >= 0;
        gapStr = `${gapPositive ? '+' : ''}${gapKmh}km/h`;
      } else {
        const gapMeters = Math.round((playerRatio - opponentRatio) * (this.targetDistanceMeters || 402));
        gapPositive = gapMeters >= 0;
        gapStr = `${gapPositive ? '+' : ''}${gapMeters}m`;
      }
      if (gapStr !== this._lastGapStr) {
        this._lastGapStr = gapStr;
        this.gapText.setText(gapStr);
      }
      const gapColor = gapPositive ? '#22c55e' : '#ef4444';
      if (gapColor !== this._lastGapColor) {
        this._lastGapColor = gapColor;
        this.gapText.setColor(gapColor);
      }
    }
  }

  showFloatingCallout(message, color = '#22c55e') {
    const { width } = this.cameras.main;
    const txt = this.add.text(width / 2, 185, message, {
      fontSize: '20px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', fontStyle: 'bold',
      color, stroke: '#060913', strokeThickness: 4
    }).setOrigin(0.5).setDepth(120);

    this.tweens.add({
      targets: txt,
      y: 135,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy()
    });
  }

  performShiftUp() {
    if (!this.physicsScene || !this.raceStarted || this.raceFinished) return false;
    const now = performance.now();
    if (now - (this.lastShiftTime || 0) < 110) return false;
    const didShift = this.physicsScene.shiftUp();
    if (!didShift) return false;
    this.lastShiftTime = now;
    this.queuedReplayShift = true;
    if (this.engineAudio) this.engineAudio.shiftUp();
    if (this.sfx) this.sfx.shift();
    const q = this.physicsScene.lastShiftQuality;
    if (this.raceTrack && !this.reducedMotion) {
      this.raceTrack.shakeScreen(q === 'perfect' ? 4 : 2.5, 140);
      this.raceTrack.spawnShiftSparks(this.car.x, q === 'perfect' ? 0x22c55e : 0xfacc15);
      if (q === 'perfect') this.raceTrack.pulseCameraZoom(1.032, 220);
    }
    if (q === 'perfect') this.showFloatingCallout('PERFECT SHIFT! +8%', '#22c55e');
    else if (q === 'good') this.showFloatingCallout('GOOD SHIFT', '#38bdf8');
    else if (q === 'early') this.showFloatingCallout('EARLY SHIFT', '#f59e0b');
    return true;
  }

  performShiftDown() {
    if (!this.physicsScene || !this.raceStarted || this.raceFinished) return false;
    const now = performance.now();
    if (now - (this.lastShiftTime || 0) < 110) return false;
    const didShift = this.physicsScene.shiftDown();
    if (!didShift) return false;
    this.lastShiftTime = now;
    if (this.engineAudio) this.engineAudio.shiftUp();
    if (this.raceTrack && !this.reducedMotion) this.raceTrack.shakeScreen(2, 100);
    if (this.sfx) this.sfx.shift();
    this.showFloatingCallout(`DOWNSHIFT -> GEAR ${this.physicsScene.gearIndex + 1}`, '#f59e0b');
    return true;
  }

  showEngineBrokenMessage() {
    const { width, height } = this.cameras.main;
    this.add.text(width / 2, height / 2 - 40, 'Engine needs repair!', {
      fontSize: '28px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ef4444'
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 20, 'Visit the garage to fix your engine.', {
      fontSize: '16px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
    }).setOrigin(0.5);

    const btn = this.add.text(width / 2, height / 2 + 70, 'GARAGE', {
      fontSize: '16px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#0284c7', padding: { x: 20, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => { this.scene.start('GarageScene'); });

    this.time.delayedCall(3000, () => {
      if (this.scene.isActive('RaceScene')) {
        this.scene.start('GarageScene');
      }
    });
  }
  
  showRivalIntro() {
    const { width } = this.cameras.main;
    const taunt = getTaunt(this.rival, 'before');
    const bannerW = Math.min(400, width - 24);
    const bannerY = 82;
    
    // Rival name banner (positioned cleanly below progress bar)
    const rivalBg = this.add.graphics();
    rivalBg.fillStyle(0x0a0f1d, 0.9);
    rivalBg.fillRoundedRect(width / 2 - bannerW / 2, bannerY, bannerW, 50, 8);
    rivalBg.lineStyle(1, 0xef4444, 0.8);
    rivalBg.strokeRoundedRect(width / 2 - bannerW / 2, bannerY, bannerW, 50, 8);
    
    this.add.text(width / 2, bannerY + 15, `🏎️ ${this.rival.name}`, {
      fontSize: '15px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ef4444'
    }).setOrigin(0.5);
    
    this.add.text(width / 2, bannerY + 35, `"${taunt}"`, {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'italic', color: '#94a3b8'
    }).setOrigin(0.5);
    
    // Weather indicator (placed cleanly on wide screens only so mobile stays uncluttered)
    if (width >= 680) {
      const weather = this.raceConfig.weather || save.getWeather() || 'clear';
      const weatherIcons = { clear: '☀️', rain: '🌧️', fog: '🌫️', night: '🌙' };
      this.add.text(width - 20, bannerY + 25, `${weatherIcons[weather] || '☀️'} ${weather.toUpperCase()}`, {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
      }).setOrigin(1, 0.5);
    }
  }
  
  handleResize() {
    this.updateFinishDistance();
    if (this.raceTrack) this.raceTrack.drawFinishLine(this.isSpeedRace ? Infinity : this.finishDistance);
  }

  updateFinishDistance() {
    this.finishDistance = Math.max(220, this.cameras.main.width - 70);
    const isDistanceRace = this.raceConfig && (this.raceConfig.distance_km || this.raceConfig.distance_m);
    if (isDistanceRace) {
      this.pixelsPerMeter = (this.finishDistance - this.startDistance) / Math.max(50, this.targetDistanceMeters || 402.336);
      if (this.physicsScene) this.physicsScene.pixelsPerMeter = this.pixelsPerMeter;
      if (this.aiPhysics) this.aiPhysics.pixelsPerMeter = this.pixelsPerMeter;
    }
    this.finishLine.setVisible(false);
    if (this.raceTrack) this.raceTrack.drawFinishLine(this.isSpeedRace ? Infinity : this.finishDistance);
  }

  // Driver confirms staging: short random delay (so the tree can't be guessed), then 3-2-1-GO.
  beginStaging() {
    if (this.stagePhase !== 'prestage' || this.raceStarted || this.falseStart || this.raceFinished) return;
    this.stagePhase = 'staged';
    this.tweens.killTweensOf(this.countdownText);
    this.countdownText.setAlpha(1).setText('STAGED').setColor('#22c55e').disableInteractive();
    if (this.sfx) this.sfx.click();
    if (this.touchControls) this.touchControls.setStagePhase('staged');
    this.time.delayedCall(Phaser.Math.Between(600, 1400), () => {
      if (this.falseStart || this.raceFinished || this.raceStarted) return;
      this.stagePhase = 'counting';
      this.countdown = 3;
      this.countdownText.setText('3').setColor('#facc15');
      if (this.raceTrack) this.raceTrack.setCountdown(3);
      if (this.sfx) this.sfx.countdownBeep(false);
      if (this.touchControls) this.touchControls.setStagePhase('counting');
      this.countdownEvent = this.time.addEvent({
        delay: 800, callback: this.updateCountdown, callbackScope: this, loop: true
      });
    });
  }

  updateCountdown() {
    this.countdown--;
    if (this.countdown > 0) {
      this.countdownText.setText(`${this.countdown}`);
      this.countdownText.setColor('#facc15');
      this.countdownText.setScale(1.35);
      this.tweens.add({ targets: this.countdownText, scale: 1, duration: 220, ease: 'Back.easeOut' });
      if (this.sfx) this.sfx.countdownBeep(false);
      if (this.raceTrack) this.raceTrack.setCountdown(this.countdown);
    } else {
      this.countdownText.setText(this.isRollRace ? 'ROLL GO!!' : 'GO!!');
      this.countdownText.setColor('#22c55e');
      this.countdownText.setScale(1.5);
      this.countdownText.setAlpha(1);
      this.tweens.add({ targets: this.countdownText, scale: 1.9, alpha: 0, duration: 480, ease: 'Cubic.easeOut' });
      if (this.sfx) this.sfx.countdownBeep(true);
      this.countdownEvent.remove();
      this.countdownEvent = null;
      this.raceStarted = true;
      this.stagePhase = 'racing';
      if (this.touchControls) this.touchControls.setStagePhase('racing');
      this.aiSpeedFinishTime = null;
      if (this.raceTrack) {
        this.raceTrack.setGreen();
        this.raceTrack.pulseCameraZoom(1.028, 220);
      }
      this.raceStartTime = performance.now();
      if (this.physicsScene) {
        const spooledTurboElapsed = this.physicsScene.turboElapsed || 0;
        const spooledTurboMult = this.physicsScene.turboMultiplier || 1;
        const stagedRpm = this.physicsScene.rpm || this.physicsScene.idleRPM;
        this.physicsScene.reset();
        this.physicsScene.setThrottle(0);
        if (this.isRollRace && this.rollStartKmh > 0) {
          // True highway rolling start at 60 km/h in 2nd gear!
          this.physicsScene.speed = this.rollStartKmh / 3.6;
          this.physicsScene.topSpeed = this.physicsScene.speed;
          this.physicsScene.gearIndex = Math.min(1, (this.physicsScene.gearRatios?.length || 5) - 1);
          this.physicsScene.rpm = Math.round(this.physicsScene.redline * 0.56);
        } else if ((this.brakeLaunchCharge || 0) > 10 || (this.antiLagCharge || 0) > 10) {
          // Preserve pre-spooled turbo & launch RPM from Brake/Transbrake or 2-Step staging
          this.physicsScene.turboElapsed = spooledTurboElapsed;
          this.physicsScene.turboMultiplier = Math.max(this.physicsScene.turboMultiplier, spooledTurboMult);
          this.physicsScene.rpm = Math.max(this.physicsScene.rpm, stagedRpm);
        }
      }
    }
  }

  update() {
    if (!this.isReady) return;

    // FPS Counter
    if (this.fpsEnabled && this.fpsText) {
      this.fpsFrames++;
      const now = this.time.now;
      if (now - this.fpsLastTime >= 1000) {
        const fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLastTime));
        this.fpsText.setText(`FPS: ${fps}`);
        this.fpsText.setColor(fps >= 50 ? '#22c55e' : fps >= 30 ? '#f59e0b' : '#ef4444');
        this.fpsFrames = 0;
        this.fpsLastTime = now;
      }
    }

    const isThrottleHeld = Boolean(
      this.throttleKey?.isDown || this.altThrottleKey?.isDown || this.pointerThrottleDown
    );
    const isBrakeHeld = Boolean(
      this.brakeKey?.isDown || this.altBrakeKey?.isDown || this.pointerBrakeDown
    );
    const isBurnoutHeld = Boolean(this.burnoutKey?.isDown || this.pointerBurnoutDown);
    const isTwoStepHeld = Boolean(this.twoStepKey?.isDown || this.pointerTwoStepDown);

    // False start check: holding GAS *without* holding BRAKE before GO!! fouls the beams!
    // Holding BRAKE + GAS stages cleanly on the transbrake until you release BRAKE on green!
    if (!this.raceStarted && !this.falseStart && !this.raceFinished && this.stagePhase === 'counting' && isThrottleHeld && !isBrakeHeld) {
      this.falseStart = true;
      this.pointerThrottleDown = false;
      this.pointerBrakeDown = false;
      this.pointerBurnoutDown = false;
      this.pointerTwoStepDown = false;
      if (this.touchControls) {
        this.touchControls.resetState();
        this.touchControls.setModalHidden(true);
      }
      if (this.engineAudio) this.engineAudio.stop();
      if (this.sfx) this.sfx.error();
      if (this.raceTrack) this.raceTrack.setFalseStart();
      if (this.countdownEvent) {
        this.countdownEvent.remove();
        this.countdownEvent = null;
      }
      this.countdownText.setText('FALSE START!');
      this.countdownText.setColor('#ef4444');
      this.countdownText.setScale(1);
      this.countdownText.setAlpha(1);

      if (!this.retryButton) {
        const retryY = (this.raceTrack?.roadY || 280) + 30;
        this.retryButton = this.add.text(this.cameras.main.width / 2, retryY, 'RETRY', {
          fontSize: '26px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15', backgroundColor: '#0f172a',
          padding: { x: 24, y: 10 }
        }).setOrigin(0.5).setDepth(1200).setInteractive({ useHandCursor: true });
        this.retryButton.on('pointerdown', () => this.restartRace());
      }
      return;
    }

    if (!this.raceStarted || this.raceFinished) {
      if (!this.raceStarted && !this.falseStart && !this.raceFinished) {
        const dtSec = this.game.loop.delta / 1000;
        const isBrakeStaged = isBrakeHeld && isThrottleHeld;

        // Pre-launch staging: Transbrake (BRAKE + GAS), 2-Step Anti-Lag, or Burnout
        if (isTwoStepHeld || isBrakeStaged) {
          if (isTwoStepHeld) {
            this.antiLagCharge = Math.min(100, (this.antiLagCharge || 0) + dtSec * 65);
          }
          if (isBrakeStaged) {
            this.brakeLaunchCharge = Math.min(100, (this.brakeLaunchCharge || 0) + dtSec * 120);
          }
          const chargePct = Math.max(this.antiLagCharge || 0, this.brakeLaunchCharge || 0);
          const targetRpm = isTwoStepHeld
            ? (this.physicsScene.launchRPM || Math.round(this.physicsScene.redline * 0.58))
            : Math.round(this.physicsScene.redline * (0.48 + (chargePct / 100) * 0.16));
          const bounceRpm = targetRpm + Math.sin(this.time.now * 0.055) * (isTwoStepHeld ? 320 : 190);
          this.physicsScene.rpm = Math.min(this.physicsScene.redline * 0.92, bounceRpm);

          if (this.physicsScene.turbo) {
            const lag = Math.max(0.1, this.physicsScene.turbo.lag || 0.5);
            this.physicsScene.turboElapsed = Math.min(lag, (chargePct / 100) * lag);
            this.physicsScene.turboMultiplier = 1 + (this.physicsScene.turbo.powerMultiplier - 1) * (this.physicsScene.turboElapsed / lag);
          }
          if (this.raceTrack) {
            const popFlame = (isTwoStepHeld && Math.sin(this.time.now * 0.05) > 0.3) || (isBrakeStaged && chargePct > 85 && Math.random() < 0.12);
            this.raceTrack.update(this.car.x, 0.85, false, popFlame, this.startDistance, 0, false, false, 0);
          }
          if (this.engineAudio) {
            this.engineAudio.update(this.physicsScene.rpm, 0.92, Math.max(1.15, this.physicsScene.turboMultiplier || 1.2), this.game.loop.delta);
          }
        } else if (isBurnoutHeld) {
          this.tireTemp = Math.min(100, this.tireTemp + dtSec * 45);
          this.physicsScene.traction = Math.min(1.5, this.baseTraction * (1 + (this.tireTemp / 100) * 0.12));
          this.physicsScene.rpm = Math.round(this.physicsScene.redline * 0.65 + Math.sin(this.time.now * 0.04) * 140);
          if (this.raceTrack && Math.random() < 0.45) {
            this.raceTrack.spawnBurnoutSmoke(this.car.x);
          }
          if (this.engineAudio) {
            this.engineAudio.update(this.physicsScene.rpm, 0.85, 1.2, this.game.loop.delta);
          }
        } else {
          // Ease back toward idle when not staging
          const idle = this.physicsScene.idleRPM || 900;
          this.physicsScene.rpm = idle + (this.physicsScene.rpm - idle) * Math.max(0, 1 - dtSec * 8);
          this.brakeLaunchCharge = Math.max(0, (this.brakeLaunchCharge || 0) - dtSec * 45);
          if (this.engineAudio) {
            this.engineAudio.update(this.physicsScene.rpm, 0, 1.0, this.game.loop.delta);
          }
        }

        // Live staging telemetry on HUD so tachometer & boost bar come alive while revving on the brake!
        if (this.raceHud) {
          this.raceHud.update({
            rpm: this.physicsScene.rpm,
            redline: this.physicsScene.redline,
            speedKmh: 0,
            gearIndex: 0,
            turboMultiplier: this.physicsScene.turboMultiplier || 1,
            nitrousActive: false,
            elapsedTime: 0,
            engineTemp: Math.round(this.physicsScene.engineTemp),
            oilTemp: Math.round(this.physicsScene.oilTemp),
            transTemp: Math.round(this.physicsScene.transTemp),
            wheelspin: isBurnoutHeld,
            split60ft: null,
            split330ft: null,
            split18mi: null,
          });
        }

        if (this.burnoutHintText) {
          const pct = Math.round(this.tireTemp / 5) * 5;
          const lagPct = Math.round((this.antiLagCharge || 0) / 5) * 5;
          const brakePct = Math.round((this.brakeLaunchCharge || 0) / 5) * 5;
          let hintText;
          let hintColor;
          if (this.stagePhase === 'prestage') {
            hintText = this.touchControls?.showOnScreen
              ? 'TAP STAGE TO ROLL INTO THE BEAMS'
              : 'PRESS ENTER (OR CLICK STAGE UP) TO STAGE';
            hintColor = '#22d3ee';
          } else if (this.stagePhase === 'staged') {
            hintText = 'STAGED!  HOLD BRAKE + GAS, RELEASE BRAKE ON GREEN';
            hintColor = '#22c55e';
          } else if (isBrakeStaged) {
            hintText = brakePct >= 75
              ? 'TRANSBRAKE LOCKED! RELEASE BRAKE ON GREEN!!'
              : `STAGING ON BRAKE (${brakePct}%) — RELEASE BRAKE ON GO!`;
            hintColor = brakePct >= 75 ? '#22c55e' : '#facc15';
          } else if (isBrakeHeld) {
            hintText = 'BRAKE LOCKED — NOW HOLD GAS TO REV FOR LAUNCH!';
            hintColor = '#facc15';
          } else if (lagPct > 0) {
            hintText = `2-STEP SPOOLED: ${lagPct}%  |  HOLD BRAKE + GAS TO LAUNCH!`;
            hintColor = lagPct >= 80 ? '#ef4444' : '#f59e0b';
          } else if (pct > 0) {
            hintText = pct >= 95
              ? 'TIRES HOT! HOLD BRAKE + GAS, RELEASE BRAKE ON GREEN!'
              : `WARMING TIRES: ${pct}%  |  HOLD BRAKE + GAS TO STAGE`;
            hintColor = pct >= 95 ? '#22c55e' : '#f59e0b';
          } else {
            hintText = this.isRollRace
              ? 'ROLLING START AT 60 KM/H  •  SLAM GAS ON GREEN!'
              : 'HOLD BRAKE + GAS TO STAGE  •  RELEASE BRAKE ON GREEN!';
            hintColor = '#38bdf8';
          }
          if (hintText !== this._lastHintStr) {
            this._lastHintStr = hintText;
            this.burnoutHintText.setText(hintText);
          }
          if (hintColor !== this._lastHintColor) {
            this._lastHintColor = hintColor;
            this.burnoutHintText.setColor(hintColor);
          }
        }
      }
      return;
    }

    if (this.burnoutHintText && this.burnoutHintText.visible) {
      this.burnoutHintText.setVisible(false);
    }

    const now = performance.now();
    const speedKmh = this.physicsScene.getSpeedKmh();
    const effectiveThrottle = isThrottleHeld && !isBrakeHeld;

    // Speed-based timer start
    if (!this.startTimer && this.raceConfig.target_speed_kmh) {
      const startSpeedKmh = this.raceConfig.start_speed_kmh || 0;
      if (speedKmh >= startSpeedKmh) {
        this.startTimer = true;
        this.raceStartTime = now;
      }
    }

    // Reaction time + Transbrake / 2-Step launch quality callout (fires when brake is released & gas is on!)
    if (this.startTimer && this.reactionTime === null && effectiveThrottle) {
      this.reactionTime = (now - this.raceStartTime) / 1000;
      const hadBrakeStage = (this.brakeLaunchCharge || 0) >= 40;
      const hadTwoStep = (this.antiLagCharge || 0) >= 50;

      if (hadBrakeStage && hadTwoStep) {
        this.physicsScene.launchBoost = Math.max(this.physicsScene.launchBoost || 1, 1.15);
        this.physicsScene.turboMultiplier = Math.max(this.physicsScene.turboMultiplier || 1, 1.18);
        this.showFloatingCallout('2-STEP TRANSBRAKE! +15%', '#ec4899');
        if (this.raceTrack && !this.reducedMotion) {
          this.raceTrack.spawnShiftSparks(this.car.x, 0xec4899);
          this.raceTrack.pulseCameraZoom(1.04, 240);
        }
      } else if (hadTwoStep) {
        this.physicsScene.launchBoost = Math.max(this.physicsScene.launchBoost || 1, 1.12);
        this.physicsScene.turboMultiplier = Math.max(this.physicsScene.turboMultiplier || 1, 1.15);
        this.showFloatingCallout('2-STEP ANTI-LAG LAUNCH! +12%', '#ef4444');
      } else if (hadBrakeStage) {
        this.physicsScene.launchBoost = Math.max(this.physicsScene.launchBoost || 1, 1.10);
        this.showFloatingCallout(
          this.reactionTime < 0.18 ? 'PERFECT TRANSBRAKE! +10%' : 'TRANSBRAKE LAUNCH! +10%',
          '#22c55e'
        );
        if (this.raceTrack && !this.reducedMotion) {
          this.raceTrack.spawnShiftSparks(this.car.x, 0x22c55e);
          this.raceTrack.pulseCameraZoom(1.032, 220);
        }
      } else if (this.reactionTime < 0.15) {
        this.showFloatingCallout('PERFECT LAUNCH!', '#22c55e');
      } else if (this.reactionTime < 0.3) {
        this.showFloatingCallout('GREAT LAUNCH!', '#38bdf8');
      }
      this.antiLagCharge = 0;
      this.brakeLaunchCharge = 0;
    }

    // Player input (Keyboard + Mouse + Touch)
    const throttleValue = effectiveThrottle ? 255 : 0;
    const shiftUpPressed = Boolean(this.shiftKey?.isDown || this.altShiftUpKey?.isDown || this.rightShiftUpKey?.isDown);
    const shiftDownPressed = Boolean(this.shiftDownKey?.isDown || this.altShiftDownKey?.isDown || this.leftShiftDownKey?.isDown);
    const nitrousValue = this.nitrousActive;

    this.physicsScene.setThrottle(effectiveThrottle ? 1 : 0);
    // Real braking if player holds BRAKE after GO!!
    if (isBrakeHeld && this.physicsScene.speed > 0) {
      this.physicsScene.speed = Math.max(0, this.physicsScene.speed - 14 * (this.game.loop.delta / 1000));
    }

    let shiftedThisFrame = this.queuedReplayShift;
    this.queuedReplayShift = false;

    if (shiftUpPressed && !this.prevShiftUpDown) {
      if (this.performShiftUp()) shiftedThisFrame = true;
    }
    if (shiftDownPressed && !this.prevShiftDownPressed) {
      this.performShiftDown();
    }

    if (this.nitrousKey.isDown && !this.nitrousActive) {
      this.physicsScene.activateNitrous();
      if (this.physicsScene.nitrous) this.nitrousUsed = true;
      this.nitrousActive = true;
      if (this.sfx) this.sfx.nitrous();
    }
    if (!this.nitrousKey.isDown && !this.touchControls?.isNitrousPressed()) {
      this.nitrousActive = false;
    }

    this.prevShiftUpDown = shiftUpPressed;
    this.prevShiftDownPressed = shiftDownPressed;
    this.physicsScene.update(this.game.loop.delta);

    if (this.engineAudio) {
      this.engineAudio.update(this.physicsScene.rpm, this.physicsScene.throttle, this.physicsScene.turboMultiplier, this.game.loop.delta);
    }

    // === AI OPPONENT ===
    let aiX = this.startDistance;
    let aiThrottle = 0;
    let aiNitrous = false;
    let aiRevLimiter = false;

    if (!this.aiPhysics && this.raceStarted && !this.raceFinished) {
      let aiStats;
      if (this.isSecretVaultRace) {
        // Ultra-easy heavy overloaded armored gold van!
        aiStats = {
          power: 55,
          torque: 85,
          weight: 2950,
          redline: 3800,
          gearRatios: [3.2, 2.0, 1.35, 1.0, 0.8],
          finalDrive: 3.1,
          traction: 0.52,
          launchRPM: 1400,
          launchBoost: 1.0,
          pixelsPerMeter: this.pixelsPerMeter,
        };
      } else if (this.pinkSlipBoss) {
        aiStats = {
          ...this.pinkSlipBoss.stats,
          launchRPM: Math.round(this.pinkSlipBoss.stats.redline * 0.42),
          launchBoost: 1.08,
          pixelsPerMeter: this.pixelsPerMeter,
        };
      } else {
        aiStats = buildAIStats(this.rival, {
          power: this.physicsScene.power,
          torque: this.physicsScene.torque,
          weight: this.physicsScene.weight,
          redline: this.physicsScene.redline,
          gearRatios: this.physicsScene.gearRatios,
          finalDrive: this.physicsScene.finalDrive,
          traction: this.physicsScene.traction,
          launchRPM: this.physicsScene.launchRPM,
          launchBoost: this.physicsScene.launchBoost,
          wearMultiplier: this.physicsScene.wearMultiplier,
          difficultyMultiplier: this.isTournamentRace
            ? ([0.88, 0.95, 1.03][Math.min(2, this.tournamentRound)] || 0.94)
            : getGameState().getDifficultyMultiplier(),
          wagerAmount: this.activeWager,
        });
      }
      aiStats.pixelsPerMeter = this.pixelsPerMeter;

      this.aiCar = this.add.rectangle(this.startDistance, 300, 32, 64, 0xff0000).setVisible(false);
      this.aiPhysics = new CarPhysics(this, this.aiCar, aiStats);
      this.aiPhysics.reset();
      if (this.isRollRace && this.rollStartKmh > 0) {
        this.aiPhysics.speed = this.rollStartKmh / 3.6;
        this.aiPhysics.topSpeed = this.aiPhysics.speed;
        this.aiPhysics.gearIndex = Math.min(1, (this.aiPhysics.gearRatios?.length || 5) - 1);
        this.aiPhysics.rpm = Math.round(this.aiPhysics.redline * 0.56);
      }
      this.aiNitrousActive = false;
      this.aiShiftTimer = 0;
      this.aiReactionTimer = 0;
    }

    if (this.aiPhysics && this.raceStarted && !this.raceFinished) {
      this.aiReactionTimer = (this.aiReactionTimer || 0) + (this.game.loop.delta / 1000);
      // Mobile touchscreen digitizer + thumb-lift adds ~75ms vs mechanical PC keyboard — give touch players fair parity
      const touchParity = this.touchControls?.isTouchDevice ? 0.075 : 0;
      const aiReactDelay = (this.rivalBehavior?.reactionTime ?? 0.3) + touchParity;

      if (this.aiReactionTimer >= aiReactDelay) {
        aiThrottle = Math.max(0, Math.min(1, this.rivalBehavior.throttleBase + (Math.random() - 0.5) * this.rivalBehavior.throttleVariance));
        this.aiPhysics.setThrottle(aiThrottle);

        this.aiShiftTimer += this.game.loop.delta;
        if (this.aiPhysics.rpm >= this.aiPhysics.redline * this.rivalBehavior.shiftPoint && this.aiShiftTimer > 200) {
          this.aiPhysics.shiftUp();
          this.aiShiftTimer = 0;
        }

        if (this.aiPhysics.nitrous && !this.aiNitrousActive && this.aiPhysics.gearIndex >= this.rivalBehavior.nitrousGear && Math.random() < this.rivalBehavior.nitrousChance * 0.01) {
          this.aiPhysics.activateNitrous();
          this.aiNitrousActive = true;
        }
      } else {
        aiThrottle = 0;
        this.aiPhysics.setThrottle(0);
      }

      aiNitrous = this.aiNitrousActive;
      aiRevLimiter = this.aiPhysics.rpm >= this.aiPhysics.redline * 0.985;
      this.aiPhysics.update(this.game.loop.delta);
      aiX = this.aiCar.x;

      if (this.isSpeedRace && this.aiSpeedFinishTime === null && this.aiPhysics.getSpeedKmh() >= this.targetSpeedKmh) {
        this.aiSpeedFinishTime = this.raceStartTime !== null ? (performance.now() - this.raceStartTime) / 1000 : 0;
      }
    }

    // Compute normalized progress & visual X (clamped smoothly in frame for speed/roll sprints!)
    const totalSpan = Math.max(1, this.finishDistance - this.startDistance);
    const aiSpeedKmh = this.aiPhysics ? this.aiPhysics.getSpeedKmh() : 0;
    let playerRatio = 0;
    let opponentRatio = 0;
    let visualPlayerX = this.car.x;
    let visualAiX = aiX;

    if (this.isSpeedRace) {
      const denom = Math.max(1, this.targetSpeedKmh - this.rollStartKmh);
      playerRatio = Phaser.Math.Clamp((speedKmh - this.rollStartKmh) / denom, 0, 1);
      opponentRatio = this.aiSpeedFinishTime !== null
        ? 1
        : Phaser.Math.Clamp((aiSpeedKmh - this.rollStartKmh) / denom, 0, 1);
      visualPlayerX = this.startDistance + playerRatio * totalSpan;
      visualAiX = this.startDistance + opponentRatio * totalSpan;
    } else {
      playerRatio = Phaser.Math.Clamp((this.car.x - this.startDistance) / totalSpan, 0, 1);
      opponentRatio = this.aiCar ? Phaser.Math.Clamp((this.aiCar.x - this.startDistance) / totalSpan, 0, 1) : 0;
    }

    // Update track visuals
    if (this.raceTrack) {
      const isRevLimiter = this.physicsScene.rpm >= this.physicsScene.redline * 0.985;
      const speedRatio = Math.min(1, this.physicsScene.speed / 85);
      this.raceTrack.update(
        visualPlayerX, this.physicsScene.throttle, this.nitrousActive, isRevLimiter,
        visualAiX, aiThrottle, aiNitrous, aiRevLimiter, speedRatio
      );
    }

    // Update touch controls
    if (this.touchControls) {
      this.touchControls.update({ nitrous: (this.physicsScene.nitrous && !this.nitrousUsed) ? 1 : 0 });
    }

    // Position indicator & progress bar
    if (this.raceHud && this.raceStarted && !this.raceFinished) {
      this.updateProgressBar(playerRatio, opponentRatio);
      const isLeading = this.isTopSpeedRace
        ? (this.physicsScene.topSpeed >= (this.aiPhysics?.topSpeed || 0))
        : (playerRatio >= opponentRatio);
      const position = isLeading ? 1 : 2;
      if (this.raceHud.positionText && position !== this._lastPosition) {
        this._lastPosition = position;
        this.raceHud.positionText.setText(`${position}${position === 1 ? 'st' : 'nd'}`);
        this.raceHud.positionText.setColor(position === 1 ? '#facc15' : '#ef4444');
      }
    }

    // Split timing (real meters)
    const splitMarkers = [
      { label: '60ft', distanceMeters: 18.288 },
      { label: '330ft', distanceMeters: 100.584 },
      { label: '1/8mi', distanceMeters: 201.168 },
    ];
    const elapsed = this.raceStartTime !== null ? (performance.now() - this.raceStartTime) / 1000 : null;
    if (elapsed !== null) {
      const raceDistMeters = this.physicsScene.distanceTraveled;
      splitMarkers.forEach((m) => {
        if (raceDistMeters >= m.distanceMeters) {
          this.physicsScene.recordSplit(m.label, m.distanceMeters, elapsed);
        }
      });
    }

    // HUD update
    const oilTemp = this.physicsScene.oilTemp;
    const transTemp = this.physicsScene.transTemp;
    const wheelspin = this.physicsScene.wheelspin > 0.15;

    if (this.raceHud) {
      this.raceHud.update({
        rpm: this.physicsScene.rpm,
        redline: this.physicsScene.redline,
        speedKmh,
        gearIndex: this.physicsScene.gearIndex,
        turboMultiplier: this.physicsScene.turboMultiplier,
        nitrousActive: this.nitrousActive,
        elapsedTime: elapsed,
        engineTemp: Math.round(this.physicsScene.engineTemp),
        oilTemp: Math.round(oilTemp),
        transTemp: Math.round(transTemp),
        wheelspin,
        split60ft: this.physicsScene.getSplitTime('60ft')?.time ?? null,
        split330ft: this.physicsScene.getSplitTime('330ft')?.time ?? null,
        split18mi: this.physicsScene.getSplitTime('1/8mi')?.time ?? null,
      });
    }

    // Check finish
    const distanceReached = !this.isSpeedRace && this.car.x >= this.finishDistance;
    const targetSpeedReached = this.isSpeedRace && speedKmh >= this.targetSpeedKmh;

    if (!distanceReached && !targetSpeedReached) return;

    this.finishRace();
  }

  async finishRace() {
    this.raceFinished = true;
    if (this.engineAudio) this.engineAudio.stop();

    // SFX: finish line + AAA photo-finish camera flash
    if (this.sfx) this.sfx.finish();
    if (!this.reducedMotion && this.cameras?.main) {
      this.cameras.main.flash(220, 255, 255, 255, false);
    }

    const totalTime = this.raceStartTime !== null ? (performance.now() - this.raceStartTime) / 1000 : 0;
    const speedKmh = this.physicsScene.getSpeedKmh();
    const topSpeedKmh = this.physicsScene.topSpeed * 3.6;
    const aiTopSpeedKmh = (this.aiPhysics?.topSpeed || 0) * 3.6;
    if (this.raceHud?.timerText) {
      this.raceHud.timerText.setText(`${totalTime.toFixed(3)}s`);
    }
    this.physicsScene.setThrottle(0);

    // Determine winner accurately per race mode!
    let won = false;
    if (this.isSpeedRace) {
      // Whoever reached the target speed (100 or 200 km/h) first wins!
      won = this.aiSpeedFinishTime === null || totalTime <= this.aiSpeedFinishTime;
    } else if (this.isTopSpeedRace) {
      // Top Speed Challenge: highest peak speed over the 1km runway wins!
      won = topSpeedKmh >= aiTopSpeedKmh;
    } else {
      const playerDist = this.car.x - this.startDistance;
      const opponentDist = this.aiCar ? (this.aiCar.x - this.startDistance) : 0;
      won = playerDist >= opponentDist;
    }

    if (won && this.raceTrack) {
      this.raceTrack.spawnVictoryConfetti();
    }

    // SFX: win or lose
    if (this.sfx) {
      this.time.delayedCall(300, () => {
        if (this.sfx) {
          if (won) this.sfx.win();
          else this.sfx.lose();
        }
      });
    }

    // Parts wear
    const wearSlots = ['engineInternal', 'forcedInduction', 'transmission', 'tires', 'brakes'];
    wearSlots.forEach((slot) => degradePartsWear(this.carId, slot, 5));

    // Rewards (+ Secret Vault Jackpot / Cash Wager / Tournament / Career / Sponsor!)
    const baseReward = Math.max(100, Math.floor(20000 / Math.max(1.0, totalTime)));
    let reward = won ? baseReward : Math.floor(baseReward * 0.4);
    let repReward = won ? 25 : 10;

    if (this.isSecretVaultRace && won) {
      reward += 250000;
      repReward += 150;
      this.showFloatingCallout('💰 VAULT HEIST JACKPOT! +$250,000!', '#facc15');
    }

    if (this.activeWager > 0) {
      if (won) {
        const mult = this.wagerProfile?.payoutMultiplier || 2;
        const wagerWin = Math.round(this.activeWager * mult);
        reward += wagerWin;
        this.showFloatingCallout(`WAGER WON (${mult}x)! +$${wagerWin.toLocaleString()}`, '#facc15');
      }
      this.activeWager = 0;
    }

    // Multi-Piece Salvage Part drop on wins (guaranteed on Secret Vault & $1.5K+ wagers, 55% on street wins)
    if (won) {
      const dropChance = (this.isSecretVaultRace || (this.wagerProfile?.amount || 0) >= 1500) ? 1.0 : 0.55;
      if (Math.random() < dropChance) {
        const drop = rollRandomSalvagePiece(save.getAssemblyPieces(), save.getCompletedAssemblyIds());
        if (drop) {
          save.addAssemblyPiece(drop.kit.id, drop.piece.id);
          this.showFloatingCallout(
            `🔧 PIECE FOUND: ${drop.piece.name} (${drop.ownedCount + 1}/${drop.totalPieces})`,
            '#38bdf8'
          );
        }
      }
    }

    // Active Sponsor payout & contract milestone check
    const activeSponsorId = save.getActiveSponsor();
    if (activeSponsorId) {
      const sponsorEval = evaluateSponsorRace(
        activeSponsorId,
        save.getSponsorProgress(activeSponsorId),
        save.getCompletedSponsors(),
        reward,
        { won, topSpeedKmh, nitrousUsed: this.nitrousUsed, raceMode: this.raceMode, totalTime }
      );
      reward += sponsorEval.bonusCash;
      save.setSponsorProgress(activeSponsorId, sponsorEval.newProgress);
      if (sponsorEval.milestoneCompleted) {
        save.addCompletedSponsor(activeSponsorId);
        reward += sponsorEval.milestoneReward;
        repReward += sponsorEval.milestoneRep;
        const sponsorObj = getSponsorById(activeSponsorId);
        this.showFloatingCallout(
          `${sponsorObj?.name || 'SPONSOR'} CONTRACT DONE! +$${sponsorEval.milestoneReward.toLocaleString()}`,
          '#22c55e'
        );
      }
    }

    // Career mode (track by unique stage id so duplicate race types aren't skipped)
    const raceModes = this.cache.json.get('races');
    const careerData = raceModes.career;
    const activeCareerStageId = this.registry.get('careerStageId') || null;
    const careerProgress = getCareerProgress();
    const currentRep = getReputation();

    if (careerData && won && !this.isSecretVaultRace) {
      const careerEvent = activeCareerStageId
        ? careerData.series.find((s) => s.id === activeCareerStageId)
        : careerData.series.find((s) => s.race === this.raceMode && s.requiredRep <= currentRep && !careerProgress.includes(s.id));
      if (careerEvent && !careerProgress.includes(careerEvent.id)) {
        addCareerRace(careerEvent.id);
        reward += careerEvent.reward;
        repReward += careerEvent.repReward;
      }
    }
    this.registry.set('careerStageId', null);

    // Pink Slip Boss Battle rewards
    if (this.pinkSlipBoss) {
      const boss = this.pinkSlipBoss;
      this.registry.set('pinkSlipBossId', null);
      if (won) {
        save.addDefeatedBoss(boss.id);
        const ownedCars = save.getOwnedCarIds();
        if (!ownedCars.includes(boss.rewardCarId)) {
          ownedCars.push(boss.rewardCarId);
          save.setOwnedCarIds(ownedCars);
          const carDef = this.parts?.cars?.find((c) => c.id === boss.rewardCarId);
          if (carDef?.defaultEngine) {
            save.setInstalledEngineForCar(boss.rewardCarId, carDef.defaultEngine);
            save.addOwnedEngine(carDef.defaultEngine);
          }
          save.setEngineHealth(boss.rewardCarId, 100);
        }
        save.setCarPaint(boss.rewardCarId, boss.paintColor);
        save.setCarBodyStyle(boss.rewardCarId, boss.bodyStyle);
        reward += boss.cashReward;
        repReward += boss.repReward;
        this.showFloatingCallout(`PINK SLIP WON! ${boss.carName.toUpperCase()} ADDED TO GARAGE!`, '#facc15');
      } else {
        this.showFloatingCallout(`DEFEATED BY ${boss.name.toUpperCase()}!`, '#ef4444');
      }
    }

    // Tournament mode progression (pays round prize on every win + properly distinguishes champion vs eliminated!)
    if (this.isTournamentRace) {
      this.registry.set('isTournamentRace', false);
      const tState = save.getTournamentState() || { round: 0, wins: 0, losses: 0, completed: false, champion: false, eliminated: false };
      if (!tState.completed) {
        if (won) {
          tState.wins = (tState.wins || 0) + 1;
          tState.round = (tState.round || 0) + 1;
          reward += this.tournamentReward;
          repReward += this.tournamentRepReward;
          if (tState.round >= 3) {
            tState.completed = true;
            tState.champion = true;
            tState.eliminated = false;
            save.incrementTournamentWins();
            reward += 10000;
            repReward += 250;
            this.showFloatingCallout('🏆 TOURNAMENT CHAMPION! +$10,000 BONUS!', '#facc15');
          } else {
            this.showFloatingCallout(`ROUND WON! +$${this.tournamentReward.toLocaleString()} — ADVANCE TO R${tState.round + 1}!`, '#c084fc');
          }
        } else {
          tState.losses = (tState.losses || 0) + 1;
          tState.completed = true;
          tState.champion = false;
          tState.eliminated = true;
        }
        save.setTournamentState(tState);
      }
    }

    // Personal bests
    const isNewBest = setPersonalBest(this.raceMode, totalTime);
    if (this.raceMode === 'quartermile') setBestQuarterTime(totalTime);
    if (this.reactionTime !== null) setBestReactionTime(this.reactionTime);

    // Win/loss tracking
    incrementTotalRaces();
    if (won) {
      incrementTotalWins();
      const newStreak = incrementWinStreak();
      const bonusPct = this.isSecretVaultRace ? 0 : winStreakBonus(newStreak);
      if (bonusPct > 0) {
        const bonusCash = Math.floor(reward * bonusPct);
        reward += bonusCash;
        this.showFloatingCallout(`🔥 ${newStreak}-WIN STREAK +${Math.round(bonusPct * 100)}% (+$${bonusCash.toLocaleString()})`, '#f59e0b');
      }
    } else {
      resetWinStreak();
    }

    // Reputation & Money
    addReputation(repReward);
    save.setMoney(save.getMoney() + reward);

    // Engine health
    let health = save.getEngineHealth(this.carId);
    if (this.nitrousUsed) health -= 5;
    if (this.physicsScene.turbo && this.physicsScene.turboMultiplier > 1) health -= 3;
    health = Math.max(0, Math.floor(health));
    save.setEngineHealth(this.carId, health);

    // === ACHIEVEMENTS ===
    this.checkAchievements(won, totalTime);

    // === HIDDEN ACHIEVEMENTS ===
    await this.checkHiddenAchievements(won, totalTime, this.physicsScene.topSpeed);

    // === DAILY CHALLENGE ===
    const weather = save.getWeather() || 'clear';
    const challengeResult = {
      won,
      totalTime,
      raceMode: this.raceMode,
      nitrousUsed: this.nitrousUsed,
      reactionTime: this.reactionTime,
      topSpeedKmh: Math.max(speedKmh, topSpeedKmh),
      split60ft: (this.physicsScene.splitTimes || {})['60ft']?.time ?? null,
      isCareer: Boolean(activeCareerStageId),
      weather,
    };

    const challengeCompleted = await checkChallengeCompletion(challengeResult);
    if (challengeCompleted) {
      const streak = await completeChallenge();
      const challengeReward = getChallengeReward();
      const streakBonus = getStreakBonus(streak);
      const bonusReward = Math.floor(challengeReward.reward * streakBonus);
      const bonusRep = Math.floor(challengeReward.repReward * streakBonus);

      save.setMoney(save.getMoney() + bonusReward);
      addReputation(bonusRep);

      this.challengeCompleted = true;
      this.challengeBonusReward = bonusReward;
      this.challengeBonusRep = bonusRep;
      this.challengeStreak = streak;
    }

    // Show results
    const gameState = getGameState();
    gameState.recordRaceResult(won, this.raceMode, totalTime);

    this.showResultsPanel(
      totalTime,
      this.physicsScene.topSpeed,
      this.reactionTime,
      reward,
      repReward,
      isNewBest,
      this.physicsScene.splitTimes,
      won,
      aiTopSpeedKmh
    );
  }

  checkAchievements(won, totalTime) {
    const state = {
      totalRaces: save.getTotalRaces(),
      totalWins: save.getTotalWins(),
      bestQuarterTime: save.getBestQuarterTime(),
      bestReactionTime: save.getBestReactionTime(),
      currentWinStreak: save.getWinStreak(),
      careerCompleted: getCareerProgress().length >= (this.cache.json.get('races')?.career?.series?.length || 16),
      tournamentWins: save.getTournamentWins(),
      totalUpgradesInstalled: save.getTotalUpgradesInstalled(),
      ownedCarCount: save.getOwnedCarIds().length,
      totalCarsAvailable: this.registry.get('parts').cars.length,
      hasTuned: save.getHasTuned(),
      hasCustomPaint: save.getHasCustomPaint(),
      money: save.getMoney(),
      reputation: getReputation(),
      secretFound: save.getSecretRaceUnlocked(),
    };

    if (!this.unlockedAchievements) this.unlockedAchievements = [];
    const unlockedIds = save.getUnlockedAchievements();

    for (const achievement of ACHIEVEMENTS) {
      if (unlockedIds.includes(achievement.id)) continue;
      if (checkAchievementConditions(achievement.id, state)) {
        save.unlockAchievement(achievement.id);
        if (achievement.reward?.money) {
          save.addMoney(achievement.reward.money);
        }
        if (achievement.reward?.rep) {
          addReputation(achievement.reward.rep);
        }
        this.unlockedAchievements.push(achievement);
        if (this.sfx) this.sfx.achievement();
      }
    }
  }

  restartRace() {
    if (this.countdownEvent) {
      this.countdownEvent.remove();
      this.countdownEvent = null;
    }

    this.raceStarted = false;
    this.falseStart = false;
    this.reactionTime = null;
    this.raceFinished = false;
    this.raceStartTime = null;
    this.unlockedAchievements = [];
    this.challengeCompleted = false;
    this.tireTemp = 0;
    this.antiLagCharge = 0;
    this.brakeLaunchCharge = 0;
    this.lastShiftTime = 0;
    this.pointerThrottleDown = false;
    this.pointerBrakeDown = false;
    this.pointerBurnoutDown = false;
    this.pointerTwoStepDown = false;
    this.prevShiftUpDown = false;
    this.prevShiftDownPressed = false;
    this.queuedReplayShift = false;

    if (this.touchControls) {
      this.touchControls.resetState();
      this.touchControls.setModalHidden(false);
    }

    this.countdown = 3;
    this.countdownText.setText('3');
    this.countdownText.setColor('#facc15');
    this.countdownText.setScale(1);
    this.countdownText.setAlpha(1);
    this.countdownEvent = this.time.addEvent({
      delay: 1000, callback: this.updateCountdown, callbackScope: this, loop: true
    });

    if (this.retryButton) { this.retryButton.destroy(); this.retryButton = null; }
    if (this.resultsContainer) { this.resultsContainer.destroy(); this.resultsContainer = null; }
    if (this.timeSlipModal) { this.timeSlipModal.destroy(true); this.timeSlipModal = null; }

    this.car.x = this.startDistance;
    if (this.physicsScene) {
      this.physicsScene.traction = this.baseTraction;
      this.physicsScene.reset();
    }
    if (this.aiCar) {
      this.aiCar.destroy();
      this.aiCar = null;
    }
    this.aiPhysics = null;
    this.aiNitrousActive = false;
    this.aiShiftTimer = 0;
    this.aiReactionTimer = 0;
    this.aiSpeedFinishTime = null;

    if (this.burnoutHintText) {
      this.burnoutHintText.setVisible(true);
      this.burnoutHintText.setText(
        this.isRollRace
          ? 'ROLLING START AT 60 KM/H  •  SLAM GAS ON GREEN!'
          : 'HOLD BRAKE + GAS TO STAGE  •  RELEASE BRAKE ON GREEN!'
      );
      this.burnoutHintText.setColor('#38bdf8');
    }

    if (this.engineAudio) { this.engineAudio.stop(); this.engineAudio.start(); }
    if (this.raceTrack) {
      this.raceTrack.setCountdown(3);
      this.raceTrack.drawFinishLine(this.isSpeedRace ? Infinity : this.finishDistance);
      this.raceTrack.update(this.startDistance, 0, false, false, this.startDistance, 0, false, false, 0);
    }
    this.updateProgressBar(0, 0);
    if (this.gapText) this.gapText.setText('');

    if (this.raceHud) {
      this.raceHud.update({
        rpm: this.physicsScene?.idleRPM || 900,
        redline: this.physicsScene?.redline || 7000,
        speedKmh: 0,
        gearIndex: 0,
        turboMultiplier: 1,
        nitrousActive: false,
        elapsedTime: 0,
        engineTemp: 190,
        oilTemp: 185,
        transTemp: 175,
        wheelspin: false,
        split60ft: null,
        split330ft: null,
        split18mi: null,
      });
    }

    this.nitrousActive = false;
    this.nitrousUsed = false;
    this.startTimer = true;
  }

  showResultsPanel(totalTime, topSpeed, reactionTime, reward, repReward, isNewBest, splitTimes, won, aiTopSpeedKmh = 0) {
    if (this.resultsContainer) this.resultsContainer.destroy();
    if (this.touchControls) {
      this.touchControls.resetState();
      this.touchControls.setModalHidden(true);
    }
    this.resultsContainer = this.add.container(0, 0).setDepth(1200);
    
    const { width, height } = this.cameras.main;
    const panelW = Math.min(600, width - 24);
    const panelH = Math.min(490, height - 36);
    const panelCy = Math.round(height / 2);

    // Dim backdrop covering whole canvas so clicks cannot pass through
    const backdrop = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.72).setInteractive();
    this.resultsContainer.add(backdrop);
    
    const bg = this.add.rectangle(width / 2, panelCy, panelW, panelH, 0x060b18, 0.96);
    this.resultsContainer.add(bg);
    
    const border = this.add.graphics();
    border.lineStyle(2, this.isSecretVaultRace ? 0xfacc15 : 0x334155, 1);
    border.strokeRoundedRect(width / 2 - panelW / 2, panelCy - panelH / 2, panelW, panelH, 12);
    this.resultsContainer.add(border);
    
    const personalBest = getPersonalBest(this.raceMode);
    const winStreak = save.getWinStreak();
    
    const trapKmh = Math.round((topSpeed || 0) * 3.6);
    const trapMph = Math.round((topSpeed || 0) * 2.237);
    const isNarrow = panelW < 500;
    const eventTitle = this.isSecretVaultRace
      ? '💰 SECRET VAULT HEIST'
      : `${this.raceConfig.name} Result`;
    const speedLine = this.isTopSpeedRace
      ? `YOUR TOP: ${trapKmh} KM/H  vs  RIVAL: ${Math.round(aiTopSpeedKmh)} KM/H`
      : `ET: ${totalTime.toFixed(3)}s  |  Trap: ${trapKmh} KM/H (${trapMph} MPH)`;
    const texts = [
      { text: eventTitle, color: '#facc15', size: isNarrow ? '20px' : '24px' },
      { text: '', color: '#fff', size: '12px' },
      // Win/Loss
      { text: won ? (this.isSecretVaultRace ? '💰 JACKPOT VICTORY!' : '🏆 YOU WON!') : `💀 ${this.rival.name} WON`, color: won ? '#22c55e' : '#ef4444', size: isNarrow ? '24px' : '28px', bold: true },
      { text: '', color: '#fff', size: '10px' },
      { text: speedLine, color: '#fff', size: isNarrow ? '15px' : '18px' },
      { text: `60ft: ${splitTimes && splitTimes['60ft']?.time ? splitTimes['60ft'].time.toFixed(3) : '---'}s  |  330ft: ${splitTimes && splitTimes['330ft']?.time ? splitTimes['330ft'].time.toFixed(3) : '---'}s  |  1/8mi: ${splitTimes && splitTimes['1/8mi']?.time ? splitTimes['1/8mi'].time.toFixed(3) : '---'}s`, color: '#38bdf8', size: isNarrow ? '11px' : '13px' },
      { text: `Reaction: ${reactionTime !== null ? reactionTime.toFixed(3) : 'N/A'}s  |  Payout: $${reward.toLocaleString()}  |  Rep: +${repReward}`, color: '#22c55e', size: isNarrow ? '12px' : '14px' },
    ];
    
    if (winStreak >= 3) {
      texts.push({ text: `🔥 ${winStreak} Win Streak!`, color: '#f59e0b', size: '15px', bold: true });
    }
    
    if (isNewBest) {
      texts.push({ text: '⭐ NEW PERSONAL BEST!', color: '#facc15', size: '16px', bold: true });
    } else if (personalBest !== null) {
      texts.push({ text: `Best: ${personalBest.toFixed(3)}s`, color: '#94a3b8', size: '13px' });
    }
    
    const taunt = getTaunt(this.rival, won ? 'lose' : 'win');
    texts.push({ text: `"${taunt}" - ${this.rival.name}`, color: '#94a3b8', size: '12px', italic: true });
    
    // Daily challenge completion
    if (this.challengeCompleted) {
      texts.push({ text: '', color: '#fff', size: '8px' });
      texts.push({ text: `🌟 DAILY CHALLENGE COMPLETE!`, color: '#a855f7', size: '14px', bold: true });
      texts.push({ text: `Bonus: $${this.challengeBonusReward} | Rep: +${this.challengeBonusRep}`, color: '#22c55e', size: '12px' });
      if (this.challengeStreak >= 3) {
        texts.push({ text: `🔥 ${this.challengeStreak} Day Streak!`, color: '#f59e0b', size: '12px', bold: true });
      }
    }
    
    let yPos = panelCy - panelH / 2 + 26;
    texts.forEach((item) => {
      const txt = this.add.text(width / 2, yPos, item.text, {
        fontSize: item.size,
        fontFamily: parseInt(item.size, 10) >= 20 ? '"Racing Sans One", "Chakra Petch", sans-serif' : '"Chakra Petch", sans-serif',
        fontStyle: item.bold ? 'bold' : (item.italic ? 'italic' : 'normal'),
        color: item.color
      }).setOrigin(0.5);
      this.resultsContainer.add(txt);
      yPos += item.text === '' ? 6 : parseInt(item.size, 10) + 6;
    });

    // Achievement notifications
    if (this.unlockedAchievements && this.unlockedAchievements.length > 0) {
      this.unlockedAchievements.slice(0, 2).forEach((ach) => {
        const achW = Math.min(300, panelW - 36);
        const achBg = this.add.graphics();
        achBg.fillStyle(0xa855f7, 0.9);
        achBg.fillRoundedRect(width / 2 - achW / 2, yPos, achW, 28, 6);
        this.resultsContainer.add(achBg);

        const achText = this.add.text(width / 2, yPos + 14, `${ach.icon} ${ach.name}`, {
          fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff'
        }).setOrigin(0.5);
        this.resultsContainer.add(achText);
        yPos += 34;
      });
    }

    // Official Thermal-Paper Drag Time Slip button
    const slipY = Math.min(yPos + 10, panelCy + panelH / 2 - 96);
    const slipBtn = this.add.text(width / 2, slipY, 'VIEW OFFICIAL TIME SLIP', {
      fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#0a0f1d',
      backgroundColor: '#f8fafc', padding: { x: 14, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    slipBtn.on('pointerdown', () => this.showTimeSlipModal({
      totalTime, trapKmh, trapMph, reactionTime, splitTimes, won
    }));
    this.resultsContainer.add(slipBtn);

    // Responsive 4 action buttons with full-box hit areas
    const btnY = panelCy + panelH / 2 - 58;
    const btnGap = 10;
    const btnW = Math.min(115, Math.floor((panelW - 32 - btnGap * 3) / 4));
    const totalBtnW = btnW * 4 + btnGap * 3;
    const btnStartX = width / 2 - totalBtnW / 2;
    const btnH = 42;

    const addResultBtn = (index, label, fillColor, borderColor, textColor, onClick) => {
      const bx = btnStartX + index * (btnW + btnGap);
      const gfx = this.add.graphics();
      gfx.fillStyle(fillColor, 0.94);
      gfx.fillRoundedRect(bx, btnY, btnW, btnH, 8);
      if (borderColor) {
        gfx.lineStyle(1.5, borderColor, 1);
        gfx.strokeRoundedRect(bx, btnY, btnW, btnH, 8);
      }
      const hit = this.add.rectangle(bx + btnW / 2, btnY + btnH / 2, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });
      const txt = this.add.text(bx + btnW / 2, btnY + btnH / 2, label, {
        fontSize: isNarrow ? '13px' : '15px',
        fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: textColor,
      }).setOrigin(0.5);
      hit.on('pointerdown', onClick);
      hit.on('pointerover', () => gfx.setAlpha(0.8));
      hit.on('pointerout', () => gfx.setAlpha(1));
      this.resultsContainer.add([gfx, hit, txt]);
    };

    if (this.isTournamentRace) {
      addResultBtn(0, 'BRACKET ▶', 0x7e22ce, 0xc084fc, '#ffffff', () => {
        if (this.engineAudio) this.engineAudio.stop();
        this.scene.start('TournamentScene');
      });
    } else {
      addResultBtn(0, 'Retry', 0x0284c7, 0x38bdf8, '#ffffff', () => this.restartRace());
    }
    addResultBtn(1, 'Shop', 0x0f172a, 0x334155, '#facc15', () => {
      if (this.engineAudio) this.engineAudio.stop();
      this.scene.start('ShopScene', { tab: 'parts' });
    });
    addResultBtn(2, 'Garage', 0x0f172a, 0x334155, '#22c55e', () => {
      if (this.engineAudio) this.engineAudio.stop();
      this.scene.start('GarageScene');
    });
    addResultBtn(3, 'Menu', 0x0f172a, 0x334155, '#38bdf8', () => {
      if (this.engineAudio) this.engineAudio.stop();
      this.scene.start('MenuScene');
    });
  }

  // === KONAMI CODE HANDLER ===
  async onKonamiCode() {
    const alreadyUnlocked = await getKonamiUnlocked();
    if (alreadyUnlocked) {
      this.showNotification('🌟 Golden paint already unlocked!', '#facc15');
      return;
    }
    await setKonamiUnlocked(true);
    this.showNotification('🌟 KONAMI CODE! Golden car paint unlocked!', '#facc15');
    if (this.sfx) this.sfx.achievement();

    // Apply golden paint to car visual
    if (this.raceTrack && this.raceTrack.carVisual) {
      this.raceTrack.setCustomCarColor(0xffd700);
    }
  }

  // === HIDDEN ACHIEVEMENTS ===
  async checkHiddenAchievements(won, totalTime, topSpeed) {
    const weather = save.getWeather() || 'clear';
    const timeOfDay = save.getTimeOfDay() || 'day';

    // Speed Demon: reach 300 km/h (topSpeed is in m/s)
    const topSpeedKmh = topSpeed * 3.6;
    if (topSpeedKmh >= 300) {
      const unlocked = isHiddenAchievementUnlocked('speed_demon');
      if (!unlocked) {
        unlockHiddenAchievement('speed_demon');
        this.showNotification('🏆 Hidden: Speed Demon - Reached 300 km/h!', '#facc15');
        if (this.sfx) this.sfx.achievement();
      }
    }

    // Night Racer: win 5 races at night
    if (won && (timeOfDay === 'night' || timeOfDay === 'sunset')) {
      addNightWin();
      const nightWins = save.getNightWins();
      if (nightWins >= 5) {
        const unlocked = isHiddenAchievementUnlocked('night_racer');
        if (!unlocked) {
          unlockHiddenAchievement('night_racer');
          this.showNotification('🏆 Hidden: Night Racer - Won 5 races at night!', '#facc15');
          if (this.sfx) this.sfx.achievement();
        }
      }
    }

    // Weather Master: win in all weather types
    if (won) {
      addWeatherWin(weather);
      const weatherWins = save.getWeatherWins();
      const weatherTypes = ['clear', 'rain', 'fog', 'night'];
      const allWeatherWon = Array.isArray(weatherWins) && weatherTypes.every(w => weatherWins.includes(w));
      if (allWeatherWon) {
        const unlocked = isHiddenAchievementUnlocked('weather_master');
        if (!unlocked) {
          unlockHiddenAchievement('weather_master');
          this.showNotification('🏆 Hidden: Weather Master - Won in all weather types!', '#facc15');
          if (this.sfx) this.sfx.achievement();
        }
      }
    }

    // Track all-time top speed
    setAllTimeTopSpeed(topSpeedKmh);
  }

  // === SOCIAL SHARING ===
  shareRaceResult(totalTime, won, topSpeed) {
    const topSpeedKmh = (topSpeed * 3.6).toFixed(0);
    const carName = this.parts?.cars?.find(c => c.id === this.carId)?.name || 'Unknown';
    const modeName = this.raceConfig?.name || 'Race';

    const shareText = `🏎️ Drag Racing\n${modeName}: ${totalTime.toFixed(2)}s\n${won ? '🏆 WIN' : '💀 LOSS'} | ${topSpeedKmh} km/h\nCar: ${carName}`;

    // Try Web Share API first
    if (navigator.share) {
      navigator.share({
        title: 'Drag Racing Result',
        text: shareText,
      }).catch(() => {
        // Fallback to clipboard
        this.copyToClipboard(shareText);
      });
    } else {
      // Fallback: render as canvas image and download
      this.renderShareImage(totalTime, won, topSpeedKmh, carName, modeName);
    }
  }

  copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
      this.showNotification('Result copied to clipboard!', '#38bdf8');
    }).catch(() => {
      this.showNotification('Failed to copy result', '#ef4444');
    });
  }

  renderShareImage(totalTime, won, topSpeedKmh, carName, modeName) {
    // Create a canvas texture for sharing
    const canvas = this.game.canvas;
    const ctx = canvas.getContext('2d');

    // Create a temporary canvas for the share image
    const shareCanvas = document.createElement('canvas');
    shareCanvas.width = 600;
    shareCanvas.height = 400;
    const sctx = shareCanvas.getContext('2d');

    // Background
    const gradient = sctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, '#0a0f1d');
    gradient.addColorStop(1, '#1e1b4b');
    sctx.fillStyle = gradient;
    sctx.fillRect(0, 0, 600, 400);

    // Title
    sctx.fillStyle = '#facc15';
    sctx.font = 'bold 28px Arial';
    sctx.textAlign = 'center';
    sctx.fillText('🏎️ DRAG RACING', 300, 50);

    // Mode
    sctx.fillStyle = '#38bdf8';
    sctx.font = '18px Arial';
    sctx.fillText(modeName, 300, 90);

    // Result
    sctx.fillStyle = won ? '#22c55e' : '#ef4444';
    sctx.font = 'bold 36px Arial';
    sctx.fillText(won ? '🏆 WIN' : '💀 LOSS', 300, 150);

    // Time
    sctx.fillStyle = '#ffffff';
    sctx.font = 'bold 24px Arial';
    sctx.fillText(`${totalTime.toFixed(2)}s`, 300, 200);

    // Speed
    sctx.fillStyle = '#e2e8f0';
    sctx.font = '16px Arial';
    sctx.fillText(`Top Speed: ${topSpeedKmh} km/h`, 300, 240);

    // Car
    sctx.fillStyle = '#94a3b8';
    sctx.font = '14px Arial';
    sctx.fillText(`Car: ${carName}`, 300, 280);

    // Footer
    sctx.fillStyle = '#475569';
    sctx.font = '12px Arial';
    sctx.fillText('Play Drag Racing!', 300, 350);

    // Download as PNG
    shareCanvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `drag-racing-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // Show notification toast
  showNotification(message, color) {
    const { width } = this.cameras.main;
    const notif = this.add.text(width / 2, 80, message, {
      fontSize: '16px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: color || '#facc15',
      backgroundColor: '#0f172a',
      padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({
      targets: notif,
      alpha: 1,
      duration: 300,
      yoyo: true,
      repeat: 1,
      onComplete: () => notif.destroy()
    });
  }

  // Authentic thermal-paper drag strip Official Time Slip modal
  showTimeSlipModal({ totalTime, trapKmh, trapMph, reactionTime, splitTimes, won }) {
    if (this.timeSlipModal) {
      this.timeSlipModal.destroy(true);
      this.timeSlipModal = null;
    }
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;
    const modal = this.add.container(0, 0).setDepth(1300);
    this.timeSlipModal = modal;

    const backdrop = this.add.rectangle(cx, cy, width, height, 0x000000, 0.78).setInteractive();
    backdrop.on('pointerdown', () => {
      modal.destroy(true);
      this.timeSlipModal = null;
    });
    modal.add(backdrop);

    const w = 320;
    const h = 390;
    const paper = this.add.graphics();
    paper.fillStyle(0xf8fafc, 1);
    paper.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 4);
    paper.lineStyle(2, 0x0f172a, 1);
    paper.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 4);
    modal.add(paper);

    const fmt = (v, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : '---');
    const lines = [
      '==============================',
      '   STREET RACING: DRAGWAY     ',
      '     OFFICIAL TIME SLIP       ',
      '==============================',
      `EVENT : ${(this.raceConfig?.name || '1/4 MILE').toUpperCase()}`,
      `CAR   : ${(this.carDefinition?.name || 'STREET CAR').slice(0, 20)}`,
      `RIVAL : ${(this.rival?.name || 'RIVAL').slice(0, 20)}`,
      '------------------------------',
      `R/T      : ${reactionTime !== null ? fmt(reactionTime, 3) + ' s' : 'N/A'}`,
      `60 FT    : ${fmt(splitTimes?.['60ft']?.time, 3)} s`,
      `330 FT   : ${fmt(splitTimes?.['330ft']?.time, 3)} s`,
      `1/8 MI   : ${fmt(splitTimes?.['1/8mi']?.time, 3)} s`,
      '------------------------------',
      `FINAL ET : ${fmt(totalTime, 3)} s`,
      `TRAP SPD : ${trapKmh} KM/H (${trapMph} MPH)`,
      '==============================',
      won ? '   *** LANE 1 WINNER ***      ' : '   *** LANE 2 WINNER ***      ',
      '==============================',
    ];

    modal.add(this.add.text(cx, cy - 12, lines.join('\n'), {
      fontSize: '12px',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      color: '#0f172a',
      lineSpacing: 4,
      align: 'left',
    }).setOrigin(0.5));

    const closeBtn = this.add.text(cx, cy + h / 2 - 22, 'CLOSE TIME SLIP', {
      fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
      backgroundColor: '#0f172a', padding: { x: 14, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => {
      modal.destroy(true);
      this.timeSlipModal = null;
    });
    modal.add(closeBtn);
  }
}

