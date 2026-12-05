import assert from "node:assert/strict";
import test from "node:test";
import {
  ANCHORS,
  annuityValue,
  closeness,
  formulaBonus,
  insuranceValue,
  savingsFuture,
  savingsPresent,
  scoreAnswer,
} from "../src/anchors.mjs";

test("the 5% anchors match the rounded formulas", () => {
  assert.equal(Math.round(insuranceValue()), ANCHORS.insurance);
  assert.equal(Math.round(savingsFuture()), ANCHORS.savingsFuture);
  assert.equal(Math.round(savingsPresent()), ANCHORS.savingsPresent);
  assert.equal(Math.round(annuityValue()), ANCHORS.annuity);
  assert.ok(Math.abs(annuityValue() - 180767) < 2);
});

test("closeness is 100 on the anchor and a formula bonus needs both parts", () => {
  assert.equal(closeness(ANCHORS.insurance, ANCHORS.insurance), 100);
  assert.ok(closeness(0, ANCHORS.insurance) === 0);
  const words = "10% of $1,000,000 discounted 30 years at 5%";
  assert.equal(formulaBonus("insurance", words, 23138), 25);
  assert.equal(formulaBonus("insurance", words, 1000), 0);
  assert.equal(formulaBonus("insurance", "about twenty thousand", 23138), 0);
});

test("a formula mark pays 25 only inside 5 percent of the anchor", () => {
  assert.equal(scoreAnswer(23138, ANCHORS.insurance, true).bonus, 25);
  assert.equal(scoreAnswer(23138, ANCHORS.insurance, false).bonus, 0);
  assert.equal(scoreAnswer(1000, ANCHORS.insurance, true).bonus, 0);
  assert.equal(scoreAnswer(180768, ANCHORS.annuity, true).total, 125);
  assert.equal(scoreAnswer(180767, ANCHORS.annuity, true).points, 100);
  assert.equal(scoreAnswer(180767, ANCHORS.annuity, true).bonus, 25);
  assert.equal(scoreAnswer(100000, ANCHORS.annuity, true).bonus, 0);
});
