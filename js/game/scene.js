import { DUEL_LEVEL, LIVES_PER_LEVEL } from "./config.js";
import { createEmbers, drawCampFires, drawCastleDamage, drawEmbers, drawMist } from "./scene/atmosphere.js";
import { createEnemyBanner, createKingdomBanner, drawHangingBanner, drawPennon } from "./scene/banners.js";
import { CASTLE_BANNERS, CASTLE_TORCHES, ROOF_FLAGS, createCastleLayer } from "./scene/castle.js";
import { rgba } from "./scene/color.js";
import { LANTERN_Y, createCrackLayer, createLandLayer, lanternPositions } from "./scene/land.js";
import { drawLayer } from "./scene/layers.js";
import { MOODS } from "./scene/moods.js";
import { createSkyLayer, drawClouds, drawLightning, lightningFlash } from "./scene/sky.js";
import { drawFlame, drawGlow } from "./scene/sprites.js";

const ENEMY_BANNERS = [
  { x: 112, y: 100, width: 22, height: 50 }, { x: 374, y: 96, width: 22, height: 50 },
  { x: 6, y: 84, width: 26, height: 60 }, { x: 474, y: 84, width: 26, height: 60 },
  { x: -140, y: 92, width: 26, height: 58 }, { x: 600, y: 90, width: 26, height: 58 },
  { x: -300, y: 90, width: 26, height: 58 }, { x: 760, y: 94, width: 26, height: 58 },
];
const LANTERN_LIGHT = [255, 190, 92];

function buildArt(view, level) {
  const mood = MOODS[level - 1];
  return {
    mood,
    sky: createSkyLayer(view, mood),
    land: createLandLayer(view, mood),
    cracks: mood.cracks ? createCrackLayer(view) : null,
    castle: createCastleLayer(view, mood),
    embers: createEmbers(mood.embers),
    kingdomBanner: createKingdomBanner(),
    enemyBanner: createEnemyBanner(),
  };
}

function castleSeverity({ level, lives, soul }) {
  if (level !== DUEL_LEVEL) return LIVES_PER_LEVEL - lives;
  return Math.min(LIVES_PER_LEVEL, Math.floor((1 - soul.health / soul.maxHealth) * (LIVES_PER_LEVEL + 1)));
}

function drawEnemyBanners(ctx, sprite, time) {
  for (const banner of ENEMY_BANNERS) {
    ctx.fillStyle = "#120b10";
    ctx.fillRect(banner.x - 1.3, banner.y - 9, 2.6, banner.height + 32);
    ctx.fillRect(banner.x - banner.width * 0.6, banner.y - 2, banner.width * 1.2, 2.6);
    drawHangingBanner(ctx, sprite, banner, time);
  }
}

function drawFinishLights(ctx, view, time) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const x of lanternPositions(view)) {
    drawGlow(ctx, LANTERN_LIGHT, x, LANTERN_Y, 34, 24, 0.5 + 0.07 * Math.sin(time * 7 + x));
  }
  ctx.restore();
}

function drawFlash(ctx, view, time) {
  const strength = lightningFlash(time);
  if (strength === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = rgba([150, 40, 52], strength * 0.2);
  ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  ctx.restore();
}

export function createScene({ hasFlashes }) {
  let art = null;
  let artKey = "";

  // Only the current level and view are kept: full-screen canvases are too heavy for a phone to pile up.
  function artFor(view, level) {
    const key = [level, view.left, view.right, view.top, view.bottom, view.scale].join("|");
    if (key !== artKey) {
      art = buildArt(view, level);
      artKey = key;
    }
    return art;
  }

  function drawBackground(ctx, view, state, time) {
    const { mood, sky, land, cracks, embers, enemyBanner } = artFor(view, state.level);
    drawLayer(ctx, sky);
    drawClouds(ctx, view, mood, time);
    drawLayer(ctx, land);
    if (mood.lightning) drawLightning(ctx, view, time);
    if (cracks) {
      ctx.globalAlpha = 0.62 + 0.18 * Math.sin(time * 1.7);
      drawLayer(ctx, cracks);
      ctx.globalAlpha = 1;
    }
    drawEnemyBanners(ctx, enemyBanner, time);
    drawCampFires(ctx, mood.fires, time);
    drawMist(ctx, view, mood.mist, time);
    drawEmbers(ctx, view, embers, time);
    drawFinishLights(ctx, view, time);
    if (mood.lightning && hasFlashes) drawFlash(ctx, view, time);
  }

  function drawForeground(ctx, view, state, time) {
    const { castle, kingdomBanner } = artFor(view, state.level);
    drawLayer(ctx, castle);
    for (const banner of CASTLE_BANNERS) drawHangingBanner(ctx, kingdomBanner, banner, time);
    for (const { x, y } of ROOF_FLAGS) drawPennon(ctx, x, y, 34, time);
    CASTLE_TORCHES.forEach(({ x, y }, index) => drawFlame(ctx, x, y, 22, time, index));
    drawCastleDamage(ctx, castleSeverity(state), time);
  }

  return { drawBackground, drawForeground };
}
