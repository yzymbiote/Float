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
/* illustrative by default; a company page (company.js) passes that company's real numbers in window.FLOAT_NUM */
const NUM = Object.assign({ perDay: 1e6, terms: 90, early: 10, feePct: 1.5 }, window.FLOAT_NUM || {});   /* $ a day, days to pay, day paid early, fee % */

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
/* Newsprint: black and white like a financial paper, green only for money, red only for trouble (DECISIONS 61).
   Slots: c1 paper, c2 light grey, c3 money green (arrows, highlights), c4 aged paper, c5 mid grey, c6 dark grey. */
const PALETTES = { newsprint: { name: 'Newsprint', c1: '#ece8de', c2: '#b9b4a8', c3: '#3f9a5c', c4: '#dcd6c8', c5: '#77726a', c6: '#4a4741' } };
const TROUBLE = '#d93a2e';
let paletteKey = 'newsprint';
let C = PALETTES[paletteKey];
/* print grain: mostly white with darker specks, fibres and blotches; multiplied over colour it reads as ink on paper */
const GRAIN = (() => {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const id = g.createImageData(S, S), d = id.data; let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.length; i += 4) { const v = 255 - Math.pow(r(), 3) * 70; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  g.putImageData(id, 0, 0);
  for (let i = 0; i < 90; i++) {           /* fibres, drawn wrapped so the tile repeats without seams */
    const x = r() * S, y = r() * S, a = r() * 6.28, L = 6 + r() * 22;
    g.strokeStyle = `rgba(60,50,40,${.08 + r() * .14})`; g.lineWidth = .6 + r() * .8;
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * L, y + oy + Math.sin(a) * L); g.stroke(); }
  }
  for (let i = 0; i < 14; i++) { const x = r() * S, y = r() * S, rad = 10 + r() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(90,70,50,${.05 + r() * .08})`); gr.addColorStop(1, 'rgba(90,70,50,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  return c;
})();
/* scuffs for the black: sparse pale dust, scratches and fold creases, added with "screen" so black stays dark */
const SCUFF = (() => {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1600; i++) { const v = 20 + r() * 40; g.fillStyle = `rgb(${v},${v - 2},${v - 5})`; g.fillRect(r() * S, r() * S, 1 + r() * 1.5, 1 + r() * 1.5); }
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, a = r() * 6.28, L = 10 + r() * 60;
    g.strokeStyle = `rgba(120,110,100,${.08 + r() * .12})`; g.lineWidth = .5 + r();
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .3) * L / 2, y + Math.sin(a + .3) * L / 2, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  for (let i = 0; i < 30; i++) { const x = r() * S, y = r() * S, rad = 30 + r() * 80;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(60,55,48,${.15 + r() * .2})`); gr.addColorStop(1, 'rgba(60,55,48,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  return c;
})();
try { document.documentElement.style.setProperty('--grain', `url(${GRAIN.toDataURL('image/png')})`); } catch (e) { /* no texture */ }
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
  repay: [[640, 470], [700, 300], [860, 300], [905, 760]],   /* company pays the bank back (company pages, step 5) */
};
const HEAPS = { tower: { x: 585, y: 800, w: 280, seed: 13 }, factory: { x: 1335, y: 808, w: 300, seed: 41 }, bank: { x: 905, y: 805, w: 240, seed: 77 } };
const CAP = { cust: 28, held: 54, bank: 40, factoryStart: 12, repay: 30 };
/* portrait screens: what each step frames [x0,y0,x1,y1], and the band of the screen the picture fills */
/* steps 0-4: the opening story; 5 (repay the bank) and 6 (whole cycle) are used on company pages */
const FOCUS_P = [[0, 120, 1180, 890], [10, 180, 900, 890], [290, 120, 1570, 890], [660, 300, 1570, 890], [660, 300, 1570, 890], [330, 150, 1200, 890], [0, 120, 1580, 890]];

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
const shortMoney = v => v >= 1e9 ? '$' + (v / 1e9).toFixed(v >= 1e10 ? 0 : 1) + 'BN' : '$' + Math.round(v / 1e6) + 'M';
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
const PLATE = () => ({ shop: null, tower: null, bank: null, factory: null, factoryRed: TROUBLE });   /* plain photocopies; only trouble gets colour */
function printed(im, plate, colour) {
  if (!plate || !colour) return im;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d');
  const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; const tq = t.getContext('2d');
  tq.drawImage(plate, 0, 0, im.width, im.height); tq.globalCompositeOperation = 'source-in'; tq.fillStyle = colour; tq.fillRect(0, 0, t.width, t.height);
  q.drawImage(im, 0, 0); q.globalCompositeOperation = 'multiply'; q.drawImage(t, 0, 0);
  q.globalCompositeOperation = 'destination-in'; q.drawImage(im, 0, 0);
  return c;
}
/* grain multiplied over anything (keeps its shape) */
function grained(im) {
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d');
  q.drawImage(im, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = q.createPattern(GRAIN, 'repeat'); q.fillRect(0, 0, c.width, c.height);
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
const GHOST = () => ({ shop: '#55524c', tower: '#55524c', bank: '#55524c', factory: '#55524c' });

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
/* the "plain" black filled with dark material: torn black/brown paper, cardboard, dim newsprint columns */
function underlay(g, r) {
  const dark = ['#1c1a18', '#24211d', '#2b2622', '#1a1c1f', '#2f2a24'];
  for (let i = 0; i < 26; i++) {
    const x = r() * VW, y = r() * (BASE + 40) - 60, w = 160 + r() * 360, h = 90 + r() * 240, a = (r() - .5) * .5;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = dark[i % dark.length]; poly(g, torn([[0, 0], [w, 0], [w, h], [0, h]], r, 10, 9)); g.fill();
    if (i % 3 === 0) { g.fillStyle = 'rgba(255,255,255,.05)'; for (let ly = 14; ly < h - 10; ly += 9) g.fillRect(12, ly, (w - 24) * (.5 + r() * .5), 4); }   /* dim newsprint */
    if (i % 4 === 1) { g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 2; for (let lx = 10; lx < w; lx += 14) { g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, h); g.stroke(); } }      /* corrugated card */
    g.restore();
  }
}
/* financial-paper cutouts, set from Float's own SEC numbers so nothing decorative is made up */
let FIN = null;   /* data/ranking.json, loaded in build() if available */
const fmtBn = v => v >= 1e9 ? (v / 1e9).toFixed(1) : (v / 1e6).toFixed(0) + 'm';
function stockTable(g, r, x, y, w, h, rot, rows, title) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = C.c1; poly(g, torn([[0, 0], [w, 0], [w, h], [0, h]], r, 6, 8)); g.fill();
  g.fillStyle = '#111'; g.font = '700 17px "Libre Caslon Text", Georgia, serif'; g.textBaseline = 'top'; g.fillText(title, 10, 8);
  g.fillRect(10, 30, w - 20, 2);
  g.font = '600 11px ui-monospace, Menlo, monospace';
  let ly = 38;
  for (const row of rows) {
    if (ly > h - 14) break;
    g.fillStyle = '#111'; g.fillText(row[0], 10, ly);
    g.textAlign = 'right'; g.fillText(row[1], w * .62, ly);
    g.fillStyle = row[3] === 'up' ? TROUBLE : row[3] === 'down' ? C.c3 : '#111'; g.fillText(row[2], w - 10, ly); g.textAlign = 'left';
    ly += 14; if ((ly - 38) % 70 === 0) { g.fillStyle = '#999'; g.fillRect(10, ly - 2, w - 20, 1); }
  }
  g.restore();
}
function headlineScrap(g, r, x, y, w, rot, text, size, deck) {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `700 ${size}px "Libre Caslon Text", Georgia, serif`;
  const h = size * 1.5 + (deck ? 70 : 0);
  g.fillStyle = C.c4; poly(g, torn([[0, 0], [w, 0], [w, h], [0, h]], r, 7, 9)); g.fill();
  g.fillStyle = '#111'; g.textBaseline = 'top'; g.fillText(text, 12, 10, w - 24);
  if (deck) { g.fillStyle = '#8f8a80'; for (let k = 0; k < 4; k++) g.fillRect(12, size * 1.5 + 8 + k * 14, (w - 24) * (k === 3 ? .55 : 1), 5); }
  g.restore();
}
function tickerTape(g, x, y, w, rot, items) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = '#e9e5da'; g.fillRect(0, 0, w, 30); g.fillStyle = '#111'; g.fillRect(0, 0, w, 2); g.fillRect(0, 28, w, 2);
  g.font = '700 15px ui-monospace, Menlo, monospace'; g.textBaseline = 'middle'; let tx = 10;
  for (const [t, v, dir] of items) { if (tx > w) break; g.fillStyle = '#111'; g.fillText(t, tx, 15); tx += g.measureText(t + ' ').width;
    g.fillStyle = dir === 'up' ? TROUBLE : C.c3; g.fillText(v, tx, 15); tx += g.measureText(v + '   ').width; }
  g.restore();
}
function ledger(g, r, x, y, w, rot, co) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const lines = [['Accounts payable', fmtBn(co.payables)], ['Cost of sales', fmtBn(co.cost_of_sales)], ['Supplier finance', co.scf ? fmtBn(co.scf) : '—'], ['Days to pay', Math.round(co.dpo) + '']];
  const h = 44 + lines.length * 22;
  g.fillStyle = '#f1eee6'; poly(g, torn([[0, 0], [w, 0], [w, h], [0, h]], r, 5, 8)); g.fill();
  g.fillStyle = '#111'; g.font = '700 13px Inter, Arial, sans-serif'; g.textBaseline = 'top'; g.fillText((co.name + ' — balance sheet ($bn)').toUpperCase(), 10, 10, w - 20);
  g.font = '500 13px Inter, Arial, sans-serif';
  lines.forEach(([k, v], i) => { const ly = 34 + i * 22; g.fillText(k, 10, ly); g.textAlign = 'right'; g.fillText(v, w - 10, ly); g.textAlign = 'left'; g.fillStyle = '#bbb'; g.fillRect(10, ly + 17, w - 20, 1); g.fillStyle = '#111'; });
  g.restore();
}
function redPen(g, x, y, rx, ry) {   /* an editor's red circle */
  g.save(); g.strokeStyle = TROUBLE; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
  for (let a = 0; a <= 6.6; a += .15) { const k = 1 + Math.sin(a * 3) * .04; g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); }
  g.stroke(); g.restore();
}
function collage(g, r) {
  underlay(g, r);
  const C0 = FIN && FIN.companies || [];
  const rows = C0.slice(0, 26).map(c => [c.ticker, Math.round(c.dpo) + 'd', (c.stretch == null ? '' : (c.stretch > 0 ? '+' : '') + Math.round(c.stretch)), c.stretch > 0 ? 'up' : 'down']);
  const slow = [...C0].sort((a, b) => b.dpo - a.dpo).slice(0, 24).map(c => [c.ticker, Math.round(c.dpo) + 'd', '$' + fmtBn(c.float || 0), '']);
  dotField(g, 1380, 520, 300, '#3a3833', 18);                                    /* a grey halftone photo, out of focus */
  if (rows.length) {
    stockTable(g, r, 70, 70, 280, 320, -.05, rows, 'Days to pay');
    stockTable(g, r, 1300, 220, 270, 300, .07, slow, 'Slowest payers');
  }
  headlineScrap(g, r, 1110, 30, 400, .05, 'Suppliers wait longer', 30, true);
  headlineScrap(g, r, 720, 330, 330, -.04, 'Terms stretch to 120 days', 22, true);
  headlineScrap(g, r, 370, 40, 280, -.08, 'NET 90', 34, false);
  if (C0.length) {
    const tick = C0.filter(c => c.stretch != null).slice(0, 30).map(c => [c.ticker, (c.stretch > 0 ? '▲' : '▼') + Math.abs(Math.round(c.stretch)) + 'd', c.stretch > 0 ? 'up' : 'down']);
    tickerTape(g, -20, 640, 760, -.05, tick);
    tickerTape(g, 1000, 600, 640, .04, tick.slice(12).concat(tick));
    const wmt = C0.find(c => c.ticker === 'WMT') || C0[0];
    ledger(g, r, 690, 150, 300, .04, wmt);
    redPen(g, 920, 248, 54, 20);
  }
  stamp(g, 990, 560, 'PAST DUE', 46, -.18, TROUBLE);
  stamp(g, 300, 600, 'NET 90', 40, .14, '#ece8de');
  stamp(g, 1480, 160, 'PAID LATE', 32, .2, '#ece8de');
}

