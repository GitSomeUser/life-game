import { ASKS, DEMO_TEAMS, PROBLEMS, REVEALS, money, scoreTeam } from "./blair.mjs";
import { drawBlairV2 } from "./blair-v2.mjs";
import { drawMascot } from "./mascot.mjs";
import {
  DIM, FAINT, FILL, GOLD, INK, MONEYC,
  backOut, bagPile, clamp, ctx, drawBag, ease, eout, fig, lerp, sstep, stroke, text, walkX,
} from "./noir.mjs";

const TEAMS = DEMO_TEAMS;
const GOOD = "#6fc276";
const BAD = "#e0604f";
const ROW_Y = 648;
const ROW_PITCH = 32;

const YEARS = Array.from({ length: 11 }, (_, k) => {
  const y = k + 1;
  if (y <= 5) return { y, pay: 30000, p: 1, pv: 30000 / 1.05 ** y };
  if (y <= 10) return { y, pay: 15000, p: 0.5, pv: 15000 / 1.05 ** y };
  return { y: 11, pay: 0, p: 0, pv: 0 };
});

function liveKeys(problem) {
  return problem.asks ? problem.asks.map((ask) => ask.key) : [problem.key];
}

function keyState(problem, key) {
  const order = ASKS.map((ask) => ask.key);
  const live = liveKeys(problem);
  if (live.includes(key)) return "live";
  const last = order.indexOf(live[live.length - 1]);
  return order.indexOf(key) < last ? "done" : "wait";
}

function banked(team, problem) {
  const scored = scoreTeam(team);
  return ASKS.reduce((sum, ask) => (
    sum + (keyState(problem, ask.key) === "done" ? scored.parts[ask.key].total : 0)
  ), 0);
}

function arriving(team, problem) {
  const scored = scoreTeam(team);
  return ASKS.reduce((sum, ask) => (
    sum + (keyState(problem, ask.key) === "live" ? scored.parts[ask.key].total : 0)
  ), 0);
}

function caps(s, x, y, o = {}) {
  text(s, x, y, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM,
    track: "0.16em",
    ...o,
  });
}

function drawTitle(t) {
  const a = sstep(0.2, 1.0, t);
  const crest = drawMascot(110, 168, 48);
  caps("MONTGOMERY BLAIR HIGH SCHOOL", 118 + crest, 150, { alpha: a, c: "#e9c98a" });
  ["Insurance", "Savings", "Annuity"].forEach((name, i) => {
    const y = 270 + i * 92;
    const alpha = sstep(0.45 + i * 0.28, 1.2 + i * 0.28, t);
    text(name, 110, y, {
      font: "400 76px Didot, Georgia, serif",
      c: INK,
      alpha,
    });
    const f = eout(sstep(0.7 + i * 0.28, 1.6 + i * 0.28, t));
    if (i === 0) umbrella(640, y - 28, 0.42, f, alpha);
    if (i === 1) bagPile(640, y + 6, 4 * f, 22, { per: 2, pyramid: true, seed: 7, alpha });
    if (i === 2) drawBag(640, y + 4, 56 * f, { alpha, seed: 8 });
  });
  const w = walkX(t, 1.2, 980, 1360, 48, 180);
  stroke([[900, 640], [1500, 640]], {
    w: 1.6, c: FAINT, a: 0.7, seed: 5, alpha: sstep(0.4, 1.2, t),
  });
  fig({
    x: w.x, y: 640, s: 200, dir: w.dir, u: w.u, st: w.st, seed: 4,
    band: GOLD, alpha: sstep(0.6, 1.4, t), fill: FILL,
  });
}

function umbrella(x, y, scale, f, alpha) {
  const um = [];
  for (let i = 0; i <= 18; i += 1) {
    const th = Math.PI + (i / 18) * Math.PI;
    um.push([x + Math.cos(th) * 78 * scale, y + Math.sin(th) * 34 * scale]);
  }
  stroke(um, { w: 2.4, c: INK, seed: 11, a: 1.3, alpha, fill: FILL, close: true, smooth: true, f });
  stroke([[x, y], [x, y + 54 * scale]], { w: 2.2, c: INK, seed: 12, a: 0.7, alpha, f });
}

