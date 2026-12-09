// Sector goals for the class triangle. Each life is a Life$pan+ speed run.
import spec from "../spec/accumulation.json" with { type: "json" };
import {
  applyRoll, assignPay, buyCover, choosePath, createGame, drawSpin, finishCover, payForRoll, resolveChoice, setInvestRandom, track, triangleRates,
} from "./engine.mjs";
import { choiceOptions, choicePlan, wants } from "./policy.mjs";

export const MILD = { survival: 0.85, savings: 0.20, income: 94000 };

export const PILLARS = {
  health: { survival: 0.92, savings: 0.19, income: 75000 },
  frugality: { survival: 0.85, savings: 0.26, income: 74000 },
  prestige: { survival: 0.78, savings: 0.12, income: 114000 },
};

// Real yearly returns, a little under the research means minus about 3 points of
// inflation. Saving starts at 25, so the multiple comes from those years. A year
// cannot lose more than half.
export const CORNER_RETURNS = {
  health: { mean: 0.036, sd: 0.1 },
  prestige: { mean: 0.055, sd: 0.15 },
  frugality: { mean: 0.02, sd: 0.06 },
};
export const RETURN_FLOOR = -0.5;
export const PRESTIGE_MULTIPLE = 20;
export const HEALTH_MULTIPLE = 10;
export const FRUGALITY_MULTIPLE = 3;
export const LIFE_EXPECTANCY = { health: 95, frugality: 80, prestige: 75 };
export const SPEND_DISCOUNT = 0.04;
// The same share of spending counts for every group, so a pure prestige life,
// which spends the most, still leads an interior blend. Tuned so about 24 of 100 clear 20×.
export const PRESTIGE = {
  share: 0.515,
  payout: 2.7,
  betYears: 1.65,
};
// Real career raises, about what Fidelity's 10× rule assumes. The board's pay
// figures are a class-sized paycheck after PAY_LEVEL, so a spin lands near
// $35–50k and a life of 1.8% raises stays in today's dollars.
export const PAY_GROWTH = { rate: 0.02 };
export const PAY_LEVEL = 0.55;
// Saving starts at 25, after school. Earlier pay is spent.
export const SAVE_FROM = 25;

function scalePay(pay, age) {
  const k = Math.max(0, (age ?? 18) - 18);
  return (pay || 0) * PAY_LEVEL * (1 + PAY_GROWTH.rate) ** k;
}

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
  const savings = contributionRate(point);
  return {
    sector,
    extremity: t,
    survival: survivalTarget(point),
    savingsRate: savings,
    income: Math.round(mix(MILD.income, corner.income)),
    spendRate: 1 - savings,
  };
}

export function lifeClears(sector, life, basis) {
  const given = Number(basis);
  const pay = given > 0 ? given : (life.startPay || 0);
  if (sector === "health") {
    const alive = life.reached68 != null ? life.reached68 : !life.dead;
    if (!alive) return false;
    if (pay > 0) return (life.cashAt68 ?? 0) >= HEALTH_MULTIPLE * pay - 1e-6;
    const ratio = life.ratioAt68 != null ? life.ratioAt68 : life.ratio;
    return (ratio || 0) >= HEALTH_MULTIPLE - 1e-9;
  }
  if (sector === "frugality") {
    if (pay > 0) return (life.cash || 0) >= FRUGALITY_MULTIPLE * pay - 1e-6;
    return (life.ratio || 0) >= FRUGALITY_MULTIPLE - 1e-9;
  }
  if (pay > 0) return (life.spendPV || 0) >= PRESTIGE_MULTIPLE * pay - 1e-6;
  return (life.spendMultiple || 0) >= PRESTIGE_MULTIPLE - 1e-9;
}

export function yearReturn(point, rng) {
  const { h, w, f } = dotWeights(point);
  const mean = CORNER_RETURNS.health.mean * h + CORNER_RETURNS.prestige.mean * w + CORNER_RETURNS.frugality.mean * f;
  const sd = CORNER_RETURNS.health.sd * h + CORNER_RETURNS.prestige.sd * w + CORNER_RETURNS.frugality.sd * f;
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(Math.PI * 2 * u2);
  return Math.max(RETURN_FLOOR, mean + sd * z);
}

