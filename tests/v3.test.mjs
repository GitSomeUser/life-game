import assert from "node:assert/strict";
import test from "node:test";
import {
  anotherRound, blankClass, blankTimer, pressStart, rewindTimer, stageAt, stages, timerLeft,
} from "../src/class.mjs";
import {
  VERTS, barycentricWeights, closestAwards, commitNumber, cornerAt, cornerPoint, onEnter, strongestCorner,
} from "../src/v3.mjs";

test("a click anywhere inside keeps its barycentric weights", () => {
  assert.equal(cornerAt(...VERTS.health), "health");
  assert.equal(cornerAt(...VERTS.frugality), "frugality");
  assert.equal(cornerAt(...VERTS.prestige), "prestige");
  assert.equal(cornerAt(VERTS.health[0], VERTS.health[1] - 40), null);
  const side = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ab = side(VERTS.health, VERTS.frugality);
  const bc = side(VERTS.frugality, VERTS.prestige);
  const ca = side(VERTS.prestige, VERTS.health);
  assert.ok(Math.abs(ab - bc) < 1.5 && Math.abs(bc - ca) < 1.5);
  assert.ok(ab > 580);
  assert.equal(VERTS.frugality[1], VERTS.prestige[1]);
  assert.ok(VERTS.health[1] < VERTS.frugality[1]);
  const health = barycentricWeights(...VERTS.health);
  assert.ok(Math.abs(health.h - 1) < 1e-9);
  assert.ok(health.w < 1e-9 && health.f < 1e-9);
  const cx = (VERTS.health[0] + VERTS.prestige[0] + VERTS.frugality[0]) / 3;
  const cy = (VERTS.health[1] + VERTS.prestige[1] + VERTS.frugality[1]) / 3;
  const center = barycentricWeights(cx, cy);
  assert.ok(center);
  const sum = center.h + center.w + center.f;
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.ok(Math.abs(center.h - 1 / 3) < 0.02);
  assert.equal(strongestCorner(center), "health");
  const interior = barycentricWeights(cx - 40, cy + 20);
  assert.ok(interior.h > 0.05 && interior.w > 0.05 && interior.f > 0.05);
  assert.ok(Math.abs(interior.h + interior.w + interior.f - 1) < 1e-9);
  assert.equal(strongestCorner(interior), cornerAt(cx - 40, cy + 20));
  assert.equal(cornerPoint("health").h, 1);
});

test("a later round remembers the corner and still allows that click", () => {
  let state = blankClass(1);
  state.spots[0] = cornerPoint("health");
  state.guesses[0] = 40;
  state = anotherRound(state, [42]);
  assert.equal(state.round, 2);
  assert.equal(stageAt(state).kind, "place");
  assert.deepEqual(state.used[0], ["health"]);
  assert.equal(state.spots[0], null);
  assert.equal(cornerAt(...VERTS.health), "health");
  state.spots[0] = { h: 0.2, w: 0.5, f: 0.3 };
  state.guesses[0] = 10;
  state = anotherRound(state, [10]);
  assert.equal(state.round, 3);
  assert.deepEqual(state.used[0], ["health", "prestige"]);
  assert.equal(state.awards[0], 10);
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

test("Start on the podium opens the name screen and keeps the names", () => {
  const state = blankClass(2);
  state.names = ["Otters", "Comets"];
  state.stage = stages(2).length - 1;
  state.spots[0] = { h: 1, w: 0, f: 0 };
  const next = pressStart(state, 1000);
  assert.equal(stageAt(next).kind, "setup");
  assert.equal(next.names[0], "Otters");
  assert.equal(next.spots[0], null);
  assert.equal(next.timer.running, false);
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
