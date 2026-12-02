/* Float: the opening scroll story, punk-zine collage.
   A sticky canvas lays photocopied cutouts (img/punk/) on a black page. Each scroll step changes ONE thing:
     1 customers pay the company: a marker arrow draws shop -> tower, notes follow it into a heap
     2 the company holds the money: a day counter ticks, the heap grows, the payment to the factory is held back
     3 the bank pays the factory early, minus a fee: arrow bank -> factory, notes into the factory's heap
     4 the bank disappears: the bank is ripped off the page, the arrow snaps, notes fall, the factory turns red
   Style: drawn on twos (12 frames a second); every cutout jitters on its own frame rate; pieces slam in when their
   step arrives. The money itself always follows one visible arrow at an unhurried pace.
   prefers-reduced-motion: no jitter, no slams, no flying notes; each step shows its finished state. */
(() => {
'use strict';

/* ---------- illustrative numbers (a real company's numbers replace these later) ---------- */
const NUM = { perDay: 1, terms: 90, early: 10, feePct: 1.5 };   /* $m a day, days to pay, day paid early, fee % */

/* ---------- assets ---------- */
const ASSETS = {
  shop: 'img/punk/shop.png', tower: 'img/punk/tower.png', bank: 'img/punk/bank.png', factory: 'img/punk/factory.png',
  shopPlate: 'img/punk/shop-plate.png', towerPlate: 'img/punk/tower-plate.png', bankPlate: 'img/punk/bank-plate.png',
  factoryPlate: 'img/punk/factory-plate.png', residue: 'img/punk/bank-residue.png',
  note20: 'img/punk/note20.png', note50: 'img/punk/note50.png', note100: 'img/punk/note100.png',
};

/* ---------- palettes ----------
   Six slots. c1 = the company (tower) and loudest accent, c2 = the bank, c3 = the sun, the shop and highlights,
   c4-c6 = backdrop scraps and misprints. Money green and trouble red are fixed and never part of a palette.
   PICKER: temporary, until the owner chooses (DECISIONS.md 54). */
const PALETTES = {
  riso:   { name: 'Riso (now)',      c1: '#ff48b0', c2: '#0078bf', c3: '#ffe800', c4: '#ff6a13', c5: '#7b4dff', c6: '#00c2ff' },
  hazard: { name: 'Hazard tape',     c1: '#ff7a00', c2: '#9aa3ab', c3: '#ffd400', c4: '#e6e1d3', c5: '#5b6770', c6: '#ffb000' },
  acid:   { name: 'Acid night',      c1: '#9b5cff', c2: '#00d1ff', c3: '#ffb000', c4: '#ff6b35', c5: '#3d5afe', c6: '#e0c3ff' },
  faded:  { name: 'Faded print',     c1: '#d9a441', c2: '#3d7a8c', c3: '#f2e3b3', c4: '#b56576', c5: '#6d597a', c6: '#8fb8c9' },
  mono:   { name: 'Black, white + orange', c1: '#ff5a00', c2: '#bdbdbd', c3: '#ff5a00', c4: '#ffffff', c5: '#6b6b6b', c6: '#ff5a00' },
};
const TROUBLE = '#ff2e2e';
let paletteKey = 'riso';
try { const k = localStorage.getItem('float-palette'); if (k && PALETTES[k]) paletteKey = k; } catch (e) { /* no storage */ }
let C = PALETTES[paletteKey];
function applyCss() { for (const k of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']) document.documentElement.style.setProperty('--' + k, C[k]); }
applyCss();

/* ---------- the scene, in 1600x900 "desk" pixels ---------- */
const VW = 1600, VH = 900, BASE = 770;
/* cutouts: x, width, base tilt (deg), own jitter frame rate, the steps that make it slam in */
const PIECES = [
  { n: 'factory', x: 1105, w: 450, r: 3.5, fps: 7, slam: [4] },
  { n: 'bank', x: 690, w: 430, r: -2.5, fps: 6, slam: [3] },
  { n: 'tower', x: 362, w: 340, r: 2.6, fps: 12, slam: [1, 2] },
  { n: 'shop', x: 20, w: 370, r: -4, fps: 8, slam: [1] },
];
const PATHS = {                                   /* the marker arrows money follows */
  cust: [[215, 600], [250, 330], [470, 300], [560, 735]],
  held: [[700, 420], [820, 190], [1180, 190], [1290, 560]],
  bank: [[905, 600], [960, 400], [1240, 400], [1330, 770]],
};
const HEAPS = { tower: { x: 585, y: 800, w: 280, seed: 13 }, factory: { x: 1335, y: 808, w: 300, seed: 41 } };
const CAP = { cust: 28, held: 54, bank: 40, factoryStart: 12 };
/* portrait screens: what each step frames [x0,y0,x1,y1], and the band of the screen the picture fills */
const FOCUS_P = [[0, 120, 1180, 890], [10, 180, 900, 890], [290, 120, 1570, 890], [660, 300, 1570, 890], [660, 300, 1570, 890]];

/* ---------- setup ---------- */
document.documentElement.classList.add('js');
const cv = document.getElementById('street'), ctx = cv.getContext('2d'), stage = document.getElementById('stage');
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = mq.matches; mq.addEventListener?.('change', e => { reduce = e.matches; camSnap = true; });
let W = 0, H = 0, dpr = 1, portrait = false, camSnap = true;
const cam = { s: 1, ox: 0, oy: 0 };
/* Portrait first screen: a wide street can't fit a tall phone at a useful size, so the cutouts are re-stacked into
   a poster: shop and bank in front, the tower rising behind, the factory raised at the back right. Scrolling to
   step 1 slams them into their street positions. HERO_P = offsets from the street layout (desk px, scale). */
const HERO_P = { shop: { dx: -20, dy: 0, sc: 1 }, tower: { dx: -205, dy: 0, sc: 1 }, bank: { dx: -330, dy: 0, sc: .86 }, factory: { dx: -680, dy: -205, sc: .78 } };
const HERO_BOX = { x0: -20, x1: 830, y0: 150, y1: 885 };     /* what the poster covers, in desk px */
let heroScale = 1, heroK = 0;
function layoutHero() {
  const hl = document.querySelector('.headline'); if (!hl) return;
  if (!portrait) { hl.style.paddingTop = ''; return; }
  hl.style.paddingTop = '0px';
  const hh = hl.offsetHeight, bw = HERO_BOX.x1 - HERO_BOX.x0, bh = HERO_BOX.y1 - HERO_BOX.y0;
  heroScale = Math.min(W / bw, (H - hh - 40) / bh);
  const free = H - hh - bh * heroScale;
  hl.style.paddingTop = Math.max(22, Math.min(240, free * .45)) + 'px';
}
function heroOffset(L) {
  const o = HERO_P[L.n === 'factoryRed' ? 'factory' : L.n], k = heroK;
  if (!o || k <= 0) return null;
  const sc = 1 + (o.sc - 1) * k;
  return { dx: o.dx * k, dy: o.dy * k + L.h * (1 - sc) / 2, dr: 0, sc };
}
function resize() {
  const r = stage.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); portrait = W / H < 1.1; camSnap = true;
  layoutHero();
}
new ResizeObserver(resize).observe(stage); resize();
function cameraFor(step) {
  if (!portrait) {
    const s = Math.max(W / VW, H / VH), ox = W / 2 - VW / 2 * s, oy = H / 2 - 480 * s;
    return { s, ox: Math.min(0, Math.max(W - VW * s, ox)), oy: Math.min(0, Math.max(H - VH * s, oy)) };
  }
  if (step === 0) {   /* first screen: the poster sits on the bottom edge, headline centred with it (layoutHero) */
    const s = heroScale;
    return { s, ox: W / 2 - (HERO_BOX.x0 + HERO_BOX.x1) / 2 * s, oy: H - HERO_BOX.y1 * s };
  }
  const [x0, y0, x1, y1] = FOCUS_P[step];
  const [t, b] = step === 0 ? [.42, 1] : [.03, (H <= 700 ? .58 : .62) - .02], bh = (b - t) * H;
  const s = Math.min(W / (x1 - x0), bh / (y1 - y0));
  let ox = W / 2 - (x0 + x1) / 2 * s;
  if (VW * s >= W) ox = Math.min(0, Math.max(W - VW * s, ox));
  return { s, ox, oy: step === 0 ? H - VH * s : t * H + bh / 2 - (y0 + y1) / 2 * s };
}

/* ---------- helpers ---------- */
const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const bez = (p, t) => { const u = 1 - t; return [u*u*u*p[0][0] + 3*u*u*t*p[1][0] + 3*u*t*t*p[2][0] + t*t*t*p[3][0], u*u*u*p[0][1] + 3*u*u*t*p[1][1] + 3*u*t*t*p[2][1] + t*t*t*p[3][1]]; };
const bezD = (p, t) => { const u = 1 - t; return [3*u*u*(p[1][0]-p[0][0]) + 6*u*t*(p[2][0]-p[1][0]) + 3*t*t*(p[3][0]-p[2][0]), 3*u*u*(p[1][1]-p[0][1]) + 6*u*t*(p[2][1]-p[1][1]) + 3*t*t*(p[3][1]-p[2][1])]; };
function torn(pts, r, amt, step) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], n = Math.max(1, Math.hypot(x1 - x0, y1 - y0) / step | 0);
    for (let j = 0; j < n; j++) { const t = j / n; out.push([x0 + (x1 - x0) * t + (r() - .5) * amt, y0 + (y1 - y0) * t + (r() - .5) * amt]); }
  }
  return out;
}
function poly(g, pts) { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.closePath(); }
function burst(cx, cy, r0, r1, n) { return Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * 6.283, r = i % 2 ? r0 : r1 * (.85 + hash(i, 3) * .3); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }); }
/* a cutout on its own canvas with a hard black offset shadow (built by compositing, works in every browser) */
/* the photocopy with its colour plate printed over it (multiply), in the current palette */
const PLATE = () => ({ shop: C.c3, tower: C.c1, bank: C.c2, factory: null, factoryRed: TROUBLE });
function printed(im, plate, colour) {
  if (!plate || !colour) return im;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d');
  const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; const tq = t.getContext('2d');
  tq.drawImage(plate, 0, 0, im.width, im.height); tq.globalCompositeOperation = 'source-in'; tq.fillStyle = colour; tq.fillRect(0, 0, t.width, t.height);
  q.drawImage(im, 0, 0); q.globalCompositeOperation = 'multiply'; q.drawImage(t, 0, 0);
  q.globalCompositeOperation = 'destination-in'; q.drawImage(im, 0, 0);
  return c;
}
/* a cutout with a solid colour "misprint" behind it, offset like a plate printed out of register */
function withShadow(im, w, h, pad, K, off = 10, colour = '#444') {
  const c = document.createElement('canvas'); c.width = (w + pad * 2) * K; c.height = (h + pad * 2) * K;
  const q = c.getContext('2d'); q.scale(K, K);
  q.drawImage(im, pad + off, pad + off * .6, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = colour; q.fillRect(0, 0, w + pad * 2, h + pad * 2);
  q.globalCompositeOperation = 'source-over'; q.drawImage(im, pad, pad, w, h);
  return c;
}
const GHOST = () => ({ shop: C.c1, tower: C.c6, bank: C.c4, factory: C.c3 });

/* ---------- the crowded backdrop: everything a zine would paste behind the street ---------- */
const NEWS = [   /* headline + a line kept for reference; only the headline word is printed */
  ['SUPPLIERS SQUEEZED', 'Payment terms stretch to 120 days as big buyers hold on to cash'],
  ['NET 90', 'Invoice due ninety days after receipt. Early payment available at a discount.'],
  ['PAY LATER', 'Working capital "optimisation" moves billions from suppliers to buyers'],
  ['PAST DUE', 'Small manufacturers report waiting months for payment on delivered goods'],
  ['CASH IS KING', 'Finance chiefs praise longer payables as a source of free funding'],
];
function newsScrap(g, r, x, y, w, h, rot, item, paper = '#ece6d6') {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = paper; poly(g, torn([[0, 0], [w, 0], [w, h], [0, h]], r, 7, 8)); g.fill();
  g.fillStyle = '#111'; g.font = `400 ${Math.round(h * .26)}px Anton, Impact, sans-serif`; g.textBaseline = 'top';
  g.fillText(item[0], 12, 10, w - 24);
  let ly = 14 + h * .34;
  g.fillStyle = '#9c968a'; while (ly < h - 14) { g.fillRect(12, ly + 3, (w - 24) * (.55 + r() * .45), Math.max(3, h * .035)); ly += h * .08; }   /* rows of body text */
  g.restore();
}
function dotField(g, cx, cy, rad, colour, pitch = 14) {
  g.fillStyle = colour;
  for (let y = cy - rad; y < cy + rad; y += pitch) for (let x = cx - rad; x < cx + rad; x += pitch) {
    const d = Math.hypot(x - cx, y - cy) / rad; if (d >= 1) continue;
    g.beginPath(); g.arc(x, y, (1 - d) * pitch * .48, 0, 6.283); g.fill();
  }
}
function hazard(g, x, y, w, h, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.fillStyle = C.c3; g.fillRect(0, 0, w, h); g.fillStyle = '#111';
  for (let i = -h; i < w; i += h * 1.4) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h * .7, h); g.lineTo(i + h * 1.4, 0); g.lineTo(i + h * .7, 0); g.fill(); }
  g.restore();
}
function stamp(g, x, y, text, size, rot, colour) {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `400 ${size}px Anton, Impact, sans-serif`;
  const w = g.measureText(text).width + size * .6;
  g.strokeStyle = colour; g.lineWidth = size * .1; g.strokeRect(-w / 2, -size * .7, w, size * 1.35);
  g.fillStyle = colour; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 2); g.restore();
}
function scribble(g, r, x, y, w, colour, lw = 5) {
  g.strokeStyle = colour; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y);
  for (let i = 1; i <= 9; i++) g.lineTo(x + w * i / 9, y + (i % 2 ? -1 : 1) * (14 + r() * 16));
  g.stroke();
}
function spark(g, x, y, s, colour) {
  g.fillStyle = colour; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, rr = i % 2 ? s * .22 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.fill();
}
function collage(g, r) {
  dotField(g, 230, 240, 260, C.c1, 16);                                         /* halftone fields */
  dotField(g, 1380, 520, 300, C.c2, 18);
  dotField(g, 860, 120, 190, C.c3, 12);
  g.fillStyle = C.c5; poly(g, torn([[-20, 380], [300, 350], [320, 560], [-20, 600]], r, 12, 10)); g.fill();   /* violet scrap */
  newsScrap(g, r, 40, 70, 330, 220, -.07, NEWS[0]);
  newsScrap(g, r, 1150, 40, 330, 200, .06, NEWS[4], '#f3ecdc');
  newsScrap(g, r, 760, 330, 300, 170, -.05, NEWS[1], '#e3f0f7');
  newsScrap(g, r, 1320, 260, 260, 170, .1, NEWS[3]);
  g.fillStyle = C.c3; poly(g, torn(burst(560, 230, 150, 260, 13), r, 8, 10)); g.fill();                       /* starburst behind the tower */
  g.fillStyle = C.c2; poly(g, torn([[1040, 90], [1220, 60], [1250, 250], [1070, 280]], r, 12, 10)); g.fill();  /* cobalt scrap */
  g.fillStyle = C.c4; poly(g, torn([[690, 160], [900, 140], [910, 290], [700, 300]], r, 10, 10)); g.fill();   /* orange scrap */
  hazard(g, -40, 640, 520, 34, -.06);
  hazard(g, 1050, 610, 600, 30, .05);
  stamp(g, 990, 560, 'PAST DUE', 46, -.18, TROUBLE);
  stamp(g, 300, 600, 'NET 90', 40, .14, '#ffffff');
  stamp(g, 1480, 150, 'PAY LATER', 34, .2, C.c3);
  scribble(g, r, 820, 70, 260, '#ffffff', 6);
  scribble(g, r, 60, 330, 220, C.c3, 7);
  scribble(g, r, 1190, 460, 300, C.c1, 7);
  spark(g, 720, 90, 34, '#fff'); spark(g, 1100, 330, 26, C.c3); spark(g, 420, 60, 22, C.c6); spark(g, 1560, 420, 30, C.c1);
  g.font = '400 120px Anton, Impact, sans-serif'; g.fillStyle = 'rgba(255,255,255,.1)'; g.save(); g.translate(1460, 690); g.rotate(-.1); g.fillText('$$$', 0, 0); g.restore();
}

