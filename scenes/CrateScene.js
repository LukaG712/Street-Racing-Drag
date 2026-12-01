// CrateScene.js
// Pixel Car Racer-style Engine Swap & Turbo Mystery Crate opening scene.

import * as save from '../save.js';
import { CRATE_TIERS, RARITY_COLORS, rollCrateDrop } from '../crates.js';
import { registerCorePixelArt } from '../pixelArt.js';
import SFX from '../sfx.js';

export default class CrateScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CrateScene' });
  }

  create() {
    registerCorePixelArt(this);

    this.sfx = new SFX();
    this.sfx.init();
    this.sfx.setVolume(save.getVolume() / 100);
    this.sfx.setUiVolume(save.getUiVolume() / 100);

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    this.parts = this.registry.get('parts');
    this.isOpening = false;

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x0f172a, 0x1e1b4b, 1);
    bg.fillRect(0, 0, width, height);

    // Header
    bg.fillStyle(0x090d16, 0.94);
    bg.fillRect(0, 0, width, 54);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.lineBetween(0, 54, width, 54);

    const backBtn = this.add.text(85, 27, '< GARAGE', {
      fontSize: '13px', fontFamily: '"Orbitron", sans-serif', fontStyle: 'bold',
      color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('GarageScene');
    });

    this.add.text(cx, 27, 'ENGINE & TURBO CRATES', {
      fontSize: '20px', fontFamily: '"Russo One", sans-serif', color: '#facc15'
    }).setOrigin(0.5);

    this.moneyText = this.add.text(width - 20, 27, `$${save.getMoney().toLocaleString()}`, {
      fontSize: '14px', fontFamily: '"Orbitron", sans-serif', fontStyle: 'bold', color: '#22c55e'
    }).setOrigin(1, 0.5);

    this.add.text(cx, 76, 'CRACK OPEN PIXEL CRATES FOR RARE ENGINE SWAPS, TURBOS, PAINTS & CASH', {
      fontSize: '11px', fontFamily: '"Orbitron", sans-serif', color: '#94a3b8'
    }).setOrigin(0.5);

    // Render 3 Crate Tier Cards
    const cardW = Math.min(250, Math.floor((width - 80) / 3));
    const cardH = 290;
    const gap = 20;
    const startX = cx - (cardW * 3 + gap * 2) / 2 + cardW / 2;
    const cardY = 245;

    CRATE_TIERS.forEach((tier, idx) => {
      const x = startX + idx * (cardW + gap);
      const accentHex = parseInt(tier.accentColor.slice(1), 16);

      const card = this.add.graphics();
      card.fillStyle(0x0a0f1d, 0.94);
      card.fillRoundedRect(x - cardW / 2, cardY - cardH / 2, cardW, cardH, 10);
      card.lineStyle(2, accentHex, 0.85);
      card.strokeRoundedRect(x - cardW / 2, cardY - cardH / 2, cardW, cardH, 10);

      // Pixel-art crate sprite (crisp 2x scale -> 128x128)
      const crateImg = this.add.image(x, cardY - 58, tier.spriteKey).setScale(1.85);
      this.tweens.add({
        targets: crateImg,
        y: cardY - 64,
        duration: 1400 + idx * 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      this.add.text(x, cardY + 24, tier.name, {
        fontSize: '14px', fontFamily: '"Russo One", sans-serif', color: tier.accentColor
      }).setOrigin(0.5);

      this.add.text(x, cardY + 62, tier.description, {
        fontSize: '10px', fontFamily: '"Orbitron", sans-serif', color: '#94a3b8',
        align: 'center', wordWrap: { width: cardW - 24 }
      }).setOrigin(0.5);

      const openBtn = this.add.text(x, cardY + 112, `OPEN  $${tier.price.toLocaleString()}`, {
        fontSize: '13px', fontFamily: '"Russo One", sans-serif',
        color: '#0a0f1d', backgroundColor: tier.accentColor,
        padding: { x: 16, y: 8 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      openBtn.on('pointerover', () => openBtn.setScale(1.05));
      openBtn.on('pointerout', () => openBtn.setScale(1.0));
      openBtn.on('pointerdown', () => this.openCrate(tier));
    });

    // Drop rate legend at bottom
    const legendY = Math.min(height - 44, cardY + cardH / 2 + 52);
    this.add.text(cx, legendY, 'RARITIES:   COMMON (Gray)   |   RARE (Blue)   |   EPIC (Purple)   |   LEGENDARY (Gold)', {
      fontSize: '11px', fontFamily: '"Orbitron", sans-serif', color: '#64748b'
    }).setOrigin(0.5);
  }

  openCrate(tier) {
    if (this.isOpening) return;
    const money = save.getMoney();
    if (money < tier.price) {
      this.showToast(`Need $${tier.price.toLocaleString()} to open ${tier.name}!`, '#ef4444');
      return;
    }

    this.isOpening = true;
    save.setMoney(money - tier.price);
    this.moneyText.setText(`$${save.getMoney().toLocaleString()}`);
    if (this.sfx) this.sfx.click();

    const drop = rollCrateDrop(tier.id, this.parts);
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;

    if (this.revealModal) {
      this.revealModal.destroy(true);
      this.revealModal = null;
    }

    const modal = this.add.container(0, 0).setDepth(200);
    this.revealModal = modal;

    const backdrop = this.add.rectangle(cx, cy, width, height, 0x000000, 0.85).setInteractive();
    modal.add(backdrop);

    // Animated shaking crate before burst reveal
    const animCrate = this.add.image(cx, cy, tier.spriteKey).setScale(2.6);
    modal.add(animCrate);

    this.tweens.add({
      targets: animCrate,
      angle: { from: -10, to: 10 },
      scale: { from: 2.6, to: 3.1 },
      duration: 90,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        animCrate.destroy();
        this.showDropReveal(modal, drop, cx, cy);
      }
    });
  }

  showDropReveal(modal, drop, cx, cy) {
    const rarityColor = RARITY_COLORS[drop.rarity] || '#38bdf8';
    const rarityHex = parseInt(rarityColor.slice(1), 16);

    // Pixel spark burst
    for (let i = 0; i < 24; i++) {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.2;
      const dist = 80 + Math.random() * 110;
      const spark = this.add.rectangle(cx, cy, 8, 8, rarityHex, 1);
      modal.add(spark);
      this.tweens.add({
        targets: spark,
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        alpha: 0,
        duration: 650,
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy()
      });
    }

    // Apply reward to save
    let duplicateRefund = 0;
    const currentCarId = save.getCurrentCarId();
    if (drop.type === 'engine') {
      const owned = save.getOwnedEngineIds();
      if (owned.includes(drop.item.id)) {
        duplicateRefund = Math.round(drop.value * 0.5);
        save.addMoney(duplicateRefund);
      } else {
        save.addOwnedEngine(drop.item.id);
      }
    } else if (drop.type === 'turbo') {
      const owned = save.getOwnedTurboIds();
      if (owned.includes(drop.item.id)) {
        duplicateRefund = Math.round(drop.value * 0.5);
        save.addMoney(duplicateRefund);
      } else {
        save.addOwnedTurbo(drop.item.id);
      }
    } else if (drop.type === 'paint' && currentCarId) {
      save.setCarPaint(currentCarId, drop.item.color);
      save.setHasCustomPaint();
    } else if (drop.type === 'cash') {
      save.addMoney(drop.item.amount);
    }
    this.moneyText.setText(`$${save.getMoney().toLocaleString()}`);

    if (this.sfx) {
      if (drop.rarity === 'legendary' || drop.rarity === 'epic') this.sfx.achievement();
      else this.sfx.win();
    }

    // Reveal card
    const panel = this.add.graphics();
    panel.fillStyle(0x0a0f1d, 0.96);
    panel.fillRoundedRect(cx - 230, cy - 170, 460, 340, 12);
    panel.lineStyle(3, rarityHex, 1);
    panel.strokeRoundedRect(cx - 230, cy - 170, 460, 340, 12);
    modal.add(panel);

    modal.add(this.add.text(cx, cy - 140, `${drop.rarity.toUpperCase()} DROP!`, {
      fontSize: '20px', fontFamily: '"Russo One", sans-serif', color: rarityColor
    }).setOrigin(0.5));

    // Pixel-art reward sprite
    const sprite = this.add.image(cx, cy - 52, drop.spriteKey).setScale(2.4);
    modal.add(sprite);
    this.tweens.add({
      targets: sprite,
      scale: 2.7,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    modal.add(this.add.text(cx, cy + 32, drop.label, {
      fontSize: '18px', fontFamily: '"Russo One", sans-serif', color: '#ffffff'
    }).setOrigin(0.5));

    modal.add(this.add.text(cx, cy + 58, duplicateRefund > 0 ? `Already owned — refunded $${duplicateRefund.toLocaleString()}!` : drop.sublabel, {
      fontSize: '12px', fontFamily: '"Orbitron", sans-serif', color: duplicateRefund > 0 ? '#22c55e' : '#94a3b8'
    }).setOrigin(0.5));

    // Optional instant-equip button for engines & turbos
    let btnOffsetX = 0;
    if ((drop.type === 'engine' || drop.type === 'turbo') && currentCarId) {
      btnOffsetX = 80;
      const equipBtn = this.add.text(cx - 80, cy + 118, 'EQUIP NOW', {
        fontSize: '13px', fontFamily: '"Russo One", sans-serif',
        color: '#0a0f1d', backgroundColor: '#22c55e', padding: { x: 16, y: 8 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      equipBtn.on('pointerdown', () => {
        if (drop.type === 'engine') {
          save.setInstalledEngineForCar(currentCarId, drop.item.id);
        } else {
          save.setInstalledTurboForCar(currentCarId, drop.item.id);
        }
        if (this.sfx) this.sfx.click();
        this.isOpening = false;
        modal.destroy(true);
        this.revealModal = null;
        this.showToast(`Equipped ${drop.label}!`, '#22c55e');
      });
      modal.add(equipBtn);
    }

    const okBtn = this.add.text(cx + btnOffsetX, cy + 118, 'COLLECT', {
      fontSize: '13px', fontFamily: '"Russo One", sans-serif',
      color: '#ffffff', backgroundColor: '#0284c7', padding: { x: 20, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    okBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.isOpening = false;
      modal.destroy(true);
      this.revealModal = null;
    });
    modal.add(okBtn);
  }

  showToast(message, color = '#facc15') {
    const { width } = this.cameras.main;
    const toast = this.add.text(width / 2, 108, message, {
      fontSize: '13px', fontFamily: '"Orbitron", sans-serif', fontStyle: 'bold',
      color, backgroundColor: '#090d16', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setDepth(300);
    this.time.delayedCall(2200, () => { if (toast.active) toast.destroy(); });
  }
}
