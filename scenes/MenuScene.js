// MenuScene.js
// Main menu with cyber/retro arcade background, mode cards, and styled buttons.

import * as save from '../save.js';
import SFX from '../sfx.js';
import { t } from '../i18n.js';
import { getDailyBonusReward } from '../pinkSlip.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  preload() {
    this.load.json('races', 'data/races.json');
  }

  async create() {
    // Initialize SFX
    this.sfx = new SFX();
    this.sfx.init();
    const savedVol = save.getVolume();
    this.sfx.setVolume(savedVol / 100);
    const savedUiVol = save.getUiVolume();
    this.sfx.setUiVolume(savedUiVol / 100);

    const { width, height } = this.cameras.main;
    const cx = width / 2;

    // 1. Cyber Night Sky & Horizon Grid Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x111827, 0x1e1b4b, 1);
    bg.fillRect(0, 0, width, height);

    bg.lineStyle(2, 0x06b6d4, 0.7);
    bg.lineBetween(0, height * 0.52, width, height * 0.52);

    bg.lineStyle(1, 0x0284c7, 0.25);
    for (let y = height * 0.54; y < height; y += 30) {
      bg.lineBetween(0, y, width, y);
    }
    for (let x = -width * 0.2; x <= width * 1.2; x += 90) {
      bg.lineBetween(cx, height * 0.52, x, height);
    }

    // 2. Game Title Banner
    const titleY = Math.max(44, height * 0.09);
    this.add.text(cx, titleY, 'STREET RACING: DRAG', {
      fontSize: width < 640 ? '30px' : '44px',
      fontFamily: '"Russo One", sans-serif',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);

    this.statusBanner = this.add.text(cx, titleY + 34, `$${save.getMoney().toLocaleString()}  |  REP: ${save.getReputation()}`, {
      fontSize: '13px',
      fontFamily: '"Orbitron", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    // Daily Login Bonus button (top-right)
    if (save.canClaimDailyBonus()) {
      const nextStreak = save.getDailyStreak() + 1;
      const bonusAmt = getDailyBonusReward(nextStreak);
      const dailyBtn = this.add.text(width - 18, 22, `DAILY BONUS +$${bonusAmt.toLocaleString()}`, {
        fontSize: '11px',
        fontFamily: '"Russo One", sans-serif',
        color: '#0a0f1d',
        backgroundColor: '#22c55e',
        padding: { x: 10, y: 6 }
      }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

      dailyBtn.on('pointerdown', () => {
        const res = save.claimDailyBonus(bonusAmt);
        if (res.claimed) {
          if (this.sfx) this.sfx.purchase();
          this.statusBanner.setText(`$${save.getMoney().toLocaleString()}  |  REP: ${save.getReputation()}`);
          dailyBtn.setText(`DAY ${res.streak} CLAIMED!`).setStyle({ color: '#94a3b8', backgroundColor: '#1e293b' }).disableInteractive();
        }
      });
    } else {
      this.add.text(width - 18, 22, `DAY ${Math.max(1, save.getDailyStreak())} STREAK`, {
        fontSize: '10px',
        fontFamily: '"Orbitron", sans-serif',
        color: '#64748b'
      }).setOrigin(1, 0.5);
    }

    // 3. Race Mode Selection Cards (with live Career progress)
    const raceModesData = this.cache.json.get('races');
    const careerSeries = raceModesData?.career?.series || [];
    const careerDone = save.getCareerProgress();
    const curRep = save.getReputation();
    const nextCareer = careerSeries.find((s) => !careerDone.includes(s.id) && s.requiredRep <= curRep);
    const careerLabel = nextCareer
      ? `CAREER: ${nextCareer.name} (${careerDone.length}/${careerSeries.length})`
      : `CAREER MODE (${careerDone.length}/${careerSeries.length})`;

    const modes = [
      { key: 'eighthmile', label: '1/8 Mile Sprint (201m)' },
      { key: 'quartermile', label: '1/4 Mile Drag (402m)' },
      { key: 'halfmile', label: '1/2 Mile Speed (804m)' },
      { key: 'topspeed', label: 'Top Speed Challenge (1km)' },
      { key: 'zero100', label: '0-100 KM/H Sprint' },
      { key: 'zero200', label: '0-200 KM/H Sprint' },
      { key: 'roll', label: '60-100 KM/H Roll Race' },
      { key: 'career', label: careerLabel, special: true },
    ];
    this.selectedMode = this.registry.get('raceMode') || 'quartermile';

    const twoCol = width >= 760;
    const modeColX = twoCol ? cx - 185 : cx;
    const navColX = twoCol ? cx + 185 : cx;
    const startY = Math.max(118, height * 0.2);
    const cardW = twoCol ? 320 : Math.min(340, width - 40);
    const cardH = 34;

    this.modeButtons = [];
    modes.forEach((mode, idx) => {
      const my = startY + idx * (cardH + 7);
      const isSelected = mode.key === this.selectedMode;

      const cardBg = this.add.graphics();
      this.drawModeCard(cardBg, modeColX - cardW / 2, my, cardW, cardH, isSelected);

      const txt = this.add.text(modeColX, my + cardH / 2, mode.label, {
        fontSize: '12px',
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
          this.drawModeCard(b.cardBg, modeColX - cardW / 2, b.my, cardW, cardH, sel);
          b.txt.setStyle({ color: sel ? '#ffffff' : '#94a3b8' });
        });
      });

      this.modeButtons.push({ key: mode.key, cardBg, txt, my });
    });

    // 4. Primary Navigation Buttons + Wager Selector
    const btnStartY = twoCol ? startY : startY + modes.length * (cardH + 7) + 14;
    const navW = twoCol ? 280 : Math.min(300, width - 40);
    const step = 35;

    // Wager selector row
    const wagerOptions = [
      { amount: 0, label: 'NO BET' },
      { amount: 500, label: '$500' },
      { amount: 1500, label: '$1.5K' },
      { amount: 5000, label: '$5K' },
    ];
    this.selectedWager = this.registry.get('raceWager') || 0;
    const playerMoney = save.getMoney();
    if (this.selectedWager > playerMoney) this.selectedWager = 0;

    const wagerY = btnStartY - 22;
    const pillW = Math.floor((navW - 18) / 4);
    const wagerStartX = navColX - navW / 2;
    this.wagerPills = [];

    wagerOptions.forEach((opt, i) => {
      const px = wagerStartX + i * (pillW + 6) + pillW / 2;
      const canAfford = playerMoney >= opt.amount;
      const isSel = this.selectedWager === opt.amount;
      const pill = this.add.text(px, wagerY, opt.label, {
        fontSize: '10px',
        fontFamily: '"Orbitron", sans-serif',
        fontStyle: 'bold',
        color: !canAfford ? '#475569' : isSel ? '#0a0f1d' : '#facc15',
        backgroundColor: isSel ? '#facc15' : '#0f172a',
        padding: { x: 6, y: 4 }
      }).setOrigin(0.5);

      if (canAfford) {
        pill.setInteractive({ useHandCursor: true });
        pill.on('pointerdown', () => {
          if (this.sfx) this.sfx.click();
          this.selectedWager = opt.amount;
          this.registry.set('raceWager', opt.amount);
          this.wagerPills.forEach((w) => {
            const sel = w.amount === opt.amount;
            w.pill.setStyle({
              color: !w.canAfford ? '#475569' : sel ? '#0a0f1d' : '#facc15',
              backgroundColor: sel ? '#facc15' : '#0f172a'
            });
          });
        });
      }
      this.wagerPills.push({ amount: opt.amount, canAfford, pill });
    });

    const playLabel = t('play') !== 'play' ? t('play').toUpperCase() : 'PLAY / RACE';
    const garageLabel = t('garage') !== 'garage' ? t('garage').toUpperCase() : 'GARAGE & TUNING';
    const settingsLabel = t('settings') !== 'settings' ? t('settings').toUpperCase() : 'SETTINGS';

    // PLAY Button
    this.createNavButton(navColX, btnStartY, playLabel, '#ffffff', '#0284c7', () => {
      this.registry.set('isGhostRace', false);
      this.registry.set('isTournamentRace', false);
      this.registry.set('careerStageId', null);
      this.registry.set('pinkSlipBossId', null);
      this.registry.set('raceWager', this.selectedWager);
      if (this.selectedMode === 'career') {
        this.startCareerRace();
      } else {
        this.registry.set('raceMode', this.selectedMode);
        this.scene.start('RaceScene');
      }
    }, navW, 35, '14px');

    // GARAGE Button
    this.createNavButton(navColX, btnStartY + step * 1 + 4, garageLabel, '#facc15', '#0f172a', () => {
      this.scene.start('GarageScene');
    }, navW, 31, '12px');

    // PINK SLIP BOSSES Button
    const bossesDone = save.getDefeatedBosses().length;
    this.createNavButton(navColX, btnStartY + step * 2 + 4, `PINK SLIP BOSSES (${bossesDone}/5)`, '#ef4444', '#0f172a', () => {
      this.scene.start('PinkSlipScene');
    }, navW, 31, '12px');

    // CRATE SHOP Button (Pixel Car Racer style)
    this.createNavButton(navColX, btnStartY + step * 3 + 4, 'ENGINE & TURBO CRATES', '#fbbf24', '#1e1b4b', () => {
      this.scene.start('CrateScene');
    }, navW, 31, '12px');

    // SPONSORS Button
    const activeSponsor = save.getActiveSponsor();
    this.createNavButton(navColX, btnStartY + step * 4 + 4, activeSponsor ? 'SPONSORS (ACTIVE)' : 'SPONSOR CONTRACTS', '#f59e0b', '#0f172a', () => {
      this.scene.start('SponsorScene');
    }, navW, 31, '12px');

    // TOURNAMENT Button
    this.createNavButton(navColX, btnStartY + step * 5 + 4, 'TOURNAMENT', '#a855f7', '#0f172a', () => {
      this.scene.start('TournamentScene');
    }, navW, 31, '12px');

    // RACE GHOST Button
    this.createNavButton(navColX, btnStartY + step * 6 + 4, 'RACE YOUR GHOST', '#c084fc', '#0f172a', async () => {
      const ReplaySystem = (await import('../replaySystem.js')).default;
      const rs = new ReplaySystem();
      const mode = this.selectedMode === 'career' ? 'quartermile' : this.selectedMode;
      const bestReplay = await rs.getBestReplay(mode);

      if (!bestReplay) {
        const msg = this.add.text(width / 2, height / 2, 'No replays yet!\nComplete a race first.', {
          fontSize: '18px',
          fontFamily: '"Russo One", sans-serif',
          color: '#ef4444',
          backgroundColor: '#0a0f1d',
          padding: { x: 16, y: 12 },
          align: 'center'
        }).setOrigin(0.5);

        this.time.delayedCall(2500, () => { if (msg.active) msg.destroy(); });
        return;
      }

      this.registry.set('raceMode', mode);
      this.registry.set('isGhostRace', true);
      this.registry.set('isTournamentRace', false);
      this.registry.set('pinkSlipBossId', null);
      this.scene.start('RaceScene');
    }, navW, 31, '12px');

    // STATISTICS Button
    this.createNavButton(navColX, btnStartY + step * 7 + 4, 'STATISTICS', '#22c55e', '#0f172a', () => {
      this.scene.start('StatisticsScene');
    }, navW, 31, '12px');

    // SETTINGS Button
    this.createNavButton(navColX, btnStartY + step * 8 + 4, settingsLabel, '#94a3b8', '#0f172a', () => {
      this.scene.start('SettingsScene');
    }, navW, 31, '12px');

    // SAVE SLOTS Button
    this.createNavButton(navColX, btnStartY + step * 9 + 4, 'SAVE SLOTS', '#cbd5e1', '#0f172a', () => {
      this.scene.start('SaveSelectScene');
    }, navW, 30, '11px');
  }

  startCareerRace() {
    const raceModes = this.cache.json.get('races');
    if (!raceModes || !raceModes.career) {
      this.scene.start('RaceScene');
      return;
    }
    const careerProgress = save.getCareerProgress();
    const currentRep = save.getReputation();
    const nextEvent = raceModes.career.series.find((s) =>
      !careerProgress.includes(s.id) && s.requiredRep <= currentRep
    );
    if (!nextEvent) {
      const msg = this.add.text(this.cameras.main.width / 2, this.cameras.main.height / 2,
        'All available career races completed!\nEarn more Reputation to unlock higher tiers.', {
          fontSize: '18px', fontFamily: '"Russo One", sans-serif', color: '#facc15',
          backgroundColor: '#0a0f1d', padding: { x: 16, y: 12 }, align: 'center'
        }).setOrigin(0.5);
      this.time.delayedCall(2500, () => { if (msg.active) msg.destroy(); });
      return;
    }
    this.registry.set('raceMode', nextEvent.race);
    this.registry.set('careerStageId', nextEvent.id);
    this.registry.set('careerEvent', nextEvent);
    this.registry.set('isGhostRace', false);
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
