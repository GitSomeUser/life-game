import assert from "node:assert/strict";
import test from "node:test";
import {
  ARRIVAL_BOB, GOLD_BOX, MARGIN, STAGE_H, STAGE_W, WHITE_BOX,
  figureBounds, packSlots, screenOf,
} from "../src/arrival.mjs";

function onStage(slot, label) {
  const bounds = figureBounds(slot);
  for (const bob of [-ARRIVAL_BOB, 0, ARRIVAL_BOB]) {
    const corners = [[bounds.l, bounds.t], [bounds.r, bounds.t], [bounds.l, bounds.b], [bounds.r, bounds.b]];
    for (const [x, y] of corners) {
      const [sx, sy] = screenOf(x, y, { bob });
      assert.ok(sx >= MARGIN - 0.5 && sx <= STAGE_W - MARGIN + 0.5, `${label} x ${sx.toFixed(1)}`);
      assert.ok(sy >= MARGIN - 0.5 && sy <= STAGE_H - MARGIN + 0.5, `${label} y ${sy.toFixed(1)}`);
    }
  }
}

test("arrival groups stay on screen for every gold count", () => {
  for (const gold of [0, 5, 50, 86, 100]) {
    const white = 100 - gold;
    const coats = packSlots(gold, GOLD_BOX, 54);
    const rest = packSlots(white, WHITE_BOX, 36);
    assert.equal(coats.slots.length, gold);
    assert.equal(rest.slots.length, white);
    coats.slots.forEach((slot, i) => onStage(slot, `gold ${gold} #${i}`));
    rest.slots.forEach((slot, i) => onStage(slot, `white ${white} #${i}`));
    if (gold >= 50) assert.ok(coats.s < 54, `gold ${gold} should shrink, s=${coats.s}`);
    if (gold > 0 && gold <= 23) assert.equal(coats.s, 54);
  }
});
