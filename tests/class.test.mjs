import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { DEMO_TEAMS, PRACTICE } from "../src/blair.mjs";
import {
  STORAGE_KEY,
  blankClass, blairScores, clampCount, cleanName, clearState, clockText, comparisonScore, entryOpen, gameFile, go, indexOfKind, indexOfLives, isDemo,
  listGames, loadState, parseState, pauseTimer, podiumPlaces, readGameFile, rememberGame, resize, resumeGame, runForTeam, saveState, selectGroup, stageAt, stages, startTimer,
  teamLabel, teamSeed, timerCue, timerLeft, timerStarted, withGuess, writeEntry,
} from "../src/class.mjs";
import { DEMO_SPOTS } from "../src/span.mjs";
import { calcSheet } from "../src/calc.mjs";
import { livesAtLeast, meanCashByAge, successMarkers } from "../src/ending.mjs";
import { runPillar } from "../src/pillar.mjs";
import { CORNER_METRIC, GOAL_FLASH, GOAL_OPENING, successRule } from "../src/success.mjs";

const spec = JSON.parse(readFileSync(new URL("../spec/accumulation.json", import.meta.url), "utf8"));

test("class mode is the default and starts with empty answers", () => {
  assert.equal(isDemo(""), false);
  assert.equal(isDemo("?view=lives&team=2"), false);
  assert.equal(isDemo("?demo=1"), true);
  assert.equal(isDemo("demo=1&view=blair"), true);
  const fresh = blankClass();
  assert.equal(fresh.teams, 6);
  assert.equal(fresh.order, "triangle");
  assert.equal(fresh.answers[0].insurance, "");
  assert.equal(fresh.answers[0].insuranceDeal, "");
  assert.equal(fresh.answers[0].annuity, "");
  assert.equal(fresh.spots[0], null);
  assert.equal(fresh.guesses[0], null);
  assert.equal(fresh.names[0], "");
  assert.notEqual(fresh.answers[0].insurance, DEMO_TEAMS[0].insurance);
  assert.equal(stageAt(fresh).kind, "setup");
  assert.equal(go(fresh, -1).stage, 0);
  assert.equal(go(fresh, 1).stage, 1);
  assert.equal(go({ ...fresh, stage: 99 }, 1).stage, stages(6).length - 1);
});

test("team count runs from 1 to 10", () => {
  assert.equal(clampCount(0), 1);
  assert.equal(clampCount(1), 1);
  assert.equal(clampCount(10), 10);
  assert.equal(clampCount(14), 10);
  assert.equal(clampCount("x"), 6);
  assert.equal(blankClass(1).answers.length, 1);
  assert.equal(stages(1).length, 14);
  assert.equal(stages(10).length, 23);
  const grown = resize(blankClass(2), 5);
  assert.equal(grown.names.length, 5);
  assert.equal(grown.spots.length, 5);
});

test("round one is names, a click in the triangle, practice, then the lives", () => {
  const tri = stages(6).map((s) => s.kind);
  assert.deepEqual(tri.filter((kind) => kind !== "lives"), [
    "setup", "place", "card", "problem", "card", "problem", "card", "problem",
    "goal", "calc", "card", "round", "podium",
  ]);
  assert.equal(tri.filter((kind) => kind === "lives").length, 6);
  assert.deepEqual(stages(6, "blair").map((s) => s.kind), tri);
  const later = stages(6, "triangle", 2).map((s) => s.kind);
  assert.equal(later[0], "place");
  assert.equal(later[1], "goal");
  assert.equal(later.filter((kind) => kind === "problem").length, 0);
  assert.equal(indexOfKind(6, "goal"), 8);
  assert.equal(indexOfLives(6, 0), 11);
  assert.equal(indexOfLives(6, 5), 16);
  assert.equal(indexOfLives(6, 0, "triangle", 2), 4);
  assert.equal(stageAt({ ...blankClass(6), stage: 1 }).kind, "place");
  assert.equal(blankClass(6, "nonsense").order, "triangle");
});

test("team names are one word and fall back to the number", () => {
  assert.equal(cleanName("Red Hawks"), "RedHawks");
  assert.equal(cleanName("  Owls!! "), "Owls");
  assert.equal(cleanName("Supercalifragilistic"), "Supercalifra");
  assert.equal(cleanName("O'Neil"), "O'Neil");
  const state = blankClass(3);
  state.names[1] = "Owls";
  assert.equal(teamLabel(state, 0), "Group 1");
  assert.equal(teamLabel(state, 1), "Owls");
  const row = runForTeam(spec, { point: DEMO_SPOTS[0], index: 0, name: "Owls" });
  assert.equal(row.name, "Owls");
});

