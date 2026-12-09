import { lifeClears, pillarProfile } from "./pillar.mjs";

export const DEFAULT_MULTIPLE = 10;
export const GOAL_AGE = 68;

export const GOAL_OPENING = [
  "Practice is done. Each group gets 100 lives with a specific goal. First, your calculation. Then your fate is in your hands.",
  "Calculate carefully.",
  "The closest amount wins.",
];

export const CORNER_METRIC = [
  "68 savings",
  "accumulated savings at death",
  "present value of lifetime spending",
];

export const GOAL_FLASH = [
  ["Health", "How many retired at 68", "with savings greater than 10× starting income."],
  ["Frugality", "How many saved enough", "with accumulated savings at death greater than 3× starting income."],
  ["Prestige", "How many achieved recognition", "with a present value of lifetime spending greater than 20× starting income."],
];

const COPY = {
  health: {
    short: "10× starting salary at 68",
    lines: ["10× starting", "salary at 68"],
    label: "10× starting salary at 68",
    card: "Reached 68 with savings ≥ 10× starting salary",
  },
  frugality: {
    short: "3× starting income at death",
    lines: ["3× starting", "income at death"],
    label: "3× starting income at death",
    card: "Savings at death ≥ 3× starting income",
  },
  prestige: {
    short: "20× starting salary spent",
    lines: ["20× starting", "salary spent"],
    label: "20× starting salary",
    card: "Spending present value ≥ 20× starting salary",
  },
};

// The goal follows the nearest corner. Closer to that corner, the life is more extreme.
export function successRule(point) {
  const profile = pillarProfile(point || { h: 1, w: 0, f: 0 });
  const copy = COPY[profile.sector];
  return {
    age: GOAL_AGE,
    pillar: profile.sector,
    profile,
    multiple: profile.sector === "health" ? 10 : profile.sector === "frugality" ? 3 : 20,
    short: copy.short,
    lines: copy.lines,
    label: copy.label,
    card: copy.card,
    clear: (life) => lifeClears(profile.sector, life),
  };
}
