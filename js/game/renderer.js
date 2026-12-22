import { drawArrow, drawBarbarian, drawLucifer, drawProjectile, drawSoul } from "./characters.js";
import { createEffects } from "./effects.js";
import { createScene } from "./scene.js";
import { computeView } from "./view.js";

// Beyond 2, phones pay for pixels that nobody can see.
const MAX_PIXEL_RATIO = 2;
// The art takes a while to repaint: until the size settles, the browser stretches the last picture.
const RESIZE_DELAY_MS = 200;

export function createRenderer(canvas, { hasTouchControls, isMotionReduced }) {
  const ctx = canvas.getContext("2d");
  const scene = createScene({ hasFlashes: !isMotionReduced });
  const effects = createEffects();
  let view;
  let resizeAt = 0;

  function resizeNow() {
    resizeAt = 0;
  }

  function resizeSoon() {
    resizeAt = performance.now() + RESIZE_DELAY_MS;
  }

  function applyResize() {
    resizeAt = Infinity;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const pixelWidth = Math.round(width * pixelRatio);
    const pixelHeight = Math.round(height * pixelRatio);
    if (view && canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    view = computeView({ width, height, pixelRatio, hasTouchControls });
  }

  function draw(state, time) {
    if (performance.now() >= resizeAt) applyResize();
    if (!view) return;
    const shake = isMotionReduced ? { x: 0, y: 0 } : effects.shake();
    const { scale, originX, originY } = view;
    ctx.setTransform(scale, 0, 0, scale, originX + shake.x * scale, originY + shake.y * scale);
    scene.drawBackground(ctx, view, state, time);
    drawLucifer(ctx, state, time);
    // The closest barbarians cover the ones behind them.
    const barbarians = [...state.barbarians].sort((a, b) => a.y - b.y);
    for (const barbarian of barbarians) drawBarbarian(ctx, barbarian, time);
    scene.drawForeground(ctx, view, state, time);
    for (const arrow of state.arrows) drawArrow(ctx, arrow);
    drawSoul(ctx, state, time);
    for (const projectile of state.projectiles) drawProjectile(ctx, projectile, time);
    effects.draw(ctx, view);
  }

  return { resizeNow, resizeSoon, draw, effects };
}
