/**
 * The street HUD, straight on the picture with no boxes around it: Mars himself top left, alive and in whatever he's
 * wearing, his health next to him as a burning blunt (the more he's hurt, the further it has burned down), his weapon
 * under it, money, time and respect top right, the minimap bottom left. The objective comes and goes (ui.ts).
 */
import { enchOf, itemOf, EL, ROMAN } from './enchant';
import { dropsOf } from './drops';
import { sheet, filler, exitsOf, gatesOf, EXIT_C } from './worldmap';
import { pretty } from './streets';
import { LW, LH, T } from './core';
import type { Game } from './game';
import { Hi, UI_C, cutRect } from './ui';
import { WEAPONS, gearStats, statOf } from './data';

import { RANKS, rank } from './respect';
import { ink, glide, signAt } from './kit';
import { drawIcon } from './inventory';
import { xpFor, xpNeed } from './data';
import { still } from './emoshots';
const still2 = (g: Game) => still(g, 'wave');
type G = CanvasRenderingContext2D;
const S = (g: G) => g.getTransform().a;

// ------------------------------------------------------------------ weapon icons
export function drawWeapon(c: G, key: string, cx: number, cy: number, s: number) {
  const kind = WEAPONS[key]?.kind || 'fist';
  c.save(); c.translate(cx, cy); c.lineJoin = 'round'; c.lineCap = 'round';
  const lin = (x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => { const gr = c.createLinearGradient(x0 * s, y0 * s, x1 * s, y1 * s); for (const [o, col] of stops) gr.addColorStop(o, col); return gr; };
  const rr = (x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x * s, y * s, w * s, h * s, r * s); };
  if (key === 'fists' || kind === 'fist') {
    c.fillStyle = lin(-1, -1, 1, 1, [[0, '#f2c49a'], [1, '#b8805a']]);
    rr(-0.85, -0.55, 1.7, 1.35, 0.45); c.fill();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse((-0.62 + i * 0.41) * s, -0.6 * s, 0.24 * s, 0.3 * s, 0, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(90,50,30,0.6)'; c.lineWidth = 0.07 * s;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo((-0.42 + i * 0.41) * s, -0.75 * s); c.lineTo((-0.42 + i * 0.41) * s, -0.2 * s); c.stroke(); }
    c.fillStyle = '#d9a47a'; c.beginPath(); c.ellipse(-0.75 * s, 0.15 * s, 0.32 * s, 0.5 * s, 0.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-0.2 * s, -0.75 * s, 0.35 * s, 0.08 * s, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1c1c24'; rr(-0.75, 0.75, 1.5, 0.45, 0.15); c.fill();   // hoodie cuff
  } else if (kind === 'knuckles') {
    c.fillStyle = lin(-1, -0.6, 1, 0.6, [[0, '#fff2b0'], [0.5, '#d8a838'], [1, '#8a6010']]);
    rr(-1.05, -0.6, 2.1, 0.75, 0.35); c.fill(); rr(-0.7, 0.05, 1.4, 0.55, 0.25); c.fill();
    c.fillStyle = '#1b1f2e'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse((-0.68 + i * 0.45) * s, -0.22 * s, 0.17 * s, 0.2 * s, 0, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-0.9 * s, -0.52 * s, 1.6 * s, 0.08 * s);
  } else if (kind === 'knife') {
    c.rotate(-0.75);
    c.fillStyle = lin(0, -0.3, 0, 0.3, [[0, '#ffffff'], [0.5, '#b8c0cc'], [1, '#5a6270']]);
    c.beginPath(); c.moveTo(-0.2 * s, -0.25 * s); c.lineTo(1.25 * s, -0.12 * s); c.quadraticCurveTo(1.45 * s, 0, 1.2 * s, 0.12 * s); c.lineTo(-0.2 * s, 0.22 * s); c.closePath(); c.fill();
    c.fillStyle = '#c8ccd4'; rr(-0.32, -0.36, 0.14, 0.72, 0.05); c.fill();
    c.fillStyle = lin(0, -0.2, 0, 0.2, [[0, '#4a3a30'], [1, '#1a120c']]); rr(-1.25, -0.2, 0.95, 0.4, 0.15); c.fill();
    c.fillStyle = '#c8ccd4'; for (const x of [-1.05, -0.6]) { c.beginPath(); c.arc(x * s, 0, 0.06 * s, 0, Math.PI * 2); c.fill(); }
  } else if (kind === 'club') {
    c.rotate(-0.75);
    c.fillStyle = lin(0, -0.4, 0, 0.4, [[0, '#d8a060'], [0.5, '#9a6630'], [1, '#5a3410']]);
    c.beginPath(); c.moveTo(-1.25 * s, -0.13 * s); c.lineTo(0.6 * s, -0.36 * s); c.quadraticCurveTo(1.35 * s, -0.4, 1.35 * s, 0); c.quadraticCurveTo(1.35 * s, 0.4 * s, 0.6 * s, 0.36 * s); c.lineTo(-1.25 * s, 0.13 * s); c.closePath(); c.fill();
    c.fillStyle = '#20202a'; rr(-1.35, -0.17, 0.75, 0.34, 0.1); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 0.05 * s; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo((-1.28 + i * 0.18) * s, -0.17 * s); c.lineTo((-1.18 + i * 0.18) * s, 0.17 * s); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.ellipse(0.5 * s, -0.2 * s, 0.6 * s, 0.06 * s, -0.1, 0, Math.PI * 2); c.fill();
  } else if (kind === 'chain') {
    c.lineWidth = 0.16 * s;
    for (let i = 0; i < 9; i++) {
      const a = -2.6 + i * 0.62, x = Math.cos(a) * 0.85 * s, y = Math.sin(a) * 0.75 * s;
      c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);
      c.strokeStyle = i % 2 ? '#8a9098' : '#c8ced6'; rr(-0.22, -0.12, 0.44, 0.24, 0.12); c.stroke(); c.restore();
    }
    c.fillStyle = '#3a3e48'; rr(0.55, 0.35, 0.6, 0.45, 0.12); c.fill();
  } else if (kind === 'bottle') {
    c.rotate(-0.6);
    c.fillStyle = lin(-0.5, 0, 0.5, 0, [[0, '#2a6a30'], [0.4, '#5ab060'], [1, '#1a4a20']]);
    rr(-0.42, -0.4, 0.84, 1.5, 0.3); c.fill(); rr(-0.16, -1.15, 0.32, 0.85, 0.1); c.fill();
    c.fillStyle = '#e8dcc0'; rr(-0.42, 0.05, 0.84, 0.5, 0.05); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)'; rr(-0.3, -0.3, 0.1, 1.2, 0.05); c.fill();
  } else if (kind === 'throw' && key === 'cards') {
    for (let i = 0; i < 3; i++) {
      c.save(); c.rotate(-0.35 + i * 0.35); c.fillStyle = '#f6f2ea'; rr(-0.42, -0.95, 0.84, 1.2, 0.1); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.04 * s; c.stroke();
      c.fillStyle = i === 1 ? '#d02030' : '#1a1a20'; c.font = `800 ${0.5 * s}px sans-serif`; c.textAlign = 'center'; c.fillText(i === 1 ? '\u2665' : i === 0 ? '\u2660' : '\u2663', 0, -0.25 * s); c.restore();
    }
  } else if (kind === 'throw' && key === 'spray') {
    c.fillStyle = lin(-0.5, 0, 0.5, 0, [[0, '#a02040'], [0.45, '#f05070'], [1, '#701028']]); rr(-0.45, -0.7, 0.9, 1.75, 0.2); c.fill();
    c.fillStyle = '#d8dce4'; rr(-0.35, -1.05, 0.7, 0.38, 0.15); c.fill(); c.fillStyle = '#20222a'; rr(-0.1, -1.22, 0.2, 0.2, 0.05); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.5)'; rr(-0.3, -0.55, 0.1, 1.4, 0.05); c.fill();
    c.fillStyle = 'rgba(240,80,112,0.5)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc((0.3 + i * 0.15) * s, (-1.25 - (i % 2) * 0.1) * s, 0.06 * s, 0, Math.PI * 2); c.fill(); }
  } else if (kind === 'throw') {   // keyboard
    c.rotate(-0.3); c.fillStyle = '#2a2e38'; rr(-1.2, -0.45, 2.4, 0.9, 0.15); c.fill();
    c.fillStyle = '#d8dce4'; for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { rr(-1.08 + i * 0.27, -0.36 + j * 0.25, 0.21, 0.19, 0.04); c.fill(); }
  } else if (kind === 'gun') {
    c.fillStyle = lin(0, -0.5, 0, 0.6, [[0, '#6a7080'], [1, '#1a1c22']]);
    c.beginPath(); c.moveTo(-1.15 * s, -0.5 * s); c.lineTo(1.15 * s, -0.5 * s); c.lineTo(1.15 * s, -0.05 * s); c.lineTo(-0.2 * s, -0.05 * s); c.lineTo(-0.35 * s, 0.95 * s); c.lineTo(-0.95 * s, 0.95 * s); c.lineTo(-0.75 * s, -0.05 * s); c.lineTo(-1.15 * s, -0.05 * s); c.closePath(); c.fill();
    c.strokeStyle = '#1a1c22'; c.lineWidth = 0.1 * s; c.beginPath(); c.arc(-0.2 * s, 0.15 * s, 0.25 * s, 0, Math.PI); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-1.05 * s, -0.45 * s, 2.1 * s, 0.08 * s);
  }
  c.restore();
}