export function compoundRate(rates) {
  if (!rates?.length) return 0;
  const growth = rates.reduce((product, rate) => product * (1 + rate), 1);
  return growth ** (1 / rates.length) - 1;
}

function lifeSeed(seed, index) {
  return (Math.imul((seed | 0) ^ 0x9e3779b9, index + 1) ^ 0x85ebca6b) >>> 0 || 1;
}

function dotWeights(point) {
  const h = Math.max(0, point?.h || 0);
  const w = Math.max(0, point?.w || 0);
  const f = Math.max(0, point?.f || 0);
  const sum = h + w + f || 1;
  return { h: h / sum, w: w / sum, f: f / sum };
}

export function expectancyTarget(point) {
  const { h, w, f } = dotWeights(point);
  return LIFE_EXPECTANCY.health * h + LIFE_EXPECTANCY.prestige * w + LIFE_EXPECTANCY.frugality * f;
}

function rawQ(point, age) {
  const start = spec.meta.ageStart;
  if (age < start || age >= 100) return age >= 100 ? 1 : 0;
  if (age < spec.meta.ageEnd) {
    const i = age - start;
    const share = annuityShare(point);
    const life = spec.mortality.life.q[i] || 0;
    const annuity = spec.mortality.annuity.q[i] || 0;
    return Math.min(0.999, Math.max(0, (1 - share) * life + share * annuity));
  }
  return Math.min(0.95, laterHazard(age) * retireScale(point));
}

function scaledQ(q, k) {
  if (!(q > 0)) return 0;
  return Math.min(0.999, 1 - (1 - Math.min(0.999, q)) ** k);
}

function meanAge(point, k) {
  let alive = 1;
  let mean = 0;
  for (let age = spec.meta.ageStart; age < 100; age += 1) {
    const q = scaledQ(rawQ(point, age), k);
    mean += age * alive * q;
    alive *= 1 - q;
  }
  return mean + 100 * alive;
}

const scaleCache = new Map();

export function mortalityScale(point) {
  const { h, w, f } = dotWeights(point);
  const key = `${h.toFixed(5)}:${w.toFixed(5)}:${f.toFixed(5)}`;
  const hit = scaleCache.get(key);
  if (hit != null) return hit;
  const target = expectancyTarget(point);
  let lo = 0.01;
  let hi = 20;
  for (let i = 0; i < 32; i += 1) {
    const mid = (lo + hi) / 2;
    if (meanAge(point, mid) > target) lo = mid;
    else hi = mid;
  }
  const k = (lo + hi) / 2;
  scaleCache.set(key, k);
  return k;
}

export function expectedAge(point) {
  return meanAge(point, mortalityScale(point));
}

export function survivalTarget(point) {
  const k = mortalityScale(point);
  let alive = 1;
  for (let age = spec.meta.ageStart; age < spec.meta.ageEnd; age += 1) {
    alive *= 1 - scaledQ(rawQ(point, age), k);
  }
  return alive;
}

function annuityShare(point) {
  const { h, f } = dotWeights(point);
  return h + 0.5 * f;
}

export function hazardTable(point) {
  const start = spec.meta.ageStart;
  const q = [];
  for (let age = start; age < spec.meta.ageEnd; age += 1) q.push(yearHazard(point, age));
  return { start, q };
}

export function yearHazard(point, age) {
  if (age >= 100) return 1;
  return scaledQ(rawQ(point, age), mortalityScale(point));
}

function agesEntered(state, roll) {
  const spaces = track(spec, state.path);
  let steps = roll;
  let i = state.index;
  const ages = [];
  while (steps > 0 && i < spaces.length - 1) {
    i += 1;
    ages.push(spaces[i].age);
    const space = spaces[i];
    if (space.kind === "stop" || i === spaces.length - 1) steps = 0;
    else steps -= 1;
  }
  return ages;
}

