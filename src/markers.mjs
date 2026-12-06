// Seat grave markers in short columns on the path, at the age they died.
// A column shares one x, within about three years of every life in it.
// Centers are `size` apart, so the drawn cells do not overlap.

export function ageBin(age) {
  const year = Math.max(18, age);
  if (year <= 68) return 18 + Math.floor((year - 18) / 3) * 3;
  return 68 + Math.floor((year - 68) / 3) * 3;
}

export function seatMarks(marks) {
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

  for (const col of merged) {
    const { size } = col;
    const half = size / 2;
    const pitch = size + 6;
    const edge = 8;
    const cap = 6;
    const sorted = [...col.group].sort((a, b) => a.age - b.age || a.seed - b.seed);
    const chunks = [];
    for (let i = 0; i < sorted.length; i += cap) chunks.push(sorted.slice(i, i + cap));
    const step = size + 6;
    const span = (chunks.length - 1) * step;
    chunks.forEach((chunk, index) => {
      let x = col.x + (index - (chunks.length - 1) / 2) * step;
      const limit = 3 * col.yearPx;
      if (chunk.some((mark) => Math.abs(mark.px - x) > limit + 0.5)) x = col.x;
      const rows = Math.ceil(chunk.length / 2);
      const room = Math.max(40, Math.min(col.y - 150, 750 - col.y));
      const need = edge + half + Math.max(0, rows - 1) * pitch;
      const used = need > room ? Math.max(size * 0.72, (room - edge - half) / Math.max(1, rows - 1)) : pitch;
      chunk.forEach((mark, k) => {
        const side = k % 2 === 0 ? 1 : -1;
        const row = Math.floor(k / 2);
        mark.homeX = x;
        mark.homeY = col.y + side * (edge + half + row * used);
      });
    });
  }
  return marks;
}
