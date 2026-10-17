// UIComponents - Reusable UI component factory for consistent styling
// Provides buttons, panels, cards, progress bars, and notification toasts.

export class UIComponents {
  constructor(scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0);
  }
  
  // === BUTTONS ===
  
  /**
   * Create a styled button with hover/click effects
   */
  createButton(x, y, text, options = {}) {
    const {
      width = 200,
      height = 40,
      fontSize = '14px',
      fontColor = '#ffffff',
      bgColor = 0x0284c7,
      borderColor = 0x38bdf8,
      hoverBgColor = null,
      onClick = null,
      bold = true,
      borderRadius = 8,
    } = options;
    
    const container = this.scene.add.container(x, y);
    
    // Background
    const bg = this.scene.add.graphics();
    bg.fillStyle(bgColor, 0.9);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, borderRadius);
    bg.lineStyle(1, borderColor, 0.8);
    bg.strokeRoundedRect(-width / 2, -height / 2, width, height, borderRadius);
    container.add(bg);
    
    // Text
    const textObj = this.scene.add.text(0, 0, text, {
      fontSize,
      fontStyle: bold ? 'bold' : 'normal',
      color: fontColor,
    }).setOrigin(0.5);
    container.add(textObj);
    
    // Interactive
    container.setInteractive({ useHandCursor: true });
    
    const hoverColor = hoverBgColor || (bgColor * 0.8);
    
    container.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(hoverColor, 1);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, borderRadius);
      bg.lineStyle(2, borderColor, 1);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, borderRadius);
      textObj.setScale(1.05);
    });
    
    container.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(bgColor, 0.9);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, borderRadius);
      bg.lineStyle(1, borderColor, 0.8);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, borderRadius);
      textObj.setScale(1);
    });
    
    container.on('pointerdown', () => {
      textObj.setScale(0.95);
      if (onClick) onClick();
    });
    
    container.on('pointerup', () => {
      textObj.setScale(1.05);
    });
    
    this.container.add(container);
    
    return { container, bg, text: textObj };
  }
  
  /**
   * Create a small icon button
   */
  createIconButton(x, y, icon, size = 32, onClick = null) {
    const container = this.scene.add.container(x, y);
    
    const bg = this.scene.add.graphics();
    bg.fillStyle(0x0f172a, 0.9);
    bg.fillRoundedRect(-size / 2, -size / 2, size, size, 6);
    bg.lineStyle(1, 0x334155, 0.8);
    bg.strokeRoundedRect(-size / 2, -size / 2, size, size, 6);
    container.add(bg);
    
    const textObj = this.scene.add.text(0, 0, icon, {
      fontSize: `${size * 0.6}px`
    }).setOrigin(0.5);
    container.add(textObj);
    
    container.setInteractive({ useHandCursor: true });
    
    container.on('pointerover', () => bg.setAlpha(0.8));
    container.on('pointerout', () => bg.setAlpha(1));
    container.on('pointerdown', () => {
      if (onClick) onClick();
    });
    
    this.container.add(container);
    
    return { container, bg, text: textObj };
  }
  
  // === PANELS ===
  
  /**
   * Create a styled panel/card
   */
  createPanel(x, y, width, height, options = {}) {
    const {
      bgColor = 0x0a0f1d,
      borderColor = 0x1e293b,
      borderWidth = 1,
      borderRadius = 8,
      alpha = 0.9,
      title = null,
      titleColor = '#38bdf8',
    } = options;
    
    const container = this.scene.add.container(x, y);
    
    const bg = this.scene.add.graphics();
    bg.fillStyle(bgColor, alpha);
    bg.fillRoundedRect(0, 0, width, height, borderRadius);
    bg.lineStyle(borderWidth, borderColor, 1);
    bg.strokeRoundedRect(0, 0, width, height, borderRadius);
    container.add(bg);
    
    // Title bar
    let contentY = 0;
    if (title) {
      const titleBar = this.scene.add.graphics();
      titleBar.lineStyle(1, borderColor, 0.5);
      titleBar.lineBetween(0, 30, width, 30);
      container.add(titleBar);
      
      const titleText = this.scene.add.text(width / 2, 15, title, {
        fontSize: '12px',
        fontStyle: 'bold',
        color: titleColor,
      }).setOrigin(0.5);
      container.add(titleText);
      
      contentY = 35;
    }
    
    this.container.add(container);
    
    return { container, bg, contentY, width, height };
  }
  
  // === PROGRESS BARS ===
  
  /**
   * Create a horizontal progress bar
   */
  createProgressBar(x, y, width, height, options = {}) {
    const {
      value = 0,
      bgColor = 0x1e293b,
      fillColor = 0x22c55e,
      borderColor = 0x334155,
      borderRadius = 4,
    } = options;
    
    const container = this.scene.add.container(x, y);
    
    // Background track
    const track = this.scene.add.graphics();
    track.fillStyle(bgColor, 1);
    track.fillRoundedRect(0, 0, width, height, borderRadius);
    track.lineStyle(1, borderColor, 0.5);
    track.strokeRoundedRect(0, 0, width, height, borderRadius);
    container.add(track);
    
    // Fill
    const fill = this.scene.add.graphics();
    container.add(fill);
    
    this.container.add(container);
    
    const updateValue = (newValue) => {
      fill.clear();
      const clamped = Math.max(0, Math.min(1, newValue));
      if (clamped > 0) {
        fill.fillStyle(fillColor, 1);
        fill.fillRoundedRect(0, 0, width * clamped, height, borderRadius);
      }
    };
    
    updateValue(value);
    
    return { container, update: updateValue };
  }
  
  // === HEALTH BAR ===
  
  /**
   * Create a health/status bar with label
   */
  createHealthBar(x, y, width, label, options = {}) {
    const {
      value = 100,
      maxValue = 100,
    } = options;
    
    const container = this.scene.add.container(x, y);
    
    // Label
    const labelText = this.scene.add.text(0, -14, label, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#94a3b8',
    });
    container.add(labelText);
    
    // Value text
    const valueText = this.scene.add.text(width + 8, -14, `${Math.round(value)}/${maxValue}`, {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#e2e8f0',
    });
    container.add(valueText);
    
    // Bar
    const ratio = value / maxValue;
    const barColor = ratio > 0.6 ? 0x22c55e : (ratio > 0.3 ? 0xf59e0b : 0xef4444);
    
    const track = this.scene.add.graphics();
    track.fillStyle(0x1e293b, 1);
    track.fillRoundedRect(0, 0, width, 10, 3);
    container.add(track);
    
    const fill = this.scene.add.graphics();
    fill.fillStyle(barColor, 1);
    fill.fillRoundedRect(0, 0, width * ratio, 10, 3);
    container.add(fill);
    
    this.container.add(container);
    
    const updateValue = (newValue) => {
      const newRatio = Math.max(0, Math.min(1, newValue / maxValue));
      const newColor = newRatio > 0.6 ? 0x22c55e : (newRatio > 0.3 ? 0xf59e0b : 0xef4444);
      
      fill.clear();
      fill.fillStyle(newColor, 1);
      fill.fillRoundedRect(0, 0, width * newRatio, 10, 3);
      
      valueText.setText(`${Math.round(newValue)}/${maxValue}`);
    };
    
    return { container, update: updateValue };
  }
  
  // === NOTIFICATION TOAST ===
  
  /**
   * Show a toast notification
   */
  showToast(message, type = 'info', duration = 3000) {
    const { width } = this.scene.cameras.main;
    const toastX = width / 2;
    const toasts = this.scene.registry.get('toastCount') || 0;
    this.scene.registry.set('toastCount', toasts + 1);
    const toastY = 60 + toasts * 50;
    
    const colors = {
      info: { bg: 0x0284c7, text: '#ffffff' },
      success: { bg: 0x22c55e, text: '#ffffff' },
      warning: { bg: 0xf59e0b, text: '#000000' },
      error: { bg: 0xef4444, text: '#ffffff' },
      achievement: { bg: 0xa855f7, text: '#ffffff' },
    };
    
    const color = colors[type] || colors.info;
    
    const toastBg = this.scene.add.graphics();
    toastBg.fillStyle(color.bg, 0.9);
    toastBg.fillRoundedRect(toastX - 150, toastY, 300, 40, 8);
    
    const toastText = this.scene.add.text(toastX, toastY + 20, message, {
      fontSize: '13px',
      fontStyle: 'bold',
      color: color.text,
    }).setOrigin(0.5);
    
    // Fade out and remove
    this.scene.time.delayedCall(duration, () => {
      this.scene.tweens.add({
        targets: [toastBg, toastText],
        alpha: 0,
        duration: 300,
        onComplete: () => {
          toastBg.destroy();
          toastText.destroy();
          const count = this.scene.registry.get('toastCount') || 1;
          this.scene.registry.set('toastCount', Math.max(0, count - 1));
        }
      });
    });
    
    // Fade in
    toastBg.setAlpha(0);
    toastText.setAlpha(0);
    this.scene.tweens.add({
      targets: [toastBg, toastText],
      alpha: 1,
      duration: 200,
    });
  }
  
  // === SCENE TRANSITION ===
  
  /**
   * Fade to black and start a new scene
   */
  transitionTo(sceneKey, data = null) {
    const { width, height } = this.scene.cameras.main;
    
    const overlay = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0);
    
    this.scene.tweens.add({
      targets: overlay,
      alpha: 0.85,
      duration: 300,
      ease: 'Power2',
      onComplete: () => {
        this.scene.scene.start(sceneKey, data);
        
        // Fade out overlay in new scene
        overlay.scene = this.scene.scene.get(sceneKey);
        if (overlay.scene) {
          overlay.scene.add.existing(overlay);
          overlay.scene.tweens.add({
            targets: overlay,
            alpha: 0,
            duration: 300,
            ease: 'Power2',
            onComplete: () => overlay.destroy()
          });
        }
      }
    });
  }
  
  // === LOADING SCREEN ===
  
  /**
   * Show a loading screen with tips
   */
  showLoadingScreen(tips) {
    const { width, height } = this.scene.cameras.main;
    
    // Background
    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x060913, 1);
    
    // Title
    const title = this.scene.add.text(width / 2, height / 2 - 60, 'LOADING...', {
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#facc15',
    }).setOrigin(0.5);
    
    // Animated bar
    const barBg = this.scene.add.graphics();
    barBg.fillStyle(0x1e293b, 1);
    barBg.fillRoundedRect(width / 2 - 150, height / 2, 300, 8, 4);
    
    const barFill = this.scene.add.graphics();
    barFill.fillStyle(0x0284c7, 1);
    barFill.fillRoundedRect(width / 2 - 150, height / 2, 0, 8, 4);
    
    // Animate loading bar
    this.scene.tweens.add({
      targets: barFill,
      width: 300,
      duration: 1500,
      ease: 'Power1',
      repeat: -1,
      yoyo: true,
    });
    
    // Random tip
    const tipIndex = Math.floor(Math.random() * tips.length);
    const tipText = this.scene.add.text(width / 2, height / 2 + 40, '💡 ' + tips[tipIndex], {
      fontSize: '13px',
      color: '#94a3b8',
      align: 'center',
      wordWrap: { width: 400 },
    }).setOrigin(0.5);
    
    return { bg, title, barBg, barFill, tipText };
  }
  
  // === DESTROY ===
  
  destroy() {
    if (this.container) {
      this.container.destroy();
    }
  }
}
