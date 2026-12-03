// LaunchLabScene.js
// Practice Christmas tree: train reaction time on a Sportsman (3 amber) or Pro (all amber) tree.
// Practice only: results never touch race records, cash or achievements.

import * as save from '../save.js';
import SFX from '../sfx.js';

const TREES = {
  sportsman: { label: 'SPORTSMAN', ambers: 3, gapMs: 500, note: '3 ambers, 0.5s apart' },
  pro: { label: 'PRO', ambers: 1, gapMs: 0, note: 'all ambers, green in 0.4s' },
};

function grade(rt) {
  if (rt < 0.05) return { text: 'GOD-TIER', color: '#f472b6' };
  if (rt < 0.1) return { text: 'PERFECT', color: '#22c55e' };
  if (rt < 0.15) return { text: 'EXCELLENT', color: '#4ade80' };
  if (rt < 0.25) return { text: 'GOOD', color: '#38bdf8' };
  if (rt < 0.4) return { text: 'OK', color: '#facc15' };
  return { text: 'SLEEPY', color: '#f87171' };
}

export default class LaunchLabScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LaunchLabScene' });
  }

  create() {
    this.sfx = new SFX();
    this.sfx.init();
    this.sfx.setVolume(save.getVolume() / 100);
    this.sfx.setUiVolume(save.getUiVolume() / 100);
    this.tree = 'sportsman';
    this.state = 'idle'; // idle | staging | green | result
    this.history = [];
    this.timers = [];

    const { width, height } = this.cameras.main;
    const cx = width / 2;
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x060913, 0x060913, 0x0f172a, 0x1e1b4b, 1);
    bg.fillRect(0, 0, width, height);

    const font = '"Chakra Petch", sans-serif';
    const back = this.add.text(70, 27, '< MENU', {
      fontSize: '13px', fontFamily: font, fontStyle: 'bold', color: '#38bdf8',
      backgroundColor: '#0f172a', padding: { x: 12, y: 6 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => { this.clearTimers(); this.scene.start('MenuScene'); });

    this.add.text(cx, 27, 'LAUNCH LAB', {
      fontSize: '22px', fontFamily: '"Racing Sans One", "Chakra Petch", sans-serif', color: '#f472b6',
    }).setOrigin(0.5);

    this.treeBtn = this.add.text(cx, 62, '', {
      fontSize: '12px', fontFamily: font, fontStyle: 'bold', color: '#e2e8f0',
      backgroundColor: '#0f172a', padding: { x: 12, y: 6 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.treeBtn.on('pointerdown', () => {
      if (this.state === 'staging') return;
      this.tree = this.tree === 'sportsman' ? 'pro' : 'sportsman';
      this.refreshTreeLabel();
    });
    this.refreshTreeLabel();

    // Tree lights: 3 ambers + green, drawn as circles
    this.lights = [];
    const lightY = Math.min(height * 0.3, 170);
    for (let i = 0; i < 4; i++) {
      const lx = cx + (i - 1.5) * 64;
      const c = this.add.circle(lx, lightY, 24, 0x1e293b).setStrokeStyle(3, 0x334155);
      this.lights.push(c);
    }

    this.msg = this.add.text(cx, lightY + 76, 'TAP / SPACE TO STAGE', {
      fontSize: '18px', fontFamily: font, fontStyle: 'bold', color: '#facc15', align: 'center',
    }).setOrigin(0.5);
    this.sub = this.add.text(cx, lightY + 108, '', {
      fontSize: '13px', fontFamily: font, color: '#94a3b8', align: 'center',
    }).setOrigin(0.5);
    this.stats = this.add.text(cx, height - 70, '', {
      fontSize: '12px', fontFamily: '"JetBrains Mono", monospace', color: '#cbd5e1', align: 'center', lineSpacing: 4,
    }).setOrigin(0.5);
    this.refreshStats();

    const hit = this.add.rectangle(cx, height / 2 + 40, width, height - 160, 0x000000, 0).setInteractive();
    hit.on('pointerdown', () => this.press());
    this.input.keyboard?.on('keydown-SPACE', () => this.press());
    this.events.once('shutdown', () => this.clearTimers());
  }

  refreshTreeLabel() {
    const t = TREES[this.tree];
    this.treeBtn.setText(`TREE: ${t.label} (${t.note}) - tap to switch`);
  }

  refreshStats() {
    const best = save.getLabBestReaction();
    const last = this.history.slice(-10);
    const avg = last.length ? last.reduce((a, b) => a + b, 0) / last.length : null;
    this.stats.setText(
      `LAB BEST: ${best === null ? '--' : (best * 1000).toFixed(0) + ' ms'}\n` +
      `AVG (LAST ${last.length || 0}): ${avg === null ? '--' : (avg * 1000).toFixed(0) + ' ms'}`
    );
  }

  clearTimers() {
    this.timers.forEach((t) => t.remove(false));
    this.timers = [];
  }

  resetLights() {
    this.lights.forEach((l) => l.setFillStyle(0x1e293b));
  }

  press() {
    if (this.state === 'idle' || this.state === 'result') return this.stage();
    if (this.state === 'staging') return this.foul();
    if (this.state === 'green') return this.hitGreen();
  }

  stage() {
    this.clearTimers();
    this.resetLights();
    this.state = 'staging';
    this.msg.setText('STAGED... WAIT FOR GREEN').setColor('#facc15');
    this.sub.setText('');
    const t = TREES[this.tree];
    const jitter = 300 + Math.random() * 900;
    let at = jitter;
    if (t.ambers === 1) {
      this.timers.push(this.time.delayedCall(at, () => {
        [0, 1, 2].forEach((i) => this.lights[i].setFillStyle(0xfacc15));
        this.sfx.click();
      }));
      at += 400;
    } else {
      for (let i = 0; i < 3; i++) {
        this.timers.push(this.time.delayedCall(at, () => { this.lights[i].setFillStyle(0xfacc15); this.sfx.click(); }));
        at += t.gapMs;
      }
    }
    this.timers.push(this.time.delayedCall(at, () => {
      this.lights[3].setFillStyle(0x22c55e);
      this.greenAt = performance.now();
      this.state = 'green';
      this.msg.setText('GO!').setColor('#22c55e');
    }));
  }

  foul() {
    this.clearTimers();
    this.resetLights();
    this.lights.forEach((l) => l.setFillStyle(0xef4444));
    this.state = 'result';
    this.msg.setText('RED LIGHT! FALSE START').setColor('#ef4444');
    this.sub.setText('Tap to try again');
  }

  hitGreen() {
    const rt = (performance.now() - this.greenAt) / 1000;
    this.state = 'result';
    this.history.push(rt);
    const g = grade(rt);
    const newBest = save.getLabBestReaction() === null || rt < save.getLabBestReaction();
    save.setLabBestReaction(rt);
    this.msg.setText(`${(rt * 1000).toFixed(0)} ms  ${g.text}`).setColor(g.color);
    this.sub.setText(newBest ? 'NEW LAB BEST!  Tap to go again' : 'Tap to go again');
    if (newBest) this.sfx.achievement();
    this.refreshStats();
  }
}