// ------------------------------------------------------------------ minimap
const MM_PX = 8;   // cache pixels per tile
const GROUND_C: Record<string, string> = { r: '#3a3d46', s: '#a8a49a', p: '#c4b49a', '.': '#5f9a4a', ',': '#6faa52', '"': '#4e8a3c', u: '#c45a3a', n: '#d8c48a', d: '#8a6a48', w: '#8a6440', c: '#b8b8b8', k: '#7a3a4a', W: '#6a6a74', X: '#101216', T: '#2a7a72', M: '#8e8e98' };
const GREEN = new Set(['tree', 'orange', 'pine', 'cypress', 'bush', 'hedge', 'planter', 'palm']);
const mmCache = new Map<string, HTMLCanvasElement>();   // the last few areas: walking back and forth over a border costs nothing

/** tiles of street drawn around the map on the minimap (none indoors or in dreams) */
const mmMargin = (g: Game) => { const d = g.world.def as any; return d.indoor || d.dream || d.sewer ? 0 : 16; };
function minimapBase(g: Game) {
  const w = g.world, def = w.def, key = g.save.map + '|' + w.w + 'x' + w.h;
  { const q = mmCache.get(key); if (q) return q; }
  const G = mmMargin(g), cv = document.createElement('canvas'); cv.width = (w.w + 2 * G) * MM_PX; cv.height = (w.h + 2 * G) * MM_PX;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#101216'; c.fillRect(0, 0, cv.width, cv.height);
  // around the area: the areas next door where they really lie, and blocks of houses in between. All of it dimmed, so it's clear where you can walk
  if (G) {
    const L = sheet(g.maps), me = L.find(p => p.id === g.save.map), ox = me ? me.x : 0, oy = me ? me.y : 0, near = L.filter(p => p.id !== g.save.map);
    for (let y = -G; y < w.h + G; y++) for (let x = -G; x < w.w + G; x++) {
      if (x >= 0 && y >= 0 && x < w.w && y < w.h) continue; const X = x + ox, Y = y + oy, p = me && near.find(q => X >= q.x && Y >= q.y && X < q.x + q.w && Y < q.y + q.h); let col: string;
      if (p) { const m = g.maps[p.id], u = X - p.x, v = Y - p.y; col = m.blds.some(b => u >= b.x && v >= b.y && u < b.x + b.w && v < b.y + b.h) ? '#4e5262' : GROUND_C[m.ground[v][u]] || '#80808a'; }
      else { const f = filler(X, Y); col = f.t === 'r' ? '#3a3d46' : f.t === 's' ? '#77746c' : f.t === 'g' ? '#4e7a40' : ['#575b6b', '#4e5262', '#5c5660', '#525868'][Math.floor(f.n * 4)]; }
      c.fillStyle = col; c.fillRect((x + G) * MM_PX, (y + G) * MM_PX, MM_PX, MM_PX);
    }
    c.fillStyle = 'rgba(10,12,16,0.12)'; c.fillRect(0, 0, cv.width, G * MM_PX); c.fillRect(0, (w.h + G) * MM_PX, cv.width, G * MM_PX); c.fillRect(0, G * MM_PX, G * MM_PX, w.h * MM_PX); c.fillRect((w.w + G) * MM_PX, G * MM_PX, G * MM_PX, w.h * MM_PX); }
  c.translate(G * MM_PX, G * MM_PX);
  for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
    const ch = def.ground[y][x]; c.fillStyle = GROUND_C[ch] || '#80808a'; c.fillRect(x * MM_PX, y * MM_PX, MM_PX, MM_PX);
  }
  // road markings: a thin dashed line down the middle of long road strips
  c.fillStyle = 'rgba(255,255,255,0.25)';
  for (let y = 1; y < w.h - 1; y++) for (let x = 1; x < w.w - 1; x++) {
    if (def.ground[y][x] !== 'r') continue;
    if (def.ground[y - 1][x] === 'r' && def.ground[y + 1][x] === 'r' && def.ground[y][x - 1] !== 'r') { /* edge of a vertical road */ }
    if ((x + y) % 2 === 0 && def.ground[y][x - 1] === 'r' && def.ground[y][x + 1] === 'r' && def.ground[y - 1][x] !== 'r' && def.ground[y + 1]?.[x] === 'r') c.fillRect(x * MM_PX + 1, (y + 1) * MM_PX - 0.5, MM_PX - 2, 1);
  }
  // buildings: dark blocks with a lighter roof edge and a soft shadow
  for (const b of def.blds) {
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(b.x * MM_PX + 3, b.y * MM_PX + 3, b.w * MM_PX, b.h * MM_PX);
    c.fillStyle = '#4a4e5e'; c.fillRect(b.x * MM_PX, b.y * MM_PX, b.w * MM_PX, b.h * MM_PX);
    c.fillStyle = '#5e6476'; c.fillRect(b.x * MM_PX + 2, b.y * MM_PX + 2, b.w * MM_PX - 4, b.h * MM_PX - 4);
    c.strokeStyle = '#7a8094'; c.lineWidth = 1; c.strokeRect(b.x * MM_PX + 0.5, b.y * MM_PX + 0.5, b.w * MM_PX - 1, b.h * MM_PX - 1);
  }
  for (const o of def.objs) {
    const t = (o as any).t as string;
    if (GREEN.has(t)) { c.fillStyle = t === 'hedge' ? '#2e6a2a' : '#2a5e24'; c.beginPath(); c.arc((o.x + 0.5) * MM_PX, (o.y + 0.5) * MM_PX, MM_PX * (t === 'bush' || t === 'hedge' ? 0.45 : 0.62), 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc((o.x + 0.38) * MM_PX, (o.y + 0.38) * MM_PX, MM_PX * 0.2, 0, Math.PI * 2); c.fill(); }
    else if (t === 'fountain' || t === 'pool') { c.fillStyle = '#4aa0d8'; c.beginPath(); c.arc((o.x + 1) * MM_PX, (o.y + 1) * MM_PX, MM_PX * 0.9, 0, Math.PI * 2); c.fill(); }
  }
  // doors you can go through: small orange marks (the ways to other areas are drawn on top, see minimap)
  c.fillStyle = 'rgba(255,122,31,0.9)'; const ex = exitsOf(def);
  for (const q of def.warps) if (!ex.some(e => q.x >= e.x0 && q.x <= e.x1 && q.y >= e.y0 && q.y <= e.y1 && e.to === q.to)) c.fillRect(q.x * MM_PX + 2, q.y * MM_PX + 2, MM_PX - 4, MM_PX - 4);
  mmCache.set(key, cv); if (mmCache.size > 5) mmCache.delete(mmCache.keys().next().value!);
  return cv;
}