/* ---------- build: background sheet and each cutout layer ---------- */
let IMG = {}, bg = null, layers = {}, notes = [], scuffPat = null;
async function build() {
  try { await Promise.all(['400 40px Anton', '600 14px Inter'].map(f => document.fonts.load(f))); } catch (e) { /* draw with fallbacks */ }
  const keys = Object.keys(ASSETS), imgs = await Promise.all(keys.map(k => load(ASSETS[k])));
  keys.forEach((k, i) => IMG[k] = imgs[i]);
  notes = [IMG.note20, IMG.note50, IMG.note100].filter(Boolean);
  try { FIN = await (await fetch('data/ranking.json')).json(); } catch (e) { FIN = null; }
  paint();
}
/* (re)paint the backdrop and cutout layers in the current palette */
function paint() {
  const K = 1.5;
  bg = document.createElement('canvas'); bg.width = VW * K; bg.height = VH * K;
  const g = bg.getContext('2d'); g.scale(K, K); const r = rng(9);
  collage(g, r);
  g.fillStyle = 'rgba(14,14,14,.22)'; g.fillRect(0, 0, VW, BASE);
  g.fillStyle = '#2b2b2b'; poly(g, torn([[-30, BASE - 22], [VW + 30, BASE - 4], [VW + 30, VH + 30], [-30, VH + 30]], r, 14, 9)); g.fill(); /* the street */
  for (let i = 0; i < 700; i++) { const v = 30 + r() * 40; g.fillStyle = `rgba(${v},${v},${v},.7)`; g.fillRect(r() * VW, BASE - 10 + r() * (VH - BASE + 10), 2 + r() * 3, 2 + r() * 3); }   /* asphalt */
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { let x = r() * VW, y = BASE + r() * 120; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += 10 + r() * 30; y += (r() - .5) * 16; g.lineTo(x, y); } g.stroke(); }   /* cracks */
  g.strokeStyle = 'rgba(232,228,218,.75)'; g.lineWidth = 5; g.setLineDash([46, 34]); g.beginPath(); g.moveTo(-20, 862); g.lineTo(VW + 20, 872); g.stroke(); g.setLineDash([]);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(GRAIN, 'repeat'); g.fillRect(0, 0, VW, VH);     /* print grain over every colour */
  g.globalCompositeOperation = 'screen'; g.globalAlpha = .8; g.fillStyle = g.createPattern(SCUFF, 'repeat'); g.fillRect(0, 0, VW, VH);   /* scuffs on the black */
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const p of PIECES) {
    const im = IMG[p.n]; if (!im) continue;
    const h = im.height * p.w / im.width, pad = 20;
    const pl = IMG[p.n + 'Plate'];
    layers[p.n] = { ...p, h, pad, c: withShadow(grained(printed(im, pl, PLATE()[p.n])), p.w, h, pad, K, 10, GHOST()[p.n]) };
    if (p.n === 'factory') layers.factoryRed = { ...p, h, pad, c: withShadow(grained(printed(im, pl, TROUBLE)), p.w, h, pad, K, 10, C.c3) };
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
  arrows: { cust: 0, held: 0, bank: 0, repay: 0 },
  count: { tower: 0, factory: CAP.factoryStart, bank: 0 },       /* notes shown in each heap */
  landed: { tower: [], factory: [], bank: [] },                   /* when each note in a heap appeared (for its hop) */
  flying: [], fallen: [], acc: { cust: 0, bank: 0, repay: 0 },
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
const towerTarget = () => S.step === 0 ? 0 : S.step === 1 ? null : S.step === 2 ? CAP.cust + Math.round(CAP.held * S.days / NUM.terms) : S.step >= 5 ? CAP.cust + CAP.held - Math.floor(S.count.bank) : CAP.cust + CAP.held;
const factoryTarget = () => S.step === 4 ? 0 : S.step === 3 ? null : S.step >= 5 ? CAP.bank : CAP.factoryStart;
const bankTarget = () => S.step === 5 ? null : S.step === 6 ? CAP.repay : 0;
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
    S.arrows = { cust: s === 1 || s === 6 ? 1 : 0, held: s === 2 ? 1 : 0, bank: s >= 3 ? 1 : 0, repay: s >= 5 ? 1 : 0 };
    S.count.bank = s >= 5 ? CAP.repay : 0;
    S.days = s >= 2 ? NUM.terms : 0;
    S.count.tower = s === 0 ? 0 : s === 1 ? CAP.cust : s >= 5 ? CAP.cust + CAP.held - CAP.repay : CAP.cust + CAP.held;
    S.count.factory = s === 3 || s >= 5 ? CAP.bank : s === 4 ? 0 : CAP.factoryStart;
    S.flying = []; S.peel = s === 4 ? 1 : 0; S.droop = s === 4 ? 160 : 0;
    for (const f of S.fallen) { f.landed = true; f.y = f.ground; }
    if (s !== 4) S.fallen = [];
    return;
  }
  const A = S.arrows;
  A.cust = s === 1 || s === 6 ? Math.min(1, A.cust + dt / .7) : Math.max(0, A.cust - dt / .3);
  A.repay = s >= 5 ? Math.min(1, A.repay + dt / .7) : Math.max(0, A.repay - dt / .3);
  A.held = s === 2 ? Math.min(1, A.held + dt / .7) : Math.max(0, A.held - dt / .3);
  A.bank = s >= 3 ? Math.min(1, A.bank + dt / .7) : Math.max(0, A.bank - dt / .3);
  if (s === 2) S.days = A.held >= 1 ? Math.min(NUM.terms, S.days + dt * 15) : S.days;
  else S.days = s > 2 ? NUM.terms : Math.max(0, S.days - dt * 90);
  if (s === 1 && A.cust >= 1) emit('cust', 'tower', CAP.cust, dt);
  if (s === 3 && A.bank >= 1) emit('bank', 'factory', CAP.bank, dt);
  if (s === 5 && A.repay >= 1) emit('repay', 'bank', CAP.repay, dt);
  moveCount('bank', bankTarget(), 30, dt);
  if (s === 1 && S.count.tower > CAP.cust) moveCount('tower', CAP.cust, 30, dt);
  moveCount('tower', towerTarget(), s === 2 ? 12 : 40, dt);
  moveCount('factory', factoryTarget(), s === 4 ? 6 : 30, dt);
  if (s === 3 && S.count.factory > CAP.bank) moveCount('factory', CAP.bank, 30, dt);
  for (let i = S.flying.length - 1; i >= 0; i--) {
    const f = S.flying[i]; f.t += dt * .45;
    const wrong = (f.path === 'cust' && s !== 1) || (f.path === 'bank' && s !== 3) || (f.path === 'repay' && s !== 5);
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
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0e0e0e'; ctx.fillRect(0, 0, W, H); if (!scuffPat) scuffPat = ctx.createPattern(SCUFF, 'repeat'); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .7; ctx.fillStyle = scuffPat; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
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
  arrow(PATHS.repay, S.arrows.repay, fr);

  drawHeap('tower', F);
  drawHeap('factory', F);
  drawHeap('bank', F);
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
    dayNum.textContent = 'DAY ' + d; heldNum.textContent = shortMoney(d * NUM.perDay) + ' HELD';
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
