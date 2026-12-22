// Lives, wave counter and health bars, shown in HTML above the canvas.
import { LIVES_PER_LEVEL } from "./config.js";

export function createHud(root) {
  const find = (name) => root.querySelector(`[data-hud="${name}"]`);
  const elements = {
    level: find("level"), waves: root.querySelectorAll('[data-hud="wave"]'), waveCount: find("wave-count"), lives: find("lives"),
    soulBar: find("soul-bar"), luciferBar: find("lucifer-bar"),
  };
  const hudElement = root.querySelector(".game-hud");
  let shown = "";

  function update(state) {
    // The game calls this on every frame, but the page only changes when a figure does.
    const next = [state.level, state.wave, state.lives, state.soul.health, state.lucifer.health].join("|");
    if (next === shown) return;
    shown = next;
    hudElement.dataset.mode = state.mode;
    elements.level.textContent = state.level;
    for (const wave of elements.waves) wave.textContent = state.wave;
    elements.waveCount.textContent = state.waveCount;
    showLives(state.lives);
    showHealth(elements.soulBar, state.soul);
    showHealth(elements.luciferBar, state.lucifer);
  }

  function showLives(lives) {
    elements.lives.setAttribute("aria-valuenow", lives);
    elements.lives.setAttribute("aria-valuemax", LIVES_PER_LEVEL);
    [...elements.lives.children].forEach((life, index) => life.classList.toggle("is-lost", index >= lives));
  }

  function showHealth(bar, { health, maxHealth }) {
    const percentage = Math.round((health / maxHealth) * 100);
    bar.setAttribute("aria-valuenow", percentage);
    bar.style.setProperty("--health", `${percentage}%`);
  }

  return { update };
}
