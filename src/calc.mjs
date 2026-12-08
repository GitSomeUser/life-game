// The numbers on the calculation chart. Raises, and Frugality's uninsured loss,
// are folded into the rate so the textbook formula lands on the 100-life average.
import { contributionRate, expectedAge } from "./pillar.mjs";
import { strongestCorner } from "./v3.mjs";

export const RETIRE_AGE = 68;
export const YEARS_TO_RETIRE = 50;

const START = { health: 44105, frugality: 42847, prestige: 58969 };
const EFFECTIVE = { health: 0.03, frugality: -0.028, prestige: 0.048 };

function weights(point) {
  const h = Math.max(0, point?.h || 0);
  const w = Math.max(0, point?.w || 0);
  const f = Math.max(0, point?.f || 0);
  const sum = h + w + f || 1;
  return { h: h / sum, w: w / sum, f: f / sum };
}

export function savingsMultiple(rate, years, save) {
  if (!(years > 0)) return 0;
  if (Math.abs(rate) < 1e-9) return save * years;
  return save * (((1 + rate) ** years - 1) / rate);
}

export function spendingMultiple(rate, years, spend) {
  if (!(years > 0)) return 0;
  if (Math.abs(rate) < 1e-9) return spend * years;
  return spend * ((1 - (1 + rate) ** -years) / rate);
}

export function calcSheet(point) {
  const { h, w, f } = weights(point);
  const sector = strongestCorner(point) || "health";
  const savingsRate = contributionRate(point);
  const rate = EFFECTIVE.health * h + EFFECTIVE.prestige * w + EFFECTIVE.frugality * f;
  const age = expectedAge(point);
  const yearsToDeath = Math.max(1, Math.round(age - 18));
  const start = Math.round(START.health * h + START.prestige * w + START.frugality * f);
  const years = sector === "health" ? YEARS_TO_RETIRE : yearsToDeath;
  const multiple = sector === "prestige"
    ? spendingMultiple(rate, years, Math.max(0, 1 - savingsRate))
    : savingsMultiple(rate, years, savingsRate);
  return {
    sector,
    savingsRate,
    rate,
    age,
    yearsToDeath,
    yearsToRetire: YEARS_TO_RETIRE,
    retireAge: RETIRE_AGE,
    start,
    years,
    multiple,
  };
}

export function formatRate(rate) {
  const pct = rate * 100;
  const digits = Math.abs(pct - Math.round(pct)) < 0.05 ? 1 : 1;
  const body = Math.abs(pct).toFixed(digits);
  return `${pct < 0 ? "−" : ""}${body}%`;
}

export function metricName(sector) {
  if (sector === "frugality") return "savings at death";
  if (sector === "prestige") return "present value of spending";
  return "savings at 68";
}

export function averageLine(sector, multiple) {
  const n = (Number(multiple) || 0).toFixed(1);
  if (sector === "frugality") return `Average at death: ${n} times pay.`;
  if (sector === "prestige") return `Average spent: ${n} times pay.`;
  return `Average at 68: ${n} times pay.`;
}

// The end-of-game worksheet repeats the calculation chart, not the old lookup.
export function detailLine(point) {
  const sheet = calcSheet(point);
  const money = `$${Math.round(sheet.start).toLocaleString("en-US")}`;
  const save = `${(sheet.savingsRate * 100).toFixed(1)}%`;
  return `Worksheet ${sheet.multiple.toFixed(1)}× from ${money}, ${save} for ${sheet.years} years at ${formatRate(sheet.rate)}.`;
}

export function goalMemory(sector) {
  const mark = sector === "frugality" ? 3 : sector === "prestige" ? 20 : 10;
  return `Remember the goal was ${mark} times pay.`;
}

export function goalMark(sector) {
  if (sector === "frugality") return 3;
  if (sector === "prestige") return 20;
  return 10;
}
