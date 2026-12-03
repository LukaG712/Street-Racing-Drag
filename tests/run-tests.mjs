// Automated test suite for Street Racing: Drag
// Run with: node --test tests/run-tests.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { CarPhysics } from '../physics.js';
import { buildCar } from '../carBuilder.js';
import * as save from '../save.js';
import { RIVALS, getRandomRival, buildAIStats, getAIBehavior } from '../aiRivals.js';
import { ACHIEVEMENTS, checkAchievementConditions } from '../achievements.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const partsData = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'parts.json'), 'utf8'));
const racesData = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'races.json'), 'utf8'));

function collectFiles(dir, ext) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, ext));
    } else if (entry.name.endsWith(ext)) {
      results.push(full);
    }
  }
  return results;
}

test('All JS files pass Node syntax check and have no UTF-8 BOM or stray $, tokens', () => {
  const jsFiles = collectFiles(ROOT, '.js');
  assert.ok(jsFiles.length > 20, 'Expected at least 20 JS files');

  for (const file of jsFiles) {
    const raw = fs.readFileSync(file);
    assert.ok(
      !(raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf),
      `UTF-8 BOM found in ${path.relative(ROOT, file)}`
    );
    const text = raw.toString('utf8');
    assert.ok(
      !/^\s*\$,\s*$/m.test(text),
      `Stray $, line found in ${path.relative(ROOT, file)}`
    );
    // Syntax check via node --check
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  }
});

test('All JSON files are valid UTF-8 without BOM and translations have full key parity', () => {
  const jsonFiles = collectFiles(ROOT, '.json');
  assert.ok(jsonFiles.length >= 5);

  for (const file of jsonFiles) {
    const raw = fs.readFileSync(file);
    assert.ok(
      !(raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf),
      `UTF-8 BOM found in ${path.relative(ROOT, file)}`
    );
    assert.doesNotThrow(() => JSON.parse(raw.toString('utf8')), `Invalid JSON in ${file}`);
  }

  const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'translations', 'en.json'), 'utf8'));
  const de = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'translations', 'de.json'), 'utf8'));
  const enKeys = Object.keys(en).sort();
  const deKeys = Object.keys(de).sort();
  assert.deepEqual(enKeys, deKeys, 'en.json and de.json translation keys must match');
});

test('CarPhysics: shifting up drops RPM and increases achievable top speed', () => {
  const car1 = { x: 0 };
  const stats = buildCar(partsData, 1, 1, []);
  const pNoShift = new CarPhysics(null, car1, stats);
  pNoShift.setThrottle(1);
  for (let i = 0; i < 625; i++) pNoShift.update(16);

  const car2 = { x: 0 };
  const pShift = new CarPhysics(null, car2, stats);
  pShift.setThrottle(1);
  let rpmBeforeShift = 0;
  let rpmAfterShift = 0;
  for (let i = 0; i < 625; i++) {
    if (pShift.rpm >= pShift.redline * 0.92 && pShift.gearIndex < pShift.gearRatios.length - 1) {
      if (rpmBeforeShift === 0) rpmBeforeShift = pShift.rpm;
      pShift.shiftUp();
      if (rpmAfterShift === 0) rpmAfterShift = pShift.rpm;
    }
    pShift.update(16);
  }

  assert.ok(rpmBeforeShift > rpmAfterShift, `Expected RPM to drop on upshift (${rpmBeforeShift} -> ${rpmAfterShift})`);
  assert.ok(
    pShift.topSpeed > pNoShift.topSpeed * 1.5,
    `Shifting up should yield much higher top speed (${pShift.topSpeed.toFixed(1)} vs ${pNoShift.topSpeed.toFixed(1)} m/s)`
  );
  assert.ok(car2.x > car1.x * 1.4, `Shifting up should cover significantly more distance (${car2.x.toFixed(1)} vs ${car1.x.toFixed(1)} m)`);
});

test('CarPhysics: temperatures heat up under load and cool back down at idle', () => {
  const car = { x: 0 };
  const stats = buildCar(partsData, 1, 1, []);
  const physics = new CarPhysics(null, car, stats);
  physics.setThrottle(1);

  for (let i = 0; i < 300; i++) {
    if (physics.rpm >= physics.redline * 0.92) physics.shiftUp();
    physics.update(50);
  }
  const hotOil = physics.oilTemp;
  const hotEng = physics.engineTemp;
  assert.ok(hotOil > 190, `Expected oil temp to rise under load, got ${hotOil}`);
  assert.ok(hotEng > 195, `Expected engine temp to rise under load, got ${hotEng}`);

  // Coast / idle — temps must cool down, not run away
  physics.setThrottle(0);
  for (let i = 0; i < 400; i++) physics.update(50);
  assert.ok(physics.oilTemp < hotOil, `Expected oil temp to cool at idle (${physics.oilTemp} < ${hotOil})`);
  assert.ok(physics.engineTemp < hotEng, `Expected engine temp to cool at idle (${physics.engineTemp} < ${hotEng})`);
});

