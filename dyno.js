// dyno.js
// Pure dynamometer & quarter-mile telemetry calculator built on top of CarPhysics.
// Used by DynoScene to plot real HP/Torque curves and estimate performance metrics.

import { CarPhysics } from './physics.js';

/**
 * Compute HP and Torque curve samples from idleRPM to effective redline.
 * Matches CarPhysics torque curve and ECU/turbo/wear modifiers.
 */
export function runDynoPull(stats, stepRpm = 200) {
  const idleRPM = stats.idleRPM ?? 900;
  const redline = stats.revLimiter || stats.redline || 7000;
  const basePower = stats.power ?? 250;
  const baseTorque = stats.torque ?? basePower * 1.25;
  const weight = Math.max(400, stats.weight ?? 1400);
  const fuelMixture = stats.fuelMixture ?? 1.0;
  const ignitionTiming = stats.ignitionTiming ?? 0;
  const boostPressure = stats.boostPressure ?? 0;
  const wearMultiplier = stats.wearMultiplier ?? Math.max(0.2, Math.min(1.0, (stats.engineHealth ?? 100) / 100));
  const turboMult = stats.turbo ? stats.turbo.powerMultiplier : 1.0;

  const fuelMod = 1 + (Math.min(1.15, Math.max(0.85, fuelMixture)) - 1.0) * 0.35;
  const timingMod = 1 + Math.max(-5, Math.min(5, ignitionTiming)) * 0.012;
  const boostMod = boostPressure > 0 ? 1 + boostPressure / 45 : 1.0;
  const powerScale = Math.min(1.5, Math.max(0.8, basePower / Math.max(1, baseTorque * 0.8)));

  const samples = [];
  let peakHp = 0;
  let peakHpRpm = idleRPM;
  let peakTorque = 0;
  let peakTorqueRpm = idleRPM;

  for (let rpm = idleRPM; rpm <= redline; rpm += stepRpm) {
    const rpmRatio = Math.max(0, Math.min(1, rpm / redline));
    const torqueCurve = 0.68 + 0.38 * Math.sin(Math.min(1, rpmRatio * 1.15) * Math.PI * 0.78);
    // Spool turbo progressively above 35% RPM on dyno pull
    const spool = stats.turbo ? Math.max(0, Math.min(1, (rpmRatio - 0.25) / 0.4)) : 0;
    const activeTurbo = 1 + (turboMult - 1) * spool;

    const torqueNm = baseTorque * torqueCurve * powerScale * activeTurbo * wearMultiplier * fuelMod * timingMod * boostMod;
    // Mechanical horsepower: HP = (Torque_Nm * RPM) / 7127
    const powerHp = (torqueNm * rpm) / 7127;

    samples.push({
      rpm: Math.round(rpm),
      torqueNm: Math.round(torqueNm),
      powerHp: Math.round(powerHp)
    });

    if (powerHp > peakHp) {
      peakHp = powerHp;
      peakHpRpm = rpm;
    }
    if (torqueNm > peakTorque) {
      peakTorque = torqueNm;
      peakTorqueRpm = rpm;
    }
  }

  const gearRatios = stats.gearRatios ?? [3.5, 2.1, 1.4, 1.0, 0.8];
  const finalDrive = stats.finalDrive ?? 3.7;
  const wheelCircumference = 2 * Math.PI * (stats.wheelRadius ?? 0.33);
  const gearMaxSpeedsKmh = gearRatios.map((ratio) =>
    Math.round((redline / (60 * ratio * finalDrive)) * wheelCircumference * 3.6)
  );

  return {
    samples,
    peakHp: Math.round(peakHp),
    peakHpRpm: Math.round(peakHpRpm),
    peakTorque: Math.round(peakTorque),
    peakTorqueRpm: Math.round(peakTorqueRpm),
    powerToWeight: Math.round((peakHp / (weight / 1000)) * 10) / 10,
    optimalShiftRpm: Math.round(Math.min(redline * 0.96, Math.max(peakHpRpm * 1.04, redline * 0.88))),
    gearMaxSpeedsKmh,
    redline,
    idleRPM
  };
}

/**
 * Simulate an optimal-shift quarter-mile pass using CarPhysics.
 */
export function simulateQuarterMile(stats, useNitrous = false) {
  const car = { x: 0 };
  const physics = new CarPhysics(null, car, { ...stats, pixelsPerMeter: 1 });
  if (stats.turbo) physics.setTurbo(stats.turbo);
  if (stats.nitrous) {
    physics.setNitrous(stats.nitrous);
    if (useNitrous) physics.activateNitrous();
  }
  if (stats.wearMultiplier !== undefined) {
    physics.setWearMultiplier(stats.wearMultiplier);
  }
  physics.setThrottle(1);

  let elapsedMs = 0;
  let zeroToHundredSec = null;
  let split60ftSec = null;
  const dt = 16;

  while (physics.distanceTraveled < 402.3 && elapsedMs < 30000) {
    if (physics.rpm >= (physics.customRevLimiter || physics.redline) * 0.92 && physics.gearIndex < physics.gearRatios.length - 1) {
      physics.shiftUp();
    }
    physics.update(dt);
    elapsedMs += dt;

    if (zeroToHundredSec === null && physics.getSpeedKmh() >= 100) {
      zeroToHundredSec = elapsedMs / 1000;
    }
    if (split60ftSec === null && physics.distanceTraveled >= 18.288) {
      split60ftSec = elapsedMs / 1000;
    }
  }

  return {
    quarterTimeSec: Number((elapsedMs / 1000).toFixed(2)),
    trapSpeedKmh: Math.round(physics.getSpeedKmh()),
    zeroToHundredSec: zeroToHundredSec !== null ? Number(zeroToHundredSec.toFixed(2)) : null,
    split60ftSec: split60ftSec !== null ? Number(split60ftSec.toFixed(2)) : null
  };
}
