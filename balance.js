// balance.js
// This script simulates a quarter‑mile (402.3 m) for each car in the game
// using the stock parts and with **all** upgrades installed.  It prints a
// table with the elapsed times.
//
// Usage:
//   node balance.js
//
// The simulation uses the same physics model that the game uses.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCar } from './carBuilder.js';
import { CarPhysics } from './physics.js';

// Load data
const directory = path.dirname(fileURLToPath(import.meta.url));
const partsData = JSON.parse(fs.readFileSync(path.join(directory, 'data', 'parts.json'), 'utf8'));

// Helper to simulate a quarter‑mile.
function simulate(carId, engineId, upgrades = []) {
  const stats = buildCar(partsData, carId, engineId, upgrades);
  const car = { x: 0 };
  const physics = new CarPhysics(null, car, stats);
  physics.setThrottle(1); // full throttle
  if (stats.turbo) physics.setTurbo(stats.turbo);
  if (stats.nitrous) {
    physics.setNitrous(stats.nitrous);
    physics.activateNitrous();
  }

  const distance = 402.3; // meters
  let time = 0;
  const dt = 16; // ms per tick (~60Hz)
  while (car.x < distance && time < 30000) { // safety 30s cap
    if (physics.rpm >= physics.redline * 0.92 && physics.gearIndex < physics.gearRatios.length - 1) {
      physics.shiftUp();
    }
    physics.update(dt);
    time += dt;
  }
  return time / 1000; // seconds
}

// Simulation parameters
const carIds = partsData.cars.map(c => c.id);
const allUpgrades = partsData.upgrades;

// Run simulations
const results = [];
for (const carId of carIds) {
  const car = partsData.cars.find((definition) => definition.id === carId);
  const engineId = car.defaultEngine;
  const stockTime = simulate(carId, engineId, []);
  const upgradedTime = simulate(carId, engineId, allUpgrades);
  results.push({ carId, stockTime, upgradedTime });
}

// Print a nice table
console.log('Quarter‑mile simulation results (seconds)');
console.log('-------------------------------------------------');
console.log('| Car | Stock | All Upgrades |');
console.log('-------------------------------------------------');
for (const r of results) {
  const carName = partsData.cars.find(c => c.id === r.carId).name;
  console.log(`| ${carName.padEnd(4)} | ${r.stockTime.toFixed(2)} | ${r.upgradedTime.toFixed(2)} |`);
}
console.log('-------------------------------------------------');
