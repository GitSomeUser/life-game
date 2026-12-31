// Shared screen. The line work and the coats are the deck engine.
import spec from "../spec/accumulation.json" with { type: "json" };
import { spotReadout } from "./lives.mjs";
import { END_OF_YEAR, blairTotals } from "./blair.mjs";
import { drawBlair, fitLabel } from "./blair-draw.mjs";
import { titleWalker } from "./blair-v2.mjs";
import { drawMascot, mascotHref, mascotImage } from "./mascot.mjs";
import { buildRound, FOCUS } from "./span.mjs";
import { drawEnding, drawPodium, drawRun, frameCamera, toStage, WALK_AT, SCORE_AT } from "./lives-draw.mjs";
import {
  INPUT_HEADS, calcSheet, detailLine, entryPrompt, formatRate, targetPhrase,
} from "./calc.mjs";
import { LIFE_PHASES, GOAL_MARK, averageCurve, choiceAverages, dollars as sheetDollars, teamSheet } from "./ending.mjs";
import { referenceCount, referenceMax, worksheet } from "./reference.mjs";
import { expectedAge, pillarProfile } from "./pillar.mjs";
import { choicePlan } from "./policy.mjs";
import { CORNER_METRIC, GOAL_FLASH, GOAL_OPENING, successRule } from "./success.mjs";
import {
  DEFAULT_MINUTES, NAME_MAX,
  anotherRound, blankClass, blankTimer, blairScores, breakdownSteps, cleanGameName, cleanName, cleanOrder,
  clearState, clockText, entryOpen, gameFile, go, indexOfKind, indexOfLives, listGames, loadState, numericAnswer, pauseTimer,
  comparisonScore, pressStart, readGameFile, rememberGame, resetProgress, resize, resumeGame, rewindTimer, runForTeam, scoreTotals,
  selectGroup, stageAt, stages, startTimer, teamLabel, timerCue, timerLeft, timerStarted, withGuess, writeEntry,
} from "./class.mjs";
import { CORNER_ASK, VERTS, barycentricWeights, cornerPoint, strongestCorner } from "./v3.mjs";
import {
  W, H, INK, DIM, GOLD, BG, FILL, MONEYC,
  useContext, setClock, ambient, grain, wash,
  stroke, circ, text, fig, walkPath, pose,
  eout, sstep, ease, clamp, lerp, add, sub, mul,
} from "./noir.mjs";

const HX = VERTS.health;
const WX = VERTS.prestige;
const FX = VERTS.frugality;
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
let forcedT = null;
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
let detailOpen = false;
let hintsOpen = false;
let altOpen = false;
let revealAt = null;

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
  const key = `${classOn ? "p" : "d"}:${point.h.toFixed(3)}:${point.w.toFixed(3)}:${point.f.toFixed(3)}`;
  if (!readouts.has(key)) readouts.set(key, classOn ? pillarProfile(point) : spotReadout(spec, point));
  return readouts.get(key);
}

function dollars(n) {
  return `$${Math.round(n).toLocaleString("en-US")}`;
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
  if (classOn) return 872;
  return lerp(896, 860, clamp((x - 120) / 1360));
}

function slotX(i) {
  if (teams === 1) return classOn ? 660 : 800;
  // Class figures stand along the bottom middle, clear of both corner labels.
  const left = classOn ? 520 : 150;
  const right = classOn ? 820 : 1460;
  return left + (right - left) * (i / (teams - 1));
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
  return { x, y: groundY(x), u: 0, st: 1, dir: i % 2 ? -1 : 1, s: classOn ? (teams > 4 ? 52 : 64) : 84, ground: null };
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

function iconUmbrella(x, y, alpha, scale = 1, rain = 0) {
  const um = [];
  for (let i = 0; i <= 18; i += 1) {
    const th = Math.PI + (i / 18) * Math.PI;
    um.push([x + Math.cos(th) * 36 * scale, y + Math.sin(th) * 16 * scale]);
  }
  stroke(um, { w: 2.2, c: INK, seed: 11, a: 1.1, alpha, fill: FILL, close: true, smooth: true });
  stroke([[x, y], [x, y + 28 * scale]], { w: 2, c: INK, seed: 12, a: 0.6, alpha });
  if (rain <= 0) return;
  for (let i = 0; i < 5; i += 1) {
    const p = (rain + i * 0.2) % 1;
    const dx = (i - 2) * 12 * scale;
    const y0 = y + 6 * scale + p * 40 * scale;
    stroke([[x + dx, y0], [x + dx - 4 * scale, y0 + 12 * scale]], {
      w: 1.4, c: INK, seed: 40 + i, a: 0.35, alpha: alpha * (1 - p * 0.65),
    });
  }
}

function iconHeart(x, y, alpha, pulse = 1, scale = 1) {
  const s = pulse * scale;
  const pts = [];
  for (let i = 0; i <= 32; i += 1) {
    const th = (i / 32) * Math.PI * 2;
    const hx = 16 * Math.sin(th) ** 3;
    const hy = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th));
    pts.push([x + hx * s, y + hy * s]);
  }
  stroke(pts, {
    w: 1.5 + scale, c: "#e0604f", seed: 14, a: 0.45, alpha, fill: "rgba(224,96,79,.45)", close: true, smooth: true,
  });
}

function iconBank(x, y, alpha, slide = 0) {
  stroke([
    [x - 40, y - 6], [x, y - 30], [x + 40, y - 6],
  ], { w: 2, c: INK, seed: 31, a: 0.5, alpha, fill: FILL });
  stroke([[x - 38, y - 6], [x + 38, y - 6], [x + 38, y + 2], [x - 38, y + 2]], {
    close: true, w: 1.6, c: GOLD, seed: 32, a: 0.4, alpha, fill: "rgba(212,171,82,.2)",
  });
  for (const dx of [-27, -9, 9, 27]) {
    stroke([[x + dx - 4, y + 2], [x + dx + 4, y + 2], [x + dx + 4, y + 30], [x + dx - 4, y + 30]], {
      close: true, w: 1.5, c: INK, seed: 33 + dx, a: 0.35, alpha, fill: FILL,
    });
  }
  stroke([[x - 40, y + 30], [x + 40, y + 30], [x + 40, y + 36], [x - 40, y + 36]], {
    close: true, w: 1.6, c: GOLD, seed: 39, a: 0.4, alpha, fill: "rgba(212,171,82,.18)",
  });
  for (let i = 0; i < 3; i += 1) {
    const p = (slide + i * 0.33) % 1;
    const coinY = y - 58 + p * 64;
    const fade = Math.sin(Math.min(1, p) * Math.PI);
    circ(x - 12 + i * 12, coinY, 5.5, {
      w: 1.5, c: GOLD, fill: "#f3e2a8", seed: 50 + i, a: 0.25, alpha: alpha * fade,
    });
  }
}

function iconMedal(x, y, alpha, rock = 0) {
  const turn = (px, py) => {
    const dx = px - x;
    const dy = py - y;
    const c = Math.cos(rock);
    const s = Math.sin(rock);
    return [x + dx * c - dy * s, y + dx * s + dy * c];
  };
  stroke([
    turn(x - 12, y + 6), turn(x - 22, y + 54), turn(x - 4, y + 34),
    turn(x + 4, y + 34), turn(x + 22, y + 54), turn(x + 12, y + 6),
  ], { w: 2, c: GOLD, seed: 22, a: 0.45, alpha, fill: "rgba(212,171,82,.28)" });
  const arc = [];
  for (let i = 0; i <= 16; i += 1) {
    const th = (i / 16) * Math.PI * 2;
    arc.push(turn(x + Math.cos(th) * 24, y + Math.sin(th) * 24));
  }
  stroke(arc, { w: 2.2, c: GOLD, seed: 21, a: 0.6, alpha, fill: FILL, close: true, smooth: true });
  const inner = [];
  for (let i = 0; i <= 12; i += 1) {
    const th = (i / 12) * Math.PI * 2;
    inner.push(turn(x + Math.cos(th) * 10, y + Math.sin(th) * 10));
  }
  stroke(inner, { w: 1.4, c: INK, seed: 24, a: 0.4, alpha, close: true, smooth: true });
}

function iconLock(x, y, alpha) {
  const arc = [];
  for (let i = 0; i <= 12; i += 1) {
    const th = Math.PI + (i / 12) * Math.PI;
    arc.push([x + Math.cos(th) * 16, y - 4 + Math.sin(th) * 16]);
  }
  stroke(arc, { w: 2.2, c: INK, seed: 31, a: 0.55, alpha });
  stroke([[x - 22, y - 2], [x + 22, y - 2], [x + 22, y + 30], [x - 22, y + 30], [x - 22, y - 2]], {
    w: 2, c: GOLD, seed: 32, a: 0.55, alpha, fill: "rgba(212,171,82,.14)",
  });
  circ(x, y + 12, 3, { w: 1.2, c: INK, fill: INK, seed: 33, a: 0.3, alpha });
}

