import { clamp01, mix, rgba, smoothstep } from "./color.js";
import { BLEED, createLayer, createPixelLayer, drawLayer } from "./layers.js";
import { createNoise, createRandom } from "./noise.js";
import { drawGlow } from "./sprites.js";

const SKY_BOTTOM = 150;
const SKY_PIXEL_SCALE = 1.2;
const CLOUD_BANKS = [
  { y: 26, width: 260, height: 20, speed: 5, alpha: 0.32 },
  { y: 58, width: 340, height: 17, speed: 3.2, alpha: 0.26 },
  { y: 86, width: 300, height: 13, speed: 2, alpha: 0.22 },
];

function skyShader(mood, top) {
  const noise = createNoise(11);
  const { celestial } = mood;
  return (x, y, pixel) => {
    const height = clamp01((y - top) / (SKY_BOTTOM - 20 - top));
    // Gradual, because a sudden change of side would draw a vertical seam in the clouds.
    const lightSide = Math.max(-1, Math.min(1, (celestial.x - x) / 90));
    const warp = noise(x * 0.004, y * 0.012, 2) * 3;
    const cloud = noise(x * 0.008 + warp, y * 0.026 + warp * 0.4, 5);
    const towardLight = noise(x * 0.008 + warp + lightSide * 0.09, (y - 5) * 0.026 + warp * 0.4, 5);
    const density = smoothstep(mood.cloudCover, mood.cloudCover + 0.22, cloud);
    const glow = Math.exp(-Math.hypot(x - celestial.x, (y - celestial.y) * 1.3) / 95);
    const lit = clamp01(0.28 + (cloud - towardLight) * 5 + glow * 0.75 + height * 0.25);
    for (let i = 0; i < 3; i++) {
      const upper = mood.skyTop[i] + (mood.skyMiddle[i] - mood.skyTop[i]) * Math.min(1, height * 1.8);
      const clear = upper + (mood.skyHorizon[i] - upper) * smoothstep(0.35, 1, height);
      const cloudColor = mood.cloudDark[i] + (mood.cloudLight[i] - mood.cloudDark[i]) * lit;
      pixel[i] = clear + (cloudColor - clear) * density * 0.85 + celestial.color[i] * glow * 0.3;
    }
  };
}

