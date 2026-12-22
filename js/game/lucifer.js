import { THROW_RECOVERY, THROW_WINDUP } from "./config.js";
import { randomBetween } from "./numbers.js";

const ROAM_MIN_X = 70;
const ROAM_MAX_X = 410;

export function roam(state, speed, dt) {
  const { lucifer } = state;
  const distance = lucifer.targetX - lucifer.x;
  const move = Math.sign(distance) * Math.min(Math.abs(distance), speed * dt);
  lucifer.x += move;
  lucifer.vx = move / dt;
  if (lucifer.x === lucifer.targetX) lucifer.targetX = randomBetween(state.random, ROAM_MIN_X, ROAM_MAX_X);
}

// Runs the wind-up, release and rest cycle. Returns true on the step where the throw leaves Lucifer's hand.
export function advanceThrow(state, throwInterval, dt) {
  const { lucifer } = state;
  lucifer.actionTime += dt;
  lucifer.untilThrow -= dt;
  if (lucifer.action === "idle" && lucifer.untilThrow <= 0) {
    lucifer.untilThrow = throwInterval;
    startAction(lucifer, "windup");
  } else if (lucifer.action === "windup" && lucifer.actionTime >= THROW_WINDUP) {
    startAction(lucifer, "release");
    return true;
  } else {
    finishRelease(lucifer);
  }
  return false;
}

export function finishRelease(lucifer) {
  if (lucifer.action === "release" && lucifer.actionTime >= THROW_RECOVERY) startAction(lucifer, "idle");
}

function startAction(lucifer, action) {
  lucifer.action = action;
  lucifer.actionTime = 0;
}
