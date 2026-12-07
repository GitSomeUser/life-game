import assert from "node:assert/strict";
import test from "node:test";
import { ANNUITY_ROWS, PRACTICE, SAVINGS_ROWS, SAVINGS_STEPS, V2_PROBLEMS, practiceScore, roundPoints } from "../src/blair.mjs";
import { numericAnswer } from "../src/class.mjs";

test("the practice anchors are the rounded expected values", () => {
  assert.equal(PRACTICE.insurance, 23138);
  assert.equal(PRACTICE.insuranceDiscount, 231377);
  assert.equal(PRACTICE.savingsFuture, 115201);
  assert.equal(SAVINGS_STEPS.full, 125779);
  assert.equal(SAVINGS_STEPS.year5, 55256);
  assert.equal(SAVINGS_STEPS.half, 27628);
  assert.equal(SAVINGS_STEPS.grown, 35261);
  assert.equal(SAVINGS_STEPS.chance, 10578);
  assert.equal(SAVINGS_STEPS.likely, 115201);
  assert.ok(PRACTICE.savingsFull > PRACTICE.savingsFuture);
  assert.equal(PRACTICE.annuityDeal, "bad");
  assert.equal(PRACTICE.annuityWorth, 602561);
  assert.equal(ANNUITY_ROWS.length, 10);
  assert.equal(ANNUITY_ROWS[0].who, "everyone");
  assert.equal(ANNUITY_ROWS[5].who, "half");
  assert.equal(ANNUITY_ROWS[9].total, PRACTICE.annuityWorth);
});

test("tolerances score 1 inside the band and 0 outside it", () => {
  const right = practiceScore({
    insurance: PRACTICE.insurance,
    savingsFuture: PRACTICE.savingsFuture,
    annuity: "bad",
    annuityPrice: PRACTICE.annuityWorth,
  });
  assert.equal(right.insurance, 1);
  assert.equal(right.later, 1);
  assert.equal(right.today, 0);
  assert.equal(right.deal, 1);
  assert.equal(right.bonus, 1);
  assert.equal(right.annuity, 2);
  assert.equal(right.total, 4);
  assert.equal(roundPoints("savings", right), 1);
  assert.equal(roundPoints("annuity", right), 2);
  assert.equal(practiceScore({ insurance: Math.round(PRACTICE.insurance * 1.009) }).insurance, 1);
  assert.equal(practiceScore({ insurance: Math.round(PRACTICE.insurance * 1.02) }).insurance, 0);
  assert.equal(practiceScore({ savingsFuture: Math.round(PRACTICE.savingsFuture * 1.02) }).later, 1);
  assert.equal(practiceScore({ savingsFuture: Math.round(PRACTICE.savingsFuture * 1.04) }).later, 0);
  assert.equal(practiceScore({ annuity: "good", annuityPrice: PRACTICE.annuityWorth }).annuity, 1);
  assert.equal(practiceScore({ annuity: "bad" }).annuity, 1);
  assert.equal(practiceScore({ annuityPrice: Math.round(PRACTICE.annuityWorth * 1.02) }).bonus, 0);
  assert.equal(practiceScore({}).total, 0);
});

test("both practice answers are the closed form, and the questions name the product", () => {
  const insurance = V2_PROBLEMS.find((problem) => problem.id === "insurance").lines.join(" ");
  const annuity = V2_PROBLEMS.find((problem) => problem.id === "annuity").lines.join(" ");
  assert.match(insurance, /Policy pays \$1,000,000 at the end of 30 years/);
  assert.match(insurance, /What's a fair price to pay the insurance company\?/);
  assert.equal(PRACTICE.insurance, 23138);
  assert.match(annuity, /\$100,000 at the end of every year/);
  assert.match(annuity, /asks \$1,000,000/);
  assert.equal(PRACTICE.annuityDeal, "bad");
  assert.equal(SAVINGS_ROWS.length, 10);
  assert.equal(SAVINGS_ROWS[0].deposit, 10000);
  assert.equal(SAVINGS_ROWS.at(-1).total, PRACTICE.savingsFuture);
});

test("students are not shown a formula", () => {
  const text = V2_PROBLEMS.map((problem) => problem.lines.join(" ")).join(" ");
  assert.equal(/1\.05|formula|÷|pile/.test(text), false);
  const row = numericAnswer({ insurance: "$23,138", savingsFuture: "106912.5", annuity: "Bad", annuityPrice: "$602,561" });
  assert.equal(row.insurance, 23138);
  assert.equal(row.savingsFuture, 106912.5);
  assert.equal(row.annuity, "bad");
  assert.equal(row.annuityPrice, 602561);
});
