// RaceTrack - Environment renderer for the drag strip
// Renders sky gradient, skyline silhouettes, track floodlights, asphalt strip,
// checkered finish line, authentic drag Christmas tree, stylized pixel sports cars,
// particle effects (exhaust smoke, tire smoke, nitrous flames), speed lines, and screen shake.
// Supports reduced motion mode.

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
  }

  setReducedMotion(enabled) {
    this.reducedMotion = enabled;
  }

  create(startDistance, finishDistance, carRef) {
    const { width, height } = this.scene.cameras.main;
    this.container = this.scene.add.container(0, 0);
    this.startDistance = startDistance;
    this.finishDistance = finishDistance;
    this.carRef = carRef;

    // 1. Sky & Horizon
    const sky = this.scene.add.graphics();
    sky.fillGradientStyle(0x0a0e1a, 0x0a0e1a, 0x1e1b4b, 0x2e1065, 1);
    sky.fillRect(0, 0, width, this.roadY - 40);
    this.container.add(sky);

    // 1b. Animated Stars in the sky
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

    // 2. Distant City Skyline Silhouettes
    const skyline = this.scene.add.graphics();
    skyline.fillStyle(0x0f172a, 0.95);
    const buildings = [
      { x: 30, w: 70, h: 110 }, { x: 110, w: 90, h: 160 },
      { x: 210, w: 60, h: 90 }, { x: 280, w: 100, h: 190 },
      { x: 390, w: 80, h: 130 }, { x: 480, w: 120, h: 170 },
      { x: 610, w: 75, h: 100 }, { x: 700, w: 110, h: 180 },
      { x: 820, w: 85, h: 120 }, { x: 920, w: 95, h: 150 },
      { x: 1030, w: 130, h: 200 }, { x: 1180, w: 90, h: 130 },
      { x: 1280, w: 110, h: 170 }, { x: 1400, w: 140, h: 140 }
    ];
    buildings.forEach(b => {
      skyline.fillRect(b.x, (this.roadY - 40) - b.h, b.w, b.h);
      // Scattered glowing office windows
      skyline.fillStyle(0x38bdf8, 0.6);
      for (let r = 0; r < Math.floor(b.h / 24); r++) {
        for (let c = 0; c < Math.floor(b.w / 18); c++) {
          if ((b.x + r * 3 + c * 7) % 3 === 0) {
            skyline.fillRect(b.x + 6 + c * 16, (this.roadY - 40) - b.h + 8 + r * 22, 6, 9);
          }
        }
      }
      skyline.fillStyle(0x0f172a, 0.95);
    });
    this.container.add(skyline);

    // 3. Track Barrier & Stadium Light Posts
    const barrier = this.scene.add.graphics();
    barrier.fillStyle(0x334155, 1);
    barrier.fillRect(0, this.roadY - 42, width, 14); // guard rail
    barrier.fillStyle(0x64748b, 1);
    barrier.fillRect(0, this.roadY - 45, width, 4); // rail lip
    this.container.add(barrier);

    // 4. Asphalt Drag Strip
    const road = this.scene.add.graphics();
    road.fillStyle(0x18181b, 1); // Dark asphalt
    road.fillRect(0, this.roadY - 30, width, 120);

    // Red & white rumble strips at top and bottom edge of track
    const rumbleSize = 25;
    for (let x = 0; x < width; x += rumbleSize * 2) {
      road.fillStyle(0xef4444, 1); // Red
      road.fillRect(x, this.roadY - 30, rumbleSize, 6);
      road.fillRect(x, this.roadY + 84, rumbleSize, 6);
      road.fillStyle(0xffffff, 1); // White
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

    // Lane divider between player and opponent
    road.lineStyle(2, 0xffffff, 0.3);
    road.lineBetween(0, this.roadY + 42, width, this.roadY + 42);

    this.container.add(road);

    // 5. Checkered Finish Line
    this.finishGraphics = this.scene.add.graphics();
    this.drawFinishLine(finishDistance);
    this.container.add(this.finishGraphics);

    // 6. Authentic Drag Racing Christmas Tree Staging Light
    this.createChristmasTree(startDistance - 50, this.roadY - 145);

    // 7. Visual Stylized Car Sprite (Player)
    this.createCarVisual();

    // 8. Opponent Car (AI)
    this.createOpponentCarVisual();

    // 9. Speed Lines (hidden by default, shown at high speed)
    this.speedLines = this.scene.add.graphics();
    this.speedLines.setVisible(false);
    this.container.add(this.speedLines);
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
    // Hide the legacy plain red rectangle
    if (this.carRef) {
      this.carRef.setVisible(false);
    }
    this.carVisual = this.scene.add.container(this.startDistance, this.roadY + 20);

    const g = this.scene.add.graphics();
    // Car Shadow
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(0, 16, 88, 16);

    // Car Body - Sleek GT sports coupe
    g.fillStyle(0xd97706, 1); // Primary metallic amber / sports paint
    g.fillRoundedRect(-42, -10, 84, 22, 4); // main body chassis
    // Body highlight
    g.fillStyle(0xf59e0b, 0.4);
    g.fillRoundedRect(-40, -8, 80, 6, 2);
    // Cabin Greenhouse & Tinted Windows
    g.fillStyle(0x18181b, 0.95);
    g.fillRoundedRect(-18, -20, 40, 14, 3); // cockpit roof
    g.fillStyle(0x38bdf8, 0.7); // Windshield & side glass
    g.fillRoundedRect(-14, -18, 16, 10, 2);
    g.fillRoundedRect(4, -18, 14, 10, 2);

    // Aero: Front splitter and Rear GT wing
    g.fillStyle(0x18181b, 1);
    g.fillRect(36, 6, 10, 4); // front chin splitter
    g.fillRect(-42, -22, 6, 14); // wing support
    g.fillRect(-46, -24, 14, 4); // carbon rear wing

    // Headlight beam (front)
    g.fillStyle(0xffffff, 0.9);
    g.fillRect(38, -4, 4, 6);
    // Headlight glow
    g.fillStyle(0xfde047, 0.3);
    g.fillRect(38, -6, 6, 10);

    // Taillight (rear)
    g.fillStyle(0xef4444, 0.9);
    g.fillRect(-42, -2, 4, 4);

    // Dual Alloy Wheels
    g.fillStyle(0x0f172a, 1);
    g.fillCircle(-24, 11, 10); // rear tire
    g.fillCircle(24, 11, 10);  // front tire
    g.fillStyle(0x94a3b8, 1);
    g.fillCircle(-24, 11, 6);  // rear rim
    g.fillCircle(24, 11, 6);   // front rim
    g.fillStyle(0x0284c7, 1);
    g.fillCircle(-24, 11, 2);  // center cap
    g.fillCircle(24, 11, 2);

    this.carVisual.add(g);

    // Exhaust Backfire Flame Sprite
    this.flameGraphics = this.scene.add.graphics();
    this.carVisual.add(this.flameGraphics);
  }

  createOpponentCarVisual() {
    this.opponentCarVisual = this.scene.add.container(this.startDistance, this.roadY + 60);

    const g = this.scene.add.graphics();
    // Car Shadow
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(0, 16, 88, 16);

    // Opponent Car Body - Red sports car
    g.fillStyle(0xdc2626, 1); // Red paint
    g.fillRoundedRect(-42, -10, 84, 22, 4);
    // Body highlight
    g.fillStyle(0xf87171, 0.4);
    g.fillRoundedRect(-40, -8, 80, 6, 2);
    // Cabin
    g.fillStyle(0x18181b, 0.95);
    g.fillRoundedRect(-18, -20, 40, 14, 3);
    g.fillStyle(0x38bdf8, 0.7);
    g.fillRoundedRect(-14, -18, 16, 10, 2);
    g.fillRoundedRect(4, -18, 14, 10, 2);

    // Aero
    g.fillStyle(0x18181b, 1);
    g.fillRect(36, 6, 10, 4);
    g.fillRect(-42, -22, 6, 14);
    g.fillRect(-46, -24, 14, 4);

    // Headlight
    g.fillStyle(0xffffff, 0.9);
    g.fillRect(38, -4, 4, 6);
    g.fillStyle(0xfde047, 0.3);
    g.fillRect(38, -6, 6, 10);
    // Taillight
    g.fillStyle(0xef4444, 0.9);
    g.fillRect(-42, -2, 4, 4);

    // Wheels
    g.fillStyle(0x0f172a, 1);
    g.fillCircle(-24, 11, 10);
    g.fillCircle(24, 11, 10);
    g.fillStyle(0x94a3b8, 1);
    g.fillCircle(-24, 11, 6);
    g.fillCircle(24, 11, 6);
    g.fillStyle(0xef4444, 1);
    g.fillCircle(-24, 11, 2);
    g.fillCircle(24, 11, 2);

    this.opponentCarVisual.add(g);

    // Opponent flame
    this.opponentFlameGraphics = this.scene.add.graphics();
    this.opponentCarVisual.add(this.opponentFlameGraphics);
  }

  // Ghost car for replay racing
  createGhostCarVisual() {
    this.ghostCarVisual = this.scene.add.container(this.startDistance, this.roadY + 20);
    this.ghostCarVisual.setAlpha(0.4); // Semi-transparent

    const g = this.scene.add.graphics();
    // Ghost car body - ghostly white/blue
    g.fillStyle(0x94a3b8, 0.6);
    g.fillRoundedRect(-42, -10, 84, 22, 4);
    // Body highlight
    g.fillStyle(0x38bdf8, 0.3);
    g.fillRoundedRect(-40, -8, 80, 6, 2);
    // Cabin
    g.fillStyle(0x1e293b, 0.5);
    g.fillRoundedRect(-18, -20, 40, 14, 3);
    g.fillStyle(0x38bdf8, 0.3);
    g.fillRoundedRect(-14, -18, 16, 10, 2);
    g.fillRoundedRect(4, -18, 14, 10, 2);

    // Aero
    g.fillStyle(0x1e293b, 0.5);
    g.fillRect(36, 6, 10, 4);
    g.fillRect(-42, -22, 6, 14);
    g.fillRect(-46, -24, 14, 4);

    // Headlight
    g.fillStyle(0x38bdf8, 0.5);
    g.fillRect(38, -4, 4, 6);
    // Taillight
    g.fillStyle(0xef4444, 0.4);
    g.fillRect(-42, -2, 4, 4);

    // Wheels
    g.fillStyle(0x0f172a, 0.5);
    g.fillCircle(-24, 11, 10);
    g.fillCircle(24, 11, 10);
    g.fillStyle(0x64748b, 0.4);
    g.fillCircle(-24, 11, 6);
    g.fillCircle(24, 11, 6);

    this.ghostCarVisual.add(g);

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
    // Render exhaust flames on nitrous, rev limiter cut, or high boost
    if (this.flameGraphics) {
      this.flameGraphics.clear();
      if (nitrousActive || isRevLimiter || (throttle > 0.8 && Math.random() < 0.2)) {
        const flameLen = nitrousActive ? 28 : (isRevLimiter ? 22 : 14);
        const flameColor = nitrousActive ? 0x38bdf8 : 0xf97316; // blue NOS vs orange gas fire
        this.flameGraphics.fillStyle(flameColor, 0.9);
        this.flameGraphics.fillTriangle(-44, 4, -44 - flameLen, 3, -44, 8);
        this.flameGraphics.fillStyle(0xffffff, 0.95);
        this.flameGraphics.fillTriangle(-44, 5, -44 - flameLen * 0.45, 4, -44, 7);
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

    // Speed lines effect at high speed (disabled in reduced motion)
    if (this.speedLines && !this.reducedMotion) {
      this.speedLines.clear();
      if (speedRatio > 0.5) {
        this.speedLines.setVisible(true);
        const intensity = (speedRatio - 0.5) * 2; // 0 to 1
        const lineCount = Math.floor(intensity * 15);
        const { width, height } = this.scene.cameras.main;
        for (let i = 0; i < lineCount; i++) {
          const ly = Math.random() * height;
          const lx = Math.random() * width;
          const ll = 30 + intensity * 80;
          const alpha = intensity * 0.4;
          this.speedLines.lineStyle(1, 0x38bdf8, alpha);
          this.speedLines.lineBetween(lx, ly, lx - ll, ly);
        }
      } else {
        this.speedLines.setVisible(false);
      }
    } else if (this.speedLines && this.reducedMotion) {
      this.speedLines.setVisible(false);
    }

    // Twinkle stars
    if (this.stars && Math.random() < 0.1) {
      this.stars.clear();
      const { width } = this.scene.cameras.main;
      for (let i = 0; i < 60; i++) {
        const sx = Math.random() * width;
        const sy = Math.random() * (this.roadY - 60);
        const sr = Math.random() * 1.5 + 0.5;
        const sa = Math.random() * 0.5 + 0.3;
        this.stars.fillStyle(0xffffff, sa);
        this.stars.fillCircle(sx, sy, sr);
      }
    }
  }

  // Trigger screen shake on shift or rev limiter (disabled in reduced motion)
  shakeScreen(intensity = 3, duration = 150) {
    if (!this.reducedMotion) {
      this.scene.cameras.main.shake(duration, intensity * 0.01);
    }
  }

  destroy() {
    if (this.container) {
      this.container.destroy();
      this.container = null;
    }
    this.particles = [];
  }
}

