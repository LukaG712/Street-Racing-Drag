// Save slot selection scene
// Allows players to choose, create, and delete save slots
// Shown before the main menu

import { listAllSlots, loadSlot, removeSlot, getFullSaveData } from '../save.js';

export default class SaveSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SaveSelectScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x0a0f1d);
    bg.setOrigin(0.5);

    // Title
    this.add.text(width / 2, 60, 'SELECT SAVE SLOT', {
      fontFamily: "'Russo One', sans-serif",
      fontSize: '36px',
      color: '#38bdf8',
      stroke: '#0284c7',
      strokeThickness: 4
    }).setOrigin(0.5, 0);

    // Subtitle
    this.add.text(width / 2, 100, 'Choose your save file or create a new one', {
      fontFamily: "'Orbitron', sans-serif",
      fontSize: '14px',
      color: '#64748b'
    }).setOrigin(0.5, 0);

    // Load save slots
    this.createSlotButtons();
  }

  async createSlotButtons() {
    const { width, height } = this.cameras.main;
    const slots = await listAllSlots();
    const slotCount = 5;
    const cardWidth = 280;
    const cardHeight = 180;
    const gap = 20;
    const totalWidth = slotCount * cardWidth + (slotCount - 1) * gap;
    const startX = (width - totalWidth) / 2 + cardWidth / 2;
    const startY = 200;

    for (let i = 0; i < slotCount; i++) {
      const slotData = slots.find((s) => s.slotId === i);
      const isNew = !slotData;

      // Card background
      const card = this.add.rectangle(startX, startY + i * (cardHeight + gap), cardWidth, cardHeight, isNew ? 0x1e293b : 0x1e293b);
      card.setStrokeStyle(2, isNew ? 0x334155 : 0x38bdf8);
      card.setInteractive({ useHandCursor: true });

      // Slot number
      this.add.text(startX, startY + i * (cardHeight + gap) - cardHeight / 2 + 20, `SLOT ${i + 1}`, {
        fontFamily: "'Orbitron', sans-serif",
        fontSize: '16px',
        color: isNew ? 0x475569 : 0x38bdf8
      }).setOrigin(0.5, 0);

      if (!isNew) {
        // Show save data preview
        const money = slotData.money || 0;
        const reputation = slotData.reputation || 0;
        const totalRaces = slotData.totalRaces || 0;
        const lastSaved = slotData.lastSaved ? new Date(slotData.lastSaved).toLocaleDateString() : 'Unknown';

        this.add.text(startX, startY + i * (cardHeight + gap) - 10, `💰 $${money.toLocaleString()}`, {
          fontFamily: "'Orbitron', sans-serif",
          fontSize: '14px',
          color: '#fbbf24'
        }).setOrigin(0.5, 0);

        this.add.text(startX, startY + i * (cardHeight + gap) + 15, `⭐ Rep: ${reputation}`, {
          fontFamily: "'Orbitron', sans-serif",
          fontSize: '14px',
          color: '#f472b6'
        }).setOrigin(0.5, 0);

        this.add.text(startX, startY + i * (cardHeight + gap) + 40, `🏁 Races: ${totalRaces}`, {
          fontFamily: "'Orbitron', sans-serif",
          fontSize: '14px',
          color: '#34d399'
        }).setOrigin(0.5, 0);

        this.add.text(startX, startY + i * (cardHeight + gap) + 65, `📅 ${lastSaved}`, {
          fontFamily: "'Orbitron', sans-serif",
          fontSize: '12px',
          color: '#64748b'
        }).setOrigin(0.5, 0);

        // Load button
        const loadBtn = this.add.text(startX - 50, startY + i * (cardHeight + gap) + cardHeight / 2 - 20, '▶ LOAD', {
          fontFamily: "'Russo One', sans-serif",
          fontSize: '14px',
          color: '#fff',
          backgroundColor: '#0284c7',
          padding: 8, 4
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        loadBtn.on('pointerover', () => loadBtn.setBackgroundColor('#38bdf8'));
        loadBtn.on('pointerout', () => loadBtn.setBackgroundColor('#0284c7'));
        loadBtn.on('pointerdown', async () => {
          await loadSlot(i);
          this.scene.start('MenuScene');
        });

        // Delete button
        const deleteBtn = this.add.text(startX + 50, startY + i * (cardHeight + gap) + cardHeight / 2 - 20, '🗑 DELETE', {
          fontFamily: "'Russo One', sans-serif",
          fontSize: '12px',
          color: '#fff',
          backgroundColor: '#991b1b',
          padding: 8, 4
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        deleteBtn.on('pointerover', () => deleteBtn.setBackgroundColor('#ef4444'));
        deleteBtn.on('pointerout', () => deleteBtn.setBackgroundColor('#991b1b'));
        deleteBtn.on('pointerdown', async () => {
          await removeSlot(i);
          this.scene.restart();
        });

      } else {
        // New slot - create button
        this.add.text(startX, startY + i * (cardHeight + gap), 'EMPTY SLOT', {
          fontFamily: "'Orbitron', sans-serif",
          fontSize: '14px',
          color: '#475569'
        }).setOrigin(0.5, 0);

        const createBtn = this.add.text(startX, startY + i * (cardHeight + gap) + 30, '+ NEW GAME', {
          fontFamily: "'Russo One', sans-serif",
          fontSize: '16px',
          color: '#fff',
          backgroundColor: '#047857',
          padding: 10, 16
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        createBtn.on('pointerover', () => createBtn.setBackgroundColor('#10b981'));
        createBtn.on('pointerout', () => createBtn.setBackgroundColor('#047857'));
        createBtn.on('pointerdown', async () => {
          await loadSlot(i);
          this.scene.start('MenuScene');
        });
      }

      // Card hover effect
      card.on('pointerover', () => card.setStrokeStyle(2, 0x38bdf8));
      card.on('pointerout', () => card.setStrokeStyle(2, isNew ? 0x334155 : 0x38bdf8));
    }

    // Back button (if coming from menu)
    const backBtn = this.add.text(width / 2, height - 40, '← BACK TO MENU', {
      fontFamily: "'Russo One', sans-serif",
      fontSize: '16px',
      color: '#94a3b8',
      padding: 8, 16
    }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

    backBtn.on('pointerover', () => backBtn.setColor('#38bdf8'));
    backBtn.on('pointerout', () => backBtn.setColor('#94a3b8'));
    backBtn.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });
  }
}
