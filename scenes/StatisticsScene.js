// StatisticsScene - Race history, performance charts, and personal bests
// Uses custom Phaser graphics for charts (no external chart library)

import ReplaySystem from '../replaySystem.js';
import * as save from '../save.js';
import { getTodayChallenge, isChallengeCompleted, getChallengeStreak, getStreakDisplay } from '../dailyChallenges.js';
import SFX from '../sfx.js';

export default class StatisticsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'StatisticsScene' });
  }

  async create() {
    // Initialize SFX
    this.sfx = new SFX();
    this.sfx.init();
    const savedVol = await save.getVolume();
    this.sfx.setVolume(savedVol / 100);
    const savedUiVol = await save.getUiVolume();
    this.sfx.setUiVolume(savedUiVol / 100);

    const { width, height } = this.cameras.main;
    const cx = width / 2;

    // Background
    const bg = this.add.graphics().setScrollFactor(0);
    bg.fillGradientStyle(0x060913, 0x060913, 0x111827, 0x1e1b4b, 1);
    bg.fillRect(0, 0, width, height);
    this.add.rectangle(0, 0, width, height, 0x000000, 0.5).setOrigin(0, 0).setScrollFactor(0);

    // Title
    this.add.text(cx, 36, 'STATISTICS', {
      fontSize: '30px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#facc15'
    }).setOrigin(0.5);

    // Initialize replay system
    this.replaySystem = new ReplaySystem();

    // Load data
    const [stats, replays, streak] = await Promise.all([
      this.replaySystem.getStats(),
      this.replaySystem.getReplays(),
      getChallengeStreak(),
    ]);

    // Overall stats card
    let yPos = 76;
    this.createStatsCard(cx, yPos, Math.min(760, width - 60), stats);
    yPos += 170;

    // Win/Loss pie chart
    this.createPieChart(cx, yPos, stats);
    yPos += 136;

    // Best times bar chart over time
    if (replays.length > 0) {
      this.createBestTimesChart(cx, yPos, replays.slice(0, 10));
      yPos += 136;
    }

    // Daily challenge card
    const challenge = getTodayChallenge();
    const challengeCompleted = await isChallengeCompleted();
    this.createChallengeCard(cx, yPos, Math.min(760, width - 60), challenge, challengeCompleted, streak);
    yPos += 118;

    // Per-mode stats
    this.add.text(cx, yPos, 'PER-MODE STATS', {
      fontSize: '15px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);
    yPos += 24;

    const modeNames = {
      quartermile: '1/4 Mile',
      eighthmile: '1/8 Mile',
      halfmile: '1/2 Mile',
      topspeed: 'Top Speed',
      zero100: '0-100 km/h',
      zero200: '0-200 km/h',
      roll: 'Roll Race',
      mile: '1 Mile',
      zero60: '0-60 mph',
    };

    const modeStats = stats.modeStats || {};
    const modeKeys = Object.keys(modeStats);
    if (modeKeys.length > 0) {
      this.createModeStatsTable(cx, yPos, Math.min(760, width - 60), modeStats, modeNames);
      yPos += 140;
    } else {
      this.add.text(cx, yPos + 24, 'No race data yet. Complete some races to see stats!', {
        fontSize: '14px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#64748b'
      }).setOrigin(0.5);
      yPos += 56;
    }

    // Recent races list
    this.add.text(cx, yPos, 'RECENT RACES', {
      fontSize: '15px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);
    yPos += 24;

    if (replays.length > 0) {
      this.createRecentRacesList(cx, yPos, Math.min(760, width - 60), replays.slice(0, 10), modeNames);
      yPos += 240;
    } else {
      this.add.text(cx, yPos + 24, 'No races recorded yet.', {
        fontSize: '14px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#64748b'
      }).setOrigin(0.5);
      yPos += 60;
    }

    // Enable vertical scrolling if content exceeds viewport
    const maxScrollY = Math.max(0, yPos + 80 - height);
    if (maxScrollY > 0) {
      this.cameras.main.setBounds(0, 0, width, yPos + 80);
      this.input.on('wheel', (_pointer, _gameObjects, _dx, dy) => {
        this.cameras.main.scrollY = Phaser.Math.Clamp(this.cameras.main.scrollY + dy * 0.5, 0, maxScrollY);
      });
    }

    // Pinned footer bar
    const footerBg = this.add.rectangle(0, height - 74, width, 74, 0x060913, 0.92).setOrigin(0, 0).setScrollFactor(0).setDepth(50);
    footerBg.setStrokeStyle(1, 0x1e293b);

    // Export CSV button
    const exportBtn = this.createButton(cx - 100, height - 38, 'EXPORT CSV', '#22c55e', '#0f172a', () => {
      if (this.sfx) this.sfx.click();
      this.exportCSV(replays, stats);
    });
    if (exportBtn?.setScrollFactor) exportBtn.setScrollFactor(0).setDepth(51);

    // Back button
    const backBtn = this.createButton(cx + 100, height - 38, '< BACK TO MENU', '#38bdf8', '#0f172a', () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('MenuScene');
    });
    if (backBtn?.setScrollFactor) backBtn.setScrollFactor(0).setDepth(51);
  }

  // Create a pie chart showing win/loss ratio
  createPieChart(x, y, stats) {
    const totalRaces = stats.totalRaces || 0;
    const totalWins = stats.totalWins || 0;
    const totalLosses = totalRaces - totalWins;

    const card = this.add.graphics();
    card.fillStyle(0x0a0f1d, 0.9);
    card.fillRoundedRect(x - 200, y, 400, 120, 8);
    card.lineStyle(1, 0x1e293b, 1);
    card.strokeRoundedRect(x - 200, y, 400, 120, 8);

    this.add.text(x, y + 15, 'WIN / LOSS RATIO', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#94a3b8'
    }).setOrigin(0.5);

    if (totalRaces === 0) {
      this.add.text(x, y + 50, 'No races yet', {
        fontSize: '14px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#64748b'
      }).setOrigin(0.5);
      return;
    }

    // Draw pie chart using valid Phaser Graphics slice + fillPath API
    const pieX = x - 80;
    const pieY = y + 65;
    const radius = 35;
    const pie = this.add.graphics();

    const winAngle = (totalWins / totalRaces) * Math.PI * 2;

    // Loss base circle (red)
    if (totalLosses > 0) {
      pie.fillStyle(0xef4444, 1);
      pie.fillCircle(pieX, pieY, radius);
    }

    // Win slice (green)
    if (totalWins > 0) {
      pie.fillStyle(0x22c55e, 1);
      if (totalLosses === 0) {
        pie.fillCircle(pieX, pieY, radius);
      } else {
        pie.beginPath();
        pie.slice(pieX, pieY, radius, -Math.PI / 2, -Math.PI / 2 + winAngle, false);
        pie.fillPath();
      }
    }

    // Center hole (donut style)
    pie.fillStyle(0x0a0f1d, 1);
    pie.fillCircle(pieX, pieY, radius * 0.5);

    // Center text
    const winPercent = Math.round((totalWins / totalRaces) * 100);
    this.add.text(pieX, pieY, `${winPercent}%`, {
      fontSize: '14px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);

    // Legend
    const legendX = x + 30;
    this.add.text(legendX, y + 45, `🏆 Wins: ${totalWins}`, {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#22c55e'
    });
    this.add.text(legendX, y + 65, `💀 Losses: ${totalLosses}`, {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#ef4444'
    });
    this.add.text(legendX, y + 85, `🏁 Total: ${totalRaces}`, {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#94a3b8'
    });
  }

  // Create a bar chart showing best times over recent races
  createBestTimesChart(x, y, replays) {
    const card = this.add.graphics();
    card.fillStyle(0x0a0f1d, 0.9);
    card.fillRoundedRect(x - 200, y, 400, 120, 8);
    card.lineStyle(1, 0x1e293b, 1);
    card.strokeRoundedRect(x - 200, y, 400, 120, 8);

    this.add.text(x, y + 15, 'RECENT RACE TIMES', {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#94a3b8'
    }).setOrigin(0.5);

    if (replays.length === 0) return;

    const chartX = x - 170;
    const chartY = y + 30;
    const chartW = 340;
    const chartH = 70;
    const barCount = Math.min(replays.length, 10);
    const barGap = 4;
    const barW = (chartW - (barCount + 1) * barGap) / barCount;

    // Find max time for scaling
    const times = replays.slice(0, barCount).map(r => r.totalTime);
    const maxTime = Math.max(...times) * 1.1;
    const minTime = Math.min(...times) * 0.9;

    // Background grid
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1e293b, 0.5);
    for (let i = 0; i <= 4; i++) {
      const gy = chartY + (chartH / 4) * i;
      grid.lineBetween(chartX, gy, chartX + chartW, gy);
      const timeLabel = (maxTime - (maxTime - minTime) * (i / 4)).toFixed(1) + 's';
      this.add.text(chartX - 5, gy, timeLabel, {
        fontSize: '9px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#475569'
      }).setOrigin(1, 0.5);
    }

    // Draw bars
    const bars = this.add.graphics();
    for (let i = 0; i < barCount; i++) {
      const replay = replays[i];
      const barH = ((maxTime - replay.totalTime) / (maxTime - minTime)) * chartH;
      const bx = chartX + barGap + i * (barW + barGap);
      const by = chartY + chartH - barH;

      // Bar color: green for wins, red for losses
      const color = replay.won ? 0x22c55e : 0xef4444;
      bars.fillStyle(color, 0.8);
      bars.fillRect(bx, by, barW, barH);

      // Time label on top
      this.add.text(bx + barW / 2, by - 5, replay.totalTime.toFixed(1), {
        fontSize: '9px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: replay.won ? '#22c55e' : '#ef4444'
      }).setOrigin(0.5, 1);
    }
  }

  // Export race data as CSV file
  exportCSV(replays, stats) {
    let csv = 'Date,Mode,Result,Time(s),Top Speed,Reaction(s),60ft(s),330ft(s),1/8mi(s),Reward\n';

    replays.forEach(r => {
      const date = new Date(r.recordedAt).toLocaleDateString();
      const mode = r.raceMode || 'unknown';
      const result = r.won ? 'Win' : 'Loss';
      const time = r.totalTime.toFixed(3);
      const speed = (r.topSpeed || 0).toFixed(1);
      const reaction = r.reactionTime !== null ? r.reactionTime.toFixed(3) : '';
      const split60 = r.split60ft ? r.split60ft.toFixed(3) : '';
      const split330 = r.split330ft ? r.split330ft.toFixed(3) : '';
      const split18 = r.split18mi ? r.split18mi.toFixed(3) : '';
      const reward = r.reward || 0;
      csv += `${date},${mode},${result},${time},${speed},${reaction},${split60},${split330},${split18},${reward}\n`;
    });

    // Download CSV
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `drag-racing-stats-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  createStatsCard(x, y, cardWidth, stats) {
    const card = this.add.graphics();
    card.fillStyle(0x0a0f1d, 0.9);
    card.fillRoundedRect(x - cardWidth / 2, y, cardWidth, 140, 8);
    card.lineStyle(1, 0x1e293b, 1);
    card.strokeRoundedRect(x - cardWidth / 2, y, cardWidth, 140, 8);

    const totalRaces = stats.totalRaces || 0;
    const totalWins = stats.totalWins || 0;
    const winRate = stats.winRate || 0;
    const bestTime = stats.bestTime;
    const bestTopSpeed = stats.bestTopSpeed;
    const bestReaction = stats.bestReaction;

    // Win/Loss bar chart
    const barX = x - cardWidth / 2 + 30;
    const barY = y + 30;
    const barW = cardWidth - 60;
    const barH = 20;

    this.add.text(barX, barY - 15, 'WIN RATE', {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#94a3b8'
    });

    // Background bar
    const barBg = this.add.graphics();
    barBg.fillStyle(0x1e293b, 1);
    barBg.fillRoundedRect(barX, barY, barW, barH, 4);

    // Win portion
    if (totalRaces > 0) {
      const winBar = this.add.graphics();
      const winWidth = (totalWins / totalRaces) * barW;
      winBar.fillStyle(0x22c55e, 1);
      winBar.fillRoundedRect(barX, barY, Math.max(4, winWidth), barH, 4);
    }

    this.add.text(barX + barW / 2, barY + barH / 2, `${Math.round(winRate)}% (${totalWins}/${totalRaces})`, {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);

    // Stats grid
    const statsY = y + 70;
    const colWidth = (cardWidth - 60) / 3;

    const statItems = [
      { label: 'BEST TIME', value: bestTime !== null ? `${bestTime.toFixed(3)}s` : 'N/A', color: '#facc15' },
      { label: 'BEST SPEED', value: bestTopSpeed ? `${bestTopSpeed.toFixed(0)}` : 'N/A', color: '#38bdf8' },
      { label: 'BEST REACTION', value: bestReaction !== null ? `${bestReaction.toFixed(3)}s` : 'N/A', color: '#22c55e' },
    ];

    statItems.forEach((item, i) => {
      const sx = barX + i * colWidth + colWidth / 2;
      this.add.text(sx, statsY, item.label, {
        fontSize: '10px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#64748b'
      }).setOrigin(0.5);
      this.add.text(sx, statsY + 20, item.value, {
        fontSize: '16px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: item.color
      }).setOrigin(0.5);
    });

    // Total rewards
    const totalReward = stats.totalRaces > 0 ? '🏁' : '';
    this.add.text(x, y + 120, `${totalRaces} Races Completed`, {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#94a3b8'
    }).setOrigin(0.5);
  }

  createChallengeCard(x, y, cardWidth, challenge, completed, streak) {
    const card = this.add.graphics();
    const cardColor = completed ? 0x052e16 : 0x0a0f1d;
    const borderColor = completed ? 0x22c55e : 0x1e293b;
    card.fillStyle(cardColor, 0.9);
    card.fillRoundedRect(x - cardWidth / 2, y, cardWidth, 90, 8);
    card.lineStyle(1, borderColor, 1);
    card.strokeRoundedRect(x - cardWidth / 2, y, cardWidth, 90, 8);

    // Challenge icon and name
    this.add.text(x - cardWidth / 2 + 20, y + 20, `${challenge.icon} ${challenge.name}`, {
      fontSize: '14px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: completed ? '#22c55e' : '#facc15'
    });

    // Description
    this.add.text(x - cardWidth / 2 + 20, y + 42, challenge.description, {
      fontSize: '12px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#94a3b8'
    });

    // Reward info
    this.add.text(x - cardWidth / 2 + 20, y + 62, `Reward: $${challenge.reward} | Rep: +${challenge.repReward}`, {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      color: '#38bdf8'
    });

    // Status
    const statusText = completed ? '✅ COMPLETED' : '⏳ IN PROGRESS';
    const statusColor = completed ? '#22c55e' : '#f59e0b';
    this.add.text(x + cardWidth / 2 - 20, y + 20, statusText, {
      fontSize: '11px',
      fontFamily: '"Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: statusColor
    }).setOrigin(1, 0.5);

    // Streak display
    const streakDisplay = getStreakDisplay(streak);
    if (streakDisplay) {
      this.add.text(x + cardWidth / 2 - 20, y + 42, streakDisplay, {
        fontSize: '11px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#f59e0b'
      }).setOrigin(1, 0.5);
    }
  }

  createModeStatsTable(x, y, tableWidth, modeStats, modeNames) {
    const card = this.add.graphics();
    card.fillStyle(0x0a0f1d, 0.9);
    card.fillRoundedRect(x - tableWidth / 2, y, tableWidth, 120, 8);
    card.lineStyle(1, 0x1e293b, 1);
    card.strokeRoundedRect(x - tableWidth / 2, y, tableWidth, 120, 8);

    // Header
    const headers = ['MODE', 'RACES', 'WINS', 'WIN %', 'BEST TIME'];
    const colWidths = [0.25, 0.12, 0.12, 0.15, 0.25];
    let colX = x - tableWidth / 2 + 15;

    headers.forEach((header, i) => {
      this.add.text(colX, y + 12, header, {
        fontSize: '10px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: '#64748b'
      });
      colX += tableWidth * colWidths[i];
    });

    // Data rows
    const modeKeys = Object.keys(modeStats);
    let rowY = y + 30;

    modeKeys.slice(0, 5).forEach((modeKey) => {
      const ms = modeStats[modeKey];
      const modeName = modeNames[modeKey] || modeKey;
      colX = x - tableWidth / 2 + 15;

      const values = [
        modeName,
        ms.races.toString(),
        ms.wins.toString(),
        `${Math.round(ms.winRate)}%`,
        ms.bestTime !== null ? `${ms.bestTime.toFixed(3)}s` : 'N/A',
      ];

      values.forEach((val, i) => {
        const color = i === 0 ? '#e2e8f0' : (i === 4 && val !== 'N/A' ? '#22c55e' : '#94a3b8');
        this.add.text(colX, rowY, val, {
          fontSize: '11px',
          fontFamily: '"Chakra Petch", sans-serif',
          color
        });
        colX += tableWidth * colWidths[i];
      });

      rowY += 18;
    });
  }

  createRecentRacesList(x, y, listWidth, replays, modeNames) {
    const card = this.add.graphics();
    const cardHeight = Math.min(replays.length * 35 + 10, 350);
    card.fillStyle(0x0a0f1d, 0.9);
    card.fillRoundedRect(x - listWidth / 2, y, listWidth, cardHeight, 8);
    card.lineStyle(1, 0x1e293b, 1);
    card.strokeRoundedRect(x - listWidth / 2, y, listWidth, cardHeight, 8);

    replays.forEach((replay, i) => {
      const rowY = y + 15 + i * 35;
      const modeName = modeNames[replay.raceMode] || replay.raceModeName || replay.raceMode || 'Unknown';

      // Result icon
      const resultIcon = replay.won ? '🏆' : '💀';
      const resultColor = replay.won ? '#22c55e' : '#ef4444';

      this.add.text(x - listWidth / 2 + 15, rowY, resultIcon, {
        fontSize: '14px'
      });

      // Mode name
      this.add.text(x - listWidth / 2 + 40, rowY, modeName, {
        fontSize: '11px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#e2e8f0'
      });

      // Time
      this.add.text(x - listWidth / 2 + 200, rowY, `${replay.totalTime.toFixed(2)}s`, {
        fontSize: '11px',
        fontFamily: '"Chakra Petch", sans-serif',
        fontStyle: 'bold',
        color: resultColor
      });

      // Car name
      this.add.text(x - listWidth / 2 + 300, rowY, replay.carName || '', {
        fontSize: '10px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#64748b'
      });

      // Date
      const date = new Date(replay.recordedAt);
      const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;
      this.add.text(x + listWidth / 2 - 15, rowY, dateStr, {
        fontSize: '10px',
        fontFamily: '"Chakra Petch", sans-serif',
        color: '#475569'
      }).setOrigin(1, 0.5);
    });
  }

  createButton(x, y, text, textColor, bgColor, onClick) {
    const w = 200;
    const h = 36;

    const bg = this.add.graphics();
    bg.fillStyle(bgColor === '#0284c7' ? 0x0284c7 : 0x0f172a, 0.92);
    bg.fillRoundedRect(x - w / 2, y, w, h, 8);
    bg.lineStyle(1, bgColor === '#0284c7' ? 0x38bdf8 : 0x334155, 1);
    bg.strokeRoundedRect(x - w / 2, y, w, h, 8);

    const btn = this.add.text(x, y + h / 2, text, {
      fontSize: '14px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      fontStyle: 'bold',
      color: textColor
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      onClick();
    });
    btn.on('pointerover', () => {
      btn.setAlpha(0.85);
      bg.setAlpha(0.85);
    });
    btn.on('pointerout', () => {
      btn.setAlpha(1);
      bg.setAlpha(1);
    });

    return btn;
  }
}
