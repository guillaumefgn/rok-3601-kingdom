import { FIELD } from "../config.js";
import { clamp01, mix, rgba } from "./color.js";
import { BLEED, createLayer } from "./layers.js";
import { createRandom } from "./noise.js";
import { drawGlow } from "./sprites.js";

const STONE = [128, 134, 152];
const ROOF_BLUE = [44, 82, 168];
const TORCH_LIGHT = [255, 160, 78];
// How much a horizontal circle opens up when seen from slightly above.
const TILT = 0.2;
const CASTLE_TOP = 180;

const PARAPET_TOP = 589;
const PARAPET_SILL = 604;
const WALK_TOP = 620;
const WALK_BOTTOM = 656;
const WALL_TOP = 663;
const OUTER_WALL_TOP = 552;

// Towers around the rampart keep out of x 20..460: barbarians must stay visible until the finish line.
const OUTER_TOWERS = [
  { x: -345, radius: 58, headY: 420, roofHeight: 138 },
  { x: -238, radius: 42, headY: 482, roofHeight: 104 },
  { x: -134, radius: 58, headY: 396, roofHeight: 150 },
  { x: -33, radius: 44, headY: 500, roofHeight: 112 },
  { x: 832, radius: 58, headY: 420, roofHeight: 138 },
  { x: 722, radius: 44, headY: 470, roofHeight: 108 },
  { x: 618, radius: 60, headY: 372, roofHeight: 154 },
  { x: 513, radius: 44, headY: 500, roofHeight: 112 },
];
// Towers of the courtyard, nearer to the viewer: only their roofs show on a wide screen.
const COURT_TOWERS = [
  { x: 84, radius: 42, headY: 756, roofHeight: 88 },
  { x: 396, radius: 42, headY: 756, roofHeight: 88 },
];

export const CASTLE_BANNERS = [
  { x: 240, y: 660, width: 52, height: 80 },
  { x: -134, y: 448, width: 46, height: 92 },
  { x: 618, y: 426, width: 46, height: 92 },
  { x: -345, y: 474, width: 44, height: 88 },
  { x: 832, y: 474, width: 44, height: 88 },
];

export const CASTLE_TORCHES = [
  { x: 164, y: 700 }, { x: 316, y: 700 }, { x: -84, y: 606 }, { x: 566, y: 606 },
  { x: -188, y: 596 }, { x: 670, y: 596 }, { x: -290, y: 606 }, { x: 776, y: 606 },
];

export const ROOF_FLAGS = [...OUTER_TOWERS, ...COURT_TOWERS].map(({ x, headY, roofHeight }) => ({ x, y: headY - roofHeight - 4 }));

function torchlightAt(x, y) {
  return CASTLE_TORCHES.reduce((sum, torch) => sum + Math.exp(-(((x - torch.x) / 34) ** 2) - ((y - torch.y) / 42) ** 2), 0);
}

// Walls sink into darkness towards the foot of the castle, which gives the towers their height.
function heightShade(y) {
  return 1 - 0.5 * clamp01((y - 430) / 420);
}

function litColor(base, light, warmth) {
  return base.map((channel, i) => channel * light + TORCH_LIGHT[i] * warmth);
}

// Paints rows of staggered blocks. `corner` maps (column, row) to a point, `colorOf` gives the light on a block.
function paintBlocks(ctx, { rows, columns, corner, colorOf, random, roughness }) {
  for (let row = 0; row < rows; row++) {
    const shift = row % 2 ? -0.5 : 0;
    for (let column = 0; column <= columns; column++) {
      const start = Math.max(0, column + shift);
      const end = Math.min(columns, column + 1 + shift);
      if (end <= start) continue;
      const [topLeft, topRight, bottomRight, bottomLeft] = [corner(start, row), corner(end, row), corner(end, row + 1), corner(start, row + 1)];
      const wear = 1 - roughness / 2 + random() * roughness;
      const color = colorOf((start + end) / 2, row + 0.5).map((channel) => channel * wear);
      ctx.beginPath();
      ctx.moveTo(...topLeft);
      ctx.lineTo(...topRight);
      ctx.lineTo(...bottomRight);
      ctx.lineTo(...bottomLeft);
      ctx.closePath();
      ctx.fillStyle = rgba(color);
      ctx.fill();
      ctx.strokeStyle = rgba(mix(color, [4, 6, 16], 0.62), 0.75);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.strokeStyle = rgba(mix(color, [255, 255, 255], 0.35), 0.5);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(topLeft[0] + 0.6, topLeft[1] + 0.9);
      ctx.lineTo(topRight[0] - 0.6, topRight[1] + 0.9);
      ctx.stroke();
    }
  }
}

