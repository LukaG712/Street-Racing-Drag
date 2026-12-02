export class CarPhysics {
  constructor(scene, car, stats = {}) {
    this.scene = scene;
    this.car = car;
    this.power = stats.power ?? 250; // HP
    this.torque = stats.torque ?? this.power * 1.25; // Nm
    this.weight = stats.weight ?? 1400; // kg
    this.redline = stats.redline ?? 7000; // rpm
    this.idleRPM = stats.idleRPM ?? 900; // rpm
    this.peakRPM = stats.peakRPM ?? Math.round(this.redline * 0.78);
    this.traction = Math.min(1.5, Math.max(0.1, stats.traction ?? 0.75)); // grip factor
    this.gearRatios = stats.gearRatios ?? [3.5, 2.1, 1.4, 1.0, 0.8];
    this.finalDrive = stats.finalDrive ?? 3.7;
    this.wheelRadius = stats.wheelRadius ?? 0.33; // meters
    this.pixelsPerMeter = stats.pixelsPerMeter ?? 1; // 1 for meter-space sims (balance.js)

    // Launch & ECU tuning
    this.launchRPM = stats.launchRPM ?? 0;
    this.launchBoost = stats.launchBoost ?? 1.0;
    this.customRevLimiter = stats.revLimiter ?? null;
    this.boostPressure = stats.boostPressure ?? 0;
    this.nosDelivery = stats.nosDelivery ?? 1.0;
    this.tirePressure = stats.tirePressure ?? 32; // PSI (lower = slightly better launch grip)
    this.fuelMixture = stats.fuelMixture ?? 1.0; // 0.85-1.15
    this.ignitionTiming = stats.ignitionTiming ?? 0; // -5 to +5 deg
    this.shiftPoints = stats.shiftPoints ?? null;

    if (
      ![this.power, this.torque, this.weight, this.redline].every(Number.isFinite) ||
      this.power < 0 ||
      this.torque < 0 ||
      this.weight <= 0 ||
      this.redline <= 0 ||
      !Array.isArray(this.gearRatios) ||
      this.gearRatios.length === 0 ||
      !this.gearRatios.every((ratio) => Number.isFinite(ratio) && ratio > 0)
    ) {
      throw new RangeError('Car physics requires valid power, torque, weight, redline, and gear ratios');
    }

    this.gearIndex = 0;
    this.rpm = this.idleRPM;
    this.throttle = 0; // 0 to 1
    this.speed = 0; // m/s
    this.topSpeed = 0; // m/s
    this.wheelspin = 0; // 0 to 1
    this.shiftTimer = 0; // brief clutch engagement window
    this.lastShiftQuality = null; // 'perfect' | 'good' | 'early' | 'late'

    // Turbo related
    this.turboMultiplier = 1.0;
    this.turbo = null;
    this.turboElapsed = 0;

    // Nitrous related
    this.nitrous = null;
    this.nitrousActive = false;
    this.nitrousTimer = 0;

    // Temperatures (°F)
    this.oilTemp = 185;
    this.transTemp = 175;
    this.engineTemp = 190;

    // Parts wear multiplier (0.2-1.0, 1 = new)
    this.wearMultiplier = 1.0;

    // Split timing tracking
    this.splitTimes = {};
    this.distanceTraveled = 0; // meters
  }

  setThrottle(value) {
    if (!Number.isFinite(value)) {
      throw new TypeError('Throttle must be a finite number');
    }
    this.throttle = Math.max(0, Math.min(1, value));
  }

  setTurbo(turbo) {
    this.turbo = turbo;
    this.turboMultiplier = 1.0;
    this.turboElapsed = 0;
  }

  setNitrous(nitrous) {
    this.nitrous = nitrous;
    this.nitrousActive = false;
    this.nitrousTimer = 0;
  }

  activateNitrous() {
    if (!this.nitrous || this.nitrousActive) return;
    this.nitrousActive = true;
    this.nitrousTimer = 0;
  }

  deactivateNitrous() {
    this.nitrousActive = false;
    this.nitrousTimer = 0;
  }

  reset() {
    this.gearIndex = 0;
    this.rpm = Math.max(this.idleRPM, this.launchRPM || this.idleRPM);
    this.throttle = 0;
    this.topSpeed = 0;
    this.speed = 0;
    this.wheelspin = 0;
    this.shiftTimer = 0;
    this.lastShiftQuality = null;
    this.turboMultiplier = this.launchBoost || 1.0;
    this.turboElapsed = 0;
    this.deactivateNitrous();
    this.oilTemp = 185;
    this.transTemp = 175;
    this.engineTemp = 190;
    this.splitTimes = {};
    this.distanceTraveled = 0;
  }

  setWearMultiplier(multiplier) {
    this.wearMultiplier = Math.max(0.2, Math.min(1.0, Number(multiplier) || 1.0));
  }

  recordSplit(distanceLabel, distanceMeters, elapsedSec) {
    if (!this.splitTimes[distanceLabel]) {
      this.splitTimes[distanceLabel] = { distance: distanceMeters, time: elapsedSec };
    }
  }

  getSplitTime(distanceLabel) {
    return this.splitTimes[distanceLabel] ?? null;
  }

  updateTurbo(delta) {
    if (!this.turbo) return;
    const deltaSec = delta / 1000;
    if (this.throttle > 0.2) {
      this.turboElapsed += deltaSec * this.throttle;
    } else {
      // Blow-off spool down when off throttle
      this.turboElapsed = Math.max(0, this.turboElapsed - deltaSec * 2.5);
    }
    const boostProgress = Math.min(1, this.turboElapsed / Math.max(this.turbo.lag || 0.5, Number.EPSILON));
    this.turboMultiplier = 1 + (this.turbo.powerMultiplier - 1) * boostProgress;
  }

  shiftUp() {
    if (this.gearIndex >= this.gearRatios.length - 1) return false;

    const effectiveRedline = this.customRevLimiter || this.redline;
    const rpmRatio = this.rpm / effectiveRedline;
    if (rpmRatio >= 0.84 && rpmRatio <= 1.0) {
      this.lastShiftQuality = 'perfect';
    } else if (rpmRatio >= 0.72) {
      this.lastShiftQuality = 'good';
    } else {
      this.lastShiftQuality = 'early';
    }

    const oldRatio = this.gearRatios[this.gearIndex];
    this.gearIndex++;
    const newRatio = this.gearRatios[this.gearIndex];

    // Drop RPM proportionally to the new gear ratio
    this.rpm = Math.max(this.idleRPM, Math.min(effectiveRedline, this.rpm * (newRatio / oldRatio)));
    // Brief shift cut (faster on perfect shifts)
    this.shiftTimer = this.lastShiftQuality === 'perfect' ? 0.04 : 0.09;
    return true;
  }

  shiftDown() {
    if (this.gearIndex <= 0) return false;
    const effectiveRedline = this.customRevLimiter || this.redline;
    const oldRatio = this.gearRatios[this.gearIndex];
    this.gearIndex--;
    const newRatio = this.gearRatios[this.gearIndex];
    this.rpm = Math.max(this.idleRPM, Math.min(effectiveRedline, this.rpm * (newRatio / oldRatio)));
    return true;
  }

  getGearMaxSpeed(gearIndex = this.gearIndex) {
    const effectiveRedline = this.customRevLimiter || this.redline;
    const ratio = this.gearRatios[gearIndex];
    const wheelCircumference = 2 * Math.PI * this.wheelRadius;
    return (effectiveRedline / (60 * ratio * this.finalDrive)) * wheelCircumference;
  }

  getSpeedKmh() {
    return this.speed * 3.6;
  }

  update(delta) {
    if (!Number.isFinite(delta) || delta < 0) {
      throw new RangeError('Physics delta must be a finite, non-negative number');
    }
    const clampedMs = Math.min(delta, 100);
    if (clampedMs === 0) return;

    // Fixed-timestep sub-stepping (<= 16.667ms per slice) so 20-30 FPS mobile runs
    // with 100% identical acceleration, shift timers, and trap speeds as 60-144 FPS PC!
    const MAX_STEP_MS = 16.667;
    let remaining = clampedMs;
    while (remaining > 0) {
      const stepMs = remaining > MAX_STEP_MS ? MAX_STEP_MS : remaining;
      this.stepPhysics(stepMs);
      remaining -= stepMs;
    }
  }

  stepPhysics(delta) {
    const deltaSec = delta / 1000;
    if (deltaSec <= 0) return;

    this.updateTurbo(delta);

    // Nitrous timer
    if (this.nitrousActive && this.nitrous) {
      this.nitrousTimer += deltaSec;
      if (this.nitrousTimer >= this.nitrous.duration) {
        this.deactivateNitrous();
      }
    }

    if (this.shiftTimer > 0) {
      this.shiftTimer = Math.max(0, this.shiftTimer - deltaSec);
    }

    const effectiveRedline = this.customRevLimiter || this.redline;
    const gearRatio = this.gearRatios[this.gearIndex];
    const wheelCircumference = 2 * Math.PI * this.wheelRadius;
    const gearMaxSpeed = this.getGearMaxSpeed(this.gearIndex);

    // Compute torque curve (peaks around 60-80% of redline, tapers smoothly)
    const rpmRatio = Math.max(0, Math.min(1, this.rpm / effectiveRedline));
    const torqueCurve = 0.68 + 0.38 * Math.sin(Math.min(1, rpmRatio * 1.15) * Math.PI * 0.78);

    // Tuning modifiers (fuel mixture & ignition timing)
    const fuelMod = 1 + (Math.min(1.15, Math.max(0.85, this.fuelMixture)) - 1.0) * 0.35;
    const timingMod = 1 + Math.max(-5, Math.min(5, this.ignitionTiming)) * 0.012;
    const powerScale = Math.max(0.5, this.power / Math.max(1, this.torque * 0.8));

    let effectiveTorque = this.torque * torqueCurve * Math.min(1.5, Math.max(0.8, powerScale)) *
      this.turboMultiplier * this.wearMultiplier * fuelMod * timingMod;

    if (this.boostPressure > 0) {
      effectiveTorque *= 1 + this.boostPressure / 45;
    }
    if (this.nitrousActive && this.nitrous) {
      effectiveTorque *= 1 + (this.nitrous.powerMultiplier - 1) * this.nosDelivery;
    }
    if (this.lastShiftQuality === 'perfect' && this.shiftTimer > 0) {
      effectiveTorque *= 1.08;
    }

    // Tire pressure affects traction (optimal around 22-26 PSI for drag launches)
    const tirePressureBonus = Math.max(-0.08, Math.min(0.12, (32 - this.tirePressure) * 0.008));
    const effectiveTraction = Math.max(0.2, this.traction + tirePressureBonus);

    // Drive force at the wheels (N)
    const drivetrainEfficiency = 0.86;
    const atRevLimiter = this.speed >= gearMaxSpeed * 0.995;
    const clutchFactor = this.shiftTimer > 0 ? 0.25 : 1.0;

    let driveForce = 0;
    if (this.throttle > 0 && !atRevLimiter) {
      driveForce = (effectiveTorque * gearRatio * this.finalDrive * drivetrainEfficiency * this.throttle * clutchFactor) / this.wheelRadius;
    }

    // Traction limit & wheelspin
    const maxGripForce = this.weight * 9.81 * effectiveTraction * 1.4;
    if (driveForce > maxGripForce) {
      this.wheelspin = Math.min(1, (driveForce - maxGripForce) / maxGripForce);
      driveForce = maxGripForce * (1 - 0.1 * this.wheelspin);
    } else {
      this.wheelspin = Math.max(0, this.wheelspin - deltaSec * 4);
    }

    // Resistive forces: aero drag + rolling resistance + engine braking
    const aeroDrag = 0.5 * 1.225 * 0.31 * 2.1 * this.speed * this.speed;
    const rollingResistance = this.speed > 0.05 ? 0.014 * this.weight * 9.81 : 0;
    const engineBraking = this.throttle === 0 && this.speed > 0.5 ? 0.04 * this.weight * gearRatio : 0;

    const netForce = driveForce - aeroDrag - rollingResistance - engineBraking;
    const acceleration = netForce / this.weight;

    this.speed = Math.max(0, this.speed + acceleration * deltaSec);
    if (this.speed > gearMaxSpeed && this.throttle > 0) {
      this.speed = gearMaxSpeed;
    }
    if (this.speed > this.topSpeed) {
      this.topSpeed = this.speed;
    }

    // Update RPM from wheel speed (with clutch slip at low launch speed)
    const wheelDrivenRPM = (this.speed / wheelCircumference) * 60 * gearRatio * this.finalDrive;
    if (this.speed < 4 && this.throttle > 0) {
      const targetLaunchRPM = Math.max(this.idleRPM + 1200, this.launchRPM || effectiveRedline * 0.45);
      const clutchBlend = Math.min(1, this.speed / 4);
      const slippedRPM = targetLaunchRPM * (1 - clutchBlend) + wheelDrivenRPM * clutchBlend;
      this.rpm += (Math.max(slippedRPM, wheelDrivenRPM) - this.rpm) * Math.min(1, deltaSec * 12);
    } else if (this.throttle > 0) {
      const slipRpmBoost = this.wheelspin * 700;
      this.rpm = Math.max(this.idleRPM, wheelDrivenRPM + slipRpmBoost);
    } else {
      const coastRPM = Math.max(this.idleRPM, wheelDrivenRPM);
      this.rpm += (coastRPM - this.rpm) * Math.min(1, deltaSec * 8);
    }
    this.rpm = Math.max(this.idleRPM, Math.min(effectiveRedline, this.rpm));

    // Advance distance & car position
    const deltaMeters = this.speed * deltaSec;
    this.distanceTraveled += deltaMeters;
    if (this.car) {
      this.car.x += deltaMeters * this.pixelsPerMeter;
    }

    // Temperature simulation (fixed cooling sign: cools toward operating temp)
    const load = this.throttle * this.turboMultiplier * (this.nitrousActive ? 1.4 : 1.0);
    const oilChange = load * 2.2 - (this.oilTemp - 185) * 0.08;
    this.oilTemp = Math.max(160, Math.min(320, this.oilTemp + oilChange * deltaSec));

    const transChange = load * 1.8 - (this.transTemp - 175) * 0.07;
    this.transTemp = Math.max(150, Math.min(300, this.transTemp + transChange * deltaSec));

    const engChange = load * 2.5 - (this.engineTemp - 190) * 0.09;
    this.engineTemp = Math.max(160, Math.min(340, this.engineTemp + engChange * deltaSec));
  }
}
