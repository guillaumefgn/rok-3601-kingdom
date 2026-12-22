import { solveJoint } from "./motion.js";
import {
  MATERIALS, SKINS, drawArm, drawGlare, drawLeg, drawStraps, farthestFirst, runningLegs,
} from "./barbarian-body.js";
import { drawFur, fillPath, polygon, sculpt, strokeLine, strokePath, transformed } from "./shapes.js";

const LOOKS = [
  { skin: SKINS[0], hair: ["#7a1410", "#d8381e", "#ff9a4a"], scarf: { base: "#1f8a86", light: "#7fe6d8", shade: "#07302f" }, paint: "#e8e2d0" },
  { skin: SKINS[2], hair: ["#14131c", "#3a3a52", "#8c90b8"], scarf: { base: "#c03a2c", light: "#ff9b7a", shade: "#430d0c" }, paint: "#2f6fc8" },
  { skin: SKINS[3], hair: ["#8a7a4a", "#dcc98a", "#fff6d0"], scarf: { base: "#6a3fa8", light: "#c0a0f4", shade: "#200e3c" }, paint: "#d8452f" },
];

export const RUNNER = {
  looks: LOOKS.length,
  cadence: 2.6,
  box: { left: -66, top: -84, right: 66, bottom: 62 },
  paint: paintRunner,
};

function paintRunner(ctx, phase, lookIndex) {
  const look = LOOKS[lookIndex];
  const bounce = 4 - Math.abs(Math.sin(phase)) * 6;
  const legs = runningLegs(phase, { hipY: 14 + bounce, hipX: 6.5, stride: 8, lift: 27 });
  drawScarfTails(ctx, phase, bounce, look);
  for (const leg of farthestFirst(legs)) drawRunnerLeg(ctx, leg);
  transformed(ctx, 0, bounce, Math.cos(phase) * 0.12, () => {
    for (const side of [-1, 1]) drawBladeArm(ctx, phase, side, look);
    drawTorso(ctx, look);
    transformed(ctx, 0, -2, -Math.cos(phase) * 0.14, () => drawHead(ctx, look));
  });
}

function drawRunnerLeg(ctx, leg) {
  drawLeg(ctx, leg, {
    thigh: { base: "#4d3a2c", light: "#9a7c5e", shade: "#170e09" }, shin: MATERIALS.leather, boot: MATERIALS.darkLeather, thickness: 6.2,
    drawCuff: ({ knee, foot }) => drawStraps(ctx, knee, foot, 4.4, "#e0c89a"),
  });
}

function drawScarfTails(ctx, phase, bounce, look) {
  for (const [offset, reach] of [[0, 1], [1.4, 0.78]]) {
    const wave = Math.sin(phase + offset) * 6;
    const tail = new Path2D(
      `M2,${-18 + bounce} C16,${-32 + wave} 20,${-46 - wave} ${40 * reach},${-52 + wave} L${36 * reach},${-46 + wave} L${43 * reach},${-41 + wave} C26,${-36 - wave} 20,${-20 + wave} 6,${-10 + bounce} Z`);
    sculpt(ctx, tail, look.scarf, 4);
  }
}

