// SponsorScene.js
// Browse, sign, and track Sponsorship Contracts for per-race cash bonuses and milestone payouts.

import * as save from '../save.js';
import { SPONSORS } from '../sponsors.js';
import SFX from '../sfx.js';

export default class SponsorScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SponsorScene' });
  }

  create() {
    this.sfx = new SFX();
    this.sfx.init();
    this.sfx.setVolume(save.getVolume() / 100);
    this.sfx.setUiVolume(save.getUiVolume() / 100);

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const rep = save.getReputation();
    const activeSponsorId = save.getActiveSponsor();
    const completedSponsors = save.getCompletedSponsors();

    // Background
    const bg = this.add.graphics().setScrollFactor(0);
    bg.fillGradientStyle(0x060913, 0x060913, 0x0f172a, 0x1e1b4b, 1);
    bg.fillRect(0, 0, width, height);

    // Header
    const header = this.add.graphics().setScrollFactor(0).setDepth(20);
    header.fillStyle(0x090d16, 0.94);
    header.fillRect(0, 0, width, 54);
    header.lineStyle(1, 0x1e293b, 1);
    header.lineBetween(0, 54, width, 54);

    const backBtn = this.add.text(80, 27, '< MENU', {
      fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('MenuScene');
    });

    this.add.text(cx, 27, 'SPONSORSHIP CONTRACTS', {
      fontSize: '20px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(21);

    this.add.text(width - 20, 27, `REP: ${rep}  |  $${save.getMoney().toLocaleString()}`, {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#22c55e'
    }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(21);

    // Sponsor cards
    const cardW = Math.min(720, width - 60);
    const cardH = 112;
    const gap = 14;
    const startY = 74;

    SPONSORS.forEach((sponsor, idx) => {
      const y = startY + idx * (cardH + gap);
      const unlocked = rep >= sponsor.requiredRep;
      const isActive = activeSponsorId === sponsor.id;
      const isCompleted = completedSponsors.includes(sponsor.id);
      const progress = save.getSponsorProgress(sponsor.id);

      const card = this.add.graphics();
      card.fillStyle(isActive ? 0x0f1f3a : 0x0a0f1d, 0.94);
      card.fillRoundedRect(cx - cardW / 2, y, cardW, cardH, 10);
      const strokeHex = parseInt(sponsor.color.slice(1), 16);
      card.lineStyle(isActive ? 2 : 1, isActive ? strokeHex : 0x1e293b, 1);
      card.strokeRoundedRect(cx - cardW / 2, y, cardW, cardH, 10);

      const leftX = cx - cardW / 2 + 20;
      this.add.text(leftX, y + 16, sponsor.name.toUpperCase(), {
        fontSize: '16px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: unlocked ? sponsor.color : '#64748b'
      });

      this.add.text(leftX, y + 38, `"${sponsor.tagline}"`, {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'italic',
        color: '#94a3b8'
      });

      this.add.text(leftX, y + 60, `Race Bonus: +${Math.round(sponsor.raceBonusRate * 100)}% Cash   |   Contract: ${sponsor.milestoneLabel}`, {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0'
      });

      const statusLine = isCompleted
        ? `CONTRACT COMPLETED (+$${sponsor.milestoneReward.toLocaleString()} claimed)`
        : `Milestone Reward: $${sponsor.milestoneReward.toLocaleString()} + ${sponsor.milestoneRep} Rep  (Progress: ${progress}/${sponsor.milestoneTarget})`;
      this.add.text(leftX, y + 82, statusLine, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif',
        color: isCompleted ? '#22c55e' : '#facc15'
      });

      // Right action button
      const rightX = cx + cardW / 2 - 20;
      if (!unlocked) {
        this.add.text(rightX, y + cardH / 2, `NEED ${sponsor.requiredRep} REP`, {
          fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
          color: '#ef4444', backgroundColor: '#1e293b', padding: { x: 10, y: 6 }
        }).setOrigin(1, 0.5);
      } else if (isActive) {
        this.add.text(rightX, y + cardH / 2, 'ACTIVE SPONSOR', {
          fontSize: '11px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
          color: '#0a0f1d', backgroundColor: '#22c55e', padding: { x: 12, y: 7 }
        }).setOrigin(1, 0.5);
      } else {
        const signBtn = this.add.text(rightX, y + cardH / 2, 'SIGN CONTRACT', {
          fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
          color: '#ffffff', backgroundColor: '#0284c7', padding: { x: 14, y: 8 }
        }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

        signBtn.on('pointerover', () => signBtn.setBackgroundColor('#38bdf8'));
        signBtn.on('pointerout', () => signBtn.setBackgroundColor('#0284c7'));
        signBtn.on('pointerdown', () => {
          if (this.sfx) this.sfx.click();
          save.setActiveSponsor(sponsor.id);
          this.scene.restart();
        });
      }
    });

    // Enable scrolling if cards overflow viewport height
    const contentHeight = startY + SPONSORS.length * (cardH + gap) + 40;
    const maxScrollY = Math.max(0, contentHeight - height);
    if (maxScrollY > 0) {
      this.cameras.main.setBounds(0, 0, width, contentHeight);
      this.input.on('wheel', (_pointer, _gameObjects, _dx, dy) => {
        this.cameras.main.scrollY = Phaser.Math.Clamp(this.cameras.main.scrollY + dy * 0.6, 0, maxScrollY);
      });
    }
  }
}
