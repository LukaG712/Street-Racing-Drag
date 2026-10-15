// RaceTrack - Environment renderer for the drag strip
// Renders sky gradient, skyline silhouettes, track floodlights, asphalt strip,
// checkered finish line, authentic drag Christmas tree, and stylized pixel sports car.

export class RaceTrack {
  constructor(scene) {
    this.scene = scene;
    this.container = null;
    this.bulbs = {};
    this.carVisual = null;
    this.flameSprite = null;
    this.roadY = 280;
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
    this.container.add(road);

    // 5. Checkered Finish Line
    this.finishGraphics = this.scene.add.graphics();
    this.drawFinishLine(finishDistance);
    this.container.add(this.finishGraphics);

    // 6. Authentic Drag Racing Christmas Tree Staging Light
    this.createChristmasTree(startDistance - 50, this.roadY - 145);

    // 7. Visual Stylized Car Sprite
    this.createCarVisual();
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

  update(carX, throttle, nitrousActive, isRevLimiter) {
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
  }

  destroy() {
    if (this.container) {
      this.container.destroy();
      this.container = null;
    }
  }
}