function arrow(c: G, x: number, y: number, ang: number, r: number, fill: string) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.75, r * 0.8); c.lineTo(0, r * 0.4); c.lineTo(-r * 0.75, r * 0.8); c.closePath();
  c.fillStyle = fill; c.fill(); c.lineWidth = 0.5; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.stroke(); c.restore();
}

const HOME_C = '#f2c230';
/** the building he lives in, counted from the corner of the area he's in (tiles, its middle). Not in a dream, a cave or under the ground; indoors there's a door instead */
export function homeAt(g: Game): { x: number; y: number; w: number; h: number } | null {
  if (!mmMargin(g)) return null; const b = g.maps.xaravgi?.blds.find(q => q.id === 'home'); if (!b) return null; const r = { x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h }; if (g.save.map === 'xaravgi') return r;
  const L = sheet(g.maps), me = L.find(p => p.id === g.save.map), o = L.find(p => p.id === 'xaravgi'); if (!me || !o) return null; r.x += o.x - me.x; r.y += o.y - me.y; return r;
}
/** a house: a roof, two walls and a door */
function house(c: G, x: number, y: number, r: number) {
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 1.05, -r * 0.05); c.lineTo(r * 0.72, -r * 0.05); c.lineTo(r * 0.72, r * 0.85); c.lineTo(-r * 0.72, r * 0.85); c.lineTo(-r * 0.72, -r * 0.05); c.lineTo(-r * 1.05, -r * 0.05); c.closePath();
  c.strokeStyle = 'rgba(10,8,4,0.9)'; c.lineWidth = 1.1; c.stroke(); c.fillStyle = HOME_C; c.fill(); c.fillStyle = '#2a1c06'; c.fillRect(-r * 0.2, r * 0.2, r * 0.4, r * 0.65); c.restore();
}

