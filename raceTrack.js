// RaceTrack - Environment renderer for the drag strip
// Renders sky gradient, parallax layers, track floodlights, asphalt strip,
// checkered finish line, authentic drag Christmas tree, stylized pixel sports cars,
// particle effects (exhaust smoke, tire smoke, nitrous flames, rain), speed lines, and screen shake.
// Supports dynamic tracks, time of day, weather effects, reduced motion mode,
// sprite-based cars with wheel rotation and suspension animation,
// and post-processing effects (bloom, motion blur, chromatic aberration).

import { getTrack, getSkyColors, getParallaxPositions, drawParallaxLayer, getWeatherEffect } from './tracks.js';
import { createPixelCarTexture, getCarStyleForId, CAR_TEX_MULT } from './pixelArt.js';

// Cars are drawn bigger on the strip for a chunky Pixel Car Racer feel.
const CAR_DISPLAY_SCALE = 1.7;

export class RaceTrack {
  constructor(scene) {
    this.scene = scene;
    this.container = null;
    this.bulbs = {};
    this.carVisual = null;
    this.opponentCarVisual = null;
    this.flameSprite = null;
    this.roadY = 280;
    this.particles = [];
    this.speedLines = null;
    this.stars = null;
    this.reducedMotion = false;
    
    // Track environment
    this.trackId = 'city';
    this.timeOfDay = 'day';
    this.weatherId = 'clear';
    
    // Parallax layers
    this.parallaxGraphics = [];
    this.distanceTraveled = 0;
    
    // Weather overlay
    this.weatherOverlay = null;
    this.rainParticles = null;
    
    // Car sprite animation
    this.wheelRotation = 0;
    this.suspensionOffset = 0;
    this.lastThrottle = 0;
    
    // Post-processing effects
    this.bloomEnabled = false;
    this.motionBlurEnabled = false;
    this.chromaticAberrationEnabled = false;
    this.bloomOverlay = null;
    this.motionBlurGraphics = null;
    
    // Object pooling for particles
    this.particlePool = [];
  }

  setReducedMotion(enabled) {
    this.reducedMotion = enabled;
  }

  setTrack(trackId) {
    this.trackId = trackId;
  }

  setTimeOfDay(timeOfDay) {
    this.timeOfDay = timeOfDay;
  }

  setWeather(weatherId) {
    this.weatherId = weatherId;
  }

  setBloom(enabled) {
    this.bloomEnabled = enabled;
    if (this.bloomOverlay) {
      this.bloomOverlay.setVisible(enabled);
    }
  }

  setMotionBlur(enabled) {
    this.motionBlurEnabled = enabled;
    if (this.motionBlurGraphics) {
      this.motionBlurGraphics.setVisible(enabled);
    }
  }

  setChromaticAberration(enabled) {
    this.chromaticAberrationEnabled = enabled;
  }

  setCarColor(color) {
    // Store custom car color for golden paint unlock
    this.customCarColor = color;
    // Recreate car visual with new color
    if (this.carVisual) {
      this.carVisual.destroy();
      this.createCarVisual();
    }
  }

