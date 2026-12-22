import {
  drawCrack, drawFur, ellipse, fillPath, limb, onSide, polygon, sculpt, strokeLine, strokePath, transformed,
} from "./shapes.js";

const PLATE = { base: "#39323f", light: "#b7a3ae", shade: "#0b080f" };
const DARK_PLATE = { base: "#26202b", light: "#7c6672", shade: "#070509" };
const BLOOD = { base: "#8c1626", light: "#ee5a4c", shade: "#2c040c" };
const HORN = { base: "#3a2a2c", light: "#d8a884", shade: "#0d0708" };
const TRIM = { base: "#a8752c", light: "#ffdf92", shade: "#3c1f06" };

/** Right wing, folded out from (0,0). */
export function paintWing(ctx, phase) {
  const membrane = new Path2D(
    "M0,2 L30,-38 L46,-46 L74,-34 C66,-24 66,-14 72,0 C62,-4 57,4 58,20 C50,12 43,18 40,36 L36,24 L32,30 C28,22 20,20 12,34 C8,22 4,14 0,14 Z");
  sculpt(ctx, membrane, { base: "#5a1222", light: "#a83238", shade: "#14040c" }, 12);
  const bones = [[[30, -38], [74, -34]], [[31, -37], [71, -1]], [[30, -36], [58, 19]], [[29, -35], [40, 35]], [[27, -33], [13, 33]]];
  for (const [from, to] of bones) {
    const bone = new Path2D(`M${from[0]},${from[1]} Q${(from[0] + to[0]) / 2 + 5},${(from[1] + to[1]) / 2 - 6} ${to[0]},${to[1]}`);
    strokePath(ctx, bone, "#0c0609", 3.4);
    strokePath(ctx, bone, "#4d353b", 1.9);
    strokePath(ctx, bone, "rgba(255,150,110,0.45)", 0.6);
  }
  sculpt(ctx, limb({ x: 0, y: 4 }, { x: 30, y: -38 }, 5, 3.4), HORN, 3);
  sculpt(ctx, polygon([[26, -38], [31, -51], [34, -37]]), HORN, 2);
  strokePath(ctx, new Path2D("M31,-39 L46,-46.6 L74,-34.6"), "#ff7a4a", 1.1);
  if (phase > 0) paintWingFire(ctx, phase);
}

function paintWingFire(ctx, phase) {
  drawCrack(ctx, [[72, 0], [64, -3], [58.6, 6], [58, 19]], 0.5 * phase);
  drawCrack(ctx, [[40, 35], [43, 22], [50, 13], [57, 18]], 0.5 * phase);
}

export function paintCape(ctx) {
  const cape = new Path2D(
    "M-18,-20 C-27,0 -31,20 -41,44 L-33,40 L-34,55 L-25,43 L-21,59 L-13,45 L-7,57 L-1,44 L6,60 L12,45 L20,58 L24,43 L34,54 L32,39 L41,44 C31,20 27,0 18,-20 Z");
  sculpt(ctx, cape, { base: "#4a0e1c", light: "#b83a3c", shade: "#0f0208" }, 9);
  ctx.save();
  ctx.clip(cape);
  for (const [top, bottom] of [[-13, -33], [-8, -18], [-2, -4], [4, 10], [9, 22], [14, 35]]) {
    fillPath(ctx, new Path2D(`M${top},-20 Q${(top + bottom) / 2},15 ${bottom - 4},62 L${bottom + 3},62 Q${(top + bottom) / 2 + 2},15 ${top},-20 Z`), "rgba(8,0,6,0.6)");
    strokePath(ctx, new Path2D(`M${top - 1.4},-18 Q${(top + bottom) / 2 - 2.4},15 ${bottom - 5},62`), "rgba(240,84,72,0.4)", 1.3);
  }
  ctx.restore();
}

/** Hovering: the legs hang together, toes down, behind a torn tabard. */
export function paintLegs(ctx) {
  for (const side of [-1, 1]) {
    onSide(ctx, side, () => {
      sculpt(ctx, limb({ x: 9, y: 14 }, { x: 9.5, y: 30 }, 8.4, 6.2), PLATE, 4);
      sculpt(ctx, limb({ x: 9.5, y: 32 }, { x: 8, y: 45 }, 6, 4), PLATE, 3.4);
      sculpt(ctx, polygon([[3.4, 44], [12.4, 44], [11, 50], [7.4, 57], [4.6, 50]]), DARK_PLATE, 2.4);
      sculpt(ctx, polygon([[3, 28], [9.6, 23], [16.4, 28], [13, 35], [9.6, 38], [6, 35]]), BLOOD, 2.6);
      sculpt(ctx, new Path2D("M3,10 L20,8 L23,24 L14,29 L5,24 Z"), PLATE, 4);
      strokePath(ctx, new Path2D("M5,23 L14,28 L22.6,23.4"), "#c8903c", 1.4);
    });
  }
  sculpt(ctx, polygon([[-7, 10], [7, 10], [9, 34], [5, 31], [2, 44], [-2, 34], [-6, 40], [-9, 31]]), BLOOD, 3.6);
  strokePath(ctx, new Path2D("M-3,14 L-4,34 M3,14 L4,30"), "rgba(30,2,8,0.7)", 1.4);
}