function minimap(g: Game, hi: Hi, x0: number, y0: number, MW: number, MH: number) {
  const base = minimapBase(g), w = g.world, p = g.player as any, SC = 1.5, cx = x0 + MW / 2, cy = y0 + MH / 2;   // logical px per tile
  const px = (p.px + 8) / T, py = (p.py + 8) / T;
  const target = g.guideTile ? g.guideTile() : null;
  hi.vec(c => {
    c.save(); cutRect(c, x0 - 0.9, y0 - 0.9, MW + 1.8, MH + 1.8, 5.4); c.fillStyle = 'rgba(12,14,17,0.92)'; c.fill();
    cutRect(c, x0, y0, MW, MH, 5); c.clip(); c.fillStyle = '#15181c'; c.fillRect(x0, y0, MW, MH);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.filter = 'saturate(0.55) brightness(0.9)';
    { const G = mmMargin(g); c.drawImage(base, cx - (px + G) * SC, cy - (py + G) * SC, (w.w + 2 * G) * SC, (w.h + 2 * G) * SC); } c.filter = 'none';
    const inside = (x: number, y: number, m = 0) => x > x0 - 2 + m && x < x0 + MW + 2 - m && y > y0 - 2 + m && y < y0 + MH + 2 - m;
    // traffic and parked vehicles
    for (const v of w.activeCars()) { const x = cx + ((v.x + v.w / 2) / T - px) * SC, y = cy + ((v.y + v.h / 2) / T - py) * SC; if (!inside(x, y)) continue; c.fillStyle = (v as any).police ? (Math.floor(g.clock * 6) % 2 ? '#ff3a3a' : '#3a7aff') : UI_C.text; c.fillRect(x - 1, y - 1, 2, 2); }
    for (const v of w.vehicles) { const x = cx + (v.x / T - px) * SC, y = cy + (v.y / T - py) * SC; if (!inside(x, y)) continue; c.fillStyle = v.police ? '#4a7aff' : v.kind === 'car' ? v.color : '#c8c8d0'; c.globalAlpha = 0.85; c.fillRect(x - 0.9, y - 0.9, 1.8, 1.8); c.globalAlpha = 1; }
    // things on the ground
    for (const d of dropsOf(g)) { if (d.m !== g.save.map) continue; const x = cx + (d.x / T - px) * SC, y = cy + (d.y / T - py) * SC; if (!inside(x, y)) continue; c.fillStyle = UI_C.accent; c.fillRect(x - 0.7, y - 0.7, 1.4, 1.4); }
    // the police: where they're searching, and every one of them
    if (g.wanted >= 1 && !(w.def as any).indoor) { const l = g.law.last; if (l && l.map === g.save.map) { const x = cx + (l.x + 0.5 - px) * SC, y = cy + (l.y + 0.5 - py) * SC, r = g.law.radius(g) * SC, col = g.law.evading ? '255,150,40' : '255,50,50'; c.fillStyle = `rgba(${col},${0.13 + 0.05 * Math.sin(g.clock * 5)})`; c.strokeStyle = `rgba(${col},0.85)`; c.lineWidth = 0.7; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke(); }
      for (const e of w.ents) if (!e.hidden && e.id.startsWith('cop')) { const x = cx + (e.px / T + 0.5 - px) * SC, y = cy + (e.py / T + 0.5 - py) * SC, X = Math.max(x0 + 2, Math.min(x0 + MW - 2, x)), Y = Math.max(y0 + 2, Math.min(y0 + MH - 2, y)); c.fillStyle = Math.floor(g.clock * 5) % 2 ? '#ff3a3a' : '#3a7aff'; c.beginPath(); c.arc(X, Y, 1.5, 0, Math.PI * 2); c.fill(); } }
    // people with something to say: small dots
    for (const e of w.ents) { if (e.hidden || !(e.def as any)?.name) continue; const x = cx + (e.px / T + 0.5 - px) * SC, y = cy + (e.py / T + 0.5 - py) * SC; if (!inside(x, y)) continue; c.fillStyle = (e.def as any)?.trainer ? UI_C.red : UI_C.text; c.beginPath(); c.arc(x, y, 0.7, 0, Math.PI * 2); c.fill(); }
    // the ways to other areas: a green gate across the street and an arrow pointing out
    for (const e of gatesOf(w.def)) {
      const v = e.side === 'L' || e.side === 'R', gx = cx + ((e.side === 'L' ? 0 : e.side === 'R' ? w.w : e.x0) - px) * SC, gy = cy + ((e.side === 'T' ? 0 : e.side === 'B' ? w.h : e.y0) - py) * SC, n = ((v ? e.y1 - e.y0 : e.x1 - e.x0) + 1) * SC, mx = v ? gx : gx + n / 2, my = v ? gy + n / 2 : gy;
      if (!inside(mx, my, -4)) continue; c.fillStyle = EXIT_C; if (v) c.fillRect(gx - 0.8, gy, 1.6, n); else c.fillRect(gx, gy - 0.8, n, 1.6);
      const o = 3 + 0.5 * Math.sin(g.clock * 4), [dx, dy] = ({ L: [-1, 0], R: [1, 0], T: [0, -1], B: [0, 1] } as Record<string, number[]>)[e.side]; arrow(c, mx + dx * o, my + dy * o, Math.atan2(dy, dx) + Math.PI / 2, 2.1, EXIT_C);
    }
    // home: a little house on the roof of your building, and at the edge of the map the way back to it
    { const H = homeAt(g); if (H) { const hx = cx + (H.x - px) * SC, hy = cy + (H.y - py) * SC, on = inside(hx, hy, 4.5), X = on ? hx : Math.max(x0 + 4.2, Math.min(x0 + MW - 4.2, hx)), Y = on ? hy : Math.max(y0 + 4.2, Math.min(y0 + MH - 4.2, hy));
      if (inside(hx, hy, -12)) { c.fillStyle = 'rgba(242,194,48,0.4)'; c.strokeStyle = HOME_C; c.lineWidth = 0.5; c.fillRect(hx - H.w / 2 * SC, hy - H.h / 2 * SC, H.w * SC, H.h * SC); c.strokeRect(hx - H.w / 2 * SC, hy - H.h / 2 * SC, H.w * SC, H.h * SC); }
      c.globalAlpha = on ? 1 : 0.8; house(c, X, Y, on ? 3.1 : 2.3); c.globalAlpha = 1; } }
    // the friends you play with
    if (g.coop) for (const e of g.coop.bodies()) { const x = cx + (e.px / T + 0.5 - px) * SC, y = cy + (e.py / T + 0.5 - py) * SC, X = Math.max(x0 + 2.4, Math.min(x0 + MW - 2.4, x)), Y = Math.max(y0 + 2.4, Math.min(y0 + MH - 2.4, y)); c.fillStyle = UI_C.accent; c.strokeStyle = '#ffffff'; c.lineWidth = 0.6; c.beginPath(); c.arc(X, Y, 1.7, 0, Math.PI * 2); c.fill(); c.stroke(); }
    // the mission / tracked target: a diamond inside, an arrow on the edge when it's further away
    if (target) {
      const tx = cx + (target.x + 0.5 - px) * SC, ty = cy + (target.y + 0.5 - py) * SC, pulse = 0.5 + 0.5 * Math.sin(g.clock * 5);
      if (inside(tx, ty, 5)) { const r = 2.1 + pulse * 0.5; c.beginPath(); c.moveTo(tx, ty - r); c.lineTo(tx + r, ty); c.lineTo(tx, ty + r); c.lineTo(tx - r, ty); c.closePath(); c.fillStyle = UI_C.accent; c.fill(); c.lineWidth = 0.5; c.strokeStyle = '#180a02'; c.stroke(); }
      else { const dx = tx - cx, dy = ty - cy, k = Math.min((MW / 2 - 3.4) / Math.max(0.01, Math.abs(dx)), (MH / 2 - 3.4) / Math.max(0.01, Math.abs(dy))); arrow(c, cx + dx * k, cy + dy * k, Math.atan2(dy, dx) + Math.PI / 2, 2.5 + pulse * 0.4, UI_C.accent); }
    }
    // Mars: an arrow the way he faces
    const ang = p.faceA !== undefined && p.faceDir === p.dir ? p.faceA + Math.PI / 2 : ({ up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 } as any)[p.dir] || 0;
    arrow(c, cx, cy, ang, 2.6, '#ffffff'); c.restore();
  });
  // the nearest way out, by name
  { let best: any = null, bd = 11; for (const e of exitsOf(w.def)) { const d = Math.hypot(Math.max(e.x0 - px + 0.5, 0, px - 0.5 - e.x1), Math.max(e.y0 - py + 0.5, 0, py - 0.5 - e.y1)); if (d < bd) { bd = d; best = e; } }
    if (best) { const t = ({ L: '\u2190 ', R: '\u2192 ', T: '\u2191 ', B: '\u2193 ' } as any)[best.side] + pretty(best.name); hi.vec(c => { c.fillStyle = 'rgba(15,61,32,0.92)'; c.fillRect(x0, y0 + MH - 7, Math.min(MW - 6, Hi.width(t, 'xs', 800) + 5), 6.2); }); hi.text(x0 + 2.4, y0 + MH - 6.2, t, '#ffffff', 'xs', 'left', undefined, MW - 10, 800); } }
  // the frame: a soft dark edge inside, a thin line round it, north at the top
  hi.vec(c => { c.save(); cutRect(c, x0, y0, MW, MH, 5); c.clip(); const e = c.createRadialGradient(cx, cy, MH * 0.42, cx, cy, MW * 0.62); e.addColorStop(0, 'rgba(8,10,12,0)'); e.addColorStop(1, 'rgba(8,10,12,0.5)'); c.fillStyle = e; c.fillRect(x0, y0, MW, MH); c.restore(); cutRect(c, x0, y0, MW, MH, 5); c.strokeStyle = ink(0.3); c.lineWidth = 0.45; c.stroke(); c.fillStyle = 'rgba(10,12,15,0.85)'; c.fillRect(x0, y0, 6.6, 7); });
  hi.text(x0 + 3.3, y0 + 1, 'N', UI_C.text, 'xs', 'center', undefined, undefined, 800);
}

