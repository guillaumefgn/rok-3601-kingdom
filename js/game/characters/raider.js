import { solveJoint } from "./motion.js";
import {
  MATERIALS, SKINS, drawArm, drawBuckle, drawGlare, drawHorn, drawLeg, drawStraps, farthestFirst, runningLegs,
} from "./barbarian-body.js";
import { drawFur, ellipse, fillPath, onSide, polygon, sculpt, strokeLine, strokePath, transformed } from "./shapes.js";

const LOOKS = [
  { skin: SKINS[0], beard: ["#5e220c", "#a8431a", "#e8833a"], fur: ["#2a1a12", "#5b3b26", "#a07a52"], paint: "#3f7fd0", cloth: { base: "#5a4632", light: "#a88b64", shade: "#1d130c" } },
  { skin: SKINS[1], beard: ["#0f0d12", "#2c2830", "#5d5866"], fur: ["#23262e", "#565c68", "#aeb6c2"], paint: "#c8283a", cloth: { base: "#3d4a56", light: "#8398a8", shade: "#11171d" } },
  { skin: SKINS[2], beard: ["#7a531c", "#c2913c", "#f6d683"], fur: ["#2b120e", "#6d2f22", "#b5644a"], paint: "#1f9d8f", cloth: { base: "#5d2f2a", light: "#b06b58", shade: "#1f0c0a" } },
  { skin: SKINS[3], beard: ["#4b4a50", "#8f8f98", "#e0e2ea"], fur: ["#17130f", "#3d342a", "#7d6c55"], paint: "#e8e2d0", cloth: { base: "#4c5232", light: "#949c66", shade: "#171a0c" } },
];

export const RAIDER = {
  looks: LOOKS.length,
  cadence: 1.75,
  box: { left: -76, top: -90, right: 56, bottom: 62 },
  paint: paintRaider,
};

function paintRaider(ctx, phase, lookIndex) {
  const look = LOOKS[lookIndex];
  const bounce = -Math.abs(Math.sin(phase)) * 4;
  const legs = runningLegs(phase, { hipY: 14 + bounce, hipX: 8, stride: 5, lift: 21 });
  for (const leg of farthestFirst(legs)) drawRaiderLeg(ctx, leg, look);
  transformed(ctx, 0, bounce, Math.cos(phase) * 0.07, () => {
    drawBackArm(ctx, phase, look);
    drawTorso(ctx, look);
    drawMantle(ctx, look);
    drawAxeArm(ctx, phase, look);
    transformed(ctx, 0, -1, -Math.cos(phase) * 0.09, () => drawHead(ctx, look));
  });
}

function drawRaiderLeg(ctx, leg, look) {
  drawLeg(ctx, leg, {
    thigh: look.cloth, shin: look.cloth, boot: MATERIALS.darkLeather, thickness: 7.6,
    drawCuff: ({ knee, foot }, near) => {
      const y = knee.y + (foot.y - knee.y) * 0.45;
      const x = knee.x + (foot.x - knee.x) * 0.45;
      drawFur(ctx, [[x - 6.5 * near, y], [x + 6.5 * near, y]], { length: 9, width: 3.4, count: 6, spread: 0.35, colors: look.fur, seed: 5 });
    },
  });
}

function drawTorso(ctx, look) {
  drawFur(ctx, [[-13, 14], [0, 17], [13, 14]], { length: 17, width: 4.6, count: 9, spread: 0.3, colors: look.fur, seed: 11 });
  sculpt(ctx, new Path2D("M-20,-19 C-23,-6 -14,4 -13,15 Q0,20 13,15 C14,4 23,-6 20,-19 Z"), look.skin, 6);
  strokePath(ctx, new Path2D("M-13,-4 Q-6,2 0,-3 Q6,2 13,-4 M0,-3 L0,12 M-7,5 Q-3,7 -1,5 M7,5 Q3,7 1,5"), "rgba(50,16,12,0.55)", 1.3);
  strokePath(ctx, new Path2D("M-17,-3 L-9,1 M-16,2 L-8,6"), look.paint, 2.4);
  strokeLine(ctx, [[17, -16], [-11, 13]], "#1c0e08", 6.4);
  strokeLine(ctx, [[17, -16.6], [-11, 12.4]], "#7a4b2a", 4.2);
  strokeLine(ctx, [[-12.5, 14], [0, 17], [12.5, 14]], "#1c0e08", 7);
  strokeLine(ctx, [[-12.5, 13.6], [0, 16.6], [12.5, 13.6]], "#6b4226", 4.6);
  drawBuckle(ctx, 0, 16, 4.6, MATERIALS.gold);
}

function drawMantle(ctx, look) {
  drawFur(ctx, [[-25, -17], [-15, -15], [0, -10], [15, -15], [25, -17]], { length: 17, width: 5, count: 15, spread: 0.6, colors: look.fur, seed: 23 });
  drawFur(ctx, [[-21, -23], [0, -20], [21, -23]], { length: 11, width: 4.6, count: 12, spread: 0.8, colors: look.fur.slice(1), seed: 29 });
}