test("each team reruns from its own seed, and a repeat matches", () => {
  const first = runForTeam(spec, { point: DEMO_SPOTS[1], lives: 100, guess: 30, index: 1, blair: 471 });
  const again = runForTeam(spec, { point: DEMO_SPOTS[1], lives: 100, guess: 30, index: 1, blair: 471 });
  const other = runForTeam(spec, { point: DEMO_SPOTS[0], lives: 100, guess: 80, index: 0, blair: 500 });
  assert.equal(first.seed, teamSeed(1));
  assert.equal(first.seed, 9131);
  assert.equal(again.seed, first.seed);
  assert.equal(again.run.reached, first.run.reached);
  assert.equal(again.run.lives[1].age, first.run.lives[1].age);
  assert.equal(first.run.lives.length, 100);
  assert.equal(first.points, Math.abs(30 - first.run.reached) <= 5 ? 5 : 0);
  assert.equal(first.total, 471 + first.points);
  assert.notEqual(other.seed, first.seed);
  assert.equal(other.team, 1);
  assert.equal(first.team, 2);
  const swapped = withGuess(first, first.run.reached, 471);
  assert.equal(swapped.points, 5);
  assert.equal(swapped.total, 476);
  const missed = withGuess(first, first.run.reached + 6, 471);
  assert.equal(missed.points, 0);
});

test("the success rule is one function of the dot", () => {
  const rule = successRule(DEMO_SPOTS[1]);
  assert.equal(rule.pillar, "health");
  assert.equal(rule.age, 68);
  assert.equal(rule.clear({ dead: false, ratio: 10, spent: 0 }), true);
  assert.equal(rule.clear({ dead: false, ratio: 9.99, spent: 40 }), false);
  assert.equal(rule.clear({ dead: true, ratio: 40, spent: 40 }), false);
  const run = runForTeam(spec, { point: DEMO_SPOTS[1], index: 1 });
  assert.equal(run.run.lives.filter((life) => rule.clear(life)).length, run.run.reached);
  const frugal = successRule({ h: 0, w: 0, f: 1 });
  assert.equal(frugal.pillar, "frugality");
  assert.equal(frugal.clear({ dead: true, ratio: 3, spent: 0 }), true);
  const prestige = successRule({ h: 0, w: 1, f: 0 });
  assert.equal(prestige.clear({ dead: true, ratio: 0, startPay: 100, spendPV: 2000 }), true);
  assert.equal(prestige.clear({ dead: false, ratio: 40, startPay: 100, spendPV: 1999 }), false);
});

test("the main game states the three goals, and the lookup counts a life that clears", () => {
  assert.equal(GOAL_OPENING[0], "Practice is done. Each group gets 100 lives with a specific goal. First, your calculation. Then your fate is in your hands.");
  assert.equal(GOAL_OPENING[1], "Calculate carefully.");
  assert.equal(GOAL_OPENING[2], "The closest amount wins.");
  assert.equal(/closest count/i.test(GOAL_OPENING.join(" ")), false);
  assert.deepEqual(CORNER_METRIC, [
    "68 savings",
    "accumulated savings at death",
    "present value of lifetime spending",
  ]);
  assert.match(GOAL_FLASH[0].join(" "), /10× starting income/);
  assert.match(GOAL_FLASH[1].join(" "), /3× starting income/);
  assert.match(GOAL_FLASH[2].join(" "), /20× starting income/);
  assert.equal(livesAtLeast("health", [{ startPay: 100, reached68: true, cashAt68: 1000 }], 10), 1);
  assert.equal(livesAtLeast("health", [{ startPay: 100, reached68: true, cashAt68: 999 }], 10), 0);
  assert.equal(livesAtLeast("frugality", [{ startPay: 100, cash: 300 }], 3), 1);
  assert.equal(livesAtLeast("frugality", [{ startPay: 100, cash: 299 }], 3), 0);
  assert.equal(livesAtLeast("prestige", [{ startPay: 100, spendPV: 2000 }], 20), 1);
  assert.equal(livesAtLeast("prestige", [{ startPay: 100, spendPV: 1999 }], 20), 0);
});

