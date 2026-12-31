import { closeness } from "./anchors.mjs";
import { averageLine, calcSheet, dollarMultiple, estimateLine, goalMark, metricName } from "./calc.mjs";
import { averageCurve, choiceAverages, closingLine, meanCashByAge, studentCalc, successMarkers } from "./ending.mjs";
import { podiumPlaces } from "./class.mjs";
import { drawMascot } from "./mascot.mjs";
import { seatMarks } from "./markers.mjs";
import { GOLD_BOX, WHITE_BOX, groupBackdrop, packSlots } from "./arrival.mjs";
import { FOCUS } from "./span.mjs";
import {
  DIM, FAINT, FILL, GOLD, INK,
  backOut, clamp, ctx, drawBag, ease, eout, fig, lerp, pose, sstep, stroke, text, walkPath, circ,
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

const MAIN = smoothPts([[340, 548], [520, 468], [700, 536], [840, 456], [920, 512]]);
const TAIL_END = 112;
const TAIL = smoothPts([MAIN[MAIN.length - 1], [1120, 468], [1320, 528], [1500, 486]]);
export const WALK_AT = 5.4;
const GAP = 0.11;
const DUR = 13;
export const SCORE_AT = 30.8;
const AGES = [18, 30, 40, 50, 60, 68];
const TAIL_AGES = [80, 100, 110];
const FALL = "#8f7874";
const HX = [640, 300];
const WX = [980, 680];
const FX = [340, 680];
const LANES = 3;
const LANE_PITCH = 50;

function pathLength(pts) {
  let d = 0;
  for (let i = 1; i < pts.length; i += 1) {
    d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return d;
}

const MAIN_SPEED = pathLength(MAIN) / DUR;
const TAIL_SPEED = pathLength(TAIL);
const MAIN_YEAR = Math.abs(MAIN[MAIN.length - 1][0] - MAIN[0][0]) / 50;
const TAIL_YEAR = Math.abs(TAIL[TAIL.length - 1][0] - TAIL[0][0]) / (TAIL_END - 68);

function alongMain(frac) {
  return walkPath(MAIN, frac * DUR, 0, MAIN_SPEED, 28);
}

function alongTail(frac) {
  return walkPath(TAIL, frac, 0, TAIL_SPEED, 28);
}

export function graveAge(life, pillar) {
  if (pillar === "health") return life.dead ? life.age : null;
  return life.finalAge || life.age || 68;
}

export function trackOf(age) {
  if (age == null) return null;
  if (age <= 68) return { tail: false, f: clamp((age - 18) / 50, 0, 1) };
  return { tail: true, f: clamp((age - 68) / (TAIL_END - 68), 0, 1) };
}

function along(frac) {
  return alongMain(frac);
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
  const off = (lane - (LANES - 1) / 2) * LANE_PITCH;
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


function drawProp(kind, x, y, alpha, grow = 1, size = 24) {
  const g = Math.max(0.02, grow);
  const s = size * g;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 30, s / 30);
  if (kind === "flower") {
    stroke([[0, 10], [0, -8]], { w: 2, c: "#6f8f72", seed: 3, a: 0.8, alpha });
    for (let i = 0; i < 5; i += 1) {
      const th = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      circ(Math.cos(th) * 8, -8 + Math.sin(th) * 8, 4.5, { c: INK, fill: "#d7c6b0", w: 1.2, seed: 4 + i, a: 0.7, alpha });
    }
    circ(0, -8, 3, { c: GOLD, fill: GOLD, w: 1.1, seed: 9, a: 0.6, alpha });
  } else if (kind === "bag") {
    drawBag(0, 13, 26, { alpha, seed: 11 });
  } else if (kind === "pebble") {
    stroke([[-8, 4], [-2, -6], [8, -2], [3, 6], [-8, 4]], {
      close: true, w: 1.6, c: DIM, seed: 12, a: 0.7, alpha, fill: "#3a3834",
    });
  } else if (kind === "rock") {
    stroke([[-12, 5], [-7, -8], [2, -11], [13, -2], [9, 7], [-12, 5]], {
      close: true, w: 1.7, c: DIM, seed: 16, a: 0.8, alpha, fill: "#2e2c28",
    });
  } else if (kind === "blade") {
    stroke([[-4, 2], [-6, -10], [-8, -18]], { w: 1.5, c: "#6f8f72", seed: 17, a: 0.7, alpha, smooth: true });
    stroke([[0, 2], [1, -12], [0, -24]], { w: 1.6, c: "#6f8f72", seed: 18, a: 0.8, alpha, smooth: true });
    stroke([[4, 2], [7, -9], [9, -16]], { w: 1.4, c: "#6f8f72", seed: 19, a: 0.7, alpha, smooth: true });
  } else if (kind === "heart") {
    const pts = [];
    for (let i = 0; i <= 24; i += 1) {
      const th = (i / 24) * Math.PI * 2;
      const hx = 16 * Math.sin(th) ** 3;
      const hy = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th));
      pts.push([hx * 0.85, hy * 0.85]);
    }
    stroke(pts, { w: 2, c: "#e0604f", seed: 21, a: 0.5, alpha, fill: "rgba(224,96,79,.85)", close: true, smooth: true });
  } else if (kind === "bank") {
    stroke([[-16, -4], [0, -18], [16, -4]], { w: 1.6, c: INK, seed: 30, a: 0.5, alpha, fill: FILL });
    stroke([[-14, -4], [14, -4], [14, 12], [-14, 12]], {
      close: true, w: 1.4, c: GOLD, seed: 31, a: 0.45, alpha, fill: "rgba(212,171,82,.35)",
    });
  } else if (kind === "medal") {
    stroke([[-6, -12], [-2, 0], [2, 0], [6, -12]], {
      close: true, w: 1.6, c: GOLD, seed: 13, a: 0.8, alpha, fill: "rgba(212,171,82,.7)",
    });
    circ(0, 4, 9, { c: GOLD, fill: "#1a1814", w: 2.2, seed: 14, a: 0.8, alpha });
  }
  ctx.restore();
}

function drawGrass(x, ground, alpha, grow, seed) {
  const g = Math.max(0.4, grow);
  for (let i = 0; i < 5; i += 1) {
    const n = (seed * 17 + i * 13) % 11;
    const h = (42 + n * 1.6 + (i % 2 ? 10 : 0)) * g;
    const lean = ((seed * 3 + i * 5) % 11) - 5;
    const x0 = x + (i - 2) * 4.5;
    stroke([
      [x0, ground + 1],
      [x0 + lean * 0.35, ground - h * 0.55],
      [x0 + lean, ground - h],
    ], { w: 2.6, c: i % 2 ? "#9dce86" : "#7fbf6a", seed: 40 + seed + i, a: 0.35, alpha, smooth: true });
  }
}

