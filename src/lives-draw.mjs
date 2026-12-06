import { closeness } from "./anchors.mjs";
import { drawMascot } from "./mascot.mjs";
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

const MAIN = smoothPts([[440, 548], [640, 468], [860, 536], [1060, 456], [1240, 512]]);
const TAIL = smoothPts([MAIN[MAIN.length - 1], [1360, 548], [1500, 604]]);
export const WALK_AT = 5.4;
const GAP = 0.11;
const DUR = 13;
export const SCORE_AT = 30.8;
const AGES = [18, 30, 40, 50, 60, 68];
const TAIL_AGES = [80, 100];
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
  if (age <= 68) return { tail: false, f: clamp((age - 18) / 50, 0.02, 0.98) };
  return { tail: true, f: clamp((age - 68) / 42, 0.04, 0.96) };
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


function drawProp(kind, x, y, alpha, grow = 1) {
  const g = Math.max(0.02, grow);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(g, g);
  ctx.translate(-x, -y);
  if (kind === "flower") {
    stroke([[x, y + 2], [x, y - 16]], { w: 2, c: "#6f8f72", seed: 3, a: 0.8, alpha });
    for (let i = 0; i < 5; i += 1) {
      const th = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      circ(x + Math.cos(th) * 8, y - 16 + Math.sin(th) * 8, 4.5, { c: INK, fill: "#d7c6b0", w: 1.2, seed: 4 + i, a: 0.7, alpha });
    }
    circ(x, y - 16, 3, { c: GOLD, fill: GOLD, w: 1.1, seed: 9, a: 0.6, alpha });
  } else if (kind === "bag") {
    drawBag(x, y, 22, { alpha, seed: 11 });
  } else if (kind === "pebble") {
    stroke([[x - 7, y + 2], [x - 2, y - 5], [x + 7, y - 1], [x + 2, y + 4], [x - 7, y + 2]], {
      close: true, w: 1.5, c: DIM, seed: 12, a: 0.7, alpha, fill: "#3a3834",
    });
  } else if (kind === "rock") {
    stroke([[x - 11, y + 3], [x - 6, y - 8], [x + 2, y - 10], [x + 12, y - 2], [x + 8, y + 5], [x - 11, y + 3]], {
      close: true, w: 1.6, c: DIM, seed: 16, a: 0.8, alpha, fill: "#2e2c28",
    });
  } else if (kind === "blade") {
    stroke([[x, y + 4], [x + 2, y - 6], [x + 7, y - 16]], { w: 1.5, c: "#6f8f72", seed: 17, a: 0.8, alpha, smooth: true });
  } else if (kind === "medal") {
    stroke([[x - 6, y - 18], [x - 2, y - 6], [x + 2, y - 6], [x + 6, y - 18]], {
      close: true, w: 1.4, c: GOLD, seed: 13, a: 0.7, alpha, fill: "rgba(212,171,82,.55)",
    });
    circ(x, y, 8, { c: GOLD, fill: "#1a1814", w: 2, seed: 14, a: 0.7, alpha });
  }
  ctx.restore();
}

function missKind(seed) {
  return ["pebble", "rock", "blade"][seed % 3];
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

function placeMarks(marks) {
  const gapX = 36;
  const pitch = 40;
  const feetMax = 720;
  const placed = [];
  const ordered = [...marks].sort((a, b) => a.px - b.px || a.seed - b.seed);
  for (const mark of ordered) {
    let chosen = null;
    for (let row = 0; row < 6 && !chosen; row += 1) {
      const y = Math.min(feetMax, mark.py + 18 + row * pitch);
      for (let step = 0; step <= 8 && !chosen; step += 1) {
        for (const dir of step === 0 ? [0] : [-1, 1]) {
          const x = clamp(mark.px + dir * step * gapX, 430, 1470);
          const hit = placed.some((p) => Math.abs(p.x - x) < gapX - 2 && Math.abs(p.y - y) < pitch - 4);
          if (!hit) {
            chosen = { x, y };
            break;
          }
        }
      }
    }
    if (!chosen) chosen = { x: clamp(mark.px, 430, 1470), y: feetMax };
    placed.push(chosen);
    mark.homeX = chosen.x;
    mark.homeY = chosen.y;
  }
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
    const age = late ? (life.finalAge || life.age || 68) : (life.dead ? life.age : null);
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
      deadMarks.push({
        sunk,
        seed: 20 + i,
        u: (onTail ? 1 : fallFrac) * 8,
        alpha: appear,
        lean: (1 - sunk) * (0.35 + trip.lean),
        rot: (1 - sunk) * Math.sin(t * 9 + i) * 0.2,
        flail: sunk < 0.7,
        prop: propFor(pillar, life, i),
        px: spot.x,
        py: spot.y + trip.dip,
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
  placeMarks(deadMarks);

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
      const p = alongTail(clamp((age - 68) / 42, 0.04, 0.96));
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
    drawProp(mark.prop, mark.homeX, mark.homeY, mark.alpha, grow);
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
  text(`cleared ${short}`, 72, 424, {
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
  text(`Blair ${row.blair}`, 84 + crest, 812, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, alpha: sum,
  });
  return lead;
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
  const first = ranked[0];
  if (!first) return null;
  return { x: 800, y: floor - 280 - 48 };
}

export { FOCUS };
