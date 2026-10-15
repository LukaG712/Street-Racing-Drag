export class CarPhysics {
  constructor(scene, car, stats = {}) {
    this.scene = scene;
    this.car = car;
    this.power = stats.power ?? 1000; // kW
    this.torque = stats.torque ?? this.power * 1.2; // Nm
    this.weight = stats.weight ?? 1500; // kg
    this.redline = stats.redline ?? 7000; // rpm
    this.traction = Math.min(1, Math.max(0, stats.traction ?? 0.7)); // 0-1 grip factor
    this.gearRatios = stats.gearRatios ?? [3.5, 2.1, 1.4, 1.0, 0.8];
    // Launch tuning
    this.launchRPM = stats.launchRPM ?? 0;
    this.launchBoost = stats.launchBoost ?? 1.0;
    this.customRevLimiter = stats.revLimiter ?? null;
    this.boostPressure = stats.boostPressure ?? 0;
    this.nosDelivery = stats.nosDelivery ?? 1.0;
    if (![this.power, this.torque, this.weight, this.redline].every(Number.isFinite)
      || this.power < 0 || this.torque < 0 || this.weight <= 0 || this.redline <= 0
      || !Array.isArray(this.gearRatios) || this.gearRatios.length === 0
      || !this.gearRatios.every((ratio) => Number.isFinite(ratio) && ratio > 0)) {
      throw new RangeError('Car physics requires valid power, torque, weight, redline, and gear ratios');
    }
    this.gearIndex = 0;
    this.rpm = 0;
    this.throttle = 0; // 0 to 1
    // Track top speed for race results
    this.topSpeed = 0;
    this.speed = 0;
    // Turbo related
    this.turboMultiplier = 1.0;
    this.turbo = null; // will hold turbo definition
    this.turboElapsed = 0; // time since turbo engaged
    // Nitrous related
    this.nitrous = null; // nitrous definition
    this.nitrousActive = false;
    this.nitrousTimer = 0;
  }

  setThrottle(value) {
    if (!Number.isFinite(value)) {
      throw new TypeError('Throttle must be a finite number');
    }
    this.throttle = Math.max(0, Math.min(1, value));
  }
  // Attach a turbo to the physics instance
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
    if (!this.nitrous) return;
    if (this.nitrousActive) return;
    this.nitrousActive = true;
    this.nitrousTimer = 0;
  }
  deactivateNitrous() {
    this.nitrousActive = false;
    this.nitrousTimer = 0;
  }
  reset() {
    this.gearIndex = 0;
    this.rpm = this.launchRPM || 0;
    this.throttle = 0;
    this.topSpeed = 0;
    this.speed = 0;
    this.turboMultiplier = this.launchBoost || 1;
    this.turboElapsed = 0;
    this.deactivateNitrous();
  }
  // Update turbo boost over time according to lag
  updateTurbo(delta) {
    if (!this.turbo) return;
    const deltaSec = delta / 1000;
    this.turboElapsed += deltaSec;
    const boostProgress = Math.min(1, this.turboElapsed / Math.max(this.turbo.lag, Number.EPSILON));
    this.turboMultiplier = 1 + (this.turbo.powerMultiplier - 1) * boostProgress;
  }

  shiftUp() {
    if (this.gearIndex < this.gearRatios.length - 1) {
      this.gearIndex++;
    }
  }

  update(delta) {
    if (!Number.isFinite(delta) || delta < 0) {
      throw new RangeError('Physics delta must be a finite, non-negative number');
    }
    const deltaSec = delta / 1000;
    this.updateTurbo(delta);
    // Nitrous timer
    if (this.nitrousActive && this.nitrous) {
      this.nitrousTimer += deltaSec;
      if (this.nitrousTimer >= this.nitrous.duration) {
        this.deactivateNitrous();
      }
    }
    // RPM change
    if (this.throttle > 0) {
      this.rpm += this.throttle * 5000 * deltaSec; // accelerate
    } else {
      this.rpm -= 2000 * deltaSec; // decelerate
    }
    // Rev limiter at redline (or custom limit)
    const effectiveRedline = this.customRevLimiter || this.redline;
    this.rpm = Math.max(0, Math.min(effectiveRedline, this.rpm));
    const gearRatio = this.gearRatios[this.gearIndex];
    let effectivePower = this.power * this.turboMultiplier;
    // Manual boost pressure adds to turbo multiplier
    if (this.boostPressure > 0) {
      effectivePower *= (1 + this.boostPressure / 30);
    }
    if (this.nitrousActive && this.nitrous) {
      effectivePower *= (1 + (this.nitrous.powerMultiplier - 1) * this.nosDelivery);
    }
    // Traction limits effective power (wheelspin at launch)
    const tractionLimitedPower = effectivePower * this.traction;
    // Torque contributes to low-RPM acceleration (more punch off the line)
    const torqueBoost = 1 + 0.4 * (this.torque / this.power) * (1 - this.rpm / this.redline);
    const speed = (this.rpm / this.redline) * (tractionLimitedPower * torqueBoost / this.weight) * gearRatio * 200; // units/sec
    this.speed = speed;
    // Update top speed
    if (speed > this.topSpeed) this.topSpeed = speed;
    this.car.x += speed * deltaSec;
  }
}

// Removed legacy async buildCar. Use the new synchronous carBuilder.js instead.
