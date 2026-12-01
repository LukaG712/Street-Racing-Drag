// Procedural Web Audio Engine Sound Synthesizer
// Generates dynamic engine audio based on cylinder count, RPM, throttle load, boost, and layout.

function createNoiseBuffer(ctx) {
  const bufferSize = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function createSoftClipCurve(k = 16) {
  const samples = 1024;
  const curve = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}

export class EngineAudio {
  constructor(audioContext = null) {
    this.ctx = audioContext || (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
      ? new (window.AudioContext || window.webkitAudioContext)()
      : null);
    this.isRunning = false;
    this.cylinders = 4;
    this.engineType = 'I4';
    this.idleRPM = 900;
    this.redline = 7200;
    this.prevThrottle = 0;
    this.prevTurbo = 1.0;
    this.limiterTimer = 0;
    this.limiterCut = false;
    this.noiseBuffer = null;
  }

  setEngineConfig(config = {}) {
    this.cylinders = config.cylinders || 4;
    this.engineType = config.type || 'I4';
    this.idleRPM = config.idleRPM || 850;
    this.redline = config.redline || 7000;
  }

  start() {
    if (!this.ctx || this.isRunning) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.noiseBuffer = createNoiseBuffer(this.ctx);

    // Master gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.20, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    // Resonant lowpass filter
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    let q = 4.2;
    if (['V10', 'V12', 'Flat-6'].includes(this.engineType)) q = 5.2; // High singing acoustic howl
    else if (['V8', 'V8-Turbo', 'W16'].includes(this.engineType)) q = 2.8; // Deep bass thrum
    else if (this.engineType === 'Flat-Plane-V8') q = 4.8; // Exotic sharp rasp
    this.filter.Q.value = q;
    this.filter.connect(this.masterGain);

    // Soft saturation waveshaper for exhaust rasp
    this.shaper = this.ctx.createWaveShaper();
    this.shaper.curve = createSoftClipCurve(18);
    this.shaper.oversample = '2x';
    this.shaper.connect(this.filter);

    // Limiter / clutch shift gate
    this.limiterGain = this.ctx.createGain();
    this.limiterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
    this.limiterGain.connect(this.shaper);

    // Main cylinder firing pulse oscillator
    this.mainOsc = this.ctx.createOscillator();
    this.mainOsc.type = 'sawtooth';
    this.mainGain = this.ctx.createGain();
    this.mainGain.gain.value = 0.55;
    this.mainOsc.connect(this.mainGain);
    this.mainGain.connect(this.limiterGain);

    // Sub-harmonic oscillator for low-end rumble or harmonic overtones
    this.subOsc = this.ctx.createOscillator();
    const isV8Crossplane = ['V8', 'V8-Turbo', 'W16'].includes(this.engineType);
    this.subOsc.type = isV8Crossplane ? 'sawtooth' : 'triangle';
    this.subGain = this.ctx.createGain();
    this.subGain.gain.value = isV8Crossplane ? 0.45 : (this.engineType === 'Flat-Plane-V8' ? 0.15 : 0.22);
    this.subOsc.connect(this.subGain);
    this.subGain.connect(this.limiterGain);

    // Turbo whistle
    this.turboOsc = this.ctx.createOscillator();
    this.turboOsc.type = 'sine';
    this.turboFilter = this.ctx.createBiquadFilter();
    this.turboFilter.type = 'bandpass';
    this.turboFilter.Q.value = 8;
    this.turboGain = this.ctx.createGain();
    this.turboGain.gain.value = 0.0;
    this.turboOsc.connect(this.turboFilter);
    this.turboFilter.connect(this.turboGain);
    this.turboGain.connect(this.masterGain);

    const now = this.ctx.currentTime;
    this.mainOsc.start(now);
    this.subOsc.start(now);
    this.turboOsc.start(now);
    this.isRunning = true;
  }

  update(rpm = 0, throttle = 0, turboMultiplier = 1.0, deltaMs = 16) {
    if (!this.isRunning || !this.ctx) return;
    const now = this.ctx.currentTime;
    const clampedThrottle = Math.max(0, Math.min(1, throttle));
    const effectiveRPM = Math.max(this.idleRPM, rpm);

    // Fundamental firing frequency f:
    let firingFreq = (effectiveRPM * this.cylinders) / 120;
    if (this.engineType === '4-Rotor') {
      firingFreq = (effectiveRPM * 4) / 60; // 4 firings per e-shaft rev
    } else if (this.engineType === 'Rotary') {
      firingFreq = (effectiveRPM * 3) / 60;
    }

    this.mainOsc.frequency.setTargetAtTime(Math.max(20, firingFreq), now, 0.025);
    // Sub-harmonic: crossplane V8 rumble at f/2, boxer rumble beats, or octave lower
    const subRatio = this.engineType === 'Boxer-4' ? 0.49 : 0.5;
    this.subOsc.frequency.setTargetAtTime(Math.max(10, firingFreq * subRatio), now, 0.025);

    // Dynamic exhaust cutoff opens with throttle load
    const idleCutoff = 300 + (effectiveRPM / this.redline) * 260;
    const topCutoff = (['V10', 'V12', 'Flat-Plane-V8', '4-Rotor'].includes(this.engineType) ? 2600 : 1800)
      + (effectiveRPM / this.redline) * 2000;
    const targetCutoff = idleCutoff + (topCutoff - idleCutoff) * clampedThrottle;
    this.filter.frequency.setTargetAtTime(targetCutoff, now, 0.03);

    // Dynamic load volume
    const loadVol = 0.35 + clampedThrottle * 0.55;
    this.mainGain.gain.setTargetAtTime(loadVol * 0.55, now, 0.02);

    // Turbo whistle
    if (turboMultiplier > 1.02) {
      const boostLevel = Math.min(1, turboMultiplier - 1);
      const whistleFreq = 1800 + (effectiveRPM / this.redline) * 1400;
      this.turboOsc.frequency.setTargetAtTime(whistleFreq, now, 0.04);
      this.turboFilter.frequency.setTargetAtTime(whistleFreq, now, 0.04);
      this.turboGain.gain.setTargetAtTime(boostLevel * clampedThrottle * 0.12, now, 0.05);
    } else {
      this.turboGain.gain.setTargetAtTime(0, now, 0.05);
    }

    // BOV on sudden throttle release
    if (this.prevThrottle > 0.6 && clampedThrottle === 0 && this.prevTurbo > 1.1) {
      this.triggerBlowOff();
    }

    // Rev limiter ignition cut at redline
    if (rpm >= this.redline * 0.985) {
      this.limiterTimer += deltaMs / 1000;
      if (this.limiterTimer >= 0.045) { // ~22 Hz limiter bounce
        this.limiterTimer = 0;
        this.limiterCut = !this.limiterCut;
        this.limiterGain.gain.setValueAtTime(this.limiterCut ? 0.08 : 1.0, now);
        if (this.limiterCut) this.triggerBackfirePop();
      }
    } else {
      this.limiterTimer = 0;
      this.limiterGain.gain.setTargetAtTime(1.0, now, 0.02);
    }

    this.prevThrottle = clampedThrottle;
    this.prevTurbo = turboMultiplier;
  }

  shiftUp() {
    if (!this.isRunning || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.limiterGain.gain.setValueAtTime(0.2, now);
    this.limiterGain.gain.linearRampToValueAtTime(1.0, now + 0.09);
    if (this.prevThrottle > 0.7) {
      this.triggerBackfirePop();
    }
  }

  triggerBackfirePop() {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.07);
  }

  triggerBlowOff() {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.35);
    filter.Q.value = 3.0;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.36);
  }

  stop() {
    if (!this.isRunning || !this.ctx) return;
    this.isRunning = false;
    const oldMain = this.mainOsc;
    const oldSub = this.subOsc;
    const oldTurbo = this.turboOsc;
    const oldGain = this.masterGain;
    this.mainOsc = null;
    this.subOsc = null;
    this.turboOsc = null;
    this.masterGain = null;
    try {
      const now = this.ctx.currentTime;
      if (oldGain) {
        oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), now);
        oldGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      }
      setTimeout(() => {
        try {
          if (oldMain) oldMain.stop();
          if (oldSub) oldSub.stop();
          if (oldTurbo) oldTurbo.stop();
        } catch (_) {}
      }, 90);
    } catch (_) {}
  }
}
