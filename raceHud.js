// RaceHUD - High-octane responsive instrument cluster and heads-up display
// Adapts cleanly between wide desktop/landscape dashboards and compact portrait mobile screens.
// Includes digital speedometer, segmented LED tachometer, shift light,
// gear indicator, turbo boost gauge, nitrous status, temperatures, and race timing.

import { getColorblindMode, getTextScale } from './save.js';

export class RaceHUD {
  constructor(scene) {
    this.scene = scene;
    this.container = null;
    this.tachBlocks = [];
    this.numBlocks = 22;
    this.colorblindMode = false;
    this.textScale = 1.0;
    this.layout = null;
  }

  async loadAccessibilitySettings() {
    this.colorblindMode = await getColorblindMode();
    this.textScale = await getTextScale();
  }

  async create() {
    await this.loadAccessibilitySettings();
    const { width, height } = this.scene.cameras.main;
    this.container = this.scene.add.container(0, 0);

    const isMobile = width < 640;

    if (isMobile) {
      // === COMPACT PORTRAIT MOBILE INSTRUMENT CLUSTER (anchored cleanly above the 216px thumb deck) ===
      const hudW = width - 16;
      const hudH = 166;
      const hudX = 8;
      const deckH = 216;
      const roadBottom = (this.scene?.raceTrack?.roadY || 320) + 126;
      const hudY = Math.max(roadBottom, height - deckH - hudH - 14);
      const centerX = width / 2;

      this.layout = {
        isMobile: true,
        hudX, hudY, hudW, hudH, centerX,
        shiftLightX: centerX,
        shiftLightY: hudY + 10,
        tachX: hudX + 12,
        tachY: hudY + 26,
        tachW: hudW - 24,
        tachH: 15,
        rightX: centerX + 46,
        barW: hudX + hudW - (centerX + 46) - 12,
        boostBarY: hudY + 74,
        nosBarY: hudY + 106,
      };

      const bg = this.scene.add.graphics();
      bg.fillStyle(0x060b18, 0.96);
      bg.fillRoundedRect(hudX, hudY, hudW, hudH, 11);
      bg.lineStyle(2, 0x1e293b, 1);
      bg.strokeRoundedRect(hudX, hudY, hudW, hudH, 11);
      bg.lineStyle(2, 0x38bdf8, 0.95);
      bg.lineBetween(hudX + 16, hudY + 1, hudX + hudW - 16, hudY + 1);
      this.container.add(bg);

      this.shiftLight = this.scene.add.graphics();
      this.container.add(this.shiftLight);
      this.updateShiftLight(false, centerX, this.layout.shiftLightY);

      this.tachGraphics = this.scene.add.graphics();
      this.container.add(this.tachGraphics);

      this.rpmText = this.scene.add.text(centerX, hudY + 46, '0 RPM', {
        fontSize: '11px',
        fontFamily: '"JetBrains Mono", monospace',
        fontStyle: 'bold',
        color: '#94a3b8'
      }).setOrigin(0.5);
      this.container.add(this.rpmText);

      // Left: Speedometer
      const speedX = hudX + Math.floor((centerX - 38 - hudX) / 2);
      this.speedText = this.scene.add.text(speedX, hudY + 82, '0', {
        fontSize: '38px',
        fontFamily: '"JetBrains Mono", monospace',
        fontStyle: 'bold',
        color: '#ffffff'
      }).setOrigin(0.5);
      const kmhLabel = this.scene.add.text(speedX, hudY + 108, 'KM/H', {
        fontSize: '10px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#38bdf8'
      }).setOrigin(0.5);
      this.mphText = this.scene.add.text(speedX, hudY + 122, '0 MPH', {
        fontSize: '10px',
        fontFamily: '"JetBrains Mono", monospace',
        color: '#64748b'
      }).setOrigin(0.5);
      this.container.add([this.speedText, kmhLabel, this.mphText]);

      // Center: Gear Box
      this.gearBox = this.scene.add.graphics();
      this.gearBox.fillStyle(0x0b1326, 1);
      this.gearBox.fillRoundedRect(centerX - 30, hudY + 58, 60, 58, 8);
      this.gearBox.lineStyle(2, 0x38bdf8, 0.85);
      this.gearBox.strokeRoundedRect(centerX - 30, hudY + 58, 60, 58, 8);
      this.container.add(this.gearBox);

      this.gearText = this.scene.add.text(centerX, hudY + 85, '1', {
        fontSize: '36px',
        fontFamily: '"JetBrains Mono", monospace',
        fontStyle: 'bold',
        color: '#38bdf8'
      }).setOrigin(0.5);
      const gearLabel = this.scene.add.text(centerX, hudY + 125, 'GEAR', {
        fontSize: '9px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#94a3b8'
      }).setOrigin(0.5);
      this.container.add([this.gearText, gearLabel]);

      // Right: Boost + NOS + Wheelspin
      const rx = this.layout.rightX;
      const rw = this.layout.barW;
      const boostLabel = this.scene.add.text(rx, hudY + 56, 'BOOST', {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#a855f7'
      });
      this.boostValText = this.scene.add.text(rx + rw, hudY + 56, '0.0', {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#c084fc'
      }).setOrigin(1, 0);
      this.boostBar = this.scene.add.graphics();

      const nosLabel = this.scene.add.text(rx, hudY + 88, 'NOS', {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
      });
      this.nosValText = this.scene.add.text(rx + rw, hudY + 88, 'READY', {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#38bdf8'
      }).setOrigin(1, 0);
      this.nosBar = this.scene.add.graphics();

      this.tempValText = this.scene.add.text(rx, hudY + 120, '180°F', {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#fbbf24'
      });
      this.wheelspinText = this.scene.add.text(rx + rw, hudY + 120, '', {
        fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ef4444'
      }).setOrigin(1, 0);

      // Hidden temp/oil/trans optional refs on compact mobile
      this.oilValText = null;
      this.transValText = null;
      this.tempBar = null;
      this.oilBar = null;
      this.transBar = null;

      this.container.add([boostLabel, this.boostValText, this.boostBar, nosLabel, this.nosValText, this.nosBar, this.tempValText, this.wheelspinText]);

      // Bottom single-line split strip
      const splitY = hudY + 144;
      this.split60Text = this.scene.add.text(hudX + 12, splitY, '60ft: ---', {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#38bdf8'
      }).setOrigin(0, 0.5);
      this.split330Text = this.scene.add.text(centerX, splitY, '330ft: ---', {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#38bdf8'
      }).setOrigin(0.5);
      this.split18Text = this.scene.add.text(hudX + hudW - 12, splitY, '1/8mi: ---', {
        fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#38bdf8'
      }).setOrigin(1, 0.5);
      this.container.add([this.split60Text, this.split330Text, this.split18Text]);

      this.positionText = this.scene.add.text(width - 14, 34, '1st', {
        fontSize: '16px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15'
      }).setOrigin(1, 0.5);
      this.container.add(this.positionText);

      this.createTopBanner(width, true);
      return;
    }

    // === FULL WIDE DESKTOP / LANDSCAPE INSTRUMENT CLUSTER ===
    const hudY = Math.max(375, height - 216);
    const hudW = Math.min(840, width - 40);
    const hudX = (width - hudW) / 2;
    const centerX = hudX + hudW / 2;
    const rightX = centerX + 65;
    const rightBarW = hudX + hudW - rightX - 25;

    this.layout = {
      isMobile: false,
      hudX, hudY, hudW, hudH: 204, centerX,
      shiftLightX: centerX,
      shiftLightY: hudY + 14,
      tachX: hudX + 168,
      tachY: hudY + 72,
      tachW: (centerX - 50) - (hudX + 168),
      tachH: 20,
      rightX,
      barW: rightBarW,
      boostBarY: hudY + 54,
      nosBarY: hudY + 102,
      tempBarY: hudY + 146,
      oilBarY: hudY + 166,
      transBarY: hudY + 186,
    };

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x060b18, 0.94);
    bg.fillRoundedRect(hudX, hudY, hudW, 204, 12);
    bg.lineStyle(2, 0x1e293b, 1);
    bg.strokeRoundedRect(hudX, hudY, hudW, 204, 12);
    bg.lineStyle(3, 0x38bdf8, 0.9);
    bg.lineBetween(hudX + 24, hudY + 1, hudX + hudW - 24, hudY + 1);
    bg.lineStyle(1, 0xfacc15, 0.5);
    bg.lineBetween(hudX + 60, hudY + 4, hudX + hudW - 60, hudY + 4);
    this.container.add(bg);

