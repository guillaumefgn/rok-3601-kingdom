import { THROW_RECOVERY, THROW_WINDUP } from "../config.js";
import { drawEmbers, drawFlame } from "./fire.js";
import { clamp, easeInOut, easeOut, fadeSince, fract, lerp, mixPoses, solveJoint } from "./motion.js";
import { paintBreastplate, paintCape, paintForearm, paintHelm, paintLegs, paintPauldron, paintUpperArm, paintWing } from "./lucifer-parts.js";
import { drawBone, drawCloth, drawGlow, drawGroundShadow, drawSpriteAt, getSprite, matchResolution } from "./sprites.js";

// The parts are painted about 120 units tall, horns to toes.
const WAVES_SCALE = 0.86;
const DUEL_SCALE = WAVES_SCALE * 1.45;
const BACK_TO_IDLE_DURATION = 0.4;
const TOP_SPEED = 175;
const UPPER_ARM = 22;
const FOREARM = 24;

// Hands are relative to the chest. `right` is the throwing hand, on the left of the screen because Lucifer faces us.
const REST = {
  rightX: -39, rightY: 10, leftX: 39, leftY: 10, lean: 0, bodyY: 0, headTilt: 0, headY: 0, wings: 0, rightFire: 0.55, leftFire: 0.55, roar: 0,
};
const WINDUP = {
  rightX: -36, rightY: -56, leftX: 40, leftY: -8, lean: -0.13, bodyY: -7, headTilt: 0.1, headY: -2, wings: 1, rightFire: 2.2, leftFire: 0.7, roar: 0.4,
};
const HURL = {
  rightX: -5, rightY: 40, leftX: 44, leftY: -22, lean: 0.17, bodyY: 9, headTilt: -0.06, headY: 5, wings: -0.7, rightFire: 0.9, leftFire: 0.5, roar: 1,
};
const BOTH_HANDS_UP = { ...WINDUP, rightX: -32, leftX: 32, leftY: -56, lean: 0, headTilt: 0, leftFire: 2.2 };
const BOTH_HANDS_DOWN = { ...HURL, rightX: -17, leftX: 17, leftY: 40, lean: 0, headTilt: 0, leftFire: 0.9 };

const POINT_AT_CASTLE = { ...REST, rightX: -16, rightY: 30, leftX: 36, leftY: 4, lean: 0.09, bodyY: 3, headTilt: -0.1, headY: 2, roar: 0.6, rightFire: 0.8 };
const CALL_THE_HORDE = { ...REST, rightX: -46, rightY: -26, leftX: 46, leftY: -26, headY: -3, wings: 0.7, roar: 0.9, rightFire: 1, leftFire: 1 };
const LAUGH = { ...REST, rightX: -35, rightY: 6, leftX: 27, leftY: -10, headTilt: 0.16, headY: -3, wings: 0.25, roar: 1 };
const TAUNTS = [POINT_AT_CASTLE, CALL_THE_HORDE, LAUGH];
const TAUNT_PERIOD = 2.6;

export function drawLucifer(ctx, state, time) {
  matchResolution(ctx);
  const { lucifer, mode } = state;
  const scale = mode === "duel" ? DUEL_SCALE : WAVES_SCALE;
  const pose = luciferPose(state, time);
  const pain = fadeSince(lucifer.sinceHit, 0.3);
  const look = {
    phase: lucifer.phase,
    speed: clamp(lucifer.vx / TOP_SPEED, -1, 1),
    flash: pain * 0.5,
    hover: Math.sin(time * 2.1) * 3.2,
    time,
  };
  drawGroundShadow(ctx, lucifer.x, lucifer.y + 54 * scale, 34 * scale, 9 * scale, 0.8);
  ctx.save();
  ctx.translate(lucifer.x + Math.sin(time * 90) * pain * 3, lucifer.y + (look.hover - pain * 6) * scale);
  ctx.scale(scale, scale);
  drawAura(ctx, look);
  ctx.translate(0, pose.bodyY);
  ctx.rotate(pose.lean + look.speed * 0.13 - pain * 0.1);
  drawWings(ctx, pose, look);
  drawCape(ctx, look);
  drawTrunk(ctx, pose, look);
  drawArms(ctx, pose, look);
  if (lucifer.action === "release") drawThrowTrail(ctx, state, time);
  ctx.restore();
}

const TRAIL_STEPS = 14;
const TRAIL_SPAN = 0.13;

