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

test("a stack beside a tick label stays off the label and spreads", () => {
  const marks = [];
  for (let i = 0; i < 7; i += 1) {
    marks.push({
      age: 60 + i * 0.15,
      px: 800 + i * 0.4,
      py: 500,
      seed: i + 1,
      size: 24,
      yearPx: 12,
    });
  }
  const label = { x: 800, y: 464, hw: 18, hh: 16 };
  seatMarks(marks, [label]);
  const xs = new Set();
  for (const mark of marks) {
    const half = 12;
    const hit = Math.abs(mark.homeX - label.x) < label.hw + half - 0.5
      && Math.abs(mark.homeY - label.y) < label.hh + half - 0.5;
    assert.equal(hit, false, `age ${mark.age} covers the label`);
    assert.ok(Math.abs(mark.homeX - mark.px) <= 3 * mark.yearPx + 0.6);
    assert.ok(mark.homeY > 500, "the stack sits below the label");
    xs.add(Math.round(mark.homeX));
  }
  assert.ok(xs.size >= 2, "a tower of seven spreads within three years");
  for (let i = 0; i < marks.length; i += 1) {
    for (let j = i + 1; j < marks.length; j += 1) {
      assert.equal(overlaps(cell(marks[i]), cell(marks[j])), false);
    }
  }
});