/* ---------- build: background sheet and each cutout layer ---------- */
let IMG = {}, bg = null, layers = {}, notes = [];
async function build() {
  try { await Promise.all(['400 40px Anton', '600 14px Inter'].map(f => document.fonts.load(f))); } catch (e) { /* draw with fallbacks */ }
  const keys = Object.keys(ASSETS), imgs = await Promise.all(keys.map(k => load(ASSETS[k])));
  keys.forEach((k, i) => IMG[k] = imgs[i]);
  notes = [IMG.note20, IMG.note50, IMG.note100].filter(Boolean);
  paint();
}
/* (re)paint the backdrop and cutout layers in the current palette */
function paint() {
  const K = 1.5;
  bg = document.createElement('canvas'); bg.width = VW * K; bg.height = VH * K;
  const g = bg.getContext('2d'); g.scale(K, K); const r = rng(9);
  collage(g, r);
  g.fillStyle = 'rgba(14,14,14,.4)'; g.fillRect(0, 0, VW, BASE);
  g.fillStyle = C.c3; poly(g, torn(burst(560, 230, 150, 260, 13), rng(31), 8, 10)); g.fill();   /* the sun stays bright, in front of the wash */
  g.fillStyle = '#2b2b2b'; poly(g, torn([[-30, BASE - 22], [VW + 30, BASE - 4], [VW + 30, VH + 30], [-30, VH + 30]], r, 14, 9)); g.fill(); /* the street */
  g.strokeStyle = '#f7f5f0'; g.lineWidth = 5; g.setLineDash([46, 34]); g.beginPath(); g.moveTo(-20, 862); g.lineTo(VW + 20, 872); g.stroke(); g.setLineDash([]);
  for (const p of PIECES) {
    const im = IMG[p.n]; if (!im) continue;
    const h = im.height * p.w / im.width, pad = 20;
    const pl = IMG[p.n + 'Plate'];
    layers[p.n] = { ...p, h, pad, c: withShadow(printed(im, pl, PLATE()[p.n]), p.w, h, pad, K, 10, GHOST()[p.n]) };
    if (p.n === 'factory') layers.factoryRed = { ...p, h, pad, c: withShadow(printed(im, pl, TROUBLE), p.w, h, pad, K, 10, C.c3) };
    if (p.n === 'bank' && IMG.residue) layers.residue = { ...p, h, pad, c: withShadow(IMG.residue, p.w, h, pad, K, 2, '#444') };
  }
}