function yearLine(t, y, x0, x1) {
  const draw = eout(sstep(0.4, 2.0, t));
  stroke([[x0, y], [x1, y]], { w: 2, c: FAINT, seed: 3, a: 0.45, f: draw });
  for (let i = 0; i <= 30; i += 1) {
    const x = x0 + (x1 - x0) * (i / 30);
    const show = sstep(0.5 + i * 0.04, 1.0 + i * 0.04, t);
    if (show < 0.02) continue;
    const big = i % 5 === 0;
    stroke([[x, y - (big ? 12 : 6)], [x, y + (big ? 12 : 6)]], {
      w: 1.4, c: i === 30 ? GOLD : FAINT, seed: 20 + i, a: 0.35, alpha: show,
    });
    if (big) {
      text(i === 0 ? "TODAY" : String(i), x, y + 40, {
        font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
        c: DIM, align: "center", alpha: show, track: "0.08em",
      });
    }
  }
}

function drawInsuranceArt(t) {
  yearLine(t, 470, 160, 1440);
  const f = eout(sstep(1.1, 2.4, t));
  umbrella(1040, 330, 1.45, f, f);
}

function drawSavingsArt(t) {
  const y = 520;
  const x0 = 150;
  const x1 = 1460;
  yearLine(t, y, x0, x1);
  for (let i = 0; i <= 6; i += 1) {
    const yr = i * 5;
    const x = x0 + (x1 - x0) * (yr / 30);
    const grow = ease(sstep(0.55 + i * 0.16, 1.05 + i * 0.16, t));
    if (grow < 0.04) continue;
    bagPile(x, y - 16, (1 + i) * grow, 26, { per: 3, pyramid: true, seed: 40 + i, alpha: 1 });
  }
}

function drawQuestion(t, problem) {
  const gone = sstep(13.2, 14.0, t);
  const head = sstep(0.15, 0.8, t) * (1 - gone);
  const line = sstep(0.4, 1.2, t) * (1 - gone);
  caps(problem.kicker.toUpperCase(), 90, 64, { alpha: head, c: "#e9c98a" });
  problem.lines.forEach((row, i) => {
    text(row, 90, 118 + i * 40, {
      font: '400 28px "Avenir Next", "Helvetica Neue", sans-serif',
      c: "#d6d1c6",
      alpha: line,
    });
  });
}

export function fitLabel(label, x, y, maxW, px, o = {}) {
  ctx.font = `400 ${px}px Didot, Georgia, serif`;
  const w = ctx.measureText(label).width;
  const size = w > maxW ? Math.max(14, Math.floor((px * maxW) / w)) : px;
  text(label, x, y, { ...o, font: `400 ${size}px Didot, Georgia, serif` });
}

function drawRows(t, problem, asks, full, teams = TEAMS, live = false, names = null) {
  const count = teams.length;
  const head = full ? sstep(0.2, 0.8, t) : sstep(1.1, 1.9, t);
  const cols = [full ? 72 : 96];
  const gap = full ? 250 : (asks.length > 2 ? 300 : 300);
  const first = full ? (names ? 250 : 210) : 300;
  const nameW = first - cols[0] - 22;
  asks.forEach((_, i) => cols.push(first + i * gap));
  const formulaX = full ? 1260 : first + asks.length * gap + 80;
  const scoreX = full ? 1564 : 1520;
  let y0 = full ? 250 : ROW_Y;
  let pitch = full ? 72 : ROW_PITCH;
  let num = full ? 32 : 28;
  if (count > 6) {
    pitch = full ? 52 : 28;
    y0 = full ? 210 : Math.max(520, 860 - count * pitch);
    num = 28;
  }
  caps("TEAM", cols[0], y0, { alpha: head, c: FAINT });
  asks.forEach((ask, i) => caps(ask.label.toUpperCase(), cols[i + 1], y0, { alpha: head, c: FAINT }));
  caps("FORMULA", formulaX, y0, { alpha: head, c: FAINT });
  caps("SCORE", scoreX, y0, { alpha: head, align: "right", c: FAINT });
  stroke([[80, y0 + 16], [1540, y0 + 16]], { w: 1.4, c: FAINT, a: 0.35, seed: 4, alpha: head * 0.8 });
  teams.forEach((team, i) => {
    const y = y0 + 58 + i * pitch;
    const type = live || full ? 1 : ease(sstep(2.6 + i * 1.55, 3.7 + i * 1.55, t));
    const mark = live || full ? 1 : sstep(3.7 + i * 1.55, 4.3 + i * 1.55, t);
    if (names) fitLabel(names[i], cols[0], y, nameW, num, { c: GOLD, alpha: head });
    else text(String(i + 1), cols[0], y, { font: `400 ${num}px Didot, Georgia, serif`, c: GOLD, alpha: head });
    asks.forEach((ask, k) => {
      const state = full ? "done" : keyState(problem, ask.key);
      if (state === "wait") return;
      const a = state === "done" || full ? head : type;
      if (a < 0.02) return;
      const raw = Number(team[ask.key]);
      const value = Number.isFinite(raw) ? raw : 0;
      const shown = live || state === "done" || full ? value : value * a;
      text(money(shown), cols[k + 1], y, {
        font: `400 ${num}px Didot, Georgia, serif`,
        c: state === "live" ? INK : DIM,
        alpha: a,
      });
    });
    let fx = formulaX;
    const marks = full ? ASKS : asks;
    marks.forEach((ask) => {
      const state = full ? "done" : keyState(problem, ask.key);
      if (state === "wait") return;
      const a = state === "done" || full ? head : mark;
      if (a < 0.02) return;
      const yes = !!team[`${ask.key}Yes`];
      text(yes ? "Y" : "N", fx, y, {
        font: `400 ${num}px Didot, Georgia, serif`,
        c: yes ? GOLD : FAINT,
        alpha: a,
      });
      fx += full ? 30 : 32;
    });
    const scoreA = live || full ? 1 : ease(sstep(26.4 + i * 0.85, 28.0 + i * 0.85, t));
    const points = live || full ? scoreTeam(team).total : banked(team, problem) + arriving(team, problem) * scoreA;
    text(String(Math.round(points)), scoreX, y, {
      font: `400 ${num}px Didot, Georgia, serif`,
      c: scoreA > 0.02 ? GOLD : DIM,
      align: "right",
      alpha: head,
    });
  });
}

