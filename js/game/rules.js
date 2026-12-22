// Entry point of the game rules. No DOM, drawing or sound here: `step` updates the state and returns what happened.
import {
  DUEL, DUEL_LEVEL, DUEL_LUCIFER_Y, LIVES_PER_LEVEL, LUCIFER_Y, FIELD, SOUL, SOUL_Y, WAVE_LEVELS,
} from "./config.js";
import { advanceArrows, advanceSoul } from "./soul.js";
import { retreat, stepDuel } from "./duel.js";
import { startWave, stepWaves } from "./waves.js";

export function createLevel(level, random = Math.random) {
  const isDuel = level === DUEL_LEVEL;
  const state = {
    level,
    mode: isDuel ? "duel" : "waves",
    status: "playing",
    time: 0,
    random,
    nextId: 1,
    lives: LIVES_PER_LEVEL,
    wave: 0,
    waveCount: isDuel ? 0 : WAVE_LEVELS[level - 1].waves.length,
    soul: createSoul(),
    lucifer: createLucifer(isDuel ? DUEL_LUCIFER_Y : LUCIFER_Y),
    arrows: [],
    barbarians: [],
    projectiles: [],
  };
  if (!isDuel) startWave(state);
  return state;
}

function createSoul() {
  return {
    x: FIELD.width / 2, y: SOUL_Y, vx: 0, cooldown: 0,
    sinceShot: Infinity, sinceHit: Infinity,
    health: SOUL.maxHealth, maxHealth: SOUL.maxHealth,
  };
}

function createLucifer(y) {
  return {
    x: FIELD.width / 2, y, vx: 0, targetX: FIELD.width / 2,
    action: "idle", actionTime: Infinity, untilThrow: 1.5, sinceHit: Infinity,
    health: DUEL.luciferHealth, maxHealth: DUEL.luciferHealth, phase: 0, attackIndex: 0,
  };
}

// After the last hit, the fighters recover and a beaten Lucifer leaves.
function settle(state, dt) {
  state.soul.sinceHit += dt;
  state.lucifer.sinceHit += dt;
  if (state.mode === "duel" && state.status === "won") retreat(state.lucifer, dt);
}

// input: { direction: -1..1, fire: boolean }
export function step(state, input, dt) {
  if (state.status !== "playing") {
    settle(state, dt);
    return [];
  }
  const events = [];
  state.time += dt;
  advanceSoul(state, input, dt, events);
  advanceArrows(state, dt);
  const stepMode = state.mode === "duel" ? stepDuel : stepWaves;
  stepMode(state, dt, events);
  return events;
}