function tally(state) {
  let pay = 0;
  for (const entry of state.log || []) pay += entry.yearPay || 0;
  const salary = state.finalPay || state.salary || 0;
  const cash = state.cash || 0;
  const startPay = state.startPay || 0;
  const expenses = state.expenses || 0;
  const retired = Boolean(state.death?.retired);
  const workingDeath = Boolean(state.death) && !retired;
  const reached68 = !workingDeath;
  const age = workingDeath ? state.death.age : 68;
  const finalAge = state.death ? state.death.age : 68;
  const years = Math.max(0, age - 18);
  const saved = state.contributed || 0;
  const wages = state.wageSum != null ? state.wageSum : pay;
  const savingsRate = wages > 0 ? Math.min(1, Math.max(0, saved / wages)) : 0;
  const cashAt68 = state.cashAt68 != null ? state.cashAt68 : cash;
  const spendDollars = state.spendDollars != null ? state.spendDollars : Math.max(0, pay - saved);
  const spendPV = state.spendPV || 0;
  const income = years > 0 ? wages / years : 0;
  const retirementYears = reached68 ? Math.max(0, finalAge - 68) : 0;
  return {
    dead: workingDeath,
    reached68,
    age,
    finalAge,
    retirementYears,
    salary,
    startPay,
    cash,
    cashAt68,
    expenses,
    pay,
    years,
    contributed: saved,
    spendDollars,
    spendPV,
    spendMultiple: income > 0 ? spendPV / income : 0,
    ratio: salary > 0 ? cash / salary : 0,
    ratioAt68: salary > 0 ? cashAt68 / salary : 0,
    spent: salary > 0 ? expenses / salary : 0,
    savingsRate,
    spendRate: pay > 0 ? 1 - savingsRate : 0,
    income,
    compound: compoundRate(state.rates || []),
    curve: state.curve || [],
    rates: state.rates || [],
    studied: state.path === "study",
    healthCover: Boolean(state.healthCover),
    propertyCover: Boolean(state.propertyCover),
    bet: Boolean(state.careerBet) || (state.log || []).some((entry) => entry.t === "decision" && entry.choice === "market" && entry.value === "yes"),
    lend: (state.log || []).some((entry) => entry.t === "decision" && entry.choice === "venture" && entry.value === "yes"),
    own: Boolean(state.ownedHome) || (state.log || []).some((entry) => entry.t === "decision" && entry.choice === "home" && entry.value === "yes"),
    bills: state.bills || 0,
    careYears: state.careYears || 0,
  };
}

function advance(point, state, rng) {
  const drawn = drawSpin(state);
  const stepped = { ...state, spinState: drawn.state };
  const ages = agesEntered(state, drawn.roll);
  let cut = ages.length;
  let deathAge = null;
  for (let i = 0; i < ages.length; i += 1) {
    if (ages[i] >= spec.meta.ageEnd) break;
    if (rng() < yearHazard(point, ages[i])) {
      cut = i;
      deathAge = ages[i];
      break;
    }
  }
  if (deathAge == null) return applyRoll(spec, stepped, drawn.roll);
  const q = yearHazard(point, deathAge);
  if (cut === 0) return { ...stepped, phase: "ended", death: { age: deathAge, q } };
  const lived = applyRoll(spec, stepped, drawn.roll, cut);
  return { ...lived, phase: "ended", death: { age: deathAge, q } };
}

// Share of pay set aside from 25. Frugality saves the most, Prestige the least.
// The clear rates are held down by premiums, uninsured shocks, and retirement,
// not by reversing this order.
export const SAVE = { health: 0.125, prestige: 0.045, frugality: 0.22 };
// Annual cost of a policy, as a share of that year's pay, on top of the opening premium.
export const ANNUAL_PREMIUM = { health: 0.035, property: 0.022 };
// Uninsured health and property losses use the board amount, scaled so a high
// saver still feels the hit. A covered life pays none of it.
export const UNINSURED = 1.5;
// An uninsured life may take one loss. The age is spread from 30 to 65 and the
// size varies, so the hundred does not drop on the same year. Covered lives skip
// it, and a prestige-led life skips it so the bet is unchanged.
export const SHOCK_CHANCE = 0.54;
export const SHOCK_AGE = { min: 30, max: 65 };
export const SHOCK_YEARS = { min: 8, max: 22 };