/* ---------- marker arrows ---------- */
function markerPath(p, from, to, frame, droop) {
  ctx.beginPath();
  const n = 40;
  for (let i = Math.ceil(from * n); i <= to * n; i++) {
    const t = i / n, [x, y] = bez(p, t), j = (hash(i, frame) - .5) * 2.2, d = droop ? droop(t) : 0;
    i === Math.ceil(from * n) ? ctx.moveTo(x + j, y + j + d) : ctx.lineTo(x + j, y + j + d);
  }
}
function arrow(p, upto, frame, opts = {}) {
  if (upto <= 0) return;
  const { dashed = false, from = 0, to = 1, droop = null, head = true, alpha = 1 } = opts;
  ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (dashed) ctx.setLineDash([2, 22]);
  for (const [w, col] of [[12, '#111'], [5, dashed ? '#fff' : C.c3]]) {
    ctx.strokeStyle = col; ctx.lineWidth = w; markerPath(p, from, from + (to - from) * upto, frame, droop); ctx.stroke();
  }
  ctx.setLineDash([]);
  if (head && upto >= 1) {
    const [x, y] = bez(p, 1), [dx, dy] = bezD(p, .98), a = Math.atan2(dy, dx), d = droop ? droop(1) : 0;
    ctx.fillStyle = C.c3; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 18, y + d + Math.sin(a) * 18);
    ctx.lineTo(x + Math.cos(a + 2.5) * 30, y + d + Math.sin(a + 2.5) * 30); ctx.lineTo(x + Math.cos(a - 2.5) * 30, y + d + Math.sin(a - 2.5) * 30); ctx.fill();
  }
  if (dashed && upto >= 1) {   /* a big marker X on the held-back payment */
    const [x, y] = bez(p, .5);
    ctx.strokeStyle = TROUBLE; ctx.lineWidth = 10; ctx.beginPath();
    ctx.moveTo(x - 26, y - 22); ctx.lineTo(x + 26, y + 22); ctx.moveTo(x + 26, y - 22); ctx.lineTo(x - 26, y + 22); ctx.stroke();
  }
  ctx.restore();
}