// ------------------------------------------------------------------ portrait + burning blunt
let lastHp = -1, flare = 0, lastT = 0;
const sparks: { x: number; y: number; vx: number; vy: number; t: number }[] = [];

function healthBlunt(g: Game, hi: Hi, x0: number, cy: number, len: number) {
  const f = g.save.party[0]; if (!f) return;
  const max = statOf(f, 'hp'), hp = Math.max(0, Math.min(max, f.hp)), k = max > 0 ? hp / max : 0;
  const now = performance.now() / 1000, dt = lastT ? Math.min(0.1, now - lastT) : 0; lastT = now;
  if (lastHp >= 0 && hp < lastHp) flare = 1;
  lastHp = hp; flare = Math.max(0, flare - dt * 1.6);
  const tip = x0 + 7 + (len - 7) * k;   // where the paper ends and it burns
  const low = k < 0.3, t = g.clock;
  // sparks off the ember when you get hurt
  if (flare > 0.6 && Math.random() < 0.7) sparks.push({ x: tip, y: cy, vx: 4 + Math.random() * 10, vy: -6 - Math.random() * 8, t: 0 });
  for (const s of sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 30 * dt; }
  while (sparks.length && sparks[0].t > 0.7) sparks.shift();
  hi.vec(c => {
    const sc = S(c), wL = 2.1, wR = 3.0, wAt = (x: number) => wL + (wR - wL) * (x - x0) / len;
    // the burned-away part: a faint outline of what was there
    c.save(); c.setLineDash([1, 1.2]); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 0.4;
    c.beginPath(); c.moveTo(tip, cy - wAt(tip)); c.lineTo(x0 + len, cy - wR); c.lineTo(x0 + len, cy + wR); c.lineTo(tip, cy + wAt(tip)); c.stroke(); c.restore();
    // shadow
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 3 * sc; c.shadowOffsetY = 0.6 * sc;
    c.fillStyle = '#e8e0cc'; c.beginPath(); c.moveTo(x0, cy - wL); c.lineTo(tip, cy - wAt(tip)); c.lineTo(tip, cy + wAt(tip)); c.lineTo(x0, cy + wL); c.closePath(); c.fill(); c.restore();
    // paper: rolled, a bit see-through green inside, spiral seam
    const pg = c.createLinearGradient(0, cy - wR, 0, cy + wR); pg.addColorStop(0, '#fffaf0'); pg.addColorStop(0.35, '#f0e8d4'); pg.addColorStop(0.7, '#d8ccb0'); pg.addColorStop(1, '#a89a7c');
    c.fillStyle = pg; c.beginPath(); c.moveTo(x0, cy - wL); c.lineTo(tip, cy - wAt(tip)); c.lineTo(tip, cy + wAt(tip)); c.lineTo(x0, cy + wL); c.closePath(); c.fill();
    c.save(); c.clip();
    c.fillStyle = 'rgba(90,130,60,0.16)'; for (let i = 0; i < 14; i++) { const xx = x0 + 7 + (i * 37 % 100) / 100 * (len - 8), yy = cy + ((i * 53 % 100) / 100 - 0.5) * 3.4; c.beginPath(); c.arc(xx, yy, 0.55, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(120,100,70,0.35)'; c.lineWidth = 0.25; for (let xx = x0 + 9; xx < tip; xx += 5.5) { c.beginPath(); c.moveTo(xx, cy - 3); c.lineTo(xx + 2.6, cy + 3); c.stroke(); }
    c.restore();
    // the crutch (filter) at the mouth end
    const cg = c.createLinearGradient(0, cy - wL, 0, cy + wL); cg.addColorStop(0, '#f6d8a0'); cg.addColorStop(1, '#b08850');
    c.fillStyle = cg; c.beginPath(); c.roundRect(x0 - 0.4, cy - wL - 0.1, 7.4, (wL + 0.1) * 2, 0.9); c.fill();
    c.strokeStyle = 'rgba(120,80,30,0.5)'; c.lineWidth = 0.25; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x0 + i * 1.5, cy - wL); c.lineTo(x0 + i * 1.5, cy + wL); c.stroke(); }
    if (k > 0) {
      // ash and the burning ember
      const wT = wAt(tip), pulse = 0.6 + 0.4 * Math.sin(t * (low ? 9 : 4)) + flare * 0.6;
      c.fillStyle = '#5a5650'; c.beginPath(); c.ellipse(tip + 0.4, cy, 1.4, wT, 0, -Math.PI / 2, Math.PI / 2); c.fill();
      c.fillStyle = '#8a8680'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(tip + 0.3 + (i % 2) * 0.7, cy - wT * 0.6 + i * wT * 0.4, 0.35, 0, Math.PI * 2); c.fill(); }
      c.save(); c.globalCompositeOperation = 'lighter';
      const eg = c.createRadialGradient(tip, cy, 0, tip, cy, 6 + pulse * 3); eg.addColorStop(0, `rgba(255,220,140,${Math.min(1, pulse)})`); eg.addColorStop(0.3, `rgba(255,100,20,${0.85 * Math.min(1, pulse)})`); eg.addColorStop(1, 'rgba(255,40,0,0)');
      c.fillStyle = eg; c.beginPath(); c.arc(tip, cy, 6 + pulse * 3, 0, Math.PI * 2); c.fill();
      c.fillStyle = `rgba(255,${120 + Math.round(80 * pulse)},40,0.95)`; c.beginPath(); c.ellipse(tip - 0.2, cy, 0.9, wT * 0.95, 0, -Math.PI / 2, Math.PI / 2); c.fill();
      c.restore();
      // smoke curling up off the tip
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.35 + i / 4) % 1, sx = tip + Math.sin(ph * 7 + i * 2) * 2.2 + ph * 3, sy = cy - 2 - ph * 14, r = 1.2 + ph * 3.2;
        const sg = c.createRadialGradient(sx, sy, 0, sx, sy, r); sg.addColorStop(0, `rgba(220,220,230,${0.3 * (1 - ph)})`); sg.addColorStop(1, 'rgba(220,220,230,0)');
        c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.fill();
      }
      for (const s of sparks) { c.fillStyle = `rgba(255,${160 - s.t * 120},40,${1 - s.t / 0.7})`; c.beginPath(); c.arc(s.x, s.y, 0.45, 0, Math.PI * 2); c.fill(); }
    }
  });
  hi.text(x0, cy - 9.4, `${Math.ceil(hp)}`, low && Math.floor(g.clock * 3) % 2 ? '#ff6a6a' : UI_C.text, 's', 'left', 'rgba(0,0,0,0.8)', undefined, 800);
  hi.text(x0 + Hi.width(`${Math.ceil(hp)}`, 's', 800) + 1.8, cy - 8.7, `/ ${max}`, 'rgba(243,238,226,0.65)', 'xs', 'left', 'rgba(0,0,0,0.8)', undefined, 700);
}

