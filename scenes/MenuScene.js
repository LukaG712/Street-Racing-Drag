// MenuScene.js
// This scene presents the main menu with options to start a race,
// access the garage, or open settings. It uses Phaser 3 globals.
// The code is written as plain JavaScript and follows the project
// conventions (no imports, Phaser available globally via CDN).

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  preload() {}

  create() {
    // Title
    this.add
      .text(400, 100, 'Main Menu', {
        fontSize: '48px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    const buttonStyle = {
      fontSize: '32px',
      color: '#00ff00',
    };
    const buttonSpacing = 70;
    const startY = 200;

    // Race mode selection
    const modes = [
      { key: 'quartermile', label: 'Quarter Mile' },
      { key: 'halfmile', label: 'Half Mile' },
      { key: 'zero100', label: '0-100 km/h' },
      { key: 'roll', label: 'Roll Race' },
    ];

    this.selectedMode = 'quartermile';

    modes.forEach((mode, idx) => {
      const txt = this.add
        .text(400, startY + idx * 30, mode.label, buttonStyle)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      txt.setName(`mode_${mode.key}`);
      if (mode.key === this.selectedMode) {
        txt.setStyle({ color: '#ffff00' });
      }
      txt.on('pointerdown', () => {
        this.selectedMode = mode.key;
        modes.forEach((m) => {
          const t = this.children.getByName(`mode_${m.key}`);
          if (t) {
            t.setStyle({
              color: m.key === mode.key ? '#ffff00' : '#00ff00',
            });
          }
        });
      });
    });

    // Play button
    const playBtn = this.add
      .text(
        400,
        startY + modes.length * 30 + 30,
        'Play',
        buttonStyle,
      )
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    playBtn.on('pointerdown', () => {
      this.registry.set('raceMode', this.selectedMode);
      this.scene.start('RaceScene');
    });

    // Garage button
    const garageBtn = this.add
      .text(
        400,
        startY + modes.length * 30 + 30 + buttonSpacing,
        'Garage',
        buttonStyle,
      )
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    garageBtn.on('pointerdown', () => {
      this.scene.start('GarageScene');
    });

    // Settings button
    const settingsBtn = this.add
      .text(
        400,
        startY + modes.length * 30 + 30 + buttonSpacing * 2,
        'Settings',
        buttonStyle,
      )
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    settingsBtn.on('pointerdown', () => {
      this.scene.start('SettingsScene');
    });
  }
}
