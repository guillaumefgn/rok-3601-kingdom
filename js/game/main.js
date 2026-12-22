// Connects the rules, the drawing, the sound and the page: screens, controls and the game loop.
import { createAudio } from "./audio.js";
import { LEVEL_COUNT } from "./config.js";
import { createHud } from "./hud.js";
import { createInput, isGameKey } from "./input.js";
import { createRenderer } from "./renderer.js";
import { createLevel, step } from "./rules.js";

const STEP_DURATION = 1 / 120;
// After a long freeze the game resumes where it was instead of rushing through the lost time.
const MAX_FRAME_DURATION = 0.1;
// Leaves time to see the last hit before the result covers the field.
const RESULT_DELAY_MS = 1600;

const root = document.getElementById("game");
const stage = root.querySelector(".game-stage");
const canvas = root.querySelector("canvas");
const screens = [...root.querySelectorAll("[data-screen]")];
const levelTexts = [...root.querySelectorAll("[data-level-text]")];
const waveBanner = root.querySelector(".game-wave-banner");
const muteButton = root.querySelector('[data-action="mute"]');
const pauseButton = root.querySelector('[data-action="pause"]');

const audio = createAudio();
const hud = createHud(root);
const input = createInput({ movePad: root.querySelector(".game-move"), fireButton: root.querySelector(".game-fire") });
const renderer = createRenderer(canvas, {
  hasTouchControls: matchMedia("(pointer: coarse)").matches,
  isMotionReduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
});

let state = createLevel(1);
let currentScreen = "menu";
let sceneTime = 0;
let previousTimestamp = 0;
let pendingTime = 0;
let isMuted = false;

const actions = {
  start: () => openLevel(1),
  level: (button) => openLevel(Number(button.dataset.level)),
  fight: () => showScreen("playing"),
  pause: togglePause,
  resume: togglePause,
  retry: () => openLevel(state.level),
  next: () => openLevel(state.level + 1),
  menu: openMenu,
  mute: toggleMute,
};

function showScreen(name) {
  currentScreen = name;
  root.dataset.current = name;
  for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
  const isPlaying = name === "playing";
  pauseButton.disabled = !isPlaying && name !== "paused";
  if (!isPlaying) input.releaseAll();
  const target = isPlaying ? stage : screens.find((screen) => !screen.hidden).querySelector(".game-primary");
  target.focus({ preventScroll: true });
  updateSoundActivity();
}

function updateSoundActivity() {
  if (currentScreen === "paused" || document.hidden || !document.hasFocus()) audio.suspend();
  else audio.resume();
}

// The page behind the game must neither scroll nor zoom while thumbs are on the controls.
function setImmersive(isImmersive) {
  document.documentElement.classList.toggle("game-immersive", isImmersive);
  renderer.resizeNow();
}

function openMenu() {
  state = createLevel(1);
  renderer.effects.clear();
  setImmersive(false);
  audio.playMusic("menu");
  showScreen("menu");
}

function openLevel(level) {
  state = createLevel(level);
  pendingTime = 0;
  renderer.effects.clear();
  setImmersive(true);
  hud.update(state);
  for (const text of levelTexts) text.hidden = Number(text.dataset.levelText) !== level;
  audio.playMusic(level);
  showScreen("intro");
}

function togglePause() {
  if (currentScreen === "playing") showScreen("paused");
  else if (currentScreen === "paused") showScreen("playing");
}

function toggleMute() {
  isMuted = !isMuted;
  audio.setMuted(isMuted);
  muteButton.setAttribute("aria-pressed", String(isMuted));
}

function announceWave() {
  waveBanner.classList.remove("is-shown");
  // Reading the size restarts the CSS animation.
  void waveBanner.offsetWidth;
  waveBanner.classList.add("is-shown");
}

function handleEvents(events) {
  for (const event of events) {
    renderer.effects.add(event);
    if (event.type === "waveStart") announceWave();
    if (event.type === "levelWon" || event.type === "levelLost") endLevel(event.type);
    else audio.playEffect(event.type);
  }
}

function endLevel(outcome) {
  const isVictory = outcome === "levelWon" && state.level === LEVEL_COUNT;
  const finishedState = state;
  currentScreen = "ending";
  input.releaseAll();
  audio.stopMusic();
  audio.playEffect(isVictory ? "victory" : outcome);
  setTimeout(() => {
    if (state !== finishedState) return;
    showScreen(isVictory ? "victory" : outcome === "levelWon" ? "won" : "lost");
  }, RESULT_DELAY_MS);
}

function advance(frameDuration) {
  pendingTime += frameDuration;
  while (pendingTime >= STEP_DURATION) {
    pendingTime -= STEP_DURATION;
    handleEvents(step(state, input.read(), STEP_DURATION));
  }
  hud.update(state);
}

function frame(timestamp) {
  const frameDuration = Math.min((timestamp - previousTimestamp) / 1000, MAX_FRAME_DURATION);
  previousTimestamp = timestamp;
  if (currentScreen !== "paused") {
    if (currentScreen === "playing" || state.status !== "playing") advance(frameDuration);
    sceneTime += frameDuration;
    renderer.effects.update(frameDuration);
  }
  renderer.draw(state, sceneTime);
  requestAnimationFrame(frame);
}

function handleKeyDown(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code === "KeyM" && !event.repeat) toggleMute();
  if ((event.code === "KeyP" || event.code === "Escape") && !event.repeat) togglePause();
  // A key still held from the fight must not press the button of the next screen.
  if (event.repeat && isGameKey(event.code)) event.preventDefault();
  if (currentScreen !== "playing" || !isGameKey(event.code)) return;
  event.preventDefault();
  input.press(event.code);
}

// The player always resumes by hand, but the music of the other screens comes back by itself.
function handleAttentionChange() {
  const isAway = document.hidden || !document.hasFocus();
  if (isAway && currentScreen === "playing") togglePause();
  else updateSoundActivity();
}

root.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  actions[button.dataset.action](button);
  // After the action, so that a first click on a level does not load the menu music for nothing.
  audio.unlock();
  audio.playEffect("click");
});
// Long presses on the controls must not open the browser's menu.
stage.addEventListener("contextmenu", (event) => event.preventDefault());
window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", (event) => {
  if (input.release(event.code)) event.preventDefault();
});
window.addEventListener("blur", handleAttentionChange);
window.addEventListener("focus", handleAttentionChange);
document.addEventListener("visibilitychange", handleAttentionChange);
new ResizeObserver(renderer.resizeSoon).observe(stage);

audio.playMusic("menu");
root.querySelector('[data-action="start"]').disabled = false;
root.querySelector(".game-levels").disabled = false;
requestAnimationFrame(frame);
