// A worksheet and a reference curve built from many seeds, not from the life on screen.
import { CORNER_RETURNS, contributionRate, expectedAge } from "./pillar.mjs";
import { GOAL_MARK } from "./ending.mjs";
import { strongestCorner } from "./v3.mjs";
import { REFERENCE } from "./reference-data.mjs";

const START = { health: 44105, frugality: 42847, prestige: 58969 };

function weights(point) {
  const h = Math.max(0, point?.h || 0);
  const w = Math.max(0, point?.w || 0);
  const f = Math.max(0, point?.f || 0);
  const sum = h + w + f || 1;
  return { h: h / sum, w: w / sum, f: f / sum };
}

function annuityFactor(interest, years) {
  if (!(interest > 0)) return years;
  return ((1 + interest) ** years - 1) / interest;
}

function spendFactor(years) {
  const g = 1.02 / 1.04;
  if (Math.abs(1 - g) < 1e-9) return years;
  return (1 - g ** years) / (1 - g);
}

export function worksheet(point) {
  const { h, w, f } = weights(point);
  const sector = strongestCorner(point) || "health";
  const savingsRate = contributionRate(point);
  const spendingRate = Math.max(0, 1 - savingsRate);
  const interest = CORNER_RETURNS.health.mean * h
    + CORNER_RETURNS.prestige.mean * w
    + CORNER_RETURNS.frugality.mean * f;
  const age = expectedAge(point);
  const years = sector === "prestige"
    ? Math.max(1, Math.round(age - 18))
    : Math.max(1, Math.round((sector === "health" ? 68 : age) - 25));
  const startSalary = Math.round(START.health * h + START.prestige * w + START.frugality * f);
  const kind = sector === "prestige" ? "spending" : "savings";
  const multiple = kind === "spending"
    ? spendingRate * spendFactor(years)
    : savingsRate * annuityFactor(interest, years);
  return {
    sector,
    kind,
    startSalary,
    savingsRate,
    spendingRate,
    interest,
    years,
    multiple,
    bar: GOAL_MARK[sector],
  };
}

export function referenceCount(sector, multiple) {
  const curve = REFERENCE[sector] || REFERENCE.health;
  const x = Math.max(0, Number(multiple) || 0);
  const max = curve.length - 1;
  if (x >= max) return curve[max];
  const i = Math.floor(x);
  const t = x - i;
  return Math.round(curve[i] * (1 - t) + curve[i + 1] * t);
}

export function referenceMax(sector) {
  return (REFERENCE[sector] || REFERENCE.health).length - 1;
}
