import { arrange } from "./arrangement.js";
import { EFFECTS } from "./effects.js";
import { createOrchestra } from "./orchestra.js";
import { PERCUSSION } from "./percussion.js";
import { createSamples } from "./samples.js";
import { STINGERS, TRACKS } from "./scores.js";
import { SECTIONS, describeNote, noteSeconds, playNote } from "./sections.js";

/** Silence before the first beat of a rendering, so that attacks are never cut. */
export const PREROLL = 0.05;
const REVERB_TAIL = 2;

const PARALLEL_RENDERINGS = 3;
// Order in which waiting renderings are served: the music must not wait for fanfares that are heard much later.
const RANK = { effect: 0, music: 1, stinger: 2 };

/** Runs a few renderings at a time: each one is a thread, and phones have few to spare. */
function createRenderBuffer(sampleRate) {
  const waiting = [];
  let running = 0;

  async function run({ seconds, channels, build, resolve, reject }) {
    running++;
    try {
      const ctx = new OfflineAudioContext(channels, Math.ceil(seconds * sampleRate), sampleRate);
      build(ctx, ctx.destination);
      resolve(await ctx.startRendering());
    } catch (error) {
      reject(error);
    }
    running--;
    if (waiting.length) run(waiting.shift());
  }

  function enqueue(job) {
    const position = waiting.findIndex((other) => other.rank > job.rank);
    waiting.splice(position < 0 ? waiting.length : position, 0, job);
  }

  return (rank, seconds, channels, build) =>
    new Promise((resolve, reject) => {
      const job = { rank, seconds, channels, build, resolve, reject };
      if (running < PARALLEL_RENDERINGS) run(job);
      else enqueue(job);
    });
}

async function renderPercussion(renderBuffer, samples) {
  const entries = Object.entries(PERCUSSION).map(async ([name, { seconds, build }]) => [
    name,
    await renderBuffer(RANK.effect, seconds, 1, (ctx, out) => build(ctx, out, samples)),
  ]);
  return Object.fromEntries(await Promise.all(entries));
}

function measurePeak(buffer) {
  let peak = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    for (const sample of buffer.getChannelData(channel)) peak = Math.max(peak, Math.abs(sample));
  }
  return peak;
}

/**
 * Renders everything ahead of playback, away from the main thread: the phone only has to play a few buffers.
 * Music comes in chunks whose tails overlap the next one, so a loop has no seam and starts after its first chunk.
 */
export function createRenderer(sampleRate) {
  const samples = createSamples(sampleRate);
  const renderBuffer = createRenderBuffer(sampleRate);
  const percussionReady = renderPercussion(renderBuffer, samples);

  /** Records the notes that `recordings` does not hold yet. */
  async function record(notes, recordings, rank) {
    const missing = new Map();
    for (const note of notes) {
      if (!(note.instrument in SECTIONS)) continue;
      const description = describeNote(note);
      if (!recordings.has(description.key)) missing.set(description.key, description);
    }
    await Promise.all([...missing].map(async ([key, description]) => {
      recordings.set(key, await renderBuffer(rank, noteSeconds(description), 1, (ctx, out) => playNote(ctx, out, description)));
    }));
  }

  async function renderNotes(notes, from, recordings, rank) {
    const [percussion] = await Promise.all([percussionReady, record(notes, recordings, rank)]);
    const lastEnd = Math.max(...notes.map((note) => note.time + note.duration)) - from;
    return renderBuffer(rank, PREROLL + lastEnd + REVERB_TAIL, 2, (ctx, out) => {
      const orchestra = createOrchestra(ctx, out, { samples, percussion, recordings });
      for (const note of notes) orchestra.play(note, PREROLL + note.time - from);
    });
  }

  function prepareTrack(track) {
    const score = TRACKS[track];
    const { notes, barDuration, duration } = arrange(score);
    const chunkDuration = barDuration * score.barsPerChunk;
    const chunkOf = (note) => Math.floor(note.time / chunkDuration + 1e-6);
    const recordings = new Map();

    function forgetUnusedRecordings(index) {
      const upcoming = new Set(notes.filter((note) => chunkOf(note) >= index && note.instrument in SECTIONS).map((note) => describeNote(note).key));
      for (const key of recordings.keys()) if (!upcoming.has(key)) recordings.delete(key);
    }

    /** Chunks must be asked for in order. */
    async function renderChunk(index) {
      const chunk = await renderNotes(notes.filter((note) => chunkOf(note) === index), index * chunkDuration, recordings, RANK.music);
      forgetUnusedRecordings(index + 1);
      return chunk;
    }

    return { chunkDuration, chunkCount: Math.round(duration / chunkDuration), renderChunk };
  }

  function renderEffect(name) {
    if (name in STINGERS) return renderNotes(arrange(STINGERS[name]).notes, 0, new Map(), RANK.stinger);
    const { seconds, build } = EFFECTS[name];
    return renderBuffer(RANK.effect, seconds, 1, (ctx, out) => build(ctx, out, samples));
  }

  async function prepareEffect(name) {
    const buffer = await renderEffect(name);
    return { buffer, peak: measurePeak(buffer) };
  }

  return { prepareTrack, prepareEffect };
}
