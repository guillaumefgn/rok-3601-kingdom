const SILENCE = 0.0001;

/** Percussive gain: quick attack, then exponential decay to silence. */
function createHitEnvelope(ctx, destination, { start, duration, peak, attack = 0.002 }) {
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(SILENCE, start);
  envelope.gain.exponentialRampToValueAtTime(peak, start + attack);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, start + duration);
  envelope.connect(destination);
  return envelope;
}

function glide(param, from, to, start, seconds) {
  param.setValueAtTime(from, start);
  if (to !== from) param.exponentialRampToValueAtTime(to, start + seconds);
}

export function playTone(ctx, destination, { type = "sine", from, to = from, glideTime, start = 0, duration, peak, attack }) {
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  glide(oscillator.frequency, from, to, start, glideTime ?? duration);
  oscillator.connect(createHitEnvelope(ctx, destination, { start, duration, peak, attack }));
  oscillator.start(start);
  oscillator.stop(start + duration);
}

export function playNoise(ctx, destination, noise, { filter = "bandpass", from, to = from, q = 0.8, start = 0, duration, peak, attack }) {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const shape = ctx.createBiquadFilter();
  shape.type = filter;
  shape.Q.value = q;
  glide(shape.frequency, from, to, start, duration);
  source.connect(shape).connect(createHitEnvelope(ctx, destination, { start, duration, peak, attack }));
  source.start(start, Math.random());
  source.stop(start + duration);
}

/** Smooth saturation: adds warmth and keeps the peaks under control. */
export function createSaturation(ctx, drive) {
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i / 512) - 1) * drive) / Math.tanh(drive);
  shaper.curve = curve;
  return shaper;
}

/** Parallel band-passes that turn a raw saw into a vowel. */
export function createVowel(ctx, destination, formants) {
  const input = ctx.createGain();
  for (const { frequency, gain, q } of formants) {
    const formant = ctx.createBiquadFilter();
    formant.type = "bandpass";
    formant.frequency.value = frequency;
    formant.Q.value = q;
    const level = ctx.createGain();
    level.gain.value = gain;
    input.connect(formant).connect(level).connect(destination);
  }
  return input;
}

export function createReverb(ctx, destination, hall, amount) {
  const convolver = ctx.createConvolver();
  convolver.buffer = hall;
  const level = ctx.createGain();
  level.gain.value = amount;
  convolver.connect(level).connect(destination);
  return convolver;
}
