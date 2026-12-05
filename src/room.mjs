// Shared-screen picture. Drawing is the deck engine in noir.mjs.
import {
  W, H, INK, DIM, FAINT, GOLD, BG, FILL, MONEYC,
  useContext, setClock, grain,
  stroke, circ, text, qmark, fig, walkPath, pose,
  eout, sstep, clamp, at, plen,
} from "./noir.mjs";

const HX = [430, 248];
const WX = [760, 690];
const FX = [150, 690];
const GROUND = [[110, 828], [460, 800], [820, 832], [1160, 796], [1490, 824]];
const POSES = ["scratch", "phone", "weigh", "tip", "behind", "cheer", "hands", "flail", "weigh", "phone"];

const cv = document.getElementById("c");
const ctx = cv.getContext("2d");
useContext(ctx);

let teams = 8;
let mode = "each";
let lives = 100;
let active = 0;
const spots = Array.from({ length: 10 }, (_, i) => seedSpot(i));
let dragging = false;
let started = performance.now();

const livesInput = document.getElementById("lives");
const modeEach = document.getElementById("mode-each");
const modeSplit = document.getElementById("mode-split");
const teamButtons = [...document.querySelectorAll("[data-teams]")];

function seedSpot(i) {
  const mixes = [
    [0.34, 0.33, 0.33],
    [0.62, 0.22, 0.16],
    [0.18, 0.64, 0.18],
    [0.16, 0.2, 0.64],
    [0.48, 0.36, 0.16],
    [0.22, 0.28, 0.5],
    [0.4, 0.18, 0.42],
    [0.28, 0.46, 0.26],
    [0.55, 0.15, 0.3],
    [0.2, 0.4, 0.4],
  ];
  const [h, w, f] = mixes[i];
  return { h, w, f };
}

function shares() {
  if (mode === "each") return Array.from({ length: teams }, () => lives);
  const base = Math.floor(lives / teams);
  const extra = lives % teams;
  return Array.from({ length: teams }, (_, i) => base + (i < extra ? 1 : 0));
}

function xy(b) {
  return [b.h * HX[0] + b.w * WX[0] + b.f * FX[0], b.h * HX[1] + b.w * WX[1] + b.f * FX[1]];
}

function area(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
}

function bary(p) {
  const den = area(HX, WX, FX) || 1;
  let h = area(p, WX, FX) / den;
  let w = area(HX, p, FX) / den;
  let f = area(HX, WX, p) / den;
  h = Math.max(0, h); w = Math.max(0, w); f = Math.max(0, f);
  const s = h + w + f || 1;
  return { h: h / s, w: w / s, f: f / s };
}

function stagePoint(ev) {
  const r = cv.getBoundingClientRect();
  return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H];
}

function insideTri(p) {
  const b = bary(p);
  const q = xy(b);
  return Math.hypot(q[0] - p[0], q[1] - p[1]) < 28;
}

function rowAt(y) {
  const i = Math.floor((y - 324) / 34);
  if (i < 0 || i >= teams) return -1;
  return i;
}

function applyHash() {
  const q = new URLSearchParams(location.search);
  if (q.get("teams")) teams = clamp(+q.get("teams"), 6, 10);
  if (q.get("lives")) lives = Math.max(1, +q.get("lives") || 100);
  if (q.get("mode") === "split") mode = "split";
  if (q.get("team")) active = clamp((+q.get("team") || 1) - 1, 0, teams - 1);
  livesInput.value = String(lives);
  modeEach.checked = mode === "each";
  modeSplit.checked = mode === "split";
  paintTeams();
  const still = q.get("still");
  if (still != null) started = performance.now() - (+still || 0) * 1000;
}

function paintTeams() {
  teamButtons.forEach(btn => btn.classList.toggle("on", +btn.dataset.teams === teams));
}

function lifeLine(n) {
  return `— of ${n}  ·  —%`;
}

function spotLine(b) {
  const pct = v => Math.round(v * 100);
  return `Health ${pct(b.h)}  ·  Profession ${pct(b.w)}  ·  Annuity ${pct(b.f)}`;
}

function scoreUrl(i) {
  const b = spots[i];
  const n = shares()[i];
  const q = new URLSearchParams({
    team: String(i + 1),
    lives: String(n),
    h: String(Math.round(b.h * 100)),
    w: String(Math.round(b.w * 100)),
    f: String(Math.round(b.f * 100)),
  });
  return `scorecard.html?${q}`;
}

function qrModules(data) {
  const qr = window.qrcode(0, "M");
  qr.addData(data);
  qr.make();
  return qr;
}

function drawQR(data, x, y, cell) {
  const qr = qrModules(data);
  const n = qr.getModuleCount();
  const pad = 2;
  const size = (n + pad * 2) * cell;
  ctx.fillStyle = INK;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = BG;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) ctx.fillRect(x + (c + pad) * cell, y + (r + pad) * cell, cell, cell);
    }
  }
  return size;
}

