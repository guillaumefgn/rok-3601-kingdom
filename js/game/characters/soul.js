import { clamp, easeInOut, easeOut, fadeSince, lerp, solveJoint } from "./motion.js";
import { drawBone, drawCloth, drawGlow, drawGroundShadow, drawSpriteAt, getSprite, matchResolution } from "./sprites.js";
import {
  drawFur, ellipse, fillPath, limb, polygon, sculpt, strokeLine, strokePath,
} from "./shapes.js";

const STEEL = { base: "#8590a6", light: "#f0f6ff", shade: "#1e2436" };
const VIOLET = { base: "#3b2a6e", light: "#8d74d8", shade: "#120a28" };
const GOLD = { base: "#dba53a", light: "#fff3b8", shade: "#6a3d0a" };
const CRIMSON = { base: "#9c2338", light: "#e2566a", shade: "#3c0713" };
const GLOVE = { base: "#5b3620", light: "#c98f5e", shade: "#1c0d06" };
const WOOD = { base: "#6a3a1c", light: "#d29a5c", shade: "#22100a" };

const RELEASE_DURATION = 0.07;
// Shorter than the bow's cooldown (0.3 s), so the string is back before the next shot.
const REDRAW_END = 0.27;
const TOP_SPEED = 330;
const STRIDE_RATE = 15;
// The bow is held right of the crown: the arrow must stay visible, on the line where it will fly.
const BOW_X = 4;
const BOW_Y = -45;
const BONE_LENGTH = 17;

export function drawSoul(ctx, state, time) {
  matchResolution(ctx);
  const { soul } = state;
  const speed = clamp(soul.vx / TOP_SPEED, -1, 1);
  const flash = fadeSince(soul.sinceHit, 0.35) * 0.65;
  const stagger = Math.sin(soul.sinceHit * 60) * flash * 3 || 0;
  const pose = soulPose(speed, bowDraw(soul.sinceShot), time);

  drawGroundShadow(ctx, soul.x + 3, soul.y + 39, 30, 9, 0.85);
  ctx.save();
  ctx.translate(soul.x + stagger, soul.y);
  drawLegs(ctx, pose, time, flash);
  ctx.translate(0, pose.bounce);
  ctx.rotate(speed * 0.07);
  drawBow(ctx, pose, soul.sinceShot);
  drawBowArm(ctx, pose, flash);
  drawNockedArrow(ctx, pose);
  drawBody(ctx, pose, time, flash);
  drawStringArm(ctx, pose, flash);
  ctx.restore();
}

/** How far the string is pulled: 1 when the bow is ready, 0 when the arrow has just left. */
function bowDraw(sinceShot) {
  if (sinceShot < RELEASE_DURATION) return 1 - easeOut(sinceShot / RELEASE_DURATION);
  return easeInOut((sinceShot - RELEASE_DURATION) / (REDRAW_END - RELEASE_DURATION));
}

function soulPose(speed, draw, time) {
  const effort = Math.abs(speed);
  const breath = Math.sin(time * 2.4) * 0.7 * (1 - effort);
  const recoil = (1 - draw) * 2;
  return {
    speed,
    effort,
    draw,
    breath,
    bounce: breath * 0.6 - Math.abs(Math.sin(time * STRIDE_RATE)) * 3 * effort,
    grip: { x: BOW_X, y: BOW_Y + recoil + breath * 0.4 },
    stringHand: { x: lerp(BOW_X + 5, BOW_X + 1.5, draw), y: lerp(-33, -15, draw) + breath * 0.3 },
  };
}

function drawLegs(ctx, { speed, effort }, time, flash) {
  for (const side of [-1, 1]) {
    const stride = Math.sin(time * STRIDE_RATE + (side > 0 ? Math.PI : 0));
    const footX = side * 6.5 + stride * 9 * speed;
    const lift = Math.max(0, Math.cos(time * STRIDE_RATE + (side > 0 ? Math.PI : 0))) * 6 * effort;
    drawSpriteAt(ctx, getSprite("soul-leg", { left: -9, top: -20, right: 9, bottom: 9 }, paintLeg), footX - 2, 33 - lift, {
      angle: -stride * 0.3 * speed, flash,
    });
  }
}