test('CarPhysics: nitrous & turbo increase acceleration', () => {
  const baseStats = buildCar(partsData, 1, 1, []);
  const carBase = { x: 0 };
  const pBase = new CarPhysics(null, carBase, baseStats);
  pBase.setThrottle(1);

  const carBoost = { x: 0 };
  const pBoost = new CarPhysics(null, carBoost, baseStats);
  pBoost.setTurbo(partsData.turbos[0]);
  pBoost.setNitrous({ powerMultiplier: 1.35, duration: 4 });
  pBoost.activateNitrous();
  pBoost.setThrottle(1);

  for (let i = 0; i < 300; i++) {
    if (pBase.rpm >= pBase.redline * 0.92) pBase.shiftUp();
    if (pBoost.rpm >= pBoost.redline * 0.92) pBoost.shiftUp();
    pBase.update(16);
    pBoost.update(16);
  }

  assert.ok(carBoost.x > carBase.x, 'Turbo + Nitrous car should travel farther than stock');
});

test('carBuilder: builds all 25 cars with stock and upgraded configurations (144 standalone upgrades)', () => {
  assert.equal(partsData.cars.length, 25);
  assert.equal(partsData.upgrades.length, 144);
  assert.equal(partsData.turbos.length, 6);
  for (const carDef of partsData.cars) {
    const stock = buildCar(partsData, carDef.id, carDef.defaultEngine, []);
    assert.ok(stock.power > 0 && stock.weight >= 400 && stock.gearRatios.length >= 4);

    const upgraded = buildCar(partsData, carDef.id, carDef.defaultEngine, partsData.upgrades, {
      tirePressure: 24,
      fuelMixture: 1.05,
      ignitionTiming: 3,
      boostPressure: 12,
    });
    assert.ok(upgraded.power > stock.power, `Upgraded ${carDef.name} should have more power`);
    assert.equal(upgraded.tirePressure, 24);
    assert.equal(upgraded.fuelMixture, 1.05);
    assert.equal(upgraded.ignitionTiming, 3);
  }
});

test('dyno.js: produces valid HP/Torque curves and realistic quarter-mile estimates', async () => {
  const { runDynoPull, simulateQuarterMile } = await import('../dyno.js');
  const stockStats = buildCar(partsData, 1, 1, []);
  const dynoStock = runDynoPull(stockStats);
  assert.ok(dynoStock.samples.length > 15);
  assert.ok(dynoStock.peakHp > 150 && dynoStock.peakTorque > 200);
  assert.equal(dynoStock.gearMaxSpeedsKmh.length, stockStats.gearRatios.length);

  const turboStats = { ...stockStats, turbo: partsData.turbos[5] };
  const dynoTurbo = runDynoPull(turboStats);
  assert.ok(dynoTurbo.peakHp > dynoStock.peakHp * 1.8, 'Quad-Turbo Hypercharger should dramatically raise peak HP');

  const simStock = simulateQuarterMile(stockStats, false);
  const simTurbo = simulateQuarterMile(turboStats, false);
  assert.ok(simStock.quarterTimeSec > 10 && simStock.quarterTimeSec < 16);
  assert.ok(simTurbo.quarterTimeSec < simStock.quarterTimeSec, 'Turbo build should run a faster quarter-mile');
  assert.ok(simStock.zeroToHundredSec > 2 && simStock.zeroToHundredSec < 12);
});

test('save.js: synchronous getters and setters work consistently', () => {
  save.setMoney(12345);
  assert.equal(save.getMoney(), 12345);

  save.addMoney(500);
  assert.equal(save.getMoney(), 12845);

  save.setCarPaint(1, 0xdc2626);
  assert.equal(save.getCarPaint(1), 0xdc2626);

  save.unlockAchievement('first_race');
  assert.equal(save.isAchievementUnlocked('first_race'), true);

  save.setTournamentState({ round: 2, wins: 2, losses: 0, completed: false });
  assert.equal(save.getTournamentState().round, 2);
});

