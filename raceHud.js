// RaceHUD - High-octane instrument cluster and heads-up display
// Includes digital speedometer, segmented LED tachometer, shift light,
// gear indicator, turbo boost gauge, nitrous status, and race timing.
// Supports colorblind mode with patterns and text scaling.

import { getColorblindMode, getTextScale } from './save.js';

export class RaceHUD {
  constructor(scene) {
    this.scene = scene;
    this.container = null;
    this.tachBlocks = [];
    this.numBlocks = 22;
    this.colorblindMode = false;
    this.textScale = 1.0;
  }

  async loadAccessibilitySettings() {
    this.colorblindMode = await getColorblindMode();
    this.textScale = await getTextScale();
  }

  async create() {
    await this.loadAccessibilitySettings();
    const { width, height } = this.scene.cameras.main;
    this.container = this.scene.add.container(0, 0);

    const hudY = Math.max(375, height - 216);
    const hudW = Math.min(840, width - 40);
    const hudX = (width - hudW) / 2;

    // 1. Dashboard Cluster Background (Carbon obsidian with neon cyan bezel)
    const bg = this.scene.add.graphics();
    bg.fillStyle(0x060b18, 0.94);
    bg.fillRoundedRect(hudX, hudY, hudW, 204, 12);
    bg.lineStyle(2, 0x1e293b, 1);
    bg.strokeRoundedRect(hudX, hudY, hudW, 204, 12);

    // Dual-layer neon accent strip at top of dashboard
    bg.lineStyle(3, 0x38bdf8, 0.9);
    bg.lineBetween(hudX + 24, hudY + 1, hudX + hudW - 24, hudY + 1);
    bg.lineStyle(1, 0xfacc15, 0.5);
    bg.lineBetween(hudX + 60, hudY + 4, hudX + hudW - 60, hudY + 4);
    this.container.add(bg);

    // 2. Center: Shift Light & Gear Display
    const centerX = hudX + hudW / 2;
    this.shiftLight = this.scene.add.graphics();
    this.container.add(this.shiftLight);
    this.updateShiftLight(false, centerX, hudY + 18);

    this.gearBox = this.scene.add.graphics();
    this.gearBox.fillStyle(0x0b1326, 1);
    this.gearBox.fillRoundedRect(centerX - 36, hudY + 36, 72, 70, 10);
    this.gearBox.lineStyle(2, 0x38bdf8, 0.8);
    this.gearBox.strokeRoundedRect(centerX - 36, hudY + 36, 72, 70, 10);
    this.container.add(this.gearBox);

    this.gearText = this.scene.add.text(centerX, hudY + 71, '1', {
      fontSize: '44px',
      fontFamily: '"JetBrains Mono", monospace',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);
    this.container.add(this.gearText);

    const gearLabel = this.scene.add.text(centerX, hudY + 116, 'GEAR', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#94a3b8'
    }).setOrigin(0.5);
    this.container.add(gearLabel);

    // 3. Left Section: Digital Speedometer
    const speedX = hudX + 75;
    this.speedText = this.scene.add.text(speedX, hudY + 62, '0', {
      fontSize: '54px',
      fontFamily: '"JetBrains Mono", monospace',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);
    this.container.add(this.speedText);

    const kmhLabel = this.scene.add.text(speedX, hudY + 104, 'KM/H', {
      fontSize: '13px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);
    this.container.add(kmhLabel);

    this.mphText = this.scene.add.text(speedX, hudY + 124, '0 MPH', {
      fontSize: '12px',
      fontFamily: '"JetBrains Mono", monospace',
      color: '#64748b'
    }).setOrigin(0.5);
    this.container.add(this.mphText);

    // 4. Tachometer (LED Segmented Bar)
    const tachStartX = hudX + 175;
    const tachY = hudY + 28;
    const blockW = Math.floor((centerX - 60 - tachStartX) / (this.numBlocks / 2));
    this.tachGraphics = this.scene.add.graphics();
    this.container.add(this.tachGraphics);

    this.rpmText = this.scene.add.text(tachStartX + 60, hudY + 54, '0 RPM', {
      fontSize: '15px',
      fontFamily: '"JetBrains Mono", monospace',
      fontStyle: 'bold',
      color: '#e2e8f0'
    }).setOrigin(0, 0.5);
    this.container.add(this.rpmText);

    // 5. Right Section: Boost & Nitrous Gauges
    const rightX = centerX + 65;
    const rightBarW = hudX + hudW - rightX - 25;

    // Boost meter
    const boostLabel = this.scene.add.text(rightX, hudY + 36, 'BOOST', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#a855f7'
    });
    this.boostValText = this.scene.add.text(rightX + rightBarW, hudY + 36, '0.0 PSI', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#c084fc'
    }).setOrigin(1, 0);
    this.container.add([boostLabel, this.boostValText]);

    this.boostBar = this.scene.add.graphics();
    this.container.add(this.boostBar);

    // Nitrous meter
    const nosLabel = this.scene.add.text(rightX, hudY + 84, 'NITROUS [N]', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    });
    this.nosValText = this.scene.add.text(rightX + rightBarW, hudY + 84, 'READY', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#38bdf8'
    }).setOrigin(1, 0);
    this.container.add([nosLabel, this.nosValText]);

