import { closeness } from "./anchors.mjs";
import { FOCUS } from "./span.mjs";
import {
  DIM, FAINT, FILL, GOLD, INK, MONEYC,
  clamp, ease, eout, fig, sstep, stroke, text, walkPath,
} from "./noir.mjs";

const PATH = [[240, 620], [520, 560], [880, 470], [1220, 390], [1500, 330]];
const WALK0 = 5.4;
const GAP = 0.16;
const DUR = 14;
const AGES = [18, 30, 40, 50, 60, 68];

function pathLength(pts) {
  let d = 0;
  for (let i = 1; i < pts.length; i += 1) {
    d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return d;
}

const SPEED = pathLength(PATH) / DUR;

function along(frac) {
  const held = walkPath(PATH, frac * DUR, 0, SPEED, 28);
  return held;
}

export function drawRun(t, row) {
  const n = row.run.lives.length;
  const guessA = eout(sstep(0.4, 1.2, t));
  const typed = ease(sstep(1.2, 4.2, t));
  const pathA = eout(sstep(4.6, 6.2, t));
  text(`Team ${row.team}`, 90, 86, { font: "400 56px Didot, Georgia, serif", c: GOLD, alpha: guessA });
  text("100 lives", 90, 128, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: guessA, track: "0.18em",
  });
  text("How many clear 10×?", 90, 188, {
    font: '400 28px "Avenir Next", "Helvetica Neue", sans-serif',
    c: "#d6d1c6", alpha: guessA * (1 - sstep(4.4, 5.2, t)),
  });
  if (typed > 0.02) {
    text(String(Math.max(1, Math.round(row.guess * typed))), 90, 268, {
      font: "400 84px Didot, Georgia, serif", c: INK, alpha: Math.min(1, typed * 2),
    });
  }

  stroke(PATH, { w: 2.2, c: GOLD, a: 0.6, seed: 4, f: pathA, alpha: 0.85 });
  AGES.forEach((age) => {
    const p = along((age - 18) / 50);
    const show = sstep(5.2, 6.4, t);
    stroke([[p.x, p.y - 10], [p.x, p.y + 10]], { w: 1.4, c: FAINT, seed: age, a: 0.4, alpha: show });
    text(String(age), p.x, p.y + 36, {
      font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, align: "center", alpha: show,
    });
  });

  let clear = 0;
  let gone = 0;
  row.run.lives.forEach((life, i) => {
    const t0 = WALK0 + i * GAP;
    if (t < t0) return;
    const frac = clamp((t - t0) / DUR);
    const fallAt = life.dead ? clamp((life.age - 18) / 50, 0.08, 0.96) : 2;
    const falling = life.dead && frac >= fallAt;
    const fall = falling ? ease(clamp((frac - fallAt) / 0.08)) : 0;
    if (falling && fall > 0.85) gone += 1;
    if (!life.dead && frac >= 1 && life.clear) clear += 1;
    if (falling && fall > 0.98) return;
    if (!life.dead && frac >= 1 && !life.clear) return;
    let x;
    let y;
    let rot = 0;
    let s = 26;
    const lit = life.clear && (frac >= 1 || frac > 0.82);
    if (!life.dead && frac >= 1 && life.clear) {
      const k = clear - 1;
      x = 160 + (k % 12) * 108;
      y = 800 - Math.floor(k / 12) * 46;
      s = 36;
    } else {
      const spot = along(Math.min(frac, 0.995));
      x = spot.x;
      y = spot.y + fall * 110;
      rot = fall * 1.15;
    }
    fig({
      x, y, s, dir: 1, u: frac >= 1 ? 0 : frac * 8, st: frac >= 1 || fall > 0.2 ? 1 : 0.15,
      seed: 20 + i, rot,
      alpha: (1 - Math.min(fall, 0.98)) * sstep(t0, t0 + 0.3, t),
      band: lit ? GOLD : INK,
      c: falling ? MONEYC : lit ? GOLD : INK,
      fill: FILL,
    });
  });

  const countA = sstep(WALK0, WALK0 + 0.6, t);
  text(String(clear), 90, 430, { font: "400 84px Didot, Georgia, serif", c: GOLD, alpha: countA });
  text("cleared 10×", 90, 468, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: countA, track: "0.14em",
  });
  text(String(gone), 90, 540, { font: "400 48px Didot, Georgia, serif", c: MONEYC, alpha: countA });
  text("gone", 90, 572, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: countA, track: "0.14em",
  });

  const sum = eout(sstep(36.2, 37.6, t));
  if (sum < 0.02) return;
  const points = closeness(row.guess, row.run.reached);
  const shown = Math.round(points * sum);
  text(`${row.run.reached} of ${n}`, 1040, 108, {
    font: "400 56px Didot, Georgia, serif", c: GOLD, alpha: sum,
  });
  text(`Guessed ${row.guess}`, 1040, 152, {
    font: '400 28px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, alpha: sum,
  });
  text(`Blair ${row.blair}  +  ${shown}`, 1040, 196, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, alpha: sum,
  });
  text(String(shown), 1040, 268, { font: "400 64px Didot, Georgia, serif", c: INK, alpha: sum });
  text("closeness", 1040, 302, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: sum, track: "0.16em",
  });
}

