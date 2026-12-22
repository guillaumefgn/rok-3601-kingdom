import { TAU, lerp, seededRandom } from "./motion.js";

const INK = "rgba(8,6,14,0.85)";

export function polygon(points) {
  const path = new Path2D();
  points.forEach(([x, y], index) => (index ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

export function ellipse(x, y, radiusX, radiusY = radiusX, angle = 0) {
  const path = new Path2D();
  path.ellipse(x, y, radiusX, radiusY, angle, 0, TAU);
  return path;
}

/** Tapered limb with rounded ends. */
export function limb(from, to, fromRadius, toRadius) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const path = new Path2D();
  path.arc(from.x, from.y, fromRadius, angle + Math.PI / 2, angle - Math.PI / 2);
  path.arc(to.x, to.y, toRadius, angle - Math.PI / 2, angle + Math.PI / 2);
  path.closePath();
  return path;
}

const unitScale = (ctx) => {
  const { a, b } = ctx.getTransform();
  return Math.hypot(a, b);
};

/** Light or shade that bleeds inwards from the edges facing (-shiftX, -shiftY). Shadow offsets ignore rotation, so the light source stays put. */
function bleedInside(ctx, path, color, blur, shiftX, shiftY) {
  const unit = unitScale(ctx);
  const outside = new Path2D();
  outside.rect(-500, -500, 1000, 1000);
  outside.addPath(path);
  ctx.save();
  ctx.clip(path);
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * unit;
  ctx.shadowOffsetX = shiftX * unit;
  ctx.shadowOffsetY = shiftY * unit;
  ctx.fillStyle = color;
  ctx.fill(outside, "evenodd");
  ctx.restore();
}

/** Fills a shape as a solid volume lit from the top left. `depth` is how far light and shade reach, in units. For baking only: it blurs. */
export function sculpt(ctx, path, { base, light, shade }, depth = 4) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke(path);
  ctx.fillStyle = base;
  ctx.fill(path);
  bleedInside(ctx, path, shade, depth * 1.7, -depth * 0.75, -depth * 0.95);
  bleedInside(ctx, path, light, depth * 0.75, depth * 0.3, depth * 0.42);
}

export function strokeLine(ctx, points, color, width) {
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function strokePath(ctx, path, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

export function fillPath(ctx, path, color) {
  ctx.fillStyle = color;
  ctx.fill(path);
}

/** Fill whose edge melts into a halo of its own color. For baking only: it blurs. */
export function fillGlowing(ctx, path, fill, haloColor, blur) {
  ctx.save();
  ctx.shadowColor = haloColor;
  ctx.shadowBlur = blur * unitScale(ctx);
  fillPath(ctx, path, fill);
  ctx.restore();
}

/** Runs `paint` with x mirrored when `side` is -1. */
export function onSide(ctx, side, paint) {
  ctx.save();
  ctx.scale(side, 1);
  paint();
  ctx.restore();
}

export function transformed(ctx, x, y, angle, paint) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  paint();
  ctx.restore();
}

function pointAlong(points, ratio) {
  const position = ratio * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(position));
  const local = position - index;
  return [lerp(points[index][0], points[index + 1][0], local), lerp(points[index][1], points[index + 1][1], local)];
}

/** Rows of tufts hanging from a line. `spread` fans them outwards; colors go from the deepest row to the top one. */
export function drawFur(ctx, points, { length, width = 2.6, count, spread = 0, colors, seed }) {
  const random = seededRandom(seed);
  colors.forEach((color, row) => {
    const rowLength = length * (1 - (row / colors.length) * 0.62);
    for (let index = 0; index <= count; index++) {
      const ratio = index / count;
      const [x, y] = pointAlong(points, ratio);
      const lean = (ratio - 0.5) * 2 * spread + (random() - 0.5) * 0.55;
      const reach = rowLength * (0.75 + random() * 0.5);
      transformed(ctx, x + (random() - 0.5) * 1.6, y + (random() - 0.5) * 1.2, -lean, () => {
        ctx.beginPath();
        ctx.moveTo(-width / 2, -width * 0.4);
        ctx.quadraticCurveTo(-width * 0.6, reach * 0.5, width * 0.15, reach);
        ctx.quadraticCurveTo(width * 0.75, reach * 0.45, width / 2, -width * 0.4);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      });
    }
  });
}

/** Glowing fissure: a wide ember halo under a hot thin line. */
export function drawCrack(ctx, points, width = 0.9) {
  strokeLine(ctx, points, "rgba(255,70,20,0.38)", width * 3.4);
  strokeLine(ctx, points, "#ff7a2a", width * 1.4);
  strokeLine(ctx, points, "#ffe3a0", width * 0.6);
}
