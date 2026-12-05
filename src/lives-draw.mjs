import { closeness } from "./anchors.mjs";
import { drawMascot } from "./mascot.mjs";
import { GOLD_BOX, WHITE_BOX, groupBackdrop, packSlots } from "./arrival.mjs";
import { FOCUS } from "./span.mjs";
import {
  DIM, FAINT, FILL, GOLD, INK,
  clamp, ctx, drawBag, ease, eout, fig, lerp, pose, sstep, stroke, text, walkPath, circ,
} from "./noir.mjs";

function smoothPts(pts, n = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

const PATH = smoothPts([[400, 524], [680, 496], [960, 482], [1200, 494], [1400, 518]]);
export const WALK_AT = 5.4;
const GAP = 0.11;
const DUR = 13;
export const SCORE_AT = 30.8;
const AGES = [18, 30, 40, 50, 60, 68];
const FALL = "#8f7874";
const HX = [640, 300];
const WX = [980, 680];
const FX = [340, 680];
const LANES = 5;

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

function fitName(label, x, y, maxW, px, o = {}) {
  ctx.font = `400 ${px}px Didot, Georgia, serif`;
  const w = ctx.measureText(label).width;
  const size = w > maxW ? Math.max(14, Math.floor((px * maxW) / w)) : px;
  text(label, x, y, { ...o, font: `400 ${size}px Didot, Georgia, serif` });
}

function pct(n) { return `${Math.round(n * 100)}%`; }
function times(n) { return `${n.toFixed(1)}×`; }

function bandAt(frac, lane) {
  const spot = along(clamp(frac, 0.002, 0.998));
  const nx = -Math.sin(spot.ang);
  const ny = Math.cos(spot.ang);
  const off = (lane - 2) * 40;
  return {
    x: spot.x + nx * off,
    y: spot.y + ny * off,
    ang: spot.ang,
    nx, ny,
    px: spot.x,
    py: spot.y,
  };
}

function mini(p) {
  const cx = (HX[0] + WX[0] + FX[0]) / 3;
  const cy = (HX[1] + WX[1] + FX[1]) / 3;
  return [720 + (p[0] - cx) * 0.75, 460 + (p[1] - cy) * 0.75];
}


function drawProp(kind, x, y, alpha) {
  if (kind === "flower") {
    stroke([[x, y + 2], [x, y - 16]], { w: 2, c: "#6f8f72", seed: 3, a: 0.3, alpha });
    for (let i = 0; i < 5; i += 1) {
      const th = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      circ(x + Math.cos(th) * 8, y - 16 + Math.sin(th) * 8, 4.5, { c: INK, fill: "#d7c6b0", w: 1.2, seed: 4 + i, a: 0.2, alpha });
    }
    circ(x, y - 16, 3, { c: GOLD, fill: GOLD, w: 1.1, seed: 9, a: 0.2, alpha });
  } else if (kind === "bag") {
    drawBag(x, y, 26, { alpha, seed: 11 });
  } else if (kind === "pebble") {
    stroke([[x - 9, y + 2], [x - 3, y - 6], [x + 8, y - 1], [x + 3, y + 5], [x - 9, y + 2]], {
      close: true, w: 1.5, c: DIM, seed: 12, a: 0.4, alpha, fill: "#3a3834",
    });
    stroke([[x + 6, y + 1], [x + 9, y - 12], [x + 13, y - 2]], { w: 1.4, c: "#6f8f72", seed: 15, a: 0.35, alpha });
  } else if (kind === "medal") {
    stroke([[x - 6, y - 22], [x - 2, y - 8], [x + 2, y - 8], [x + 6, y - 22]], {
      close: true, w: 1.4, c: GOLD, seed: 13, a: 0.3, alpha, fill: "rgba(212,171,82,.55)",
    });
    circ(x, y, 9, { c: GOLD, fill: "#1a1814", w: 2, seed: 14, a: 0.3, alpha });
  }
}

function drawEstimate(t, row, alpha) {
  const a = alpha * eout(sstep(0.3, 1.1, t));
  if (a < 0.02) return;
  const verts = [HX, WX, FX].map(mini);
  stroke([...verts, verts[0]], { w: 2.6, c: INK, a: 0.7, seed: 8, alpha: a, f: eout(sstep(0.4, 1.4, t)) });
  const names = [
    [verts[0], "Health", 0, -28],
    [verts[1], row.rule?.pillar ? "Prestige" : "Profession", 0, 52],
    [verts[2], row.rule?.pillar ? "Frugality" : "Annuity", -14, 36],
  ];
  names.forEach(([p, name, dx, dy], i) => {
    text(name, p[0] + dx, p[1] + dy, {
      font: '400 30px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, align: i === 2 ? "right" : "center", alpha: a,
    });
  });
  const { h, w, f } = row.point;
  const dot = mini([h * HX[0] + w * WX[0] + f * FX[0], h * HX[1] + w * WX[1] + f * FX[1]]);
  circ(dot[0], dot[1], 12, { c: GOLD, fill: GOLD, w: 1.6, a: 0.4, seed: 14, alpha: a });
  const read = row.readout;
  const lines = row.rule?.pillar
    ? [
      ["To 68", pct(read.survival)],
      ["Savings rate", pct(read.savingsRate)],
      ["Income", `$${Math.round(read.income).toLocaleString("en-US")}`],
    ]
    : [
      ["To 68", pct(read.survival)],
      ["Savings rate", pct(read.savingsRate)],
      ["Median", times(read.median)],
      ["Spread", `${times(read.low)}–${times(read.high)}`],
    ];
  lines.forEach((line, i) => {
    const y = 250 + i * 128;
    text(line[0], 1080, y, {
      font: '400 36px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, alpha: a,
    });
    text(line[1], 1080, y + 64, { font: "400 72px Didot, Georgia, serif", c: INK, alpha: a });
  });
}

const GROUND_DROP = 96;
const GRAVE_S = 58;

function groundYAt(x) {
  let best = along(0);
  let bestD = Infinity;
  for (let i = 0; i <= 48; i += 1) {
    const p = along(i / 48);
    const d = Math.abs(p.x - x);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best.y + GROUND_DROP;
}

function placeGraves(marks) {
  const pitchY = 72;
  const gap = 52;
  const pad = 18;
  const feetMax = 828;
  const at = (age) => along(clamp((age - 18) / 50, 0, 1)).x;
  const x18 = at(18);
  const x68 = at(68);
  const mid = (x18 + x68) / 2;
  const placed = [];
  const ordered = [...marks].sort((a, b) => a.age - b.age || a.pathX - b.pathX || a.seed - b.seed);
  for (const mark of ordered) {
    const lo = Math.max(x18 + pad, at(mark.age - 3));
    const hi = Math.min(x68 - pad, at(mark.age + 3));
    const home = clamp(at(mark.age), Math.min(lo, hi), Math.max(lo, hi));
    const xs = [];
    for (let step = 0; step <= 4; step += 1) {
      for (const dir of step === 0 ? [0] : [-1, 1]) {
        const x = home + dir * step * gap;
        if (x >= lo - 0.5 && x <= hi + 0.5) xs.push(clamp(x, lo, hi));
      }
    }
    const hits = (x, y) => placed.some((p) => Math.abs(p.x - x) < gap - 4 && Math.abs(p.y - y) < pitchY - 8);
    let chosen = null;
    for (let row = 0; row < 6 && !chosen; row += 1) {
      for (const x of xs) {
        const y = groundYAt(x) + row * pitchY;
        if (y > feetMax || hits(x, y)) continue;
        chosen = { x, y };
        break;
      }
    }
    if (!chosen) {
      const base = groundYAt(home);
      const rows = 5;
      const pitch = Math.min(pitchY, (feetMax - base) / (rows - 1));
      for (let row = 0; row < rows && !chosen; row += 1) {
        const y = base + row * pitch;
        if (!hits(home, y)) chosen = { x: home, y };
      }
      if (!chosen) chosen = { x: home, y: Math.min(base, feetMax) };
    }
    placed.push(chosen);
    mark.homeX = chosen.x;
    mark.homeY = chosen.y;
    mark.side = chosen.x <= mid ? 1 : -1;
  }
}

function drawCone(origin, aim, alpha) {
  if (alpha < 0.02) return;
  const du = [aim[0] - origin[0], aim[1] - origin[1]];
  const dist = Math.hypot(du[0], du[1]) || 1;
  const u = [du[0] / dist, du[1] / dist];
  const n = [-u[1], u[0]];
  const far = [aim[0] + u[0] * 20, aim[1] + u[1] * 20];
  const w = 120;
  const poly = [
    [origin[0] + n[0] * 6, origin[1] + n[1] * 6],
    [far[0] + n[0] * w, far[1] + n[1] * w],
    [far[0] - n[0] * w, far[1] - n[1] * w],
    [origin[0] - n[0] * 6, origin[1] - n[1] * 6],
  ];
  ctx.save();
  ctx.globalAlpha *= alpha;
  const g = ctx.createRadialGradient(aim[0], aim[1], 12, aim[0], aim[1], 170);
  g.addColorStop(0, "rgba(255,220,140,0.72)");
  g.addColorStop(0.4, "rgba(255,196,100,0.28)");
  g.addColorStop(1, "rgba(255,196,100,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  poly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function applyCamera(t, lead) {
  const z = 1.015 + 0.035 * sstep(WALK_AT, SCORE_AT, t);
  const drift = lead ? (lead.x - 860) * 0.1 : 0;
  const bob = 8 * Math.sin(t * 0.32);
  ctx.translate(820, 520);
  ctx.scale(z, z);
  ctx.translate(-820 - drift, -520 + bob);
}

export function drawRun(t, row) {
  const n = row.run.lives.length;
  const lives = row.run.lives;
  const guessA = eout(sstep(0.4, 1.2, t));
  const typed = ease(sstep(1.2, 4.2, t));
  const askA = guessA * (1 - sstep(4.4, 5.3, t));
  const short = row.rule ? row.rule.short : "10×";
  fitName(row.name || `Team ${row.team}`, 72, 78, 420, 52, { c: GOLD, alpha: guessA });
  text(`${n} lives`, 72, 114, {
    font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: guessA, track: "0.16em",
  });
  text(`How many clear ${short}?`, 72, 164, {
    font: '400 26px "Avenir Next", "Helvetica Neue", sans-serif',
    c: "#d6d1c6", alpha: askA,
  });
  if (typed > 0.02) {
    const shownGuess = String(Math.max(1, Math.round(row.guess * typed)));
    text(shownGuess, 72, 248, {
      font: "400 80px Didot, Georgia, serif", c: INK, alpha: Math.min(1, typed * 2),
    });
    text("guessed", 72, 286, {
      font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, alpha: Math.min(1, typed * 2), track: "0.16em",
    });
  }
  const est = 1 - sstep(4.4, 5.6, t);
  if (est > 0.02 && row.readout) drawEstimate(t, row, est);

  const pillar = row.rule?.pillar || null;
  const yay = (life) => (pillar === "health" ? !life.dead : life.clear);
  const goldPack = packSlots(lives.filter((life) => !life.dead && yay(life)).length, GOLD_BOX, 62);
  const whitePack = packSlots(lives.filter((life) => !life.dead && !yay(life)).length, WHITE_BOX, 44);
  let lead = null;
  let leadFrac = 0;
  let clear = 0;
  let goldCount = 0;
  let whiteCount = 0;
  let fallen = 0;
  const walking = [];
  const standing = [];
  const deadMarks = [];
  lives.forEach((life, i) => {
    const t0 = WALK_AT + i * GAP;
    if (t < t0) return;
    const since = t - t0;
    const frac = clamp(since / DUR);
    const lane = i % LANES;
    const fallAt = life.dead ? clamp((life.age - 18) / 50, 0.06, 0.96) : 2;
    const appear = sstep(t0, t0 + 0.25, t);
    if (life.dead && frac >= fallAt) {
      const sunk = ease(clamp((frac - fallAt) / 0.1));
      const spot = bandAt(fallAt, lane);
      const stumble = sunk < 0.55;
      deadMarks.push({
        sunk,
        s: GRAVE_S,
        seed: 20 + i,
        u: fallAt * 8,
        st: stumble ? 0.2 : 1,
        alpha: appear * (0.86 + (1 - sunk) * 0.1),
        lean: stumble ? Math.sin(t * 14 + i) * 0.1 : 0,
        flail: stumble,
        rot: stumble ? Math.sin(t * 16 + i) * 0.16 : 0,
        prop: !pillar ? null : pillar === "health" ? "flower" : pillar === "frugality" ? (life.clear ? "bag" : "pebble") : (life.clear ? "medal" : null),
        showProp: sunk > 0.62,
        age: life.age,
        pathX: spot.px,
        pathY: spot.py,
      });
      if (sunk > 0.55) fallen += 1;
      if (life.clear && sunk > 0.55) clear += 1;
      return;
    }
    if (!life.dead && since >= DUR) {
      const prize = yay(life);
      const slot = prize ? goldPack.slots[goldCount] : whitePack.slots[whiteCount];
      if (life.clear) clear += 1;
      if (prize) goldCount += 1;
      else whiteCount += 1;
      const from = bandAt(0.995, lane);
      const settle = ease(clamp((since - DUR) / 0.7));
      const pop = settle > 0.05 && settle < 0.95 ? 1 + 0.1 * Math.sin(settle * Math.PI) : 1;
      const jump = pillar === "health" && prize ? Math.abs(Math.sin(t * 7 + i)) * Math.min(16, Math.max(10, slot.s * 0.35)) : 0;
      const y = from.y + (slot.y - from.y) * settle - jump;
      const hat = y - slot.s * 1.08;
      standing.push({
        x: from.x + (slot.x - from.x) * settle,
        y: hat < 108 ? y + (108 - hat) : y,
        s: slot.s * (prize ? pop : 1),
        seed: 20 + i,
        gold: prize,
        alpha: appear,
      });
      return;
    }
    const spot = bandAt(Math.min(frac, 0.995), lane);
    if (frac >= leadFrac) {
      leadFrac = frac;
      lead = spot;
    }
    walking.push({
      x: spot.x, y: spot.y, s: 78, seed: 20 + i,
      u: frac * 9, st: 0.12, alpha: appear, rot: 0,
      bills: pillar === "prestige",
    });
  });
  placeGraves(deadMarks);

  ctx.save();
  applyCamera(t, lead);
  const pathA = eout(sstep(4.6, 6.2, t));
  const ledgeA = sstep(WALK_AT + DUR - 0.4, WALK_AT + DUR + 1.2, t);
  const goldFrame = groupBackdrop(goldPack, GOLD_BOX);
  if (ledgeA > 0.02 && goldFrame) {
    stroke([[goldFrame.l, goldFrame.t], [goldFrame.r, goldFrame.t], [goldFrame.r, goldFrame.b], [goldFrame.l, goldFrame.b]], {
      close: true, fill: "rgba(212,171,82,0.1)", noStroke: true, seed: 12, alpha: ledgeA,
    });
    stroke([[goldFrame.l, goldFrame.b], [goldFrame.r, goldFrame.b]], { w: 2.4, c: GOLD, a: 0.6, seed: 13, alpha: ledgeA });
  } else if (ledgeA > 0.02) {
    const mid = (GOLD_BOX.l + GOLD_BOX.r) / 2;
    stroke([[mid - 120, GOLD_BOX.b], [mid + 120, GOLD_BOX.b]], { w: 2.4, c: GOLD, a: 0.6, seed: 13, alpha: ledgeA });
  }
  const whiteA = sstep(20, 26, t);
  const whiteFrame = groupBackdrop(whitePack, WHITE_BOX, 8);
  if (whiteA > 0.02 && whiteFrame) {
    stroke([[whiteFrame.l, whiteFrame.b], [whiteFrame.r, whiteFrame.b]], { w: 1.4, c: FAINT, a: 0.45, seed: 16, alpha: whiteA * 0.55 });
  }
  stroke(PATH, { w: 2.6, c: GOLD, a: 0.85, seed: 4, f: pathA, alpha: 0.9 });
  const ground = [];
  for (let i = 0; i <= 28; i += 1) {
    const p = along(i / 28);
    ground.push([p.x, p.y + GROUND_DROP]);
  }
  stroke(ground, { w: 1.5, c: FAINT, a: 0.4, seed: 5, f: pathA, alpha: 0.55 });
  AGES.forEach((age) => {
    const p = along((age - 18) / 50);
    const show = sstep(5.2, 6.4, t);
    stroke([[p.x, p.y - 16], [p.x, p.y + 8]], { w: 1.3, c: FAINT, seed: age, a: 0.35, alpha: show });
    text(String(age), p.x, p.y - 26, {
      font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, align: "center", alpha: show,
    });
  });
  deadMarks.forEach((mark) => {
    const settled = mark.sunk > 0.94;
    const x = lerp(mark.pathX, mark.homeX, mark.sunk);
    const y = lerp(mark.pathY + 6, mark.homeY, mark.sunk);
    if (settled) {
      stroke([[x - 20, y + 1], [x + 20, y + 1]], { w: 2, c: FAINT, seed: 40 + mark.seed, a: 0.45, alpha: mark.alpha });
    }
    fig({
      x, y, s: mark.s, dir: 1, u: mark.u, st: settled ? 1 : mark.st, seed: mark.seed,
      rot: settled ? 0 : mark.rot, lean: settled ? 0 : mark.lean, alpha: mark.alpha,
      armF: !settled && mark.flail ? pose.flailF : undefined,
      armB: !settled && mark.flail ? pose.flailB : undefined,
      c: FALL, band: FALL, fill: FILL,
    });
    if (!mark.prop || !mark.showProp) return;
    const lean = mark.side > 0 ? 1 : -1;
    const prop = mark.prop === "bag"
      ? [x + lean * 18, y - mark.s * 0.22]
      : mark.prop === "pebble"
        ? [x + lean * 16, y - 2]
        : mark.prop === "medal"
          ? [x + lean * 4, y - mark.s * 0.48]
          : [x + lean * 16, y - mark.s * 0.5];
    drawProp(mark.prop, prop[0], prop[1], mark.alpha);
  });
  walking.forEach((coat) => {
    fig({
      x: coat.x, y: coat.y, s: coat.s, dir: 1, u: coat.u, st: coat.st, seed: coat.seed,
      alpha: coat.alpha, c: INK, band: INK, fill: FILL,
    });
  });
  if (lead && pathA > 0.2) {
    const origin = [lead.x - 8, lead.y - 150];
    const aim = [lead.x + 18, lead.y - 24];
    drawCone(origin, aim, sstep(WALK_AT, WALK_AT + 0.5, t) * (1 - sstep(24, 28, t)));
  }
  standing.forEach((coat) => {
    fig({
      x: coat.x, y: coat.y, s: coat.s, dir: 1, u: 0, st: 1, seed: coat.seed,
      alpha: coat.alpha * (coat.gold ? 1 : 0.6), c: coat.gold ? GOLD : INK, band: coat.gold ? GOLD : INK, fill: FILL,
    });
  });
  const tossed = walking.filter((coat) => coat.bills).sort((a, b) => b.x - a.x).slice(0, 12);
  tossed.forEach((coat, i) => {
    const fade = coat.alpha * (1 - i / 12);
    if (fade < 0.04) return;
    const bx = clamp(coat.x - 20, 80, 1480);
    const by = clamp(coat.y - 22, 120, 820);
    stroke(
      [[bx - 11, by - 6], [bx + 11, by - 6], [bx + 11, by + 6], [bx - 11, by + 6]],
      { close: true, w: 1.2, c: GOLD, seed: 80 + i, a: 0.25, alpha: fade, fill: "rgba(212,171,82,.18)" },
    );
    text("$", bx, by + 4, {
      font: "400 11px Didot, Georgia, serif", c: GOLD, align: "center", alpha: fade,
    });
  });
  ctx.restore();

  const countA = sstep(WALK_AT, WALK_AT + 0.6, t);
  text(String(clear), 72, 390, { font: "400 72px Didot, Georgia, serif", c: GOLD, alpha: countA });
  text(`cleared ${short}`, 72, 424, {
    font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: countA, track: "0.14em",
  });
  text(String(fallen), 72, 492, { font: "400 44px Didot, Georgia, serif", c: FALL, alpha: countA });
  text("fallen", 72, 522, {
    font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: countA, track: "0.14em",
  });

  const sum = eout(sstep(SCORE_AT, SCORE_AT + 1.4, t));
  if (sum < 0.02) return;
  const points = row.rule?.pillar ? (row.points || 0) : closeness(row.guess, row.run.reached);
  const shown = row.rule?.pillar ? points : Math.round(points * sum);
  const total = row.blair + shown;
  text(`${row.run.reached} of ${n}`, 72, 590, {
    font: "400 44px Didot, Georgia, serif", c: GOLD, alpha: sum,
  });
  text(String(shown), 72, 652, { font: "400 48px Didot, Georgia, serif", c: INK, alpha: sum });
  text(row.rule?.pillar ? "scored this round" : "closeness", 72, 678, {
    font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: sum, track: "0.12em",
  });
  text(String(total), 72, 730, { font: "400 48px Didot, Georgia, serif", c: GOLD, alpha: sum });
  text("total score", 72, 756, {
    font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: sum, track: "0.12em",
  });
  const crest = drawMascot(72, 820, 48);
  text(`Blair ${row.blair}`, 84 + crest, 812, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, alpha: sum,
  });
}

export function drawPodium(t, rows) {
  const a = sstep(0.2, 0.9, t);
  const crest = drawMascot(80, 128, 72);
  text("Blair  +  Life$pan+", 108 + crest, 110, { font: "400 48px Didot, Georgia, serif", c: INK, alpha: a });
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
    const figure = step.rank === 1 ? 118 : 96;
    fig({
      x: step.x, y: top, s: figure, dir: 1, st: 1, seed: 30 + row.team,
      band: GOLD, alpha: show, fill: FILL,
    });
    fitName(row.name || `Team ${row.team}`, step.x, top - figure * 1.16, 230, 28, {
      c: INK, align: "center", alpha: show,
    });
    text(String(row.total), step.x, floor - 28, {
      font: "400 40px Didot, Georgia, serif", c: GOLD, align: "center", alpha: show,
    });
  });
  const rest = ranked.slice(3);
  const pitch = rest.length <= 3 ? 420 : 1280 / (rest.length - 1);
  const half = Math.min(90, pitch / 2 - 10);
  rest.forEach((row, i) => {
    const x = rest.length <= 3 ? 200 + i * 340 : 160 + i * pitch;
    const show = eout(sstep(1.2 + i * 0.15, 1.8 + i * 0.15, t));
    const low = 860;
    const top = low - 64;
    stroke(
      [[x - half, top], [x + half, top], [x + half, low], [x - half, low]],
      { close: true, fill: FILL, w: 1.8, c: FAINT, seed: 20 + i, f: show },
    );
    fig({ x, y: top, s: 74, dir: 1, st: 1, seed: 40 + row.team, alpha: show, fill: FILL });
    fitName(row.name || `Team ${row.team}`, x, top - 92, Math.min(200, pitch - 16), 22, {
      c: DIM, align: "center", alpha: show,
    });
    text(String(row.total), x, low - 18, {
      font: "400 32px Didot, Georgia, serif", c: GOLD, align: "center", alpha: show,
    });
  });
}

export { FOCUS };
