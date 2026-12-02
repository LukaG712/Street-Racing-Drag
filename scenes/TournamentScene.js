// TournamentScene.js
// Responsive 3-Round Bracket Tournament (Quarterfinals -> Semifinals -> Finals)
// Charges entry fee ONLY on Round 1, awards per-round cash & REP prizes, and distinguishes Champion vs Eliminated!

import * as save from '../save.js';
import SFX from '../sfx.js';

const ROUNDS = [
  { name: 'Quarterfinals', opponent: 'Street Racer',  reward: 2500,  repReward: 35,  mode: 'eighthmile',  modeLabel: '1/8 Mile' },
  { name: 'Semifinals',    opponent: 'Pro Tuner',     reward: 6500,  repReward: 85,  mode: 'quartermile', modeLabel: '1/4 Mile' },
  { name: 'Finals',        opponent: 'Strip Champion', reward: 18000, repReward: 220, mode: 'quartermile', modeLabel: '1/4 Mile' },
];

export default class TournamentScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TournamentScene' });
  }

  create() {
    this.cameras.main.fadeIn(180, 4, 7, 17);
    this.sfx = new SFX();
    this.sfx.init();
    this.sfx.setVolume(save.getVolume() / 100);
    this.sfx.setUiVolume(save.getUiVolume() / 100);

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const isMobile = width < 640;

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x160f2b, 0x0b1020, 1);
    bg.fillRect(0, 0, width, height);

    // Header
    bg.fillStyle(0x090d16, 0.96);
    bg.fillRect(0, 0, width, 54);
    bg.lineStyle(1.5, 0x3b0764, 1);
    bg.lineBetween(0, 54, width, 54);

    const backBtn = this.add.text(14, 27, '◀ MENU', {
      fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 10, y: 6 },
    }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      if (this.sfx) this.sfx.click();
      this.scene.start('MenuScene');
    });

    this.add.text(cx, 27, 'TOURNAMENT BRACKET', {
      fontSize: isMobile ? '17px' : '20px',
      fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: '#facc15',
    }).setOrigin(0.5);

    const rep = save.getReputation();
    const money = save.getMoney();
    const entryFee = 500;
    const tState = save.getTournamentState?.() || { round: 0, wins: 0, losses: 0, completed: false, champion: false, eliminated: false };

    this.add.text(width - 14, 27, `$${money.toLocaleString()}`, {
      fontSize: '13px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#22c55e',
    }).setOrigin(1, 0.5);

    // Check Rep gate only before starting a bracket
    if (tState.round === 0 && !tState.completed && rep < 50) {
      this.add.text(cx, height / 2 - 30, '🔒 NEED 50 REP TO ENTER TOURNAMENT', {
        fontSize: isMobile ? '15px' : '18px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#ef4444',
      }).setOrigin(0.5);
      this.add.text(cx, height / 2 + 6, `Current REP: ${rep} / 50 — Win 2 street races to qualify!`, {
        fontSize: '12px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8',
      }).setOrigin(0.5);
      return;
    }

    // Completed state: properly distinguish CHAMPION vs ELIMINATED!
    if (tState.completed) {
      const wonCup = Boolean(tState.champion) || (tState.wins >= 3 && !tState.eliminated);
      const cardW = Math.min(440, width - 28);
      const cardH = 220;
      const card = this.add.graphics();
      card.fillStyle(wonCup ? 0x162312 : 0x1e0d14, 0.96);
      card.fillRoundedRect(cx - cardW / 2, height / 2 - cardH / 2, cardW, cardH, 14);
      card.lineStyle(2, wonCup ? 0xfacc15 : 0xef4444, 1);
      card.strokeRoundedRect(cx - cardW / 2, height / 2 - cardH / 2, cardW, cardH, 14);

      this.add.text(cx, height / 2 - 64, wonCup ? '🏆 TOURNAMENT CHAMPION!' : '💀 ELIMINATED FROM BRACKET', {
        fontSize: isMobile ? '20px' : '24px',
        fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: wonCup ? '#facc15' : '#ef4444',
      }).setOrigin(0.5);

      this.add.text(cx, height / 2 - 22, `Bracket Record: ${tState.wins || 0} Wins  •  ${tState.losses || 0} Losses`, {
        fontSize: '13px', fontFamily: '"JetBrains Mono", monospace', color: '#e2e8f0',
      }).setOrigin(0.5);

      this.add.text(cx, height / 2 + 8, wonCup
        ? 'You swept all 3 rounds + claimed the $10,000 Trophy Bonus!'
        : 'Upgrade your parts at the Shop and enter a fresh bracket!', {
        fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8',
        align: 'center', wordWrap: { width: cardW - 36 },
      }).setOrigin(0.5);

      const resetBtn = this.add.text(cx, height / 2 + 64, 'START NEW TOURNAMENT', {
        fontSize: '14px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: '#040711', backgroundColor: '#facc15', padding: { x: 20, y: 10 },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      resetBtn.on('pointerdown', () => {
        if (this.sfx) this.sfx.click();
        save.setTournamentState({ round: 0, wins: 0, losses: 0, completed: false, champion: false, eliminated: false });
        this.scene.restart();
      });
      return;
    }

    const currentRound = Math.min(ROUNDS.length - 1, Number(tState.round) || 0);
    const roundInfo = ROUNDS[currentRound];
    const needsFee = currentRound === 0;
    const canAfford = !needsFee || money >= entryFee;

    // Subtitle
    this.add.text(cx, 78, `ROUND ${currentRound + 1} OF ${ROUNDS.length}  •  3-ROUND ELIMINATION`, {
      fontSize: '12px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: '#c084fc',
    }).setOrigin(0.5);

    // Responsive vertical bracket cards (fits mobile & desktop cleanly with zero clipping!)
    const cardW = Math.min(540, width - 28);
    const cardH = 74;
    const gap = 14;
    const startY = 104;

    ROUNDS.forEach((round, idx) => {
      const y = startY + idx * (cardH + gap);
      const isActive = idx === currentRound;
      const isCompleted = idx < currentRound;

      const g = this.add.graphics();
      g.fillStyle(isActive ? 0x172554 : (isCompleted ? 0x0b2218 : 0x0c1428), 0.96);
      g.fillRoundedRect(cx - cardW / 2, y, cardW, cardH, 10);
      g.lineStyle(isActive ? 2 : 1.2, isActive ? 0x38bdf8 : (isCompleted ? 0x22c55e : 0x1e293b), 1);
      g.strokeRoundedRect(cx - cardW / 2, y, cardW, cardH, 10);

      // Left round status badge
      const statusText = isCompleted ? '✓ WON' : (isActive ? '▶ NEXT' : 'LOCKED');
      const statusCol = isCompleted ? '#22c55e' : (isActive ? '#facc15' : '#64748b');
      this.add.text(cx - cardW / 2 + 14, y + 20, `${round.name.toUpperCase()}  (${round.modeLabel})`, {
        fontSize: '13px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
        color: isCompleted ? '#86efac' : (isActive ? '#ffffff' : '#94a3b8'),
      }).setOrigin(0, 0.5);

      this.add.text(cx + cardW / 2 - 14, y + 20, statusText, {
        fontSize: '11px', fontFamily: '"JetBrains Mono", monospace', fontStyle: 'bold', color: statusCol,
      }).setOrigin(1, 0.5);

      this.add.text(cx - cardW / 2 + 14, y + 48, `VS ${round.opponent}   •   PRIZE: $${round.reward.toLocaleString()} + ${round.repReward} REP`, {
        fontSize: '10.5px', fontFamily: '"JetBrains Mono", monospace',
        color: isActive ? '#38bdf8' : '#64748b',
      }).setOrigin(0, 0.5);
    });

    const ctaY = startY + ROUNDS.length * (cardH + gap) + 26;
    const feeText = needsFee ? `Entry Fee: $${entryFee} (Paid once for full bracket)` : 'Entry Fee Already Paid — Advance Free!';
    this.add.text(cx, ctaY - 18, feeText, {
      fontSize: '11px', fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold',
      color: canAfford ? '#cbd5e1' : '#ef4444',
    }).setOrigin(0.5);

    const btnW = Math.min(340, width - 40);
    const btnH = 48;
    const btnG = this.add.graphics();
    btnG.fillStyle(canAfford ? 0x7e22ce : 0x1e293b, 0.98);
    btnG.fillRoundedRect(cx - btnW / 2, ctaY, btnW, btnH, 10);
    btnG.lineStyle(2, canAfford ? 0xc084fc : 0x475569, 1);
    btnG.strokeRoundedRect(cx - btnW / 2, ctaY, btnW, btnH, 10);

    const btnLabel = canAfford
      ? `RACE ${roundInfo.name.toUpperCase()}${needsFee ? ` ($${entryFee})` : ''}`
      : `NEED $${entryFee} ENTRY FEE`;
    this.add.text(cx, ctaY + btnH / 2, btnLabel, {
      fontSize: '15px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif',
      color: canAfford ? '#ffffff' : '#ef4444',
    }).setOrigin(0.5);

    const hit = this.add.rectangle(cx, ctaY + btnH / 2, btnW, btnH, 0x000000, 0).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => {
      if (!canAfford) {
        if (this.sfx) this.sfx.error();
        return;
      }
      if (this.sfx) this.sfx.click();
      if (needsFee) {
        save.setMoney(save.getMoney() - entryFee);
      }
      this.registry.set('raceMode', roundInfo.mode);
      this.registry.set('isTournamentRace', true);
      this.registry.set('isSecretVaultRace', false);
      this.registry.set('pinkSlipBossId', null);
      this.registry.set('careerStageId', null);
      this.registry.set('raceWager', 0);
      this.registry.set('tournamentRound', currentRound);
      this.registry.set('tournamentOpponent', roundInfo.opponent);
      this.registry.set('tournamentReward', roundInfo.reward);
      this.registry.set('tournamentRepReward', roundInfo.repReward);
      this.scene.start('RaceScene');
    });
  }

  static recordTournamentResult(won, reward, repReward) {
    const state = save.getTournamentState?.() || { round: 0, wins: 0, losses: 0, completed: false, champion: false, eliminated: false };
    if (won) {
      state.wins++;
      state.round++;
      save.setMoney(save.getMoney() + reward);
      save.addReputation(repReward);
      if (state.round >= 3) {
        state.completed = true;
        state.champion = true;
        state.eliminated = false;
        save.addReputation(250);
      }
    } else {
      state.losses++;
      state.completed = true;
      state.champion = false;
      state.eliminated = true;
    }
    save.setTournamentState(state);
  }
}
