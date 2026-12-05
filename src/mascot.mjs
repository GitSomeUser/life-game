import { ctx } from "./noir.mjs";

// One place. Drop the real Montgomery Blair Blazers art in over this file.
export const MASCOT_SRC = "assets/blair-mascot.png";

let img = null;
export function mascotImage() {
  if (typeof Image === "undefined") return null;
  if (!img) {
    img = new Image();
    img.src = MASCOT_SRC;
  }
  return img;
}

export function drawMascot(x, y, h = 36) {
  const image = mascotImage();
  if (!image || !image.complete || !image.naturalWidth) return 0;
  const w = h * (image.naturalWidth / image.naturalHeight);
  ctx.drawImage(image, x, y - h, w, h);
  return w;
}