/** Armoured calf and heel, seen from behind. */
function paintLeg(ctx) {
  sculpt(ctx, limb({ x: 0, y: -14 }, { x: 0, y: -6 }, 6.4, 5.4), VIOLET, 3);
  sculpt(ctx, limb({ x: 0, y: -7 }, { x: 0, y: 0 }, 5.8, 4.4), STEEL, 3);
  strokePath(ctx, new Path2D("M-5,-7 Q0,-4.6 5,-7 M-4.4,-2 Q0,0.4 4.4,-2"), "rgba(20,24,40,0.7)", 1);
  sculpt(ctx, new Path2D("M-5,-1 Q0,-3 5,-1 L6,6 Q0,9 -6,6 Z"), STEEL, 2.6);
  strokeLine(ctx, [[-5.4, 4.6], [0, 6.4], [5.4, 4.6]], "#dba53a", 1.2);
}

function drawBody(ctx, { speed, breath }, time, flash) {
  drawSpriteAt(ctx, getSprite("soul-quiver", { left: -12, top: -24, right: 12, bottom: 22 }, paintQuiver), 14, 8, { angle: 0.42, flash });
  const flutter = 1.6 + Math.abs(speed) * 2.6;
  const waveRate = 2.6 + Math.abs(speed) * 7;
  drawCloth(ctx, getSprite("soul-cape", { left: -40, top: -24, right: 34, bottom: 42 }, paintCape, CLOTH_FINISH), (ratio) => {
    const freedom = ratio * ratio;
    return freedom * (-speed * 22 + Math.sin(time * waveRate - ratio * 4.2) * flutter);
  }, flash);
  drawSpriteAt(ctx, getSprite("soul-collar", { left: -34, top: -26, right: 28, bottom: 8 }, paintCollar, CLOTH_FINISH), 0, breath * 0.4, { flash });
  drawSpriteAt(ctx, getSprite("soul-head", { left: -16, top: -22, right: 16, bottom: 18 }, paintHead), -9, -24 + breath * 0.6, {
    angle: speed * 0.12, scaleX: 0.86, scaleY: 0.92, flash,
  });
}

function paintCape(ctx) {
  const cape = new Path2D("M-17,-17 C-21,-4 -23,14 -27,29 Q-23,34 -18,31 Q-13,36 -8,32 Q-3,37 3,32 Q8,35 12,30.5 Q17,32 20,27 C16,12 13,-4 8,-17 Z");
  sculpt(ctx, cape, CRIMSON, 7);
  ctx.save();
  ctx.clip(cape);
  paintFolds(ctx);
  paintCapeEmblem(ctx);
  ctx.restore();
  const hem = [[-26.6, 27.5], [-18, 29.6], [-8, 31], [3, 31], [12, 29.6], [19.8, 26]];
  strokeLine(ctx, hem.map(([x, y]) => [x * 0.98, y - 8]), VIOLET.base, 4);
  strokeLine(ctx, hem.map(([x, y]) => [x * 0.96, y - 10.2]), "#f0c25a", 0.9);
  strokeLine(ctx, hem.map(([x, y]) => [x, y - 5.4]), "#6a3d0a", 2.6);
  strokeLine(ctx, hem.map(([x, y]) => [x, y - 5.8]), "#f0c25a", 1.5);
  drawFur(ctx, hem.map(([x, y]) => [x, y - 3]), { length: 6.5, width: 3.4, count: 22, spread: 0.25, colors: ["#7d839c", "#c3c8d6", "#f0f2f7"], seed: 31 });
  paintErmineSpots(ctx, [[-22, 29], [-14, 31], [-5, 32], [4, 32], [13, 30]]);
}

const CLOTH_FINISH = { mood: ["rgba(255,150,60,0.12)", "rgba(120,20,40,0)", "rgba(30,4,34,0.32)"] };

const FOLDS = [
  { top: -12, middle: -17, bottom: -21, width: 4 }, { top: -8, middle: -11, bottom: -13, width: 4.6 },
  { top: -3, middle: -4, bottom: -4, width: 5 }, { top: 1, middle: 4, bottom: 6, width: 4.6 }, { top: 5, middle: 11, bottom: 15, width: 4 },
];

