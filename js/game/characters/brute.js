import { solveJoint } from "./motion.js";
import {
  MATERIALS, SKINS, drawArm, drawBuckle, drawGlare, drawHorn, drawLeg, drawStraps, farthestFirst, runningLegs,
} from "./barbarian-body.js";
import { drawCrack, drawFur, ellipse, fillPath, limb, onSide, polygon, sculpt, strokeLine, strokePath, transformed } from "./shapes.js";

const LOOKS = [
  { skin: SKINS[1], fur: ["#1c130e", "#4a3423", "#92714c"], shield: { base: "#7c2222", light: "#d86a55", shade: "#2a0808" }, beard: ["#140f12", "#35292c", "#74605e"] },
  { skin: SKINS[0], fur: ["#25272e", "#5d636f", "#b8c0cc"], shield: { base: "#2b4a6e", light: "#7fa8d8", shade: "#0c1a2c" }, beard: ["#6a2a0c", "#b2541e", "#f09a4c"] },
];

export const BRUTE = {
  looks: LOOKS.length,
  cadence: 1.2,
  box: { left: -88, top: -98, right: 70, bottom: 64 },
  paint: paintBrute,
};

/** `wounds` counts the hits already taken: 0, 1 or 2. */
function paintBrute(ctx, phase, lookIndex, wounds) {
  const look = LOOKS[lookIndex];
  const bounce = -Math.abs(Math.sin(phase)) * 3.5;
  const legs = runningLegs(phase, { hipY: 18 + bounce, hipX: 11, stride: 4, lift: 14 });
  for (const leg of farthestFirst(legs)) drawBruteLeg(ctx, leg);
  transformed(ctx, 0, bounce, Math.cos(phase) * 0.06, () => {
    drawHammerArm(ctx, phase, look);
    drawTorso(ctx, look, wounds);
    drawPauldron(ctx, -1);
    transformed(ctx, 0, 0, -Math.cos(phase) * 0.07, () => drawHead(ctx, look, wounds));
    if (wounds > 0) drawStuckArrow(ctx, -12, -4, -0.35);
    drawShieldArm(ctx, phase, look, wounds);
    drawPauldron(ctx, 1);
  });
}

function drawBruteLeg(ctx, leg) {
  drawLeg(ctx, leg, {
    thigh: MATERIALS.darkLeather, shin: MATERIALS.darkIron, boot: MATERIALS.darkIron, thickness: 10,
    drawCuff: ({ knee }, near) => {
      sculpt(ctx, ellipse(knee.x, knee.y, 8 * near, 7 * near), MATERIALS.iron, 3);
      fillPath(ctx, ellipse(knee.x - 1, knee.y - 1, 1.8), "#f2f7ff");
    },
  });
}

function drawTorso(ctx, look, wounds) {
  drawFur(ctx, [[-18, 18], [0, 22], [18, 18]], { length: 18, width: 5.4, count: 11, spread: 0.3, colors: look.fur, seed: 3 });
  sculpt(ctx, new Path2D("M-28,-22 C-33,-6 -23,8 -19,19 Q0,26 19,19 C23,8 33,-6 28,-22 Q0,-32 -28,-22 Z"), MATERIALS.darkIron, 8);
  strokePath(ctx, new Path2D("M-24,-4 Q0,6 24,-4 M-21,6 Q0,16 21,6 M0,-24 L0,20"), "rgba(6,7,14,0.7)", 1.8);
  strokePath(ctx, new Path2D("M-23,-2.6 Q0,7.4 23,-2.6 M-20,7.4 Q0,17.4 20,7.4"), "rgba(190,206,232,0.4)", 0.9);
  for (const [x, y] of [[-20, -8], [-9, -3], [9, -3], [-16, 2], [-7, 6], [7, 6]]) fillPath(ctx, ellipse(x, y, 1.2), "#d8e2f2");
  strokeLine(ctx, [[-19, 18], [0, 23.5], [19, 18]], "#150a06", 9);
  strokeLine(ctx, [[-19, 17.6], [0, 23], [19, 17.6]], "#6b4226", 6);
  drawBuckle(ctx, 0, 22, 6, MATERIALS.gold);
  if (wounds > 0) drawCrack(ctx, [[-20, -14], [-14, -8], [-17, -2], [-10, 4], [-12, 10]]);
  if (wounds > 1) drawCrack(ctx, [[8, -20], [4, -12], [10, -6], [3, 1], [7, 10]], 1.1);
}

function drawPauldron(ctx, side) {
  onSide(ctx, side, () => {
    for (const [x, y, angle] of [[21, -32, -0.35], [29, -29, 0.25], [35, -21, 0.95]]) {
      transformed(ctx, x, y, angle, () => sculpt(ctx, polygon([[-3.6, 2], [0, -13], [3.6, 2]]), MATERIALS.bone, 2));
    }
    sculpt(ctx, new Path2D("M12,-24 C14,-37 34,-37 39,-17 C38,-8 30,-7 24,-8 C18,-12 14,-16 12,-24 Z"), MATERIALS.iron, 6);
    strokePath(ctx, new Path2D("M15,-21 C22,-15 30,-12 38,-13"), "rgba(10,12,22,0.65)", 1.5);
    for (const [x, y] of [[18, -23], [25, -18], [33, -16.5]]) fillPath(ctx, ellipse(x, y, 1.3), "#ffe2a0");
  });
}

