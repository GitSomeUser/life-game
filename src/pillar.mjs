// Sector goals for the class triangle. Each life is a Life$pan+ speed run.
import spec from "../spec/accumulation.json" with { type: "json" };
import {
  assignPay, buyCover, choosePath, createGame, currentSpace, finishCover, resolveChoice, setInvestRandom, spin,
} from "./engine.mjs";
import { choiceOptions, choicePlan, wants } from "./policy.mjs";

export const MILD = { survival: 0.75, savings: 0.20, income: 80000 };

export const PILLARS = {
  health: { survival: 0.90, savings: 0.20, income: 80000 },
  frugality: { survival: 0.75, savings: 0.30, income: 80000 },
  prestige: { survival: 0.60, savings: 0.10, income: 120000 },
};

function mulberry(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointSeed(point) {
  const h = Math.round((point?.h || 0) * 1e6);
  const w = Math.round((point?.w || 0) * 1e6);
  const f = Math.round((point?.f || 0) * 1e6);
  return (Math.imul(h, 73856093) ^ Math.imul(w, 19349663) ^ Math.imul(f, 83492791)) >>> 0;
}

export function assignSector(point) {
  const weights = {
    health: point?.h || 0,
    prestige: point?.w || 0,
    frugality: point?.f || 0,
  };
  const best = Math.max(weights.health, weights.prestige, weights.frugality);
  const tied = Object.keys(weights).filter((key) => Math.abs(weights[key] - best) < 1e-9);
  if (tied.length === 1) return tied[0];
  const rng = mulberry(pointSeed(point) || 1);
  return tied[Math.floor(rng() * tied.length)];
}

export function extremity(point) {
  const best = Math.max(point?.h || 0, point?.w || 0, point?.f || 0);
  return Math.min(1, Math.max(0, (best - 1 / 3) / (2 / 3)));
}

export function pillarProfile(point) {
  const sector = assignSector(point);
  const t = extremity(point);
  const corner = PILLARS[sector];
  const mix = (mild, far) => mild + (far - mild) * t;
  const savings = mix(MILD.savings, corner.savings);
  return {
    sector,
    extremity: t,
    survival: mix(MILD.survival, corner.survival),
    savingsRate: savings,
    income: Math.round(mix(MILD.income, corner.income)),
    spendRate: 1 - savings,
  };
}

export function lifeClears(sector, life) {
  if (sector === "health") return !life.dead && life.ratio >= 10 - 1e-9;
  if (sector === "frugality") return life.ratio >= 3 - 1e-9;
  return life.spent >= 20 - 1e-9;
}

function lastDelta(state, id) {
  for (let i = state.log.length - 1; i >= 0; i -= 1) {
    const entry = state.log[i];
    if (entry.spaceId === id && entry.t === "resolve") return entry.cashDelta || 0;
  }
  return 0;
}

function retarget(state, wanted, charged, housing) {
  const fix = wanted - charged;
  const next = {
    ...state,
    cash: state.cash + fix,
    expenses: Math.max(0, (state.expenses || 0) - fix),
  };
  if (housing) next.housing = housing;
  return next;
}

function lifeSeed(seed, index) {
  return (Math.imul((seed | 0) ^ 0x9e3779b9, index + 1) ^ 0x85ebca6b) >>> 0 || 1;
}

function tally(state) {
  let pay = 0;
  for (const entry of state.log || []) pay += entry.yearPay || 0;
  const salary = state.salary || 0;
  const cash = state.cash || 0;
  const expenses = state.expenses || 0;
  const age = state.death ? state.death.age : 68;
  const years = Math.max(1, age - 18);
  return {
    dead: Boolean(state.death),
    age,
    salary,
    cash,
    expenses,
    pay,
    ratio: salary > 0 ? cash / salary : 0,
    spent: salary > 0 ? expenses / salary : 0,
    savingsRate: salary > 0 ? cash / salary / years : 0,
    spendRate: salary > 0 ? expenses / salary / years : 0,
  };
}

export function playLife(point, seed) {
  const plan = choicePlan(point);
  const rng = mulberry((seed | 0) || 1);
  setInvestRandom(() => rng());
  try {
    let state = createGame(spec, seed, point, "lifespan-plus");
    if (rng() < plan.healthCover) state = buyCover(spec, state, "health");
    if (rng() < plan.propertyCover) state = buyCover(spec, state, "property");
    state = finishCover(state);
    state = choosePath(spec, state, rng() < plan.study ? "study" : "work");
    let housed = false;
    let roofed = false;
    let guard = 0;
    while (state.phase !== "ended" && guard++ < 120) {
      if (state.phase === "salary") state = assignPay(spec, state, 1 + Math.floor(rng() * 10));
      else if (state.phase === "choice") {
        const accept = wants(plan, rng, state.pendingChoiceId);
        state = resolveChoice(spec, state, accept, choiceOptions(plan, state));
      } else state = spin(spec, state);
      const here = currentSpace(spec, state);
      if (!housed && here?.id === "home" && state.phase !== "choice") {
        housed = true;
        const own = rng() < plan.own;
        const charged = lastDelta(state, "home");
        const cost = own ? 100000 : 60000;
        state = retarget(state, -cost, charged, own ? "own" : "rent");
      }
      if (!roofed && here?.id === "quiet-50" && state.phase !== "choice") {
        roofed = true;
        const charged = lastDelta(state, "quiet-50");
        let cost = 0;
        if (state.housing === "rent") cost = 70000;
        else if (!state.propertyCover && rng() >= 0.5) cost = 75000;
        state = retarget(state, -cost, charged);
      }
    }
    return tally(state);
  } finally {
    setInvestRandom(null);
  }
}

function realizedOf(rows) {
  const n = rows.length || 1;
  const mean = (key) => rows.reduce((sum, row) => sum + (row[key] || 0), 0) / n;
  return {
    survival: rows.filter((row) => !row.dead).length / n,
    savingsRate: mean("savingsRate"),
    spendRate: mean("spendRate"),
    income: Math.round(mean("salary")),
  };
}

export function runPillar(point, lives = 100, seed = 1) {
  const profile = pillarProfile(point);
  const n = Math.max(1, lives | 0);
  const rows = [];
  for (let i = 0; i < n; i += 1) {
    const life = playLife(point, lifeSeed(seed, i));
    rows.push({ ...life, clear: lifeClears(profile.sector, life) });
  }
  const realized = realizedOf(rows);
  return {
    lives: rows,
    reached: rows.filter((row) => row.clear).length,
    dead: rows.filter((row) => row.dead).length,
    profile: { ...profile, ...realized },
    realized,
  };
}

export function guessPoint(guess, actual) {
  const g = Number(guess);
  if (!Number.isFinite(g)) return 0;
  return Math.abs(g - actual) <= 5 ? 1 : 0;
}

export function calibrate(seeds = 40, lives = 100) {
  const corners = {
    health: { h: 1, w: 0, f: 0 },
    frugality: { h: 0, w: 0, f: 1 },
    prestige: { h: 0, w: 1, f: 0 },
    center: { h: 1 / 3, w: 1 / 3, f: 1 / 3 },
  };
  const out = {};
  for (const [name, point] of Object.entries(corners)) {
    const wins = [];
    const survival = [];
    for (let s = 0; s < seeds; s += 1) {
      const run = runPillar(point, lives, 1000 + s * 17);
      wins.push(run.reached / lives);
      survival.push(run.lives.filter((life) => !life.dead).length / lives);
    }
    const mean = (rows) => rows.reduce((sum, n) => sum + n, 0) / rows.length;
    const sorted = [...wins].sort((a, b) => a - b);
    out[name] = {
      meanSurvival: mean(survival),
      meanWins: mean(wins),
      minWins: sorted[0],
      maxWins: sorted[sorted.length - 1],
      wins,
    };
  }
  return out;
}
