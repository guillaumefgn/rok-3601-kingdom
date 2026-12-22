import { drawEmbers, drawFlame } from "./fire.js";
import { TAU, seededRandom } from "./motion.js";
import { drawCrack, ellipse, fillGlowing, fillPath, onSide, polygon, sculpt, strokeLine, strokePath } from "./shapes.js";
import { drawGlow, drawSpriteAt, getSprite, matchResolution } from "./sprites.js";

const AXE_SPIN = 13;
const PAINTERS = { fireball: drawFireball, axe: drawAxe, meteor: drawMeteor };

export function drawProjectile(ctx, projectile, time) {
  matchResolution(ctx);
  PAINTERS[projectile.kind](ctx, projectile, time);
}

/** Vector that points backwards along the flight, `length` units long. */
function wake({ vx, vy }, length) {
  const speed = Math.hypot(vx, vy) || 1;
  return { x: (-vx / speed) * length, y: (-vy / speed) * length };
}

function addLight(ctx, paint) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  paint();
  ctx.restore();
}

const boxAround = (radius) => ({ left: -radius, top: -radius, right: radius, bottom: radius });

function drawFireball(ctx, projectile, time) {
  const { x, y, vx, vy, radius, age, id } = projectile;
  const scale = radius / 13;
  const flicker = Math.sin(time * 26 + id * 2);
  const shell = getSprite("fire-shell", { left: -26, top: -58, right: 26, bottom: 26 }, paintFireShell);
  const angle = Math.atan2(vy, vx) - Math.PI / 2;
  addLight(ctx, () => drawGlow(ctx, x, y, radius * 3.2, "255,84,20", 0.55));
  drawFlame(ctx, x, y, radius * 1.25, wake(projectile, radius * 5), time, { seed: id, puffs: 9, rate: 2.2 });
  // Flipping the tongues several times per second makes the flame lick from side to side.
  const flip = Math.floor(age * 14) % 2 ? 1 : -1;
  drawSpriteAt(ctx, shell, x, y, { angle: angle + flicker * 0.06, scaleX: flip * scale, scaleY: scale * (1 + flicker * 0.12) });
  addLight(ctx, () => drawGlow(ctx, x, y, radius * 1.15, "255,214,120", 0.75 + flicker * 0.15));
}

const FIRE_LAYERS = [
  { color: "190,28,10", size: 1.02, blur: 9 }, { color: "255,96,20", size: 0.86, blur: 7 },
  { color: "255,176,48", size: 0.64, blur: 6 }, { color: "255,244,190", size: 0.4, blur: 5 },
];

/** Drop of fire falling downwards, its tongues pulled up by the speed. */
function paintFireShell(ctx) {
  for (const { color, size, blur } of FIRE_LAYERS) {
    const heat = ctx.createLinearGradient(0, 14, 0, -44);
    heat.addColorStop(0, `rgba(${color},0.95)`);
    heat.addColorStop(0.45, `rgba(${color},0.8)`);
    heat.addColorStop(1, `rgba(${color},0.05)`);
    ctx.save();
    ctx.scale(size, size);
    const drop = new Path2D("M0,14 C11,14 15,5 13,-5 C12,-13 16,-19 13,-29 C10,-23 7,-20 6,-14 C5,-24 1,-31 3,-45 C-5,-36 -5,-25 -5,-17 C-8,-21 -9,-25 -9,-32 C-15,-23 -12,-14 -13,-5 C-15,5 -11,14 0,14 Z");
    fillGlowing(ctx, drop, heat, `rgba(${color},0.8)`, blur);
    ctx.restore();
  }
}

function drawAxe(ctx, projectile, time) {
  const { x, y, radius, age, id } = projectile;
  const sprite = getSprite("thrown-axe", boxAround(27), paintThrownAxe);
  const scale = radius / 15;
  const angle = age * AXE_SPIN + id;
  drawFlame(ctx, x, y, radius * 0.7, wake(projectile, radius * 3), time, { seed: id, puffs: 5, alpha: 0.6 });
  // Fading copies of the previous angles read as a fast spin.
  for (const [delay, alpha] of [[0.75, 0.14], [0.5, 0.24], [0.25, 0.4]]) {
    ctx.globalAlpha = alpha;
    drawSpriteAt(ctx, sprite, x, y, { angle: angle - delay, scaleX: scale, scaleY: scale });
  }
  ctx.globalAlpha = 1;
  drawSpriteAt(ctx, sprite, x, y, { angle, scaleX: scale, scaleY: scale });
  addLight(ctx, () => drawGlow(ctx, x, y, radius * 2, "255,70,30", 0.35));
}