export function paintBreastplate(ctx, phase) {
  sculpt(ctx, new Path2D("M-12,2 L12,2 L14,16 Q0,21 -14,16 Z"), DARK_PLATE, 4);
  strokePath(ctx, new Path2D("M-12.6,7 Q0,12 12.6,7 M-13,11.6 Q0,16.6 13,11.6"), "rgba(180,150,160,0.4)", 1);
  sculpt(ctx, new Path2D("M-24,-22 C-26,-10 -18,3 -12,7 Q0,12 12,7 C18,3 26,-10 24,-22 Q0,-30 -24,-22 Z"), PLATE, 7);
  for (const side of [-1, 1]) {
    onSide(ctx, side, () => {
      sculpt(ctx, new Path2D("M4,-20 L20,-19 C20,-10 15,-3 7,0 L3,-7 Z"), BLOOD, 4);
      strokePath(ctx, new Path2D("M4,-20 L20,-19 C20,-10 15,-3 7,0 L3,-7 Z"), "#c8903c", 1.1);
    });
  }
  sculpt(ctx, polygon([[0, -14], [6, -5], [0, 6], [-6, -5]]), TRIM, 2.4);
  fillPath(ctx, polygon([[0, -10.6], [3.6, -5], [0, 2], [-3.6, -5]]), "#ff4a24");
  fillPath(ctx, polygon([[0, -9], [1.6, -5.4], [0, -2.6], [-1.8, -5.4]]), "#ffe9b0");
  strokeLine(ctx, [[-14, 15], [0, 19], [14, 15]], "#120609", 6);
  strokeLine(ctx, [[-14, 14.8], [0, 18.8], [14, 14.8]], "#a8752c", 3);
  if (phase > 0) {
    drawCrack(ctx, [[-20, -19], [-14, -13], [-17, -7], [-9, -3], [-11, 5]], 0.9);
    drawCrack(ctx, [[7, 1], [11, -5], [9, -11], [16, -16]], 0.7);
  }
  if (phase > 1) {
    drawCrack(ctx, [[-14, -13], [-6, -16], [-3, -23]], 1.1);
    drawCrack(ctx, [[-9, -3], [-3, 9], [-7, 15]], 1.1);
    drawCrack(ctx, [[11, -5], [18, -3], [10, 9], [12, 16]], 1.1);
  }
}

export function paintPauldron(ctx, phase) {
  for (const [x, y, angle, size] of [[-1, -10, -0.15, 0.9], [8, -9, 0.4, 1.25], [15, -2, 1.05, 1]]) {
    transformed(ctx, x, y, angle, () => {
      ctx.scale(size, size);
      sculpt(ctx, new Path2D("M-4,3 Q-2,-6 2,-15 Q3,-5 4.4,3 Z"), HORN, 2.4);
    });
  }
  sculpt(ctx, new Path2D("M-9,8 C-3,16 13,16 18,9 L16,3 L-8,2 Z"), DARK_PLATE, 3);
  sculpt(ctx, new Path2D("M-13,3 L-11,-7 C-5,-13 4,-15 9,-11 L17,-5 L23,5 L12,8 L4,11 L-5,8 Z"), PLATE, 5.5);
  strokePath(ctx, new Path2D("M-12,3 L-5,7 L4,10 L12,7 L22,4.6"), "#c8903c", 1.7);
  strokePath(ctx, new Path2D("M-11,-3 L-3,1 L5,3 L18,-2"), "rgba(8,5,10,0.7)", 1.3);
  if (phase > 0) drawCrack(ctx, [[-4, -9], [1, -3], [-2, 2], [4, 6]], 0.6 + phase * 0.2);
  if (phase > 1) drawCrack(ctx, [[1, -3], [9, -5], [13, 2]], 0.9);
}

export function paintUpperArm(ctx) {
  sculpt(ctx, limb({ x: 0, y: 0 }, { x: 22, y: 0 }, 6.4, 5.4), DARK_PLATE, 3.6);
  strokePath(ctx, new Path2D("M10,-5.6 Q12,0 10,5.6 M15,-5.4 Q17,0 15,5.4"), "rgba(180,140,150,0.5)", 1);
}

