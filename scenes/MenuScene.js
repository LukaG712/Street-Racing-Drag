// MenuScene.js
// Main menu with midnight neon skyline, live pixel-art hero car showcase,
// motorsport typography, mode cards, cash wagers, and daily login bonus.

import * as save from '../save.js';
import SFX from '../sfx.js';
import { t } from '../i18n.js';
import { getDailyBonusReward, getWheelById } from '../pinkSlip.js';
import { getUnderglowById } from '../cosmetics.js';
import { createPixelCarTexture, getCarStyleForId } from '../pixelArt.js';
import { SecretSequence, titleZone } from '../secretVault.js';
import { getRank } from '../ranks.js';
import { WAGER_TIERS, getWagerDifficultyProfile } from '../aiRivals.js';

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

    // 2. Game Title Banner (Slanted Motorsport Display with layered glow + Secret 3-tap trigger!)
    const titleY = Math.max(36, height * 0.055);
    const titleSize = width < 560 ? '36px' : '46px';
    this.add.text(cx + 3, titleY + 3, 'STREET RACING: DRAG', {
      fontSize: titleSize,
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: '#78350f'
    }).setOrigin(0.5);

    this.secretModal = null;
    const titleText = this.add.text(cx, titleY, 'STREET RACING: DRAG', {
      fontSize: titleSize,
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: '#facc15',
      stroke: '#060913',
      strokeThickness: 5
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    // Hidden unlock: a secret tap pattern on the title or a typed word (see README). No visible hint.
    this.secretSeq = new SecretSequence();
    titleText.on('pointerdown', (pointer) => {
      const b = titleText.getBounds();
      if (this.secretSeq.push(titleZone(pointer.worldX ?? pointer.x, b.left, b.right))) {
        this.openSecretVaultModal();
      }
    });
    this.input.keyboard?.on('keydown', (ev) => {
      if (this.secretModal) return;
      if (this.secretSeq.push(ev.key)) this.openSecretVaultModal();
    });

    // Once discovered, a small VAULT shortcut appears in the corner.
    if (save.getSecretRaceUnlocked()) {
      const secretBadge = this.add.text(14, 22, '💰 VAULT', {
        fontSize: '11px',
        fontFamily: '"JetBrains Mono", monospace',
        fontStyle: 'bold',
        color: '#facc15',
        backgroundColor: '#291c04',
        padding: { x: 8, y: 4 },
      }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true }).setDepth(15);
      secretBadge.on('pointerdown', () => this.openSecretVaultModal());
    }

    // Status Pill Bar + Live Current Pixel Car Showcase
    const parts = this.registry.get('parts');
    const curCarId = save.getCurrentCarId() || 1;
    const curCarDef = parts?.cars?.find((c) => c.id === curCarId);
    const carPaint = save.getCarPaint(curCarId) || 0xd97706;
    const carStyle = save.getCarBodyStyle(curCarId) || getCarStyleForId(curCarId);
    const wheelColor = getWheelById(save.getCarWheelStyle(curCarId)).color;
    const spoilerId = save.getCarSpoiler(curCarId);
    const underglowHex = getUnderglowById(save.getCarUnderglow(curCarId)).hex;

    const isNarrow = width < 560;
    const stripY = titleY + (isNarrow ? 44 : 44);
    const pillW = Math.min(540, width - 28);
    const pillLeft = cx - pillW / 2;
    const pillRight = cx + pillW / 2;
    const stripBg = this.add.graphics();
    stripBg.fillGradientStyle(0x111c36, 0x111c36, 0x070d1d, 0x070d1d, 0.94);
    stripBg.fillRoundedRect(pillLeft, stripY - 22, pillW, 44, 22);
    stripBg.lineStyle(1.5, 0x38bdf8, 0.7);
    stripBg.strokeRoundedRect(pillLeft, stripY - 22, pillW, 44, 22);
    // Subtle glossy top highlight
    stripBg.lineStyle(1, 0xbae6fd, 0.25);
    stripBg.lineBetween(pillLeft + 24, stripY - 20, pillRight - 24, stripY - 20);

    // Live Pixel-Art Car preview inside status pill (cleanly padded from text)
    const carX = pillLeft + (isNarrow ? 54 : 64);
    const carScale = isNarrow ? 0.86 : 0.92;
    if (underglowHex !== null) {
      stripBg.fillStyle(underglowHex, 0.5);
      stripBg.fillEllipse(carX, stripY + 12, isNarrow ? 70 : 80, 8);
    }
    const heroKey = createPixelCarTexture(this, carStyle, carPaint, 2, wheelColor, spoilerId);
    if (heroKey) {
      this.heroBaseY = stripY;
      this.heroCarSprite = this.add.image(carX, stripY, heroKey).setScale(carScale);
    }

    const carLabel = curCarDef ? curCarDef.name.toUpperCase() : 'CAR';
    const formatBanner = () => (
      isNarrow
        ? `${carLabel}  |  $${save.getMoney().toLocaleString()}  |  ${getRank(save.getReputation()).rank.icon} REP ${save.getReputation()}`
        : `${carLabel}   |   $${save.getMoney().toLocaleString()}   |   ${getRank(save.getReputation()).rank.icon} ${getRank(save.getReputation()).rank.name.toUpperCase()} · REP ${save.getReputation()}`
    );
    const textCenterX = ((carX + (isNarrow ? 46 : 52)) + (pillRight - 14)) / 2;
    this.statusBanner = this.add.text(textCenterX, stripY, formatBanner(), {
      fontSize: isNarrow ? '13px' : '14px',
      fontFamily: '"JetBrains Mono", "Chakra Petch", monospace',
      fontStyle: 'bold',
      color: '#f1f5f9'
    }).setOrigin(0.5);

    // Daily Login Bonus button (top-right on desktop, glowing pill below status bar on mobile)
    const isMobile = width < 760;
    let extraTopOffset = 0;
    if (save.canClaimDailyBonus()) {
      const nextStreak = save.getDailyStreak() + 1;
      const bonusAmt = getDailyBonusReward(nextStreak);
      const bx = isMobile ? cx : width - 16;
      const by = isMobile ? stripY + 38 : 22;
      if (isMobile) extraTopOffset = 30;
      const dailyBtn = this.add.text(bx, by, `DAILY BONUS +$${bonusAmt.toLocaleString()}`, {
        fontSize: isMobile ? '13px' : '12px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#04120a',
        backgroundColor: '#22c55e',
        padding: { x: 14, y: 6 }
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
        fontSize: '12px',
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
      { key: 'mile', label: isMobile ? '1 MILE' : '1 MILE HIGH-SPEED', sub: '1609m' },
      { key: 'zero60', label: '0–60 MPH', sub: 'LAUNCH' },
      { key: 'zero100', label: '0–100 KM/H', sub: 'ACCEL' },
      { key: 'zero200', label: '0–200 KM/H', sub: 'HYPER' },
      { key: 'roll', label: '60–100 ROLL', sub: 'HWY' },
      { key: 'career', label: careerLabel, sub: 'STORY', special: true },
    ];
    this.selectedMode = this.registry.get('raceMode') || 'quartermile';

    const twoCol = !isMobile;
    const modeColX = twoCol ? cx - 185 : cx;
    const navColX = twoCol ? cx + 185 : cx;
    const startY = twoCol
      ? Math.max(170, stripY + 72 + extraTopOffset)
      : Math.max(146, stripY + 46 + extraTopOffset);
    const cardW = twoCol ? 330 : Math.floor((Math.min(472, width - 28) - 10) / 2);
    const cardH = isMobile ? 46 : 38;
    const cardGap = isMobile ? 9 : 8;

    // Column Header: RACE EVENTS
    const eventHeaderX = twoCol ? (modeColX - cardW / 2 + 4) : (cx - (cardW * 2 + 10) / 2 + 2);
    this.add.text(eventHeaderX, startY - 18, 'RACE EVENTS', {
      fontSize: isMobile ? '13px' : '12px',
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
        : cx - (cardW * 2 + 10) / 2 + mCol * (cardW + 10);
      const my = startY + mRow * (cardH + cardGap);
      const isSelected = mode.key === this.selectedMode;

      const cardBg = this.add.graphics();
      this.drawModeCard(cardBg, cardLeftX, my, cardW, cardH, isSelected, mode.special);

      const hitZone = this.add.rectangle(cardLeftX + cardW / 2, my + cardH / 2, cardW, cardH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      const txt = this.add.text(cardLeftX + 14, my + cardH / 2, mode.label, {
        fontSize: isMobile ? '14px' : '13px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: isSelected ? '#ffffff' : (mode.special ? '#facc15' : '#e2e8f0')
      }).setOrigin(0, 0.5);

      const badge = this.add.text(cardLeftX + cardW - 10, my + cardH / 2, mode.sub, {
        fontSize: isMobile ? '11px' : '10px',
        fontFamily: '"JetBrains Mono", monospace',
        fontStyle: 'bold',
        color: isSelected ? '#060913' : '#94a3b8',
        backgroundColor: isSelected ? '#facc15' : '#0f172a',
        padding: { x: 6, y: 3 }
      }).setOrigin(1, 0.5);

      hitZone.on('pointerdown', () => {
        if (this.sfx) this.sfx.click();
        this.selectedMode = mode.key;
        this.registry.set('raceMode', mode.key);
        this.modeButtons.forEach((b) => {
          const sel = b.key === mode.key;
          this.drawModeCard(b.cardBg, b.cardLeftX, b.my, cardW, cardH, sel, b.special);
          b.txt.setStyle({ color: sel ? '#ffffff' : (b.special ? '#facc15' : '#e2e8f0') });
          b.badge.setStyle({
            color: sel ? '#060913' : '#94a3b8',
            backgroundColor: sel ? '#facc15' : '#0f172a',
          });
        });
      });

      this.modeButtons.push({ key: mode.key, cardBg, txt, badge, my, cardLeftX, special: mode.special });
    });

    // 4. Primary Navigation Buttons + Risk/Reward Cash Wager Selector
    const modesHeight = (twoCol ? modes.length : Math.ceil(modes.length / 2)) * (cardH + cardGap);
    const navW = twoCol ? 310 : Math.min(472, width - 28);
    const step = 36;

    this.selectedWager = this.registry.get('raceWager') || 0;
    const playerMoney = save.getMoney();
    if (this.selectedWager > playerMoney) this.selectedWager = 0;

    // Align right column cleanly below hero bar on desktop (mirrors RACE EVENTS header!)
    if (twoCol) {
      this.add.text(navColX - navW / 2 + 4, startY - 18, 'STAKES & ENEMY DIFFICULTY', {
        fontSize: '12px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#facc15'
      }).setOrigin(0, 0.5);
    }

    const wagerY = twoCol ? startY + 14 : startY + modesHeight + 16;
    const wagerInfoY = wagerY + 23;
    const btnStartY = twoCol ? startY + 56 : startY + modesHeight + 56;
    const wagerGap = 5;
    const wagerPillW = Math.floor((navW - wagerGap * (WAGER_TIERS.length - 1)) / WAGER_TIERS.length);
    const wagerStartX = navColX - navW / 2;
    this.wagerPills = [];

    const initialProfile = getWagerDifficultyProfile(this.selectedWager);
    this.wagerInfoText = this.add.text(navColX, wagerInfoY, initialProfile.summary, {
      fontSize: isMobile ? '10.5px' : '10px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: initialProfile.color,
    }).setOrigin(0.5);

    WAGER_TIERS.forEach((opt, i) => {
      const px = wagerStartX + i * (wagerPillW + wagerGap) + wagerPillW / 2;
      const canAfford = playerMoney >= opt.amount;
      const isSel = this.selectedWager === opt.amount;
      const pillBg = this.add.graphics();
      const drawPill = (sel) => {
        pillBg.clear();
        const hex = Phaser.Display.Color.HexStringToColor(opt.color).color;
        pillBg.fillStyle(sel ? hex : 0x0f172a, sel ? 0.96 : 0.92);
        pillBg.fillRoundedRect(px - wagerPillW / 2, wagerY - 14, wagerPillW, 28, 6);
        pillBg.lineStyle(1.3, !canAfford ? 0x1e293b : sel ? 0xffffff : hex, !canAfford ? 0.6 : 0.75);
        pillBg.strokeRoundedRect(px - wagerPillW / 2, wagerY - 14, wagerPillW, 28, 6);
      };
      drawPill(isSel);

      const pillTxt = this.add.text(px, wagerY, opt.label, {
        fontSize: isMobile ? '11px' : '9.5px',
        fontFamily: '"JetBrains Mono", monospace',
        fontStyle: 'bold',
        color: !canAfford ? '#475569' : isSel ? '#060913' : opt.color,
      }).setOrigin(0.5);

      const hit = this.add.rectangle(px, wagerY, wagerPillW, 28, 0x000000, 0);
      if (canAfford) {
        hit.setInteractive({ useHandCursor: true });
        hit.on('pointerdown', () => {
          if (this.sfx) this.sfx.click();
          this.selectedWager = opt.amount;
          this.registry.set('raceWager', opt.amount);
          this.wagerInfoText.setText(opt.summary).setColor(opt.color);
          this.wagerPills.forEach((w) => {
            const sel = w.amount === opt.amount;
            w.drawPill(sel);
            w.pillTxt.setStyle({
              color: !w.canAfford ? '#475569' : sel ? '#060913' : w.color,
            });
          });
        });
      }
      this.wagerPills.push({ amount: opt.amount, canAfford, color: opt.color, drawPill, pillTxt });
    });

    const playLabel = t('play') !== 'play' ? t('play').toUpperCase() : 'PLAY / RACE';
    const garageLabel = t('garage') !== 'garage' ? t('garage').toUpperCase() : 'GARAGE & TUNING';
    const settingsLabel = t('settings') !== 'settings' ? t('settings').toUpperCase() : 'SETTINGS';

    // PLAY Button (Hero CTA)
    this.createNavButton(navColX, btnStartY, playLabel, '#ffffff', 0x0284c7, 0x38bdf8, () => {
      this.registry.set('isTournamentRace', false);
      this.registry.set('isSecretVaultRace', false);
      this.registry.set('careerStageId', null);
      this.registry.set('pinkSlipBossId', null);
      this.registry.set('raceWager', this.selectedWager);
      if (this.selectedMode === 'career') {
        this.startCareerRace();
      } else {
        this.registry.set('raceMode', this.selectedMode);
        this.scene.start('RaceScene');
      }
    }, navW, isMobile ? 54 : 40, isMobile ? '22px' : '17px', true);

    const bossesDone = save.getDefeatedBosses().length;
    const activeSponsor = save.getActiveSponsor();

    let contentBottomY = btnStartY + 64;

    if (isMobile) {
      // Crisp 2-column touch-friendly grid on HD mobile phones
      const gridItems = [
        { label: 'GARAGE', color: '#facc15', bg: 0x0c152b, accent: 0xfacc15, fn: () => this.scene.start('GarageScene') },
        { label: 'PARTS SHOP', color: '#38bdf8', bg: 0x0c152b, accent: 0x38bdf8, fn: () => this.scene.start('ShopScene', { tab: 'parts' }) },
        { label: `BOSSES (${bossesDone}/5)`, color: '#f87171', bg: 0x0c152b, accent: 0xef4444, fn: () => this.scene.start('PinkSlipScene') },
        { label: 'CRATES', color: '#fbbf24', bg: 0x161233, accent: 0xf59e0b, fn: () => this.scene.start('CrateScene') },
        { label: activeSponsor ? 'SPONSORS *' : 'SPONSORS', color: '#fb923c', bg: 0x0c152b, accent: 0xf97316, fn: () => this.scene.start('SponsorScene') },
        { label: 'TOURNAMENT', color: '#c084fc', bg: 0x0c152b, accent: 0xa855f7, fn: () => this.scene.start('TournamentScene') },
        { label: 'STATISTICS', color: '#4ade80', bg: 0x0c152b, accent: 0x22c55e, fn: () => this.scene.start('StatisticsScene') },
        { label: 'LAUNCH LAB', color: '#f472b6', bg: 0x0c152b, accent: 0xec4899, fn: () => this.scene.start('LaunchLabScene') },
        { label: settingsLabel, color: '#e2e8f0', bg: 0x0c152b, accent: 0x64748b, fn: () => this.scene.start('SettingsScene') },
      ];
      const cellW = Math.floor((navW - 10) / 2);
      const cellH = 54;
      gridItems.forEach((item, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const ix = navColX - navW / 2 + col * (cellW + 10) + cellW / 2;
        const iy = btnStartY + 64 + row * (cellH + 10);
        this.createNavButton(ix, iy, item.label, item.color, item.bg, item.accent, item.fn, cellW, cellH, '15px');
        contentBottomY = Math.max(contentBottomY, iy + cellH + 12);
      });
      this.createNavButton(navColX, contentBottomY, 'SAVE SLOTS', '#e2e8f0', 0x0c152b, 0x64748b, () => {
        this.scene.start('SaveSelectScene');
      }, navW, 44, '14px');
      contentBottomY += 64;
    } else {
      // Desktop right column
      this.createNavButton(navColX, btnStartY + step * 1 + 8, garageLabel, '#facc15', 0x0c152b, 0xfacc15, () => {
        this.scene.start('GarageScene');
      }, navW, 33, '13px');

      this.createNavButton(navColX, btnStartY + step * 2 + 8, 'PERFORMANCE PARTS SHOP', '#38bdf8', 0x0c152b, 0x38bdf8, () => {
        this.scene.start('ShopScene', { tab: 'parts' });
      }, navW, 33, '13px');

      this.createNavButton(navColX, btnStartY + step * 3 + 8, `PINK SLIP BOSSES (${bossesDone}/5)`, '#f87171', 0x0c152b, 0xef4444, () => {
        this.scene.start('PinkSlipScene');
      }, navW, 33, '13px');

      this.createNavButton(navColX, btnStartY + step * 4 + 8, 'ENGINE & TURBO CRATES', '#fbbf24', 0x161233, 0xf59e0b, () => {
        this.scene.start('CrateScene');
      }, navW, 33, '13px');

      this.createNavButton(navColX, btnStartY + step * 5 + 8, activeSponsor ? 'SPONSORS (ACTIVE)' : 'SPONSOR CONTRACTS', '#fb923c', 0x0c152b, 0xf97316, () => {
        this.scene.start('SponsorScene');
      }, navW, 33, '13px');

      this.createNavButton(navColX, btnStartY + step * 6 + 8, 'TOURNAMENT', '#c084fc', 0x0c152b, 0xa855f7, () => {
        this.scene.start('TournamentScene');
      }, navW, 33, '13px');

      const halfRowW = Math.floor((navW - 8) / 2);
      this.createNavButton(navColX - halfRowW / 2 - 4, btnStartY + step * 7 + 8, 'STATISTICS', '#4ade80', 0x0c152b, 0x22c55e, () => {
        this.scene.start('StatisticsScene');
      }, halfRowW, 33, '12px');

      this.createNavButton(navColX + halfRowW / 2 + 4, btnStartY + step * 7 + 8, 'LAUNCH LAB', '#f472b6', 0x0c152b, 0xec4899, () => {
        this.scene.start('LaunchLabScene');
      }, halfRowW, 33, '12px');

      const halfW = Math.floor((navW - 8) / 2);
      this.createNavButton(navColX - halfW / 2 - 4, btnStartY + step * 8 + 8, settingsLabel, '#e2e8f0', 0x0c152b, 0x64748b, () => {
        this.scene.start('SettingsScene');
      }, halfW, 33, '12px');

      this.createNavButton(navColX + halfW / 2 + 4, btnStartY + step * 8 + 8, 'SAVE SLOTS', '#e2e8f0', 0x0c152b, 0x64748b, () => {
        this.scene.start('SaveSelectScene');
      }, halfW, 33, '12px');
      contentBottomY = btnStartY + step * 9 + 24;
    }

    // Make sure every mode card stays reachable on short screens
    const modeRows = twoCol ? modes.length : Math.ceil(modes.length / 2);
    contentBottomY = Math.max(contentBottomY, startY + modeRows * (cardH + cardGap) + 16);

    // Rank progress strip across the very top of the menu
    const rankInfo = getRank(save.getReputation());
    const strip = this.add.graphics().setScrollFactor(0).setDepth(30);
    strip.fillStyle(0x0f172a, 1);
    strip.fillRect(0, 0, width, 4);
    strip.fillStyle(0xfacc15, 1);
    strip.fillRect(0, 0, width * rankInfo.progress, 4);

    // Smooth touch-drag + mouse-wheel vertical scroll when viewport is shorter than menu
    const maxScrollY = Math.max(0, contentBottomY - height);
    if (maxScrollY > 0) {
      this.cameras.main.setBounds(0, 0, width, contentBottomY);
      this.input.on('wheel', (_p, _go, _dx, dy) => {
        if (this.secretModal) return;
        this.cameras.main.scrollY = Phaser.Math.Clamp(this.cameras.main.scrollY + dy * 0.6, 0, maxScrollY);
      });
      let dragStartY = null;
      let dragStartScroll = 0;
      this.input.on('pointerdown', (p) => {
        if (this.secretModal) return;
        dragStartY = p.y;
        dragStartScroll = this.cameras.main.scrollY;
      });
      this.input.on('pointermove', (p) => {
        if (this.secretModal) return;
        if (p.isDown && dragStartY !== null) {
          this.cameras.main.scrollY = Phaser.Math.Clamp(dragStartScroll + (dragStartY - p.y), 0, maxScrollY);
        }
      });
      this.input.on('pointerup', () => { dragStartY = null; });
    }
  }

  openSecretVaultModal() {
    if (this.secretModal) {
      this.secretModal.destroy(true);
      this.secretModal = null;
    }
    save.setSecretRaceUnlocked(true);
    if (this.sfx) this.sfx.achievement();

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;
    const modal = this.add.container(0, 0).setDepth(300).setScrollFactor(0);
    this.secretModal = modal;

    const backdrop = this.add.rectangle(cx, cy, width, height, 0x020617, 0.84).setInteractive();
    backdrop.on('pointerdown', () => {
      modal.destroy(true);
      this.secretModal = null;
    });
    modal.add(backdrop);

    const pw = Math.min(410, width - 28);
    const ph = 250;
    const card = this.add.graphics();
    card.fillGradientStyle(0x2a1a05, 0x1c1205, 0x090d16, 0x090d16, 0.98);
    card.fillRoundedRect(cx - pw / 2, cy - ph / 2, pw, ph, 14);
    card.lineStyle(2.5, 0xfacc15, 0.98);
    card.strokeRoundedRect(cx - pw / 2, cy - ph / 2, pw, ph, 14);
    modal.add(card);

    modal.add(this.add.text(cx, cy - 92, '🕵️ SECRET RACE DISCOVERED!', {
      fontSize: '19px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15',
    }).setOrigin(0.5));

    modal.add(this.add.text(cx, cy - 60, 'MIDNIGHT VAULT HEIST: RUSTY\'S GOLD VAN', {
      fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
    }).setOrigin(0.5));

    modal.add(this.add.text(cx, cy - 18, 'Opponent: Overloaded 55 HP / 2,950 KG Armored Gold Van\nDifficulty: ULTRA EASY (Even a stock starter destroys it!)\n\nJACKPOT PAYOUT: $250,000 CASH + 150 REP + SALVAGE PIECE!', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color: '#fde68a', align: 'center', wordWrap: { width: pw - 32 }, lineSpacing: 4,
    }).setOrigin(0.5));

    const btnW = Math.floor((pw - 40) / 2);
    const btnY = cy + 66;

    // Close button
    const closeBg = this.add.graphics();
    closeBg.fillStyle(0x1e293b, 1);
    closeBg.fillRoundedRect(cx - pw / 2 + 14, btnY, btnW, 44, 9);
    closeBg.lineStyle(1.5, 0x475569, 1);
    closeBg.strokeRoundedRect(cx - pw / 2 + 14, btnY, btnW, 44, 9);
    const closeHit = this.add.rectangle(cx - pw / 2 + 14 + btnW / 2, btnY + 22, btnW, 44, 0x000000, 0).setInteractive({ useHandCursor: true });
    const closeTxt = this.add.text(cx - pw / 2 + 14 + btnW / 2, btnY + 22, 'MAYBE LATER', {
      fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#cbd5e1',
    }).setOrigin(0.5);
    closeHit.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      modal.destroy(true);
      this.secretModal = null;
    });

    // Launch Secret Race button
    const goX = cx + 6;
    const goBg = this.add.graphics();
    goBg.fillStyle(0xfacc15, 1);
    goBg.fillRoundedRect(goX, btnY, btnW, 44, 9);
    goBg.lineStyle(1.5, 0xfef08a, 1);
    goBg.strokeRoundedRect(goX, btnY, btnW, 44, 9);
    const goHit = this.add.rectangle(goX + btnW / 2, btnY + 22, btnW, 44, 0x000000, 0).setInteractive({ useHandCursor: true });
    const goTxt = this.add.text(goX + btnW / 2, btnY + 22, '💰 RACE FOR $250K!', {
      fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#040711',
    }).setOrigin(0.5);
    goHit.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      modal.destroy(true);
      this.secretModal = null;
      this.registry.set('raceMode', 'eighthmile');
      this.registry.set('isSecretVaultRace', true);
      this.registry.set('isTournamentRace', false);
      this.registry.set('careerStageId', null);
      this.registry.set('pinkSlipBossId', null);
      this.registry.set('raceWager', 0);
      this.scene.start('RaceScene');
    });

    modal.add([closeBg, closeHit, closeTxt, goBg, goHit, goTxt]);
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
      const nextLocked = raceModes.career.series.find((s) => !careerProgress.includes(s.id));
      const lockMsg = nextLocked
        ? `Next Career Stage: "${nextLocked.name}"\nRequires ${nextLocked.requiredRep} REP (You have ${currentRep} REP)`
        : `🏆 ALL ${raceModes.career.series.length} CAREER STAGES COMPLETED!\nYou are in the Drag Racing Hall of Fame!`;
      const msg = this.add.text(this.cameras.main.width / 2, this.cameras.main.height / 2, lockMsg, {
        fontSize: '15px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15',
        backgroundColor: '#060913', padding: { x: 18, y: 12 }, align: 'center'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(200);
      this.time.delayedCall(2600, () => { if (msg.active) msg.destroy(); });
      return;
    }
    this.openStoryCard(nextEvent, careerProgress.length, raceModes.career.series.length);
  }

  launchCareerEvent(nextEvent) {
    this.registry.set('raceMode', nextEvent.race);
    this.registry.set('careerStageId', nextEvent.id);
    this.registry.set('careerEvent', nextEvent);
    this.registry.set('isTournamentRace', false);
    this.registry.set('isSecretVaultRace', false);
    this.registry.set('pinkSlipBossId', null);
    this.registry.set('raceWager', 0);
    this.scene.start('RaceScene');
  }

  openStoryCard(ev, done, total) {
    if (this.secretModal) return;
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;
    const modal = this.add.container(0, 0).setDepth(300).setScrollFactor(0);
    this.secretModal = modal; // reuse the modal guard so menu scrolling is paused
    const close = () => { modal.destroy(true); this.secretModal = null; };
    modal.add(this.add.rectangle(cx, cy, width, height, 0x020617, 0.88).setInteractive().on('pointerdown', close));
    const pw = Math.min(440, width - 28);
    const ph = 300;
    const card = this.add.graphics();
    card.fillGradientStyle(0x0f172a, 0x0f172a, 0x1e1b4b, 0x090d16, 0.98);
    card.fillRoundedRect(cx - pw / 2, cy - ph / 2, pw, ph, 14);
    card.lineStyle(2.5, 0x38bdf8, 0.95);
    card.strokeRoundedRect(cx - pw / 2, cy - ph / 2, pw, ph, 14);
    modal.add(card);
    const font = '"Chakra Petch", sans-serif';
    modal.add(this.add.text(cx, cy - 122, ev.act || 'STORY', { fontSize: '11px', fontFamily: font, fontStyle: 'bold', color: '#94a3b8' }).setOrigin(0.5));
    modal.add(this.add.text(cx, cy - 98, `CHAPTER ${done + 1}/${total}: ${ev.name.toUpperCase()}`, {
      fontSize: '18px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15', align: 'center', wordWrap: { width: pw - 28 } }).setOrigin(0.5));
    modal.add(this.add.text(cx, cy - 36, ev.story || '', {
      fontSize: '12px', fontFamily: font, color: '#e2e8f0', align: 'center', wordWrap: { width: pw - 40 }, lineSpacing: 4 }).setOrigin(0.5));
    modal.add(this.add.text(cx, cy + 36, `RIVAL: ${ev.rival || 'Unknown'}\nGOAL: ${ev.objective || ''}\nPRIZE: $${ev.reward.toLocaleString()} + ${ev.repReward} REP`, {
      fontSize: '12px', fontFamily: font, fontStyle: 'bold', color: '#38bdf8', align: 'center', lineSpacing: 4 }).setOrigin(0.5));
    const mk = (x, label, fill, txt, fn) => {
      const bw = Math.floor((pw - 40) / 2);
      const g = this.add.graphics();
      g.fillStyle(fill, 1);
      g.fillRoundedRect(x, cy + 96, bw, 42, 9);
      const hit = this.add.rectangle(x + bw / 2, cy + 117, bw, 42, 0x000000, 0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { if (this.sfx) this.sfx.click(); fn(); });
      const t = this.add.text(x + bw / 2, cy + 117, label, { fontSize: '13px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: txt }).setOrigin(0.5);
      modal.add([g, hit, t]);
    };
    mk(cx - pw / 2 + 14, 'NOT YET', 0x1e293b, '#cbd5e1', close);
    mk(cx + 6, 'RACE!', 0x38bdf8, '#040711', () => { close(); this.launchCareerEvent(ev); });
  }

  drawModeCard(graphics, x, y, w, h, isSelected, isSpecial = false) {
    graphics.clear();
    if (isSelected) {
      graphics.fillGradientStyle(0x113a63, 0x113a63, 0x08203a, 0x08203a, 0.96);
    } else {
      graphics.fillGradientStyle(0x111a33, 0x111a33, 0x080e1f, 0x080e1f, 0.88);
    }
    graphics.fillRoundedRect(x, y, w, h, 9);
    // Subtle glossy top highlight
    graphics.lineStyle(1, isSelected ? 0x7dd3fc : 0x334155, isSelected ? 0.55 : 0.35);
    graphics.lineBetween(x + 10, y + 1, x + w - 10, y + 1);
    // Crisp motorsport left accent stripe
    graphics.fillStyle(isSelected ? 0xfacc15 : (isSpecial ? 0xf59e0b : 0x334155), 1);
    graphics.fillRoundedRect(x + 1, y + 4, 4, h - 8, 2);
    graphics.lineStyle(isSelected ? 2 : 1, isSelected ? 0x38bdf8 : 0x1e293b, 1);
    graphics.strokeRoundedRect(x, y, w, h, 9);
  }

  createNavButton(x, y, text, textColor, bgHex, accentHex, onClick, w = 280, h = 34, fontSize = '13px', isHero = false) {
    const bg = this.add.graphics();
    const draw = (hovered) => {
      bg.clear();
      // Subtle 3D drop shadow
      bg.fillStyle(0x02040a, 0.55);
      bg.fillRoundedRect(x - w / 2, y + 3, w, h, 9);

      if (isHero) {
        bg.fillGradientStyle(hovered ? 0x38bdf8 : 0x0ea5e9, hovered ? 0x38bdf8 : 0x0ea5e9, 0x0369a1, 0x0369a1, 1);
        bg.fillRoundedRect(x - w / 2, y, w, h, 9);
        // Glossy top specular edge
        bg.fillStyle(0xe0f2fe, 0.28);
        bg.fillRoundedRect(x - w / 2 + 4, y + 2, w - 8, Math.floor(h * 0.32), 6);
        bg.lineStyle(2, hovered ? 0xe0f2fe : 0x7dd3fc, 1);
        bg.strokeRoundedRect(x - w / 2, y, w, h, 9);
      } else {
        bg.fillGradientStyle(hovered ? 0x1a2a4d : bgHex, hovered ? 0x1a2a4d : bgHex, 0x070d1c, 0x070d1c, 0.94);
        bg.fillRoundedRect(x - w / 2, y, w, h, 9);
        bg.lineStyle(1, 0x334155, 0.45);
        bg.lineBetween(x - w / 2 + 10, y + 1, x + w / 2 - 10, y + 1);
        bg.fillStyle(accentHex, hovered ? 1 : 0.82);
        bg.fillRoundedRect(x - w / 2 + 1, y + 5, 4, h - 10, 2);
        bg.lineStyle(hovered ? 2 : 1, hovered ? accentHex : 0x1e293b, 1);
        bg.strokeRoundedRect(x - w / 2, y, w, h, 9);
      }
    };
    draw(false);

    const hit = this.add.rectangle(x, y + h / 2, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });
    const btn = this.add.text(x, y + h / 2, text, {
      fontSize,
      fontFamily: isHero ? '"Racing Sans One", "Chakra Petch", sans-serif' : '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: textColor,
      letterSpacing: isHero ? 1.5 : 0.5
    }).setOrigin(0.5);

    // Fire on release (not press) and ignore drags, so scrolling the menu on a phone never triggers a button.
    let downAt = null;
    hit.on('pointerdown', (pointer) => {
      downAt = { x: pointer.x, y: pointer.y };
      draw(true);
      btn.setScale(0.97);
    });
    hit.on('pointerup', (pointer) => {
      const moved = downAt ? Math.hypot(pointer.x - downAt.x, pointer.y - downAt.y) : 99;
      downAt = null;
      draw(false);
      btn.setScale(1);
      if (moved > 14) return;
      if (this.sfx) this.sfx.click();
      onClick();
    });
    hit.on('pointerover', (pointer) => {
      if (pointer && pointer.wasTouch) return;
      draw(true);
      btn.setScale(1.02);
    });
    hit.on('pointerout', () => {
      downAt = null;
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