test('aiRivals & achievements: all 10 rivals load and achievement conditions evaluate cleanly', () => {
  assert.equal(RIVALS.length, 10);
  const rival = getRandomRival(2200);
  const behavior = getAIBehavior(rival);
  assert.ok(behavior.shiftPoint > 0.5 && behavior.shiftPoint <= 1.0);

  const playerStats = buildCar(partsData, 1, 1, []);
  const aiStats = buildAIStats(rival, playerStats);
  assert.ok(aiStats.power > 0 && aiStats.weight > 0);

  const state = {
    totalRaces: 1,
    totalWins: 1,
    bestQuarterTime: 11.5,
    bestReactionTime: 0.12,
    currentWinStreak: 1,
    careerCompleted: false,
    tournamentWins: 1,
    totalUpgradesInstalled: 1,
    ownedCarCount: 1,
    totalCarsAvailable: 15,
    hasTuned: true,
    hasCustomPaint: true,
    money: 15000,
    reputation: 50,
  };
  assert.equal(checkAchievementConditions('first_race', state), true);
  assert.equal(checkAchievementConditions('first_win', state), true);
  assert.equal(checkAchievementConditions('tournament_win', state), true);
  assert.equal(checkAchievementConditions('first_tune', state), true);
  assert.equal(checkAchievementConditions('custom_paint', state), true);
  assert.equal(checkAchievementConditions('hundred_races', state), false);
  assert.ok(ACHIEVEMENTS.length >= 20);
  assert.equal(racesData.career.series.length, 16);
});

test('sponsors.js: evaluates per-race bonuses and contract milestones cleanly', async () => {
  const { SPONSORS, getAvailableSponsors, evaluateSponsorRace } = await import('../sponsors.js');
  assert.equal(SPONSORS.length, 5);
  assert.equal(getAvailableSponsors(0).length, 1);
  assert.equal(getAvailableSponsors(1500).length, 5);

  // Win-count milestone (Apex Oil: 3 wins, +10% bonus)
  const r1 = evaluateSponsorRace('apex_oil', 2, [], 1000, { won: true, topSpeedKmh: 180, nitrousUsed: false, raceMode: 'quartermile', totalTime: 12.5 });
  assert.equal(r1.bonusCash, 100);
  assert.equal(r1.newProgress, 3);
  assert.equal(r1.milestoneCompleted, true);
  assert.equal(r1.milestoneReward, 3500);

  // Already completed sponsor still pays per-race bonus without double-paying milestone
  const r2 = evaluateSponsorRace('apex_oil', 3, ['apex_oil'], 1000, { won: true, topSpeedKmh: 180, nitrousUsed: false, raceMode: 'quartermile', totalTime: 12.5 });
  assert.equal(r2.bonusCash, 100);
  assert.equal(r2.milestoneCompleted, false);
  assert.equal(r2.milestoneReward, 0);

  // Save sponsor persistence
  save.setActiveSponsor('griptech_tires');
  assert.equal(save.getActiveSponsor(), 'griptech_tires');
  save.setSponsorProgress('griptech_tires', 210);
  assert.equal(save.getSponsorProgress('griptech_tires'), 210);
  save.addCompletedSponsor('griptech_tires');
  assert.ok(save.getCompletedSponsors().includes('griptech_tires'));
});

