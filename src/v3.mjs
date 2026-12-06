// Milestone A rules. Pure helpers, no DOM, so the tests can import them.

export const VERTS = {
  health: [640, 300],
  prestige: [980, 680],
  frugality: [340, 680],
};

// Far enough to catch a click on a corner, short of the dead center.
export const CORNER_REACH = 170;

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

// A click counts only when it lands on one corner. The center, and a corner already used, return null.
export function cornerAt(x, y, blocked = []) {
  let best = null;
  let bestD = Infinity;
  for (const [id, p] of Object.entries(VERTS)) {
    const d = Math.hypot(x - p[0], y - p[1]);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  if (best == null || bestD > CORNER_REACH) return null;
  if (blocked.includes(best)) return null;
  return best;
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