function shockPlan(state) {
  const rng = mulberry(((state.housingState || 1) ^ 0x27d4eb2f) | 0);
  const span = SHOCK_AGE.max - SHOCK_AGE.min + 1;
  return {
    hit: rng() < SHOCK_CHANCE,
    age: SHOCK_AGE.min + Math.floor(rng() * span),
    years: SHOCK_YEARS.min + rng() * (SHOCK_YEARS.max - SHOCK_YEARS.min),
  };
}

function homeUnit(state) {
  const rng = mulberry(((state.housingState || 1) ^ 0x51a7c3) | 0);
  return rng();
}

// One heavy bet, around age 42. Prestige takes it most of the time. A win is spent.
function careerStake(point, rng, age, pay, cash) {
  const { w } = dotWeights(point);
  if (careerBetAge(age) == null || w <= 0 || PRESTIGE.betYears <= 0) return null;
  const takes = rng() < (0.35 * (1 - w) + 0.9 * w);
  if (!takes) return { win: false, stake: 0, skip: true };
  const odds = (1 + Math.floor(rng() * 8)) / 10;
  const win = rng() < odds;
  const stake = Math.max(pay, cash) * PRESTIGE.betYears * w;
  return { win, stake };
}

function careerBetAge(age) {
  return age >= 42 && age < 50 ? age : null;
}

function countedShare() {
  return PRESTIGE.share;
}

// A winning stake is spent, not added to accumulated savings. The payout is the
// multiple of that stake that counts as status spending. Losses still leave savings.
function spentMarketWin(entry, point) {
  const delta = entry.cashDelta || 0;
  const { w } = dotWeights(point);
  if (entry.fate !== "success" || !(delta > 0) || w <= 0) return { kept: delta, spent: 0 };
  // The board win's profit is spent. The heavy bet below is what we tune.
  return { kept: delta * (1 - w), spent: w * delta };
}

export function contributionRate(point) {
  const { h, w, f } = dotWeights(point);
  return SAVE.health * h + SAVE.prestige * w + SAVE.frugality * f;
}

const COVERED = new Map();
for (const name of ["study", "work"]) {
  for (const space of track(spec, name)) {
    if (space.cover) COVERED.set(space.id, space);
  }
}

function lifeScaleBill(entry) {
  const space = COVERED.get(entry.spaceId);
  if (!space) return 0;
  if (entry.t === "resolve") {
    if (Number.isFinite(space.lifeCash) && space.lifeCash < 0) return space.lifeCash;
    return entry.cashDelta < 0 ? entry.cashDelta : 0;
  }
  if (entry.t !== "decision") return 0;
  let bill = 0;
  const yes = space.choice?.yes;
  if (entry.value === "yes" && Number.isFinite(yes?.lifeCash) && yes.lifeCash < 0) bill += yes.lifeCash;
  const fail = space.choice?.fate?.lifeFailCash;
  if (entry.fate === "fail" && Number.isFinite(fail) && fail < 0) bill += fail;
  if (bill < 0) return bill;
  return entry.cashDelta < 0 ? entry.cashDelta : 0;
}

function uncoveredBill(entry, state) {
  const space = COVERED.get(entry.spaceId);
  if (!space) return 0;
  const held = space.cover === "health" ? state.healthCover : state.propertyCover;
  if (held) return 0;
  return lifeScaleBill(entry) * UNINSURED;
}

function careSpell(age, rng) {
  const cost = spec.meta.goals.lateCareAnnual || 0;
  if (!(cost > 0) || age < 65) return { years: 0, cost: 0 };
  const chance = Math.min(0.9, (age - 65) / 35);
  if (rng() >= chance) return { years: 0, cost: 0 };
  const cap = age >= 85 ? 3 : age >= 75 ? 2 : 1;
  const years = 1 + Math.floor(rng() * cap);
  return { years, cost: years * cost };
}