test('pixelArt.js & crates.js: all 85 engines have pixel-art layouts, palettes, and crate engine entries (incl. 15 crate-exclusives)', async () => {
  const {
    ENGINE_GRIDS, CAR_STYLE_KEYS, getCarStyleForId, getEngineVisualProfile,
    getEngineSpriteKey, getCrateEngineSpriteKey, getTurboSpriteKey
  } = await import('../pixelArt.js');
  const { hasCarStyle } = await import('../carSprites.js');
  const { CRATE_TIERS, rollCrateDrop, getCrateEnginesCatalog, getCrateExclusiveEngines } = await import('../crates.js');

  assert.equal(getCarStyleForId(1), 'hatch');
  assert.equal(getCarStyleForId(2), 'roadster');
  assert.equal(getCarStyleForId(3), 'muscle');
  assert.equal(getCarStyleForId(8), 'muscle');
  assert.equal(getCarStyleForId(9), 'truck');
  assert.equal(getCarStyleForId(11), 'hypercar');
  assert.equal(getCarStyleForId(12), 'gtr');
  assert.equal(getCarStyleForId(13), 'drag_muscle');
  assert.equal(getCarStyleForId(14), 'valkyrie');
  assert.equal(getCarStyleForId(15), 'promod');
  assert.equal(getCarStyleForId(16), 'ek9');
  assert.equal(getCarStyleForId(17), 's13');
  assert.equal(getCarStyleForId(18), 'rx7');
  assert.equal(getCarStyleForId(19), 'e46');
  assert.equal(getCarStyleForId(20), 'rs6');
  assert.equal(getCarStyleForId(21), 'hellcat');
  assert.equal(getCarStyleForId(22), 'c8z06');
  assert.equal(getCarStyleForId(23), 'porsche911');
  assert.equal(getCarStyleForId(24), 'huracan');
  assert.equal(getCarStyleForId(25), 'topfuel');
  assert.ok(CAR_STYLE_KEYS.length >= 25);
  for (const car of partsData.cars) {
    assert.ok(hasCarStyle(getCarStyleForId(car.id)), `Missing car renderer for car #${car.id} (${car.name})`);
  }

  // Verify every single engine in parts.json has a valid pixel-art grid, palette, and crate entry
  const catalog = getCrateEnginesCatalog(partsData);
  assert.equal(catalog.length, partsData.engines.length);
  assert.equal(catalog.length, 85);

  const exclusives = getCrateExclusiveEngines(partsData);
  assert.equal(exclusives.length, 15);
  for (const ex of exclusives) {
    assert.equal(ex.crateOnly, true);
    assert.ok(catalog.some((e) => e.id === ex.id));
  }

  const usedLayouts = new Set();
  for (const eng of catalog) {
    const profile = getEngineVisualProfile(eng);
    assert.ok(ENGINE_GRIDS[profile.layout], `Missing ENGINE_GRIDS layout ${profile.layout} for ${eng.name}`);
    assert.ok(profile.palette.V && profile.palette.B && profile.palette.G);
    usedLayouts.add(profile.layout);
    assert.equal(eng.spriteKey, `px_eng_${eng.id}`);
    assert.equal(eng.crateSpriteKey, `px_crate_eng_${eng.id}`);
    assert.ok(['common', 'rare', 'epic', 'legendary'].includes(eng.rarity));
    assert.equal(getEngineSpriteKey(eng), `px_eng_${eng.id}`);
    assert.equal(getCrateEngineSpriteKey(eng), `px_crate_eng_${eng.id}`);
  }
  // Confirm our 52 engines span diverse architectures (I3, I4, I5, I6, Boxer, Flat-6, Rotary, 4-Rotor, V6, V8, V8-SC, V10, V12, W16)
  assert.ok(usedLayouts.size >= 12, `Expected >= 12 engine pixel-art layouts used, got ${usedLayouts.size}`);
  assert.equal(getTurboSpriteKey({ tier: 6 }), 'px_turbo_6');

  assert.equal(CRATE_TIERS.length, 3);
  for (const tier of CRATE_TIERS) {
    for (let i = 0; i < 10; i++) {
      const drop = rollCrateDrop(tier.id, partsData);
      assert.ok(['common', 'rare', 'epic', 'legendary'].includes(drop.rarity));
      assert.ok(['engine', 'turbo', 'paint', 'cash'].includes(drop.type));
      assert.ok(drop.spriteKey.startsWith('px_'));
      assert.ok(drop.label.length > 0);
    }
  }
});

test('chassis.js: chassis upgrades reduce weight, increase traction, and persist cleanly', async () => {
  const { CHASSIS_UPGRADES, BODY_STYLES, getChassisById } = await import('../chassis.js');
  assert.equal(CHASSIS_UPGRADES.length, 6);
  assert.equal(BODY_STYLES.length, 30);

  const stock = buildCar(partsData, 1, 1, [], null, 100, 'stock');
  const promod = buildCar(partsData, 1, 1, [], null, 100, 'promod_frame');
  assert.ok(promod.weight < stock.weight - 250, 'Pro-Mod chassis should significantly reduce car weight');
  assert.ok(promod.traction > stock.traction + 0.2, 'Pro-Mod chassis should boost launch traction');
  assert.equal(getChassisById('promod_frame').tier, 5);

  save.addOwnedChassis('carbon_monocoque');
  save.setCarChassis(1, 'carbon_monocoque');
  save.setCarBodyStyle(1, 'wagon');
  assert.equal(save.getCarChassis(1), 'carbon_monocoque');
  assert.equal(save.getCarBodyStyle(1), 'wagon');
  assert.ok(save.getOwnedChassisIds().includes('carbon_monocoque'));
});

test('CarPhysics: shiftDown lowers gear and raises RPM proportionally', () => {
  const car = { x: 0 };
  const stats = buildCar(partsData, 1, 1, []);
  const physics = new CarPhysics(null, car, stats);
  physics.setThrottle(1);
  for (let i = 0; i < 150; i++) {
    if (physics.rpm >= physics.redline * 0.9 && physics.gearIndex < 2) physics.shiftUp();
    physics.update(16);
  }
  const gearBefore = physics.gearIndex;
  assert.ok(gearBefore >= 1, 'Expected car to have shifted up before testing downshift');
  const rpmBefore = physics.rpm;
  const didDownshift = physics.shiftDown();
  assert.equal(didDownshift, true);
  assert.equal(physics.gearIndex, gearBefore - 1);
  assert.ok(physics.rpm >= rpmBefore, `Expected RPM to rise or hit redline on downshift (${rpmBefore} -> ${physics.rpm})`);

  // Downshifting at gear 0 returns false
  while (physics.gearIndex > 0) physics.shiftDown();
  assert.equal(physics.shiftDown(), false);
});

