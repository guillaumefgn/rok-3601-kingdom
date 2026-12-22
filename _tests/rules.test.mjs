// Run: node --test "_tests/*.test.mjs"
import assert from "node:assert/strict";
import { test } from "node:test";
import { DUEL, FINISH_Y, LIVES_PER_LEVEL, SOUL, WAVE_LEVELS } from "../js/game/config.js";
import { step } from "../js/game/rules.js";
import { count, defend, DT, duel, IDLE, run, startLevel } from "./helpers.mjs";

const WAVE_LEVEL_NUMBERS = [1, 2, 3, 4];
const LONG_ENOUGH = 300;

function placeBarbarian(state, overrides) {
  const barbarian = {
    id: 999, kind: "raider", radius: 20, health: 1, maxHealth: 1, x: 240, y: 300, vx: 0, vy: 0,
    startX: 240, laneX: 240, swayPhase: 0, age: 1, sinceHit: Infinity, ...overrides,
  };
  state.barbarians.push(barbarian);
  return barbarian;
}

function placeProjectileOnSoul(state, kind = "fireball") {
  state.projectiles.push({ id: 999, kind, x: state.soul.x, y: state.soul.y, vx: 0, vy: 0, radius: 13, age: 0 });
}

test("Soul moves both ways and stays on the rampart", () => {
  const state = startLevel(5);
  run(state, 0.2, { direction: 1, fire: false });
  assert.ok(state.soul.x > 240);
  run(state, 0.8, { direction: -1, fire: false });
  assert.ok(state.soul.x < 240);
  run(state, 1, { direction: -1, fire: false });
  assert.equal(state.soul.x, SOUL.minX);
});

test("Soul can move and shoot at the same time, at the bow's pace", () => {
  const state = startLevel(1);
  const events = run(state, 0.7, { direction: 1, fire: true });
  assert.ok(state.soul.x > 240);
  assert.equal(count(events, "shoot"), 3);
});

test("movement does not depend on the frame rate", () => {
  const distances = [30, 60, 120].map((rate) => {
    const state = startLevel(1);
    for (let i = 0; i < rate / 2; i++) step(state, { direction: 1, fire: false }, 1 / rate);
    return state.soul.x;
  });
  assert.ok(Math.abs(distances[0] - distances[1]) < 0.01 && Math.abs(distances[1] - distances[2]) < 0.01);
});

test("a level starts with 3 lives, whatever happened before", () => {
  for (const level of WAVE_LEVEL_NUMBERS) assert.equal(startLevel(level).lives, 3);
});

test("an arrow kills a raider, a brute takes three", () => {
  for (const [kind, health, arrows] of [["raider", 1, 1], ["brute", 3, 3]]) {
    const state = startLevel(1);
    placeBarbarian(state, { kind, health, maxHealth: health, y: 400, laneX: 240 });
    const events = run(state, 1.4, { direction: 0, fire: true });
    assert.equal(count(events, "barbarianKilled"), 1, kind);
    assert.equal(count(events, "arrowHit"), arrows - 1, kind);
  }
});

test("a barbarian crossing the line costs one life and leaves the field", () => {
  const state = startLevel(1);
  placeBarbarian(state, { y: FINISH_Y - 1, vy: 500 });
  const events = run(state, 0.05);
  assert.equal(state.lives, LIVES_PER_LEVEL - 1);
  assert.equal(state.barbarians.length, 0);
  assert.equal(count(events, "barbarianCrossed"), 1);
  assert.equal(state.status, "playing");
});

test("the third crossing loses the level, and nothing moves afterwards", () => {
  const state = startLevel(1);
  for (let i = 0; i < 4; i++) placeBarbarian(state, { id: 900 + i, y: FINISH_Y - 1, vy: 500 });
  const events = run(state, 0.05);
  assert.equal(state.lives, 0);
  assert.equal(state.status, "lost");
  assert.equal(count(events, "levelLost"), 1);
  assert.deepEqual(step(state, IDLE, DT), []);
});

test("a player who does nothing loses every level", () => {
  for (const level of [...WAVE_LEVEL_NUMBERS, 5]) {
    const state = startLevel(level);
    run(state, LONG_ENOUGH);
    assert.equal(state.status, "lost", `level ${level}`);
  }
});