function missKind(seed) {
  return ["pebble", "rock", "blade"][seed % 3];
}

function drawEstimate(t, row, alpha) {
  const a = alpha * eout(sstep(0.3, 1.1, t));
  if (a < 0.02) return;
  const verts = [HX, WX, FX].map(mini);
  stroke([...verts, verts[0]], { w: 2.6, c: INK, a: 0.7, seed: 8, alpha: a });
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
  const sheet = row.sheet;
  const lines = sheet
    ? [
      ["Average income", dollars(sheet.income)],
      ["Average savings", dollars(sheet.savings)],
      ["Survive to 68", pct(sheet.survive)],
      ["Retirement", `${Math.round(sheet.years)} years`],
      ["Interest", `${(sheet.rate * 100).toFixed(1)}%`],
      ["Current score", String(row.current ?? 0)],
      ["Total score", String(row.total ?? 0)],
    ]
    : row.rule?.pillar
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
  const pitch = sheet ? 78 : 128;
  const valueSize = sheet ? 36 : 72;
  lines.forEach((line, i) => {
    const y = (sheet ? 150 : 250) + i * pitch;
    text(line[0], 1080, y, {
      font: `400 ${sheet ? 22 : 36}px "Avenir Next", "Helvetica Neue", sans-serif`,
      c: DIM, alpha: a,
    });
    text(line[1], 1080, y + (sheet ? 32 : 64), {
      font: `400 ${valueSize}px Didot, Georgia, serif`, c: INK, alpha: a,
    });
  });
}

function dollars(n) {
  const v = Math.round(n || 0);
  const sign = v < 0 ? "-" : "";
  return `${sign}$${Math.abs(v).toLocaleString("en-US")}`;
}

const LANE_DROP = 22;

function spotOn(track, lane) {
  const spot = track.tail ? alongTail(track.f) : alongMain(track.f);
  const nx = -Math.sin(spot.ang);
  const ny = Math.cos(spot.ang);
  const off = (lane - (LANES - 1) / 2) * LANE_PITCH;
  return {
    x: spot.x + nx * off,
    y: spot.y + ny * off,
    ang: spot.ang,
    nx, ny,
    px: spot.x,
    py: spot.y,
  };
}

function stumbleOf(frac, seed) {
  const hit = (center) => {
    const d = Math.abs(frac - center);
    if (d > 0.055) return 0;
    return Math.cos((d / 0.055) * Math.PI * 0.5);
  };
  const k = Math.max(hit(0.33 + (seed % 5) * 0.008), hit(0.71 + (seed % 4) * 0.01));
  return { dip: k * 16, lean: k * 0.2, drag: k * 0.55 };
}

function propFor(pillar, life, seed) {
  if (pillar === "health") return "flower";
  if (pillar === "frugality") return life.clear ? "bag" : missKind(seed);
  if (pillar === "prestige") return life.clear ? "medal" : null;
  return null;
}

export function frameCamera(t, lead) {
  const z = 1.015 + 0.035 * sstep(WALK_AT, SCORE_AT, t);
  const drift = lead ? (lead.x - 860) * 0.1 : 0;
  const bob = 8 * Math.sin(t * 0.32);
  return { z, drift, bob };
}

export function toStage(x, y, cam) {
  return [(x - 820 - cam.drift) * cam.z + 820, (y - 520 + cam.bob) * cam.z + 520];
}

function applyCamera(t, lead) {
  const cam = frameCamera(t, lead);
  ctx.translate(820, 520);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-820 - cam.drift, -520 + cam.bob);
}

function tickZones(tail) {
  const zones = [];
  AGES.forEach((age) => {
    const p = alongMain((age - 18) / 50);
    zones.push({ x: p.x, y: p.y - 36, hw: 18, hh: 16 });
  });
  if (!tail) return zones;
  TAIL_AGES.forEach((age) => {
    const p = alongTail(clamp((age - 68) / (TAIL_END - 68), 0, 1));
    zones.push({ x: p.x, y: p.y - 30, hw: 20, hh: 14 });
  });
  return zones;
}

function seatDead(marks, tail) {
  seatMarks(marks, tickZones(tail));
}

