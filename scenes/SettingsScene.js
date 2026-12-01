// SettingsScene.js
// Styled settings and game controls reference screen with volume control.

import * as save from '../save.js';
import { setLanguage, getLanguage, getAvailableLanguages, getLanguageName, t } from '../i18n.js';

export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SettingsScene' });
  }

  async create() {
    const { width, height } = this.cameras.main;
    const cx = width / 2;

    // 1. Cyber Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x0f172a, 0x111827, 1);
    bg.fillRect(0, 0, width, height);

    // Top Header Bar
    bg.fillStyle(0x090d16, 0.88);
    bg.fillRect(0, 0, width, 48);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.lineBetween(0, 48, width, 48);

    const backBtn = this.add.text(70, 24, '◀ MENU', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8',
      backgroundColor: '#0f172a',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    this.add.text(cx, 24, 'SETTINGS & CONTROLS', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);

    // 2. Controls Guide Card
    const cardW = 460;
    const cardH = 290;
    const cardX = cx - cardW / 2;
    const cardY = 85;

    const cardBg = this.add.graphics();
    cardBg.fillStyle(0x0a0f1d, 0.9);
    cardBg.fillRoundedRect(cardX, cardY, cardW, cardH, 8);
    cardBg.lineStyle(1, 0x1e293b, 1);
    cardBg.strokeRoundedRect(cardX, cardY, cardW, cardH, 8);

    this.add.text(cx, cardY + 22, 'RACING CONTROLS', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    const controls = [
      { key: 'UP ARROW', desc: 'Accelerate / Full Throttle' },
      { key: 'SPACEBAR', desc: 'Shift Up (Clutch Engagement)' },
      { key: 'N KEY', desc: 'Spray Nitrous Oxide (NOS Boost)' },
      { key: 'SHIFT LIGHT', desc: 'Flash gold above gear = Optimal Shift Time' },
      { key: 'REV LIMITER', desc: 'Bouncing at redline cuts power & pops flames' },
      { key: 'AUDIO', desc: 'Real-time Web Audio engine synthesizer active' }
    ];

    controls.forEach((c, idx) => {
      const cy = cardY + 60 + idx * 36;
      this.add.text(cardX + 30, cy, c.key, {
      fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#facc15'
      });
      this.add.text(cardX + 160, cy, c.desc, {
      fontFamily: '"Chakra Petch", sans-serif',
        color: '#cbd5e1'
      });
    });

    // 3. Volume Control Card
    const volCardY = cardY + cardH + 20;
    const volCardBg = this.add.graphics();
    volCardBg.fillStyle(0x0a0f1d, 0.9);
    volCardBg.fillRoundedRect(cardX, volCardY, cardW, 80, 8);
    volCardBg.lineStyle(1, 0x1e293b, 1);
    volCardBg.strokeRoundedRect(cardX, volCardY, cardW, 80, 8);

    this.add.text(cx, volCardY + 22, 'MASTER VOLUME', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    // Get saved volume (default 50%)
    const savedVolume = save.getVolume !== undefined ? await save.getVolume() : 50;
    this.currentVolume = Math.max(0, Math.min(100, savedVolume));

    // Volume bar background
    const volBarX = cardX + 60;
    const volBarY = volCardY + 45;
    const volBarW = cardW - 120;
    const volBarH = 16;

    const volBarBg = this.add.graphics();
    volBarBg.fillStyle(0x1e293b, 1);
    volBarBg.fillRoundedRect(volBarX, volBarY, volBarW, volBarH, 4);
    this.updateVolumeBar(volBarBg, volBarX, volBarY, volBarW, volBarH);

    // Volume text
    this.volText = this.add.text(cx, volCardY + 68, `${this.currentVolume}%`, {
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#94a3b8'
    }).setOrigin(0.5);

    // Make the volume bar interactive
    const volSlider = this.add.rectangle(volBarX, volBarY, volBarW, volBarH, 0x000000, 0)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });

    volSlider.on('pointerdown', (pointer) => {
      this.updateVolumeFromPointer(pointer.x, volBarBg, volBarX, volBarY, volBarW, volBarH);
    });
    volSlider.on('pointermove', (pointer) => {
      if (pointer.isDown) {
        this.updateVolumeFromPointer(pointer.x, volBarBg, volBarX, volBarY, volBarW, volBarH);
      }
    });

    // Mute button
    const muteBtn = this.add.text(cardX + 25, volCardY + 37, '🔇', {
      fontSize: '18px'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    muteBtn.on('pointerdown', () => {
      this.currentVolume = this.currentVolume > 0 ? 0 : 50;
      this.applyVolume();
      this.updateVolumeBar(volBarBg, volBarX, volBarY, volBarW, volBarH);
      muteBtn.setText(this.currentVolume === 0 ? '🔇' : '🔊');
    });

    // Full volume button
    const fullBtn = this.add.text(cardX + cardW - 25, volCardY + 37, '🔊', {
      fontSize: '18px'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    fullBtn.on('pointerdown', () => {
      this.currentVolume = 100;
      this.applyVolume();
      this.updateVolumeBar(volBarBg, volBarX, volBarY, volBarW, volBarH);
    });

    // === DIFFICULTY SELECTION ===
    const diffCardY = volCardY + 100;
    const diffCardBg = this.add.graphics();
    diffCardBg.fillStyle(0x0a0f1d, 0.9);
    diffCardBg.fillRoundedRect(cardX, diffCardY, cardW, 80, 8);
    diffCardBg.lineStyle(1, 0x1e293b, 1);
    diffCardBg.strokeRoundedRect(cardX, diffCardY, cardW, 80, 8);
    
    this.add.text(cx, diffCardY + 22, 'DIFFICULTY', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);
    
    const difficulties = [
      { key: 'easy', label: '🟢 Easy', color: '#22c55e' },
      { key: 'normal', label: '🔵 Normal', color: '#38bdf8' },
      { key: 'hard', label: '🟠 Hard', color: '#f59e0b' },
      { key: 'expert', label: '🔴 Expert', color: '#ef4444' },
    ];
    
    const currentDifficulty = save.getDifficulty ? await save.getDifficulty() : 'normal';
    
    difficulties.forEach((diff, idx) => {
      const dx = cardX + 30 + idx * 110;
      const dy = diffCardY + 50;
      const isSelected = diff.key === currentDifficulty;
      
      const diffBg = this.add.graphics();
      diffBg.fillStyle(isSelected ? 0x0284c7 : 0x0f172a, 0.9);
      diffBg.fillRoundedRect(dx, dy, 100, 24, 4);
      diffBg.lineStyle(1, isSelected ? 0x38bdf8 : 0x334155, 1);
      diffBg.strokeRoundedRect(dx, dy, 100, 24, 4);
      
      const diffText = this.add.text(dx + 50, dy + 12, diff.label, {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: isSelected ? '#ffffff' : '#94a3b8'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      
      diffText.on('pointerdown', async () => {
        await save.setDifficulty(diff.key);
        this.scene.restart();
      });
    });
    
    // === WEATHER SELECTION ===
    const weatherCardY = diffCardY + 100;
    const weatherCardBg = this.add.graphics();
    weatherCardBg.fillStyle(0x0a0f1d, 0.9);
    weatherCardBg.fillRoundedRect(cardX, weatherCardY, cardW, 80, 8);
    weatherCardBg.lineStyle(1, 0x1e293b, 1);
    weatherCardBg.strokeRoundedRect(cardX, weatherCardY, cardW, 80, 8);
    
    this.add.text(cx, weatherCardY + 22, 'WEATHER', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);
    
    const weathers = [
      { key: 'clear', label: '☀️ Clear', desc: 'Normal grip' },
      { key: 'rain', label: '🌧️ Rain', desc: '-15% grip' },
      { key: 'fog', label: '🌫️ Fog', desc: '-5% grip' },
      { key: 'night', label: '🌙 Night', desc: 'Low visibility' },
    ];
    
    const currentWeather = save.getWeather ? await save.getWeather() : 'clear';
    
    weathers.forEach((weather, idx) => {
      const wx = cardX + 30 + idx * 110;
      const wy = weatherCardY + 50;
      const isSelected = weather.key === currentWeather;
      
      const weatherBg = this.add.graphics();
      weatherBg.fillStyle(isSelected ? 0x0284c7 : 0x0f172a, 0.9);
      weatherBg.fillRoundedRect(wx, wy, 100, 24, 4);
      weatherBg.lineStyle(1, isSelected ? 0x38bdf8 : 0x334155, 1);
      weatherBg.strokeRoundedRect(wx, wy, 100, 24, 4);
      
      const weatherText = this.add.text(wx + 50, wy + 12, weather.label, {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: isSelected ? '#ffffff' : '#94a3b8'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      
      weatherText.on('pointerdown', async () => {
        await save.setWeather(weather.key);
        this.scene.restart();
      });
    });
    
    // Apply initial volume
    this.applyVolume();

    // === LANGUAGE SELECTION ===
    const langCardY = weatherCardY + 100;
    const langCardBg = this.add.graphics();
    langCardBg.fillStyle(0x0a0f1d, 0.9);
    langCardBg.fillRoundedRect(cardX, langCardY, cardW, 80, 8);
    langCardBg.lineStyle(1, 0x1e293b, 1);
    langCardBg.strokeRoundedRect(cardX, langCardY, cardW, 80, 8);

    this.add.text(cx, langCardY + 22, 'LANGUAGE', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);

    const languages = getAvailableLanguages();
    const currentLang = getLanguage();

    languages.forEach((lang, idx) => {
      const lx = cardX + 30 + idx * 110;
      const ly = langCardY + 50;
      const isSelected = lang === currentLang;

      const langBg = this.add.graphics();
      langBg.fillStyle(isSelected ? 0x0284c7 : 0x0f172a, 0.9);
      langBg.fillRoundedRect(lx, ly, 100, 24, 4);
      langBg.lineStyle(1, isSelected ? 0x38bdf8 : 0x334155, 1);
      langBg.strokeRoundedRect(lx, ly, 100, 24, 4);

      const langText = this.add.text(lx + 50, ly + 12, getLanguageName(lang), {
        fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: isSelected ? '#ffffff' : '#94a3b8'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      langText.on('pointerdown', async () => {
        await setLanguage(lang);
        await save.setLanguage(lang);
        this.scene.restart();
      });
    });

    // === SAVE DATA MANAGEMENT ===
    const saveCardY = langCardY + 100;
    const saveCardBg = this.add.graphics();
    saveCardBg.fillStyle(0x0a0f1d, 0.9);
    saveCardBg.fillRoundedRect(cardX, saveCardY, cardW, 100, 8);
    saveCardBg.lineStyle(1, 0x1e293b, 1);
    saveCardBg.strokeRoundedRect(cardX, saveCardY, cardW, 100, 8);

    this.add.text(cx, saveCardY + 22, 'SAVE DATA', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);

    // Export button
    const exportBtn = this.add.text(cx - 60, saveCardY + 55, '📤 EXPORT SAVE', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#047857', padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    exportBtn.on('pointerover', () => exportBtn.setBackgroundColor('#10b981'));
    exportBtn.on('pointerout', () => exportBtn.setBackgroundColor('#047857'));
    exportBtn.on('pointerdown', async () => {
      const json = await save.exportSave(save.getCurrentSlot());
      if (json) {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `drag-racing-save-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    });

    // Import button
    const importBtn = this.add.text(cx + 60, saveCardY + 55, '📥 IMPORT SAVE', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#0284c7', padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    importBtn.on('pointerover', () => importBtn.setBackgroundColor('#38bdf8'));
    importBtn.on('pointerout', () => importBtn.setBackgroundColor('#0284c7'));
    importBtn.on('pointerdown', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const warnings = await save.importSaveToSlot(save.getCurrentSlot(), e.target.result);
            this.scene.restart();
          } catch (err) {
            console.error('Import failed:', err);
          }
        };
        reader.readAsText(file);
      };
      input.click();
    });

    // Save slots button
    const slotsBtn = this.add.text(cx, saveCardY + 82, '💾 CHANGE SAVE SLOT', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#94a3b8',
      padding: { x: 16, y: 4 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    slotsBtn.on('pointerover', () => slotsBtn.setColor('#38bdf8'));
    slotsBtn.on('pointerout', () => slotsBtn.setColor('#94a3b8'));
    slotsBtn.on('pointerdown', () => {
      this.scene.start('SaveSelectScene');
    });
    
    // === AUDIO MIXER ===
    const mixerCardY = saveCardY + 130;
    const mixerCardBg = this.add.graphics();
    mixerCardBg.fillStyle(0x0a0f1d, 0.9);
    mixerCardBg.fillRoundedRect(cardX, mixerCardY, cardW, 120, 8);
    mixerCardBg.lineStyle(1, 0x1e293b, 1);
    mixerCardBg.strokeRoundedRect(cardX, mixerCardY, cardW, 120, 8);
    
    this.add.text(cx, mixerCardY + 22, 'AUDIO MIXER', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);
    
    // SFX Volume slider
    const sfxVol = await save.getSfxVolume();
    this.createVolumeSlider(cardX, mixerCardY + 45, cardW, 'SFX VOLUME', sfxVol, async (val) => {
      await save.setSfxVolume(val);
    });
    
    // UI Volume slider
    const uiVol = await save.getUiVolume();
    this.createVolumeSlider(cardX, mixerCardY + 80, cardW, 'UI VOLUME', uiVol, async (val) => {
      await save.setUiVolume(val);
    });
    
    // === ACCESSIBILITY SETTINGS ===
    const accCardY = mixerCardY + 150;
    const accCardBg = this.add.graphics();
    accCardBg.fillStyle(0x0a0f1d, 0.9);
    accCardBg.fillRoundedRect(cardX, accCardY, cardW, 140, 8);
    accCardBg.lineStyle(1, 0x1e293b, 1);
    accCardBg.strokeRoundedRect(cardX, accCardY, cardW, 140, 8);
    
    this.add.text(cx, accCardY + 22, 'ACCESSIBILITY', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);
    
    // Colorblind mode toggle
    const colorblind = await save.getColorblindMode();
    this.createToggle(cardX + 30, accCardY + 50, '👁️ COLORBLIND MODE', colorblind, async (val) => {
      await save.setColorblindMode(val);
    });
    
    // Reduced motion toggle
    const reducedMotion = await save.getReducedMotion();
    this.createToggle(cardX + 30, accCardY + 80, '🎬 REDUCED MOTION', reducedMotion, async (val) => {
      await save.setReducedMotion(val);
    });
    
    // Text scaling slider
    const textScale = await save.getTextScale();
    this.createTextScaleSlider(cardX, accCardY + 110, cardW, textScale, async (val) => {
      await save.setTextScale(val);
    });
    
    // === TRACK SELECTION ===
    const trackCardY = accCardY + 170;
    const trackCardBg = this.add.graphics();
    trackCardBg.fillStyle(0x0a0f1d, 0.9);
    trackCardBg.fillRoundedRect(cardX, trackCardY, cardW, 100, 8);
    trackCardBg.lineStyle(1, 0x1e293b, 1);
    trackCardBg.strokeRoundedRect(cardX, trackCardY, cardW, 100, 8);
    
    this.add.text(cx, trackCardY + 22, 'TRACK ENVIRONMENT', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);
    
    const tracks = [
      { key: 'city', label: '🏙️ City Strip', desc: 'Urban skyline' },
      { key: 'desert', label: '🏜️ Desert', desc: 'Cactus & dunes' },
      { key: 'mountain', label: '⛰️ Mountain', desc: 'Pine forest' },
      { key: 'coastal', label: '🌊 Coastal', desc: 'Ocean view' },
    ];
    
    const currentTrack = await save.getTrack();
    
    tracks.forEach((track, idx) => {
      const tx = cardX + 30 + idx * 110;
      const ty = trackCardY + 50;
      const isSelected = track.key === currentTrack;
      
      const trackBg = this.add.graphics();
      trackBg.fillStyle(isSelected ? 0x0284c7 : 0x0f172a, 0.9);
      trackBg.fillRoundedRect(tx, ty, 100, 24, 4);
      trackBg.lineStyle(1, isSelected ? 0x38bdf8 : 0x334155, 1);
      trackBg.strokeRoundedRect(tx, ty, 100, 24, 4);
      
      const trackText = this.add.text(tx + 50, ty + 12, track.label, {
        fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: isSelected ? '#ffffff' : '#94a3b8'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      
      trackText.on('pointerdown', async () => {
        await save.setTrack(track.key);
        this.scene.restart();
      });
    });
    
    // === TIME OF DAY ===
    const timeCardY = trackCardY + 120;
    const timeCardBg = this.add.graphics();
    timeCardBg.fillStyle(0x0a0f1d, 0.9);
    timeCardBg.fillRoundedRect(cardX, timeCardY, cardW, 80, 8);
    timeCardBg.lineStyle(1, 0x1e293b, 1);
    timeCardBg.strokeRoundedRect(cardX, timeCardY, cardW, 80, 8);
    
    this.add.text(cx, timeCardY + 22, 'TIME OF DAY', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);
    
    const timesOfDay = [
      { key: 'day', label: '☀️ Day', color: '#facc15' },
      { key: 'sunrise', label: '🌅 Sunrise', color: '#f97316' },
      { key: 'sunset', label: '🌇 Sunset', color: '#ef4444' },
      { key: 'night', label: '🌙 Night', color: '#818cf8' },
    ];
    
    const currentTimeOfDay = await save.getTimeOfDay();
    
    timesOfDay.forEach((time, idx) => {
      const tx = cardX + 30 + idx * 110;
      const ty = timeCardY + 50;
      const isSelected = time.key === currentTimeOfDay;
      
      const timeBg = this.add.graphics();
      timeBg.fillStyle(isSelected ? 0x0284c7 : 0x0f172a, 0.9);
      timeBg.fillRoundedRect(tx, ty, 100, 24, 4);
      timeBg.lineStyle(1, isSelected ? 0x38bdf8 : 0x334155, 1);
      timeBg.strokeRoundedRect(tx, ty, 100, 24, 4);
      
      const timeText = this.add.text(tx + 50, ty + 12, time.label, {
        fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: isSelected ? '#ffffff' : '#94a3b8'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      
      timeText.on('pointerdown', async () => {
        await save.setTimeOfDay(time.key);
        this.scene.restart();
      });
    });
    
    // === GRAPHICS EFFECTS ===
    const gfxCardY = timeCardY + 100;
    const gfxCardBg = this.add.graphics();
    gfxCardBg.fillStyle(0x0a0f1d, 0.9);
    gfxCardBg.fillRoundedRect(cardX, gfxCardY, cardW, 110, 8);
    gfxCardBg.lineStyle(1, 0x1e293b, 1);
    gfxCardBg.strokeRoundedRect(cardX, gfxCardY, cardW, 110, 8);
    
    this.add.text(cx, gfxCardY + 22, 'GRAPHICS EFFECTS', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);
    
    // Bloom toggle
    const bloom = await save.getBloom();
    this.createToggle(cardX + 30, gfxCardY + 50, '✨ BLOOM / GLOW', bloom, async (val) => {
      await save.setBloom(val);
    });
    
    // Motion blur toggle
    const motionBlur = await save.getMotionBlur();
    this.createToggle(cardX + 30, gfxCardY + 75, '💨 MOTION BLUR', motionBlur, async (val) => {
      await save.setMotionBlur(val);
    });
    
    // Chromatic aberration toggle
    const chromatic = await save.getChromaticAberration();
    this.createToggle(cardX + 30, gfxCardY + 100, '🌈 CHROMATIC ABERRATION', chromatic, async (val) => {
      await save.setChromaticAberration(val);
    });

    // === PERFORMANCE CARD ===
    const perfCardY = gfxCardY + 120;
    const perfCardBg = this.add.graphics();
    perfCardBg.fillStyle(0x0a0f1d, 0.9);
    perfCardBg.fillRoundedRect(cardX, perfCardY, cardW, 100, 8);
    perfCardBg.lineStyle(1, 0x1e293b, 1);
    perfCardBg.strokeRoundedRect(cardX, perfCardY, cardW, 100, 8);

    this.add.text(cx, perfCardY + 15, 'PERFORMANCE', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
    }).setOrigin(0.5);

    // FPS counter toggle
    const fpsEnabled = await save.getFpsCounter();
    this.createToggle(cardX + 30, perfCardY + 45, '📊 FPS COUNTER', fpsEnabled, async (val) => {
      await save.setFpsCounter(val);
    });

    this.add.text(cardX + 30, perfCardY + 75, 'Shows real-time FPS during races', {
      fontFamily: '"Chakra Petch", sans-serif', fontSize: '10px', color: '#475569'
    });

    // Enable vertical scrolling so all settings cards are reachable on any screen height
    const contentHeight = perfCardY + 140;
    const maxScrollY = Math.max(0, contentHeight - height);
    if (maxScrollY > 0) {
      this.cameras.main.setBounds(0, 0, width, contentHeight);
      this.input.on('wheel', (_pointer, _gameObjects, _dx, dy) => {
        this.cameras.main.scrollY = Phaser.Math.Clamp(this.cameras.main.scrollY + dy * 0.6, 0, maxScrollY);
      });
    }
  }

  createVolumeSlider(cardX, y, cardW, label, initialVolume, onChange) {
    const labelTxt = this.add.text(cardX + 30, y, label, {
      fontFamily: '"Chakra Petch", sans-serif', fontSize: '11px', color: '#94a3b8'
    });

    const volBarX = cardX + 180;
    const volBarW = cardW - 240;
    const volBarH = 12;
    const volBarY = y - 6;

    const volBarBg = this.add.graphics();
    volBarBg.fillStyle(0x1e293b, 1);
    volBarBg.fillRoundedRect(volBarX, volBarY, volBarW, volBarH, 3);

    const fillVol = this.add.graphics();
    const fillW = (initialVolume / 100) * volBarW;
    fillVol.fillStyle(0x38bdf8, 1);
    fillVol.fillRoundedRect(volBarX, volBarY, Math.max(3, fillW), volBarH, 3);

    const volTxt = this.add.text(cardX + cardW - 30, y, `${initialVolume}%`, {
      fontFamily: '"Chakra Petch", sans-serif', fontSize: '10px', color: '#64748b'
    }).setOrigin(1, 0.5);

    let currentVol = initialVolume;
    const slider = this.add.rectangle(volBarX, volBarY, volBarW, volBarH, 0x000000, 0)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });

    slider.on('pointerdown', (pointer) => {
      currentVol = this.updateVolumeFromPointerX(pointer.x, volBarX, volBarW);
      fillVol.clear();
      fillVol.fillStyle(0x38bdf8, 1);
      fillVol.fillRoundedRect(volBarX, volBarY, Math.max(3, (currentVol / 100) * volBarW), volBarH, 3);
      volTxt.setText(`${currentVol}%`);
      onChange(currentVol);
    });
    slider.on('pointermove', (pointer) => {
      if (pointer.isDown) {
        currentVol = this.updateVolumeFromPointerX(pointer.x, volBarX, volBarW);
        fillVol.clear();
        fillVol.fillStyle(0x38bdf8, 1);
        fillVol.fillRoundedRect(volBarX, volBarY, Math.max(3, (currentVol / 100) * volBarW), volBarH, 3);
        volTxt.setText(`${currentVol}%`);
        onChange(currentVol);
      }
    });
  }

  createToggle(x, y, label, initialState, onChange) {
    const labelTxt = this.add.text(x, y, label, {
      fontFamily: '"Chakra Petch", sans-serif', fontSize: '11px', color: '#94a3b8'
    });

    let state = initialState;
    const toggleBg = this.add.graphics();
    const toggleW = 40, toggleH = 20;
    const tx = x + 260, ty = y - 10;

    const drawToggle = () => {
      toggleBg.clear();
      toggleBg.fillStyle(state ? 0x22c55e : 0x334155, 1);
      toggleBg.fillRoundedRect(tx, ty, toggleW, toggleH, 10);
      toggleBg.fillStyle(0xffffff, 1);
      toggleBg.fillCircle(state ? tx + toggleW - 12 : tx + 12, ty + toggleH / 2, 7);
    };
    drawToggle();

    const toggle = this.add.rectangle(tx + toggleW / 2, ty + toggleH / 2, toggleW, toggleH, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    toggle.on('pointerdown', async () => {
      state = !state;
      drawToggle();
      await onChange(state);
    });
  }

  createTextScaleSlider(cardX, y, cardW, initialScale, onChange) {
    const labelTxt = this.add.text(cardX + 30, y, 'TEXT SCALE', {
      fontFamily: '"Chakra Petch", sans-serif', fontSize: '11px', color: '#94a3b8'
    });

    const scaleBarX = cardX + 180;
    const scaleBarW = cardW - 240;
    const scaleBarH = 12;
    const scaleBarY = y - 6;

    const scaleBarBg = this.add.graphics();
    scaleBarBg.fillStyle(0x1e293b, 1);
    scaleBarBg.fillRoundedRect(scaleBarX, scaleBarY, scaleBarW, scaleBarH, 3);

    let currentScale = initialScale;
    const fillScale = this.add.graphics();
    const fillW = ((currentScale - 0.5) / 1.5) * scaleBarW;
    fillScale.fillStyle(0xa855f7, 1);
    fillScale.fillRoundedRect(scaleBarX, scaleBarY, Math.max(3, fillW), scaleBarH, 3);

    const scaleTxt = this.add.text(cardX + cardW - 30, y, `${Math.round(currentScale * 100)}%`, {
      fontFamily: '"Chakra Petch", sans-serif', fontSize: '10px', color: '#64748b'
    }).setOrigin(1, 0.5);

    const slider = this.add.rectangle(scaleBarX, scaleBarY, scaleBarW, scaleBarH, 0x000000, 0)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    
    slider.on('pointerdown', (pointer) => {
      currentScale = this.updateScaleFromPointerX(pointer.x, scaleBarX, scaleBarW);
      fillScale.clear();
      fillScale.fillStyle(0xa855f7, 1);
      fillScale.fillRoundedRect(scaleBarX, scaleBarY, Math.max(3, ((currentScale - 0.5) / 1.5) * scaleBarW), scaleBarH, 3);
      scaleTxt.setText(`${Math.round(currentScale * 100)}%`);
      onChange(currentScale);
    });
    slider.on('pointermove', (pointer) => {
      if (pointer.isDown) {
        currentScale = this.updateScaleFromPointerX(pointer.x, scaleBarX, scaleBarW);
        fillScale.clear();
        fillScale.fillStyle(0xa855f7, 1);
        fillScale.fillRoundedRect(scaleBarX, scaleBarY, Math.max(3, ((currentScale - 0.5) / 1.5) * scaleBarW), scaleBarH, 3);
        scaleTxt.setText(`${Math.round(currentScale * 100)}%`);
        onChange(currentScale);
      }
    });
  }
  
  updateVolumeFromPointerX(pointerX, barX, barW) {
    const ratio = Phaser.Math.Clamp((pointerX - barX) / barW, 0, 1);
    return Math.round(ratio * 100);
  }
  
  updateScaleFromPointerX(pointerX, barX, barW) {
    const ratio = Phaser.Math.Clamp((pointerX - barX) / barW, 0, 1);
    return Math.round((0.5 + ratio * 1.5) * 10) / 10;
  }

  updateVolumeFromPointer(pointerX, volBarBg, volBarX, volBarY, volBarW, volBarH) {
    const ratio = Phaser.Math.Clamp((pointerX - volBarX) / volBarW, 0, 1);
    this.currentVolume = Math.round(ratio * 100);
    this.applyVolume();
    this.updateVolumeBar(volBarBg, volBarX, volBarY, volBarW, volBarH);
    this.volText.setText(`${this.currentVolume}%`);
  }

  updateVolumeBar(volBarBg, volBarX, volBarY, volBarW, volBarH) {
    volBarBg.clear();
    volBarBg.fillStyle(0x1e293b, 1);
    volBarBg.fillRoundedRect(volBarX, volBarY, volBarW, volBarH, 4);
    if (this.currentVolume > 0) {
      const fillW = (this.currentVolume / 100) * volBarW;
      const color = this.currentVolume > 70 ? 0x22c55e : (this.currentVolume > 30 ? 0x38bdf8 : 0xf59e0b);
      volBarBg.fillStyle(color, 1);
      volBarBg.fillRoundedRect(volBarX, volBarY, Math.max(4, fillW), volBarH, 4);
    }
  }

  async applyVolume() {
    // Save volume preference
    if (save.setVolume !== undefined) {
      await save.setVolume(this.currentVolume);
    }
    // Apply to Phaser sound system
    this.sound.setVolume(this.currentVolume / 100);
  }
}