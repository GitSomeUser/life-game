import assert from "node:assert/strict";
import test from "node:test";
import { seatMarks } from "../src/markers.mjs";

function cell(mark) {
  const half = (mark.size || 22) / 2;
  return {
    l: mark.homeX - half,
    r: mark.homeX + half,
    t: mark.homeY - half,
    b: mark.homeY + half,
  };
}

function overlaps(a, b) {
  return a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
}

test("markers stack at the death age and do not overlap", () => {
  const marks = [];
  const add = (age, n, yearPx, size, x0) => {
    for (let i = 0; i < n; i += 1) {
      const year = age + (i % 3) * 0.4;
      marks.push({
        age: year,
        px: x0 + (year - age) * yearPx,
        py: 500,
        seed: marks.length + 1,
        size,
        yearPx,
      });
    }
  };
  add(20, 1, 14, 24, 400);
  add(63, 4, 14, 24, 400 + (63 - 20) * 14);
  add(80, 12, 11, 16, 1100);
  add(83, 5, 11, 16, 1100 + 3 * 11);
  add(109, 5, 11, 16, 1100 + (109 - 80) * 11);
  seatMarks(marks);
  for (const mark of marks) {
    assert.ok(Math.abs(mark.homeX - mark.px) <= 3 * mark.yearPx + 0.6, `age ${mark.age} drifted`);
  }
  for (let i = 0; i < marks.length; i += 1) {
    for (let j = i + 1; j < marks.length; j += 1) {
      assert.equal(overlaps(cell(marks[i]), cell(marks[j])), false);
    }
  }
  const early = marks.find((mark) => mark.age < 22);
  assert.ok(early.homeX > 390 && early.homeX < 460);
});
