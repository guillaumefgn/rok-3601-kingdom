import { midiToFrequency } from "./notation.js";

const OH = [
  { frequency: 430, gain: 1.5, q: 4 },
  { frequency: 780, gain: 0.95, q: 6 },
  { frequency: 2500, gain: 0.32, q: 9 },
  { frequency: 3200, gain: 0.16, q: 10 },
];
const AH = [
  { frequency: 820, gain: 1.6, q: 4 },
  { frequency: 1200, gain: 1.1, q: 6 },
  { frequency: 2850, gain: 0.5, q: 9 },
  { frequency: 3700, gain: 0.25, q: 10 },
];

const BOWED_TONE = [{ type: "peaking", frequency: 320, gain: 2.5, q: 0.9 }, { type: "highshelf", frequency: 5000, gain: -2 }];
const BRASS_TONE = [{ type: "peaking", frequency: 620, gain: 3, q: 0.9 }, { type: "peaking", frequency: 1500, gain: 2, q: 1.1 }];

// detune: cents of each saw layer. closed/open: low-pass cutoff as a multiple of the pitch, before and at the peak of the note.
export const SECTIONS = {
  violins: { detune: [-10, 0, 9], attack: 0.07, release: 0.2, sustain: 0.85, closed: 2.5, open: 12, vibrato: 9, gain: 0.2, pan: -0.38, reverb: 0.42, tone: BOWED_TONE },
  violas: { detune: [-9, 2, 11], attack: 0.1, release: 0.25, sustain: 0.85, closed: 2.5, open: 10, vibrato: 7, gain: 0.21, pan: 0.22, reverb: 0.42, tone: BOWED_TONE },
  cellos: { detune: [-7, 6], attack: 0.18, release: 0.35, sustain: 0.9, closed: 3, open: 10, vibrato: 5, gain: 0.2, pan: 0.35, reverb: 0.35, tone: BOWED_TONE },
  cellosShort: { detune: [-8, 7], attack: 0.012, release: 0.07, sustain: 0.45, closed: 24, open: 18, vibrato: 0, gain: 0.27, pan: 0.18, reverb: 0.2, tone: BOWED_TONE },
  basses: { detune: [-5, 5], attack: 0.06, release: 0.22, sustain: 0.85, closed: 4, open: 9, vibrato: 0, gain: 0.19, pan: 0.08, reverb: 0.12, tone: BOWED_TONE },
  horn: { detune: [-6, 5], attack: 0.075, release: 0.2, sustain: 0.8, closed: 1.2, open: 7, scoop: -30, vibrato: 4, gain: 0.23, pan: -0.2, reverb: 0.5, tone: BRASS_TONE },
  trumpets: { detune: [-7, 0, 7], attack: 0.035, release: 0.11, sustain: 0.72, closed: 1.5, open: 14, scoop: -25, vibrato: 5, gain: 0.25, pan: 0.3, reverb: 0.35, tone: BRASS_TONE },
  lowBrass: { detune: [-8, 7], attack: 0.04, release: 0.14, sustain: 0.7, closed: 1.8, open: 16, scoop: -35, vibrato: 0, gain: 0.24, pan: 0.12, reverb: 0.3, tone: BRASS_TONE },
  womenChoir: { detune: [-16, -3, 13], attack: 0.14, release: 0.35, sustain: 0.95, closed: 8, open: 12, vibrato: 14, gain: 0.27, pan: -0.12, reverb: 0.65, vowel: AH },
  menChoir: { detune: [-14, 2, 15], attack: 0.14, release: 0.35, sustain: 0.95, closed: 12, open: 18, vibrato: 9, gain: 0.36, pan: 0.15, reverb: 0.6, vowel: OH },
};

const VIBRATO_RATE = 5.1;
const LOWEST_CUTOFF = 160;
const HIGHEST_CUTOFF = 11000;

function limitCutoff(frequency) {
  return Math.min(HIGHEST_CUTOFF, Math.max(LOWEST_CUTOFF, frequency));
}

const BRIGHTNESS_STEPS = 3;

function createVibrato(ctx, cents, duration) {
  const lfo = ctx.createOscillator();
  lfo.frequency.value = VIBRATO_RATE;
  const depth = ctx.createGain();
  // Players settle on the note before they start to vibrate.
  depth.gain.setValueAtTime(0, 0);
  depth.gain.setTargetAtTime(cents, Math.min(0.25, duration / 2), 0.2);
  lfo.connect(depth);
  lfo.start();
  return depth;
}

function shapeLoudness(param, { attack, release, sustain }, end) {
  const peakTime = Math.min(attack, end * 0.6);
  param.setValueAtTime(0, 0);
  param.linearRampToValueAtTime(1, peakTime);
  param.setTargetAtTime(sustain, peakTime, 0.12);
  param.setTargetAtTime(0, end, release / 3);
}

/** The tone opens with loudness, which is what makes brass and strings sound played rather than switched on. */
function shapeBrightness(param, { attack, sustain, closed, open }, { frequency, brightness, end }) {
  const peak = limitCutoff(frequency * open * (0.35 + 0.75 * brightness));
  param.setValueAtTime(limitCutoff(frequency * closed), 0);
  param.exponentialRampToValueAtTime(peak, Math.min(attack * 1.4, end * 0.7));
  param.setTargetAtTime(limitCutoff(peak * sustain), end, 0.08);
}

/** Notes that differ only by loudness within a step share one recording. */
export function describeNote({ instrument, midi, duration, velocity }) {
  const brightness = Math.max(1, Math.round(velocity * BRIGHTNESS_STEPS)) / BRIGHTNESS_STEPS;
  return { key: `${instrument} ${midi} ${duration.toFixed(3)} ${brightness}`, section: SECTIONS[instrument], midi, duration, brightness };
}

export function noteSeconds({ section, duration }) {
  return duration + section.release * 2;
}

/** Plays one note at full loudness from time 0. */
export function playNote(ctx, destination, { section, midi, duration, brightness }) {
  const frequency = midiToFrequency(midi);
  const envelope = ctx.createGain();
  shapeLoudness(envelope.gain, section, duration);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 0.6;
  shapeBrightness(filter.frequency, section, { frequency, brightness, end: duration });
  filter.connect(envelope).connect(destination);
  const vibrato = section.vibrato ? createVibrato(ctx, section.vibrato, duration) : undefined;

  for (const cents of section.detune) {
    const player = ctx.createOscillator();
    player.type = "sawtooth";
    player.frequency.value = frequency;
    const intonation = cents + (Math.random() - 0.5) * 3;
    player.detune.setValueAtTime(intonation + (section.scoop ?? 0), 0);
    player.detune.linearRampToValueAtTime(intonation, section.attack);
    vibrato?.connect(player.detune);
    player.connect(filter);
    // Saws that start in phase give the hard click of a chip sound.
    player.start(Math.random() / frequency);
  }
}
