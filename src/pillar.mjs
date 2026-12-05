// Sector goals for the class triangle. The demo engine does not use this.

export const MILD = { survival: 0.75, savings: 0.20, income: 80000 };

export const PILLARS = {
  health: { survival: 0.90, savings: 0.20, income: 80000 },
  frugality: { survival: 0.75, savings: 0.30, income: 80000 },
  prestige: { survival: 0.60, savings: 0.10, income: 120000 },
};

const SPAN = 50;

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

function oneLife(rng, profile) {
  const q = 1 - profile.survival ** (1 / SPAN);
  let dead = false;
  let age = 68;
  for (let year = 0; year < SPAN; year += 1) {
    if (rng() < q) {
      dead = true;
      age = 18 + year;
      break;
    }
  }
  const years = age - 18;
  return {
    dead,
    age,
    ratio: years * profile.savingsRate,
    spent: years * profile.spendRate,
  };
}

export function runPillar(point, lives = 100, seed = 1) {
  const profile = pillarProfile(point);
  const n = Math.max(1, lives | 0);
  const rng = mulberry((seed | 0) || 1);
  const rows = [];
  for (let i = 0; i < n; i += 1) {
    const life = oneLife(rng, profile);
    rows.push({ ...life, clear: lifeClears(profile.sector, life) });
  }
  return {
    lives: rows,
    reached: rows.filter((row) => row.clear).length,
    dead: rows.filter((row) => row.dead).length,
    profile,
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
  };
  const out = {};
  for (const [name, point] of Object.entries(corners)) {
    const profile = pillarProfile(point);
    let survival = 0;
    let wins = 0;
    let dead = 0;
    for (let s = 0; s < seeds; s += 1) {
      const run = runPillar(point, lives, 1000 + s * 17);
      survival += run.lives.filter((life) => !life.dead).length / lives;
      wins += run.reached / lives;
      dead += run.dead / lives;
    }
    out[name] = {
      survival: profile.survival,
      savings: profile.savingsRate,
      income: profile.income,
      meanSurvival: survival / seeds,
      meanWins: wins / seeds,
      meanDead: dead / seeds,
    };
  }
  return out;
}