function arm(name, which) {
  if (name === "weigh") return which === "F" ? pose.weighF : pose.weighB;
  if (name === "cheer") return which === "F" ? pose.cheerF : pose.cheerB;
  if (name === "flail") return which === "F" ? pose.flailF : pose.flailB;
  if (name === "scratch") return which === "F" ? pose.scratch : pose.behind;
  if (name === "phone") return which === "F" ? pose.phone : pose.behind;
  if (name === "tip") return which === "F" ? pose.tip : pose.behind;
  if (name === "behind") return which === "F" ? pose.behind : pose.behind;
  if (name === "hands") return which === "F" ? pose.hands : pose.hands2;
  return null;
}

function drawFrame(t) {
  const box = [[64, 188], [1536, 188], [1536, 868], [64, 868], [64, 188]];
  stroke(box, { w: 1.6, c: FAINT, a: 0.7, seed: 4, f: eout(t / 1.2) });
}

function drawTriangle(t) {
  const f = eout(Math.min(1, t / 1.5));
  const tri = [HX, WX, FX, HX];
  stroke(tri, { w: 2.2, c: INK, a: 1.1, seed: 21, f, close: true, fill: "rgba(212,171,82,.08)" });
  text("Health", HX[0] - 46, HX[1] - 18, { font: '400 28px Didot, Georgia, serif', c: INK, align: "center", alpha: sstep(0.2, 0.8, t) });
  text("Insurance", HX[0] - 46, HX[1] + 8, { font: '400 15px "Avenir Next"', c: DIM, align: "center", alpha: sstep(0.4, 1, t) });
  text("Profession", WX[0] + 16, WX[1] + 8, { font: '400 22px Didot, Georgia, serif', c: INK, align: "left", alpha: sstep(0.3, 0.9, t) });
  text("Annuity", FX[0] - 16, FX[1] + 8, { font: '400 22px Didot, Georgia, serif', c: INK, align: "right", alpha: sstep(0.3, 0.9, t) });
  for (let i = 0; i < teams; i++) {
    const p = xy(spots[i]);
    const on = i === active;
    circ(p[0], p[1], on ? 9 : 5, { c: on ? GOLD : INK, fill: on ? GOLD : FILL, w: 1.6, a: 0.5, seed: 40 + i, alpha: sstep(0.5 + i * 0.04, 1.1 + i * 0.04, t) });
  }
}

function drawCard(t) {
  const rule = [[980, 214], [980, 700]];
  stroke(rule, { w: 2, c: GOLD, a: 0.4, seed: 8, f: eout(t / 1.1) });
  text("Scorecard", 1008, 236, { font: '400 40px Didot, Georgia, serif', c: INK, alpha: sstep(0.15, 0.7, t) });
  text("28 of 100 · 28%     or     91 of 326 · 28%", 1008, 268, { font: '400 16px "Avenir Next"', c: DIM, alpha: sstep(0.3, 0.9, t) });
  text(spotLine(spots[active]), 1008, 296, { font: '400 16px "Avenir Next"', c: GOLD, alpha: sstep(0.45, 1, t) });
  const allot = shares();
  for (let i = 0; i < teams; i++) {
    const y = 348 + i * 34;
    const on = i === active;
    const a = sstep(0.35 + i * 0.05, 0.85 + i * 0.05, t);
    if (on) stroke([[1004, y - 24], [1360, y - 24], [1360, y + 10], [1004, y + 10], [1004, y - 24]], { w: 1.2, c: GOLD, a: 0.35, seed: 60 + i, alpha: a * 0.9 });
    text(String(i + 1), 1024, y, { font: '400 24px Didot, Georgia, serif', c: on ? GOLD : INK, alpha: a });
    text(lifeLine(allot[i]), 1080, y, { font: '400 24px Didot, Georgia, serif', c: on ? INK : DIM, alpha: a });
  }
}

function drawGround(t) {
  stroke(GROUND, { w: 2.4, c: GOLD, a: 0.45, seed: 100, alpha: 0.4 + 0.5 * eout(Math.min(1, t / 2)), f: eout(Math.min(1, t / 2)) });
  const L = plen(GROUND);
  const total = L[L.length - 1];
  for (let i = 0; i < 5; i++) {
    const p = at(GROUND, total * (i + 1) / 6, L);
    const pop = sstep(0.8 + i * 0.18, 1.3 + i * 0.18, t);
    qmark(p.x, p.y - 78 + 4 * Math.sin(t * 2 + i), 26, (0.55 + 0.35 * Math.sin(t * 2 + i)) * pop, i % 2 ? GOLD : MONEYC);
  }
  const wk = walkPath(GROUND, t, 0.5, 78, 68);
  fig({ x: wk.x, y: wk.y, s: 96, dir: wk.dir, u: wk.u, st: wk.st, seed: 12, ground: wk.ground, band: GOLD });
}