    this.shiftLight = this.scene.add.graphics();
    this.container.add(this.shiftLight);
    this.updateShiftLight(false, centerX, this.layout.shiftLightY);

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

    // Left Section: Digital Speedometer
    const speedX = hudX + 78;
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

    // Tachometer
    this.tachGraphics = this.scene.add.graphics();
    this.container.add(this.tachGraphics);

    this.rpmText = this.scene.add.text(this.layout.tachX, hudY + 52, '0 RPM', {
      fontSize: '14px',
      fontFamily: '"JetBrains Mono", monospace',
      fontStyle: 'bold',
      color: '#e2e8f0'
    }).setOrigin(0, 0.5);
    this.container.add(this.rpmText);

    // Right Section: Boost, Nitrous & Temps
    const boostLabel = this.scene.add.text(rightX, hudY + 34, 'BOOST', {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#a855f7'
    });
    this.boostValText = this.scene.add.text(rightX + rightBarW, hudY + 34, '0.0 PSI', {
      fontSize: '12px', fontFamily: '"JetBrains Mono", monospace', color: '#c084fc'
    }).setOrigin(1, 0);
    this.container.add([boostLabel, this.boostValText]);
    this.boostBar = this.scene.add.graphics();
    this.container.add(this.boostBar);

    const nosLabel = this.scene.add.text(rightX, hudY + 82, 'NITROUS [N]', {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    });
    this.nosValText = this.scene.add.text(rightX + rightBarW, hudY + 82, 'READY', {
      fontSize: '12px', fontFamily: '"JetBrains Mono", monospace', color: '#38bdf8'
    }).setOrigin(1, 0);
    this.container.add([nosLabel, this.nosValText]);
    this.nosBar = this.scene.add.graphics();
    this.container.add(this.nosBar);

