/**
 * Accumulation simulation. Reads spec/accumulation.json.
 * Spins, Gut Checks, the operation, and flavor cards use separate streams.
 * An investment rolls a fresh chance each landing. It is not on those streams.
 * The triangle sets income, the spending rate, and the death blend.
 * Weights are inverse distance to the vertices.
 * Life$pan+ pays 4% a year on positive savings and charges 4% when savings are negative.
 * Decumulation is not in this version.
 * Death is on the spin stream, so answers do not move the wedge.
 * Life and Life$pan ignore the triangle, the wedge, and borrowing.
 * Life collects salary on Payday. Life$pan and Life$pan+ settle every year entered,
 * and their former paydays are Gut Checks that change the pay rate.
 * The climb is ages 18-68 only. There is no downslope.
 */

const KINDS = new Set(["event", "payday", "stop", "choice"]);
const TONES = new Set(["good", "bad", "neutral"]);
const GAME_MODES = ["life", "lifespan", "lifespan-plus"];
const GUT_IDS = ["heyday", "steady", "mayday"];

export function isSpanPlus(state) {
  return state?.mode === "lifespan-plus";
}

export function isYearMode(state) {
  return state?.mode === "lifespan" || state?.mode === "lifespan-plus";
}

export function isEntirety(state) {
  return isSpanPlus(state);
}

function normalizeMode(mode) {
  if (mode === undefined) return "lifespan-plus";
  if (mode === null || mode === "") return null;
  if (mode === "entirety") return "lifespan-plus";
  if (!GAME_MODES.includes(mode)) throw new Error(`Unknown mode: ${mode}`);
  return mode;
}

export function track(spec, pathName) {
  const head = spec.paths[pathName];
  if (!head) throw new Error(`Unknown path: ${pathName}`);
  return head.spaces.concat(spec.paths.shared.spaces);
}

export function validate(spec) {
  const errors = [];
  const { ageStart, ageEnd } = spec.meta;
  if (ageStart !== 18 || ageEnd !== 68) errors.push("age range must be 18-68");
  if (spec.meta.yearsPerSpace !== 1) errors.push("stage 1 uses 1 year per space");
  for (const name of ["study", "work"]) {
    const spaces = track(spec, name);
    if (spaces.length !== ageEnd - ageStart + 1) {
      errors.push(`${name} has ${spaces.length} spaces, expected ${ageEnd - ageStart + 1}`);
    }
    spaces.forEach((space, i) => {
      const age = ageStart + i;
      if (space.age !== age) errors.push(`${name} index ${i} is age ${space.age}, expected ${age}`);
      if (!KINDS.has(space.kind)) errors.push(`${space.id} bad kind`);
      if (!TONES.has(space.tone)) errors.push(`${space.id} bad tone`);
      if (!space.id || !space.title || !space.detail || !space.adapts) {
        errors.push(`${space.id || i} missing text`);
      }
      if (space.kind === "choice" && !space.choice?.prompt) errors.push(`${space.id} choice missing prompt`);
      if (space.kind !== "choice" && space.choice && !(space.kind === "stop" && space.choice.housing)) {
        errors.push(`${space.id} choice on non-choice`);
      }
      if (space.flavor && (space.cash || space.salarySet != null || space.salaryDelta)) {
        errors.push(`${space.id} flavor year must not move cash or salary`);
      }
      if (space.flavor && (space.kind !== "event" || space.tone !== "neutral")) {
        errors.push(`${space.id} flavor year must be a neutral event`);
      }
      if (space.terminal && (space.age !== ageEnd || space.kind !== "stop")) {
        errors.push(`${space.id} terminal must be the age-68 stop`);
      }
    });
    const ids = new Set(spaces.map((s) => s.id));
    if (ids.size !== spaces.length) errors.push(`${name} duplicate ids`);
  }
  const cards = spec.flavorCards || [];
  if (!cards.length) errors.push("flavor pool is empty");
  const moods = {};
  const cardIds = new Set();
  for (const card of cards) {
    if (!card.id || !card.mood || !card.caption || !card.still) errors.push("flavor card missing fields");
    if (cardIds.has(card.id)) errors.push(`duplicate flavor card ${card.id}`);
    cardIds.add(card.id);
    moods[card.mood] = (moods[card.mood] || 0) + 1;
    if (card.animation != null) errors.push(`${card.id} animation is later`);
  }
  for (const mood of ["cute-funny", "funny-sad", "pg-scary", "happy", "exciting"]) {
    if ((moods[mood] || 0) < 3) errors.push(`${mood} needs several cards`);
  }
  for (const name of GAME_MODES) {
    if (!spec.meta.modes?.[name]) errors.push(`missing mode ${name}`);
  }
  const triangle = spec.meta.triangle;
  if (!triangle) errors.push("missing triangle");
  else {
    for (const key of ["incomePerAxis", "spendCenter", "spendPerAxis", "healthCostShare", "healthCostAbove", "healthCostBelow", "borrowingRate", "interestRate"]) {
      if (!Number.isFinite(triangle[key]) || triangle[key] < 0) errors.push(`triangle ${key} must be a number`);
    }
  }
  const mortality = spec.mortality;
  if (!mortality?.life?.q || !mortality?.annuity?.q) errors.push("missing mortality series");
  else {
    const span = ageEnd - ageStart + 1;
    for (const name of ["life", "annuity"]) {
      const series = mortality[name].q;
      if (series.length !== span) errors.push(`${name} q has ${series.length} rates, expected ${span}`);
      series.forEach((q, i) => {
        if (!Number.isFinite(q) || q <= 0 || q > 1) errors.push(`${name} q at ${ageStart + i} must be a death probability above 0`);
      });
    }
    if (mortality.life.q.length === mortality.annuity.q.length) {
      mortality.annuity.q.forEach((q, i) => {
        if (!(mortality.life.q[i] > q)) errors.push(`life q at ${ageStart + i} must be above the annuity table`);
      });
    }
    const male = mortality.annuity.male;
    const female = mortality.annuity.female;
    if (male?.length === span && female?.length === span) {
      mortality.annuity.q.forEach((q, i) => {
        if (Math.abs(q - (male[i] + female[i]) / 2) > 1e-9) {
          errors.push(`annuity q at ${ageStart + i} must be the 50/50 mean`);
        }
      });
    }
    if (mortality.perSquare != null && typeof mortality.perSquare !== "object") {
      errors.push("perSquare slot must be null until a later pass");
    }
  }
  const gut = spec.meta.gutCheck;
  if (!gut) errors.push("missing gutCheck");
  else {
    if (!(gut.floor > 0 && gut.floor <= 1)) errors.push("gutCheck floor must be a fraction above 0");
    const ids = (gut.results || []).map((row) => row.id);
    if (ids.join() !== GUT_IDS.join()) errors.push("gutCheck results must be heyday, steady, mayday");
    for (const row of gut.results || []) {
      if (!Number.isFinite(row.rate) || Math.abs(row.rate) >= 1) errors.push(`gutCheck ${row.id} rate must be a small fraction`);
      if (!row.label || !row.line) errors.push(`gutCheck ${row.id} missing text`);
    }
    const rows = [gut.odds?.lifespan, ...(gut.odds?.["lifespan-plus"] || [])];
    if (rows.length !== 4 || rows.some((row) => !row)) errors.push("gutCheck odds need Life$pan and three Life$pan+ rows");
    for (const row of rows.filter(Boolean)) {
      const sum = GUT_IDS.reduce((total, id) => total + (row[id] || 0), 0);
      if (Math.abs(sum - 1) > 1e-9) errors.push(`gutCheck odds sum to ${sum}, expected 1`);
    }
    const axes = (gut.odds?.["lifespan-plus"] || []).map((row) => row.workAxis);
    if (axes.join() !== "-1,0,1") errors.push("gutCheck Life$pan+ rows must sit at work axis -1, 0, 1");
  }
  if (errors.length) throw new Error(errors.join("\n"));
  return spec;
}

