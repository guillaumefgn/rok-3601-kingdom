import { mix, rgba } from "./scene/color.js";
import { drawGlow, drawShockwave } from "./scene/sprites.js";

const GRAVITY = 520;
const MAX_PARTICLES = 420;
const GOLD = [255, 206, 104];
const SPARK = [255, 168, 72];
const WHITE_HOT = [255, 246, 220];
const DUST = [150, 134, 126];
const SMOKE = [30, 26, 34];
const DARK_MAGIC = [168, 58, 255];
const HELLFIRE = [255, 66, 38];
const STEEL = [150, 162, 184];
const WOOD = [122, 80, 48];
const STONE = [120, 126, 144];
const BLUE = [104, 156, 255];

const between = (from, to) => from + Math.random() * (to - from);

const DEBRIS_SHAPES = {
  helmet: [[-1, 0.5], [-0.9, -0.3], [-0.4, -0.9], [0.4, -0.9], [0.9, -0.3], [1, 0.5], [0.3, 0.3], [-0.3, 0.3]],
  axe: [[-0.12, 1.5], [-0.12, -0.6], [-0.9, -1.1], [-0.9, 0.1], [0.12, -0.2], [0.12, 1.5]],
  shard: [[-0.7, 0.3], [-0.1, -0.7], [0.8, -0.2], [0.3, 0.7]],
  ribbon: [[-0.9, -0.35], [0.9, -0.35], [0.9, 0.35], [-0.9, 0.35]],
};

function fillShape(ctx, points, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.fill();
}

function drawDebris(ctx, { shape, color, x, y, size, rotation }, fade) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, fade * 2.5);
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(size, size);
  fillShape(ctx, DEBRIS_SHAPES[shape], rgba(mix(color, [8, 8, 16], 0.68)));
  // The smaller lit face, shifted up, gives each fragment its thickness.
  ctx.translate(-0.08, -0.12);
  ctx.scale(0.78, 0.78);
  fillShape(ctx, DEBRIS_SHAPES[shape], rgba(color));
  ctx.restore();
}

function drawSpark(ctx, { color, x, y, vx, vy, size }, fade) {
  ctx.globalAlpha = fade;
  ctx.strokeStyle = rgba(color);
  ctx.lineWidth = size;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - vx * 0.055, y - vy * 0.055);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawRing(ctx, { color, x, y, size }, fade) {
  const radius = size * (1 - fade ** 3);
  // Flattened, because the wave runs along the ground.
  drawShockwave(ctx, color, x, y, radius, radius * 0.6, Math.min(0.75, fade));
}

const PAINTERS = {
  glow: (ctx, { color, x, y, size, alpha }, fade) => drawGlow(ctx, color, x, y, size, size, alpha * fade),
  puff: (ctx, { color, x, y, size, alpha }, fade) => {
    const radius = size * (1.6 - fade * 0.8);
    drawGlow(ctx, color, x, y, radius, radius * 0.8, alpha * fade);
  },
  spark: drawSpark,
  ring: drawRing,
  debris: drawDebris,
};
const ADDITIVE = new Set(["glow", "spark", "ring"]);

function particle(kind, x, y, life, options) {
  return { kind, x, y, vx: 0, vy: 0, gravity: 0, drag: 0, rotation: 0, spin: 0, alpha: 1, age: 0, life, ...options };
}

const glow = (x, y, size, color, life, alpha = 1) => particle("glow", x, y, life, { size, color, alpha });
const ring = (x, y, size, color, life) => particle("ring", x, y, life, { size, color });

function burst(count, create) {
  return Array.from({ length: count }, (_, index) => create(index));
}

function sparks(x, y, count, color, speed, { life = 0.5, gravity = GRAVITY, direction = 0, spread = Math.PI * 2 } = {}) {
  return burst(count, () => {
    const angle = direction + (Math.random() - 0.5) * spread;
    const velocity = speed * between(0.35, 1);
    return particle("spark", x, y, life * between(0.6, 1.2), {
      vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity, gravity, drag: 1.6, size: between(1.1, 2.8),
      color: Math.random() < 0.35 ? WHITE_HOT : color,
    });
  });
}

function puffs(x, y, count, color, size, { speed = 50, rise = 24, alpha = 0.5, life = 0.8 } = {}) {
  return burst(count, () => {
    const angle = Math.random() * Math.PI * 2;
    return particle("puff", x + Math.cos(angle) * size * 0.3, y + Math.sin(angle) * size * 0.2, life * between(0.7, 1.3), {
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.5 - rise, drag: 2.4, size: size * between(0.6, 1.1), color, alpha,
    });
  });
}