    const tempLabel = this.scene.add.text(rightX, hudY + 130, 'ENGINE', {
      fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#f59e0b'
    });
    this.tempValText = this.scene.add.text(rightX + rightBarW, hudY + 130, '180°F', {
      fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#fbbf24'
    }).setOrigin(1, 0);
    this.tempBar = this.scene.add.graphics();
    this.container.add([tempLabel, this.tempValText, this.tempBar]);

    const oilLabel = this.scene.add.text(rightX, hudY + 150, 'OIL', {
      fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#a855f7'
    });
    this.oilValText = this.scene.add.text(rightX + rightBarW, hudY + 150, '180°F', {
      fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#c084fc'
    }).setOrigin(1, 0);
    this.oilBar = this.scene.add.graphics();
    this.container.add([oilLabel, this.oilValText, this.oilBar]);

    const transLabel = this.scene.add.text(rightX, hudY + 170, 'TRANS', {
      fontSize: '10px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    });
    this.transValText = this.scene.add.text(rightX + rightBarW, hudY + 170, '170°F', {
      fontSize: '10px', fontFamily: '"JetBrains Mono", monospace', color: '#67e8f9'
    }).setOrigin(1, 0);
    this.transBar = this.scene.add.graphics();
    this.container.add([transLabel, this.transValText, this.transBar]);

    this.wheelspinText = this.scene.add.text(centerX, hudY + 142, '', {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ef4444'
    }).setOrigin(0.5);
    this.container.add(this.wheelspinText);

    // Split times
    this.split60Text = this.scene.add.text(hudX + 20, hudY + 146, '60ft: ---', {
      fontSize: '11px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#38bdf8'
    });
    this.split330Text = this.scene.add.text(hudX + 20, hudY + 164, '330ft: ---', {
      fontSize: '11px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#38bdf8'
    });
    this.split18Text = this.scene.add.text(hudX + 20, hudY + 182, '1/8mi: ---', {
      fontSize: '11px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#38bdf8'
    });
    this.container.add([this.split60Text, this.split330Text, this.split18Text]);

    this.positionText = this.scene.add.text(width / 2 + 160, 35, '1st', {
      fontSize: `${Math.round(20 * this.textScale)}px`,
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);
    this.container.add(this.positionText);

    this.createTopBanner(width, false);
  }

  createTopBanner(width, isMobile = false) {
    const bannerW = isMobile ? Math.min(200, width - 110) : 280;
    const bannerH = isMobile ? 38 : 46;
    const bannerX = (width - bannerW) / 2;
    const bannerBg = this.scene.add.graphics();
    bannerBg.fillStyle(0x060b18, 0.9);
    bannerBg.fillRoundedRect(bannerX, 12, bannerW, bannerH, 8);
    bannerBg.lineStyle(1, 0x38bdf8, 0.55);
    bannerBg.strokeRoundedRect(bannerX, 12, bannerW, bannerH, 8);
    this.container.add(bannerBg);

    this.timerText = this.scene.add.text(width / 2, 12 + bannerH / 2, 'TIME: 0.00s', {
      fontSize: isMobile ? '16px' : '22px',
      fontFamily: '"JetBrains Mono", monospace',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);
    this.container.add(this.timerText);
  }

  updateShiftLight(isShiftTime, cx, cy) {
    if (!this.shiftLight) return;
    this.shiftLight.clear();
    if (this.colorblindMode && isShiftTime) {
      this.shiftLight.fillStyle(0xfacc15, 1);
      this.shiftLight.fillRoundedRect(cx - 30, cy, 60, 10, 3);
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
    if (!this.container || !this.layout) return;
    const c = this._cache || (this._cache = {});

    const kmh = Math.max(0, Math.round(speedKmh));
    if (c.kmh !== kmh) {
      c.kmh = kmh;
      this.speedText.setText(String(kmh));
      this.mphText.setText(`${Math.max(0, Math.round(speedKmh * 0.621371))} MPH`);
    }

    if (c.gearIndex !== gearIndex) {
      c.gearIndex = gearIndex;
      this.gearText.setText(String(gearIndex + 1));
    }

    // Earlier 86% shift light gives mobile thumbs clean reaction lead time!
    const isShiftNow = rpm >= redline * 0.86;
    if (c.isShiftNow !== isShiftNow) {
      c.isShiftNow = isShiftNow;
      this.updateShiftLight(isShiftNow, this.layout.shiftLightX, this.layout.shiftLightY);
    }

    // Quantize RPM readout to nearest 50 RPM to avoid 60x/sec canvas text uploads
    const rpmStep = Math.round(rpm / 50) * 50;
    if (c.rpmStep !== rpmStep || c.redline !== redline) {
      c.rpmStep = rpmStep;
      c.redline = redline;
      this.rpmText.setText(`${rpmStep} / ${redline} RPM`);
    }
    this.drawTachometer(rpm, redline);

    const boostPsi = Math.max(0, (turboMultiplier - 1.0) * 14.7);
    const boostTenth = Math.round(boostPsi * 10);
    if (c.boostTenth !== boostTenth) {
      c.boostTenth = boostTenth;
      const boostStr = (boostTenth / 10).toFixed(1);
      this.boostValText.setText(this.layout.isMobile ? boostStr : `${boostStr} PSI`);
      this.drawBoostBar(Math.min(1, boostPsi / 25.0));
    }

    const nosFlag = Boolean(nitrousActive);
    if (c.nosFlag !== nosFlag) {
      c.nosFlag = nosFlag;
      this.drawNitrousBar(nosFlag);
    }

    const temp = engineTemp !== undefined ? Math.round(engineTemp) : 180;
    if (c.temp !== temp) {
      c.temp = temp;
      const tempNormalized = Math.min(1, Math.max(0, (temp - 160) / 240));
      if (this.tempValText) {
        this.tempValText.setText(`${temp}°F`);
        const tCol = temp > 240 ? '#ef4444' : (temp > 200 ? '#f59e0b' : '#fbbf24');
        if (c.tempCol !== tCol) {
          c.tempCol = tCol;
          this.tempValText.setColor(tCol);
        }
      }
      if (this.tempBar) this.drawTempBar(tempNormalized, this.tempBar, this.layout.tempBarY);
    }

    if (this.oilValText) {
      const oil = oilTemp !== undefined ? Math.round(oilTemp) : 180;
      if (c.oil !== oil) {
        c.oil = oil;
        const oilNorm = Math.min(1, Math.max(0, (oil - 160) / 240));
        this.oilValText.setText(`${oil}°F`);
        const oCol = oil > 260 ? '#ef4444' : (oil > 220 ? '#f59e0b' : '#c084fc');
        if (c.oilCol !== oCol) {
          c.oilCol = oCol;
          this.oilValText.setColor(oCol);
        }
        if (this.oilBar) this.drawTempBar(oilNorm, this.oilBar, this.layout.oilBarY);
      }
    }

    if (this.transValText) {
      const trans = transTemp !== undefined ? Math.round(transTemp) : 170;
      if (c.trans !== trans) {
        c.trans = trans;
        const transNorm = Math.min(1, Math.max(0, (trans - 160) / 240));
        this.transValText.setText(`${trans}°F`);
        const trCol = trans > 250 ? '#ef4444' : (trans > 210 ? '#f59e0b' : '#67e8f9');
        if (c.transCol !== trCol) {
          c.transCol = trCol;
          this.transValText.setColor(trCol);
        }
        if (this.transBar) this.drawTempBar(transNorm, this.transBar, this.layout.transBarY);
      }
    }

    if (this.wheelspinText) {
      const ws = Boolean(wheelspin);
      if (c.wheelspin !== ws) {
        c.wheelspin = ws;
        this.wheelspinText.setText(ws ? 'WHEELSPIN' : '');
      }
    }

    const s60 = split60ft !== null && split60ft !== undefined ? split60ft : (typeof split60ft === 'object' && split60ft?.time !== undefined ? split60ft.time : null);
    const s330 = split330ft !== null && split330ft !== undefined ? split330ft : (typeof split330ft === 'object' && split330ft?.time !== undefined ? split330ft.time : null);
    const s18 = split18mi !== null && split18mi !== undefined ? split18mi : (typeof split18mi === 'object' && split18mi?.time !== undefined ? split18mi.time : null);
    if (c.s60 !== s60) {
      c.s60 = s60;
      this.split60Text.setText(s60 !== null && s60 !== undefined ? `60ft: ${s60.toFixed(3)}s` : '60ft: ---');
    }
    if (c.s330 !== s330) {
      c.s330 = s330;
      this.split330Text.setText(s330 !== null && s330 !== undefined ? `330ft: ${s330.toFixed(3)}s` : '330ft: ---');
    }
    if (c.s18 !== s18) {
      c.s18 = s18;
      this.split18Text.setText(s18 !== null && s18 !== undefined ? `1/8mi: ${s18.toFixed(3)}s` : '1/8mi: ---');
    }

    if (elapsedTime !== null) {
      // Update timer display at 25 Hz (0.04s buckets) during live racing to cut GPU text uploads
      const tBucket = Math.floor(elapsedTime * 25);
      if (c.tBucket !== tBucket) {
        c.tBucket = tBucket;
        this.timerText.setText(`TIME: ${elapsedTime.toFixed(2)}s`);
      }
    }
  }

  drawTempBar(progress, barGraphics, barY) {
    if (!barGraphics || !this.layout) return;
    barGraphics.clear();
    const { rightX, barW } = this.layout;
    const color = progress > 0.8 ? 0xef4444 : (progress > 0.5 ? 0xf59e0b : 0x22c55e);
    barGraphics.fillStyle(0x1e1b4b, 1);
    barGraphics.fillRect(rightX, barY, barW, 8);
    if (progress > 0) {
      barGraphics.fillStyle(color, 1);
      barGraphics.fillRect(rightX, barY, Math.max(4, barW * progress), 8);
    }
  }

  drawTachometer(rpm, redline) {
    if (!this.tachGraphics || !this.layout) return;
    const ratio = Math.max(0, Math.min(1, rpm / redline));
    const activeBlocks = Math.floor(ratio * this.numBlocks);
    if (this._lastTachBlocks === activeBlocks) return;
    this._lastTachBlocks = activeBlocks;

    this.tachGraphics.clear();
    const { tachX, tachY, tachW, tachH } = this.layout;
    const gap = 2;
    const blockW = Math.max(4, Math.floor((tachW - gap * (this.numBlocks - 1)) / this.numBlocks));

    for (let i = 0; i < this.numBlocks; i++) {
      const bx = tachX + i * (blockW + gap);
      let color = 0x1e293b;
      if (i < activeBlocks) {
        if (i < this.numBlocks * 0.65) color = 0x06b6d4;
        else if (i < this.numBlocks * 0.85) color = 0xfacc15;
        else color = 0xef4444;
      }
      this.tachGraphics.fillStyle(color, 1);
      this.tachGraphics.fillRect(bx, tachY, blockW, tachH);
    }
  }

  drawBoostBar(progress) {
    if (!this.boostBar || !this.layout) return;
    this.boostBar.clear();
    const { rightX, barW, boostBarY } = this.layout;
    this.boostBar.fillStyle(0x1e1b4b, 1);
    this.boostBar.fillRect(rightX, boostBarY, barW, 10);
    if (progress > 0) {
      this.boostBar.fillStyle(0xa855f7, 1);
      this.boostBar.fillRect(rightX, boostBarY, Math.max(4, barW * progress), 10);
    }
  }

  drawNitrousBar(isActive) {
    if (!this.nosBar || !this.layout) return;
    this.nosBar.clear();
    const { rightX, barW, nosBarY } = this.layout;
    this.nosBar.fillStyle(0x0f172a, 1);
    this.nosBar.fillRect(rightX, nosBarY, barW, 10);
    const color = isActive ? 0x38bdf8 : 0x0284c7;
    this.nosBar.fillStyle(color, 1);
    this.nosBar.fillRect(rightX, nosBarY, barW, 10);
    this.nosValText.setText(isActive ? 'BOOST' : 'READY');
    this.nosValText.setColor(isActive ? '#38bdf8' : '#94a3b8');
  }

  destroy() {
    this._cache = null;
    this._lastTachBlocks = -1;
    if (this.container) {
      this.container.destroy();
      this.container = null;
    }
  }
}