function paintStars(ctx, bounds, count) {
  const random = createRandom(5);
  for (let i = 0; i < count; i++) {
    const x = bounds.left + random() * (bounds.right - bounds.left);
    const y = bounds.top + random() ** 1.4 * (100 - bounds.top);
    ctx.fillStyle = rgba([225, 235, 255], 0.2 + random() * 0.6);
    ctx.beginPath();
    ctx.arc(x, y, 0.3 + random() * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function fillCircle(ctx, x, y, radius, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function paintMoon(ctx, { x, y, radius, color }) {
  const disc = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.3, radius * 0.1, x, y, radius);
  disc.addColorStop(0, "#ffffff");
  disc.addColorStop(0.7, rgba(color));
  disc.addColorStop(1, rgba(mix(color, [90, 110, 160], 0.55)));
  fillCircle(ctx, x, y, radius, disc);
  const craters = [[-0.3, -0.2, 0.24], [0.25, 0.1, 0.3], [-0.1, 0.45, 0.18], [0.4, -0.4, 0.14], [-0.5, 0.2, 0.12]];
  for (const [dx, dy, size] of craters) {
    fillCircle(ctx, x + dx * radius, y + dy * radius, size * radius, "rgba(120,140,185,0.22)");
  }
}

function paintEclipse(ctx, { x, y, radius, color }) {
  const random = createRandom(31);
  ctx.globalCompositeOperation = "lighter";
  for (let ray = 0; ray < 70; ray++) {
    const angle = random() * Math.PI * 2;
    const length = radius * (1.15 + random() ** 2 * 1.3);
    ctx.strokeStyle = rgba(color, 0.05 + random() * 0.12);
    ctx.lineWidth = 1 + random() * 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * radius * 0.9, y + Math.sin(angle) * radius * 0.9);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }
  drawGlow(ctx, color, x, y, radius * 2.4, radius * 2.4, 0.9);
  ctx.globalCompositeOperation = "source-over";
  fillCircle(ctx, x, y, radius * 1.05, "#ffd9a0");
  const shadow = ctx.createRadialGradient(x, y, radius * 0.5, x, y, radius);
  shadow.addColorStop(0, "#120206");
  shadow.addColorStop(1, "#2c0509");
  fillCircle(ctx, x + 0.8, y + 0.8, radius, shadow);
}

function paintCelestial(ctx, celestial) {
  ctx.save();
  if (celestial.kind === "moon") {
    drawGlow(ctx, celestial.color, celestial.x, celestial.y, celestial.radius * 4, celestial.radius * 4, 0.45);
    paintMoon(ctx, celestial);
  } else if (celestial.kind === "eclipse") {
    paintEclipse(ctx, celestial);
  } else if (celestial.kind === "sun") {
    ctx.globalCompositeOperation = "lighter";
    drawGlow(ctx, celestial.color, celestial.x, celestial.y, celestial.radius * 8, celestial.radius * 1.5, 0.75);
  }
  ctx.restore();
}

export function createSkyLayer(view, mood) {
  const bounds = { left: view.left - BLEED, right: view.right + BLEED, top: view.top - BLEED, bottom: SKY_BOTTOM };
  const pixels = createPixelLayer(bounds, SKY_PIXEL_SCALE, skyShader(mood, bounds.top));
  return createLayer(bounds, view.scale, (ctx) => {
    drawLayer(ctx, pixels);
    paintStars(ctx, bounds, mood.stars);
    paintCelestial(ctx, mood.celestial);
  });
}

export function drawClouds(ctx, view, mood, time) {
  for (const { y, width, height, speed, alpha } of CLOUD_BANKS) {
    const span = view.right - view.left + width * 2;
    for (let i = 0; i < 3; i++) {
      const travelled = (time * speed + i * (span / 3) + y * 7) % span;
      drawGlow(ctx, i % 2 ? mood.cloudDark : mood.cloudLight, view.left - width + travelled, y, width, height, alpha);
    }
  }
}

const STRIKE_PERIOD = 4.6;
const STRIKE_DURATION = 0.55;

// Derived from time alone so that pausing the game also freezes the storm.
function currentStrike(time) {
  const index = Math.floor(time / STRIKE_PERIOD);
  const random = createRandom(index + 1);
  const elapsed = time - index * STRIKE_PERIOD - random() * (STRIKE_PERIOD - STRIKE_DURATION);
  if (elapsed < 0 || elapsed > STRIKE_DURATION) return null;
  return { random, strength: (1 - elapsed / STRIKE_DURATION) ** 2 };
}

function strokeBolt(ctx, points, width, style) {
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.stroke();
}

function boltPoints(random, x, top, bottom) {
  const points = [];
  for (let y = top; y < bottom; y += 7) {
    points.push([x, y]);
    x += (random() - 0.5) * 17;
  }
  return points;
}

export function drawLightning(ctx, view, time) {
  const strike = currentStrike(time);
  if (!strike) return;
  const { random, strength } = strike;
  // Strikes stay away from the centre, where Lucifer has to remain readable.
  const side = random() < 0.5 ? -1 : 1;
  const x = 240 + side * (120 + random() * (Math.min(view.right - 240, 480) - 130));
  const trunk = boltPoints(random, x, view.top, 118);
  const [forkX, forkY] = trunk[Math.floor(trunk.length * 0.45)];
  const fork = boltPoints(random, forkX, forkY, 96);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawGlow(ctx, [255, 60, 60], x, 50, 230, 120, strength * 0.6);
  for (const [points, width] of [[trunk, 1], [fork, 0.6]]) {
    strokeBolt(ctx, points, 7 * width, rgba([255, 50, 50], strength * 0.35));
    strokeBolt(ctx, points, 1.8 * width, rgba([255, 214, 204], strength));
  }
  ctx.restore();
}

export function lightningFlash(time) {
  return currentStrike(time)?.strength ?? 0;
}