/** Forearm and open claw; the palm is at x = 24. */
export function paintForearm(ctx) {
  for (const [y, angle, length] of [[-3.6, -0.5, 9], [-1.2, -0.16, 12], [1.6, 0.14, 11.5], [4, 0.55, 8.5]]) {
    transformed(ctx, 25, y, angle, () => sculpt(ctx, polygon([[0, -2], [length * 0.6, -2], [length, 0.6], [length * 0.5, 1.8], [0, 2]]), HORN, 1.6));
  }
  sculpt(ctx, limb({ x: 0, y: 0 }, { x: 21, y: 0 }, 6, 5), PLATE, 4);
  sculpt(ctx, new Path2D("M1,-5 L-5,-11 L8,-8 L20,-7 L21,-1 L4,1 Z"), BLOOD, 2.8);
  strokePath(ctx, new Path2D("M-4,-10.4 L8,-7.6 L20,-6.6"), "#e0a24a", 1);
  sculpt(ctx, ellipse(24, 0, 5, 5.6), DARK_PLATE, 2.6);
}

/** Horned crown-helm; the origin is the middle of the face. */
export function paintHelm(ctx, phase) {
  drawFur(ctx, [[-12, 8], [0, 12], [12, 8]], { length: 8, width: 4, count: 9, spread: 0.6, colors: ["#0c0709", "#2c1c22", "#5a3a40"], seed: 13 });
  for (const side of [-1, 1]) onSide(ctx, side, () => paintHelmHorn(ctx));
  fillPath(ctx, ellipse(0, 1, 11, 13), "#0a0407");
  sculpt(ctx, new Path2D("M-13,-4 C-14,-20 -7,-24 0,-24 C7,-24 14,-20 13,-4 L14,8 L6,17 L4.6,5 L10.6,-0.6 L10.4,-7 L2.4,-3.4 L0,3 L-2.4,-3.4 L-10.4,-7 L-10.6,-0.6 L-4.6,5 L-6,17 L-14,8 Z"), PLATE, 5);
  paintCrownSpikes(ctx);
  paintFace(ctx);
  if (phase > 0) drawCrack(ctx, [[8, -20], [5, -15], [9, -11], [6, -7]], 0.7);
  if (phase > 1) {
    drawCrack(ctx, [[-10, -18], [-6, -13], [-9, -8]], 0.9);
    drawCrack(ctx, [[-12, 2], [-9, 7], [-10, 12]], 0.8);
  }
}

function paintHelmHorn(ctx) {
  sculpt(ctx, new Path2D("M8,-18 C18,-17 25,-20 25,-37 C31,-24 30,-10 11,-7 Z"), HORN, 3.6);
  for (const [fromX, fromY, toX, toY] of [[13, -17.6, 15, -8.6], [18, -18.6, 21.6, -11.6], [22, -22, 27, -17]]) {
    strokeLine(ctx, [[fromX, fromY], [toX, toY]], "rgba(10,4,6,0.65)", 1.3);
  }
  strokePath(ctx, new Path2D("M9,-17.6 C18,-17 24.6,-20 25,-36"), "rgba(255,150,96,0.7)", 0.9);
}

function paintCrownSpikes(ctx) {
  for (const [x, height, angle] of [[-8, 9, -0.35], [8, 9, 0.35], [0, 14, 0]]) {
    transformed(ctx, x, -19, angle, () => sculpt(ctx, polygon([[-3, 3], [0, -height], [3, 3]]), TRIM, 2));
  }
  strokePath(ctx, new Path2D("M-12.6,-13 Q0,-19 12.6,-13"), "#1a0d06", 3.6);
  strokePath(ctx, new Path2D("M-12.6,-13 Q0,-19 12.6,-13"), "#d8a040", 1.9);
  fillPath(ctx, ellipse(0, -16, 2.6), "#2a0408");
  fillPath(ctx, ellipse(0, -16, 1.8), "#ff3a2a");
}

function paintFace(ctx) {
  for (const side of [-1, 1]) {
    onSide(ctx, side, () => {
      fillPath(ctx, polygon([[2.4, -1.6], [9.8, -6], [9.4, -1.6], [5, 0.6]]), "#ff6a1c");
      fillPath(ctx, polygon([[3.6, -1.8], [8.8, -4.8], [8.2, -2.2], [5, -0.6]]), "#fff2b4");
    });
  }
  fillPath(ctx, polygon([[-4.2, 6], [-2.6, 8.4], [-1.2, 6.2], [0, 9], [1.2, 6.2], [2.6, 8.4], [4.2, 6], [3.6, 12], [2, 10.4], [0.8, 13.4], [-0.8, 10.4], [-2.2, 13], [-3.6, 10.6]]), "#ff7a24");
}