/* ---------- notes ---------- */
const NW = 96;
function heapSpot(heap, i) {
  const h = HEAPS[heap], r = rng(i * 97 + h.seed), layer = Math.floor(i / 7), half = h.w / 2 * Math.max(.25, 1 - layer * .07);
  return { x: h.x + (r() - .5) * 2 * half, y: h.y - 8 - layer * 7 - r() * 4, rot: (r() - .5) * 1.1, k: Math.floor(r() * 3) };
}
function drawNote(k, sy, shadow = true) {
  const im = notes[k % notes.length]; if (!im) return;
  const w = NW, h = w * im.height / im.width;
  ctx.scale(1, sy);
  if (shadow) { ctx.fillStyle = '#111'; ctx.fillRect(-w / 2 + 4, -h / 2 + 4, w, h); }
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
}
const FLIP = [1, .6, .18, .6, 1, .6, .18, .6];   /* notes turn in poses, like stop-motion */

/* ---------- state ---------- */
const steps = [...document.querySelectorAll('.step')];
const tags = [...document.querySelectorAll('[data-show]')].map(el => ({
  el, at: el.dataset.at && el.dataset.at.split(',').map(Number), hero: el.dataset.hero && el.dataset.hero.split(',').map(Number), r: +(el.dataset.r || 0), show: el.dataset.show.split(',').map(Number) }));
