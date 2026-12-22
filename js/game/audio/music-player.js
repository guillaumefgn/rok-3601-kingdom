import { loadRecording } from "./recordings.js";
import { TRACKS } from "./tracks.js";

const FADE_IN = 0.25;
const FADE_OUT = 1.4;
// Longer than the one second to which browsers slow the timers of a hidden page.
const LOOKAHEAD = 2.5;
const TICK_MILLISECONDS = 400;

/** Loops a recording until it is stopped: each loop starts over the reverb tail of the previous one. */
function startLoop(ctx, destination, recording, { duration, level }) {
  const fader = ctx.createGain();
  fader.connect(destination);
  const sources = new Set();
  let nextTime = ctx.currentTime + 0.05;
  fader.gain.setValueAtTime(0, nextTime);
  fader.gain.linearRampToValueAtTime(level, nextTime + FADE_IN);

  function playOnce(time) {
    const source = ctx.createBufferSource();
    source.buffer = recording;
    source.connect(fader);
    source.onended = () => {
      sources.delete(source);
      source.disconnect();
    };
    source.start(time);
    sources.add(source);
  }

  function schedule() {
    if (nextTime > ctx.currentTime + LOOKAHEAD) return;
    // Timers may have been late: the music then resumes from now.
    const time = Math.max(nextTime, ctx.currentTime);
    playOnce(time);
    nextTime = time + duration;
  }

  schedule();
  const timer = setInterval(schedule, TICK_MILLISECONDS);

  return function stop() {
    clearInterval(timer);
    const now = ctx.currentTime;
    fader.gain.cancelScheduledValues(now);
    fader.gain.setTargetAtTime(0, now, FADE_OUT / 4);
    for (const source of sources) source.stop(now + FADE_OUT);
  };
}

export function createMusicPlayer(ctx, destination) {
  let wanted;
  let stopLoop;
  // Only the last track stays in memory: it is the one a player hears again when retrying a level.
  let loaded = {};

  function load(track) {
    if (loaded.track !== track) loaded = { track, recording: loadRecording(ctx, track) };
    return loaded.recording;
  }

  function stop() {
    wanted = undefined;
    stopLoop?.();
    stopLoop = undefined;
  }

  async function play(track) {
    if (wanted?.track === track) return;
    const request = { track };
    wanted = request;
    try {
      const recording = await load(track);
      if (wanted !== request) return;
      // The previous track keeps playing until the new one is ready to be heard.
      stopLoop?.();
      stopLoop = startLoop(ctx, destination, recording, TRACKS[track]);
    } catch (error) {
      console.error(`Cannot play music track "${track}"`, error);
      if (loaded.track === track) loaded = {};
      if (wanted === request) wanted = undefined;
    }
  }

  return { play, stop };
}