/** Mars, alive: he breathes, looks around, blinks, flinches when he's hit, and always wears what he's wearing */
function portrait(g: Game, hi: Hi, x: number, y: number, w: number, h: number) {
  const f = g.save.party[0], r3 = (g as any).r3d, av = r3?.avatar?.(g.playerLook(), g.clock), still = av ? null : g.faceOf('MARS'), k = f ? f.hp / Math.max(1, statOf(f, 'hp')) : 1, hurt = flare, low = k < 0.3;
  if (av && av.blink !== undefined && r3.emoteShots && !r3.shotQ.length && g.scene === 'world') still2(g);   // get the emote wheel's pictures ready while nothing else is waiting
  hi.vec(c => {
    const d = 3.4, jx = hurt > 0.05 ? Math.sin(g.clock * 60) * hurt * 1.2 : 0;
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 3 * S(c); c.beginPath(); c.moveTo(x + d, y); c.lineTo(x + w, y); c.lineTo(x + w - d, y + h); c.lineTo(x, y + h); c.closePath(); const gr = c.createLinearGradient(0, y, 0, y + h), red = Math.max(hurt, low ? 0.35 + 0.35 * Math.sin(g.clock * 6) : 0); gr.addColorStop(0, red > 0.1 ? `rgb(${Math.round(58 + 150 * red)},${Math.round(66 - 20 * red)},${Math.round(76 - 40 * red)})` : '#46505b'); gr.addColorStop(1, '#171b20'); c.fillStyle = gr; c.fill(); c.restore();
    // the head sticks out over the top edge of the slab
    c.save(); c.beginPath(); c.moveTo(x - 2, y - 6); c.lineTo(x + w + 3, y - 6); c.lineTo(x + w + 0.2, y); c.lineTo(x + w - d, y + h); c.lineTo(x, y + h); c.lineTo(x + d - 0.2, y); c.closePath(); c.clip();
    const s = (h + 3.4) * 1.05, ix = x + w / 2 - s / 2 + jx, iy = y + h - s * 0.96;
    if (av) { if (av.blink) c.drawImage(av.blink, ix, iy, s, s); else { if (av.a) c.drawImage(av.a, ix, iy, s, s); if (av.b && av.k > 0.02) { c.globalAlpha = av.k; c.drawImage(av.b, ix, iy, s, s); c.globalAlpha = 1; } } } else if (still) c.drawImage(still, ix, iy, s, s);
    c.restore();
    c.fillStyle = UI_C.accent; c.beginPath(); c.moveTo(x + 0.2, y + h - 1.2); c.lineTo(x + w - d + 0.2, y + h - 1.2); c.lineTo(x + w - d, y + h); c.lineTo(x, y + h); c.closePath(); c.fill();
  });
}

