import assert from "node:assert/strict";
import test from "node:test";
import {
  anotherRound, blankClass, blankTimer, pressStart, rewindTimer, stageAt, timerLeft,
} from "../src/class.mjs";
import {
  VERTS, closestAwards, commitNumber, cornerAt, cornerPoint, onEnter,
} from "../src/v3.mjs";

test("a corner click locks to that corner, and the center does nothing", () => {
  assert.equal(cornerAt(640, 300), "health");
  assert.equal(cornerAt(340, 680), "frugality");
  assert.equal(cornerAt(980, 680), "prestige");
  assert.equal(cornerAt(653, 553), null);
  assert.equal(cornerAt(800, 200), null);
  const health = cornerPoint(cornerAt(...VERTS.health));
  assert.deepEqual({ h: health.h, w: health.w, f: health.f }, { h: 1, w: 0, f: 0 });
  assert.equal(cornerAt(...VERTS.health, ["health"]), null);
  assert.equal(cornerAt(...VERTS.frugality, ["health"]), "frugality");
});

test("a later round blocks the corner a group already used", () => {
  let state = blankClass(1);
  state.spots[0] = cornerPoint("health");
  state.guesses[0] = 40;
  state = anotherRound(state, [42]);
  assert.equal(state.round, 2);
  assert.equal(stageAt(state).kind, "place");
  assert.deepEqual(state.used[0], ["health"]);
  assert.equal(state.spots[0], null);
  assert.equal(cornerAt(...VERTS.health, state.used[0]), null);
  assert.equal(cornerAt(...VERTS.prestige, state.used[0]), "prestige");
  state.spots[0] = cornerPoint("frugality");
  state.guesses[0] = 10;
  state = anotherRound(state, [10]);
  assert.equal(state.round, 3);
  assert.deepEqual(state.used[0], ["health", "frugality"]);
  assert.equal(cornerAt(...VERTS.prestige, state.used[0]), "prestige");
  assert.equal(cornerAt(...VERTS.health, state.used[0]), null);
  assert.equal(state.awards[0], 2);
});

test("the closest count scores 1, and a tie shares it", () => {
  assert.deepEqual(closestAwards([40, 50, 70], [42, 80, 10]), [1, 0, 0]);
  assert.deepEqual(closestAwards([40, 44], [42, 42]), [1, 1]);
  assert.deepEqual(closestAwards([null, 10], [4, 10]), [0, 1]);
});

test("a number commits on Enter, and a trailing decimal stays a draft", () => {
  assert.equal(commitNumber("23.").committed, false);
  assert.equal(commitNumber("").committed, false);
  assert.equal(commitNumber("$23,138").value, 23138);
  assert.equal(commitNumber("106912.50").value, 106912.5);
  assert.deepEqual(onEnter(0, 3), { focus: 1, advance: false });
  assert.deepEqual(onEnter(2, 3), { focus: null, advance: true });
});

test("Start arms the timer without moving the stage, and a step rewinds it", () => {
  const state = { ...blankClass(2), stage: 4, timer: blankTimer(8) };
  const started = pressStart(state, 1000);
  assert.equal(started.stage, 4);
  assert.equal(started.timer.running, true);
  assert.equal(timerLeft(started.timer, 1000), 8 * 60000);
  const again = pressStart(started, 5000);
  assert.equal(again.timer.endsAt, started.timer.endsAt);
  const rewound = rewindTimer({ ...started, timer: { ...started.timer, left: 1000, running: true } });
  assert.equal(rewound.stage, 4);
  assert.equal(rewound.timer.running, false);
  assert.equal(rewound.timer.left, 8 * 60000);
});
