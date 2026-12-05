// Shared screen. The line work and the coats are the deck engine.
import spec from "../spec/accumulation.json" with { type: "json" };
import { spotReadout } from "./lives.mjs";
import { blairTotals } from "./blair.mjs";
import { drawBlair, fitLabel } from "./blair-draw.mjs";
import { buildRound, FOCUS } from "./span.mjs";
import { drawPodium, drawRun, WALK_AT, SCORE_AT } from "./lives-draw.mjs";
import { successRule } from "./success.mjs";
import {
  KEY_LABELS, NAME_MAX, PROBLEM_KEYS,
  blankClass, blankTimer, blairScores, cleanName, cleanOrder, clearState, clockText, go,
  indexOfKind, indexOfLives, loadState, numericAnswer, pauseTimer, resize, runForTeam, saveState,
  stageAt, stages, startTimer, teamLabel, timerCue, timerLeft, timerStarted, withGuess,
} from "./class.mjs";
import {
  W, H, INK, DIM, GOLD, BG, FILL, MONEYC,
  useContext, setClock, ambient, grain,
  stroke, circ, text, fig, walkPath, pose,
  eout, sstep, ease, clamp, lerp, add, sub, mul,
} from "./noir.mjs";

const HX = [640, 300];
const WX = [980, 680];
const FX = [340, 680];
const PLACED = { h: 0.48, w: 0.12, f: 0.40 };
const FAINT = "#5d5a54";
const POSES = ["scratch", "phone", "weigh", "tip", "behind", "cheer", "hands", "flail", "weigh", "phone"];

const cv = document.getElementById("c");
const ctx = cv.getContext("2d");
useContext(ctx);
const beamEl = document.getElementById("spotBeam");
const dimEl = document.getElementById("spotDim");

let teams = 8;
let mode = "each";
let lives = 100;
let active = 0;
let dragging = false;
let cardOpen = false;
let started = performance.now();
let scripted = true;
let blairOn = false;
let blairDeal = "annuity";
let showBlair = false;
let carried = [];
let livesOn = false;
let livesBeat = "run";
let round = null;
let classOn = false;
let classState = null;

const homeSpots = [
  { h: 0.34, w: 0.33, f: 0.33 },
  { h: 0.62, w: 0.22, f: 0.16 },
  { h: 0.18, w: 0.64, f: 0.18 },
  { h: 0.16, w: 0.20, f: 0.64 },
  { h: 0.48, w: 0.36, f: 0.16 },
  { h: 0.22, w: 0.28, f: 0.50 },
  { h: 0.40, w: 0.18, f: 0.42 },
  { h: 0.28, w: 0.46, f: 0.26 },
  { h: 0.55, w: 0.15, f: 0.30 },
  { h: 0.20, w: 0.40, f: 0.40 },
];
const readouts = new Map();

const livesInput = document.getElementById("lives");
const modeEach = document.getElementById("mode-each");
const modeSplit = document.getElementById("mode-split");
const teamButtons = [...document.querySelectorAll("[data-teams]")];

function remember(point) {
  const key = `${point.h.toFixed(3)}:${point.w.toFixed(3)}:${point.f.toFixed(3)}`;
  if (!readouts.has(key)) readouts.set(key, spotReadout(spec, point));
  return readouts.get(key);
}

function shares() {
  if (mode === "each") return Array.from({ length: teams }, () => lives);
  const base = Math.floor(lives / teams);
  const extra = lives % teams;
  return Array.from({ length: teams }, (_, i) => base + (i < extra ? 1 : 0));
}

function mix(a, b, t) {
  return { h: lerp(a.h, b.h, t), w: lerp(a.w, b.w, t), f: lerp(a.f, b.f, t) };
}

function xy(b) {
  return [b.h * HX[0] + b.w * WX[0] + b.f * FX[0], b.h * HX[1] + b.w * WX[1] + b.f * FX[1]];
}

function area(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
}

function bary(p) {
  const den = area(HX, WX, FX) || 1;
  let h = Math.max(0, area(p, WX, FX) / den);
  let w = Math.max(0, area(HX, p, FX) / den);
  let f = Math.max(0, area(HX, WX, p) / den);
  const s = h + w + f || 1;
  return { h: h / s, w: w / s, f: f / s };
}

function stagePoint(ev) {
  const r = cv.getBoundingClientRect();
  return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H];
}

function insideTri(p) {
  const q = xy(bary(p));
  return Math.hypot(q[0] - p[0], q[1] - p[1]) < 36;
}

function groundY(x) {
  return lerp(896, 860, clamp((x - 120) / 1360));
}

function slotX(i) {
  if (teams === 1) return 800;
  return 150 + (1460 - 150) * (i / (teams - 1));
}

function arm(name, which) {
  if (name === "weigh") return which === "F" ? pose.weighF : pose.weighB;
  if (name === "cheer") return which === "F" ? pose.cheerF : pose.cheerB;
  if (name === "flail") return which === "F" ? pose.flailF : pose.flailB;
  if (name === "scratch") return which === "F" ? pose.scratch : pose.behind;
  if (name === "phone") return which === "F" ? pose.phone : pose.behind;
  if (name === "tip") return which === "F" ? pose.tip : pose.behind;
  if (name === "behind") return pose.behind;
  if (name === "hands") return which === "F" ? pose.hands : pose.hands2;
  return null;
}

function beat(t) {
  const call3 = sstep(3.2, 4.4, t);
  const walk = walkPath([[528, groundY(528)], [500, 760], [560, 742]], t, 5.0, 42, 96);
  const place = ease(sstep(11.0, 14.2, t));
  const line = eout(sstep(11.6, 14.4, t));
  const react = sstep(13.4, 15.2, t) * (1 - sstep(18.5, 21, t));
  const read = [15.6, 17.3, 19.0, 20.7].map((t0) => eout(sstep(t0, t0 + 0.95, t)));
  const call4 = sstep(26.2, 27.6, t);
  const walk4 = walkPath([[slotX(3), groundY(slotX(3))], [slotX(3) - 20, groundY(slotX(3)) - 70]], t, 28.2, 28, 84);
  const who = call4 > 0.4 ? 3 : call3 > 0.2 ? 2 : -1;
  return { call3, walk, place, line, react, read, call4, walk4, who };
}