export function centerPoint() {
  return { h: 1 / 3, w: 1 / 3, f: 1 / 3 };
}

export function parsePoint(raw) {
  if (raw == null) return centerPoint();
  const h = Number(raw.h ?? raw.health);
  const w = Number(raw.w ?? raw.work);
  const f = Number(raw.f ?? raw.frugality);
  for (const n of [h, w, f]) {
    if (!Number.isFinite(n) || n < -1e-9 || n > 1 + 1e-9) throw new Error("Triangle weights are from 0 to 1");
  }
  const sum = h + w + f;
  if (Math.abs(sum - 1) > 1e-6) throw new Error("Triangle weights must add to 1");
  return { h: h / sum, w: w / sum, f: f / sum };
}

export function axis(weight) {
  if (weight >= 1 / 3) return (weight - 1 / 3) / (2 / 3);
  return (weight - 1 / 3) / (1 / 3);
}

const VERTEX_H = { x: 0, y: Math.sqrt(3) };
const VERTEX_W = { x: 1, y: 0 };
const VERTEX_F = { x: -1, y: 0 };
const VERTEX_EPS = 1e-8;

function positionXY(point) {
  return {
    x: point.h * VERTEX_H.x + point.w * VERTEX_W.x + point.f * VERTEX_F.x,
    y: point.h * VERTEX_H.y + point.w * VERTEX_W.y + point.f * VERTEX_F.y,
  };
}

export function attributeWeights(position) {
  const point = parsePoint(position);
  const xy = positionXY(point);
  const rows = [
    ["h", VERTEX_H],
    ["w", VERTEX_W],
    ["f", VERTEX_F],
  ].map(([key, vertex]) => ({
    key,
    d: Math.hypot(xy.x - vertex.x, xy.y - vertex.y),
  }));
  const landed = rows.find((row) => row.d <= VERTEX_EPS);
  if (landed) {
    return {
      h: landed.key === "h" ? 1 : 0,
      w: landed.key === "w" ? 1 : 0,
      f: landed.key === "f" ? 1 : 0,
    };
  }
  const inv = rows.map((row) => ({ key: row.key, w: 1 / row.d }));
  const sum = inv.reduce((total, row) => total + row.w, 0);
  const weights = { h: 0, w: 0, f: 0 };
  for (const row of inv) weights[row.key] = row.w / sum;
  return weights;
}

export function triangleRates(spec, point) {
  const position = parsePoint(point);
  const weights = attributeWeights(position);
  const table = spec.meta.triangle;
  const h = axis(weights.h);
  const w = axis(weights.w);
  const f = axis(weights.f);
  const income = 1 + table.incomePerAxis * w;
  const spend = table.spendCenter - table.spendPerAxis * f;
  const healthCost = h >= 0
    ? 1 - table.healthCostAbove * h
    : 1 + table.healthCostBelow * -h;
  return {
    h: weights.h,
    w: weights.w,
    f: weights.f,
    position,
    axis: { h, w, f },
    income,
    spend,
    healthCost,
  };
}

function ratesFor(spec, state) {
  const center = 1 / 3;
  const rates = isEntirety(state)
    ? triangleRates(spec, state.point)
    : {
      h: center,
      w: center,
      f: center,
      position: { h: center, w: center, f: center },
      axis: { h: 0, w: 0, f: 0 },
      income: 1,
      spend: spec.meta.triangle.spendCenter,
      healthCost: 1,
    };
  const adj = spec.meta.spendAdjust?.[state.mode];
  if (!Number.isFinite(adj) || adj === 0) return rates;
  const spend = Math.min(0.95, Math.max(0.05, rates.spend + adj));
  return { ...rates, spend };
}

export function budgetFactor(spec, rates) {
  const share = spec.meta.triangle.healthCostShare;
  return rates.spend * ((1 - share) + share * rates.healthCost);
}