  create(startDistance, finishDistance, carRef) {
    const { width, height } = this.scene.cameras.main;
    const isPortraitMobile = width < 640;
    this.roadY = isPortraitMobile ? Math.round(Phaser.Math.Clamp(height * 0.36, 280, 395)) : 280;
    this.container = this.scene.add.container(0, 0);
    this.startDistance = startDistance;
    this.finishDistance = finishDistance;
    this.carRef = carRef;

    const track = getTrack(this.trackId);
    const skyColors = getSkyColors(this.trackId, this.timeOfDay);

    // 1. Sky & Horizon with dynamic colors
    const sky = this.scene.add.graphics();
    sky.fillGradientStyle(skyColors.top, skyColors.top, skyColors.top, skyColors.bottom, 1);
    sky.fillRect(0, 0, width, this.roadY - 40);
    this.container.add(sky);

    // 1b. Animated Stars in the sky (only for night/sunset/sunrise)
    if (track.hasStars && (this.timeOfDay === 'night' || this.timeOfDay === 'sunset' || this.timeOfDay === 'sunrise')) {
      this.stars = this.scene.add.graphics();
      for (let i = 0; i < 60; i++) {
        const sx = Math.random() * width;
        const sy = Math.random() * (this.roadY - 60);
        const sr = Math.random() * 1.5 + 0.5;
        const sa = Math.random() * 0.5 + 0.3;
        this.stars.fillStyle(0xffffff, sa);
        this.stars.fillCircle(sx, sy, sr);
      }
      this.container.add(this.stars);
    }

    // 2. Parallax scrolling layers (replaces static skyline)
    this.createParallaxLayers(track, width, height);

    // 3. Track Barrier & Stadium Floodlight Towers
    const barrier = this.scene.add.graphics();
    // Stadium floodlight poles + soft diagonal cones onto the asphalt strip
    const floodSpacing = Math.max(220, Math.floor(width / 4));
    for (let x = 110; x < width - 40; x += floodSpacing) {
      barrier.fillStyle(0x1e293b, 1);
      barrier.fillRect(x, this.roadY - 148, 6, 110);
      barrier.fillStyle(0xe0f2fe, 0.95);
      barrier.fillRect(x - 10, this.roadY - 152, 26, 6);
      barrier.fillStyle(0xe0f2fe, 0.05);
      barrier.fillTriangle(x - 8, this.roadY - 146, x + 14, this.roadY - 146, x + 95, this.roadY + 86);
      barrier.fillTriangle(x - 8, this.roadY - 146, x - 90, this.roadY + 86, x + 95, this.roadY + 86);
    }
    barrier.fillStyle(0x334155, 1);
    barrier.fillRect(0, this.roadY - 42, width, 14); // guard rail
    barrier.fillStyle(0x64748b, 1);
    barrier.fillRect(0, this.roadY - 45, width, 4); // rail lip
    this.container.add(barrier);

    // 4. Asphalt Drag Strip with track-specific colors + lower pit apron
    const road = this.scene.add.graphics();
    // Pit-lane apron below track so tall mobile screens blend cleanly into HUD
    road.fillGradientStyle(0x0b1222, 0x0b1222, 0x040711, 0x040711, 1);
    road.fillRect(0, this.roadY + 90, width, Math.max(80, height - (this.roadY + 90)));
    road.lineStyle(1, 0x1e293b, 0.45);
    for (let ay = this.roadY + 125; ay < height; ay += 40) {
      road.lineBetween(0, ay, width, ay);
    }

    road.fillStyle(track.roadColor, 1);
    road.fillRect(0, this.roadY - 30, width, 120);

    // Red & white rumble strips at top and bottom edge of track
    const rumbleSize = 25;
    for (let x = 0; x < width; x += rumbleSize * 2) {
      road.fillStyle(track.rumbleRed, 1);
      road.fillRect(x, this.roadY - 30, rumbleSize, 6);
      road.fillRect(x, this.roadY + 84, rumbleSize, 6);
      road.fillStyle(track.rumbleWhite, 1);
      road.fillRect(x + rumbleSize, this.roadY - 30, rumbleSize, 6);
      road.fillRect(x + rumbleSize, this.roadY + 84, rumbleSize, 6);
    }

    // Burnout rubber skid marks on launch box
    road.fillStyle(0x09090b, 0.7);
    road.fillRect(startDistance - 30, this.roadY + 8, 90, 8);
    road.fillRect(startDistance - 30, this.roadY + 36, 90, 8);

    // Starting Line
    road.fillStyle(0xffffff, 0.9);
    road.fillRect(startDistance - 4, this.roadY - 24, 8, 108);

    this.container.add(road);

    // 4b. High-speed scrolling lane dashes & guardrail posts (gives visceral speed feel)
    this.roadMotionGraphics = this.scene.add.graphics();
    this.roadScrollOffset = 0;
    this.pitchAngle = 0;
    this.container.add(this.roadMotionGraphics);

    // 5. Checkered Finish Line
    this.finishGraphics = this.scene.add.graphics();
    this.drawFinishLine(finishDistance);
    this.container.add(this.finishGraphics);

    // 6. Authentic Drag Racing Christmas Tree Staging Light
    this.createChristmasTree(startDistance - 50, this.roadY - 145);

    // 7. Visual Stylized Car Sprite (Player) with wheel rotation
    this.createCarVisual();

    // 8. Opponent Car (AI)
    this.createOpponentCarVisual();

    // 9. Speed Lines & Nitrous Edge Vignette
    this.speedLines = this.scene.add.graphics();
    this.speedLines.setVisible(false);
    this.container.add(this.speedLines);

    this.nitrousVignette = this.scene.add.graphics().setDepth(90).setScrollFactor(0);
    this.container.add(this.nitrousVignette);

    // 10. Weather overlay
    this.createWeatherOverlay();

    // 11. Post-processing effects
    this.createPostProcessingEffects();
  }

