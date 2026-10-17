// MenuScene.js
// Main menu with cyber/retro arcade background, mode cards, and styled buttons.

import * as save from '../save.js';
import SFX from '../sfx.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  preload() {
    // Load races data for career mode
    this.load.json('races', 'data/races.json');
  }

  async create() {
    // Initialize SFX
    this.sfx = new SFX();
    this.sfx.init();
    const savedVol = await save.getVolume();
    this.sfx.setVolume(savedVol / 100);
    const savedUiVol = await save.getUiVolume();
    this.sfx.setUiVolume(savedUiVol / 100);
    const { width, height } = this.cameras.main;
    const cx = width / 2;

    // 1. Cyber Night Sky & Horizon Grid Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x111827, 0x1e1b4b, 1);
    bg.fillRect(0, 0, width, height);

    // Glowing horizon line
    bg.lineStyle(2, 0x06b6d4, 0.7);
    bg.lineBetween(0, height * 0.52, width, height * 0.52);

    // Perspective highway grid lines
    bg.lineStyle(1, 0x0284c7, 0.25);
    for (let y = height * 0.54; y < height; y += 30) {
      bg.lineBetween(0, y, width, y);
    }
    for (let x = -width * 0.2; x <= width * 1.2; x += 90) {
      bg.lineBetween(cx, height * 0.52, x, height);
    }

    // 2. Game Title Banner
    this.add.text(cx, Math.max(50, height * 0.12), 'STREET RACING: DRAG', {
      fontSize: '46px',
      fontFamily: '"Russo One", sans-serif',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);

    this.add.text(cx, Math.max(88, height * 0.12 + 42), 'DRAG RACING', {
      fontSize: '14px',
      fontFamily: '"Orbitron", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    // 3. Race Mode Selection Cards
    const modes = [
      { key: 'eighthmile', label: '1/8 Mile Sprint (201m)' },
      { key: 'quartermile', label: '1/4 Mile Drag (402m)' },
      { key: 'halfmile', label: '1/2 Mile Speed (804m)' },
      { key: 'topspeed', label: 'Top Speed Challenge (1km)' },
      { key: 'zero100', label: '0-100 KM/H Sprint' },
      { key: 'zero200', label: '0-200 KM/H Sprint' },
      { key: 'roll', label: '60-100 KM/H Roll Race' },
      { key: 'career', label: '🏆 CAREER MODE', special: true },
    ];
    this.selectedMode = this.registry.get('raceMode') || 'quartermile';

    const startY = Math.max(140, height * 0.24);
    const cardW = 340;
    const cardH = 34;

    this.modeButtons = [];
    modes.forEach((mode, idx) => {
      const my = startY + idx * (cardH + 8);
      const isSelected = mode.key === this.selectedMode;

      const cardBg = this.add.graphics();
      this.drawModeCard(cardBg, cx - cardW / 2, my, cardW, cardH, isSelected);

      const txt = this.add.text(cx, my + cardH / 2, mode.label, {
        fontSize: '13px',
        fontFamily: '"Orbitron", sans-serif',
        fontStyle: 'bold',
        color: isSelected ? '#ffffff' : '#94a3b8'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      txt.on('pointerdown', () => {
        if (this.sfx) this.sfx.click();
        this.selectedMode = mode.key;
        this.registry.set('raceMode', mode.key);
        this.modeButtons.forEach(b => {
          const sel = b.key === mode.key;
          this.drawModeCard(b.cardBg, cx - cardW / 2, b.my, cardW, cardH, sel);
          b.txt.setStyle({ color: sel ? '#ffffff' : '#94a3b8' });
        });
      });

      this.modeButtons.push({ key: mode.key, cardBg, txt, my });
    });

    // 4. Primary Navigation Buttons
    const btnStartY = startY + modes.length * (cardH + 8) + 20;

    // PLAY Button (Large glowing blue)
    this.createNavButton(cx, btnStartY, '🏁 PLAY / RACE', '#ffffff', '#0284c7', () => {
      if (this.selectedMode === 'career') {
        this.startCareerRace();
      } else {
        this.registry.set('raceMode', this.selectedMode);
        this.scene.start('RaceScene');
      }
    }, 280, 44, '17px');

    // GARAGE Button
    this.createNavButton(cx, btnStartY + 54, '🔧 GARAGE & TUNING', '#facc15', '#0f172a', () => {
      this.scene.start('GarageScene');
    }, 280, 40, '14px');

    // SETTINGS Button
    this.createNavButton(cx, btnStartY + 104, '⚙️ SETTINGS', '#94a3b8', '#0f172a', () => {
      this.scene.start('SettingsScene');
    }, 280, 36, '13px');

    // TOURNAMENT Button
    this.createNavButton(cx, btnStartY + 158, '🏆 TOURNAMENT', '#a855f7', '#0f172a', () => {
      this.scene.start('TournamentScene');
    }, 280, 36, '14px');

    // MULTIPLAYER Button
    this.createNavButton(cx, btnStartY + 212, '🌐 ONLINE MULTIPLAYER', '#38bdf8', '#0f172a', () => {
      this.scene.start('MultiplayerScene');
    }, 280, 36, '14px');
    
    // STATISTICS Button
    this.createNavButton(cx, btnStartY + 266, '📊 STATISTICS', '#22c55e', '#0f172a', () => {
      this.scene.start('StatisticsScene');
    }, 280, 36, '14px');
    
    // RACE GHOST Button
    this.createNavButton(cx, btnStartY + 320, '👻 RACE YOUR GHOST', '#a855f7', '#0f172a', async () => {
      if (this.sfx) this.sfx.click();
      
      // Check if there are any replays to race against
      const ReplaySystem = (await import('../replaySystem.js')).default;
      const rs = new ReplaySystem();
      const mode = this.selectedMode === 'career' ? 'quartermile' : this.selectedMode;
      const bestReplay = await rs.getBestReplay(mode);
      
      if (!bestReplay) {
        // No replays yet - show message
        const { width, height } = this.cameras.main;
        const msg = this.add.text(width / 2, height / 2, 'No replays yet!\nComplete a race first.', {
          fontSize: '18px',
          fontFamily: '"Russo One", sans-serif',
          color: '#ef4444',
          align: 'center'
        }).setOrigin(0.5);
        
        const okBtn = this.add.text(width / 2, height / 2 + 60, 'OK', {
          fontSize: '16px',
          fontFamily: '"Russo One", sans-serif',
          color: '#ffffff',
          backgroundColor: '#0284c7',
          padding: { x: 20, y: 8 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        
        okBtn.on('pointerdown', () => {
          msg.destroy();
          okBtn.destroy();
        });
        
        this.time.delayedCall(3000, () => {
          msg.destroy();
          okBtn.destroy();
        });
        return;
      }
      
      this.registry.set('raceMode', mode);
      this.registry.set('isGhostRace', true);
      this.scene.start('RaceScene');
    }, 280, 36, '14px');
  }

  startCareerRace() {
    // Load races data to find career series
    const raceModes = this.cache.json.get('races');
    if (!raceModes || !raceModes.career) {
      this.scene.start('RaceScene');
      return;
    }
    const careerProgress = save.getCareerProgress();
    const currentRep = save.getReputation();
    // Find next available career race
    const nextEvent = raceModes.career.series.find((s) =>
      !careerProgress.includes(s.race) && s.requiredRep <= currentRep
    );
    if (!nextEvent) {
      // All career races completed or none available
      this.add.text(this.cameras.main.width / 2, this.cameras.main.height / 2,
        'All career races completed!', { fontSize: '24px', fontFamily: '"Russo One", sans-serif', color: '#facc15' }).setOrigin(0.5);
      return;
    }
    this.registry.set('raceMode', nextEvent.race);
    this.registry.set('careerEvent', nextEvent);
    this.scene.start('RaceScene');
  }

  drawModeCard(graphics, x, y, w, h, isSelected) {
    graphics.clear();
    graphics.fillStyle(isSelected ? 0x0284c7 : 0x0a0f1d, isSelected ? 0.95 : 0.7);
    graphics.fillRoundedRect(x, y, w, h, 6);
    graphics.lineStyle(1, isSelected ? 0x38bdf8 : 0x1e293b, 1);
    graphics.strokeRoundedRect(x, y, w, h, 6);
  }

  createNavButton(x, y, text, textColor, bgColor, onClick, w = 240, h = 38, fontSize = '14px') {
    const bg = this.add.graphics();
    bg.fillStyle(bgColor === '#0284c7' ? 0x0284c7 : 0x0f172a, 0.92);
    bg.fillRoundedRect(x - w / 2, y, w, h, 8);
    bg.lineStyle(1, bgColor === '#0284c7' ? 0x38bdf8 : 0x334155, 1);
    bg.strokeRoundedRect(x - w / 2, y, w, h, 8);

    const btn = this.add.text(x, y + h / 2, text, {
      fontSize: fontSize,
      fontFamily: '"Russo One", sans-serif',
      fontStyle: 'bold',
      color: textColor
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      onClick();
    });
    btn.on('pointerover', () => {
      btn.setAlpha(0.85);
      bg.setAlpha(0.85);
    });
    btn.on('pointerout', () => {
      btn.setAlpha(1);
      bg.setAlpha(1);
    });
    return btn;
  }
}
