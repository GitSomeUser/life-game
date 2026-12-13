import { ANCHORS, scoreAnswer } from "./anchors.mjs";
import { withinPct } from "./v3.mjs";

export const PROBLEMS = [
  {
    id: "insurance",
    deal: "good",
    kicker: "Insurance",
    lines: [
      "90% chance you live 30 more years, 10% chance you don’t.",
      "If you don’t, the policy pays $1,000,000.",
      "At 5%, what is a fair price to pay today? Good deal or bad deal?",
    ],
    formula: "100,000  ÷  (1.05)³⁰",
    key: "insurance",
    anchor: ANCHORS.insurance,
  },
  {
    id: "savings",
    deal: "good",
    kicker: "Savings",
    lines: [
      "You set aside $10,000 at the end of every year for 30 years, at 5%.",
      "What do those accumulated savings become? What are they worth today?",
      "Good deal or bad deal?",
    ],
    asks: [
      { key: "savingsFuture", label: "Later", formula: "10,000 × ((1.05)³⁰ − 1) ÷ 0.05", anchor: ANCHORS.savingsFuture },
      { key: "savingsPresent", label: "Today", formula: "10,000 × (1 − (1.05)⁻³⁰) ÷ 0.05", anchor: ANCHORS.savingsPresent },
    ],
  },
  {
    id: "annuity",
    deal: "bad",
    kicker: "Annuity",
    lines: [
      "You pay $1,000,000 today. You receive $30,000 at the end of each year.",
      "Half are gone after year 5. No one remains after year 10.",
      "At 5%, what is that stream worth today? Good deal or bad deal?",
    ],
    formula: "30,000 ÷ (1.05)^t  for five years, then half of that for five more",
    key: "annuity",
    anchor: ANCHORS.annuity,
  },
];

export const ASKS = [
  { key: "insurance", label: "Insurance", anchor: ANCHORS.insurance },
  { key: "savingsFuture", label: "Later", anchor: ANCHORS.savingsFuture },
  { key: "savingsPresent", label: "Today", anchor: ANCHORS.savingsPresent },
  { key: "annuity", label: "Annuity", anchor: ANCHORS.annuity },
];

export const DEMO_TEAMS = [
  { insurance: 23138, insuranceYes: true, savingsFuture: 664388, savingsFutureYes: true, savingsPresent: 153725, savingsPresentYes: true, annuity: 180768, annuityYes: true },
  { insurance: 23000, insuranceYes: true, savingsFuture: 660000, savingsFutureYes: true, savingsPresent: 150000, savingsPresentYes: false, annuity: 180767, annuityYes: true },
  { insurance: 25000, insuranceYes: false, savingsFuture: 700000, savingsFutureYes: true, savingsPresent: 160000, savingsPresentYes: true, annuity: 175000, annuityYes: true },
  { insurance: 23138, insuranceYes: false, savingsFuture: 664000, savingsFutureYes: false, savingsPresent: 153000, savingsPresentYes: true, annuity: 180000, annuityYes: false },
  { insurance: 50000, insuranceYes: true, savingsFuture: 400000, savingsFutureYes: false, savingsPresent: 100000, savingsPresentYes: false, annuity: 100000, annuityYes: true },
  { insurance: 100000, insuranceYes: false, savingsFuture: 300000, savingsFutureYes: false, savingsPresent: 300000, savingsPresentYes: false, annuity: 900000, annuityYes: false },
];

export const REVEALS = {
  insurance: [
    { t: "Pay less than ", c: "ink" },
    { t: "$23,138", c: "gold" },
    { t: ": ", c: "ink" },
    { t: "good deal", c: "good" },
    { t: ". More: ", c: "ink" },
    { t: "bad deal", c: "bad" },
    { t: ".", c: "ink" },
  ],
  savings: [
    { t: "A lump sum today above ", c: "ink" },
    { t: "$153,725", c: "gold" },
    { t: " beats saving $10,000 a year.", c: "ink" },
  ],
};

export function money(n) {
  const v = Math.round(Number(n) || 0);
  const body = Math.abs(v).toLocaleString("en-US");
  return `${v < 0 ? "−" : ""}${body}`;
}

