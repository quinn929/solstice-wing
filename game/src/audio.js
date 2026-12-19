export function createAudio() {
  let ctx = null;
  let muted = false;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let stallCooldown = 0;

  function ensureStarted() {
    if (ctx || muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 68;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;

      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();

      // Filtered white noise for wind rush
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 480;
      windFilter.Q.value = 0.8;

      windGain = ctx.createGain();
      windGain.gain.value = 0.0;

      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      noise.start();
    } catch {
      ctx = null;
    }
  }

  function setMuted(val) {
    muted = Boolean(val);
    if (ctx && engineGain && windGain) {
      if (muted) {
        engineGain.gain.value = 0;
        windGain.gain.value = 0;
      }
    }
  }

  function toggleMute() {
    setMuted(!muted);
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function playTone(freq, duration, type = 'triangle', vol = 0.12, delay = 0) {
    if (!ctx || muted) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playRing() {
    playTone(587.33, 0.18, 'triangle', 0.14, 0);
    playTone(880.0, 0.28, 'sine', 0.14, 0.08);
  }

  function playTouchdown(hard) {
    playTone(hard ? 110 : 165, 0.16, 'sawtooth', hard ? 0.16 : 0.08, 0);
  }

  function playCrash() {
    playTone(85, 0.45, 'sawtooth', 0.22, 0);
    playTone(55, 0.55, 'square', 0.16, 0.06);
  }

  function update(sim, active, dt) {
    if (!ctx || muted || !active) {
      if (engineGain) engineGain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
      return;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const fuelOn = sim.fuel > 0 ? 1 : 0;
    engineOsc.frequency.value = 54 + sim.throttle * 74 + sim.speed * 0.25;
    engineGain.gain.value = fuelOn * (0.028 + sim.throttle * 0.048);
    windGain.gain.value = Math.min(0.055, (sim.speed / 95) * 0.048);

    stallCooldown = Math.max(0, stallCooldown - dt);
    if (sim.stallWarning && stallCooldown <= 0) {
      playTone(940, 0.09, 'square', 0.08, 0);
      stallCooldown = 0.42;
    }
  }

  return { ensureStarted, toggleMute, isMuted, playRing, playTouchdown, playCrash, update };
}
