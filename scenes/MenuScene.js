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

    // Smooth AAA screen fade-in
    this.cameras.main.fadeIn(220, 4, 7, 17);

    // Glowing cyan horizon line (static base) & animated neon road grid layer
    bg.lineStyle(3, 0x06b6d4, 0.85);
    bg.lineBetween(0, horizonY, width, horizonY);
    this.menuGrid = this.add.graphics();
    this.menuHorizonY = horizonY;
    this.menuGridOffset = 0;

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

    const isNarrow = width < 460;
    const stripY = titleY + (isNarrow ? 38 : 42);
    const pillW = Math.min(540, width - 24);
    const pillLeft = cx - pillW / 2;
    const pillRight = cx + pillW / 2;
    const stripBg = this.add.graphics();
    stripBg.fillStyle(0x090f20, 0.9);
    stripBg.fillRoundedRect(pillLeft, stripY - 19, pillW, 38, 19);
    stripBg.lineStyle(1, 0x38bdf8, 0.6);
    stripBg.strokeRoundedRect(pillLeft, stripY - 19, pillW, 38, 19);

    // Live Pixel-Art Car preview inside status pill (cleanly padded from text)
    const carX = pillLeft + (isNarrow ? 46 : 62);
    const carScale = isNarrow ? 0.72 : 0.88;
    if (underglowHex !== null) {
      stripBg.fillStyle(underglowHex, 0.45);
      stripBg.fillEllipse(carX, stripY + 10, isNarrow ? 62 : 76, 7);
    }
    const heroKey = createPixelCarTexture(this, carStyle, carPaint, 2, wheelColor, spoilerId);
    if (heroKey) {
      this.heroBaseY = stripY;
      this.heroCarSprite = this.add.image(carX, stripY, heroKey).setScale(carScale);
    }

    const carLabel = curCarDef ? curCarDef.name.toUpperCase() : 'CAR';
    const formatBanner = () => (
      isNarrow
        ? `${carLabel} | $${save.getMoney().toLocaleString()} | REP ${save.getReputation()}`
        : `${carLabel}   |   $${save.getMoney().toLocaleString()}   |   REP ${save.getReputation()}`
    );
    const textCenterX = ((carX + (isNarrow ? 40 : 50)) + (pillRight - 14)) / 2;
    this.statusBanner = this.add.text(textCenterX, stripY, formatBanner(), {
      fontSize: isNarrow ? '10px' : '13px',
      fontFamily: '"JetBrains Mono", "Chakra Petch", monospace',
      fontStyle: 'bold',
      color: '#e2e8f0'
    }).setOrigin(0.5);

    // Daily Login Bonus button (top-right on desktop, compact pill below status bar on narrow mobile)
    const isMobile = width < 760;
    let extraTopOffset = 0;
    if (save.canClaimDailyBonus()) {
      const nextStreak = save.getDailyStreak() + 1;
      const bonusAmt = getDailyBonusReward(nextStreak);
      const bx = isMobile ? cx : width - 16;
      const by = isMobile ? stripY + 32 : 22;
      if (isMobile) extraTopOffset = 24;
      const dailyBtn = this.add.text(bx, by, `DAILY BONUS +$${bonusAmt.toLocaleString()}`, {
        fontSize: '11px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#060913',
        backgroundColor: '#22c55e',
        padding: { x: 10, y: 4 }
      }).setOrigin(isMobile ? 0.5 : 1, 0.5).setInteractive({ useHandCursor: true });

      dailyBtn.on('pointerdown', () => {
        const res = save.claimDailyBonus(bonusAmt);
        if (res.claimed) {
          if (this.sfx) this.sfx.purchase();
          this.statusBanner.setText(formatBanner());
          dailyBtn.setText(`DAY ${res.streak} CLAIMED`).setStyle({ color: '#94a3b8', backgroundColor: '#1e293b' }).disableInteractive();
        }
      });
    } else if (!isMobile) {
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
      ? (isMobile ? `CAREER (${careerDone.length}/${careerSeries.length})` : `CAREER: ${nextCareer.name} (${careerDone.length}/${careerSeries.length})`)
      : `CAREER (${careerDone.length}/${careerSeries.length})`;

    const modes = [
      { key: 'eighthmile', label: isMobile ? '1/8 MILE' : '1/8 MILE SPRINT', sub: '201m' },
      { key: 'quartermile', label: isMobile ? '1/4 MILE' : '1/4 MILE DRAG', sub: '402m' },
      { key: 'halfmile', label: isMobile ? '1/2 MILE' : '1/2 MILE SPEED', sub: '804m' },
      { key: 'topspeed', label: 'TOP SPEED', sub: '1.0km' },
      { key: 'zero100', label: '0–100 KM/H', sub: 'ACCEL' },
      { key: 'zero200', label: '0–200 KM/H', sub: 'HYPER' },
      { key: 'roll', label: '60–100 ROLL', sub: 'HWY' },
      { key: 'career', label: careerLabel, sub: 'STORY', special: true },
    ];
    this.selectedMode = this.registry.get('raceMode') || 'quartermile';

    const twoCol = !isMobile;
    const modeColX = twoCol ? cx - 185 : cx;
    const navColX = twoCol ? cx + 185 : cx;
    const startY = Math.max(128, stripY + 38 + extraTopOffset);
    const cardW = twoCol ? 330 : Math.floor((Math.min(440, width - 24) - 8) / 2);
    const cardH = isMobile ? 36 : 36;

    // Column Header: RACE EVENTS
    const eventHeaderX = twoCol ? (modeColX - cardW / 2 + 4) : (cx - (cardW * 2 + 8) / 2 + 2);
    this.add.text(eventHeaderX, startY - 16, 'RACE EVENTS', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0, 0.5);

    this.modeButtons = [];
    modes.forEach((mode, idx) => {
      const mCol = twoCol ? 0 : (idx % 2);
      const mRow = twoCol ? idx : Math.floor(idx / 2);
      const cardLeftX = twoCol
        ? modeColX - cardW / 2
        : cx - (cardW * 2 + 8) / 2 + mCol * (cardW + 8);
      const my = startY + mRow * (cardH + 7);
      const isSelected = mode.key === this.selectedMode;

      const cardBg = this.add.graphics();
      this.drawModeCard(cardBg, cardLeftX, my, cardW, cardH, isSelected, mode.special);

      const hitZone = this.add.rectangle(cardLeftX + cardW / 2, my + cardH / 2, cardW, cardH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      const txt = this.add.text(cardLeftX + 12, my + cardH / 2, mode.label, {
        fontSize: isMobile ? '11px' : '13px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: isSelected ? '#ffffff' : (mode.special ? '#facc15' : '#cbd5e1')
      }).setOrigin(0, 0.5);

      const badge = this.add.text(cardLeftX + cardW - 8, my + cardH / 2, mode.sub, {
        fontSize: '9px',
        fontFamily: '"JetBrains Mono", monospace',
        fontStyle: 'bold',
        color: isSelected ? '#060913' : '#64748b',
        backgroundColor: isSelected ? '#facc15' : '#0f172a',
        padding: { x: 5, y: 2 }
      }).setOrigin(1, 0.5);

      hitZone.on('pointerdown', () => {
        if (this.sfx) this.sfx.click();
        this.selectedMode = mode.key;
        this.registry.set('raceMode', mode.key);
        this.modeButtons.forEach((b) => {
          const sel = b.key === mode.key;
          this.drawModeCard(b.cardBg, b.cardLeftX, b.my, cardW, cardH, sel, b.special);
          b.txt.setStyle({ color: sel ? '#ffffff' : (b.special ? '#facc15' : '#cbd5e1') });
          b.badge.setStyle({
            color: sel ? '#060913' : '#64748b',
            backgroundColor: sel ? '#facc15' : '#0f172a',
          });
        });
      });

      this.modeButtons.push({ key: mode.key, cardBg, txt, badge, my, cardLeftX, special: mode.special });
    });

    // 4. Primary Navigation Buttons + Cash Wager Selector
    const modesHeight = (twoCol ? modes.length : Math.ceil(modes.length / 2)) * (cardH + 7);
    const btnStartY = twoCol ? startY : startY + modesHeight + 30;
    const navW = twoCol ? 290 : Math.min(440, width - 24);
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
    }, navW, isMobile ? 42 : 38, '16px', true);

    const bossesDone = save.getDefeatedBosses().length;
    const activeSponsor = save.getActiveSponsor();
    const startGhostRace = async () => {
      const ReplaySystem = (await import('../replaySystem.js')).default;
      const rs = new ReplaySystem();
      const mode = this.selectedMode === 'career' ? 'quartermile' : this.selectedMode;
      const bestReplay = await rs.getBestReplay(mode);

      if (!bestReplay) {
        const msg = this.add.text(width / 2, height / 2, 'No replays yet!\nComplete a race first.', {
          fontSize: '16px',
          fontFamily: '"Chakra Petch", sans-serif',
          fontStyle: 'bold',
          color: '#ef4444',
          backgroundColor: '#060913',
          padding: { x: 18, y: 12 },
          align: 'center'
        }).setOrigin(0.5).setScrollFactor(0);

        this.time.delayedCall(2500, () => { if (msg.active) msg.destroy(); });
        return;
      }

      this.registry.set('raceMode', mode);
      this.registry.set('isGhostRace', true);
      this.registry.set('isTournamentRace', false);
      this.registry.set('pinkSlipBossId', null);
      this.scene.start('RaceScene');
    };

    let contentBottomY = btnStartY + 50;

    if (isMobile) {
      // Compact 2-column touch-friendly grid on mobile phones
      const gridItems = [
        { label: 'GARAGE', color: '#facc15', bg: 0x0b1326, accent: 0xfacc15, fn: () => this.scene.start('GarageScene') },
        { label: `BOSSES (${bossesDone}/5)`, color: '#f87171', bg: 0x0b1326, accent: 0xef4444, fn: () => this.scene.start('PinkSlipScene') },
        { label: 'CRATES', color: '#fbbf24', bg: 0x161233, accent: 0xf59e0b, fn: () => this.scene.start('CrateScene') },
        { label: activeSponsor ? 'SPONSORS *' : 'SPONSORS', color: '#fb923c', bg: 0x0b1326, accent: 0xf97316, fn: () => this.scene.start('SponsorScene') },
        { label: 'TOURNAMENT', color: '#c084fc', bg: 0x0b1326, accent: 0xa855f7, fn: () => this.scene.start('TournamentScene') },
        { label: 'RACE GHOST', color: '#38bdf8', bg: 0x0b1326, accent: 0x06b6d4, fn: startGhostRace },
        { label: 'STATISTICS', color: '#4ade80', bg: 0x0b1326, accent: 0x22c55e, fn: () => this.scene.start('StatisticsScene') },
        { label: settingsLabel, color: '#cbd5e1', bg: 0x0b1326, accent: 0x64748b, fn: () => this.scene.start('SettingsScene') },
      ];
      const cellW = Math.floor((navW - 8) / 2);
      const cellH = 38;
      gridItems.forEach((item, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const ix = navColX - navW / 2 + col * (cellW + 8) + cellW / 2;
        const iy = btnStartY + 50 + row * (cellH + 8);
        this.createNavButton(ix, iy, item.label, item.color, item.bg, item.accent, item.fn, cellW, cellH, '12px');
        contentBottomY = Math.max(contentBottomY, iy + cellH + 10);
      });
      this.createNavButton(navColX, contentBottomY, 'SAVE SLOTS', '#cbd5e1', 0x0b1326, 0x64748b, () => {
        this.scene.start('SaveSelectScene');
      }, navW, 34, '12px');
      contentBottomY += 54;
    } else {
      // Desktop right column
      this.createNavButton(navColX, btnStartY + step * 1 + 6, garageLabel, '#facc15', 0x0b1326, 0xfacc15, () => {
        this.scene.start('GarageScene');
      }, navW, 32, '13px');

      this.createNavButton(navColX, btnStartY + step * 2 + 6, `PINK SLIP BOSSES (${bossesDone}/5)`, '#f87171', 0x0b1326, 0xef4444, () => {
        this.scene.start('PinkSlipScene');
      }, navW, 32, '13px');

      this.createNavButton(navColX, btnStartY + step * 3 + 6, 'ENGINE & TURBO CRATES', '#fbbf24', 0x161233, 0xf59e0b, () => {
        this.scene.start('CrateScene');
      }, navW, 32, '13px');

      this.createNavButton(navColX, btnStartY + step * 4 + 6, activeSponsor ? 'SPONSORS (ACTIVE)' : 'SPONSOR CONTRACTS', '#fb923c', 0x0b1326, 0xf97316, () => {
        this.scene.start('SponsorScene');
      }, navW, 32, '13px');

      this.createNavButton(navColX, btnStartY + step * 5 + 6, 'TOURNAMENT', '#c084fc', 0x0b1326, 0xa855f7, () => {
        this.scene.start('TournamentScene');
      }, navW, 32, '13px');

      this.createNavButton(navColX, btnStartY + step * 6 + 6, 'RACE YOUR GHOST', '#38bdf8', 0x0b1326, 0x06b6d4, startGhostRace, navW, 32, '13px');

      this.createNavButton(navColX, btnStartY + step * 7 + 6, 'STATISTICS', '#4ade80', 0x0b1326, 0x22c55e, () => {
        this.scene.start('StatisticsScene');
      }, navW, 32, '13px');

      const halfW = Math.floor((navW - 8) / 2);
      this.createNavButton(navColX - halfW / 2 - 4, btnStartY + step * 8 + 6, settingsLabel, '#cbd5e1', 0x0b1326, 0x64748b, () => {
        this.scene.start('SettingsScene');
      }, halfW, 32, '12px');

      this.createNavButton(navColX + halfW / 2 + 4, btnStartY + step * 8 + 6, 'SAVE SLOTS', '#cbd5e1', 0x0b1326, 0x64748b, () => {
        this.scene.start('SaveSelectScene');
      }, halfW, 32, '12px');
      contentBottomY = btnStartY + step * 9 + 20;
    }

    // Smooth touch-drag + mouse-wheel vertical scroll when viewport is shorter than menu
    const maxScrollY = Math.max(0, contentBottomY - height);
    if (maxScrollY > 0) {
      this.cameras.main.setBounds(0, 0, width, contentBottomY);
      this.input.on('wheel', (_p, _go, _dx, dy) => {
        this.cameras.main.scrollY = Phaser.Math.Clamp(this.cameras.main.scrollY + dy * 0.6, 0, maxScrollY);
      });
      let dragStartY = null;
      let dragStartScroll = 0;
      this.input.on('pointerdown', (p) => { dragStartY = p.y; dragStartScroll = this.cameras.main.scrollY; });
      this.input.on('pointermove', (p) => {
        if (p.isDown && dragStartY !== null) {
          this.cameras.main.scrollY = Phaser.Math.Clamp(dragStartScroll + (dragStartY - p.y), 0, maxScrollY);
        }
      });
      this.input.on('pointerup', () => { dragStartY = null; });
    }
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

  update(time, delta) {
    // Animate synthwave horizon grid smoothly forward
    if (this.menuGrid) {
      const { width, height } = this.cameras.main;
      const cx = width / 2;
      const horizonY = this.menuHorizonY || Math.floor(height * 0.54);
      this.menuGridOffset = ((this.menuGridOffset || 0) + (delta || 16) * 0.00045) % 1;

      this.menuGrid.clear();
      this.menuGrid.lineStyle(1, 0x38bdf8, 0.22);
      const rows = 10;
      for (let i = 0; i < rows; i++) {
        const t = (i + this.menuGridOffset) / rows;
        const gy = horizonY + Math.pow(t, 1.75) * (height - horizonY);
        this.menuGrid.lineBetween(0, gy, width, gy);
      }
      for (let x = -width * 0.35; x <= width * 1.35; x += 95) {
        this.menuGrid.lineBetween(cx, horizonY, x, height);
      }
    }

    // Subtle living engine idle vibration on the showcased hero car
    if (this.heroCarSprite && this.heroBaseY !== undefined) {
      this.heroCarSprite.y = this.heroBaseY + Math.sin(time * 0.032) * 0.55;
    }
  }
}
