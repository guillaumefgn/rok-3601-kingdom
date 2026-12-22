const MUSIC_LEVEL = 0.43;
const LIMITER_THRESHOLD = -9;
const LIMITER_RATIO = 12;
const CEILING = 0.86;
const LINEAR_RANGE = 0.6;
const CLIPPER_HEADROOM = 2;

/** Transparent below LINEAR_RANGE, then bends towards CEILING, which no sample can exceed. */
function createSoftClipper(ctx) {
  const curve = new Float32Array(4097);
  for (let i = 0; i < curve.length; i++) {
    const input = (i / 2048 - 1) * CLIPPER_HEADROOM;
    const level = Math.abs(input);
    const span = CEILING - LINEAR_RANGE;
    const output = level <= LINEAR_RANGE ? level : LINEAR_RANGE + span * Math.tanh((level - LINEAR_RANGE) / span);
    curve[i] = Math.sign(input) * output;
  }
  const clipper = ctx.createWaveShaper();
  clipper.curve = curve;
  const input = ctx.createGain();
  input.gain.value = 1 / CLIPPER_HEADROOM;
  input.connect(clipper);
  return { input, output: clipper };
}

/** Web Audio compressors boost their output by a built-in amount: this is its inverse. */
function makeupCompensation(threshold, ratio) {
  const fullScaleGain = threshold / ratio - threshold;
  return 10 ** ((-0.6 * fullScaleGain) / 20);
}

function createLimiter(ctx) {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = LIMITER_THRESHOLD;
  limiter.ratio.value = LIMITER_RATIO;
  limiter.knee.value = 0;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.18;
  return limiter;
}

export function createMixer(ctx) {
  const music = ctx.createGain();
  music.gain.value = MUSIC_LEVEL;
  const duck = ctx.createGain();
  const effects = ctx.createGain();
  const master = ctx.createGain();
  const limiter = createLimiter(ctx);
  const compensation = ctx.createGain();
  compensation.gain.value = makeupCompensation(LIMITER_THRESHOLD, LIMITER_RATIO);
  const clipper = createSoftClipper(ctx);

  music.connect(duck).connect(master);
  effects.connect(master);
  master.connect(limiter).connect(compensation).connect(clipper.input);
  clipper.output.connect(ctx.destination);

  let deepestDuck = { level: 1, end: 0 };

  function duckMusic(level, seconds) {
    const now = ctx.currentTime;
    // A hit during a fanfare must not bring the music back early.
    if (now < deepestDuck.end && level > deepestDuck.level) return;
    deepestDuck = { level, end: now + seconds };
    duck.gain.cancelScheduledValues(now);
    duck.gain.setTargetAtTime(level, now, 0.06);
    duck.gain.setTargetAtTime(1, now + seconds, 0.5);
  }

  function setMuted(muted) {
    master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02);
  }

  return { music, effects, duckMusic, setMuted };
}
