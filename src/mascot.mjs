import { ctx } from "./noir.mjs";

// Generic schoolhouse, gold and cream lines on black. No school name.
export const MASCOT_SRC = "assets/schoolhouse.svg";
export const EMBLEM_SRC = "assets/schoolhouse.svg";
const EMBLEM_UNDER = 60;

export const MASCOT_FALLBACK = "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="240" viewBox="0 0 200 240" fill="none"><path d="M18 128 L100 70 L182 128" stroke="#e9c98a" stroke-width="10" fill="none"/><path d="M38 128 V200 H162 V128" stroke="#e9c98a" stroke-width="10" fill="none"/><path d="M84 200 V156 H116 V200" stroke="#f3efe6" stroke-width="8" fill="none"/></svg>`,
);

function arm(el) {
  if (!el || el.dataset.mascotArmed) return;
  el.dataset.mascotArmed = "1";
  el.addEventListener("error", () => {
    if (!String(el.src).startsWith("data:")) el.src = MASCOT_FALLBACK;
  });
}

let img = null;
let emblem = null;

function load(src) {
  const image = new Image();
  arm(image);
  image.src = src;
  return image;
}

export function mascotImage() {
  if (typeof Image === "undefined") return null;
  if (!img) {
    img = load(MASCOT_SRC);
    emblemImage();
    if (typeof document !== "undefined") {
      const mark = document.querySelector("img.mascot");
      if (mark) {
        arm(mark);
        if (!mark.getAttribute("src")) mark.src = EMBLEM_SRC;
      }
    }
  }
  return img;
}

export function emblemImage() {
  if (typeof Image === "undefined") return null;
  if (!emblem) emblem = load(EMBLEM_SRC);
  return emblem;
}

export function mascotHref() {
  const image = emblemImage() || mascotImage();
  if (image && image.complete && image.naturalWidth && !String(image.src).endsWith("undefined")) return image.currentSrc || image.src;
  return EMBLEM_SRC;
}

export function drawMascot(x, y, h = 48) {
  const small = h < EMBLEM_UNDER;
  const image = small ? (emblemImage() || mascotImage()) : mascotImage();
  if (!image || !image.complete || !image.naturalWidth) return 0;
  const w = h * (image.naturalWidth / image.naturalHeight);
  ctx.drawImage(image, x, y - h, w, h);
  return w;
}
