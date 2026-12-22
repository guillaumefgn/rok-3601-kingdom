import { FIELD, FINISH_Y } from "../config.js";
import { createRandom } from "./noise.js";
import { drawFlame, drawGlow } from "./sprites.js";

const MIST_BANKS = [
  { y: 196, width: 240, height: 15, speed: 7 },
  { y: 268, width: 300, height: 22, speed: -5 },
  { y: 372, width: 340, height: 28, speed: 6 },
  { y: 486, width: 380, height: 32, speed: -8 },
];
const EMBER_COLOR = [255, 134, 48];
const SMOKE_COLOR = [92, 80, 86];
const CHAR_COLOR = [8, 5, 8];

// Ordered so that a phone, which only sees x 0..480, also shows the first fires.
const CAMP_FIRES = [{ x: 46, y: 146 }, { x: 436, y: 146 }, { x: -120, y: 152 }, { x: 610, y: 150 }, { x: 96, y: 128 }, { x: 388, y: 128 }];

const DAMAGE_FIRES = [
  [{ x: 396, y: 736, size: 34 }, { x: 512, y: 488, size: 40 }, { x: 618, y: 330, size: 46 }],
  [{ x: 84, y: 736, size: 36 }, { x: -32, y: 488, size: 42 }, { x: -134, y: 350, size: 50 }],
  [{ x: 464, y: 648, size: 34 }, { x: 16, y: 648, size: 34 }, { x: 716, y: 440, size: 52 }, { x: -238, y: 450, size: 52 }],
];

// [sideways shift, drop, height] of each flame of a fire, relative to its size.
const DAMAGE_FLAMES = [
  [-0.2, 0.05, 1.1], [0.18, 0.05, 1.3], [-0.5, 0.2, 0.7], [0.5, 0.2, 0.75], [0.02, 0.25, 0.85], [-0.28, 0.34, 0.55], [0.3, 0.34, 0.6],
];

export function drawMist(ctx, view, { color, strength }, time) {
  for (const { y, width, height, speed } of MIST_BANKS) {
    const span = view.right - view.left + width * 2;
    for (let i = 0; i < 2; i++) {
      const travelled = (((time * speed + i * span * 0.5 + y * 3) % span) + span) % span;
      drawGlow(ctx, color, view.left - width + travelled, y, width, height, strength);
    }
  }
}

export function drawCampFires(ctx, count, time) {
  CAMP_FIRES.slice(0, count).forEach(({ x, y }, index) => drawFlame(ctx, x, y, 17, time, index));
}

export function createEmbers(count) {
  const random = createRandom(43);
  return Array.from({ length: count }, () => ({
    x: random(), phase: random(), speed: 0.05 + random() * 0.09, drift: 14 + random() * 30, size: 1.2 + random() * 2.2,
  }));
}

export function drawEmbers(ctx, view, embers, time) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const { x, phase, speed, drift, size } of embers) {
    const life = (phase + time * speed) % 1;
    const emberX = view.left + x * (view.right - view.left) + Math.sin(time * 1.3 + phase * 20) * drift;
    const twinkle = 0.65 + 0.35 * Math.sin(time * 9 + phase * 40);
    drawGlow(ctx, EMBER_COLOR, emberX, FINISH_Y - life * FINISH_Y, size, size, Math.sin(life * Math.PI) * twinkle);
  }
  ctx.restore();
}

function drawSmoke(ctx, x, y, size, time, seed) {
  // Over the lanes the smoke stays low, otherwise it would hide the barbarians close to the line.
  const overLanes = x > 0 && x < FIELD.width;
  const rise = overLanes ? Math.min(size * 3, y - FINISH_Y - 40) : size * 5;
  const puffs = 7;
  for (let i = 0; i < puffs; i++) {
    const life = (time * 0.22 + i / puffs + seed * 0.37) % 1;
    const radius = size * (0.5 + life * 1.1);
    const puffX = x + Math.sin(life * 4 + seed) * size * 0.25 + life * size * 0.5;
    drawGlow(ctx, SMOKE_COLOR, puffX, y - size * 0.4 - life * rise, radius, radius, Math.sin(life * Math.PI) * 0.55);
  }
}

// `severity` 0..3: how many groups of fires burn on the castle.
export function drawCastleDamage(ctx, severity, time) {
  DAMAGE_FIRES.slice(0, severity).flat().forEach(({ x, y, size }, index) => {
    drawSmoke(ctx, x, y, size, time, index);
    drawGlow(ctx, CHAR_COLOR, x, y, size * 1.1, size * 0.9, 1);
    drawGlow(ctx, CHAR_COLOR, x, y, size * 0.8, size * 0.7, 1);
    for (const [shift, drop, height] of DAMAGE_FLAMES) {
      drawFlame(ctx, x + shift * size, y + drop * size, size * height, time, index * 5 + shift * 9);
    }
  });
}
