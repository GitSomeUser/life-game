import { lifeClears, pillarProfile } from "./pillar.mjs";

export const DEFAULT_MULTIPLE = 10;
export const GOAL_AGE = 68;

const COPY = {
  health: {
    short: "10× pay at 68",
    lines: ["10× pay", "at 68"],
    label: "10× pay at 68",
    card: "10× pay at 68",
  },
  frugality: {
    short: "3× pay at death",
    lines: ["3× pay", "at death"],
    label: "3× pay at death",
    card: "3× pay at death",
  },
  prestige: {
    short: "a $150,000-a-year life",
    lines: ["A $150,000-a-year", "life"],
    label: "A $150,000-a-year life",
    card: "A $150,000-a-year life",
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
    multiple: profile.sector === "health" ? 10 : profile.sector === "frugality" ? 3 : 3750000,
    short: copy.short,
    lines: copy.lines,
    label: copy.label,
    card: copy.card,
    clear: (life) => lifeClears(profile.sector, life),
  };
}
