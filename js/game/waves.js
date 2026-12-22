// Levels 1 to 4: Lucifer throws waves of barbarians that Soul must stop before the finish line.
import { ARROW, BARBARIAN_KINDS, FIELD, FINISH_Y, WAVE_LEVELS } from "./config.js";
import { advanceThrow, finishRelease, roam } from "./lucifer.js";
import { circlesTouch, clamp, randomBetween } from "./numbers.js";
import { finishLevel } from "./outcome.js";

const FIRST_THROW_DELAY = 1.6;
const NEXT_WAVE_DELAY = 2.2;
const LUCIFER_ROAM_SPEED = 90;
const LEAP_DURATION = 0.5;
const FIELD_MARGIN = 30;

export function startWave(state, events = []) {
  state.wave += 1;
  const { waves } = WAVE_LEVELS[state.level - 1];
  state.waveQueue = shuffle(expandWave(waves[state.wave - 1]), state.random);
  state.lucifer.untilThrow = state.wave === 1 ? FIRST_THROW_DELAY : NEXT_WAVE_DELAY;
  events.push({ type: "waveStart", x: FIELD.width / 2, y: FIELD.height / 2, wave: state.wave });
}

function expandWave(countsByKind) {
  return Object.entries(countsByKind).flatMap(([kind, count]) => Array(count).fill(kind));
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function stepWaves(state, dt, events) {
  const level = WAVE_LEVELS[state.level - 1];
  state.lucifer.sinceHit += dt;
  roam(state, LUCIFER_ROAM_SPEED, dt);
  if (state.waveQueue.length > 0) {
    if (advanceThrow(state, level.throwInterval, dt)) throwVolley(state, level, events);
  } else {
    state.lucifer.actionTime += dt;
    finishRelease(state.lucifer);
  }
  advanceBarbarians(state, level, dt);
  resolveArrowHits(state, events);
  resolveCrossings(state, events);
  if (state.status === "playing" && isWaveCleared(state)) endWave(state, events);
}

function throwVolley(state, level, events) {
  const { lucifer } = state;
  for (const kind of state.waveQueue.splice(0, level.volley)) {
    state.barbarians.push(createBarbarian(state, level, kind));
    events.push({ type: "throwBarbarian", x: lucifer.x, y: lucifer.y, kind });
  }
}

function createBarbarian(state, level, kind) {
  const { radius, speed, health } = BARBARIAN_KINDS[kind];
  const margin = FIELD_MARGIN + level.sway;
  return {
    id: state.nextId++, kind, radius, health, maxHealth: health,
    x: state.lucifer.x, y: state.lucifer.y, vx: 0, vy: level.speed * speed,
    startX: state.lucifer.x,
    laneX: randomBetween(state.random, margin, FIELD.width - margin),
    swayPhase: randomBetween(state.random, 0, Math.PI * 2),
    age: 0, sinceHit: Infinity,
  };
}

function advanceBarbarians(state, level, dt) {
  for (const barbarian of state.barbarians) {
    barbarian.age += dt;
    barbarian.sinceHit += dt;
    const previousX = barbarian.x;
    barbarian.x = barbarianX(barbarian, level);
    barbarian.vx = (barbarian.x - previousX) / dt;
    barbarian.y += barbarian.vy * dt;
  }
}

function barbarianX(barbarian, level) {
  const landing = clamp(barbarian.age / LEAP_DURATION, 0, 1);
  const lane = barbarian.laneX + level.sway * Math.sin(level.swayRate * barbarian.age + barbarian.swayPhase);
  return barbarian.startX + (lane - barbarian.startX) * landing;
}

function resolveArrowHits(state, events) {
  state.arrows = state.arrows.filter((arrow) => {
    const target = state.barbarians.find((barbarian) => circlesTouch(arrow, ARROW.radius, barbarian, barbarian.radius));
    if (!target) return true;
    hitBarbarian(state, target, events);
    return false;
  });
}

function hitBarbarian(state, barbarian, events) {
  barbarian.health -= 1;
  barbarian.sinceHit = 0;
  const { x, y, kind } = barbarian;
  if (barbarian.health > 0) {
    events.push({ type: "arrowHit", x, y });
    return;
  }
  state.barbarians.splice(state.barbarians.indexOf(barbarian), 1);
  events.push({ type: "barbarianKilled", x, y, kind });
}

function resolveCrossings(state, events) {
  const crossed = state.barbarians.filter((barbarian) => barbarian.y >= FINISH_Y);
  if (crossed.length === 0) return;
  state.barbarians = state.barbarians.filter((barbarian) => barbarian.y < FINISH_Y);
  for (const { x, y } of crossed) events.push({ type: "barbarianCrossed", x, y });
  state.lives = Math.max(0, state.lives - crossed.length);
  if (state.lives === 0) finishLevel(state, "lost", events);
}

function isWaveCleared(state) {
  return state.waveQueue.length === 0 && state.barbarians.length === 0;
}

function endWave(state, events) {
  if (state.wave === state.waveCount) finishLevel(state, "won", events);
  else startWave(state, events);
}
