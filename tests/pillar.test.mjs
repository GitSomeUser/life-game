import assert from "node:assert/strict";
import test from "node:test";
import {
  assignSector, calibrate, extremity, guessPoint, pillarProfile, runPillar,
} from "../src/pillar.mjs";

const CORNERS = {
  health: { h: 1, w: 0, f: 0 },
  frugality: { h: 0, w: 0, f: 1 },
  prestige: { h: 0, w: 1, f: 0 },
};

test("the nearest corner wins, and the exact center is a stable tie", () => {
  assert.equal(assignSector(CORNERS.health), "health");
  assert.equal(assignSector(CORNERS.frugality), "frugality");
  assert.equal(assignSector(CORNERS.prestige), "prestige");
  assert.equal(assignSector({ h: 0.5, w: 0.3, f: 0.2 }), "health");
  const center = { h: 1 / 3, w: 1 / 3, f: 1 / 3 };
  const first = assignSector(center);
  assert.ok(["health", "frugality", "prestige"].includes(first));
  assert.equal(assignSector(center), first);
  assert.equal(extremity(CORNERS.health), 1);
  assert.equal(extremity(center), 0);
});

test("corner stats are the targets, and a nearer dot is more extreme", () => {
  const health = pillarProfile(CORNERS.health);
  const frugal = pillarProfile(CORNERS.frugality);
  const prestige = pillarProfile(CORNERS.prestige);
  assert.ok(Math.abs(health.survival - 0.9) < 1e-9);
  assert.ok(Math.abs(health.savingsRate - 0.2) < 1e-9);
  assert.equal(health.income, 80000);
  assert.ok(Math.abs(frugal.survival - 0.75) < 1e-9);
  assert.ok(Math.abs(frugal.savingsRate - 0.3) < 1e-9);
  assert.equal(frugal.income, 80000);
  assert.ok(Math.abs(prestige.survival - 0.6) < 1e-9);
  assert.ok(Math.abs(prestige.savingsRate - 0.1) < 1e-9);
  assert.equal(prestige.income, 120000);
  assert.ok(prestige.income > health.income);
  const mid = pillarProfile({ h: 0.6, w: 0.2, f: 0.2 });
  assert.equal(mid.sector, "health");
  assert.ok(mid.survival > 0.75 && mid.survival < 0.9);
  assert.ok(Math.abs(mid.savingsRate - 0.2) < 1e-9);
});

test("a guess within five scores 1", () => {
  assert.equal(guessPoint(23, 23), 1);
  assert.equal(guessPoint(28, 23), 1);
  assert.equal(guessPoint(18, 23), 1);
  assert.equal(guessPoint(29, 23), 0);
  assert.equal(guessPoint(null, 23), 0);
});

test("many seeds land on the pillar targets, and the themes separate", () => {
  const report = calibrate(40, 100);
  for (const name of ["health", "frugality", "prestige"]) {
    const row = report[name];
    assert.ok(Math.abs(row.meanSurvival - row.survival) < 0.02, `${name} survival ${row.meanSurvival}`);
    assert.ok(row.meanWins > 0.5 && row.meanWins < 1, `${name} wins ${row.meanWins}`);
  }
  assert.ok(report.health.survival - report.frugality.survival > 0.1);
  assert.ok(report.frugality.survival - report.prestige.survival > 0.1);
  assert.ok(report.frugality.savings - report.health.savings > 0.05);
  assert.ok(report.health.savings - report.prestige.savings > 0.05);
  assert.ok(Math.abs(report.health.meanWins - report.prestige.meanWins) > 0.05);
  assert.ok(Math.abs(report.frugality.meanWins - report.prestige.meanWins) > 0.05);
  const again = runPillar(CORNERS.health, 100, 9000);
  const once = runPillar(CORNERS.health, 100, 9000);
  assert.equal(again.reached, once.reached);
  assert.equal(again.lives[4].age, once.lives[4].age);
});
