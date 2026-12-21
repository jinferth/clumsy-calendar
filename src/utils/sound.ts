const SOUND_KEY = 'clumsy-calendar-sound';

let audioCtx: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundEnabled(on: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  } catch {
    /* ignore */
  }
}

function getCtx(): AudioContext | null {
  if (!isSoundEnabled()) return null;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * durationSec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

/** Realistic gentle paper-tear sound along perforation */
export function playTearSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.34;

  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, dur);

  // Bandpass sweeping slightly up like paper fibers tearing
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(3400, now + dur * 0.7);
  filter.frequency.exponentialRampToValueAtTime(1900, now + dur);
  filter.Q.value = 1.6;

  // High-pass to remove muddy rumble
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 650;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
  // Subtle micro-flutter for perforation teeth
  for (let t = 0.05; t < dur - 0.05; t += 0.032) {
    gain.gain.setValueAtTime(0.1 + Math.random() * 0.06, now + t);
  }
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(hp);
  hp.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + dur);
}

/** Soft airy paper-flip whoosh */
export function playFlipSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.22;

  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, dur);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(520, now);
  filter.frequency.exponentialRampToValueAtTime(1350, now + dur * 0.55);
  filter.frequency.exponentialRampToValueAtTime(480, now + dur);
  filter.Q.value = 1.2;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + dur * 0.4);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + dur);
}

/** Gentle graphite pencil scratch / checkmark sound */
export function playPencilSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.09;

  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, dur);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2400, now);
  filter.Q.value = 2.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + dur);
}

/** Soft watercolor dab / stamp tap */
export function playDabSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.06);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.075);
}

/** Live progressive paper-fiber rip tick proportional to drag velocity */
export function playTearStepSound(speed = 1): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 0.055;
  const clamped = Math.min(2.2, Math.max(0.4, speed));

  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, dur);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1700 + clamped * 900 + Math.random() * 400, now);
  bp.Q.value = 2.1;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.06 + clamped * 0.035, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(bp);
  bp.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + dur);
}

/** Weighty rubber-stamp thump on thick paper */
export function playStampThumpSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(145, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/** Mechanical desktop paper-shredder whir + crunchy strip-cutting sound */
export function playShredderSound(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 1.45;

  // Low mechanical motor hum
  const motor = ctx.createOscillator();
  motor.type = 'sawtooth';
  motor.frequency.setValueAtTime(68, now);
  motor.frequency.linearRampToValueAtTime(84, now + 0.25);
  motor.frequency.linearRampToValueAtTime(62, now + dur);

  const motorLP = ctx.createBiquadFilter();
  motorLP.type = 'lowpass';
  motorLP.frequency.value = 210;

  const motorGain = ctx.createGain();
  motorGain.gain.setValueAtTime(0.001, now);
  motorGain.gain.linearRampToValueAtTime(0.06, now + 0.1);
  motorGain.gain.setValueAtTime(0.055, now + dur - 0.22);
  motorGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  motor.connect(motorLP);
  motorLP.connect(motorGain);
  motorGain.connect(ctx.destination);
  motor.start(now);
  motor.stop(now + dur);

  // Paper-chopping crunch noise
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, dur);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2200, now);
  bp.Q.value = 1.4;

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.001, now);
  for (let t = 0.08; t < dur - 0.15; t += 0.055) {
    nGain.gain.setValueAtTime(0.05 + Math.random() * 0.075, now + t);
  }
  nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

  noise.connect(bp);
  bp.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + dur);
}
