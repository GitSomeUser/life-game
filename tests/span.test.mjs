import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { closeness } from "../src/anchors.mjs";
import { REVEALS } from "../src/blair.mjs";
import { buildRound, DEMO_GUESSES, FOCUS } from "../src/span.mjs";

const spec = JSON.parse(readFileSync(new URL("../spec/accumulation.json", import.meta.url), "utf8"));

test("insurance and savings state the line, and the annuity stays a bad deal", () => {
  const line = (parts) => parts.filter((part) => part.t).map((part) => part.t).join("");
  assert.equal(line(REVEALS.insurance), "Pay less than $23,138: good deal. More: bad deal.");
  assert.equal(line(REVEALS.savings), "A lump sum today above $153,725 beats saving $10,000 a year.");
  assert.equal(REVEALS.annuity, undefined);
});

test("a team's hundred lives score closeness against the run", () => {
  const round = buildRound(spec, 100, 10);
  const focus = round[FOCUS];
  assert.equal(round.length, 6);
  assert.equal(focus.team, 2);
  assert.equal(focus.run.lives.length, 100);
  assert.equal(focus.run.reached, 23);
  assert.equal(focus.run.dead, 5);
  assert.equal(focus.guess, DEMO_GUESSES[FOCUS]);
  assert.equal(focus.points, closeness(30, 23));
  assert.equal(focus.total, focus.blair + focus.points);
  assert.ok(focus.run.lives.every((life) => !life.clear || !life.dead));
  assert.ok(focus.run.lives.filter((life) => life.clear).every((life) => life.ratio >= 10));
});