function laterHazard(age) {
  const table = spec.mortality.annuity.q;
  const q68 = table[68 - spec.meta.ageStart];
  const q58 = table[58 - spec.meta.ageStart];
  if (!(q68 > 0) || !(q58 > 0)) return 1;
  const decade = q68 / q58;
  return Math.min(0.999, q68 * decade ** ((age - 68) / 10));
}

function scaleEntryPay(entry, scale) {
  if (!entry || scale === 1) return entry;
  const next = { ...entry };
  if (next.yearPay) next.yearPay = Math.round(next.yearPay * scale);
  if (next.years) {
    next.years = next.years.map((year) => (
      year.pay ? { ...year, pay: Math.round(year.pay * scale) } : year
    ));
  }
  return next;
}

function adoptSpin(state, point, rng, logFrom) {
  if (state.careerSpun || !(state.salary > 0) || !state.path) return state;
  const roll = 1 + Math.floor(rng() * 10);
  const base = payForRoll(spec, state.path, roll);
  const tri = triangleRates(spec, point).income;
  const bend = spec.meta.goals.incomeBend ?? 1;
  const salary = Math.round(base * (1 + (tri - 1) * bend));
  const scale = state.salary > 0 ? salary / state.salary : 1;
  const log = state.log.map((entry, index) => (index >= logFrom ? scaleEntryPay(entry, scale) : entry));
  return {
    ...state,
    salary,
    salaryBase: salary,
    startingPay: salary,
    careerSpun: true,
    spinRoll: roll,
    log,
  };
}

function retireScale(point) {
  const { h, w, f } = dotWeights(point);
  return 0.65 * h + 1.35 * w + 1 * f;
}

// Each retirement year spends a slice of the pile. The slice is above that corner's
// typical return, so the average line falls. Prestige's slice is wider.
// Each retirement year spends a slice of the pile. Health draws down a long
// life to 95. Frugality spends the pile down by about 80. Prestige spends wide.
export const RETIRE_SPEND = { health: 0.20, frugality: 0.075, prestige: 0.16 };

function retirementDraw(point, cash) {
  const { h, w, f } = dotWeights(point);
  const slice = RETIRE_SPEND.health * h + RETIRE_SPEND.prestige * w + RETIRE_SPEND.frugality * f;
  return Math.max(0, cash) * slice;
}

function drawRetirement(point, state, rng) {
  const salary = state.finalPay || state.salary || 0;
  let cash = state.cash || 0;
  const curve = (state.curve || []).slice();
  const rates = (state.rates || []).slice();
  let spendPV = state.spendPV || 0;
  let spendDollars = state.spendDollars || 0;
  let age = 68;
  const finish = (q, care) => ({
    ...state,
    cash: Math.max(0, Math.round(cash - care.cost)),
    curve: curve.concat([{ age, cash: Math.max(0, Math.round(cash - care.cost)) }]),
    rates,
    spendPV,
    spendDollars,
    careYears: care.years,
    death: { age, q, retired: true },
  });
  while (age < 100) {
    const q = yearHazard(point, age);
    if (rng() < q) return finish(q, careSpell(age, rng));
    const rate = yearReturn(point, rng);
    const grown = cash * (1 + rate);
    const draw = Math.min(retirementDraw(point, grown), Math.max(0, grown));
    cash = grown - draw;
    // The 13× counts a life, not a pile being emptied in one year.
    // Work spending is already in the bank. Retirement counts up to one year of pay.
    const spend = Math.max(0, Math.min(draw, salary)) * countedShare(point);
    spendPV += spend / (1 + SPEND_DISCOUNT) ** (age - 18);
    spendDollars += spend;
    rates.push(rate);
    curve.push({ age, cash });
    age += 1;
  }
  return finish(1, careSpell(100, rng));
}

