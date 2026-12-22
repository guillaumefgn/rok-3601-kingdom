import { createCanvas } from "../canvas.js";
import { TAU, clamp } from "./motion.js";

const MAX_RESOLUTION = 6;
// Two sets, so a portrait drawn at another scale does not evict the sprites of the battlefield on every frame.
const MAX_SPRITE_SETS = 2;
const spriteSets = new Map();
let resolution = 1;
let sprites = new Map();

/** Selects the sprites that match the pixel density of `ctx` and returns it; call it before drawing a character. */
export function matchResolution(ctx) {
  const { a, b } = ctx.getTransform();
  resolution = clamp(Math.ceil(Math.hypot(a, b) * 2) / 2, 0.5, MAX_RESOLUTION);
  if (!spriteSets.has(resolution)) {
    if (spriteSets.size >= MAX_SPRITE_SETS) spriteSets.delete(spriteSets.keys().next().value);
    spriteSets.set(resolution, new Map());
  }
  sprites = spriteSets.get(resolution);
  return resolution;
}

// Blurs are three times faster on a canvas kept in main memory, which is what this flag asks for.
const bakingContext = (canvas) => canvas.getContext("2d", { willReadFrequently: true });

/** Moves a baked canvas to the GPU: drawing one from main memory would upload it again on every frame. */
function uploadCanvas(canvas) {
  const uploaded = createCanvas(canvas.width, canvas.height);
  uploaded.getContext("2d").drawImage(canvas, 0, 0);
  return uploaded;
}

/** `box` is { left, top, right, bottom } in units; `paint(ctx)` runs once, in units. `finish` is { mood, rim }, both optional. */
export function getSprite(key, box, paint, finish) {
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = bakeSprite(box, paint, finish);
    sprites.set(key, sprite);
  }
  return sprite;
}

function bakeSprite(box, paint, { mood, rim } = {}) {
  const width = box.right - box.left;
  const height = box.bottom - box.top;
  const canvas = createCanvas(width * resolution, height * resolution);
  const ctx = bakingContext(canvas);
  ctx.scale(resolution, resolution);
  ctx.translate(-box.left, -box.top);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  paint(ctx);
  if (mood) shadeWithMood(canvas, mood);
  return {
    canvas: uploadCanvas(rim ? addRim(canvas, rim) : canvas),
    left: box.left,
    top: box.top,
    width: canvas.width / resolution,
    height: canvas.height / resolution,
  };
}

