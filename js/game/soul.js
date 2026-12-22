import { ARROW, SOUL } from "./config.js";
import { clamp } from "./numbers.js";

const BOW_OFFSET_Y = -30;

export function advanceSoul(state, input, dt, events) {
  const { soul } = state;
  soul.sinceShot += dt;
  soul.sinceHit += dt;
  soul.cooldown -= dt;
  const previousX = soul.x;
  soul.x = clamp(soul.x + input.direction * SOUL.speed * dt, SOUL.minX, SOUL.maxX);
  soul.vx = (soul.x - previousX) / dt;
  if (input.fire && soul.cooldown <= 0) shoot(state, events);
}

function shoot(state, events) {
  const { soul } = state;
  soul.cooldown = SOUL.fireCooldown;
  soul.sinceShot = 0;
  const arrow = { id: state.nextId++, x: soul.x, y: soul.y + BOW_OFFSET_Y, vx: 0, vy: -ARROW.speed };
  state.arrows.push(arrow);
  events.push({ type: "shoot", x: arrow.x, y: arrow.y });
}

export function advanceArrows(state, dt) {
  for (const arrow of state.arrows) arrow.y += arrow.vy * dt;
  state.arrows = state.arrows.filter((arrow) => arrow.y > 0);
}
