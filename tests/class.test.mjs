import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { DEMO_TEAMS } from "../src/blair.mjs";
import {
  blankClass, clearState, go, indexOfLives, isDemo, loadState, parseState,
  runForTeam, saveState, stages, teamSeed, withGuess,
} from "../src/class.mjs";
import { DEMO_SPOTS } from "../src/span.mjs";

const spec = JSON.parse(readFileSync(new URL("../spec/accumulation.json", import.meta.url), "utf8"));

test("class mode is the default and starts with empty answers", () => {
  assert.equal(isDemo(""), false);
  assert.equal(isDemo("?view=lives&team=2"), false);
  assert.equal(isDemo("?demo=1"), true);
  assert.equal(isDemo("demo=1&view=blair"), true);
  const fresh = blankClass();
  assert.equal(fresh.teams, 6);
  assert.equal(fresh.answers[0].insurance, "");
  assert.equal(fresh.answers[0].insuranceYes, false);
  assert.equal(fresh.spots[0], null);
  assert.equal(fresh.guesses[0], null);
  assert.notEqual(fresh.answers[0].insurance, DEMO_TEAMS[0].insurance);
  assert.equal(stages(6).length, 18);
  assert.equal(stages(10).length, 26);
  assert.equal(indexOfLives(6, 0), 11);
  assert.equal(indexOfLives(6, 5), 16);
  assert.equal(go(fresh, -1).stage, 0);
  assert.equal(go(fresh, 1).stage, 1);
  assert.equal(go({ ...fresh, stage: 99 }, 1).stage, 17);
});

test("each team reruns from its own seed, and a repeat matches", () => {
  const first = runForTeam(spec, { point: DEMO_SPOTS[1], lives: 100, guess: 30, index: 1, blair: 471 });
  const again = runForTeam(spec, { point: DEMO_SPOTS[1], lives: 100, guess: 30, index: 1, blair: 471 });
  const other = runForTeam(spec, { point: DEMO_SPOTS[0], lives: 100, guess: 80, index: 0, blair: 500 });
  assert.equal(first.seed, teamSeed(1));
  assert.equal(first.seed, 9131);
  assert.equal(again.seed, first.seed);
  assert.equal(first.run.reached, 23);
  assert.equal(first.run.dead, 5);
  assert.equal(again.run.reached, first.run.reached);
  assert.equal(again.run.lives[1].age, first.run.lives[1].age);
  assert.equal(first.points, 70);
  assert.equal(first.total, 541);
  assert.equal(other.run.reached, 82);
  assert.notEqual(other.seed, first.seed);
  assert.equal(other.team, 1);
  assert.equal(first.team, 2);
  const swapped = withGuess(first, 10, 471);
  assert.equal(swapped.run.reached, 23);
  assert.notEqual(swapped.points, first.points);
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
  const state = blankClass(8);
  state.stage = 12;
  state.beat = 1;
  state.mode = "split";
  state.lives = 240;
  state.answers[3].annuity = "180768";
  state.answers[3].annuityYes = true;
  state.spots[3] = { h: 0.5, w: 0.2, f: 0.3 };
  state.guesses[3] = 40;
  saveState(storage, state);
  const back = loadState(storage);
  assert.equal(back.teams, 8);
  assert.equal(back.stage, 12);
  assert.equal(back.beat, 1);
  assert.equal(back.mode, "split");
  assert.equal(back.lives, 240);
  assert.equal(back.answers[3].annuity, "180768");
  assert.equal(back.answers[3].annuityYes, true);
  assert.equal(back.spots[3].h, 0.5);
  assert.equal(back.guesses[3], 40);
  assert.equal(back.answers[0].insurance, "");
  clearState(storage);
  assert.equal(loadState(storage), null);
});
