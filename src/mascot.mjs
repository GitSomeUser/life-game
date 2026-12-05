import { ctx } from "./noir.mjs";

// One place. Drop the real Montgomery Blair Blazers art over assets/blair-mascot.png.
export const MASCOT_SRC = "assets/blair-mascot.png";

// The same placeholder, so the blazer still draws when that file is not in the checkout.
export const MASCOT_FALLBACK = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAFdElEQVR42u3dvU4qbRQFYErj5Xl51iaQeDuW1LYWdhT+RbEwvMKMSGbv9TwJxcn3mRxmr73mRTmyWgEAAAAAAAAAAAAAAAAAAAAAAAAAcHEP9zevrgKELv/+4WpA6PIrAVAACgAUAKAAAAUAKACg8/IrAQhffiUA4cuvBCB8+ZUAKAAFAAoAiFt+JQBOAIACAFoVwPPT469/VgDQtAA+ln3/OPRnBQDN7/6jh1MAhC6/EoDGyz/nBKAEoNHyzy0AJQBNCmBUAn4sCAHLf+zHf0oAQgrAm4NAASgAUAAKACy/EgAlYPlBASgAUABKAHwPQCFA9sIrAbD4SgAsvxIAy68EQAEoAAhefgUACgBILQAlAE4AgLs/4AQAKACgcQGYEoQWgAlBaAmYDIQWgKlAaAmYBgSXgElAcBGYAASXgKsPCgBI/V6AKYATAKAAAAUAKABAAQDdSsBVBwUApJWAqw0KAEgrAVcZQkvA1YXQEnBVIbQEXE0ILAJXDwKLwNWCkFJwFQAAAAAAAABg7Pnp8dXjfx7ShYX3UAhYeg9lgKX3UAZYeA+FwCKW3lU0H4QKc0NwMFeEA/MmIwR+s855/fV6KgMLf9FBK4BlFYBCsPQXHabfr1fnWioDS18yuJbf9w0s/8IHowBqXz8lULwA0u5g7v5yF18Agmz5ZTCsAATa8sujEvB61ut+OVQA7mzu/nKoAATc8suhAnDEdV3kUAG407kmcti5AJSA5ZdBpwBHXkd/+VMA7nyugfwpAAvgucufArAInrP8KQCvgz1f+VMC7oieq9wpAIvhOcqdAnA09vwUgEG4Q3puCsAgLIrnpABKD6JbCTj6yxxOAZ6LvJE0kA6L0/HljAIwEAsUuvwKwEC8fg79PoYCKDQQpwB/Z1lzClgpAX9XOVMAXgr4e8qZAnAK8HeUMwWgBCy/nBmMlwKO/nJmOE4B7v7yZUBKwPLLlwEpAcsvXwbk+wFe98uXATkFuPsrgMoDUgKWX7acAlZJJeDoL1cKILgApi7lnP9fASgAgypcAj//37lfJ1cYVLGXAr8t/5SvlStKDMopYNryn/q1MoW2LlQCo0W/uro+WgLJn2Js+Q2sRQkcWvyfj1O+Tp4UgIEV/H7AOQpAnhSAgRU9BRxb/lEJKAB5MrCQErD88mRoISUwpQDkSI4MruEp4NhPARSAHBlcQAlYfjkyOCVg+eXI4BSAApCjhoMzvPEbhEb/TYZkSHuHlIDllx8DDCyBQ39Gfgww9PsBro78GGBoCbgq8mOAwS8FkB9DVAByIzcGidzIjUEiN3JjkMgNBoncYJjICwaKvGCgyAsGWpT3AMiLgQYuvX8LIC+xA/U7Av0iEFnR6pZfCciJwWYvv18HLicGG1gAp340mJxgsApATjDYzsuvBOTEcJ0ALL/lN2AFoAAUgAEPbe5ut++Pl/UCHpvPx3ZqAZzjpwAVr4MCUADnKIDdeiHB/wr/bs4p4K/vA6h6HRSAAog7AUwpgYTroAAUgHcEevOPbDgFZPMPgOTCoJELuTBo5EIuDBq5kIuUQRu2TMiEtkce5MHAkQd5MHDkAQNHHjBw5AFDRw4weOQAg0cOMHjkAIOvyycByYHBhw3f7wOQASUQOnwfC+buT2gAfDagAiA0AD4bUAGgAHwugAJgFIDOIVAAubMn/C7gswHd/QkPghOAAkABKAAFgALI/imAAiAyCN4HoABQApbf8pMcCO8AVAAIxHcZmDcKQCDMG4EQCPMmPBBCYda4K2DOCAbmjGBgzggG5oxgYM50DMeU98t71HxYfg4WgOXIKgGp55ulyHtIPU4ATgCgBCw/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAMC/eAPHze1XSiSZPgAAAABJRU5ErkJggg==";

function arm(el) {
  if (!el || el.dataset.mascotArmed) return;
  el.dataset.mascotArmed = "1";
  el.addEventListener("error", () => {
    if (!String(el.src).startsWith("data:")) el.src = MASCOT_FALLBACK;
  });
}

let img = null;
export function mascotImage() {
  if (typeof Image === "undefined") return null;
  if (!img) {
    img = new Image();
    arm(img);
    img.src = MASCOT_SRC;
    if (typeof document !== "undefined") {
      const mark = document.querySelector("img.mascot");
      if (mark) {
        arm(mark);
        if (!mark.getAttribute("src")) mark.src = MASCOT_SRC;
      }
    }
  }
  return img;
}

export function mascotHref() {
  const image = mascotImage();
  if (image && image.complete && image.naturalWidth) return image.currentSrc || image.src;
  return MASCOT_FALLBACK;
}

export function drawMascot(x, y, h = 36) {
  const image = mascotImage();
  if (!image || !image.complete || !image.naturalWidth) return 0;
  const w = h * (image.naturalWidth / image.naturalHeight);
  ctx.drawImage(image, x, y - h, w, h);
  return w;
}