test("the timer beeps once at 1:00, twice at 0:30, three times at 0:10", () => {
  assert.equal(timerCue(60400, 60100), 0);
  assert.equal(timerCue(60100, 59900), 1);
  assert.equal(timerCue(60000.5, 60000), 1);
  assert.equal(timerCue(30050, 29990), 2);
  assert.equal(timerCue(10010, 9990), 3);
  assert.equal(timerCue(9990, 9000), 0);
  assert.equal(timerCue(5000, 0), 0);
  assert.equal(clockText(480000), "8:00");
  assert.equal(clockText(60000), "1:00");
  assert.equal(clockText(59001), "1:00");
  assert.equal(clockText(9100), "0:10");
  assert.equal(clockText(0), "0:00");
  const idle = blankClass().timer;
  assert.equal(timerLeft(idle, 0), 480000);
  assert.equal(timerStarted(idle, timerLeft(idle, 0)), false);
  const running = startTimer(idle, 1000);
  assert.equal(timerLeft(running, 1000 + 420000), 60000);
  const paused = pauseTimer(running, 1000 + 100000);
  assert.equal(timerLeft(paused, 9e9), 380000);
  assert.equal(timerStarted(paused, timerLeft(paused, 0)), true);
  assert.equal(timerLeft(startTimer(paused, 0), 380000), 0);
});

function memory() {
  const box = new Map();
  return {
    getItem: (key) => (box.has(key) ? box.get(key) : null),
    setItem: (key, value) => box.set(key, String(value)),
    removeItem: (key) => box.delete(key),
  };
}

test("a refresh restores the class, and a bad save does not", () => {
  const storage = memory();
  assert.equal(loadState(storage), null);
  assert.equal(parseState("nope"), null);
  assert.equal(parseState(""), null);
  const state = blankClass(8, "blair");
  state.stage = 12;
  state.beat = 1;
  state.mode = "split";
  state.lives = 240;
  state.names[3] = "Owls";
  state.answers[3].annuity = "180768";
  state.answers[3].annuityYes = true;
  state.spots[3] = { h: 0.5, w: 0.2, f: 0.3 };
  state.guesses[3] = 40;
  state.timer = startTimer({ ...state.timer, minutes: 5, left: 300000 }, 1000);
  saveState(storage, state);
  assert.ok(storage.getItem(STORAGE_KEY));
  assert.equal(storage.getItem("lifespan-plus-class"), null);
  const back = loadState(storage);
  assert.equal(back.teams, 8);
  assert.equal(back.order, "blair");
  assert.equal(back.stage, 12);
  assert.equal(back.beat, 1);
  assert.equal(back.mode, "split");
  assert.equal(back.lives, 240);
  assert.equal(back.names[3], "Owls");
  assert.equal(teamLabel(back, 3), "Owls");
  assert.equal(back.answers[3].annuity, "180768");
  assert.equal(back.answers[3].annuityYes, true);
  assert.equal(back.spots[3].h, 0.5);
  assert.equal(back.guesses[3], 40);
  assert.equal(back.answers[0].insurance, "");
  assert.equal(back.timer.running, true);
  assert.equal(timerLeft(back.timer, 61000), 240000);
  const older = parseState(JSON.stringify({ v: 1, teams: 7, stage: 3, answers: [] }));
  assert.equal(older.teams, 7);
  assert.equal(older.order, "triangle");
  assert.equal(older.names.length, 7);
  clearState(storage);
  assert.equal(loadState(storage), null);
});

test("a tie shares the rank and the next place skips", () => {
  const rows = [
    { team: 1, total: 5 },
    { team: 2, total: 5 },
    { team: 3, total: 4 },
    { team: 4, total: 2 },
    { team: 5, total: 1 },
    { team: 6, total: 0 },
  ];
  const placed = podiumPlaces(rows);
  assert.deepEqual(placed.map((row) => row.place), [1, 1, 3, 4, 5, 6]);
  assert.deepEqual(placed.map((row) => row.team), [1, 2, 3, 4, 5, 6]);
  const second = podiumPlaces([
    { team: 4, total: 4 },
    { team: 1, total: 9 },
    { team: 2, total: 4 },
    { team: 3, total: 1 },
  ]);
  assert.deepEqual(second.map((row) => [row.team, row.place]), [[1, 1], [2, 2], [4, 2], [3, 4]]);
  const closer = podiumPlaces([
    { team: 1, total: 6, closeness: 4 },
    { team: 2, total: 6, closeness: 1 },
    { team: 3, total: 6, closeness: 1 },
  ]);
  assert.deepEqual(closer.map((row) => [row.team, row.place]), [[2, 1], [3, 1], [1, 3]]);
});

