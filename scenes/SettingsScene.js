// Phaser is available globally via CDN script

export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SettingsScene' });
  }

  preload() {}

  create() {
    this.add.text(400, 300, 'Settings (Coming Soon)', {
      fontSize: '36px',
      color: '#ffffff',
    }).setOrigin(0.5);

    // Back button to return to main menu
    const backBtn = this.add
      .text(400, 500, 'Back', { fontSize: '28px', color: '#ffcc00' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });
  }
}