export function scoreTeam(team) {
  const parts = {};
  let total = 0;
  for (const ask of ASKS) {
    const part = scoreAnswer(team[ask.key], ask.anchor, !!team[`${ask.key}Yes`]);
    parts[ask.key] = part;
    total += part.total;
  }
  return { parts, total };
}

export function blairTotals(teams = DEMO_TEAMS) {
  return teams.map((team) => scoreTeam(team).total);
}

// Practice round, v2. Students never see these expressions.
const RATE = 0.05;
const growth = (years) => (1 + RATE) ** years;
const dollars = (n) => Math.round(n);

// Chances do not compound: 100% in years 1–4, 75% in 5–7, 50% in 8–10.
function annuityRows() {
  const rows = [];
  let running = 0;
  for (let year = 1; year <= 10; year += 1) {
    const chance = year <= 4 ? 1 : year <= 7 ? 0.75 : 0.5;
    const pay = 100000;
    const pv = pay * chance / growth(year);
    running += pv;
    rows.push({ year, pay, chance, pv, total: running });
  }
  const shown = rows.map((row) => dollars(row.pv));
  const drift = dollars(running) - shown.reduce((sum, n) => sum + n, 0);
  shown[shown.length - 1] += drift;
  let total = 0;
  const out = shown.map((pv, i) => {
    total += pv;
    return { ...rows[i], pv, total };
  });
  out.push({ year: 11, pay: 100000, chance: 0, pv: 0, total });
  return out;
}

// The 30% loss hits only the year-5 balance. Deposits in years 6–10 are untouched.
function savingsFutureValue() {
  const fv = (pay, years) => pay * ((growth(years) - 1) / RATE);
  const full = dollars(fv(10000, 10));
  const year5 = dollars(fv(10000, 5));
  const half = dollars(year5 / 2);
  const grown = dollars(half * growth(5));
  const chance = dollars(grown * 0.3);
  return { full, year5, half, grown, chance, likely: full - chance };
}

function savingsYearRows() {
  const rows = [];
  let running = 0;
  for (let year = 1; year <= 10; year += 1) {
    const growPow = 10 - year;
    const chance = year <= 5 ? 0.85 : 1;
    const grownRaw = 10000 * growth(growPow);
    const kept = grownRaw * chance;
    running += kept;
    rows.push({
      year,
      deposit: 10000,
      chance,
      growPow,
      uncut: dollars(grownRaw),
      grown: dollars(kept),
      total: dollars(running),
      touched: year <= 5,
    });
  }
  return rows;
}

// Years 1–5 are one balance. Year 5 splits: 30% lose half, 70% do not.
// The blend of those two year-10 balances is the $115,201 students already use.
export function savingsBranches() {
  const rate = 0.05;
  const pay = 10000;
  const next = (bal) => bal * (1 + rate) + pay;
  const shared = [];
  let balance = 0;
  for (let year = 1; year <= 5; year += 1) {
    balance = next(balance);
    shared.push({ year, balance });
  }
  let keep = balance;
  let lose = balance / 2;
  const full = [{ year: 5, balance: keep }];
  const cut = [{ year: 5, balance: lose }];
  for (let year = 6; year <= 10; year += 1) {
    keep = next(keep);
    lose = next(lose);
    full.push({ year, balance: keep });
    cut.push({ year, balance: lose });
  }
  return { shared, full, cut, blend: keep * 0.7 + lose * 0.3 };
}

// Path 1 grows every deposit at 5% to year 10. Path 2 halves deposits 1–5 at the
// end of year 5, then both keep growing. 70% of path 1 plus 30% of path 2 is $115,201.
export function savingsPaths() {
  const rate = 0.05;
  const pay = 10000;
  const grow = (years) => (1 + rate) ** years;
  const nothing = [];
  const lose = [];
  for (let year = 1; year <= 10; year += 1) {
    const atTen = pay * grow(10 - year);
    nothing.push({ year, atTen });
    if (year <= 5) lose.push({ year, atTen: pay * grow(5 - year) * 0.5 * grow(5) });
    else lose.push({ year, atTen });
  }
  const total = (rows) => rows.reduce((sum, row) => sum + row.atTen, 0);
  const full = total(nothing);
  const cut = total(lose);
  return { nothing, lose, full, cut, blend: full * 0.7 + cut * 0.3 };
}