const dayNum = document.getElementById('dayNum'), heldNum = document.getElementById('heldNum'), bankLabel = document.getElementById('bankLabel');
const S = {
  step: -1, at: 0, days: 0,
  arrows: { cust: 0, held: 0, bank: 0 },
  count: { tower: 0, factory: CAP.factoryStart },       /* notes shown in each heap */
  landed: { tower: [], factory: [] },                   /* when each note in a heap appeared (for its hop) */
  flying: [], fallen: [], acc: { cust: 0, bank: 0 },
  peel: 0, droop: 0, slam: {},
};
function setStep(s) {
  if (s === S.step) return;
  const prev = S.step; S.step = s; S.at = now;
  for (const t of tags) t.el.classList.toggle('on', t.show.includes(s));
  bankLabel.classList.toggle('gone', s === 4);
  PIECES.forEach((p, i) => { if (p.slam.includes(s)) S.slam[p.n] = now + i * .06; });
  if (s === 4 && prev !== 4) snap();
  if (s !== 4) S.droop = 0;
}
/* step 4: the bank's arrow snaps; notes in flight (and a few more) fall to the street */
function snap() {
  const p = PATHS.bank, list = S.flying.filter(f => f.path === 'bank');
  S.flying = S.flying.filter(f => f.path !== 'bank');
  while (list.length < 10) list.push({ t: .15 + Math.random() * .8, spot: { k: Math.floor(Math.random() * 3) } });
  for (const f of list) {
    const [x, y] = bez(p, f.t);
    S.fallen.push({ x, y, vx: (Math.random() - .5) * 60, vy: -40 - Math.random() * 60, ground: 800 + Math.random() * 70,
      rot: Math.random() * 6.28, spin: (Math.random() - .5) * 5, k: f.spot.k, landed: false, a: 1 });
  }
}

