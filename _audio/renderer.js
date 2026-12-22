import { arrange } from "./arrangement.js";
import { EFFECTS } from "./effects.js";
import { createOrchestra } from "./orchestra.js";
import { PERCUSSION } from "./percussion.js";
import { createSamples } from "./samples.js";
import { SECTIONS, describeNote, noteSeconds, playNote } from "./sections.js";

const REVERB_TAIL = 2;

function render(sampleRate, seconds, channels, build) {
  const ctx = new OfflineAudioContext(channels, Math.ceil(seconds * sampleRate), sampleRate);
  build(ctx, ctx.destination);
  return ctx.startRendering();
}

export function createRenderer(sampleRate) {
  const samples = createSamples(sampleRate);

  async function renderPercussion() {
    const percussion = {};
    for (const [name, { seconds, build }] of Object.entries(PERCUSSION)) {
      percussion[name] = await render(sampleRate, seconds, 1, (ctx, out) => build(ctx, out, samples));
    }
    return percussion;
  }

  async function renderSections(notes) {
    const recordings = new Map();
    for (const note of notes.filter(({ instrument }) => instrument in SECTIONS)) {
      const description = describeNote(note);
      if (recordings.has(description.key)) continue;
      recordings.set(description.key, await render(sampleRate, noteSeconds(description), 1, (ctx, out) => playNote(ctx, out, description)));
    }
    return recordings;
  }

  /** The recording ends with the reverb tail, which overlaps the next loop. */
  async function renderScore(score, preroll) {
    const { notes, duration } = arrange(score);
    const percussion = await renderPercussion();
    const recordings = await renderSections(notes);
    const lastEnd = Math.max(...notes.map((note) => note.time + note.duration));
    const buffer = await render(sampleRate, preroll + lastEnd + REVERB_TAIL, 2, (ctx, out) => {
      const orchestra = createOrchestra(ctx, out, { samples, percussion, recordings });
      for (const note of notes) orchestra.play(note, preroll + note.time);
    });
    return { buffer, duration };
  }

  function renderEffect(name) {
    const { seconds, build } = EFFECTS[name];
    return render(sampleRate, seconds, 1, (ctx, out) => build(ctx, out, samples));
  }

  return { renderScore, renderEffect };
}
