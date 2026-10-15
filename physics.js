export class CarPhysics {
  constructor(scene, car, stats = {}) {
    this.scene = scene;
    this.car = car;
    // Stats (data-driven)
    this.power = stats.power ?? 1000; // kW
    this.weight = stats.weight ?? 1500; // kg
    this.redline = stats.redline ?? 7000; // rpm
    this.gearRatios = stats.gearRatios ?? [3.5, 2.1, 1.4, 1.0, 0.8];
    this.gearIndex = 0;
    this.rpm = 0;
    this.throttle = 0; // 0 to 1
    // Track top speed for race results
    this.topSpeed = 0;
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
    this.throttle = Phaser.Math.Clamp(value, 0, 1);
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
  // Update turbo boost over time according to lag
  updateTurbo(delta) {
    if (!this.turbo) return;
    const deltaSec = delta / 1000;
    this.turboElapsed += deltaSec;
    const boostProgress = Math.min(1, this.turboElapsed / this.turbo.lag);
    this.turboMultiplier = Phaser.Math.Linear(1, this.turbo.powerMultiplier, boostProgress);
  }

  shiftUp() {
    if (this.gearIndex < this.gearRatios.length - 1) {
      this.gearIndex++;
    }
  }

  update(delta) {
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
    // Rev limiter at redline
    this.rpm = Phaser.Math.Clamp(this.rpm, 0, this.redline);
    const gearRatio = this.gearRatios[this.gearIndex];
    let effectivePower = this.power * this.turboMultiplier;
    if (this.nitrousActive && this.nitrous) {
      effectivePower *= this.nitrous.powerMultiplier;
    }
    const speed = (this.rpm / this.redline) * (effectivePower / this.weight) * gearRatio * 200; // units/sec
    // Update top speed
    if (speed > this.topSpeed) this.topSpeed = speed;
    this.car.x += speed * deltaSec;
  }
}

// Removed legacy async buildCar. Use the new synchronous carBuilder.js instead.
