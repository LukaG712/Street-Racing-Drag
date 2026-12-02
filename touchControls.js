// Universal On-Screen Driving Controls (Mouse + Touch) for Street Racing: Drag
// Ergonomic 2-thumb drag racing cockpit for mobile portrait, landscape, tablets, and desktop:
// - Left thumb: BRAKE / TRANSBRAKE pedal (hold with GAS during countdown, release on GREEN!) + SHIFT +
// - Center: NOS BOOST + SHIFT -
// - Right thumb: BURNOUT + 2-STEP ANTI-LAG on top-right, GAS pedal on bottom-right

import { getReducedMotion } from './save.js';

class TouchControls {
  constructor(scene) {
    this.scene = scene;
    this.isActive = true;
    this.isVisible = true;
    this.buttons = {};
    this.isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    this.throttlePressed = false;
    this.brakePressed = false;
    this.burnoutPressed = false;
    this.twoStepPressed = false;
    this.nitrousPressed = false;
    this.container = null;
    this.toggleBtn = null;
    this.deckHeight = 0;
  }

  create() {
    if (!this.isActive) return;

    const { width, height } = this.scene.cameras.main;

    this.container = this.scene.add.container(0, 0);
    this.container.setScrollFactor(0);
    this.container.setDepth(1000);

    const isPortraitMobile = width < 640;
    const isLandscapeMobile = !isPortraitMobile && height < 500;

    if (isPortraitMobile) {
      // Dedicated full-width 2-thumb drag cockpit deck at bottom of portrait phones
      const deckH = 216;
      this.deckHeight = deckH;
      const deckTop = height - deckH;

      const deckBg = this.scene.add.graphics();
      deckBg.fillGradientStyle(0x060b18, 0x060b18, 0x03060e, 0x03060e, 0.96);
      deckBg.fillRect(0, deckTop, width, deckH);
      deckBg.lineStyle(2, 0x1e293b, 1);
      deckBg.lineBetween(0, deckTop, width, deckTop);
      // Subtle cyan racing accent strip along top of cockpit deck
      deckBg.lineStyle(2, 0x38bdf8, 0.55);
      deckBg.lineBetween(24, deckTop + 1, width - 24, deckTop + 1);
      this.container.add(deckBg);

      const pad = 10;
      const gap = 8;
      const innerW = width - pad * 2 - gap * 2;
      const sideW = Math.floor(innerW * 0.36);
      const midW = innerW - sideW * 2;

      const leftX = pad + sideW / 2;
      const midX = pad + sideW + gap + midW / 2;
      const rightStart = pad + sideW + gap + midW + gap;
      const rightX = rightStart + sideW / 2;

      const topY = deckTop + 12;
      const usableH = deckH - 22;

      // LEFT THUMB COLUMN: Big SHIFT + paddle (top) + Big BRAKE / STAGE pedal (bottom)
      const shiftH = 74;
      const brakeH = usableH - shiftH - gap;
      this.createButton('shiftUp', leftX, topY + shiftH / 2, sideW, shiftH, 'SHIFT +', 0x047857, 0x22c55e, '18px');
      this.createButton('brake', leftX, topY + shiftH + gap + brakeH / 2, sideW, brakeH, 'BRAKE\n[STAGE]', 0x991b1b, 0xef4444, '16px');

      // CENTER COLUMN: NOS BOOST (top) + SHIFT - (bottom)
      const nosH = Math.floor((usableH - gap) * 0.54);
      const shiftDownH = usableH - nosH - gap;
      this.createButton('nitrous', midX, topY + nosH / 2, midW, nosH, 'NOS\nBOOST', 0x6d28d9, 0x38bdf8, '14px');
      this.createButton('shiftDown', midX, topY + nosH + gap + shiftDownH / 2, midW, shiftDownH, 'SHIFT -', 0x92400e, 0xf59e0b, '13px');

      // RIGHT THUMB COLUMN: BURN + 2-STEP on top-right, Giant GAS pedal on bottom-right!
      const stageRowH = 62;
      const gasH = usableH - stageRowH - gap;
      const halfRight = Math.floor((sideW - 6) / 2);
      this.createButton('burnout', rightStart + halfRight / 2, topY + stageRowH / 2, halfRight, stageRowH, 'BURN', 0xb45309, 0xf59e0b, '12px');
      this.createButton('twoStep', rightStart + halfRight + 6 + halfRight / 2, topY + stageRowH / 2, halfRight, stageRowH, '2-STEP', 0x9a3412, 0xf97316, '11px');
      this.createButton('throttle', rightX, topY + stageRowH + gap + gasH / 2, sideW, gasH, 'GAS\n[HOLD]', 0x0284c7, 0x38bdf8, '18px');
    } else {
      // Wide landscape phone / tablet / desktop cockpit edges
      const btnW = isLandscapeMobile ? 88 : 108;
      const padX = isLandscapeMobile ? 54 : 74;
      const bottomY = height - (isLandscapeMobile ? 58 : 76);

      // Left edge: BRAKE [B] (bottom), SHIFT + (middle), NOS [N] (top)
      this.createButton('brake', padX, bottomY, btnW, isLandscapeMobile ? 68 : 82, 'BRAKE\n[B/STAGE]', 0x991b1b, 0xef4444, isLandscapeMobile ? '11px' : '12px');
      this.createButton('shiftUp', padX, bottomY - (isLandscapeMobile ? 64 : 76), btnW, isLandscapeMobile ? 46 : 52, 'SHIFT +', 0x047857, 0x22c55e, isLandscapeMobile ? '12px' : '14px');
      this.createButton('nitrous', padX, bottomY - (isLandscapeMobile ? 112 : 128), btnW, 38, 'NOS [N]', 0x6d28d9, 0x38bdf8, isLandscapeMobile ? '11px' : '12px');

      // Right edge: GAS [HOLD] (bottom), SHIFT - (mid), BURN + 2-STEP on top-right!
      const rightX = width - padX;
      this.createButton('throttle', rightX, bottomY, btnW, isLandscapeMobile ? 68 : 82, 'GAS\n[HOLD]', 0x0284c7, 0x38bdf8, isLandscapeMobile ? '13px' : '15px');
      this.createButton('shiftDown', rightX, bottomY - (isLandscapeMobile ? 60 : 72), btnW, 38, 'SHIFT -', 0x92400e, 0xf59e0b, '12px');
      const halfW = Math.floor((btnW - 6) / 2);
      const topRightY = bottomY - (isLandscapeMobile ? 104 : 118);
      this.createButton('burnout', rightX - btnW / 2 + halfW / 2, topRightY, halfW, 38, 'BURN', 0xb45309, 0xf59e0b, '10px');
      this.createButton('twoStep', rightX + btnW / 2 - halfW / 2, topRightY, halfW, 38, '2-STP', 0x9a3412, 0xf97316, '10px');
    }

    // Compact toggle button to hide/show on-screen pedals (desktop & landscape)
    if (!isPortraitMobile) {
      this.toggleBtn = this.scene.add.text(width - 14, height - 10, 'HIDE PEDALS', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#64748b',
        backgroundColor: '#090d16',
        padding: { x: 6, y: 3 }
      }).setOrigin(1, 1).setScrollFactor(0).setDepth(1002).setInteractive({ useHandCursor: true });

      this.toggleBtn.on('pointerdown', () => {
        this.isVisible = !this.isVisible;
        if (this.container) this.container.setVisible(this.isVisible);
        this.toggleBtn.setText(this.isVisible ? 'HIDE PEDALS' : 'SHOW PEDALS');
      });
    }

