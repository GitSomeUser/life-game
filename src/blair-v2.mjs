import {
  ANNUITY_ROWS, PRACTICE, SAVINGS_STEPS, V2_PROBLEMS, money, practiceScore, roundPoints,
} from "./blair.mjs";
import { drawMascot } from "./mascot.mjs";
import {
  DIM, FAINT, FILL, GOLD, INK, MONEYC,
  clamp, circ, ctx, drawBag, eout, fig, sstep, stroke, text, walkPath,
} from "./noir.mjs";

const GOOD = "#6fc276";
const BAD = "#e0604f";

function caps(s, x, y, o = {}) {
  text(s, x, y, {
    font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif',
    c: DIM,
    track: "0.16em",
    ...o,
  });
}

function fit(label, x, y, maxW, px, o = {}) {
  ctx.font = `400 ${px}px Didot, Georgia, serif`;
  const w = ctx.measureText(String(label)).width;
  const size = w > maxW ? Math.max(14, Math.floor((px * maxW) / w)) : px;
  text(String(label), x, y, { ...o, font: `400 ${size}px Didot, Georgia, serif` });
}

function umbrella(x, y, scale, alpha) {
  const um = [];
  for (let i = 0; i <= 16; i += 1) {
    const th = Math.PI + (i / 16) * Math.PI;
    um.push([x + Math.cos(th) * 70 * scale, y + Math.sin(th) * 30 * scale]);
  }
  stroke(um, { w: 2.2, c: INK, seed: 11, a: 1.1, alpha, fill: FILL, close: true, smooth: true });
  stroke([[x, y], [x, y + 48 * scale]], { w: 2, c: INK, seed: 12, a: 0.6, alpha });
}

function lockIcon(x, y, scale, alpha) {
  const s = 64 * scale;
  const arc = [];
  for (let i = 0; i <= 14; i += 1) {
    const th = Math.PI + (i / 14) * Math.PI;
    arc.push([x + Math.cos(th) * s * 0.32, y - s * 0.22 + Math.sin(th) * s * 0.32]);
  }
  stroke(arc, { w: 2.6, c: INK, seed: 31, a: 1.1, alpha });
  stroke([
    [x - s * 0.46, y - s * 0.08],
    [x + s * 0.46, y - s * 0.08],
    [x + s * 0.46, y + s * 0.5],
    [x - s * 0.46, y + s * 0.5],
  ], { close: true, w: 2.6, c: INK, seed: 32, a: 1.1, alpha, fill: "rgba(212,171,82,.82)" });
  circ(x, y + s * 0.16, s * 0.07, { c: GOLD, fill: GOLD, w: 1.4, seed: 33, a: 0.6, alpha });
}

function heroPoints() {
  const pts = [];
  for (let i = 0; i <= 90; i += 1) {
    const x = 860 + i * 7.4;
    const u = i / 90;
    let y = 590 + Math.sin(u * Math.PI * 2.5) * 78;
    y += 64 * Math.exp(-((i - 28) ** 2) / 26);
    y += 52 * Math.exp(-((i - 62) ** 2) / 18);
    pts.push([x, y]);
  }
  return pts;
}

const HERO = heroPoints();

function drawTitle(t) {
  drawMascot(96, 196, 132);
  const cards = [
    ["Insurance", (x, y, f) => umbrella(x, y - 10, 0.7 * f, f)],
    ["Savings", (x, y, f) => drawBag(x, y + 8, 48 * f, { alpha: f, seed: 7 })],
    ["Annuity", (x, y, f) => lockIcon(x, y - 6, f, f)],
  ];
  cards.forEach(([name, icon], i) => {
    const y = 300 + i * 88;
    const alpha = sstep(0.4 + i * 0.25, 1.1 + i * 0.25, t);
    text(name, 110, y, { font: "400 64px Didot, Georgia, serif", c: INK, alpha });
    const f = eout(sstep(0.6 + i * 0.25, 1.5 + i * 0.25, t));
    if (f > 0.02) icon(520, y - 18, f);
  });
  const loop = 11;
  const w = walkPath(HERO, t % loop, 0.3, 58, 130);
  stroke(HERO, { w: 1.5, c: FAINT, a: 0.55, seed: 5, alpha: sstep(0.3, 1.1, t) * 0.9 });
  const low = clamp((w.y - 600) / 90);
  if (low > 0.35) {
    const gust = [
      [w.x - 70, w.y - 150],
      [w.x - 20, w.y - 132],
      [w.x - 64, w.y - 118],
    ];
    stroke(gust, { w: 1.4, c: DIM, a: 0.8, seed: 60, alpha: low * 0.7, smooth: true });
  }
  fig({
    x: w.x,
    y: w.y,
    s: 148,
    dir: w.dir,
    u: w.u,
    st: low > 0.72 ? Math.max(w.st, 0.7) : w.st,
    seed: 4,
    band: GOLD,
    alpha: sstep(0.4, 1.2, t),
    fill: FILL,
    ground: w.ground,
    umbrella: true,
    money: true,
    lean: low * 0.2,
    squat: low * 0.05,
  });
}