function spotNow(i, t) {
  if (scripted && i === 2) return mix(homeSpots[2], PLACED, beat(t).place);
  return homeSpots[i];
}

function coatAt(i, t) {
  const b = beat(t);
  if (scripted && i === 2 && t >= 5) {
    const done = b.walk.done && t > b.walk.tDone;
    return {
      x: b.walk.x, y: b.walk.y, u: done ? 0 : b.walk.u, st: done ? 1 : b.walk.st,
      dir: b.walk.dir, s: 96, ground: done ? null : b.walk.ground,
    };
  }
  if (scripted && i === 3 && t >= 28) {
    return {
      x: b.walk4.x, y: b.walk4.y, u: b.walk4.u, st: b.walk4.st,
      dir: b.walk4.dir, s: 84, ground: b.walk4.ground,
    };
  }
  const x = slotX(i);
  return { x, y: groundY(x), u: 0, st: 1, dir: i % 2 ? -1 : 1, s: 68, ground: null };
}

function pct(n) { return `${Math.round(n * 100)}%`; }
function times(n) { return `${n.toFixed(1)}×`; }

function applyHash() {
  const q = new URLSearchParams(location.search);
  if (q.get("teams")) teams = clamp(+q.get("teams"), 6, 10);
  if (q.get("lives")) lives = Math.max(1, +q.get("lives") || 100);
  if (q.get("mode") === "split") mode = "split";
  if (q.get("team")) active = clamp((+q.get("team") || 1) - 1, 0, teams - 1);
  if (q.get("card") === "1") cardOpen = true;
  if (q.get("chrome") === "1") document.body.classList.add("tools");
  if (q.get("play") === "0") scripted = false;
  blairOn = q.get("view") === "blair";
  blairDeal = q.get("deal") || "annuity";
  livesOn = q.get("view") === "lives";
  livesBeat = q.get("beat") || "run";
  showBlair = blairOn || q.get("carry") === "1" || livesOn;
  carried = showBlair ? blairTotals() : [];
  document.body.classList.toggle("blair", blairOn);
  document.body.classList.toggle("lives", livesOn);
  if (livesOn) round = buildRound(spec, lives);
  livesInput.value = String(lives);
  modeEach.checked = mode === "each";
  modeSplit.checked = mode === "split";
  teamButtons.forEach((btn) => btn.classList.toggle("on", +btn.dataset.teams === teams));
  const still = q.get("still");
  if (still != null) started = performance.now() - (+still || 0) * 1000;
}

function iconHealth(x, y, alpha) {
  const um = [];
  for (let i = 0; i <= 18; i += 1) {
    const th = Math.PI + (i / 18) * Math.PI;
    um.push([x + Math.cos(th) * 51, y + Math.sin(th) * 24]);
  }
  stroke(um, { w: 2.2, c: INK, seed: 11, a: 1.1, alpha, fill: FILL, close: true, smooth: true });
  stroke([[x, y], [x, y + 33]], { w: 2, c: INK, seed: 12, a: 0.6, alpha });
  stroke([[x + 62, y - 8], [x + 80, y - 8], [x + 90, y - 24], [x + 102, y + 10], [x + 112, y - 8], [x + 128, y - 8]], {
    w: 2, c: GOLD, seed: 13, a: 0.9, alpha, smooth: true,
  });
}

function iconWork(x, y, alpha) {
  stroke([[x - 54, y], [x + 54, y]], { w: 2.2, c: INK, seed: 21, a: 0.8, alpha });
  stroke([[x - 42, y], [x - 42, y + 39]], { w: 2, c: INK, seed: 22, a: 0.6, alpha });
  stroke([[x + 42, y], [x + 42, y + 39]], { w: 2, c: INK, seed: 23, a: 0.6, alpha });
  stroke([[x - 15, y - 3], [x - 15, y - 42], [x + 24, y - 42], [x + 24, y - 3]], { w: 2, c: DIM, seed: 24, a: 0.6, alpha, fill: FILL });
  circ(x + 45, y + 27, 7, { w: 1.6, c: GOLD, seed: 25, a: 0.5, alpha, fill: "rgba(212,171,82,.2)" });
  circ(x + 63, y + 36, 6, { w: 1.5, c: MONEYC, seed: 26, a: 0.5, alpha });
}

function iconSave(x, y, alpha) {
  stroke([[x - 24, y - 12], [x - 33, y + 24], [x, y + 39], [x + 33, y + 24], [x + 24, y - 12], [x - 24, y - 12]], {
    w: 2.1, c: GOLD, seed: 31, a: 1, alpha, fill: "rgba(212,171,82,.14)", close: true,
  });
  stroke([[x - 15, y - 12], [x - 12, y - 33], [x + 12, y - 33], [x + 15, y - 12]], { w: 1.8, c: GOLD, seed: 32, a: 0.8, alpha, fill: FILL });
  text("$", x, y + 12, { font: "400 24px Didot, Georgia, serif", c: GOLD, align: "center", alpha });
}

