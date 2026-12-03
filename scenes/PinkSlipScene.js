// PinkSlipScene.js
// Underground Pink Slip Boss Battles: challenge 5 boss cars on the 1/4-mile strip to win their cars & cash!

import * as save from '../save.js';
import { PINK_SLIP_BOSSES } from '../pinkSlip.js';
import { createPixelCarTexture, CAR_TEX_MULT } from '../pixelArt.js';
import SFX from '../sfx.js';

export default class PinkSlipScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PinkSlipScene' });
  }

  create() {
    this.sfx = new SFX();
    this.sfx.init();
    this.sfx.setVolume(save.getVolume() / 100);
    this.sfx.setUiVolume(save.getUiVolume() / 100);

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const rep = save.getReputation();
    const money = save.getMoney();
    const defeated = save.getDefeatedBosses();

    // Background
    const bg = this.add.graphics().setScrollFactor(0);
    bg.fillGradientStyle(0x060913, 0x060913, 0x1a0b1e, 0x0f172a, 1);
    bg.fillRect(0, 0, width, height);

    // Header
    const header = this.add.graphics().setScrollFactor(0).setDepth(20);
    header.fillStyle(0x090d16, 0.94);
    header.fillRect(0, 0, width, 54);
    header.lineStyle(1, 0x7f1d1d, 1);
    header.lineBetween(0, 54, width, 54);

    const backBtn = this.add.text(80, 27, '< MENU', {
      fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('MenuScene');
    });

    this.add.text(cx, 27, 'PINK SLIP BOSS BATTLES', {
      fontSize: '20px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ef4444'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21);

    this.add.text(width - 20, 27, `REP: ${rep}  |  $${money.toLocaleString()}`, {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#22c55e'
    }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(21);

    const cardW = Math.min(720, width - 24);
    const isMobile = width < 640;
    const cardH = isMobile ? 132 : 114;
    const gap = 12;
    const startY = 70;

    PINK_SLIP_BOSSES.forEach((boss, idx) => {
      const y = startY + idx * (cardH + gap);
      const unlocked = rep >= boss.requiredRep;
      const isDefeated = defeated.includes(boss.id);

      const card = this.add.graphics();
      card.fillStyle(isDefeated ? 0x0b1f18 : 0x0a0f1d, 0.95);
      card.fillRoundedRect(cx - cardW / 2, y, cardW, cardH, 10);
      card.lineStyle(isDefeated ? 2 : 1, isDefeated ? 0x22c55e : unlocked ? 0xef4444 : 0x1e293b, 1);
      card.strokeRoundedRect(cx - cardW / 2, y, cardW, cardH, 10);

      // Boss Pixel-Art Car preview!
      const texKey = createPixelCarTexture(this, boss.bodyStyle, boss.paintColor, 2, boss.wheelColor);
      if (texKey) {
        this.add.image(cx - cardW / 2 + (isMobile ? 54 : 68), y + (isMobile ? 46 : cardH / 2), texKey).setScale((isMobile ? 0.95 : 1.1) / CAR_TEX_MULT);
      }

      const infoX = cx - cardW / 2 + (isMobile ? 108 : 138);
      const infoMaxW = cardW - (isMobile ? 120 : 275);
      this.add.text(infoX, y + 14, `${boss.name.toUpperCase()} — "${boss.carName}"`, {
        fontSize: isMobile ? '13px' : '14px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: isDefeated ? '#22c55e' : unlocked ? '#facc15' : '#64748b',
        wordWrap: { width: infoMaxW },
      });

      this.add.text(infoX, y + 36, `"${boss.taunt}"`, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'italic', color: '#94a3b8',
        wordWrap: { width: infoMaxW },
      });

      this.add.text(infoX, y + 56, `${boss.stats.power} HP  |  ${boss.stats.weight} kg  |  Entry: $${boss.entryFee.toLocaleString()}`, {
        fontSize: '10.5px', fontFamily: '"JetBrains Mono", monospace', color: '#e2e8f0',
      });

      this.add.text(infoX, y + 74, isDefeated
        ? '✓ DEFEATED — BOSS CAR CLAIMED!'
        : `PRIZE: Boss Car + $${boss.cashReward.toLocaleString()} + ${boss.repReward} REP`, {
        fontSize: '9.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
        color: isDefeated ? '#22c55e' : '#38bdf8',
        wordWrap: { width: infoMaxW },
      });

      // Action button (bottom-right on mobile so it never overlaps text!)
      const rightX = cx + cardW / 2 - 14;
      const btnY = isMobile ? y + cardH - 22 : y + cardH / 2;
      if (!unlocked) {
        this.add.text(rightX, btnY, `LOCKED • NEED ${boss.requiredRep} REP`, {
          fontSize: '10.5px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: '#ef4444', backgroundColor: '#1e293b', padding: { x: 10, y: 6 }
        }).setOrigin(1, 0.5);
      } else {
        const label = isDefeated ? 'REMATCH' : 'RACE PINK SLIP';
        const bgHex = isDefeated ? '#1e293b' : '#dc2626';
        const btn = this.add.text(rightX, btnY, label, {
          fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
          color: '#ffffff', backgroundColor: bgHex, padding: { x: 12, y: 7 }
        }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerover', () => btn.setAlpha(0.85));
        btn.on('pointerout', () => btn.setAlpha(1));
        btn.on('pointerdown', () => {
          if (save.getMoney() < boss.entryFee) {
            if (this.sfx) this.sfx.error();
            const msg = this.add.text(cx, height / 2, `Need $${boss.entryFee.toLocaleString()} entry stake!`, {
              fontSize: '16px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ef4444',
              backgroundColor: '#090d16', padding: { x: 14, y: 8 }
            }).setOrigin(0.5).setScrollFactor(0).setDepth(100);
            this.time.delayedCall(2000, () => { if (msg.active) msg.destroy(); });
            return;
          }
          if (this.sfx) this.sfx.click();
          save.setMoney(save.getMoney() - boss.entryFee);
          this.registry.set('raceMode', 'quartermile');
          this.registry.set('isTournamentRace', false);
          this.registry.set('isSecretVaultRace', false);
          this.registry.set('careerStageId', null);
          this.registry.set('raceWager', 0);
          this.registry.set('pinkSlipBossId', boss.id);
          this.scene.start('RaceScene');
        });
      }
    });

    const contentHeight = startY + PINK_SLIP_BOSSES.length * (cardH + gap) + 40;
    const maxScrollY = Math.max(0, contentHeight - height);
    if (maxScrollY > 0) {
      this.cameras.main.setBounds(0, 0, width, contentHeight);
      this.input.on('wheel', (_pointer, _gameObjects, _dx, dy) => {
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
}
