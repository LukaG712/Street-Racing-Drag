// Synchronous car builder – creates a stats object from parts data
export function buildCar(partsData, carId, engineId, upgrades = [], tuning = null, engineHealth = 100) {
  const carDef = partsData.cars.find(c => c.id === carId);
  const engineDef = partsData.engines.find(e => e.id === engineId);
  if (!carDef || !engineDef) {
    throw new Error('Invalid car or engine name in buildCar');
  }
  // Base stats derived from selected car and engine
  const stats = {
    power: engineDef.power,
    weight: carDef.weight + engineDef.weight,
    redline: engineDef.redline,
    gearRatios: carDef.gearRatios ?? engineDef.gearRatios ?? [3.5, 2.1, 1.4, 1.0, 0.8],
    turbo: null, // will hold turbo definition if installed
  };
  // Apply upgrades in fixed order by slot
  const slotOrder = ['intake', 'exhaust', 'ECU', 'tires', 'weight', 'finalDrive', 'nitrous'];
  // Build a map of slot->upgrade
  const upgradeMap = {};
  for (const up of upgrades) {
    if (up.slot) upgradeMap[up.slot] = up;
  }
  for (const slot of slotOrder) {
    const up = upgradeMap[slot];
    if (!up) continue;
    const mods = up.modifiers || {};
    // Power percentage
    if (mods.power !== undefined) {
      stats.power *= 1 + mods.power;
    }
    // Weight absolute addition
    if (mods.weight !== undefined) {
      stats.weight += mods.weight;
    }
    // Traction addition (not used yet)
    if (mods.traction !== undefined) {
      stats.traction = (stats.traction || 0) + mods.traction;
    }
    // Gear ratio multiplicative
    if (mods.gearRatio !== undefined) {
      stats.gearRatios = stats.gearRatios.map(r => r * (1 + mods.gearRatio));
    }
    // Nitro special handling
    if (slot === 'nitrous' && mods.powerMultiplier !== undefined) {
      stats.nitrous = {
        powerMultiplier: mods.powerMultiplier,
        duration: mods.duration || 3,
      };
    }
  }
   // Apply tuning overrides if provided
   if (tuning) {
     if (Array.isArray(tuning.gearRatiosOverrides) && tuning.gearRatiosOverrides.length === 5) {
       stats.gearRatios = tuning.gearRatiosOverrides;
     }
     if (tuning.finalDriveMultiplier !== undefined) {
       stats.gearRatios = stats.gearRatios.map(r => r * tuning.finalDriveMultiplier);
     }
     if (tuning.tirePressure !== undefined) {
       stats.tirePressure = tuning.tirePressure;
     }
   }
   stats.engineHealth = engineHealth;
   return stats;
}
