import assert from "node:assert/strict";
import test from "node:test";
import { INPUT_HEADS, averageLine, calcSheet, detailLine, dollarMultiple, estimateLine, formatRate } from "../src/calc.mjs";
import { meanMultiple } from "../src/ending.mjs";
import { runPillar } from "../src/pillar.mjs";

const CORNERS = {
  health: { h: 1, w: 0, f: 0 },
  frugality: { h: 0, w: 0, f: 1 },
  prestige: { h: 0, w: 1, f: 0 },
};

test("the inputs table has average retirement age and years of retirement", () => {
  assert.ok(INPUT_HEADS.includes("AVERAGE RETIREMENT AGE"));
  assert.equal(INPUT_HEADS.at(-1), "AVERAGE YEARS OF RETIREMENT");
  assert.equal(INPUT_HEADS.includes("LIFE"), false);
  assert.equal(INPUT_HEADS.includes("YEARS TO DEATH"), false);
  for (const point of [...Object.values(CORNERS), { h: 0.2, w: 0.3, f: 0.5 }]) {
    const sheet = calcSheet(point);
    assert.equal(sheet.retireAge + sheet.retireYears, Math.round(sheet.age));
    assert.equal(sheet.retireAge + sheet.retireYears, sheet.deathAge);
  }
});

test("a dollar estimate converts to a multiple of starting income", () => {
  const start = calcSheet(CORNERS.health).start;
  const dollars = Math.round(12.3 * start);
  const multiple = dollarMultiple(dollars, start);
  assert.ok(Math.abs(multiple - 12.3) < 0.02);
  assert.equal(estimateLine(dollars, start, "health"), `Your estimate: ${multiple.toFixed(1)}× pay. Goal: 10×.`);
  assert.equal(estimateLine(dollars, start, "frugality"), `Your estimate: ${multiple.toFixed(1)}× pay. Goal: 3×.`);
  assert.equal(estimateLine(dollars, start, "prestige"), `Your estimate: ${multiple.toFixed(1)}× pay. Goal: 20×.`);
  assert.equal(dollarMultiple("nope", start), null);
});

test("the reveal names the average with a colon and a period", () => {
  assert.equal(averageLine("health", 15.3), "Average at 68: 15.3 times pay.");
  assert.equal(averageLine("frugality", 4.6), "Average at death: 4.6 times pay.");
  assert.equal(averageLine("prestige", 18.7), "Average spent: 18.7 times pay.");
});

test("the detail worksheet uses the calculation chart inputs", () => {
  for (const point of Object.values(CORNERS)) {
    const sheet = calcSheet(point);
    const line = detailLine(point);
    const rate = formatRate(sheet.rate).replace(/[.]/g, "\\.");
    assert.match(line, new RegExp(`${sheet.years} years at ${rate}`));
    assert.equal(sheet.years, sheet.sector === "health" ? 50 : sheet.yearsToDeath);
  }
  const health = calcSheet(CORNERS.health);
  assert.equal(health.years, 50);
  assert.equal(formatRate(health.rate), "3.0%");
  assert.match(detailLine(CORNERS.health), /50 years at 3\.0%/);
  assert.doesNotMatch(detailLine(CORNERS.health), /43 years/);
  assert.match(detailLine(CORNERS.frugality), /−2\.8%/);
});

test("a correct calculation from the shown inputs is within 20% of the 100-life average", () => {
  const seeds = 8;
  for (const [name, point] of Object.entries(CORNERS)) {
    const forecast = calcSheet(point).multiple;
    const means = [];
    for (let s = 0; s < seeds; s += 1) {
      const run = runPillar(point, 100, 1000 + s * 17);
      means.push(meanMultiple(name, run.lives));
    }
    const actual = means.reduce((sum, n) => sum + n, 0) / means.length;
    const off = Math.abs(forecast - actual) / actual;
    assert.ok(off <= 0.2, `${name} forecast ${forecast.toFixed(2)} is ${(off * 100).toFixed(1)}% from ${actual.toFixed(2)}`);
  }
});