/** Streak of fire where the hands have just passed, so the throw reads even in a single glance. */
function drawThrowTrail(ctx, state, time) {
  const { lucifer } = state;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let step = 0; step < TRAIL_STEPS; step++) {
    const age = (step / TRAIL_STEPS) * TRAIL_SPAN;
    const actionTime = lucifer.actionTime - age;
    if (actionTime < 0) break;
    const past = luciferPose({ ...state, lucifer: { ...lucifer, actionTime } }, time);
    const strength = (1 - step / TRAIL_STEPS) * (1 - lucifer.actionTime / THROW_RECOVERY);
    drawGlow(ctx, past.rightX, past.rightY + 6, 17 * strength + 5, "255,104,30", strength);
    if (usesBothHands(state)) drawGlow(ctx, past.leftX, past.leftY + 6, 17 * strength + 5, "255,104,30", strength);
  }
  ctx.restore();
}

/** Volleys and the last phase of the duel are thrown with both hands. */
const usesBothHands = ({ lucifer, mode, level }) => level === 4 || (mode === "duel" && lucifer.phase === 2);

function luciferPose(state, time) {
  const { action, actionTime } = state.lucifer;
  const bothHands = usesBothHands(state);
  const raised = bothHands ? BOTH_HANDS_UP : WINDUP;
  const thrown = bothHands ? BOTH_HANDS_DOWN : HURL;
  const idle = idlePose(state.mode, time);
  if (action === "windup") return raisePose(idle, raised, easeOut(actionTime / THROW_WINDUP));
  // The arm whips down in the first third of the release, then the follow-through is held.
  if (action === "release") return mixPoses(raised, thrown, easeOut((actionTime / THROW_RECOVERY) * 1.8));
  return mixPoses(thrown, idle, easeInOut(actionTime / BACK_TO_IDLE_DURATION));
}

/** The hands swing wide on their way up: a straight path would cut through the chest. */
function raisePose(idle, raised, ratio) {
  const pose = mixPoses(idle, raised, ratio);
  const detour = Math.sin(ratio * Math.PI) * 20;
  pose.rightX -= detour;
  pose.leftX += detour * 0.4;
  return pose;
}

function idlePose(mode, time) {
  const sway = Math.sin(time * 1.7);
  const pose = mode === "waves" ? tauntPose(time) : { ...REST };
  pose.rightY += sway * 3;
  pose.leftY -= sway * 3;
  pose.rightX += Math.cos(time * 1.3) * 2;
  pose.lean += Math.sin(time * 1.1) * 0.035;
  pose.headTilt += Math.sin(time * 0.9) * 0.1;
  pose.headY += pose.roar * Math.sin(time * 24) * 0.9;
  pose.wings += Math.sin(time * 2.1) * 0.22;
  return pose;
}

/** Eases from rest into a commanding gesture and back, a different one each period. */
function tauntPose(time) {
  const turn = time / TAUNT_PERIOD;
  const taunt = TAUNTS[Math.floor(turn) % TAUNTS.length];
  const progress = fract(turn);
  const strength = easeInOut(progress * 4) * easeInOut((1 - progress) * 4);
  return mixPoses(REST, taunt, strength);
}

function drawAura(ctx, { phase, time }) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const pulse = Math.sin(time * 3) * 0.05;
  drawGlow(ctx, 0, -8, 92, "196,28,34", 0.36 + phase * 0.12 + pulse);
  drawGlow(ctx, 0, -14, 56, "255,96,36", 0.2 + phase * 0.12 + pulse);
  ctx.restore();
  if (phase > 0) drawFlame(ctx, 0, 34, 24 + phase * 6, { x: 0, y: -70 - phase * 22 }, time, { puffs: 9, rate: 0.9, alpha: 0.3 + phase * 0.16 });
}

function drawWings(ctx, { wings }, { phase, flash }) {
  const sprite = getSprite(`lucifer-wing:${phase}`, { left: -6, top: -52, right: 78, bottom: 48 }, (bake) => paintWing(bake, phase));
  for (const side of [-1, 1]) {
    drawSpriteAt(ctx, sprite, side * 9, -14, {
      angle: -side * (wings * 0.3 + 0.02), scaleX: side * (0.92 + wings * 0.16), scaleY: 1 + wings * 0.06, flash,
    });
  }
}