const VERDICT_FONT = '400 28px "Avenir Next", "Helvetica Neue", sans-serif';
const VERDICT_COLOR = { ink: INK, gold: GOLD, good: GOOD, bad: BAD };

function verdict(problem, x, y, alpha) {
  if (problem.id === "annuity") {
    text("Bad deal", x, y, {
      font: '400 32px "Avenir Next", "Helvetica Neue", sans-serif',
      c: BAD,
      alpha,
    });
    return;
  }
  const parts = REVEALS[problem.id];
  if (!parts) return;
  let cursor = x;
  let line = y;
  ctx.font = VERDICT_FONT;
  parts.forEach((part) => {
    if (part.br) {
      cursor = x;
      line += 40;
      return;
    }
    text(part.t, cursor, line, { font: VERDICT_FONT, c: VERDICT_COLOR[part.c] || INK, alpha });
    cursor += ctx.measureText(part.t).width;
  });
}

function drawAnnuityMath(t) {
  const reveal = sstep(13.6, 14.6, t);
  const gy = 390;
  const sx = (k) => 1040 + k * 46;
  YEARS.forEach((row, k) => {
    const appear = clamp(backOut((t - 0.45 - k * 0.08) / 0.45), 0, 1.12);
    if (appear < 0.02) return;
    let disc = 0;
    if (reveal > 0.2 && row.y <= 10 && t >= 16.4) disc = ease(sstep(16.4 + k * 0.1, 17.4 + k * 0.1, t));
    if (reveal > 0.2 && row.y > 10 && t >= 18.2) disc = ease(sstep(18.2, 19.2, t));
    const fly = t >= 20.2 ? ease(sstep(20.2 + k * 0.05, 21.4 + k * 0.05, t)) : 0;
    const xHome = lerp(180 + k * 122, sx(k), reveal);
    const x = lerp(xHome, 1280, fly);
    const y = lerp(lerp(490, gy, reveal), 420, fly);
    const size = lerp(68, 44, reveal) * appear;
    const la = 1 - fly;
    text(String(row.y), x, y + 34, {
      font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, align: "center", alpha: la * clamp(appear),
    });
    if (row.p === 0) {
      drawBag(x, y, size, {
        alpha: clamp(appear) * (1 - disc * 0.75) * la, c: MONEYC, fill: "rgba(0,0,0,0)", seed: 80 + k,
      });
    } else {
      const scale = lerp(1, row.pv / 30000, disc);
      drawBag(x, y, size * scale, {
        alpha: clamp(appear) * (1 - fly), c: row.p < 1 ? "#e8c77a" : GOLD, seed: 80 + k,
      });
    }
  });
  const table = sstep(14.6, 15.6, t);
  if (table < 0.02) return;
  caps("YEAR", 80, 118, { alpha: table, track: "0.1em" });
  caps("PAYS", 190, 118, { alpha: table, track: "0.1em" });
  caps("CHANCE", 360, 118, { alpha: table, track: "0.1em" });
  caps("DISCOUNT", 560, 118, { alpha: table, track: "0.1em" });
  caps("TODAY", 860, 118, { align: "right", alpha: table, track: "0.1em" });
  stroke([[80, 132], [860, 132]], { w: 1.4, c: FAINT, a: 0.35, seed: 6, alpha: table });
  YEARS.forEach((row, k) => {
    const a = sstep(14.7 + k * 0.08, 15.2 + k * 0.08, t);
    if (a < 0.02) return;
    const y = 164 + k * 30;
    const c = row.p === 1 ? INK : row.p > 0 ? GOLD : MONEYC;
    text(String(row.y), 80, y, { font: "400 28px Didot, Georgia, serif", c, alpha: a });
    text(row.pay ? money(row.pay) : "0", 190, y, { font: "400 28px Didot, Georgia, serif", c, alpha: a });
    text(`${Math.round(row.p * 100)}%`, 360, y, { font: "400 28px Didot, Georgia, serif", c, alpha: a });
    text(`÷ 1.05^${row.y}`, 560, y, { font: "400 28px Didot, Georgia, serif", c, alpha: a });
    text(row.p === 0 ? "0" : money(row.pv), 860, y, {
      font: "400 28px Didot, Georgia, serif", c, align: "right", alpha: a,
    });
  });
  const sum = eout(sstep(22.0, 23.4, t));
  if (sum < 0.02) return;
  stroke([[80, 508], [860, 508]], { w: 2, c: GOLD, a: 0.5, seed: 9, f: sum });
  verdict(PROBLEMS[2], 80, 552, sum);
  text(`≈  $${money(180768)}`, 860, 558, { font: "400 44px Didot, Georgia, serif", c: GOLD, align: "right", alpha: sum });
  drawBag(1280, 430, 140 * backOut(clamp((t - 21.2) / 0.9)), { alpha: sum, seed: 99 });
  text(`≈ $${money(180768)}`, 1280, 468, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, align: "center", alpha: sum,
  });
}

