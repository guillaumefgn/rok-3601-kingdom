import { BARBARIAN_KINDS } from "../config.js";
import { BRUTE } from "./brute.js";
import { drawEmbers, drawFlame } from "./fire.js";
import { TAU, clamp, easeOut, fadeSince, fract } from "./motion.js";
import { RAIDER } from "./raider.js";
import { RUNNER } from "./runner.js";
import { drawGlow, drawGroundShadow, drawSpriteAt, getSprite, matchResolution } from "./sprites.js";

const KINDS = { raider: RAIDER, runner: RUNNER, brute: BRUTE };
const RUN_FRAMES = 12;
// Legs tucked in: the pose used while flying.
const LEAP_FRAME = 9;
const HURL_DURATION = 0.5;
const HEIGHT_PER_RADIUS = 2.6;
const PAINTED_HEIGHT = 100;
const FINISH = {
  rim: { colors: ["#ffd9a4", "#ffb67a", "#8aa0dc"], width: 0.9, contour: "rgba(5,5,14,0.9)" },
  mood: ["rgba(255,140,60,0.16)", "rgba(60,30,40,0)", "rgba(10,12,40,0.34)"],
};

/** Every run frame, most common kind first. Later wounds of a brute are baked last. */
const FRAMES_TO_BAKE = [["raider", 1], ["runner", 1], ["brute", 1], ["brute", 0.6], ["brute", 0.3]].flatMap(([kind, health]) =>
  Array.from({ length: KINDS[kind].looks * RUN_FRAMES }, (_, index) => ({
    barbarian: { kind, id: Math.floor(index / RUN_FRAMES), health, maxHealth: 1 },
    frame: index % RUN_FRAMES,
  })));
const baking = { resolution: 0, next: 0 };

/** Bakes one frame per call, so that the first barbarians do not freeze the game while their sprites are painted. */
export function bakeNextBarbarianFrame(ctx) {
  const resolution = matchResolution(ctx);
  if (baking.resolution !== resolution) Object.assign(baking, { resolution, next: 0 });
  if (baking.next >= FRAMES_TO_BAKE.length) return;
  const { barbarian, frame } = FRAMES_TO_BAKE[baking.next++];
  runSprite(barbarian, frame);
}

export function drawBarbarian(ctx, barbarian, time) {
  matchResolution(ctx);
  const hurl = clamp(barbarian.age / HURL_DURATION);
  if (hurl < 1) drawHurled(ctx, barbarian, hurl, time);
  else drawRunning(ctx, barbarian);
}

function drawRunning(ctx, barbarian) {
  const { x, y, vx, radius, age, id, sinceHit } = barbarian;
  const { cadence } = KINDS[barbarian.kind];
  const frame = Math.floor(fract(age * cadence + id * 0.37) * RUN_FRAMES);
  const recoil = fadeSince(sinceHit, 0.18);
  drawGroundShadow(ctx, x + radius * 0.2, y + radius * 1.25, radius * 1.15, radius * 0.4, 0.75);
  drawSpriteAt(ctx, runSprite(barbarian, frame), x, y - recoil * 5, {
    angle: clamp(vx * 0.0022, -0.16, 0.16),
    scaleY: 1 - recoil * 0.08,
    flash: recoil * 0.85,
  });
}

/** Tumbles out of Lucifer's hand, small and spinning, and lands on both feet at the end. */
function drawHurled(ctx, { kind, x, y, radius, id, health, maxHealth, sinceHit }, hurl, time) {
  const height = Math.sin(hurl * Math.PI) * radius * 1.3;
  const direction = id % 2 ? 1 : -1;
  const size = 0.55 + 0.45 * easeOut(hurl);
  const magic = 1 - hurl * 0.75;
  const bodyY = y - height;
  drawGroundShadow(ctx, x, y + radius * 1.25, radius * size, radius * 0.35 * size, 0.6 * hurl);
  drawFlame(ctx, x, bodyY, radius * 1.05, { x: -direction * radius * 0.5, y: -radius * 2.6 }, time, { seed: id, puffs: 5, alpha: magic });
  drawSpriteAt(ctx, runSprite({ kind, id, health, maxHealth }, LEAP_FRAME), x, bodyY, {
    angle: direction * (1 - easeOut(hurl)) * TAU,
    scaleX: size,
    scaleY: size,
    flash: fadeSince(sinceHit, 0.18) * 0.85,
  });
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawGlow(ctx, x, bodyY, radius * 1.7, "255,96,28", 0.42 * magic);
  ctx.restore();
  drawEmbers(ctx, x, bodyY, radius * 1.7, time, { count: 7, seed: id, alpha: magic });
}

function runSprite({ kind, id, health, maxHealth }, frame) {
  const { looks, box, paint } = KINDS[kind];
  const look = id % looks;
  const wounds = woundLevel(health, maxHealth);
  const unit = (BARBARIAN_KINDS[kind].radius * HEIGHT_PER_RADIUS) / PAINTED_HEIGHT;
  const scaledBox = { left: box.left * unit, top: box.top * unit, right: box.right * unit, bottom: box.bottom * unit };
  return getSprite(`${kind}:${look}:${wounds}:${frame}`, scaledBox, (bake) => {
    bake.scale(unit, unit);
    paint(bake, (frame / RUN_FRAMES) * TAU, look, wounds);
  }, FINISH);
}

function woundLevel(health, maxHealth) {
  const ratio = health / maxHealth;
  if (ratio > 0.7) return 0;
  return ratio > 0.4 ? 1 : 2;
}
