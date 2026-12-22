import { FIELD, FINISH_Y } from "../config.js";
import { clamp01, mix, rgba, smoothstep } from "./color.js";
import { BLEED, createLayer, createPixelLayer, drawLayer } from "./layers.js";
import { createNoise, createRandom } from "./noise.js";
import { drawGlow } from "./sprites.js";

const CENTER_X = FIELD.width / 2;
const PLATEAU_Y = 114;
const CLIFF_Y = 184;
const LAND_BOTTOM = 640;
const LAND_PIXEL_SCALE = 1.25;
const TORCH_LIGHT = [255, 150, 64];
// The ground converges towards a point well above the screen: strong enough for depth, soft enough for fair gameplay.
const VANISHING_OFFSET = 200;

const MOUNTAIN_RANGES = [
  { base: 104, height: 84, frequency: 0.0105, offset: 3.1, haze: 0.62 },
  { base: 114, height: 54, frequency: 0.019, offset: 41.7, haze: 0.36 },
  { base: 122, height: 26, frequency: 0.034, offset: 87.2, haze: 0.12 },
];

// The ranges sink towards the centre so that Lucifer stands out against the bright haze.
function mountainCrest(noise, range, x) {
  const valley = 0.3 + 0.7 * smoothstep(40, 300, Math.abs(x - CENTER_X));
  const broad = 1 - Math.abs(2 * noise(x * range.frequency + range.offset, range.offset, 2) - 1);
  const jagged = noise(x * range.frequency * 5 + range.offset, 7.7, 4) - 0.5;
  return range.base - range.height * valley * (broad * 0.95 + jagged * 0.34);
}

function createMountainLayer(bounds, mood) {
  const noise = createNoise(23);
  const mountainBounds = { ...bounds, bottom: PLATEAU_Y + 12 };
  const crestCache = new Map();
  const crestsAt = (x) => {
    if (!crestCache.has(x)) crestCache.set(x, MOUNTAIN_RANGES.map((range) => mountainCrest(noise, range, x)));
    return crestCache.get(x);
  };
  return createPixelLayer(mountainBounds, LAND_PIXEL_SCALE, (x, y, pixel) => {
    const crests = crestsAt(x);
    const index = crests.findLastIndex((crest) => y >= crest);
    if (index < 0) {
      pixel[3] = 0;
      return;
    }
    const range = MOUNTAIN_RANGES[index];
    const depth = y - crests[index];
    const slope = x + depth * 0.8;
    const facet = noise(slope * 0.07 + range.offset, y * 0.035, 4) - noise((slope + 4) * 0.07 + range.offset, y * 0.035, 4);
    const light = clamp01(0.42 + facet * 3.2) * Math.exp(-depth / 60);
    const haze = clamp01(range.haze + depth / 95);
    const snow = index === 0 && facet > 0 ? Math.exp(-depth / 11) * 0.7 : 0;
    for (let i = 0; i < 3; i++) {
      const rock = mood.rockNear[i] + (mood.rockFar[i] - mood.rockNear[i]) * (1 - index * 0.38);
      const lit = rock * (0.55 + light * 0.75) + mood.keyLight[i] * (light * 0.2 + snow * 0.4);
      pixel[i] = lit + (mood.haze[i] - lit) * haze * 0.8;
    }
    pixel[3] = 255;
  });
}

function roadCenter(y) {
  return CENTER_X + Math.sin(y * 0.0125 + 0.6) * 24 * smoothstep(150, 420, y);
}

function groundHeight(noise, x, y) {
  const spread = y - PLATEAU_Y + VANISHING_OFFSET;
  const across = ((x - CENTER_X) / spread) * 20;
  const away = 22400 / spread;
  const relief = noise(across + 60, away * 0.8, 5);
  const roadX = (x - roadCenter(y)) / (spread * 0.13);
  const road = 1 - smoothstep(0.75, 1.25, Math.abs(roadX) + (relief - 0.5) * 0.7);
  const ruts = Math.exp(-(((Math.abs(roadX) - 0.45) / 0.13) ** 2)) * road;
  return { relief, road, ruts, height: relief * (1 - road * 0.5) - road * 0.05 - ruts * 0.05, across, away };
}

function cliffHeight(noise, x) {
  return 54 * smoothstep(34, 130, Math.abs(x - CENTER_X)) * (0.25 + 1.4 * noise(x * 0.016, 4.2, 4));
}

function cliffEdge(noise, x) {
  return CLIFF_Y + (noise(x * 0.022, 12.5, 4) - 0.5) * 34;
}

