const FADE_IN = 0.25;
const FADE_OUT = 1.4;
// Longer than the one second to which browsers slow the timers of a hidden page.
const LOOKAHEAD = 2.5;
const TICK_MILLISECONDS = 400;

/** Renders the chunks of a track one after the other and keeps them for the next loops. */
function createChunkLibrary({ chunkCount, renderChunk }) {
  const chunks = [];
  let cancelled = false;

  async function renderAll() {
    for (let index = chunks.length; index < chunkCount && !cancelled; index++) chunks.push(await renderChunk(index));
  }

  return { chunks, renderAll, cancel: () => { cancelled = true; } };
}

/** Plays a track until it is stopped, scheduling each chunk on the audio clock shortly before it is due. */
function createPerformance(ctx, destination, track, renderer) {
  const { chunkDuration, chunkCount, renderChunk } = renderer.prepareTrack(track);
  const library = createChunkLibrary({ chunkCount, renderChunk });
  const fader = ctx.createGain();
  fader.gain.value = 0;
  fader.connect(destination);
  const sources = new Set();
  let nextIndex = 0;
  let nextTime;
  let onStart;

  function playChunk(buffer, time) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(fader);
    source.onended = () => {
      sources.delete(source);
      source.disconnect();
    };
    source.start(time);
    sources.add(source);
  }

  function begin(time) {
    fader.gain.setValueAtTime(0, time);
    fader.gain.linearRampToValueAtTime(1, time + FADE_IN);
    onStart();
  }

  function schedule() {
    const soonest = ctx.currentTime + 0.05;
    while (library.chunks[nextIndex] && (nextTime ?? soonest) < ctx.currentTime + LOOKAHEAD) {
      // Rendering or timers may have been late: the music then resumes from now.
      const time = Math.max(nextTime ?? soonest, soonest);
      if (nextTime === undefined) begin(time);
      playChunk(library.chunks[nextIndex], time);
      nextTime = time + chunkDuration;
      nextIndex = (nextIndex + 1) % chunkCount;
    }
  }

  const timer = setInterval(schedule, TICK_MILLISECONDS);

  function stop() {
    clearInterval(timer);
    library.cancel();
    const now = ctx.currentTime;
    fader.gain.cancelScheduledValues(now);
    fader.gain.setTargetAtTime(0, now, FADE_OUT / 4);
    for (const source of sources) source.stop(now + FADE_OUT);
  }

  return {
    track,
    stop,
    start(whenHeard) {
      onStart = whenHeard;
      return library.renderAll();
    },
  };
}

export function createMusicPlayer(ctx, destination, renderer) {
  let audible;
  let current;

  function stop() {
    audible?.stop();
    if (current !== audible) current?.stop();
    audible = undefined;
    current = undefined;
  }

  function play(track) {
    if (current?.track === track) return;
    if (current !== audible) current?.stop();
    const performance = createPerformance(ctx, destination, track, renderer);
    current = performance;
    // The previous track keeps playing until the new one is ready to be heard.
    const crossfade = () => {
      audible?.stop();
      audible = performance;
    };
    performance.start(crossfade).catch((error) => console.error(`Cannot render music track "${track}"`, error));
  }

  return { play, stop };
}