function paintThrownAxe(ctx) {
  sculpt(ctx, polygon([[-1.8, -20], [1.8, -20], [2.2, 24], [-2.2, 24]]), { base: "#4a2a20", light: "#b07a5a", shade: "#160806" }, 1.6);
  for (const y of [8, 13, 18]) strokeLine(ctx, [[-2, y], [2, y + 1.6]], "#d9a441", 1.2);
  const edge = new Path2D("M14,-24 C22,-15 22,-3 14,5");
  for (const side of [-1, 1]) {
    onSide(ctx, side, () => {
      strokePath(ctx, edge, "rgba(255,80,24,0.4)", 6);
      sculpt(ctx, new Path2D("M1,-15 C6,-16 10,-19 14,-24 C22,-15 22,-3 14,5 C10,0 6,-3 1,-4 Z"), { base: "#4b4f63", light: "#c8d2ea", shade: "#0e0f1a" }, 3.6);
      strokePath(ctx, edge, "#ff8a3a", 2.4);
      strokePath(ctx, edge, "#fff0c0", 1);
    });
  }
  sculpt(ctx, ellipse(0, -9.5, 4), { base: "#b3202c", light: "#ffb09a", shade: "#3a060c" }, 2);
}

function drawMeteor(ctx, projectile, time) {
  const { x, y, radius, age, id } = projectile;
  addLight(ctx, () => drawGlow(ctx, x, y, radius * 2.7, "255,72,16", 0.6));
  drawFlame(ctx, x, y, radius * 1.5, wake(projectile, radius * 3.6), time, { seed: id, puffs: 10, rate: 1.5 });
  const scale = radius / 28;
  drawSpriteAt(ctx, getSprite("meteor", boxAround(34), paintMeteor), x, y, { angle: age * 1.6 + id, scaleX: scale, scaleY: scale });
  addLight(ctx, () => drawGlow(ctx, x, y + radius * 0.35, radius * 1.1, "255,120,40", 0.35 + Math.sin(time * 11) * 0.1));
  drawEmbers(ctx, x, y, radius * 1.45, time, { count: 8, seed: id });
}

const METEOR_CORNERS = 15;

function paintMeteor(ctx) {
  const random = seededRandom(42);
  const outline = [];
  for (let corner = 0; corner < METEOR_CORNERS; corner++) {
    const angle = ((corner + random() * 0.6) / METEOR_CORNERS) * TAU;
    const distance = 23 + random() * 9;
    outline.push([Math.cos(angle) * distance, Math.sin(angle) * distance]);
  }
  const rock = polygon(outline);
  strokePath(ctx, rock, "rgba(255,96,24,0.75)", 4);
  sculpt(ctx, rock, { base: "#4a3230", light: "#c9805a", shade: "#120708" }, 9);
  paintFacets(ctx, outline, random);
  for (const [x, y, radiusX, radiusY] of [[-10, -9, 7, 5.5], [11, 3, 5, 6], [-5, 13, 5.5, 4], [7, -16, 3.6, 3]]) {
    sculpt(ctx, ellipse(x, y, radiusX, radiusY, 0.4), { base: "#2c1a1b", light: "#1a0c0e", shade: "#8a4a36" }, 2.6);
  }
  drawCrack(ctx, [[-26, -3], [-15, 0], [-8, -2], [0, 3], [6, -3], [15, -6], [25, -12]], 1.5);
  drawCrack(ctx, [[0, 3], [2, 12], [-2, 19], [1, 27]], 1.3);
  drawCrack(ctx, [[-8, -2], [-3, -12], [-6, -20], [-2, -27]], 1.2);
  drawCrack(ctx, [[2, 12], [12, 15], [19, 21]], 1);
}

/** Flat broken faces between the centre and the edge keep the rock from looking like a ball. */
function paintFacets(ctx, outline, random) {
  outline.forEach((corner, index) => {
    const next = outline[(index + 1) % outline.length];
    const inner = [(corner[0] + next[0]) * (0.2 + random() * 0.14), (corner[1] + next[1]) * (0.2 + random() * 0.14)];
    const lit = random() > 0.5;
    fillPath(ctx, polygon([corner, next, inner]), lit ? "rgba(255,170,120,0.16)" : "rgba(10,2,6,0.34)");
  });
}