function shadeCliff(noise, mood, x, y, edge, height, pixel) {
  const progress = (y - edge) / height;
  const facet = noise(x * 0.085, y * 0.03, 4) - noise((x + 2.6) * 0.085, (y + 1.5) * 0.03, 4);
  const rim = Math.exp(-(y - edge) / 1.8);
  const light = clamp01(0.4 + facet * 4) * (1 - progress * 0.65);
  for (let i = 0; i < 3; i++) {
    pixel[i] = mood.groundDark[i] * (0.5 + light * 0.9) + mood.keyLight[i] * (light * 0.17 + rim * 0.28);
  }
}

function shadeGround(noise, mood, x, y, shadow, pixel) {
  const here = groundHeight(noise, x, y);
  const beside = groundHeight(noise, x + 2.2, y);
  const below = groundHeight(noise, x, y + 1.6);
  const nearness = smoothstep(PLATEAU_Y, 420, y);
  const bump = (here.height - beside.height) * 1.4 + (below.height - here.height) * 0.9;
  const patches = noise(here.across * 0.22 + 80, here.away * 0.2, 3) - 0.5;
  const light = clamp01(0.3 + bump * (1.2 + nearness * 1.5) + (here.relief - 0.5) * 0.3 + patches * 0.75 + here.road * 0.2 - here.ruts * 0.16);
  const puddle = smoothstep(0.62, 0.66, noise(here.across * 0.5 + 9, here.away * 0.42 + 31, 3)) * (0.35 + here.road * 0.65);
  const horizonLight = Math.exp(-(y - PLATEAU_Y) / 62) * 0.3;
  const castleLight = Math.exp((y - 600) / 34) * 0.16;
  const vignette = (1 - 0.35 * smoothstep(210, 520, Math.abs(x - CENTER_X))) * shadow;
  for (let i = 0; i < 3; i++) {
    const soil = mood.groundDark[i] + (mood.groundLight[i] - mood.groundDark[i]) * light;
    const wet = soil + (mood.skyHorizon[i] * 0.42 - soil) * puddle * 0.22;
    pixel[i] = wet * vignette + mood.haze[i] * horizonLight + TORCH_LIGHT[i] * castleLight * (0.4 + light);
  }
}

function createGroundLayer(bounds, mood) {
  const noise = createNoise(57);
  return createPixelLayer({ ...bounds, top: PLATEAU_Y }, LAND_PIXEL_SCALE, (x, y, pixel) => {
    const edge = cliffEdge(noise, x);
    const height = cliffHeight(noise, x);
    const beyondCliff = y - edge - height;
    if (y > edge && beyondCliff < 0) {
      shadeCliff(noise, mood, x, y, edge, height, pixel);
      return;
    }
    const shadow = beyondCliff > 0 ? 1 - 0.55 * Math.exp(-beyondCliff / 13) * smoothstep(0, 20, height) : 1;
    shadeGround(noise, mood, x, y, shadow, pixel);
  });
}

// Drawn apart from the ground so that the scene can make the cracks pulse.
export function createCrackLayer(view) {
  const noise = createNoise(91);
  const bounds = { left: view.left - BLEED, right: view.right + BLEED, top: CLIFF_Y + 30, bottom: FINISH_Y };
  return createPixelLayer(bounds, LAND_PIXEL_SCALE, (x, y, pixel) => {
    const spread = y - PLATEAU_Y + VANISHING_OFFSET;
    const across = ((x - CENTER_X) / spread) * 6;
    const away = 7000 / spread;
    const wander = noise(across * 2.5, away * 2.5, 3);
    const vein = Math.abs(noise(across + wander * 0.9, away + wander * 0.9 + 20, 2) - 0.5);
    const presence = smoothstep(0.42, 0.62, noise(across * 0.6 + 50, away * 0.6, 2)) * smoothstep(bounds.top, bounds.top + 40, y);
    const core = 1 - smoothstep(0.003, 0.012, vein);
    const halo = Math.exp(-vein * 34);
    pixel[0] = 255;
    pixel[1] = 60 + core * 120;
    pixel[2] = 20 + core * 60;
    pixel[3] = 255 * presence * Math.min(1, core * 0.75 + halo * 0.3);
  });
}

function fillPolygon(ctx, points, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.fill();
}

function paintShadow(ctx, x, y, width, height) {
  drawGlow(ctx, [0, 0, 0], x, y, width, height, 0.6);
}