export function drawPodium(t, rows) {
  const a = sstep(0.2, 0.9, t);
  text("Blair  +  Life$pan+", 96, 110, { font: "400 48px Didot, Georgia, serif", c: INK, alpha: a });
  const ranked = rows.map((row, i) => ({ ...row, i })).sort((p, q) => q.total - p.total || p.team - q.team);
  const steps = [
    { x: 800, h: 280, rank: 1 },
    { x: 460, h: 190, rank: 2 },
    { x: 1140, h: 150, rank: 3 },
  ];
  const floor = 640;
  steps.forEach((step) => {
    const row = ranked[step.rank - 1];
    if (!row) return;
    const top = floor - step.h;
    const show = eout(sstep(0.3 + step.rank * 0.15, 1.1 + step.rank * 0.15, t));
    stroke(
      [[step.x - 110, top], [step.x + 110, top], [step.x + 110, floor], [step.x - 110, floor]],
      { close: true, fill: FILL, w: 2.2, c: step.rank === 1 ? GOLD : INK, seed: 10 + step.rank, f: show },
    );
    text(String(step.rank), step.x, top + 64, {
      font: "400 48px Didot, Georgia, serif", c: step.rank === 1 ? GOLD : DIM, align: "center", alpha: show,
    });
    fig({
      x: step.x, y: top, s: step.rank === 1 ? 78 : 64, dir: 1, st: 1, seed: 30 + row.team,
      band: GOLD, alpha: show, fill: FILL,
    });
    text(`Team ${row.team}`, step.x, top - (step.rank === 1 ? 108 : 92), {
      font: "400 28px Didot, Georgia, serif", c: INK, align: "center", alpha: show,
    });
    text(String(row.total), step.x, floor - 28, {
      font: "400 40px Didot, Georgia, serif", c: GOLD, align: "center", alpha: show,
    });
  });
  ranked.slice(3).forEach((row, i) => {
    const x = 260 + i * 420;
    const show = eout(sstep(1.2 + i * 0.15, 1.8 + i * 0.15, t));
    const low = 860;
    const top = low - 64;
    stroke(
      [[x - 90, top], [x + 90, top], [x + 90, low], [x - 90, low]],
      { close: true, fill: FILL, w: 1.8, c: FAINT, seed: 20 + i, f: show },
    );
    fig({ x, y: top, s: 48, dir: 1, st: 1, seed: 40 + row.team, alpha: show, fill: FILL });
    text(`Team ${row.team}`, x, top - 70, {
      font: "400 22px Didot, Georgia, serif", c: DIM, align: "center", alpha: show,
    });
    text(String(row.total), x, low - 18, {
      font: "400 32px Didot, Georgia, serif", c: GOLD, align: "center", alpha: show,
    });
  });
}

export { FOCUS };