test('pinkSlip.js: bosses, custom wheel styles, and daily login bonus work and persist cleanly', async () => {
  const { PINK_SLIP_BOSSES, WHEEL_STYLES, getBossById, getWheelById, getDailyBonusReward } = await import('../pinkSlip.js');
  assert.equal(PINK_SLIP_BOSSES.length, 5);
  assert.equal(WHEEL_STYLES.length, 7);

  for (const boss of PINK_SLIP_BOSSES) {
    assert.ok(getBossById(boss.id) === boss);
    assert.ok(boss.stats.power > 0 && boss.stats.weight > 0);
    assert.ok(partsData.cars.some((c) => c.id === boss.rewardCarId), `Boss ${boss.id} rewardCarId ${boss.rewardCarId} must exist in parts.json`);
  }

  assert.equal(getWheelById('gold').color, '#facc15');
  assert.equal(getWheelById('unknown').id, 'silver');

  assert.equal(getDailyBonusReward(1), 1000);
  assert.equal(getDailyBonusReward(5), 7500);
  assert.equal(getDailyBonusReward(99), 7500);

  // Save persistence for bosses, wheels, and daily bonus dedupe
  save.addDefeatedBoss('boss_kai');
  save.addDefeatedBoss('boss_kai');
  assert.deepEqual(save.getDefeatedBosses().filter((id) => id === 'boss_kai'), ['boss_kai']);

  save.addOwnedWheel('gold');
  save.setCarWheelStyle(1, 'gold');
  assert.equal(save.getCarWheelStyle(1), 'gold');
  assert.ok(save.getOwnedWheelIds().includes('gold'));

  assert.equal(save.canClaimDailyBonus('2099-01-01'), true);
  const firstClaim = save.claimDailyBonus(1000, '2099-01-01');
  assert.equal(firstClaim.claimed, true);
  assert.equal(firstClaim.streak, 1);
  assert.equal(save.canClaimDailyBonus('2099-01-01'), false);
  const dupClaim = save.claimDailyBonus(1000, '2099-01-01');
  assert.equal(dupClaim.claimed, false);
});

test('cosmetics.js: aero spoilers and neon underglow kits persist cleanly', async () => {
  const { SPOILER_STYLES, UNDERGLOW_COLORS, getSpoilerById, getUnderglowById } = await import('../cosmetics.js');
  assert.equal(SPOILER_STYLES.length, 5);
  assert.equal(UNDERGLOW_COLORS.length, 7);
  assert.equal(getSpoilerById('drag').id, 'drag');
  assert.equal(getSpoilerById('unknown').id, 'none');
  assert.equal(getUnderglowById('cyan').hex, 0x38bdf8);
  assert.equal(getUnderglowById('none').hex, null);

  save.addOwnedSpoiler('bigwang');
  save.setCarSpoiler(1, 'bigwang');
  assert.equal(save.getCarSpoiler(1), 'bigwang');
  assert.ok(save.getOwnedSpoilerIds().includes('bigwang'));

  save.addOwnedUnderglow('pink');
  save.setCarUnderglow(1, 'pink');
  assert.equal(save.getCarUnderglow(1), 'pink');
  assert.ok(save.getOwnedUnderglowIds().includes('pink'));
});

test('sfx.js: default export is constructible SFX class and safe without Web Audio', async () => {
  const { default: SFX, sfx } = await import('../sfx.js');
  assert.equal(typeof SFX, 'function');
  const instance = new SFX();
  assert.doesNotThrow(() => {
    instance.init();
    instance.setVolume(0.5);
    instance.setSfxVolume(0.5);
    instance.setUiVolume(0.5);
    instance.click();
    instance.purchase();
    instance.shift();
    instance.win();
  });
  assert.ok(sfx instanceof SFX);
});

test('aiRivals.js: higher wagers scale enemy power, reaction speed, and payout multiplier', async () => {
  const { WAGER_TIERS, getWagerDifficultyProfile } = await import('../aiRivals.js');
  assert.equal(WAGER_TIERS.length, 5);

  const p0 = getWagerDifficultyProfile(0);
  const p500 = getWagerDifficultyProfile(500);
  const p1500 = getWagerDifficultyProfile(1500);
  const p5000 = getWagerDifficultyProfile(5000);
  const p15000 = getWagerDifficultyProfile(15000);

  // Power multiplier and payout scale monotonically with wager
  assert.ok(p0.powerMult < p500.powerMult && p500.powerMult < p1500.powerMult && p1500.powerMult < p5000.powerMult && p5000.powerMult < p15000.powerMult);
  assert.ok(p0.payoutMultiplier < p500.payoutMultiplier && p500.payoutMultiplier < p1500.payoutMultiplier && p1500.payoutMultiplier < p5000.payoutMultiplier && p5000.payoutMultiplier < p15000.payoutMultiplier);

  // Actual AI stats & reaction times scale monotonically for the same rival & player car
  const rival = RIVALS[2];
  const basePlayer = buildCar(partsData, 1, 1, []);
  const sChill = buildAIStats(rival, { ...basePlayer, wagerAmount: 0 });
  const sPro = buildAIStats(rival, { ...basePlayer, wagerAmount: 1500 });
  const sAllIn = buildAIStats(rival, { ...basePlayer, wagerAmount: 15000 });
  assert.ok(sChill.power < sPro.power && sPro.power < sAllIn.power);

  const bChill = getAIBehavior(rival, 0);
  const bPro = getAIBehavior(rival, 1500);
  const bAllIn = getAIBehavior(rival, 15000);
  assert.ok(bChill.reactionTime > bPro.reactionTime && bPro.reactionTime > bAllIn.reactionTime);
  assert.ok(bChill.throttleBase < bAllIn.throttleBase);
});

