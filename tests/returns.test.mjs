import assert from "node:assert/strict";
import test from "node:test";
import {
  CORNER_RETURNS, FRUGALITY_MULTIPLE, HEALTH_MULTIPLE, LIFE_EXPECTANCY, PRESTIGE, PRESTIGE_MULTIPLE, RETURN_FLOOR, SAVE,
  compoundRate, expectedAge, lifeClears, yearReturn,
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
  assert.equal(PRESTIGE.share, 0.515);
  assert.equal(SAVE.prestige, 0.045);
  assert.ok(SAVE.prestige < SAVE.health && SAVE.prestige < SAVE.frugality);
  const spend = 1 - SAVE.prestige;
  const years = 50;
  const factor = (1 - 1.04 ** -years) / 0.04;
  const multiple = spend * PRESTIGE.share * factor;
  assert.ok(multiple > 5 && multiple < PRESTIGE_MULTIPLE, multiple);
});

test("life expectancy is 95, 80, and 75, and the thresholds are 10, 3, and 20 times starting salary", () => {
  assert.equal(LIFE_EXPECTANCY.health, 95);
  assert.equal(LIFE_EXPECTANCY.frugality, 80);
  assert.equal(LIFE_EXPECTANCY.prestige, 75);
  assert.ok(Math.abs(expectedAge(CORNERS.health) - 95) < 0.4);
  assert.ok(Math.abs(expectedAge(CORNERS.frugality) - 80) < 0.4);
  assert.ok(Math.abs(expectedAge(CORNERS.prestige) - 75) < 0.4);
  assert.equal(HEALTH_MULTIPLE, 10);
  assert.equal(FRUGALITY_MULTIPLE, 3);
  assert.equal(PRESTIGE_MULTIPLE, 20);
  assert.equal(lifeClears("health", { reached68: true, startPay: 100, cashAt68: 1000 }), true);
  assert.equal(lifeClears("health", { reached68: true, startPay: 100, cashAt68: 999 }), false);
  assert.equal(lifeClears("frugality", { startPay: 100, cash: 300 }), true);
  assert.equal(lifeClears("frugality", { startPay: 100, cash: 299 }), false);
  assert.equal(lifeClears("prestige", { startPay: 100, spendPV: 2000 }), true);
  assert.equal(lifeClears("prestige", { startPay: 100, spendPV: 1999 }), false);
  assert.equal(lifeClears("prestige", { spendMultiple: 13 }), false);
});