// ------------------------------------------------------------------ top bits
/** under the blunt: what's in your hand, and your level */
function weaponLine(g: Game, hi: Hi, x: number, y: number) {
  const f = g.save.party[0]; if (!f) return;
  const key = gearStats(f).weapon, name = WEAPONS[key]?.name || 'Fists', sh = 'rgba(0,0,0,0.8)';
  hi.vec(c => { c.save(); const e0 = enchOf(f, itemOf(f, 'weapon')); if (e0) { c.fillStyle = EL[e0.k].color; c.globalAlpha = 0.3; c.beginPath(); c.arc(x + 3.6, y + 2.8, 4.6, 0, 7); c.fill(); c.globalAlpha = 1; } c.shadowColor = e0 ? EL[e0.k].color : 'rgba(0,0,0,0.7)'; c.shadowBlur = (e0 ? 3.2 : 1.8) * S(c); if (WEAPONS[key]?.arts) drawIcon(c, 'w_' + key, x + 3.6, y + 2.8, 4.1, '#fff'); else drawWeapon(c, key, x + 3.6, y + 2.8, 3.1); c.restore(); });
  const en = enchOf(f, itemOf(f, 'weapon')), nm = name + (en ? ` ${ROMAN[en.n]}` : ''); hi.text(x + 9.4, y, nm, en ? EL[en.k].color : UI_C.text, 'xs', 'left', sh, undefined, 700); hi.text(x + 9.4 + Hi.width(nm, 'xs', 700) + 5, y, `Lv ${f.level}`, ink(0.72), 'xs', 'left', sh, undefined, 700);
  // how far the next level is: a thin line under it
  { const k = f.level >= 100 ? 1 : Math.max(0, Math.min(1, (f.xp - xpFor(f.level)) / Math.max(1, xpNeed(f.level)))), v = glide('hudxp', k, 6); hi.vec(c => { c.fillStyle = 'rgba(8,10,12,0.6)'; c.fillRect(x + 9.2, y + 6.6, 40.6, 1.3); c.fillStyle = ink(0.22); c.fillRect(x + 9.4, y + 6.9, 40, 0.7); c.fillStyle = UI_C.accent; c.fillRect(x + 9.4, y + 6.9, 40 * v, 0.7); }); }
}

