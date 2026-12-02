/* Float: the opening scroll story.
   A sticky canvas paints the street (img/gouache3d.jpg) and the painted bills (img/bills.png) on top.
   Each scroll step changes ONE thing:
     1 customers pay the company (shop -> tower stream)
     2 the company holds the money (day counter, tower pile grows, payment to the factory held back)
     3 the bank pays the factory early, minus a fee (bank -> factory stream)
     4 the bank disappears (stream snaps, bills fall, factory turns red)
   Motion style comes from prototypes/motion-test.html and gouache-test.html:
   bills flutter and flip along curved paths, piles move on springs. Slow and steady. */
(() => {
'use strict';
document.documentElement.classList.add('js');

/* ---------- illustrative numbers (replaced by a real company's numbers later) ---------- */
const NUM = { perDay: 1, terms: 90, early: 10, feePct: 1.5 };   /* $m a day, days to pay, day paid early, fee % */

/* ---------- scene geometry, in pixels of the 1536x864 painting ---------- */
const VW = 1536, VH = 864;
const G = {
  /* faces that fill with bills like a tank: [top-left, top-right, bottom-right, bottom-left] */
  tower: [[[395,125],[517,40],[517,605],[395,602]], [[517,40],[720,125],[720,605],[517,605]]],
  factory: [[[1040,452],[1388,472],[1388,638],[1040,648]]],
  factoryWalls: [[1037,446],[1160,452],[1390,466],[1390,632],[1037,650]],   /* brick walls under the roof */
  bankOutline: [[718,334],[800,322],[868,328],[945,290],[1060,388],[1048,402],[1048,604],[1084,614],[1086,660],[1000,672],[860,680],[790,694],[716,694]],
  shopOut: [372,612],      /* where customers' money leaves the shop (awning, right side) */
  bankDoor: [905,596],     /* where the bank's money leaves */
  towerSide: [724,470],    /* where the company's payment to the factory would leave */
};
/* camera focus per step for portrait screens [x0,y0,x1,y1], and the part of the screen the picture should fill */
const FOCUS_P = [[380,60,1400,770],[30,120,745,790],[385,40,1400,790],[700,250,1400,790],[700,250,1400,790]];
/* top and bottom of that part, as fractions of the screen; steps end just above the card (style.css --card-top) */
const boxP = step => step === 0 ? [.30, 1] : [.03, (H <= 700 ? .58 : .62) - .02];

/* ---------- canvas & camera ---------- */
const cv = document.getElementById('street'), ctx = cv.getContext('2d');
const stage = document.getElementById('stage');
let W = 0, H = 0, dpr = 1, portrait = false;
const cam = { s: 1, ox: 0, oy: 0 }, camT = { s: 1, ox: 0, oy: 0 };
let camSnap = true;
const mq = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = mq.matches;
mq.addEventListener?.('change', e => { reduce = e.matches; camSnap = true; });

function resize() {
  const r = stage.getBoundingClientRect();
  W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  portrait = W / H < 1.1;
  camSnap = true;
}
new ResizeObserver(resize).observe(stage);
resize();

function cameraFor(step) {
  if (!portrait) {
    const s = Math.max(W / VW, H / VH);
    let ox = W / 2 - 768 * s, oy = H / 2 - 450 * s;
    ox = Math.min(0, Math.max(W - VW * s, ox)); oy = Math.min(0, Math.max(H - VH * s, oy));
    return { s, ox, oy };
  }
  const [x0, y0, x1, y1] = FOCUS_P[step], [t, b] = boxP(step);
  const bh = (b - t) * H, s = Math.min(W / (x1 - x0), bh / (y1 - y0));
  let ox = W / 2 - (x0 + x1) / 2 * s;
  if (VW * s >= W) ox = Math.min(0, Math.max(W - VW * s, ox));
  /* the first screen sits the street on the bottom edge, sky and headline above */
  const oy = step === 0 ? H - VH * s : t * H + bh / 2 - (y0 + y1) / 2 * s;
  return { s, ox, oy };
}

/* ---------- images ---------- */
const street = new Image(); street.src = 'img/gouache3d.jpg';
const atlas = new Image(); atlas.src = 'img/bills.png';
const bankGone = new Image(); bankGone.src = 'img/bank-gone.png';   /* the bank painted out (pipeline/art/make_bank_gone.py) */
const BANK_GONE_AT = [690, 250];
const FLAT = [0, 1, 3, 5, 6];   /* sprite poses used for flying bills; pose 7 is edge-on */
let dark = null, pattern = null;
atlas.onload = () => {
  /* darker copy of the sheet for the back of each bill */
  dark = document.createElement('canvas'); dark.width = atlas.width; dark.height = atlas.height;
  const g = dark.getContext('2d'); g.drawImage(atlas, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,50,25,.35)'; g.fillRect(0, 0, dark.width, dark.height);
  /* a heap of painted bills, tiled to fill the buildings */
  const pc = document.createElement('canvas'); pc.width = 240; pc.height = 150; const h = pc.getContext('2d');
  h.fillStyle = '#5f7d4f'; h.fillRect(0, 0, 240, 150);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 240, y = rnd() * 150, c = FLAT[Math.floor(rnd() * FLAT.length)], r = (rnd() - .5) * 1.2, w = 40 + rnd() * 16;
    for (const [ox, oy] of [[0,0],[-240,0],[240,0],[0,-150],[0,150]]) {
      h.save(); h.translate(x + ox, y + oy); h.rotate(r); h.globalAlpha = .85 + rnd() * .15;
      h.drawImage(rnd() < .3 ? dark : atlas, c * 128, 0, 128, 128, -w / 2, -w / 2, w, w); h.restore();
    }
  }
  pattern = ctx.createPattern(pc, 'repeat');
};
/* one painted bill at the origin; flip in [-1,1] squashes it to show the turn, negative shows the back */
function drawBill(pose, flip, w) {
  if (!dark) return;
  const a = Math.abs(flip);
  if (a < .22) { ctx.drawImage(atlas, 7 * 128, 0, 128, 128, -w / 2, -w / 2, w, w); return; }
  ctx.scale(1, a); ctx.drawImage(flip < 0 ? dark : atlas, pose * 128, 0, 128, 128, -w / 2, -w / 2, w, w);
}

/* ---------- helpers ---------- */
const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const fillQuad = (fc, f) => [lerp(fc[3], fc[0], f), lerp(fc[2], fc[1], f), fc[2], fc[3]];
const box = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
function poly(pts) { ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]); ctx.closePath(); }
const bez = (p, t) => { const u = 1 - t; return [u*u*u*p[0][0] + 3*u*u*t*p[1][0] + 3*u*t*t*p[2][0] + t*t*t*p[3][0], u*u*u*p[0][1] + 3*u*u*t*p[1][1] + 3*u*t*t*p[2][1] + t*t*t*p[3][1]]; };
const bezD = (p, t) => { const u = 1 - t; return [3*u*u*(p[1][0]-p[0][0]) + 6*u*t*(p[2][0]-p[1][0]) + 3*t*t*(p[3][0]-p[2][0]), 3*u*u*(p[1][1]-p[0][1]) + 6*u*t*(p[2][1]-p[1][1]) + 3*t*t*(p[3][1]-p[2][1])]; };
/* a curve that lifts up and over between two points */
function arc(a, b, lift) { const dx = b[0] - a[0], top = Math.min(a[1], b[1]) - lift; return [a, [a[0] + dx * .25, top], [b[0] - dx * .25, top], b]; }
function arcLen(p) { let L = 0, pr = bez(p, 0); for (let i = 1; i <= 16; i++) { const q = bez(p, i / 16); L += Math.hypot(q[0] - pr[0], q[1] - pr[1]); pr = q; } return L; }
/* spring with a little overshoot, so piles have weight */
function spring(o, target, dt, k = 9, damp = .72) { const c = 2 * Math.sqrt(k) * damp; o.v += (k * (target - o.x) - c * o.v) * dt; o.x += o.v * dt; }

