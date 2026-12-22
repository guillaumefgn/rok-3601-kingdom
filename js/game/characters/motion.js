export const TAU = Math.PI * 2;

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const lerp = (from, to, ratio) => from + (to - from) * ratio;
export const easeOut = (ratio) => 1 - (1 - clamp(ratio)) ** 3;
export const easeInOut = (ratio) => {
  const t = clamp(ratio);
  return t * t * (3 - 2 * t);
};
export const fract = (value) => value - Math.floor(value);

/** 1 right after the event, 0 once `duration` has elapsed (or when it never happened). */
export const fadeSince = (elapsed, duration) => clamp(1 - elapsed / duration);

/** Interpolates every numeric field of two poses that share the same keys. */
export function mixPoses(from, to, ratio) {
  const pose = {};
  for (const key of Object.keys(from)) pose[key] = lerp(from[key], to[key], ratio);
  return pose;
}

/** Stable pseudo-random generator: art must not change from one frame to the next. */
export function seededRandom(seed) {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Middle joint of a two-bone limb; `bend` (1 or -1) picks the side the joint points to. */
export function solveJoint(start, end, startLength, endLength, bend) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = clamp(Math.hypot(dx, dy), Math.abs(startLength - endLength) + 0.01, startLength + endLength - 0.01);
  const along = (startLength ** 2 - endLength ** 2 + distance ** 2) / (2 * distance);
  const aside = Math.sqrt(Math.max(0, startLength ** 2 - along ** 2)) * bend;
  const angle = Math.atan2(dy, dx);
  return {
    x: start.x + Math.cos(angle) * along - Math.sin(angle) * aside,
    y: start.y + Math.sin(angle) * along + Math.cos(angle) * aside,
  };
}
