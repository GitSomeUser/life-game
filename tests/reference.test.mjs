import assert from "node:assert/strict";
import test from "node:test";
import { referenceCount } from "../src/reference.mjs";
import { worksheet } from "../src/reference.mjs";

const corners = {
  health: { h: 1, w: 0, f: 0 },
  frugality: { h: 0, w: 0, f: 1 },
  prestige: { h: 0, w: 1, f: 0 },
};

test("the worksheet multiple is not the success bar", () => {
  const health = worksheet(corners.health);
  const frugal = worksheet(corners.frugality);
  const prestige = worksheet(corners.prestige);
  assert.equal(health.kind, "savings");
  assert.equal(prestige.kind, "spending");
  assert.ok(Math.abs(health.multiple - 8.05) < 0.2);
  assert.ok(Math.abs(frugal.multiple - 5.72) < 0.2);
  assert.ok(Math.abs(prestige.multiple - 33.4) < 0.4);
  assert.notEqual(Math.round(health.multiple), health.bar);
  assert.notEqual(Math.round(frugal.multiple), frugal.bar);
  assert.notEqual(Math.round(prestige.multiple), prestige.bar);
});

test("reading the bar is not the many-seed count", () => {
  for (const [sector, point] of Object.entries(corners)) {
    const sheet = worksheet(point);
    const atWork = referenceCount(sector, sheet.multiple);
    const atBar = referenceCount(sector, sheet.bar);
    assert.ok(Math.abs(atWork - atBar) >= 8, `${sector} ${atWork} vs ${atBar}`);
  }
  assert.ok(Math.abs(referenceCount("health", 8.05) - 63) <= 6);
  assert.ok(Math.abs(referenceCount("frugality", 5.72) - 55) <= 6);
  assert.ok(Math.abs(referenceCount("prestige", 33.4) - 24) <= 6);
});
