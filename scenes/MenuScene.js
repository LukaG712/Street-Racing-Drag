// Phaser is available globally via CDN script

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  preload() {}

  create() {
    // Title
    this.add.text(400, 100, 'Main Menu', {
      fontSize: '48px',
      color: '#ffffff',
    }).setOrigin(0.5);

    const buttonStyle = {
      fontSize: '32px',
      color: '#00ff00',
    };

    const buttonSpacing = 70;
    const startY = 200;

    // Play button
    const playBtn = this.add
      .text(400, startY, 'Play', buttonStyle)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    playBtn.on('pointerdown', () => {
      this.scene.start('RaceScene');
    });

    // Garage button
    const garageBtn = this.add
      .text(400, startY + buttonSpacing, 'Garage', buttonStyle)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    garageBtn.on('pointerdown', () => {
      this.scene.start('GarageScene');
    });

    // Settings button (placeholder)
    const settingsBtn = this.add
      .text(400, startY + buttonSpacing * 2, 'Settings', buttonStyle)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    settingsBtn.on('pointerdown', () => {
      this.scene.start('SettingsScene');
    });
  }
}