import { bakeNextBarbarianFrame } from "./characters/barbarian.js";
import { drawLucifer as paintLucifer } from "./characters/lucifer.js";

export { drawSoul } from "./characters/soul.js";
export { drawBarbarian } from "./characters/barbarian.js";
export { drawArrow } from "./characters/arrow.js";
export { drawProjectile } from "./characters/projectile.js";

export function drawLucifer(ctx, state, time) {
  // Lucifer is on screen before the first throw: that is the time to prepare the barbarians.
  if (state.mode === "waves") bakeNextBarbarianFrame(ctx);
  paintLucifer(ctx, state, time);
}