  createParallaxLayers(track, width, height) {
    this.parallaxGraphics = [];
    const baseY = this.roadY - 40;
    
    track.parallaxLayers.forEach((layer, index) => {
      const g = this.scene.add.graphics();
      drawParallaxLayer(g, { ...layer, offset: 0 }, width, baseY);
      this.container.addAt(g, index + 1); // Insert after sky
      this.parallaxGraphics.push(g);
    });
  }

  updateParallaxLayers(speed) {
    if (!this.parallaxGraphics.length || speed <= 0.01) return;

    // Update distance traveled every frame so visual speed stays exact even when throttled
    this.distanceTraveled += speed * 0.5;

    const { width } = this.scene.cameras.main;
    if (width < 640) {
      this._parallaxFrame = ((this._parallaxFrame || 0) + 1) % 2;
      if (this._parallaxFrame !== 0) return;
    }

    const baseY = this.roadY - 40;
    const positions = getParallaxPositions(this.trackId, this.distanceTraveled);

    this.parallaxGraphics.forEach((g, index) => {
      if (index < positions.length) {
        g.clear();
        drawParallaxLayer(g, positions[index], width, baseY);
      }
    });
  }

  createWeatherOverlay() {
    const weather = getWeatherEffect(this.weatherId);
    
    // Weather overlay for visibility effects
    this.weatherOverlay = this.scene.add.graphics();
    if (weather.overlayColor && weather.overlayAlpha > 0) {
      const { width, height } = this.scene.cameras.main;
      this.weatherOverlay.fillStyle(weather.overlayColor, weather.overlayAlpha);
      this.weatherOverlay.fillRect(0, 0, width, height);
    }
    this.container.add(this.weatherOverlay);
    
    // Rain particles
    if (weather.particles === 'rain' && !this.reducedMotion) {
      this.rainParticles = this.scene.add.graphics();
      this.container.add(this.rainParticles);
    }
  }

  updateWeather() {
    if (!this.rainParticles || this.reducedMotion) return;
    
    const { width, height } = this.scene.cameras.main;
    this.rainParticles.clear();
    
    // Draw rain particles using object pooling concept
    this.rainParticles.lineStyle(1, 0x8888ff, 0.6);
    for (let i = 0; i < 50; i++) {
      const x = (Math.random() * width + this.distanceTraveled * 0.3) % width;
      const y = Math.random() * height;
      const len = 10 + Math.random() * 15;
      this.rainParticles.lineBetween(x, y, x - 2, y + len);
    }
  }

  createPostProcessingEffects() {
    // Bloom overlay for headlight/taillight glow
    this.bloomOverlay = this.scene.add.graphics();
    this.bloomOverlay.setVisible(this.bloomEnabled);
    this.container.add(this.bloomOverlay);
    
    // Motion blur effect
    this.motionBlurGraphics = this.scene.add.graphics();
    this.motionBlurGraphics.setVisible(this.motionBlurEnabled);
    this.container.add(this.motionBlurGraphics);
  }

  updateBloom(carX, opponentX) {
    if (!this.bloomEnabled || !this.bloomOverlay) return;
    
    this.bloomOverlay.clear();
    
    // Headlight glow (player)
    if (this.carVisual && Number.isFinite(carX)) {
      const headlightX = carX + 42;
      const headlightY = this.roadY + 24;
      this.bloomOverlay.fillStyle(0xfde047, 0.15);
      this.bloomOverlay.fillCircle(headlightX, headlightY, 20);
      this.bloomOverlay.fillStyle(0xffffff, 0.1);
      this.bloomOverlay.fillCircle(headlightX, headlightY, 10);
    }
    
    // Taillight glow (player)
    if (this.carVisual && Number.isFinite(carX)) {
      const taillightX = carX - 42;
      const taillightY = this.roadY + 22;
      this.bloomOverlay.fillStyle(0xef4444, 0.15);
      this.bloomOverlay.fillCircle(taillightX, taillightY, 15);
    }
    
    // Headlight glow (opponent)
    if (this.opponentCarVisual && Number.isFinite(opponentX)) {
      const headlightX = opponentX + 42;
      const headlightY = this.roadY + 64;
      this.bloomOverlay.fillStyle(0xfde047, 0.15);
      this.bloomOverlay.fillCircle(headlightX, headlightY, 20);
      this.bloomOverlay.fillStyle(0xffffff, 0.1);
      this.bloomOverlay.fillCircle(headlightX, headlightY, 10);
    }
    
    // Taillight glow (opponent)
    if (this.opponentCarVisual && Number.isFinite(opponentX)) {
      const taillightX = opponentX - 42;
      const taillightY = this.roadY + 62;
      this.bloomOverlay.fillStyle(0xef4444, 0.15);
      this.bloomOverlay.fillCircle(taillightX, taillightY, 15);
    }
  }