test('barnFinds.js & partsAssembly.js: restoration, multi-piece assembly, persistence, and buildCar() bonuses work cleanly', async () => {
  const { BARN_FINDS, getBarnFindById, getRestorationStageLabel } = await import('../barnFinds.js');
  const {
    MULTI_PIECE_PARTS,
    getAssemblyPartById,
    computeCompletedAssemblyBonuses,
    rollRandomSalvagePiece,
  } = await import('../partsAssembly.js');

  assert.equal(BARN_FINDS.length, 6);
  for (const barn of BARN_FINDS) {
    assert.equal(getBarnFindById(barn.id), barn);
    assert.equal(barn.steps.length, 4);
    assert.ok(partsData.cars.some((c) => c.id === barn.rewardCarId), `Barnfind ${barn.id} rewardCarId must exist`);
    assert.ok(partsData.engines.some((e) => e.id === barn.rewardEngineId), `Barnfind ${barn.id} rewardEngineId must exist`);
  }
  assert.equal(getRestorationStageLabel(0, 4), 'RUSTY BARN SHELL');
  assert.equal(getRestorationStageLabel(4, 4), 'SHOWROOM RESTORED');

  // Barnfind persistence
  save.discoverBarnFind('barn_gnx');
  assert.equal(save.getBarnFindsState().barn_gnx.discovered, true);
  assert.equal(save.getBarnFindsState().barn_gnx.stage, 0);
  save.advanceBarnFindStep('barn_gnx', 4);
  save.advanceBarnFindStep('barn_gnx', 4);
  assert.equal(save.getBarnFindsState().barn_gnx.stage, 2);
  save.markBarnFindClaimed('barn_gnx');
  assert.equal(save.getBarnFindsState().barn_gnx.claimed, true);

  // Multi-piece assembly kits
  assert.equal(MULTI_PIECE_PARTS.length, 6);
  for (const kit of MULTI_PIECE_PARTS) {
    assert.equal(getAssemblyPartById(kit.id), kit);
    assert.ok(kit.pieces.length >= 3);
    assert.equal(kit.workSteps.length, 3);
  }

  // Random salvage piece roll skips owned pieces & completed kits
  const drop = rollRandomSalvagePiece({}, [], () => 0);
  assert.ok(drop && drop.kit && drop.piece);
  assert.equal(drop.kit.id, MULTI_PIECE_PARTS[0].id);

  // Persistence for pieces, work steps, and completion
  save.addAssemblyPiece('kit_billet_intake', 'cnc_plenum');
  save.addAssemblyPiece('kit_billet_intake', 'cnc_plenum'); // dedupe
  assert.deepEqual(save.getAssemblyPieces().kit_billet_intake, ['cnc_plenum']);
  save.advanceAssemblyWorkStep('kit_billet_intake', 3);
  assert.equal(save.getAssemblyWorkSteps().kit_billet_intake, 1);
  save.completeAssemblyPart('kit_billet_intake');
  save.completeAssemblyPart('kit_tube_front');
  assert.ok(save.getCompletedAssemblyIds().includes('kit_billet_intake'));

  // Permanent bonuses flow into buildCar()
  const bonuses = computeCompletedAssemblyBonuses(['kit_billet_intake', 'kit_tube_front', 'kit_forged_stroker']);
  assert.ok(bonuses.powerPct > 0.15);
  assert.equal(bonuses.weightDelta, -120);
  assert.equal(bonuses.redlineDelta, 400);

  const baseCar = buildCar(partsData, 1, 1, [], null, 100, 'stock', []);
  const masterCar = buildCar(partsData, 1, 1, [], null, 100, 'stock', ['kit_billet_intake', 'kit_tube_front', 'kit_forged_stroker']);
  assert.ok(masterCar.power > baseCar.power * 1.14, `Expected Masterwork power boost (${baseCar.power} -> ${masterCar.power})`);
  assert.equal(masterCar.weight, baseCar.weight - 120);
  assert.equal(masterCar.redline, baseCar.redline + 400);
});