function debris(x, y, shape, color, size, speed) {
  return particle("debris", x, y, between(0.7, 1.1), {
    shape, color, size, vx: between(-speed, speed), vy: between(-speed * 1.5, -speed * 0.6), gravity: GRAVITY, spin: between(-12, 12),
  });
}

const UP = -Math.PI / 2;

const EMITTERS = {
  shoot: ({ x, y }) => [
    glow(x, y, 24, GOLD, 0.16, 0.8),
    ...sparks(x, y, 5, GOLD, 210, { life: 0.22, gravity: 0, direction: UP, spread: 0.9 }),
  ],
  arrowHit: ({ x, y }) => [
    glow(x, y, 30, WHITE_HOT, 0.16, 0.9),
    ...sparks(x, y, 11, SPARK, 260, { life: 0.35, direction: UP, spread: 2.6 }),
    debris(x, y, "shard", STEEL, 3, 120),
  ],
  barbarianKilled: ({ x, y, kind }) => {
    const bulk = kind === "brute" ? 1.5 : 1;
    return [
      ...puffs(x, y + 10, Math.round(12 * bulk), DUST, 30 * bulk, { speed: 130, alpha: 0.7 }),
      glow(x, y, 74 * bulk, SPARK, 0.26, 1),
      glow(x, y, 34 * bulk, WHITE_HOT, 0.14, 1),
      ring(x, y + 12, 58 * bulk, SPARK, 0.36),
      ...sparks(x, y, Math.round(22 * bulk), SPARK, 440),
      debris(x, y - 12, "helmet", STEEL, 9 * bulk, 170),
      debris(x, y, "axe", STEEL, 9 * bulk, 190),
      ...burst(6, () => debris(x, y, "shard", Math.random() < 0.5 ? WOOD : STEEL, between(3, 5.5) * bulk, 200)),
    ];
  },
  barbarianCrossed: ({ x, y }) => [
    ...puffs(x, y + 10, 12, SMOKE, 34, { speed: 110, alpha: 0.75, life: 1.1 }),
    ...puffs(x, y + 6, 6, DUST, 26, { speed: 90 }),
    glow(x, y, 120, HELLFIRE, 0.45),
    glow(x, y, 55, WHITE_HOT, 0.2),
    ring(x, y, 95, HELLFIRE, 0.5),
    ...sparks(x, y, 26, SPARK, 380, { life: 0.7 }),
    ...burst(12, () => debris(x, y, "shard", STONE, between(5, 10), 240)),
  ],
  throwBarbarian: ({ x, y }) => [
    glow(x, y, 58, DARK_MAGIC, 0.35, 0.9),
    ring(x, y + 14, 50, DARK_MAGIC, 0.4),
    ...puffs(x, y + 8, 6, [58, 22, 88], 26, { speed: 60, alpha: 0.6 }),
    ...sparks(x, y, 14, DARK_MAGIC, 230, { gravity: 0, life: 0.45 }),
  ],
  throwProjectile: ({ x, y }) => [
    glow(x, y, 62, HELLFIRE, 0.28, 0.95),
    ...sparks(x, y, 16, HELLFIRE, 300, { direction: -UP, spread: 1.7, gravity: 0, life: 0.4 }),
    ...puffs(x, y, 4, SMOKE, 22, { alpha: 0.6 }),
  ],
  soulHit: ({ x, y }) => [
    glow(x, y, 80, HELLFIRE, 0.32),
    ring(x, y, 62, HELLFIRE, 0.36),
    ...sparks(x, y, 24, HELLFIRE, 340),
    ...puffs(x, y, 5, SMOKE, 26, { alpha: 0.6 }),
    ...burst(4, () => debris(x, y, "shard", BLUE, between(2, 4), 160)),
  ],
  luciferHit: ({ x, y }) => [
    glow(x, y, 48, GOLD, 0.2, 0.95),
    ring(x, y, 34, GOLD, 0.25),
    ...sparks(x, y, 20, GOLD, 330, { life: 0.5, spread: Math.PI * 2 }),
  ],
  luciferPhase: ({ x, y }) => [
    glow(x, y, 230, HELLFIRE, 0.7),
    glow(x, y, 120, WHITE_HOT, 0.3),
    ring(x, y, 560, HELLFIRE, 1.1),
    ring(x, y, 380, SPARK, 0.85),
    ring(x, y, 220, DARK_MAGIC, 0.7),
    ...sparks(x, y, 60, HELLFIRE, 560, { life: 1, gravity: 120 }),
    ...puffs(x, y + 20, 14, SMOKE, 52, { speed: 220, alpha: 0.7, life: 1.3 }),
    ...burst(12, () => debris(x, y + 20, "shard", [118, 62, 56], between(6, 13), 330)),
  ],
  waveStart: () => [
    ring(240, 150, 260, DARK_MAGIC, 0.8),
    glow(240, 130, 150, DARK_MAGIC, 0.6, 0.55),
    ...puffs(240, 160, 10, DUST, 40, { speed: 170, alpha: 0.35, life: 1.2 }),
  ],
  levelWon: () => [
    glow(240, 560, 300, GOLD, 1.3, 0.7),
    ring(240, 600, 460, GOLD, 1.3),
    ...[60, 150, 240, 330, 420].flatMap((x) => sparks(x, 600, 18, GOLD, 760, { life: 1.6, direction: UP, spread: 0.8, gravity: 420 })),
    ...burst(70, (index) =>
      particle("debris", between(10, 470), between(420, 600), between(1.8, 3.2), {
        shape: "ribbon", color: index % 2 ? GOLD : BLUE, size: between(2.5, 4.5), vx: between(-60, 60), vy: between(-520, -220), gravity: 260, drag: 1.2, spin: between(-9, 9),
      })),
  ],
  levelLost: () => [
    glow(240, 640, 340, HELLFIRE, 1.4, 0.9),
    ring(240, 620, 420, HELLFIRE, 1),
    ...puffs(240, 640, 26, SMOKE, 80, { speed: 260, rise: 70, alpha: 0.8, life: 2.2 }),
    ...sparks(240, 620, 60, SPARK, 620, { life: 1.4, direction: UP, spread: 2.4 }),
    ...burst(22, () => debris(between(60, 420), 610, "shard", STONE, between(6, 14), 320)),
  ],
};

