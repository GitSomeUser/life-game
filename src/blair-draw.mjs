import { ASKS, DEMO_TEAMS, PROBLEMS, money, scoreTeam } from "./blair.mjs";
import {
  DIM, FAINT, FILL, GOLD, INK, MONEYC,
  backOut, clamp, drawBag, ease, eout, fig, lerp, sstep, stroke, text, walkX,
} from "./noir.mjs";

const TEAMS = DEMO_TEAMS;
const COL = [78, 250, 490, 730, 990, 1220, 1540];
const HEADS = ["", "INSURANCE", "LATER", "TODAY", "ANNUITY", "FORMULA", "SCORE"];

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
    track: "0.18em",
    ...o,
  });
}

function drawTitle(t) {
  const a = sstep(0.2, 1.1, t);
  caps("MONTGOMERY BLAIR HIGH SCHOOL", 110, 168, { alpha: a, c: "#e9c98a" });
  text("Three deals", 110, 280, { font: "400 84px Didot, Georgia, serif", c: INK, alpha: a });
  const line = sstep(0.8, 1.8, t);
  text("A good deal.", 110, 360, { font: '400 36px "Avenir Next", "Helvetica Neue", sans-serif', c: GOLD, alpha: line });
  text("A good deal.", 400, 360, { font: '400 36px "Avenir Next", "Helvetica Neue", sans-serif', c: GOLD, alpha: line });
  text("A bad deal.", 690, 360, { font: '400 36px "Avenir Next", "Helvetica Neue", sans-serif', c: MONEYC, alpha: line });
  const w = walkX(t, 1.4, 980, 1360, 80, 130);
  fig({
    x: w.x, y: 840, s: 130, dir: w.dir, u: w.u, st: w.st, seed: 4,
    band: GOLD, alpha: sstep(0.6, 1.4, t), fill: FILL,
  });
}

function drawRows(t, problem) {
  const head = sstep(1.1, 1.9, t);
  HEADS.forEach((label, i) => {
    if (!label) return;
    caps(label, COL[i], 676, { alpha: head, align: i === 6 ? "right" : "left", c: FAINT });
  });
  stroke([[70, 692], [1560, 692]], { w: 1, c: FAINT, a: 0.3, seed: 4, alpha: head * 0.7 });
  TEAMS.forEach((team, i) => {
    const y = 726 + i * 28;
    const type = ease(sstep(2.6 + i * 1.55, 3.7 + i * 1.55, t));
    const mark = sstep(3.7 + i * 1.55, 4.3 + i * 1.55, t);
    text(String(i + 1), COL[0], y, { font: "400 28px Didot, Georgia, serif", c: GOLD, alpha: head });
    ASKS.forEach((ask, k) => {
      const state = keyState(problem, ask.key);
      if (state === "wait") return;
      const a = state === "done" ? head : type;
      if (a < 0.02) return;
      text(money(state === "done" ? team[ask.key] : team[ask.key] * a), COL[k + 1], y, {
        font: "400 26px Didot, Georgia, serif", c: state === "live" ? INK : DIM, alpha: a,
      });
    });
    let fx = COL[5];
    ASKS.forEach((ask) => {
      const state = keyState(problem, ask.key);
      if (state === "wait") return;
      const a = state === "done" ? head : mark;
      if (a < 0.02) return;
      const yes = !!team[`${ask.key}Yes`];
      text(yes ? "Y" : "N", fx, y, { font: "400 26px Didot, Georgia, serif", c: yes ? GOLD : FAINT, alpha: a });
      fx += 26;
    });
    const scoreA = ease(sstep(26.4 + i * 0.85, 28.0 + i * 0.85, t));
    const points = banked(team, problem) + arriving(team, problem) * scoreA;
    text(String(Math.round(points)), COL[6], y, {
      font: "400 28px Didot, Georgia, serif", c: scoreA > 0.02 ? GOLD : DIM, align: "right", alpha: head,
    });
  });
}