function drawCape(ctx, { speed, time, phase, flash }) {
  const cape = getSprite("lucifer-cape", { left: -46, top: -24, right: 46, bottom: 62 }, paintCape);
  const fury = 1 + phase * 0.35;
  drawCloth(ctx, cape, (ratio) =>
    ratio * (-speed * 24 + Math.sin(time * 3.4 * fury - ratio * 5) * 5.5 * fury + Math.sin(time * 5.3 - ratio * 9) * 1.6), flash);
}

function drawTrunk(ctx, { roar, headTilt, headY }, { phase, time, speed, flash }) {
  const legs = getSprite("lucifer-legs", { left: -26, top: 4, right: 26, bottom: 58 }, paintLegs);
  drawCloth(ctx, legs, (ratio) => ratio * (-speed * 9 + Math.sin(time * 2.3 - ratio * 2) * 1.8), flash);
  drawSpriteAt(ctx, getSprite(`lucifer-chest:${phase}`, { left: -28, top: -30, right: 28, bottom: 24 }, (bake) => paintBreastplate(bake, phase)), 0, 0, { flash });
  drawCoreGlow(ctx, phase, time);
  const helm = getSprite(`lucifer-helm:${phase}`, { left: -34, top: -40, right: 34, bottom: 20 }, (bake) => paintHelm(bake, phase));
  ctx.save();
  ctx.translate(0, -27 + headY);
  ctx.rotate(headTilt);
  if (phase === 2) drawFlame(ctx, 0, -14, 13, { x: 0, y: -34 }, time, { puffs: 7, alpha: 0.75, seed: 3 });
  drawSpriteAt(ctx, helm, 0, 0, { flash });
  drawFaceFire(ctx, roar, phase, time);
  ctx.restore();
}

function drawCoreGlow(ctx, phase, time) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawGlow(ctx, 0, -5, 15 + phase * 5, "255,72,30", 0.55 + Math.sin(time * 4.2) * 0.2);
  ctx.restore();
}

function drawFaceFire(ctx, roar, phase, time) {
  const flicker = Math.sin(time * 17) * 0.1;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const side of [-1, 1]) {
    drawGlow(ctx, side * 5.4, -3.4, 8 + phase * 2.5, "255,84,24", 0.8 + flicker);
    drawGlow(ctx, side * 5.4, -3.4, 3, "255,240,180", 0.85);
  }
  drawGlow(ctx, 0, 8, 6 + roar * 7, "255,96,24", roar * 0.8 + flicker);
  ctx.restore();
}

function drawArms(ctx, pose, look) {
  drawArm(ctx, -1, { x: pose.rightX, y: pose.rightY }, pose.rightFire, look);
  drawArm(ctx, 1, { x: pose.leftX, y: pose.leftY }, pose.leftFire, look);
}

function drawArm(ctx, side, hand, fire, { phase, time, flash }) {
  const box = { left: -11, top: -13, right: 40, bottom: 13 };
  const shoulder = { x: side * 22, y: -17 };
  const elbow = solveJoint(shoulder, hand, UPPER_ARM, FOREARM, side);
  drawBone(ctx, getSprite("lucifer-upper-arm", box, paintUpperArm), UPPER_ARM, shoulder, elbow, flash);
  drawBone(ctx, getSprite("lucifer-forearm", box, paintForearm), FOREARM, elbow, hand, flash);
  drawSpriteAt(ctx, getSprite(`lucifer-pauldron:${phase}`, { left: -16, top: -30, right: 28, bottom: 18 }, (bake) => paintPauldron(bake, phase)), side * 21, -18, {
    scaleX: side, flash,
  });
  if (phase > 0) drawFlame(ctx, side * 27, -26, 7 + phase * 2, { x: side * 3, y: -20 - phase * 5 }, time, { seed: side + 2, puffs: 5, alpha: 0.75 });
  drawHandFire(ctx, elbow, hand, fire * (1 + phase * 0.16), time + side);
}

/** The magic floats just past the claws, along the forearm. */
function drawHandFire(ctx, elbow, hand, power, time) {
  const angle = Math.atan2(hand.y - elbow.y, hand.x - elbow.x);
  const x = hand.x + Math.cos(angle) * 10;
  const y = hand.y + Math.sin(angle) * 10;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawGlow(ctx, x, y, lerp(12, 36, power / 1.7), "255,70,24", 0.65);
  ctx.restore();
  drawFlame(ctx, x, y, 6 + power * 6.5, { x: 0, y: -10 - power * 13 }, time, { seed: 1, puffs: 6 });
  if (power > 1) drawEmbers(ctx, x, y, 13 + power * 9, time, { count: 8, alpha: clamp(power - 0.8) });
}
