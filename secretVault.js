// secretVault.js - hidden-input matcher for the Secret Vault Race.
// Only hashes of the unlock codes live here; the codes themselves are in the README.
// Pure logic: no Phaser, no DOM, no fetch.

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function hashCode(str) {
  return fnv1a(`vault:${String(str).toLowerCase()}`);
}

// { length, hash } for every accepted code (keyboard word and title-tap pattern).
const TARGETS = [
  { length: 7, hash: 'be1bc28a' },
  { length: 5, hash: 'c779cafd' },
];

export class SecretSequence {
  constructor({ maxGapMs = 2500, maxLength = 16, targets = TARGETS } = {}) {
    this.maxGapMs = maxGapMs;
    this.maxLength = maxLength;
    this.targets = targets;
    this.buffer = '';
    this.lastAt = 0;
  }

  reset() {
    this.buffer = '';
  }

  // Feed one token (a letter or a tap-zone letter). Returns true when a code completes.
  push(token, now = Date.now()) {
    if (!token || String(token).length !== 1) return false;
    if (this.buffer && now - this.lastAt > this.maxGapMs) this.buffer = '';
    this.lastAt = now;
    this.buffer = (this.buffer + String(token).toLowerCase()).slice(-this.maxLength);
    for (const t of this.targets) {
      if (this.buffer.length >= t.length && hashCode(this.buffer.slice(-t.length)) === t.hash) {
        this.buffer = '';
        return true;
      }
    }
    return false;
  }
}

// Maps a tap's x position over the title into a zone letter: l / m / r.
export function titleZone(x, left, right) {
  const t = (x - left) / Math.max(1, right - left);
  return t < 0.33 ? 'l' : t > 0.67 ? 'r' : 'm';
}