test("Lucifer winds up before each throw and barbarians start at Lucifer", () => {
  const state = startLevel(1);
  let sawWindup = false;
  let thrown = [];
  while (thrown.length === 0) {
    thrown = step(state, IDLE, DT).filter((event) => event.type === "throwBarbarian");
    if (thrown.length === 0) sawWindup ||= state.lucifer.action === "windup";
  }
  assert.ok(sawWindup);
  assert.equal(state.lucifer.action, "release");
  assert.ok(Math.abs(state.barbarians[0].x - state.lucifer.x) < 10);
});

test("Lucifer stays calm once the whole wave is thrown", () => {
  const state = startLevel(1);
  state.waveQueue = [];
  placeBarbarian(state, { y: 200 });
  run(state, 2);
  assert.equal(state.lucifer.action, "idle");
  assert.ok(state.lucifer.actionTime > 1);
});

test("each wave level sends all its waves, then is won", () => {
  for (const level of WAVE_LEVEL_NUMBERS) {
    const state = startLevel(level);
    state.lives = Infinity;
    const events = run(state, LONG_ENOUGH, defend);
    const { waves } = WAVE_LEVELS[level - 1];
    const expected = waves.flatMap((wave) => Object.values(wave)).reduce((sum, n) => sum + n, 0);
    assert.equal(count(events, "throwBarbarian"), expected);
    assert.equal(count(events, "waveStart"), waves.length - 1);
    assert.equal(state.status, "won");
  }
});

test("barbarians stay inside the field", () => {
  for (const level of WAVE_LEVEL_NUMBERS) {
    const state = startLevel(level);
    state.lives = Infinity;
    run(state, 60, (current) => {
      for (const { x } of current.barbarians) assert.ok(x >= 20 && x <= 460, `x = ${x}`);
      return IDLE;
    });
  }
});

test("each level is faster and harder to aim at than the one before", () => {
  for (let i = 1; i < WAVE_LEVELS.length; i++) {
    const [previous, current] = [WAVE_LEVELS[i - 1], WAVE_LEVELS[i]];
    assert.ok(current.speed > previous.speed);
    assert.ok(current.sway * current.swayRate > previous.sway * previous.swayRate);
    assert.ok(current.volley / current.throwInterval > previous.volley / previous.throwInterval);
  }
});

test("in the duel, an arrow lowers Lucifer's health bar", () => {
  const state = startLevel(5);
  state.arrows.push({ id: 1, x: state.lucifer.x, y: state.lucifer.y + 20, vx: 0, vy: 0 });
  assert.equal(count(step(state, IDLE, DT), "luciferHit"), 1);
  assert.equal(state.lucifer.health, DUEL.luciferHealth - 1);
});

test("in the duel, a projectile lowers Soul's health bar and an empty bar loses", () => {
  const state = startLevel(5);
  placeProjectileOnSoul(state);
  assert.equal(count(step(state, IDLE, DT), "soulHit"), 1);
  assert.equal(state.soul.health, SOUL.maxHealth - 12);
  state.soul.health = 1;
  placeProjectileOnSoul(state);
  step(state, IDLE, DT);
  assert.equal(state.soul.health, 0);
  assert.equal(state.status, "lost");
});

test("emptying Lucifer's health bar wins, through three phases", () => {
  const state = startLevel(5);
  const events = [];
  while (state.status === "playing") {
    state.projectiles = [];
    state.arrows.push({ id: 1, x: state.lucifer.x, y: state.lucifer.y, vx: 0, vy: 0 });
    events.push(...step(state, IDLE, DT));
  }
  assert.equal(state.lucifer.health, 0);
  assert.equal(state.status, "won");
  const { y } = state.lucifer;
  for (let i = 0; i < 120; i++) step(state, IDLE, DT);
  assert.ok(state.lucifer.y < y, "Lucifer flees");
  assert.deepEqual(events.filter((e) => e.type === "luciferPhase").map((e) => e.phase), [1, 2]);
});

test("the levels can be won", () => {
  const games = 60;
  const livesLost = WAVE_LEVEL_NUMBERS.map((level) => {
    let lost = 0;
    for (let seed = 1; seed <= games; seed++) {
      const state = startLevel(level, seed);
      state.lives = Infinity;
      lost += count(run(state, LONG_ENOUGH, defend), "barbarianCrossed");
    }
    return lost / games;
  });
  let duelsWon = 0;
  for (let seed = 1; seed <= games; seed++) {
    const state = startLevel(5, seed);
    run(state, LONG_ENOUGH, duel);
    if (state.status === "won") duelsWon += 1;
  }
  assert.ok(livesLost.every((lost) => lost < LIVES_PER_LEVEL));
  assert.ok(duelsWon > games / 4);
});
