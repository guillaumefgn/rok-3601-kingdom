import assert from "node:assert/strict";
import { test } from "node:test";
import { FIELD } from "../js/game/config.js";
import { computeView } from "../js/game/view.js";

const SCREENS = {
  desktop: { width: 1280, height: 720, pixelRatio: 1, hasTouchControls: false },
  "narrow window": { width: 500, height: 800, pixelRatio: 1, hasTouchControls: false },
  "phone in portrait": { width: 390, height: 844, pixelRatio: 2, hasTouchControls: true },
  "small phone": { width: 320, height: 568, pixelRatio: 2, hasTouchControls: true },
  "phone in landscape": { width: 844, height: 390, pixelRatio: 2, hasTouchControls: true },
};

for (const [name, screen] of Object.entries(SCREENS)) {
  test(`${name}: the whole field is visible and the scenery fills the canvas`, () => {
    const view = computeView(screen);
    assert.ok(view.left <= 0 && view.top <= 0);
    assert.ok(view.right >= FIELD.width - 1e-9 && view.bottom >= FIELD.height - 1e-9);
    const cssScale = view.scale / screen.pixelRatio;
    assert.ok(Math.abs((view.right - view.left) * cssScale - screen.width) < 1e-6);
    assert.ok(Math.abs((view.bottom - view.top) * cssScale - screen.height) < 1e-6);
  });
}

test("in portrait, the touch controls do not cover the field", () => {
  const { width, height, pixelRatio } = SCREENS["phone in portrait"];
  const view = computeView(SCREENS["phone in portrait"]);
  const fieldBottom = (view.originY + FIELD.height * view.scale) / pixelRatio;
  assert.ok(fieldBottom <= height - 150, `field ends at ${fieldBottom} on a ${width}x${height} screen`);
});
