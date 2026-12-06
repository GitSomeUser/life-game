import { ANCHORS, scoreAnswer } from "./anchors.mjs";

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
      "What does that pile become? What is it worth today?",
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

function savingsRows() {
  const rows = [];
  for (let year = 1; year <= 10; year += 1) {
    rows.push({
      year,
      kind: "deposit",
      deposit: 10000,
      atTen: dollars(10000 * growth(10 - year)),
      today: dollars(10000 / growth(year)),
    });
  }
  rows.push({
    year: 5,
    kind: "loss",
    deposit: 50000,
    chance: 0.5,
    atTen: -dollars(0.5 * 50000 * growth(5)),
    today: -dollars(0.5 * 50000 / growth(5)),
  });
  return rows;
}

function annuityWorth() {
  let total = 0;
  for (let year = 1; year <= 10; year += 1) {
    const alive = year <= 5 ? 1 : 0.5;
    total += (100000 * alive) / growth(year);
  }
  return dollars(total);
}

export const SAVINGS_ROWS = savingsRows();

function columnSum(key) {
  return SAVINGS_ROWS.reduce((sum, row) => sum + row[key], 0);
}

export const PRACTICE = {
  insurance: dollars(100000 / growth(30)),
  savingsFuture: columnSum("atTen"),
  savingsPresent: columnSum("today"),
  annuityDeal: "bad",
  annuityWorth: annuityWorth(),
};

export const V2_PROBLEMS = [
  {
    id: "insurance",
    kicker: "Insurance",
    lines: [
      "90% chance you live 30 more years, 10% chance you don’t.",
      "If you don’t, the policy pays $1,000,000 at the end of the 30 years.",
      "What is the fair price to pay today? Good deal or bad deal?",
    ],
  },
  {
    id: "savings",
    kicker: "Savings",
    lines: [
      "Set aside $10,000 at the end of every year for 10 years, at 5%.",
      "There is a 50% chance that in year 5 you lose $50,000.",
      "What does that pile become? What is it worth today?",
    ],
  },
  {
    id: "annuity",
    kicker: "Annuity",
    lines: [
      "The company offers a $1,000,000 annuity. You receive $100,000 at the end of each year.",
      "A 50% chance you survive year 5. A 50% chance you survive year 10. No one survives year 11.",
      "At 5%, is that stream a good deal or a bad deal?",
    ],
  },
];

export function cleanDeal(value) {
  const v = String(value ?? "").trim().toLowerCase();
  return v === "good" || v === "bad" ? v : "";
}

function exactDollar(guess, anchor) {
  const g = Number(guess);
  if (!Number.isFinite(g) || !Number.isFinite(anchor)) return false;
  return Math.abs(g - anchor) <= 1;
}

export function practiceScore(team = {}) {
  const insurance = exactDollar(team.insurance, PRACTICE.insurance) ? 1 : 0;
  const later = exactDollar(team.savingsFuture, PRACTICE.savingsFuture) ? 1 : 0;
  const today = exactDollar(team.savingsPresent, PRACTICE.savingsPresent) ? 1 : 0;
  const annuity = cleanDeal(team.annuity) === PRACTICE.annuityDeal ? 1 : 0;
  return {
    insurance,
    later,
    today,
    annuity,
    round: insurance + later + today + annuity,
    total: insurance + later + today + annuity,
  };
}

export function roundPoints(deal, scored) {
  if (deal === "insurance") return scored.insurance;
  if (deal === "savings") return scored.later + scored.today;
  if (deal === "annuity") return scored.annuity;
  return scored.total;
}
