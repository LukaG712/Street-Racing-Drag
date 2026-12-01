// pinkSlip.js
// High-stakes Underground Pink Slip Boss Battles.
// Beat each boss on the 1/4-mile strip to claim their custom-painted car, cash prize, and reputation!

export const PINK_SLIP_BOSSES = [
  {
    id: 'boss_kai',
    name: 'Tuner Kai',
    carName: 'Midnight Drift',
    rewardCarId: 4,
    bodyStyle: 'drift',
    paintColor: 0x7c3aed,
    wheelColor: '#facc15',
    requiredRep: 50,
    entryFee: 1000,
    cashReward: 4500,
    repReward: 100,
    stats: { power: 380, torque: 460, weight: 1280, redline: 7800, traction: 0.88, gearRatios: [3.4, 2.1, 1.45, 1.05, 0.82] },
    taunt: "Put your keys on the line — let's see if you can hang.",
  },
  {
    id: 'boss_lou',
    name: 'Big Lou',
    carName: 'Iron HEMI',
    rewardCarId: 8,
    bodyStyle: 'muscle',
    paintColor: 0xea580c,
    wheelColor: '#cbd5e1',
    requiredRep: 200,
    entryFee: 2500,
    cashReward: 11000,
    repReward: 180,
    stats: { power: 580, torque: 720, weight: 1520, redline: 6500, traction: 0.92, gearRatios: [3.2, 1.9, 1.3, 0.95, 0.74] },
    taunt: 'No replacement for displacement, kid.',
  },
  {
    id: 'boss_valentina',
    name: 'Viper Valentina',
    carName: 'Crimson Apex',
    rewardCarId: 12,
    bodyStyle: 'jdm',
    paintColor: 0xdc2626,
    wheelColor: '#f59e0b',
    requiredRep: 500,
    entryFee: 5000,
    cashReward: 24000,
    repReward: 300,
    stats: { power: 760, torque: 840, weight: 1320, redline: 8200, traction: 0.98, gearRatios: [3.05, 1.75, 1.18, 0.84, 0.62] },
    taunt: 'My twin-turbo GTR eats street cars for breakfast.',
  },
  {
    id: 'boss_baron',
    name: 'Baron Von Carbon',
    carName: '24K Valkyrie',
    rewardCarId: 14,
    bodyStyle: 'supercar',
    paintColor: 0xffd700,
    wheelColor: '#18181b',
    requiredRep: 1000,
    entryFee: 10000,
    cashReward: 48000,
    repReward: 500,
    stats: { power: 1050, torque: 1120, weight: 1080, redline: 8600, traction: 1.04, gearRatios: [2.85, 1.6, 1.05, 0.74, 0.54] },
    taunt: 'Carbon monocoque vs. your garage project. Good luck.',
  },
  {
    id: 'boss_nova',
    name: 'King Nova',
    carName: 'Cyber Top-Fuel',
    rewardCarId: 15,
    bodyStyle: 'promod',
    paintColor: 0x06b6d4,
    wheelColor: '#38bdf8',
    requiredRep: 1800,
    entryFee: 20000,
    cashReward: 95000,
    repReward: 900,
    stats: { power: 1480, torque: 1560, weight: 980, redline: 8000, traction: 1.12, gearRatios: [2.7, 1.48, 0.95, 0.66, 0.48] },
    taunt: 'Beat my Pro-Mod and the crown — and the car — are yours.',
  },
];

export const WHEEL_STYLES = [
  { id: 'silver', name: 'Alloy Silver', color: '#94a3b8', price: 0 },
  { id: 'bronze', name: 'TE37 Bronze', color: '#b45309', price: 800 },
  { id: 'gold', name: 'Mesh Gold', color: '#facc15', price: 1200 },
  { id: 'black', name: 'Stealth Carbon', color: '#334155', price: 1000 },
  { id: 'crimson', name: 'Deep Crimson', color: '#ef4444', price: 1500 },
  { id: 'cyan', name: 'Cyber Cyan', color: '#38bdf8', price: 2000 },
  { id: 'white', name: 'Rally White', color: '#f8fafc', price: 1100 },
];

export function getBossById(id) {
  return PINK_SLIP_BOSSES.find((b) => b.id === id) || null;
}

export function getWheelById(id) {
  return WHEEL_STYLES.find((w) => w.id === id) || WHEEL_STYLES[0];
}

export function getDailyBonusReward(streak) {
  const table = [1000, 1500, 2500, 4000, 7500];
  const idx = Math.max(0, Math.min(table.length - 1, (Number(streak) || 1) - 1));
  return table[idx];
}