function yearAxis(t, y, x0, x1, last, step) {
  const draw = eout(sstep(0.3, 1.4, t));
  stroke([[x0, y], [x1, y]], { w: 1.6, c: FAINT, seed: 3, a: 0.4, f: draw });
  for (let i = 0; i <= last; i += 1) {
    const x = x0 + (x1 - x0) * (i / last);
    const show = sstep(0.35 + i * 0.03, 0.8 + i * 0.03, t);
    if (show < 0.02) continue;
    const big = i % step === 0;
    stroke([[x, y - (big ? 10 : 5)], [x, y + (big ? 10 : 5)]], {
      w: 1.3, c: FAINT, seed: 20 + i, a: 0.3, alpha: show,
    });
    if (big) {
      text(i === 0 ? "TODAY" : String(i), x, y + 32, {
        font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif',
        c: DIM, align: "center", alpha: show, track: "0.08em",
      });
    }
  }
}

function drawInsuranceArt(t) {
  const y = 470;
  const x0 = 220;
  const x1 = 1420;
  yearAxis(t, y, x0, x1, 30, 5);
  const f = eout(sstep(0.5, 1.8, t));
  if (f < 0.02) return;
  const yOf = (p) => y - 24 - ((p - 0.88) / 0.12) * 150;
  const line = [];
  for (let i = 0; i <= 30; i += 1) {
    const living = 1 - (0.10 * i) / 30;
    line.push([x0 + (x1 - x0) * (i / 30), yOf(living)]);
  }
  stroke(line, { w: 2.4, c: INK, seed: 40, a: 0.6, alpha: f, smooth: true });
  umbrella(78, yOf(1) - 8, 0.72, f);
  caps("STILL LIVING", x0 + 8, yOf(1) - 28, { alpha: f, c: GOLD });
  text("100%", x0 + 36, yOf(1) + 36, { font: "400 28px Didot, Georgia, serif", c: INK, alpha: f });
  const payX = x1;
  const payY = yOf(0.9);
  stroke([[payX, payY], [payX, y - 8]], { w: 1.4, c: GOLD, seed: 46, a: 0.4, alpha: f });
  text("90%", payX - 16, payY - 46, { font: "400 32px Didot, Georgia, serif", c: INK, align: "right", alpha: f });
  text("$1,000,000", payX - 16, payY - 16, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, align: "right", alpha: f,
  });
}

function drawSavingsTable(t) {
  const head = sstep(0.25, 0.8, t);
  const cols = [760, 900, 1120, 1360];
  const labels = ["YEAR", "DEPOSIT", "AT YEAR 10", "WORTH TODAY"];
  labels.forEach((label, i) => caps(label, cols[i], 78, { alpha: head }));
  stroke([[740, 92], [1560, 92]], { w: 1.3, c: FAINT, a: 0.3, seed: 4, alpha: head });
  const SAVINGS_ROWS = [];
  SAVINGS_ROWS.forEach((row, i) => {
    const a = sstep(0.3 + i * 0.04, 0.75 + i * 0.04, t);
    if (a < 0.02) return;
    const y = 128 + i * 34;
    const loss = row.kind === "loss";
    const c = loss ? MONEYC : INK;
    const font = "400 26px Didot, Georgia, serif";
    text(loss ? "5 loss" : String(row.year), cols[0], y, { font, c, alpha: a });
    text(loss ? "half of 50,000" : money(row.deposit), cols[1], y, { font, c, alpha: a });
    text(money(row.atTen), cols[2], y, { font, c, alpha: a });
    text(money(row.today), cols[3], y, { font, c, alpha: a });
  });
}