// A fan of facets around an off-centre summit: each one is lit according to the side it faces.
function paintRock(ctx, mood, random, x, y, size) {
  paintShadow(ctx, x + size * 0.4, y + size * 0.1, size * 1.8, size * 0.6);
  const sides = 9;
  const outline = Array.from({ length: sides }, (_, i) => {
    const angle = (i / sides) * Math.PI * 2;
    const reach = size * (0.8 + random() * 0.35);
    return { angle, point: [x + Math.cos(angle) * reach, y - size * 0.34 + Math.sin(angle) * reach * 0.62] };
  });
  const summit = [x - size * 0.12, y - size * (0.5 + random() * 0.15)];
  outline.forEach(({ angle, point }, i) => {
    const next = outline[(i + 1) % sides];
    const facing = angle + Math.PI / sides;
    const light = clamp01(0.36 - Math.sin(facing) * 0.42 - Math.cos(facing) * 0.24 + (random() - 0.5) * 0.12);
    const tone = rgba(mix(mix(mood.groundDark, [0, 0, 0], 0.25), mix(mood.groundLight, mood.keyLight, 0.3), light));
    fillPolygon(ctx, [summit, point, next.point], tone);
    ctx.strokeStyle = tone;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  });
}

function paintGrassTuft(ctx, mood, random, x, y, size) {
  for (let blade = 0; blade < 7; blade++) {
    ctx.strokeStyle = rgba(mix(mood.groundDark, mood.keyLight, random() * 0.38), 0.75);
    ctx.lineWidth = 0.8;
    const foot = x + (random() - 0.5) * size;
    ctx.beginPath();
    ctx.moveTo(foot, y);
    ctx.quadraticCurveTo(foot, y - size * 0.6, foot + (random() - 0.35) * size, y - size * (0.6 + random() * 0.6));
    ctx.stroke();
  }
}

function paintBrokenShield(ctx, mood, x, y, size, tilt) {
  paintShadow(ctx, x + 2, y + 2, size * 1.5, size * 0.8);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(1, 0.55);
  const wood = ctx.createLinearGradient(-size, -size, size, size);
  wood.addColorStop(0, rgba(mix([112, 76, 52], mood.keyLight, 0.25)));
  wood.addColorStop(1, rgba([32, 20, 18]));
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0.25, Math.PI * 1.72);
  ctx.lineTo(size * 0.25, -size * 0.2);
  ctx.lineTo(size * 0.5, size * 0.05);
  ctx.fill();
  ctx.strokeStyle = rgba(mix([92, 98, 112], mood.keyLight, 0.4));
  ctx.lineWidth = size * 0.14;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0.25, Math.PI * 1.72);
  ctx.stroke();
  ctx.fillStyle = rgba(mix([120, 126, 140], mood.keyLight, 0.4));
  ctx.beginPath();
  ctx.arc(-size * 0.05, 0, size * 0.27, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintPlantedSpear(ctx, mood, x, y, length, lean) {
  paintShadow(ctx, x + 5, y, 12, 3);
  const tipX = x + lean;
  const tipY = y - length;
  ctx.lineCap = "round";
  ctx.strokeStyle = rgba([26, 19, 20]);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = rgba(mood.keyLight, 0.35);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(x - 0.8, y);
  ctx.lineTo(tipX - 0.8, tipY);
  ctx.stroke();
  fillPolygon(ctx, [[tipX - 2.6, tipY], [tipX + lean * 0.12, tipY - 11], [tipX + 2.6, tipY]], rgba(mix([110, 118, 134], mood.keyLight, 0.5)));
}

function paintDeadTree(ctx, mood, random, x, y, height) {
  paintShadow(ctx, x, y, height * 0.5, height * 0.09);
  ctx.lineCap = "round";
  const grow = (startX, startY, angle, length, width) => {
    const endX = startX + Math.cos(angle) * length;
    const endY = startY + Math.sin(angle) * length;
    const strokes = [[width, rgba(mix(mood.groundDark, [0, 0, 0], 0.45)), 0], [width * 0.28, rgba(mood.keyLight, 0.3), -width * 0.3]];
    for (const [lineWidth, style, shift] of strokes) {
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = style;
      ctx.beginPath();
      ctx.moveTo(startX + shift, startY);
      ctx.lineTo(endX + shift, endY);
      ctx.stroke();
    }
    if (width < 1) return;
    const branches = width > 4 ? 3 : 2;
    for (let i = 0; i < branches; i++) {
      grow(endX, endY, angle + (random() - 0.5) * 1.7, length * (0.55 + random() * 0.25), width * 0.55);
    }
  };
  grow(x, y, -Math.PI / 2 + (random() - 0.5) * 0.3, height * 0.36, height * 0.075);
}

function paintTent(ctx, mood, x, y, size) {
  paintShadow(ctx, x, y, size * 1.5, size * 0.3);
  const apex = [x, y - size];
  fillPolygon(ctx, [apex, [x - size * 0.95, y], [x + size * 0.15, y + size * 0.1]], rgba(mix([62, 24, 26], mood.keyLight, 0.16)));
  fillPolygon(ctx, [apex, [x + size * 0.15, y + size * 0.1], [x + size * 0.85, y - size * 0.04]], rgba([24, 10, 15]));
  fillPolygon(ctx, [[x - size * 0.12, y - size * 0.6], [x - size * 0.5, y + size * 0.03], [x - size * 0.08, y + size * 0.07]], rgba([255, 142, 58], 0.75));
  ctx.strokeStyle = rgba(mood.keyLight, 0.5);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.95, y);
  ctx.lineTo(...apex);
  ctx.lineTo(x + size * 0.12, y - size * 1.2);
  ctx.stroke();
}

