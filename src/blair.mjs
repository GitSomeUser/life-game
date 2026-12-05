import { ANCHORS, scoreAnswer } from "./anchors.mjs";

export const PROBLEMS = [
  {
    id: "insurance",
    deal: "good",
    kicker: "Insurance",
    title: "A small price for a far million",
    line: "What is 10% of $1,000,000 worth today, 30 years early, at 5%?",
    formula: "100,000  ÷  (1.05)³⁰",
    key: "insurance",
    anchor: ANCHORS.insurance,
  },
  {
    id: "savings",
    deal: "good",
    kicker: "Savings",
    title: "Ten thousand at the end of every year",
    line: "Thirty payments of $10,000. What do they become, and what are they worth today?",
    asks: [
      { key: "savingsFuture", label: "Later", formula: "10,000 × ((1.05)³⁰ − 1) ÷ 0.05", anchor: ANCHORS.savingsFuture },
      { key: "savingsPresent", label: "Today", formula: "10,000 × (1 − (1.05)⁻³⁰) ÷ 0.05", anchor: ANCHORS.savingsPresent },
    ],
  },
  {
    id: "annuity",
    deal: "bad",
    kicker: "Annuity",
    title: "A million for a short stream",
    line: "Pay $1,000,000. Receive $30,000 a year. Half are gone after year 5. None remain after year 10.",
    formula: "30,000 ÷ (1.05)^t  for five years, then half of that for five more",
    key: "annuity",
    anchor: ANCHORS.annuity,
    aside: "About $819,000 less than the premium.",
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
