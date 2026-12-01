// MenuScene.js
// Main menu with midnight neon skyline, live pixel-art hero car showcase,
// motorsport typography, mode cards, cash wagers, and daily login bonus.

import * as save from '../save.js';
import SFX from '../sfx.js';
import { t } from '../i18n.js';
import { getDailyBonusReward, getWheelById } from '../pinkSlip.js';
import { getUnderglowById } from '../cosmetics.js';
import { createPixelCarTexture, getCarStyleForId } from '../pixelArt.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  preload() {
    if (!this.cache.json.exists('races')) {
      this.load.json('races', 'data/races.json');
    }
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
    const horizonY = Math.floor(height * 0.54);

    // 1. Midnight Street / Outrun Backdrop
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x040711, 0x040711, 0x0f172a, 0x1e1b4b, 1);
    bg.fillRect(0, 0, width, horizonY);
    bg.fillGradientStyle(0x0b1024, 0x0b1024, 0x050814, 0x02040a, 1);
    bg.fillRect(0, horizonY, width, height - horizonY);

    // Subtle stars
    for (let i = 0; i < 55; i++) {
      const sx = ((i * 197 + 43) % 1000) / 1000 * width;
      const sy = ((i * 131 + 19) % 1000) / 1000 * (horizonY - 50);
      bg.fillStyle(i % 4 === 0 ? 0x38bdf8 : 0xffffff, 0.25 + (i % 5) * 0.1);
      bg.fillRect(sx, sy, 2, 2);
    }

    // Horizon neon sun glow
    bg.fillStyle(0xec4899, 0.12);
    bg.fillCircle(cx, horizonY - 12, 160);
    bg.fillStyle(0xf59e0b, 0.16);
    bg.fillCircle(cx, horizonY - 6, 95);

    // Distant midnight city skyline silhouette
    bg.fillStyle(0x070b18, 0.92);
    const bldgW = 34;
    for (let x = 0; x < width; x += bldgW) {
      const seed = Math.abs(Math.sin(x * 0.045) * 70 + Math.cos(x * 0.11) * 30);
      const bh = 22 + Math.floor(seed);
      bg.fillRect(x, horizonY - bh, bldgW - 3, bh);
      // Tiny lit skyscraper windows
      if (bh > 45) {
        bg.fillStyle(x % 68 === 0 ? 0x38bdf8 : 0xfacc15, 0.35);
        for (let wy = horizonY - bh + 6; wy < horizonY - 10; wy += 9) {
          bg.fillRect(x + 6, wy, 4, 3);
          bg.fillRect(x + 16, wy, 4, 3);
        }
        bg.fillStyle(0x070b18, 0.92);
      }
    }

    // Glowing cyan horizon line & perspective neon road grid
    bg.lineStyle(3, 0x06b6d4, 0.85);
    bg.lineBetween(0, horizonY, width, horizonY);
    bg.lineStyle(1, 0x38bdf8, 0.22);
    for (let i = 1; i <= 10; i++) {
      const gy = horizonY + Math.pow(i / 10, 1.7) * (height - horizonY);
      bg.lineBetween(0, gy, width, gy);
    }
    for (let x = -width * 0.35; x <= width * 1.35; x += 95) {
      bg.lineBetween(cx, horizonY, x, height);
    }

    // 2. Game Title Banner (Slanted Motorsport Display)
    const titleY = Math.max(32, height * 0.06);
    this.add.text(cx + 3, titleY + 3, 'STREET RACING: DRAG', {
      fontSize: width < 640 ? '28px' : '44px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: '#78350f'
    }).setOrigin(0.5);

    this.add.text(cx, titleY, 'STREET RACING: DRAG', {
      fontSize: width < 640 ? '28px' : '44px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: '#facc15',
      stroke: '#060913',
      strokeThickness: 4
    }).setOrigin(0.5);

    // Status Pill Bar + Live Current Pixel Car Showcase
    const parts = this.registry.get('parts');
    const curCarId = save.getCurrentCarId() || 1;
    const curCarDef = parts?.cars?.find((c) => c.id === curCarId);
    const carPaint = save.getCarPaint(curCarId) || 0xd97706;
    const carStyle = save.getCarBodyStyle(curCarId) || getCarStyleForId(curCarId);
    const wheelColor = getWheelById(save.getCarWheelStyle(curCarId)).color;
    const spoilerId = save.getCarSpoiler(curCarId);
    const underglowHex = getUnderglowById(save.getCarUnderglow(curCarId)).hex;

    const stripY = titleY + 42;
    const pillW = Math.min(540, width - 36);
    const stripBg = this.add.graphics();
    stripBg.fillStyle(0x090f20, 0.88);
    stripBg.fillRoundedRect(cx - pillW / 2, stripY - 20, pillW, 40, 20);
    stripBg.lineStyle(1, 0x38bdf8, 0.55);
    stripBg.strokeRoundedRect(cx - pillW / 2, stripY - 20, pillW, 40, 20);

    // Live Pixel-Art Car preview inside status pill
    if (underglowHex !== null) {
      stripBg.fillStyle(underglowHex, 0.45);
      stripBg.fillEllipse(cx - pillW / 2 + 64, stripY + 11, 76, 8);
    }
    const heroKey = createPixelCarTexture(this, carStyle, carPaint, 2, wheelColor, spoilerId);
    if (heroKey) {
      this.add.image(cx - pillW / 2 + 64, stripY, heroKey).setScale(0.88);
    }

    const carLabel = curCarDef ? curCarDef.name.toUpperCase() : 'GARAGE CAR';
    this.statusBanner = this.add.text(cx + 34, stripY, `${carLabel}   |   $${save.getMoney().toLocaleString()}   |   REP ${save.getReputation()}`, {
      fontSize: width < 640 ? '11px' : '13px',
      fontFamily: '"JetBrains Mono", "Chakra Petch", monospace',
      fontStyle: 'bold',
      color: '#e2e8f0'
    }).setOrigin(0.5);

    // Daily Login Bonus button (top-right)
    if (save.canClaimDailyBonus()) {
      const nextStreak = save.getDailyStreak() + 1;
      const bonusAmt = getDailyBonusReward(nextStreak);
      const dailyBtn = this.add.text(width - 16, 22, `DAILY BONUS +$${bonusAmt.toLocaleString()}`, {
        fontSize: '11px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#060913',
        backgroundColor: '#22c55e',
        padding: { x: 10, y: 5 }
      }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

      dailyBtn.on('pointerdown', () => {
        const res = save.claimDailyBonus(bonusAmt);
        if (res.claimed) {
          if (this.sfx) this.sfx.purchase();
          this.statusBanner.setText(`${carLabel}   |   $${save.getMoney().toLocaleString()}   |   REP ${save.getReputation()}`);
          dailyBtn.setText(`DAY ${res.streak} CLAIMED`).setStyle({ color: '#94a3b8', backgroundColor: '#1e293b' }).disableInteractive();
        }
      });
    } else {
      this.add.text(width - 16, 22, `DAY ${Math.max(1, save.getDailyStreak())} STREAK`, {
        fontSize: '11px',
        fontFamily: '"JetBrains Mono", monospace',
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
      { key: 'eighthmile', label: '1/8 MILE SPRINT', sub: '201m' },
      { key: 'quartermile', label: '1/4 MILE DRAG', sub: '402m' },
      { key: 'halfmile', label: '1/2 MILE SPEED', sub: '804m' },
      { key: 'topspeed', label: 'TOP SPEED RUN', sub: '1.0 km' },
      { key: 'zero100', label: '0–100 KM/H SPRINT', sub: 'ACCEL' },
      { key: 'zero200', label: '0–200 KM/H SPRINT', sub: 'HYPER' },
      { key: 'roll', label: '60–100 KM/H ROLL', sub: 'HIGHWAY' },
      { key: 'career', label: careerLabel, sub: 'STORY', special: true },
    ];
    this.selectedMode = this.registry.get('raceMode') || 'quartermile';

    const twoCol = width >= 760;
    const modeColX = twoCol ? cx - 185 : cx;
    const navColX = twoCol ? cx + 185 : cx;
    const startY = Math.max(134, stripY + 40);
    const cardW = twoCol ? 330 : Math.min(340, width - 40);
    const cardH = 36;

    // Column Header: SELECT EVENT
    this.add.text(modeColX - cardW / 2 + 4, startY - 18, 'RACE EVENTS', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0, 0.5);

    this.modeButtons = [];
    modes.forEach((mode, idx) => {
      const my = startY + idx * (cardH + 7);
      const isSelected = mode.key === this.selectedMode;

      const cardBg = this.add.graphics();
      this.drawModeCard(cardBg, modeColX - cardW / 2, my, cardW, cardH, isSelected, mode.special);

      const hitZone = this.add.rectangle(modeColX, my + cardH / 2, cardW, cardH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      const txt = this.add.text(modeColX - cardW / 2 + 16, my + cardH / 2, mode.label, {
        fontSize: '13px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: isSelected ? '#ffffff' : (mode.special ? '#facc15' : '#cbd5e1')
      }).setOrigin(0, 0.5);

      const badge = this.add.text(modeColX + cardW / 2 - 12, my + cardH / 2, mode.sub, {
        fontSize: '10px',
        fontFamily: '"JetBrains Mono", monospace',
        fontStyle: 'bold',
        color: isSelected ? '#060913' : '#64748b',
        backgroundColor: isSelected ? '#facc15' : '#0f172a',
        padding: { x: 6, y: 2 }
      }).setOrigin(1, 0.5);

      hitZone.on('pointerdown', () => {
        if (this.sfx) this.sfx.click();
        this.selectedMode = mode.key;
        this.registry.set('raceMode', mode.key);
        this.modeButtons.forEach((b) => {
          const sel = b.key === mode.key;
          this.drawModeCard(b.cardBg, modeColX - cardW / 2, b.my, cardW, cardH, sel, b.special);
          b.txt.setStyle({ color: sel ? '#ffffff' : (b.special ? '#facc15' : '#cbd5e1') });
          b.badge.setStyle({
            color: sel ? '#060913' : '#64748b',
            backgroundColor: sel ? '#facc15' : '#0f172a',
          });
        });
      });

      this.modeButtons.push({ key: mode.key, cardBg, txt, badge, my, special: mode.special });
    });

    // 4. Primary Navigation Buttons + Cash Wager Selector
    const btnStartY = twoCol ? startY : startY + modes.length * (cardH + 7) + 28;
    const navW = twoCol ? 290 : Math.min(310, width - 40);
    const step = 36;

    const wagerOptions = [
      { amount: 0, label: 'NO BET' },
      { amount: 500, label: '$500' },
      { amount: 1500, label: '$1.5K' },
      { amount: 5000, label: '$5K' },
    ];
    this.selectedWager = this.registry.get('raceWager') || 0;
    const playerMoney = save.getMoney();
    if (this.selectedWager > playerMoney) this.selectedWager = 0;

    const wagerY = btnStartY - 18;
    const wagerPillW = Math.floor((navW - 18) / 4);
    const wagerStartX = navColX - navW / 2;
    this.wagerPills = [];

    wagerOptions.forEach((opt, i) => {
      const px = wagerStartX + i * (wagerPillW + 6) + wagerPillW / 2;
      const canAfford = playerMoney >= opt.amount;
      const isSel = this.selectedWager === opt.amount;
      const pill = this.add.text(px, wagerY, opt.label, {
        fontSize: '11px',
        fontFamily: '"JetBrains Mono", monospace',
        fontStyle: 'bold',
        color: !canAfford ? '#475569' : isSel ? '#060913' : '#facc15',
        backgroundColor: isSel ? '#facc15' : '#0f172a',
        padding: { x: 7, y: 4 }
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
              color: !w.canAfford ? '#475569' : sel ? '#060913' : '#facc15',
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

    // PLAY Button (Hero CTA)
    this.createNavButton(navColX, btnStartY, playLabel, '#ffffff', 0x0284c7, 0x38bdf8, () => {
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
    }, navW, 38, '16px', true);

    // GARAGE Button
    this.createNavButton(navColX, btnStartY + step * 1 + 6, garageLabel, '#facc15', 0x0b1326, 0xfacc15, () => {
      this.scene.start('GarageScene');
    }, navW, 32, '13px');

    // PINK SLIP BOSSES Button
    const bossesDone = save.getDefeatedBosses().length;
    this.createNavButton(navColX, btnStartY + step * 2 + 6, `PINK SLIP BOSSES (${bossesDone}/5)`, '#f87171', 0x0b1326, 0xef4444, () => {
      this.scene.start('PinkSlipScene');
    }, navW, 32, '13px');

    // CRATE SHOP Button
    this.createNavButton(navColX, btnStartY + step * 3 + 6, 'ENGINE & TURBO CRATES', '#fbbf24', 0x161233, 0xf59e0b, () => {
      this.scene.start('CrateScene');
    }, navW, 32, '13px');

    // SPONSORS Button
    const activeSponsor = save.getActiveSponsor();
    this.createNavButton(navColX, btnStartY + step * 4 + 6, activeSponsor ? 'SPONSORS (ACTIVE)' : 'SPONSOR CONTRACTS', '#fb923c', 0x0b1326, 0xf97316, () => {
      this.scene.start('SponsorScene');
    }, navW, 32, '13px');

    // TOURNAMENT Button
    this.createNavButton(navColX, btnStartY + step * 5 + 6, 'TOURNAMENT', '#c084fc', 0x0b1326, 0xa855f7, () => {
      this.scene.start('TournamentScene');
    }, navW, 32, '13px');

    // RACE GHOST Button
    this.createNavButton(navColX, btnStartY + step * 6 + 6, 'RACE YOUR GHOST', '#38bdf8', 0x0b1326, 0x06b6d4, async () => {
      const ReplaySystem = (await import('../replaySystem.js')).default;
      const rs = new ReplaySystem();
      const mode = this.selectedMode === 'career' ? 'quartermile' : this.selectedMode;
      const bestReplay = await rs.getBestReplay(mode);

      if (!bestReplay) {
        const msg = this.add.text(width / 2, height / 2, 'No replays yet!\nComplete a race first.', {
          fontSize: '18px',
          fontFamily: '"Chakra Petch", sans-serif',
          fontStyle: 'bold',
          color: '#ef4444',
          backgroundColor: '#060913',
          padding: { x: 18, y: 12 },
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
    }, navW, 32, '13px');

    // STATISTICS Button
    this.createNavButton(navColX, btnStartY + step * 7 + 6, 'STATISTICS', '#4ade80', 0x0b1326, 0x22c55e, () => {
      this.scene.start('StatisticsScene');
    }, navW, 32, '13px');

    // SETTINGS & SAVE SLOTS side-by-side compact row
    const halfW = Math.floor((navW - 8) / 2);
    this.createNavButton(navColX - halfW / 2 - 4, btnStartY + step * 8 + 6, settingsLabel, '#cbd5e1', 0x0b1326, 0x64748b, () => {
      this.scene.start('SettingsScene');
    }, halfW, 32, '12px');

    this.createNavButton(navColX + halfW / 2 + 4, btnStartY + step * 8 + 6, 'SAVE SLOTS', '#cbd5e1', 0x0b1326, 0x64748b, () => {
      this.scene.start('SaveSelectScene');
    }, halfW, 32, '12px');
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
          fontSize: '16px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15',
          backgroundColor: '#060913', padding: { x: 18, y: 12 }, align: 'center'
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

  drawModeCard(graphics, x, y, w, h, isSelected, isSpecial = false) {
    graphics.clear();
    graphics.fillStyle(isSelected ? 0x0c2d4d : 0x090f1f, isSelected ? 0.96 : 0.84);
    graphics.fillRoundedRect(x, y, w, h, 7);
    // Crisp motorsport left accent stripe
    graphics.fillStyle(isSelected ? 0xfacc15 : (isSpecial ? 0xf59e0b : 0x334155), 1);
    graphics.fillRoundedRect(x, y + 3, 4, h - 6, 2);
    graphics.lineStyle(isSelected ? 2 : 1, isSelected ? 0x38bdf8 : 0x1e293b, 1);
    graphics.strokeRoundedRect(x, y, w, h, 7);
  }

  createNavButton(x, y, text, textColor, bgHex, accentHex, onClick, w = 280, h = 34, fontSize = '13px', isHero = false) {
    const bg = this.add.graphics();
    const draw = (hovered) => {
      bg.clear();
      bg.fillStyle(hovered ? (isHero ? 0x0ea5e9 : 0x15223d) : bgHex, isHero ? 0.98 : 0.9);
      bg.fillRoundedRect(x - w / 2, y, w, h, 7);
      if (!isHero) {
        bg.fillStyle(accentHex, hovered ? 1 : 0.75);
        bg.fillRoundedRect(x - w / 2, y + 4, 4, h - 8, 2);
      }
      bg.lineStyle(hovered || isHero ? 2 : 1, hovered ? accentHex : (isHero ? 0x7dd3fc : 0x1e293b), 1);
      bg.strokeRoundedRect(x - w / 2, y, w, h, 7);
    };
    draw(false);

    const hit = this.add.rectangle(x, y + h / 2, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
    const btn = this.add.text(x, y + h / 2, text, {
      fontSize,
      fontFamily: isHero ? '"Racing Sans One", "Chakra Petch", sans-serif' : '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: textColor,
      letterSpacing: isHero ? 1 : 0
    }).setOrigin(0.5);

    hit.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      onClick();
    });
    hit.on('pointerover', () => {
      draw(true);
      btn.setScale(1.02);
    });
    hit.on('pointerout', () => {
      draw(false);
      btn.setScale(1);
    });
    return btn;
  }
}