/* ---------- piles (bills filling a building like a tank) ---------- */
const pile = { tower: { x: .04, v: 0 }, factory: { x: .22, v: 0 } };
/* point on the pile's surface, fx across the building's width */
function surface(name, fx) {
  const fs = G[name], n = fs.length, i = Math.min(n - 1, Math.floor(fx * n)), u = fx * n - i;
  const q = fillQuad(fs[i], Math.max(0, Math.min(1, pile[name].x))); const p = lerp(q[0], q[1], u); return [p[0], p[1] + 4];
}
function drawPile(name, now) {
  const faces = G[name], f = Math.max(0, Math.min(1, pile[name].x));
  faces.forEach((fc, i) => {
    const q = fillQuad(fc, f), b = box(fc);
    ctx.save(); poly(q); ctx.clip();
    ctx.fillStyle = pattern || '#5f7d4f'; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    if (faces.length > 1 && i === 0) { ctx.fillStyle = 'rgba(20,25,40,.30)'; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); }
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(250,205,140,.55)'; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    ctx.restore();
    if (f > .01) {   /* loose bills on top of the heap */
      const n = Math.max(3, Math.floor(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / 24)), sl = Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]);
      for (let j = 0; j < n; j++) {
        const pt = lerp(q[0], q[1], (j + .5) / n), bob = reduce ? 0 : Math.sin(now * 1.6 + j * 1.7 + i) * 1.3;
        ctx.save(); ctx.translate(pt[0], pt[1] + 2 + bob); ctx.rotate(sl + ((j * 53) % 17 - 8) / 40); drawBill(FLAT[(j * 3 + i) % FLAT.length], 1, 41); ctx.restore();
      }
    }
  });
}

