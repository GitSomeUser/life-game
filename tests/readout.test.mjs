import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { spotReadout } from "../src/lives.mjs";

const spec = JSON.parse(readFileSync(new URL("../spec/accumulation.json", import.meta.url), "utf8"));

test("a spot readout is survival to 68, a savings rate, and the spread of the multiple", () => {
  const readout = spotReadout(spec, { h: 1 / 3, w: 1 / 3, f: 1 / 3 });
  assert.ok(readout.survival > 0.5 && readout.survival < 1);
  assert.ok(Math.abs(readout.savingsRate - 0.4) < 0.02);
  assert.ok(readout.low <= readout.median && readout.median <= readout.high);
  assert.equal(readout.multiple, 10);
  assert.ok(readout.median > 0);
});
