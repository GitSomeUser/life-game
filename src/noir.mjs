// Deck line engine and figure rig.
// Verbatim from "2026-12-09 Blair animated.html" lines 110-315,
// plus MONEYC from line 397. The clock is exported so the room can drive it.
export const W = 1600, H = 900;
export const INK = "#f3efe6", DIM = "#a8a49a", FAINT = "#5d5a54", GOLD = "#d4ab52", BG = "#08080a", FILL = "#060607";
export const MONEYC = "#c97a6a";
export const D2R = Math.PI / 180;
export let ctx = null;
export function useContext(c) { ctx = c; }
export function setClock(tt, dt) { TT = tt; DT = dt; BF = Math.floor(TT * 11); }

/* ---------- math ---------- */
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eout = t => { t = clamp(t); return 1 - Math.pow(1 - t, 3); };
const backOut = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
function rot(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c]; }
function hash(a, b, c) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296;
}
export let BF = 0, TT = 0, DT = 0;
const jit = (i, seed, a) => (hash(i, seed, BF) - .5) * 2 * a;
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- drawing primitives (hand-drawn boil) ---------- */
function plen(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; }
function at(pts, d, L) {
  L = L || plen(pts); d = clamp(d, 0, L[L.length - 1]); let i = 1;
  while (i < L.length - 1 && L[i] < d) i++;
  const k = (d - L[i - 1]) / ((L[i] - L[i - 1]) || 1), a = pts[i - 1], b = pts[i];
  return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), ang: Math.atan2(b[1] - a[1], b[0] - a[0]), i, a, b };
}
function cut(pts, f) {
  if (f >= 1) return pts; if (f <= 0) return [pts[0]];
  const L = plen(pts), tgt = L[L.length - 1] * f, out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (L[i] >= tgt) { const k = (tgt - L[i - 1]) / ((L[i] - L[i - 1]) || 1); out.push([lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]); break; }
    out.push(pts[i]);
  }
  return out;
}
function stroke(pts, o = {}) {
  const a = o.a ?? 1.1, seed = o.seed ?? 1, f = o.f ?? 1, q = o.q ?? 0;
  const p = f < 1 ? cut(pts, f) : pts; if (p.length < 2) return;
  ctx.save(); ctx.globalAlpha *= (o.alpha ?? 1);
  ctx.strokeStyle = o.c || INK; ctx.lineWidth = o.w || 2; ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (o.dash) ctx.setLineDash(o.dash);
  const z = p.map((pt, i) => [pt[0] + jit(i >> q, seed, a), pt[1] + jit(i >> q, seed + 7, a)]);
  ctx.beginPath(); ctx.moveTo(z[0][0], z[0][1]);
  if (o.smooth && z.length > 2) {
    for (let i = 1; i < z.length - 1; i++) ctx.quadraticCurveTo(z[i][0], z[i][1], (z[i][0] + z[i + 1][0]) / 2, (z[i][1] + z[i + 1][1]) / 2);
    ctx.lineTo(z[z.length - 1][0], z[z.length - 1][1]);
  } else for (let i = 1; i < z.length; i++) ctx.lineTo(z[i][0], z[i][1]);
  if (o.close) ctx.closePath();
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (!o.noStroke) ctx.stroke();
  ctx.restore();
}
function circ(x, y, r, o = {}) {
  const n = o.n || Math.max(24, Math.round(r / 3)), f = o.f ?? 1, pts = [];
  const a0 = o.a0 ?? -Math.PI / 2;
  for (let i = 0; i <= n * f; i++) { const t = a0 + i / n * Math.PI * 2; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); }
  stroke(pts, Object.assign({ smooth: true, close: f >= 1 }, o));
}
function text(s, x, y, o = {}) {
  ctx.save(); ctx.globalAlpha *= (o.alpha ?? 1); ctx.fillStyle = o.c || INK;
  ctx.font = o.font || '400 22px "Avenir Next"'; ctx.textAlign = o.align || "left"; ctx.textBaseline = o.base || "alphabetic";
  if (o.track) ctx.letterSpacing = o.track;
  if (o.sc && o.sc !== 1) { ctx.translate(x, y); ctx.scale(o.sc, o.sc); ctx.fillText(s, 0, 0); } else ctx.fillText(s, x, y);
  ctx.restore();
}
function wrapText(s, x, y, maxW, lh, o) {
  ctx.save(); ctx.font = o.font; const words = s.split(" "); let line = ""; const lines = [];
  for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  lines.push(line); ctx.restore();
  lines.forEach((l, i) => text(l, x, y + i * lh, o)); return lines.length;
}
function pl(pts) {
  return x => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const k = (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return lerp(pts[i - 1][1], pts[i][1], k); }
    return pts[pts.length - 1][1];
  };
}
function smoothPts(pts, n = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
                .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); }
  }
  out.push(pts[pts.length - 1]); return out;
}
function hatch(poly, x0, x1, gap, slope, alpha, seed) {
  ctx.save(); ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.clip();
  for (let x = x0, i = 0; x < x1; x += gap, i++) stroke([[x, H + 20], [x + slope, -20]], { w: 1, c: INK, alpha, a: .8, seed: seed + i });
  ctx.restore();
}
function qmark(x, y, size, alpha, c) {
  ctx.save(); ctx.translate(x + jit(1, 91, 1.2), y + jit(2, 91, 1.2)); ctx.rotate(jit(3, 91, .06));
  text("?", 0, 0, { font: `400 ${size}px Didot, Georgia, serif`, c: c || GOLD, align: "center", alpha }); ctx.restore();
}

