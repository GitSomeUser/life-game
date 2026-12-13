import { cleanDeal, practiceScore } from "./blair.mjs";
import { dollarMultiple, calcSheet } from "./calc.mjs";
import { meanMultiple } from "./ending.mjs";
import { pillarProfile, runPillar } from "./pillar.mjs";
import { successRule } from "./success.mjs";
import { strongestCorner } from "./v3.mjs";

// A separate key, so a class saved by the earlier build in this browser is left alone.
export const STORAGE_KEY = "lifespan-plus-class-2";
export const LIBRARY_KEY = "lifespan-plus-games";
export const ORDERS = ["triangle", "blair"];
export const NAME_MAX = 12;
export const GAME_NAME_MAX = 48;
export const DEFAULT_MINUTES = 8;

export function newGameId() {
  return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function cleanGameName(raw) {
  return String(raw ?? "").replace(/[\u0000-\u001f]/g, "").replace(/\s+/g, " ").trim().slice(0, GAME_NAME_MAX);
}

export const PROBLEM_KEYS = {
  insurance: ["insurance"],
  savings: ["savingsFuture"],
  annuity: ["annuity", "annuityPrice"],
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
  return Math.min(10, Math.max(1, v));
}

export function cleanOrder(order) {
  return order === "blair" ? "blair" : "triangle";
}

export function cleanName(raw) {
  return String(raw ?? "")
    .replace(/[^\p{L}\p{N}'’-]/gu, "")
    .slice(0, NAME_MAX);
}

export function teamLabel(state, i) {
  const name = cleanName(state?.names?.[i]);
  return name || `Group ${i + 1}`;
}

export function teamSeed(index) {
  return 9000 + index * 131;
}

// Competition places: 10, 10, 8 become 1, 1, 3. Order inside a tie is team number.
function closenessOf(row) {
  return Number.isFinite(row?.closeness) ? row.closeness : Infinity;
}

export function podiumPlaces(rows) {
  const ranked = rows.map((row, i) => ({ ...row, order: i }))
    .sort((a, b) => (b.total - a.total) || (closenessOf(a) - closenessOf(b)) || ((a.team || 0) - (b.team || 0)) || (a.order - b.order));
  ranked.forEach((row, i) => {
    const prev = ranked[i - 1];
    const tied = prev && row.total === prev.total && closenessOf(row) === closenessOf(prev);
    row.place = tied ? prev.place : i + 1;
  });
  return ranked;
}

export function blankAnswer() {
  return {
    insurance: "",
    insuranceDeal: "",
    savingsFuture: "",
    savingsPresent: "",
    annuity: "",
    annuityPrice: "",
  };
}

export function blankTimer(minutes = DEFAULT_MINUTES) {
  const m = Math.max(0.5, Math.min(90, Number(minutes) || DEFAULT_MINUTES));
  return { minutes: m, running: false, endsAt: null, left: m * 60000 };
}

export function blankClass(count = 6, order = "triangle") {
  const teams = clampCount(count);
  return {
    v: 3,
    id: newGameId(),
    name: "",
    savedAt: null,
    teams,
    order: cleanOrder(order),
    mode: "each",
    lives: 100,
    round: 1,
    stage: 0,
    beat: 0,
    names: Array.from({ length: teams }, () => ""),
    answers: Array.from({ length: teams }, blankAnswer),
    spots: Array.from({ length: teams }, () => null),
    guesses: Array.from({ length: teams }, () => null),
    worked: Array.from({ length: teams }, () => null),
    used: Array.from({ length: teams }, () => []),
    awards: Array.from({ length: teams }, () => 0),
    chapters: Array.from({ length: teams }, () => 0),
    timer: blankTimer(),
  };
}

// Round 1 is names, a click anywhere in the triangle, then practice, then the game.
// A later round skips practice and opens on the triangle.
export function stages(count, _order = "triangle", round = 1) {
  const n = clampCount(count);
  const lives = Array.from({ length: n }, (_, i) => ({ kind: "lives", team: i }));
  const ready = { kind: "card", id: "answers" };
  const tail = [{ kind: "goal" }, { kind: "calc" }, ready, ...lives, { kind: "round" }, { kind: "podium" }];
  if ((round | 0) > 1) return [{ kind: "place" }, ...tail];
  return [
    { kind: "setup" },
    { kind: "place" },
    { kind: "card", id: "practice-1" },
    { kind: "problem", deal: "insurance" },
    { kind: "card", id: "practice-2" },
    { kind: "problem", deal: "savings" },
    { kind: "card", id: "practice-3" },
    { kind: "problem", deal: "annuity" },
    ...tail,
  ];
}

export function stageList(state) {
  return stages(state.teams, state.order, state.round || 1);
}

export function stageAt(state) {
  const list = stageList(state);
  const index = Math.min(list.length - 1, Math.max(0, state.stage | 0));
  return { index, ...list[index], list };
}

export function indexOfLives(count, team, order = "triangle", round = 1) {
  return stages(count, order, round).findIndex((stage) => stage.kind === "lives" && stage.team === team);
}

export function indexOfKind(count, kind, order = "triangle", round = 1) {
  return stages(count, order, round).findIndex((stage) => stage.kind === kind);
}

export function go(state, dir) {
  const list = stageList(state);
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
    names: fit(state.names, () => ""),
    answers: fit(state.answers, blankAnswer),
    spots: fit(state.spots, () => null),
    guesses: fit(state.guesses, () => null),
    worked: fit(state.worked, () => null),
    used: fit(state.used, () => []),
    awards: fit(state.awards, () => 0),
    chapters: fit(state.chapters, () => 0),
  };
  const list = stages(teams, next.order, next.round || 1);
  next.stage = Math.min(next.stage | 0, list.length - 1);
  if (list[next.stage]?.kind === "place" && (next.beat | 0) >= teams) next.beat = Math.max(0, teams - 1);
  return next;
}

function readDollar(row, key) {
  const raw = String(row?.[key] ?? "").trim();
  if (!raw) return null;
  const n = Number(raw.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function numericAnswer(row) {
  return {
    insurance: readDollar(row, "insurance"),
    insuranceDeal: cleanDeal(row?.insuranceDeal),
    savingsFuture: readDollar(row, "savingsFuture"),
    savingsPresent: readDollar(row, "savingsPresent"),
    annuity: cleanDeal(row?.annuity),
    annuityPrice: readDollar(row, "annuityPrice"),
  };
}

export function blairScores(answers) {
  return answers.map((row) => practiceScore(numericAnswer(row)).total);
}

// Question, then the whole solution, then the scores. The grids are not stepped.
export function breakdownSteps(_deal) {
  return 2;
}

// Within 20% of the 100-life average is 1. Within 5 lives of the count is 5.
export function metricPoint(guess, actual) {
  const g = Number(guess);
  const a = Number(actual);
  if (!Number.isFinite(g) || !(a > 0)) return 0;
  return Math.abs(g - a) / a <= 0.2 + 1e-9 ? 1 : 0;
}

export function countBonus(guess, actual) {
  const g = Number(guess);
  const a = Number(actual);
  if (!Number.isFinite(g) || !Number.isFinite(a)) return 0;
  return Math.abs(g - a) <= 5 ? 5 : 0;
}

export function mainPoints(worked, metric, guess, reached) {
  return metricPoint(worked, metric) + countBonus(guess, reached);
}

// Start arms the countdown and leaves the stage where it is.
// On the podium, the last screen, Start opens the name screen again and keeps the names.
export function pressStart(state, now) {
  if (stageAt(state).kind === "podium") return resetProgress(state);
  if (state.timer?.running) return state;
  let timer = state.timer || blankTimer();
  if (timerLeft(timer, now) <= 0) timer = blankTimer(timer.minutes);
  return { ...state, timer: startTimer(timer, now) };
}

// Back, then Forward, puts the clock back to the full minutes and stops it.
export function rewindTimer(state) {
  return { ...state, timer: blankTimer(state.timer?.minutes) };
}

// Back to the name screen clears picks, answers, and rounds. Names stay.
export function resetProgress(state) {
  const next = blankClass(state.teams, state.order);
  next.id = state.id || next.id;
  next.name = cleanGameName(state.name);
  next.savedAt = state.savedAt || null;
  next.names = (state.names || []).slice(0, next.teams);
  next.timer = blankTimer(state.timer?.minutes);
  next.mode = state.mode === "split" ? "split" : "each";
  next.lives = state.lives || 100;
  return next;
}

// A placed group types dollars. Divide by the starting income on the inputs row.
// A score check with no place still compares the number as a multiple.
function scoredWorked(state, i) {
  const worked = state.worked?.[i];
  const spot = state.spots?.[i];
  if (!spot) return worked;
  const multiple = dollarMultiple(worked, calcSheet(spot).start);
  return multiple == null ? worked : multiple;
}

export function scoreTotals(state, reached, metrics) {
  const practice = blairScores(state.answers || []);
  return practice.map((p, i) => (
    p + (state.awards?.[i] || 0) + mainPoints(scoredWorked(state, i), metrics?.[i], state.guesses?.[i], reached?.[i])
  ));
}

// This round is the 1-point estimate plus the 5-point count bonus. The total matches the round summary.
export function comparisonScore(state, reached, i, metrics) {
  const metric = metricPoint(scoredWorked(state, i), metrics?.[i]);
  const bonus = countBonus(state.guesses?.[i], reached?.[i]);
  return { metric, bonus, current: metric + bonus, total: scoreTotals(state, reached, metrics)[i] || 0 };
}

export function anotherRound(state, reached, metrics) {
  const now = (state.spots || []).map((_, i) => mainPoints(scoredWorked(state, i), metrics?.[i], state.guesses?.[i], reached?.[i]));
  const awards = (state.spots || []).map((_, i) => (state.awards?.[i] || 0) + (now[i] || 0));
  const used = (state.spots || []).map((spot, i) => {
    const prev = Array.isArray(state.used?.[i]) ? state.used[i].slice() : [];
    const id = strongestCorner(spot);
    if (id && !prev.includes(id)) prev.push(id);
    return prev;
  });
  return {
    ...state,
    round: (state.round || 1) + 1,
    awards,
    used,
    spots: (state.spots || []).map(() => null),
    guesses: (state.guesses || []).map(() => null),
    worked: (state.worked || []).map(() => null),
    stage: 0,
    beat: 0,
    timer: blankTimer(state.timer?.minutes),
  };
}

export function runForTeam(_spec, { point, lives = 100, guess = 0, index = 0, blair = 0, name }) {
  const seed = teamSeed(index);
  const rule = successRule(point);
  const run = runPillar(point, lives, seed);
  const guessN = Number(guess);
  const g = Number.isFinite(guessN) ? guessN : 0;
  const metric = meanMultiple(rule.pillar, run.lives);
  const points = countBonus(g, run.reached);
  return {
    point,
    rule,
    readout: { ...pillarProfile(point), ...(run.realized || {}) },
    guess: g,
    metric,
    run,
    blair,
    points,
    total: blair + points,
    team: index + 1,
    name: name || `Group ${index + 1}`,
    seed,
  };
}

export function withGuess(row, guess, blair, worked) {
  const guessN = Number(guess);
  const g = Number.isFinite(guessN) ? guessN : null;
  const metric = row.metric ?? meanMultiple(row.rule?.pillar, row.run?.lives);
  const start = row?.point ? calcSheet(row.point).start : 0;
  const multiple = start > 0 ? dollarMultiple(worked, start) : null;
  const points = mainPoints(multiple == null ? worked : multiple, metric, g, row.run?.reached);
  return {
    ...row, guess: g, worked: worked ?? null, metric, blair, points,
    bonus: countBonus(g, row.run?.reached), total: blair + points,
  };
}

export function timerLeft(timer, now) {
  if (!timer) return 0;
  if (timer.running) return Math.max(0, (timer.endsAt ?? now) - now);
  return Math.max(0, timer.left ?? timer.minutes * 60000);
}

export function startTimer(timer, now) {
  const left = timerLeft(timer, now) || timer.minutes * 60000;
  return { ...timer, running: true, endsAt: now + left, left };
}

export function pauseTimer(timer, now) {
  return { ...timer, running: false, endsAt: null, left: timerLeft(timer, now) };
}

export function timerStarted(timer, left) {
  return !!timer && (timer.running || left < timer.minutes * 60000);
}

// The number of beeps owed when the clock moves from `before` to `after` milliseconds left.
export function timerCue(before, after) {
  let beeps = 0;
  for (const [mark, count] of [[60000, 1], [30000, 2], [10000, 3]]) {
    if (before > mark && after <= mark) beeps = count;
  }
  return beeps;
}

export function clockText(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function serialize(state) {
  return JSON.stringify({
    v: 3,
    id: state.id || newGameId(),
    name: cleanGameName(state.name),
    savedAt: state.savedAt || null,
    teams: state.teams,
    order: cleanOrder(state.order),
    mode: state.mode === "split" ? "split" : "each",
    lives: state.lives,
    round: state.round || 1,
    stage: state.stage | 0,
    beat: state.beat | 0,
    names: state.names,
    answers: state.answers,
    spots: state.spots,
    guesses: state.guesses,
    worked: state.worked,
    used: state.used,
    awards: state.awards,
    chapters: Array.from({ length: state.teams }, (_, i) => Math.max(0, Number(state.chapters?.[i]) || 0)),
    timer: state.timer,
  });
}

export function parseState(raw) {
  if (!raw || typeof raw !== "string") return null;
  try {
    const data = JSON.parse(raw);
    if (!data || (data.v !== 1 && data.v !== 2 && data.v !== 3) || !Array.isArray(data.answers)) return null;
    const timer = data.timer && Number(data.timer.minutes) > 0
      ? { ...blankTimer(data.timer.minutes), ...data.timer }
      : blankTimer();
    return resize({
      ...blankClass(data.teams, data.order),
      id: typeof data.id === "string" && data.id ? data.id : newGameId(),
      name: cleanGameName(data.name),
      savedAt: typeof data.savedAt === "string" ? data.savedAt : null,
      mode: data.mode === "split" ? "split" : "each",
      lives: Math.max(1, Number(data.lives) || 100),
      round: Number(data.round) || 1,
      stage: Number(data.stage) || 0,
      beat: Number(data.beat) || 0,
      names: Array.isArray(data.names) ? data.names.map(cleanName) : [],
      answers: data.answers,
      spots: Array.isArray(data.spots) ? data.spots : [],
      guesses: Array.isArray(data.guesses) ? data.guesses : [],
      worked: Array.isArray(data.worked) ? data.worked : [],
      used: Array.isArray(data.used) ? data.used : [],
      awards: Array.isArray(data.awards) ? data.awards.map((n) => Number(n) || 0) : [],
      chapters: Array.isArray(data.chapters) ? data.chapters.map((n) => Math.max(0, Number(n) || 0)) : [],
      timer,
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

function libraryRows(storage) {
  try {
    const data = JSON.parse(storage.getItem(LIBRARY_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function listGames(storage) {
  return libraryRows(storage)
    .map((row) => parseState(JSON.stringify(row)))
    .filter(Boolean)
    .sort((a, b) => String(b.savedAt || "").localeCompare(String(a.savedAt || "")));
}

// The active key always updates. The resume list keeps a named game, or one that has left the title.
export function rememberGame(storage, state) {
  const stamped = { ...state, savedAt: new Date().toISOString() };
  const raw = serialize(stamped);
  try { storage.setItem(STORAGE_KEY, raw); } catch { /* storage off */ }
  const named = cleanGameName(stamped.name);
  const progressed = (stamped.stage | 0) > 0 || (stamped.spots || []).some(Boolean);
  if (named || progressed) {
    const list = libraryRows(storage).filter((row) => row && row.id !== stamped.id);
    list.push(JSON.parse(raw));
    try { storage.setItem(LIBRARY_KEY, JSON.stringify(list)); } catch { /* storage off */ }
  }
  return parseState(raw);
}

export function resumeGame(storage, id) {
  const found = libraryRows(storage).find((row) => row && row.id === id);
  const state = found ? parseState(JSON.stringify(found)) : null;
  if (!state) return null;
  try { storage.setItem(STORAGE_KEY, serialize(state)); } catch { /* storage off */ }
  return state;
}

export function gameFile(state) {
  const data = JSON.parse(serialize(state));
  delete data.seed;
  delete data.seeds;
  return JSON.stringify(data);
}

export function readGameFile(raw) {
  return parseState(typeof raw === "string" ? raw : "");
}

// The host picks which group types next. A revealed count stays locked.
export function selectGroup(state, team) {
  const i = team | 0;
  if (i < 0 || i >= (state.teams | 0)) return state;
  const stage = indexOfLives(state.teams, i, state.order, state.round || 1);
  if (stage < 0) return state;
  return { ...state, stage, beat: 0 };
}

export function entryOpen(state, team, chapter) {
  if (state.guesses?.[team] != null) return "locked";
  const ch = chapter | 0;
  if (ch >= 4) return "locked";
  if (ch >= 3 && state.worked?.[team] != null) return "count";
  if (ch === 0) return "amount";
  return "locked";
}

export function writeEntry(state, team, phase, value) {
  const i = team | 0;
  if (i < 0 || i >= (state.teams | 0)) return state;
  if (state.guesses?.[i] != null) return state;
  if (phase === "count") {
    if (state.worked?.[i] == null) return state;
    const guesses = state.guesses.slice();
    guesses[i] = value;
    return { ...state, guesses };
  }
  if (phase !== "amount") return state;
  const worked = (state.worked || []).slice();
  worked[i] = value;
  return { ...state, worked };
}
