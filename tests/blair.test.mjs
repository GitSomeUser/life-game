import assert from "node:assert/strict";
import test from "node:test";
import { ANCHORS } from "../src/anchors.mjs";
import { DEMO_TEAMS, scoreTeam } from "../src/blair.mjs";

test("each demo team scores the four answers, and the bonus stays inside 5 percent", () => {
  const totals = DEMO_TEAMS.map((team) => scoreTeam(team));
  assert.equal(totals[0].parts.annuity.total, 125);
  assert.equal(totals[1].parts.annuity.total, 125);
  assert.equal(totals[1].parts.annuity.points, 100);
  assert.ok(totals[2].parts.annuity.bonus === 25);
  assert.equal(totals[3].parts.annuity.bonus, 0);
  assert.ok(totals[3].parts.annuity.points >= 99);
  assert.equal(totals[4].parts.annuity.bonus, 0);
  assert.equal(totals[5].parts.annuity.bonus, 0);
  assert.equal(totals[5].parts.annuity.points, 0);
  for (const scored of totals) {
    const sum = ["insurance", "savingsFuture", "savingsPresent", "annuity"]
      .reduce((n, key) => n + scored.parts[key].total, 0);
    assert.equal(scored.total, sum);
  }
  assert.equal(ANCHORS.annuity, 180768);
});