test('modes, secret race & dailyChallenges: ghost removed, all race modes valid, and secret vault persists', async () => {
  const { getAllChallenges } = await import('../dailyChallenges.js');
  const challenges = getAllChallenges();
  assert.ok(!challenges.some((c) => c.id === 'ghost_racer'), 'ghost_racer daily challenge should be removed');
  assert.ok(challenges.some((c) => c.id === 'roll_king'), 'roll_king daily challenge should exist');

  // Verify distance modes have distinct real distances and speed modes have valid targets
  assert.ok(racesData.eighthmile.distance_km < racesData.quartermile.distance_km);
  assert.ok(racesData.quartermile.distance_km < racesData.halfmile.distance_km);
  assert.ok(racesData.halfmile.distance_km < racesData.topspeed.distance_km);
  assert.equal(racesData.zero100.target_speed_kmh, 100);
  assert.equal(racesData.zero200.target_speed_kmh, 200);
  assert.equal(racesData.roll.start_speed_kmh, 60);
  assert.equal(racesData.roll.target_speed_kmh, 100);

  // Secret race persistence
  assert.equal(save.getSecretRaceUnlocked(), false);
  save.setSecretRaceUnlocked(true);
  assert.equal(save.getSecretRaceUnlocked(), true);
});

test('CarPhysics: framerate-independent parity (60 FPS vs 20 FPS) and mobile-friendly redline shift window', async () => {
  const stats = buildCar(partsData, 1, 1, []);

  // Run identical 3.0-second acceleration at 60 FPS (16.6667ms) vs 20 FPS (50ms)
  const car60 = { x: 0 };
  const p60 = new CarPhysics(null, car60, { ...stats });
  p60.setThrottle(1);
  for (let i = 0; i < 180; i++) {
    p60.update(1000 / 60);
    if (p60.rpm >= p60.redline * 0.90) p60.shiftUp();
  }

  const car20 = { x: 0 };
  const p20 = new CarPhysics(null, car20, { ...stats });
  p20.setThrottle(1);
  for (let i = 0; i < 60; i++) {
    p20.update(50);
    if (p20.rpm >= p20.redline * 0.90) p20.shiftUp();
  }

  const speedDiffRatio = Math.abs(p60.speed - p20.speed) / Math.max(1, p60.speed);
  const distDiffRatio = Math.abs(p60.distanceTraveled - p20.distanceTraveled) / Math.max(1, p60.distanceTraveled);
  assert.ok(speedDiffRatio < 0.015, `Expected 60 FPS vs 20 FPS speed parity < 1.5%, got ${(speedDiffRatio * 100).toFixed(2)}%`);
  assert.ok(distDiffRatio < 0.015, `Expected 60 FPS vs 20 FPS distance parity < 1.5%, got ${(distDiffRatio * 100).toFixed(2)}%`);

  // Shifting right at redline (0.985 * redline) should award 'perfect' so touch latency doesn't punish players
  const carRedline = { x: 0 };
  const pRedline = new CarPhysics(null, carRedline, { ...stats });
  pRedline.setThrottle(1);
  pRedline.rpm = pRedline.redline * 0.985;
  assert.equal(pRedline.shiftUp(), true);
  assert.equal(pRedline.lastShiftQuality, 'perfect');

  // Verify touchControls module parses cleanly
  const { default: TouchControls } = await import('../touchControls.js');
  assert.equal(typeof TouchControls, 'function');
});

import { SecretSequence, hashCode } from '../secretVault.js';
import { getRank, streakBonus, RANKS } from '../ranks.js';

test('Secret vault: accepts the documented codes, ignores wrong input and slow input, hides plaintext', () => {
  const feed = (seq, str, step = 100) => {
    let hit = false;
    let t = 1000;
    for (const c of str) { hit = seq.push(c, t) || hit; t += step; }
    return hit;
  };
  assert.ok(feed(new SecretSequence(), 'goldvan'));
  assert.ok(feed(new SecretSequence(), 'mlrrm'));
  assert.ok(feed(new SecretSequence(), 'xxgoldvan'), 'code may follow stray input');
  assert.ok(!feed(new SecretSequence(), 'goldvab'));
  assert.ok(!feed(new SecretSequence(), 'goldvan', 3000), 'too slow between inputs resets');
  assert.notEqual(hashCode('goldvan'), hashCode('goldvam'));
  const src = fs.readFileSync(path.join(ROOT, 'secretVault.js'), 'utf8');
  assert.ok(!src.includes('goldvan') && !src.includes('mlrrm'), 'codes must not appear in source');
  const menu = fs.readFileSync(path.join(ROOT, 'scenes', 'MenuScene.js'), 'utf8');
  assert.ok(!menu.includes("'???'"), 'no visible mystery badge on the menu');
});

