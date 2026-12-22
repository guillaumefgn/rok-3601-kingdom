import { createLevel, step } from "../js/game/rules.js";
import { DUEL_LUCIFER_Y, SOUL_Y, ARROW } from "../js/game/config.js";

export const DT = 1 / 120;
export const IDLE = { direction: 0, fire: false };

// Seeded so that a failing test always fails the same way.
export function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

export function startLevel(level, seed = 1) {
  return createLevel(level, seededRandom(seed));
}

export function run(state, seconds, input = IDLE) {
  const events = [];
  const readInput = typeof input === "function" ? input : () => input;
  for (let elapsed = 0; elapsed < seconds && state.status === "playing"; elapsed += DT) {
    events.push(...step(state, readInput(state), DT));
  }
  return events;
}

export function count(events, type) {
  return events.filter((event) => event.type === type).length;
}

// A plain player: aims a little ahead of the barbarian closest to the castle.
export function defend(state) {
  const target = state.barbarians.reduce((closest, b) => (!closest || b.y > closest.y ? b : closest), null);
  if (!target) return IDLE;
  const flight = (SOUL_Y - target.y) / ARROW.speed;
  return steer(state.soul, target.x + target.vx * flight, target.radius * 0.7);
}

export function duel(state) {
  const { soul, lucifer } = state;
  const threat = state.projectiles.find((p) => p.y > 380 && p.y < soul.y + 20
    && Math.abs(p.x + p.vx * ((soul.y - p.y) / p.vy) - soul.x) < p.radius + 26);
  if (threat) {
    const landingX = threat.x + threat.vx * ((soul.y - threat.y) / threat.vy);
    const away = landingX > soul.x ? -1 : 1;
    const cornered = soul.x + away * 40 < 34 || soul.x + away * 40 > 446;
    return { direction: cornered ? -away : away, fire: true };
  }
  return steer(soul, lucifer.x + lucifer.vx * ((SOUL_Y - DUEL_LUCIFER_Y) / ARROW.speed), 30);
}

function steer(soul, targetX, tolerance) {
  const distance = targetX - soul.x;
  const isAligned = Math.abs(distance) < tolerance;
  return { direction: Math.abs(distance) < 4 ? 0 : Math.sign(distance), fire: isAligned };
}
