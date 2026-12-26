/**
 * Bad trip: about one LSD tab in ten goes wrong. The trip starts like any other, then the colours drain
 * into blood red and the city fills up with things: shadow people with red eyes, crawlers with too many
 * legs, clusters of eyes that follow you, burning sigils, hands reaching in from the edges, whispers,
 * scratched runes, and small horrors floating past. The screen effect lives in the trip shader
 * (uniform bt, fed from game.badK); everything that moves is drawn here on the overlay.
 */
import { LW, LH } from './core';
import { HOOKS } from './story';
import type { Game } from './game';
import { Hi } from './ui';
import { sfx } from './sfx';

type Kind = 'shade' | 'crawler' | 'eyes' | 'sigil' | 'hands' | 'runes' | 'whisper' | 'floater';
interface Thing { k: Kind; x: number; y: number; t: number; life: number; seed: number; vx?: number; vy?: number; side?: number; n?: number; text?: string; s?: number }

const CHANCE = 0.1;
const WHISPERS = ['turn around', 'they know your name', 'MARS', 'it lives under the square', 'you never got off the bus', 'we are in the walls', 'don\'t look at the kiosk', 'he is behind you', 'stay', 'your skin is borrowed', 'nobody is coming', 'look up', 'it was never LSD', 'we see you'];
const B = { on: false, k: 0, things: [] as Thing[], hand: 1.5, spawn: 2, beat: 0, whisper: 4, drone: 0, scare: 14, said: 0, peak: 0 };
let prevL = 0;

const rnd = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function reset() { B.k = 0; B.things = []; B.hand = 1.5; B.spawn = 2; B.beat = 0; B.whisper = 4; B.drone = 0; B.scare = 14; B.said = 0; B.peak = 0; }

function playerScreen(g: Game) {
  const p = g.player as any; if (!p) return { x: LW / 2, y: LH / 2 };
  const q = g.pj(p.px + 8, p.py + 8, 10); return { x: q.x, y: q.y };
}

function floater(): Thing {
  const fromL = Math.random() < 0.5, sp = 14 + Math.random() * 22;
  return { k: 'floater', x: fromL ? -16 : LW + 16, y: 26 + Math.random() * (LH - 60), t: 0, life: (LW + 40) / sp, seed: Math.random() * 1000, vx: fromL ? sp : -sp, vy: (Math.random() - 0.5) * 6, n: Math.floor(Math.random() * 3), s: 0.7 + Math.random() * 0.6 };
}

function spawn(g: Game) {
  const pl = playerScreen(g), roll = Math.random(), seed = Math.random() * 1000;
  if (Math.random() < 0.25) { B.things.push(floater()); return; }
  const away = () => { for (let i = 0; i < 12; i++) { const x = 14 + Math.random() * (LW - 28), y = 22 + Math.random() * (LH - 40); if (Math.hypot(x - pl.x, y - pl.y) > 48) return { x, y }; } return { x: 20, y: 40 }; };
  let t: Thing;
  if (roll < 0.24) { const a = away(); t = { k: 'shade', x: a.x, y: a.y + 20, t: 0, life: 4 + Math.random() * 3, seed, s: 0.85 + Math.random() * 0.5 }; }
  else if (roll < 0.4) {
    const fromL = Math.random() < 0.5, y = 30 + Math.random() * (LH - 60), sp = 70 + Math.random() * 50;
    t = { k: 'crawler', x: fromL ? -20 : LW + 20, y, t: 0, life: 9, seed, vx: fromL ? sp : -sp, vy: (Math.random() - 0.5) * 30, s: 0.8 + Math.random() * 0.6 };
  }
  else if (roll < 0.56) { const a = away(); t = { k: 'eyes', x: a.x, y: a.y, t: 0, life: 5 + Math.random() * 2, seed, n: 3 + Math.floor(Math.random() * 5) }; }
  else if (roll < 0.7) { const under = Math.random() < 0.45, a = under ? { x: pl.x, y: pl.y + 4 } : away(); t = { k: 'sigil', x: a.x, y: a.y, t: 0, life: 6, seed, s: under ? 30 : 16 + Math.random() * 14 }; }
  else if (roll < 0.82) { t = { k: 'hands', x: 0, y: 0, t: 0, life: 5, seed, side: Math.floor(Math.random() * 4), n: 3 + Math.floor(Math.random() * 4) }; }
  else if (roll < 0.91) { const a = away(); t = { k: 'runes', x: a.x, y: a.y, t: 0, life: 5, seed, n: 4 + Math.floor(Math.random() * 5) }; }
  else { const a = away(); t = { k: 'whisper', x: a.x, y: a.y, t: 0, life: 3.2, seed, text: WHISPERS[Math.floor(Math.random() * WHISPERS.length)] }; sfx.play('whisper'); }
  B.things.push(t);
}

function tick(g: Game, dt: number) {
  const L = g.drugT.lsd, w = window as any;
  if (L > prevL + 5) { reset(); B.on = w.__badtrip !== undefined ? !!w.__badtrip : Math.random() < CHANCE; }   // a fresh tab
  prevL = L;
  if (!B.on) { B.k = 0; (g as any).badK = 0; return; }
  if (L <= 0) {
    B.on = false; B.things = []; (g as any).badK = 0;
    if (B.peak > 0.5) g.ui.toast('THE NIGHTMARE LETS GO. NEVER AGAIN. (PROBABLY.)');
    return;
  }
  const paused = g.ui.active || !!(g as any).pause || !!(g as any).peopleView || !!(g as any).mapView || !!(g as any).cine;
  const e = g.drugMax.lsd - L, target = ss(12, 30, e) * Math.min(1, L / 6);
  B.k += (target - B.k) * Math.min(1, dt * 1.5); B.peak = Math.max(B.peak, B.k); (g as any).badK = B.k;
  if (B.said === 0 && B.k > 0.12) { B.said = 1; g.ui.toast('SOMETHING IS WRONG'); sfx.play('drone'); }
  if (B.said === 1 && B.k > 0.6) { B.said = 2; g.ui.toast('BAD TRIP'); sfx.play('growl'); (g as any).shakeT = 0.5; }
  if (paused) return;
  const k = B.k;
  for (const t of B.things) { t.t += dt; if (t.k === 'floater') { if (t.t > 0) { t.x += t.vx! * dt; t.y += (t.vy! + Math.cos(t.t * 1.3 + t.seed) * 9) * dt; } continue; } if (t.vx) { t.x += t.vx * dt * (0.6 + 0.8 * Math.abs(Math.sin(t.t * 3 + t.seed))); t.y += (t.vy || 0) * dt; } }
  B.things = B.things.filter(t => t.t < t.life);
  if (k > 0.2) {
    B.spawn -= dt; if (B.spawn <= 0 && B.things.filter(q => q.k !== 'hands').length < 3 + Math.round(k * 5)) { spawn(g); B.spawn = (0.9 + Math.random() * 1.8) / (0.4 + k); }
    B.beat -= dt; if (B.beat <= 0 && k > 0.3) { sfx.play('heart'); B.beat = 1.25 - 0.45 * k; }
    B.drone -= dt; if (B.drone <= 0) { sfx.play('drone'); B.drone = 5 + Math.random() * 3; }
    B.whisper -= dt; if (B.whisper <= 0) { sfx.play('whisper'); B.whisper = 3 + Math.random() * 5; }
  }
  // hands: their own clock, often, many arms at once, sometimes from two sides
  B.hand -= dt;
  if (B.hand <= 0 && k > 0.2) {
    const sides = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, Math.random() < 0.4 ? 2 : 1);
    for (const sd of sides) B.things.push({ k: 'hands', x: 0, y: 0, t: 0, life: 4 + Math.random() * 2.5, seed: Math.random() * 1000, side: sd, n: 4 + Math.floor(Math.random() * 4) });
    B.hand = (1.6 + Math.random() * 2.2) / (0.4 + k * 0.8);
  }
  B.scare -= dt;
  if (B.scare <= 0 && k > 0.6 && g.scene === 'world') {   // now and then a few of them drift past together
    const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const f = floater(); f.t = -i * (0.4 + Math.random() * 0.8); f.life -= f.t; B.things.push(f); }
    B.scare = 9 + Math.random() * 12; sfx.play('whisper');
  }
}

