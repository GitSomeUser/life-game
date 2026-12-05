import { assignPay, choosePath, createGame, resolveChoice, spin, triangleRates, deathProbability } from "./engine.mjs";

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