/* ---------- streams of bills ---------- */
const STREAMS = {
  cust: { pts: () => arc(G.shopOut, surface('tower', .3), 130), rate: { x: 0, v: 0 }, acc: 0 },
  bank: { pts: () => arc(G.bankDoor, surface('factory', .4), 150), rate: { x: 0, v: 0 }, acc: 0 },
};
const HELD = () => arc(G.towerSide, [1120, 462], 320);   /* the payment the company is not making yet */
const BW = 46, SPEED = 190, RATE = 5.5;   /* bill width (scene px), travel speed (px/s), bills per second */
let parts = [], fallen = [];

function spawn(key, t0 = 0) {
  parts.push({ s: key, t: t0, pose: FLAT[Math.floor(Math.random() * FLAT.length)], sz: .85 + Math.random() * .3,
    off: Math.random() * 2 - 1, ph: Math.random() * 6.28, fw: 1.6 + Math.random() * 2.2, sw: .5 + Math.random() * .7, v: .85 + Math.random() * .3 });
}
function drawStream(P, L, dt, now) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const b = parts[i], p = P[b.s];
    b.t += SPEED * b.v * dt / L[b.s];
    if (b.t >= 1) { parts.splice(i, 1); continue; }
    const [px, py] = bez(p, b.t), [dx, dy] = bezD(p, b.t), dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl;
    const taper = Math.min(1, b.t * 6, (1 - b.t) * 5), wob = Math.sin(now * b.sw + b.ph) * .25, o = (b.off + wob) * 13 * taper;
    const ang = Math.atan2(dy, dx) * .55 + Math.sin(now * b.fw * .7 + b.ph) * .45, flip = Math.cos(now * b.fw + b.ph);
    ctx.save(); ctx.translate(px + nx * o, py + ny * o); ctx.rotate(ang); drawBill(b.pose, flip, BW * b.sz); ctx.restore();
  }
}
/* reduced motion: a still ribbon of bills along the path instead of moving ones */
function drawStillStream(p, alpha) {
  ctx.save(); ctx.globalAlpha = alpha;
  for (let j = 0; j < 9; j++) {
    const t = .08 + j * .1, [px, py] = bez(p, t), [dx, dy] = bezD(p, t);
    ctx.save(); ctx.translate(px, py + ((j * 37) % 7 - 3)); ctx.rotate(Math.atan2(dy, dx) * .5 + ((j * 53) % 9 - 4) / 12); drawBill(FLAT[j % FLAT.length], 1, BW); ctx.restore();
  }
  ctx.restore();
}

