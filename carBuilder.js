import { getChassisById } from './chassis.js';
import { computeCompletedAssemblyBonuses } from './partsAssembly.js';

// Synchronous car builder – creates a stats object from parts data
export function buildCar(partsData, carId, engineId, upgrades = [], tuning = null, engineHealth = 100, chassisId = null, completedAssemblyIds = null) {
  const carDef = partsData.cars.find(c => c.id === carId);
  const engineDef = partsData.engines.find(e => e.id === engineId);
  if (!carDef || !engineDef) {
    throw new Error('Invalid car or engine name in buildCar');
  }
  // Base stats derived from selected car and engine
  const stats = {
    power: engineDef.power,
    torque: engineDef.torque ?? engineDef.power * 1.2,
    weight: carDef.weight + engineDef.weight,
    redline: engineDef.redline,
    idleRPM: engineDef.idleRPM ?? 900,
    peakRPM: engineDef.peakRPM ?? Math.round(engineDef.redline * 0.8),
    gearRatios: [...(carDef.gearRatios ?? engineDef.gearRatios ?? [3.5, 2.1, 1.4, 1.0, 0.8])],
    turbo: null, // will hold turbo definition if installed
    traction: carDef.traction ?? 0.75,
  };
  // Apply upgrades in fixed order by slot
  const slotOrder = [
    'intake', 'exhaust', 'ECU', 'engineInternal', 'forcedInduction',
    'fuelSystem', 'engineManagement', 'flywheel', 'transmission',
    'tires', 'weight', 'suspension', 'aero', 'brakes', 'finalDrive', 'nitrous'
  ];
  // Build a map of slot->upgrade (last upgrade per slot wins)
  const upgradeMap = {};
  for (const up of upgrades) {
    if (up.slot) upgradeMap[up.slot] = up;
  }
  for (const slot of slotOrder) {
    const up = upgradeMap[slot];
    if (!up) continue;
    const mods = up.modifiers || {};
    // Power percentage multiplier
    if (mods.power !== undefined) {
      stats.power *= 1 + mods.power;
    }
    // Torque percentage multiplier
    if (mods.torque !== undefined) {
      stats.torque *= 1 + mods.torque;
    }
    // Weight absolute addition (kg)
    if (mods.weight !== undefined) {
      stats.weight += mods.weight;
    }
    // Traction addition (0-1 scale)
    if (mods.traction !== undefined) {
      stats.traction = (stats.traction || 0) + mods.traction;
    }
    // Gear ratio multiplicative (applies to all ratios)
    if (mods.gearRatio !== undefined) {
      stats.gearRatios = stats.gearRatios.map(r => r * (1 + mods.gearRatio));
    }
    // Redline percentage multiplier (rpm)
    if (mods.redline !== undefined) {
      stats.redline = Math.floor(stats.redline * (1 + mods.redline));
    }
    // Nitrous special handling
    if ((slot === 'nitrous' || slot === 'fuelSystem') && mods.powerMultiplier !== undefined) {
      stats.nitrous = {
        powerMultiplier: mods.powerMultiplier,
        duration: mods.duration || 3,
      };
    }
  }
  // Apply installed Chassis Upgrade (weight reduction & launch traction)
  if (chassisId) {
    const chassis = getChassisById(chassisId);
    if (chassis) {
      stats.weight += chassis.weightDelta || 0;
      stats.traction = (stats.traction || 0.75) + (chassis.tractionDelta || 0);
      stats.chassis = chassis;
    }
  }
  // Apply completed Multi-Piece Workbench Masterwork bonuses
  if (Array.isArray(completedAssemblyIds) && completedAssemblyIds.length > 0) {
    const ab = computeCompletedAssemblyBonuses(completedAssemblyIds);
    if (ab.powerPct) stats.power *= 1 + ab.powerPct;
    if (ab.torquePct) stats.torque *= 1 + ab.torquePct;
    if (ab.redlineDelta) stats.redline += ab.redlineDelta;
    if (ab.tractionDelta) stats.traction = Math.min(1.6, (stats.traction || 0.75) + ab.tractionDelta);
    if (ab.weightDelta) stats.weight += ab.weightDelta;
  }
  stats.weight = Math.max(400, stats.weight);
  // Apply tuning overrides if provided
  if (tuning) {
    if (Array.isArray(tuning.gearRatiosOverrides) && tuning.gearRatiosOverrides.length === 5) {
      stats.gearRatios = [...tuning.gearRatiosOverrides];
    }
    if (tuning.finalDriveMultiplier !== undefined) {
      stats.gearRatios = stats.gearRatios.map(r => r * tuning.finalDriveMultiplier);
    }
    if (tuning.tirePressure !== undefined) {
      stats.tirePressure = tuning.tirePressure;
    }
    stats.launchRPM = tuning.launchRPM;
    stats.launchBoost = tuning.launchBoost;
    stats.revLimiter = tuning.revLimiter;
    stats.shiftPoints = tuning.shiftPoints;
    stats.boostPressure = tuning.boostPressure;
    stats.nosDelivery = tuning.nosDelivery;
    stats.fuelMixture = tuning.fuelMixture;
    stats.ignitionTiming = tuning.ignitionTiming;
  }
  stats.engineHealth = engineHealth;
  return stats;
}
