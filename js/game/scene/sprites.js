import { createCanvas } from "../canvas.js";
import { rgba } from "./color.js";
import { createRandom } from "./noise.js";

const SPRITE_SIZE = 128;
const sprites = new Map();

function cachedSprite(key, paint) {
  if (!sprites.has(key)) {
    const canvas = createCanvas(SPRITE_SIZE, SPRITE_SIZE);
    paint(canvas.getContext("2d"));
    sprites.set(key, canvas);
  }
  return sprites.get(key);
}

function paintGlow(ctx, color) {
  const half = SPRITE_SIZE / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, rgba(color, 1));
  gradient.addColorStop(0.25, rgba(color, 0.55));
  gradient.addColorStop(0.6, rgba(color, 0.14));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
}

// A soft front with ragged streaks behind it, so that a wave looks like blown dust and light, not like a drawn circle.
function paintShockwave(ctx, color) {
  const half = SPRITE_SIZE / 2;
  const front = ctx.createRadialGradient(half, half, half * 0.45, half, half, half);
  front.addColorStop(0, rgba(color, 0));
  front.addColorStop(0.5, rgba(color, 0.1));
  front.addColorStop(0.72, rgba(color, 0.42));
  front.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = front;
  ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  const random = createRandom(7);
  ctx.translate(half, half);
  for (let streak = 0; streak < 110; streak++) {
    const angle = random() * Math.PI * 2;
    const outer = half * (0.68 + random() * 0.3);
    const inner = outer - half * (0.08 + random() * 0.34);
    ctx.strokeStyle = rgba(color, 0.12 + random() * 0.4);
    ctx.lineWidth = 0.6 + random() * 2.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.stroke();
  }
}

function paintFlame(ctx) {
  const layers = [
    { width: 50, top: 4, color: [214, 62, 18], alpha: 0.75 },
    { width: 36, top: 26, color: [255, 138, 34], alpha: 0.9 },
    { width: 20, top: 58, color: [255, 232, 160], alpha: 1 },
  ];
  for (const { width, top, color, alpha } of layers) {
    const gradient = ctx.createLinearGradient(0, top, 0, 122);
    gradient.addColorStop(0, rgba(color, 0));
    gradient.addColorStop(0.45, rgba(color, alpha));
    gradient.addColorStop(0.75, rgba(color, alpha));
    gradient.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(66, top);
    ctx.bezierCurveTo(68, top + 34, 64 + width, 78, 64 + width * 0.7, 108);
    ctx.quadraticCurveTo(64, 134, 64 - width * 0.7, 108);
    ctx.bezierCurveTo(64 - width, 80, 60, top + 40, 66, top);
    ctx.fill();
  }
}

function drawCentred(ctx, sprite, x, y, radiusX, radiusY, alpha) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, x - radiusX, y - radiusY, radiusX * 2, radiusY * 2);
  ctx.globalAlpha = 1;
}

// Draws a soft round light or smoke puff centred on (x, y).
export function drawGlow(ctx, color, x, y, radiusX, radiusY, alpha) {
  drawCentred(ctx, cachedSprite(`glow ${color}`, (target) => paintGlow(target, color)), x, y, radiusX, radiusY, alpha);
}

export function drawShockwave(ctx, color, x, y, radiusX, radiusY, alpha) {
  drawCentred(ctx, cachedSprite(`shockwave ${color}`, (target) => paintShockwave(target, color)), x, y, radiusX, radiusY, alpha);
}

// (x, y) is the foot of the flame; `seed` keeps neighbouring flames out of step.
export function drawFlame(ctx, x, y, height, time, seed) {
  const sprite = cachedSprite("flame", paintFlame);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawGlow(ctx, [255, 130, 45], x, y - height * 0.4, height * 1.7, height * 1.5, 0.3 + 0.06 * Math.sin(time * 11 + seed * 5));
  ctx.globalCompositeOperation = "source-over";
  for (let tongue = 0; tongue < 3; tongue++) {
    const phase = time * (8 + tongue * 2.3) + seed * 7 + tongue * 2.1;
    const tongueHeight = height * (0.85 + 0.2 * Math.sin(phase)) * (tongue === 1 ? 1 : 0.72);
    const width = height * 0.75;
    const lean = 0.12 * Math.sin(phase * 0.7);
    ctx.save();
    ctx.transform(1, 0, lean, 1, x + (tongue - 1) * height * 0.16, y);
    ctx.drawImage(sprite, -width / 2, -tongueHeight, width, tongueHeight);
    ctx.restore();
  }
  ctx.restore();
}