export function drawRun(t, row) {
  const n = row.run.lives.length;
  const lives = row.run.lives;
  const guessA = eout(sstep(0.05, 0.45, t));
  const typed = ease(sstep(1.2, 4.2, t));
  const askA = guessA * (1 - sstep(4.4, 5.3, t));
  const short = row.rule ? row.rule.short : "10×";
  const question = row.ask || `How many clear ${short}?`;
  fitName(row.name || `Group ${row.team}`, 72, 78, 420, 52, { c: GOLD, alpha: guessA });
  text(`${n} lives`, 72, 114, {
    font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: guessA, track: "0.16em",
  });
  if (!row.hideAsk) {
    text(question, 72, 164, {
      font: '400 26px "Avenir Next", "Helvetica Neue", sans-serif',
      c: "#d6d1c6", alpha: askA,
    });
  }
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
  const boxed = pillar === "health" || !pillar;
  const yay = (life) => Boolean(life.clear);
  const goldPack = packSlots(lives.filter((life) => !life.dead && yay(life)).length, GOLD_BOX, 54);
  const whitePack = packSlots(lives.filter((life) => boxed && !life.dead && !yay(life)).length, WHITE_BOX, 36);
  let lead = null;
  let leadFrac = 0;
  let clear = 0;
  let goldCount = 0;
  let whiteCount = 0;
  let fallen = 0;
  const walking = [];
  const standing = [];
  const deadMarks = [];
  const bills = [];
  lives.forEach((life, i) => {
    const t0 = WALK_AT + i * GAP;
    if (t < t0) return;
    const since = t - t0;
    const lane = i % LANES;
    const late = pillar === "frugality" || pillar === "prestige";
    const rawAge = late ? (life.finalAge || life.age || 68) : (life.dead ? life.age : null);
    const age = pillar === "health" && rawAge != null ? Math.min(rawAge, 68) : rawAge;
    const track = trackOf(age);
    const onTail = Boolean(track?.tail);
    const fallFrac = track && !track.tail ? track.f : 1;
    const tailDur = onTail ? 0.15 + track.f * 0.7 : 0;
    const sinkAt = late || life.dead ? (onTail ? DUR + tailDur : fallFrac * DUR) : Infinity;
    const past = since >= sinkAt;
    const appear = sstep(t0, t0 + 0.25, t);
    if (pillar === "prestige" && !past) {
      [0.22, 0.48, 0.74].forEach((drop, k) => {
        if (life.dead && drop > fallFrac) return;
        const at = t0 + drop * DUR;
        const ageOut = (t - at) / 2.1;
        if (t < at || ageOut >= 1) return;
        const spot = bandAt(drop, lane);
        const arc = Math.sin(Math.min(1, (t - at) / 0.4) * Math.PI) * 22;
        bills.push({ x: spot.x - 8, y: spot.y - 28 - arc, alpha: appear * (1 - ageOut), seed: 80 + i * 3 + k });
      });
    }
    if (past && (life.dead || onTail || !boxed)) {
      const sunk = ease(clamp((since - sinkAt) / 0.55));
      const spot = onTail ? spotOn(track, lane) : bandAt(fallFrac, lane);
      const trip = stumbleOf(onTail ? 0 : fallFrac, i);
      const prop = propFor(pillar, life, i);
      deadMarks.push({
        sunk,
        seed: 20 + i,
        age: age ?? 68,
        u: (onTail ? 1 : fallFrac) * 8,
        alpha: appear,
        lean: (1 - sunk) * (0.35 + trip.lean),
        rot: (1 - sunk) * Math.sin(t * 9 + i) * 0.2,
        flail: sunk < 0.7,
        prop,
        size: onTail ? 16 : 24,
        yearPx: onTail ? TAIL_YEAR : MAIN_YEAR,
        px: spot.px,
        py: spot.py,
        pathX: spot.x,
        pathY: spot.y,
      });
      const counted = eout(clamp((sunk - 0.35) / 0.4));
      if (life.dead) fallen += counted;
      if (life.clear) clear += counted;
      return;
    }
    if (boxed && !life.dead && since >= DUR) {
      const prize = yay(life);
      const slot = prize ? goldPack.slots[goldCount] : whitePack.slots[whiteCount];
      if (life.clear) clear += eout(clamp((since - DUR) / 0.45));
      if (prize) goldCount += 1;
      else whiteCount += 1;
      const from = bandAt(0.995, lane);
      const settle = ease(clamp((since - DUR) / 0.7));
      const jump = prize ? Math.abs(Math.sin((t + i) * 6.5)) * 16 * settle : 0;
      const y = from.y + (slot.y - from.y) * settle - jump;
      const hat = y - slot.s * 1.08;
      standing.push({
        x: from.x + (slot.x - from.x) * settle,
        y: hat < 108 ? y + (108 - hat) : y,
        s: slot.s,
        seed: 20 + i,
        gold: prize,
        alpha: appear,
        cheer: prize && settle > 0.85,
      });
      return;
    }
    let spot;
    let frac;
    if (onTail && since >= DUR) {
      const u = clamp((since - DUR) / tailDur);
      frac = 1;
      spot = spotOn({ tail: true, f: u * track.f }, lane);
    } else {
      frac = clamp(since / DUR, 0, fallFrac);
      spot = bandAt(Math.min(frac, 0.995), lane);
    }
    const trip = stumbleOf(frac, i);
    if (frac >= leadFrac) {
      leadFrac = frac;
      lead = { x: spot.x, y: spot.y + trip.dip, s: 40 };
    }
    walking.push({
      x: spot.x,
      y: spot.y + trip.dip,
      s: 40,
      seed: 20 + i,
      u: frac * 9,
      st: 0.08 + trip.drag,
      alpha: appear,
      lean: trip.lean,
      ground: (x) => spot.py + (x - spot.px) * Math.tan(spot.ang || 0),
    });
  });
  deadMarks.forEach((mark) => {
    mark.homeX = mark.pathX;
    mark.homeY = mark.pathY;
  });
  seatDead(deadMarks.filter((mark) => mark.prop), pillar === "frugality" || pillar === "prestige");

  ctx.save();
  applyCamera(t, lead);
  const pathA = eout(sstep(4.6, 6.2, t));
  const showTail = pillar === "frugality" || pillar === "prestige";
  const ledgeA = boxed ? sstep(WALK_AT + DUR - 0.4, WALK_AT + DUR + 1.2, t) : 0;
  const goldFrame = boxed ? groupBackdrop(goldPack, GOLD_BOX) : null;
  if (ledgeA > 0.02 && goldFrame) {
    stroke([[goldFrame.l, goldFrame.t], [goldFrame.r, goldFrame.t], [goldFrame.r, goldFrame.b], [goldFrame.l, goldFrame.b]], {
      close: true, fill: "rgba(212,171,82,0.1)", noStroke: true, seed: 12, alpha: ledgeA,
    });
    stroke([[goldFrame.l, goldFrame.b], [goldFrame.r, goldFrame.b]], { w: 2.4, c: GOLD, a: 1.1, seed: 13, alpha: ledgeA });
  } else if (ledgeA > 0.02) {
    const mid = (GOLD_BOX.l + GOLD_BOX.r) / 2;
    stroke([[mid - 120, GOLD_BOX.b], [mid + 120, GOLD_BOX.b]], { w: 2.4, c: GOLD, a: 1.1, seed: 13, alpha: ledgeA });
  }
  const whiteA = boxed ? sstep(20, 26, t) : 0;
  const whiteFrame = boxed ? groupBackdrop(whitePack, WHITE_BOX, 8) : null;
  if (whiteA > 0.02 && whiteFrame) {
    stroke([[whiteFrame.l, whiteFrame.b], [whiteFrame.r, whiteFrame.b]], { w: 1.4, c: FAINT, a: 0.8, seed: 16, alpha: whiteA * 0.55 });
  }
  stroke(MAIN, { w: 2.6, c: GOLD, a: 1.1, seed: 4, f: pathA, alpha: 0.9 });
  if (showTail) stroke(TAIL, { w: 1.6, c: GOLD, a: 0.9, seed: 6, f: pathA, alpha: 0.28 });
  AGES.forEach((age) => {
    const p = alongMain((age - 18) / 50);
    const show = sstep(5.2, 6.4, t);
    stroke([[p.x, p.y - 16], [p.x, p.y + 8]], { w: 1.3, c: FAINT, seed: age, a: 0.6, alpha: show });
    text(String(age), p.x, p.y - 26, {
      font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, align: "center", alpha: show,
    });
  });
  if (showTail) {
    TAIL_AGES.forEach((age) => {
      const p = alongTail(clamp((age - 68) / (TAIL_END - 68), 0, 1));
      const show = sstep(5.6, 6.8, t) * 0.7;
      stroke([[p.x, p.y - 12], [p.x, p.y + 6]], { w: 1.2, c: FAINT, seed: age, a: 0.5, alpha: show });
      text(String(age), p.x, p.y - 20, {
        font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif',
        c: DIM, align: "center", alpha: show,
      });
    });
  }
  deadMarks.forEach((mark) => {
    const body = 1 - mark.sunk;
    if (body > 0.04) {
      fig({
        x: lerp(mark.pathX, mark.homeX, mark.sunk),
        y: lerp(mark.pathY, mark.homeY + 10, mark.sunk),
        s: lerp(58, 16, mark.sunk),
        dir: 1,
        u: mark.u,
        st: 0.35 + mark.sunk * 0.65,
        seed: mark.seed,
        rot: mark.rot,
        lean: mark.lean,
        alpha: mark.alpha * body,
        armF: mark.flail ? pose.flailF : undefined,
        armB: mark.flail ? pose.flailB : undefined,
        c: FALL,
        band: FALL,
        fill: FILL,
      });
    }
    if (!mark.prop || mark.sunk < 0.4) return;
    const grow = backOut(clamp((mark.sunk - 0.4) / 0.45));
    drawProp(mark.prop, mark.homeX, mark.homeY, mark.alpha, grow, mark.size);
  });
  walking.forEach((coat) => {
    fig({
      x: coat.x, y: coat.y, s: coat.s, dir: 1, u: coat.u, st: coat.st, seed: coat.seed,
      alpha: coat.alpha, lean: coat.lean, c: INK, band: INK, fill: FILL,
    });
  });
  standing.forEach((coat) => {
    fig({
      x: coat.x, y: coat.y, s: coat.s, dir: 1, u: coat.cheer ? t * 0.4 : 0, st: 1, seed: coat.seed,
      alpha: coat.alpha * (coat.gold ? 1 : 0.62),
      c: coat.gold ? GOLD : INK,
      band: coat.gold ? GOLD : INK,
      fill: FILL,
      armF: coat.cheer ? pose.cheerF : undefined,
      armB: coat.cheer ? pose.cheerB : undefined,
    });
  });
  bills.forEach((bill) => {
    stroke(
      [[bill.x - 11, bill.y - 6], [bill.x + 11, bill.y - 6], [bill.x + 11, bill.y + 6], [bill.x - 11, bill.y + 6]],
      { close: true, w: 1.2, c: GOLD, seed: bill.seed, a: 0.6, alpha: bill.alpha, fill: "rgba(212,171,82,.18)" },
    );
    text("$", bill.x, bill.y + 4, {
      font: "400 11px Didot, Georgia, serif", c: GOLD, align: "center", alpha: bill.alpha,
    });
  });
  ctx.restore();

  const countA = sstep(WALK_AT, WALK_AT + 0.6, t);
  text(String(Math.round(clear)), 72, 390, { font: "400 72px Didot, Georgia, serif", c: GOLD, alpha: countA });
  text(row.ask ? "succeeded" : `cleared ${short}`, 72, 424, {
    font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: countA, track: "0.14em",
  });
  text(String(Math.round(fallen)), 72, 492, { font: "400 44px Didot, Georgia, serif", c: FALL, alpha: countA });
  text("fallen", 72, 522, {
    font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM, alpha: countA, track: "0.14em",
  });

  const sum = eout(sstep(SCORE_AT, SCORE_AT + 1.4, t));
  if (sum < 0.02) return lead;
  if (row.holdScore) {
    text(`${Math.round(row.run.reached * sum)} of ${n}`, 72, 590, {
      font: "400 44px Didot, Georgia, serif", c: GOLD, alpha: sum,
    });
    text("succeeded", 72, 628, {
      font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, alpha: sum, track: "0.12em",
    });
    return lead;
  }
  const points = row.rule?.pillar ? (row.points || 0) : closeness(row.guess, row.run.reached);
  const shown = Math.round((row.rule?.pillar ? points : points) * sum);
  const total = row.blair + (row.rule?.pillar ? Math.round(points * sum) : shown);
  text(`${Math.round(row.run.reached * sum)} of ${n}`, 72, 590, {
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
  text(`Practice ${row.blair}`, 84 + crest, 812, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, alpha: sum,
  });
  return lead;
}

function ordinal(n) {
  const suffix = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${suffix[(v - 20) % 10] || suffix[v] || suffix[0]}`;
}

function rigidBox(x0, y0, x1, y1, o) {
  stroke([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], {
    close: true, fill: FILL, a: 0.55, q: 8, ...o,
  });
}

function drawStep(group, step, t) {
  if (!group?.length) return;
  const n = group.length;
  const gap = n > 2 ? 96 : 120;
  const span = Math.max(220, 80 + n * gap);
  const top = step.floor - step.h;
  const show = eout(sstep(0.3 + step.place * 0.15, 1.1 + step.place * 0.15, t));
  const gold = step.place === 1;
  rigidBox(step.x - span / 2, top, step.x + span / 2, step.floor, {
    w: 2.2, c: gold ? GOLD : INK, seed: 10 + step.place, f: show,
  });
  text(String(step.place), step.x, top + 70, {
    font: "400 48px Didot, Georgia, serif", c: gold ? GOLD : DIM, align: "center", alpha: show,
  });
  text(String(group[0].total), step.x, step.floor - 28, {
    font: "400 40px Didot, Georgia, serif", c: GOLD, align: "center", alpha: show,
  });
  const pulse = gold ? 1 + Math.sin(t * 4) * 0.045 : 1;
  group.forEach((row, i) => {
    const x = step.x + (i - (n - 1) / 2) * gap;
    const figure = (gold ? 112 : 92) * pulse;
    fig({
      x, y: top, s: figure, dir: 1, st: 1, seed: 30 + row.team,
      band: GOLD, alpha: show, fill: FILL,
    });
    fitName(row.name || `Team ${row.team}`, x, top - figure * 1.05, gap - 8, 26, {
      c: INK, align: "center", alpha: show,
    });
  });
}

export function drawPodium(t, rows) {
  const a = sstep(0.2, 0.9, t);
  const crest = drawMascot(80, 128, 72);
  text("Practice  +  Life$pan+", 108 + crest, 110, { font: "400 48px Didot, Georgia, serif", c: INK, alpha: a });
  const ranked = podiumPlaces(rows);
  const byPlace = new Map();
  ranked.forEach((row) => {
    if (!byPlace.has(row.place)) byPlace.set(row.place, []);
    byPlace.get(row.place).push(row);
  });
  const floor = 620;
  const steps = [
    { x: 800, h: 250, place: 1, floor },
    { x: 430, h: 180, place: 2, floor },
    { x: 1170, h: 140, place: 3, floor },
  ];
  steps.forEach((step) => drawStep(byPlace.get(step.place), step, t));
  const rest = ranked.filter((row) => row.place > 3);
  const places = [];
  rest.forEach((row) => {
    const last = places[places.length - 1];
    if (last && last.place === row.place) last.rows.push(row);
    else places.push({ place: row.place, rows: [row] });
  });
  const pitch = places.length <= 1 ? 0 : Math.min(340, 1100 / (places.length - 1));
  places.forEach((group, i) => {
    const x = places.length === 1 ? 800 : 250 + i * pitch;
    const show = eout(sstep(1.2 + i * 0.12, 1.8 + i * 0.12, t));
    const low = 748;
    const top = low - 58;
    const half = Math.max(70, 36 + group.rows.length * 48);
    rigidBox(x - half, top, x + half, low, { w: 1.6, c: FAINT, seed: 20 + group.place, f: show });
    group.rows.forEach((row, k) => {
      const fx = x + (k - (group.rows.length - 1) / 2) * 84;
      fig({ x: fx, y: top, s: 46, dir: 1, st: 1, seed: 40 + row.team, alpha: show, fill: FILL });
      fitName(row.name || `Team ${row.team}`, fx, top - 50, 120, 18, {
        c: DIM, align: "center", alpha: show,
      });
    });
    text(ordinal(group.place), x, top + 26, {
      font: "400 26px Didot, Georgia, serif", c: DIM, align: "center", alpha: show,
    });
    text(String(group.rows[0].total), x, low - 12, {
      font: "400 18px Didot, Georgia, serif", c: GOLD, align: "center", alpha: show,
    });
  });
  if (!byPlace.get(1)?.length) return null;
  return { x: 800, y: floor - 250 - 36 };
}

function curvePoints(curve, xOf, yOf) {
  return traceCurve(curve, xOf, yOf, 0).pts;
}

// One continuous stroke. Cash above the cap rides the top edge, and the first
// year of each excursion is a tick for the off-chart legend.
function traceCurve(curve, xOf, yOf, cap) {
  const pts = [];
  const marks = [];
  let lastAge = -1;
  let riding = false;
  for (const point of curve || []) {
    if (point.age < 18 || point.age > 100) continue;
    if (point.age === lastAge) continue;
    lastAge = point.age;
    const cash = Math.max(0, point.cash || 0);
    const over = cap > 0 && cash > cap;
    pts.push([xOf(point.age), yOf(over ? cap : cash)]);
    if (over && !riding) marks.push(xOf(point.age));
    riding = over;
  }
  return { pts, marks };
}

function peakCap(curves) {
  const peaks = [];
  for (const curve of curves) {
    let peak = 0;
    for (const point of curve || []) peak = Math.max(peak, point.cash || 0);
    if (peak > 0) peaks.push(peak);
  }
  if (!peaks.length) return 1;
  const sorted = peaks.slice().sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * 0.95) - 1));
  return Math.max(sorted[idx], 1);
}

function drawAxisLabels(xOf, alpha) {
  [18, 40, 68, 100].forEach((age) => {
    const x = xOf(age);
    const y = 736;
    const label = String(age);
    ctx.save();
    ctx.font = "400 20px Didot, Georgia, serif";
    const width = ctx.measureText(label).width;
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = "rgba(8,8,10,0.94)";
    ctx.fillRect(x - width / 2 - 10, y - 20, width + 20, 28);
    ctx.restore();
    text(label, x, y, {
      font: "400 20px Didot, Georgia, serif", c: INK, align: "center", alpha,
    });
  });
}

function layoutOf(curves, cap) {
  let maxCash = cap || 1;
  if (!cap) {
    for (const curve of curves) {
      for (const point of curve || []) maxCash = Math.max(maxCash, point.cash || 0);
    }
  }
  const xOf = (age) => 140 + ((age - 18) / 82) * 1240;
  const yOf = (cash) => 690 - (Math.min(maxCash, Math.max(0, cash)) / maxCash) * 430;
  return { xOf, yOf, maxCash };
}

function pointAt(curve, age) {
  if (!curve?.length) return 0;
  let best = curve[0];
  for (const point of curve) {
    if (Math.abs(point.age - age) < Math.abs(best.age - age)) best = point;
  }
  return best.cash || 0;
}

function traceOpen(curve, xOf, yOf) {
  const pts = [];
  let lastAge = -1;
  for (const point of curve || []) {
    if (point.age < 18 || point.age > 100) continue;
    if (point.age === lastAge) continue;
    lastAge = point.age;
    pts.push([xOf(point.age), yOf(point.cash || 0)]);
  }
  return pts;
}

function fitScale(values) {
  let min = 0;
  let max = 1;
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const span = Math.max(1, max - min);
  const pad = span * 0.08;
  const lo = min - (min < 0 ? pad : 0);
  const hi = max + pad;
  const xOf = (age) => 168 + ((age - 18) / 82) * 1160;
  const yOf = (cash) => 660 - ((cash - lo) / (hi - lo)) * 460;
  return { xOf, yOf, lo, hi };
}

function dollarTick(n) {
  const sign = n < 0 ? "−" : "";
  const v = Math.abs(n);
  if (v >= 1000000) {
    const millions = v / 1000000;
    const body = Math.abs(millions - Math.round(millions)) < 0.05 ? String(Math.round(millions)) : millions.toFixed(1);
    return `${sign}$${body}M`;
  }
  if (v >= 1000) return `${sign}$${Math.round(v / 1000)}k`;
  return `${sign}$${Math.round(v)}`;
}

function tickValues(lo, hi, step) {
  const ticks = [];
  let i = Math.ceil(lo / step - 1e-9);
  for (; i * step <= hi + step * 1e-6 && ticks.length < 8; i += 1) {
    const n = Math.abs(i) < 1e-6 ? 0 : i * step;
    if (n < lo - step * 0.02 || n > hi + step * 0.001) continue;
    ticks.push(n);
  }
  return ticks;
}

function stepNiceness(step) {
  const pow = 10 ** Math.floor(Math.log10(step));
  const mantissa = step / pow;
  const rank = [1, 2, 2.5, 4, 5, 1.5, 3, 6, 8, 10];
  const found = rank.findIndex((value) => Math.abs(value - mantissa) < 1e-6);
  return found < 0 ? 20 : found;
}

function dollarTicks(lo, hi) {
  const span = Math.max(hi - lo, 1);
  const pow = 10 ** Math.floor(Math.log10(span / 4));
  const mantissas = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const steps = mantissas.flatMap((m) => [m * pow / 10, m * pow]);
  let best = null;
  for (const step of steps) {
    const ticks = tickValues(lo, hi, step);
    if (ticks.length < 4 || ticks.length > 5) continue;
    const score = stepNiceness(step) + (ticks.length === 5 ? 0 : 2);
    if (!best || score < best.score) best = { step, score, ticks };
  }
  const ticks = best ? best.ticks.slice() : tickValues(lo, hi, pow);
  const step = best ? best.step : pow;
  if (lo < -step * 0.15 && !ticks.some((tick) => tick < -1) && ticks.length < 6) ticks.unshift(lo);
  return ticks;
}

function drawDollarScale(xOf, yOf, lo, hi, alpha) {
  const x0 = xOf(18);
  const x1 = xOf(100);
  dollarTicks(lo, hi).forEach((value) => {
    const y = yOf(value);
    stroke([[x0, y], [x1, y]], { w: 1, c: FAINT, a: 0, seed: 3, alpha: alpha * 0.45 });
    text(dollarTick(value), x0 - 12, y + 5, {
      font: "400 16px Didot, Georgia, serif", c: INK, align: "right", alpha,
    });
  });
  text("Dollars", 56, 148, {
    font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha,
  });
}

function drawGoalLine(xOf, y, mark, dollars, alpha) {
  const x0 = xOf(18);
  const x1 = xOf(100);
  stroke([[x0, y], [x1, y]], { w: 6, c: "#08080a", a: 0, seed: 8, alpha: 0.9 });
  stroke([[x0, y], [x1, y]], { w: 2.6, c: "#ffe7a3", a: 0, seed: 8, alpha });
  const label = `${mark}×  $${dollars}`;
  const font = "400 18px Didot, Georgia, serif";
  ctx.save();
  ctx.font = font;
  const width = ctx.measureText(label).width;
  ctx.restore();
  const lx = x0 + 10;
  const ly = y - 20;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = "rgba(8,8,10,0.94)";
  ctx.fillRect(lx - 8, ly - 16, width + 16, 26);
  ctx.restore();
  text(label, lx, ly, { font, c: "#ffe7a3", alpha });
}

function drawLifeScene(t, row, options) {
  const scene = options.scene;
  const a = scene === "flash" ? 1 : sstep(0.05, 0.4, t);
  const lives = row.run?.lives || [];
  const sector = row.rule?.pillar || "health";
  const curves = lives.map((life) => life.curve || []);
  const markers = successMarkers(sector, lives);
  const sheet = row.point ? calcSheet(row.point) : null;
  const mark = goalMark(sector);
  const threshold = sheet ? mark * sheet.start : null;
  const answer = Number(row.worked);
  const values = [];
  curves.forEach((curve) => curve.forEach((point) => values.push(point.cash || 0)));
  markers.forEach((item) => values.push(item.value));
  if (threshold != null) values.push(threshold);
  if (Number.isFinite(answer)) values.push(answer);
  const { xOf, yOf, lo, hi } = fitScale(values);
  fitName(row.name || `Group ${row.team}`, 72, 72, 520, 44, { c: GOLD, alpha: a });
  const caption = scene === "reveal" ? "The result" : "One hundred lives";
  text(caption, 72, 112, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a, track: "0.12em",
  });
  const ground = yOf(0);
  text("Age (years)", xOf(100) - 8, 778, {
    font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "right", alpha: a,
  });
  drawDollarScale(xOf, yOf, lo, hi, a);
  const drawn = scene === "flash" ? eout(sstep(0.15, 2.2, t)) : 1;
  const flashing = scene === "flash" && t >= 2.2;
  const revealAge = scene === "reveal" ? Math.max(0, Number(options.revealAge) || 0) : 0;
  const faded = scene === "reveal" ? Math.max(0, 1 - revealAge / 10) : 1;
  const lineAlpha = scene === "reveal"
    ? 0.42 * faded
    : flashing
      ? 0.28 + 0.72 * Math.abs(Math.sin(t * 5))
      : Math.max(a, 0.85);
  if (lineAlpha > 0.03) {
    curves.forEach((curve, i) => {
      const pts = traceOpen(curve, xOf, yOf);
      if (pts.length > 1) {
        stroke(pts, {
          w: 1.35, c: "#f7f4ee", a: 0.15, seed: 60 + i, alpha: lineAlpha, f: drawn,
        });
      }
    });
  }
  if (scene === "reveal") {
    const pts = traceOpen(meanCashByAge(lives), xOf, yOf);
    if (pts.length > 1) {
      const pulse = 0.7 + 0.3 * Math.abs(Math.sin(t * 4));
      stroke(pts, { w: 3.4, c: "#fff8e8", a: 0, seed: 7, alpha: pulse });
    }
  }
  const goalY = threshold != null ? yOf(threshold) : null;
  const showAnswer = scene === "answer" || scene === "hold" || scene === "reveal";
  if (showAnswer && Number.isFinite(answer)) {
    const y = yOf(answer);
    const pulse = scene === "answer" ? 0.35 + 0.65 * Math.abs(Math.sin(t * 6)) : 1;
    stroke([[xOf(18), y], [xOf(100), y]], {
      w: 2.4, c: GOLD, dash: [14, 10], a: 0, seed: 9, alpha: pulse,
    });
    const labelFont = "400 16px Didot, Georgia, serif";
    ctx.font = "400 16px Didot, Georgia, serif";
    const near = dollarTicks(lo, hi).reduce((best, value) => {
      const dy = Math.abs(yOf(value) - y);
      return dy < best.dy ? { dy, value } : best;
    }, { dy: 1e9, value: 0 });
    const tickW = near.dy < 28 ? ctx.measureText(dollarTick(near.value)).width : 0;
    let labelX = xOf(18) - 12 - tickW - 12;
    ctx.font = labelFont;
    const wordsW = ctx.measureText("Your answer").width;
    let top = y - 6;
    let bot = y + 12;
    if (labelX - wordsW < 6) {
      labelX = xOf(18) - 16;
      top = y - 34;
      bot = y - 16;
    }
    text("Your answer", labelX, top, { font: labelFont, c: GOLD, align: "right", alpha: pulse });
    text("was this.", labelX, bot, { font: labelFont, c: GOLD, align: "right", alpha: pulse });
  }
  if ((scene === "hold" || scene === "reveal") && threshold != null) {
    const dollars = Math.round(threshold).toLocaleString("en-US");
    drawGoalLine(xOf, goalY, mark, dollars, a);
  }
  if (scene === "reveal") {
    const show = eout(sstep(0.25, 1.05, t));
    lives.forEach((life, i) => {
      if (life.clear) return;
      const died = life.finalAge || life.age || 18;
      drawGrass(xOf(died) + ((i % 5) - 2) * 4, ground + 6, show, 0.55, i + 3);
    });
    markers.forEach((item, i) => {
      const x = xOf(item.age) + ((i % 5) - 2) * 6;
      drawProp(item.icon, x, yOf(item.value) - 12, show, 1, 20);
    });
    drawResultBoxes(row, options.scores || {}, a);
  }
  drawAxisLabels(xOf, a * (scene === "reveal" ? 0.85 : 1));
}

function drawResultBoxes(row, scores, alpha) {
  const sector = row.rule?.pillar || "health";
  const actualCount = row.run?.reached ?? 0;
  const metric = row.metric || 0;
  const guess = Number.isFinite(row.guess) ? row.guess : null;
  const worked = Number.isFinite(Number(row.worked)) ? Number(row.worked) : null;
  const within = scores.metric === 1;
  rigidBox(1040, 86, 1540, 292, { w: 1.6, c: GOLD, seed: 6, f: alpha });
  text(`${actualCount} succeeded`, 1290, 128, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, align: "center", alpha,
  });
  text(averageLine(sector, metric), 1290, 168, {
    font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "center", alpha,
  });
  const start = calcSheet(row.point).start;
  const lines = wrapWords(estimateLine(worked, start, sector), 460, '400 18px "Avenir Next", "Helvetica Neue", sans-serif');
  lines.forEach((line, i) => {
    text(line, 1290, 206 + i * 22, {
      font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: GOLD, align: "center", alpha,
    });
  });
  const countLine = guess == null ? "No count yet." : `Your count ${guess}. Actual ${actualCount}.`;
  text(countLine, 1290, 246, {
    font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "center", alpha,
  });
  text(scores.bonus === 5 ? "Within 5 lives: 5 bonus points." : "More than 5 lives away.", 1290, 276, {
    font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: scores.bonus === 5 ? GOLD : INK, align: "center", alpha,
  });
  rigidBox(1040, 312, 1540, 560, { w: 1.6, c: GOLD, seed: 8, f: alpha });
  const name = metricName(sector);
  text(`Your estimated ${name}`, 1290, 356, {
    font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "center", alpha,
  });
  const multiple = dollarMultiple(worked, calcSheet(row.point).start);
  text(multiple == null ? "—" : `${multiple.toFixed(1)}×`, 1160, 414, {
    font: "400 36px Didot, Georgia, serif", c: GOLD, align: "center", alpha,
  });
  text(`${metric.toFixed(1)}×`, 1420, 414, {
    font: "400 36px Didot, Georgia, serif", c: INK, align: "center", alpha,
  });
  text("yours", 1160, 448, {
    font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, align: "center", alpha,
  });
  text("actual", 1420, 448, {
    font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, align: "center", alpha,
  });
  const verdict = within
    ? "Succeeded. You got it within 20 percent of actual. Great job."
    : "More than 20 percent from the actual.";
  const verdictLines = wrapWords(verdict, 460, '400 18px "Avenir Next", "Helvetica Neue", sans-serif');
  verdictLines.forEach((line, i) => {
    text(line, 1290, 492 + i * 24, {
      font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif',
      c: within ? GOLD : INK, align: "center", alpha,
    });
  });
}

function wrapWords(words, max, font) {
  ctx.save();
  ctx.font = font;
  const out = [];
  let line = "";
  for (const word of String(words).split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  ctx.restore();
  if (line) out.push(line);
  return out;
}

export function drawEnding(t, row, phase, options = {}) {
  if (options.scene) {
    drawLifeScene(t, row, options);
    return;
  }
  const a = sstep(0.05, 0.45, t);
  const lives = row.run?.lives || [];
  const sector = row.rule?.pillar || "health";
  const take = phase === "one" ? 1 : phase === "ten" ? 10 : lives.length;
  const shown = lives.slice(0, take);
  const line = averageCurve(lives);
  const own = shown.map((life) => life.curve || []);
  const faint = phase === "hundred" ? lives.map((life) => life.curve || []) : [];
  // Ten and hundred both fit the tallest of the ten, so a life cannot leave the frame.
  let scaleOn = phase === "one" ? own : [line, ...own.slice(0, 10)];
  let cap = 0;
  if (phase === "hundred") {
    scaleOn = faint.length ? faint : [line];
    cap = peakCap(scaleOn);
  }
  const { xOf, yOf } = layoutOf(scaleOn, cap || undefined);
  fitName(row.name || `Group ${row.team}`, 72, 72, 520, 44, { c: GOLD, alpha: a });
  const title = phase === "one" ? "One life" : phase === "ten" ? "Ten lives" : phase === "hundred" ? "One hundred lives" : "";
  if (title) {
    text(title, 72, 112, {
      font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a, track: "0.12em",
    });
  }
  if (phase === "hundred" && lives.length) {
    const n = lives.length;
    const pct = (key) => `${Math.round(lives.filter((life) => life[key]).length / n * 100)}%`;
    text(
      `Health insurance ${pct("healthCover")}    Property ${pct("propertyCover")}    Market bets ${pct("bet")}    Lending ${pct("lend")}    Homes ${pct("own")}`,
      72, 158,
      { font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a },
    );
  }
  if (phase === "averages" || phase === "calc" || phase === "close") {
    drawStory(t, row, phase, sector, lives);
    if (options.detail) drawDetail(row, options.others || []);
    return;
  }
  stroke([[120, 700], [1520, 700]], { w: 1.4, c: FAINT, a: 0.8, seed: 2, alpha: a });
  const plotTop = cap > 0 ? yOf(cap) : 260;
  if (phase === "hundred") {
    const drawn = eout(sstep(0.15, 2.4, t));
    const marks = [];
    ctx.save();
    ctx.beginPath();
    ctx.rect(100, plotTop - 6, 1440, 720 - (plotTop - 6));
    ctx.clip();
    faint.forEach((curve, i) => {
      const traced = traceCurve(curve, xOf, yOf, cap);
      if (traced.pts.length > 1) {
        stroke(traced.pts, {
          w: 1.25, c: INK, a: 0.35, seed: 60 + i, alpha: sstep(0.05, 0.35, t), f: drawn,
        });
      }
      marks.push(...traced.marks);
    });
    const avg = traceCurve(line, xOf, yOf, cap).pts;
    const avgDrawn = eout(sstep(0.3, 2.2, t));
    if (avg.length > 1) {
      stroke(avg, { w: 2.4, c: GOLD, a: 0.4, seed: 4, alpha: sstep(0.05, 0.35, t), f: avgDrawn });
    }
    ctx.restore();
    marks.sort((p, q) => p - q);
    let lastMark = -999;
    let offChart = false;
    marks.forEach((x, i) => {
      if (x - lastMark < 22) return;
      lastMark = x;
      offChart = true;
      stroke([[x, plotTop], [x, plotTop - 12]], { w: 2, c: GOLD, seed: 90 + i, a: 0.4, alpha: a });
    });
    if (offChart) {
      stroke([[72, 196], [72, 184]], { w: 2.4, c: GOLD, seed: 91, a: 0.3, alpha: a });
      text("off chart", 84, 196, {
        font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: GOLD, alpha: a,
      });
    }
  }
  if (phase === "ten") {
    shown.forEach((life, i) => {
      const pts = curvePoints(life.curve, xOf, yOf);
      const drawn = eout(sstep(0.12 + i * 0.1, 1.15 + i * 0.1, t));
      if (pts.length > 1) stroke(pts, { w: 1.6, c: INK, a: 0.55, seed: 20 + i, alpha: sstep(0.05, 0.3, t), f: drawn });
    });
  }
  if (phase !== "one" && phase !== "hundred") {
    const pts = curvePoints(line, xOf, yOf);
    const drawn = phase === "hundred" ? eout(sstep(0.3, 2.2, t)) : eout(sstep(0.15, 1.6, t));
    if (pts.length > 1) {
      stroke(pts, { w: 2.4, c: GOLD, a: 0.85, seed: 4, alpha: sstep(0.05, 0.35, t), smooth: true, f: drawn });
    }
  }
  if (phase === "hundred") {
    const cash68 = pointAt(line, 68);
    const label = dollars(cash68);
    const x = Math.min(1080, xOf(68) + 18);
    const y = 214;
    ctx.save();
    ctx.font = "400 20px Didot, Georgia, serif";
    const width = ctx.measureText(label).width;
    ctx.globalAlpha *= a;
    ctx.fillStyle = "rgba(8,8,10,0.92)";
    ctx.fillRect(x - 8, y - 22, width + 16, 30);
    ctx.restore();
    text(label, x, y, {
      font: "400 20px Didot, Georgia, serif", c: GOLD, align: "left", alpha: a,
    });
  }
  const grow = eout(sstep(0.2, 1.4, t));
  shown.forEach((life, i) => {
    const delay = phase === "hundred" ? (i % 20) * 0.04 : i * 0.12;
    const show = eout(sstep(0.15 + delay, 0.9 + delay, t));
    if (show < 0.02) return;
    const age = life.finalAge || life.age || 18;
    const walk = phase === "one" ? eout(sstep(0.2, 6.5, t)) : 1;
    const at = 18 + (age - 18) * walk;
    const cash = phase === "one" ? pointAt(life.curve, at) : pointAt(line, age);
    const x = xOf(phase === "one" ? at : age);
    const y = yOf(Math.max(0, cash));
    if (phase === "one") {
      const pts = curvePoints(life.curve, xOf, yOf);
      const drawn = eout(sstep(0.2, 2.2, t));
      if (pts.length > 1) stroke(pts, { w: 1.6, c: INK, a: 0.55, seed: 20 + i, alpha: show * 0.7, f: drawn });
    }
    if (walk < 0.98 && phase === "one") {
      fig({ x, y, s: 70, dir: 1, st: (t * 1.4) % 1, seed: 8, alpha: show, fill: FILL });
      return;
    }
    const onLabel = [18, 40, 68, 100].some((age) => Math.abs(xOf(age) - x) < 36);
    if (life.clear) {
      drawProp("flower", x, y - 8, show, grow, phase === "hundred" ? 18 : 28);
    } else if (!onLabel) {
      const faded = phase === "hundred";
      drawGrass(x, 700, show * (faded ? 0.28 : 1), faded ? 0.42 : 1.2, i + 3);
    }
  });
  drawAxisLabels(xOf, a);
  const wins = shown.filter((life) => life.clear);
  rigidBox(1180, 120, 1520, 280, { w: 1.6, c: GOLD, seed: 6, f: a });
  text(`${wins.length} succeeded`, 1350, 175, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, align: "center", alpha: a,
  });
  const close = closingLine(sector, lives);
  if (close.box) {
    text(close.box, 1350, 230, {
      font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "center", alpha: a,
    });
  }
  if (options.detail) drawDetail(row, options.others || []);
}

function drawStory(t, row, phase, sector, lives) {
  const a = sstep(0, 0.4, t);
  if (phase === "averages") {
    text("Across the hundred", 80, 160, { font: "400 48px Didot, Georgia, serif", c: INK, alpha: a });
    choiceAverages(lives).forEach((line, i) => {
      text(line, 80, 240 + i * 52, {
        font: '400 28px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a,
      });
    });
    return;
  }
  if (phase === "calc") {
    const calc = studentCalc(sector, row.run);
    text(calc.title, 80, 180, { font: "400 56px Didot, Georgia, serif", c: GOLD, alpha: a });
    calc.lines.forEach((line, i) => {
      text(line, 80, 280 + i * 72, {
        font: "400 28px Didot, Georgia, serif", c: INK, alpha: a,
      });
    });
    return;
  }
  const close = closingLine(sector, lives);
  text(close.line, 120, 420, {
    font: "400 36px Didot, Georgia, serif", c: INK, alpha: a,
  });
}

function drawDetail(row, others) {
  rigidBox(80, 80, 1520, 820, { w: 1.4, c: INK, seed: 9, f: 1, fill: FILL });
  text("More detail", 120, 140, { font: "400 36px Didot, Georgia, serif", c: GOLD });
  const lives = row.run?.lives || [];
  choiceAverages(lives).forEach((line, i) => {
    text(line, 120, 200 + i * 36, {
      font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: INK,
    });
  });
  const series = [{ name: row.name || "This group", curve: averageCurve(lives), gold: true }];
  for (const other of others) {
    if (!other?.curve?.length) continue;
    series.push({ name: other.name, curve: other.curve, gold: false });
  }
  const focusPeak = Math.max(1, ...(series[0]?.curve || []).map((point) => point.cash || 0));
  const shownSeries = series.map((item) => ({
    ...item,
    curve: (item.curve || []).map((point) => ({
      age: point.age,
      cash: Math.min(Math.max(0, point.cash || 0), focusPeak * 1.35),
    })),
  }));
  const { yOf } = layoutOf(shownSeries.map((item) => item.curve));
  const left = 720;
  shownSeries.forEach((item, i) => {
    const pts = curvePoints(item.curve, (age) => left + ((age - 18) / 82) * 700, (cash) => yOf(cash) * 0.7 + 80);
    if (pts.length > 1) {
      stroke(pts, { w: item.gold ? 2.4 : 1.4, c: item.gold ? GOLD : DIM, a: 0.8, seed: 30 + i });
    }
    text(item.name || `Group ${i + 1}`, left, 760 - i * 28, {
      font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: item.gold ? GOLD : DIM,
    });
  });
}

export { FOCUS };
