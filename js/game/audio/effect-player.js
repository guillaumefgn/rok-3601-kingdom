import { EFFECTS } from "./effects.js";
import { PREROLL } from "./renderer.js";
import { STINGERS, TRACKS } from "./scores.js";

const STINGER_PLAYBACK = {
  waveStart: { peak: 0.55, duck: 0.6 },
  levelWon: { peak: 0.75, duck: 0.12 },
  levelLost: { peak: 0.75, duck: 0.12 },
  victory: { peak: 0.8, duck: 0.05 },
};
const EFFECT_NAMES = [...Object.keys(EFFECTS), ...Object.keys(STINGERS)];
const SMALLEST_GAP = 0.04;
const LATEST_START = 0.4;

export function assertEffectName(name) {
  if (!EFFECT_NAMES.includes(name)) throw new Error(`Unknown sound effect "${name}"`);
}

export function createEffectPlayer(ctx, mixer, renderer) {
  const lastStarts = new Map();
  const prepared = new Map(EFFECT_NAMES.map((name) => [name, renderer.prepareEffect(name)]));
  for (const [name, effect] of prepared) effect.catch((error) => console.error(`Cannot render sound effect "${name}"`, error));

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

  function playStinger(name, { buffer, peak }, track) {
    const { peak: target, duck } = STINGER_PLAYBACK[name];
    const rate = 2 ** ((TRACKS[track]?.keyOffset ?? 0) / 12);
    mixer.duckMusic(duck, buffer.duration / rate - 1.6);
    start(buffer, target / peak, rate, PREROLL);
  }

  function playVaried(name, { buffer, peak }) {
    const { peak: target, variation, duck } = EFFECTS[name];
    if (duck) mixer.duckMusic(duck, buffer.duration / 2);
    const rate = 1 + (Math.random() * 2 - 1) * variation;
    start(buffer, (target / peak) * (0.88 + Math.random() * 0.12), rate, 0);
  }

  /** `track` gives its key to the stingers. */
  async function play(name, track) {
    const requested = ctx.currentTime;
    // Several deaths in the same frame would add up into one loud click.
    if (requested - (lastStarts.get(name) ?? -Infinity) < SMALLEST_GAP) return;
    lastStarts.set(name, requested);
    const effect = await prepared.get(name).catch(() => undefined);
    if (!effect || ctx.currentTime - requested > LATEST_START) return;
    if (name in STINGERS) playStinger(name, effect, track);
    else playVaried(name, effect);
  }

  return { play };
}