export const INSURANCE_PAYOUT = 1000000;
export const ANNUITY_ROWS = annuityRows();
export const SAVINGS_STEPS = savingsFutureValue();
export const SAVINGS_ROWS = savingsYearRows();
export const INSURANCE_DISCOUNT = dollars(INSURANCE_PAYOUT / growth(30));

export const END_OF_YEAR = {
  payments: "Payments are made at the end of each year.",
  after: "Losses and deaths happen at the end of the year, after that year's payment.",
  year30: "Policy pays $1,000,000 at the end of year 30.",
  year5: "At the end of year 5 the deposit is made first, then the 30% chance of losing half hits, so deposits 1–5 are halved.",
  year5Question: "At the end of year 5, right after that year's deposit, there is a 30% chance of losing half.",
  survival: "Survival is checked at the end of the year, after that year's payment.",
  engine: "Savings go in, and interest and losses apply, at the end of each year.",
};

export const PRACTICE = {
  insurance: dollars((INSURANCE_PAYOUT * 0.1) / growth(30)),
  insuranceDiscount: INSURANCE_DISCOUNT,
  savingsFull: SAVINGS_STEPS.full,
  savingsFuture: SAVINGS_STEPS.likely,
  savingsPresent: 0,
  annuityDeal: "bad",
  annuityWorth: ANNUITY_ROWS[ANNUITY_ROWS.length - 1].total,
};

export const V2_PROBLEMS = [
  {
    id: "insurance",
    kicker: "Insurance — one payment",
    lines: [
      "90% chance you'll live 30 more years.",
      "10% chance you don't.",
      END_OF_YEAR.payments,
      END_OF_YEAR.year30,
      END_OF_YEAR.after,
      "Interest is 5%.",
      "What's a fair price to pay the insurance company?",
    ],
  },
  {
    id: "savings",
    kicker: "Savings — a deposit every year",
    lines: [
      "Set aside $10,000 at the end of each year, years 1–10.",
      END_OF_YEAR.year5Question,
      "Otherwise it keeps growing.",
      "Interest is 5%.",
      "What are the likely accumulated savings at the end of 10 years?",
    ],
  },
  {
    id: "annuity",
    kicker: "Annuity — a payment every year",
    lines: [
      "The insurance company pays you $100,000 at the end of every year you are alive.",
      END_OF_YEAR.survival,
      "Your chance of being alive: years 1–4, 100%.",
      "Years 5, 6 and 7, 75%. Years 8, 9 and 10, 50%. After year 10, 0%.",
      "Interest is 5%. The company's price today is $1,000,000.",
      "Good deal or bad deal? Bonus: what's the fair price?",
    ],
  },
];

export function cleanDeal(value) {
  const v = String(value ?? "").trim().toLowerCase();
  return v === "good" || v === "bad" ? v : "";
}

export function practiceScore(team = {}) {
  const insurance = withinPct(team.insurance, PRACTICE.insurance, 0.01) ? 1 : 0;
  const later = withinPct(team.savingsFuture, PRACTICE.savingsFuture, 0.01) ? 1 : 0;
  const deal = cleanDeal(team.annuity) === PRACTICE.annuityDeal ? 1 : 0;
  const bonus = withinPct(team.annuityPrice, PRACTICE.annuityWorth, 0.01) ? 1 : 0;
  const annuity = deal + bonus;
  return {
    insurance,
    later,
    today: 0,
    annuity,
    deal,
    bonus,
    round: insurance + later + annuity,
    total: insurance + later + annuity,
  };
}

export function roundPoints(deal, scored) {
  if (deal === "insurance") return scored.insurance;
  if (deal === "savings") return scored.later + scored.today;
  if (deal === "annuity") return scored.annuity;
  return scored.total;
}
