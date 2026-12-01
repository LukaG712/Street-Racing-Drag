// TournamentScene.js
// Bracket-style tournament racing with elimination rounds.
// Players race through brackets: Quarterfinals -> Semifinals -> Finals.
// Tracks wins/losses and awards reputation + cash prizes.

import * as save from '../save.js';

export default class TournamentScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TournamentScene' });
  }

  create() {
    const { width, height } = this.cameras.main;
    const cx = width / 2;

    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x0f172a, 0x111827, 1);
    bg.fillRect(0, 0, width, height);

    bg.fillStyle(0x090d16, 0.88);
    bg.fillRect(0, 0, width, 48);
    bg.lineStyle(1, 0x1e293b, 1);
    bg.lineBetween(0, 48, width, 48);

    const backBtn = this.add.text(70, 24, '◀ MENU', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8',
      backgroundColor: '#0f172a', padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    this.add.text(cx, 24, 'TOURNAMENT BRACKET', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15'
    }).setOrigin(0.5);

    const rep = save.getReputation();
    const money = save.getMoney();
    const entryFee = 500;

    if (money < entryFee) {
      this.add.text(cx, height / 2 - 40, `Not enough money to enter (need $${entryFee})`, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#ef4444'
      }).setOrigin(0.5);
      this.add.text(cx, height / 2 + 20, 'Earn more money first', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
      }).setOrigin(0.5);
      return;
    }

    if (rep < 100) {
      this.add.text(cx, height / 2 - 40, 'Reputation too low (need 100 Rep)', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#ef4444'
      }).setOrigin(0.5);
      this.add.text(cx, height / 2 + 20, 'Race more to build rep', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
      }).setOrigin(0.5);
      return;
    }

    const tournamentState = save.getTournamentState?.() || { round: 0, wins: 0, losses: 0, completed: false };

    if (tournamentState.completed) {
      this.add.text(cx, height / 2 - 60, 'TOURNAMENT CHAMPION!', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#facc15'
      }).setOrigin(0.5);
      this.add.text(cx, height / 2 - 20, `Wins: ${tournamentState.wins}  Losses: ${tournamentState.losses}`, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0'
      }).setOrigin(0.5);
      const resetBtn = this.add.text(cx, height / 2 + 20, 'Start New Tournament', {
      fontFamily: '"Chakra Petch", sans-serif', color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 8, y: 4 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      resetBtn.on('pointerdown', () => {
        save.setTournamentState({ round: 0, wins: 0, losses: 0, completed: false });
        this.scene.restart();
      });
      return;
    }

    const rounds = [
      { name: 'Quarterfinals', opponent: 'Street Racer', reward: 2000, repReward: 25 },
      { name: 'Semifinals', opponent: 'Pro Tuner', reward: 5000, repReward: 75 },
      { name: 'Finals', opponent: 'Champion', reward: 15000, repReward: 200 },
    ];

    const currentRound = tournamentState.round;
    const roundInfo = rounds[currentRound];

    this.add.text(cx, 80, `Round ${currentRound + 1} of ${rounds.length}`, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#94a3b8'
    }).setOrigin(0.5);

    this.drawBracket(cx, 120, rounds, currentRound);

    if (roundInfo) {
      this.add.text(cx, 320, `Opponent: ${roundInfo.opponent}`, {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#38bdf8'
      }).setOrigin(0.5);
      this.add.text(cx, 350, `Reward: $${roundInfo.reward} + ${roundInfo.repReward} Rep`, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#facc15'
      }).setOrigin(0.5);

      const enterBtn = this.add.text(cx, 400, 'ENTER BRACKET RACE', {
      fontFamily: '"Chakra Petch", sans-serif', fontStyle: 'bold', color: '#ffffff', backgroundColor: '#0284c7', padding: { x: 20, y: 8 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      enterBtn.on('pointerdown', () => {
        save.setMoney(money - entryFee);
        this.registry.set('raceMode', 'quartermile');
        this.registry.set('isTournamentRace', true);
        this.registry.set('isGhostRace', false);
        this.registry.set('pinkSlipBossId', null);
        this.registry.set('raceWager', 0);
        this.registry.set('tournamentRound', currentRound);
        this.registry.set('tournamentOpponent', roundInfo.opponent);
        this.registry.set('tournamentReward', roundInfo.reward);
        this.registry.set('tournamentRepReward', roundInfo.repReward);
        this.scene.start('RaceScene');
      });
    }

    this.add.text(cx, height - 40, `Money: $${money}  Rep: ${rep}  Entry: $${entryFee}`, {
      fontFamily: '"Chakra Petch", sans-serif', color: '#e2e8f0'
    }).setOrigin(0.5);
  }  drawBracket(cx, startY, rounds, currentRound) {
    const roundX = cx - 200;
    const roundW = 400;
    const nodeH = 50;
    const gap = 20;

    rounds.forEach((round, idx) => {
      const y = startY + idx * (nodeH + gap);
      const isActive = idx === currentRound;
      const isCompleted = idx < currentRound;

      this.add.text(roundX - 60, y + nodeH / 2, round.name, {
      fontFamily: '"Chakra Petch", sans-serif', color: isCompleted ? '#22c55e' : (isActive ? '#facc15' : '#64748b')
      }).setOrigin(1, 0.5);

      const node = this.add.graphics();
      node.fillStyle(isActive ? 0x0284c7 : (isCompleted ? 0x22c55e : 0x1e293b), 1);
      node.fillRoundedRect(roundX, y, roundW, nodeH, 4);
      node.lineStyle(1, isActive ? 0x38bdf8 : (isCompleted ? 0x22c55e : 0x334155), 1);
      node.strokeRoundedRect(roundX, y, roundW, nodeH, 4);
      this.add.existing(node);

      this.add.text(roundX + roundW / 2, y + nodeH / 2, 'Match ' + (idx + 1), {
      fontFamily: '"Chakra Petch", sans-serif', color: '#ffffff'
      }).setOrigin(0.5);
    });

    const lineGraphics = this.add.graphics();
    lineGraphics.lineStyle(2, 0x334155, 0.5);
    for (let i = 0; i < rounds.length - 1; i++) {
      const y1 = startY + i * (nodeH + gap) + nodeH / 2;
      const y2 = startY + (i + 1) * (nodeH + gap) + nodeH / 2;
      lineGraphics.lineBetween(roundX + roundW, y1, roundX + roundW + 60, (y1 + y2) / 2);
      lineGraphics.lineBetween(roundX + roundW + 60, (y1 + y2) / 2, roundX + roundW, y2);
    }
  }

  static recordTournamentResult(won, reward, repReward) {
    const state = save.getTournamentState?.() || { round: 0, wins: 0, losses: 0, completed: false };
    if (won) {
      state.wins++;
      state.round++;
      save.setMoney(save.getMoney() + reward);
      save.addReputation(repReward);
    } else {
      state.losses++;
    }
    if (state.round >= 3) {
      state.completed = true;
      save.addReputation(500);
    }
    save.setTournamentState(state);
  }
}
