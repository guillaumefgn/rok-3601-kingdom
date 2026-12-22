import { lerp } from "./motion.js";
import { ellipse, fillPath, limb, onSide, polygon, sculpt, strokeLine, strokePath, transformed } from "./shapes.js";

// Barbarians are painted in a space of their own: 100 units tall, feet at GROUND, centre at 0.
const GROUND = 48;

export const MATERIALS = {
  iron: { base: "#737b8c", light: "#dfe8f5", shade: "#1d2130" },
  darkIron: { base: "#4a5062", light: "#aab6cc", shade: "#10131d" },
  leather: { base: "#6b4226", light: "#c08a55", shade: "#24120a" },
  darkLeather: { base: "#45291a", light: "#8f6240", shade: "#150a06" },
  bone: { base: "#d9c7a0", light: "#fff6dc", shade: "#5a4527" },
  wood: { base: "#7a4c28", light: "#c98f55", shade: "#2a160b" },
  gold: { base: "#c8952f", light: "#ffe9a3", shade: "#553109" },
};

export const SKINS = [
  { base: "#c98a62", light: "#ffd2a4", shade: "#5c2a1e" },
  { base: "#a9694a", light: "#eeb187", shade: "#431d16" },
  { base: "#d9a27c", light: "#ffe2c0", shade: "#6e3527" },
  { base: "#8a563f", light: "#d29a76", shade: "#32150f" },
];

/** Joints of a run seen from the front: a foot is planted in front, slides back, then swings forward in the air. */
export function runningLegs(phase, { hipY, hipX, stride, lift }) {
  return [-1, 1].map((side) => {
    const angle = phase + (side > 0 ? Math.PI : 0);
    const forward = Math.cos(angle);
    const raised = Math.max(0, -Math.sin(angle));
    const hip = { x: side * hipX, y: hipY };
    const foot = { x: side * (hipX + 2.5 - raised * 3), y: GROUND - 4 + forward * stride - raised * lift };
    const knee = {
      x: side * (hipX + 3 + raised * 4),
      y: lerp(hip.y, foot.y, 0.5) + raised * 5 + forward * 1.5,
    };
    return { side, forward, raised, hip, knee, foot };
  });
}

export const farthestFirst = (legs) => [...legs].sort((one, other) => one.forward - other.forward);

export function drawLeg(ctx, leg, { thigh, shin, boot, thickness, drawCuff }) {
  const near = 1 + leg.forward * 0.12;
  sculpt(ctx, limb(leg.hip, leg.knee, thickness, thickness * 0.82 * near), thigh, 4);
  sculpt(ctx, limb(leg.knee, leg.foot, thickness * 0.8 * near, thickness * 0.62 * near), shin, 3.5);
  drawBoot(ctx, leg, boot, thickness * near);
  drawCuff?.(leg, near);
}

function drawBoot(ctx, leg, material, size) {
  const { x, y } = leg.foot;
  // A swinging foot points down and shows its top; a planted one is seen from above, short and wide.
  const length = lerp(0.62, 0.95, leg.raised) * size;
  sculpt(ctx, ellipse(x + leg.side * 1.2, y + length * 0.35, size * 0.88, length, -leg.side * 0.18), material, 3);
}

export function drawArm(ctx, { shoulder, elbow, hand }, { sleeve, forearm, fist, thickness }) {
  sculpt(ctx, limb(shoulder, elbow, thickness, thickness * 0.8), sleeve, 3.5);
  sculpt(ctx, limb(elbow, hand, thickness * 0.86, thickness * 0.62), forearm, 3.2);
  sculpt(ctx, ellipse(hand.x, hand.y, thickness * 0.82), fist, 2.5);
}

/** Bracer straps across a forearm. */
export function drawStraps(ctx, from, to, halfWidth, color) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  for (const ratio of [0.35, 0.55, 0.75]) {
    transformed(ctx, lerp(from.x, to.x, ratio), lerp(from.y, to.y, ratio), angle, () =>
      strokeLine(ctx, [[0, -halfWidth], [0, halfWidth]], color, 1.4));
  }
}

export function drawBuckle(ctx, x, y, radius, material) {
  sculpt(ctx, ellipse(x, y, radius), material, 2);
  fillPath(ctx, ellipse(x, y, radius * 0.45), "#1a1018");
}

export function drawGlare(ctx, { y, spacing, color }) {
  for (const side of [-1, 1]) {
    onSide(ctx, side, () => {
      fillPath(ctx, ellipse(spacing, y, 4.2, 3.1, 0.2), "rgba(20,6,8,0.85)");
      fillPath(ctx, polygon([[spacing - 3.2, y + 1.3], [spacing + 3.2, y - 2], [spacing + 2.6, y + 1.5]]), color);
    });
  }
}

/** Curved horn growing from (x, y) outwards then up; painted for the right side. */
export function drawHorn(ctx, x, y, size, material) {
  transformed(ctx, x, y, 0, () => {
    ctx.scale(size, size);
    const horn = new Path2D("M-2,4 C6,6 16,3 18,-14 C13,-6 8,-5 -1,-5 Z");
    sculpt(ctx, horn, material, 3);
    for (const [fromX, fromY, toX, toY] of [[4, -5, 5, 4.6], [8, -5.4, 10, 2.6], [11.5, -7, 14.4, -1.4]]) {
      strokePath(ctx, new Path2D(`M${fromX},${fromY} Q${toX + 0.5},${(fromY + toY) / 2} ${toX},${toY}`), "rgba(60,34,16,0.6)", 1.1);
    }
  });
}