function drawTeams(t) {
  const left = 150;
  const right = 900;
  for (let i = 0; i < teams; i++) {
    const x = teams === 1 ? 480 : left + (right - left) * (i / (teams - 1));
    const name = POSES[i];
    const moment = Math.floor(t / 3.2) % teams === i;
    const a = sstep(0.4 + i * 0.12, 1 + i * 0.12, t);
    fig({
      x, y: 824, s: moment ? 72 : 60, dir: i % 2 ? -1 : 1, u: 0, st: 1, seed: 3 + i,
      alpha: a,
      armF: arm(name, "F"),
      armB: arm(name, "B"),
      hatTilt: name === "tip" && moment ? -0.5 : 0,
      hatLift: name === "tip" && moment ? 0.04 : 0,
      laugh: name === "cheer" && moment,
      band: INK,
    });
  }
}

function titleBox() {
  const el = document.getElementById("life-word");
  const stage = document.getElementById("stage").getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return {
    x: (r.left - stage.left) / stage.width * W + r.width / stage.width * W / 2,
    y: (r.top - stage.top) / stage.height * H + r.height / stage.height * H / 2,
  };
}

function drawBeam(t) {
  const fade = 1 - sstep(5.2, 7.2, t);
  if (fade < 0.02) return;
  const wk = walkPath(GROUND, Math.min(t, 4), 0.5, 78, 68);
  const from = [wk.x + 30, wk.y - 90];
  let aim;
  try { aim = titleBox(); } catch { aim = [280, 120]; }
  const tremor = fade > 0.2 ? [7 * Math.sin(t * 1.3), 5 * Math.cos(t * 1.7)] : [0, 0];
  const tx = aim.x + tremor[0];
  const ty = aim.y + tremor[1];
  const spread = 70;
  ctx.save();
  ctx.globalAlpha = 0.55 * fade;
  ctx.fillStyle = "rgba(0,0,0,.55)";
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = fade;
  ctx.beginPath();
  ctx.moveTo(from[0], from[1]);
  ctx.lineTo(tx - spread, ty - 28);
  ctx.lineTo(tx + spread, ty + 28);
  ctx.closePath();
  const g = ctx.createRadialGradient(tx, ty, 10, tx, ty, 160);
  g.addColorStop(0, "rgba(255,244,220,.55)");
  g.addColorStop(1, "rgba(255,190,100,0)");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  document.getElementById("life-word").classList.toggle("lit", fade > 0.35);
}

function frame(now) {
  const t = (now - started) / 1000;
  setClock(t, 1 / 60);
  const dpr = window.devicePixelRatio || 1;
  const k = Math.min(innerWidth / W, innerHeight / H);
  const stage = document.getElementById("stage");
  stage.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`;
  const bw = Math.round(W * k * dpr);
  const bh = Math.round(H * k * dpr);
  if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  drawFrame(t);
  drawTriangle(t);
  drawCard(t);
  drawGround(t);
  drawTeams(t);
  const qx = 1416, qy = 360;
  const qrSize = drawQR(scoreUrl(active), qx, qy, 2);
  text("Phone", qx, qy + qrSize + 16, { font: '400 13px "Avenir Next"', c: DIM, align: "left", alpha: sstep(1, 1.6, t) });
  drawBeam(t);
  grain();
  requestAnimationFrame(frame);
}

cv.addEventListener("pointerdown", ev => {
  const p = stagePoint(ev);
  if (p[0] > 990 && p[1] > 260 && p[1] < 780) {
    const i = rowAt(p[1]);
    if (i >= 0) active = i;
    return;
  }
  if (insideTri(p)) {
    dragging = true;
    spots[active] = bary(p);
    cv.setPointerCapture(ev.pointerId);
  }
});
cv.addEventListener("pointermove", ev => {
  if (!dragging) return;
  spots[active] = bary(stagePoint(ev));
});
cv.addEventListener("pointerup", () => { dragging = false; });

teamButtons.forEach(btn => btn.addEventListener("click", () => {
  teams = +btn.dataset.teams;
  if (active >= teams) active = teams - 1;
  paintTeams();
}));
modeEach.addEventListener("change", () => { if (modeEach.checked) mode = "each"; });
modeSplit.addEventListener("change", () => { if (modeSplit.checked) mode = "split"; });
livesInput.addEventListener("input", () => {
  const n = parseInt(livesInput.value, 10);
  if (n > 0) lives = n;
});

document.getElementById("open-card").addEventListener("click", () => {
  window.open(scoreUrl(active), "scorecard");
});

applyHash();
requestAnimationFrame(frame);
