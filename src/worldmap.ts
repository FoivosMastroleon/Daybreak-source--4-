// The city map (START > MAP, or Tab / N): every outdoor area laid out by its real street connections,
// drawn from the actual tiles and buildings, with pins for places, people with jobs, you and your targets.
import { LW, LH, input, pads } from './core';
import { Hi, UI_C, panel, pill } from './ui';
import type { MapDef } from './maps';
import { sfx } from './sfx';

type Cat = 'you' | 'story' | 'job' | 'place' | 'shop' | 'police' | 'home';
export interface Pin { map: string; x: number; y: number; label: string; sub: string; cat: Cat; track?: string }
interface Placed { id: string; x: number; y: number; w: number; h: number; name: string }

const CAT_C: Record<Cat, string> = { you: '#4ade80', story: '#ff7a1f', job: '#ffd23d', place: '#b48cff', shop: '#4cc9f0', police: '#ff5a5f', home: '#4ade80' };
const U = 3;            // atlas logical units per tile
const PAD = 60;         // tiles of city drawn around the sheet
const RES = 3;          // atlas pixels per logical unit (crisp when zoomed)

/** Fixed places worth finding. Characters with jobs are added from the job list at runtime. */
export const PLACES: Pin[] = [
  { map: 'xaravgi', x: 38, y: 36, label: 'Mars\'s Place', sub: 'Home. Bed, fridge, and rent you stopped opening letters about.', cat: 'home' },
  { map: 'xaravgi', x: 15, y: 17, label: 'Honey Bob\'s Kiosk', sub: 'Cigarettes, gum, gossip. Every sentence ends in "honey".', cat: 'shop' },
  { map: 'xaravgi', x: 4, y: 14, label: 'BYTE ME', sub: 'Internet cafe on Pluto St. Vincent Vale, owner. Energy drinks and other people\'s secrets.', cat: 'place' },
  { map: 'xaravgi', x: 28, y: 15, label: 'The Smokehouse', sub: 'Johnny Brisket\'s place. The best sauce in Port Mercy and the worst people.', cat: 'story' },
  { map: 'xaravgi', x: 14, y: 4, label: 'Rib Shack', sub: 'Grill Man. Snacks that heal the crew.', cat: 'shop' },
  { map: 'xaravgi', x: 4, y: 37, label: 'Supermarket', sub: 'Snacks and supplies.', cat: 'shop' },
  { map: 'xaravgi', x: 17, y: 45, label: 'Coffeeshop', sub: 'Cold brew, something greener under the counter, and old men arguing about baseball.', cat: 'shop' },
  { map: 'xaravgi', x: 4, y: 3, label: 'School', sub: 'Closed for the holidays.', cat: 'place' },
  { map: 'avenue', x: 43, y: 7, label: 'Police Department', sub: 'Grand Ave. The duty officer is asleep behind the glass.', cat: 'police' },
  { map: 'avenue', x: 55, y: 7, label: 'City Museum', sub: 'Port Mercy City Museum. Room 13 has a new Founder.', cat: 'place' },
  { map: 'avenue', x: 15, y: 23, label: 'Duke Auto', sub: 'Chop shop. Stolen cars, no questions, one mustache.', cat: 'story' },
  { map: 'avenue', x: 39, y: 23, label: 'Titan Boxing', sub: 'Fight night and a coach who yells in three languages.', cat: 'place' },
  { map: 'avenue', x: 20, y: 4, label: 'Breeze Gas', sub: '"Back in 5 minutes." Since 2019.', cat: 'shop' },
  { map: 'panorama', x: 45, y: 31, label: 'The Map', sub: 'Mr BadLuck\'s cafe-bar. Philosophy, moonshine and the twins.', cat: 'place' },
  { map: 'panorama', x: 8, y: 15, label: 'The Old Canteen', sub: '"Closed for renovation" since 2015. Louie hangs around here.', cat: 'place' },
  { map: 'panorama', x: 15, y: 3, label: 'Gym', sub: 'Colton St.', cat: 'shop' },
  { map: 'panorama', x: 35, y: 12, label: 'The Weeds', sub: 'Tall grass in the middle of the park. Junkies, fights, pigeons.', cat: 'place' },
  { map: 'kormazSt', x: 17, y: 8, label: 'Rust Saints MC', sub: 'The bikers\' clubhouse on Orchard St. The jukebox only plays Iron Maiden.', cat: 'story' },
  { map: 'petarSt', x: 11, y: 5, label: 'Pete\'s Block', sub: 'Mill St. Pete\'s mom makes coffee for half the underworld.', cat: 'story' },
  { map: 'paliatzi', x: 14, y: 5, label: 'The Big House', sub: 'Palisade 43. Home of Big House 43, the best rap crew in the region. STEEEEL!', cat: 'place' },
  { map: 'kritisSt', x: 17, y: 6, label: 'Frank\'s House', sub: 'Creek St. Frank, Paris the chihuahua, and money that arrives half.', cat: 'place' },
  { map: 'forest', x: 23, y: 5, label: 'Old Hank\'s Hut', sub: 'Pinewood Ridge. Forty hives and one beekeeper. Take the bus.', cat: 'place' },
  { map: 'mountain', x: 27, y: 18, label: 'The Treehouse', sub: 'Mount Mercy. Juniper\'s house, garden and dance floor. Take the bus.', cat: 'place' },
  { map: 'kritisSt', x: 13, y: 15, label: 'Laundry', sub: 'Closed. Every machine is spinning anyway.', cat: 'place' },
];

