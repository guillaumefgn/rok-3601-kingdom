import { playBell } from "./percussion.js";
import { createReverb, createVowel, createSaturation, playNoise, playTone } from "./synthesis.js";

const GROWL_VOWEL = [
  { frequency: 480, gain: 1.6, q: 3 },
  { frequency: 950, gain: 1.1, q: 4 },
  { frequency: 2300, gain: 0.5, q: 6 },
];

function withHall(ctx, out, { hall }, amount) {
  const input = ctx.createGain();
  input.connect(out);
  input.connect(createReverb(ctx, out, hall, amount));
  return input;
}

/** Rough throat sound: detuned saws through a vowel, shaken by a fast tremolo. */
function playGrowl(ctx, destination, { from, to, start = 0, duration, peak, attack = 0.04, roughness = 32 }) {
  const drive = createSaturation(ctx, 2.5);
  drive.connect(destination);
  const throat = createVowel(ctx, drive, GROWL_VOWEL);
  const tremolo = ctx.createGain();
  tremolo.gain.value = 0.65;
  const shake = ctx.createOscillator();
  shake.frequency.value = roughness;
  const depth = ctx.createGain();
  depth.gain.value = 0.35;
  shake.connect(depth).connect(tremolo.gain);
  shake.start(start);
  shake.stop(start + duration);
  tremolo.connect(throat);
  for (const ratio of [1, 1.014, 0.503]) {
    playTone(ctx, tremolo, { type: "sawtooth", from: from * ratio, to: to * ratio, start, duration, peak, attack });
  }
}

function playImpact(ctx, destination, noise, { pitch, duration, peak, start = 0 }) {
  playTone(ctx, destination, { from: pitch * 2.2, to: pitch, glideTime: 0.08, start, duration, peak });
  playTone(ctx, destination, { from: pitch * 3.4, to: pitch * 1.6, glideTime: 0.06, start, duration: duration * 0.5, peak: peak * 0.5 });
  playNoise(ctx, destination, noise, { filter: "lowpass", from: 1600, to: 200, start, duration: duration * 0.5, peak: peak * 0.8, attack: 0.001 });
}

function buildShoot(ctx, out, { noise }) {
  playTone(ctx, out, { type: "triangle", from: 235, to: 155, glideTime: 0.05, duration: 0.17, peak: 0.55 });
  playTone(ctx, out, { from: 470, to: 330, glideTime: 0.04, duration: 0.09, peak: 0.25 });
  playNoise(ctx, out, noise, { from: 1100, to: 2600, q: 0.8, start: 0.01, duration: 0.22, peak: 0.95, attack: 0.045 });
}

function buildArrowHit(ctx, out, { noise }) {
  playImpact(ctx, out, noise, { pitch: 120, duration: 0.16, peak: 0.3 });
  playNoise(ctx, out, noise, { from: 2300, to: 1100, q: 0.9, duration: 0.09, peak: 1.5, attack: 0.001 });
}

function buildBarbarianKilled(ctx, out, { noise }) {
  playImpact(ctx, out, noise, { pitch: 82, duration: 0.3, peak: 0.6 });
  playGrowl(ctx, out, { from: 175, to: 85, start: 0.03, duration: 0.32, peak: 0.7, roughness: 26 });
  playNoise(ctx, out, noise, { from: 3400, to: 1800, q: 1.2, start: 0.08, duration: 0.14, peak: 0.55 });
}

function buildBarbarianCrossed(ctx, out, samples) {
  const hall = withHall(ctx, out, samples, 0.35);
  playImpact(ctx, hall, samples.noise, { pitch: 66, duration: 0.55, peak: 0.35 });
  // A semitone clash reads as "something went wrong" even on a small speaker.
  for (const pitch of [146.8, 155.6]) {
    playTone(ctx, hall, { type: "sawtooth", from: pitch * 2, to: pitch * 1.88, start: 0.05, duration: 0.8, peak: 0.36, attack: 0.04 });
  }
  playNoise(ctx, hall, samples.noise, { from: 1500, to: 600, q: 0.7, start: 0.01, duration: 0.3, peak: 1.1 });
}