/* step 4: the stream snaps and its bills fall to the street */
function snap(P) {
  const p = P.bank, list = parts.filter(b => b.s === 'bank');
  parts = parts.filter(b => b.s !== 'bank');
  while (list.length < 14) list.push({ t: .1 + Math.random() * .8, pose: FLAT[Math.floor(Math.random() * FLAT.length)], sz: .85 + Math.random() * .3, ph: Math.random() * 6.28, fw: 2 + Math.random() * 2 });
  for (const b of list) {
    const [x, y] = bez(p, b.t), [dx, dy] = bezD(p, b.t), dl = Math.hypot(dx, dy) || 1;
    fallen.push({ x, y, vx: dx / dl * 40 + (Math.random() - .5) * 30, vy: dy / dl * 20 - 20 - Math.random() * 30,
      ground: 690 + Math.random() * 110, rot: Math.random() * 6.28, spin: (Math.random() - .5) * 2.5,
      pose: b.pose, sz: b.sz, ph: b.ph, fw: b.fw, landed: false, a: 1 });
  }
}
function settle(f) { f.landed = true; f.y = f.ground; f.rot = (Math.random() - .5) * .8; }
function drawFallen(dt, now, keep) {
  for (let i = fallen.length - 1; i >= 0; i--) {
    const f = fallen[i];
    if (!keep) { f.a -= dt * 1.8; if (f.a <= 0) { fallen.splice(i, 1); continue; } }
    if (!f.landed) {
      f.vy += 260 * dt; f.vy = Math.min(f.vy, 150);              /* paper falls slowly: gravity with air drag */
      f.vx *= Math.pow(.35, dt); f.x += (f.vx + Math.sin(now * 2.2 + f.ph) * 34) * dt; f.y += f.vy * dt; f.rot += f.spin * dt;
      if (f.y >= f.ground) settle(f);
    }
    ctx.save(); ctx.globalAlpha = Math.max(0, f.a); ctx.translate(f.x, f.y); ctx.rotate(f.landed ? f.rot : Math.sin(now * 1.3 + f.ph) * .6);
    if (f.landed) { ctx.scale(1, .42); drawBill(f.pose, 1, BW * f.sz); } else drawBill(f.pose, Math.cos(now * f.fw + f.ph), BW * f.sz);
    ctx.restore();
  }
}

/* ---------- overlays: the bank fading away, the factory turning red, the held-back payment ---------- */
const fx = { ghost: { x: 0, v: 0 }, red: { x: 0, v: 0 }, held: { x: 0, v: 0 } };
/* the bank fades away, revealing an empty lot and the far city behind it */
function drawGhost(a) {
  if (a < .01 || !bankGone.complete || !bankGone.naturalWidth) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.drawImage(bankGone, ...BANK_GONE_AT); ctx.restore();
}
function drawRed(a) {
  if (a < .01) return;
  ctx.save(); poly(G.factoryWalls); ctx.clip();
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(222,96,70,${.5 * a})`; ctx.fillRect(1030, 320, 370, 340);
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(200,50,30,${.12 * a})`; ctx.fillRect(1030, 320, 370, 340);
  ctx.restore();
}
function drawHeld(a) {
  if (a < .01) return;
  const p = HELD();
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(250,244,231,.95)'; ctx.lineWidth = 4; ctx.setLineDash([3, 11]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(...p[0]); ctx.bezierCurveTo(...p[1], ...p[2], ...p[3]); ctx.stroke();
  /* a small stack of bills waiting at the tower's edge */
  for (let j = 0; j < 3; j++) { ctx.save(); ctx.translate(p[0][0] + 14, p[0][1] - j * 6); ctx.rotate(-.1 + j * .08); ctx.scale(1, .5); drawBill(FLAT[j], 1, 40); ctx.restore(); }
  ctx.restore();
}