/** Lay outdoor maps out on one sheet by following their edge exits outward from the square */
export function layout(maps: Record<string, MapDef>, root = 'xaravgi'): Placed[] {
  const out = new Map<string, Placed>();
  const r = maps[root]; out.set(root, { id: root, x: 0, y: 0, w: r.w, h: r.h, name: r.name });
  const q = [root];
  while (q.length) {
    const a = out.get(q.shift()!)!, A = maps[a.id];
    for (const w of A.warps) {
      const B = maps[w.to]; if (!B || B.indoor || out.has(w.to)) continue;
      let x: number, y: number;
      if (w.dir === 'left' && w.x === 0) { x = a.x - B.w; y = a.y + w.y - w.ty; }
      else if (w.dir === 'right' && w.x === A.w - 1) { x = a.x + A.w; y = a.y + w.y - w.ty; }
      else if (w.dir === 'up' && w.y === 0) { x = a.x + w.x - w.tx; y = a.y - B.h; }
      else if (w.dir === 'down' && w.y === A.h - 1) { x = a.x + w.x - w.tx; y = a.y + A.h; }
      else continue;
      out.set(w.to, { id: w.to, x, y, w: B.w, h: B.h, name: B.name }); q.push(w.to);
    }
  }
  // the mountain isn't next to anything: it sits on its own, north-east of the city (you get there by bus)
  for (const id of ['forest', 'mountain']) if (maps[id] && !out.has(id)) { const l = [...out.values()], y1 = Math.min(...l.map(p => p.y)), x1 = Math.max(...l.map(p => p.x + p.w)), F = maps[id]; let y = y1; const x = x1 - F.w; const hit = () => l.some(p => p.x < x + F.w + 4 && p.x + p.w + 4 > x && p.y < y + F.h + 4 && p.y + p.h + 4 > y); while (hit()) y--; if (id === 'mountain' && out.has('forest')) { const p = out.get('forest')!; out.set(id, { id, x: p.x - F.w - 6, y: p.y + p.h - F.h, w: F.w, h: F.h, name: F.name }); continue; } out.set(id, { id, x, y, w: F.w, h: F.h, name: F.name }); }
  return [...out.values()];
}