function drawAnnuityMath(t) {
  const reveal = sstep(13.6, 14.4, t);
  if (reveal < 0.02) return;
  caps("YEAR", 80, 176, { alpha: reveal, track: "0.1em" });
  caps("PAYS", 190, 176, { alpha: reveal, track: "0.1em" });
  caps("CHANCE", 360, 176, { alpha: reveal, track: "0.1em" });
  caps("DISCOUNT", 540, 176, { alpha: reveal, track: "0.1em" });
  caps("TODAY", 860, 176, { align: "right", alpha: reveal, track: "0.1em" });
  stroke([[80, 190], [860, 190]], { w: 1, c: FAINT, a: 0.35, seed: 6, alpha: reveal });
  YEARS.forEach((row, k) => {
    const a = sstep(14.2 + k * 0.14, 14.8 + k * 0.14, t);
    if (a < 0.02) return;
    const y = 216 + k * 24;
    const c = row.p === 1 ? INK : row.p > 0 ? GOLD : MONEYC;
    text(String(row.y), 80, y, { font: "400 20px Didot, Georgia, serif", c, alpha: a });
    text(row.pay ? money(row.pay) : "0", 190, y, { font: "400 20px Didot, Georgia, serif", c, alpha: a });
    text(`${Math.round(row.p * 100)}%`, 360, y, { font: "400 20px Didot, Georgia, serif", c, alpha: a });
    text(`÷ 1.05^${row.y}`, 540, y, { font: "400 20px Didot, Georgia, serif", c, alpha: a });
    text(row.p === 0 ? "0" : money(row.pv), 860, y, {
      font: "400 20px Didot, Georgia, serif", c, align: "right", alpha: a,
    });
  });
  const gy = 360;
  const sx = (k) => 900 + k * 58;
  YEARS.forEach((row, k) => {
    const appear = clamp(backOut((t - 14.6 - k * 0.08) / 0.55), 0, 1.12);
    if (appear < 0.02) return;
    let disc = 0;
    if (row.y <= 10 && t >= 16.4) disc = ease(sstep(16.4 + k * 0.1, 17.4 + k * 0.1, t));
    if (row.y > 10 && t >= 18.2) disc = ease(sstep(18.2, 19.2, t));
    const fly = t >= 20.2 ? ease(sstep(20.2 + k * 0.05, 21.4 + k * 0.05, t)) : 0;
    const x = lerp(sx(k), 1240, fly);
    const y = lerp(gy, 470, fly);
    const la = 1 - fly;
    text(String(row.y), sx(k), gy + 26, {
      font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, align: "center", alpha: la * clamp(appear),
    });
    if (row.p === 0) {
      drawBag(x, y, 40 * appear, {
        alpha: clamp(appear) * (1 - disc * 0.75) * la, c: MONEYC, fill: "rgba(0,0,0,0)", seed: 80 + k,
      });
      if (disc > 0) {
        text("0", sx(k), gy - 58, { font: "400 24px Didot, Georgia, serif", c: MONEYC, align: "center", alpha: disc * la });
      }
    } else {
      const scale = lerp(1, row.pv / 30000, disc);
      drawBag(x, y, 40 * appear * scale, {
        alpha: clamp(appear) * (1 - fly), c: row.p < 1 ? "#e8c77a" : GOLD, seed: 80 + k,
      });
      if (row.y === 6 && disc > 0) {
        text("50%", sx(k), gy - 52, { font: "400 20px Didot, Georgia, serif", c: GOLD, align: "center", alpha: disc * la });
      }
    }
  });
  const sum = eout(sstep(22.0, 23.4, t));
  if (sum < 0.02) return;
  stroke([[80, 492], [860, 492]], { w: 2, c: GOLD, a: 0.5, seed: 9, f: sum });
  text("Add them up", 80, 536, { font: '400 28px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: sum });
  text(`≈  $${money(180768)}`, 860, 542, { font: "400 44px Didot, Georgia, serif", c: GOLD, align: "right", alpha: sum });
  drawBag(1240, 470, 148 * backOut(clamp((t - 21.2) / 0.9)), { alpha: sum, seed: 99 });
  text(`≈ $${money(180768)} today`, 1240, 508, {
    font: "400 26px Didot, Georgia, serif", c: GOLD, align: "center", alpha: sum,
  });
  text("Premium $1,000,000", 1240, 548, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: MONEYC, align: "center", alpha: sum,
  });
}

function drawFormula(t, problem) {
  const asks = problem.asks || [problem];
  asks.forEach((ask, i) => {
    const a = sstep(14.2 + i * 1.4, 15.6 + i * 1.4, t);
    text(ask.formula, 90, 240 + i * 130, { font: "400 28px Didot, Georgia, serif", c: INK, alpha: a });
    stroke([[90, 258 + i * 130], [700, 258 + i * 130]], { w: 2, c: GOLD, a: 0.4, seed: 12 + i, f: a });
    text(`≈  $${money(ask.anchor)}`, 90, 314 + i * 130, { font: "400 48px Didot, Georgia, serif", c: GOLD, alpha: a });
  });
}

function drawProblem(t, problem) {
  const head = sstep(0.15, 0.9, t);
  const line = sstep(0.45, 1.3, t);
  const reveal = sstep(13.6, 14.6, t);
  const good = problem.deal === "good";
  caps(problem.kicker.toUpperCase(), 90, 72, { alpha: head, c: "#e9c98a" });
  caps(good ? "GOOD DEAL" : "BAD DEAL", 360, 72, { alpha: head, c: good ? GOLD : MONEYC });
  text(problem.title, 90, 140, {
    font: "400 48px Didot, Georgia, serif", c: INK, alpha: head * (1 - reveal),
  });
  text(problem.line, 90, 196, {
    font: '400 28px "Avenir Next", "Helvetica Neue", sans-serif', c: "#d6d1c6", alpha: line * (1 - reveal),
  });
  if (problem.aside) {
    text(problem.aside, 90, 242, {
      font: '400 28px "Avenir Next", "Helvetica Neue", sans-serif', c: MONEYC, alpha: line * (1 - reveal),
    });
  }
  drawRows(t, problem);
  if (problem.id === "annuity") drawAnnuityMath(t);
  else if (reveal > 0.02) drawFormula(t, problem);
}

export function drawBlair(t, deal) {
  if (deal === "title") drawTitle(t);
  else drawProblem(t, PROBLEMS.find((item) => item.id === deal) || PROBLEMS[2]);
}