function drawAnnuityArt(t) {
  const x0 = 160;
  const x1 = 1440;
  const yOf = (p) => 258 + (1 - p) * 150;
  yearAxis(t, 450, x0, x1, 11, 1);
  const f = eout(sstep(0.45, 1.6, t));
  if (f < 0.02) return;
  const steps = [[0, 1], [5, 1], [5, 0.5], [10, 0.5], [10, 0], [11, 0]];
  const line = steps.map(([year, p]) => [x0 + (x1 - x0) * (year / 11), yOf(p)]);
  stroke(line, { w: 2.4, c: GOLD, seed: 44, a: 0.5, alpha: f });
  caps("STILL LIVING", x0, yOf(1) - 52, { alpha: f, c: GOLD });
  text("100%", x0 + 280, yOf(1) - 22, { font: "400 32px Didot, Georgia, serif", c: INK, alpha: f });
  text("50%", x0 + (x1 - x0) * (7.2 / 11), yOf(0.5) - 18, {
    font: "400 32px Didot, Georgia, serif", c: GOLD, alpha: f,
  });
  text("none", x0 + (x1 - x0) * (10.2 / 11), yOf(0) - 16, {
    font: "400 28px Didot, Georgia, serif", c: MONEYC, alpha: f,
  });
}

function drawQuestion(t, problem, box) {
  const head = sstep(0.1, 0.6, t);
  const x = box?.x ?? 90;
  const y0 = box?.y ?? 58;
  caps(problem.kicker.toUpperCase(), x, y0, { alpha: head, c: "#e9c98a" });
  problem.lines.forEach((row, i) => {
    const y = y0 + 42 + i * (box ? 36 : 32);
    const alpha = sstep(0.2, 0.9, t);
    if (box) fit(row, x, y, box.w, 24, { c: "#d6d1c6", alpha });
    else {
      text(row, x, y, {
        font: '400 24px "Avenir Next", "Helvetica Neue", sans-serif',
        c: "#d6d1c6",
        alpha,
      });
    }
  });
}

function dollar(n) {
  return n == null ? "—" : money(n);
}

function drawScores(t, deal, teams, names) {
  const reveal = sstep(0.2, 0.8, t);
  const n = Math.max(1, teams.length);
  const pitch = n > 8 ? 28 : n > 6 ? 32 : 36;
  const block = 48 + n * pitch;
  const y0 = deal == null
    ? Math.round(250 + Math.max(0, (620 - block) / 2))
    : Math.min(560, 840 - block);
  const wide = deal == null;
  const cols = wide
    ? { name: 64, a: 250, b: 460, c: 680, d: 900, round: 1120, total: 1380 }
    : { name: 72, a: 340, b: 620, round: 960, total: 1260 };
  caps("TEAM", cols.name, y0, { alpha: reveal });
  if (deal === "insurance") {
    caps("FAIR PRICE", cols.a, y0, { alpha: reveal });
    caps("DEAL", cols.b, y0, { alpha: reveal });
  } else if (deal === "savings") {
    caps("ACCUMULATED", cols.a, y0, { alpha: reveal });
    caps("TODAY", cols.b, y0, { alpha: reveal });
  } else if (deal === "annuity") {
    caps("DEAL", cols.a, y0, { alpha: reveal });
  } else {
    caps("INSURANCE", cols.a, y0, { alpha: reveal });
    caps("LATER", cols.b, y0, { alpha: reveal });
    caps("TODAY", cols.c, y0, { alpha: reveal });
    caps("ANNUITY", cols.d, y0, { alpha: reveal });
  }
  caps(deal == null ? "PRACTICE ROUND" : "SCORED THIS ROUND", cols.round, y0, { alpha: reveal, track: "0.06em" });
  caps("TOTAL SCORE", cols.total, y0, { alpha: reveal, track: "0.08em" });
  stroke([[64, y0 + 12], [1560, y0 + 12]], { w: 1.2, c: FAINT, a: 0.3, seed: 8, alpha: reveal });
  const num = n > 8 ? 22 : 28;
  teams.forEach((team, i) => {
    const y = y0 + 44 + i * pitch;
    const scored = practiceScore(team);
    const earned = roundPoints(deal, scored);
    if (names) fit(names[i], cols.name, y, 200, num, { c: GOLD, alpha: reveal });
    else text(String(i + 1), cols.name, y, { font: `400 ${num}px Didot, Georgia, serif`, c: GOLD, alpha: reveal });
    const cell = (value, x, color = INK) => text(value, x, y, {
      font: `400 ${num}px Didot, Georgia, serif`, c: color, alpha: reveal,
    });
    if (deal === "insurance") {
      cell(dollar(team.insurance), cols.a);
      cell(team.insuranceDeal || "—", cols.b, DIM);
    } else if (deal === "savings") {
      cell(dollar(team.savingsFuture), cols.a);
      cell(dollar(team.savingsPresent), cols.b);
    } else if (deal === "annuity") {
      const word = team.annuity || "—";
      cell(word, cols.a, word === "bad" ? BAD : word === "good" ? GOOD : DIM);
    } else {
      cell(dollar(team.insurance), cols.a);
      cell(dollar(team.savingsFuture), cols.b);
      cell(dollar(team.savingsPresent), cols.c);
      const word = team.annuity || "—";
      cell(word, cols.d, word === "bad" ? BAD : word === "good" ? GOOD : DIM);
    }
    cell(String(earned), cols.round, GOLD);
    cell(String(scored.total), cols.total, GOLD);
  });
}