test('Ranks and win-streak bonus', () => {
  assert.equal(getRank(0).rank.id, 'rookie');
  assert.equal(getRank(499).rank.id, 'local');
  assert.equal(getRank(500).rank.id, 'pro');
  assert.equal(getRank(99999).rank.id, RANKS[RANKS.length - 1].id);
  assert.equal(getRank(99999).next, null);
  assert.ok(getRank(125).progress > 0 && getRank(125).progress < 1);
  assert.equal(streakBonus(2), 0);
  assert.ok(Math.abs(streakBonus(3) - 0.05) < 1e-9);
  assert.equal(streakBonus(50), 0.25);
});

test('Launch Lab scene, new modules and new achievements are wired up', () => {
  const main = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['scenes/LaunchLabScene.js', 'secretVault.js', 'ranks.js']) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), f);
    assert.ok(sw.includes(`./${f}`), `${f} must be in service worker cache`);
  }
  assert.ok(main.includes('LaunchLabScene'));
  for (const id of ['vault_cracker', 'rank_legend']) {
    assert.ok(ACHIEVEMENTS.some((a) => a.id === id), id);
  }
  assert.ok(checkAchievementConditions('vault_cracker', { secretFound: true }));
  assert.ok(!checkAchievementConditions('vault_cracker', { secretFound: false }));
});

import { hasCarStyle, CAR_STYLE_KEYS } from '../carSprites.js';
import { BODY_STYLES } from '../chassis.js';
import { BARN_FINDS } from '../barnFinds.js';
import { getEngineSignature, engineTag } from '../engineSignatures.js';

test('Story mode: 16 chapters across 3 acts with valid races, rising REP gates and story text', () => {
  const series = racesData.career.series;
  assert.ok(series.length >= 16);
  const ids = new Set();
  let lastRep = -1;
  for (const stage of series) {
    assert.ok(!ids.has(stage.id), `duplicate stage ${stage.id}`);
    ids.add(stage.id);
    assert.ok(racesData[stage.race] && stage.race !== 'career', `${stage.id} race ${stage.race} must exist`);
    assert.ok(stage.requiredRep >= lastRep, `${stage.id} requiredRep must not decrease`);
    lastRep = stage.requiredRep;
    for (const f of ['name', 'act', 'rival', 'story', 'objective']) assert.ok(stage[f], `${stage.id}.${f}`);
    assert.ok(stage.reward > 0 && stage.repReward > 0);
  }
  assert.equal(new Set(series.map((s) => s.act)).size, 3);
  assert.ok(racesData.mile && racesData.zero60);
});

test('Car models: every real-car replica style and every body style has a renderer', () => {
  for (const id of ['gnx', 'r32', 'supra', 'cuda', 'f40', 'ae86']) {
    assert.ok(hasCarStyle(id), `${id} renderer`);
    assert.ok(CAR_STYLE_KEYS.includes(id));
    assert.ok(BODY_STYLES.some((b) => b.id === id), `${id} selectable in garage`);
  }
  for (const b of BODY_STYLES) assert.ok(hasCarStyle(b.id), `body style ${b.id}`);
  for (const barn of BARN_FINDS) assert.ok(hasCarStyle(barn.bodyStyle), `barn ${barn.id}`);
  const styles = Object.fromEntries(BARN_FINDS.map((b) => [b.id, b.bodyStyle]));
  assert.equal(styles.barn_gnx, 'gnx');
  assert.equal(styles.barn_r32, 'r32');
  assert.equal(styles.barn_supra, 'supra');
  assert.equal(styles.barn_cuda, 'cuda');
  assert.equal(styles.barn_f40, 'f40');
});

test('Engine signatures: every engine gets a badge tag and signature overrides are well-formed', () => {
  for (const e of partsData.engines) {
    const sig = getEngineSignature(e);
    assert.ok(sig.tag && sig.tag.length <= 12, `engine ${e.id} tag "${sig.tag}"`);
  }
  assert.equal(getEngineSignature({ id: 18, name: 'x' }).tag, 'RB26DETT');
  assert.equal(engineTag('Honda K20A'), 'K20A');
  assert.equal(engineTag('Lexus IS F - 2UR-GSE'), '2UR-GSE');
});

import { getSignaturePaint, SIGNATURE_PAINT } from '../signaturePaint.js';

test('Signature paint: real-named cars default to their factory colour', () => {
  for (const id of Object.keys(SIGNATURE_PAINT)) {
    assert.ok(partsData.cars.some((c) => c.id === Number(id)), `car ${id} exists`);
  }
  assert.equal(getSignaturePaint(22), 0xfacc15);
  assert.equal(getSignaturePaint(1), null);
});