/** Each fold is a dark valley with a lit ridge on its left. */
function paintFolds(ctx) {
  for (const { top, middle, bottom, width } of FOLDS) {
    const valley = new Path2D(`M${top},-16 Q${middle},8 ${bottom - width / 2},42 L${bottom + width / 2},42 Q${middle + 1.4},8 ${top},-16 Z`);
    fillPath(ctx, valley, "rgba(38,3,14,0.62)");
    const ridge = new Path2D(`M${top - 1.6},-14 Q${middle - 3},8 ${bottom - width},42 L${bottom - width / 2 - 0.6},42 Q${middle - 0.6},8 ${top - 1},-14 Z`);
    fillPath(ctx, ridge, "rgba(244,110,126,0.42)");
  }
}

function paintCapeEmblem(ctx) {
  const crown = new Path2D("M-10,16 L-11.5,8 L-7.6,11.6 L-4,5.6 L-0.4,11.6 L3.5,8 L2,16 Z M-10,17.2 L2,17.2 L2,18.8 L-10,18.8 Z");
  ctx.save();
  ctx.globalAlpha = 0.9;
  strokePath(ctx, crown, "#4a0a16", 2.2);
  fillPath(ctx, crown, "#e0ab45");
  strokePath(ctx, new Path2D("M-10.8,9 L-7.6,12.4 L-4,6.8 L-0.8,11.6"), "#fff0b0", 0.8);
  ctx.restore();
}

function paintCollar(ctx) {
  sculpt(ctx, new Path2D("M-24,-7 C-23,-16 -14,-20 -4,-20 C6,-20 14,-16 15,-7 C10,0 3,3 -4,3 C-12,3 -19,0 -24,-7 Z"), { base: "#dfe2ea", light: "#ffffff", shade: "#6c7088" }, 5);
  drawFur(ctx, [[-24, -8], [-15, -1.6], [-4, 0.6], [7, -1.6], [15, -8]], { length: 6, width: 3.4, count: 24, spread: 0.7, colors: ["#70768f", "#b3b9ca", "#e3e6ee"], seed: 17 });
  drawFur(ctx, [[-19, -12], [-4, -8], [11, -12]], { length: 6, width: 3, count: 15, spread: 0.6, colors: ["#c9cedb", "#f3f4f8"], seed: 19 });
  paintErmineSpots(ctx, [[-19, -7], [-13, -2.5], [-6, 0], [2, -0.4], [8, -4], [-10, -9], [2, -9]]);
}

function paintErmineSpots(ctx, spots) {
  for (const [x, y] of spots) fillPath(ctx, new Path2D(`M${x - 1.3},${y - 1.6} Q${x},${y - 3} ${x + 1.3},${y - 1.6} L${x},${y + 3} Z`), "#14121c");
}

/** Back of the head turned towards the enemy, slightly to the right: hair, a sliver of cheek and the crown. */
function paintHead(ctx) {
  sculpt(ctx, ellipse(4.5, 1, 6.5, 7.5), { base: "#d39a72", light: "#ffdcb4", shade: "#5e2c1e" }, 3);
  const hair = new Path2D("M-10,-7 C-13,2 -12,10 -9,14 L-6,11 L-4,15 L-1,11.5 L2,14.5 L4,10 C7,7 6,2 7,-1 L9.5,-7 Z");
  sculpt(ctx, hair, { base: "#5a3420", light: "#b87a48", shade: "#1c0c08" }, 4);
  strokePath(ctx, new Path2D("M-7,-4 Q-9,4 -7,10 M-3,-4 Q-4,5 -3,12 M1,-4 Q1,4 0,10 M5,-4 Q4,2 3,8"), "rgba(24,10,6,0.6)", 1);
  strokePath(ctx, new Path2D("M-5,-4 Q-6.6,3 -5.4,8 M-1,-4 Q-1.6,4 -1,9"), "rgba(226,160,100,0.6)", 0.8);
  paintCrown(ctx);
}

