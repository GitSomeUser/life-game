import assert from "node:assert/strict";
import test from "node:test";
import { PRACTICE, SAVINGS_ROWS, V2_PROBLEMS, practiceScore, roundPoints } from "../src/blair.mjs";
import { numericAnswer } from "../src/class.mjs";

test("the practice anchors are the rounded expected values", () => {
  assert.equal(PRACTICE.insurance, 23138);
  assert.ok(Math.abs(PRACTICE.savingsFuture - 93872) <= 5, PRACTICE.savingsFuture);
  assert.ok(Math.abs(PRACTICE.savingsPresent - 57629) <= 5, PRACTICE.savingsPresent);
  assert.equal(PRACTICE.annuityDeal, "bad");
  assert.ok(PRACTICE.annuityWorth > 600000 && PRACTICE.annuityWorth < 610000, PRACTICE.annuityWorth);
  const deposits = SAVINGS_ROWS.filter((row) => row.kind === "deposit");
  const loss = SAVINGS_ROWS.find((row) => row.kind === "loss");
  assert.equal(deposits.length, 10);
  assert.equal(deposits.reduce((sum, row) => sum + row.atTen, 0) + loss.atTen, PRACTICE.savingsFuture);
  assert.equal(deposits.reduce((sum, row) => sum + row.today, 0) + loss.today, PRACTICE.savingsPresent);
  assert.ok(loss.atTen < 0 && loss.today < 0);
});

test("a dollar off scores 1, and the insurance deal is not scored", () => {
  const right = practiceScore({
    insurance: PRACTICE.insurance,
    insuranceDeal: "good",
    savingsFuture: PRACTICE.savingsFuture,
    savingsPresent: PRACTICE.savingsPresent,
    annuity: "bad",
  });
  assert.equal(right.insurance, 1);
  assert.equal(right.later, 1);
  assert.equal(right.today, 1);
  assert.equal(right.annuity, 1);
  assert.equal(right.total, 4);
  assert.equal(roundPoints("savings", right), 2);
  assert.equal(roundPoints("annuity", right), 1);
  const flipped = practiceScore({ ...right, insurance: PRACTICE.insurance, insuranceDeal: "bad", annuity: "good" });
  assert.equal(flipped.insurance, 1);
  assert.equal(flipped.annuity, 0);
  assert.equal(practiceScore({ insurance: PRACTICE.insurance + 1 }).insurance, 1);
  assert.equal(practiceScore({ insurance: PRACTICE.insurance - 1 }).insurance, 1);
  assert.equal(practiceScore({ insurance: PRACTICE.insurance + 2 }).insurance, 0);
  assert.equal(practiceScore({ savingsFuture: PRACTICE.savingsFuture + 1 }).later, 1);
  assert.equal(practiceScore({ savingsPresent: PRACTICE.savingsPresent - 1 }).today, 1);
  assert.equal(practiceScore({ annuity: "180768" }).annuity, 0);
  assert.equal(practiceScore({}).total, 0);
});

test("students are not shown a formula", () => {
  const text = V2_PROBLEMS.map((problem) => problem.lines.join(" ")).join(" ");
  assert.equal(/1\.05|formula|÷/.test(text), false);
  const row = numericAnswer({ insurance: "$23,138", savingsFuture: "", savingsPresent: "1 000", annuity: "Bad" });
  assert.equal(row.insurance, 23138);
  assert.equal(row.savingsFuture, null);
  assert.equal(row.savingsPresent, 1000);
  assert.equal(row.annuity, "bad");
});