// ---------------------------------------------------------------- drawing
type G = CanvasRenderingContext2D;
const glow = (c: G, col: string, px: number) => { c.shadowColor = col; c.shadowBlur = px * c.getTransform().a; };

/** a made-up rune: a few strokes on a 3x3 grid plus a hook or a dot */
function rune(c: G, x: number, y: number, s: number, seed: number) {
  const P = (i: number) => [x + ((i % 3) - 1) * s * 0.5, y + (Math.floor(i / 3) - 1) * s * 0.5];
  c.beginPath();
  const n = 3 + Math.floor(rnd(seed) * 2);
  for (let i = 0; i < n; i++) { const a = P(Math.floor(rnd(seed + i * 3.1) * 9)), b = P(Math.floor(rnd(seed + i * 7.7) * 9)); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  const h = rnd(seed + 9);
  if (h < 0.4) { c.moveTo(x + s * 0.18, y - s * 0.5); c.arc(x, y - s * 0.5, s * 0.18, 0, Math.PI * 2); }
  else if (h < 0.7) { c.moveTo(x - s * 0.5, y + s * 0.5); c.quadraticCurveTo(x - s * 0.7, y + s * 0.8, x - s * 0.3, y + s * 0.75); }
  c.stroke();
}

/** a red back-light along an outline: gives the black shapes volume against the street */
const rim = (c: G, p: Path2D, a = 0.55, w = 0.5) => { c.save(); c.strokeStyle = `rgba(215,25,35,${a})`; c.lineWidth = w; glow(c, '#ff1020', 2.5); c.stroke(p); c.restore(); };
/** soft dark smoke puff */
const puff = (c: G, x: number, y: number, r: number, a: number, col = '20,4,12') => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
/** a glowing eye dot with a tiny white glint */
const ember = (c: G, x: number, y: number, r: number, col = '#ff2a1a') => { c.save(); glow(c, '#ff0000', 3); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore(); c.fillStyle = 'rgba(255,230,210,0.9)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2); c.fill(); };
/** a limb from a to b bending at a joint, thick to thin, with a lighter core for roundness */
function limb(c: G, ax: number, ay: number, jx: number, jy: number, bx: number, by: number, w0: number, w1: number) {
  c.strokeStyle = '#050103'; c.lineWidth = w0; c.beginPath(); c.moveTo(ax, ay); c.lineTo(jx, jy); c.stroke();
  c.lineWidth = w1; c.beginPath(); c.moveTo(jx, jy); c.lineTo(bx, by); c.stroke();
  c.strokeStyle = 'rgba(48,12,22,0.9)'; c.lineWidth = w0 * 0.35; c.beginPath(); c.moveTo(ax - 0.2, ay - 0.2); c.lineTo(jx - 0.2, jy - 0.2); c.stroke();
  c.lineWidth = w1 * 0.35; c.beginPath(); c.moveTo(jx - 0.2, jy - 0.2); c.lineTo(bx - 0.2, by - 0.2); c.stroke();
  c.fillStyle = '#0a0205'; c.beginPath(); c.arc(jx, jy, w0 * 0.55, 0, Math.PI * 2); c.fill();
}
/** bony fingers with pale claws */
function claw(c: G, hx: number, hy: number, ang: number, len: number, curl: number, s: number, n = 4) {
  for (let f = 0; f < n; f++) {
    const fa = ang + (f - (n - 1) / 2) * 0.3, l1 = len * (f === 0 ? 0.65 : 1), jx = hx + Math.cos(fa) * l1, jy = hy + Math.sin(fa) * l1, fa2 = fa + curl, tx = jx + Math.cos(fa2) * l1 * 0.8, ty = jy + Math.sin(fa2) * l1 * 0.8;
    c.strokeStyle = '#060104'; c.lineWidth = 0.75 * s; c.beginPath(); c.moveTo(hx, hy); c.lineTo(jx, jy); c.lineTo(tx, ty); c.stroke();
    c.fillStyle = '#0d0307'; c.beginPath(); c.arc(jx, jy, 0.45 * s, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#cdbd9c'; c.lineWidth = 0.4 * s; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + Math.cos(fa2 + curl) * 1.3 * s, ty + Math.sin(fa2 + curl) * 1.3 * s); c.stroke();
  }
}

function shade(c: G, t: Thing, a: number, pl: { x: number; y: number }) {
  const s = t.s || 1, x = t.x, y = t.y, T = t.t, tw = Math.sin(T * 23 + t.seed) > 0.93 ? 0.3 : 1;   // twitch: it skips frames
  const H = 54 * s, head = Math.sin(T * 1.3 + t.seed) * 0.12 + (rnd(Math.floor(T * 4) + t.seed) > 0.9 ? 0.5 : 0);
  c.globalAlpha = a * tw; c.lineCap = 'round'; c.lineJoin = 'round';
  puff(c, x, y, 18 * s, 0.7, '0,0,0');
  // smoke coming off it
  for (let i = 0; i < 6; i++) { const ph = (T * 0.45 + i / 6) % 1; puff(c, x + Math.sin(i * 2.3 + T * 0.8) * 5 * s, y - H * (0.35 + ph * 0.6), (2 + ph * 6) * s, (1 - ph) * 0.35); }
  // body: too tall, ribcage, pinched waist, legs dissolving into mist
  const body = new Path2D();
  body.moveTo(x - 4 * s, y - H * 0.8); body.quadraticCurveTo(x - 7 * s, y - H * 0.7, x - 4.6 * s, y - H * 0.58); body.quadraticCurveTo(x - 2.2 * s, y - H * 0.47, x - 3 * s, y - H * 0.4);
  body.lineTo(x - 3.4 * s, y); body.lineTo(x - 1 * s, y); body.lineTo(x - 0.5 * s, y - H * 0.3); body.lineTo(x + 0.5 * s, y - H * 0.3); body.lineTo(x + 1 * s, y); body.lineTo(x + 3.4 * s, y);
  body.lineTo(x + 3 * s, y - H * 0.4); body.quadraticCurveTo(x + 2.2 * s, y - H * 0.47, x + 4.6 * s, y - H * 0.58); body.quadraticCurveTo(x + 7 * s, y - H * 0.7, x + 4 * s, y - H * 0.8); body.closePath();
  const bg = c.createLinearGradient(x - 6 * s, 0, x + 6 * s, 0); bg.addColorStop(0, '#2a0a16'); bg.addColorStop(0.35, '#070105'); bg.addColorStop(0.7, '#050103'); bg.addColorStop(1, '#1c0610');
  c.fillStyle = bg; c.fill(body);
  const fade = c.createLinearGradient(0, y - H * 0.25, 0, y); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,0.55)'); c.fillStyle = fade; c.fill(body);
  c.strokeStyle = 'rgba(90,18,30,0.45)'; c.lineWidth = 0.35 * s;   // ribs showing through
  for (let i = 0; i < 4; i++) { const ry = y - H * (0.74 - i * 0.045); c.beginPath(); c.moveTo(x - 3.6 * s + i * 0.3 * s, ry + 1.2 * s); c.quadraticCurveTo(x, ry - 0.6 * s, x + 3.6 * s - i * 0.3 * s, ry + 1.2 * s); c.stroke(); }
  c.beginPath(); c.moveTo(x, y - H * 0.79); c.lineTo(x, y - H * 0.5); c.stroke();
  rim(c, body, 0.5, 0.45 * s);
  // arms hanging past the knees, elbows and claws
  for (const sd of [-1, 1]) {
    const sx = x + sd * 4.6 * s, sy = y - H * 0.77, sway = Math.sin(T * 0.9 + sd + t.seed) * 2 * s;
    const ex = sx + sd * 3.4 * s + sway * 0.4, ey = y - H * 0.5, hx = sx + sd * 2.6 * s + sway, hy = y - H * 0.16;
    limb(c, sx, sy, ex, ey, hx, hy, 1.9 * s, 1.3 * s);
    c.fillStyle = '#070104'; c.beginPath(); c.ellipse(hx, hy + 0.8 * s, 1.1 * s, 1.5 * s, 0, 0, Math.PI * 2); c.fill();
    claw(c, hx, hy + 1.5 * s, Math.PI / 2 + sd * 0.15, 3.6 * s, sd * 0.35, s);
  }
  // head on a long neck, tilted: an elongated skull, hollow sockets, a mouth that's slightly open
  const nx = x + Math.sin(head) * 6 * s, ny = y - H * 0.95;
  limb(c, x, y - H * 0.8, (x + nx) / 2, (y - H * 0.8 + ny) / 2, nx, ny, 1.7 * s, 1.5 * s);
  c.save(); c.translate(nx, ny - 3.8 * s); c.rotate(head);
  const hp = new Path2D(); hp.moveTo(0, -5.4 * s); hp.bezierCurveTo(3.8 * s, -5.4 * s, 3.8 * s, 1 * s, 1.6 * s, 4.6 * s); hp.lineTo(-1.6 * s, 4.6 * s); hp.bezierCurveTo(-3.8 * s, 1 * s, -3.8 * s, -5.4 * s, 0, -5.4 * s);
  const hg = c.createRadialGradient(-1.2 * s, -2.6 * s, 0.3 * s, 0, 0, 6 * s); hg.addColorStop(0, '#34101c'); hg.addColorStop(0.5, '#0a0206'); hg.addColorStop(1, '#030001');
  c.fillStyle = hg; c.fill(hp); rim(c, hp, 0.45, 0.4 * s);
  const dx = Math.max(-1, Math.min(1, (pl.x - nx) / 60)) * 0.6 * s;
  c.fillStyle = '#000'; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 1.35 * s, -0.6 * s, 1.15 * s, 1.5 * s, sd * 0.3, 0, Math.PI * 2); c.fill(); }
  ember(c, -1.35 * s + dx, -0.4 * s, 0.6 * s); ember(c, 1.35 * s + dx, -0.4 * s, 0.6 * s);
  c.fillStyle = '#000'; c.beginPath(); c.ellipse(0, 2.9 * s, 1.2 * s, 0.6 * s + Math.abs(Math.sin(T * 0.7)) * 0.5 * s, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#8c7c62'; c.lineWidth = 0.25 * s; c.beginPath(); for (let i = 0; i <= 5; i++) c.lineTo(-1 * s + i * 0.4 * s, 2.6 * s + (i % 2) * 0.45 * s); c.stroke();
  c.restore();
}

function crawler(c: G, t: Thing, a: number) {
  const s = t.s || 1, x = t.x, y = t.y, dir = Math.sign(t.vx || 1), ph = t.t * 18;
  c.globalAlpha = a; c.lineCap = 'round'; c.lineJoin = 'round';
  puff(c, x, y + 4 * s, 13 * s, 0.4, '0,0,0');
  for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {   // eight legs: thick hairy femur, thin tibia, joint knobs
    const bx = x + (i - 1.5) * 2.6 * s * dir, by = y, sw = Math.sin(ph + i * 1.6 + (sd > 0 ? Math.PI : 0)) * 2.5 * s;
    const kx = bx + (i - 1.5) * 3 * s * dir + sw, ky = by + sd * 7 * s - 4 * s, fx = kx + (i - 1.5) * 2 * s * dir + sw * 0.5, fy = by + sd * 9 * s + 3 * s;
    limb(c, bx, by, kx, ky, fx, fy, 1.2 * s, 0.6 * s);
    c.strokeStyle = '#0a0205'; c.lineWidth = 0.25 * s;
    for (let h = 1; h <= 3; h++) { const hx = bx + (kx - bx) * h / 4, hy = by + (ky - by) * h / 4; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + (sd > 0 ? 0.8 : -0.8) * s, hy - 0.9 * s); c.stroke(); }
  }
  // abdomen: glossy, banded
  const ax = x - dir * 3.4 * s, ab = new Path2D(); ab.ellipse(ax, y, 7.2 * s, 4.8 * s, 0, 0, Math.PI * 2);
  const ag = c.createRadialGradient(ax + 1.5 * s, y - 2 * s, 0.4 * s, ax, y, 7.5 * s); ag.addColorStop(0, '#5a1420'); ag.addColorStop(0.45, '#1a0509'); ag.addColorStop(1, '#040102');
  c.fillStyle = ag; c.fill(ab);
  c.save(); c.clip(ab); c.strokeStyle = 'rgba(150,16,26,0.55)'; c.lineWidth = 0.5 * s;
  for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(ax + i * 2.6 * s, y, 1.2 * s, 5 * s, 0, -Math.PI / 2, Math.PI / 2, dir < 0); c.stroke(); }
  c.restore();
  c.fillStyle = 'rgba(255,220,220,0.28)'; c.beginPath(); c.ellipse(ax + 1 * s, y - 2.8 * s, 2.2 * s, 0.8 * s, -0.2, 0, Math.PI * 2); c.fill();
  rim(c, ab, 0.45, 0.4 * s);
  // head with fangs and a cluster of eyes
  const hx = x + dir * 4.6 * s, hd = new Path2D(); hd.ellipse(hx, y - 0.5 * s, 3.8 * s, 3.1 * s, 0, 0, Math.PI * 2);
  const hg = c.createRadialGradient(hx, y - 2 * s, 0.2 * s, hx, y, 4 * s); hg.addColorStop(0, '#40101a'); hg.addColorStop(1, '#050102');
  c.fillStyle = hg; c.fill(hd); rim(c, hd, 0.4, 0.35 * s);
  c.strokeStyle = '#c4b292'; c.lineWidth = 0.55 * s; const fo = Math.sin(ph * 0.5) * 0.4;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(hx + dir * 3 * s, y + sd * 1 * s); c.quadraticCurveTo(hx + dir * 5.4 * s, y + sd * (1.6 + fo) * s, hx + dir * 4.6 * s, y + sd * (0.2 + fo) * s); c.stroke(); }
  for (let i = 0; i < 6; i++) ember(c, hx + dir * (0.8 + (i % 3) * 1.1) * s, y - 2 * s + Math.floor(i / 3) * 1.3 * s + (i % 2) * 0.3 * s, (i < 2 ? 0.55 : 0.38) * s);
}