/* ---------- main loop: simulate smoothly, draw on twos ---------- */
let last = performance.now(), now = 0, lastF = -1, running = true, lastTagKey = '';
const towerTarget = () => S.step === 0 ? 0 : S.step === 1 ? null : S.step === 2 ? CAP.cust + Math.round(CAP.held * S.days / NUM.terms) : CAP.cust + CAP.held;
const factoryTarget = () => S.step === 4 ? 0 : S.step === 3 ? null : CAP.factoryStart;
function moveCount(heap, target, perSec, dt) {
  if (target === null) return;
  const c = S.count[heap];
  S.count[heap] = c < target ? Math.min(target, c + perSec * dt) : Math.max(target, c - perSec * dt);
}
function emit(path, heap, cap, dt) {
  S.acc[path] += 3.6 * dt;
  while (S.acc[path] >= 1) {
    S.acc[path] -= 1;
    const inFlight = S.flying.filter(f => f.path === path).length, i = Math.floor(S.count[heap]) + inFlight;
    if (i < cap) S.flying.push({ path, heap, spot: heapSpot(heap, i), t: 0, ph: Math.random() * 8, fw: 1.3 + Math.random() * 1.2, off: (Math.random() - .5) * 30 });
  }
}
function simulate(dt) {
  const s = S.step;
  if (reduce) {
    S.arrows = { cust: s === 1 ? 1 : 0, held: s === 2 ? 1 : 0, bank: s >= 3 ? 1 : 0 };
    S.days = s >= 2 ? NUM.terms : 0;
    S.count.tower = s === 0 ? 0 : s === 1 ? CAP.cust : CAP.cust + CAP.held;
    S.count.factory = s === 3 ? CAP.bank : s === 4 ? 0 : CAP.factoryStart;
    S.flying = []; S.peel = s === 4 ? 1 : 0; S.droop = s === 4 ? 160 : 0;
    for (const f of S.fallen) { f.landed = true; f.y = f.ground; }
    if (s !== 4) S.fallen = [];
    return;
  }
  const A = S.arrows;
  A.cust = s === 1 ? Math.min(1, A.cust + dt / .7) : Math.max(0, A.cust - dt / .3);
  A.held = s === 2 ? Math.min(1, A.held + dt / .7) : Math.max(0, A.held - dt / .3);
  A.bank = s >= 3 ? Math.min(1, A.bank + dt / .7) : Math.max(0, A.bank - dt / .3);
  if (s === 2) S.days = A.held >= 1 ? Math.min(NUM.terms, S.days + dt * 15) : S.days;
  else S.days = s > 2 ? NUM.terms : Math.max(0, S.days - dt * 90);
  if (s === 1 && A.cust >= 1) emit('cust', 'tower', CAP.cust, dt);
  if (s === 3 && A.bank >= 1) emit('bank', 'factory', CAP.bank, dt);
  if (s === 1 && S.count.tower > CAP.cust) moveCount('tower', CAP.cust, 30, dt);
  moveCount('tower', towerTarget(), s === 2 ? 12 : 40, dt);
  moveCount('factory', factoryTarget(), s === 4 ? 6 : 30, dt);
  if (s === 3 && S.count.factory > CAP.bank) moveCount('factory', CAP.bank, 30, dt);
  for (let i = S.flying.length - 1; i >= 0; i--) {
    const f = S.flying[i]; f.t += dt * .45;
    const wrong = (f.path === 'cust' && s !== 1) || (f.path === 'bank' && s !== 3);
    if (wrong) { S.flying.splice(i, 1); continue; }
    if (f.t >= 1) { S.flying.splice(i, 1); S.count[f.heap] = Math.floor(S.count[f.heap]) + 1; }
  }
  S.peel = s === 4 ? Math.min(1, S.peel + dt / .9) : Math.max(0, S.peel - dt / .5);
  if (s === 4) S.droop = Math.min(160, S.droop + dt * 400);
  for (let i = S.fallen.length - 1; i >= 0; i--) {
    const f = S.fallen[i];
    if (s !== 4) { f.a -= dt * 3; if (f.a <= 0) { S.fallen.splice(i, 1); continue; } }
    if (!f.landed) { f.vy = Math.min(220, f.vy + 420 * dt); f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.spin * dt; if (f.y >= f.ground) { f.landed = true; f.y = f.ground; f.rot = (Math.random() - .5) * .8; } }
  }
}
function drawHeap(heap, F) {
  const n = Math.floor(S.count[heap]), L = S.landed[heap];
  while (L.length < n) L.push(now);
  L.length = n;
  for (let i = 0; i < n; i++) {
    const sp = heapSpot(heap, i), age = now - L[i], hop = reduce ? 0 : age < .25 ? [12, 5, 0][Math.floor(age * 12) % 3] : 0;
    ctx.save(); ctx.translate(sp.x, sp.y - hop); ctx.rotate(sp.rot); drawNote(sp.k, .55); ctx.restore();
  }
}
function drawLayer(L, i, extra) {
  if (!L) return;
  const own = Math.floor(now * L.fps), still = reduce;
  const jx = still ? 0 : (hash(own, i) - .5) * 3, jy = still ? 0 : (hash(i, own) - .5) * 3, jr = still ? 0 : (hash(own + 7, i) - .5) * .9;
  const sa = now - (S.slam[L.n] ?? -9), slam = still || sa < 0 || sa > .5 ? 1 : [1.16, 1.1, .97, 1.03, 1][Math.min(4, Math.floor(sa * 10))];
  const e = extra || { dx: 0, dy: 0, dr: 0, sc: 1 };
  ctx.save();
  ctx.translate(L.x + L.w / 2 + jx + e.dx, BASE + 8 - L.h / 2 + jy + e.dy);
  ctx.rotate((L.r + jr + (slam - 1) * 18 + e.dr) * Math.PI / 180); ctx.scale(slam * e.sc, slam * e.sc);
  ctx.drawImage(L.c, -L.w / 2 - L.pad, -L.h / 2 - L.pad, L.w + L.pad * 2, L.h + L.pad * 2);
  ctx.restore();
}
function draw(F) {
  const tq = F / 12;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0e0e0e'; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(cam.s * dpr, 0, 0, cam.s * dpr, cam.ox * dpr, cam.oy * dpr);
  if (bg) ctx.drawImage(bg, 0, 0, VW, VH);
  const fr = reduce ? 0 : F % 3;

  /* the bank: ripped off the page in step 4, leaving torn scraps and tape */
  const pq = reduce ? S.peel : Math.round(S.peel * 8) / 8;
  const fac = S.step === 4 ? layers.factoryRed || layers.factory : layers.factory;
  const bankX = pq > 0 ? { dx: 260 * pq, dy: -760 * pq * pq, dr: 28 * pq, sc: 1 + .12 * pq } : heroOffset(layers.bank || {});
  drawLayer(fac, 0, fac && heroOffset(fac));
  if (pq > 0) drawLayer(layers.residue, 1, null);
  if (heroK > .5) drawLayer(layers.tower, 2, heroOffset(layers.tower));      /* poster: tower behind the bank */
  if (pq < 1) drawLayer(layers.bank, 1, bankX);
  if (heroK <= .5) drawLayer(layers.tower, 2, heroOffset(layers.tower || {}));
  drawLayer(layers.shop, 3, layers.shop && heroOffset(layers.shop));

  /* arrows */
  arrow(PATHS.cust, S.arrows.cust, fr);
  arrow(PATHS.held, S.arrows.held, fr, { dashed: true });
  if (S.step === 4) {   /* snapped: the bank's half goes with the bank, the factory's half droops */
    arrow(PATHS.bank, 1, fr, { from: 0, to: .42, head: false, alpha: Math.max(0, 1 - pq * 2) });
    arrow(PATHS.bank, 1, fr, { from: .58, head: true, droop: t => S.droop * Math.pow(Math.max(0, (1 - t) / .42), 2) });
  } else arrow(PATHS.bank, S.arrows.bank, fr);

  drawHeap('tower', F);
  drawHeap('factory', F);
  for (const f of S.flying) {
    const p = PATHS[f.path], [x, y] = bez(p, f.t), [dx, dy] = bezD(p, f.t), dl = Math.hypot(dx, dy) || 1, o = f.off * Math.min(1, f.t * 5, (1 - f.t) * 5);
    ctx.save(); ctx.translate(x - dy / dl * o, y + dx / dl * o); ctx.rotate(Math.atan2(dy, dx) * .45 + (hash(F, f.ph) - .5) * .5);
    drawNote(f.spot.k, FLIP[Math.floor(tq * f.fw * 2 + f.ph) % 8]); ctx.restore();
  }
  for (const f of S.fallen) {
    ctx.save(); ctx.globalAlpha = Math.max(0, f.a); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    drawNote(f.k, f.landed ? .45 : FLIP[(F + (f.k * 3)) % 8]); ctx.restore();
  }
}
function frame(ts) {
  const dt = Math.min(.05, (ts - last) / 1000); last = ts; now += dt;
  const line = innerHeight * .55; let s = 0;
  for (const el of steps) if (el.getBoundingClientRect().top <= line) s = +el.dataset.step;
  setStep(s);
  simulate(dt);
  const heroT = portrait && S.step === 0 ? 1 : 0;
  heroK = reduce || camSnap ? heroT : heroT > heroK ? Math.min(1, heroK + dt / .5) : Math.max(0, heroK - dt / .5);
  const F = Math.floor(now * 12), c = cameraFor(S.step);
  if (camSnap || reduce) { Object.assign(cam, c); camSnap = false; lastF = -1; }
  else if (F !== lastF) { for (const k of ['s', 'ox', 'oy']) cam[k] += (c[k] - cam[k]) * .3; }   /* even the camera moves in steps */
  if (F !== lastF) {
    lastF = F; draw(F);
    const d = Math.round(S.days);
    dayNum.textContent = 'DAY ' + d; heldNum.textContent = '$' + Math.round(d * NUM.perDay) + 'M HELD';
    const key = cam.s.toFixed(4) + cam.ox.toFixed(1) + cam.oy.toFixed(1) + (reduce ? '' : F % 2);
    if (key !== lastTagKey) {
      lastTagKey = key;
      tags.forEach((t, i) => { if (!t.at) return; const j = reduce ? 0 : (hash(F, i + 9) - .5) * 1.6;
        const x = t.hero ? t.at[0] + (t.hero[0] - t.at[0]) * heroK : t.at[0], y = t.hero ? t.at[1] + (t.hero[1] - t.at[1]) * heroK : t.at[1];
        t.el.style.transform = `translate3d(${(x * cam.s + cam.ox + j).toFixed(1)}px,${(y * cam.s + cam.oy).toFixed(1)}px,0) translate(-50%,-50%) rotate(${t.r + j}deg)`; });
    }
  }
  if (running) requestAnimationFrame(frame);
}