function bank(state, cashBefore, logFrom, rate, point, rng) {
  let contribution = 0;
  let kept = 0;
  const fresh = state.log.slice(logFrom);
  const spun = fresh.filter((entry) => entry.years?.length);
  const years = [];
  if (spun.length) {
    for (const entry of spun) years.push(...entry.years);
  } else {
    const opened = fresh.find((entry) => entry.t === "resolve" && entry.yearPay != null);
    if (opened) years.push({ age: opened.age, pay: opened.yearPay });
  }
  let cash = cashBefore;
  const curve = (state.curve || []).slice();
  const rates = (state.rates || []).slice();
  let spendPV = state.spendPV || 0;
  let spendDollars = state.spendDollars || 0;
  let finalPay = state.finalPay || 0;
  let wageSum = state.wageSum || 0;
  let startPay = state.startPay || 0;
  let careerBet = Boolean(state.careerBet);
  let betResolved = Boolean(state.betResolved);
  let shockTaken = Boolean(state.shockTaken);
  let shockPlanned = Boolean(state.shockPlanned);
  let shockHit = Boolean(state.shockHit);
  let shockAge = state.shockAge || 0;
  let shockYears = state.shockYears || 0;
  let homeDecided = Boolean(state.homeDecided);
  let ownedHome = Boolean(state.ownedHome);
  for (const year of years) {
    const drawn = yearReturn(point, rng);
    cash *= 1 + drawn;
    const pay = scalePay(year.pay || 0, year.age);
    if (pay > 0) {
      if (!startPay) startPay = pay;
      finalPay = pay;
      wageSum += pay;
    }
    const saving = (year.age ?? 18) >= SAVE_FROM;
    const save = saving ? pay * rate : 0;
    const spend = Math.max(0, pay - save) * countedShare(point);
    cash += save;
    if (pay > 0) {
      let premium = 0;
      if (state.healthCover) premium += pay * ANNUAL_PREMIUM.health;
      if (state.propertyCover) premium += pay * ANNUAL_PREMIUM.property;
      cash -= premium;
      if (cash < 0) cash = 0;
    }
    contribution += save;
    const k = Math.max(0, (year.age ?? 18) - 18);
    if (!betResolved) {
      const bet = careerStake(point, rng, year.age, pay, cash);
      if (bet) {
        betResolved = true;
        if (!bet.skip && bet.stake > 0) {
          careerBet = true;
          if (bet.win) {
            const spent = bet.stake * PRESTIGE.payout;
            spendPV += spent / (1 + SPEND_DISCOUNT) ** k;
            spendDollars += spent;
          } else cash = Math.max(0, cash - bet.stake);
        }
      }
    }
    const ageNow = year.age ?? 0;
    const prestigeLed = (point.w || 0) > (point.h || 0) && (point.w || 0) > (point.f || 0);
    const exposed = !state.healthCover && !prestigeLed;
    if (!shockPlanned && exposed && ageNow >= SHOCK_AGE.min) {
      const plan = shockPlan(state);
      shockPlanned = true;
      shockHit = plan.hit;
      shockAge = plan.age;
      shockYears = plan.years;
    }
    if (shockHit && !shockTaken && ageNow >= shockAge && pay > 0) {
      cash = Math.max(0, cash - pay * shockYears);
      shockTaken = true;
    }
    if (!homeDecided && ageNow >= 34) {
      homeDecided = true;
      const p = choicePlan(point).own;
      ownedHome = p >= 1 || (p > 0 && homeUnit(state) < p);
    }
    spendPV += spend / (1 + SPEND_DISCOUNT) ** k;
    spendDollars += spend;
    rates.push(drawn);
    if (year.age != null) curve.push({ age: year.age, cash });
  }
  let billed = 0;
  if (!state.premiumBanked && state.premium) {
    kept -= state.premium;
    billed -= state.premium;
  }
  for (const entry of fresh) {
    if (entry.t === "decision" && entry.choice === "market") {
      const win = spentMarketWin(entry, point);
      kept += win.kept;
      if (win.spent) {
        const k = Math.max(0, (entry.age ?? 42) - 18);
        spendPV += win.spent / (1 + SPEND_DISCOUNT) ** k;
        spendDollars += win.spent;
      }
    } else if (entry.t === "decision" && (entry.choice === "venture" || entry.choice === "cover")) {
      kept += entry.cashDelta || 0;
    }
    if (entry.t === "resolve" && entry.spaceId === "work-job") kept += entry.cashDelta || 0;
    const bill = uncoveredBill(entry, state);
    if (bill) {
      kept += bill;
      billed += bill;
    }
  }
  let notesBanked = Boolean(state.notesBanked);
  if (!notesBanked && state.notePayout?.length) {
    kept += state.notePayout.reduce((sum, note) => sum + (note.pay || 0), 0);
    notesBanked = true;
  }
  return {
    ...state,
    cash: Math.round(cash + kept),
    curve,
    rates,
    spendPV,
    spendDollars,
    finalPay,
    startPay,
    wageSum,
    careerBet,
    betResolved,
    shockTaken,
    shockPlanned,
    shockHit,
    shockAge,
    shockYears,
    homeDecided,
    ownedHome,
    contributed: (state.contributed || 0) + contribution,
    notesBanked,
    premiumBanked: true,
    bills: (state.bills || 0) + billed,
  };
}