function verdict(deal, t) {
  const a = eout(sstep(0.15, 0.7, t));
  if (a < 0.02 || !deal) return;
  if (deal === "insurance") {
    text(`Fair price  $${money(PRACTICE.insurance)}`, 980, 188, {
      font: "400 36px Didot, Georgia, serif", c: GOLD, alpha: a,
    });
  } else if (deal === "savings") {
    text(`Accumulated savings  $${money(PRACTICE.savingsFuture)}`, 90, 220, {
      font: "400 40px Didot, Georgia, serif", c: GOLD, alpha: a,
    });
    text(`Worth today  $${money(PRACTICE.savingsPresent)}`, 90, 272, {
      font: "400 40px Didot, Georgia, serif", c: GOLD, alpha: a,
    });
  } else if (deal === "annuity") {
    text("Bad deal", 1240, 248, {
      font: "400 40px Didot, Georgia, serif", c: BAD, alpha: a,
    });
  }
}

function drawTotalBoard(t, names, totals) {
  const a = sstep(0.15, 0.7, t);
  const mark = drawMascot(96, 150, 88);
  text("Scoreboard", 120 + mark, 168, { font: "400 56px Didot, Georgia, serif", c: INK, alpha: a });
  const list = totals || [];
  const n = Math.max(1, list.length);
  const pitch = n > 8 ? 36 : 48;
  const y0 = 300;
  caps("TEAM", 160, y0, { alpha: a });
  caps("TOTAL", 980, y0, { alpha: a });
  stroke([[140, y0 + 14], [1200, y0 + 14]], { w: 1.2, c: FAINT, a: 0.3, seed: 8, alpha: a });
  list.forEach((total, i) => {
    const y = y0 + 56 + i * pitch;
    const label = names?.[i] || `Group ${i + 1}`;
    fit(label, 160, y, 520, 36, { c: GOLD, alpha: a });
    text(String(total), 980, y, { font: "400 36px Didot, Georgia, serif", c: INK, alpha: a });
  });
}

function promptWalker(t, x, y) {
  const a = sstep(0.2, 0.9, t);
  fig({
    x, y, s: 150, dir: 1, u: (t * 0.35) % 1, seed: 4, band: GOLD, alpha: a, fill: FILL, umbrella: true,
  });
  drawBag(x + 150, y - 70, 72, { alpha: a, seed: 9 });
}

function drawPayout(t) {
  const x0 = 980;
  const x1 = 1520;
  const top = 250;
  const bot = 560;
  const f = eout(sstep(0.2, 1.1, t));
  if (f < 0.02) return;
  const line = [];
  for (let i = 0; i <= 30; i += 1) {
    const value = 1000000 / (1.05 ** (30 - i));
    line.push([x0 + (x1 - x0) * (i / 30), bot - (value / 1000000) * (bot - top)]);
  }
  stroke(line, { w: 2.4, c: GOLD, seed: 40, a: 0.5, alpha: f, smooth: true });
  text("$1,000,000", x1, top - 16, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, align: "right", alpha: f,
  });
  caps("PAYOUT", x0, top - 16, { alpha: f, c: GOLD });
}

const READ = "#d6d1c6";