/* temporary palette picker (remove once the owner has chosen) */
(function picker() {
  const box = document.createElement('div'); box.className = 'palette-pick'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Try a colour palette');
  box.innerHTML = '<span>colours</span>' + Object.entries(PALETTES).map(([k, p]) =>
    `<button type="button" data-k="${k}" aria-pressed="${k === paletteKey}" title="${p.name}"><i style="background:${p.c1}"></i><i style="background:${p.c2}"></i><i style="background:${p.c3}"></i><b>${p.name}</b></button>`).join('');
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    paletteKey = b.dataset.k; C = PALETTES[paletteKey]; applyCss();
    try { localStorage.setItem('float-palette', paletteKey); } catch (err) { /* fine */ }
    box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (IMG.shop) { paint(); lastF = -1; }
  });
  document.body.append(box);
})();

/* numbers in the tags come from NUM */
for (const el of document.querySelectorAll('[data-n]')) { const k = el.dataset.n; el.textContent = k === 'net' ? (100 - NUM.feePct).toFixed(2) : NUM[k]; }

/* pause when the story is off screen or the tab is hidden */
let visible = true;
function setRunning(on) { if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!on) running = false; }
new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(visible && !document.hidden); }).observe(stage);
document.addEventListener('visibilitychange', () => setRunning(visible && !document.hidden));
build().then(() => {
  PIECES.forEach((p, i) => S.slam[p.n] = .15 + i * .12);   /* everything slams onto the page when it loads */
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
});
})();
