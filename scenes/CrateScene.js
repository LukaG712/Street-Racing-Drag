// CrateScene.js
// Pixel Car Racer-style Engine Swap & Turbo Mystery Crate opening scene.

import * as save from '../save.js';
import { CRATE_TIERS, RARITY_COLORS, rollCrateDrop, getCrateEnginesCatalog, getCrateExclusiveEngines } from '../crates.js';
import { rollRandomSalvagePiece } from '../partsAssembly.js';
import { registerCorePixelArt } from '../pixelArt.js';
import SFX from '../sfx.js';

export default class CrateScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CrateScene' });
  }

  create() {
    this.parts = this.registry.get('parts');
    registerCorePixelArt(this, this.parts);

    this.sfx = new SFX();
    this.sfx.init();
    this.sfx.setVolume(save.getVolume() / 100);
    this.sfx.setUiVolume(save.getUiVolume() / 100);

    const { width, height } = this.cameras.main;
    const cx = width / 2;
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
      fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('GarageScene');
    });

    this.add.text(cx, 27, 'ENGINE & TURBO CRATES', {
      fontSize: '20px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15'
    }).setOrigin(0.5);

    this.moneyText = this.add.text(width - 20, 27, `$${save.getMoney().toLocaleString()}`, {
      fontSize: '14px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#22c55e'
    }).setOrigin(1, 0.5);

    const totalEng = this.parts?.engines?.length || 70;
    const exclCount = getCrateExclusiveEngines(this.parts).length;
    this.add.text(cx, 74, `${totalEng} REAL ENGINES  •  ${exclCount} CRATE-EXCLUSIVE LEGENDS  •  BONUS SALVAGE PIECES!`, {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15'
    }).setOrigin(0.5);

    // Render 3 Crate Tier Cards
    const cardW = Math.min(250, Math.floor((width - 80) / 3));
    const cardH = 280;
    const gap = 20;
    const startX = cx - (cardW * 3 + gap * 2) / 2 + cardW / 2;
    const cardY = 235;

    CRATE_TIERS.forEach((tier, idx) => {
      const x = startX + idx * (cardW + gap);
      const accentHex = parseInt(tier.accentColor.slice(1), 16);

      const card = this.add.graphics();
      card.fillStyle(0x0a0f1d, 0.94);
      card.fillRoundedRect(x - cardW / 2, cardY - cardH / 2, cardW, cardH, 10);
      card.lineStyle(2, accentHex, 0.85);
      card.strokeRoundedRect(x - cardW / 2, cardY - cardH / 2, cardW, cardH, 10);

      // Pixel-art crate sprite (crisp 2x scale)
      const crateImg = this.add.image(x, cardY - 56, tier.spriteKey).setScale(1.8);
      this.tweens.add({
        targets: crateImg,
        y: cardY - 62,
        duration: 1400 + idx * 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      this.add.text(x, cardY + 22, tier.name, {
        fontSize: '14px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: tier.accentColor
      }).setOrigin(0.5);

      this.add.text(x, cardY + 58, tier.description, {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8',
        align: 'center', wordWrap: { width: cardW - 24 }
      }).setOrigin(0.5);

      const openBtn = this.add.text(x, cardY + 108, `OPEN  $${tier.price.toLocaleString()}`, {
        fontSize: '13px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: '#0a0f1d', backgroundColor: tier.accentColor,
        padding: { x: 16, y: 8 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      openBtn.on('pointerover', () => openBtn.setScale(1.05));
      openBtn.on('pointerout', () => openBtn.setScale(1.0));
      openBtn.on('pointerdown', () => this.openCrate(tier));
    });

    // Full 52 Crate Engine Catalog button
    const catalogBtn = this.add.text(cx, Math.min(height - 76, cardY + cardH / 2 + 34), `VIEW ALL ${this.parts?.engines?.length || 52} PIXEL CRATE ENGINES`, {
      fontSize: '13px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: '#ffffff', backgroundColor: '#1e293b', padding: { x: 20, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    catalogBtn.on('pointerover', () => catalogBtn.setBackgroundColor('#0284c7'));
    catalogBtn.on('pointerout', () => catalogBtn.setBackgroundColor('#1e293b'));
    catalogBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.showCrateEngineCatalog(0);
    });

    // Drop rate legend at bottom
    const legendY = Math.min(height - 34, cardY + cardH / 2 + 74);
    this.add.text(cx, legendY, 'RARITIES:   COMMON (Gray)   |   RARE (Blue)   |   EPIC (Purple)   |   LEGENDARY (Gold)', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#64748b'
    }).setOrigin(0.5);
  }

  showCrateEngineCatalog(page = 0) {
    if (this.catalogModal) {
      this.catalogModal.destroy(true);
      this.catalogModal = null;
    }
    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const cy = height / 2;
    const modal = this.add.container(0, 0).setDepth(210);
    this.catalogModal = modal;

    const backdrop = this.add.rectangle(cx, cy, width, height, 0x000000, 0.86).setInteractive();
    backdrop.on('pointerdown', () => {
      modal.destroy(true);
      this.catalogModal = null;
    });
    modal.add(backdrop);

    const panelW = Math.min(760, width - 40);
    const panelH = Math.min(500, height - 40);
    const panel = this.add.graphics();
    panel.fillStyle(0x0a0f1d, 0.98);
    panel.fillRoundedRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH, 12);
    panel.lineStyle(2, 0x38bdf8, 1);
    panel.strokeRoundedRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH, 12);
    modal.add(panel);

    const catalog = getCrateEnginesCatalog(this.parts);
    const ownedIds = save.getOwnedEngineIds();
    const ownedCount = catalog.filter((e) => ownedIds.includes(e.id)).length;

    modal.add(this.add.text(cx, cy - panelH / 2 + 22, `PIXEL CRATE ENGINE CATALOG  (${ownedCount}/${catalog.length} OWNED)`, {
      fontSize: '16px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#facc15'
    }).setOrigin(0.5));

    const cols = 3;
    const rows = 3;
    const pageSize = cols * rows;
    const totalPages = Math.max(1, Math.ceil(catalog.length / pageSize));
    const safePage = Math.max(0, Math.min(totalPages - 1, page));
    const slice = catalog.slice(safePage * pageSize, (safePage + 1) * pageSize);

    const cellW = Math.floor((panelW - 48) / cols);
    const cellH = Math.floor((panelH - 104) / rows);
    const gridStartX = cx - panelW / 2 + 24 + cellW / 2;
    const gridStartY = cy - panelH / 2 + 52 + cellH / 2;

    slice.forEach((eng, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const ex = gridStartX + c * cellW;
      const ey = gridStartY + r * cellH;
      const rarityColor = RARITY_COLORS[eng.rarity] || '#94a3b8';
      const rarityHex = parseInt(rarityColor.slice(1), 16);
      const owned = ownedIds.includes(eng.id);

      const cell = this.add.graphics();
      cell.fillStyle(owned ? 0x0f1f3a : 0x090d16, 0.95);
      cell.fillRoundedRect(ex - cellW / 2 + 5, ey - cellH / 2 + 5, cellW - 10, cellH - 10, 8);
      cell.lineStyle(owned ? 2 : 1, rarityHex, owned ? 1 : 0.65);
      cell.strokeRoundedRect(ex - cellW / 2 + 5, ey - cellH / 2 + 5, cellW - 10, cellH - 10, 8);
      modal.add(cell);

      // Pixel-art Crate Engine sprite!
      if (this.textures.exists(eng.crateSpriteKey)) {
        modal.add(this.add.image(ex, ey - 20, eng.crateSpriteKey).setScale(1.05));
      }

      modal.add(this.add.text(ex, ey + 18, eng.name.slice(0, 24), {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff'
      }).setOrigin(0.5));

      modal.add(this.add.text(ex, ey + 34, `${eng.power} HP  |  ${eng.type}  |  ${eng.rarity.toUpperCase()}`, {
        fontSize: '9px', fontFamily: '"Chakra Petch", sans-serif', color: rarityColor
      }).setOrigin(0.5));

      if (owned) {
        modal.add(this.add.text(ex + cellW / 2 - 12, ey - cellH / 2 + 12, 'OWNED', {
          fontSize: '8px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#0a0f1d',
          backgroundColor: '#22c55e', padding: { x: 4, y: 2 }
        }).setOrigin(1, 0));
      } else if (eng.crateOnly) {
        modal.add(this.add.text(ex + cellW / 2 - 12, ey - cellH / 2 + 12, 'CRATE ONLY', {
          fontSize: '8px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#0a0f1d',
          backgroundColor: '#facc15', padding: { x: 4, y: 2 }
        }).setOrigin(1, 0));
      }
    });

    // Pagination footer
    const footY = cy + panelH / 2 - 22;
    if (safePage > 0) {
      const prev = this.add.text(cx - 140, footY, '< PREV', {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8',
        backgroundColor: '#1e293b', padding: { x: 10, y: 5 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      prev.on('pointerdown', () => this.showCrateEngineCatalog(safePage - 1));
      modal.add(prev);
    }

    const close = this.add.text(cx, footY, `CLOSE  (${safePage + 1}/${totalPages})`, {
      fontSize: '12px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff',
      backgroundColor: '#0284c7', padding: { x: 14, y: 5 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => {
      modal.destroy(true);
      this.catalogModal = null;
    });
    modal.add(close);

    if (safePage < totalPages - 1) {
      const next = this.add.text(cx + 140, footY, 'NEXT >', {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8',
        backgroundColor: '#1e293b', padding: { x: 10, y: 5 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      next.on('pointerdown', () => this.showCrateEngineCatalog(safePage + 1));
      modal.add(next);
    }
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
        this.showDropReveal(modal, drop, cx, cy, tier);
      }
    });
  }

  showDropReveal(modal, drop, cx, cy, tier = null) {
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

    // Bonus Multi-Piece Salvage Part drop (55% Street, 80% Pro, 100% Hyper)
    const pieceChance = tier?.id === 'hyper' ? 1.0 : tier?.id === 'pro' ? 0.8 : 0.55;
    let bonusPiece = null;
    if (Math.random() < pieceChance) {
      bonusPiece = rollRandomSalvagePiece(save.getAssemblyPieces(), save.getCompletedAssemblyIds());
      if (bonusPiece) {
        save.addAssemblyPiece(bonusPiece.kit.id, bonusPiece.piece.id);
      }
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

    const dropTitle = drop.crateOnly ? `★ CRATE-EXCLUSIVE ${drop.rarity.toUpperCase()}!` : `${drop.rarity.toUpperCase()} DROP!`;
    modal.add(this.add.text(cx, cy - 140, dropTitle, {
      fontSize: drop.crateOnly ? '17px' : '20px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: rarityColor
    }).setOrigin(0.5));

    // High-detail reward sprite (2x HiDPI for crate engines)
    const baseDropScale = drop.type === 'engine' ? 1.2 : 2.4;
    const sprite = this.add.image(cx, cy - 52, drop.spriteKey).setScale(baseDropScale);
    modal.add(sprite);
    this.tweens.add({
      targets: sprite,
      scale: baseDropScale * 1.12,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    modal.add(this.add.text(cx, cy + 28, drop.label, {
      fontSize: '18px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ffffff'
    }).setOrigin(0.5));

    modal.add(this.add.text(cx, cy + 54, duplicateRefund > 0 ? `Already owned — refunded $${duplicateRefund.toLocaleString()}!` : drop.sublabel, {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: duplicateRefund > 0 ? '#22c55e' : '#94a3b8'
    }).setOrigin(0.5));

    if (bonusPiece) {
      modal.add(this.add.text(cx, cy + 80, `🔧 BONUS PIECE: ${bonusPiece.piece.name} (${bonusPiece.ownedCount + 1}/${bonusPiece.totalPieces})`, {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
      }).setOrigin(0.5));
    }

    // Optional instant-equip button for engines & turbos
    let btnOffsetX = 0;
    if ((drop.type === 'engine' || drop.type === 'turbo') && currentCarId) {
      btnOffsetX = 80;
      const equipBtn = this.add.text(cx - 80, cy + 118, 'EQUIP NOW', {
        fontSize: '13px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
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
      fontSize: '13px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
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
      fontSize: '13px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color, backgroundColor: '#090d16', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setDepth(300);
    this.time.delayedCall(2200, () => { if (toast.active) toast.destroy(); });
  }
}
