// ranks.js - Driver ranks (from REP) and win-streak payout bonus. Pure logic.

export const RANKS = [
  { id: 'rookie', name: 'Rookie', minRep: 0, icon: '🔰' },
  { id: 'street', name: 'Street Racer', minRep: 50, icon: '🏁' },
  { id: 'local', name: 'Local Legend', minRep: 200, icon: '⭐' },
  { id: 'pro', name: 'Pro Driver', minRep: 500, icon: '🔥' },
  { id: 'champion', name: 'Strip Champion', minRep: 1000, icon: '🏆' },
  { id: 'legend', name: 'Drag Legend', minRep: 2000, icon: '👑' },
  { id: 'hof', name: 'Hall of Famer', minRep: 4000, icon: '💎' },
];

export function getRank(rep) {
  const r = Math.max(0, Number(rep) || 0);
  let idx = 0;
  RANKS.forEach((rank, i) => { if (r >= rank.minRep) idx = i; });
  const rank = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  const progress = next ? (r - rank.minRep) / (next.minRep - rank.minRep) : 1;
  return { rank, next, progress: Math.min(1, Math.max(0, progress)) };
}

// +5% cash per consecutive win from the 3rd win on, capped at +25%.
export function streakBonus(streak) {
  const s = Number(streak) || 0;
  return s < 3 ? 0 : Math.min(0.25, (s - 2) * 0.05);
}
