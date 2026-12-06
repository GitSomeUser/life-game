import assert from "node:assert/strict";
import test from "node:test";
import {
  CORNER_RETURNS, PRESTIGE, PRESTIGE_MULTIPLE, RETURN_FLOOR, SAVE, compoundRate, lifeClears, survivalTarget, yearReturn,
} from "../src/pillar.mjs";

const CORNERS = {
  health: { h: 1, w: 0, f: 0 },
  frugality: { h: 0, w: 0, f: 1 },
  prestige: { h: 0, w: 1, f: 0 },
};

test("corner returns are real draws, and a year cannot lose more than half", () => {
  assert.deepEqual(CORNER_RETURNS.health, { mean: 0.036, sd: 0.1 });
  assert.deepEqual(CORNER_RETURNS.frugality, { mean: 0.02, sd: 0.06 });
  assert.deepEqual(CORNER_RETURNS.prestige, { mean: 0.055, sd: 0.15 });
  assert.equal(RETURN_FLOOR, -0.5);
  const low = [1e-8, 0.5];
  let n = 0;
  const stuck = yearReturn(CORNERS.prestige, () => low[n++]);
  assert.equal(stuck, -0.5);
  const calm = yearReturn(CORNERS.health, () => 0.5);
  assert.ok(calm > -0.5 && calm < 0.5);
  const seq = [0.2, 0.8, 0.4, 0.6];
  let i = 0;
  const first = yearReturn(CORNERS.frugality, () => seq[i++]);
  i = 0;
  const again = yearReturn(CORNERS.frugality, () => seq[i++]);
  assert.equal(again, first);
});

test("the compound rate is the geometric mean of the yearly rates", () => {
  const rate = compoundRate([0.05, 0.12, -0.04]);
  const growth = 1.05 * 1.12 * 0.96;
  assert.ok(Math.abs(rate - (growth ** (1 / 3) - 1)) < 1e-12);
  assert.equal(compoundRate([]), 0);
});

test("half of level prestige spending sits under 13 times pay", () => {
  assert.equal(PRESTIGE.share, 0.5);
  assert.equal(SAVE.prestige, 0.12);
  assert.ok(SAVE.prestige < SAVE.health && SAVE.prestige < SAVE.frugality);
  const spend = 1 - SAVE.prestige;
  const years = 50;
  const factor = (1 - 1.04 ** -years) / 0.04;
  const multiple = spend * PRESTIGE.share * factor;
  assert.ok(multiple > 9 && multiple < 11, multiple);
  assert.ok(multiple < PRESTIGE_MULTIPLE);
});

test("survival targets are 92, 85, and 78, and prestige clears at 13 times", () => {
  assert.ok(Math.abs(survivalTarget(CORNERS.health) - 0.92) < 1e-12);
  assert.ok(Math.abs(survivalTarget(CORNERS.frugality) - 0.85) < 1e-12);
  assert.ok(Math.abs(survivalTarget(CORNERS.prestige) - 0.78) < 1e-12);
  assert.equal(PRESTIGE_MULTIPLE, 13);
  assert.equal(lifeClears("prestige", { spendMultiple: 13 }), true);
  assert.equal(lifeClears("prestige", { spendMultiple: 12.9, spendDollars: 1e9, years: 10 }), false);
  assert.equal(lifeClears("health", { reached68: true, ratioAt68: 10 }), true);
  assert.equal(lifeClears("frugality", { ratio: 3 }), true);
});