/* ---------- scroll steps ---------- */
const steps = [...document.querySelectorAll('.step')];
const tags = [...document.querySelectorAll('[data-show]')].map(el => ({ el, at: el.dataset.at && el.dataset.at.split(',').map(Number), show: el.dataset.show.split(',').map(Number) }));
const dayNum = document.getElementById('dayNum'), heldNum = document.getElementById('heldNum'), bankLabel = document.getElementById('bankLabel');
let step = -1, stepTime = 0, days = 0, ramp1 = 0, ramp3 = 0;

function currentStep() {
  const line = innerHeight * .55; let s = 0;
  for (const el of steps) if (el.getBoundingClientRect().top <= line) s = +el.dataset.step;
  return s;
}
function setStep(s, P) {
  if (s === step) return;
  const prev = step; step = s; stepTime = 0;
  for (const t of tags) t.el.classList.toggle('on', t.show.includes(s));
  bankLabel.classList.toggle('gone', s === 4);
  if (s === 4 && prev !== 4) snap(P);
  if (s !== 4) for (const f of fallen) f.landed || settle(f);
}

/* ---------- main loop ---------- */
let last = performance.now(), now = 0, running = true, lastTagCam = '';
function frame(ts) {
  const dt = Math.min(.05, (ts - last) / 1000); last = ts; now += dt; stepTime += dt;

  /* paths depend on pile levels, so compute them first */
  const P = {}, L = {};
  for (const k in STREAMS) { P[k] = STREAMS[k].pts(); L[k] = arcLen(P[k]); }
  setStep(currentStep(), P);

  /* targets for this step */
  const goDays = step >= 3 ? NUM.terms : step === 2 ? NUM.terms : 0;
  if (step === 2) days = reduce ? NUM.terms : Math.min(NUM.terms, days + dt * (stepTime < .6 ? 0 : 15));
  else days = step > 2 ? goDays : Math.max(0, days - dt * 90);
  if (step === 1) ramp1 = Math.min(1, ramp1 + dt * (stepTime < 1.4 ? 0 : 1 / 6)); else ramp1 = step > 1 ? 1 : Math.max(0, ramp1 - dt);
  if (step === 3) ramp3 = Math.min(1, ramp3 + dt * (stepTime < 1.6 ? 0 : 1 / 6)); else ramp3 = step > 3 ? 1 : Math.max(0, ramp3 - dt);
  if (reduce) { ramp1 = step >= 1 ? 1 : 0; ramp3 = step >= 3 ? 1 : 0; }
  const towerT = .04 + .24 * ramp1 + .6 * (days / NUM.terms);
  const factoryT = step === 4 ? .03 : .22 + .45 * ramp3;
  const tgt = { cust: step === 1 ? 1 : 0, bank: step === 3 ? 1 : 0 };
  const fxT = { ghost: step === 4 ? 1 : 0, red: step === 4 ? 1 : 0, held: step === 2 ? 1 : 0 };

  if (reduce) {
    pile.tower.x = towerT; pile.factory.x = factoryT;
    for (const k in fx) fx[k].x = fxT[k];
    for (const k in STREAMS) STREAMS[k].rate.x = tgt[k];
    parts.length = 0;
    for (const f of fallen) if (!f.landed) settle(f);
  } else {
    spring(pile.tower, towerT, dt, step === 2 ? 20 : 6);
    spring(pile.factory, factoryT, dt, 5);
    for (const k in fx) spring(fx[k], fxT[k], dt, 6, 1);
    for (const k in STREAMS) {
      const st = STREAMS[k];
      st.rate.x += (tgt[k] - st.rate.x) * Math.min(1, dt * 2.5);
      st.acc += st.rate.x * RATE * dt;
      while (st.acc >= 1) { st.acc -= 1; spawn(k); }
    }
  }

  /* camera eases to this step's framing */
  const c = cameraFor(Math.max(0, step));
  if (camSnap || reduce) { Object.assign(cam, c); camSnap = false; }
  else { const e = 1 - Math.exp(-dt * 2.6); cam.s += (c.s - cam.s) * e; cam.ox += (c.ox - cam.ox) * e; cam.oy += (c.oy - cam.oy) * e; }

  /* ---- paint ---- */
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const top = cam.oy, bot = cam.oy + VH * cam.s;
  if (top > 0) { const g = ctx.createLinearGradient(0, 0, 0, top + 2); g.addColorStop(0, '#88a9cb'); g.addColorStop(1, 'rgb(152,180,206)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, top + 2); }
  if (bot < H) { ctx.fillStyle = 'rgb(112,94,82)'; ctx.fillRect(0, bot - 2, W, H - bot + 2); }
  ctx.setTransform(cam.s * dpr, 0, 0, cam.s * dpr, cam.ox * dpr, cam.oy * dpr);
  if (street.complete && street.naturalWidth) ctx.drawImage(street, 0, 0, VW, VH);
  if (top > 0) { const g = ctx.createLinearGradient(0, 0, 0, 70); g.addColorStop(0, 'rgba(152,180,206,1)'); g.addColorStop(1, 'rgba(152,180,206,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, 70); }
  if (bot < H) { const g = ctx.createLinearGradient(0, VH - 50, 0, VH); g.addColorStop(0, 'rgba(112,94,82,0)'); g.addColorStop(1, 'rgba(112,94,82,1)'); ctx.fillStyle = g; ctx.fillRect(0, VH - 50, VW, 50); }

  drawPile('tower', now);
  drawPile('factory', now);
  drawGhost(fx.ghost.x);
  drawRed(fx.red.x);
  drawHeld(fx.held.x);
  if (reduce) { for (const k in STREAMS) if (STREAMS[k].rate.x > .5) drawStillStream(P[k], 1); }
  else drawStream(P, L, dt, now);
  drawFallen(dt, now, step === 4);

  /* ---- DOM tags follow the camera ---- */
  const key = cam.s.toFixed(4) + ',' + cam.ox.toFixed(1) + ',' + cam.oy.toFixed(1);
  if (key !== lastTagCam) {
    lastTagCam = key;
    for (const t of tags) if (t.at) t.el.style.transform = `translate3d(${(t.at[0] * cam.s + cam.ox).toFixed(1)}px,${(t.at[1] * cam.s + cam.oy).toFixed(1)}px,0) translate(-50%,-50%)`;
  }
  const d = Math.round(days);
  dayNum.textContent = 'Day ' + d;
  heldNum.textContent = '$' + Math.round(d * NUM.perDay) + 'm held';

  if (running) requestAnimationFrame(frame);
}

/* fill numbers in the tags from NUM */
for (const el of document.querySelectorAll('[data-n]')) {
  const k = el.dataset.n;
  el.textContent = k === 'net' ? (100 - NUM.feePct).toFixed(2) : NUM[k];
}

/* pause when the story is off screen or the tab is hidden */
function setRunning(on) { if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!on) running = false; }
let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(visible && !document.hidden); }).observe(stage);
document.addEventListener('visibilitychange', () => setRunning(visible && !document.hidden));
requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
})();