function paintCrown(ctx) {
  // The far side of the ring is drawn first: seeing inside the crown gives it its depth.
  sculpt(ctx, polygon([[-9, -11], [-8, -17], [-4, -13], [0, -19], [4, -13], [8, -17], [9, -11]]), { base: "#9a6a1c", light: "#e8bf5e", shade: "#472804" }, 2);
  sculpt(ctx, ellipse(0, -11, 9.4, 4.4), { base: "#7c1830", light: "#c84660", shade: "#2c0410" }, 2.6);
  const front = new Path2D("M-11,-2 L-13,-17 L-7.6,-9.6 L-5.4,-19 L0,-9 L5.4,-19 L7.6,-9.6 L13,-17 L11,-2 Q0,3 -11,-2 Z");
  sculpt(ctx, front, GOLD, 3.2);
  strokePath(ctx, new Path2D("M-11.2,-6.4 Q0,-1.6 11.2,-6.4"), "rgba(106,61,10,0.8)", 0.9);
  strokePath(ctx, new Path2D("M-10.8,-2.6 Q0,2 10.8,-2.6"), "#fff6cc", 0.9);
  for (const [x, y, color] of [[-7.4, -2.6, "#2f7bff"], [0, -0.8, "#ff2f4a"], [7.4, -2.6, "#2f7bff"]]) paintGem(ctx, x, y, 2.1, color);
  for (const [x, y, color] of [[-13, -17.4, "#ff2f4a"], [-5.4, -19.4, "#2f7bff"], [5.4, -19.4, "#ff2f4a"], [13, -17.4, "#2f7bff"]]) paintGem(ctx, x, y, 1.7, color);
}

function paintGem(ctx, x, y, radius, color) {
  fillPath(ctx, ellipse(x, y, radius + 0.7), "#4a2a06");
  fillPath(ctx, ellipse(x, y, radius), color);
  fillPath(ctx, ellipse(x - radius * 0.35, y - radius * 0.4, radius * 0.38), "#ffffff");
}

function paintQuiver(ctx) {
  for (const x of [-4, 0, 4]) {
    strokeLine(ctx, [[x, 0], [x * 1.3, -13]], "#d9a864", 1.6);
    fillPath(ctx, polygon([[x * 1.3 - 2.4, -20], [x * 1.3, -17], [x * 1.3 + 2.4, -20], [x * 1.3 + 2.2, -11], [x * 1.3, -9], [x * 1.3 - 2.2, -11]]), x ? "#f1ecff" : "#c8324a");
  }
  sculpt(ctx, new Path2D("M-7,-6 L7,-6 L5,18 Q0,21 -5,18 Z"), { base: "#5b3620", light: "#b57a4a", shade: "#1c0d06" }, 4);
  sculpt(ctx, polygon([[-7.6, -7], [7.6, -7], [7.2, -2], [-7.2, -2]]), GOLD, 1.8);
}

function drawBow(ctx, { grip, stringHand, draw }, sinceShot) {
  const flex = draw * 5;
  const tipY = grip.y + 11 + flex;
  const tipX = 35 - flex * 0.7;
  const vibration = Math.sin(sinceShot * 170) * fadeSince(sinceShot, 0.16) * 2.4 || 0;
  const nock = draw > 0.04 ? stringHand : { x: grip.x, y: tipY + vibration };
  strokeLine(ctx, [[grip.x - tipX, tipY], [nock.x - 1, nock.y], [grip.x + tipX, tipY]], "rgba(240,236,220,0.85)", 0.8);
  const limbs = new Path2D();
  for (const side of [-1, 1]) {
    limbs.moveTo(grip.x, grip.y);
    limbs.bezierCurveTo(grip.x + side * 13, grip.y - 5, grip.x + side * (tipX - 8), grip.y + 2 + flex * 0.6, grip.x + side * (tipX - 2), tipY - 1);
    limbs.quadraticCurveTo(grip.x + side * (tipX - 0.5), tipY + 2, grip.x + side * (tipX + 3), tipY - 1);
  }
  for (const [color, width, shift] of [["#140a06", 5.4, 0], [WOOD.base, 3.8, 0], [WOOD.light, 1.3, -1]]) {
    ctx.save();
    ctx.translate(0, shift);
    ctx.lineCap = "round";
    strokePath(ctx, limbs, color, width);
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    fillPath(ctx, ellipse(grip.x + side * (tipX + 1), tipY, 2.2), "#f0c25a");
    fillPath(ctx, ellipse(grip.x + side * 9, grip.y - 1.8, 1.8, 2.8), "#f0c25a");
  }
}

