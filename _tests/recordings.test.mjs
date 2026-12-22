import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, mock, test } from "node:test";
import { LEVEL_COUNT } from "../js/game/config.js";
import { EFFECT_NAMES } from "../js/game/audio/effect-player.js";
import { download } from "../js/game/audio/recordings.js";
import { TRACKS } from "../js/game/audio/tracks.js";

const URL_UNDER_TEST = "https://example.test/audio/1.m4a";
let pauses;
const pause = async (milliseconds) => pauses.push(milliseconds);

function answerWith(...answers) {
  return mock.method(globalThis, "fetch", async () => {
    const answer = answers.shift();
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

function assertRecorded(name) {
  assert.ok(existsSync(new URL(`../audio/${name}.m4a`, import.meta.url)), `audio/${name}.m4a is missing`);
}

beforeEach(() => {
  pauses = [];
  mock.method(console, "warn", () => {});
});
afterEach(() => mock.restoreAll());

test("a sound file is downloaded at the first attempt", async () => {
  const fetched = answerWith(new Response("sound"));
  assert.equal((await download(URL_UNDER_TEST, { pause })).byteLength, 5);
  assert.equal(fetched.mock.callCount(), 1);
});

test("a missing file is not asked for again", async () => {
  const fetched = answerWith(new Response("", { status: 404 }));
  await assert.rejects(download(URL_UNDER_TEST, { pause }), /HTTP 404/);
  assert.equal(fetched.mock.callCount(), 1);
});

test("a server error, then a lost connection, are retried until the file comes", async () => {
  answerWith(new Response("", { status: 503 }), new TypeError("network lost"), new Response("sound"));
  assert.equal((await download(URL_UNDER_TEST, { pause })).byteLength, 5);
  assert.equal(pauses.length, 2);
  assert.equal(console.warn.mock.callCount(), 2);
});

test("the server decides how long to wait when it is overloaded", async () => {
  answerWith(new Response("", { status: 429, headers: { "Retry-After": "2" } }), new Response("sound"));
  await download(URL_UNDER_TEST, { pause });
  assert.deepEqual(pauses, [2000]);
});

test("a server that stays down ends in an explicit error", async () => {
  const fetched = answerWith(...Array.from({ length: 4 }, () => new Response("", { status: 500 })));
  await assert.rejects(download(URL_UNDER_TEST, { pause }), /after 4 attempt\(s\): HTTP 500/);
  assert.equal(fetched.mock.callCount(), 4);
});

test("the menu and every level have a recorded track", () => {
  const names = ["menu", ...Array.from({ length: LEVEL_COUNT }, (_, index) => String(index + 1))];
  assert.deepEqual(Object.keys(TRACKS).sort(), names.sort());
  names.forEach(assertRecorded);
});

test("every sound effect is recorded", () => {
  EFFECT_NAMES.forEach(assertRecorded);
});
