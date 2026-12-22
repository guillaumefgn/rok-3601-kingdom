const LATTICE_SIZE = 256;
const LATTICE_MASK = LATTICE_SIZE - 1;

// Seeded so that the same level always shows the same battlefield, whatever the screen.
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function createNoise(seed) {
  const random = createRandom(seed);
  const lattice = Float32Array.from({ length: LATTICE_SIZE * LATTICE_SIZE }, random);

  function smoothNoise(x, y) {
    const column = Math.floor(x);
    const row = Math.floor(y);
    const fx = x - column;
    const fy = y - row;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const left = column & LATTICE_MASK;
    const right = (column + 1) & LATTICE_MASK;
    const above = (row & LATTICE_MASK) * LATTICE_SIZE;
    const below = ((row + 1) & LATTICE_MASK) * LATTICE_SIZE;
    const upper = lattice[above + left] + (lattice[above + right] - lattice[above + left]) * sx;
    const lower = lattice[below + left] + (lattice[below + right] - lattice[below + left]) * sx;
    return upper + (lower - upper) * sy;
  }

  // Sums noise at growing frequencies; the result stays within 0..1.
  return function fractalNoise(x, y, octaves) {
    let sum = 0;
    let total = 0;
    let amplitude = 1;
    let frequency = 1;
    for (let octave = 0; octave < octaves; octave++) {
      sum += amplitude * smoothNoise(x * frequency + octave * 17.3, y * frequency + octave * 9.1);
      total += amplitude;
      amplitude *= 0.5;
      frequency *= 2.03;
    }
    return sum / total;
  };
}