export function borrowingCharge(cash, spec) {
  if (!(cash < 0)) return 0;
  return Math.round(-cash * spec.meta.triangle.borrowingRate);
}

export function savingsInterest(cash, spec) {
  if (!(cash > 0)) return 0;
  return Math.round(cash * spec.meta.triangle.interestRate);
}

export function annualExpenses(income, rates, spec) {
  return Math.round(income * budgetFactor(spec, rates));
}

export function monthlyExpenses(income, rates, spec) {
  return Math.round(annualExpenses(income, rates, spec) / 12);
}

export function livingGap(spec, income, rates) {
  const center = budgetFactor(spec, triangleRates(spec, centerPoint()));
  return Math.round(income * (center - budgetFactor(spec, rates)));
}

export function deathProbability(spec, age, axisH = 0) {
  const t = (axisH + 1) / 2;
  const i = age - spec.meta.ageStart;
  const qLife = spec.mortality.life.q[i];
  const qAnn = spec.mortality.annuity.q[i];
  if (!Number.isFinite(qLife) || !Number.isFinite(qAnn)) throw new Error(`No death probability at ${age}`);
  return Math.min(1, (1 - t) * qLife + t * qAnn);
}

export function lifeExpectancy(spec, age, axisH = 0) {
  let surv = 1;
  let years = 0;
  for (let a = age; a < spec.meta.ageEnd; a += 1) {
    surv *= 1 - deathProbability(spec, a, axisH);
    years += surv;
  }
  return years;
}

export function deathBand(spec, age) {
  const band = spec.mortality.bands.find((row) => age >= row.from && age <= row.to);
  if (!band) throw new Error(`No death band for ${age}`);
  return band;
}

export function outcomeFromUnit(unit, q) {
  if (unit < q) return { death: true, roll: 0 };
  const roll = 1 + Math.floor(((unit - q) / (1 - q)) * 10);
  return { death: false, roll };
}

export function portraitStats(spec, state) {
  const rates = ratesFor(spec, state);
  const age = currentSpace(spec, state)?.age ?? spec.meta.ageStart;
  const income = state.salary;
  const annual = annualExpenses(income, rates, spec);
  const monthly = Math.round(annual / 12);
  const base = rates.income ? income / rates.income : 0;
  const centerIncome = Math.round(base);
  const centerRates = ratesFor(spec, { ...state, point: centerPoint() });
  const centerBill = annualExpenses(centerIncome, centerRates, spec);
  const spending = annual;
  const borrowing = isSpanPlus(state) ? borrowingCharge(state.cash, spec) : 0;
  const interest = isSpanPlus(state) ? savingsInterest(state.cash, spec) : 0;
  const bill = spending + borrowing;
  const death = deathProbability(spec, age, rates.axis.h);
  const deathCenter = deathProbability(spec, age, 0);
  const qi = age - spec.meta.ageStart;
  return {
    savings: state.cash,
    income,
    monthly,
    annual: bill,
    spending,
    borrowing,
    interest,
    death,
    qLife: spec.mortality.life.q[qi],
    qAnn: spec.mortality.annuity.q[qi],
    years: lifeExpectancy(spec, age, rates.axis.h),
    incomeDelta: income - centerIncome,
    expenseDelta: bill - centerBill,
    deathDelta: death - deathCenter,
    rates,
  };
}

function scaleIncome(amount, income) {
  if (!amount) return 0;
  return Math.round(amount * income);
}

let investRandom = Math.random;

export function setInvestRandom(fn) {
  investRandom = typeof fn === "function" ? fn : Math.random;
}

export function drawInvestChance(random = investRandom) {
  return (1 + Math.floor(random() * 8)) / 10;
}

function workStakeOf(spec, mode) {
  const stake = spec?.meta?.workStake;
  if (Number.isFinite(stake)) return stake;
  if (stake && Number.isFinite(stake[mode])) return stake[mode];
  return 0;
}

export function choiceCost(spec, effect, mode) {
  return moneyEffect(effect, mode, spec);
}

export function choiceFail(spec, fate, mode) {
  if (!fate) return 0;
  if (mode === "life" && Number.isFinite(fate.lifeFailCash)) return fate.lifeFailCash;
  return cashMul(spec, mode, fate.failCash || 0, "neg");
}

export function choiceRaise(spec, effect, mode) {
  return salaryDeltaOf(effect, mode, spec);
}

export function payForRoll(spec, path, roll) {
  const band = spec?.meta?.lifePaySpin?.[path];
  if (!band) throw new Error("No pay band");
  if (!Number.isInteger(roll) || roll < 1 || roll > 10) throw new Error("Pay spin is 1 through 10");
  return band.floor + (roll - 1) * band.step;
}

export function openingFigures(spec, mode) {
  const studyOpen = spec.paths.study.spaces[0];
  const studyJob = spec.paths.study.spaces[3];
  const workJob = spec.paths.work.spaces[0];
  if (mode === "life") {
    const work = spec.meta.lifePaySpin.work;
    const study = spec.meta.lifePaySpin.study;
    return {
      tuition: Math.abs(moneyEffect(studyOpen, mode, spec)),
      studyPay: study.floor + 9 * study.step,
      workPay: work.floor + 9 * work.step,
      studyFloor: study.floor,
      workFloor: work.floor,
      workStart: 0,
    };
  }
  const stake = workStakeOf(spec, mode);
  return {
    tuition: Math.abs(moneyEffect(studyOpen, mode, spec)),
    studyPay: salarySetOf(studyJob, mode, spec) || 0,
    workPay: salarySetOf(workJob, mode, spec) || 0,
    workStart: spec.meta.startingCash + stake,
  };
}

function cashMul(spec, mode, amount, key) {
  if (!amount || mode === "life") return amount || 0;
  const row = spec?.meta?.cashScale?.[mode];
  const mul = key ? row?.[key] : (amount < 0 ? row?.neg : row?.pos);
  if (!Number.isFinite(mul) || mul === 1) return amount;
  return Math.round(amount * mul);
}