// Moonlight comes from the upper left; torches bounce a little warmth on the far side.
function cylinderLight(angle) {
  return 0.2 + 0.95 * Math.max(0, Math.cos(angle + 0.95)) ** 1.3 + 0.16 * Math.max(0, Math.cos(angle - 1.35));
}

function paintCylinder(ctx, { x, top, bottom, radius, random }) {
  const rows = Math.max(1, Math.round((bottom - top) / 11));
  const columns = Math.max(6, Math.round(radius / 4.6));
  const angleOf = (column) => (column / columns - 0.5) * Math.PI;
  paintBlocks(ctx, {
    rows, columns, random, roughness: 0.24,
    corner: (column, row) => {
      const angle = angleOf(column);
      return [x + Math.sin(angle) * radius, top + ((bottom - top) * row) / rows + Math.cos(angle) * radius * TILT];
    },
    colorOf: (column, row) => {
      const angle = angleOf(column);
      const y = top + ((bottom - top) * row) / rows;
      return litColor(STONE, cylinderLight(angle) * heightShade(y), torchlightAt(x + Math.sin(angle) * radius, y) * 0.32);
    },
  });
}

function paintConeRoof(ctx, { x, headY, roofHeight, radius, random }) {
  const apexY = headY - roofHeight;
  const rows = Math.round(roofHeight / 7.5);
  const columns = 15;
  const angleOf = (column) => (column / columns - 0.5) * Math.PI;
  // The slight flare at the eaves is what makes the roof look like slate rather than a paper cone.
  const widthAt = (progress) => radius * (progress * 0.86 + progress ** 5 * 0.2);
  paintBlocks(ctx, {
    rows, columns, random, roughness: 0.3,
    corner: (column, row) => {
      const angle = angleOf(column);
      const width = widthAt(row / rows);
      return [x + Math.sin(angle) * width, apexY + (roofHeight * row) / rows + Math.cos(angle) * width * TILT];
    },
    colorOf: (column) => mix(litColor(ROOF_BLUE, cylinderLight(angleOf(column)) * 1.15, 0), [190, 214, 255], (cylinderLight(angleOf(column)) - 0.95) * 1.1),
  });
  ctx.fillStyle = "#e2b95c";
  ctx.beginPath();
  ctx.arc(x, apexY, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function paintBox(ctx, { left, right, top, bottom, depth, light, warmth }) {
  const shrink = (x) => x + (FIELD.width / 2 - x) * 0.018;
  ctx.fillStyle = rgba(litColor(STONE, light * 1.5, warmth * 0.7));
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(shrink(left), top - depth);
  ctx.lineTo(shrink(right), top - depth);
  ctx.lineTo(right, top);
  ctx.fill();
  const face = ctx.createLinearGradient(0, top, 0, bottom);
  face.addColorStop(0, rgba(litColor(STONE, light, warmth)));
  face.addColorStop(1, rgba(litColor(STONE, light * 0.6, warmth * 0.6)));
  ctx.fillStyle = face;
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.strokeStyle = "rgba(8,11,26,0.55)";
  ctx.lineWidth = 0.9;
  ctx.strokeRect(left, top, right - left, bottom - top);
  ctx.strokeStyle = rgba(litColor(STONE, light * 2, warmth), 0.8);
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(right, top);
  ctx.stroke();
}

function paintTowerCrown(ctx, { x, headY, radius }) {
  const crownRadius = radius * 1.17;
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8 - 0.5) * Math.PI * 0.98;
    const halfWidth = Math.cos(angle) * crownRadius * 0.13;
    const center = x + Math.sin(angle) * crownRadius;
    const top = headY - 13 + Math.cos(angle) * crownRadius * TILT;
    paintBox(ctx, { left: center - halfWidth, right: center + halfWidth, top, bottom: top + 15, depth: 3, light: cylinderLight(angle) * 0.95, warmth: 0 });
  }
}

function paintMachicolation(ctx, { x, headY, radius }) {
  const crownRadius = radius * 1.17;
  for (let i = 0; i < 9; i++) {
    const angle = ((i + 0.5) / 9 - 0.5) * Math.PI * 0.96;
    const width = Math.cos(angle) * crownRadius * 0.1;
    const y = headY + 24 + Math.cos(angle) * crownRadius * TILT;
    ctx.fillStyle = "rgba(6,8,20,0.85)";
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(angle) * crownRadius, y, width, 8, 0, Math.PI, 0);
    ctx.fill();
  }
}

function archPath(ctx, x, y, width, height) {
  ctx.beginPath();
  ctx.moveTo(x - width / 2, y);
  ctx.lineTo(x - width / 2, y - height + width / 2);
  ctx.arc(x, y - height + width / 2, width / 2, Math.PI, 0);
  ctx.lineTo(x + width / 2, y);
  ctx.closePath();
}

