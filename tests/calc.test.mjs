import assert from "node:assert/strict";
import test from "node:test";
import { averageLine, calcSheet, detailLine, formatRate } from "../src/calc.mjs";
import { meanMultiple } from "../src/ending.mjs";
import { runPillar } from "../src/pillar.mjs";

const CORNERS = {
  health: { h: 1, w: 0, f: 0 },
  frugality: { h: 0, w: 0, f: 1 },
  prestige: { h: 0, w: 1, f: 0 },
};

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