function silhouette(canvas, colors) {
  const tinted = createCanvas(canvas.width, canvas.height);
  const ctx = bakingContext(tinted);
  ctx.drawImage(canvas, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  colors.forEach((color, index) => gradient.addColorStop(index / Math.max(1, colors.length - 1), color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return tinted;
}

/** A dark contour, then a lit edge from the top left, lift the character off a dark battlefield. */
function addRim(canvas, { colors, width, contour }) {
  const result = createCanvas(canvas.width, canvas.height);
  const ctx = bakingContext(result);
  const step = width * resolution;
  stampAround(ctx, silhouette(canvas, [contour]), step * 1.5, 0, 0);
  stampAround(ctx, silhouette(canvas, colors), step * 0.55, -step * 0.4, -step * 0.6);
  ctx.drawImage(canvas, 0, 0);
  return result;
}

/** Firelight on top, night at the feet: one light for the whole body instead of one per part. */
function shadeWithMood(canvas, colors) {
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  const gradient = ctx.createLinearGradient(0, 0, canvas.width * 0.2, canvas.height);
  colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

function stampAround(ctx, image, distance, shiftX, shiftY) {
  for (let step = 0; step < 12; step++) {
    const angle = (step / 12) * TAU;
    ctx.drawImage(image, Math.cos(angle) * distance + shiftX, Math.sin(angle) * distance + shiftY);
  }
}

/** `flash` (0..1) covers the sprite with a pale silhouette, for hits. */
export function drawSprite(ctx, sprite, flash = 0) {
  ctx.drawImage(sprite.canvas, sprite.left, sprite.top, sprite.width, sprite.height);
  if (flash <= 0) return;
  sprite.flashCanvas ??= uploadCanvas(silhouette(sprite.canvas, ["#fff4e0"]));
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * flash;
  ctx.drawImage(sprite.flashCanvas, sprite.left, sprite.top, sprite.width, sprite.height);
  ctx.globalAlpha = alpha;
}

export function drawSpriteAt(ctx, sprite, x, y, { angle = 0, scaleX = 1, scaleY = 1, flash = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scaleX, scaleY);
  drawSprite(ctx, sprite, flash);
  ctx.restore();
}

/** Draws a sprite made for a bone that runs from (0,0) to (length,0) between two joints. */
export function drawBone(ctx, sprite, length, from, to, flash = 0) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  // A bone that points left is mirrored, so its lit side stays on top.
  const mirror = Math.abs(angle) > Math.PI / 2 ? -1 : 1;
  const scaleX = Math.hypot(to.x - from.x, to.y - from.y) / length;
  drawSpriteAt(ctx, sprite, from.x, from.y, { angle, scaleX, scaleY: mirror, flash });
}

const CLOTH_STRIPS = 18;

/** Waves a pre-painted cloth: `offsetAt(ratio)` is the sideways shift from the top (0) to the hem (1). */
export function drawCloth(ctx, sprite, offsetAt, flash = 0) {
  const stripHeight = sprite.height / CLOTH_STRIPS;
  const sourceHeight = sprite.canvas.height / CLOTH_STRIPS;
  const canvas = flash > 0.2 ? paleCloth(sprite) : sprite.canvas;
  for (let strip = 0; strip < CLOTH_STRIPS; strip++) {
    const top = sprite.top + strip * stripHeight;
    const shift = offsetAt(strip / CLOTH_STRIPS);
    const shear = (offsetAt((strip + 1) / CLOTH_STRIPS) - shift) / stripHeight;
    ctx.save();
    ctx.transform(1, 0, shear, 1, shift - shear * top, 0);
    // Strips overlap by one pixel row, otherwise antialiasing opens seams between them.
    const extraRows = strip < CLOTH_STRIPS - 1 ? 1 : 0;
    ctx.drawImage(
      canvas, 0, strip * sourceHeight, canvas.width, sourceHeight + extraRows,
      sprite.left, top, sprite.width, stripHeight + extraRows / resolution);
    ctx.restore();
  }
}

/** Opaque pale version of a cloth: a translucent overlay would show where the strips overlap. */
function paleCloth(sprite) {
  if (!sprite.paleCanvas) {
    sprite.paleCanvas = createCanvas(sprite.canvas.width, sprite.canvas.height);
    const ctx = sprite.paleCanvas.getContext("2d");
    ctx.drawImage(sprite.canvas, 0, 0);
    ctx.globalAlpha = 0.45;
    ctx.drawImage(silhouette(sprite.canvas, ["#fff4e0"]), 0, 0);
  }
  return sprite.paleCanvas;
}

/** Soft round light, 1 unit in radius. `color` is "r,g,b". */
export function drawGlow(ctx, x, y, radius, color, alpha) {
  if (alpha <= 0 || radius <= 0) return;
  const key = `glow:${color}`;
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = bakeGlow(color);
    sprites.set(key, sprite);
  }
  const previousAlpha = ctx.globalAlpha;
  ctx.globalAlpha = previousAlpha * Math.min(1, alpha);
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = previousAlpha;
}

function bakeGlow(color) {
  const size = 96;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, `rgba(${color},1)`);
  gradient.addColorStop(0.25, `rgba(${color},0.62)`);
  gradient.addColorStop(0.55, `rgba(${color},0.2)`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function drawGroundShadow(ctx, x, y, radiusX, radiusY, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, radiusY / radiusX);
  drawGlow(ctx, 0, 0, radiusX * 1.35, "2,3,8", alpha);
  drawGlow(ctx, 0, 0, radiusX * 0.95, "2,3,8", alpha);
  ctx.restore();
}