const NOCKED_ARROW_BOX = { left: -6, top: -46, right: 6, bottom: 4 };

function drawNockedArrow(ctx, { stringHand, draw }) {
  if (draw < 0.25) return;
  ctx.save();
  ctx.globalAlpha = clamp((draw - 0.25) * 4);
  drawSpriteAt(ctx, getSprite("soul-nocked-arrow", NOCKED_ARROW_BOX, paintNockedArrow), BOW_X, stringHand.y);
  ctx.globalCompositeOperation = "lighter";
  drawGlow(ctx, BOW_X, stringHand.y - 40, 9, "255,196,84", 0.7 * draw);
  ctx.restore();
}

function paintNockedArrow(ctx) {
  strokeLine(ctx, [[0, 0], [0, -36]], "#2a1408", 2.6);
  strokeLine(ctx, [[-0.2, 0], [-0.2, -36]], "#f0c88a", 1.3);
  sculpt(ctx, polygon([[0, -45], [3.6, -34], [0, -36.5], [-3.6, -34]]), { base: "#ffcf5a", light: "#fffbe0", shade: "#b8731a" }, 1.4);
  for (const side of [-1, 1]) fillPath(ctx, polygon([[0, -7], [side * 3.4, -4], [side * 3.4, 2], [0, -1]]), side < 0 ? "#f4f0ff" : "#b02a40");
}

const BONE_BOX = { left: -8, top: -9, right: 26, bottom: 9 };

function drawBowArm(ctx, { grip }, flash) {
  const shoulder = { x: -20, y: -10 };
  const elbow = solveJoint(shoulder, grip, BONE_LENGTH + 5, BONE_LENGTH + 8, 1);
  drawArmBones(ctx, shoulder, elbow, grip, flash);
}

function drawStringArm(ctx, { stringHand }, flash) {
  const shoulder = { x: 11, y: -8 };
  const elbow = solveJoint(shoulder, stringHand, BONE_LENGTH - 1, BONE_LENGTH + 5, 1);
  drawArmBones(ctx, shoulder, elbow, stringHand, flash);
}

function drawArmBones(ctx, shoulder, elbow, hand, flash) {
  drawBone(ctx, getSprite("soul-upper-arm", BONE_BOX, paintUpperArm), BONE_LENGTH, shoulder, elbow, flash);
  drawBone(ctx, getSprite("soul-forearm", BONE_BOX, paintForearm), BONE_LENGTH, elbow, hand, flash);
}

function paintUpperArm(ctx) {
  sculpt(ctx, limb({ x: 0, y: 0 }, { x: BONE_LENGTH, y: 0 }, 6, 4.8), VIOLET, 3.4);
  sculpt(ctx, new Path2D("M-6,-4 C-4,-9 4,-8 6,0 C4,8 -4,8 -6,5 Z"), STEEL, 3.4);
  strokePath(ctx, new Path2D("M4.6,-4 Q6.4,0 4.6,4 M10,-5 Q11.6,0 10,5"), "#f0c25a", 1.4);
}

function paintForearm(ctx) {
  sculpt(ctx, limb({ x: 0, y: 0 }, { x: BONE_LENGTH, y: 0 }, 4.4, 2.8), VIOLET, 3);
  sculpt(ctx, new Path2D("M3,-4.6 L14,-3.6 L15.4,0 L14,3.6 L3,4.6 L5,0 Z"), STEEL, 2.4);
  strokePath(ctx, new Path2D("M3.4,-4.4 L5.2,0 L3.4,4.4 M13.8,-3.4 L15,0 L13.8,3.4"), "#f0c25a", 1.1);
  sculpt(ctx, polygon([[-3.6, -3], [0, -5.6], [3.2, -2.6], [3.2, 2.6], [0, 4.6], [-3.6, 3]]), STEEL, 2);
  sculpt(ctx, ellipse(BONE_LENGTH + 1.4, 0, 3.7, 3.3), GLOVE, 1.8);
}
