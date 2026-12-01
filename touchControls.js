// Universal On-Screen Driving Controls (Mouse + Touch) for Street Racing: Drag
// Works on both desktop browsers (mouse click/hold) and mobile/tablets (touch + haptics).
// Provides GAS, BURNOUT, SHIFT +, SHIFT -, and NOS paddles with a visibility toggle.

import { getReducedMotion } from './save.js';

class TouchControls {
  constructor(scene) {
    this.scene = scene;
    this.isActive = true; // Always available for both Mouse and Touch!
    this.isVisible = true;
    this.buttons = {};
    this.isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    this.throttlePressed = false;
    this.burnoutPressed = false;
    this.nitrousPressed = false;
    this.container = null;
    this.toggleBtn = null;
  }

  create() {
    if (!this.isActive) return;

    const { width, height } = this.scene.cameras.main;

    // Container for all clickable/touchable driving pedals & paddles
    this.container = this.scene.add.container(0, 0);
    this.container.setScrollFactor(0);
    this.container.setDepth(1000);

    const isCompact = width < 720;
    const padX = isCompact ? 56 : 74;
    const bottomY = height - (isCompact ? 76 : 84);

    // Left Side: GAS pedal (hold) & BURNOUT button (hold during countdown)
    this.createButton('throttle', padX, bottomY, isCompact ? 88 : 104, isCompact ? 84 : 92, 'GAS\n[HOLD]', 0x0284c7, 0x38bdf8, isCompact ? '13px' : '15px');
    this.createButton('burnout', padX, bottomY - (isCompact ? 78 : 84), isCompact ? 88 : 104, 42, 'BURNOUT', 0xb45309, 0xf59e0b, '11px');

    // Right Side: SHIFT + (upshift), SHIFT - (downshift), and NOS
    const rightX = width - padX;
    this.createButton('shiftUp', rightX, bottomY - (isCompact ? 58 : 64), isCompact ? 88 : 104, isCompact ? 54 : 58, 'SHIFT +', 0x047857, 0x22c55e, isCompact ? '12px' : '14px');
    this.createButton('shiftDown', rightX, bottomY + (isCompact ? 8 : 10), isCompact ? 88 : 104, isCompact ? 46 : 50, 'SHIFT -', 0x92400e, 0xf59e0b, isCompact ? '12px' : '13px');
    this.createButton('nitrous', rightX - (isCompact ? 94 : 114), bottomY - 22, isCompact ? 72 : 84, isCompact ? 62 : 68, 'NOS', 0xb91c1c, 0xef4444, isCompact ? '13px' : '15px');

    // Compact toggle button to hide/show on-screen pedals on desktop
    this.toggleBtn = this.scene.add.text(width - 14, height - 16, 'HIDE PEDALS', {
      fontFamily: ""Chakra Petch", sans-serif",
      fontSize: '10px',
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

  createButton(key, x, y, width, height, label, bgColor, hoverColor, fontSize = '14px') {
    const scene = this.scene;

    const bg = scene.add.rectangle(x, y, width, height, bgColor, 0.72);
    bg.setStrokeStyle(2, hoverColor, 0.95);
    bg.setInteractive({ useHandCursor: true });

    const text = scene.add.text(x, y, label, {
      fontFamily: ""Racing Sans One", "Chakra Petch", sans-serif",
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
    btn.bg.setAlpha(0.95);
    btn.bg.setScale(0.94);

    if (key === 'throttle') {
      this.throttlePressed = true;
      this.scene.events.emit('touchThrottleDown');
    } else if (key === 'burnout') {
      this.burnoutPressed = true;
      this.scene.events.emit('touchBurnoutDown');
      this.vibrate(25);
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
    btn.bg.setAlpha(0.72);
    btn.bg.setScale(1);

    if (key === 'throttle') {
      this.throttlePressed = false;
      this.scene.events.emit('touchThrottleUp');
    } else if (key === 'burnout') {
      this.burnoutPressed = false;
      this.scene.events.emit('touchBurnoutUp');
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
      this.buttons.nitrous.bg.setAlpha(0.3);
    } else if (this.buttons.nitrous && !this.buttons.nitrous.pressed) {
      this.buttons.nitrous.bg.setAlpha(0.72);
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
