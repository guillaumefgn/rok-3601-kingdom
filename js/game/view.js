// Fits the field into the canvas. The scenery is drawn over the whole canvas, so `view` gives its bounds in field units.
import { FIELD } from "./config.js";

const HUD_HEIGHT = 60;
const TOUCH_CONTROLS_HEIGHT = 150;

export function computeView({ width, height, pixelRatio, hasTouchControls }) {
  const isPortrait = height > width;
  const topInset = isPortrait ? HUD_HEIGHT : 0;
  // In landscape the thumbs rest beside the field, not below it.
  const bottomInset = isPortrait && hasTouchControls ? TOUCH_CONTROLS_HEIGHT : 0;
  const cssScale = Math.min(width / FIELD.width, (height - topInset - bottomInset) / FIELD.height);
  const originX = (width - FIELD.width * cssScale) / 2;
  return {
    scale: cssScale * pixelRatio,
    originX: originX * pixelRatio,
    originY: topInset * pixelRatio,
    left: -originX / cssScale,
    right: (width - originX) / cssScale,
    top: -topInset / cssScale,
    bottom: (height - topInset) / cssScale,
  };
}
