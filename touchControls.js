// Touch Controls Module for Street Racing: Drag
// Provides on-screen touch buttons for mobile play
// Auto-detects touch vs keyboard input
// Uses navigator.vibrate() for haptic feedback

import { getReducedMotion } from './save.js';

class TouchControls {
  constructor(scene) {
    this.scene = scene;
    this.isActive = false;
    this.buttons = {};
    this.isTouchDevice = false;
    this.throttlePressed = false;
    this.nitrousPressed = false;
    this.container = null;

    // Detect touch support
    this.isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

    if (this.isTouchDevice) {
      this.isActive = true;
    }
  }

  create() {
    if (!this.isActive) return;

    const { width, height } = this.scene.cameras.main;

    // Container for all touch buttons
    this.container = this.scene.add.container(width / 2, height);
    this.container.setScrollFactor(0);
    this.container.setDepth(1000); // Above everything

    // Throttle button (large, left side)
    this.createButton('throttle', width * 0.2, height - 180, 120, 120, '🏎️', '#0284c7', '#38bdf8');

    // Shift button (center-right)
    this.createButton('shift', width * 0.55, height - 140, 90, 90, '⬆ SHIFT', '#047857', '#10b981');

    // Nitrous button (right side)
    this.createButton('nitrous', width * 0.85, height - 140, 90, 90, '🔥 NOS', '#dc2626', '#ef4444');

    // Label text
    this.scene.add.text(width / 2, height - 40, 'TOUCH CONTROLS', {
      fontFamily: "'Orbitron', sans-serif",
      fontSize: '10px',
      color: '#475569'
    }).setOrigin(0.5, 0).setDepth(1001);
  }

  createButton(key, x, y, width, height, label, bgColor, hoverColor) {
    const scene = this.scene;

    // Button background
    const bg = scene.add.rectangle(x, y, width, height, bgColor, 0.6);
    bg.setStrokeStyle(2, hoverColor);
    bg.setInteractive({ useHandCursor: true });
    bg.setDepth(1000);

    // Button label
    const isThrottle = key === 'throttle';
    const fontSize = isThrottle ? '40px' : '14px';
    const text = scene.add.text(x, y, label, {
      fontFamily: isThrottle ? 'sans-serif' : "'Russo One', sans-serif",
      fontSize,
      color: '#ffffff'
    }).setOrigin(0.5).setDepth(1001);

    this.buttons[key] = { bg, text, bgColor, hoverColor, pressed: false };

    // Touch events
    bg.on('pointerdown', (pointer) => {
      this.onButtonDown(key);
    });

    bg.on('pointerup', (pointer) => {
      this.onButtonUp(key);
    });

    bg.on('pointerout', (pointer) => {
      if (this.buttons[key].pressed) {
        this.onButtonUp(key);
      }
    });

    // Prevent context menu on long press
    bg.on('context', (pointer) => {
      pointer.event.preventDefault();
    });
  }

  onButtonDown(key) {
    const btn = this.buttons[key];
    if (!btn) return;

    btn.pressed = true;
    btn.bg.setAlpha(0.9);
    btn.bg.setScale(0.95);

    if (key === 'throttle') {
      this.throttlePressed = true;
      this.scene.events.emit('touchThrottleDown');
    } else if (key === 'shift') {
      this.scene.events.emit('touchShift');
      // Vibration feedback
      this.vibrate(50);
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
    btn.bg.setAlpha(0.6);
    btn.bg.setScale(1);

    if (key === 'throttle') {
      this.throttlePressed = false;
      this.scene.events.emit('touchThrottleUp');
    } else if (key === 'nitrous') {
      this.nitrousPressed = false;
      this.scene.events.emit('touchNitrousUp');
    }
  }

  vibrate(pattern) {
    if (navigator.vibrate && !this.getReducedMotion()) {
      navigator.vibrate(pattern);
    }
  }

  async getReducedMotion() {
    try {
      return await getReducedMotion();
    } catch {
      return false;
    }
  }

  // Check if throttle is currently pressed (touch or keyboard)
  isThrottlePressed() {
    return this.throttlePressed;
  }

  // Check if nitrous is currently pressed (touch or keyboard)
  isNitrousPressed() {
    return this.nitrousPressed;
  }

  // Trigger shift from touch
  triggerShift() {
    this.scene.events.emit('touchShift');
    this.vibrate(50);
  }

  // Trigger nitrous from touch
  triggerNitrous() {
    this.scene.events.emit('touchNitrousDown');
    this.vibrate(30);
  }

  // Update button visuals based on game state
  update(gameState) {
    if (!this.isActive) return;

    // Dim nitrous button when nitrous is empty
    if (this.buttons.nitrous && (gameState && gameState.nitrous <= 0)) {
      this.buttons.nitrous.bg.setAlpha(0.3);
    } else if (this.buttons.nitrous && !this.buttons.nitrous.pressed) {
      this.buttons.nitrous.bg.setAlpha(0.6);
    }
  }

  // Destroy buttons
  destroy() {
    if (this.container) {
      this.container.destroy();
    }
    this.isActive = false;
  }
}

export default TouchControls;
