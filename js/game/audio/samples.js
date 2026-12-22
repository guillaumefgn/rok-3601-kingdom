import { midiToFrequency } from "./notation.js";

const HALL_SECONDS = 2;
const LUTE_SECONDS = 1.8;
const LUTE_ROOTS = [48, 55, 62, 69, 76];

function createNoise(sampleRate) {
  const buffer = new AudioBuffer({ length: sampleRate * 2, numberOfChannels: 1, sampleRate });
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Stone hall: decaying noise that gets darker with time, after a few early reflections. */
function createHall(sampleRate) {
  const length = Math.floor(sampleRate * HALL_SECONDS);
  const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate });
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel);
    let smoothed = 0;
    for (let i = 0; i < length; i++) {
      const time = i / sampleRate;
      const brightness = 0.12 + 0.5 * Math.exp(-time * 3.2);
      smoothed += brightness * (Math.random() * 2 - 1 - smoothed);
      const onset = Math.min(1, time / 0.02);
      samples[i] = smoothed * onset * Math.exp(-time * 2.7) * (1 - i / length);
    }
    for (const delay of [0.011, 0.019, 0.031, 0.043]) {
      samples[Math.floor((delay + channel * 0.0035) * sampleRate)] += 0.5 * (1 - delay * 12);
    }
  }
  return buffer;
}

/** Karplus-Strong plucked string. */
function createPluck(sampleRate, midi) {
  const period = sampleRate / midiToFrequency(midi) - 0.5;
  const delay = Math.floor(period);
  const buffer = new AudioBuffer({ length: Math.floor(sampleRate * LUTE_SECONDS), numberOfChannels: 1, sampleRate });
  const samples = buffer.getChannelData(0);
  let smoothed = 0;
  for (let i = 0; i <= delay; i++) {
    smoothed += 0.45 * (Math.random() * 2 - 1 - smoothed);
    samples[i] = smoothed;
  }
  const loss = 0.001 ** (1 / (1.5 * midiToFrequency(midi)));
  for (let i = delay + 2; i < samples.length; i++) {
    samples[i] = loss * 0.5 * (samples[i - delay] + samples[i - delay - 1]);
  }
  const fadeStart = Math.floor(samples.length * 0.8);
  for (let i = fadeStart; i < samples.length; i++) samples[i] *= (samples.length - i) / (samples.length - fadeStart);
  // An integer delay line is out of tune: the player corrects it with the real pitch.
  return { buffer, frequency: sampleRate / (delay + 0.5) };
}

export function createSamples(sampleRate) {
  return {
    noise: createNoise(sampleRate),
    hall: createHall(sampleRate),
    lute: LUTE_ROOTS.map((midi) => createPluck(sampleRate, midi)),
  };
}
