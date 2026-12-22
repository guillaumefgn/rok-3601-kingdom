import { TAU, fract } from "./motion.js";
import { drawGlow } from "./sprites.js";

const FLAME_LAYERS = [
  { color: "214,40,16", size: 1, alpha: 0.5 },
  { color: "255,122,30", size: 0.7, alpha: 0.7 },
  { color: "255,226,140", size: 0.38, alpha: 0.85 },
];

/** Living flame made of puffs that rise, sway and shrink. `drift` is the direction of the smoke, as a unit vector times the flame length. */
export function drawFlame(ctx, x, y, size, drift, time, { seed = 0, puffs = 7, rate = 1.7, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const layer of FLAME_LAYERS) {
    for (let puff = 0; puff < puffs; puff++) {
      const life = fract(time * rate + puff / puffs + seed * 0.37);
      const sway = Math.sin(time * 9 + puff * 2.4 + seed) * size * 0.3 * life;
      const reach = life * layer.size ** 0.35;
      const length = Math.hypot(drift.x, drift.y) || 1;
      const puffX = x + drift.x * reach - (drift.y / length) * sway;
      const puffY = y + drift.y * reach + (drift.x / length) * sway;
      drawGlow(ctx, puffX, puffY, size * layer.size * (1.05 - life * 0.8), layer.color, layer.alpha * alpha * (1 - life * 0.75));
    }
  }
  ctx.restore();
}

/** Sparks spiralling around a point. */
export function drawEmbers(ctx, x, y, radius, time, { count = 6, seed = 0, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let index = 0; index < count; index++) {
    const life = fract(time * 1.3 + index / count + seed * 0.61);
    const angle = index * 2.4 + seed + time * 5;
    const distance = radius * (1 - life * 0.55);
    const sparkX = x + Math.cos(angle) * distance;
    const sparkY = y + Math.sin(angle) * distance * 0.8 - life * radius * 0.5;
    const glow = alpha * Math.sin(life * Math.PI);
    drawGlow(ctx, sparkX, sparkY, 4.2, "255,96,28", glow * 0.8);
    ctx.globalAlpha = glow;
    ctx.fillStyle = "#ffe2a0";
    ctx.beginPath();
    ctx.arc(sparkX, sparkY, 0.9, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