    this.nosBar = this.scene.add.graphics();
    this.container.add(this.nosBar);

    // Engine Temperature gauge
    const tempLabel = this.scene.add.text(rightX, hudY + 132, 'ENGINE TEMP', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#f59e0b'
    });
    this.tempValText = this.scene.add.text(rightX + rightBarW, hudY + 132, '180°F', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#fbbf24'
    }).setOrigin(1, 0);
    this.container.add([tempLabel, this.tempValText]);

    this.tempBar = this.scene.add.graphics();
    this.container.add(this.tempBar);

    // Oil Temperature gauge
    const oilLabel = this.scene.add.text(rightX, hudY + 150, 'OIL TEMP', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#a855f7'
    });
    this.oilValText = this.scene.add.text(rightX + rightBarW, hudY + 150, '180°F', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#c084fc'
    }).setOrigin(1, 0);
    this.container.add([oilLabel, this.oilValText]);

    this.oilBar = this.scene.add.graphics();
    this.container.add(this.oilBar);

    // Transmission Temperature gauge
    const transLabel = this.scene.add.text(rightX, hudY + 168, 'TRANS TEMP', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    });
    this.transValText = this.scene.add.text(rightX + rightBarW, hudY + 168, '170°F', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#67e8f9'
    }).setOrigin(1, 0);
    this.container.add([transLabel, this.transValText]);

    this.transBar = this.scene.add.graphics();
    this.container.add(this.transBar);

    // Wheelspin indicator
    this.wheelspinText = this.scene.add.text(rightX, hudY + 186, '', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#ef4444'
    });
    this.container.add(this.wheelspinText);

    // Split times (left side, below speedometer)
    this.split60Text = this.scene.add.text(hudX + 75, hudY + 144, '60ft: ---', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    });
    this.container.add(this.split60Text);

    this.split330Text = this.scene.add.text(hudX + 75, hudY + 162, '330ft: ---', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    });
    this.container.add(this.split330Text);

    this.split18Text = this.scene.add.text(hudX + 75, hudY + 180, '1/8mi: ---', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    });
    this.container.add(this.split18Text);

    // Position indicator (1st/2nd place)
    this.positionText = this.scene.add.text(width / 2 + 160, 35, '1st', {
      fontSize: `${Math.round(20 * this.textScale)}px`,
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);
    this.container.add(this.positionText);

    // 6. Top Screen Timing Banner
    this.createTopBanner(width);
  }

  createTopBanner(width) {
    const bannerW = 280;
    const bannerH = 46;
    const bannerX = (width - bannerW) / 2;
    const bannerBg = this.scene.add.graphics();
    bannerBg.fillStyle(0x090d16, 0.85);
    bannerBg.fillRoundedRect(bannerX, 12, bannerW, bannerH, 6);
    bannerBg.lineStyle(1, 0x1e293b, 1);
    bannerBg.strokeRoundedRect(bannerX, 12, bannerW, bannerH, 6);
    this.container.add(bannerBg);

    this.timerText = this.scene.add.text(width / 2, 35, 'TIME: 0.00s', {
      fontSize: '22px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);
    this.container.add(this.timerText);
  }

  updateShiftLight(isShiftTime, cx, cy) {
    if (!this.shiftLight) return;
    this.shiftLight.clear();
    if (this.colorblindMode && isShiftTime) {
      // Colorblind mode: use striped pattern instead of just red
      this.shiftLight.fillStyle(0xfacc15, 1);
      this.shiftLight.fillRoundedRect(cx - 30, cy, 60, 10, 3);
      // Add striped pattern
      for (let i = 0; i < 6; i++) {
        this.shiftLight.fillStyle(0x000000, 0.5);
        this.shiftLight.fillRect(cx - 30 + i * 10, cy, 5, 10);
      }
      this.shiftLight.lineStyle(2, 0xffffff, 1);
      this.shiftLight.strokeRoundedRect(cx - 30, cy, 60, 10, 3);
    } else {
      const color = isShiftTime ? 0xef4444 : 0x1e293b;
      this.shiftLight.fillStyle(color, 1);
      this.shiftLight.fillRoundedRect(cx - 30, cy, 60, 10, 3);
      if (isShiftTime) {
        this.shiftLight.lineStyle(2, 0xffffff, 1);
        this.shiftLight.strokeRoundedRect(cx - 30, cy, 60, 10, 3);
      }
    }
  }

  update({ rpm, redline, speedKmh, gearIndex, turboMultiplier, nitrousActive, elapsedTime, engineTemp, oilTemp, transTemp, wheelspin, split60ft, split330ft, split18mi }) {
    if (!this.container) return;

    // Speedometer
    const kmh = Math.max(0, Math.round(speedKmh));
    const mph = Math.max(0, Math.round(speedKmh * 0.621371));
    this.speedText.setText(kmh.toString());
    this.mphText.setText(`${mph} MPH`);

    // Gear
    this.gearText.setText((gearIndex + 1).toString());

    // Shift Light (triggers at 91% redline)
    const isShiftNow = rpm >= redline * 0.91;
    const { width, height } = this.scene.cameras.main;
    const hudY = Math.max(400, height - 190);
    this.updateShiftLight(isShiftNow, width / 2, hudY + 18);

    // Tachometer segments
    this.rpmText.setText(`${Math.round(rpm)} / ${redline} RPM`);
    this.drawTachometer(rpm, redline);

    // Boost bar (14.7 psi per bar of boost above 1.0)
    const boostPsi = Math.max(0, (turboMultiplier - 1.0) * 14.7);
    this.boostValText.setText(`${boostPsi.toFixed(1)} PSI`);
    this.drawBoostBar(Math.min(1, boostPsi / 25.0));

    // Nitrous Bar
    this.drawNitrousBar(nitrousActive);

    // Engine Temperature
    const temp = engineTemp !== undefined ? engineTemp : 180;
    const tempNormalized = Math.min(1, Math.max(0, (temp - 160) / 240));
    this.tempValText.setText(`${temp}°F`);
    this.drawTempBar(tempNormalized, this.tempBar);
    this.tempValText.setStyle({ color: temp > 240 ? '#ef4444' : (temp > 200 ? '#f59e0b' : '#fbbf24') });

    // Oil Temperature
    const oil = oilTemp !== undefined ? oilTemp : 180;
    const oilNorm = Math.min(1, Math.max(0, (oil - 160) / 240));
    this.oilValText.setText(`${oil}°F`);
    this.drawTempBar(oilNorm, this.oilBar);
    this.oilValText.setStyle({ color: oil > 260 ? '#ef4444' : (oil > 220 ? '#f59e0b' : '#c084fc') });

    // Transmission Temperature
    const trans = transTemp !== undefined ? transTemp : 170;
    const transNorm = Math.min(1, Math.max(0, (trans - 160) / 240));
    this.transValText.setText(`${trans}°F`);
    this.drawTempBar(transNorm, this.transBar);
    this.transValText.setStyle({ color: trans > 250 ? '#ef4444' : (trans > 210 ? '#f59e0b' : '#67e8f9') });

    // Wheelspin indicator
    if (wheelspin) {
      this.wheelspinText.setText('WHEELSPIN');
      this.wheelspinText.setColor('#ef4444');
    } else {
      this.wheelspinText.setText('');
    }

    // Split times (values are already extracted as numbers from RaceScene)
    const s60 = split60ft !== null && split60ft !== undefined ? split60ft : (typeof split60ft === 'object' && split60ft?.time !== undefined ? split60ft.time : null);
    const s330 = split330ft !== null && split330ft !== undefined ? split330ft : (typeof split330ft === 'object' && split330ft?.time !== undefined ? split330ft.time : null);
    const s18 = split18mi !== null && split18mi !== undefined ? split18mi : (typeof split18mi === 'object' && split18mi?.time !== undefined ? split18mi.time : null);
    this.split60Text.setText(s60 !== null && s60 !== undefined ? `60ft: ${s60.toFixed(3)}s` : '60ft: ---');
    this.split330Text.setText(s330 !== null && s330 !== undefined ? `330ft: ${s330.toFixed(3)}s` : '330ft: ---');
    this.split18Text.setText(s18 !== null && s18 !== undefined ? `1/8mi: ${s18.toFixed(3)}s` : '1/8mi: ---');

    // Timer
    if (elapsedTime !== null) {
      this.timerText.setText(`TIME: ${elapsedTime.toFixed(2)}s`);
    }
  }

  drawTempBar(progress, barGraphics) {
    if (!barGraphics) return;
    barGraphics.clear();
    const { width, height } = this.scene.cameras.main;
    const hudY = Math.max(400, height - 190);
    const hudW = Math.min(840, width - 40);
    const hudX = (width - hudW) / 2;
    const rightX = hudX + hudW / 2 + 65;
    const barW = hudX + hudW - rightX - 25;

    const color = progress > 0.8 ? 0xef4444 : (progress > 0.5 ? 0xf59e0b : 0x22c55e);
    barGraphics.fillStyle(0x1e1b4b, 1);
    barGraphics.fillRoundedRect(rightX, barGraphics === this.tempBar ? hudY + 150 : (barGraphics === this.oilBar ? hudY + 170 : hudY + 190), barW, 12, 3);
    if (progress > 0) {
      barGraphics.fillStyle(color, 1);
      barGraphics.fillRoundedRect(rightX, barGraphics === this.tempBar ? hudY + 150 : (barGraphics === this.oilBar ? hudY + 170 : hudY + 190), Math.max(4, barW * progress), 12, 3);
    }
  }

  drawTachometer(rpm, redline) {
    if (!this.tachGraphics) return;
    this.tachGraphics.clear();
    const { width, height } = this.scene.cameras.main;
    const hudY = Math.max(400, height - 190);
    const hudW = Math.min(840, width - 40);
    const hudX = (width - hudW) / 2;
    const startX = hudX + 175;
    const startY = hudY + 70;
    const totalW = (hudX + hudW / 2) - 50 - startX;
    const blockW = Math.max(6, Math.floor(totalW / this.numBlocks) - 2);

    const ratio = Math.max(0, Math.min(1, rpm / redline));
    const activeBlocks = Math.floor(ratio * this.numBlocks);

    for (let i = 0; i < this.numBlocks; i++) {
      const bx = startX + i * (blockW + 2);
      let color = 0x1e293b; // off
      if (i < activeBlocks) {
        if (i < this.numBlocks * 0.65) color = 0x06b6d4; // cyan
        else if (i < this.numBlocks * 0.85) color = 0xfacc15; // yellow
        else color = 0xef4444; // redline
      }
      this.tachGraphics.fillStyle(color, 1);
      this.tachGraphics.fillRoundedRect(bx, startY, blockW, 20, 2);
    }
  }

  drawBoostBar(progress) {
    if (!this.boostBar) return;
    this.boostBar.clear();
    const { width, height } = this.scene.cameras.main;
    const hudY = Math.max(400, height - 190);
    const hudW = Math.min(840, width - 40);
    const hudX = (width - hudW) / 2;
    const rightX = hudX + hudW / 2 + 65;
    const barW = hudX + hudW - rightX - 25;

    // Track background
    this.boostBar.fillStyle(0x1e1b4b, 1);
    this.boostBar.fillRoundedRect(rightX, hudY + 54, barW, 12, 3);
    // Filled bar
    if (progress > 0) {
      this.boostBar.fillStyle(0xa855f7, 1);
      this.boostBar.fillRoundedRect(rightX, hudY + 54, Math.max(4, barW * progress), 12, 3);
    }
  }

  drawNitrousBar(isActive) {
    if (!this.nosBar) return;
    this.nosBar.clear();
    const { width, height } = this.scene.cameras.main;
    const hudY = Math.max(400, height - 190);
    const hudW = Math.min(840, width - 40);
    const hudX = (width - hudW) / 2;
    const rightX = hudX + hudW / 2 + 65;
    const barW = hudX + hudW - rightX - 25;

    this.nosBar.fillStyle(0x0f172a, 1);
    this.nosBar.fillRoundedRect(rightX, hudY + 102, barW, 12, 3);
    const color = isActive ? 0x38bdf8 : 0x0284c7;
    this.nosBar.fillStyle(color, 1);
    this.nosBar.fillRoundedRect(rightX, hudY + 102, barW, 12, 3);
    this.nosValText.setText(isActive ? 'BOOSTING' : 'READY');
    this.nosValText.setStyle({ color: isActive ? '#38bdf8' : '#94a3b8' });
  }

  destroy() {
    if (this.container) {
      this.container.destroy();
      this.container = null;
    }
  }
}

