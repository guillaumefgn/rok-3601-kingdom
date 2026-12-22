import { midiToFrequency } from "./notation.js";
import { PERCUSSION } from "./percussion.js";
import { SECTIONS, describeNote } from "./sections.js";
import { createReverb, createVowel } from "./synthesis.js";

const LUTE = { gain: 1.2, pan: -0.3, reverb: 0.3 };

/** Gain, seat on the stage and reverb send shared by every note of an instrument. */
function createChannel(ctx, stage, { gain, pan, reverb, tone = [], vowel }) {
  const seat = ctx.createStereoPanner();
  seat.pan.value = pan;
  const send = ctx.createGain();
  send.gain.value = reverb;
  seat.connect(stage.dry);
  seat.connect(send).connect(stage.reverb);

  const level = ctx.createGain();
  level.gain.value = gain;
  const voiced = tone.reduce((source, { type, frequency, gain: boost, q = 0.7 }) => {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.gain.value = boost;
    filter.Q.value = q;
    return source.connect(filter);
  }, level);
  voiced.connect(vowel ? createVowel(ctx, seat, vowel) : seat);
  return level;
}

function pickLuteString(lute, midi) {
  const frequency = midiToFrequency(midi);
  const distance = (string) => Math.abs(Math.log2(string.frequency / frequency));
  const string = lute.reduce((best, candidate) => (distance(candidate) < distance(best) ? candidate : best));
  return { buffer: string.buffer, rate: frequency / string.frequency };
}

/** One orchestra per rendering context: channels are created the first time an instrument plays. */
export function createOrchestra(ctx, destination, { samples, percussion, recordings }) {
  const stage = { dry: destination, reverb: createReverb(ctx, destination, samples.hall, 1) };
  const channels = new Map();

  function channelOf(instrument) {
    if (!channels.has(instrument)) {
      const settings = instrument === "lute" ? LUTE : (PERCUSSION[instrument] ?? SECTIONS[instrument]);
      channels.set(instrument, createChannel(ctx, stage, settings));
    }
    return channels.get(instrument);
  }

  function pickSample(note) {
    if (note.instrument === "lute") return pickLuteString(samples.lute, note.midi);
    if (note.instrument in PERCUSSION) {
      return { buffer: percussion[note.instrument], rate: 0.96 + Math.random() * 0.05 + note.velocity * 0.03 };
    }
    // A few cents of difference so that repeated notes do not sound like a machine.
    return { buffer: recordings.get(describeNote(note).key), rate: 1 + (Math.random() - 0.5) * 0.004 };
  }

  function play(note, time) {
    const { buffer, rate } = pickSample(note);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const level = ctx.createGain();
    level.gain.value = note.velocity;
    source.connect(level).connect(channelOf(note.instrument));
    source.start(time + Math.random() * 0.008);
  }

  return { play };
}
