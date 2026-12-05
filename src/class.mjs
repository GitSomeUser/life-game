import { closeness } from "./anchors.mjs";
import { ASKS, scoreTeam } from "./blair.mjs";
import { runLives, spotReadout } from "./lives.mjs";

export const STORAGE_KEY = "lifespan-plus-class";

export const PROBLEM_KEYS = {
  insurance: ["insurance"],
  savings: ["savingsFuture", "savingsPresent"],
  annuity: ["annuity"],
};

export const KEY_LABELS = {
  insurance: "Insurance",
  savingsFuture: "Later",
  savingsPresent: "Today",
  annuity: "Annuity",
};

export function isDemo(search) {
  const q = new URLSearchParams(search.startsWith("?") || search === "" ? search : `?${search}`);
  return q.get("demo") === "1";
}

export function clampCount(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return 6;
  return Math.min(10, Math.max(6, v));
}

export function teamSeed(index) {
  return 9000 + index * 131;
}

export function blankAnswer() {
  const row = {};
  for (const ask of ASKS) {
    row[ask.key] = "";
    row[`${ask.key}Yes`] = false;
  }
  return row;
}

export function blankClass(count = 6) {
  const teams = clampCount(count);
  return {
    v: 1,
    teams,
    mode: "each",
    lives: 100,
    stage: 0,
    beat: 0,
    answers: Array.from({ length: teams }, blankAnswer),
    spots: Array.from({ length: teams }, () => null),
    guesses: Array.from({ length: teams }, () => null),
  };
}

export function stages(count) {
  const n = clampCount(count);
  const list = [
    { kind: "title" },
    { kind: "problem", deal: "insurance" },
    { kind: "problem", deal: "savings" },
    { kind: "problem", deal: "annuity" },
    { kind: "scoreboard" },
  ];
  for (let i = 0; i < n; i += 1) list.push({ kind: "place", team: i });
  for (let i = 0; i < n; i += 1) list.push({ kind: "lives", team: i });
  list.push({ kind: "podium" });
  return list;
}

export function stageAt(state) {
  const list = stages(state.teams);
  const index = Math.min(list.length - 1, Math.max(0, state.stage | 0));
  return { index, ...list[index], list };
}

export function indexOfLives(count, team) {
  return stages(count).findIndex((stage) => stage.kind === "lives" && stage.team === team);
}

export function go(state, dir) {
  const list = stages(state.teams);
  const stage = Math.min(list.length - 1, Math.max(0, (state.stage | 0) + dir));
  return { ...state, stage, beat: 0 };
}

export function resize(state, count) {
  const teams = clampCount(count);
  const fit = (arr, fill) => {
    const out = (arr || []).slice(0, teams);
    while (out.length < teams) out.push(fill());
    return out;
  };
  const next = {
    ...state,
    teams,
    answers: fit(state.answers, blankAnswer),
    spots: fit(state.spots, () => null),
    guesses: fit(state.guesses, () => null),
  };
  next.stage = Math.min(next.stage | 0, stages(teams).length - 1);
  return next;
}

export function numericAnswer(row) {
  const out = {};
  for (const ask of ASKS) {
    const n = Number(String(row?.[ask.key] ?? "").replace(/[$,\s]/g, ""));
    out[ask.key] = Number.isFinite(n) ? n : 0;
    out[`${ask.key}Yes`] = !!row?.[`${ask.key}Yes`];
  }
  return out;
}

export function blairScores(answers) {
  return answers.map((row) => scoreTeam(numericAnswer(row)).total);
}

export function runForTeam(spec, { point, lives = 100, guess = 0, index = 0, multiple = 10, blair = 0 }) {
  const seed = teamSeed(index);
  const run = runLives(spec, point, lives, seed, multiple);
  const guessN = Number(guess);
  const points = closeness(Number.isFinite(guessN) ? guessN : 0, run.reached);
  return {
    point,
    readout: spotReadout(spec, point),
    guess: Number.isFinite(guessN) ? guessN : 0,
    run,
    blair,
    points,
    total: blair + points,
    team: index + 1,
    seed,
  };
}

export function withGuess(row, guess, blair) {
  const guessN = Number(guess);
  const g = Number.isFinite(guessN) ? guessN : 0;
  const points = closeness(g, row.run.reached);
  return { ...row, guess: g, blair, points, total: blair + points };
}

export function serialize(state) {
  return JSON.stringify({
    v: 1,
    teams: state.teams,
    mode: state.mode === "split" ? "split" : "each",
    lives: state.lives,
    stage: state.stage | 0,
    beat: state.beat | 0,
    answers: state.answers,
    spots: state.spots,
    guesses: state.guesses,
  });
}

export function parseState(raw) {
  if (!raw || typeof raw !== "string") return null;
  try {
    const data = JSON.parse(raw);
    if (!data || data.v !== 1 || !Array.isArray(data.answers)) return null;
    return resize({
      ...blankClass(data.teams),
      mode: data.mode === "split" ? "split" : "each",
      lives: Math.max(1, Number(data.lives) || 100),
      stage: Number(data.stage) || 0,
      beat: Number(data.beat) || 0,
      answers: data.answers,
      spots: Array.isArray(data.spots) ? data.spots : [],
      guesses: Array.isArray(data.guesses) ? data.guesses : [],
    }, data.teams);
  } catch {
    return null;
  }
}

export function loadState(storage) {
  try {
    return parseState(storage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveState(storage, state) {
  storage.setItem(STORAGE_KEY, serialize(state));
}

export function clearState(storage) {
  storage.removeItem(STORAGE_KEY);
}
