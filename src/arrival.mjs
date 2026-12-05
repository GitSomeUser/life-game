// Where the arrived coats stand. Feet are the slot, and the hat has to stay on screen.
export const MARGIN = 40;
export const STAGE_W = 1600;
export const STAGE_H = 900;
export const FIG_HAT = 1.05;
export const FIG_HALF = 0.18;
export const FIG_BELOW = 0.02;
const PITCH_X = 0.72;
const PITCH_Y = 1.15;
export const ARRIVAL_Z = 1.05;
export const ARRIVAL_BOB = 8;

// Upper right, above the path. Lower right, under it. Both survive the arrival zoom.
export const GOLD_BOX = { l: 960, t: 100, r: 1468, b: 308 };
export const WHITE_BOX = { l: 1040, t: 590, r: 1468, b: 820 };

export function figureBounds(slot) {
  const { x, y, s } = slot;
  return {
    l: x - FIG_HALF * s,
    r: x + FIG_HALF * s,
    t: y - FIG_HAT * s,
    b: y + FIG_BELOW * s,
  };
}

export function screenOf(x, y, { z = ARRIVAL_Z, bob = 0, drift = 0 } = {}) {
  return [(x - 820 - drift) * z + 820, (y - 520 + bob) * z + 520];
}

function layoutAt(box, s) {
  const pitchX = PITCH_X * s;
  const pitchY = PITCH_Y * s;
  const spanX = FIG_HALF * 2 * s;
  const spanY = (FIG_HAT + FIG_BELOW) * s;
  const width = box.r - box.l;
  const height = box.b - box.t;
  if (spanX > width + 1e-6 || spanY > height + 1e-6) return { cols: 0, rows: 0, pitchX, pitchY };
  const cols = Math.floor((width - spanX) / pitchX + 1e-6) + 1;
  const rows = Math.floor((height - spanY) / pitchY + 1e-6) + 1;
  return { cols, rows, pitchX, pitchY };
}

export function packSlots(count, box, maxS) {
  const n = Math.max(0, count | 0);
  if (!n) return { s: maxS, cols: 0, rows: 0, slots: [] };
  let lo = 8;
  let hi = maxS;
  let best = null;
  const top = layoutAt(box, maxS);
  if (top.cols * top.rows >= n) best = { s: maxS, ...top };
  else {
    for (let i = 0; i < 16; i += 1) {
      const s = (lo + hi) / 2;
      const fit = layoutAt(box, s);
      if (fit.cols * fit.rows >= n) {
        best = { s, ...fit };
        lo = s;
      } else hi = s;
    }
  }
  if (!best || !best.cols) best = { s: 8, ...layoutAt(box, 8) };
  const { s, pitchX, pitchY } = best;
  const cols = Math.min(n, best.cols);
  const rows = Math.ceil(n / cols);
  const yBottom = box.b - FIG_BELOW * s;
  const slots = [];
  for (let k = 0; k < n; k += 1) {
    const row = Math.floor(k / cols);
    const col = k % cols;
    const inRow = row === rows - 1 ? n - (rows - 1) * cols : cols;
    const rowW = (inRow - 1) * pitchX;
    const xStart = (box.l + box.r) / 2 - rowW / 2;
    slots.push({ x: xStart + col * pitchX, y: yBottom - row * pitchY, s });
  }
  return { s, cols, rows, slots };
}

export function groupBackdrop(pack, box, pad = 14) {
  if (!pack.slots.length) return null;
  let l = Infinity;
  let r = -Infinity;
  let t = Infinity;
  let b = -Infinity;
  for (const slot of pack.slots) {
    const bounds = figureBounds(slot);
    l = Math.min(l, bounds.l);
    r = Math.max(r, bounds.r);
    t = Math.min(t, bounds.t);
    b = Math.max(b, slot.y);
  }
  return {
    l: Math.max(box.l, l - pad),
    r: Math.min(box.r, r + pad),
    t: Math.max(box.t, t - 6),
    b,
  };
}
