import { assignPay, choosePath, createGame, resolveChoice, spin, triangleRates, deathProbability } from "./engine.mjs";
import { successRule } from "./success.mjs";

function pointSeed(point) {
  const h = Math.round(point.h * 1000);
  const w = Math.round(point.w * 1000);
  const f = Math.round(point.f * 1000);
  return (Math.imul(h, 73856093) ^ Math.imul(w, 19349663) ^ Math.imul(f, 83492791)) >>> 0;
}

export function survivalTo68(spec, axisH) {
  let survival = 1;
  for (let age = spec.meta.ageStart; age < 68; age += 1) {
    survival *= 1 - deathProbability(spec, age, axisH);
  }
  return survival;
}

export function spotReadout(spec, point, sample = 36) {
  const rates = triangleRates(spec, point);
  const ratios = [];
  const seed = pointSeed(point);
  for (let i = 0; i < sample; i += 1) {
    const path = i % 2 === 0 ? "work" : "study";
    let state = choosePath(spec, createGame(spec, (seed + i + 1) >>> 0, point, "lifespan-plus"), path);
    let guard = 0;
    while (state.phase !== "ended" && guard++ < 90) {
      if (state.phase === "salary") state = assignPay(spec, state, 5);
      else if (state.phase === "choice") state = resolveChoice(spec, state, false);
      else state = spin(spec, state);
    }
    const salary = state.salary || 0;
    ratios.push(salary > 0 ? state.cash / salary : 0);
  }
  ratios.sort((a, b) => a - b);
  const at = (p) => ratios[Math.min(sample - 1, Math.max(0, Math.round(p * (sample - 1))))];
  return {
    survival: survivalTo68(spec, rates.axis.h),
    savingsRate: 1 - rates.spend,
    median: at(0.5),
    low: at(0.25),
    high: at(0.75),
    multiple: successRule(point).multiple,
  };
}

export function populationReadout(spec, point, threshold) {
  const rates = triangleRates(spec, point);
  const retire = Math.round(68 - 5 * Math.max(0, rates.axis.f));
  return {
    mortality: deathProbability(spec, 50, rates.axis.h),
    savingsRate: 1 - rates.spend,
    healthSpending: rates.healthCost,
    retirement: retire,
    threshold,
    goal: `Reach ${retire} with savings of ${threshold} or more.`,
  };
}

export function runLives(spec, point, lives = 100, seed = 1, multiple = 10) {
  const n = Math.max(1, lives | 0);
  const rule = successRule(point, { multiple });
  const rows = [];
  for (let i = 0; i < n; i += 1) {
    const path = i % 2 === 0 ? "work" : "study";
    let state = choosePath(spec, createGame(spec, (seed + i + 1) >>> 0, point, "lifespan-plus"), path);
    let guard = 0;
    while (state.phase !== "ended" && guard++ < 90) {
      if (state.phase === "salary") state = assignPay(spec, state, 5);
      else if (state.phase === "choice") state = resolveChoice(spec, state, false);
      else state = spin(spec, state);
    }
    const dead = !!state.death;
    const age = dead ? state.death.age : 68;
    const ratio = state.salary > 0 ? state.cash / state.salary : 0;
    rows.push({ dead, age, ratio, clear: rule.clear({ dead, age, ratio }) });
  }
  return {
    lives: rows,
    reached: rows.filter((row) => row.clear).length,
    dead: rows.filter((row) => row.dead).length,
  };
}

export function countReached(spec, point, lives, seed, threshold) {
  let reached = 0;
  const n = Math.max(1, lives | 0);
  for (let i = 0; i < n; i += 1) {
    const path = i % 2 === 0 ? "work" : "study";
    let state = choosePath(spec, createGame(spec, (seed + i + 1) >>> 0, point, "lifespan-plus"), path);
    let guard = 0;
    while (state.phase !== "ended" && guard++ < 90) {
      if (state.phase === "salary") state = assignPay(spec, state, 5);
      else if (state.phase === "choice") state = resolveChoice(spec, state, false);
      else state = spin(spec, state);
    }
    if (!state.death && state.cash >= threshold) reached += 1;
  }
  return reached;
}