// (x, y) is the middle of the sill.
function paintLitWindow(ctx, x, y, width, height, mullions = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawGlow(ctx, [255, 158, 62], x, y - height / 2, width * 3, height * 1.7, 0.4);
  ctx.restore();
  archPath(ctx, x, y + 1.5, width + 5, height + 4.5);
  ctx.fillStyle = "#1a1c2b";
  ctx.fill();
  const light = ctx.createLinearGradient(0, y - height, 0, y);
  light.addColorStop(0, "#ff9d3d");
  light.addColorStop(1, "#ffe6a3");
  archPath(ctx, x, y, width, height);
  ctx.fillStyle = light;
  ctx.fill();
  ctx.strokeStyle = "#2c1d19";
  ctx.lineWidth = Math.max(0.9, (width * 0.12) / mullions);
  ctx.beginPath();
  for (let i = 1; i <= mullions; i++) {
    const barX = x - width / 2 + (width * i) / (mullions + 1);
    const barY = y - (height * 0.9 * i) / (mullions + 1);
    ctx.moveTo(barX, y);
    ctx.lineTo(barX, y - height + Math.abs(barX - x) * 0.6);
    ctx.moveTo(x - width / 2, barY);
    ctx.lineTo(x + width / 2, barY);
  }
  ctx.stroke();
}

function paintOuterTower(ctx, tower, bottom, random) {
  const { x, headY, radius, roofHeight } = tower;
  paintCylinder(ctx, { x, top: headY + 18, bottom, radius, random });
  paintMachicolation(ctx, { ...tower, headY: headY + 6 });
  paintCylinder(ctx, { x, top: headY, bottom: headY + 22, radius: radius * 1.17, random });
  ctx.fillStyle = "#0d1122";
  ctx.beginPath();
  ctx.ellipse(x, headY, radius * 1.15, radius * 1.15 * TILT, 0, 0, Math.PI * 2);
  ctx.fill();
  paintConeRoof(ctx, { x, headY: headY - 2, roofHeight, radius, random });
  paintTowerCrown(ctx, tower);
}

function paintCourtTower(ctx, tower, bottom, random) {
  const { x, headY, radius } = tower;
  paintCylinder(ctx, { x, top: headY - 6, bottom, radius: radius * 0.9, random });
  drawGlow(ctx, [2, 4, 14], x, headY + 10, radius * 1.1, 16, 0.8);
  paintConeRoof(ctx, { ...tower, radius: radius * 1.05, random });
}

function paintWallFace(ctx, { left, right, top, bottom, light, random }) {
  const rowHeight = 12;
  const columnWidth = 23;
  // Anchored to the field, not to the view, so that the masonry is the same on every screen.
  const origin = Math.floor(left / columnWidth) * columnWidth;
  paintBlocks(ctx, {
    rows: Math.ceil((bottom - top) / rowHeight), columns: Math.ceil((right - origin) / columnWidth), random, roughness: 0.28,
    corner: (column, row) => [origin + column * columnWidth, top + row * rowHeight],
    colorOf: (column, row) => {
      const y = top + row * rowHeight;
      return litColor(STONE, light, torchlightAt(origin + column * columnWidth, y) * 0.55);
    },
  });
}

function paintBattlements(ctx, { left, right, top, sill, bottom, spacing, light }) {
  paintBox(ctx, { left, right, top: sill, bottom, depth: 7, light: light * 0.8, warmth: 0.05 });
  for (let x = Math.floor(left / spacing) * spacing; x < right; x += spacing) {
    const merlonLeft = x + spacing * 0.2;
    paintBox(ctx, { left: merlonLeft, right: merlonLeft + spacing * 0.6, top, bottom, depth: 6, light, warmth: 0.06 });
    ctx.strokeStyle = "rgba(8,11,26,0.4)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(merlonLeft, top + (bottom - top) * 0.48);
    ctx.lineTo(merlonLeft + spacing * 0.6, top + (bottom - top) * 0.48);
    ctx.moveTo(merlonLeft + spacing * 0.34, top);
    ctx.lineTo(merlonLeft + spacing * 0.34, top + (bottom - top) * 0.48);
    ctx.stroke();
  }
}

