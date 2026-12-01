// Universal On-Screen Driving Controls (Mouse + Touch) for Street Racing: Drag
// Ergonomic responsive layout for mobile portrait, mobile landscape, tablets, and desktop mouse.
// Provides GAS, BURNOUT, 2-STEP ANTI-LAG, SHIFT +, SHIFT -, and NOS paddles with haptics.

import { getReducedMotion } from './save.js';

class TouchControls {
  constructor(scene) {
    this.scene = scene;
    this.isActive = true;
    this.isVisible = true;
    this.buttons = {};
    this.isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    this.throttlePressed = false;
    this.burnoutPressed = false;
    this.twoStepPressed = false;
    this.nitrousPressed = false;
    this.container = null;
    this.toggleBtn = null;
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
      // Dedicated full-width bottom thumb deck on portrait phones (zero overlap with HUD!)
      const deckH = 186;
      const deckTop = height - deckH;
      const deckBg = this.scene.add.graphics();
      deckBg.fillStyle(0x040711, 0.92);
      deckBg.fillRect(0, deckTop, width, deckH);
      deckBg.lineStyle(2, 0x1e293b, 1);
      deckBg.lineBetween(0, deckTop, width, deckTop);
      this.container.add(deckBg);

      const pad = 10;
      const colW = Math.floor((width - pad * 4) / 3);
      const col1X = pad + colW / 2;
      const col2X = pad * 2 + colW + colW / 2;
      const col3X = pad * 3 + colW * 2 + colW / 2;

      // Left column: BURNOUT + 2-STEP staging row above big GAS pedal
      const halfLeft = Math.floor((colW - 6) / 2);
      this.createButton('burnout', pad + halfLeft / 2, deckTop + 34, halfLeft, 44, 'BURN', 0xb45309, 0xf59e0b, '11px');
      this.createButton('twoStep', pad + halfLeft + 6 + halfLeft / 2, deckTop + 34, halfLeft, 44, '2-STEP', 0x991b1b, 0xef4444, '11px');
      this.createButton('throttle', col1X, deckTop + 118, colW, 108, 'GAS\n[HOLD]', 0x0284c7, 0x38bdf8, '16px');

      // Center column: NOS boost button + SHIFT - downshift
      this.createButton('nitrous', col2X, deckTop + 56, colW, 82, 'NOS\nBOOST', 0xb91c1c, 0xef4444, '15px');
      this.createButton('shiftDown', col2X, deckTop + 138, colW, 64, 'SHIFT -', 0x92400e, 0xf59e0b, '13px');

      // Right column: Big thumb SHIFT + upshift paddle
      this.createButton('shiftUp', col3X, deckTop + 94, colW, 152, 'SHIFT\n+', 0x047857, 0x22c55e, '18px');
    } else {
      // Wide landscape phone / tablet / desktop cockpit edges
      const btnW = isLandscapeMobile ? 84 : 104;
      const padX = isLandscapeMobile ? 54 : 74;
      const bottomY = height - (isLandscapeMobile ? 64 : 84);

      this.createButton('throttle', padX, bottomY, btnW, isLandscapeMobile ? 76 : 92, 'GAS\n[HOLD]', 0x0284c7, 0x38bdf8, isLandscapeMobile ? '13px' : '15px');
      this.createButton('burnout', padX, bottomY - (isLandscapeMobile ? 64 : 74), btnW, 34, 'BURNOUT', 0xb45309, 0xf59e0b, '11px');
      this.createButton('twoStep', padX, bottomY - (isLandscapeMobile ? 104 : 114), btnW, 34, '2-STEP [L]', 0x991b1b, 0xef4444, '10px');

      const rightX = width - padX;
      this.createButton('shiftUp', rightX, bottomY - (isLandscapeMobile ? 48 : 64), btnW, isLandscapeMobile ? 52 : 58, 'SHIFT +', 0x047857, 0x22c55e, isLandscapeMobile ? '13px' : '14px');
      this.createButton('shiftDown', rightX, bottomY + (isLandscapeMobile ? 10 : 10), btnW, isLandscapeMobile ? 44 : 50, 'SHIFT -', 0x92400e, 0xf59e0b, '12px');
      this.createButton('nitrous', rightX - (isLandscapeMobile ? 92 : 114), bottomY - 18, isLandscapeMobile ? 74 : 84, isLandscapeMobile ? 58 : 68, 'NOS', 0xb91c1c, 0xef4444, isLandscapeMobile ? '13px' : '15px');
    }

    // Compact toggle button to hide/show on-screen pedals (desktop & landscape)
    if (!isPortraitMobile) {
      this.toggleBtn = this.scene.add.text(width - 14, height - 12, 'HIDE PEDALS', {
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
  }

  createButton(key, x, y, width, height, label, bgColor, hoverColor, fontSize = '14px') {
    const scene = this.scene;

    const bg = scene.add.rectangle(x, y, width, height, bgColor, 0.82);
    bg.setStrokeStyle(2, hoverColor, 0.95);
    bg.setInteractive({ useHandCursor: true });

    const text = scene.add.text(x, y, label, {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      fontSize,
      color: '#ffffff',
      align: 'center'
    }).setOrigin(0.5);

    this.container.add([bg, text]);
    this.buttons[key] = { bg, text, bgColor, hoverColor, pressed: false };

    bg.on('pointerdown', () => this.onButtonDown(key));
    bg.on('pointerup', () => this.onButtonUp(key));
    bg.on('pointerout', () => {
      if (this.buttons[key]?.pressed) {
        this.onButtonUp(key);
      }
    });
    bg.on('context', (pointer) => {
      if (pointer?.event) pointer.event.preventDefault();
    });
  }

  onButtonDown(key) {
    const btn = this.buttons[key];
    if (!btn) return;

    btn.pressed = true;
    btn.bg.setAlpha(1);
    btn.bg.setScale(0.94);

    if (key === 'throttle') {
      this.throttlePressed = true;
      this.scene.events.emit('touchThrottleDown');
    } else if (key === 'burnout') {
      this.burnoutPressed = true;
      this.scene.events.emit('touchBurnoutDown');
      this.vibrate(25);
    } else if (key === 'twoStep') {
      this.twoStepPressed = true;
      this.scene.events.emit('touchTwoStepDown');
      this.vibrate(30);
    } else if (key === 'shiftUp') {
      this.scene.events.emit('touchShift');
      this.vibrate(45);
    } else if (key === 'shiftDown') {
      this.scene.events.emit('touchShiftDown');
      this.vibrate(35);
    } else if (key === 'nitrous') {
      this.nitrousPressed = true;
      this.scene.events.emit('touchNitrousDown');
      this.vibrate(30);
    }
  }

  onButtonUp(key) {
    const btn = this.buttons[key];
    if (!btn) return;

    btn.pressed = false;
    btn.bg.setAlpha(0.82);
    btn.bg.setScale(1);

    if (key === 'throttle') {
      this.throttlePressed = false;
      this.scene.events.emit('touchThrottleUp');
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
      this.buttons.nitrous.bg.setAlpha(0.82);
    }
  }

  destroy() {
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
