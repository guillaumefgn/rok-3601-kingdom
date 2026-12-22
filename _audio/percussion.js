import { createSaturation, playNoise, playTone } from "./synthesis.js";

// Overtones of a real drum skin are not harmonic: these ratios are what makes it a drum rather than a bass note.
const SKIN_MODES = [
  { ratio: 1, peak: 1, decay: 1 },
  { ratio: 1.59, peak: 0.5, decay: 0.55 },
  { ratio: 2.14, peak: 0.3, decay: 0.4 },
  { ratio: 2.92, peak: 0.16, decay: 0.25 },
];
const BELL_MODES = [1, 1.47, 2.09, 2.76, 3.9, 5.2];

function playSkin(ctx, destination, { pitch, drop, duration, peak }) {
  for (const mode of SKIN_MODES) {
    playTone(ctx, destination, {
      from: pitch * mode.ratio * drop, to: pitch * mode.ratio, glideTime: 0.07,
      duration: duration * mode.decay, peak: peak * mode.peak,
    });
  }
}

function buildTaiko(ctx, out, { noise }) {
  const body = createSaturation(ctx, 1.8);
  body.connect(out);
  playSkin(ctx, body, { pitch: 76, drop: 1.9, duration: 1.1, peak: 0.6 });
  playNoise(ctx, body, noise, { filter: "lowpass", from: 900, to: 180, duration: 0.28, peak: 0.8 });
  playNoise(ctx, out, noise, { from: 1900, to: 700, q: 0.5, duration: 0.09, peak: 1.1, attack: 0.001 });
}

function buildFrameDrum(ctx, out, { noise }) {
  playSkin(ctx, out, { pitch: 165, drop: 1.25, duration: 0.32, peak: 0.5 });
  playNoise(ctx, out, noise, { from: 2600, to: 1500, q: 0.6, duration: 0.07, peak: 0.35, attack: 0.001 });
}

function buildFieldDrum(ctx, out, { noise }) {
  playSkin(ctx, out, { pitch: 190, drop: 1.4, duration: 0.16, peak: 0.45 });
  playNoise(ctx, out, noise, { from: 3200, to: 2100, q: 0.5, duration: 0.19, peak: 0.6, attack: 0.001 });
}

function buildCrash(ctx, out, { noise }) {
  playNoise(ctx, out, noise, { from: 7500, to: 3800, q: 0.4, duration: 2.1, peak: 0.45 });
  playNoise(ctx, out, noise, { from: 3300, to: 2300, q: 2.5, duration: 1.2, peak: 0.25 });
}

export function playBell(ctx, destination, { pitch, start = 0, duration, peak }) {
  BELL_MODES.forEach((ratio, index) => {
    playTone(ctx, destination, { from: pitch * ratio, start, duration: duration / (1 + index * 0.45), peak: peak / (1 + index * 0.6), attack: 0.001 });
  });
}

function buildAnvil(ctx, out, { noise }) {
  playBell(ctx, out, { pitch: 620, duration: 0.8, peak: 0.3 });
  playNoise(ctx, out, noise, { from: 4200, q: 1, duration: 0.04, peak: 0.4, attack: 0.001 });
}

export const PERCUSSION = {
  taiko: { seconds: 1.15, build: buildTaiko, gain: 0.48, pan: 0, reverb: 0.22 },
  frameDrum: { seconds: 0.35, build: buildFrameDrum, gain: 1.4, pan: 0.3, reverb: 0.25 },
  fieldDrum: { seconds: 0.22, build: buildFieldDrum, gain: 1.7, pan: -0.25, reverb: 0.3 },
  crash: { seconds: 2.15, build: buildCrash, gain: 1.5, pan: 0.15, reverb: 0.25 },
  anvil: { seconds: 0.85, build: buildAnvil, gain: 0.7, pan: -0.35, reverb: 0.45 },
};