function drawTriangle(t) {
  const draw = eout(Math.min(1, t / 1.8));
  const tri = [HX, WX, FX, HX];
  stroke(tri, { w: 2.2, c: INK, a: 1.5, seed: 21, f: draw });
  const react = scripted ? beat(t).react : 0;
  if (react > 0.02) stroke(tri, { w: 2.6, c: GOLD, a: 1.3, seed: 22, alpha: react * (0.45 + 0.25 * Math.sin(t * 6)) });
  const label = sstep(0.4, 1.3, t);
  iconHealth(HX[0], HX[1] - 168, label);
  text("Health", HX[0], HX[1] - 78, { font: "400 52px Didot, Georgia, serif", c: INK, align: "center", alpha: label });
  text("Insurance", HX[0], HX[1] - 38, { font: '400 32px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, align: "center", alpha: label });
  iconWork(WX[0] + 8, WX[1] - 110, label);
  text("Profession", WX[0] - 48, WX[1] + 44, { font: "400 44px Didot, Georgia, serif", c: INK, align: "right", alpha: label });
  text("Spender", WX[0] - 48, WX[1] + 80, { font: '400 32px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, align: "right", alpha: label });
  iconSave(FX[0] - 96, FX[1] - 110, label);
  text("Annuity", FX[0] - 48, FX[1] + 44, { font: "400 44px Didot, Georgia, serif", c: INK, align: "right", alpha: label });
  text("Saver", FX[0] - 48, FX[1] + 80, { font: '400 32px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, align: "right", alpha: label });
  for (let i = 0; i < teams; i += 1) {
    if (classOn && !classState.spots[i]) continue;
    const p = xy(spotNow(i, t));
    const on = i === (scripted ? Math.max(beat(t).who, 0) : active) && (scripted ? beat(t).who === i : true);
    const show = sstep(0.6 + i * 0.05, 1.3 + i * 0.05, t);
    circ(p[0], p[1], on ? 8 : 5, { c: on ? GOLD : INK, fill: on ? GOLD : FILL, w: 1.5, a: 0.55, seed: 40 + i, alpha: show });
    if (classOn) fitLabel(teamLabel(classState, i), p[0] + 16, p[1] - 14, 150, 26, { c: on ? GOLD : DIM, alpha: show });
    else {
      text(String(i + 1), p[0] + 16, p[1] - 14, {
        font: "400 26px Didot, Georgia, serif", c: on ? GOLD : DIM, align: "left", alpha: show,
      });
    }
  }
}

function drawReadout(t) {
  const b = scripted ? beat(t) : { who: active, call3: 1, call4: 0, read: [1, 1, 1, 1] };
  const who = scripted ? 2 : active;
  if (!scripted || b.call3 > 0.02) {
    const shown = scripted ? b.call3 : 1;
    if (classOn) fitLabel(teamLabel(classState, who), 1140, 168, showBlair ? 300 : 420, 56, { c: GOLD, alpha: shown });
    else text(`Team ${who + 1}`, 1140, 168, { font: "400 56px Didot, Georgia, serif", c: GOLD, alpha: shown });
    if (showBlair && carried.length) {
      text("BLAIR", 1560, 132, {
        font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, align: "right", alpha: shown, track: "0.2em",
      });
      text(String(carried[who] ?? ""), 1560, 176, {
        font: "400 48px Didot, Georgia, serif", c: GOLD, align: "right", alpha: shown,
      });
    }
    const point = spotNow(who, t);
    const readout = remember(scripted ? PLACED : point);
    const lines = [
      ["To 68", pct(readout.survival * (scripted ? b.read[0] : 1))],
      ["Savings rate", pct(readout.savingsRate * (scripted ? b.read[1] : 1))],
      ["Median", times(readout.median * (scripted ? b.read[2] : 1))],
      ["Spread", `${times(readout.low * (scripted ? b.read[3] : 1))}–${times(readout.high * (scripted ? b.read[3] : 1))}`],
    ];
    lines.forEach((line, i) => {
      const a = scripted ? b.read[i] : 1;
      if (a < 0.02) return;
      const y = 278 + i * 100;
      text(line[0], 1140, y, { font: '400 32px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, alpha: a });
      text(line[1], 1140, y + 50, { font: "400 64px Didot, Georgia, serif", c: INK, alpha: a });
    });
    const goal = scripted ? b.read[3] : 1;
    if (goal > 0.02) {
      const [first, second] = successRule(scripted ? PLACED : point).lines;
      text(first, 1140, 688, { font: "400 32px Didot, Georgia, serif", c: GOLD, alpha: goal });
      text(second, 1140, 724, { font: "400 32px Didot, Georgia, serif", c: GOLD, alpha: goal });
    }
  }
  if (scripted && b.call4 > 0.02) {
    const coat = coatAt(3, t);
    text("Team 4", coat.x, coat.y - coat.s * 1.42, { font: "400 40px Didot, Georgia, serif", c: GOLD, align: "center", alpha: b.call4 });
  }
  const upcoming = [];
  for (let i = 0; i < teams; i += 1) {
    if (i === who) continue;
    if ((scripted || classOn) && i < who) continue;
    upcoming.push(classOn ? teamLabel(classState, i) : String(i + 1));
  }
  if (upcoming.length) {
    const a = sstep(0.8, 1.6, t);
    const take = classOn ? 2 : 3;
    const head = upcoming.slice(0, take).join(" · ");
    const tail = upcoming.length > take ? `${head} · …` : head;
    text("NEXT:", 1140, 216, {
      font: '400 28px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, alpha: a, track: "0.18em",
    });
    if (classOn) {
      ctx.font = '400 28px "Avenir Next", "Helvetica Neue", sans-serif';
      const w = ctx.measureText(tail).width;
      const size = w > 270 ? Math.max(16, Math.floor((28 * 270) / w)) : 28;
      text(tail, 1290, 216, { font: `400 ${size}px "Avenir Next", "Helvetica Neue", sans-serif`, c: INK, alpha: a });
    } else {
      text(tail, 1290, 216, {
        font: '400 28px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a, track: "0.14em",
      });
    }
  }
}

function drawGround(t) {
  const path = [[90, 900], [520, 889], [980, 877], [1520, 864]];
  stroke(path, { w: 2.2, c: GOLD, a: 0.55, seed: 90, alpha: 0.35 + 0.55 * eout(Math.min(1, t / 2.2)), f: eout(Math.min(1, t / 2.2)) });
}

function drawTeams(t) {
  const b = beat(t);
  for (let i = 0; i < teams; i += 1) {
    const coat = coatAt(i, t);
    const called = scripted ? b.who === i : classOn && i === active;
    const name = POSES[i];
    const show = sstep(0.3 + i * 0.08, 1.1 + i * 0.08, t);
    const aiming = scripted && i === 2 && t > 11.2 && t < 26;
    fig({
      x: coat.x, y: coat.y, s: coat.s, dir: coat.dir, u: coat.u, st: coat.st, seed: 3 + i,
      ground: coat.ground, alpha: show * (called || !scripted || b.who < 0 ? 1 : 0.72),
      band: called ? GOLD : INK,
      armF: aiming ? null : arm(name, "F"),
      armB: aiming ? null : arm(name, "B"),
      pointAt: aiming ? xy(spotNow(2, t)) : null,
      laugh: name === "cheer" && called,
    });
    if (classOn) {
      fitLabel(teamLabel(classState, i), coat.x, coat.y - coat.s * 1.12, Math.min(170, 1240 / teams), 28, {
        c: called ? GOLD : DIM, align: "center", alpha: show,
      });
    } else {
      text(String(i + 1), coat.x, coat.y - coat.s * 1.12, {
        font: "400 28px Didot, Georgia, serif", c: called ? GOLD : DIM, align: "center", alpha: show,
      });
    }
  }
}

function tieLine(t) {
  const b = beat(t);
  if (!scripted || b.line < 0.02) return;
  const coat = coatAt(2, t);
  const dot = xy(spotNow(2, t));
  const hand = [coat.x + coat.dir * 18, coat.y - coat.s * 0.42];
  stroke([hand, dot], { w: 1.4, c: GOLD, a: 0.7, seed: 77, f: b.line, alpha: 0.9 });
}

function flashlight(t) {
  const b = beat(t);
  const on = scripted && t > 4.6 && t < 36;
  if (!on) {
    beamEl.style.opacity = 0;
    dimEl.style.opacity = 0;
    return;
  }
  const follow = t < 26 ? coatAt(2, t) : coatAt(3, t);
  const aiming = t > 11.2 && t < 26;
  const target = aiming ? xy(spotNow(2, t)) : [follow.x, follow.y - follow.s * 0.72];
  const sh = [follow.x, follow.y - follow.s * 0.78];
  const delta = sub(target, sh);
  const dist = Math.hypot(delta[0], delta[1]) || 1;
  const u = mul(delta, 1 / dist);
  const n = [-u[1], u[0]];
  const pull = aiming ? sstep(11.2, 12.2, t) : 0.35;
  const hand = add(sh, mul(u, 0.33 * follow.s));
  const tip = add(hand, mul(u, 26));
  if (aiming) {
    ctx.save();
    ctx.globalAlpha = pull;
    stroke([add(hand, mul(n, 5)), add(tip, mul(n, 6)), add(tip, mul(n, -6)), add(hand, mul(n, -5))], {
      close: true, fill: "#1b1a18", w: 1.6, seed: 31, a: 0.35,
    });
    stroke([add(tip, mul(n, 8)), add(tip, mul(n, -8))], { w: 2.4, c: "#f7e2b0", seed: 32, a: 0.25 });
    ctx.restore();
  }
  const origin = aiming ? tip : [follow.x - 80, 70];
  const aim = aiming ? target : [follow.x, follow.y - follow.s * 0.55];
  const trem = [7 * Math.sin(t * 1.3), 5 * Math.cos(t * 1.7)];
  const T = [aim[0] + trem[0], aim[1] + trem[1]];
  const du = sub(T, origin);
  const D = Math.hypot(du[0], du[1]) || 1;
  const uu = mul(du, 1 / D);
  const nn = [-uu[1], uu[0]];
  const w = aiming ? 78 : 64;
  const far = add(T, mul(uu, 80));
  const poly = [add(origin, mul(nn, 6)), add(far, mul(nn, w)), add(far, mul(nn, -w)), add(origin, mul(nn, -6))];
  const alpha = sstep(4.6, 5.6, t) * (1 - sstep(34, 36, t));
  const wide = aiming && t > 15;
  beamEl.style.opacity = alpha;
  dimEl.style.opacity = alpha * 0.9;
  beamEl.style.clipPath = `polygon(${poly.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",")})`;
  beamEl.style.background = `radial-gradient(circle at ${origin[0].toFixed(0)}px ${origin[1].toFixed(0)}px, rgba(255,232,170,.55) 0px, rgba(255,214,140,.18) ${(D * 0.45).toFixed(0)}px, rgba(255,214,140,0) ${(D + 140).toFixed(0)}px)`;
  dimEl.style.background = `radial-gradient(ellipse ${wide ? 640 : 200}px ${wide ? 360 : 130}px at ${T[0].toFixed(0)}px ${T[1].toFixed(0)}px, rgba(255,226,160,.16) 0%, rgba(0,0,0,.12) 58%, rgba(0,0,0,.38) 100%)`;
}

function drawQR(data, x, y, cell) {
  const qr = window.qrcode(0, "M");
  qr.addData(data);
  qr.make();
  const n = qr.getModuleCount();
  const pad = 2;
  ctx.fillStyle = INK;
  ctx.fillRect(x, y, (n + pad * 2) * cell, (n + pad * 2) * cell);
  ctx.fillStyle = BG;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (qr.isDark(r, c)) ctx.fillRect(x + (c + pad) * cell, y + (r + pad) * cell, cell, cell);
    }
  }
}

function scoreUrl(i, t) {
  const point = spotNow(i, t);
  const readout = remember(scripted && i === 2 ? PLACED : point);
  const q = new URLSearchParams({
    team: String(i + 1),
    surv: String(Math.round(readout.survival * 100)),
    save: String(Math.round(readout.savingsRate * 100)),
    med: readout.median.toFixed(1),
    lo: readout.low.toFixed(1),
    hi: readout.high.toFixed(1),
  });
  return `scorecard.html?${q}`;
}

function frame(now) {
  const t = (now - started) / 1000;
  if (scripted) active = beat(t).who >= 0 ? beat(t).who : 0;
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
  if (blairOn || livesOn) {
    beamEl.style.opacity = 0;
    dimEl.style.opacity = 0;
  }
  if (blairOn) {
    drawBlair(t, blairDeal);
  } else if (livesOn) {
    if (livesBeat === "board") drawPodium(t, round);
    else drawRun(t, round[FOCUS]);
  } else {
    drawGround(t);
    drawTriangle(t);
    drawTeams(t);
    tieLine(t);
    drawReadout(t);
    if (cardOpen) drawQR(scoreUrl(active, t), 1360, 80, 3);
    flashlight(t);
  }
  ambient();
  grain();
  requestAnimationFrame(frame);
}

const CHAPTERS = [0, WALK_AT, SCORE_AT];
let chapter = 0;
const demo = isDemoSearch(location.search);

document.getElementById("key").addEventListener("click", () => {
  document.body.classList.toggle("tools");
});
teamButtons.forEach((btn) => btn.addEventListener("click", () => {
  if (classOn) {
    classState = resize(classState, btn.dataset.teams);
    teams = classState.teams;
    saveClass();
    markTeams();
    return;
  }
  teams = +btn.dataset.teams;
  if (active >= teams) active = teams - 1;
  markTeams();
}));
modeEach.addEventListener("change", () => {
  if (modeEach.checked) mode = "each";
  if (classOn) { classState.mode = "each"; saveClass(); }
});
modeSplit.addEventListener("change", () => {
  if (modeSplit.checked) mode = "split";
  if (classOn) { classState.mode = "split"; saveClass(); }
});
livesInput.addEventListener("input", () => {
  const n = parseInt(livesInput.value, 10);
  if (!(n > 0)) return;
  lives = n;
  if (classOn) { classState.lives = n; saveClass(); }
});
document.getElementById("open-card").addEventListener("click", () => {
  if (classOn) {
    openOneCard(stageAt(classState).team ?? active);
    return;
  }
  cardOpen = true;
  window.open(scoreUrl(active, (performance.now() - started) / 1000), "scorecard");
});
document.getElementById("print-cards").addEventListener("click", () => { if (classOn) printAll(); });
document.getElementById("reset-class").addEventListener("click", () => {
  if (!classOn) return;
  if (!window.confirm("Reset this class? Answers, dots, and guesses will be cleared.")) return;
  clearState(localStorage);
  location.href = "room.html";
});

function markTeams() {
  if (classOn) teams = classState.teams;
  teamButtons.forEach((b) => b.classList.toggle("on", +b.dataset.teams === teams));
}

function isDemoSearch(search) {
  return new URLSearchParams(search).get("demo") === "1";
}

function saveClass() {
  try { saveState(localStorage, classState); } catch { /* storage off */ }
}

function restart(at = 0) {
  started = performance.now() - at * 1000;
}

function sizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const k = Math.min(innerWidth / W, innerHeight / H);
  const stage = document.getElementById("stage");
  stage.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`;
  const bw = Math.round(W * k * dpr);
  const bh = Math.round(H * k * dpr);
  if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
}

const runCache = new Map();
function rowFor(i) {
  const spot = classState.spots[i];
  if (!spot) return null;
  const count = shares()[i];
  const key = `${i}:${count}:${spot.h.toFixed(4)}:${spot.w.toFixed(4)}:${spot.f.toFixed(4)}`;
  let row = runCache.get(key);
  if (!row) {
    row = runForTeam(spec, { point: spot, lives: count, guess: 0, index: i, blair: 0 });
    runCache.set(key, row);
  }
  return { ...withGuess(row, classState.guesses[i], blairScores(classState.answers)[i]), name: teamLabel(classState, i) };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function openOneCard(i) {
  const spot = classState.spots[i];
  if (!spot) return;
  const readout = remember(spot);
  const q = new URLSearchParams({
    team: String(i + 1),
    name: teamLabel(classState, i),
    goal: successRule(spot).card,
    surv: String(Math.round(readout.survival * 100)),
    save: String(Math.round(readout.savingsRate * 100)),
    med: readout.median.toFixed(1),
    lo: readout.low.toFixed(1),
    hi: readout.high.toFixed(1),
  });
  window.open(`scorecard.html?${q}`, "scorecard");
}

function printAll() {
  const scores = blairScores(classState.answers);
  const blocks = classState.answers.map((raw, i) => {
    const spot = classState.spots[i];
    const read = spot ? remember(spot) : null;
    const run = spot ? rowFor(i) : null;
    const line = (name, value) => `<li><span>${name}</span><b>${value}</b></li>`;
    const readPct = (n) => `${Math.round(n * 100)}%`;
    const readTimes = (n) => `${n.toFixed(1)}×`;
    return `<section>
      <p>Scorecard</p>
      <h1>Life$pan+</h1>
      <h2>${escapeHtml(teamLabel(classState, i))}</h2>
      <ul>
        ${line("Goal", escapeHtml(successRule(spot).card))}
        ${line("To 68", read ? readPct(read.survival) : "—")}
        ${line("Savings rate", read ? readPct(read.savingsRate) : "—")}
        ${line("Median", read ? readTimes(read.median) : "—")}
        ${line("Spread", read ? `${readTimes(read.low)} – ${readTimes(read.high)}` : "—")}
        ${line("Insurance", escapeHtml(raw.insurance || "—"))}
        ${line("Savings, later", escapeHtml(raw.savingsFuture || "—"))}
        ${line("Savings, today", escapeHtml(raw.savingsPresent || "—"))}
        ${line("Annuity", escapeHtml(raw.annuity || "—"))}
        ${line("Formula", ["insurance", "savingsFuture", "savingsPresent", "annuity"].map((key) => (raw[`${key}Yes`] ? "Y" : "N")).join(" "))}
        ${line("Guess", classState.guesses[i] ?? "—")}
        ${line("Cleared", run ? `${run.run.reached} of ${run.run.lives.length}` : "—")}
        ${line("Blair", scores[i])}
        ${line("Life$pan+", run ? run.points : "—")}
        ${line("Total", run ? run.total : scores[i])}
      </ul>
    </section>`;
  }).join("");
  const page = window.open("", "cards");
  if (!page) return;
  page.document.write(`<!DOCTYPE html><html><head><title>Scorecards</title><style>
    body { font-family: "Avenir Next", Helvetica, sans-serif; color:#111; margin:0; }
    section { break-after: page; padding: 48px 56px; }
    h1, h2, b { font-family: Didot, Georgia, serif; font-weight: 400; }
    h1 { font-size: 48px; margin: 8px 0; }
    h2 { font-size: 32px; margin: 0 0 16px; }
    ul { list-style: none; padding: 0; }
    li { display: flex; justify-content: space-between; border-top: 1px solid #bbb; padding: 10px 0; font-size: 18px; }
    b { font-size: 22px; }
  </style></head><body>${blocks}</body></html>`);
  page.document.close();
  page.focus();
  page.print();
}

const entryEl = document.getElementById("class-entry");
const setupEl = document.getElementById("setup-entry");
const guessEl = document.getElementById("guess-entry");
const guessInput = document.getElementById("guess");
const timerEl = document.getElementById("timer");
const timerDigits = document.getElementById("timer-digits");
const timerMinutes = document.getElementById("timer-minutes");
const timerToggle = document.getElementById("timer-toggle");
const timerReset = document.getElementById("timer-reset");

function paintEntry(stage) {
  const open = stage.kind === "problem" && classState.beat === 0;
  entryEl.classList.toggle("open", open);
  if (!open) return;
  const sig = `${stage.deal}:${classState.teams}:${classState.names.join("|")}`;
  if (entryEl.dataset.sig === sig) return;
  entryEl.dataset.sig = sig;
  const keys = PROBLEM_KEYS[stage.deal];
  const lines = classState.answers.map((row, i) => {
    const label = escapeHtml(teamLabel(classState, i));
    const fields = keys.map((key) => {
      const yes = !!row[`${key}Yes`];
      const value = escapeHtml(row[key] ?? "");
      return `<label>${KEY_LABELS[key]} <input data-team="${i}" data-key="${key}" value="${value}" inputmode="decimal" aria-label="${label} ${KEY_LABELS[key]}"></label>` +
        `<button type="button" class="yn${yes ? "" : " off"}" data-team="${i}" data-yes="${key}">${yes ? "Y" : "N"}</button>`;
    }).join("");
    return `<div class="line"><span class="team">${label}</span>${fields}</div>`;
  }).join("");
  entryEl.innerHTML = `<p>Type each answer. Y or N is the formula.</p>${lines}`;
}

function paintSetup(stage) {
  const open = stage.kind === "setup";
  setupEl.classList.toggle("open", open);
  if (!open) return;
  const sig = `${classState.teams}:${classState.order}`;
  if (setupEl.dataset.sig === sig) return;
  setupEl.dataset.sig = sig;
  const counts = Array.from({ length: 10 }, (_, k) => k + 1)
    .map((n) => `<button type="button" class="pick${n === classState.teams ? " on" : ""}" data-count="${n}">${n}</button>`)
    .join("");
  const orders = [["triangle", "Triangle first"], ["blair", "Blair first"]]
    .map(([id, label]) => `<button type="button" class="pick${classState.order === id ? " on" : ""}" data-order="${id}">${label}</button>`)
    .join("");
  const names = classState.names.map((name, i) => (
    `<label class="name"><span>${i + 1}</span><input data-name="${i}" value="${escapeHtml(name)}" maxlength="${NAME_MAX}" placeholder="Team ${i + 1}" autocomplete="off" spellcheck="false" aria-label="Team ${i + 1} name"></label>`
  )).join("");
  setupEl.innerHTML = `
    <p class="kick">Set up the room</p>
    <div class="row"><span class="cap">Teams</span>${counts}</div>
    <div class="row"><span class="cap">Order</span>${orders}</div>
    <div class="row cap">One word each</div>
    <div class="names">${names}</div>
    <p class="hint">Space to begin.</p>`;
}

function paintGuess(stage) {
  const wait = stage.kind === "lives" && classState.spots[stage.team] && classState.guesses[stage.team] == null;
  guessEl.classList.toggle("open", !!wait);
  if (!wait) guessEl.dataset.armed = "";
  else if (!guessEl.dataset.armed) {
    guessEl.dataset.armed = "1";
    const ask = document.getElementById("guess-ask");
    if (ask) ask.textContent = `How many clear ${successRule(classState.spots[stage.team]).short}?`;
    guessInput.focus();
  }
}

let audio = null;
function wakeAudio() {
  if (!audio) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio = new Ctor();
  }
  if (audio.state === "suspended") audio.resume();
  return audio;
}

function beep(count) {
  window.__beeps = [...(window.__beeps || []), count];
  const a = wakeAudio();
  if (!a) return;
  const t0 = a.currentTime + 0.03;
  for (let k = 0; k < count; k += 1) {
    const at = t0 + k * 0.3;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.35, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    osc.connect(gain).connect(a.destination);
    osc.start(at);
    osc.stop(at + 0.22);
  }
}

let lastLeft = null;
function paintTimer(stage) {
  const shown = stage.kind === "grid" || stage.kind === "problem";
  const timer = classState.timer;
  const left = timerLeft(timer, Date.now());
  document.body.classList.toggle("timer-on", shown);
  if (shown && timer.running && lastLeft != null) {
    const cue = timerCue(lastLeft, left);
    if (cue) beep(cue);
  }
  lastLeft = left;
  if (timer.running && left <= 0) {
    classState.timer = pauseTimer(timer, Date.now());
    saveClass();
  }
  const begun = timerStarted(timer, left);
  const urgent = begun && left <= 60000;
  const digits = clockText(left);
  if (timerDigits.textContent !== digits) timerDigits.textContent = digits;
  timerEl.classList.toggle("urgent", urgent);
  timerEl.classList.toggle("idle", !timer.running);
  timerEl.classList.toggle("done", begun && left <= 0);
  timerMinutes.placeholder = String(timer.minutes);
  timerToggle.textContent = timer.running ? "Pause" : "Start";
}

function toggleTimer() {
  wakeAudio();
  const now = Date.now();
  if (classState.timer.running) classState.timer = pauseTimer(classState.timer, now);
  else {
    if (timerLeft(classState.timer, now) <= 0) classState.timer = blankTimer(classState.timer.minutes);
    classState.timer = startTimer(classState.timer, now);
  }
  lastLeft = timerLeft(classState.timer, now);
  saveClass();
}

function setTimerMinutes(value) {
  const n = Number(value);
  if (!(n > 0)) return;
  classState.timer = blankTimer(n);
  lastLeft = null;
  saveClass();
}

function classForward() {
  const stage = stageAt(classState);
  if (stage.kind === "problem" && classState.beat === 0) {
    classState.beat = 1;
    restart(0);
    saveClass();
    return;
  }
  if (stage.kind === "place" && !classState.spots[stage.team]) return;
  if (stage.kind === "lives") {
    if (!classState.spots[stage.team] || classState.guesses[stage.team] == null) return;
    if (chapter < 2) {
      chapter += 1;
      restart(CHAPTERS[chapter]);
      return;
    }
  }
  classState = go(classState, 1);
  chapter = 0;
  restart(0);
  saveClass();
}

function classBack() {
  const stage = stageAt(classState);
  if (stage.kind === "problem" && classState.beat > 0) {
    classState.beat = 0;
    entryEl.dataset.sig = "";
    restart(0);
    saveClass();
    return;
  }
  if (stage.kind === "lives" && chapter > 0) {
    chapter -= 1;
    restart(CHAPTERS[chapter]);
    return;
  }
  classState = go(classState, -1);
  chapter = 0;
  entryEl.dataset.sig = "";
  restart(0);
  saveClass();
}

function onClassKey(ev) {
  wakeAudio();
  const tag = ev.target && ev.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (ev.key === "ArrowLeft") { ev.preventDefault(); classBack(); }
  else if (ev.key === " " || ev.key === "ArrowRight") { ev.preventDefault(); classForward(); }
  else if (ev.key === "t" || ev.key === "T") {
    const kind = stageAt(classState).kind;
    if (kind === "grid" || kind === "problem") { ev.preventDefault(); toggleTimer(); }
  }
}

function miniTri(cx, cy, size, spot, alpha) {
  const k = size / 380;
  const cX = (HX[0] + WX[0] + FX[0]) / 3;
  const cY = (HX[1] + WX[1] + FX[1]) / 3;
  const map = (p) => [cx + (p[0] - cX) * k, cy + (p[1] - cY) * k];
  const verts = [HX, WX, FX].map(map);
  stroke([...verts, verts[0]], { w: 1.6, c: INK, a: 0.5, seed: 70, alpha: alpha * 0.85 });
  if (!spot) return;
  const p = map(xy(spot));
  circ(p[0], p[1], 6, { c: GOLD, fill: GOLD, w: 1.4, a: 0.4, seed: 71, alpha });
}

function drawGrid(t) {
  const a = sstep(0.1, 0.8, t);
  text("LIFE$PAN+", 96, 92, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: "#e9c98a", alpha: a, track: "0.2em",
  });
  text("Worksheet", 96, 156, { font: "400 64px Didot, Georgia, serif", c: INK, alpha: a });
  const n = classState.teams;
  const top = 214;
  const bottom = 820;
  const pitch = Math.min(110, (bottom - top - 40) / n);
  const px = Math.round(Math.min(52, Math.max(30, pitch * 0.56)));
  const cols = { name: 96, dot: 500, surv: 640, save: 860, med: 1080, spread: 1270 };
  const head = (label, x) => text(label, x, top, {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: FAINT, alpha: a, track: "0.16em",
  });
  head("TEAM", cols.name);
  head("DOT", cols.dot - 40);
  head("TO 68", cols.surv);
  head("SAVINGS RATE", cols.save);
  head("MEDIAN", cols.med);
  head("SPREAD", cols.spread);
  stroke([[80, top + 16], [1540, top + 16]], { w: 1.4, c: FAINT, a: 0.35, seed: 4, alpha: a * 0.8 });
  for (let i = 0; i < n; i += 1) {
    const y = top + 30 + pitch * (i + 0.72);
    const show = sstep(0.3 + i * 0.06, 0.9 + i * 0.06, t);
    const spot = classState.spots[i];
    const read = spot ? remember(spot) : null;
    fitLabel(teamLabel(classState, i), cols.name, y, cols.dot - cols.name - 110, px, { c: GOLD, alpha: show });
    miniTri(cols.dot, y - px * 0.34, Math.min(pitch * 0.74, 78), spot, show);
    const cell = (value, x, maxW = 200) => fitLabel(value, x, y, maxW, px, { c: read ? INK : FAINT, alpha: show });
    cell(read ? pct(read.survival) : "—", cols.surv);
    cell(read ? pct(read.savingsRate) : "—", cols.save);
    cell(read ? times(read.median) : "—", cols.med);
    cell(read ? `${times(read.low)}–${times(read.high)}` : "—", cols.spread, 1530 - cols.spread);
  }
  const rule = successRule(classState.spots.find(Boolean) || null);
  text(`Clears: ${rule.label.charAt(0).toLowerCase()}${rule.label.slice(1)}.`, 96, 868, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, alpha: a * 0.9,
  });
}

function drawSetup(t) {
  drawGround(t);
  drawTeams(t);
}

function classFrame(now) {
  const t = (now - started) / 1000;
  teams = classState.teams;
  mode = classState.mode;
  lives = classState.lives;
  scripted = false;
  const stage = stageAt(classState);
  setClock(t, 1 / 60);
  sizeCanvas();
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  beamEl.style.opacity = 0;
  dimEl.style.opacity = 0;
  const paper = ["title", "problem", "scoreboard", "grid"].includes(stage.kind);
  const running = stage.kind === "lives" || stage.kind === "podium";
  document.body.classList.toggle("blair", paper);
  document.body.classList.toggle("lives", running);
  active = stage.team ?? -1;
  const names = Array.from({ length: classState.teams }, (_, i) => teamLabel(classState, i));
  const answers = classState.answers.map(numericAnswer);
  if (stage.kind === "setup") drawSetup(t);
  else if (stage.kind === "grid") drawGrid(t);
  else if (stage.kind === "title") drawBlair(t, "title");
  else if (stage.kind === "problem") {
    const base = stage.deal === "annuity" ? 20 : 13;
    const shown = classState.beat === 0 ? Math.min(t, 8) : t + base;
    drawBlair(shown, stage.deal, { teams: answers, live: true, names });
  } else if (stage.kind === "scoreboard") {
    drawBlair(t, "scoreboard", { teams: answers, live: true, names });
  } else if (stage.kind === "place") {
    for (let i = 0; i < teams; i += 1) {
      if (classState.spots[i]) homeSpots[i] = classState.spots[i];
    }
    carried = blairScores(classState.answers);
    showBlair = indexOfKind(classState.teams, "scoreboard", classState.order) < stage.index;
    drawGround(t);
    drawTriangle(t);
    drawTeams(t);
    if (classState.spots[stage.team]) drawReadout(t);
    else {
      fitLabel(names[stage.team], 1140, 120, 400, 48, { c: GOLD });
      text("Click the triangle", 1140, 168, { font: "400 32px Didot, Georgia, serif", c: DIM });
    }
  } else if (stage.kind === "lives") {
    const row = rowFor(stage.team);
    if (!row) text(`Place ${names[stage.team]} first`, 120, 180, { font: "400 48px Didot, Georgia, serif", c: GOLD });
    else drawRun(classState.guesses[stage.team] == null ? Math.min(t, 1) : t, row);
  } else drawPodium(t, Array.from({ length: classState.teams }, (_, i) => {
    const row = rowFor(i);
    return row || { team: i + 1, name: names[i], total: blairScores(classState.answers)[i] || 0 };
  }));
  ambient();
  grain();
  paintSetup(stage);
  paintEntry(stage);
  paintGuess(stage);
  paintTimer(stage);
  requestAnimationFrame(classFrame);
}

function startClass(params) {
  classOn = true;
  document.body.classList.add("classmode");
  classState = loadState(localStorage) || blankClass(params.get("teams") || 6, params.get("order"));
  if (params.get("teams")) classState = resize(classState, params.get("teams"));
  if (params.get("order")) classState = resize({ ...classState, order: cleanOrder(params.get("order")) }, classState.teams);
  if (params.get("lives")) classState.lives = Math.max(1, +params.get("lives") || 100);
  if (params.get("mode") === "split") classState.mode = "split";
  const list = () => stages(classState.teams, classState.order);
  if (params.get("view") === "lives") {
    const team = Math.min(classState.teams - 1, Math.max(0, (+params.get("team") || 1) - 1));
    classState.stage = params.get("beat") === "board"
      ? list().length - 1
      : indexOfLives(classState.teams, team, classState.order);
  } else if (params.get("view") === "grid") {
    classState.stage = indexOfKind(classState.teams, "grid", classState.order);
  } else if (params.get("stage") != null) {
    classState.stage = Math.max(0, Math.min(list().length - 1, +params.get("stage") || 0));
  }
  if (params.get("beat") != null && params.get("view") !== "lives") classState.beat = +params.get("beat") || 0;
  if (params.get("timer") != null) {
    const seconds = Math.max(1, +params.get("timer") || 60);
    classState.timer = { ...classState.timer, running: true, endsAt: Date.now() + seconds * 1000, left: seconds * 1000 };
  }
  teams = classState.teams;
  mode = classState.mode;
  lives = classState.lives;
  livesInput.value = String(lives);
  modeEach.checked = mode === "each";
  modeSplit.checked = mode === "split";
  markTeams();
  const still = params.get("still");
  restart(still != null ? (+still || 0) : 0);
  window.addEventListener("keydown", onClassKey);
  window.addEventListener("pointerdown", wakeAudio);
  setupEl.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button.pick");
    if (!btn) return;
    if (btn.dataset.count) {
      classState = resize(classState, btn.dataset.count);
      markTeams();
    } else if (btn.dataset.order) {
      classState = resize({ ...classState, order: cleanOrder(btn.dataset.order) }, classState.teams);
    }
    saveClass();
  });
  setupEl.addEventListener("input", (ev) => {
    const el = ev.target;
    if (!el.dataset || el.dataset.name == null) return;
    const clean = cleanName(el.value);
    if (clean !== el.value) el.value = clean;
    classState.names[+el.dataset.name] = clean;
    saveClass();
  });
  setupEl.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" || ev.target.dataset?.name == null) return;
    ev.preventDefault();
    const next = setupEl.querySelector(`input[data-name="${+ev.target.dataset.name + 1}"]`);
    if (next) next.focus();
    else ev.target.blur();
  });
  entryEl.addEventListener("input", (ev) => {
    const el = ev.target;
    if (!el.dataset || el.dataset.key == null) return;
    classState.answers[+el.dataset.team][el.dataset.key] = el.value;
    saveClass();
  });
  entryEl.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button.yn");
    if (!btn) return;
    const row = classState.answers[+btn.dataset.team];
    const flag = `${btn.dataset.yes}Yes`;
    row[flag] = !row[flag];
    btn.textContent = row[flag] ? "Y" : "N";
    btn.classList.toggle("off", !row[flag]);
    saveClass();
  });
  guessInput.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    const stage = stageAt(classState);
    if (stage.kind !== "lives") return;
    const n = Number(guessInput.value);
    if (!Number.isFinite(n)) return;
    classState.guesses[stage.team] = Math.max(0, Math.round(n));
    guessInput.value = "";
    guessInput.blur();
    chapter = 0;
    restart(0);
    saveClass();
  });
  timerToggle.addEventListener("click", toggleTimer);
  timerReset.addEventListener("click", () => setTimerMinutes(timerMinutes.value || classState.timer.minutes));
  timerMinutes.addEventListener("change", () => setTimerMinutes(timerMinutes.value));
  timerMinutes.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    setTimerMinutes(timerMinutes.value);
    timerMinutes.blur();
  });
  timerEl.addEventListener("click", toggleTimer);
  cv.addEventListener("pointerdown", (ev) => {
    const stage = stageAt(classState);
    if (stage.kind !== "place") return;
    const p = stagePoint(ev);
    if (!insideTri(p)) return;
    classState.spots[stage.team] = bary(p);
    homeSpots[stage.team] = classState.spots[stage.team];
    dragging = true;
    cv.setPointerCapture(ev.pointerId);
    saveClass();
  });
  cv.addEventListener("pointermove", (ev) => {
    if (!dragging) return;
    const stage = stageAt(classState);
    if (stage.kind !== "place") return;
    classState.spots[stage.team] = bary(stagePoint(ev));
    homeSpots[stage.team] = classState.spots[stage.team];
  });
  cv.addEventListener("pointerup", () => {
    if (dragging) saveClass();
    dragging = false;
  });
  saveClass();
  requestAnimationFrame(classFrame);
}

if (demo) {
  window.addEventListener("keydown", (ev) => {
    if (!livesOn || livesBeat === "board") return;
    if (ev.key !== " " && ev.key !== "ArrowRight") return;
    chapter = Math.min(CHAPTERS.length - 1, chapter + 1);
    started = performance.now() - CHAPTERS[chapter] * 1000;
  });
  cv.addEventListener("pointerdown", (ev) => {
    if (blairOn || livesOn) return;
    const p = stagePoint(ev);
    if (insideTri(p)) {
      scripted = false;
      dragging = true;
      homeSpots[active] = bary(p);
      cv.setPointerCapture(ev.pointerId);
    }
  });
  cv.addEventListener("pointermove", (ev) => {
    if (!dragging) return;
    homeSpots[active] = bary(stagePoint(ev));
  });
  cv.addEventListener("pointerup", () => { dragging = false; });
  remember(PLACED);
  applyHash();
  requestAnimationFrame(frame);
} else {
  startClass(new URLSearchParams(location.search));
}