function drawFormula(t, problem) {
  const asks = problem.asks || [problem];
  const sum = eout(sstep(15.2, 16.6, t));
  asks.forEach((ask, i) => {
    const a = sstep(14.2 + i * 1.1, 15.4 + i * 1.1, t);
    text(ask.formula, 90, 150 + i * 120, { font: "400 28px Didot, Georgia, serif", c: INK, alpha: a });
    stroke([[90, 168 + i * 120], [760, 168 + i * 120]], { w: 2, c: GOLD, a: 0.4, seed: 12 + i, f: a });
    text(`≈  $${money(ask.anchor)}`, 90, 214 + i * 120, { font: "400 44px Didot, Georgia, serif", c: GOLD, alpha: a });
  });
  verdict(problem, 90, 150 + asks.length * 120, sum);
}

function drawProblem(t, problem, teams = TEAMS, live = false, names = null) {
  const reveal = sstep(13.6, 14.6, t);
  drawQuestion(t, problem);
  if (problem.id === "insurance") drawInsuranceArt(t);
  if (problem.id === "savings") drawSavingsArt(t);
  if (problem.id === "annuity") drawAnnuityMath(t);
  else if (reveal > 0.02) drawFormula(t, problem);
  const asks = problem.asks || [{ key: problem.key, label: problem.kicker }];
  if (!live || reveal > 0.02) drawRows(t, problem, asks, false, teams, live, names);
}

function drawBoard(t, teams = TEAMS, live = false, names = null) {
  const a = sstep(0.2, 0.9, t);
  const crest = drawMascot(96, 140, 48);
  caps("BLAIR", 104 + crest, 120, { alpha: a, c: "#e9c98a" });
  text("Scoreboard", 96, 190, { font: "400 64px Didot, Georgia, serif", c: INK, alpha: a });
  drawRows(t, null, ASKS, true, teams, live, names);
}

export function drawBlair(t, deal, options = {}) {
  if (options.v2) {
    drawBlairV2(t, deal, options);
    return;
  }
  const teams = options.teams || TEAMS;
  const live = !!options.live;
  const names = options.names || null;
  if (deal === "title") drawTitle(t);
  else if (deal === "scoreboard") drawBoard(t, teams, live, names);
  else drawProblem(t, PROBLEMS.find((item) => item.id === deal) || PROBLEMS[2], teams, live, names);
}