function drawBackArm(ctx, phase, look) {
  const swing = Math.cos(phase);
  const shoulder = { x: 20, y: -14 };
  const hand = { x: 25 - Math.max(0, swing) * 9, y: 8 - swing * 11 };
  const elbow = solveJoint(shoulder, hand, 15, 15, -1);
  drawArm(ctx, { shoulder, elbow, hand }, { sleeve: look.skin, forearm: MATERIALS.leather, fist: look.skin, thickness: 6.6 });
  drawStraps(ctx, elbow, hand, 4, "#1d0f08");
}

function drawAxeArm(ctx, phase, look) {
  const pump = Math.sin(phase * 2) * 2.5;
  const shoulder = { x: -21, y: -16 };
  const hand = { x: -34, y: -29 + pump };
  const elbow = solveJoint(shoulder, hand, 14, 15, -1);
  transformed(ctx, hand.x, hand.y, -0.32 + Math.cos(phase) * 0.12, () => drawAxe(ctx));
  drawArm(ctx, { shoulder, elbow, hand }, { sleeve: look.skin, forearm: MATERIALS.leather, fist: look.skin, thickness: 6.8 });
  drawStraps(ctx, elbow, hand, 4.4, "#1d0f08");
}

function drawAxe(ctx) {
  sculpt(ctx, polygon([[-2, -36], [2, -36], [2.4, 26], [-2.4, 26]]), MATERIALS.wood, 2);
  const blade = new Path2D("M2,-34 C8,-36 14,-42 19,-45 C24,-32 23,-20 15,-9 C12,-16 8,-19 2,-20 Z");
  sculpt(ctx, blade, MATERIALS.iron, 5);
  strokePath(ctx, new Path2D("M19,-45 C24,-32 23,-20 15,-9"), "#f4faff", 1.8);
  sculpt(ctx, new Path2D("M-2,-33 L-13,-30 L-2,-22 Z"), MATERIALS.iron, 3);
  strokeLine(ctx, [[-2.6, -27], [2.6, -27]], "#2a1a10", 2);
}

function drawHead(ctx, look) {
  sculpt(ctx, new Path2D("M-12,-36 C-13,-22 -8,-15 0,-14 C8,-15 13,-22 12,-36 Z"), look.skin, 4);
  strokePath(ctx, new Path2D("M-9.5,-26 L-4.5,-24 M9.5,-26 L4.5,-24"), look.paint, 2.4);
  drawGlare(ctx, { y: -30, spacing: 5.4, color: "#fff3c4" });
  drawBeard(ctx, look.beard);
  drawHornedHelmet(ctx);
}

function drawBeard(ctx, [dark, base, light]) {
  const beard = new Path2D("M-12,-29 C-10,-24 -6,-25 0,-24.5 C6,-25 10,-24 12,-29 C14,-18 9,-8 5,-3 L2.5,-7 L0,3 L-2.5,-7 L-5,-3 C-9,-8 -14,-18 -12,-29 Z");
  sculpt(ctx, beard, { base, light, shade: dark }, 4);
  strokePath(ctx, new Path2D("M-8,-20 Q-7,-13 -5,-8 M-3.5,-18 Q-3,-10 -1,-5 M8,-20 Q7,-13 5,-8 M3.5,-18 Q3,-10 1,-5"), dark, 1.1);
  strokePath(ctx, new Path2D("M-5.6,-20 Q-5,-14 -3.6,-9 M5.8,-20 Q5,-14 3.6,-9"), light, 0.8);
  fillPath(ctx, new Path2D("M-4,-21 Q0,-23.5 4,-21 Q0,-18 -4,-21 Z"), "#2a0a0a");
  strokeLine(ctx, [[-2.4, -21.4], [2.4, -21.4]], "#e9dcc0", 1);
}

function drawHornedHelmet(ctx) {
  for (const side of [-1, 1]) onSide(ctx, side, () => drawHorn(ctx, 11, -39, 1.02, MATERIALS.bone));
  sculpt(ctx, new Path2D("M-13.5,-33 C-15,-52 -6,-56 0,-56 C6,-56 15,-52 13.5,-33 Q0,-38 -13.5,-33 Z"), MATERIALS.iron, 5.5);
  strokePath(ctx, new Path2D("M-4,-54 Q-6,-46 -5.4,-38 M4,-54 Q6,-46 5.4,-38"), "rgba(16,18,28,0.55)", 1.1);
  sculpt(ctx, new Path2D("M-14,-37 Q0,-42 14,-37 L14,-32 Q0,-37 -14,-32 Z"), MATERIALS.gold, 2.2);
  sculpt(ctx, polygon([[-2, -38], [2, -38], [2.6, -25], [0, -23], [-2.6, -25]]), MATERIALS.iron, 1.8);
  for (const x of [-10, -5, 5, 10]) fillPath(ctx, ellipse(x, -36.8 + Math.abs(x) * 0.12, 0.9), "#fff1c0");
}
