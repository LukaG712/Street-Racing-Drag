// crates.js
// Pixel Car Racer-style Mystery Crate / Engine Swap Crate system.
// Players buy or earn Street, Pro, and Hyper crates to roll rare engines, turbos, exclusive paints, and cash jackpots.

import { getEngineSpriteKey, getCrateEngineSpriteKey, getTurboSpriteKey } from './pixelArt.js';

export function getEngineRarity(engineDef) {
  if (!engineDef) return 'common';
  const pwr = Number(engineDef.power) || 0;
  const price = Number(engineDef.price) || 0;
  if (pwr >= 650 || price >= 180000) return 'legendary';
  if (engineDef.crateOnly || pwr >= 450 || price >= 65000) return 'epic';
  if (pwr >= 300 || price >= 25000) return 'rare';
  return 'common';
}

export function getCrateExclusiveEngines(partsData) {
  return (partsData?.engines || []).filter((e) => Boolean(e.crateOnly));
}

export function getCrateEnginesCatalog(partsData) {
  const engines = partsData?.engines || [];
  return engines.map((eng) => {
    const rarity = getEngineRarity(eng);
    const crateTier = rarity === 'legendary' ? 'hyper' : rarity === 'epic' ? 'pro' : 'street';
    return {
      ...eng,
      rarity,
      crateTier,
      crateOnly: Boolean(eng.crateOnly),
      spriteKey: getEngineSpriteKey(eng),
      crateSpriteKey: getCrateEngineSpriteKey(eng),
    };
  });
}

export const CRATE_TIERS = [
  {
    id: 'street',
    name: 'STREET CRATE',
    price: 7500,
    spriteKey: 'px_crate_street',
    accentColor: '#f59e0b',
    description: 'Street swaps, T1-T3 turbos, salvage pieces, or cash.',
    weights: { common: 0.55, rare: 0.35, epic: 0.09, legendary: 0.01 },
  },
  {
    id: 'pro',
    name: 'PRO SWAP CRATE',
    price: 28000,
    spriteKey: 'px_crate_pro',
    accentColor: '#facc15',
    description: 'V8/V10 swaps, Crate-Exclusive RB28/GT500 & T3-T5 turbos!',
    weights: { common: 0.16, rare: 0.42, epic: 0.32, legendary: 0.10 },
  },
  {
    id: 'hyper',
    name: 'HYPER VAULT CRATE',
    price: 110000,
    spriteKey: 'px_crate_hyper',
    accentColor: '#38bdf8',
    description: 'Guaranteed Epic/Legendary: Demon 170, Jesko, Top Fuel & W16!',
    weights: { common: 0.0, rare: 0.0, epic: 0.56, legendary: 0.44 },
  },
];

export const RARITY_COLORS = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#a855f7',
  legendary: '#facc15',
};

const EXCLUSIVE_PAINTS = [
  { name: 'Championship Gold', color: 0xffd700, rarity: 'legendary' },
  { name: 'Cyber Neon Cyan', color: 0x06b6d4, rarity: 'epic' },
  { name: 'Midnight Purple', color: 0x7c3aed, rarity: 'epic' },
  { name: 'Bayside Blue', color: 0x0284c7, rarity: 'rare' },
  { name: 'Track Lime', color: 0x84cc16, rarity: 'rare' },
  { name: 'Crimson Pearl', color: 0xdc2626, rarity: 'common' },
];

function pickRandom(arr, rng = Math.random) {
  return arr[Math.floor(rng() * arr.length)];
}

export function rollRarity(weights, rng = Math.random) {
  const r = rng();
  let acc = 0;
  for (const [rarity, w] of Object.entries(weights)) {
    acc += w;
    if (r <= acc) return rarity;
  }
  return 'common';
}

/**
 * Roll a crate drop using parts.json data.
 * All 70 real-world engines (including 10 Crate-Exclusive legends!) are eligible.
 */
export function rollCrateDrop(crateId, partsData, rng = Math.random) {
  const tier = CRATE_TIERS.find((c) => c.id === crateId) || CRATE_TIERS[0];
  const rarity = rollRarity(tier.weights, rng);

  const engines = partsData?.engines || [];
  const turbos = partsData?.turbos || [];

  // 55% Crate Engine, 22% Turbo, 11.5% Paint, 11.5% Cash Jackpot
  const catRoll = rng();

  if (catRoll < 0.55 && engines.length > 0) {
    let pool = engines.filter((e) => getEngineRarity(e) === rarity);
    if (pool.length === 0) pool = engines;
    // Give Crate-Exclusive engines an exciting boosted roll chance in Pro/Hyper crates
    const exclusivesInPool = pool.filter((e) => e.crateOnly);
    if (exclusivesInPool.length > 0 && (tier.id === 'hyper' ? rng() < 0.55 : tier.id === 'pro' ? rng() < 0.35 : rng() < 0.2)) {
      pool = exclusivesInPool;
    }

    const eng = pickRandom(pool, rng);
    const exclTag = eng.crateOnly ? '★ CRATE EXCLUSIVE  |  ' : '';
    return {
      rarity,
      type: 'engine',
      crateOnly: Boolean(eng.crateOnly),
      item: eng,
      label: eng.name,
      sublabel: `${exclTag}${eng.type || 'Engine'}  |  ${eng.power} HP  |  ${eng.redline} RPM`,
      spriteKey: getCrateEngineSpriteKey(eng),
      engineSpriteKey: getEngineSpriteKey(eng),
      value: eng.price || 5000,
    };
  }

  if (catRoll < 0.75 && turbos.length > 0) {
    let pool = turbos;
    if (rarity === 'legendary') pool = turbos.filter((t) => t.tier >= 5);
    else if (rarity === 'epic') pool = turbos.filter((t) => t.tier >= 3 && t.tier <= 5);
    else if (rarity === 'rare') pool = turbos.filter((t) => t.tier >= 2 && t.tier <= 4);
    else pool = turbos.filter((t) => t.tier <= 2);
    if (pool.length === 0) pool = turbos;

    const turbo = pickRandom(pool, rng);
    return {
      rarity,
      type: 'turbo',
      item: turbo,
      label: turbo.name,
      sublabel: `x${turbo.powerMultiplier} Boost  |  ${turbo.lag}s Spool`,
      spriteKey: getTurboSpriteKey(turbo),
      value: turbo.price || 3000,
    };
  }

  if (catRoll < 0.875) {
    const paintPool = EXCLUSIVE_PAINTS.filter((p) => p.rarity === rarity);
    const paint = pickRandom(paintPool.length > 0 ? paintPool : EXCLUSIVE_PAINTS, rng);
    return {
      rarity,
      type: 'paint',
      item: paint,
      label: `${paint.name} Paint`,
      sublabel: 'Applied directly to your active car!',
      spriteKey: 'px_part_paint',
      value: 2000,
    };
  }

  // Cash jackpot scaled by crate tier & rarity
  const baseCash = tier.id === 'hyper' ? 115000 : tier.id === 'pro' ? 32000 : 9000;
  const mult = rarity === 'legendary' ? 2.5 : rarity === 'epic' ? 1.6 : rarity === 'rare' ? 1.2 : 0.85;
  const amount = Math.round((baseCash * mult) / 100) * 100;
  return {
    rarity,
    type: 'cash',
    item: { amount },
    label: `$${amount.toLocaleString()} CASH JACKPOT`,
    sublabel: 'Added straight to your bank!',
    spriteKey: 'px_part_cash',
    value: amount,
  };
}