function eyes(c: G, t: Thing, a: number, pl: { x: number; y: number }) {
  const n = t.n || 4;
  for (let i = 0; i < n; i++) {
    const ex = t.x + (rnd(t.seed + i) - 0.5) * 34, ey = t.y + (rnd(t.seed + i * 2.3) - 0.5) * 18, w = 4 + rnd(t.seed + i * 5.1) * 5;
    const open0 = ss(0.2 + i * 0.25, 0.8 + i * 0.25, t.t) * (1 - ss(t.life - 0.8, t.life, t.t));
    const blink = Math.sin(t.t * 1.7 + i * 2.1) > 0.97 ? 0.1 : 1, open = open0 * blink;
    c.globalAlpha = a;
    // the flesh it opens in: a bulging, wet wound in the ground
    const fl = c.createRadialGradient(ex, ey, w * 0.6, ex, ey, w * 1.7); fl.addColorStop(0, 'rgba(70,8,16,0.9)'); fl.addColorStop(0.6, 'rgba(40,4,10,0.6)'); fl.addColorStop(1, 'rgba(20,0,4,0)');
    c.fillStyle = fl; c.beginPath(); c.ellipse(ex, ey, w * 1.7, w * 1.1, 0, 0, Math.PI * 2); c.fill();
    if (open < 0.03) { c.strokeStyle = 'rgba(10,0,2,0.9)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(ex - w, ey); c.quadraticCurveTo(ex, ey + 0.8, ex + w, ey); c.stroke(); continue; }
    const h = w * 0.55 * open, lid = new Path2D();
    lid.moveTo(ex - w, ey); lid.quadraticCurveTo(ex, ey - h * 1.6, ex + w, ey); lid.quadraticCurveTo(ex, ey + h * 1.6, ex - w, ey); lid.closePath();
    c.save(); c.fillStyle = '#e8dcc0'; c.fill(lid); c.clip(lid);
    const sh = c.createRadialGradient(ex, ey, w * 0.2, ex, ey, w * 1.05); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(90,40,30,0.55)'); c.fillStyle = sh; c.fillRect(ex - w, ey - h * 1.6, w * 2, h * 3.2);
    c.strokeStyle = 'rgba(190,20,20,0.7)'; c.lineWidth = 0.3;   // veins, forked
    for (let v = 0; v < 6; v++) { const vs = rnd(t.seed + i * 11 + v) * Math.PI * 2, mx = ex + Math.cos(vs) * w * 0.7, my = ey + Math.sin(vs) * h * 0.6; c.beginPath(); c.moveTo(ex + Math.cos(vs) * w, ey + Math.sin(vs) * h); c.lineTo(mx, my); c.lineTo(mx + Math.cos(vs + 0.8) * w * 0.15, my + Math.sin(vs + 0.8) * h * 0.2); c.moveTo(mx, my); c.lineTo(ex + Math.cos(vs - 0.2) * w * 0.45, ey + Math.sin(vs - 0.2) * h * 0.4); c.stroke(); }
    const lx = ex + Math.max(-1, Math.min(1, (pl.x - ex) / 50)) * w * 0.35, ly = ey + Math.max(-1, Math.min(1, (pl.y - ey) / 50)) * h * 0.3, R = w * 0.42;
    const ir = c.createRadialGradient(lx, ly, R * 0.15, lx, ly, R); ir.addColorStop(0, '#ff6a2a'); ir.addColorStop(0.45, '#c8101c'); ir.addColorStop(1, '#4a0006');
    c.save(); glow(c, '#ff0000', 2); c.fillStyle = ir; c.beginPath(); c.arc(lx, ly, R, 0, Math.PI * 2); c.fill(); c.restore();
    c.strokeStyle = 'rgba(60,0,6,0.6)'; c.lineWidth = 0.18; for (let r = 0; r < 12; r++) { const an = r / 12 * Math.PI * 2; c.beginPath(); c.moveTo(lx + Math.cos(an) * R * 0.3, ly + Math.sin(an) * R * 0.3); c.lineTo(lx + Math.cos(an) * R * 0.95, ly + Math.sin(an) * R * 0.95); c.stroke(); }
    c.fillStyle = '#050000'; c.beginPath(); c.ellipse(lx, ly, w * 0.08, w * 0.34, 0, 0, Math.PI * 2); c.fill();
    const top = c.createLinearGradient(0, ey - h * 1.2, 0, ey); top.addColorStop(0, 'rgba(30,0,4,0.75)'); top.addColorStop(1, 'rgba(30,0,4,0)'); c.fillStyle = top; c.fillRect(ex - w, ey - h * 1.6, w * 2, h * 1.6);   // the lid's shadow
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(lx + w * 0.15, ly - w * 0.15, w * 0.09, w * 0.06, -0.5, 0, Math.PI * 2); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(25,0,4,0.95)'; c.lineWidth = 0.9; c.stroke(lid);
    c.strokeStyle = 'rgba(160,30,40,0.5)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(ex - w * 0.9, ey - h * 0.2); c.quadraticCurveTo(ex, ey - h * 1.85, ex + w * 0.9, ey - h * 0.2); c.stroke();   // wet lid edge
  }
}

function sigil(c: G, t: Thing, a: number) {
  const R = t.s || 24, x = t.x, y = t.y, draw = ss(0, 1.6, t.t), rot = t.t * 0.35 * (rnd(t.seed) > 0.5 ? 1 : -1), pulse = 0.75 + 0.25 * Math.sin(t.t * 5.4);
  // embers rising off the lines (drawn upright, not squashed)
  c.save(); c.globalAlpha = a * draw;
  for (let i = 0; i < 12; i++) { const ph = (t.t * 0.6 + rnd(t.seed + i)) % 1, an = rnd(t.seed + i * 3) * Math.PI * 2, ex = x + Math.cos(an) * R * 0.9 + Math.sin(ph * 6 + i) * 1.5, ey = y + Math.sin(an) * R * 0.5 - ph * 22; c.globalAlpha = a * draw * (1 - ph); ember(c, ex, ey, 0.35 + rnd(i) * 0.3, i % 3 ? '#ff4a1a' : '#ffa040'); }
  c.restore();
  c.save(); c.translate(x, y); c.scale(1, 0.55);   // lying on the ground
  c.globalAlpha = a;
  const gl = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.15); gl.addColorStop(0, `rgba(255,30,10,${0.18 * pulse})`); gl.addColorStop(0.85, `rgba(200,10,10,${0.1 * pulse})`); gl.addColorStop(1, 'rgba(200,10,10,0)');
  c.fillStyle = gl; c.beginPath(); c.arc(0, 0, R * 1.15, 0, Math.PI * 2); c.fill();
  c.globalAlpha = a * pulse; c.lineCap = 'round';
  const ring = (w: number, col: string, blur: number) => {
    c.strokeStyle = col; c.lineWidth = w; glow(c, '#ff0a00', blur);
    c.beginPath(); c.arc(0, 0, R, rot, rot + Math.PI * 2 * draw); c.stroke();
    c.beginPath(); c.arc(0, 0, R * 0.82, -rot, -rot + Math.PI * 2 * draw); c.stroke();
    const N = 7, pts: [number, number][] = []; for (let i = 0; i <= N; i++) { const an = rot + (i * 3 % N) / N * Math.PI * 2 - Math.PI / 2; pts.push([Math.cos(an) * R * 0.8, Math.sin(an) * R * 0.8]); }
    c.beginPath(); const m = Math.floor(N * draw); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= m; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
  };
  ring(1.6, 'rgba(160,10,10,0.55)', 6); ring(0.7, 'rgba(255,90,40,0.95)', 2);   // a hot core inside a wider glow, like burnt into the ground
  if (draw > 0.6) {
    c.strokeStyle = 'rgba(240,40,25,0.95)'; c.lineWidth = 0.6; glow(c, '#ff0a00', 3);
    for (let i = 0; i < 12; i++) { const an = -rot * 0.5 + i / 12 * Math.PI * 2; c.save(); c.translate(Math.cos(an) * R * 0.91, Math.sin(an) * R * 0.91); c.rotate(an + Math.PI / 2); rune(c, 0, 0, R * 0.12, t.seed + i * 13); c.restore(); }
    c.beginPath(); c.moveTo(-R * 0.22, 0); c.quadraticCurveTo(0, -R * 0.2, R * 0.22, 0); c.quadraticCurveTo(0, R * 0.2, -R * 0.22, 0); c.stroke();
    c.fillStyle = 'rgba(255,120,60,0.95)'; c.beginPath(); c.ellipse(0, 0, R * 0.03, R * 0.1, 0, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function hands(c: G, t: Thing, a: number, pl: { x: number; y: number }) {
  const n = t.n || 2, side = t.side || 0;
  c.globalAlpha = a; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n + (rnd(t.seed + i) - 0.5) * 0.6 / n, d0 = rnd(t.seed + i * 9.3) * 0.9, reach = ss(d0, d0 + 1.6, t.t) * (1 - ss(t.life - 1.2 + d0 * 0.5, t.life, t.t)); if (reach <= 0) continue;
    const bx = side === 0 || side === 3 ? LW * (0.08 + f * 0.84) : side === 1 ? -4 : LW + 4, by = side === 0 ? LH + 4 : side === 3 ? -4 : LH * (0.12 + f * 0.8);
    const L = (36 + rnd(t.seed + i * 3) * 30) * reach, ang = Math.atan2(pl.y - by, pl.x - bx) + (rnd(t.seed + i * 7) - 0.5) * 0.7 + Math.sin(t.t * 1.3 + i) * 0.08;
    const hx = bx + Math.cos(ang) * L, hy = by + Math.sin(ang) * L, mx = bx + Math.cos(ang + 0.25) * L * 0.5, my = by + Math.sin(ang + 0.25) * L * 0.5;
    const arm = new Path2D(); arm.moveTo(bx, by); arm.quadraticCurveTo(mx, my, hx, hy);
    c.strokeStyle = '#040102'; c.lineWidth = 4; c.stroke(arm);   // a thin, sinewy arm: dark edge, lighter core, red rim
    c.strokeStyle = '#1e0810'; c.lineWidth = 1.8; c.save(); c.translate(-0.4, -0.4); c.stroke(arm); c.restore();
    c.strokeStyle = 'rgba(110,10,22,0.7)'; c.lineWidth = 0.3;   // a vein along it
    c.beginPath(); for (let k = 0; k <= 10; k++) { const u = k / 10, px = (1 - u) * (1 - u) * bx + 2 * (1 - u) * u * mx + u * u * hx, py = (1 - u) * (1 - u) * by + 2 * (1 - u) * u * my + u * u * hy; c.lineTo(px + Math.sin(u * 20 + i) * 0.6, py + Math.cos(u * 17) * 0.6); } c.stroke();
    c.save(); c.strokeStyle = 'rgba(215,25,35,0.4)'; c.lineWidth = 0.4; glow(c, '#ff1020', 2); c.translate(0.9, 0.9); c.stroke(arm); c.restore();
    c.fillStyle = '#060103'; c.beginPath(); c.ellipse(hx, hy, 2.8, 2.2, ang, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(40,10,18,0.9)'; c.beginPath(); c.ellipse(hx - 0.4, hy - 0.4, 1.3, 0.9, ang, 0, Math.PI * 2); c.fill();
    claw(c, hx, hy, ang, 6, (0.4 + 0.35 * Math.sin(t.t * 2.2 + i)) * 0.8, 1, 5);
  }
}

function runes(c: G, t: Thing, a: number) {
  const n = t.n || 5, sz = 6;
  c.save(); c.globalAlpha = a * (0.65 + 0.35 * Math.sin(t.t * 7 + t.seed)); c.strokeStyle = 'rgba(210,15,20,0.9)'; glow(c, '#ff0000', 2.5); c.lineWidth = 0.7; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const shown = ss(i * 0.18, i * 0.18 + 0.3, t.t); if (shown <= 0) continue;
    const rx = t.x + (i - n / 2) * sz * 1.25, ry = t.y + Math.sin(i * 1.7 + t.seed) * 2;
    rune(c, rx, ry, sz, t.seed + i * 17);
    const drip = Math.min(1, t.t * 0.4) * (3 + rnd(t.seed + i) * 6);   // they bleed
    c.beginPath(); c.moveTo(rx + (rnd(t.seed + i * 2) - 0.5) * sz * 0.6, ry + sz * 0.5); c.lineTo(rx + (rnd(t.seed + i * 2) - 0.5) * sz * 0.6, ry + sz * 0.5 + drip); c.stroke();
  }
  c.restore();
}

/** small things that float past: a tattered wraith, an eye with dangling tentacles, a little winged imp */
function floaterDraw(c: G, t: Thing, a: number) {
  if (t.t < 0) return;
  const s = t.s || 1, x = t.x, y = t.y + Math.sin(t.t * 2.2 + t.seed) * 3, dir = Math.sign(t.vx || 1), T = t.t, flick = rnd(Math.floor(T * 6) + t.seed) > 0.94 ? 0.35 : 1;
  c.globalAlpha = a * 0.9 * flick; c.lineCap = 'round'; c.lineJoin = 'round';
  puff(c, x, t.y + 16 * s, 7 * s, 0.35, '0,0,0');   // its shadow on the ground far below
  if (t.n === 0) {   // wraith: a hooded rag of smoke, tatters streaming behind, a red glow inside the hood
    for (let i = 0; i < 3; i++) { const ph = (T * 0.8 + i / 3) % 1; puff(c, x - dir * (6 + ph * 14) * s, y + (2 + Math.sin(T * 3 + i) * 2) * s, (2 + ph * 4) * s, (1 - ph) * 0.3); }
    const cl = new Path2D(); cl.moveTo(x, y - 8.5 * s);
    cl.bezierCurveTo(x + 6.5 * s, y - 8 * s, x + 6 * s, y - 2 * s, x + 5.2 * s, y + 1 * s);
    for (let i = 0; i <= 7; i++) { const u = i / 7, tx = x + (5.2 - u * 10.4) * s - dir * u * 7 * s, ty = y + (5 + Math.sin(T * 6 + i * 1.7) * 2.4 + (i % 2) * 3.5) * s; cl.lineTo(tx, ty); }
    cl.bezierCurveTo(x - 6 * s, y - 2 * s, x - 6.5 * s, y - 8 * s, x, y - 8.5 * s);
    const cg = c.createLinearGradient(0, y - 8.5 * s, 0, y + 9 * s); cg.addColorStop(0, '#2a0c18'); cg.addColorStop(0.5, '#0c0308'); cg.addColorStop(1, 'rgba(12,3,8,0.15)');
    c.fillStyle = cg; c.fill(cl);
    c.strokeStyle = 'rgba(60,14,26,0.6)'; c.lineWidth = 0.3 * s;   // folds in the cloth
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + (i - 1) * 2.2 * s, y - 2 * s); c.quadraticCurveTo(x + (i - 1) * 2.6 * s - dir * 1.5 * s, y + 3 * s, x + (i - 1) * 2 * s - dir * 3 * s, y + 7 * s); c.stroke(); }
    rim(c, cl, 0.4, 0.4 * s);
    c.strokeStyle = 'rgba(12,3,8,0.55)'; c.lineWidth = 0.5 * s;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - dir * 2 * s, y + 6 * s); c.quadraticCurveTo(x - dir * (8 + i * 3) * s, y + (8 + Math.sin(T * 4 + i) * 3) * s, x - dir * (14 + i * 4) * s, y + (5 + i * 2) * s); c.stroke(); }
    const hood = c.createRadialGradient(x + dir * s, y - 3.6 * s, 0.2 * s, x + dir * s, y - 3.6 * s, 3.6 * s); hood.addColorStop(0, 'rgba(120,8,12,0.9)'); hood.addColorStop(0.45, '#050001'); hood.addColorStop(1, '#000');
    c.fillStyle = hood; c.beginPath(); c.ellipse(x + dir * 1 * s, y - 3.5 * s, 2.9 * s, 3.3 * s, 0, 0, Math.PI * 2); c.fill();
    ember(c, x + dir * 0.1 * s, y - 4 * s, 0.5 * s); ember(c, x + dir * 2.1 * s, y - 4 * s, 0.5 * s);
    c.strokeStyle = '#070104'; c.lineWidth = 0.6 * s; c.beginPath(); c.moveTo(x + dir * 4 * s, y - 1 * s); c.quadraticCurveTo(x + dir * 7 * s, y + 0.5 * s, x + dir * 8 * s, y + 2.5 * s); c.stroke();   // a reaching bony arm
    claw(c, x + dir * 8 * s, y + 2.5 * s, dir > 0 ? 0.6 : Math.PI - 0.6, 1.6 * s, 0.6 * dir, 0.7 * s, 3);
  } else if (t.n === 1) {   // eye jelly: a see-through fleshy bell with glowing veins, one big eye, tentacles with suckers
    for (let i = 0; i < 6; i++) {
      const bx = x + (i - 2.5) * 1.5 * s, tl = (12 + (i % 3) * 2) * s, tp = new Path2D();
      tp.moveTo(bx, y + 2 * s); tp.bezierCurveTo(bx + Math.sin(T * 3 + i) * 2.5 * s, y + 6 * s, bx - Math.sin(T * 3.4 + i * 1.3) * 2.5 * s, y + 9 * s, bx + Math.sin(T * 2.6 + i * 0.7) * 2 * s, y + tl);
      c.strokeStyle = 'rgba(40,4,10,0.95)'; c.lineWidth = 0.9 * s; c.stroke(tp);
      c.strokeStyle = 'rgba(150,30,50,0.7)'; c.lineWidth = 0.35 * s; c.stroke(tp);
      c.fillStyle = 'rgba(200,120,120,0.6)'; for (let k = 1; k <= 3; k++) { c.beginPath(); c.arc(bx + Math.sin(T * 3 + i + k) * 1.4 * s, y + (2 + k * 2.6) * s, 0.25 * s, 0, Math.PI * 2); c.fill(); }
    }
    const pul = 1 + Math.sin(T * 4 + t.seed) * 0.06, bell = new Path2D();
    bell.ellipse(x, y - 1 * s, 6.2 * s * pul, 5.2 * s / pul, 0, Math.PI, 0); bell.lineTo(x + 6.2 * s, y + 2 * s);
    for (let i = 0; i <= 6; i++) bell.lineTo(x + (6.2 - i * 2.07) * s, y + (2 + (i % 2) * 1.4) * s);   // frilled rim
    bell.closePath();
    const bg = c.createRadialGradient(x - 1.5 * s, y - 3.5 * s, 0.5 * s, x, y, 7 * s); bg.addColorStop(0, 'rgba(210,70,90,0.75)'); bg.addColorStop(0.5, 'rgba(110,14,32,0.85)'); bg.addColorStop(1, 'rgba(36,3,10,0.95)');
    c.fillStyle = bg; c.fill(bell);
    c.save(); c.clip(bell); c.strokeStyle = 'rgba(255,60,50,0.75)'; c.lineWidth = 0.3 * s; glow(c, '#ff2020', 1.5);
    for (let v = 0; v < 7; v++) { const an = Math.PI + (v + 0.5) / 7 * Math.PI; c.beginPath(); c.moveTo(x, y + 1 * s); c.quadraticCurveTo(x + Math.cos(an + 0.3) * 3 * s, y - 1 * s + Math.sin(an + 0.3) * 2.6 * s, x + Math.cos(an) * 6 * s, y - 1 * s + Math.sin(an) * 5 * s); c.stroke(); }
    c.restore(); rim(c, bell, 0.35, 0.35 * s);
    c.fillStyle = 'rgba(255,230,230,0.3)'; c.beginPath(); c.ellipse(x - 2.2 * s, y - 4.4 * s, 1.6 * s, 0.7 * s, -0.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e6d8b8'; c.beginPath(); c.arc(x, y - 1 * s, 3 * s, 0, Math.PI * 2); c.fill();
    const blink = Math.sin(T * 1.9 + t.seed) > 0.96;
    if (!blink) {
      const ix = x + dir * 0.6 * s, ir = c.createRadialGradient(ix, y - 1 * s, 0.2 * s, ix, y - 1 * s, 1.8 * s); ir.addColorStop(0, '#ff7030'); ir.addColorStop(0.5, '#c0101a'); ir.addColorStop(1, '#3a0004');
      c.save(); glow(c, '#ff0000', 2); c.fillStyle = ir; c.beginPath(); c.arc(ix, y - 1 * s, 1.8 * s, 0, Math.PI * 2); c.fill(); c.restore();
      c.fillStyle = '#000'; c.beginPath(); c.ellipse(ix, y - 1 * s, 0.35 * s, 1.3 * s, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(ix + 0.6 * s, y - 1.7 * s, 0.3 * s, 0, Math.PI * 2); c.fill();
    } else { c.fillStyle = '#5a0a18'; c.beginPath(); c.arc(x, y - 1 * s, 3.1 * s, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(30,2,6,0.9)'; c.lineWidth = 0.4 * s; c.beginPath(); c.arc(x, y - 1 * s, 3 * s, 0, Math.PI * 2); c.stroke();
  } else {   // imp: horned, grinning, on veined bat wings, a spade tail
    const flap = Math.sin(T * 14 + t.seed);
    for (const sd of [-1, 1]) {
      const wy = y - 1 * s - flap * 4 * s, wing = new Path2D();
      wing.moveTo(x + sd * 2 * s, y - 1 * s); wing.lineTo(x + sd * 6 * s, wy - 3 * s); wing.lineTo(x + sd * 11 * s, wy - 1 * s);
      wing.quadraticCurveTo(x + sd * 10 * s, wy + 1 * s, x + sd * 9 * s, wy + 1.8 * s); wing.quadraticCurveTo(x + sd * 8.2 * s, wy + 0.4 * s, x + sd * 7.4 * s, wy + 0.9 * s);
      wing.quadraticCurveTo(x + sd * 6.6 * s, wy + 2.6 * s, x + sd * 5.8 * s, wy + 2.8 * s); wing.quadraticCurveTo(x + sd * 5 * s, wy + 1.2 * s, x + sd * 4.2 * s, wy + 1.6 * s); wing.lineTo(x + sd * 2 * s, y + 1.5 * s); wing.closePath();
      const wg = c.createLinearGradient(x, 0, x + sd * 11 * s, 0); wg.addColorStop(0, 'rgba(30,4,10,0.95)'); wg.addColorStop(1, 'rgba(120,14,26,0.6)');
      c.fillStyle = wg; c.fill(wing);
      c.strokeStyle = '#0a0204'; c.lineWidth = 0.45 * s;   // bones of the wing
      c.beginPath(); c.moveTo(x + sd * 2 * s, y - 1 * s); c.lineTo(x + sd * 6 * s, wy - 3 * s); c.lineTo(x + sd * 11 * s, wy - 1 * s);
      c.moveTo(x + sd * 6 * s, wy - 3 * s); c.lineTo(x + sd * 9 * s, wy + 1.8 * s); c.moveTo(x + sd * 6 * s, wy - 3 * s); c.lineTo(x + sd * 5.8 * s, wy + 2.8 * s); c.stroke();
      rim(c, wing, 0.3, 0.3 * s);
    }
    const tl = new Path2D(); tl.moveTo(x, y + 4 * s); tl.quadraticCurveTo(x - dir * 3.5 * s, y + 7 * s + flap * s, x - dir * 1.2 * s, y + 9.5 * s);
    c.strokeStyle = '#0a0204'; c.lineWidth = 0.6 * s; c.stroke(tl);
    c.fillStyle = '#0a0204'; c.beginPath(); c.moveTo(x - dir * 1.2 * s, y + 9 * s); c.lineTo(x - dir * 2.2 * s, y + 10.6 * s); c.lineTo(x - dir * 0.6 * s, y + 10.8 * s); c.closePath(); c.fill();
    const bd = new Path2D(); bd.ellipse(x, y + 1 * s, 2.5 * s, 3.3 * s, 0, 0, Math.PI * 2); bd.moveTo(x + 2.7 * s, y - 3 * s); bd.arc(x, y - 3 * s, 2.7 * s, 0, Math.PI * 2);
    const bg = c.createRadialGradient(x - 0.8 * s, y - 3.8 * s, 0.2 * s, x, y - 1 * s, 5 * s); bg.addColorStop(0, '#4a1420'); bg.addColorStop(0.5, '#12040a'); bg.addColorStop(1, '#050102');
    c.fillStyle = bg; c.fill(bd); rim(c, bd, 0.45, 0.35 * s);
    for (const sd of [-1, 1]) {   // horns, pale at the tips
      const hn = new Path2D(); hn.moveTo(x + sd * 2 * s, y - 4.5 * s); hn.quadraticCurveTo(x + sd * 3.6 * s, y - 7 * s, x + sd * 2.6 * s, y - 8.8 * s); hn.lineTo(x + sd * 1 * s, y - 5.1 * s); hn.closePath();
      const hg = c.createLinearGradient(0, y - 4.5 * s, 0, y - 8.8 * s); hg.addColorStop(0, '#0a0204'); hg.addColorStop(1, '#b8a888'); c.fillStyle = hg; c.fill(hn);
    }
    ember(c, x - 1 * s, y - 3.4 * s, 0.55 * s); ember(c, x + 1 * s, y - 3.4 * s, 0.55 * s);
    c.fillStyle = '#000'; c.beginPath(); c.moveTo(x - 1.6 * s, y - 2.1 * s); c.quadraticCurveTo(x, y - 0.4 * s, x + 1.6 * s, y - 2.1 * s); c.quadraticCurveTo(x, y - 1.3 * s, x - 1.6 * s, y - 2.1 * s); c.fill();
    c.fillStyle = '#d8c8a0'; for (let i = 0; i < 6; i++) { const tx = x - 1.3 * s + i * 0.52 * s; c.beginPath(); c.moveTo(tx - 0.2 * s, y - 1.9 * s + Math.abs(i - 2.5) * 0.08 * s); c.lineTo(tx + 0.2 * s, y - 1.9 * s + Math.abs(i - 2.5) * 0.08 * s); c.lineTo(tx, y - 1.3 * s); c.fill(); }   // the grin
  }
}

function draw(g: Game, hi: Hi) {
  if (!B.on || B.k < 0.02) return;
  const gg = g as any;
  if (gg.pause || gg.peopleView || gg.mapView || gg.cine || gg.loading || (g.scene !== 'world' && g.scene !== 'brawl')) return;
  const pl = playerScreen(g), dim = g.ui.active ? 0.45 : 1, k = B.k * dim;
  hi.vec(c => {
    c.save();
    for (const t of B.things) {
      const a = k * ss(0, 0.9, t.t) * (1 - ss(t.life - 0.8, t.life, t.t));
      if (a <= 0.01) continue;
      c.save();
      if (t.k === 'shade') shade(c, t, a, pl);
      else if (t.k === 'crawler') crawler(c, t, a);
      else if (t.k === 'eyes') eyes(c, t, a, pl);
      else if (t.k === 'sigil') sigil(c, t, a);
      else if (t.k === 'hands') hands(c, t, a, pl);
      else if (t.k === 'runes') runes(c, t, a);
      else if (t.k === 'floater') floaterDraw(c, t, a);
      c.restore();
    }
    c.restore();
  });
  for (const t of B.things) if (t.k === 'whisper') {
    const a = k * ss(0, 0.6, t.t) * (1 - ss(t.life - 0.9, t.life, t.t)); if (a < 0.03) continue;
    const jx = (Math.random() - 0.5) * 1.2, jy = (Math.random() - 0.5) * 1.2 - t.t * 1.5;
    hi.text(t.x + jx, t.y + jy, t.text!, `rgba(255,40,40,${(a * 0.85).toFixed(2)})`, 's', 'center', `rgba(0,0,0,${(a * 0.9).toFixed(2)})`, undefined, 800, 0.12);
  }
}

// runs from the overlay pass, so it keeps going during scripted moments too (the LSD clock itself only pauses for dialogue and menus)
let last = 0;
const overlayPrev = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => {
  if (overlayPrev) overlayPrev(g, hi);
  const now = performance.now(), dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
  if (g.scene === 'world' || g.scene === 'brawl') tick(g, dt);
  draw(g, hi);
};
(window as any).__bad = B;
/** a face full of Glass: straight into the bad part, for `secs` seconds */
HOOKS.badTrip = (g: Game, secs: number) => { reset(); B.on = true; B.scare = 6; g.drugT.lsd = secs; prevL = secs; };

// test cheat: type B-O-O while walking around and a bad trip starts right away (already at full strength in a couple of seconds)
let typed = '';
addEventListener('keydown', e => {
  if (e.repeat || !/^Key[A-Z]$/.test(e.code)) return;
  typed = (typed + e.code.slice(3)).slice(-3);
  if (typed !== 'BOO') return;
  typed = '';
  const g = (window as any).game as Game | undefined;
  if (!g || g.scene !== 'world' || g.ui.active || g.drive) return;
  reset(); B.on = true; B.scare = 3;
  g.drugT.lsd = g.drugMax.lsd - 26; prevL = g.drugT.lsd;   // jump straight into the bad part (and don't re-roll the dice)
  g.ui.toast('BOO. BAD TRIP (TEST)');
});

// test cheat 2: type T-H-R-E-E and three substances kick in at once (Kali Zoap, cocaine, peyote): lift-off
let typed2 = '';
addEventListener('keydown', e => {
  if (e.repeat || !/^Key[A-Z]$/.test(e.code)) return;
  typed2 = (typed2 + e.code.slice(3)).slice(-5);
  if (typed2 !== 'THREE') return;
  typed2 = '';
  const g = (window as any).game as Game | undefined;
  if (!g || g.scene !== 'world' || g.ui.active || g.drive) return;
  g.zoapT = Math.max(g.zoapT, 60); g.drugT.coke = Math.max(g.drugT.coke, 45); g.drugT.crash = 0; g.drugT.pey = Math.max(g.drugT.pey, 60);
  g.ui.toast('THREE. (TEST)');
});