  updateMotionBlur(speedRatio) {
    if (!this.motionBlurEnabled || !this.motionBlurGraphics || speedRatio < 0.3) {
      if (this.motionBlurGraphics) {
        this.motionBlurGraphics.clear();
      }
      return;
    }
    
    const { width, height } = this.scene.cameras.main;
    this.motionBlurGraphics.clear();
    
    // Horizontal motion blur lines
    const intensity = (speedRatio - 0.3) * 0.2;
    this.motionBlurGraphics.lineStyle(1, 0xffffff, intensity);
    for (let i = 0; i < 10; i++) {
      const y = Math.random() * height;
      const x = Math.random() * width;
      const len = 20 + speedRatio * 50;
      this.motionBlurGraphics.lineBetween(x, y, x + len, y);
    }
  }

  drawFinishLine(finishX) {
    if (!this.finishGraphics) return;
    this.finishGraphics.clear();
    if (!Number.isFinite(finishX) || finishX > this.scene.cameras.main.width + 100) return;
    const sq = 12;
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 2; col++) {
        const isWhite = (row + col) % 2 === 0;
        this.finishGraphics.fillStyle(isWhite ? 0xffffff : 0x000000, 0.95);
        this.finishGraphics.fillRect(finishX + col * sq - sq, this.roadY - 24 + row * sq, sq, sq);
      }
    }
  }

  createChristmasTree(x, y) {
    const g = this.scene.add.graphics();
    // Steel post & backplate
    g.fillStyle(0x0f172a, 1);
    g.fillRect(x + 10, y + 10, 8, 160); // post
    g.fillStyle(0x1e293b, 1);
    g.fillRoundedRect(x, y, 28, 140, 4); // shield box
    g.lineStyle(2, 0x475569, 1);
    g.strokeRoundedRect(x, y, 28, 140, 4);
    this.container.add(g);

    // Bulbs (Pre-stage blue, Stage blue, Amber 1, Amber 2, Amber 3, Green, Red)
    const bulbY = [y + 12, y + 28, y + 46, y + 64, y + 82, y + 104, y + 124];
    const bulbKeys = ['prestage', 'stage', 'amber1', 'amber2', 'amber3', 'green', 'red'];
    const colors = [0x38bdf8, 0x38bdf8, 0xfacc15, 0xfacc15, 0xfacc15, 0x22c55e, 0xef4444];

    bulbKeys.forEach((key, i) => {
      const cy = bulbY[i];
      // Left and right pair of lamps
      const leftBulb = this.scene.add.circle(x + 8, cy, 4, 0x1f2937);
      const rightBulb = this.scene.add.circle(x + 20, cy, 4, 0x1f2937);
      this.container.add([leftBulb, rightBulb]);
      this.bulbs[key] = { left: leftBulb, right: rightBulb, onColor: colors[i] };
    });

    // Default: light up Pre-stage and Stage to indicate car is staged
    this.setBulb('prestage', true);
    this.setBulb('stage', true);
  }

  setBulb(key, on) {
    const b = this.bulbs[key];
    if (!b) return;
    const color = on ? b.onColor : 0x1f2937;
    b.left.setFillStyle(color);
    b.right.setFillStyle(color);
  }

  setCountdown(amberIndex) {
    this.setBulb('amber1', amberIndex <= 3);
    this.setBulb('amber2', amberIndex <= 2);
    this.setBulb('amber3', amberIndex <= 1);
    this.setBulb('green', false);
    this.setBulb('red', false);
  }

  setGreen() {
    this.setBulb('amber1', false);
    this.setBulb('amber2', false);
    this.setBulb('amber3', false);
    this.setBulb('green', true);
    this.setBulb('red', false);
  }

  setFalseStart() {
    this.setBulb('green', false);
    this.setBulb('red', true);
  }

  createCarVisual() {
    if (this.carRef) {
      this.carRef.setVisible(false);
    }
    this.carVisual = this.scene.add.container(this.startDistance, this.roadY + 14).setScale(CAR_DISPLAY_SCALE);

    const g = this.scene.add.graphics();
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(0, 16, 92, 16);
    if (this.customUnderglowHex !== null && this.customUnderglowHex !== undefined) {
      g.fillStyle(this.customUnderglowHex, 0.3);
      g.fillEllipse(0, 16, 98, 18);
      g.fillStyle(this.customUnderglowHex, 0.9);
      g.fillRoundedRect(-36, 13, 72, 3, 1.5);
    }
    this.carVisual.add(g);

    const carColor = this.customCarColor || 0xd97706;
    const style = this.customBodyStyle || getCarStyleForId(this.scene?.carId || 1);
    const wheelColor = this.customWheelColor || '#94a3b8';
    const spoilerId = this.customSpoilerId || 'none';
    const texKey = createPixelCarTexture(this.scene, style, carColor, 2, wheelColor, spoilerId);
    if (texKey) {
      const carSprite = this.scene.add.image(0, -1, texKey).setOrigin(0.5).setScale(1 / CAR_TEX_MULT);
      this.carVisual.add(carSprite);
    }

    // Exhaust Backfire Flame Sprite
    this.flameGraphics = this.scene.add.graphics();
    this.carVisual.add(this.flameGraphics);
  }

  drawWheels(graphics, rotation) {
    graphics.clear();
    // Wheel positions
    const wheelPositions = [
      { x: -24, y: 11 }, // rear
      { x: 24, y: 11 },  // front
    ];
    
    wheelPositions.forEach(pos => {
      // Tire
      graphics.fillStyle(0x0f172a, 1);
      graphics.fillCircle(pos.x, pos.y, 10);
      // Rim
      graphics.fillStyle(0x94a3b8, 1);
      graphics.fillCircle(pos.x, pos.y, 6);
      // Spokes (rotating)
      graphics.lineStyle(1, 0x64748b, 1);
      for (let i = 0; i < 4; i++) {
        const angle = rotation + (i * Math.PI / 2);
        const x1 = pos.x + Math.cos(angle) * 3;
        const y1 = pos.y + Math.sin(angle) * 3;
        const x2 = pos.x + Math.cos(angle) * 6;
        const y2 = pos.y + Math.sin(angle) * 6;
        graphics.lineBetween(x1, y1, x2, y2);
      }
      // Center cap
      graphics.fillStyle(0x0284c7, 1);
      graphics.fillCircle(pos.x, pos.y, 2);
    });
  }

  createOpponentCarVisual() {
    this.opponentCarVisual = this.scene.add.container(this.startDistance, this.roadY + 72).setScale(CAR_DISPLAY_SCALE);

    const g = this.scene.add.graphics();
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(0, 16, 92, 16);
    this.opponentCarVisual.add(g);

    const boss = this.scene?.pinkSlipBoss || null;
    const isSecretVan = Boolean(this.scene?.isSecretVaultRace);
    const rivalStyles = ['ek9', 's13', 'rx7', 'e46', 'hellcat', 'gtr', 'c8z06', 'porsche911', 'huracan', 'valkyrie'];
    const rivalColors = [0xdc2626, 0x7c3aed, 0x059669, 0x2563eb, 0xea580c, 0xe11d48, 0x0284c7, 0xd97706];
    const rivalIdx = Math.abs(Math.floor((this.scene?.rival?.requiredRep || 0) / 50));
    const style = isSecretVan ? 'armored_van' : (boss ? boss.bodyStyle : (rivalStyles[rivalIdx % rivalStyles.length] || 'gtr'));
    const color = isSecretVan ? 0xfacc15 : (boss ? boss.paintColor : (rivalColors[rivalIdx % rivalColors.length] || 0xdc2626));
    const wheelColor = isSecretVan ? '#78350f' : (boss ? boss.wheelColor : '#94a3b8');

    const texKey = createPixelCarTexture(this.scene, style, color, 2, wheelColor);
    if (texKey) {
      this.opponentCarVisual.add(this.scene.add.image(0, -1, texKey).setOrigin(0.5).setScale(1 / CAR_TEX_MULT));
    }

    // Opponent flame
    this.opponentFlameGraphics = this.scene.add.graphics();
    this.opponentCarVisual.add(this.opponentFlameGraphics);
  }

  // Ghost car for replay racing
  createGhostCarVisual() {
    this.ghostCarVisual = this.scene.add.container(this.startDistance, this.roadY + 14).setScale(CAR_DISPLAY_SCALE);
    this.ghostCarVisual.setAlpha(0.45);

    const style = this.customBodyStyle || getCarStyleForId(this.scene?.carId || 1);
    const texKey = createPixelCarTexture(this.scene, style, 0x38bdf8, 2);
    if (texKey) {
      this.ghostCarVisual.add(this.scene.add.image(0, -1, texKey).setOrigin(0.5).setScale(1 / CAR_TEX_MULT));
    }

    // Ghost flame
    this.ghostFlameGraphics = this.scene.add.graphics();
    this.ghostCarVisual.add(this.ghostFlameGraphics);
  }

  setGhostCarPosition(x, nitrousActive) {
    if (!this.ghostCarVisual) return;
    if (Number.isFinite(x)) {
      this.ghostCarVisual.setX(x);
    }

    // Ghost flames
    if (this.ghostFlameGraphics) {
      this.ghostFlameGraphics.clear();
      if (nitrousActive) {
        this.ghostFlameGraphics.fillStyle(0x38bdf8, 0.5);
        this.ghostFlameGraphics.fillTriangle(-44, 4, -44 - 20, 3, -44, 8);
      }
    }
  }

  destroyGhostCar() {
    if (this.ghostCarVisual) {
      this.ghostCarVisual.destroy();
      this.ghostCarVisual = null;
    }
    if (this.ghostFlameGraphics) {
      this.ghostFlameGraphics.destroy();
      this.ghostFlameGraphics = null;
    }
  }

  update(carX, throttle, nitrousActive, isRevLimiter, opponentX, opponentThrottle, opponentNitrous, opponentRevLimiter, speedRatio) {
    if (this.carVisual && Number.isFinite(carX)) {
      this.carVisual.setX(carX);
    }
    
    // Update wheel rotation based on speed
    this.wheelRotation += speedRatio * 0.3;
    if (this.wheelGraphics) {
      this.drawWheels(this.wheelGraphics, this.wheelRotation);
    }
    
    // Update opponent wheel rotation
    if (this.opponentWheelGraphics) {
      this.wheelRotation += (speedRatio * 0.8) * 0.3;
      this.drawOpponentWheels(this.opponentWheelGraphics, this.wheelRotation);
    }
    
    // Suspension & launch wheelie squat animation
    const throttleDelta = throttle - this.lastThrottle;
    this.suspensionOffset += throttleDelta * 2.2;
    this.suspensionOffset *= 0.88;
    this.suspensionOffset = Phaser.Math.Clamp(this.suspensionOffset, -2.5, 2.5);
    this.lastThrottle = throttle;

    const targetPitch = throttle > 0.7 ? -(nitrousActive ? 3.2 : (speedRatio < 0.35 ? 2.6 : 1.1)) : 0;
    this.pitchAngle = (this.pitchAngle || 0) * 0.86 + targetPitch * 0.14;

    if (this.carVisual) {
      this.carVisual.setY(this.roadY + 14 + this.suspensionOffset);
      this.carVisual.setAngle(this.reducedMotion ? 0 : this.pitchAngle);
    }

    // High-speed scrolling lane dashes & guardrail posts (skip redundant redraws when stationary)
    if (this.roadMotionGraphics && (speedRatio > 0.001 || !this._roadDrawnOnce)) {
      this._roadDrawnOnce = true;
      const { width } = this.scene.cameras.main;
      this.roadScrollOffset = ((this.roadScrollOffset || 0) + (speedRatio * 26)) % 80;
      this.roadMotionGraphics.clear();
      this.roadMotionGraphics.fillStyle(0xffffff, 0.36);
      for (let x = -this.roadScrollOffset; x < width + 80; x += 80) {
        this.roadMotionGraphics.fillRect(x, this.roadY + 41, 36, 3);
      }
      this.roadMotionGraphics.fillStyle(0x94a3b8, 0.45);
      for (let x = -(this.roadScrollOffset * 1.2) % 96; x < width + 96; x += 96) {
        this.roadMotionGraphics.fillRect(x, this.roadY - 43, 4, 15);
      }
    }

    // Nitrous Cyan Edge Vignette Glow
    if (this.nitrousVignette) {
      if (nitrousActive && !this.reducedMotion) {
        this._vignetteActive = true;
        this.nitrousVignette.clear();
        const { width, height } = this.scene.cameras.main;
        const pulse = 0.14 + Math.sin(this.scene.time.now * 0.03) * 0.05;
        this.nitrousVignette.fillStyle(0x38bdf8, pulse);
        this.nitrousVignette.fillRect(0, 0, width, 18);
        this.nitrousVignette.fillRect(0, height - 18, width, 18);
        this.nitrousVignette.fillRect(0, 0, 18, height);
        this.nitrousVignette.fillRect(width - 18, 0, 18, height);
      } else if (this._vignetteActive) {
        this._vignetteActive = false;
        this.nitrousVignette.clear();
      }
    }

    // Render exhaust flames on nitrous, rev limiter cut, or high boost
    if (this.flameGraphics) {
      this.flameGraphics.clear();
      if (nitrousActive || isRevLimiter || (throttle > 0.8 && Math.random() < 0.22)) {
        const flameLen = nitrousActive ? (30 + Math.random() * 10) : (isRevLimiter ? 24 : 15);
        const flameColor = nitrousActive ? 0x38bdf8 : 0xf97316;
        this.flameGraphics.fillStyle(flameColor, 0.92);
        this.flameGraphics.fillTriangle(-44, 4, -44 - flameLen, 3, -44, 9);
        this.flameGraphics.fillStyle(0xffffff, 0.96);
        this.flameGraphics.fillTriangle(-44, 5, -44 - flameLen * 0.48, 4, -44, 8);
      }
    }

    // Update opponent car position
    if (this.opponentCarVisual && Number.isFinite(opponentX)) {
      this.opponentCarVisual.setX(opponentX);
    }
    // Opponent flames
    if (this.opponentFlameGraphics) {
      this.opponentFlameGraphics.clear();
      if (opponentNitrous || opponentRevLimiter || (opponentThrottle > 0.8 && Math.random() < 0.2)) {
        const flameLen = opponentNitrous ? 28 : (opponentRevLimiter ? 22 : 14);
        const flameColor = opponentNitrous ? 0x38bdf8 : 0xf97316;
        this.opponentFlameGraphics.fillStyle(flameColor, 0.9);
        this.opponentFlameGraphics.fillTriangle(-44, 4, -44 - flameLen, 3, -44, 8);
        this.opponentFlameGraphics.fillStyle(0xffffff, 0.95);
        this.opponentFlameGraphics.fillTriangle(-44, 5, -44 - flameLen * 0.45, 4, -44, 7);
      }
    }

    // Update parallax layers
    this.updateParallaxLayers(speedRatio * 100);

    // Speed lines effect at high speed or nitrous (disabled in reduced motion, lighter on mobile)
    if (this.speedLines && !this.reducedMotion) {
      if (speedRatio > 0.45 || nitrousActive) {
        this.speedLines.clear();
        this.speedLines.setVisible(true);
        const { width, height } = this.scene.cameras.main;
        const isMobile = width < 640;
        const intensity = nitrousActive ? 1.0 : Math.min(1, (speedRatio - 0.45) * 2);
        const maxLines = isMobile ? (nitrousActive ? 12 : 8) : (nitrousActive ? 24 : 16);
        const lineCount = Math.floor(intensity * maxLines);
        for (let i = 0; i < lineCount; i++) {
          const ly = Math.random() * height;
          const lx = Math.random() * width;
          const ll = 35 + intensity * 95;
          const alpha = intensity * (nitrousActive ? 0.5 : 0.36);
          this.speedLines.lineStyle(nitrousActive ? 2 : 1, nitrousActive ? 0x7dd3fc : 0x38bdf8, alpha);
          this.speedLines.lineBetween(lx, ly, lx - ll, ly);
        }
      } else if (this.speedLines.visible) {
        this.speedLines.clear();
        this.speedLines.setVisible(false);
      }
    } else if (this.speedLines && this.reducedMotion && this.speedLines.visible) {
      this.speedLines.setVisible(false);
    }

    // Update weather effects
    this.updateWeather();

    // Update post-processing effects (only when enabled)
    if (this.bloomEnabled) this.updateBloom(carX, opponentX);
    if (this.motionBlurEnabled) this.updateMotionBlur(speedRatio);
  }

  setCustomCarColor(color) {
    if (typeof color === 'string' && color.startsWith('#')) {
      this.customCarColor = parseInt(color.slice(1), 16);
    } else if (typeof color === 'number') {
      this.customCarColor = color;
    }
  }

  spawnBurnoutSmoke(carX) {
    if (this.reducedMotion || !this.scene) return;
    const smokeX = (carX ?? (this.carVisual ? this.carVisual.x : 100)) - 26 + (Math.random() - 0.5) * 14;
    const smokeY = this.roadY + 28 + (Math.random() - 0.5) * 6;
    const radius = 6 + Math.random() * 8;
    const puff = this.scene.add.circle(smokeX, smokeY, radius, 0xe2e8f0, 0.55).setDepth(30);
    this.scene.tweens.add({
      targets: puff,
      x: smokeX - 24 - Math.random() * 26,
      y: smokeY - 18 - Math.random() * 20,
      scale: 2.2,
      alpha: 0,
      duration: 550,
      ease: 'Cubic.easeOut',
      onComplete: () => puff.destroy()
    });
  }

  // Crisp exhaust spark pop on gear shifts & launch
  spawnShiftSparks(carX, color = 0xfacc15) {
    if (this.reducedMotion || !this.scene) return;
    const baseX = (carX ?? (this.carVisual ? this.carVisual.x : 100)) - 44;
    const baseY = this.roadY + 26;
    for (let i = 0; i < 8; i++) {
      const spark = this.scene.add.rectangle(baseX, baseY, 5, 2, i % 2 === 0 ? color : 0xffffff, 0.95).setDepth(45);
      this.scene.tweens.add({
        targets: spark,
        x: baseX - 24 - Math.random() * 48,
        y: baseY + (Math.random() - 0.5) * 28,
        alpha: 0,
        duration: 240 + Math.random() * 140,
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  }

  // Victory confetti burst at the finish line
  spawnVictoryConfetti() {
    if (this.reducedMotion || !this.scene) return;
    const { width, height } = this.scene.cameras.main;
    const colors = [0xfacc15, 0x38bdf8, 0x22c55e, 0xec4899, 0xffffff];
    for (let i = 0; i < 42; i++) {
      const cx = width * (0.15 + Math.random() * 0.7);
      const cy = 40 + Math.random() * 80;
      const piece = this.scene.add.rectangle(cx, cy, 7, 4, colors[i % colors.length], 0.95).setDepth(240);
      this.scene.tweens.add({
        targets: piece,
        x: cx + (Math.random() - 0.5) * 180,
        y: Math.min(height - 40, cy + 260 + Math.random() * 240),
        angle: (Math.random() - 0.5) * 720,
        alpha: 0,
        duration: 1200 + Math.random() * 700,
        ease: 'Quad.easeOut',
        onComplete: () => piece.destroy()
      });
    }
  }

  // Dynamic camera punch on launch, perfect shift, or nitrous hit
  pulseCameraZoom(targetZoom = 1.03, duration = 220) {
    if (this.reducedMotion || !this.scene?.cameras?.main) return;
    const cam = this.scene.cameras.main;
    this.scene.tweens.killTweensOf(cam);
    this.scene.tweens.add({
      targets: cam,
      zoom: targetZoom,
      duration: Math.floor(duration * 0.4),
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => cam.setZoom(1),
    });
  }

  // Trigger screen shake on shift or rev limiter (disabled in reduced motion)
  shakeScreen(intensity = 3, duration = 150) {
    if (!this.reducedMotion) {
      this.scene.cameras.main.shake(duration, intensity * 0.01);
    }
  }

  destroy() {
    if (this.container) {
      this.container.destroy(true);
      this.container = null;
    }
    if (this.carVisual) {
      this.carVisual.destroy(true);
      this.carVisual = null;
    }
    if (this.opponentCarVisual) {
      this.opponentCarVisual.destroy(true);
      this.opponentCarVisual = null;
    }
    this.destroyGhostCar();
    this.roadMotionGraphics = null;
    this.nitrousVignette = null;
    this.speedLines = null;
    this.stars = null;
    this.finishGraphics = null;
    this.flameGraphics = null;
    this.opponentFlameGraphics = null;
    this.bloomOverlay = null;
    this.motionBlurGraphics = null;
    this.rainParticles = null;
    this.weatherOverlay = null;
    this.bulbs = {};
    this.particles = [];
    this.parallaxGraphics = [];
    this.particlePool = [];
  }
}
