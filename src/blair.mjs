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

function annuityRows() {
  const rows = [];
  let total = 0;
  for (let year = 1; year <= 10; year += 1) {
    const share = year <= 5 ? 1 : 0.5;
    const pay = 100000 * share;
    const pv = pay / growth(year);
    total += pv;
    rows.push({
      year,
      who: year <= 5 ? "everyone" : "half",
      pay,
      pv: dollars(pv),
      total: dollars(total),
    });
  }
  return rows;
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
    const grownRaw = 10000 * growth(10 - year);
    const kept = year <= 5 ? grownRaw * 0.85 : grownRaw;
    running += kept;
    rows.push({
      year,
      deposit: 10000,
      uncut: dollars(grownRaw),
      grown: dollars(kept),
      total: dollars(running),
      touched: year <= 5,
    });
  }
  return rows;
}

export const INSURANCE_PAYOUT = 1000000;
export const ANNUITY_ROWS = annuityRows();
export const SAVINGS_STEPS = savingsFutureValue();
export const SAVINGS_ROWS = savingsYearRows();
export const INSURANCE_DISCOUNT = dollars(INSURANCE_PAYOUT / growth(30));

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
      `Policy pays $${money(INSURANCE_PAYOUT)} at the end of 30 years.`,
      "Interest is 5%.",
      "What's a fair price to pay the insurance company?",
    ],
  },
  {
    id: "savings",
    kicker: "Savings — a deposit every year",
    lines: [
      "Set aside $10,000 at the end of every year for 10 years.",
      "A 30% chance that at the end of year 5 you lose half the accumulated savings.",
      "Otherwise it earns 5% throughout.",
      "What are the likely accumulated savings at the end of 10 years?",
    ],
  },
  {
    id: "annuity",
    kicker: "Annuity — a payment every year",
    lines: [
      "This is not one payment.",
      "The company pays $100,000 at the end of every year you are alive.",
      "Half are alive after year 5. Half after year 10. Nobody after year 11.",
      "Interest is 5%. The company asks $1,000,000 today.",
      "Is that a good deal or a bad deal, and what is the fair price?",
    ],
  },
];

export function cleanDeal(value) {
  const v = String(value ?? "").trim().toLowerCase();
  return v === "good" || v === "bad" ? v : "";
}

export function practiceScore(team = {}) {
  const insurance = withinPct(team.insurance, PRACTICE.insurance, 0.01) ? 1 : 0;
  const later = withinPct(team.savingsFuture, PRACTICE.savingsFuture, 0.03) ? 1 : 0;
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