test("a placed group's dollar estimate converts before the 20 percent check", () => {
  const spot = { h: 1, w: 0, f: 0 };
  const start = calcSheet(spot).start;
  const dollars = Math.round(12.3 * start);
  const state = blankClass(1);
  state.spots[0] = spot;
  state.worked = [dollars];
  const hit = comparisonScore(state, [50], 0, [12.3]);
  assert.equal(hit.metric, 1);
  const miss = comparisonScore(state, [50], 0, [20]);
  assert.equal(miss.metric, 0);
});

test("the marker count equals the number who succeeded", () => {
  const cases = [
    [{ h: 1, w: 0, f: 0 }, "health", "heart", 68],
    [{ h: 0, w: 0, f: 1 }, "frugality", "bank", null],
    [{ h: 0, w: 1, f: 0 }, "prestige", "medal", null],
  ];
  for (const [point, sector, icon, age] of cases) {
    const row = runForTeam(spec, { point, index: 0 });
    const markers = successMarkers(sector, row.run.lives);
    const clears = row.run.lives.filter((life) => life.clear);
    assert.equal(markers.length, row.run.reached);
    assert.equal(markers.length, clears.length);
    assert.ok(markers.every((item) => item.icon === icon));
    if (age != null) assert.ok(markers.every((item) => item.age === age));
    if (sector === "health") {
      markers.forEach((item, i) => {
        assert.equal(item.value, clears[i].cashAt68 || 0);
        assert.equal(item.age, 68);
      });
    }
    if (sector === "prestige") {
      markers.forEach((item, i) => {
        assert.equal(item.value, clears[i].spendPV || 0);
        assert.equal(item.age, clears[i].finalAge || 18);
      });
    }
    if (sector === "frugality") {
      markers.forEach((item, i) => {
        assert.equal(item.value, clears[i].cash || 0);
        assert.equal(item.age, clears[i].finalAge || 18);
      });
    }
  }
  const youngRun = runForTeam(spec, { point: { h: 0, w: 0, f: 1 }, index: 1 });
  const young = youngRun.run.lives.filter((life) => life.clear && life.finalAge < 40);
  assert.ok(young.some((life) => life.finalAge === 26));
  for (const life of young) {
    assert.equal(life.dead, true);
    assert.ok(life.cash + 1 >= 3 * life.startPay);
  }
});

test("within 20 percent scores 1 and within 5 lives scores 5, and the total adds both", () => {
  const state = blankClass(1);
  state.answers[0] = {
    insurance: String(PRACTICE.insurance),
    savingsFuture: String(PRACTICE.savingsFuture),
    annuity: PRACTICE.annuityDeal,
    annuityPrice: String(PRACTICE.annuityWorth),
  };
  state.worked = [12];
  state.guesses = [54];
  const practice = blairScores(state.answers)[0];
  const hit = comparisonScore(state, [49], 0, [14]);
  assert.equal(hit.metric, 1);
  assert.equal(hit.bonus, 5);
  assert.equal(hit.current, 6);
  assert.equal(hit.total, practice + 6);
  const countMiss = comparisonScore(state, [40], 0, [14]);
  assert.equal(countMiss.metric, 1);
  assert.equal(countMiss.bonus, 0);
  assert.equal(countMiss.current, 1);
  assert.equal(countMiss.total, practice + 1);
  const metricMiss = comparisonScore(state, [54], 0, [20]);
  assert.equal(metricMiss.metric, 0);
  assert.equal(metricMiss.bonus, 5);
  assert.equal(metricMiss.current, 5);
  state.awards = [2];
  const later = comparisonScore(state, [49], 0, [14]);
  assert.equal(later.current, 6);
  assert.equal(later.total, practice + 2 + 6);
});

test("the average line is the per-age mean of the 100 lives", () => {
  const lives = Array.from({ length: 100 }, (_, i) => ({
    curve: [
      { age: 18, cash: i - 10 },
      { age: 40, cash: i * 3 },
      { age: 40, cash: -9999 },
    ],
  }));
  const line = meanCashByAge(lives);
  const mean = (pick) => lives.reduce((sum, life) => sum + pick(life), 0) / lives.length;
  assert.equal(line.find((point) => point.age === 18).cash, mean((life) => life.curve[0].cash));
  assert.equal(line.find((point) => point.age === 40).cash, mean((life) => life.curve[1].cash));
  assert.ok(lives.some((life) => life.curve[0].cash < 0));
  assert.ok(line.find((point) => point.age === 40).cash !== -9999);
});