function drawTriangle(t) {
  const draw = eout(Math.min(1, t / 1.8));
  const tri = [HX, WX, FX, HX];
  stroke(tri, { w: 2.2, c: INK, a: 1.5, seed: 21, f: draw });
  const react = scripted ? beat(t).react : 0;
  if (react > 0.02) stroke(tri, { w: 2.6, c: GOLD, a: 1.3, seed: 22, alpha: react * (0.45 + 0.25 * Math.sin(t * 6)) });
  const label = sstep(0.4, 1.3, t);
  const heart = 1 + 0.08 * Math.sin(t * 4);
  const nameFont = "400 28px Didot, Georgia, serif";
  // Icons sit just outside the corners. Labels sit under the icons, clear of the stroke.
  const heartScale = 2.2;
  iconHeart(HX[0], HX[1] - 124, label, heart, heartScale);
  text("health", HX[0], HX[1] - 56, { font: nameFont, c: INK, align: "center", alpha: label });
  flashMetric(CORNER_METRIC[0], HX[0], HX[1] - 18, t, label, "center", 280);
  const bankX = FX[0] - 58;
  const bankY = FX[1] - 36;
  iconBank(bankX, bankY, label, (t % 1.8) / 1.8);
  text("frugality", bankX, bankY + 72, { font: nameFont, c: INK, align: "center", alpha: label });
  flashMetric(CORNER_METRIC[1], bankX, bankY + 110, t, label, "center", 460);
  const medalX = WX[0] + 58;
  const medalY = WX[1] - 54;
  iconMedal(medalX, medalY, label, Math.sin(t * 2.2) * 0.18);
  text("prestige", medalX, medalY + 80, { font: nameFont, c: INK, align: "center", alpha: label });
  flashMetric(CORNER_METRIC[2], medalX, medalY + 118, t, label, "center", 560);
  const placed = [];
  for (let i = 0; i < teams; i += 1) {
    if (classOn && !classState.spots[i]) continue;
    const p = xy(spotNow(i, t));
    const on = i === (scripted ? Math.max(beat(t).who, 0) : active) && (scripted ? beat(t).who === i : true);
    const show = sstep(0.6 + i * 0.05, 1.3 + i * 0.05, t);
    const mid = xy({ h: 1 / 3, w: 1 / 3, f: 1 / 3 });
    const towardX = mid[0] - p[0];
    const towardY = mid[1] - p[1];
    const pull = Math.hypot(towardX, towardY) || 1;
    const ux = towardX / pull;
    const uy = towardY / pull;
    const share = classOn
      ? placed.filter((other) => Math.hypot(other.dx - p[0], other.dy - p[1]) < 16).length
      : 0;
    const align = Math.abs(ux) > Math.abs(uy) ? (ux > 0 ? "left" : "right") : "center";
    const gap = (align === "center" ? 36 : 22) + share * 26;
    const nameX = p[0] + ux * gap;
    const nameY = p[1] + uy * gap;
    if (classOn) placed.push({ dx: p[0], dy: p[1] });
    circ(p[0], p[1], on ? 8 : 5, { c: on ? GOLD : INK, fill: on ? GOLD : FILL, w: 1.5, a: 0.55, seed: 40 + i, alpha: show });
    if (classOn) {
      fitLabel(teamLabel(classState, i), nameX, nameY, 150, on ? 22 : 18, {
        c: on ? GOLD : INK, align, alpha: show,
      });
    } else {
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
      drawMascot(1348, 156, 48);
      text(String(carried[who] ?? ""), 1560, 176, {
        font: "400 48px Didot, Georgia, serif", c: GOLD, align: "right", alpha: shown,
      });
    }
    const point = spotNow(who, t);
    const readout = remember(scripted ? PLACED : point);
    const lines = classOn
      ? [
        ["To 68", pct(readout.survival)],
        ["Savings rate", pct(readout.savingsRate)],
        ["Income", dollars(readout.income)],
      ]
      : [
        ["To 68", pct(readout.survival * b.read[0])],
        ["Savings rate", pct(readout.savingsRate * b.read[1])],
        ["Median", times(readout.median * b.read[2])],
        ["Spread", `${times(readout.low * b.read[3])}–${times(readout.high * b.read[3])}`],
      ];
    lines.forEach((line, i) => {
      const a = scripted ? b.read[i] : 1;
      if (a < 0.02) return;
      const y = 278 + i * 100;
      text(line[0], 1140, y, { font: '400 32px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, alpha: a });
      text(line[1], 1140, y + 50, { font: "400 64px Didot, Georgia, serif", c: INK, alpha: a });
    });
    const goal = classOn ? 0 : (scripted ? b.read[3] : 1);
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
    if (!classOn) {
      text(String(i + 1), coat.x, coat.y - coat.s * 1.32, {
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

function aimWalker(chest, alpha) {
  if (!chest || alpha < 0.04) {
    beamEl.style.opacity = 0;
    dimEl.style.opacity = 0;
    return;
  }
  const trem = [7 * Math.sin((forcedT == null ? performance.now() / 1000 : forcedT) * 1.3), 5 * Math.cos((forcedT == null ? performance.now() / 1000 : forcedT) * 1.7)];
  const T = [chest[0] + trem[0], chest[1] + trem[1]];
  const origin = classOn ? [T[0] - 28, T[1] - 22] : [T[0] - 92, T[1] - 128];
  const du = sub(T, origin);
  const D = Math.hypot(du[0], du[1]) || 1;
  const uu = mul(du, 1 / D);
  const nn = [-uu[1], uu[0]];
  const reach = classOn ? 16 : 36;
  const half = classOn ? 28 : 86;
  const far = add(T, mul(uu, reach));
  const poly = [add(origin, mul(nn, 4)), add(far, mul(nn, half)), add(far, mul(nn, -half)), add(origin, mul(nn, -4))];
  beamEl.style.opacity = alpha;
  dimEl.style.opacity = alpha * 0.85;
  beamEl.style.clipPath = `polygon(${poly.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",")})`;
  beamEl.style.background = `radial-gradient(circle at ${origin[0].toFixed(0)}px ${origin[1].toFixed(0)}px, rgba(255,232,170,.62) 0px, rgba(255,214,140,.22) ${(D * 0.55).toFixed(0)}px, rgba(255,214,140,0) ${(D + 160).toFixed(0)}px)`;
  dimEl.style.background = `radial-gradient(ellipse 260px 170px at ${T[0].toFixed(0)}px ${T[1].toFixed(0)}px, rgba(255,226,160,.2) 0%, rgba(0,0,0,.08) 42%, rgba(0,0,0,.4) 100%)`;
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
  wash();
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

function setOrder(order) {
  if (!classOn) return;
  classState = resize({ ...classState, order: cleanOrder(order) }, classState.teams);
  markTeams();
  saveClass();
}

function markTeams() {
  if (classOn) teams = classState.teams;
  teamButtons.forEach((b) => b.classList.toggle("on", +b.dataset.teams === teams));
  const tri = document.getElementById("order-triangle");
  const blair = document.getElementById("order-blair");
  if (tri && classOn) {
    tri.classList.toggle("on", classState.order !== "blair");
    blair.classList.toggle("on", classState.order === "blair");
  }
}

function isDemoSearch(search) {
  return new URLSearchParams(search).get("demo") === "1";
}

function saveClass() {
  try {
    const stage = stageAt(classState);
    if (stage.kind === "lives") {
      const chapters = Array.from({ length: classState.teams }, (_, i) => classState.chapters?.[i] || 0);
      chapters[stage.team] = chapter;
      classState.chapters = chapters;
    }
    classState = rememberGame(localStorage, classState);
  } catch { /* storage off */ }
}

let clock = 0;
let clockAt = performance.now();

function restart(at = 0) {
  clock = at;
  clockAt = performance.now();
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
  return {
    ...withGuess(row, classState.guesses[i], blairScores(classState.answers)[i], classState.worked?.[i]),
    name: teamLabel(classState, i),
  };
}

function metricsNow() {
  return classState.spots.map((spot, i) => (spot ? rowFor(i)?.metric ?? null : null));
}

function reachedNow() {
  return classState.guesses.map((guess, i) => {
    if (guess == null || !classState.spots[i]) return null;
    return rowFor(i)?.run.reached ?? null;
  });
}

function currentTotals() {
  return scoreTotals(classState, reachedNow(), metricsNow());
}

function drawCard(t, id) {
  const a = sstep(0.15, 0.7, t);
  drawMascot(96, 150, 80);
  if (id === "warm") {
    text("Now that you're warmed up,", 120, 380, { font: "400 56px Didot, Georgia, serif", c: INK, alpha: a });
    text("let's get started.", 120, 460, { font: "400 56px Didot, Georgia, serif", c: GOLD, alpha: a });
    return null;
  }
  const slide = {
    "practice-1": ["Get ready.", "Practice problem number one."],
    "practice-2": ["Next up is the second problem.", "Get ready."],
    "practice-3": ["Here we go.", "Round three, the next problem."],
    answers: ["All right, get your answers ready.", "It's time."],
  }[id];
  if (slide) {
    text(slide[0], 120, 380, { font: "400 52px Didot, Georgia, serif", c: INK, alpha: a });
    text(slide[1], 120, 460, { font: "400 52px Didot, Georgia, serif", c: GOLD, alpha: a });
    return null;
  }
  if (id === "hundred") {
    text("Practice is done.", 120, 320, { font: "400 52px Didot, Georgia, serif", c: INK, alpha: a });
    text("Each group gets 100 lives,", 120, 400, { font: "400 40px Didot, Georgia, serif", c: INK, alpha: a });
    text("with a goal and starting values set by its pick.", 120, 460, {
      font: "400 32px Didot, Georgia, serif", c: DIM, alpha: a,
    });
    return null;
  }
  text("This is the game.", 120, 230, { font: "400 52px Didot, Georgia, serif", c: GOLD, alpha: a });
  text("The closest amount wins.", 120, 290, {
    font: '400 24px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, alpha: a,
  });
  text("How many were able to retire?", 860, 390, {
    font: "400 28px Didot, Georgia, serif", c: INK, align: "center", alpha: a,
  });
  miniTri(860, 560, 240, null, a);
  text("How many saved enough?", 560, 760, {
    font: "400 26px Didot, Georgia, serif", c: INK, align: "center", alpha: a,
  });
  text("How many earned recognition?", 1160, 760, {
    font: "400 26px Didot, Georgia, serif", c: INK, align: "center", alpha: a,
  });
  return null;
}

function wrapTo(words, max, font) {
  ctx.save();
  ctx.font = font;
  const lines = [];
  let cur = "";
  for (const word of String(words).split(" ")) {
    const next = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(next).width > max && cur) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  ctx.restore();
  if (cur) lines.push(cur);
  return lines;
}

function goalVerts() {
  const top = 228;
  const bot = 792;
  const half = (bot - top) / Math.sqrt(3);
  const cx = 800;
  return {
    health: [cx, top],
    frugality: [cx - half, bot],
    prestige: [cx + half, bot],
  };
}

function metricInk(t) {
  return Math.sin(t * 5) > 0 ? "#ffe56a" : "#f7f4ee";
}

const METRIC_FONT = "bold 32px Didot, Georgia, serif";
const METRIC_LEAD = 38;

function flashMetric(words, x, y, t, alpha, align, width) {
  const lines = wrapTo(words, width, METRIC_FONT);
  lines.forEach((line, i) => {
    text(line, x, y + i * METRIC_LEAD, { font: METRIC_FONT, c: metricInk(t), align, alpha });
  });
  return lines.length;
}

function drawGoal(t) {
  const a = sstep(0.1, 0.6, t);
  const headFont = "400 22px Didot, Georgia, serif";
  const headline = GOAL_OPENING[0].split(". ").filter(Boolean);
  headline.forEach((line, i) => {
    const sentence = line.endsWith(".") ? line : `${line}.`;
    text(sentence, 64, 34 + i * 24, { font: headFont, c: INK, alpha: a });
  });
  const goldAt = 34 + headline.length * 24 + 6;
  text(GOAL_OPENING[1], 64, goldAt, { font: headFont, c: GOLD, alpha: a });
  if (GOAL_OPENING[2]) text(GOAL_OPENING[2], 64, goldAt + 26, { font: headFont, c: GOLD, alpha: a });
  text(END_OF_YEAR.engine, 64, 812, {
    font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a,
  });
  const { health: H, frugality: F, prestige: W } = goalVerts();
  stroke([H, W, F, H], { w: 2.4, c: INK, a: 1.2, seed: 21, alpha: a });
  const cycle = 1.5;
  const lit = Math.floor(t / cycle) % 3;
  const phase = (t % cycle) / cycle;
  const glow = phase < 0.18 ? phase / 0.18 : phase > 0.78 ? (1 - phase) / 0.22 : 1;
  const places = [
    { icon: [H[0], H[1] - 58], text: [H[0] + 72, H[1] - 78], align: "left", width: 420 },
    { icon: [F[0] - 52, F[1] - 28], text: [F[0] - 148, F[1] - 120], align: "right", width: 270 },
    { icon: [W[0] + 56, W[1] - 64], text: [W[0] + 124, W[1] - 210], align: "left", width: 300 },
  ];
  const ruleFont = '400 20px "Avenir Next", "Helvetica Neue", sans-serif';
  places.forEach((place, i) => {
    const on = i === lit;
    const bright = on ? 0.35 + 0.65 * glow : 0.42;
    const iconAlpha = a * (on ? 1 : 0.38);
    if (i === 0) iconHeart(place.icon[0], place.icon[1], iconAlpha, 1 + (on ? 0.12 : 0.04) * Math.sin(t * 4), 2.2);
    else if (i === 1) iconBank(place.icon[0], place.icon[1], iconAlpha, on ? (t % 1.2) / 1.2 : 0.2);
    else iconMedal(place.icon[0], place.icon[1], iconAlpha, Math.sin(t * 2.2) * (on ? 0.22 : 0.06));
    const row = GOAL_FLASH[i];
    const x = place.text[0];
    let y = place.text[1];
    text(row[0], x, y, {
      font: "400 32px Didot, Georgia, serif", c: on ? GOLD : INK, align: place.align, alpha: a * bright,
    });
    y += 36;
    const metricLines = flashMetric(CORNER_METRIC[i], x, y, t, a, place.align, place.width);
    y += METRIC_LEAD * metricLines;
    text(row[1], x, y, {
      font: "400 22px Didot, Georgia, serif", c: INK, align: place.align, alpha: a * (on ? bright : 0.55),
    });
    wrapTo(row[2], place.width, ruleFont).forEach((line) => {
      y += 28;
      text(line, x, y, { font: ruleFont, c: INK, align: place.align, alpha: a * (on ? bright : 0.5) });
    });
  });
  const mid = [(H[0] + W[0] + F[0]) / 3, (H[1] + W[1] + F[1]) / 3];
  for (let i = 0; i < classState.teams; i += 1) {
    const spot = classState.spots[i];
    if (!spot) continue;
    const p = [
      spot.h * H[0] + spot.w * W[0] + spot.f * F[0],
      spot.h * H[1] + spot.w * W[1] + spot.f * F[1],
    ];
    const pull = Math.hypot(mid[0] - p[0], mid[1] - p[1]) || 1;
    const nameX = p[0] + ((mid[0] - p[0]) / pull) * 28;
    const nameY = p[1] + ((mid[1] - p[1]) / pull) * 28;
    circ(p[0], p[1], 6, { c: GOLD, fill: GOLD, w: 1.2, a: 0.4, seed: 40 + i, alpha: a });
    fitLabel(teamLabel(classState, i), nameX, nameY, 120, 16, { c: INK, align: "center", alpha: a });
  }
}

function drawAttributes(t, names) {
  const a = sstep(0.1, 0.55, t);
  text("Each group, from its place in the triangle", 72, 72, {
    font: "400 32px Didot, Georgia, serif", c: INK, alpha: a,
  });
  const heads = ["GROUP", "HEALTH", "FRUGALITY", "PRESTIGE", "SAVE", "INSURE", "MARKET", "HOME", "LIFE"];
  const xs = [64, 250, 400, 580, 760, 900, 1060, 1240, 1400];
  heads.forEach((label, i) => {
    text(label, xs[i], 148, {
      font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a, track: "0.04em",
    });
  });
  stroke([[64, 164], [1560, 164]], { w: 1.2, c: FAINT, a: 0.3, seed: 4, alpha: a });
  const n = classState.teams;
  const pitch = n > 8 ? 58 : 72;
  for (let i = 0; i < n; i += 1) {
    const y = 210 + i * pitch;
    const spot = classState.spots[i];
    fitLabel(names[i], xs[0], y, 200, 28, { c: GOLD, alpha: a });
    if (!spot) continue;
    const profile = pillarProfile(spot);
    const plan = choicePlan(spot);
    const pct = (v) => `${Math.round(v * 100)}%`;
    const cells = [
      pct(spot.h || 0),
      pct(spot.f || 0),
      pct(spot.w || 0),
      pct(profile.savingsRate),
      pct(plan.healthCover),
      pct(plan.stock),
      pct(ownedShare(i)),
      String(Math.round(expectedAge(spot))),
    ];
    cells.forEach((value, k) => {
      text(value, xs[k + 1], y, { font: "400 26px Didot, Georgia, serif", c: INK, alpha: a });
    });
  }
  text("Save is the share of pay set aside from age 25. Home is the share of the hundred who owned one.", 64, Math.min(820, 230 + n * pitch + 40), {
    font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a,
  });
}

const HINTS = [
  END_OF_YEAR.engine,
  "Retirement age 68. Years to retirement, from 18 to 68, are 50.",
  "Health uses those 50 years of saving. Frugality and Prestige use the years to death.",
  "Prestige discounts spending, which is 1 minus the savings rate. The rate already includes the raises.",
];

function drawCalc(t) {
  const a = sstep(0.1, 0.5, t);
  text("Work from these inputs. These are the averages of the 100 lives.", 72, 64, {
    font: "400 28px Didot, Georgia, serif", c: INK, alpha: a,
  });
  let headY = 118;
  if (!hintsOpen) {
    text(END_OF_YEAR.engine, 72, 102, {
      font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: GOLD, alpha: a,
    });
    headY = 146;
  }
  if (hintsOpen) {
    HINTS.forEach((line, i) => {
      text(line, 72, 108 + i * 28, {
        font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: i === 0 ? GOLD : DIM, alpha: a,
      });
    });
    headY = 248;
  }
  const heads = INPUT_HEADS;
  const xs = [64, 250, 530, 700, 1000, 1220];
  heads.forEach((label, i) => {
    text(label, xs[i], headY, {
      font: '400 13px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a, track: "0.03em",
    });
  });
  stroke([[64, headY + 16], [1520, headY + 16]], { w: 1.2, c: FAINT, a: 0.3, seed: 4, alpha: a });
  const n = classState.teams;
  const pitch = n > 8 ? 48 : n > 5 ? 64 : 86;
  const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 4));
  for (let i = 0; i < n; i += 1) {
    const y = headY + 58 + i * pitch;
    const spot = classState.spots[i];
    fitLabel(teamLabel(classState, i), xs[0], y, 180, 26, { c: GOLD, alpha: a });
    if (!spot) continue;
    const sheet = calcSheet(spot);
    const cells = [
      `$${Math.round(sheet.start).toLocaleString("en-US")}`,
      `${(sheet.savingsRate * 100).toFixed(1)}%`,
      String(sheet.retireAge),
      formatRate(sheet.rate),
      String(sheet.retireYears),
    ];
    cells.forEach((value, k) => {
      text(value, xs[k + 1], y, { font: "400 26px Didot, Georgia, serif", c: INK, alpha: a });
    });
    text(targetPhrase(sheet.sector), xs[0], y + 28, {
      font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: GOLD, alpha: a * pulse,
    });
  }
  const foot = Math.min(820, headY + 58 + n * pitch + 16);
  text("This is the interest rate to use for accumulating and decumulating. It is the average based on raises and losses.", 64, foot, {
    font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a,
  });
  text("Frugality's rate is below zero because its uninsured losses outrun its returns.", 64, foot + 28, {
    font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a,
  });
}

function drawMetricPrompt(t, row) {
  const a = sstep(0.1, 0.5, t);
  text(row.name || "Group", 90, 220, { font: "400 48px Didot, Georgia, serif", c: GOLD, alpha: a });
}

function drawKeptDetail(t) {
  const a = sstep(0.08, 0.4, t);
  text("The worksheet and the stories.", 64, 56, { font: "400 32px Didot, Georgia, serif", c: GOLD, alpha: a });
  const n = classState.teams;
  const pitch = n > 8 ? 72 : n > 5 ? 100 : 120;
  for (let i = 0; i < n; i += 1) {
    const y = 110 + i * pitch;
    const spot = classState.spots[i];
    fitLabel(teamLabel(classState, i), 64, y, 220, 24, { c: GOLD, alpha: a });
    if (!spot) continue;
    const profile = pillarProfile(spot);
    const plan = choicePlan(spot);
    const pct = (v) => `${Math.round(v * 100)}%`;
    text(
      `Save ${pct(profile.savingsRate)}   Insure ${pct(plan.healthCover)}   Market ${pct(plan.stock)}   Home ${pct(ownedShare(i))}   Life ${Math.round(expectedAge(spot))}`,
      300, y,
      { font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a },
    );
    text(detailLine(spot), 300, y + 28, {
      font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: DIM, alpha: a,
    });
    const lives = rowFor(i)?.run?.lives || [];
    const story = choiceAverages(lives).slice(0, 6).join("   ");
    text(story, 300, y + 54, {
      font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a,
    });
  }
}

function ownedShare(team) {
  const lives = rowFor(team)?.run?.lives || [];
  if (!lives.length) return 0;
  return lives.filter((life) => life.own).length / lives.length;
}

function drawLookup(t, row, team) {
  const a = sstep(0.08, 0.45, t);
  const sheet = worksheet(row.point);
  const sector = sheet.sector;
  const mark = GOAL_MARK[sector] || sheet.bar;
  const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;
  const rate = sheet.kind === "spending" ? sheet.spendingRate : sheet.savingsRate;
  text("Work out your multiple, then read the chart.", 64, 72, {
    font: "400 28px Didot, Georgia, serif", c: GOLD, alpha: a,
  });
  const facts = [
    ["Starting salary", money(sheet.startSalary)],
    [sheet.kind === "spending" ? "Spending rate" : "Savings rate", `${(rate * 100).toFixed(1)}%`],
    ["Years", String(sheet.years)],
    [sheet.kind === "spending" ? "Pay growth, discount" : "Interest", sheet.kind === "spending" ? "2%, 4%" : `${(sheet.interest * 100).toFixed(1)}%`],
  ];
  facts.forEach((pair, i) => {
    const y = 132 + i * 78;
    text(pair[0], 64, y, {
      font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a,
    });
    text(pair[1], 64, y + 36, { font: "400 28px Didot, Georgia, serif", c: INK, alpha: a });
  });
  const formula = sheet.kind === "spending"
    ? [
      "Present value of spending at 18,",
      "divided by the starting salary.",
      "spending × (1 − (1.02 ÷ 1.04)^years)",
      "÷ (1 − 1.02 ÷ 1.04)",
    ]
    : [
      "Accumulated value of the savings,",
      "divided by the starting salary.",
      "savings rate × ((1 + interest)^years − 1)",
      "÷ interest",
    ];
  formula.forEach((line, i) => {
    text(line, 64, 460 + i * 34, {
      font: i < 2 ? "400 22px Didot, Georgia, serif" : '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
      c: INK, alpha: a,
    });
  });
  const xmax = Math.max(referenceMax(sector), mark, 1);
  const x0 = 820;
  const x1 = 1500;
  const y0 = 640;
  const y1 = 180;
  const xOf = (m) => x0 + (x1 - x0) * (Math.max(0, m) / xmax);
  const yOf = (count) => y0 - (y0 - y1) * (Math.max(0, Math.min(100, count)) / 100);
  stroke([[x0, y0], [x1, y0]], { w: 1.4, c: FAINT, seed: 3, a: 0.4, alpha: a });
  stroke([[x0, y0], [x0, y1]], { w: 1.4, c: FAINT, seed: 5, a: 0.4, alpha: a });
  text("of 100", x0 - 18, y1 - 18, {
    font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "right", alpha: a,
  });
  [0, 25, 50, 75, 100].forEach((tick) => {
    text(String(tick), x0 - 16, yOf(tick) + 6, {
      font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "right", alpha: a,
    });
  });
  for (let tick = 0; tick <= xmax; tick += 5) {
    const x = xOf(tick);
    stroke([[x, y0], [x, y0 + 8]], { w: 1.2, c: FAINT, seed: 20 + tick, a: 0.5, alpha: a });
    text(`${tick}×`, x, y0 + 28, {
      font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "center", alpha: a,
    });
  }
  text("× starting salary", (x0 + x1) / 2, y0 + 58, {
    font: '400 20px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "center", alpha: a,
  });
  const line = [];
  for (let m = 0; m <= xmax; m += 1) line.push([xOf(m), yOf(referenceCount(sector, m))]);
  stroke(line, { w: 2.4, c: GOLD, seed: 8, a: 0.5, alpha: a, smooth: true });
  const at = xOf(Math.min(mark, xmax));
  stroke([[at, y0], [at, y1]], { w: 1.2, c: INK, seed: 9, a: 0.45, alpha: a });
  const barPast = at + 150 > x1;
  text(`bar ${mark}×`, barPast ? at - 14 : at + 14, y1 + 22, {
    font: "400 20px Didot, Georgia, serif", c: INK, align: barPast ? "right" : "left", alpha: a,
  });
  const entered = classState.worked?.[team];
  if (entered != null && Number.isFinite(Number(entered))) {
    const multiple = Number(entered);
    const x = xOf(Math.min(multiple, xmax));
    const y = yOf(referenceCount(sector, multiple));
    stroke([[x, y0], [x, y]], { w: 1.4, c: GOLD, seed: 11, a: 0.7, alpha: a });
    circ(x, y, 7, { c: GOLD, fill: GOLD, w: 1.2, seed: 12, a: 0.4, alpha: a });
    text(`${multiple.toFixed(1)}×`, x + 10, Math.max(y1 + 44, y - 18), {
      font: "400 20px Didot, Georgia, serif", c: GOLD, align: "left", alpha: a,
    });
  }
}

function drawComparison(t, row, scores) {
  const a = sstep(0.1, 0.5, t);
  const actual = row.run?.reached ?? 0;
  const guess = row.guess;
  const hit = row.points === 1;
  text(`${row.name || "Group"}`, 72, 80, { font: "400 40px Didot, Georgia, serif", c: GOLD, alpha: a });
  text(hit ? "Within 5. That scores." : "More than 5 away.", 72, 128, {
    font: "400 28px Didot, Georgia, serif", c: hit ? GOLD : INK, alpha: a,
  });
  const ground = 760;
  const scale = 520 / 100;
  const bars = [
    ["YOUR COUNT", guess ?? 0, 280],
    ["THE HUNDRED", actual, 820],
  ];
  bars.forEach(([label, value, x], i) => {
    const h = Math.max(0, Math.min(100, value)) * scale;
    stroke([[x, ground], [x + 300, ground], [x + 300, ground - h], [x, ground - h], [x, ground]], {
      w: 1.8, c: GOLD, seed: 12 + i, a: 0.35, alpha: a, fill: i === 1 ? "rgba(212,171,82,.75)" : "rgba(212,171,82,.28)", close: true,
    });
    text(String(value), x + 150, ground - h - 16, {
      font: "400 96px Didot, Georgia, serif", c: GOLD, align: "center", alpha: a,
    });
    text(label, x + 150, ground + 40, {
      font: '400 26px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, align: "center", alpha: a,
    });
  });
  text(`This round  ${scores.current}`, 1240, 150, { font: "400 36px Didot, Georgia, serif", c: INK, alpha: a });
  text(`Total  ${scores.total}`, 1240, 210, { font: "400 36px Didot, Georgia, serif", c: GOLD, alpha: a });
}

function drawRound(t, names) {
  const a = sstep(0.15, 0.7, t);
  const totals = currentTotals();
  text("The results after this round.", 72, 80, { font: "400 40px Didot, Georgia, serif", c: INK, alpha: a });
  const practice = blairScores(classState.answers);
  const headers = ["GROUP", "COUNT", "ACTUAL", "PRACTICE", "WITHIN 20%", "WITHIN 5", "TOTAL"];
  const xs = [72, 320, 490, 680, 900, 1140, 1360];
  headers.forEach((label, i) => {
    text(label, xs[i], 156, {
      font: '400 18px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a, track: "0.05em",
    });
  });
  totals.forEach((total, i) => {
    const y = 210 + i * 56;
    const row = rowFor(i);
    const guess = classState.guesses[i];
    const within5 = guess == null ? null : (row?.bonus === 5 ? 5 : 0);
    const within20 = guess == null ? null : Math.max(0, (row?.points ?? 0) - (row?.bonus ?? 0));
    const shown = [
      guess == null ? "—" : String(guess),
      row?.run?.reached == null ? "—" : String(row.run.reached),
      String(practice[i] || 0),
      within20 == null ? "—" : String(within20),
      within5 == null ? "—" : String(within5),
      String(total),
    ];
    fitLabel(names[i], xs[0], y, 220, 28, { c: GOLD, alpha: a });
    shown.forEach((value, k) => {
      const gold = (k === 3 && within20 === 1) || (k === 4 && within5 === 5) || k === 5;
      text(value, xs[k + 1], y, { font: "400 32px Didot, Georgia, serif", c: gold ? GOLD : INK, alpha: a });
    });
  });
  const again = (classState.round || 1) < 3;
  text(again ? "Play another round, or end the game." : "That was the last round.", 120, 820, {
    font: '400 24px "Avenir Next", "Helvetica Neue", sans-serif', c: INK, alpha: a,
  });
  return null;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function openOneCard(i) {
  const spot = classState.spots[i];
  if (!spot) return;
  const readout = rowFor(i)?.readout || remember(spot);
  const q = new URLSearchParams({
    team: String(i + 1),
    name: teamLabel(classState, i),
    goal: successRule(spot).card,
    surv: String(Math.round(readout.survival * 100)),
    save: String(Math.round(readout.savingsRate * 100)),
    spend: String(Math.round((readout.spendRate ?? 1 - readout.savingsRate) * 100)),
    income: dollars(readout.income),
  });
  window.open(`scorecard.html?${q}`, "scorecard");
}

function printAll() {
  const scores = blairScores(classState.answers);
  const blocks = classState.answers.map((raw, i) => {
    const spot = classState.spots[i];
    const run = spot ? rowFor(i) : null;
    const read = run?.readout || (spot ? remember(spot) : null);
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
        ${line("Spending", read ? readPct(read.spendRate ?? 1 - read.savingsRate) : "—")}
        ${line("Income", read ? dollars(read.income) : "—")}
        ${line("Insurance", escapeHtml(raw.insurance || "—"))}
        ${line("Savings, later", escapeHtml(raw.savingsFuture || "—"))}
        ${line("Savings, today", escapeHtml(raw.savingsPresent || "—"))}
        ${line("Annuity", escapeHtml(raw.annuity || "—"))}
        ${line("Guess", classState.guesses[i] ?? "—")}
        ${line("Cleared", run ? `${run.run.reached} of ${run.run.lives.length}` : "—")}
        ${line(`<img src="${mascotHref()}" alt="" style="height:32px;width:auto"> Practice`, scores[i])}
        ${line("This round", run && classState.guesses[i] != null ? run.points : "—")}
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

let typingGroup = -1;
const entryEl = document.getElementById("class-entry");
const setupEl = document.getElementById("setup-entry");
const guessEl = document.getElementById("guess-entry");
const guessInput = document.getElementById("guess");
const timerEl = document.getElementById("timer");
const timerDigits = document.getElementById("timer-digits");
const timerMinutes = document.getElementById("timer-minutes");
const timerToggle = document.getElementById("timer-toggle");
const timerReset = document.getElementById("timer-reset");

function dealPair(i, key, value, label) {
  const good = value === "good" ? " on" : "";
  const bad = value === "bad" ? " on" : "";
  return `<span class="deals"><button type="button" class="deal${good}" data-team="${i}" data-deal="${key}" data-value="good">Good</button><button type="button" class="deal${bad}" data-team="${i}" data-deal="${key}" data-value="bad">Bad</button></span>`;
}

function paintEntry(stage) {
  const open = stage.kind === "problem" && classState.beat === 0;
  entryEl.classList.toggle("open", open);
  if (!open) return;
  const sig = `${stage.deal}:${classState.teams}:${classState.names.join("|")}`;
  if (entryEl.dataset.sig === sig) return;
  entryEl.dataset.sig = sig;
  const lines = classState.answers.map((row, i) => {
    const label = escapeHtml(teamLabel(classState, i));
    let fields = "";
    const box = (key, value, aria) => (
      `<input type="text" inputmode="decimal" autocomplete="off" data-team="${i}" data-key="${key}" value="${escapeHtml(value ?? "")}" aria-label="${aria}">`
    );
    if (stage.deal === "insurance") {
      fields = `<label>Fair price ${box("insurance", row.insurance, `${label} fair price`)}</label>`;
    } else if (stage.deal === "savings") {
      fields = `<label>Accumulated savings ${box("savingsFuture", row.savingsFuture, `${label} accumulated savings`)}</label>`;
    } else {
      fields = `${dealPair(i, "annuity", row.annuity, label)}<label>Fair price ${box("annuityPrice", row.annuityPrice, `${label} fair price`)}</label>`;
    }
    return `<div class="line"><span class="team">${label}</span>${fields}</div>`;
  }).join("");
  const ask = stage.deal === "annuity" ? "Good or bad, and the fair price." : "Type each answer. Enter on the last box shows the work.";
  entryEl.innerHTML = `<p>${ask}</p>${lines}`;
}

function gameWhen(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
}

function paintResume() {
  const el = document.getElementById("resume-list");
  if (!el) return;
  const games = listGames(localStorage).filter((game) => cleanGameName(game.name));
  const sig = games.map((game) => `${game.id}:${game.savedAt}:${game.stage}`).join("|");
  if (el.dataset.sig === sig) return;
  el.dataset.sig = sig;
  if (!games.length) {
    el.innerHTML = "";
    return;
  }
  const rows = games.map((game) => {
    const when = gameWhen(game.savedAt);
    return `<button type="button" data-resume="${escapeHtml(game.id)}">${escapeHtml(game.name)}<span class="when">${escapeHtml(when)}</span></button>`;
  }).join("");
  el.innerHTML = `<p class="resume-k">Resume</p>${rows}`;
}

function paintSetup(stage) {
  const open = stage.kind === "setup";
  setupEl.classList.toggle("open", open);
  if (!open) return;
  const nameEl = document.getElementById("game-name");
  if (nameEl && document.activeElement !== nameEl && nameEl.value !== classState.name) nameEl.value = classState.name || "";
  const countEl = document.getElementById("group-count");
  if (countEl && document.activeElement !== countEl) countEl.value = String(classState.teams);
  paintResume();
  const namesEl = document.getElementById("group-names");
  if (!namesEl) return;
  const sig = String(classState.teams);
  if (namesEl.dataset.sig === sig) return;
  namesEl.dataset.sig = sig;
  namesEl.innerHTML = classState.names.map((name, i) => (
    `<label class="name"><span>Group ${i + 1}</span><input data-name="${i}" value="${escapeHtml(name)}" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false" aria-label="Group ${i + 1}"></label>`
  )).join("");
}

function paintGuess(stage) {
  const spot = stage.kind === "lives" && classState.spots[stage.team];
  const phase = spot ? entryOpen(classState, stage.team, chapter) : "locked";
  const metricOpen = phase === "amount";
  const countOpen = phase === "count";
  const switching = !!(spot && chapter > 0 && chapter < 4 && phase === "locked");
  const wait = metricOpen || countOpen || switching;
  guessEl.classList.toggle("open", !!wait);
  guessEl.classList.toggle("metric", !!metricOpen);
  guessEl.classList.toggle("switch", switching);
  if (!wait) {
    guessEl.dataset.armed = "";
    if (document.activeElement === guessInput) guessInput.blur();
    return;
  }
  const names = classState.names.join("|");
  const sig = `${phase}:${stage.team}:${names}:${switching ? "switch" : "edit"}`;
  if (guessEl.dataset.armed === sig) return;
  guessEl.dataset.armed = sig;
  let groups = guessEl.querySelector(".groups");
  if (!groups) {
    groups = document.createElement("div");
    groups.className = "groups";
    guessEl.insertBefore(groups, guessEl.firstChild);
  }
  groups.innerHTML = Array.from({ length: classState.teams }, (_, i) => {
    const on = i === stage.team ? " on" : "";
    return `<button type="button" data-group="${i}" class="${on.trim()}">${escapeHtml(teamLabel(classState, i))}</button>`;
  }).join("");
  const ask = document.getElementById("guess-ask");
  if (ask) {
    const sector = strongestCorner(classState.spots[stage.team]) || "health";
    ask.textContent = metricOpen
      ? `Click a group. ${entryPrompt(sector)} In dollars.`
      : "Click a group. How many of the 100 succeeded?";
  }
  const current = metricOpen ? classState.worked?.[stage.team] : null;
  guessInput.value = current == null ? "" : String(current);
  if (!switching) guessInput.focus();
}

function focusGroup(i) {
  const stage = stageAt(classState);
  if (stage.kind !== "lives") return;
  const same = stage.team === i;
  const locked = classState.guesses?.[i] != null;
  if (Array.isArray(classState.chapters)) classState.chapters[stage.team] = chapter;
  classState = selectGroup(classState, i);
  if (locked) chapter = 4;
  else if (same && chapter > 0 && chapter < 4) chapter = 0;
  else if (classState.worked?.[i] == null) chapter = 0;
  else chapter = classState.chapters?.[i] || 0;
  guessEl.dataset.armed = "";
  restart(0);
  saveClass();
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
  const shown = (stage.kind === "problem" && classState.beat === 0) || stage.kind === "calc";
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
  classState.timer = { ...blankTimer(n), set: true };
  lastLeft = null;
  saveClass();
}

let problemClock = -1;
function holdProblemClock(stage) {
  const timed = (stage.kind === "problem" && (classState.beat | 0) === 0) || stage.kind === "calc";
  if (!timed) {
    if (stage.kind !== "problem") problemClock = -1;
    return;
  }
  if (problemClock === stage.index) return;
  problemClock = stage.index;
  if (classState.timer?.running) return;
  const set = !!classState.timer?.set;
  const minutes = set ? classState.timer.minutes : (stage.kind === "calc" ? DEFAULT_MINUTES : 1);
  classState.timer = { ...blankTimer(minutes), set };
  lastLeft = null;
}

function stageList() {
  return stages(classState.teams, classState.order, classState.round || 1);
}

function jumpTo(index) {
  const list = stageList();
  classState.stage = Math.max(0, Math.min(list.length - 1, index));
  classState.beat = 0;
  chapter = 0;
  entryEl.dataset.sig = "";
  const namesEl = document.getElementById("group-names");
  if (namesEl) namesEl.dataset.sig = "";
  restart(0);
  saveClass();
}

function paintNav() {
  const stage = stageAt(classState);
  const again = document.getElementById("nav-again");
  const finish = document.getElementById("nav-finish");
  if (again) {
    again.hidden = !(stage.kind === "round" && (classState.round || 1) < 3);
    again.textContent = "Play another round";
  }
  if (finish) finish.hidden = stage.kind !== "round";
}

let timerRewind = false;

function classForward() {
  if (timerRewind) {
    classState = rewindTimer(classState);
    timerRewind = false;
  }
  const stage = stageAt(classState);
  if (stage.kind === "problem" && (classState.beat | 0) < breakdownSteps(stage.deal)) {
    classState.beat = (classState.beat | 0) + 1;
    restart(0);
    saveClass();
    return;
  }
  if (stage.kind === "place") {
    const who = classState.beat | 0;
    if (!classState.spots[who]) return;
    if (who < classState.teams - 1) {
      classState.beat = who + 1;
      saveClass();
      return;
    }
  }
  if (stage.kind === "lives") {
    if (!classState.spots[stage.team] || classState.worked?.[stage.team] == null) return;
    if (chapter === 1 || chapter === 2) {
      chapter += 1;
      saveClass();
      return;
    }
    if (chapter < 4) return;
  }
  classState = go(classState, 1);
  chapter = 0;
  guessEl.classList.remove("open");
  entryEl.dataset.sig = "";
  restart(0);
  saveClass();
}

function classBack() {
  timerRewind = true;
  const stage = stageAt(classState);
  if (stage.kind === "problem" && classState.beat > 0) {
    classState.beat -= 1;
    entryEl.dataset.sig = "";
    restart(0);
    saveClass();
    return;
  }
  if (stage.kind === "place" && (classState.beat | 0) > 0) {
    classState.beat -= 1;
    saveClass();
    return;
  }
  if (stage.kind === "lives" && chapter > 0) {
    if (chapter >= 4) {
      chapter = 3;
      classState.guesses[stage.team] = null;
    } else if (chapter === 3 || chapter === 2) chapter -= 1;
    else {
      chapter = 0;
      if (Array.isArray(classState.worked)) classState.worked[stage.team] = null;
    }
    restart(0);
    saveClass();
    return;
  }
  if (stage.kind === "lives" && classState.guesses[stage.team] != null) {
    classState.guesses[stage.team] = null;
    restart(0);
    saveClass();
    return;
  }
  if (stage.kind === "lives" && classState.worked?.[stage.team] != null) {
    classState.worked[stage.team] = null;
    restart(0);
    saveClass();
    return;
  }
  classState = go(classState, -1);
  if (stageAt(classState).kind === "place" && (classState.round || 1) === 1) classState.beat = classState.teams - 1;
  if (stageAt(classState).kind === "setup") classState = resetProgress(classState);
  guessEl.classList.remove("open");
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
    if (kind === "problem" && classState.beat === 0) { ev.preventDefault(); toggleTimer(); }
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

function drawChart(t) {
  const a = sstep(0.1, 0.7, t);
  const mark = drawMascot(72, 108, 48);
  text("Practice", 84 + mark, 100, { font: "400 48px Didot, Georgia, serif", c: INK, alpha: a });
  const n = classState.teams;
  const labelX = 56;
  const left = 220;
  const right = 1528;
  const colW = (right - left) / n;
  const col = (i) => left + colW * (i + 0.5);
  const scores = blairScores(classState.answers);
  const rows = classState.answers.map((raw, i) => {
    const spot = classState.spots[i];
    const run = spot ? rowFor(i) : null;
    const read = run?.readout || (spot ? remember(spot) : null);
    const answer = numericAnswer(raw);
    const practice = scores[i] || 0;
    const point = run && classState.guesses[i] != null ? run.points : null;
    return [
      teamLabel(classState, i),
      read ? pct(read.survival) : "—",
      read ? pct(read.savingsRate) : "—",
      read ? pct(read.spendRate ?? 1 - read.savingsRate) : "—",
      read ? dollars(read.income) : "—",
      run ? String(run.run.reached) : "—",
      answer.insurance == null ? "—" : dollars(answer.insurance),
      answer.savingsFuture == null ? "—" : dollars(answer.savingsFuture),
      answer.savingsPresent == null ? "—" : dollars(answer.savingsPresent),
      answer.annuity || "—",
      classState.guesses[i] == null ? "—" : String(classState.guesses[i]),
      point == null ? "—" : String(point),
      String(practice + (point || 0)),
    ];
  });
  const labels = ["", "To 68", "Savings", "Spending", "Income", "Cleared", "Insurance", "Accumulated", "Today", "Annuity", "Guess", "Point", "Total"];
  const top = 168;
  const pitch = (748 - top) / (labels.length - 1);
  labels.forEach((label, r) => {
    const y = top + r * pitch;
    text(label, labelX, y, {
      font: '400 22px "Avenir Next", "Helvetica Neue", sans-serif',
      c: r === labels.length - 1 ? GOLD : INK, alpha: a, track: "0.04em",
    });
  });
  for (let i = 0; i < n; i += 1) {
    const x = col(i);
    const show = sstep(0.2 + i * 0.04, 0.7 + i * 0.04, t);
    rows[i].forEach((value, r) => {
      const y = top + r * pitch;
      const head = r === 0;
      fitLabel(value, x, y, Math.max(56, colW - 14), head ? 24 : 22, {
        c: head || r === labels.length - 1 ? GOLD : INK,
        align: "center",
        alpha: show,
      });
    });
  }
}

function battleSlots(n) {
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 5;
  const rows = Math.ceil(n / cols);
  const s = n <= 2 ? 96 : n <= 4 ? 84 : n <= 6 ? 72 : 58;
  const left = 800;
  const right = 1340;
  const pitchX = cols === 1 ? 0 : Math.min(230, (right - left) / (cols - 1));
  const pitchY = Math.round(s * 1.5 + 70);
  const span = (cols - 1) * pitchX;
  const originX = left + ((right - left) - span) / 2;
  const originY = 390 - ((rows - 1) * pitchY) / 2;
  return { cols, s, pitchX, pitchY, originX, originY };
}

function drawBattle(t) {
  const n = classState.teams;
  const lay = battleSlots(n);
  const cycle = (t % 8 + 8) % 8;
  const reaching = cycle > 2.4 && cycle < 5.8;
  const snatched = cycle > 4.4 && cycle < 5.8;
  const spots = [];
  for (let i = 0; i < n; i += 1) {
    const col = i % lay.cols;
    const row = Math.floor(i / lay.cols);
    spots.push({
      x: lay.originX + col * lay.pitchX,
      y: lay.originY + row * lay.pitchY,
      row,
    });
  }
  const role = Array.from({ length: n }, () => null);
  let focus = null;
  let locked = null;
  for (let i = 0; i + 1 < n; i += 2) {
    if (spots[i].row !== spots[i + 1].row) continue;
    const purse = Math.floor(i / 2) % 2 === 1;
    role[i] = { kind: "attack", purse, victim: i + 1 };
    role[i + 1] = { kind: "hold", purse };
  }
  for (let i = 0; i < n; i += 1) {
    const spot = spots[i];
    const part = role[i];
    let umbrella = true;
    let money = true;
    let pointAt = null;
    let dir = 1;
    if (part?.kind === "attack") {
      const victim = spots[part.victim];
      if (reaching) pointAt = [victim.x - 28, victim.y - lay.s * 0.62];
      if (part.purse) money = snatched;
      else umbrella = snatched;
    } else if (part?.kind === "hold") {
      dir = -1;
      if (snatched && part.purse) money = false;
      if (snatched && !part.purse) umbrella = false;
    }
    const named = typingGroup === i;
    fig({
      x: spot.x,
      y: spot.y,
      s: lay.s,
      dir,
      u: t * 0.35 + i * 0.2,
      st: pointAt ? 0.42 : 0.12,
      seed: 3 + i,
      band: named ? GOLD : INK,
      fill: FILL,
      alpha: typingGroup >= 0 && !named ? 0.28 : 1,
      umbrella,
      money,
      pointAt: named ? null : pointAt,
      lean: pointAt && !named ? 0.14 : 0,
    });
    const chest = [spot.x, spot.y - lay.s * 0.42];
    if (named) locked = chest;
    else if (part?.kind === "attack" && reaching) focus = chest;
    else if (!focus) focus = chest;
    const label = teamLabel(classState, i);
    fitLabel(label === `Team ${i + 1}` ? `Group ${i + 1}` : label, spot.x, spot.y + 40, Math.max(96, lay.pitchX - 24), 26, {
      c: GOLD, align: "center", alpha: sstep(0.2 + i * 0.04, 0.8 + i * 0.04, t),
    });
  }
  return locked || focus;
}

function drawSetup(t) {
  return drawBattle(t);
}

function scorePair(i) {
  const total = currentTotals()[i] || 0;
  return { current: total - (classState.awards?.[i] || 0), total };
}

function drawClassSummary(t) {
  const a = sstep(0.1, 0.55, t);
  text("After the picks", 72, 84, { font: "400 48px Didot, Georgia, serif", c: INK, alpha: a });
  const headers = ["Income", "Savings", "To 68", "Retirement", "Interest", "Current", "Total"];
  const xs = [430, 640, 820, 1020, 1180, 1340, 1480];
  headers.forEach((label, i) => {
    text(label, xs[i], 150, {
      font: '400 16px "Avenir Next", "Helvetica Neue", sans-serif',
      c: DIM, align: "right", alpha: a, track: "0.06em",
    });
  });
  const n = classState.teams;
  for (let i = 0; i < n; i += 1) {
    const y = 210 + i * (n > 6 ? 56 : 70);
    const row = rowFor(i);
    const scores = scorePair(i);
    fitLabel(teamLabel(classState, i), 64, y, 260, 32, { c: GOLD, alpha: a });
    if (!row) continue;
    const sheet = teamSheet(row.run);
    const values = [
      sheetDollars(sheet.income),
      sheetDollars(sheet.savings),
      `${Math.round(sheet.survive * 100)}%`,
      `${Math.round(sheet.years)} years`,
      `${(sheet.rate * 100).toFixed(1)}%`,
      String(scores.current),
      String(scores.total),
    ];
    values.forEach((value, k) => {
      text(value, xs[k], y, { font: "400 24px Didot, Georgia, serif", c: INK, align: "right", alpha: a });
    });
  }
  if (!detailOpen) return;
  const focus = rowFor(0);
  if (!focus) return;
  const others = [];
  for (let i = 1; i < n; i += 1) {
    const other = rowFor(i);
    if (other) others.push({ name: teamLabel(classState, i), curve: averageCurve(other.run.lives) });
  }
  drawEnding(t, focus, "averages", { detail: true, others });
}

function paintAlt(stage) {
  const btn = document.getElementById("alt-solution");
  if (!btn) return;
  const show = stage.kind === "problem" && stage.deal === "savings" && (classState.beat | 0) === 1;
  btn.hidden = !show;
  if (!show) altOpen = false;
}

function paintHints(stage) {
  const btn = document.getElementById("need-hints");
  if (!btn) return;
  const show = stage.kind === "calc";
  btn.hidden = !show;
  if (!show) hintsOpen = false;
}

function paintDetail(stage) {
  const btn = document.getElementById("more-detail");
  if (!btn) return;
  const show = stage.kind === "podium" || stage.kind === "round";
  btn.hidden = !show;
  btn.textContent = detailOpen ? "hide detail" : "click for more detail";
  if (!show) detailOpen = false;
}

function classFrame(now) {
  const step = Math.min(0.05, Math.max(0, (now - clockAt) / 1000));
  clockAt = now;
  if (forcedT == null) clock += step;
  const t = forcedT == null ? clock : forcedT;
  if (chapter === 4) {
    if (revealAt == null) revealAt = forcedT != null ? 0 : clock;
  } else revealAt = null;
  teams = classState.teams;
  mode = classState.mode;
  lives = classState.lives;
  scripted = false;
  const stage = stageAt(classState);
  setClock(t, 1 / 60);
  sizeCanvas();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  wash();
  let chest = null;
  const paper = ["title", "problem", "scoreboard", "chart", "card", "round", "summary", "goal", "calc"].includes(stage.kind);
  const running = stage.kind === "lives" || stage.kind === "podium";
  document.body.classList.toggle("blair", paper);
  document.body.classList.toggle("lives", running);
  active = stage.team ?? -1;
  const names = Array.from({ length: classState.teams }, (_, i) => teamLabel(classState, i));
  const answers = classState.answers.map(numericAnswer);
  if (stage.kind === "setup") chest = drawSetup(t);
  else if (stage.kind === "chart") drawChart(t);
  else if (stage.kind === "title") {
    drawBlair(t, "title", { v2: true });
    const walker = titleWalker(t);
    chest = [walker.x, walker.y - walker.s * 0.42];
  }
    else if (stage.kind === "problem") {
    const shown = classState.beat === 0 ? Math.min(t, 8) : t;
    drawBlair(shown, stage.deal, {
      teams: answers, live: true, names, v2: true, breakdown: classState.beat | 0, alt: altOpen,
    });
  } else if (stage.kind === "scoreboard") {
    drawBlair(t, "scoreboard", { live: true, names, totals: currentTotals(), v2: true });
  } else if (stage.kind === "summary") {
    drawClassSummary(t);
  } else if (stage.kind === "goal") {
    drawGoal(t);
  } else if (stage.kind === "calc") {
    drawCalc(t);
  } else if (stage.kind === "place") {
    const who = Math.min(teams - 1, classState.beat | 0);
    active = who;
    for (let i = 0; i < teams; i += 1) {
      if (classState.spots[i]) homeSpots[i] = classState.spots[i];
    }
    carried = blairScores(classState.answers);
    showBlair = indexOfKind(classState.teams, "scoreboard", classState.order) < stage.index;
    drawTriangle(t);
    fitLabel(`${names[who]}, click in the triangle.`, 980, 150, 580, 36, { c: INK });
  } else if (stage.kind === "card") {
    chest = drawCard(t, stage.id);
  } else if (stage.kind === "round") {
    if (detailOpen) drawKeptDetail(t);
    else chest = drawRound(t, names);
  } else if (stage.kind === "lives") {
    const row = rowFor(stage.team);
    if (!row) text(`Place ${names[stage.team]} first`, 120, 180, { font: "400 48px Didot, Georgia, serif", c: GOLD });
    else if (chapter === 0) drawMetricPrompt(t, row);
    else {
      const scores = comparisonScore(classState, reachedNow(), stage.team, metricsNow());
      const scene = chapter === 1 ? "flash" : chapter === 2 ? "answer" : chapter === 3 ? "hold" : "reveal";
      const revealAge = scene === "reveal"
        ? (forcedT != null ? t : Math.max(0, t - (revealAt ?? t)))
        : 0;
      drawEnding(t, row, "hundred", { scene, scores, revealAge });
    }
  } else if (detailOpen) {
    drawKeptDetail(t);
  } else {
    const totals = currentTotals();
    const reached = reachedNow();
    const focus = drawPodium(t, Array.from({ length: classState.teams }, (_, i) => {
      const row = rowFor(i);
      const base = row || { team: i + 1, name: names[i] };
      const guess = classState.guesses[i];
      const actual = reached[i];
      const closeness = guess == null || actual == null ? Infinity : Math.abs(guess - actual);
      return { ...base, name: names[i], total: totals[i] || 0, closeness };
    }));
    if (focus) chest = [focus.x, focus.y];
  }
  aimWalker(chest, sstep(0.2, 0.8, t));
  ambient();
  grain();
  if (stage.kind === "lives" && forcedT == null && classState.worked?.[stage.team] != null) {
    if (chapter === 1 && clock >= 3.2) {
      chapter = 2;
      saveClass();
    } else if (chapter === 2 && clock >= 7.6) {
      chapter = 3;
      saveClass();
    }
  }
  holdProblemClock(stage);
  paintSetup(stage);
  paintEntry(stage);
  paintGuess(stage);
  paintTimer(stage);
  paintDetail(stage);
  paintHints(stage);
  paintAlt(stage);
  paintNav();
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
  const list = () => stages(classState.teams, classState.order, classState.round || 1);
  if (params.get("view") === "lives") {
    const team = Math.min(classState.teams - 1, Math.max(0, (+params.get("team") || 1) - 1));
    classState.stage = params.get("beat") === "board"
      ? list().length - 1
      : indexOfLives(classState.teams, team, classState.order);
    const phaseName = params.get("phase");
    const phaseIndex = LIFE_PHASES.indexOf(phaseName);
    if (phaseIndex >= 0) {
      chapter = phaseIndex + 1;
      if (classState.guesses[team] == null) classState.guesses[team] = 0;
    }
  } else if (params.get("view") === "grid" || params.get("view") === "chart") {
    classState.stage = indexOfKind(classState.teams, "chart", classState.order);
  } else if (params.get("stage") != null) {
    classState.stage = Math.max(0, Math.min(list().length - 1, +params.get("stage") || 0));
  }
  if (params.get("beat") != null && params.get("view") !== "lives") classState.beat = +params.get("beat") || 0;
  if (params.get("chapter") != null) chapter = Math.max(0, +params.get("chapter") || 0);
  else if (stageAt(classState).kind === "lives") chapter = classState.chapters?.[stageAt(classState).team] || 0;
  const cornerList = params.get("corners") || params.get("corner");
  if (cornerList) {
    const names = cornerList.split(",");
    classState.spots = classState.spots.map((s, i) => s || cornerPoint(names[i] || names[names.length - 1]));
  }
  if (params.get("worked") != null && Number.isFinite(+params.get("worked"))) {
    const n = +params.get("worked");
    classState.worked = classState.worked.map(() => n);
  }
  if (params.get("count") != null && Number.isFinite(+params.get("count"))) {
    const n = Math.round(+params.get("count"));
    classState.guesses = classState.guesses.map(() => n);
  }
  if (params.get("detail") === "1") detailOpen = true;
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
  if (params.has("clock")) {
    forcedT = still != null ? (+still || 0) : 0;
    window.__setT = (sec) => { forcedT = +sec || 0; };
  }
  window.addEventListener("keydown", onClassKey);
  window.addEventListener("pointerdown", wakeAudio);
  document.getElementById("group-count").addEventListener("input", () => {
    const n = Number(document.getElementById("group-count").value);
    if (!(n >= 1 && n <= 10)) return;
    classState = resize(classState, Math.round(n));
    markTeams();
    saveClass();
  });
  document.getElementById("order-triangle").addEventListener("click", () => setOrder("triangle"));
  document.getElementById("order-blair").addEventListener("click", () => setOrder("blair"));
  document.getElementById("nav-start").addEventListener("click", () => {
    const before = stageAt(classState).kind;
    classState = pressStart(classState, Date.now());
    if (before === "podium") {
      runCache.clear();
      chapter = 0;
      entryEl.dataset.sig = "";
      problemClock = -1;
      restart(0);
    }
    lastLeft = timerLeft(classState.timer, Date.now());
    saveClass();
  });
  document.getElementById("nav-back").addEventListener("click", () => classBack());
  document.getElementById("nav-forward").addEventListener("click", () => classForward());
  document.getElementById("nav-end").addEventListener("click", () => jumpTo(999));
  document.getElementById("nav-again").addEventListener("click", () => {
    const reached = classState.guesses.map((guess, i) => (
      guess == null ? null : rowFor(i)?.run.reached ?? null
    ));
    classState = anotherRound(classState, reached, metricsNow());
    runCache.clear();
    chapter = 0;
    entryEl.dataset.sig = "";
    restart(0);
    saveClass();
  });
  document.getElementById("nav-finish").addEventListener("click", () => {
    const podium = stageList().findIndex((stage) => stage.kind === "podium");
    jumpTo(podium < 0 ? 999 : podium);
  });
  mascotImage();
  setupEl.addEventListener("focusin", (ev) => {
    const el = ev.target;
    typingGroup = el?.dataset?.name == null ? -1 : +el.dataset.name;
  });
  setupEl.addEventListener("focusout", () => {
    typingGroup = -1;
  });
  document.getElementById("game-name").addEventListener("input", (ev) => {
    classState.name = cleanGameName(ev.target.value);
    saveClass();
    const list = document.getElementById("resume-list");
    if (list) list.dataset.sig = "";
  });
  setupEl.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-resume]");
    if (!btn) return;
    const next = resumeGame(localStorage, btn.dataset.resume);
    if (!next) return;
    classState = next;
    const stage = stageAt(classState);
    chapter = stage.kind === "lives" ? (classState.chapters?.[stage.team] || 0) : 0;
    teams = classState.teams;
    markTeams();
    restart(0);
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
  entryEl.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" || ev.target.dataset?.key == null) return;
    ev.preventDefault();
    const inputs = [...entryEl.querySelectorAll("input")];
    const index = inputs.indexOf(ev.target);
    const next = inputs[index + 1];
    if (next) next.focus();
    else {
      ev.target.blur();
      classForward();
    }
  });
  entryEl.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button.deal");
    if (!btn) return;
    classState.answers[+btn.dataset.team][btn.dataset.deal] = btn.dataset.value;
    btn.parentElement.querySelectorAll("button.deal").forEach((other) => {
      other.classList.toggle("on", other === btn);
    });
    saveClass();
  });
  guessInput.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    const stage = stageAt(classState);
    if (stage.kind !== "lives") return;
    const n = Number(String(guessInput.value).replace(/[$,\s×x]/g, ""));
    if (!Number.isFinite(n)) return;
    const phase = entryOpen(classState, stage.team, chapter);
    if (phase === "amount") {
      classState = writeEntry(classState, stage.team, "amount", Math.max(0, Math.round(n * 10) / 10));
      chapter = 1;
      guessInput.value = "";
      guessEl.dataset.armed = "";
    } else if (phase === "count") {
      classState = writeEntry(classState, stage.team, "count", Math.max(0, Math.min(100, Math.round(n))));
      chapter = 4;
      guessInput.value = "";
      guessInput.blur();
      guessEl.classList.remove("open");
    } else return;
    restart(0);
    saveClass();
  });
  timerToggle.addEventListener("click", toggleTimer);
  timerReset.addEventListener("click", () => setTimerMinutes(timerMinutes.value || classState.timer.minutes));
  timerMinutes.addEventListener("input", () => setTimerMinutes(timerMinutes.value));
  timerMinutes.addEventListener("change", () => setTimerMinutes(timerMinutes.value));
  timerMinutes.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    setTimerMinutes(timerMinutes.value);
    timerMinutes.blur();
  });
  timerEl.addEventListener("click", (ev) => {
    if (ev.target.closest("input, label")) return;
    toggleTimer();
  });
  document.getElementById("alt-solution").addEventListener("click", () => {
    altOpen = !altOpen;
  });
  guessEl.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-group]");
    if (!btn) return;
    focusGroup(+btn.dataset.group);
  });
  document.getElementById("nav-save").addEventListener("click", () => {
    const file = gameFile(classState);
    const blob = new Blob([file], { type: "application/json" });
    const link = document.createElement("a");
    const slug = (cleanGameName(classState.name) || "lifespan-game").replace(/[^\p{L}\p{N}]+/gu, "-");
    link.href = URL.createObjectURL(blob);
    link.download = `${slug}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  document.getElementById("nav-load").addEventListener("click", () => {
    document.getElementById("load-file-input").click();
  });
  document.getElementById("load-file-input").addEventListener("change", async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    const next = readGameFile(await file.text());
    if (!next) return;
    classState = rememberGame(localStorage, next);
    const stage = stageAt(classState);
    chapter = stage.kind === "lives" ? (classState.chapters?.[stage.team] || 0) : 0;
    teams = classState.teams;
    markTeams();
    restart(0);
  });
  document.getElementById("need-hints").addEventListener("click", () => {
    hintsOpen = !hintsOpen;
  });
  document.getElementById("more-detail").addEventListener("click", () => {
    detailOpen = !detailOpen;
  });
  cv.addEventListener("pointerdown", (ev) => {
    const stage = stageAt(classState);
    if (stage.kind !== "place") return;
    const who = classState.beat | 0;
    const p = stagePoint(ev);
    const spot = barycentricWeights(p[0], p[1]);
    if (!spot) return;
    classState.spots[who] = spot;
    homeSpots[who] = classState.spots[who];
    rowFor(who);
    if (who < classState.teams - 1) classState.beat = who + 1;
    else {
      classState = go(classState, 1);
      restart(0);
    }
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