function drawHammerArm(ctx, phase, look) {
  const shoulder = { x: -28, y: -18 };
  const hand = { x: -42, y: -22 + Math.sin(phase * 2) * 2.5 };
  const elbow = solveJoint(shoulder, hand, 16, 17, -1);
  transformed(ctx, hand.x, hand.y, -0.16 + Math.cos(phase) * 0.1, () => drawHammer(ctx));
  drawArm(ctx, { shoulder, elbow, hand }, { sleeve: look.skin, forearm: MATERIALS.leather, fist: look.skin, thickness: 9 });
  drawStraps(ctx, elbow, hand, 6, "#150a06");
}

function drawHammer(ctx) {
  sculpt(ctx, polygon([[-2.6, -44], [2.6, -44], [3, 34], [-3, 34]]), MATERIALS.wood, 2.4);
  sculpt(ctx, new Path2D("M-17,-62 L17,-62 L20,-58 L20,-44 L17,-40 L-17,-40 L-20,-44 L-20,-58 Z"), MATERIALS.iron, 6);
  sculpt(ctx, polygon([[-7, -64], [7, -64], [7, -38], [-7, -38]]), MATERIALS.darkIron, 3);
  strokeLine(ctx, [[-7, -51], [7, -51]], "#d9a441", 2.4);
  strokeLine(ctx, [[-17, -61], [-8, -61]], "#ffffff", 1.4);
}

function drawShieldArm(ctx, phase, look, wounds) {
  const y = 6 + Math.cos(phase) * 3;
  sculpt(ctx, limb({ x: 29, y: -16 }, { x: 34, y }, 9, 7), look.skin, 4);
  transformed(ctx, 27, y + 2, Math.cos(phase) * 0.06, () => drawShield(ctx, look, wounds));
}

function drawShield(ctx, look, wounds) {
  const radius = 21;
  ctx.save();
  if (wounds > 1) ctx.clip(polygon([[-40, -40], [4, -40], [1, -13], [9, -6], [6, 3], [26, 8], [40, 8], [40, 40], [-40, 40]]));
  sculpt(ctx, ellipse(0, 0, radius), MATERIALS.iron, 4);
  sculpt(ctx, ellipse(0, 0, radius - 4), look.shield, 7);
  strokePath(ctx, new Path2D("M-6,-16 L-6,16 M6,-16 L6,16"), "rgba(0,0,0,0.4)", 1.2);
  strokePath(ctx, new Path2D("M-13,-7 C-6,-14 6,-14 13,-7 M-13,7 C-6,14 6,14 13,7"), "#e8c874", 2.4);
  sculpt(ctx, ellipse(0, 0, 6.6), MATERIALS.gold, 4);
  for (let rivet = 0; rivet < 8; rivet++) {
    const angle = (rivet / 8) * Math.PI * 2 + 0.3;
    fillPath(ctx, ellipse(Math.cos(angle) * 19, Math.sin(angle) * 19, 1.2), "#ffffff");
  }
  ctx.restore();
  if (wounds > 0) {
    strokePath(ctx, new Path2D("M-18,-8 L-10,-3 L-12,4 L-3,9 L-5,17"), "#0c0608", 2.6);
    strokePath(ctx, new Path2D("M-17,-8.8 L-9,-3.8 M-11,3.4 L-2,8.2"), "#ffd9a0", 0.9);
    drawStuckArrow(ctx, -9, 8, 0.4);
  }
}

function drawStuckArrow(ctx, x, y, angle) {
  transformed(ctx, x, y, angle, () => {
    strokeLine(ctx, [[0, 0], [0, 22]], "#1a0d06", 3);
    strokeLine(ctx, [[0, 0], [0, 22]], "#d9a864", 1.5);
    fillPath(ctx, polygon([[-3.6, 25], [0, 15], [3.6, 25], [0, 22]]), "#f0d27a");
  });
}

function drawHead(ctx, look, wounds) {
  sculpt(ctx, new Path2D("M-13,-40 C-14,-26 -9,-18 0,-16 C9,-18 14,-26 13,-40 Z"), look.skin, 4);
  drawGlare(ctx, { y: -33, spacing: 5.6, color: wounds > 1 ? "#ff5a3a" : "#ffd24a" });
  sculpt(ctx, new Path2D("M-13,-32 Q0,-25 13,-32 C15,-20 8,-9 0,-4 C-8,-9 -15,-20 -13,-32 Z"), { shade: look.beard[0], base: look.beard[1], light: look.beard[2] }, 4);
  strokePath(ctx, new Path2D("M-8,-24 Q-6,-16 -3,-11 M8,-24 Q6,-16 3,-11 M0,-22 L0,-10"), look.beard[0], 1.2);
  drawGreatHelm(ctx, wounds);
}

function drawGreatHelm(ctx, wounds) {
  onSide(ctx, -1, () => drawHorn(ctx, 12, -43, 1.25, MATERIALS.bone));
  if (wounds === 0) drawHorn(ctx, 12, -43, 1.25, MATERIALS.bone);
  else sculpt(ctx, polygon([[10, -48], [18, -47], [16, -44], [20, -41], [10, -38]]), MATERIALS.bone, 2);
  sculpt(ctx, new Path2D("M-15,-36 C-17,-55 -7,-59 0,-59 C7,-59 17,-55 15,-36 L10,-38 L0,-35 L-10,-38 Z"), MATERIALS.darkIron, 6);
  sculpt(ctx, polygon([[-2.6, -60], [2.6, -60], [3, -30], [0, -27], [-3, -30]]), MATERIALS.gold, 2);
  if (wounds > 1) drawCrack(ctx, [[-11, -53], [-7, -48], [-10, -43], [-6, -39]]);
}
