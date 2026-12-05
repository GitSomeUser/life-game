import { lifeClears, pillarProfile } from "./pillar.mjs";

export const DEFAULT_MULTIPLE = 10;
export const GOAL_AGE = 68;

const COPY = {
  health: {
    short: "10×",
    lines: ["Alive at 68,", "with at least 10× pay"],
    label: "Alive at 68, with at least 10× pay",
    card: "10× pay, alive at 68",
  },
  frugality: {
    short: "3×",
    lines: ["At the end,", "at least 3× pay saved"],
    label: "At the end, at least 3× pay saved",
    card: "3× pay saved at the end",
  },
  prestige: {
    short: "20× spent",
    lines: ["Spent at least 20× pay", "while alive"],
    label: "Spent at least 20× pay while alive",
    card: "20× pay spent while alive",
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