function drawTorso(ctx, look) {
  sculpt(ctx, polygon([[-10, 12], [10, 12], [12, 24], [5, 21], [1, 30], [-5, 21], [-12, 24]]), look.scarf, 4);
  sculpt(ctx, new Path2D("M-15,-17 C-17,-6 -10,4 -9.5,14 Q0,17 9.5,14 C10,4 17,-6 15,-17 Z"), look.skin, 5);
  strokePath(ctx, new Path2D("M-10,-4 Q-5,0 0,-3 Q5,0 10,-4 M0,-3 L0,11 M-6,4 L-1,5 M6,4 L1,5 M-5,9 L-1,10 M5,9 L1,10"), "rgba(50,16,12,0.55)", 1.2);
  strokePath(ctx, new Path2D("M10,-9 L3,-5 M11,-4 L4,0 M10,1 L4,5"), look.paint, 2);
  strokeLine(ctx, [[-13, -15], [9, 12]], "#1c0e08", 5);
  strokeLine(ctx, [[-13, -15.5], [9, 11.5]], "#7a4b2a", 3);
  strokeLine(ctx, [[-9.5, 13], [0, 15.5], [9.5, 13]], "#1c0e08", 5.4);
  strokeLine(ctx, [[-9.5, 12.7], [0, 15.2], [9.5, 12.7]], "#c8952f", 2.6);
  drawFur(ctx, [[-19, -17], [-9, -17]], { length: 11, width: 4, count: 5, spread: 0.7, colors: ["#241812", "#5b4433", "#a58a66"], seed: 7 });
}

function drawBladeArm(ctx, phase, side, look) {
  const swing = Math.cos(phase) * side;
  const shoulder = { x: side * 14, y: -13 };
  const hand = { x: side * (28 + swing * 3), y: -4 - swing * 11 };
  const elbow = solveJoint(shoulder, hand, 12, 12, -side);
  transformed(ctx, hand.x, hand.y, side * (0.55 - swing * 0.35), () => {
    ctx.scale(side, 1);
    drawBlade(ctx);
  });
  drawArm(ctx, { shoulder, elbow, hand }, { sleeve: look.skin, forearm: MATERIALS.leather, fist: look.skin, thickness: 5.2 });
  drawStraps(ctx, elbow, hand, 3.4, "#1d0f08");
}

function drawBlade(ctx) {
  sculpt(ctx, new Path2D("M-2.6,-4 C-4,-16 -1,-28 9,-38 C9,-26 7,-14 3,-4 Z"), MATERIALS.iron, 3.5);
  strokePath(ctx, new Path2D("M-2.6,-4 C-4,-16 -1,-28 9,-38"), "#f4faff", 1.5);
  sculpt(ctx, polygon([[-5.5, -5], [5.5, -5], [5.5, -2], [-5.5, -2]]), MATERIALS.gold, 1.4);
  strokeLine(ctx, [[0, -1], [0, 7]], "#2a160b", 3.4);
}

function drawHead(ctx, look) {
  sculpt(ctx, new Path2D("M-10.5,-36 C-11,-22 -7,-15 0,-13 C7,-15 11,-22 10.5,-36 C9,-45 -9,-45 -10.5,-36 Z"), look.skin, 4);
  fillPath(ctx, polygon([[-10.5, -34], [10.5, -34], [10, -28], [-10, -28]]), "rgba(24,10,16,0.72)");
  drawGlare(ctx, { y: -31, spacing: 4.8, color: "#ffffff" });
  // The mask hides the mouth: at a small size, two eyes over a bright cloth read better than a face.
  sculpt(ctx, new Path2D("M-10.8,-27 Q0,-24 10.8,-27 C11,-18 7,-10 0,-6 C-7,-10 -11,-18 -10.8,-27 Z"), look.scarf, 3.5);
  strokePath(ctx, new Path2D("M-9,-22 Q0,-18 9,-22 M-7,-16.5 Q0,-13 7,-16.5"), "rgba(0,0,0,0.35)", 1.1);
  drawMohawk(ctx, look.hair);
}

function drawMohawk(ctx, [dark, base, light]) {
  const crest = new Path2D("M-5,-37 L-10,-52 L-4.5,-47 L-5,-61 L-0.5,-51 L3,-65 L4.5,-51 L11,-57 L7,-46 L5,-37 Q0,-41 -5,-37 Z");
  sculpt(ctx, crest, { base, light, shade: dark }, 3.5);
  strokePath(ctx, new Path2D("M-3,-40 L-4,-53 M0.5,-41 L2,-57 M3,-40 L7,-51"), light, 0.9);
}
