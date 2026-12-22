import { assertEffectName, createEffectPlayer } from "./audio/effect-player.js";
import { createMixer } from "./audio/mixer.js";
import { createMusicPlayer } from "./audio/music-player.js";
import { createRenderer } from "./audio/renderer.js";
import { TRACKS } from "./audio/scores.js";

function createEngine() {
  const ctx = new AudioContext();
  const renderer = createRenderer(ctx.sampleRate);
  const mixer = createMixer(ctx);
  return {
    ctx,
    mixer,
    music: createMusicPlayer(ctx, mixer.music, renderer),
    effects: createEffectPlayer(ctx, mixer, renderer),
  };
}

function isSupported() {
  return typeof AudioContext !== "undefined" && typeof OfflineAudioContext !== "undefined";
}

export function createAudio() {
  let engine;
  let track;
  let muted = false;
  let paused = false;

  // Covers "suspended" and the "interrupted" state of iOS after a phone call.
  function wake() {
    if (!engine || paused || engine.ctx.state === "running") return;
    // Browsers refuse outside a gesture: the next unlock() tries again.
    engine.ctx.resume().catch(() => {});
  }

  function unlock() {
    if (!isSupported()) return;
    if (!engine) {
      engine = createEngine();
      engine.mixer.setMuted(muted);
      if (track !== undefined) engine.music.play(track);
    }
    wake();
  }

  function playMusic(name) {
    if (!(name in TRACKS)) throw new Error(`Unknown music track "${name}"`);
    track = name;
    engine?.music.play(name);
  }

  function stopMusic() {
    track = undefined;
    engine?.music.stop();
  }

  function playEffect(name) {
    assertEffectName(name);
    if (engine && !paused && !muted) engine.effects.play(name, track);
  }

  function setMuted(value) {
    muted = value;
    engine?.mixer.setMuted(value);
  }

  function suspend() {
    paused = true;
    engine?.ctx.suspend();
  }

  function resume() {
    paused = false;
    wake();
  }

  return { unlock, playMusic, stopMusic, playEffect, setMuted, suspend, resume };
}