function buildThrowBarbarian(ctx, out, { noise }) {
  playNoise(ctx, out, noise, { from: 350, to: 1300, q: 1.1, duration: 0.36, peak: 0.8, attack: 0.14 });
  playGrowl(ctx, out, { from: 120, to: 175, duration: 0.34, peak: 0.28, attack: 0.09 });
}

function buildThrowProjectile(ctx, out, { noise }) {
  playNoise(ctx, out, noise, { from: 1900, to: 420, q: 0.7, duration: 0.55, peak: 0.8, attack: 0.05 });
  playNoise(ctx, out, noise, { filter: "lowpass", from: 420, to: 130, duration: 0.6, peak: 0.7, attack: 0.03 });
  for (let i = 0; i < 7; i++) {
    playNoise(ctx, out, noise, { from: 2600 + i * 250, q: 3, start: 0.05 + i * 0.055 + Math.random() * 0.03, duration: 0.025, peak: 0.4, attack: 0.001 });
  }
}

function buildSoulHit(ctx, out, samples) {
  const hall = withHall(ctx, out, samples, 0.25);
  playImpact(ctx, hall, samples.noise, { pitch: 74, duration: 0.45, peak: 0.6 });
  playNoise(ctx, hall, samples.noise, { from: 2600, to: 900, q: 0.6, duration: 0.14, peak: 1.2, attack: 0.001 });
  playBell(ctx, hall, { pitch: 640, duration: 0.7, peak: 0.3 });
}

function buildLuciferHit(ctx, out, samples) {
  playImpact(ctx, out, samples.noise, { pitch: 95, duration: 0.2, peak: 0.55 });
  playGrowl(ctx, out, { from: 135, to: 78, start: 0.02, duration: 0.42, peak: 0.45, roughness: 38 });
  playBell(ctx, out, { pitch: 760, duration: 0.25, peak: 0.2 });
}

function buildLuciferPhase(ctx, out, samples) {
  const hall = withHall(ctx, out, samples, 0.5);
  playImpact(ctx, hall, samples.noise, { pitch: 56, duration: 1.3, peak: 0.6 });
  playGrowl(ctx, hall, { from: 92, to: 150, duration: 0.55, peak: 0.7, attack: 0.3 });
  playGrowl(ctx, hall, { from: 165, to: 62, start: 0.4, duration: 1.4, peak: 1, attack: 0.08, roughness: 28 });
  playNoise(ctx, hall, samples.noise, { from: 600, to: 2400, q: 0.7, duration: 0.9, peak: 0.4, attack: 0.5 });
}

function buildClick(ctx, out, { noise }) {
  playTone(ctx, out, { from: 880, to: 620, glideTime: 0.02, duration: 0.07, peak: 0.5 });
  playNoise(ctx, out, noise, { from: 2400, q: 1.5, duration: 0.02, peak: 0.4, attack: 0.001 });
}

/** seconds: rendered length. peak: playback peak level. variation: random pitch spread. duck: music level meanwhile. */
export const EFFECTS = {
  click: { seconds: 0.1, build: buildClick, peak: 0.3, variation: 0.02 },
  shoot: { seconds: 0.26, build: buildShoot, peak: 0.46, variation: 0.09 },
  arrowHit: { seconds: 0.18, build: buildArrowHit, peak: 0.5, variation: 0.1 },
  barbarianKilled: { seconds: 0.38, build: buildBarbarianKilled, peak: 0.58, variation: 0.12 },
  throwBarbarian: { seconds: 0.4, build: buildThrowBarbarian, peak: 0.5, variation: 0.1 },
  throwProjectile: { seconds: 0.65, build: buildThrowProjectile, peak: 0.5, variation: 0.1 },
  barbarianCrossed: { seconds: 1.8, build: buildBarbarianCrossed, peak: 0.65, variation: 0.03, duck: 0.6 },
  soulHit: { seconds: 1.6, build: buildSoulHit, peak: 0.65, variation: 0.06, duck: 0.6 },
  luciferHit: { seconds: 0.5, build: buildLuciferHit, peak: 0.6, variation: 0.1 },
  luciferPhase: { seconds: 3.4, build: buildLuciferPhase, peak: 0.75, variation: 0.03, duck: 0.45 },
};
