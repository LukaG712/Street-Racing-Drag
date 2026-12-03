// GarageWorkshop - Automotive workshop & showroom environment
// Renders industrial garage interior, neon lights, toolboxes, tire racks,
// polished reflective showroom floor, and illuminated showcase pedestal.
// Supports both full-width mobile hero stage and left-column desktop showroom layouts.

import { createPixelCarTexture, getCarStyleForId, CAR_TEX_MULT } from './pixelArt.js';

export class GarageWorkshop {
  constructor(scene) {
    this.scene = scene;
    this.container = null;
    this.carVisual = null;
    this.pedestalY = 230;
    this.carScale = 3.7;
    this.stageBounds = null;
  }

  create(opts = {}) {
    const { width, height } = this.scene.cameras.main;
    const isMobile = width < 820;

    const stageX = opts.stageX ?? 0;
    const stageY = opts.stageY ?? 52;
    const stageW = opts.stageW ?? width;
    const stageH = opts.stageH ?? (isMobile ? 210 : height - 112);
    const wallHeight = opts.wallHeight ?? Math.round(stageH * 0.62);
    const centerX = opts.centerX ?? Math.round(stageX + stageW / 2);
    this.pedestalY = opts.pedestalY ?? Math.round(stageY + wallHeight + Math.min(34, (stageH - wallHeight) * 0.44));
    this.carScale = opts.carScale ?? (isMobile ? 3.2 : 3.7);
    this.stageBounds = { x: stageX, y: stageY, w: stageW, h: stageH };

    this.container = this.scene.add.container(0, 0).setDepth(5);

    // 1. Garage Back Wall (Dark Industrial Slate & Metallic Pillars)
    const wall = this.scene.add.graphics();
    wall.fillGradientStyle(0x070b14, 0x070b14, 0x111a2e, 0x1e293b, 1);
    wall.fillRect(stageX, stageY, stageW, wallHeight);

    // Vertical structural steel pillars
    const pillarSpacing = Math.max(130, Math.floor(stageW / 4));
    for (let x = stageX + 32; x < stageX + stageW - 16; x += pillarSpacing) {
      wall.fillStyle(0x0b1222, 1);
      wall.fillRect(x, stageY, 14, wallHeight);
      wall.fillStyle(0x334155, 0.75);
      wall.fillRect(x + 2, stageY, 2, wallHeight);
    }

    // Overhead Industrial Neon Light Tubes + soft showroom light cones
    const lightW = Math.min(110, Math.floor(stageW * 0.24));
    const lightPositions = [
      stageX + stageW * 0.24 - lightW / 2,
      stageX + stageW * 0.76 - lightW / 2,
    ];
    lightPositions.forEach((lx) => {
      wall.fillStyle(0x38bdf8, 0.05);
      wall.fillTriangle(lx + 8, stageY + 14, lx + lightW - 8, stageY + 14, lx + lightW + 26, stageY + wallHeight);
      wall.fillTriangle(lx + 8, stageY + 14, lx - 26, stageY + wallHeight, lx + lightW + 26, stageY + wallHeight);
      wall.fillStyle(0x1e293b, 1);
      wall.fillRect(lx, stageY + 6, lightW, 8);
      wall.fillStyle(0xe0f2fe, 0.95);
      wall.fillRect(lx + 5, stageY + 9, lightW - 10, 3);
    });
    this.container.add(wall);

    // 2. Workshop Props (Toolbox, Tire Stack, Engine Stand)
    this.drawWorkshopProps(stageX, stageY + wallHeight, stageW);

    // 3. Polished Showroom Floor (Perspective Grid & Hazard Strip)
    const floorY = stageY + wallHeight;
    const floorH = Math.max(40, stageH - wallHeight);
    const floor = this.scene.add.graphics();
    floor.fillGradientStyle(0x0f172a, 0x0f172a, 0x040711, 0x040711, 1);
    floor.fillRect(stageX, floorY, stageW, floorH);

    // Yellow/Black safety hazard stripe along wall base
    const stripeW = 18;
    for (let x = stageX; x < stageX + stageW; x += stripeW * 2) {
      floor.fillStyle(0xfacc15, 0.88);
      floor.fillRect(x, floorY - 3, Math.min(stripeW, stageX + stageW - x), 3);
      floor.fillStyle(0x18181b, 1);
      if (x + stripeW < stageX + stageW) {
        floor.fillRect(x + stripeW, floorY - 3, Math.min(stripeW, stageX + stageW - (x + stripeW)), 3);
      }
    }

    // Subtle floor perspective tile lines
    floor.lineStyle(1, 0x1e293b, 0.42);
    for (let y = floorY + 22; y < stageY + stageH; y += 26) {
      floor.lineBetween(stageX, y, stageX + stageW, y);
    }
    for (let x = stageX; x <= stageX + stageW; x += 72) {
      const bottomX = Phaser.Math.Clamp(x + (x - centerX) * 0.32, stageX, stageX + stageW);
      floor.lineBetween(x, floorY, bottomX, stageY + stageH);
    }
    // Bottom hairline divider
    floor.lineStyle(1, 0x1e293b, 0.9);
    floor.lineBetween(stageX, stageY + stageH, stageX + stageW, stageY + stageH);
    this.container.add(floor);

    // 4. Illuminated Showroom Turntable with soft neon pulse
    const discW = isMobile ? 210 : 244;
    const discH = isMobile ? 30 : 36;
    const pedestalGlow = this.scene.add.ellipse(centerX, this.pedestalY + 14, discW + 46, discH + 12, 0x0284c7, 0.25);
    this.container.add(pedestalGlow);
    this.scene.tweens.add({
      targets: pedestalGlow,
      alpha: { from: 0.16, to: 0.38 },
      scaleX: { from: 0.96, to: 1.04 },
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const pedestal = this.scene.add.graphics();
    pedestal.fillStyle(0x131d33, 1);
    pedestal.fillEllipse(centerX, this.pedestalY + 11, discW, discH);
    pedestal.lineStyle(2, 0x38bdf8, 0.9);
    pedestal.strokeEllipse(centerX, this.pedestalY + 11, discW, discH);
    pedestal.lineStyle(1, 0xfacc15, 0.32);
    pedestal.strokeEllipse(centerX, this.pedestalY + 11, discW - 26, discH - 8);
    this.container.add(pedestal);

    // 5. Showcase Car Container
    this.carVisual = this.scene.add.container(centerX, this.pedestalY);
    this.container.add(this.carVisual);
    this.renderCarVisual();
  }

  drawWorkshopProps(stageX, wallY, stageW) {
    const props = this.scene.add.graphics();
    // Red Tool Chest (left side)
    const toolX = stageX + 20;
    const toolY = wallY - 68;
    props.fillStyle(0xdc2626, 0.92);
    props.fillRoundedRect(toolX, toolY, 60, 68, 4);
    props.fillStyle(0x991b1b, 1);
    props.fillRect(toolX + 4, toolY + 4, 52, 10);
    props.fillStyle(0xe2e8f0, 0.9);
    for (let d = 0; d < 4; d++) {
      props.fillRect(toolX + 12, toolY + 20 + d * 11, 36, 2.5);
    }

    // Tire Stack (right of toolbox)
    const tireX = toolX + 74;
    const tireY = wallY - 12;
    for (let t = 0; t < 3; t++) {
      props.fillStyle(0x18181b, 0.95);
      props.fillRoundedRect(tireX, tireY - t * 16, 34, 14, 3);
      props.fillStyle(0x38bdf8, 0.85);
      props.fillCircle(tireX + 17, tireY - t * 16 + 7, 3);
    }

    // Engine Stand with V8 block (right side)
    const engX = stageX + stageW - 76;
    props.fillStyle(0x2563eb, 0.92);
    props.fillRect(engX + 16, wallY - 58, 7, 58);
    props.fillRect(engX, wallY - 8, 40, 8);
    props.fillStyle(0x94a3b8, 0.95);
    props.fillRoundedRect(engX + 7, wallY - 68, 30, 22, 3);
    props.fillStyle(0x475569, 1);
    props.fillRect(engX + 10, wallY - 72, 8, 4);
    props.fillRect(engX + 24, wallY - 72, 8, 4);

    this.container.add(props);
  }

  renderCarVisual(color = 0xd97706, carId = 1, customStyle = null, wheelColor = '#94a3b8', spoilerId = 'none', underglowHex = null) {
    if (!this.carVisual) return;
    this.carVisual.removeAll(true);

    const style = customStyle || getCarStyleForId(carId);
    const texKey = createPixelCarTexture(this.scene, style, color, 4, wheelColor, spoilerId);
    const spriteScale = this.carScale / (4 * CAR_TEX_MULT);

    // Glossy showroom floor mirror reflection underneath turntable
    if (texKey) {
      const refl = this.scene.add.image(0, Math.round(38 * spriteScale), texKey)
        .setOrigin(0.5)
        .setScale(spriteScale)
        .setFlipY(true)
        .setAlpha(0.18);
      this.carVisual.add(refl);
    }

    // Shadow & Neon Underglow + Showroom Headlight/Taillight Halos
    const shadow = this.scene.add.graphics();
    shadow.fillStyle(0x000000, 0.58);
    shadow.fillEllipse(0, Math.round(20 * spriteScale), Math.round(136 * spriteScale), Math.round(18 * spriteScale));
    if (underglowHex !== null && underglowHex !== undefined) {
      shadow.fillStyle(underglowHex, 0.34);
      shadow.fillEllipse(0, Math.round(21 * spriteScale), Math.round(150 * spriteScale), Math.round(22 * spriteScale));
      shadow.fillStyle(underglowHex, 0.92);
      shadow.fillRoundedRect(Math.round(-52 * spriteScale), Math.round(16 * spriteScale), Math.round(104 * spriteScale), 4, 2);
    }
    // Subtle showroom headlight beam cone + warm rear tail glow
    shadow.fillStyle(0xfef08a, 0.1);
    shadow.fillTriangle(60 * spriteScale, 3, 132 * spriteScale, -10, 132 * spriteScale, 18);
    shadow.fillStyle(0xef4444, 0.14);
    shadow.fillCircle(-60 * spriteScale, 3, 14 * spriteScale);
    this.carVisual.add(shadow);

    if (texKey) {
      const sprite = this.scene.add.image(0, -2, texKey).setOrigin(0.5).setScale(spriteScale);
      this.carVisual.add(sprite);
    }
  }

  popCar() {
    if (!this.carVisual || !this.scene?.tweens) return;
    this.scene.tweens.killTweensOf(this.carVisual);
    this.carVisual.setScale(0.94);
    this.scene.tweens.add({
      targets: this.carVisual,
      scale: 1,
      duration: 210,
      ease: 'Back.easeOut'
    });
  }

  updateCar(carId, customPaint = null, customStyle = null, wheelColor = '#94a3b8', spoilerId = 'none', underglowHex = null, animate = false) {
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
    if (animate) this.popCar();
  }

  destroy() {
    if (this.container) {
      this.container.destroy(true);
      this.container = null;
    }
    this.carVisual = null;
  }
}