function paintSpikes(ctx, mood, random, x, y) {
  for (let i = 0; i < 5; i++) {
    const foot = x + i * 7;
    const height = 15 + random() * 8;
    const lean = (random() - 0.5) * 9;
    fillPolygon(ctx, [[foot - 2, y], [foot + lean, y - height], [foot + 2, y]], rgba(mix(mood.rockNear, [0, 0, 0], 0.3)));
    ctx.strokeStyle = rgba(mood.keyLight, 0.32);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(foot - 1.6, y);
    ctx.lineTo(foot + lean, y - height);
    ctx.stroke();
  }
}

function paintWarCamp(ctx, mood) {
  const random = createRandom(71);
  const tents = [[24, 128, 19], [70, 121, 12], [458, 129, 20], [412, 121, 12], [-36, 136, 26], [-96, 126, 18], [-170, 140, 30], [-246, 128, 20], [522, 136, 25], [586, 126, 17], [652, 141, 30], [735, 128, 21]];
  for (const [x, y, size] of tents) paintTent(ctx, mood, x, y, size);
  // Boulders frame the pass through which the barbarians pour down.
  for (const [x, y, size] of [[158, 196, 17], [140, 206, 11], [326, 194, 18], [346, 206, 12], [176, 204, 8], [306, 204, 7]]) {
    paintRock(ctx, mood, random, x, y, size);
  }
  for (const x of [84, 366, -70, 540, -210, 690]) paintSpikes(ctx, mood, random, x, 180);
}

function scatterProps(ctx, bounds, mood) {
  const random = createRandom(29);
  const items = [];
  for (let i = 0; i < 120; i++) {
    const y = 240 + random() * 320;
    const x = -700 + random() * 1880;
    const inLanes = x > 10 && x < FIELD.width - 10;
    // Few and small props where the barbarians run: the lanes have to stay calm.
    if (inLanes && random() < 0.55) continue;
    items.push({ x, y, size: (inLanes ? 3 + random() * 4 : 6 + random() * 13) * (0.5 + y / 700), kind: random() });
  }
  items.sort((a, b) => a.y - b.y);
  for (const { x, y, size, kind } of items) {
    if (kind < 0.55) paintRock(ctx, mood, random, x, y, size);
    else paintGrassTuft(ctx, mood, random, x, y, size * 1.5);
  }
  for (const [x, y, height] of [[-120, 300, 120], [600, 285, 105], [-255, 380, 170], [742, 372, 165], [-420, 330, 140], [900, 340, 150]]) {
    paintDeadTree(ctx, mood, random, x, y, height);
  }
}

function paintBattleRemains(ctx, mood) {
  for (const [x, y, size, tilt] of [[66, 318, 8, 0.4], [398, 402, 10, -0.5], [118, 486, 11, -0.2], [-60, 420, 14, 0.3], [548, 470, 14, -0.4]]) {
    paintBrokenShield(ctx, mood, x, y, size, tilt);
  }
  for (const [x, y, length, lean] of [[30, 392, 34, 7], [452, 312, 28, -6], [444, 508, 38, 9], [20, 520, 38, -8], [-40, 330, 36, 8], [530, 380, 40, -10]]) {
    paintPlantedSpear(ctx, mood, x, y, length, lean);
  }
}

