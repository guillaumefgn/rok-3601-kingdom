// Every distance is in field units and every duration in seconds: the renderer scales the field to the screen.
export const FIELD = { width: 480, height: 720 };
export const FINISH_Y = 580;
export const SOUL_Y = 610;
export const LUCIFER_Y = 84;
export const DUEL_LUCIFER_Y = 130;

export const LEVEL_COUNT = 5;
export const DUEL_LEVEL = 5;
export const LIVES_PER_LEVEL = 3;

export const SOUL = { speed: 330, radius: 20, minX: 34, maxX: 446, fireCooldown: 0.3, maxHealth: 100 };
export const ARROW = { speed: 680, radius: 4 };
export const THROW_WINDUP = 0.35;
export const THROW_RECOVERY = 0.3;

export const BARBARIAN_KINDS = {
  raider: { radius: 20, speed: 1, health: 1 },
  runner: { radius: 17, speed: 1.35, health: 1 },
  brute: { radius: 26, speed: 0.75, health: 3 },
};

// speed: descent in units per second. sway: sideways amplitude. volley: barbarians per throw.
export const WAVE_LEVELS = [
  {
    speed: 66, sway: 14, swayRate: 1.2, throwInterval: 1.15, volley: 1,
    waves: [{ raider: 6 }, { raider: 8 }, { raider: 9, runner: 1 }],
  },
  {
    speed: 86, sway: 34, swayRate: 1.7, throwInterval: 0.93, volley: 1,
    waves: [{ raider: 8, runner: 1 }, { raider: 8, runner: 3 }, { raider: 9, runner: 5 }],
  },
  {
    speed: 102, sway: 50, swayRate: 2.1, throwInterval: 0.9, volley: 1,
    waves: [{ raider: 8, runner: 3 }, { raider: 8, runner: 5, brute: 1 }, { raider: 9, runner: 5, brute: 2 }, { raider: 9, runner: 7, brute: 2 }],
  },
  {
    speed: 110, sway: 54, swayRate: 2.4, throwInterval: 1.78, volley: 2,
    waves: [{ raider: 10, runner: 4 }, { raider: 10, runner: 6, brute: 1 }, { raider: 10, runner: 7, brute: 2 }, { raider: 12, runner: 8, brute: 2 }],
  },
];

export const DUEL = {
  luciferHealth: 45,
  luciferRadius: 44,
  // Lucifer grows more dangerous as the health bar empties: `above` is the health ratio that starts each phase.
  phases: [
    { above: 0.66, speed: 110, throwInterval: 1.15, attacks: ["aimed", "aimed", "fan"] },
    { above: 0.33, speed: 155, throwInterval: 0.98, attacks: ["aimed", "fan", "rain"] },
    { above: 0, speed: 200, throwInterval: 0.85, attacks: ["fan", "rain", "meteor", "aimed"] },
  ],
};

export const PROJECTILE_KINDS = {
  fireball: { radius: 13, speed: 290, damage: 12 },
  axe: { radius: 15, speed: 320, damage: 14 },
  meteor: { radius: 28, speed: 235, damage: 25 },
};