// the money on screen runs up (or down) to what you have, and what you just got floats under it for a moment
let shown = -1, was = -1, whose: unknown = null, pop = { n: 0, t: 9 }, pt = 0;
/** money big, then the time and your respect, straight on the picture */
function clockMoney(g: Game, hi: Hi) {
  const hh = Math.floor(g.hour), mm = Math.floor((g.save.time % 60) / 5) * 5, x = LW - 5, sh = 'rgba(0,0,0,0.8)', m = g.save.money, now = performance.now() / 1000, dt = Math.min(0.1, now - pt); pt = now;
  if (whose !== g.save || shown < 0) { whose = g.save; shown = was = m; pop.t = 9; }
  if (m !== was) { pop = { n: (pop.t < 1.6 ? pop.n : 0) + m - was, t: 0 }; was = m; } pop.t += dt;
  shown += (m - shown) * (1 - Math.exp(-dt * 9)); if (Math.abs(m - shown) < 0.6) shown = m;
  const clock = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, rs = String(g.save.respect || 0), rw = Hi.width(rs, 's', 800), cw = Hi.width(clock, 's', 700), bump = Math.max(0, 1 - pop.t * 4);
  const ms = `$${Math.round(shown)}`; hi.text(x, 2.6 - bump * 0.9, ms, pop.t < 0.7 ? (pop.n < 0 ? '#ff8a76' : '#d2f284') : UI_C.green, 'm', 'right', sh, undefined, 900);
  hi.text(x, 13, rs, UI_C.text, 's', 'right', sh, undefined, 800); signAt(hi, 'crown', x - rw - 5, 16.2, 2.6, RANKS[rank(g)].color);
  hi.text(x - rw - 12, 13, clock, UI_C.text, 's', 'right', sh, undefined, 700); const day = g.hour >= 6.5 && g.hour < 19.5; signAt(hi, day ? 'sun' : 'moon', x - rw - 12 - cw - 4.6, 16.2, 2.5, day ? UI_C.gold : '#a9c4e8');
  if (pop.t < 1.6 && pop.n) { const a = Math.min(1, pop.t * 8) * Math.min(1, (1.6 - pop.t) * 3); hi.text(x - Hi.width(ms, 'm', 900) - 4, 4.4 - pop.t * 1.2, `${pop.n > 0 ? '+' : '-'}$${Math.abs(pop.n)}`, pop.n > 0 ? `rgba(169,210,92,${a})` : `rgba(255,122,100,${a})`, 'd', 'right', `rgba(0,0,0,${0.8 * a})`, undefined, 800); }
}

/** Drug pills and wanted stars stay in game.hud. */
export function drawHud(g: Game, hi: Hi) {
  hi.vec(c => { const gr = c.createLinearGradient(0, 0, 0, 34); gr.addColorStop(0, 'rgba(6,8,10,0.42)'); gr.addColorStop(1, 'rgba(6,8,10,0)'); c.fillStyle = gr; c.fillRect(0, 0, LW, 34); }); hi.cmds.unshift(hi.cmds.pop()!);   // under everything else, or it darkens the fight's own signs
  clockMoney(g, hi);
  healthBlunt(g, hi, 30, 16, 58);
  portrait(g, hi, 4, 8, 23, 22);
  weaponLine(g, hi, 30, 23.6);
  const u = g.ui as any; if (!u.say && !u.choice && !(u.mirror && (u.mirror.say || u.mirror.choice))) minimap(g, hi, 5, LH - 37, 46, 32);
}