// Trauma added per event (0..1); the visible shake grows with its square, so small hits stay subtle.
const TRAUMA = {
  barbarianKilled: 0.16, barbarianCrossed: 0.75, soulHit: 0.6, luciferHit: 0.2, luciferPhase: 1, waveStart: 0.25, levelLost: 1,
};
const TRAUMA_DECAY = 1.5;
const MAX_SHAKE = 11;

// Red closing in from the edges tells the player, without any text, that the kingdom has been hurt.
const ALARM = { barbarianCrossed: 1, soulHit: 0.7, levelLost: 1 };
const ALARM_DECAY = 1.9;

function drawAlarm(ctx, view, strength) {
  const width = view.right - view.left;
  const height = view.bottom - view.top;
  const reach = 0.22;
  drawGlow(ctx, HELLFIRE, view.left, view.top + height / 2, width * reach, height * 0.75, strength * 0.5);
  drawGlow(ctx, HELLFIRE, view.right, view.top + height / 2, width * reach, height * 0.75, strength * 0.5);
  drawGlow(ctx, HELLFIRE, view.left + width / 2, view.bottom, width * 0.75, height * reach, strength * 0.5);
}

function advance(item, dt) {
  const damping = Math.exp(-item.drag * dt);
  item.vx *= damping;
  item.vy = item.vy * damping + item.gravity * dt;
  item.x += item.vx * dt;
  item.y += item.vy * dt;
  item.rotation += item.spin * dt;
  item.age += dt;
}

export function createEffects() {
  let particles = [];
  let trauma = 0;
  let alarm = 0;
  let clock = 0;

  function add(event) {
    const emit = EMITTERS[event.type];
    if (!emit) throw new Error(`Unknown effect event: ${event.type}`);
    // The oldest particles go first, so a crowded battle never slows a phone down.
    particles = [...particles, ...emit(event)].slice(-MAX_PARTICLES);
    trauma = Math.min(1, trauma + (TRAUMA[event.type] ?? 0));
    alarm = Math.max(alarm, ALARM[event.type] ?? 0);
  }

  function update(dt) {
    clock += dt;
    trauma = Math.max(0, trauma - TRAUMA_DECAY * dt);
    alarm = Math.max(0, alarm - ALARM_DECAY * dt);
    particles.forEach((item) => advance(item, dt));
    particles = particles.filter((item) => item.age < item.life);
  }

  function drawPass(ctx, isAdditive) {
    ctx.globalCompositeOperation = isAdditive ? "lighter" : "source-over";
    for (const item of particles) {
      if (ADDITIVE.has(item.kind) === isAdditive) PAINTERS[item.kind](ctx, item, 1 - item.age / item.life);
    }
  }

  function draw(ctx, view) {
    ctx.save();
    drawPass(ctx, false);
    drawPass(ctx, true);
    if (alarm > 0) drawAlarm(ctx, view, alarm);
    ctx.restore();
  }

  function clear() {
    particles = [];
    trauma = 0;
    alarm = 0;
  }

  function shake() {
    const reach = MAX_SHAKE * trauma ** 2;
    return { x: reach * Math.sin(clock * 47), y: reach * Math.sin(clock * 59 + 1.3) };
  }

  return { add, update, draw, clear, shake };
}
