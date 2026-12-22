export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function randomBetween(random, min, max) {
  return min + random() * (max - min);
}

export function circlesTouch(a, aRadius, b, bRadius) {
  return Math.hypot(a.x - b.x, a.y - b.y) <= aRadius + bRadius;
}
