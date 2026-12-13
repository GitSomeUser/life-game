import assert from "node:assert/strict";
import test from "node:test";
import { ANNUITY_ROWS, END_OF_YEAR, PRACTICE, SAVINGS_ROWS, SAVINGS_STEPS, V2_PROBLEMS, practiceScore, roundPoints, savingsBranches, savingsPaths } from "../src/blair.mjs";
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
  assert.equal(PRACTICE.annuityWorth, 619395);
  assert.equal(ANNUITY_ROWS.length, 11);
  assert.equal(ANNUITY_ROWS[0].chance, 1);
  assert.equal(ANNUITY_ROWS[4].chance, 0.75);
  assert.equal(ANNUITY_ROWS[7].chance, 0.5);
  assert.equal(ANNUITY_ROWS[9].total, PRACTICE.annuityWorth);
  assert.equal(ANNUITY_ROWS[10].year, 11);
  assert.equal(ANNUITY_ROWS[10].chance, 0);
  assert.equal(ANNUITY_ROWS[10].pv, 0);
  assert.equal(ANNUITY_ROWS[10].total, PRACTICE.annuityWorth);
  assert.equal(ANNUITY_ROWS.reduce((sum, row) => sum + row.pv, 0), 619395);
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
  assert.equal(practiceScore({ savingsFuture: Math.round(PRACTICE.savingsFuture * 1.009) }).later, 1);
  assert.equal(practiceScore({ savingsFuture: Math.round(PRACTICE.savingsFuture * 1.02) }).later, 0);
  assert.equal(practiceScore({ annuity: "good", annuityPrice: PRACTICE.annuityWorth }).annuity, 1);
  assert.equal(practiceScore({ annuity: "bad" }).annuity, 1);
  assert.equal(practiceScore({ annuityPrice: Math.round(PRACTICE.annuityWorth * 1.02) }).bonus, 0);
  assert.equal(practiceScore({}).total, 0);
});

test("the two paths weighted 70/30 total $115,201", () => {
  const paths = savingsPaths();
  const branches = savingsBranches();
  assert.equal(paths.nothing.length, 10);
  assert.equal(paths.lose.length, 10);
  assert.ok(paths.lose[0].atTen < paths.nothing[0].atTen);
  assert.ok(paths.lose[4].atTen < paths.nothing[4].atTen);
  assert.equal(paths.lose[5].atTen, paths.nothing[5].atTen);
  assert.ok(Math.abs(paths.full - branches.full.at(-1).balance) < 1e-6);
  assert.ok(Math.abs(paths.cut - branches.cut.at(-1).balance) < 1e-6);
  assert.equal(Math.round(paths.full * 0.7 + paths.cut * 0.3), 115201);
  assert.equal(Math.round(paths.blend), PRACTICE.savingsFuture);
});

test("practice 2 branches still total $115,201", () => {
  const { blend, full, cut, shared } = savingsBranches();
  assert.equal(shared.length, 5);
  assert.equal(full[0].year, 5);
  assert.equal(cut[0].year, 5);
  assert.ok(cut[0].balance < full[0].balance);
  assert.ok(cut.at(-1).balance < full.at(-1).balance);
  assert.equal(Math.round(blend), 115201);
  assert.equal(Math.round(full.at(-1).balance * 0.7 + cut.at(-1).balance * 0.3), PRACTICE.savingsFuture);
  assert.equal(SAVINGS_ROWS.at(-1).total, 115201);
});

test("both practice answers are the closed form, and the questions name the product", () => {
  const savings = V2_PROBLEMS.find((problem) => problem.id === "savings").lines.join(" ");
  assert.match(savings, /right after that year's deposit, there is a 30% chance of losing half/);
  assert.equal(/deposits 1–5 are halved/.test(savings), false);
  assert.equal(/Payments are made at the end of each year/.test(savings), false);
  assert.equal(/Losses and deaths/.test(savings), false);
  assert.match(savings, /Otherwise it keeps growing/);
  assert.match(savings, /Interest is 5%/);
  assert.equal(/Otherwise it earns 5% throughout/.test(savings), false);
  assert.ok(savings.includes(END_OF_YEAR.year5Question));
  assert.ok(END_OF_YEAR.year5.includes("deposits 1–5 are halved"));
  const insurance = V2_PROBLEMS.find((problem) => problem.id === "insurance").lines.join(" ");
  const annuity = V2_PROBLEMS.find((problem) => problem.id === "annuity").lines.join(" ");
  assert.match(insurance, /If you don't, the policy pays \$1,000,000 at the end of year 30/);
  assert.equal((insurance.match(/end of year 30/g) || []).length, 1);
  assert.equal(/Payments are made at the end of each year/.test(insurance), false);
  assert.equal(/Losses and deaths/.test(insurance), false);
  assert.match(insurance, /What's a fair price to pay the insurance company\?/);
  assert.equal(PRACTICE.insurance, 23138);
  assert.match(annuity, /pays you \$100,000 at the end of every year you are alive/);
  assert.equal(/Payments are made at the end of each year/.test(annuity), false);
  assert.ok(annuity.includes(END_OF_YEAR.survival));
  assert.match(annuity, /years 1–4, 100%/);
  assert.match(annuity, /Years 5, 6 and 7, 75%/);
  assert.match(annuity, /Years 8, 9 and 10, 50%/);
  assert.match(annuity, /After year 10, 0%/);
  assert.match(annuity, /price today is \$1,000,000/);
  assert.match(annuity, /Good deal or bad deal\? Bonus: what's the fair price\?/);
  assert.equal(/half|This is not one payment/i.test(annuity), false);
  assert.equal(PRACTICE.annuityDeal, "bad");
  assert.equal(SAVINGS_ROWS.length, 10);
  assert.equal(SAVINGS_ROWS[0].deposit, 10000);
  assert.equal(SAVINGS_ROWS.at(-1).total, PRACTICE.savingsFuture);
});

test("students are not shown a formula", () => {
  const text = V2_PROBLEMS.map((problem) => problem.lines.join(" ")).join(" ");
  assert.equal(/1\.05|formula|÷|pile/.test(text), false);
  const row = numericAnswer({ insurance: "$23,138", savingsFuture: "106912.5", annuity: "Bad", annuityPrice: "$619,395" });
  assert.equal(row.insurance, 23138);
  assert.equal(row.savingsFuture, 106912.5);
  assert.equal(row.annuity, "bad");
  assert.equal(row.annuityPrice, 619395);
});
