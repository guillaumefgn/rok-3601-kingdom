import { createCanvas } from "../canvas.js";

// Extra margin around the view so that the screen shake never uncovers an edge.
export const BLEED = 16;

export function createLayer(bounds, scale, paint) {
  const canvas = createCanvas((bounds.right - bounds.left) * scale, (bounds.bottom - bounds.top) * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.translate(-bounds.left, -bounds.top);
  paint(ctx);
  return { canvas, bounds };
}

export function drawLayer(ctx, { canvas, bounds }) {
  ctx.drawImage(canvas, bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
}

// Shades each pixel in field units. `shade` writes red, green, blue, alpha (0..255) into the shared pixel array.
export function createPixelLayer(bounds, scale, shade) {
  const canvas = createCanvas((bounds.right - bounds.left) * scale, (bounds.bottom - bounds.top) * scale);
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(canvas.width, canvas.height);
  const pixel = [0, 0, 0, 255];
  let offset = 0;
  for (let row = 0; row < canvas.height; row++) {
    const y = bounds.top + (row + 0.5) / scale;
    for (let column = 0; column < canvas.width; column++) {
      shade(bounds.left + (column + 0.5) / scale, y, pixel);
      image.data[offset++] = pixel[0];
      image.data[offset++] = pixel[1];
      image.data[offset++] = pixel[2];
      image.data[offset++] = pixel[3];
    }
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, bounds };
}
