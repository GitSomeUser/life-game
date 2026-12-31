// Milestone A rules. Pure helpers, no DOM, so the tests can import them.

// Equilateral and centered, a little under the full place triangle so each corner stack fits.
export const VERTS = {
  health: [800, 186],
  frugality: [479, 742],
  prestige: [1121, 742],
};

// A click a hair outside the stroke still counts. Farther out is a miss.
export const BARY_SLACK = 0.02;

export const CORNER_ASK = {
  health: "How many were able to retire?",
  frugality: "How many saved enough?",
  prestige: "How many earned recognition?",
};

export function cornerPoint(id) {
  if (id === "health") return { h: 1, w: 0, f: 0, corner: "health" };
  if (id === "frugality") return { h: 0, w: 0, f: 1, corner: "frugality" };
  if (id === "prestige") return { h: 0, w: 1, f: 0, corner: "prestige" };
  return null;
}

export function cornerId(spot) {
  if (!spot) return null;
  if (spot.corner === "health" || spot.corner === "frugality" || spot.corner === "prestige") return spot.corner;
  if (spot.h >= 0.99 && spot.w <= 0.01 && spot.f <= 0.01) return "health";
  if (spot.f >= 0.99 && spot.h <= 0.01 && spot.w <= 0.01) return "frugality";
  if (spot.w >= 0.99 && spot.h <= 0.01 && spot.f <= 0.01) return "prestige";
  return null;
}

function triArea(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
}

// Weights sum to 1 inside the triangle. Outside, including a used corner, is not special: null.
export function barycentricWeights(x, y) {
  const H = VERTS.health;
  const P = VERTS.prestige;
  const F = VERTS.frugality;
  const den = triArea(H, P, F);
  if (!den) return null;
  const p = [x, y];
  let h = triArea(p, P, F) / den;
  let w = triArea(H, p, F) / den;
  let f = triArea(H, P, p) / den;
  if (h < -BARY_SLACK || w < -BARY_SLACK || f < -BARY_SLACK) return null;
  h = Math.max(0, h);
  w = Math.max(0, w);
  f = Math.max(0, f);
  const sum = h + w + f || 1;
  return { h: h / sum, w: w / sum, f: f / sum };
}

// The success question follows the heaviest corner. A tie keeps the earlier name.
export function strongestCorner(point) {
  if (!point) return null;
  const ranked = [
    ["health", point.h || 0],
    ["frugality", point.f || 0],
    ["prestige", point.w || 0],
  ];
  ranked.sort((a, b) => {
    const d = b[1] - a[1];
    return Math.abs(d) <= 1e-9 ? 0 : d;
  });
  return ranked[0][1] > 0 ? ranked[0][0] : null;
}

// Inside the triangle, the click is that point's strongest corner. Outside is null.
export function cornerAt(x, y) {
  return strongestCorner(barycentricWeights(x, y));
}

export function withinPct(guess, anchor, pct) {
  const g = Number(guess);
  const a = Number(anchor);
  if (!Number.isFinite(g) || !Number.isFinite(a) || a === 0) return false;
  return Math.abs(g - a) / Math.abs(a) <= pct + 1e-12;
}

// A trailing dot is still a draft. Enter commits only a finished number.
export function commitNumber(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return { committed: false, value: null };
  const cleaned = text.replace(/[$,\s]/g, "");
  if (!/^\d*\.?\d*$/.test(cleaned) || cleaned === "." || cleaned.endsWith(".")) {
    return { committed: false, value: null };
  }
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return { committed: false, value: null };
  return { committed: true, value: n };
}

// Enter moves to the next box. On the last box it commits and advances.
export function onEnter(index, count) {
  const i = index | 0;
  const n = count | 0;
  if (i < n - 1) return { focus: i + 1, advance: false };
  return { focus: null, advance: true };
}

// The team or teams closest to the count score 1. A missing guess does not compete.
export function closestAwards(guesses, reached) {
  const err = (guesses || []).map((g, i) => {
    const r = reached?.[i];
    if (g == null || r == null) return null;
    const gn = Number(g);
    const rn = Number(r);
    if (!Number.isFinite(gn) || !Number.isFinite(rn)) return null;
    return Math.abs(gn - rn);
  });
  const live = err.filter((e) => e != null);
  if (!live.length) return err.map(() => 0);
  const best = Math.min(...live);
  return err.map((e) => (e != null && e === best ? 1 : 0));
}