export function runState(point, seed) {
  const plan = choicePlan(point);
  const rng = mulberry((seed | 0) || 1);
  setInvestRandom(() => rng());
  try {
    let state = createGame(spec, seed, point, "lifespan-plus");
    if (rng() < yearHazard(point, spec.meta.ageStart)) {
      return { ...state, phase: "ended", death: { age: spec.meta.ageStart } };
    }
    const rate = contributionRate(point);
    let premium = 0;
    if (rng() < plan.healthCover) {
      const before = state.cash;
      state = buyCover(spec, state, "health");
      premium += before - state.cash;
      state = { ...state, cash: before };
    }
    if (rng() < plan.propertyCover) {
      const before = state.cash;
      state = buyCover(spec, state, "property");
      state = { ...state, cash: before };
    }
    state = { ...state, premium };
    state = finishCover(state);
    const openedAt = state.log.length;
    const cashBeforePath = state.cash;
    state = choosePath(spec, state, rng() < plan.study ? "study" : "work");
    state = adoptSpin(state, point, rng, openedAt);
    state = bank(state, cashBeforePath, openedAt, rate, point, rng);
    let guard = 0;
    while (state.phase !== "ended" && guard++ < 120) {
      const logFrom = state.log.length;
      const cashBefore = state.cash;
      if (state.phase === "salary") state = assignPay(spec, state, 1 + Math.floor(rng() * 10));
      else if (state.phase === "choice") {
        const accept = wants(plan, rng, state.pendingChoiceId);
        state = resolveChoice(spec, state, accept, choiceOptions(plan, state));
      } else state = advance(point, state, rng);
      state = adoptSpin(state, point, rng, logFrom);
      state = bank(state, cashBefore, logFrom, rate, point, rng);
    }
    if (!state.death) {
      const cashAt68 = state.cash;
      state = drawRetirement(point, state, rng);
      state = { ...state, cashAt68 };
    } else {
      const care = careSpell(state.death.age, rng);
      state = {
        ...state,
        cash: Math.round((state.cash || 0) - care.cost),
        careYears: care.years,
        cashAt68: state.cash,
      };
    }
    return state;
  } finally {
    setInvestRandom(null);
  }
}

export function playLife(point, seed) {
  return tally(runState(point, seed));
}

function realizedOf(rows) {
  const n = rows.length || 1;
  const paid = rows.filter((row) => row.pay > 0);
  const base = paid.length ? paid : rows;
  const mean = (key) => base.reduce((sum, row) => sum + (row[key] || 0), 0) / base.length;
  return {
    survival: rows.filter((row) => !row.dead).length / n,
    savingsRate: mean("savingsRate"),
    spendRate: mean("spendRate"),
    income: Math.round(mean("income")),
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