/* ---------- the figure rig ---------- */
const SK = { thigh: .245, shin: .245, ua: .175, fa: .165 };
function ik(ax, ay, tx, ty, l1, l2, bend) {
  let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy); const mx = l1 + l2 - 1e-4;
  if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; } if (d < 1e-4) d = 1e-4;
  const a = Math.atan2(dy, dx), c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), b = Math.acos(c) * bend;
  return [[ax + l1 * Math.cos(a + b), ay + l1 * Math.sin(a + b)], [ax + dx, ay + dy]];
}
function walkFoot(u, stride, lift) {
  u -= Math.floor(u); if (u < .5) return [stride * (.5 - 2 * u), 0];
  const k = (u - .5) * 2, e = k * k * (3 - 2 * k); return [stride * (-.5 + e), Math.sin(Math.PI * k) * lift];
}
function carryUmbrella(hand, s) {
  const sc = s / 120;
  const x = hand[0];
  const y = hand[1] - 6 * sc;
  const rim = [];
  for (let i = 0; i <= 14; i += 1) {
    const th = Math.PI + (i / 14) * Math.PI;
    rim.push([x + Math.cos(th) * 34 * sc, y - 30 * sc + Math.sin(th) * 15 * sc]);
  }
  stroke(rim, { w: Math.max(1.3, 1.5 * sc), c: INK, seed: 11, a: 0.7, fill: FILL, close: true, smooth: true });
  stroke([[x, y - 28 * sc], [x, y + 4 * sc]], { w: Math.max(1.2, 1.4 * sc), c: INK, seed: 12, a: 0.35 });
}
function carryBill(hand, s, seed) {
  const sc = s / 120;
  const x = hand[0];
  const y = hand[1];
  const w = 13 * sc;
  const h = 6 * sc;
  stroke(
    [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h], [x - w, y - h]],
    { w: Math.max(1.1, 1.2 * sc), c: GOLD, seed, a: 0.35, fill: "rgba(212,171,82,.12)" },
  );
  text("$", x, y + 4 * sc, {
    font: `400 ${Math.max(10, Math.round(13 * sc))}px Didot, Georgia, serif`,
    c: GOLD, align: "center",
  });
}
function fig(f) {
  const s = f.s, dir = f.dir || 1, st = f.st ?? 1, u = f.u || 0, sd = f.seed || 1;
  const stride = f.stride ?? .30, lift = f.lift ?? .07;
  ctx.save(); ctx.globalAlpha *= (f.alpha ?? 1);
  let ox = f.x, oy = f.y;
  if (f.rot) { ctx.translate(ox, oy); ctx.rotate(f.rot); ox = 0; oy = 0; }
  const P = p => [ox + dir * p[0] * s, oy - p[1] * s];
  let feet;
  if (f.feet) feet = f.feet.map(p => p.slice());
  else { const a = walkFoot(u, stride, lift), b = walkFoot(u + .5, stride, lift);
    feet = [[lerp(a[0], .05, st), lerp(a[1], 0, st)], [lerp(b[0], -.05, st), lerp(b[1], 0, st)]]; }
  if (f.ground && !f.rot) for (const ft of feet) { const wx = f.x + dir * ft[0] * s; ft[1] += (f.y - f.ground(wx)) / s; }
  let hip;
  if (f.hip) hip = f.hip.slice();
  else { const hw = .455 + .0075 * (1 - Math.cos(4 * Math.PI * u)); hip = [0, lerp(hw, .468, st)];
    hip[1] += Math.min(0, feet[0][1], feet[1][1]) * .85; hip[1] -= f.squat || 0; }
  const lean = f.lean ?? (1 - st) * .07;
  const br = .004 * Math.sin(TT * 2.1 + sd);
  const sh = add(hip, rot([0, .315 + br], lean)), neck = add(hip, rot([0, .35 + br], lean));
  const hang = lean + (f.tilt || 0), head = add(neck, rot([0, .058], hang));
  const sk = { hip, sh, neck, head, lean, hang };
  const legs = feet.map(ft => ik(hip[0], hip[1], ft[0], ft[1], SK.thigh, SK.shin, 1));
  const sw = (1 - st) * (f.swing ?? .42), ph = Math.cos(2 * Math.PI * u);
  const thF = -sw * ph + .06, thB = sw * ph + .03;
  let hF = add(sh, mul([Math.sin(thF), -Math.cos(thF)], .31)), hB = add(sh, mul([Math.sin(thB), -Math.cos(thB)], .31));
  if (f.pointAt) { const t = [(f.pointAt[0] - f.x) * dir / s, (f.y - f.pointAt[1]) / s], d = sub(t, sh), n = Math.hypot(d[0], d[1]) || 1;
    hF = add(sh, mul(d, .33 / n)); }
  if (f.armF) hF = f.armF(sk); if (f.armB) hB = f.armB(sk);
  if (f.umbrella) hB = add(sh, [-0.2, -0.02]);
  if (f.money && !f.pointAt) hF = add(sh, [0.24, -0.08]);
  const aF = ik(sh[0], sh[1], hF[0], hF[1], SK.ua, SK.fa, -1), aB = ik(sh[0] - .01, sh[1], hB[0], hB[1], SK.ua, SK.fa, -1);
  const lw = Math.max(2.2, s * .03), C = f.c || INK;
  const rim = f.rim || (C === INK ? GOLD : C);
  const coatFill = !f.fill || f.fill === FILL ? "#3a332c" : f.fill;
  const cloth = "#3c362f";
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const ln = (pts, c, w, k) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
    pts.forEach((p, i) => { const q = P(p), x = q[0] + jit(i * 3 + k, sd * 13, .45), y = q[1] + jit(i * 3 + k + 1, sd * 13, .45); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); };
  ln([sh, aB[0], aB[1]], coatFill, Math.max(4, lw * 2.6), 1);
  ln([sh, aB[0], aB[1]], rim, Math.max(1.4, lw * .55), 11);
  if (f.bike) bike(P, f.bike, lw, C, sd);
  ln([hip, legs[1][0], legs[1][1], add(legs[1][1], [.055, 0])], cloth, Math.max(2.6, s * .04), 2);
  ln([hip, legs[0][0], legs[0][1], add(legs[0][1], [.06, 0])], cloth, Math.max(2.8, s * .045), 3);
  const kn = mul(add(legs[0][0], legs[1][0]), .5), hemC = add(hip, mul(sub(kn, hip), .9));
  const cs = f.sway ?? (-(1 - st) * .03 + .01 * Math.sin(TT * 1.6 + sd));
  const coat = [
    add(sh, rot([-.16, .02], lean)), add(sh, rot([.15, .02], lean)),
    add(hip, [.11, .03]), add(hemC, [.17 + cs * .35, 0]),
    add(hemC, [-.18 + cs, -.012]), add(hip, [-.12, .03]),
  ];
  ctx.beginPath(); coat.forEach((p, i) => { const q = P(p), x = q[0] + jit(i, sd * 7, .6), y = q[1] + jit(i + 9, sd * 7, .6); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.closePath(); ctx.fillStyle = coatFill; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = Math.max(2.2, lw); ctx.stroke();
  ln([add(sh, rot([-.145, -.004], lean)), add(sh, rot([.135, -.004], lean))], rim, Math.max(1.6, lw * .75), 14);
  ln([neck, add(hip, [.03, .04])], rim, lw * .45, 4);
  if (f.cane) { const hq = aF[1]; ln([hq, [hq[0] + .03, Math.min(feet[0][1], feet[1][1])]], rim, lw * .8, 5); }
  ln([sh, aF[0], aF[1]], coatFill, Math.max(4, lw * 2.6), 6);
  ln([sh, aF[0], aF[1]], rim, Math.max(1.4, lw * .55), 16);
  const hq = P(head), hr = .062 * s;
  ctx.beginPath(); ctx.arc(hq[0] + jit(1, sd, .4), hq[1] + jit(2, sd, .4), hr, 0, 7); ctx.fillStyle = coatFill; ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = lw; ctx.stroke();
  const look = f.look ?? 1;
  ln([add(head, rot([.052 * look, -.004], hang)), add(head, rot([.078 * look, -.02], hang))], rim, lw * .8, 7);
  if (f.laugh) { const m = P(add(head, rot([.03 * look, -.03], hang))); ctx.beginPath(); ctx.ellipse(m[0], m[1], s * .012, s * .016 * (.6 + .4 * Math.abs(Math.sin(TT * 18))), 0, 0, 7); ctx.fillStyle = rim; ctx.fill(); }
  const hb = add(head, [0, f.hatLift || 0]), ha = hang + (f.hatTilt || 0);
  const crown = [rot([-.07, .028], ha), rot([-.062, .12], ha), rot([.064, .12], ha), rot([.072, .028], ha)].map(v => add(hb, v));
  ctx.beginPath(); crown.forEach((p, i) => { const q = P(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath();
  ctx.fillStyle = coatFill; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = lw; ctx.stroke();
  ln([add(hb, rot([-.055, .05], ha)), add(hb, rot([.058, .05], ha))], f.band || rim, lw * (f.band ? 1.5 : .7), 8);
  ln([add(hb, rot([-.15, .026], ha)), add(hb, rot([.16, .026], ha))], rim, Math.max(2.4, lw * 1.35), 9);
  if (f.umbrella) carryUmbrella(P(aB[1]), s);
  if (f.money) carryBill(P(aF[1]), s, sd);
  ctx.restore();
}
function bike(P, b, lw, C, sd) {
  const r = .14, rw = [-.25, r], fw = [.27, r], cr = [0, .16];
  for (const w of [rw, fw]) {
    const q = P(w); ctx.beginPath(); ctx.arc(q[0] + jit(1, sd + w[0] * 10, .4), q[1], r * b.s, 0, 7); ctx.strokeStyle = C; ctx.lineWidth = lw; ctx.stroke();
    for (let k = 0; k < 6; k++) { const a = b.wheel + k * Math.PI / 3, e = add(w, [Math.cos(a) * r, Math.sin(a) * r]);
      const p0 = P(w), p1 = P(e); ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineWidth = lw * .35; ctx.stroke(); }
  }
  const seat = [-.07, .45], bar = [.2, .56], frame = [rw, cr, seat, rw, null, cr, [.17, .44], fw, null, [.17, .44], bar, null, seat, [-.13, .455]];
  ctx.lineWidth = lw * .9; ctx.beginPath(); let pen = false;
  for (const p of frame) { if (!p) { pen = false; continue; } const q = P(p); pen ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); pen = true; }
  ctx.stroke();
}
function walkX(t, t0, x0, x1, speed, s, stride = .3) {
  const D = Math.abs(x1 - x0), d = clamp((t - t0) * speed, 0, D), dur = D / speed;
  const st = t < t0 ? 1 : (t > t0 + dur ? clamp((t - t0 - dur) / .35) : clamp(1 - (t - t0) / .25));
  return { x: x0 + Math.sign(x1 - x0) * d, u: d / (2 * stride * s), st: D < 1 ? 1 : st, dir: Math.sign(x1 - x0) || 1, done: t >= t0 + dur, tDone: t0 + dur };
}
function walkPath(pts, t, t0, speed, s, stride = .3) {
  const L = plen(pts), D = L[L.length - 1], d = clamp((t - t0) * speed, 0, D), p = at(pts, d, L), dur = D / speed;
  let hx = 0; for (let i = 1; i < p.i; i++) hx += Math.abs(pts[i][0] - pts[i - 1][0]); hx += Math.abs(p.x - p.a[0]);
  const st = t < t0 ? 1 : (t > t0 + dur ? clamp((t - t0 - dur) / .35) : clamp(1 - (t - t0) / .25));
  const m = (p.b[1] - p.a[1]) / ((p.b[0] - p.a[0]) || 1e-3);
  return { x: p.x, y: p.y, u: hx / (2 * stride * s), st, dir: Math.sign(p.b[0] - p.a[0]) || 1, ground: x => p.y + (x - p.x) * m, done: t >= t0 + dur, tDone: t0 + dur, ang: p.ang };
}
export const pose = {
  scratch: sk => add(sk.head, [.03 + .012 * Math.sin(TT * 15), .06]),
  hands: sk => add(sk.head, rot([.05, -.045], sk.hang)),
  hands2: sk => add(sk.head, rot([.03, -.05], sk.hang)),
  tip: sk => add(sk.head, rot([.055, .085], sk.hang)),
  behind: sk => add(sk.hip, [-.08, .05]),
  phone: sk => add(sk.sh, [.13, .03]),
  cheerF: sk => add(sk.sh, [.1 + .03 * Math.sin(TT * 7), .29]),
  cheerB: sk => add(sk.sh, [-.08, .27 + .03 * Math.cos(TT * 7)]),
  flailF: sk => add(sk.sh, [.13 * Math.sin(TT * 9), .24]),
  flailB: sk => add(sk.sh, [-.13 * Math.cos(TT * 8), .22]),
  weighF: sk => add(sk.sh, [.22, -.06 + .035 * Math.sin(TT * 2.2)]),
  weighB: sk => add(sk.sh, [.19, -.06 - .035 * Math.sin(TT * 2.2)]),
};

export { clamp, lerp, ease, eout, backOut, sstep, hash, plen, at, cut, stroke, circ, text, qmark, fig, walkX, walkPath, add, sub, mul };

const grainC = document.createElement("canvas"); grainC.width = grainC.height = 256;
(() => { const g = grainC.getContext("2d"), id = g.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = Math.random() < .5 ? 40 : 0; } g.putImageData(id, 0, 0); })();
export function drawBag(x, y, sz, o = {}) {
  if (sz < 1) return;
  const a = o.alpha ?? 1, c = o.c || GOLD, sd = o.seed || 1, fill = o.fill ?? "rgba(212,171,82,.16)";
  const j = (k) => jit(k, sd, Math.min(0.8, sz * 0.02));
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = c; ctx.lineWidth = Math.max(1.2, sz * 0.045); ctx.lineJoin = "round"; ctx.lineCap = "round";
  const nL = [x - 0.17 * sz, y - 0.74 * sz], nR = [x + 0.17 * sz, y - 0.74 * sz];
  ctx.beginPath(); ctx.moveTo(nL[0] + j(1), nL[1]);
  ctx.bezierCurveTo(x - 0.64 * sz + j(2), y - 0.5 * sz, x - 0.6 * sz, y + j(3), x, y);
  ctx.bezierCurveTo(x + 0.6 * sz, y + j(4), x + 0.64 * sz + j(5), y - 0.5 * sz, nR[0] + j(6), nR[1]);
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.stroke();
  ctx.beginPath(); ctx.moveTo(nL[0], nL[1]); ctx.lineTo(x - 0.28 * sz + j(7), y - 0.99 * sz); ctx.lineTo(x + j(8), y - 0.87 * sz);
  ctx.lineTo(x + 0.28 * sz + j(9), y - 0.99 * sz); ctx.lineTo(nR[0], nR[1]); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 0.21 * sz, y - 0.75 * sz); ctx.lineTo(x + 0.21 * sz, y - 0.75 * sz); ctx.lineWidth *= 1.5; ctx.stroke();
  if (sz > 12) { ctx.fillStyle = c; ctx.font = `400 ${Math.round(sz * 0.44)}px Didot, Georgia, serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", x, y - 0.32 * sz); }
  ctx.restore();
}

export function bagPile(cx, baseY, n, sz, o = {}) {
  const per = o.per || 4, pyr = o.pyramid, N = Math.ceil(n - 1e-6);
  let row = 0, col = 0, cap = per;
  for (let i = 0; i < N; i++) {
    const a = clamp(n - i);
    const x = cx + (col - (cap - 1) / 2) * sz * 1.02 + (row % 2 && !pyr ? sz * 0.12 : 0);
    const y = baseY - row * sz * 0.86 - (1 - a) * 22;
    if (a > 0.01) drawBag(x, y, sz, { alpha: a * (o.alpha ?? 1), c: o.c, seed: (o.seed || 40) + i, fill: o.fill });
    col++; if (col >= cap) { col = 0; row++; if (pyr) cap = Math.max(1, cap - 1); }
  }
  const rows = Math.ceil(N / per);
  return baseY - Math.max(1, pyr ? row + 1 : rows) * sz * 0.86 - sz * 0.2;
}

const MOTES = Array.from({ length: 46 }, (_, i) => [hash(i, 9, 1), hash(i, 9, 2), hash(i, 9, 3)]);
const LIGHT = { x: 160, y: 40 };
export function ambient() {
  const pools = [
    [160 + Math.sin(TT * 0.07) * 180, 36 + Math.cos(TT * 0.05) * 24],
    [W - 80 + Math.sin(TT * 0.06 + 1.7) * 90, H - 70 + Math.cos(TT * 0.04) * 20],
  ];
  LIGHT.x += (pools[0][0] - LIGHT.x) * Math.min(1, (DT || 0.016) * 1.6);
  LIGHT.y += (pools[0][1] - LIGHT.y) * Math.min(1, (DT || 0.016) * 1.6);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  pools.forEach(([lx, ly], i) => {
    const br = 0.9 + 0.1 * Math.sin(TT * 0.9 + i);
    const g = ctx.createRadialGradient(i ? lx : LIGHT.x, i ? ly : LIGHT.y, 0, i ? lx : LIGHT.x, i ? ly : LIGHT.y, 640);
    g.addColorStop(0, `rgba(222,176,96,${0.28 * br})`);
    g.addColorStop(0.35, "rgba(201,150,74,0.10)");
    g.addColorStop(1, "rgba(201,150,74,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  });
  for (const [a, b, c2] of MOTES) {
    const origin = pools[a > 0.5 ? 1 : 0];
    const ang = a * 6.283 + TT * 0.05 * (c2 - 0.5);
    const r = 30 + b * 460;
    const mx = origin[0] + (origin[0] > 800 ? -1 : 1) * Math.abs(Math.cos(ang)) * r * 0.55;
    const my = origin[1] + (origin[1] > 450 ? -1 : 1) * Math.abs(Math.sin(ang)) * r * 0.28 + 8 * Math.sin(TT * 0.7 + c2 * 9);
    ctx.globalAlpha = (1 - r / 680) * (0.35 + 0.35 * Math.sin(TT * 1.3 + c2 * 20));
    ctx.fillStyle = "#f6d9a0";
    ctx.beginPath();
    ctx.arc(mx, my, 0.8 + c2 * 1.6, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

export function grain() {
  ctx.save(); ctx.globalAlpha = .07; const ox = (BF * 67) % 256, oy = (BF * 131) % 256;
  ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(grainC, "repeat"); ctx.fillRect(0, 0, W + 256, H + 256); ctx.restore();
  const v = ctx.createRadialGradient(800, 450, 380, 800, 450, 1000); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
