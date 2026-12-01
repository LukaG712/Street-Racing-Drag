// GarageWorkshop - Automotive workshop & showroom environment
// Renders industrial garage interior, neon lights, toolboxes, tire racks,
// hydraulic lift, polished checkered floor, and illuminated showcase pedestal.

import { createPixelCarTexture, getCarStyleForId } from './pixelArt.js';

export class GarageWorkshop {
  constructor(scene) {
    this.scene = scene;
    this.container = null;
    this.carVisual = null;
    this.pedestalY = 350;
  }

  create() {
    const { width, height } = this.scene.cameras.main;
    this.container = this.scene.add.container(0, 0);
    const isMobile = width < 760;
    const wallHeight = isMobile ? 255 : Math.max(300, Math.floor(height * 0.52));
    this.pedestalY = wallHeight + 36;

    // 1. Garage Back Wall (Dark Industrial Slate & Metal Pillars)
    const wall = this.scene.add.graphics();
    wall.fillGradientStyle(0x090d16, 0x090d16, 0x111827, 0x1f2937, 1);
    wall.fillRect(0, 0, width, wallHeight);

    // Vertical structural steel pillars
    wall.fillStyle(0x0f172a, 1);
    const pillarSpacing = Math.max(160, Math.floor(width / 7));
    for (let x = 40; x < width; x += pillarSpacing) {
      wall.fillRect(x, 0, 16, wallHeight);
      wall.fillStyle(0x334155, 1);
      wall.fillRect(x + 2, 0, 2, wallHeight); // highlight edge
      wall.fillStyle(0x0f172a, 1);
    }

    // Overhead Industrial Neon Light Tubes + soft showroom light cones
    const lightW = 120;
    for (let x = 90; x < width - 100; x += pillarSpacing) {
      // Soft downward showroom light cone
      wall.fillStyle(0x38bdf8, 0.045);
      wall.fillTriangle(x + 10, 24, x + lightW - 10, 24, x + lightW + 30, wallHeight);
      wall.fillTriangle(x + 10, 24, x - 30, wallHeight, x + lightW + 30, wallHeight);
      // Light housing
      wall.fillStyle(0x1e293b, 1);
      wall.fillRect(x, 15, lightW, 10);
      // Glowing neon tube
      wall.fillStyle(0xe0f2fe, 0.95);
      wall.fillRect(x + 6, 20, lightW - 12, 4);
    }

    // Garage Banner Sign (sits below the 48px header bar)
    const signY = isMobile ? 64 : 52;
    const signW = Math.min(310, width - 36);
    wall.fillStyle(0x030712, 0.9);
    wall.fillRoundedRect(width / 2 - signW / 2, signY, signW, 36, 8);
    wall.lineStyle(2, 0x38bdf8, 0.8);
    wall.strokeRoundedRect(width / 2 - signW / 2, signY, signW, 36, 8);
    this.container.add(wall);

    const signText = this.scene.add.text(width / 2, signY + 18, 'STREET RACING: GARAGE', {
      fontSize: isMobile ? '16px' : '18px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: '#facc15',
      letterSpacing: 1
    }).setOrigin(0.5);
    this.container.add(signText);

    // 2. Workshop Props (Toolbox, Tire Racks, Hydraulic Lift)
    this.drawWorkshopProps(wallHeight);

    // 3. Polished Workshop Floor (Perspective Grid & Reflections)
    const floor = this.scene.add.graphics();
    floor.fillGradientStyle(0x111827, 0x111827, 0x030712, 0x030712, 1);
    floor.fillRect(0, wallHeight, width, height - wallHeight);

    // Floor edge safety line (Yellow/Black hazard stripe)
    const stripeW = 20;
    for (let x = 0; x < width; x += stripeW * 2) {
      floor.fillStyle(0xfacc15, 1); // Yellow
      floor.fillRect(x, wallHeight - 4, stripeW, 4);
      floor.fillStyle(0x18181b, 1); // Black
      floor.fillRect(x + stripeW, wallHeight - 4, stripeW, 4);
    }

    // Perspective floor tile grid lines
    floor.lineStyle(1, 0x1e293b, 0.45);
    for (let y = wallHeight + 25; y < height; y += 32) {
      floor.lineBetween(0, y, width, y);
    }
    for (let x = 0; x < width; x += 80) {
      floor.lineBetween(x, wallHeight, x + (x - width / 2) * 0.4, height);
    }
    this.container.add(floor);

    // 4. Center Turntable / Car Showcase Pedestal with animated neon ring pulse
    const centerX = width / 2;
    const pedestalGlow = this.scene.add.ellipse(centerX, this.pedestalY + 18, 270, 44, 0x0284c7, 0.28);
    this.container.add(pedestalGlow);
    this.scene.tweens.add({
      targets: pedestalGlow,
      alpha: { from: 0.18, to: 0.42 },
      scaleX: { from: 0.96, to: 1.04 },
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const pedestal = this.scene.add.graphics();
    // Dark metal turntable disc
    pedestal.fillStyle(0x1e293b, 1);
    pedestal.fillEllipse(centerX, this.pedestalY + 12, 224, 34);
    pedestal.lineStyle(2, 0x38bdf8, 0.9);
    pedestal.strokeEllipse(centerX, this.pedestalY + 12, 224, 34);
    pedestal.lineStyle(1, 0xfacc15, 0.35);
    pedestal.strokeEllipse(centerX, this.pedestalY + 12, 196, 26);
    this.container.add(pedestal);

    // 5. Showcase Car Container
    this.carVisual = this.scene.add.container(centerX, this.pedestalY);
    this.container.add(this.carVisual);
    this.renderCarVisual();
  }

  drawWorkshopProps(wallY) {
    const props = this.scene.add.graphics();
    // Red Tool Chest (left side)
    const toolX = 70;
    const toolY = wallY - 85;
    props.fillStyle(0xdc2626, 1); // Snap-on red
    props.fillRoundedRect(toolX, toolY, 80, 85, 4);
    props.fillStyle(0x991b1b, 1);
    props.fillRect(toolX + 4, toolY + 4, 72, 12); // top tray
    // Chrome drawer handles
    props.fillStyle(0xe2e8f0, 1);
    for (let d = 0; d < 4; d++) {
      props.fillRect(toolX + 16, toolY + 24 + d * 14, 48, 3);
    }

    // Tire Stack (right of toolbox)
    const tireX = toolX + 105;
    const tireY = wallY - 14;
    for (let t = 0; t < 3; t++) {
      props.fillStyle(0x18181b, 1);
      props.fillRoundedRect(tireX, tireY - t * 20, 44, 18, 4);
      props.fillStyle(0x38bdf8, 1); // rim center
      props.fillCircle(tireX + 22, tireY - t * 20 + 9, 4);
    }

    // Engine Stand with V8 block (right side)
    const { width } = this.scene.cameras.main;
    const engX = width - 150;
    props.fillStyle(0x2563eb, 1); // blue engine hoist stand
    props.fillRect(engX + 20, wallY - 70, 8, 70); // vertical post
    props.fillRect(engX, wallY - 10, 48, 10); // base legs
    // Silver engine block
    props.fillStyle(0x94a3b8, 1);
    props.fillRoundedRect(engX + 10, wallY - 82, 36, 26, 3);
    props.fillStyle(0x475569, 1);
    props.fillRect(engX + 14, wallY - 86, 10, 4); // intake runners
    props.fillRect(engX + 30, wallY - 86, 10, 4);

    this.container.add(props);
  }

  renderCarVisual(color = 0xd97706, carId = 1, customStyle = null, wheelColor = '#94a3b8', spoilerId = 'none', underglowHex = null) {
    if (!this.carVisual) return;
    this.carVisual.removeAll(true);

    const style = customStyle || getCarStyleForId(carId);
    const texKey = createPixelCarTexture(this.scene, style, color, 3, wheelColor, spoilerId);

    // Glossy showroom floor mirror reflection underneath turntable
    if (texKey) {
      const refl = this.scene.add.image(0, 42, texKey).setOrigin(0.5).setFlipY(true).setAlpha(0.18);
      this.carVisual.add(refl);
    }

    // Shadow & Neon Underglow + Showroom Headlight/Taillight Halos
    const shadow = this.scene.add.graphics();
    shadow.fillStyle(0x000000, 0.58);
    shadow.fillEllipse(0, 22, 140, 20);
    if (underglowHex !== null && underglowHex !== undefined) {
      shadow.fillStyle(underglowHex, 0.32);
      shadow.fillEllipse(0, 23, 152, 24);
      shadow.fillStyle(underglowHex, 0.9);
      shadow.fillRoundedRect(-54, 18, 108, 4, 2);
    }
    // Subtle showroom headlight beam cone + warm rear tail glow
    shadow.fillStyle(0xfef08a, 0.1);
    shadow.fillTriangle(64, 4, 148, -12, 148, 22);
    shadow.fillStyle(0xef4444, 0.14);
    shadow.fillCircle(-66, 4, 16);
    this.carVisual.add(shadow);

    if (texKey) {
      const sprite = this.scene.add.image(0, -2, texKey).setOrigin(0.5);
      this.carVisual.add(sprite);
    }
  }

  updateCar(carId, customPaint = null, customStyle = null, wheelColor = '#94a3b8', spoilerId = 'none', underglowHex = null) {
    // Distinct sporty colors based on car tier/id
    const colors = [
      0xd97706, // Amber Gold
      0x0284c7, // Sky Blue
      0xdc2626, // Crimson Red
      0x10b981, // Emerald Green
      0x8b5cf6, // Violet
      0xf59e0b, // Yellow Gold
      0x06b6d4, // Cyan
      0x64748b, // Silver Slate
      0xec4899, // Fuchsia
      0xffffff, // Alpine White
      0x18181b, // Midnight Black
      0x2563eb, // Apex Blue
      0xb91c1c, // Hellhound Red
      0x14b8a6, // Valkyrie Teal
      0xfacc15  // Pro-Mod Gold
    ];
    let color = colors[(carId - 1) % colors.length] || 0xd97706;
    if (typeof customPaint === 'string' && customPaint.startsWith('#')) {
      color = parseInt(customPaint.slice(1), 16);
    } else if (typeof customPaint === 'number') {
      color = customPaint;
    }
    this.renderCarVisual(color, carId, customStyle, wheelColor, spoilerId, underglowHex);
  }

  destroy() {
    if (this.container) {
      this.container.destroy(true);
      this.container = null;
    }
  }
}

