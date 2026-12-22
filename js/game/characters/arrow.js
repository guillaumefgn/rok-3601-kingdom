import { drawGlow, drawSpriteAt, getSprite, matchResolution } from "./sprites.js";
import { fillPath, polygon, sculpt, strokeLine } from "./shapes.js";

const ARROW_BOX = { left: -7, top: -18, right: 7, bottom: 58 };

export function drawArrow(ctx, { x, y, vx, vy }) {
  matchResolution(ctx);
  const angle = Math.atan2(vy, vx) + Math.PI / 2;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawSpriteAt(ctx, getSprite("arrow-trail", ARROW_BOX, paintTrail), x, y, { angle });
  ctx.globalCompositeOperation = "source-over";
  drawSpriteAt(ctx, getSprite("arrow", ARROW_BOX, paintArrow), x, y, { angle });
  ctx.globalCompositeOperation = "lighter";
  drawGlow(ctx, x + Math.sin(angle) * 10, y - Math.cos(angle) * 10, 11, "255,196,84", 0.75);
  ctx.restore();
}

function paintArrow(ctx) {
  strokeLine(ctx, [[0, -8], [0, 14]], "#2a1408", 2.6);
  strokeLine(ctx, [[-0.2, -8], [-0.2, 14]], "#f0c88a", 1.3);
  for (const side of [-1, 1]) {
    fillPath(ctx, polygon([[0, 8], [side * 3.6, 12], [side * 3.6, 18], [0, 14]]), side < 0 ? "#f4f0ff" : "#b02a40");
  }
  sculpt(ctx, polygon([[0, -17], [3.8, -6], [0, -8.5], [-3.8, -6]]), { base: "#ffcf5a", light: "#fffbe0", shade: "#b8731a" }, 1.4);
}

function paintTrail(ctx) {
  const gradient = ctx.createLinearGradient(0, -8, 0, 58);
  gradient.addColorStop(0, "rgba(255,222,140,1)");
  gradient.addColorStop(0.35, "rgba(255,176,70,0.65)");
  gradient.addColorStop(1, "rgba(255,120,40,0)");
  fillPath(ctx, polygon([[-3.4, -8], [3.4, -8], [0.5, 58], [-0.5, 58]]), gradient);
}
