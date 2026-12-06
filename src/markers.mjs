// Seat grave markers in short columns on the path, at the age they died.
// A column stays within about three years of every life in it.
// Centers are `size` apart, so the drawn cells do not overlap.
// `labels` are clear rectangles ({x, y, hw, hh}) the markers must not enter.

export function ageBin(age) {
  const year = Math.max(18, age);
  if (year <= 68) return 18 + Math.floor((year - 18) / 3) * 3;
  return 68 + Math.floor((year - 68) / 3) * 3;
}

function overlaps(a, b) {
  return a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
}

function crowds(x, y, size, lab, pad) {
  return Math.abs(x - lab.x) < lab.hw + size / 2 + pad
    && Math.abs(y - lab.y) < lab.hh + size / 2 + pad;
}

export function seatMarks(marks, labels = []) {
  const bins = new Map();
  for (const mark of marks) {
    const key = ageBin(mark.age);
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(mark);
  }
  const columns = [...bins.values()].map((group) => {
    group.sort((a, b) => a.age - b.age || a.seed - b.seed);
    const mid = group[Math.floor((group.length - 1) / 2)];
    return {
      x: mid.px,
      y: mid.py,
      size: mid.size || 22,
      yearPx: mid.yearPx || 12,
      group,
    };
  }).sort((a, b) => a.x - b.x);

  const merged = [];
  for (const col of columns) {
    const prev = merged[merged.length - 1];
    const width = Math.max(col.size, prev?.size || 0) + 4;
    const limit = 3 * Math.min(col.yearPx, prev?.yearPx || col.yearPx);
    if (prev && col.x - prev.x < width) {
      const combined = [...prev.group, ...col.group];
      const anchor = combined.reduce((sum, mark) => sum + mark.px, 0) / combined.length;
      const fits = combined.every((mark) => Math.abs(mark.px - anchor) <= limit + 0.5);
      if (fits) {
        prev.group = combined;
        prev.x = anchor;
        prev.y = combined.reduce((sum, mark) => sum + mark.py, 0) / combined.length;
        prev.size = Math.max(prev.size, col.size);
        continue;
      }
      const shoved = prev.x + width;
      if (col.group.every((mark) => Math.abs(mark.px - shoved) <= limit + 0.5)) col.x = shoved;
    }
    merged.push({ ...col, group: [...col.group] });
  }

  const placed = [];
  const cell = (x, y, size) => {
    const half = size / 2;
    return { l: x - half, r: x + half, t: y - half, b: y + half };
  };
  const blocked = (x, y, size) => {
    const box = cell(x, y, size);
    if (placed.some((other) => overlaps(box, other))) return true;
    return labels.some((lab) => crowds(x, y, size, lab, 1));
  };

  for (const col of merged) {
    const { size } = col;
    const half = size / 2;
    const pitch = size + 6;
    const edge = 10;
    const step = size + 6;
    const sorted = [...col.group].sort((a, b) => a.age - b.age || a.seed - b.seed);
    const above = col.y - (edge + half);
    const near = labels.some((lab) => crowds(col.x, above, size, lab, 8));
    const perSlot = near ? 3 : 6;
    const slotCount = Math.max(1, Math.ceil(sorted.length / perSlot));
    const baseXs = [];
    for (let i = 0; i < slotCount; i += 1) {
      baseXs.push(col.x + (i - (slotCount - 1) / 2) * step);
    }
    sorted.forEach((mark) => {
      const limit = 3 * (mark.yearPx || col.yearPx) + 0.5;
      const sides = near ? [1] : [1, -1];
      const xs = new Set(baseXs);
      xs.add(mark.px);
      let best = null;
      let bestScore = Infinity;
      for (const raw of xs) {
        const x = Math.min(mark.px + limit, Math.max(mark.px - limit, raw));
        for (let row = 0; row < 8; row += 1) {
          for (const side of sides) {
            const y = col.y + side * (edge + half + row * pitch);
            if (y - half < 140 || y + half > 760) continue;
            if (blocked(x, y, size)) continue;
            const score = Math.abs(x - mark.px) * 2 + row * step + (side < 0 ? 4 : 0);
            if (score < bestScore) {
              bestScore = score;
              best = { x, y };
            }
          }
        }
      }
      if (!best) {
        let row = 0;
        let y = col.y + (edge + half);
        while (blocked(mark.px, y, size) && row < 14) {
          row += 1;
          y = col.y + (edge + half + row * pitch);
        }
        best = { x: mark.px, y };
      }
      mark.homeX = best.x;
      mark.homeY = best.y;
      placed.push(cell(best.x, best.y, size));
    });
  }
  return marks;
}