    // Global multi-touch release listener: releases whichever pedal that specific finger (pointer.id) owns!
    this._onGlobalPointerUp = (pointer) => {
      if (!pointer) return;
      Object.keys(this.buttons).forEach((key) => {
        const b = this.buttons[key];
        if (b && b.pressed && b.pointerId === pointer.id) {
          this.onButtonUp(key);
        }
      });
    };
    this.scene.input.on('pointerup', this._onGlobalPointerUp);
    this.scene.input.on('pointerupoutside', this._onGlobalPointerUp);
  }

  createButton(key, x, y, width, height, label, bgColor, hoverColor, fontSize = '14px') {
    const scene = this.scene;

    const btnContainer = scene.add.container(x, y);
    const gfx = scene.add.graphics();
    const drawPedal = (pressed) => {
      gfx.clear();
      // 3D depth shadow
      gfx.fillStyle(0x02040a, 0.6);
      gfx.fillRoundedRect(-width / 2, -height / 2 + (pressed ? 1 : 4), width, height, 11);
      // Main rounded pedal fill
      gfx.fillStyle(bgColor, pressed ? 1 : 0.9);
      gfx.fillRoundedRect(-width / 2, -height / 2, width, height, 11);
      // Glossy top specular sheen
      gfx.fillStyle(0xffffff, pressed ? 0.24 : 0.14);
      gfx.fillRoundedRect(-width / 2 + 4, -height / 2 + 3, width - 8, Math.max(8, Math.floor(height * 0.26)), 7);
      // Glowing accent border
      gfx.lineStyle(2, hoverColor, pressed ? 1 : 0.92);
      gfx.strokeRoundedRect(-width / 2, -height / 2, width, height, 11);
    };
    drawPedal(false);

    // Forgiving invisible hit area (+10px around primary pedals so hurried thumb taps never miss!)
    const hitPad = (key === 'throttle' || key === 'brake' || key === 'shiftUp') ? 10 : 4;
    const hit = scene.add.rectangle(0, 0, width + hitPad, height + hitPad, 0x000000, 0)
      .setInteractive({ useHandCursor: true });
    const text = scene.add.text(0, 0, label, {
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      fontSize,
      color: '#ffffff',
      align: 'center',
      lineSpacing: 2,
    }).setOrigin(0.5);

    btnContainer.add([gfx, hit, text]);
    this.container.add(btnContainer);
    this.buttons[key] = { bg: btnContainer, gfx, drawPedal, text, bgColor, hoverColor, pressed: false, pointerId: null };

    hit.on('pointerdown', (pointer) => this.onButtonDown(key, pointer));
    hit.on('pointerup', (pointer) => {
      const b = this.buttons[key];
      if (b && b.pressed && (b.pointerId === null || !pointer || b.pointerId === pointer.id)) {
        this.onButtonUp(key);
      }
    });
    // Note: Do NOT cancel held GAS or BRAKE on pointerout — thumb wiggle on mobile must NEVER drop full throttle!
    hit.on('pointerout', (pointer) => {
      if (key === 'throttle' || key === 'brake') return;
      const b = this.buttons[key];
      if (b && b.pressed && (b.pointerId === null || !pointer || b.pointerId === pointer.id)) {
        this.onButtonUp(key);
      }
    });
    hit.on('context', (pointer) => {
      if (pointer?.event) pointer.event.preventDefault();
    });
  }

  onButtonDown(key, pointer = null) {
    const btn = this.buttons[key];
    if (!btn) return;

    btn.pressed = true;
    btn.pointerId = pointer ? pointer.id : null;
    if (btn.drawPedal) btn.drawPedal(true);
    btn.bg.setScale(0.95);

    if (key === 'throttle') {
      this.throttlePressed = true;
      this.scene.events.emit('touchThrottleDown');
    } else if (key === 'brake') {
      this.brakePressed = true;
      this.scene.events.emit('touchBrakeDown');
    } else if (key === 'burnout') {
      this.burnoutPressed = true;
      this.scene.events.emit('touchBurnoutDown');
    } else if (key === 'twoStep') {
      this.twoStepPressed = true;
      this.scene.events.emit('touchTwoStepDown');
    } else if (key === 'shiftUp') {
      this.scene.events.emit('touchShift');
    } else if (key === 'shiftDown') {
      this.scene.events.emit('touchShiftDown');
    } else if (key === 'nitrous') {
      this.nitrousPressed = true;
      this.scene.events.emit('touchNitrousDown');
    }
  }

  onButtonUp(key) {
    const btn = this.buttons[key];
    if (!btn) return;

    btn.pressed = false;
    btn.pointerId = null;
    if (btn.drawPedal) btn.drawPedal(false);
    btn.bg.setScale(1);

    if (key === 'throttle') {
      this.throttlePressed = false;
      this.scene.events.emit('touchThrottleUp');
    } else if (key === 'brake') {
      this.brakePressed = false;
      this.scene.events.emit('touchBrakeUp');
    } else if (key === 'burnout') {
      this.burnoutPressed = false;
      this.scene.events.emit('touchBurnoutUp');
    } else if (key === 'twoStep') {
      this.twoStepPressed = false;
      this.scene.events.emit('touchTwoStepUp');
    } else if (key === 'nitrous') {
      this.nitrousPressed = false;
      this.scene.events.emit('touchNitrousUp');
    }
  }

  resetState() {
    Object.keys(this.buttons).forEach((key) => {
      const btn = this.buttons[key];
      if (!btn) return;
      btn.pressed = false;
      btn.pointerId = null;
      if (btn.drawPedal) btn.drawPedal(false);
      if (btn.bg) btn.bg.setScale(1);
    });
    this.throttlePressed = false;
    this.brakePressed = false;
    this.burnoutPressed = false;
    this.twoStepPressed = false;
    this.nitrousPressed = false;
  }

  setModalHidden(hidden) {
    if (this.container) {
      this.container.setVisible(!hidden && this.isVisible);
    }
    if (this.toggleBtn) {
      this.toggleBtn.setVisible(!hidden);
    }
  }

  vibrate(pattern) {
    if (this.isTouchDevice && navigator.vibrate && !this.getReducedMotion()) {
      navigator.vibrate(pattern);
    }
  }

  getReducedMotion() {
    try {
      return Boolean(getReducedMotion());
    } catch {
      return false;
    }
  }

  isThrottlePressed() {
    return this.throttlePressed;
  }

  isBrakePressed() {
    return this.brakePressed;
  }

  isNitrousPressed() {
    return this.nitrousPressed;
  }

  triggerShift() {
    this.scene.events.emit('touchShift');
    this.vibrate(45);
  }

  triggerShiftDown() {
    this.scene.events.emit('touchShiftDown');
    this.vibrate(35);
  }

  triggerNitrous() {
    this.scene.events.emit('touchNitrousDown');
    this.vibrate(30);
  }

  update(gameState) {
    if (!this.isActive) return;

    if (this.buttons.nitrous && (gameState && gameState.nitrous <= 0)) {
      this.buttons.nitrous.bg.setAlpha(0.32);
    } else if (this.buttons.nitrous && !this.buttons.nitrous.pressed) {
      this.buttons.nitrous.bg.setAlpha(0.92);
    }
  }

  destroy() {
    if (this._onGlobalPointerUp && this.scene?.input) {
      this.scene.input.off('pointerup', this._onGlobalPointerUp);
      this.scene.input.off('pointerupoutside', this._onGlobalPointerUp);
      this._onGlobalPointerUp = null;
    }
    if (this.container) {
      this.container.destroy(true);
      this.container = null;
    }
    if (this.toggleBtn) {
      this.toggleBtn.destroy();
      this.toggleBtn = null;
    }
    this.buttons = {};
    this.isActive = false;
  }
}

export default TouchControls;
