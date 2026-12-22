// Level 5: Soul and Lucifer face each other, each with a health bar.
import { ARROW, DUEL, FIELD, PROJECTILE_KINDS, SOUL } from "./config.js";
import { advanceThrow, roam } from "./lucifer.js";
import { circlesTouch, randomBetween } from "./numbers.js";
import { finishLevel } from "./outcome.js";

const FAN_ANGLE = 0.24;
const RAIN_AXES = 5;
// Wide enough for Soul to stand between two axes.
const RAIN_SPACING = 100;
const OUT_OF_FIELD_MARGIN = 40;
const RETREAT_ACCELERATION = 420;
// Above any screen, tall phones included.
const RETREAT_TOP = -400;

export function stepDuel(state, dt, events) {
  const phase = DUEL.phases[state.lucifer.phase];
  state.lucifer.sinceHit += dt;
  roam(state, phase.speed, dt);
  if (advanceThrow(state, phase.throwInterval, dt)) attack(state, phase, events);
  advanceProjectiles(state, dt);
  resolveArrowHits(state, events);
  if (state.status === "playing") resolveProjectileHits(state, events);
}

function attack(state, phase, events) {
  const { lucifer } = state;
  const name = phase.attacks[lucifer.attackIndex % phase.attacks.length];
  lucifer.attackIndex += 1;
  const thrown = ATTACKS[name](state);
  state.projectiles.push(...thrown);
  events.push({ type: "throwProjectile", x: lucifer.x, y: lucifer.y, kind: thrown[0].kind });
}

const ATTACKS = {
  aimed: (state) => [projectileTowards(state, "fireball", state.soul.x)],
  meteor: (state) => [projectileTowards(state, "meteor", state.soul.x)],
  fan: (state) => {
    const centre = angleTowards(state, state.soul.x);
    return [-1, 0, 1].map((offset) => createProjectile(state, "fireball", centre + offset * FAN_ANGLE));
  },
  rain: (state) => {
    const firstX = randomBetween(state.random, 0, FIELD.width - (RAIN_AXES - 1) * RAIN_SPACING);
    return Array.from({ length: RAIN_AXES }, (_, i) => projectileTowards(state, "axe", firstX + i * RAIN_SPACING));
  },
};

function projectileTowards(state, kind, targetX) {
  return createProjectile(state, kind, angleTowards(state, targetX));
}

// Angle from straight down.
function angleTowards({ lucifer, soul }, targetX) {
  return Math.atan2(targetX - lucifer.x, soul.y - lucifer.y);
}

function createProjectile(state, kind, angle) {
  const { radius, speed } = PROJECTILE_KINDS[kind];
  return {
    id: state.nextId++, kind, radius, age: 0,
    x: state.lucifer.x, y: state.lucifer.y,
    vx: Math.sin(angle) * speed, vy: Math.cos(angle) * speed,
  };
}

function advanceProjectiles(state, dt) {
  for (const projectile of state.projectiles) {
    projectile.age += dt;
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
  }
  state.projectiles = state.projectiles.filter(({ x, y }) =>
    y < FIELD.height + OUT_OF_FIELD_MARGIN && x > -OUT_OF_FIELD_MARGIN && x < FIELD.width + OUT_OF_FIELD_MARGIN);
}

function resolveArrowHits(state, events) {
  const { lucifer } = state;
  const hits = state.arrows.filter((arrow) => circlesTouch(arrow, ARROW.radius, lucifer, DUEL.luciferRadius));
  state.arrows = state.arrows.filter((arrow) => !hits.includes(arrow));
  for (const { x, y } of hits) hitLucifer(state, x, y, events);
}

function hitLucifer(state, x, y, events) {
  const { lucifer } = state;
  lucifer.health = Math.max(0, lucifer.health - 1);
  lucifer.sinceHit = 0;
  events.push({ type: "luciferHit", x, y });
  if (lucifer.health === 0) finishLevel(state, "won", events);
  else updatePhase(lucifer, events);
}

function updatePhase(lucifer, events) {
  const ratio = lucifer.health / lucifer.maxHealth;
  const phase = DUEL.phases.findIndex(({ above }) => ratio > above);
  if (phase === lucifer.phase) return;
  lucifer.phase = phase;
  events.push({ type: "luciferPhase", x: lucifer.x, y: lucifer.y, phase });
}

// Once beaten, Lucifer flees into the sky.
export function retreat(lucifer, dt) {
  if (lucifer.y < RETREAT_TOP) return;
  lucifer.retreatSpeed = (lucifer.retreatSpeed ?? 0) + RETREAT_ACCELERATION * dt;
  lucifer.y -= lucifer.retreatSpeed * dt;
}

function resolveProjectileHits(state, events) {
  const { soul } = state;
  const hits = state.projectiles.filter((projectile) => circlesTouch(projectile, projectile.radius, soul, SOUL.radius));
  if (hits.length === 0) return;
  state.projectiles = state.projectiles.filter((projectile) => !hits.includes(projectile));
  for (const { kind, x, y } of hits) {
    soul.health = Math.max(0, soul.health - PROJECTILE_KINDS[kind].damage);
    events.push({ type: "soulHit", x, y });
  }
  soul.sinceHit = 0;
  if (soul.health === 0) finishLevel(state, "lost", events);
}
