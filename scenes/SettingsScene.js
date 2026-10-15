// SettingsScene.js
// Styled settings and game controls reference screen.

export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SettingsScene' });
  }

  create() {
    const { width, height } = this.cameras.main;
    const cx = width / 2;

    // 1. Cyber Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x0f172a, 0x111827, 1);
    bg.fillRect(0, 0, width, height);

    // Top Header Bar
    bg.fillStyle(0x090d16, 0.88);
    bg.fillRect(0, 0, width, 48);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.lineBetween(0, 48, width, 48);

    const backBtn = this.add.text(70, 24, '◀ MENU', {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#0f172a',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    this.add.text(cx, 24, 'SETTINGS & CONTROLS', {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);

    // 2. Controls Guide Card
    const cardW = 460;
    const cardH = 290;
    const cardX = cx - cardW / 2;
    const cardY = 85;

    const cardBg = this.add.graphics();
    cardBg.fillStyle(0x0a0f1d, 0.9);
    cardBg.fillRoundedRect(cardX, cardY, cardW, cardH, 8);
    cardBg.lineStyle(1, 0x1e293b, 1);
    cardBg.strokeRoundedRect(cardX, cardY, cardW, cardH, 8);

    this.add.text(cx, cardY + 22, 'RACING CONTROLS', {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    const controls = [
      { key: 'UP ARROW', desc: 'Accelerate / Full Throttle' },
      { key: 'SPACEBAR', desc: 'Shift Up (Clutch Engagement)' },
      { key: 'N KEY', desc: 'Spray Nitrous Oxide (NOS Boost)' },
      { key: 'SHIFT LIGHT', desc: 'Flash gold above gear = Optimal Shift Time' },
      { key: 'REV LIMITER', desc: 'Bouncing at redline cuts power & pops flames' },
      { key: 'AUDIO', desc: 'Real-time Web Audio engine synthesizer active' }
    ];

    controls.forEach((c, idx) => {
      const cy = cardY + 60 + idx * 36;
      this.add.text(cardX + 30, cy, c.key, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#facc15'
      });
      this.add.text(cardX + 160, cy, c.desc, {
        fontSize: '12px',
        color: '#cbd5e1'
      });
    });
  }
}