function deckLine(label, value, y, alpha) {
  text(label, 90, y, { font: "400 32px Didot, Georgia, serif", c: READ, alpha });
  text(value, 720, y, { font: "400 32px Didot, Georgia, serif", c: GOLD, alpha });
}

function drawDeck(deal, t, step) {
  const a = sstep(0.15, 0.6, t);
  if (deal === "insurance") {
    text("The fair price", 120, 250, { font: "400 44px Didot, Georgia, serif", c: INK, alpha: a });
    deckLine("Start with", "$1,000,000", 320, a);
    deckLine("Divide by 1.05 to the 30th", `$${money(PRACTICE.insuranceDiscount)}`, 380, a);
    deckLine("Then times 10%", `$${money(PRACTICE.insurance)}`, 440, a);
    drawPayout(t);
    return;
  }
  if (deal === "savings") {
    text("Accumulated savings", 120, 250, { font: "400 44px Didot, Georgia, serif", c: INK, alpha: a });
    deckLine("No-loss value", `$${money(SAVINGS_STEPS.full)}`, 330, a);
    deckLine("Year-5 balance", `$${money(SAVINGS_STEPS.year5)}`, 378, a);
    deckLine("Half of that balance", `$${money(SAVINGS_STEPS.half)}`, 426, a);
    deckLine("Grown five more years", `$${money(SAVINGS_STEPS.grown)}`, 474, a);
    deckLine("30% of that loss", `$${money(SAVINGS_STEPS.chance)}`, 522, a);
    deckLine("Likely accumulated savings", `$${money(SAVINGS_STEPS.likely)}`, 580, a);
    drawBag(1360, 420, 120, { alpha: a, seed: 12 });
    return;
  }
  text("The fair price", 120, 220, { font: "400 40px Didot, Georgia, serif", c: INK, alpha: a });
  text("Bad deal. $1,000,000 is more than the stream is worth.", 120, 268, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: "#e0604f", alpha: a,
  });
  caps("YEAR", 120, 312, { alpha: a, c: READ });
  caps("PAID TO", 280, 312, { alpha: a, c: READ });
  caps("EXPECTED PAYMENT", 520, 312, { alpha: a, c: READ });
  caps("PRESENT VALUE SO FAR", 820, 312, { alpha: a, c: READ });
  const rows = Math.max(0, Math.min(10, step | 0));
  for (let i = 0; i < rows; i += 1) {
    const row = ANNUITY_ROWS[i];
    const y = 348 + i * 30;
    const show = sstep(0.05 * i, 0.25 + 0.05 * i, t);
    text(`Year ${row.year}`, 120, y, { font: "400 24px Didot, Georgia, serif", c: READ, alpha: show });
    text(row.who, 280, y, { font: "400 24px Didot, Georgia, serif", c: READ, alpha: show });
    text(`$${money(row.pay)}`, 520, y, { font: "400 24px Didot, Georgia, serif", c: GOLD, alpha: show });
    text(`$${money(row.total)}`, 820, y, { font: "400 24px Didot, Georgia, serif", c: GOLD, alpha: show });
  }
}

export function titleWalker(t) {
  const w = walkPath(HERO, t % 11, 0.3, 58, 130);
  return { x: w.x, y: w.y, s: 148 };
}

export function drawBlairV2(t, deal, options = {}) {
  const teams = options.teams || [];
  const names = options.names || null;
  if (deal === "title") {
    drawTitle(t);
    return;
  }
  if (deal === "scoreboard") {
    drawTotalBoard(t, names, options.totals || []);
    return;
  }
  const problem = V2_PROBLEMS.find((item) => item.id === deal) || V2_PROBLEMS[0];
  const step = options.breakdown | 0;
  if (step <= 0) {
    drawQuestion(t, problem, problem.id === "insurance" ? { x: 80, y: 70, w: 760 } : null);
    if (problem.id === "insurance") promptWalker(t, 1180, 640);
    if (problem.id === "savings") drawBag(1100, 520, 160, { alpha: sstep(0.2, 0.8, t), seed: 11 });
    if (problem.id === "annuity") {
      drawBag(1240, 520, 140, { alpha: sstep(0.2, 0.8, t), seed: 14 });
    }
    return;
  }
  drawQuestion(Math.min(t, 2), problem, { x: 80, y: 28, w: 1400 });
  drawDeck(problem.id, t, step);
}
