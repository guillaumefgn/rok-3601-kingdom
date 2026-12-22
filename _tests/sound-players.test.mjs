import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { createEffectPlayer } from "../js/game/audio/effect-player.js";
import { createMusicPlayer } from "../js/game/audio/music-player.js";

const MISSING = () => new Response("", { status: 404 });
let started;
let requests;

const createParam = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
const createNode = () => ({ gain: createParam(), connect: (next) => next, disconnect() {} });

/** Decoding answers with the bytes of the file, here its name, so that a started source tells what is heard. */
const ctx = {
  currentTime: 0,
  createGain: createNode,
  createBufferSource: () => ({ ...createNode(), playbackRate: createParam(), start() { started.push(this.buffer); }, stop() {} }),
  decodeAudioData: async (bytes) => new TextDecoder().decode(bytes),
};

const settle = () => new Promise((resolve) => setImmediate(resolve));
const nameOf = (url) => url.match(/([^/]+)\.m4a/)[1];

/** Holds every download until the test answers it. */
function holdDownloads() {
  requests = new Map();
  mock.method(globalThis, "fetch", (url) => new Promise((resolve) => requests.set(nameOf(url), resolve)));
}

async function deliver(name, response = new Response(name)) {
  requests.get(name)(response);
  for (let turn = 0; turn < 5; turn++) await settle();
}

beforeEach(() => {
  started = [];
  mock.method(console, "error", () => {});
  mock.timers.enable({ apis: ["setInterval"] });
  holdDownloads();
});
afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
});

test("only the last requested track is heard, even when an earlier one arrives after it", async () => {
  const music = createMusicPlayer(ctx, createNode());
  music.play(1);
  music.play(2);
  await deliver("2");
  await deliver("1");
  assert.deepEqual(started, ["2"]);
});

test("a track stopped while it loads is never heard", async () => {
  const music = createMusicPlayer(ctx, createNode());
  music.play(1);
  music.stop();
  await deliver("1");
  assert.deepEqual(started, []);
});

test("retrying a level does not download its track again", async () => {
  const music = createMusicPlayer(ctx, createNode());
  music.play(5);
  await deliver("5");
  music.stop();
  requests.clear();
  music.play(5);
  await settle();
  assert.equal(requests.size, 0);
  assert.deepEqual(started, ["5", "5"]);
});

test("a track that failed to load is tried again at the next request", async () => {
  const music = createMusicPlayer(ctx, createNode());
  music.play(1);
  await deliver("1", MISSING());
  music.play(1);
  await deliver("1");
  assert.deepEqual(started, ["1"]);
});

test("a sound effect that failed to load is tried again when it is played", async () => {
  const effects = createEffectPlayer(ctx, { effects: createNode(), duckMusic() {} });
  await deliver("shoot", MISSING());
  effects.play("shoot");
  await deliver("shoot");
  assert.deepEqual(started, ["shoot"]);
});
