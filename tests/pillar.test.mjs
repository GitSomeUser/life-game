import assert from "node:assert/strict";
import test from "node:test";
import {
  assignSector, calibrate, extremity, guessPoint, hazardTable, pillarProfile, playLife, runPillar, survivalTarget,
} from "../src/pillar.mjs";
import { choicePlan, STUDY } from "../src/policy.mjs";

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
  assert.ok(Math.abs(health.survival - 0.92) < 1e-9);
  assert.ok(Math.abs(health.savingsRate - 0.19) < 1e-9);
  assert.equal(health.income, 75000);
  assert.ok(Math.abs(frugal.survival - 0.85) < 1e-9);
  assert.ok(Math.abs(frugal.savingsRate - 0.26) < 1e-9);
  assert.equal(frugal.income, 74000);
  assert.ok(Math.abs(prestige.survival - 0.78) < 1e-9);
  assert.ok(Math.abs(prestige.savingsRate - 0.12) < 1e-9);
  assert.ok(prestige.spendRate > health.spendRate && prestige.spendRate > frugal.spendRate);
  assert.ok(prestige.spendRate > 0.85 && prestige.spendRate < 0.91);
  assert.equal(prestige.income, 114000);
  assert.ok(prestige.income > health.income);
  const mid = pillarProfile({ h: 0.6, w: 0.2, f: 0.2 });
  assert.equal(mid.sector, "health");
  assert.ok(mid.survival > 0.78 && mid.survival < 0.92);
  const low = Math.min(health.savingsRate, frugal.savingsRate, prestige.savingsRate);
  const high = Math.max(health.savingsRate, frugal.savingsRate, prestige.savingsRate);
  assert.ok(mid.savingsRate > low && mid.savingsRate < high);
});

test("a guess within five scores 1", () => {
  assert.equal(guessPoint(23, 23), 1);
  assert.equal(guessPoint(28, 23), 1);
  assert.equal(guessPoint(18, 23), 1);
  assert.equal(guessPoint(29, 23), 0);
  assert.equal(guessPoint(null, 23), 0);
});

test("a corner's choices are the stated habits, and an interior dot blends them", () => {
  const health = choicePlan(CORNERS.health);
  const frugal = choicePlan(CORNERS.frugality);
  const prestige = choicePlan(CORNERS.prestige);
  assert.equal(health.study, STUDY.health);
  assert.equal(prestige.study, STUDY.prestige);
  assert.equal(frugal.study, STUDY.frugality);
  assert.equal(health.healthCover, 1);
  assert.equal(health.propertyCover, 1);
  assert.equal(frugal.healthCover, 0);
  assert.equal(prestige.propertyCover, 0);
  assert.equal(health.own, 0);
  assert.equal(frugal.own, 0);
  assert.equal(prestige.own, 1);
  assert.equal(frugal.course, 1);
  assert.equal(prestige.course, 0);
  assert.ok(prestige.stock > frugal.stock);
  assert.ok(prestige.stockShare > frugal.stockShare);
  const mid = choicePlan({ h: 0.5, w: 0.5, f: 0 });
  assert.ok(Math.abs(mid.study - (STUDY.health + STUDY.prestige) / 2) < 1e-9);
  assert.ok(Math.abs(mid.own - 0.5) < 1e-9);
  assert.ok(Math.abs(mid.healthCover - 0.5) < 1e-9);
});

test("sector survival follows the tables, and the chart rates add to one", () => {
  const expect = {
    health: 0.92,
    frugality: 0.85,
    prestige: 0.78,
  };
  for (const [name, point] of Object.entries(CORNERS)) {
    const table = hazardTable(point);
    const product = table.q.reduce((s, q) => s * (1 - q), 1);
    assert.ok(Math.abs(product - expect[name]) < 1e-9, `${name} ${product}`);
    assert.ok(Math.abs(survivalTarget(point) - expect[name]) < 1e-9);
  }
  const center = { h: 1 / 3, w: 1 / 3, f: 1 / 3 };
  const centerProduct = hazardTable(center).q.reduce((s, q) => s * (1 - q), 1);
  assert.ok(Math.abs(centerProduct - (0.92 + 0.85 + 0.78) / 3) < 1e-9, centerProduct);
  const life = playLife(CORNERS.frugality, 42);
  if (life.pay > 0) assert.ok(Math.abs(life.savingsRate + life.spendRate - 1) < 1e-9);
  const run = runPillar(CORNERS.prestige, 80, 9000);
  assert.ok(Math.abs(run.realized.savingsRate + run.realized.spendRate - 1) < 1e-9);
  const deadAges = run.lives.filter((row) => row.dead).map((row) => row.age);
  assert.ok(new Set(deadAges).size >= 5, `deaths should spread, saw ${deadAges.join(",")}`);
  assert.ok(run.realized.survival < 0.92 && run.realized.survival > 0.5);
});

test("the same seed replays, and health wins are not survival", () => {
  const once = runPillar(CORNERS.health, 40, 9000);
  const again = runPillar(CORNERS.health, 40, 9000);
  assert.equal(again.reached, once.reached);
  assert.equal(again.lives[4].age, once.lives[4].age);
  assert.equal(again.lives[4].cash, once.lives[4].cash);
  assert.equal(again.lives[4].salary > 0, true);
  const alive = once.lives.filter((life) => !life.dead).length;
  assert.notEqual(once.reached, alive);
  assert.ok(once.realized.survival > once.reached / 40);
  const other = runPillar(CORNERS.health, 40, 9131);
  assert.notEqual(other.lives[4].cashAt68, once.lives[4].cashAt68);
  const report = calibrate(4, 20);
  assert.equal(report.health.wins.length, 4);
  assert.ok(report.health.maxWins - report.health.minWins > 0, "health seeds should spread");
  assert.ok(report.health.meanWins < report.health.meanSurvival);
});