function paintWallWalk(ctx, left, right, random) {
  const rows = 4;
  const slab = 40;
  const origin = Math.floor(left / slab) * slab;
  const rowY = (row) => WALK_TOP + (WALK_BOTTOM - WALK_TOP) * (row / rows) ** 1.25;
  paintBlocks(ctx, {
    rows, columns: Math.ceil((right - origin) / slab) + 1, random, roughness: 0.2,
    corner: (column, row) => [FIELD.width / 2 + (origin + column * slab - FIELD.width / 2) * (0.97 + 0.03 * (row / rows)), rowY(row)],
    colorOf: (column, row) => litColor(STONE, 0.62 + 0.3 * (row / rows), 0.1),
  });
  const shade = ctx.createLinearGradient(0, WALK_TOP, 0, WALK_TOP + 16);
  shade.addColorStop(0, "rgba(5,7,18,0.75)");
  shade.addColorStop(1, "rgba(5,7,18,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(left, WALK_TOP, right - left, 16);
}

function paintWalkEdge(ctx, left, right) {
  paintBox(ctx, { left, right, top: WALK_BOTTOM, bottom: WALL_TOP, depth: 0, light: 0.95, warmth: 0.08 });
  const shade = ctx.createLinearGradient(0, WALL_TOP, 0, WALL_TOP + 26);
  shade.addColorStop(0, "rgba(4,6,16,0.8)");
  shade.addColorStop(1, "rgba(4,6,16,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(left, WALL_TOP, right - left, 26);
  for (let x = Math.floor(left / 24) * 24; x < right; x += 24) {
    paintBox(ctx, { left: x + 7, right: x + 17, top: WALL_TOP, bottom: WALL_TOP + 9, depth: 0, light: 0.6, warmth: 0.05 });
  }
}

function paintStonework(ctx, bounds) {
  const random = createRandom(101);
  const { left, right, bottom } = bounds;
  paintWallFace(ctx, { left, right, top: WALL_TOP, bottom, light: 0.42, random });
  for (const [from, to] of [[left, -30], [FIELD.width + 30, right]]) {
    if (from >= to) continue;
    paintWallFace(ctx, { left: from, right: to, top: OUTER_WALL_TOP + 26, bottom, light: 0.46, random });
    paintBattlements(ctx, { left: from, right: to, top: OUTER_WALL_TOP, sill: OUTER_WALL_TOP + 14, bottom: OUTER_WALL_TOP + 30, spacing: 34, light: 0.62 });
  }
  const rampart = { left: Math.max(left, -30), right: Math.min(right, FIELD.width + 30) };
  paintBattlements(ctx, { ...rampart, top: PARAPET_TOP, sill: PARAPET_SILL, bottom: WALK_TOP, spacing: 48, light: 0.7 });
  paintWallWalk(ctx, rampart.left, rampart.right, random);
  paintWalkEdge(ctx, rampart.left, rampart.right);
  for (const tower of OUTER_TOWERS) paintOuterTower(ctx, tower, bottom, random);
  for (const tower of COURT_TOWERS) paintCourtTower(ctx, tower, bottom, random);
}

function paintWindows(ctx) {
  for (const { x, headY, radius } of OUTER_TOWERS) {
    paintLitWindow(ctx, x - radius * 0.42, headY + 68, 8, 19);
    paintLitWindow(ctx, x + radius * 0.5, headY + 112, 8, 19);
    paintLitWindow(ctx, x - radius * 0.1, headY + 168, 9, 21);
  }
  for (const { x, headY } of COURT_TOWERS) {
    paintLitWindow(ctx, x, headY + 52, 13, 28);
    paintLitWindow(ctx, x - 18, headY + 112, 9, 20);
    paintLitWindow(ctx, x + 18, headY + 112, 9, 20);
  }
  for (const x of [190, 290]) paintLitWindow(ctx, x, 716, 13, 28);
  for (const x of [186, 294]) paintLitWindow(ctx, x, 806, 17, 40);
  paintLitWindow(ctx, 240, 900, 54, 104, 4);
}

function paintTorchBrackets(ctx) {
  for (const { x, y } of CASTLE_TORCHES) {
    ctx.fillStyle = "#17131a";
    ctx.beginPath();
    ctx.moveTo(x - 4.5, y - 1);
    ctx.lineTo(x + 4.5, y - 1);
    ctx.lineTo(x + 1.5, y + 13);
    ctx.lineTo(x - 1.5, y + 13);
    ctx.fill();
  }
}

export function createCastleLayer(view, mood) {
  const bounds = { left: view.left - BLEED, right: view.right + BLEED, top: CASTLE_TOP, bottom: view.bottom + BLEED };
  return createLayer(bounds, view.scale, (ctx) => {
    paintStonework(ctx, bounds);
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = rgba(mood.castleTint, clamp01(mood.castleTintStrength));
    ctx.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
    ctx.globalCompositeOperation = "source-over";
    paintWindows(ctx);
    paintTorchBrackets(ctx);
  });
}
