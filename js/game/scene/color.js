export const clamp01 = (value) => Math.min(1, Math.max(0, value));

export function smoothstep(from, to, value) {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

export function mix(from, to, amount) {
  const t = clamp01(amount);
  return [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * t);
}

export function rgba([red, green, blue], alpha = 1) {
  return `rgba(${Math.round(red)},${Math.round(green)},${Math.round(blue)},${alpha})`;
}
