import { loadRecording } from "./recordings.js";
import { PREROLL, RECORDED_PEAK, TRACKS } from "./tracks.js";

// peak: playback peak level. variation: random pitch spread. duck: music level meanwhile.
const EFFECTS = {
  click: { peak: 0.3, variation: 0.02 },
  shoot: { peak: 0.46, variation: 0.09 },
  arrowHit: { peak: 0.5, variation: 0.1 },
  barbarianKilled: { peak: 0.58, variation: 0.12 },
  throwBarbarian: { peak: 0.5, variation: 0.1 },
  throwProjectile: { peak: 0.5, variation: 0.1 },
  barbarianCrossed: { peak: 0.65, variation: 0.03, duck: 0.6 },
  soulHit: { peak: 0.65, variation: 0.06, duck: 0.6 },
  luciferHit: { peak: 0.6, variation: 0.1 },
  luciferPhase: { peak: 0.75, variation: 0.03, duck: 0.45 },
};
const STINGER_PLAYBACK = {
  waveStart: { peak: 0.55, duck: 0.6 },
  levelWon: { peak: 0.75, duck: 0.12 },
  levelLost: { peak: 0.75, duck: 0.12 },
  victory: { peak: 0.8, duck: 0.05 },
};
export const EFFECT_NAMES = [...Object.keys(EFFECTS), ...Object.keys(STINGER_PLAYBACK)];
const SMALLEST_GAP = 0.04;
const LATEST_START = 0.4;

export function assertEffectName(name) {
  if (!EFFECT_NAMES.includes(name)) throw new Error(`Unknown sound effect "${name}"`);
}

export function createEffectPlayer(ctx, mixer) {
  const lastStarts = new Map();
  const recordings = new Map();

  /** Resolves to undefined after a failure, which is forgotten so that the next play tries again. */
  function load(name) {
    if (!recordings.has(name)) {
      recordings.set(name, loadRecording(ctx, name).catch((error) => {
        console.error(`Cannot load sound effect "${name}"`, error);
        recordings.delete(name);
      }));
    }
    return recordings.get(name);
  }

  function start(buffer, gain, rate, offset) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const level = ctx.createGain();
    level.gain.value = gain;
    source.connect(level).connect(mixer.effects);
    source.onended = () => level.disconnect();
    source.start(0, offset);
  }

  function playStinger(name, buffer, track) {
    const { peak, duck } = STINGER_PLAYBACK[name];
    const rate = 2 ** ((TRACKS[track]?.keyOffset ?? 0) / 12);
    mixer.duckMusic(duck, buffer.duration / rate - 1.6);
    start(buffer, peak / RECORDED_PEAK, rate, PREROLL);
  }

  function playVaried(name, buffer) {
    const { peak, variation, duck } = EFFECTS[name];
    if (duck) mixer.duckMusic(duck, buffer.duration / 2);
    const rate = 1 + (Math.random() * 2 - 1) * variation;
    start(buffer, (peak / RECORDED_PEAK) * (0.88 + Math.random() * 0.12), rate, 0);
  }

  /** `track` gives its key to the stingers. */
  async function play(name, track) {
    const requested = ctx.currentTime;
    // Several deaths in the same frame would add up into one loud click.
    if (requested - (lastStarts.get(name) ?? -Infinity) < SMALLEST_GAP) return;
    lastStarts.set(name, requested);
    const recording = await load(name);
    if (!recording || ctx.currentTime - requested > LATEST_START) return;
    if (name in STINGER_PLAYBACK) playStinger(name, recording, track);
    else playVaried(name, recording);
  }

  // Loaded in advance: a sound must be ready when its event happens.
  EFFECT_NAMES.forEach(load);

  return { play };
}