function paintStake(ctx, mood, x, lean, height) {
  const wood = ctx.createLinearGradient(x - 3, 0, x + 3, 0);
  wood.addColorStop(0, rgba(mix([134, 96, 62], mood.keyLight, 0.3)));
  wood.addColorStop(0.45, rgba([84, 56, 38]));
  wood.addColorStop(1, rgba([26, 16, 14]));
  const foot = FINISH_Y + 6;
  fillPolygon(ctx, [[x - 3, foot], [x - 2.4 + lean, foot - height + 7], [x + lean, foot - height], [x + 2.4 + lean, foot - height + 7], [x + 3, foot]], wood);
  fillPolygon(ctx, [[x - 2.4 + lean, foot - height + 7], [x + lean, foot - height], [x + 0.6 + lean, foot - height + 8]], rgba([226, 190, 138], 0.85));
}

const LANTERN_SPACING = 80;
export const LANTERN_Y = FINISH_Y - 19;

export function lanternPositions(view) {
  const first = Math.floor((view.left - BLEED) / LANTERN_SPACING);
  const last = Math.ceil((view.right + BLEED) / LANTERN_SPACING);
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * LANTERN_SPACING);
}

function paintPennantRope(ctx, x) {
  const sag = (t) => FINISH_Y - 13 + Math.sin(t * Math.PI) * 7;
  ctx.strokeStyle = "#e9c877";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let t = 0; t <= 1.001; t += 0.1) ctx.lineTo(x + t * LANTERN_SPACING, sag(t));
  ctx.stroke();
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    const left = x + t * LANTERN_SPACING - 3.4;
    const color = i % 2 ? [226, 178, 78] : [66, 112, 206];
    fillPolygon(ctx, [[left, sag(t)], [left + 6.8, sag(t)], [left + 3.4, sag(t) + 9]], rgba(color));
    fillPolygon(ctx, [[left + 3.4, sag(t)], [left + 6.8, sag(t)], [left + 3.4, sag(t) + 9]], "rgba(10,10,24,0.35)");
  }
}

function paintLanternPost(ctx, x) {
  const wood = ctx.createLinearGradient(x - 3, 0, x + 3, 0);
  wood.addColorStop(0, "#a5794c");
  wood.addColorStop(1, "#24160f");
  ctx.fillStyle = wood;
  ctx.fillRect(x - 2.6, FINISH_Y - 16, 5.2, 23);
  ctx.fillStyle = "#2a2320";
  ctx.fillRect(x - 4, LANTERN_Y - 5, 8, 10);
  ctx.fillStyle = "#ffdc8c";
  ctx.fillRect(x - 2.6, LANTERN_Y - 3.6, 5.2, 7.4);
  fillPolygon(ctx, [[x - 5.4, LANTERN_Y - 5], [x, LANTERN_Y - 10], [x + 5.4, LANTERN_Y - 5]], "#3a302a");
}

function paintFinishLine(ctx, view, bounds, mood) {
  const random = createRandom(83);
  const ditch = ctx.createLinearGradient(0, FINISH_Y - 9, 0, FINISH_Y + 12);
  ditch.addColorStop(0, "rgba(4,5,12,0)");
  ditch.addColorStop(0.6, "rgba(4,5,12,0.8)");
  ditch.addColorStop(1, "rgba(4,5,12,0.95)");
  ctx.fillStyle = ditch;
  ctx.fillRect(bounds.left, FINISH_Y - 9, bounds.right - bounds.left, LAND_BOTTOM - FINISH_Y);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawGlow(ctx, [255, 176, 74], CENTER_X, FINISH_Y - 4, (bounds.right - bounds.left) * 0.9, 26, 0.5);
  ctx.restore();
  for (let x = bounds.left; x < bounds.right; x += 11.5) paintStake(ctx, mood, x, (random() - 0.5) * 7, 19 + random() * 7);
  const posts = lanternPositions(view);
  posts.forEach((x) => paintPennantRope(ctx, x));
  posts.forEach((x) => paintLanternPost(ctx, x));
}

export function createLandLayer(view, mood) {
  const bounds = { left: view.left - BLEED, right: view.right + BLEED, top: view.top - BLEED, bottom: LAND_BOTTOM };
  const mountains = createMountainLayer(bounds, mood);
  const ground = createGroundLayer(bounds, mood);
  return createLayer(bounds, view.scale, (ctx) => {
    drawLayer(ctx, mountains);
    drawLayer(ctx, ground);
    drawGlow(ctx, mood.haze, CENTER_X, PLATEAU_Y, (bounds.right - bounds.left) * 0.6, 20, 0.4);
    paintWarCamp(ctx, mood);
    scatterProps(ctx, bounds, mood);
    paintBattleRemains(ctx, mood);
    paintFinishLine(ctx, view, bounds, mood);
  });
}