test("a saved game resumes the full state, and the file shows no seeds", () => {
  const storage = memory();
  const state = blankClass(3);
  state.name = "Blair High School";
  state.stage = 4;
  state.beat = 1;
  state.round = 2;
  state.names = ["Owls", "Hawks", "Bears"];
  state.answers[0].insurance = "23138";
  state.answers[1].savingsFuture = "115201";
  state.answers[2].annuity = "bad";
  state.answers[2].annuityPrice = "619395";
  state.spots = [{ h: 1, w: 0, f: 0 }, { h: 0, w: 0, f: 1 }, { h: 0, w: 1, f: 0 }];
  state.worked = [758419, 353264, 1037850];
  state.guesses = [66, 44, 10];
  state.chapters = [4, 3, 0];
  state.awards = [1, 2, 3];
  state.timer = { minutes: 6, running: false, endsAt: null, left: 120000 };
  const saved = rememberGame(storage, state);
  const listed = listGames(storage);
  assert.equal(listed.length, 1);
  assert.equal(listed[0].id, saved.id);
  assert.equal(listed[0].name, "Blair High School");
  const back = resumeGame(storage, saved.id);
  assert.equal(back.name, "Blair High School");
  assert.equal(back.stage, 4);
  assert.equal(stageAt(back).kind, "lives");
  assert.equal(back.beat, 1);
  assert.equal(back.round, 2);
  assert.deepEqual(back.names, ["Owls", "Hawks", "Bears"]);
  assert.equal(back.answers[0].insurance, "23138");
  assert.equal(back.answers[1].savingsFuture, "115201");
  assert.equal(back.answers[2].annuity, "bad");
  assert.equal(back.answers[2].annuityPrice, "619395");
  assert.deepEqual(back.spots[1], { h: 0, w: 0, f: 1 });
  assert.deepEqual(back.worked, [758419, 353264, 1037850]);
  assert.deepEqual(back.guesses, [66, 44, 10]);
  assert.deepEqual(back.chapters, [4, 3, 0]);
  assert.deepEqual(back.awards, [1, 2, 3]);
  assert.equal(back.timer.minutes, 6);
  assert.equal(back.timer.left, 120000);
  const file = JSON.parse(gameFile({ ...back, seed: 99, seeds: [1, 2] }));
  assert.equal("seed" in file, false);
  assert.equal("seeds" in file, false);
  const again = readGameFile(JSON.stringify(file));
  assert.equal(again.id, back.id);
  assert.equal(again.stage, 4);
  assert.deepEqual(again.worked, back.worked);
  assert.deepEqual(again.guesses, back.guesses);
  assert.deepEqual(again.chapters, back.chapters);
  assert.equal(again.answers[2].annuityPrice, "619395");
});

test("the host chooses which group enters, and can fix it before the reveal", () => {
  let state = blankClass(3);
  state.spots = [{ h: 1, w: 0, f: 0 }, { h: 0, w: 0, f: 1 }, { h: 0, w: 1, f: 0 }];
  state = selectGroup(state, 2);
  assert.equal(stageAt(state).kind, "lives");
  assert.equal(stageAt(state).team, 2);
  assert.equal(entryOpen(state, 2, 0), "amount");
  state = writeEntry(state, 2, "amount", 1037850);
  state = selectGroup(state, 0);
  assert.equal(stageAt(state).team, 0);
  state = writeEntry(state, 0, "amount", 758419);
  state = writeEntry(state, 2, "amount", 900000);
  assert.equal(state.worked[2], 900000);
  assert.equal(state.worked[0], 758419);
  assert.equal(state.worked[1], null);
  assert.equal(entryOpen(state, 2, 3), "count");
  assert.equal(writeEntry(state, 1, "count", 4).guesses[1], null);
  state = writeEntry(state, 2, "count", 10);
  assert.equal(state.guesses[2], 10);
  assert.equal(entryOpen(state, 2, 0), "locked");
  assert.equal(writeEntry(state, 2, "amount", 1).worked[2], 900000);
  assert.equal(writeEntry(state, 2, "count", 1).guesses[2], 10);
});

test("the practice totals and the corner success counts stay put", () => {
  assert.equal(PRACTICE.savingsFuture, 115201);
  assert.equal(PRACTICE.annuityWorth, 619395);
  assert.equal(runPillar({ h: 1, w: 0, f: 0 }, 100, teamSeed(0)).reached, 72);
  assert.equal(runPillar({ h: 0, w: 0, f: 1 }, 100, teamSeed(1)).reached, 49);
  assert.equal(runPillar({ h: 0, w: 1, f: 0 }, 100, teamSeed(2)).reached, 27);
});
