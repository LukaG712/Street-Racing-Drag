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
      fontFamily: ""Racing Sans One", "Chakra Petch", sans-serif",
      fontSize: '36px',
      color: '#38bdf8',
      stroke: '#0284c7',
      strokeThickness: 4
    }).setOrigin(0.5, 0);

    // Subtitle
    this.add.text(width / 2, 100, 'Choose your save file or create a new one', {
      fontFamily: ""Chakra Petch", sans-serif",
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
    const cols = width >= 960 ? 3 : width >= 640 ? 2 : 1;
    const rows = Math.ceil(slotCount / cols);
    const gap = 18;
    const cardWidth = Math.min(260, Math.floor((width - 60 - (cols - 1) * gap) / cols));
    const cardHeight = Math.min(180, Math.floor((height - 220 - (rows - 1) * gap) / rows));
    const gridStartY = 145 + cardHeight / 2;

    for (let i = 0; i < slotCount; i++) {
      const slotData = slots.find((s) => s.slotId === i);
      const isNew = !slotData;

      const row = Math.floor(i / cols);
      const col = i % cols;
      const itemsInRow = row === rows - 1 ? slotCount - row * cols : cols;
      const rowWidth = itemsInRow * cardWidth + (itemsInRow - 1) * gap;
      const cardX = (width - rowWidth) / 2 + col * (cardWidth + gap) + cardWidth / 2;
      const cardY = gridStartY + row * (cardHeight + gap);

      // Card background
      const card = this.add.rectangle(cardX, cardY, cardWidth, cardHeight, 0x1e293b);
      card.setStrokeStyle(2, isNew ? 0x334155 : 0x38bdf8);
      card.setInteractive({ useHandCursor: true });

      // Slot number
      this.add.text(cardX, cardY - cardHeight / 2 + 14, `SLOT ${i + 1}`, {
        fontFamily: ""Chakra Petch", sans-serif",
        fontSize: '15px',
        color: isNew ? '#64748b' : '#38bdf8'
      }).setOrigin(0.5, 0);

      if (!isNew) {
        // Show save data preview
        const money = slotData.money || 0;
        const reputation = slotData.reputation || 0;
        const totalRaces = slotData.totalRaces || 0;
        const lastSaved = slotData.lastSaved ? new Date(slotData.lastSaved).toLocaleDateString() : 'Unknown';

        this.add.text(cardX, cardY - 32, `$${money.toLocaleString()}`, {
          fontFamily: ""Chakra Petch", sans-serif",
          fontSize: '13px',
          color: '#fbbf24'
        }).setOrigin(0.5, 0);

        this.add.text(cardX, cardY - 10, `Rep: ${reputation}  |  Races: ${totalRaces}`, {
          fontFamily: ""Chakra Petch", sans-serif",
          fontSize: '12px',
          color: '#34d399'
        }).setOrigin(0.5, 0);

        this.add.text(cardX, cardY + 12, `Saved: ${lastSaved}`, {
          fontFamily: ""Chakra Petch", sans-serif",
          fontSize: '11px',
          color: '#64748b'
        }).setOrigin(0.5, 0);

        // Load button
        const loadBtn = this.add.text(cardX - 52, cardY + cardHeight / 2 - 34, 'LOAD', {
          fontFamily: ""Racing Sans One", "Chakra Petch", sans-serif",
          fontSize: '13px',
          color: '#fff',
          backgroundColor: '#0284c7',
          padding: { x: 12, y: 6 }
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        loadBtn.on('pointerover', () => loadBtn.setBackgroundColor('#38bdf8'));
        loadBtn.on('pointerout', () => loadBtn.setBackgroundColor('#0284c7'));
        loadBtn.on('pointerdown', async () => {
          await loadSlot(i);
          this.scene.start('MenuScene');
        });

        // Delete button
        const deleteBtn = this.add.text(cardX + 52, cardY + cardHeight / 2 - 34, 'DELETE', {
          fontFamily: ""Racing Sans One", "Chakra Petch", sans-serif",
          fontSize: '12px',
          color: '#fff',
          backgroundColor: '#991b1b',
          padding: { x: 10, y: 6 }
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

        deleteBtn.on('pointerover', () => deleteBtn.setBackgroundColor('#ef4444'));
        deleteBtn.on('pointerout', () => deleteBtn.setBackgroundColor('#991b1b'));
        deleteBtn.on('pointerdown', async () => {
          await removeSlot(i);
          this.scene.restart();
        });

      } else {
        // New slot - create button
        this.add.text(cardX, cardY - 14, 'EMPTY SLOT', {
          fontFamily: ""Chakra Petch", sans-serif",
          fontSize: '13px',
          color: '#475569'
        }).setOrigin(0.5, 0);

        const createBtn = this.add.text(cardX, cardY + 16, '+ NEW GAME', {
          fontFamily: ""Racing Sans One", "Chakra Petch", sans-serif",
          fontSize: '14px',
          color: '#fff',
          backgroundColor: '#047857',
          padding: { x: 14, y: 8 }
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

    // Back button
    const backBtn = this.add.text(width / 2, height - 44, '< BACK TO MENU', {
      fontFamily: ""Racing Sans One", "Chakra Petch", sans-serif",
      fontSize: '16px',
      color: '#94a3b8',
      padding: { x: 16, y: 8 }
    }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

    backBtn.on('pointerover', () => backBtn.setColor('#38bdf8'));
    backBtn.on('pointerout', () => backBtn.setColor('#94a3b8'));
    backBtn.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });
  }
}