const GROUND: Record<string, string> = { '~': '#2f7a98', w: '#a87a4a', n: '#dcc890', r: '#4b4e57', s: '#cdc6b8', d: '#cdb183', p: '#e6ddc8', '"': '#5f8f3e', '.': '#78a852', g: '#78a852' };
const ROOF: Record<string, string> = { apt: '#9a938a', house: '#b1603b', shop: '#7d7a86', school: '#c99a68' };
function dark(c: string, k: number) {
  const m = /^#([0-9a-f]{6})$/i.exec(c); if (!m) return c;
  const n = parseInt(m[1], 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

(window as any).__layout = layout;
// ---- the city between and around the areas: blocks of houses with streets, so no map ends in a grey or black margin
const BX = 13, BY = 10, frac = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** what stands on a tile of the sheet that belongs to no area: r = street, s = pavement, h = a house (0..1 picks its roof), g = a little green */
export function filler(x: number, y: number): { t: 'r' | 's' | 'h' | 'g'; n: number } {
  const bx = Math.floor(x / BX), by = Math.floor(y / BY), ix = x - bx * BX, iy = y - by * BY; if (ix < 2 || iy < 2) return { t: 'r', n: 0 }; if (ix === 2 || iy === 2 || ix === BX - 1 || iy === BY - 1) return { t: 's', n: 0 };
  const cut = 5 + Math.floor(frac(bx, by) * 4), part = ix < cut ? 0 : 1; return { t: frac(bx * 3 + 7, by * 5 + part) < 0.12 ? 'g' : 'h', n: frac(bx * 2 + part, by * 7) };
}
let laid: { k: number; l: Placed[] } | null = null;
/** where every area lies on the sheet (worked out once) */
export function sheet(maps: Record<string, MapDef>): Placed[] { const k = Object.keys(maps).length; if (!laid || laid.k !== k) laid = { k, l: layout(maps) }; return laid.l; }
export interface ExitMark { to: string; name: string; side: 'L' | 'R' | 'T' | 'B'; x0: number; y0: number; x1: number; y1: number; cx: number; cy: number }
export const exitsOf = (m: MapDef): ExitMark[] => ((m as any).exits || []) as ExitMark[];
export const EXIT_C = '#2fd06a';
export class WorldMap {
  placed: Placed[]; minX: number; minY: number; W: number; H: number;
  atlas: HTMLCanvasElement;
  pins: Pin[] = []; sel = 0; zoom = false; t = 0;
  cam = { x: 0, y: 0 }; done: () => void;
  /** the key of what the guide follows now, and how to change it (returns the new key) */
  tracked = ''; onTrack: ((p: Pin) => string) | null = null;
  constructor(public maps: Record<string, MapDef>, pins: Pin[], selIdx: number, done: () => void) {
    this.placed = layout(maps);
    this.minX = Math.min(...this.placed.map(p => p.x)); this.minY = Math.min(...this.placed.map(p => p.y));
    this.W = Math.max(...this.placed.map(p => p.x + p.w)) - this.minX; this.H = Math.max(...this.placed.map(p => p.y + p.h)) - this.minY;
    this.atlas = WorldMap.cache && WorldMap.cache.key === this.key() ? WorldMap.cache.c : this.draw();
    WorldMap.cache = { key: this.key(), c: this.atlas };
    this.pins = pins.filter(p => this.at(p)); this.sel = Math.max(0, Math.min(this.pins.length - 1, selIdx)); this.done = done;
    const s = this.at(this.pins[this.sel]); if (s) this.cam = { ...s };
  }
  static cache: { key: string; c: HTMLCanvasElement } | null = null;
  key() { return 'v2' + this.placed.map(p => `${p.id}${p.x},${p.y}`).join('|'); }
  /** atlas position (in tiles, from the sheet's top-left) of a pin, or null if its map isn't on the sheet */
  at(p?: { map: string; x: number; y: number }) { if (!p) return null; const m = this.placed.find(q => q.id === p.map); return m ? { x: m.x - this.minX + p.x + 0.5, y: m.y - this.minY + p.y + 0.5 } : null; }

  draw(): HTMLCanvasElement {
    const c = document.createElement('canvas'), k = U * RES;
    c.width = (this.W + 2 * PAD) * k; c.height = (this.H + 2 * PAD) * k;
    const g = c.getContext('2d')!; g.translate(PAD * k, PAD * k);
    // the rest of the city: quieter than the places you can go
    for (let y = -PAD; y < this.H + PAD; y++) for (let x = -PAD; x < this.W + PAD; x++) { const f = filler(x + this.minX, y + this.minY); g.fillStyle = f.t === 'r' ? '#2b2e35' : f.t === 's' ? '#4a4a48' : f.t === 'g' ? '#3a5236' : ['#4d4a4a', '#54483f', '#46464e', '#514b43'][Math.floor(f.n * 4)]; g.fillRect(x * k, y * k, k + 0.5, k + 0.5); }
    for (const pl of this.placed) {
      const m = this.maps[pl.id], ox = (pl.x - this.minX) * k, oy = (pl.y - this.minY) * k;
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        g.fillStyle = (m as any).water && m.ground[y][x] === 'X' ? GROUND['~'] : GROUND[m.ground[y][x]] || '#bdb5a6'; g.fillRect(ox + x * k, oy + y * k, k + 0.5, k + 0.5);
      }
      // lane markings
      g.fillStyle = 'rgba(255,255,255,0.35)';
      for (const r of m.roads) {
        if (r.dir === 'h') for (let x = r.x; x < r.x + r.w; x += 2) g.fillRect(ox + x * k + k * 0.2, oy + (r.y + r.h / 2) * k - 1, k * 0.6, 2);
        else for (let y = r.y; y < r.y + r.h; y += 2) g.fillRect(ox + (r.x + r.w / 2) * k - 1, oy + y * k + k * 0.2, 2, k * 0.6);
      }
      // trees and bushes
      for (const o of m.objs) {
        if (o.t !== 'pine' && o.t !== 'tree' && o.t !== 'bush') continue;
        const r = o.t === 'bush' ? k * 0.5 : k * 0.95, cx = ox + (o.x + (o.t === 'bush' ? 0.5 : 1)) * k, cy = oy + (o.y + (o.t === 'bush' ? 0.5 : 1)) * k;
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.arc(cx + 2, cy + 3, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = o.t === 'pine' ? '#2f5a36' : '#3f7a3a'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      }
      // buildings: shadow, roof, shop-front strip
      for (const b of m.blds) {
        const x = ox + b.x * k, y = oy + b.y * k, w = b.w * k, h = b.h * k;
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 4, y + 5, w, h);
        g.fillStyle = b.wall ? dark(b.wall, 0.8) : ROOF[b.kind]; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y, w, h * 0.45);
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
        if (b.signBg) { g.fillStyle = b.signBg; g.fillRect(x, y + h - k * 0.9, w, k * 0.9); }
      }
      g.strokeStyle = 'rgba(12,14,18,0.85)'; g.lineWidth = 5; g.strokeRect(ox + 2.5, oy + 2.5, m.w * k - 5, m.h * k - 5);
    }
    // the ways from one area into the next: a green gate across the street
    for (const pl of this.placed) for (const e of exitsOf(this.maps[pl.id])) {
      const ox = (pl.x - this.minX) * k, oy = (pl.y - this.minY) * k, v = e.side === 'L' || e.side === 'R', x = ox + (e.side === 'R' ? this.maps[pl.id].w : e.side === 'L' ? 0 : e.x0) * k, y = oy + (e.side === 'B' ? this.maps[pl.id].h : e.side === 'T' ? 0 : e.y0) * k, n = (v ? e.y1 - e.y0 : e.x1 - e.x0) + 1;
      g.fillStyle = EXIT_C; if (v) g.fillRect(x - 7, y, 14, n * k); else g.fillRect(x, y - 7, n * k, 14);
    }
    return c;
  }

  scale() {
    const fit = Math.min((LW - 4) / (this.W * U), (LH - 48) / (this.H * U));
    return this.zoom ? fit * 2.8 : fit;
  }
  move(dx: number, dy: number) {
    const a = this.at(this.pins[this.sel]); if (!a) return;
    let best = -1, bs = 1e9;
    this.pins.forEach((p, i) => {
      if (i === this.sel) return; const b = this.at(p)!; const vx = b.x - a.x, vy = b.y - a.y, d = Math.hypot(vx, vy); if (d < 0.01) return;
      const cos = (vx * dx + vy * dy) / d; if (cos < 0.35) return;
      const s = d * (2.2 - cos); if (s < bs) { bs = s; best = i; }
    });
    if (best >= 0) { this.sel = best; sfx.play('move'); } else sfx.play('bump');
  }
  update(dt: number) {
    this.t += dt;
    if (input.hit('left')) this.move(-1, 0); if (input.hit('right')) this.move(1, 0);
    if (input.hit('up')) this.move(0, -1); if (input.hit('down')) this.move(0, 1);
    if (input.hit('x')) { this.zoom = !this.zoom; sfx.play(this.zoom ? 'select' : 'back'); }
    if (input.hit('a')) { const p = this.pins[this.sel]; if (p && p.track && this.onTrack) { this.tracked = this.onTrack(p); sfx.play(this.tracked === p.track ? 'select' : 'back'); } else sfx.play('bump'); }
    if (input.hit('b') || input.hit('start') || input.hit('map')) { sfx.play('close'); this.done(); return; }
    const s = this.at(this.pins[this.sel]);
    if (s) { const k = Math.min(1, dt * 9); this.cam.x += (s.x - this.cam.x) * k; this.cam.y += (s.y - this.cam.y) * k; }
  }

  render(hi: Hi) {
    const z = this.scale(), tile = U * z;
    const vx = 0, vy = 13, vw = LW, vh = LH - 46;
    // fit: centre the sheet; zoom: follow the selected pin
    let ox: number, oy: number;
    if (!this.zoom) { ox = vx + (vw - this.W * tile) / 2; oy = vy + (vh - this.H * tile) / 2; }
    else {
      ox = vx + vw / 2 - this.cam.x * tile; oy = vy + vh / 2 - this.cam.y * tile;
      ox = Math.min(vx, Math.max(vx + vw - this.W * tile, ox)); oy = Math.min(vy, Math.max(vy + vh - this.H * tile, oy));
    }
    const atlas = this.atlas, W = this.W, H = this.H;
    hi.vec(g => {
      g.fillStyle = '#0d1013'; g.fillRect(0, 0, LW, LH);
      g.save(); g.beginPath(); g.rect(vx, vy, vw, vh); g.clip();
      g.fillStyle = '#141824'; g.fillRect(vx, vy, vw, vh);
      g.imageSmoothingEnabled = true; (g as any).imageSmoothingQuality = 'high';
      g.drawImage(atlas, ox - PAD * tile, oy - PAD * tile, (W + 2 * PAD) * tile, (H + 2 * PAD) * tile);
      g.restore();
    });
    // the ways between areas: an arrow in each gate (both ways)
    hi.vec(g => { g.save(); g.beginPath(); g.rect(vx, vy, vw, vh); g.clip();
      for (const p of this.placed) for (const e of exitsOf(this.maps[p.id])) {
        const x = ox + (p.x - this.minX + (e.side === 'L' ? 0 : e.side === 'R' ? p.w : e.cx + 0.5)) * tile, y = oy + (p.y - this.minY + (e.side === 'T' ? 0 : e.side === 'B' ? p.h : e.cy + 0.5)) * tile, r = this.zoom ? 3 : 1.7; if (x < vx || x > vx + vw || y < vy || y > vy + vh) continue;
        const a = ({ L: Math.PI, R: 0, T: -Math.PI / 2, B: Math.PI / 2 } as any)[e.side] as number, back = exitsOf(this.maps[e.to] || ({} as any)).some(q => q.to === p.id); if (back && e.to < p.id) continue;   // one badge per gate
        g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r + 0.7, 0, Math.PI * 2); g.fillStyle = '#0f3d20'; g.fill(); g.lineWidth = 0.5; g.strokeStyle = '#ffffff'; g.stroke(); g.rotate(a); g.fillStyle = '#ffffff';
        for (const s of back ? [1, -1] : [1]) { g.beginPath(); g.moveTo(s * r * 0.85, 0); g.lineTo(s * r * 0.15, -r * 0.55); g.lineTo(s * r * 0.15, r * 0.55); g.closePath(); g.fill(); } g.restore();
      } g.restore(); });
    // area names
    for (const p of this.placed) {
      const cx = ox + (p.x - this.minX + p.w / 2) * tile, cy = oy + (p.y - this.minY + p.h / 2) * tile;
      if (cx < vx || cx > vx + vw || cy < vy || cy > vy + vh) continue;
      hi.text(cx, cy - 3, p.name, 'rgba(255,255,255,0.82)', this.zoom ? 'n' : 's', 'center', 'rgba(0,0,0,0.85)', p.w * tile, 800);
    }
    // pins
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 6);
    const boxes: { x: number; y: number; w: number; h: number }[] = [];
    const rank = (i: number) => (i === this.sel ? 10 : 0) + (({ you: 4, story: 3, job: 2 } as Record<string, number>)[this.pins[i].cat] ?? 0);
    const order = this.pins.map((p, i) => i).sort((a, b) => rank(a) - rank(b));
    for (const i of order) {
      const p = this.pins[i], a = this.at(p)!, x = ox + a.x * tile, y = oy + a.y * tile;
      if (x < vx - 4 || x > vx + vw + 4 || y < vy - 4 || y > vy + vh + 4) continue;
      const c = CAT_C[p.cat], on = i === this.sel, r = (this.zoom ? 3.2 : p.cat === 'place' || p.cat === 'shop' ? 1.7 : 2.5) * (on ? 1.4 : 1);
      hi.vec(g => {
        if (p.cat === 'you' || on) { g.strokeStyle = c; g.globalAlpha = 0.25 + 0.5 * (1 - pulse); g.lineWidth = 0.8; g.beginPath(); g.arc(x, y - r, r + 2 + pulse * 3, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
        // teardrop pin
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x, y + 0.4, r * 0.7, r * 0.28, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = c; g.strokeStyle = on ? '#ffffff' : 'rgba(10,12,20,0.9)'; g.lineWidth = on ? 0.9 : 0.6;
        g.beginPath(); g.arc(x, y - r * 1.5, r, Math.PI * 0.82, Math.PI * 0.18); g.lineTo(x, y); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(x, y - r * 1.5, r * 0.38, 0, Math.PI * 2); g.fill();
      });
      if (this.zoom && !on && p.cat !== 'you') {
        const w = Math.min(60, p.label.length * 2.4 + 2), b = { x: x - w / 2, y: y + 0.5, w, h: 5.5 };
        if (!boxes.some(o => o.x < b.x + b.w && b.x < o.x + o.w && o.y < b.y + b.h && b.y < o.y + o.h)) { boxes.push(b); hi.text(x, y + 1, p.label, 'rgba(255,255,255,0.88)', 'xs', 'center', 'rgba(0,0,0,0.9)', 60, 700); }
      }
      if (p.cat === 'you') hi.text(x, y - r * 3.2 - 5, 'YOU', c, 'xs', 'center', 'rgba(0,0,0,0.9)', 30, 800);
      if (p.track && p.track === this.tracked) {
        hi.vec(g => { g.strokeStyle = '#ff7a1f'; g.lineWidth = 1; g.setLineDash([1.6, 1.2]); g.beginPath(); g.arc(x, y - r * 1.5, r + 2.4, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); });
        hi.text(x, y - r * 3.2 - 5, 'TRACKING', '#ff7a1f', 'xs', 'center', 'rgba(0,0,0,0.9)', 40, 800);
      }
    }
    // header
    const legend: [Cat, string][] = [['you', 'You'], ['story', 'Story'], ['job', 'Job'], ['place', 'Place'], ['shop', 'Shop'], ['police', 'Police']];
    let lx = LW - 6;
    for (let i = legend.length - 1; i >= 0; i--) {
      const [c, t] = legend[i], w = Hi.width(t, 'xs', 700) + 9; lx -= w;
      const dx = lx; hi.vec(g => { g.fillStyle = CAT_C[c]; g.beginPath(); g.arc(dx + 2.5, LH - 5.2, 1.8, 0, Math.PI * 2); g.fill(); });
      hi.text(lx + 5.5, LH - 7.4, t, UI_C.dim, 'xs', 'left', undefined, undefined, 700);
    }
    { const t = 'Way out', X = lx - Hi.width(t, 'xs', 700) - 9; hi.vec(g => { g.fillStyle = EXIT_C; g.fillRect(X + 0.4, LH - 6.6, 4, 2.8); }); hi.text(X + 5.5, LH - 7.4, t, UI_C.dim, 'xs', 'left', undefined, undefined, 700); }
    // info panel for the selected pin
    const p = this.pins[this.sel];
    if (p) {
      const py = LH - 32;
      panel(hi, 0, py, LW, 22, { fill: 'rgba(243,238,226,0.06)' });
      pill(hi, 11, py + 4, 4.5, 4.5, CAT_C[p.cat]);
      hi.text(19, py + 3, p.label, UI_C.text, 'n', 'left', undefined, LW - 90, 800);
      const area = this.maps[p.map]?.name || '';
      const on = !!p.track && p.track === this.tracked;
      const tag = !p.track ? '' : on ? `TRACKING · ${pads.used ? 'A' : 'Z'} STOPS` : `${pads.used ? 'A' : 'Z'}: TRACK`;
      if (tag) { const tw = tag.length * 2.9 + 8; pill(hi, LW - 12 - tw, py + 3.4, tw, 7, on ? '#ff7a1f' : 'rgba(255,122,31,0.18)'); hi.text(LW - 12 - tw / 2, py + 4.6, tag, on ? '#180a02' : '#ff7a1f', 'xs', 'center', undefined, undefined, 800); }
      hi.text(LW - 16 - (tag ? tag.length * 2.9 + 8 : -4), py + 4, area, UI_C.dim, 'xs', 'right', undefined, 70, 700);
      hi.text(11, py + 12.5, p.sub, UI_C.dim, 's', 'left', undefined, LW - 24, 500);
    }
    hi.text(8, LH - 7.4, pads.used ? 'Stick: pins  ·  A: track  ·  X: zoom  ·  B: close' : 'Arrows: pins  ·  Z: track  ·  C: zoom  ·  X: close', 'rgba(243,238,226,0.5)', 'xs', 'left', undefined, undefined, 600);
  }
}