function moneyEffect(effect, mode, spec) {
  if (!effect) return 0;
  if (mode === "life" && Number.isFinite(effect.lifeCash)) return effect.lifeCash;
  if (mode !== "life" && Number.isFinite(effect.cardPay)) return cashMul(spec, mode, effect.cash || 0, "card");
  if (mode !== "life" && (effect.kind === "stop" || effect.id === "study-tuition")) return effect.cash || 0;
  return cashMul(spec, mode, effect.cash || 0);
}

function nextUnit(a) {
  let x = a | 0;
  x = (x + 0x6d2b79f5) | 0;
  let t = Math.imul(x ^ (x >>> 15), 1 | x);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { state: x >>> 0, unit: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function createGame(spec, seed, point, mode) {
  validate(spec);
  const s = seed >>> 0;
  const modeName = normalizeMode(mode);
  return {
    seed: s,
    spinState: s,
    fateState: (s ^ 0xa5a5a5a5) >>> 0,
    flavorState: (s ^ 0x0f1a70c5) >>> 0,
    mode: modeName,
    path: null,
    index: -1,
    cash: modeName === "life" ? 0 : spec.meta.startingCash,
    salary: 0,
    salaryBase: 0,
    startingPay: 0,
    reviewState: (s ^ 0xa5a5f00d) >>> 0,
    expenses: 0,
    cardBalance: 0,
    point: parsePoint(point),
    phase: "choose",
    pendingChoiceId: null,
    investOffer: null,
    lastChoice: null,
    death: null,
    housing: null,
    housingState: (s ^ 0x50f1a0e) >>> 0,
    loanState: (s ^ 0x10a05eed) >>> 0,
    notes: [],
    paydayHold: null,
    healthCover: false,
    propertyCover: false,
    coverSettled: false,
    log: [],
  };
}

function payMul(spec, mode) {
  const mul = spec?.meta?.payScale?.[mode];
  return Number.isFinite(mul) ? mul : 1;
}

function salarySetOf(effect, mode, spec) {
  if (!effect) return null;
  if (mode === "life" && Number.isFinite(effect.lifeSalarySet)) return null;
  if (mode === "lifespan" && Number.isFinite(effect.spanSalarySet)) return effect.spanSalarySet;
  if (mode === "lifespan-plus" && Number.isFinite(effect.plusSalarySet)) return effect.plusSalarySet;
  if (effect.salarySet == null) return null;
  return Math.round(effect.salarySet * payMul(spec, mode));
}

function salaryDeltaOf(effect, mode, spec) {
  if (!effect) return 0;
  if (mode === "life" && Number.isFinite(effect.lifeSalaryDelta)) return effect.lifeSalaryDelta;
  if (mode === "lifespan" && Number.isFinite(effect.spanSalaryDelta)) return effect.spanSalaryDelta;
  if (mode === "lifespan-plus" && Number.isFinite(effect.plusSalaryDelta)) return effect.plusSalaryDelta;
  return Math.round((effect.salaryDelta || 0) * payMul(spec, mode));
}

function applyEffects(cash, salary, effect, rates, salaryBase = 0, mode = null, spec = null) {
  if (!effect) return { cash, salary, salaryBase, cashDelta: 0, salaryDelta: 0, salarySet: null };
  const income = rates?.income ?? 1;
  let cashDelta = 0;
  let salaryDelta = 0;
  let salarySet = null;
  const set = salarySetOf(effect, mode, spec);
  if (set != null) {
    salary = scaleIncome(set, income);
    salaryBase = set;
    salarySet = set;
  }
  const rawDelta = salaryDeltaOf(effect, mode, spec);
  if (rawDelta) {
    const delta = scaleIncome(rawDelta, income);
    salary += delta;
    salaryDelta = delta;
    salaryBase += rawDelta;
  }
  const hit = moneyEffect(effect, mode, spec);
  if (hit) {
    cash += hit;
    cashDelta = hit;
  }
  return { cash, salary, salaryBase, cashDelta, salaryDelta, salarySet };
}

function settleYear(spec, cash, expenses, salary, rates, mode) {
  const idle = { cash, expenses: expenses || 0, pay: 0, bill: 0, gap: 0, borrow: 0, interest: 0 };
  if (mode !== "lifespan" && mode !== "lifespan-plus") return idle;
  const pay = salary || 0;
  const bill = annualExpenses(pay, rates, spec);
  let next = cash + pay - bill;
  let spent = (expenses || 0) + bill;
  let interest = 0;
  let borrow = 0;
  if (mode === "lifespan-plus") {
    interest = savingsInterest(next, spec);
    borrow = borrowingCharge(next, spec);
    next = next + interest - borrow;
    spent += borrow;
  }
  return { cash: next, expenses: spent, pay, bill, gap: 0, borrow, interest };
}

export function freshSeed(now, nonce, previous = 0) {
  const time = Number(now) >>> 0;
  const n = Number(nonce) >>> 0;
  let seed = (Math.imul(time ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul(n ^ 0x85ebca6b, 0xc2b2ae35)) >>> 0;
  if (!seed) seed = 1;
  const prev = Number(previous) >>> 0;
  if (seed === prev) seed = (seed + 1 + (n & 0xffff)) >>> 0 || 1;
  return seed;
}

function stepCards(spec, balance, space, mode) {
  const rate = mode === "life" && Number.isFinite(spec.meta.lifeCardRate) ? spec.meta.lifeCardRate : (spec.meta.cardRate || 0);
  const rawStart = mode === "life" && Number.isFinite(space.lifeCardStart) ? space.lifeCardStart : (space.cardStart || 0);
  const start = mode === "life" ? rawStart : cashMul(spec, mode, rawStart, "card");
  let next = balance || 0;
  if (space.card === "open") next += start;
  else if (next > 0) next = Math.round(next * (1 + rate));
  if (space.card === "stack" && next > 0) next += space.cardAdd || 0;
  if (space.card === "due") return { balance: 0, paid: next };
  return { balance: next, paid: 0 };
}

function charge(expenses, cashDelta) {
  if (cashDelta < 0) return (expenses || 0) - cashDelta;
  return expenses || 0;
}

function takeFlavor(spec, state) {
  const pool = spec.flavorCards;
  const drawn = nextUnit(state.flavorState);
  const card = pool[Math.floor(drawn.unit * pool.length)];
  return {
    flavorState: drawn.state,
    flavor: {
      id: card.id,
      mood: card.mood,
      caption: card.caption,
      still: card.still,
    },
  };
}

function covered(state, kind) {
  if (kind === "health") return Boolean(state.healthCover);
  if (kind === "property") return Boolean(state.propertyCover);
  return false;
}

function waiveHit(applied) {
  if (!(applied.cashDelta < 0)) return applied;
  return { ...applied, cash: applied.cash - applied.cashDelta, cashDelta: 0 };
}

function settleLanding(spec, state, space) {
  let flavorState = state.flavorState;
  let flavor = null;
  let housingState = state.housingState;
  if (space.flavor) {
    const drawn = takeFlavor(spec, state);
    flavorState = drawn.flavorState;
    flavor = drawn.flavor;
  }
  let applied = space.flavor
    ? { cash: state.cash, salary: state.salary, salaryBase: state.salaryBase || 0, cashDelta: 0, salaryDelta: 0, salarySet: null }
    : applyEffects(state.cash, state.salary, space, ratesFor(spec, state), state.salaryBase || 0, state.mode, spec);
  if ((state.mode === "life" || state.mode === "lifespan-plus") && covered(state, space.cover)) applied = waiveHit(applied);
  if (state.mode === "life" && space.id === "quiet-50") {
    if (state.housing === "rent") {
      const rent = space.lifeRent || 0;
      applied = { ...applied, cash: state.cash - rent, cashDelta: -rent, salary: state.salary, salaryBase: state.salaryBase || 0, salaryDelta: 0, salarySet: null };
    } else if (state.housing === "own") {
      const drawn = nextUnit(housingState || 1);
      housingState = drawn.state;
      if (drawn.unit >= 0.5) applied = waiveHit(applied);
    }
  }
  return { applied, flavorState, flavor, housingState };
}

export function coverPremium(spec, kind) {
  let peak = 0;
  for (const name of ["study", "work"]) {
    for (const space of track(spec, name)) {
      if (space.cover !== kind) continue;
      const bill = Math.abs(space.lifeCash || space.choice?.yes?.lifeCash || space.choice?.fate?.lifeFailCash || 0);
      if (bill > peak) peak = bill;
    }
  }
  return Math.round(peak / 3);
}

export function buyCover(spec, state, kind) {
  if (kind !== "health" && kind !== "property") throw new Error("Coverage is health or property");
  const key = kind === "health" ? "healthCover" : "propertyCover";
  if (state[key]) return state;
  const premium = coverPremium(spec, kind);
  return {
    ...state,
    [key]: true,
    cash: state.cash - premium,
    log: state.log.concat({
      n: state.log.length + 1,
      t: "decision",
      choice: "cover",
      value: kind,
      cash: state.cash - premium,
      salary: state.salary,
      cashDelta: -premium,
    }),
  };
}

export function finishCover(state) {
  return { ...state, coverSettled: true };
}

function settleNotes(state) {
  if (!state.notes?.length) return state;
  let cash = state.cash;
  let loanState = state.loanState;
  const paid = [];
  for (const note of state.notes) {
    const drawn = nextUnit(loanState || 1);
    loanState = drawn.state;
    let mult = 1;
    if (drawn.unit < 0.2) mult = 3;
    else if (drawn.unit < 0.4) mult = 0;
    const pay = note.amount * mult;
    cash += pay;
    paid.push({ ...note, mult, pay });
  }
  return { ...state, cash, loanState, notes: [], notePayout: paid };
}

function baseEntry(state, space, extra) {
  return {
    n: state.log.length + 1,
    path: state.path,
    age: space?.age ?? null,
    spaceId: space?.id ?? null,
    title: space?.title ?? null,
    cash: state.cash,
    salary: state.salary,
    ...extra,
  };
}

export function choosePath(spec, state, pathName) {
  if (state.phase !== "choose") throw new Error("Path is already chosen");
  if (!GAME_MODES.includes(state.mode)) throw new Error("Pick a mode first");
  if (pathName !== "study" && pathName !== "work") throw new Error("Path must be study or work");
  const space = track(spec, pathName)[0];
  let next = {
    ...state,
    path: pathName,
    index: 0,
    log: state.log.concat({
      n: state.log.length + 1,
      t: "decision",
      choice: "path",
      value: pathName,
      age: space.age,
      spaceId: space.id,
      title: space.title,
      cash: state.cash,
      salary: state.salary,
    }),
  };
  if (space.kind === "choice") {
    return { ...next, phase: "choice", pendingChoiceId: space.id };
  }
  if (state.mode === "life" && pathName === "work") {
    return { ...next, cash: 0, salary: 0, salaryBase: 0, startingPay: 0, phase: "salary" };
  }
  const settled = settleLanding(spec, next, space);
  const rates = ratesFor(spec, next);
  const salaryBase = settled.applied.salaryBase ?? next.salaryBase ?? 0;
  const startingPay = next.startingPay || settled.applied.salarySet || 0;
  let stake = 0;
  if (pathName === "work" && (next.mode === "lifespan" || next.mode === "lifespan-plus")) {
    stake = workStakeOf(spec, next.mode);
  }
  const lived = settleYear(
    spec,
    settled.applied.cash + stake,
    charge(next.expenses, settled.applied.cashDelta),
    settled.applied.salary,
    rates,
    next.mode,
  );
  next = {
    ...next,
    cash: lived.cash,
    salary: settled.applied.salary,
    salaryBase,
    startingPay,
    expenses: lived.expenses,
    flavorState: settled.flavorState,
    phase: space.terminal ? "ended" : "play",
  };
  return {
    ...next,
    log: next.log.concat(
      baseEntry(next, space, {
        t: "resolve",
        cashDelta: settled.applied.cashDelta + stake,
        salaryDelta: settled.applied.salaryDelta,
        livingGap: lived.gap,
        yearPay: lived.pay,
        yearBill: lived.bill,
        flavor: settled.flavor,
      }),
    ),
  };
}

function lerpOdds(a, b, t) {
  const row = {};
  for (const id of GUT_IDS) row[id] = a[id] + (b[id] - a[id]) * t;
  return row;
}

export function gutCheckOdds(spec, mode, point) {
  const odds = spec.meta.gutCheck.odds;
  if (mode === "lifespan") return { heyday: odds.lifespan.heyday, steady: odds.lifespan.steady, mayday: odds.lifespan.mayday };
  if (mode !== "lifespan-plus") throw new Error("Gut Check is for Life$pan and Life$pan+");
  const [low, mid, high] = odds["lifespan-plus"];
  const w = triangleRates(spec, point ?? centerPoint()).axis.w;
  return w >= 0 ? lerpOdds(mid, high, w) : lerpOdds(mid, low, -w);
}

export function gutCheckFromUnit(spec, unit, odds) {
  if (!Number.isFinite(unit) || unit < 0 || unit >= 1) throw new Error("Gut Check draw is out of range");
  const results = spec.meta.gutCheck.results;
  let cursor = 0;
  for (const result of results) {
    cursor += odds[result.id];
    if (unit < cursor) return result;
  }
  return results[results.length - 1];
}

export function weakGoal(spec, state) {
  if (!isSpanPlus(state)) return null;
  const weights = attributeWeights(state.point);
  const rows = [["health", weights.h], ["work", weights.w], ["frugality", weights.f]];
  const high = Math.max(...rows.map((row) => row[1]));
  const low = Math.min(...rows.map((row) => row[1]));
  if (high - low <= spec.meta.gutCheck.centerTolerance) return null;
  return rows.reduce((min, row) => (row[1] < min[1] ? row : min))[0];
}

export function applyGutCheck(spec, state, unit) {
  const odds = gutCheckOdds(spec, state.mode, state.point);
  const result = gutCheckFromUnit(spec, unit, odds);
  const before = state.salary || 0;
  const beforeBase = state.salaryBase || 0;
  let salary = Math.round(before * (1 + result.rate));
  let salaryBase = Math.round(beforeBase * (1 + result.rate));
  let held = false;
  const start = state.startingPay || 0;
  if (start && result.rate < 0) {
    const floorBase = Math.round(start * spec.meta.gutCheck.floor);
    const floorPay = Math.round(floorBase * ratesFor(spec, state).income);
    if (salary < floorPay || salaryBase < floorBase) {
      held = true;
      salary = Math.max(salary, Math.min(before, floorPay));
      salaryBase = Math.max(salaryBase, Math.min(beforeBase, floorBase));
    }
  }
  return { result, odds, salary, salaryBase, held, weak: weakGoal(spec, state) };
}

function advanceIndex(spaces, index, roll, cap = Infinity) {
  let steps = roll;
  let i = index;
  let entered = 0;
  while (steps > 0 && i < spaces.length - 1 && entered < cap) {
    i += 1;
    entered += 1;
    const space = spaces[i];
    if (space.kind === "stop" || i === spaces.length - 1) steps = 0;
    else steps -= 1;
  }
  return i;
}

export function drawSpin(state) {
  const drawn = nextUnit(state.spinState);
  return { state: drawn.state, unit: drawn.unit, roll: 1 + Math.floor(drawn.unit * 10) };
}

export function applyRoll(spec, state, roll, cap = Infinity) {
  if (state.phase !== "play") throw new Error("Cannot spin right now");
  if (!Number.isInteger(roll) || roll < 1 || roll > 10) throw new Error("Roll must be 1-10");
  const spaces = track(spec, state.path);
  const from = spaces[state.index];
  const natural = advanceIndex(spaces, state.index, roll);
  const i = advanceIndex(spaces, state.index, roll, cap);
  const truncated = i < natural;
  const moved = i - state.index;
  const discarded = roll - moved;
  let cash = state.cash;
  let salary = state.salary;
  let salaryBase = state.salaryBase || 0;
  let expenses = state.expenses || 0;
  let flavorState = state.flavorState;
  let flavor = null;
  let cashDelta = 0;
  let salaryDelta = 0;
  let living = 0;
  let reviewState = state.reviewState;
  let startingPay = state.startingPay || 0;
  const gutChecks = [];
  const years = [];
  const paydayAges = [];
  let paydayCash = 0;
  let yearPay = 0;
  let yearBill = 0;
  let cardBalance = state.cardBalance || 0;
  let cardPaid = 0;
  let housingState = state.housingState;
  let paydayHold = state.paydayHold || null;
  const view = () => ({
    ...state,
    cash,
    salary,
    salaryBase,
    startingPay,
    flavorState,
    housingState,
    paydayHold,
  });

  for (let n = 1; n <= moved; n += 1) {
    const space = spaces[state.index + n];
    const landing = n === moved && !truncated;
    if (space.kind === "payday") {
      paydayAges.push(space.age);
      if (!isYearMode(state)) {
        if (paydayHold) {
          const hold = paydayHold;
          paydayHold = null;
          if (hold.hit) {
            const doubled = hold.amount * 2;
            cash += doubled;
            paydayCash += doubled;
          }
        } else {
          cash += salary;
          paydayCash += salary;
        }
      }
    }
    const deferHousing = landing && state.mode === "life" && space.choice?.housing;
    if (landing && space.kind !== "choice" && space.kind !== "payday" && !deferHousing) {
      const settled = settleLanding(spec, view(), space);
      housingState = settled.housingState ?? housingState;
      cash = settled.applied.cash;
      salary = settled.applied.salary;
      salaryBase = settled.applied.salaryBase ?? salaryBase;
      if (!startingPay && settled.applied.salarySet) startingPay = settled.applied.salarySet;
      cashDelta = settled.applied.cashDelta;
      salaryDelta = settled.applied.salaryDelta;
      flavor = settled.flavor;
      flavorState = settled.flavorState;
      expenses = charge(expenses, cashDelta);
    }
    const cards = stepCards(spec, cardBalance, space, state.mode);
    cardBalance = cards.balance;
    if (cards.paid) {
      cash -= cards.paid;
      expenses += cards.paid;
      cardPaid += cards.paid;
    }
    const year = settleYear(spec, cash, expenses, salary, ratesFor(spec, view()), state.mode);
    cash = year.cash;
    expenses = year.expenses;
    living += year.gap;
    yearPay += year.pay;
    yearBill += year.bill;
    if (space.kind === "payday" && isYearMode(state)) {
      const drawn = nextUnit(reviewState);
      reviewState = drawn.state;
      const before = salary;
      const checked = applyGutCheck(spec, view(), drawn.unit);
      salary = checked.salary;
      salaryBase = checked.salaryBase;
      gutChecks.push({
        age: space.age,
        spaceId: space.id,
        id: checked.result.id,
        label: checked.result.label,
        landed: landing,
        odds: checked.odds,
        weak: checked.weak,
        salaryBefore: before,
        salaryAfter: salary,
        held: checked.held,
      });
    }
    if (isYearMode(state)) {
      years.push({ age: space.age, pay: year.pay, bill: year.bill, interest: year.interest, borrow: year.borrow, cash, salary });
    }
  }
  const landed = spaces[i];
  let next = {
    ...state,
    index: i,
    cash,
    salary,
    salaryBase,
    expenses,
    flavorState,
    reviewState,
    startingPay,
    cardBalance,
    lastChoice: null,
    investOffer: null,
    housingState,
    paydayHold,
  };
  const spinEntry = baseEntry(
    { ...next, log: state.log },
    landed,
    {
      t: "spin",
      roll,
      fromAge: from.age,
      toAge: landed.age,
      moved,
      discarded,
      paydayAges,
      paydayCash,
      yearPay,
      yearBill,
      years,
      cardPaid,
      cardBalance,
      gutChecks,
      livingGap: living,
      cash,
      salary,
    },
  );
  next.log = state.log.concat(spinEntry);

  if (!truncated && state.mode === "life" && landed.choice?.housing) {
    return { ...next, phase: "choice", pendingChoiceId: landed.id, investOffer: null };
  }
  if (!truncated && landed.kind === "choice") {
    const stake = landed.choice?.invest;
    const offer = Number.isFinite(stake)
      ? { spaceId: landed.id, stake, p: drawInvestChance() }
      : null;
    return { ...next, phase: "choice", pendingChoiceId: landed.id, investOffer: offer };
  }
  if (!truncated && landed.kind !== "payday") {
    next.log = next.log.concat(
      baseEntry(next, landed, {
        t: "resolve",
        cashDelta,
        salaryDelta,
        flavor,
      }),
    );
  }
  if (!truncated && (landed.terminal || landed.age === spec.meta.ageEnd)) {
    next = settleNotes(next);
    next = {
      ...next,
      phase: "ended",
      log: next.log.concat(
        baseEntry(next, landed, {
          t: "end",
          note: "Working life ends at 68.",
        }),
      ),
    };
  } else {
    next = { ...next, phase: "play", pendingChoiceId: null };
  }
  if (next.phase === "play" && state.mode === "life" && Number.isFinite(landed.lifeSalarySet) && !next.salary) {
    next = { ...next, phase: "salary" };
  }
  return next;
}

export function assignPay(spec, state, roll) {
  if (state.phase !== "salary") throw new Error("Pay is not waiting");
  const salary = payForRoll(spec, state.path, roll);
  const next = {
    ...state,
    salary,
    salaryBase: salary,
    startingPay: salary,
    phase: "play",
  };
  return {
    ...next,
    log: state.log.concat(baseEntry(next, currentSpace(spec, state), {
      t: "pay",
      roll,
      note: "Each Payday pays this.",
    })),
  };
}

export function spinPay(spec, state) {
  if (state.phase !== "salary") throw new Error("Pay is not waiting");
  const drawn = nextUnit(state.spinState);
  const roll = 1 + Math.floor(drawn.unit * 10);
  return assignPay(spec, { ...state, spinState: drawn.state }, roll);
}

function endDeath(spec, state, age, q) {
  const space = currentSpace(spec, state);
  const band = deathBand(spec, age);
  const custom = spec.mortality.perSquare?.[space.id];
  const animation = custom || band.animation;
  const death = { age, q, band: band.id, animation };
  const next = settleNotes({ ...state, phase: "ended", death });
  return {
    ...next,
    log: state.log.concat(baseEntry(next, space, {
      t: "death",
      q,
      band: band.id,
      animation,
      note: "The wedge.",
    })),
  };
}

export function spin(spec, state) {
  if (state.phase !== "play") throw new Error("Cannot spin right now");
  const drawn = nextUnit(state.spinState);
  const stepped = { ...state, spinState: drawn.state };
  if (!isEntirety(state)) {
    return applyRoll(spec, stepped, 1 + Math.floor(drawn.unit * 10));
  }
  const age = currentSpace(spec, state).age;
  const q = deathProbability(spec, age, triangleRates(spec, state.point).axis.h);
  const outcome = outcomeFromUnit(drawn.unit, q);
  if (outcome.death) return endDeath(spec, stepped, age, q);
  return applyRoll(spec, stepped, outcome.roll);
}

export function resolveChoice(spec, state, accept, options = null) {
  if (state.phase !== "choice") throw new Error("No choice is waiting");
  const space = track(spec, state.path)[state.index];
  if (space.id !== state.pendingChoiceId) throw new Error("Choice mismatch");
  let cash = state.cash;
  let salary = state.salary;
  let salaryBase = state.salaryBase || 0;
  let startingPay = state.startingPay || 0;
  let fateState = state.fateState;
  let fate = null;
  let cashDelta = 0;
  let salaryDelta = 0;
  let spent = 0;
  let cardBalance = state.cardBalance || 0;
  let housing = state.housing ?? null;
  let notes = state.notes ? state.notes.slice() : [];
  let paydayHold = state.paydayHold || null;
  const rates = ratesFor(spec, state);
  if (space.choice?.housing) {
    const pick = accept ? space.choice.yes : space.choice.no;
    if (pick?.housing) housing = pick.housing;
    if (pick) {
      const applied = applyEffects(cash, salary, pick, rates, salaryBase, state.mode, spec);
      cash = applied.cash;
      salary = applied.salary;
      salaryBase = applied.salaryBase;
      cashDelta += applied.cashDelta;
      salaryDelta += applied.salaryDelta;
      if (applied.cashDelta < 0) spent -= applied.cashDelta;
    }
  } else if (accept) {
    const applied = applyEffects(cash, salary, space.choice.yes, rates, salaryBase, state.mode, spec);
    cash = applied.cash;
    salary = applied.salary;
    salaryBase = applied.salaryBase;
    if (!startingPay && applied.salarySet) startingPay = applied.salarySet;
    cashDelta += applied.cashDelta;
    salaryDelta += applied.salaryDelta;
    if (applied.cashDelta < 0) spent -= applied.cashDelta;
    const yes = space.choice.yes || {};
    const rawCardPay = state.mode === "life" && Number.isFinite(yes.lifeCardPay) ? yes.lifeCardPay : yes.cardPay;
    const cardPay = state.mode === "life" ? rawCardPay : cashMul(spec, state.mode, rawCardPay || 0, "card");
    if (cardPay) cardBalance = Math.max(0, cardBalance - cardPay);
  }
  let chance = null;
  const offer = state.investOffer && state.investOffer.spaceId === space.id ? state.investOffer : null;
  if (space.choice?.loan && accept && !space.choice?.housing) {
    const from = options?.from;
    const amount = Math.round(Number(options?.amount));
    if (from === "savings" && Number.isInteger(amount) && amount >= 1 && amount <= Math.max(0, Math.floor(state.cash))) {
      cash -= amount;
      cashDelta -= amount;
      spent += amount;
      notes.push({ amount, from: "savings" });
    } else if (from === "payday" && state.salary > 0 && !paydayHold) {
      paydayHold = { amount: state.salary, hit: false, loan: true };
      notes.push({ amount: state.salary, from: "payday" });
    }
  }
  if (offer) {
    chance = offer.p;
    if (accept) {
      const from = options?.from === "payday" ? "payday" : "savings";
      if (from === "payday" && state.salary > 0 && !paydayHold) {
        const success = investRandom() < offer.p;
        paydayHold = { amount: state.salary, hit: success };
        fate = success ? "success" : "fail";
      } else if (from === "savings") {
        const stake = Number.isInteger(options?.amount) ? options.amount : offer.stake;
        if (stake > 0) {
          cash -= stake;
          cashDelta -= stake;
          spent += stake;
          const success = investRandom() < offer.p;
          fate = success ? "success" : "fail";
          if (success) {
            const doubled = stake * 2;
            cash += doubled;
            cashDelta += doubled;
          }
        }
      }
    }
  }
  const fateOn = space.choice.fate?.when || "yes";
  const runFate = !offer && space.choice.fate && (fateOn === "always" || (fateOn === "yes" && accept) || (fateOn === "no" && !accept));
  if (runFate) {
    const drawn = nextUnit(fateState);
    fateState = drawn.state;
    const success = drawn.unit < space.choice.fate.p;
    fate = success ? "success" : "fail";
    const rawFail = state.mode === "life" && Number.isFinite(space.choice.fate.lifeFailCash)
      ? space.choice.fate.lifeFailCash
      : space.choice.fate.failCash;
    const failCash = state.mode === "life" ? rawFail : cashMul(spec, state.mode, rawFail || 0, "neg");
    const bonus = success ? space.choice.fate.successCash : failCash;
    cash += bonus || 0;
    cashDelta += bonus || 0;
    if ((bonus || 0) < 0) spent -= bonus || 0;
  }
  let next = {
    ...state,
    cash,
    salary,
    salaryBase,
    startingPay,
    cardBalance,
    expenses: (state.expenses || 0) + spent,
    fateState,
    housing,
    notes,
    paydayHold,
    phase: space.terminal ? "ended" : "play",
    pendingChoiceId: null,
    investOffer: null,
    lastChoice: { spaceId: space.id, accept, chance },
  };
  if (next.phase === "ended") next = settleNotes(next);
  next = {
    ...next,
    log: state.log.concat(
      baseEntry(next, space, {
        t: "decision",
        choice: space.id,
        value: accept ? "yes" : "no",
        fate,
        chance,
        cashDelta,
        salaryDelta,
      }),
    ),
  };
  if (space.terminal) {
    next = {
      ...next,
      phase: "ended",
      log: next.log.concat(baseEntry(next, space, { t: "end", note: "Working life ends at 68." })),
    };
  }
  return next;
}

export function currentSpace(spec, state) {
  if (!state.path || state.index < 0) return null;
  return track(spec, state.path)[state.index];
}

export function toneCounts(spaces) {
  const counts = { good: 0, bad: 0, neutral: 0 };
  for (const space of spaces) counts[space.tone] += 1;
  return counts;
}
