import { createCanvas } from "../canvas.js";

const SPRITE_WIDTH = 160;
const SPRITE_HEIGHT = 288;
const STRIPS = 24;

function clothPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(SPRITE_WIDTH - 4, 0);
  ctx.lineTo(SPRITE_WIDTH - 4, SPRITE_HEIGHT - 6);
  ctx.lineTo(SPRITE_WIDTH / 2, SPRITE_HEIGHT - 52);
  ctx.lineTo(4, SPRITE_HEIGHT - 6);
  ctx.closePath();
}

function paintFolds(ctx) {
  const folds = ctx.createLinearGradient(0, 0, SPRITE_WIDTH, 0);
  const stops = [[0, 0.1, 255], [0.14, 0.3, 0], [0.3, 0.16, 255], [0.5, 0.26, 0], [0.66, 0.14, 255], [0.84, 0.38, 0], [1, 0.1, 0]];
  for (const [at, alpha, tone] of stops) folds.addColorStop(at, `rgba(${tone},${tone},${tone},${alpha})`);
  ctx.fillStyle = folds;
  ctx.fillRect(0, 0, SPRITE_WIDTH, SPRITE_HEIGHT);
}

function createBannerSprite({ top, bottom, trim, paintEmblem }) {
  const canvas = createCanvas(SPRITE_WIDTH, SPRITE_HEIGHT);
  const ctx = canvas.getContext("2d");
  clothPath(ctx);
  ctx.clip();
  const cloth = ctx.createLinearGradient(0, 0, 0, SPRITE_HEIGHT);
  cloth.addColorStop(0, top);
  cloth.addColorStop(1, bottom);
  ctx.fillStyle = cloth;
  ctx.fillRect(0, 0, SPRITE_WIDTH, SPRITE_HEIGHT);
  ctx.strokeStyle = trim;
  ctx.lineWidth = 16;
  clothPath(ctx);
  ctx.stroke();
  paintEmblem(ctx);
  paintFolds(ctx);
  return canvas;
}

function fillShape(ctx, points, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.fill();
}

function paintKingdomEmblem(ctx) {
  fillShape(ctx, [[42, 60], [58, 82], [80, 46], [102, 82], [118, 60], [112, 108], [48, 108]], "#f4cf73");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffe09a";
  ctx.font = "bold 50px Georgia, serif";
  ctx.fillText("3601", SPRITE_WIDTH / 2, 152);
  fillShape(ctx, [[80, 188], [92, 204], [80, 220], [68, 204]], "#f4cf73");
}

function paintHornedEmblem(ctx) {
  ctx.fillStyle = "#e0452e";
  ctx.beginPath();
  ctx.moveTo(34, 62);
  ctx.quadraticCurveTo(38, 112, 66, 112);
  ctx.lineTo(80, 190);
  ctx.lineTo(94, 112);
  ctx.quadraticCurveTo(122, 112, 126, 62);
  ctx.quadraticCurveTo(108, 96, 80, 94);
  ctx.quadraticCurveTo(52, 96, 34, 62);
  ctx.fill();
}

export const createKingdomBanner = () =>
  createBannerSprite({ top: "#3a6fd8", bottom: "#142f74", trim: "#e0b355", paintEmblem: paintKingdomEmblem });

export const createEnemyBanner = () =>
  createBannerSprite({ top: "#3c1018", bottom: "#12060c", trim: "#7a1c1c", paintEmblem: paintHornedEmblem });

// Hangs a banner from (x, y), its top centre; the cloth sways more towards its free end.
export function drawHangingBanner(ctx, sprite, { x, y, width, height }, time) {
  const stripSource = SPRITE_HEIGHT / STRIPS;
  const stripHeight = height / STRIPS;
  for (let strip = 0; strip < STRIPS; strip++) {
    const freedom = strip / STRIPS;
    const sway = Math.sin(time * 1.9 - freedom * 4 + x) * width * 0.07 * freedom;
    const pinch = width * (1 - 0.05 * freedom * (1 + Math.sin(time * 2.3 - freedom * 5 + x)));
    ctx.drawImage(sprite, 0, strip * stripSource, SPRITE_WIDTH, stripSource, x - pinch / 2 + sway, y + strip * stripHeight, pinch, stripHeight + 0.4);
  }
}

// A long pennon streaming from the top of a tower.
export function drawPennon(ctx, x, y, length, time) {
  const wave = (progress) => Math.sin(time * 5 - progress * 5 + x) * 3.4 * progress;
  ctx.strokeStyle = "#caa24e";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x, y - 20);
  ctx.stroke();
  for (const [style, upper, lower] of [["#e4b553", 0, 11], ["#2f62c8", 1.8, 9.2]]) {
    ctx.fillStyle = style;
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.2) ctx.lineTo(x + t * length, y - 20 + upper + t * 4.5 + wave(t));
    for (let t = 1; t >= -0.01; t -= 0.2) ctx.lineTo(x + t * length, y - 20 + lower - t * 4.5 + wave(t));
    ctx.fill();
  }
}
