// Real-time street brawls, fought on the map itself (screen-locked like Streets of Rage).
// Up to two players (P1 keyboard/controller, P2 second controller) or AI crew vs a gang.
import { box, touchesBody } from './vehicles';
import { circleRect, BODY_R } from './shapes';
import { sfx } from './sfx';
import { T, LW, LH, Dir, DX, DY, Input, input, input2, clamp, pads } from './core';
import { R, P, mkCanvas, oval, blit, ell } from './gfx';
import { charSprite, Look } from './sprites';
import { powerOf, EL, El, Power } from './enchant';
import { ARCH, LOOKS, ITEMS, WEAPONS, WeaponDef, Fighter, statOf, gearStats, effectiveness, makeFighter, healOf, hitK, skill } from './data';
import type { World, Ent } from './world';
import { nearChair, putDown, tipNear, shove, CHAIR, CHAIR_HITS, Loose } from './loose';
import { Hi, UI_C, panel, bar, pill, rrect, yBubble } from './ui';

type Ctl = 'p1' | 'p2' | 'ai' | 'net';   // net = a friend, moved by his own PC (net/fight.ts)
type State = 'idle' | 'walk' | 'attack' | 'hurt' | 'down' | 'dodge' | 'special' | 'windup' | 'aim' | 'enter' | 'jkick' | 'grab' | 'held' | 'thrown' | 'floor';
export interface Body {
  id: number; side: 'ally' | 'foe'; f: Fighter; look: Look; name: string; arch: string;
  x: number; y: number; vx: number; vy: number; dir: Dir;
  max: number; atk: number; def: number; spd: number; weapon: WeaponDef; ai: 'melee' | 'throw' | 'gun'; effects: Set<string>;
  state: State; t: number; dur: number; combo: number; comboT: number; hit: Set<number>;
  inv: number; flash: number; meter: number; cd: number; ctl: Ctl; anim: number;
  /** a friend's fighter: whose, where he says he is, what he's on */
  net?: string; rx?: number; ry?: number; mods?: { dmg: number; kb: number; taken: number; haste: number };
  reviveT: number; gone: boolean; aimX: number; aimY: number; tx: number; ty: number; ent?: Ent; think: number; jumpT?: number;
}
interface Proj { x: number; y: number; vx: number; vy: number; dmg: number; kb: number; side: 'ally' | 'foe'; kind: string; life: number; from: Body }
interface Floater { x: number; y: number; text: string; color: string; t: number }
/** a roll starts with a push and runs out into a step: its speed over the time it takes (1 on average) */
export const rollSpeed = (u: number) => 1.38 - 0.76 * Math.max(0, Math.min(1, u));
export interface BrawlResult { outcome: 'win' | 'lose' | 'run'; foes: Body[]; allies: Body[] }

const SOLID_TILES = new Set(['X', 'W']);
let nextId = 1;

const ANCH = [0, 2, -2, 3.9, -3.9].flatMap(y => [0, 2, -2, 3.9, -3.9].map(x => [x, y])).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
export class Brawl {
  bodies: Body[] = []; proj: Proj[] = []; floaters: Floater[] = [];
  queue: Fighter[] = []; t = 0; shake = 0; endT = -1; outcome: 'win' | 'lose' | 'run' | null = null;
  /** out in the open: the area moves with you, life goes on around it, and you can get away */
  free_ = false; farT = 0; onGlass: ((n: number) => void) | null = null;
  bx0: number; by0: number; bx1: number; by1: number;
  resolve!: (r: BrawlResult) => void;
  banner = 1.2; showHelp = false; checkT = 0.8;
  /** the crew member who waits until you call him (Y), and where he comes from */
  reserve: { f: Fighter; x: number; y: number } | null = null; calledT = -1;
  /** no picking things up (online: the others wouldn't see it) */
  noProps = false;
  /** set by the 3D renderer: game px (+height) -> screen */
  pj: ((x: number, y: number, h?: number) => { x: number; y: number; z: number }) | null = null;
  constructor(public world: World, public cam: { x: number; y: number }, public bag: Record<string, number>, public onEat: (id: string) => void, size = { w: LW, h: LH }) {
    const W = world.w * T, H = world.h * T;
    // the arena: the screen in 2D; a slightly smaller box in 2.5D so everyone stays in view
    const ox = (LW - size.w) / 2, oy = (LH - size.h) / 2;
    this.bx0 = Math.floor(Math.max(0, cam.x + ox) / 8) * 8; this.by0 = Math.floor(Math.max(0, cam.y + oy) / 8) * 8;
    this.bx1 = Math.min(W, cam.x + ox + size.w); this.by1 = Math.min(H, cam.y + oy + size.h);
    this.tw = Math.max(1, Math.floor((this.bx1 - this.bx0) / 8)); this.th = Math.max(1, Math.floor((this.by1 - this.by0) / 8));
  }

  /** online: a friend's fighter was hit or helped up */
  onNet: ((b: Body, what: 'hit' | 'hurt' | 'up' | 'floor' | 'held' | 'thrown' | 'free') => void) | null = null;
  // ---------- setup ----------
  /** each foe's share of health when they come in numbers (levels.ts) */
  gang = 1;
  makeBody(f: Fighter, side: 'ally' | 'foe', x: number, y: number, ctl: Ctl, dir: Dir): Body {
    const a = ARCH[f.arch], g = gearStats(f);
    const look = f.look ? LOOKS[f.look] : a.look;
    const b: Body = {
      id: nextId++, side, f, look, name: f.name, arch: f.arch, x, y, vx: 0, vy: 0, dir,
      max: Math.round(statOf(f, 'hp') * (side === 'foe' ? a.boss || this.gang : 1)), atk: statOf(f, 'atk') + g.atk, def: statOf(f, 'def') + g.def, spd: statOf(f, 'spd') + g.spd,
      weapon: WEAPONS[g.weapon] || WEAPONS.fists, ai: a.ai || 'melee', effects: g.effects,
      state: 'idle', t: 0, dur: 0, combo: 0, comboT: 0, hit: new Set(), inv: 0, flash: 0, meter: 0, cd: 0.6 + Math.random() * 0.6, ctl, anim: 0,
      reviveT: 0, gone: false, aimX: 0, aimY: 0, tx: x, ty: y, think: 0,
    };
    { const q = b as any; q.pw = powerOf(f); q.spdK = Math.max(1, b.spd); q.pace0 = 1 + (a.base.spd - 55) / 260 + g.raw * 0.01 + 0.03 * skill(f, 'feet'); q.pace0 *= q.pw.pace; }
    if (f.hp <= 0) f.hp = 1;
    if (side === 'foe') f.hp = b.max;
    this.bodies.push(b);
    return b;
  }
  addAlly(f: Fighter, x: number, y: number, ctl: Ctl, dir: Dir) { return this.makeBody(f, 'ally', x, y, ctl, dir); }
  addFoe(f: Fighter, at?: { x: number; y: number; ent?: Ent }) {
    let x: number, y: number, enter = false;
    if (at) { x = at.x; y = at.y; }
    else { // walk in from a screen edge
      const p = this.spawnPoint(); x = p.x; y = p.y; enter = true;
    }
    if (this.bodies.some(o => !o.gone && Math.hypot(o.x - x, o.y - y) < 6)) { x += (Math.random() - 0.5) * 18; y += (Math.random() - 0.5) * 12; }   // don't stack on someone
    if (!this.free(x, y)) { const q = this.nearestFree(x, y); x = q.x; y = q.y; }   // never start inside a wall, a counter or a car
    const b = this.makeBody(f, 'foe', x, y, 'ai', 'down');
    if (at?.ent) b.ent = at.ent;
    if (enter) { b.state = 'enter'; b.t = 0; b.inv = 0.5; }
    return b;
  }
  /** the open street: keep the area the gang can move in centred on you; whoever is left behind has lost you */
  follow(dt: number) {
    const me = this.bodies.find(b => b.ctl === 'p1' && !b.gone); if (!me) return; const W = this.world.w * T, H = this.world.h * T, m = 96;
    if ((me.x - this.bx0 < m && this.bx0 > 0) || (this.bx1 - me.x < m && this.bx1 < W) || (me.y - this.by0 < m && this.by0 > 0) || (this.by1 - me.y < m && this.by1 < H)) {
      const w = this.bx1 - this.bx0, h = this.by1 - this.by0, x = clamp(me.x - w / 2, 0, Math.max(0, W - w)), y = clamp(me.y - h / 2, 0, Math.max(0, H - h));
      if (Math.abs(x - this.bx0) > 8 || Math.abs(y - this.by0) > 8) { this.bx0 = Math.floor(x / 8) * 8; this.by0 = Math.floor(y / 8) * 8; this.bx1 = this.bx0 + w; this.by1 = this.by0 + h; this.ok = null; this.fields.clear(); for (const b of this.bodies) if (!b.gone && b !== me && b.ctl !== 'net' && !this.inBox(b.x, b.y)) { if (b.side === 'foe') b.gone = (b as any).lost = true; else { const q = this.nearestFree(me.x - DX[me.dir] * 14, me.y - DY[me.dir] * 14); b.x = q.x; b.y = q.y; } } }
    }
    const near = this.alive('foe').some(b => Math.hypot(b.x - me.x, b.y - me.y) < 150); this.farT = near || me.state === 'down' ? 0 : this.farT + dt;
  }
  inBox(x: number, y: number) { return x > this.bx0 + 6 && x < this.bx1 - 6 && y > this.by0 + 15 && y < this.by1 - 3; }
  center() { if (this.free_) { const me = this.bodies.find(b => b.ctl === 'p1'); if (me) return { x: me.x, y: me.y - 5 }; } return { x: (this.bx0 + this.bx1) / 2, y: (this.by0 + this.by1) / 2 }; }
  // ---- navigation on an 8px grid inside the locked screen (fine enough to slip between two parked cars) ----
  tw!: number; th!: number;
  okT = -9; ok: Int8Array | null = null;
  cx(i: number) { return this.bx0 + (i + 0.5) * 8; } cy(j: number) { return this.by0 + (j + 0.5) * 8; }
  /** the best place to stand inside each cell (not always its middle: a passage one tile wide is only free along its centre line). Worked out once per map */
  anchor(i: number, j: number): [number, number] | null {
    const w = this.world as any, n = this.world.knocked.size; if (!w.anchors || w.anchorsN !== n || w.anchorsK !== this.k3) { w.anchors = new Map(); w.links = new Map(); w.anchorsN = n; w.anchorsK = this.k3; }
    const x = this.cx(i), y = this.cy(j), k = (Math.round(y / 8 - 0.5)) * 4096 + Math.round(x / 8 - 0.5); let a = w.anchors.get(k);
    if (a === undefined) { a = null; for (const [dx, dy] of ANCH) if (this.room(x + dx, y + dy)) { a = [x + dx, y + dy]; break; } w.anchors.set(k, a); }
    return a;
  }
  ax(i: number, j: number) { return this.anchor(i, j)?.[0] ?? this.cx(i); } ay(i: number, j: number) { return this.anchor(i, j)?.[1] ?? this.cy(j); }
  /** can you walk straight from the anchor of one cell to its neighbour's? */
  link(i: number, j: number, a: number, b: number) {
    const w = this.world as any, p = this.anchor(i, j), q = this.anchor(a, b); if (!p || !q) return false; const k = `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)},${a - i},${b - j}`; let l = w.links.get(k);
    if (l === undefined) { l = this.room((p[0] * 2 + q[0]) / 3, (p[1] * 2 + q[1]) / 3) && this.room((p[0] + q[0] * 2) / 3, (p[1] + q[1] * 2) / 3); w.links.set(k, l); } return l as boolean;
  }
  cell(x: number, y: number): [number, number] { return [clamp(Math.floor((x - this.bx0) / 8), 0, this.tw - 1), clamp(Math.floor((y - this.by0) / 8), 0, this.th - 1)]; }
  cellOk(i: number, j: number) {
    if (i < 0 || j < 0 || i >= this.tw || j >= this.th) return false;
    if (!this.ok || this.t - this.okT > (this.free_ ? 1.6 : 0.7)) { this.ok = new Int8Array(this.tw * this.th).fill(-1); this.okT = this.t; }
    const k = j * this.tw + i; if (this.ok[k] < 0) this.ok[k] = this.anchor(i, j) && this.free(this.ax(i, j), this.ay(i, j)) ? 1 : 0; return this.ok[k] === 1;
  }
  /** nearest free cell to a point (its own if possible) */
  near(x: number, y: number): [number, number] | null { const [a, b] = this.cell(x, y); for (let r = 0; r < 5; r++) { let best: [number, number] | null = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && this.cellOk(a + i, b + j)) { const d = Math.hypot(this.ax(a + i, b + j) - x, this.ay(a + i, b + j) - y); if (d < bd) { bd = d; best = [a + i, b + j]; } } if (best) return best; } return null; }
  fields = new Map<number, { t: number; d: Int16Array; n: number }>();
  /** steps to (x, y) from everywhere it can be reached; n = how many cells that is */
  field(x: number, y: number) {
    const c0 = this.near(x, y), key = c0 ? c0[1] * 1000 + c0[0] : -1, c = this.fields.get(key);
    if (c && this.t - c.t < (this.free_ ? 1.2 : 0.6)) return c;
    const d = new Int16Array(this.tw * this.th).fill(-1), q: number[] = []; if (c0) { d[c0[1] * this.tw + c0[0]] = 0; q.push(c0[0], c0[1]); }
    for (let i = 0; i < q.length; i += 2) {
      const a = q[i], b = q[i + 1], v = d[b * this.tw + a]; if (this.free_ && v > 34) break;
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + ax, ny = b + ay; if (!this.cellOk(nx, ny)) continue; const k = ny * this.tw + nx; if (d[k] >= 0 || !this.link(a, b, nx, ny)) continue; d[k] = v + 1; q.push(nx, ny); }
    }
    const o = { t: this.t, d, n: q.length / 2 }; if (this.fields.size > 40) this.fields.clear(); this.fields.set(key, o); return o;
  }
  reach(b: { x: number; y: number }, x: number, y: number) { const c = this.near(b.x, b.y); return c ? this.field(x, y).d[c[1] * this.tw + c[0]] : -1; }
  /** nobody may be walled in: put the players in the roomiest part of the arena and any gang member who can't get to them where he can */
  untangle() {
    const me = this.bodies.find(b => b.side === 'ally' && b.ctl === 'p1' && !b.gone) || this.bodies.find(b => b.side === 'ally' && !b.gone); if (!me) return;
    let best: { n: number; i: number; j: number } | null = null; const total = this.tw * this.th, seen = new Uint8Array(total), here = this.field(me.x, me.y);
    if (here.n < 60 && !this.free_) {
      for (let j = 0; j < this.th; j++) for (let i = 0; i < this.tw; i++) { if (seen[j * this.tw + i] || !this.cellOk(i, j)) continue; const f = this.field(this.ax(i, j), this.ay(i, j)); for (let k = 0; k < total; k++) if (f.d[k] >= 0) seen[k] = 1; if (!best || f.n > best.n) best = { n: f.n, i, j }; }
      if (best && best.n > here.n * 1.5) { const f = this.field(this.ax(best.i, best.j), this.ay(best.i, best.j)); let bk = -1, bd = 1e9; for (let k = 0; k < total; k++) if (f.d[k] >= 0) { const i = k % this.tw, jj = (k - i) / this.tw, q = Math.hypot(this.ax(i, jj) - me.x, this.ay(i, jj) - me.y); if (q < bd) { bd = q; bk = k; } } if (bk >= 0) { const i = bk % this.tw, jj = (bk - i) / this.tw; this.put(me, this.ax(i, jj), this.ay(i, jj)); me.inv = Math.max(me.inv, 0.6); } }
    }
    for (const b of this.bodies) { if (b === me || b.gone || b.state === 'down' || b.ctl === 'net') continue; if (this.reach(b, me.x, me.y) >= 0) continue; const sp = this.spawnPoint(); b.x = sp.x; b.y = sp.y; b.vx = b.vy = 0; b.state = 'enter'; b.t = 0; b.inv = 0.4; }
  }
  clearLine(x0: number, y0: number, x1: number, y1: number) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4);
    for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (this.solidAt(x, y + (this.k3 < 1 ? 3.5 : 6))) return false; }
    return true;
  }
  /** can a body actually walk this straight line? (same footprint as moving) */
  walkClear(x0: number, y0: number, x1: number, y1: number) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
    for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (!this.free(x, y)) return false; }
    return true;
  }
  /** someone walking but not getting anywhere (caught on a corner): slide sideways along the obstacle for a moment */
  unstick(b: Body, st: { x: number; y: number }, dt: number) {
    const u = b as any;
    if (u.slideT > 0) { u.slideT -= dt; return { x: st.x * 0.3 + u.slide.x, y: st.y * 0.3 + u.slide.y }; }
    const moved = Math.hypot(b.x - (u.lastX ?? b.x), b.y - (u.lastY ?? b.y));
    u.stuckT = moved < 0.15 ? (u.stuckT || 0) + dt : 0; u.lastX = b.x; u.lastY = b.y;
    if (u.stuckT > 0.35) {
      u.stuckT = 0; u.slideT = 0.45;
      // try both sides and pick the one that's free
      const side = [{ x: -st.y, y: st.x }, { x: st.y, y: -st.x }].sort(() => Math.random() - 0.5);
      u.slide = side.find(q => this.free(b.x + q.x * 6, b.y + q.y * 6)) || { x: -st.x, y: -st.y };
      return u.slide;
    }
    return st;
  }
  /** direction to walk from b toward (x,y), going around obstacles */
  steer(b: Body, x: number, y: number) {
    const to = (gx: number, gy: number) => { const dx = gx - b.x, dy = gy - b.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; };
    if (this.walkClear(b.x, b.y, x, y)) return to(x, y);
    const f = this.field(x, y).d, c = this.near(b.x, b.y); if (!c || f[c[1] * this.tw + c[0]] < 0) return to(x, y);
    // follow the route a few cells ahead and head for the furthest one in plain view (no zig-zag along the grid)
    let [i, j] = c, best: [number, number] | null = null;
    for (let n = 0; n < 9; n++) {
      if (this.walkClear(b.x, b.y, this.ax(i, j), this.ay(i, j))) { if (Math.hypot(this.ax(i, j) - b.x, this.ay(i, j) - b.y) > 2 || n > 0) best = [i, j]; } else if (n > 1) break;
      let nv = f[j * this.tw + i], ni = i, nj = j; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + ax, e = j + ay; if (a < 0 || e < 0 || a >= this.tw || e >= this.th) continue; const v = f[e * this.tw + a]; if (v >= 0 && v < nv && this.link(i, j, a, e)) { nv = v; ni = a; nj = e; } }
      if (ni === i && nj === j) break; i = ni; j = nj;
    }
    return best ? to(this.ax(best[0], best[1]), this.ay(best[0], best[1])) : to(this.ax(c[0], c[1]), this.ay(c[0], c[1]));
  }
  spawnPoint() {
    const a = this.bodies.find(b => b.side === 'ally' && !b.gone);
    if (a) {
      const f = this.field(a.x, a.y).d, cand: [number, number, number][] = [];
      for (let j = 0; j < this.th; j++) for (let i = 0; i < this.tw; i++) { const v = f[j * this.tw + i]; if (v < 5 || (this.free_ && (v < 9 || v > 17))) continue; cand.push([i, j, v - Math.min(i, j, this.tw - 1 - i, this.th - 1 - j) * 2]); }
      cand.sort((p, q) => q[2] - p[2]);
      const pickFrom = cand.slice(0, Math.max(6, Math.floor(cand.length / 4)));
      if (pickFrom.length) { const c = pickFrom[Math.floor(Math.random() * pickFrom.length)]; return { x: this.ax(c[0], c[1]), y: this.ay(c[0], c[1]) }; }
      return this.nearestFree(a.x + (Math.random() - 0.5) * 50, a.y + (Math.random() - 0.5) * 30);
    }
    const c = this.center(); return this.nearestFree(c.x + 30, c.y);
  }
  queueFoes(fs: Fighter[], first: number) {
    fs.forEach((f, i) => { if (i < first) this.addFoe(f); else this.queue.push(f); });
  }

  /** real people on our side. Enemies stand up to all of them: more health, and more of them attack at once */
  players = 1;
  static tough = [1, 1, 1.9, 2.6]; static pace = [1, 1, 1.5, 2];
  crowd(n: number) {
    n = Math.max(1, Math.min(3, n)); const k = Brawl.tough[n] / Brawl.tough[this.players]; this.players = n; if (k === 1) return;
    for (const o of this.bodies) if (o.side === 'foe' && !o.gone && o.state !== 'down') { o.max = Math.max(1, Math.round(o.max * k)); o.f.hp = Math.max(1, Math.round(o.f.hp * k)); }
  }
  run(): Promise<BrawlResult> { return new Promise(r => (this.resolve = r)); }

  // ---------- collision ----------
  /** what stops a bullet or a card: walls, cars, tall things (they fly over hedges, benches and fences) */
  solidAt(px: number, py: number) {
    const w = this.world, tx = Math.floor(px / T), ty = Math.floor(py / T);
    if (tx < 0 || ty < 0 || tx >= w.w || ty >= w.h) return true;
    if (w.full[ty * w.w + tx] || SOLID_TILES.has(w.def.ground[ty][tx])) return true;
    for (const s of w.shapeAt[ty * w.w + tx]) if (s.tall && !w.knocked.has(s.tiles[0]) && px > s.x0 && px < s.x1 && py > s.y0 && py < s.y1) return true;
    for (const c of w.activeCars()) if (px >= c.x && px < c.x + c.w && py >= c.y && py < c.y + c.h) return true;
    for (const v of w.vehicles) if (v.kind === 'car' && touchesBody(v, px, py, 1)) return true;
    return false;
  }
  /** what a body standing here would be inside of: 1 = walls and props, 2 = cars, 4 = people, 8 = outside the area of the fight. The same body, shapes and sizes as on the street (walk.ts) */
  bits(x: number, y: number): number {
    const w = this.world; let b = x < this.bx0 + 5 || x > this.bx1 - 5 || y < this.by0 + 14 || y > this.by1 - 2 ? 8 : 0; if (!this.room(x, y)) b |= 1;
    const fy = y + (this.k3 < 1 ? -4.5 : 1), r = this.k3 < 1 ? BODY_R : 4.5;
    for (const v of w.vehicles) if (touchesBody(v, x, fy, r)) { b |= 2; break; }
    if (!(b & 2)) for (const c of w.activeCars()) if (circleRect(x, fy, r, c.x, c.y, c.x + c.w, c.y + c.h)) { b |= 2; break; }
    for (const e of w.ents) if (!e.hidden && !(e as any).seat && (e.px + 8 - x) ** 2 + (e.py + 8.5 - fy) ** 2 < 39) { b |= 4; break; }
    return b;
  }
  free(x: number, y: number) { return this.bits(x, y) === 0; }
  /** room for a whole body here, arms and all, next to walls, props and flower pots (b.y is 4.5px below the feet you see: that's where walls have to be checked) */
  room(x: number, y: number) {
    const w = this.world, fy = y + (this.k3 < 1 ? -4.5 : 1); if (this.k3 >= 1) return !w.hits(x, fy, 4.5, false);
    for (let v = Math.floor((fy - BODY_R) / T); v <= Math.floor((fy + BODY_R) / T); v++) for (let u = Math.floor((x - BODY_R) / T); u <= Math.floor((x + BODY_R) / T); u++) if ((u < 0 || v < 0 || u >= w.w || v >= w.h || w.full[v * w.w + u] || w.def.ground[v][u] === 'X') && circleRect(x, fy, BODY_R, u * T, v * T, u * T + T, v * T + T)) return false;
    if (w.hitShapes(x, fy, BODY_R)) return false;
    for (const d of w.decor) if ((d.x - x) ** 2 + (d.y - fy) ** 2 < (d.r + 1.6) ** 2) return false; return true;
  }
  /** move somebody without the picture jumping: what you see glides over (see ox, oy in the renderer) */
  put(b: Body, x: number, y: number) { const q = b as any, d = Math.hypot(x - b.x, y - b.y); if (d < 40) { q.ox = (q.ox || 0) + b.x - x; q.oy = (q.oy || 0) + b.y - y; } else { q.ox = q.oy = 0; } b.x = x; b.y = y; }
  /** nearest free spot to (x, y) inside the arena (spiral search) */
  nearestFree(x: number, y: number) {
    x = Math.max(this.bx0 + 6, Math.min(this.bx1 - 6, x)); y = Math.max(this.by0 + 15, Math.min(this.by1 - 3, y));
    if (this.free(x, y)) return { x, y };
    const me = this.bodies.find(b => b.ctl === 'p1' && !b.gone), ok = (px: number, py: number) => { if (!me || Math.hypot(me.x - x, me.y - y) < 1) return true; const q = this.near(px, py); return !!q && this.field(me.x, me.y).d[q[1] * this.tw + q[0]] >= 0; };   // on your side of the wall, not behind it
    for (let r = 2; r < 60; r += 2) for (let a = 0; a < 20; a++) { const px = x + Math.cos(a / 20 * Math.PI * 2) * r, py = y + Math.sin(a / 20 * Math.PI * 2) * r; if (this.free(px, py) && ok(px, py)) return { x: px, y: py }; }
    for (let r = 3; r < 130; r += 3) for (let a = 0; a < 20; a++) { const px = x + Math.cos(a / 20 * Math.PI * 2) * r, py = y + Math.sin(a / 20 * Math.PI * 2) * r; if (this.free(px, py)) return { x: px, y: py }; }
    return { x: (this.bx0 + this.bx1) / 2, y: (this.by0 + this.by1) / 2 };
  }
  /** at the start (and whenever someone ends up inside a prop or outside the arena): put them back on free ground */
  settle() { for (const b of this.bodies) if (!b.gone && !this.free(b.x, b.y)) { const q = this.nearestFree(b.x, b.y); this.put(b, q.x, q.y); } this.ok = null; this.fields.clear(); this.untangle(); }
  /** move somebody, sliding along whatever he bumps into and slipping round corners, exactly like walking down the street */
  move(b: Body, dx: number, dy: number, held = false) {
    let cur = this.bits(b.x, b.y);
    if (cur & 3) {   // a car rolled up, a throw ended in a corner: out of it, gently, without taking the controls away
      const q = this.nearestFree(b.x, b.y), d = Math.hypot(q.x - b.x, q.y - b.y); if (d > 40) { this.put(b, q.x, q.y); return; } const k = Math.min(1, 1.6 / (d || 1)); b.x += (q.x - b.x) * k; b.y += (q.y - b.y) * k; cur = this.bits(b.x, b.y);
    }
    const len0 = Math.hypot(dx, dy); if (len0 < 1e-4) return; const n = Math.max(1, Math.ceil(len0 / 1.6)), len = len0 / n, ux = dx / len0, uy = dy / len0, mx = Math.abs(ux) > 0.25, my = Math.abs(uy) > 0.25, ok = (x: number, y: number) => !(this.bits(x, y) & ~(cur & ~1));
    for (let i = 0; i < n; i++) {
      const X = b.x + ux * len, Y = b.y + uy * len, sx = Math.sign(ux) * len * 0.92, sy = Math.sign(uy) * len * 0.92;
      if (ok(X, Y)) { b.x = X; b.y = Y; }
      else if (mx && my && ok(b.x + sx, b.y)) { b.x += sx; b.vy *= 0.5; }
      else if (mx && my && ok(b.x, b.y + sy)) { b.y += sy; b.vx *= 0.5; }
      else {
        let best = 0; if (held && !(mx && my)) for (let q = 1; q <= 7 && !best; q++) for (const s of [1, -1]) { const ax = mx ? Math.sign(ux) * 2 : s * q, ay = mx ? s * q : Math.sign(uy) * 2; if (ok(b.x + ax, b.y + ay) && ok(b.x + (mx ? 0 : s * 0.8), b.y + (mx ? s * 0.8 : 0))) { best = s; break; } }
        if (!best) { b.vx = b.vy = 0; const q = b as any; q.mx = q.my = 0; break; } if (mx) b.y += best * Math.min(len * 0.8, 1); else b.x += best * Math.min(len * 0.8, 1);
      }
    }
  }
  /** walk: up to speed and to a stop the way he does on the street (wx, wy = the speed he wants, px a second) */
  go(b: Body, wx: number, wy: number, dt: number) {
    const q = b as any, held = !!(wx || wy), k = 1 - Math.exp(-dt * (held ? (b.ctl === 'ai' ? 10 : 18) : 24)); q.mx = (q.mx || 0) + (wx - (q.mx || 0)) * k; q.my = (q.my || 0) + (wy - (q.my || 0)) * k;
    if (!held && Math.hypot(q.mx, q.my) < 5) { q.mx = q.my = 0; return; } this.move(b, q.mx * dt, q.my * dt, held);
  }
  /** quick or slow on his feet: who he is, what he's wearing, his skills. Never his level: at level 100 you still run like a person */
  pace(b: Body) { const q = b as any; return Math.max(0.8, Math.min(1.45, q.pace0 * (b.spd / Math.max(1, q.spdK)))) * (q.slowT > 0 ? 0.55 : 1); }
  /** which way he looks, as a vector */
  look(b: Body): [number, number] { const a = (b as any).ang; if (a !== undefined) { const c = Math.cos(a), s = Math.sin(a); if (c * DX[b.dir] + s * DY[b.dir] > 0.5) return [c, s]; } return [DX[b.dir], DY[b.dir]]; }

  // ---------- combat helpers ----------
  alive(side: 'ally' | 'foe') { return this.bodies.filter(b => b.side === side && b.state !== 'down' && !b.gone); }
  nearest(b: Body, side: 'ally' | 'foe') {
    let best: Body | null = null, bd = 1e9;
    for (const o of this.alive(side)) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  faceTo(b: Body, x: number, y: number) {
    const dx = x - b.x, dy = y - b.y; if (dx || dy) (b as any).ang = Math.atan2(dy, dx);
    b.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }
  startAttack(b: Body) {
    if (b.comboT > 0 && b.combo < 3) b.combo++; else b.combo = 1;
    b.state = 'attack'; b.t = 0; b.dur = b.weapon.dur * (b.combo === 3 ? 1.35 : 1) * (b.ctl !== 'ai' && b.side === 'ally' ? this.on(b).haste : 1); b.hit.clear(); b.comboT = 0;
  }
  /** what the players are on: damage dealt, knockback, damage taken, attack-speed multipliers */
  mods: () => { dmg: number; kb: number; taken: number; haste: number; crew?: number } = () => ({ dmg: 1, kb: 1, taken: 1, haste: 1 });
  on(b: Body) { return b.mods || this.mods(); }
  /** hit-box scale: the 3D bodies are much slimmer than the 20px 2D sprites, so reaches shrink to match what you see */
  k3 = 1;
  rch(b: Body) { return b.weapon.reach * this.k3; }
  /** the big bosses keep going through single punches */
  heavy(b: Body) { return b.side === 'foe' && (ARCH[b.arch].boss || 0) >= 2; }
  damage(att: Body, def: Body, base: number, kb: number, fromX: number, fromY: number, knock = false) {
    if (def.inv > 0 || def.state === 'down' || def.gone) return;
    { const m = this.mods(); if (att.side === 'ally') base *= m.crew || 1; if (att.ctl !== 'ai' && att.side === 'ally') { base *= this.on(att).dmg; kb *= this.on(att).kb; } else if (def.ctl !== 'ai' && def.side === 'ally') base *= this.on(def).taken; }
    const eff = effectiveness(ARCH[att.arch].type, ARCH[def.arch].type);
    const mult = eff > 1 ? 1.25 : eff < 1 ? 0.8 : 1;
    const crit = Math.random() < (att.effects.has('crit') ? 0.18 : 0.06); if (def.effects.has('tough')) base *= 0.85; const PA = (att as any).pw as Power, PD = (def as any).pw as Power; base *= PA.dmg * PD.taken;
    // online: a friend many levels above or below fights as if he were close to the level of this fight, so it is fair for everybody
    const near = (l: number, o: number) => Math.max(o - 2, Math.min(o + 2, l)), aL = att.net ? near(att.f.level, def.f.level) : att.f.level, dL = def.net ? near(def.f.level, att.f.level) : def.f.level;
    const lv = hitK(aL) * (2.1 * def.f.level + 10) / (2.1 * dL + 10) * (att.side === 'ally' ? 1 + 0.04 * skill(att.f, 'power') : 1), atkS = att.atk * (1.1 * aL + 5) / (1.1 * att.f.level + 5), defS = def.def * (1.1 * dL + 5) / (1.1 * def.f.level + 5);
    let dmg = Math.max(1, Math.round(base * lv * (atkS / (atkS + defS)) * 2 * mult * (crit ? 1.5 : 1) * (0.85 + Math.random() * 0.3)));
    if ((def as any).open > 0) dmg = Math.round(dmg * 1.9);
    if (this.heavy(att)) dmg = Math.max(1, Math.round(dmg * 0.72));   // a boss has the health of three: he doesn't need the fists of three
    def.f.hp = Math.max(0, def.f.hp - dmg); if (PA.weapon) this.touched(att, def, dmg);
    if (def.f.hp <= 0 && def.side === 'ally' && PD.again && !(def as any).rose) { (def as any).rose = true; def.f.hp = Math.max(1, Math.round(def.max * 0.35)); def.inv = 1.2; this.ring(def.x, def.y, 'dream', 34); this.floaters.push({ x: def.x, y: def.y - 32, text: 'NOT TODAY', color: EL.dream.color, t: 1.2 }); }
    if (def.effects.has('thorns') && att.f.hp > 1) { const back = Math.min(att.f.hp - 1, Math.max(1, Math.round(dmg * 0.2))); att.f.hp -= back; this.floaters.push({ x: att.x, y: att.y - 26, text: String(back), color: '#c8d0dc', t: 0.6 }); }
    if (att.effects.has('vamp') && att.f.hp < att.max) att.f.hp = Math.min(att.max, att.f.hp + Math.max(1, Math.round(dmg * 0.12)));
    def.flash = 0.15; def.inv = 0.14; sfx.play('hit');
    const ang = Math.atan2(def.y - fromY, def.x - fromX);
    def.vx = Math.cos(ang) * 55 * kb; def.vy = Math.sin(ang) * 55 * kb;
    att.meter = Math.min(100, att.meter + (att.effects.has('meter') ? 16 : 8) * PA.meter * (1 + 0.15 * skill(att.f, 'show'))); def.meter = Math.min(100, def.meter + 5);
    this.floaters.push({ x: def.x, y: def.y - 22, text: String(dmg) + (crit ? '!' : ''), color: def.side === 'foe' ? (crit ? '#ffd23a' : '#ffffff') : '#ff7a6a', t: 0.7 });
    this.shake = Math.max(this.shake, crit || kb > 1.5 ? 0.18 : 0.08);
    if (def.f.hp <= 0) { this.letGo(def); def.state = 'down'; def.t = 0; def.vx *= 1.6; def.vy *= 1.6; (def as any).lay = this.world.layAngle(def.x, def.y - 4.5, ang + Math.PI); }
    else if (knock && !this.heavy(def)) { this.letGo(def); def.state = 'floor'; def.t = 0; def.dur = 1.05; def.inv = 1.15; }   // on the ground, then back up
    else if (this.heavy(def)) { const q = def as any, busy = ['windup', 'attack', 'special', 'aim'].includes(def.state); def.vx *= 0.3; def.vy *= 0.3; q.poise = (q.poise || 0) + kb; if (q.poise >= (busy ? 4.5 : 2.6)) { q.poise = 0; def.state = 'hurt'; def.t = 0; def.dur = 0.3; q.rage = 1; def.cd = 0; } }   // a boss doesn't flinch at every punch: it takes a few, then he staggers once and comes back angry
    else if (def.side === 'foe' && ((def as any).took = this.t - ((def as any).tookT || -9) < 0.9 ? ((def as any).took || 0) + 1 : 1, (def as any).tookT = this.t, (def as any).took > 3) && kb < 1.6) { (def as any).took = 0; def.inv = 0.3; def.cd = 0; def.vx *= 0.4; def.vy *= 0.4; }   // nobody lets himself be hit forever: after three in a row he shrugs one off and swings back
    else if (def.state !== 'attack' || kb > 1.3) { def.state = 'hurt'; def.t = 0; def.dur = 0.22 + 0.06 * kb; }
    if ((def as any).chair && ['hurt', 'floor', 'down'].includes(def.state)) this.dropChair(def, true);
    if (knock || kb > 1.5 || def.state === 'down') tipNear(this.world, def.x, def.y - 4.5, 9, fromX, fromY - 4.5);
    if (def.ctl === 'net') this.onNet?.(def, def.state === 'hurt' || def.state === 'floor' ? def.state : 'hit');
  }
  // ---------- enchanted things (enchant.ts) ----------
  /** a ring for the 3D view to draw: where, which colour, how wide. It travels as a floater nobody reads, so friends online see it too */
  ring(x: number, y: number, k: El, r: number) { this.floaters.push({ x, y, text: `\u200b${k}${Math.round(r)}`, color: EL[k].color, t: 0.45 }); }
  /** an enchanted weapon landed */
  private touched(att: Body, def: Body, dmg: number) {
    const P = (att as any).pw as Power, q = def as any, k = P.weapon!.k, big = this.heavy(def), say = (t: string, c: string) => this.floaters.push({ x: def.x, y: def.y - 32, text: t, color: c, t: 0.8 }); q.lit = k; q.litT = 1.2;
    if (P.burn && def.f.hp > 0) { q.burnD = Math.max(q.burnD || 0, dmg * P.burn / 3); q.burnT = 2.6; q.burnBy = att; }
    if (P.frost) q.slowT = Math.max(q.slowT || 0, big ? 0.6 : 1.6);
    if (P.drink && att.f.hp > 0) att.f.hp = Math.min(att.max, att.f.hp + Math.max(1, Math.round(dmg * P.drink)));
    if (def.f.hp > 0 && !big) { if (P.freeze && Math.random() < P.freeze) { q.stopT = 1.1; q.stopK = 'moon'; say('FROZEN', EL.moon.color); } else if (P.dizzy && Math.random() < P.dizzy) { q.stopT = 1.3; q.stopK = 'dream'; say('DIZZY', EL.dream.color); } }
    // the finisher: the third blow of a combination (or a special) does something to everybody round him
    if (P.wave && !(att as any).waving && (att.combo === 3 || att.state === 'special') && !((att as any).waveT > 0)) {
      (att as any).waving = true; (att as any).waveT = 0.5; const R = (k === 'dawn' ? 46 : 32) * (P.wave > 1.4 ? 1.2 : 1); this.ring(def.x, def.y, k, R);
      for (const o of this.bodies) { if (o.side === att.side || o.gone || o.state === 'down' || Math.hypot(o.x - def.x, o.y - def.y) > R) continue; const z = o as any; if (o !== def && k !== 'dream') { o.inv = 0; this.damage(att, o, att.weapon.dmg * (k === 'dawn' ? 0.9 : k === 'star' ? 0.75 : 0.4) * P.wave * 0.8, 1.2, def.x, def.y); } if (this.heavy(o) || o.f.hp <= 0) continue; if (k === 'moon') { z.stopT = Math.max(z.stopT || 0, 0.9); z.stopK = 'moon'; z.slowT = 2; } if (k === 'dream') { z.stopT = Math.max(z.stopT || 0, 1.5); z.stopK = 'dream'; } }
      sfx.play('heavy', 0.7); this.shake = Math.max(this.shake, 0.2); (att as any).waving = false;
    }
  }
  /** burning, slow, frozen, dizzy: once a frame for everybody. true = he can't do anything right now */
  private status(b: Body, dt: number): boolean {
    const q = b as any; if (q.waveT > 0) q.waveT -= dt; if (q.litT > 0) q.litT -= dt; if (q.slowT > 0) q.slowT -= dt;
    if (q.pw.regen && b.f.hp > 0 && b.state !== 'down' && b.f.hp < b.max) { q.reg = (q.reg || 0) + b.max * q.pw.regen * dt; if (q.reg >= 1) { const n = Math.floor(q.reg); q.reg -= n; b.f.hp = Math.min(b.max, b.f.hp + n); } }
    if (q.burnT > 0 && b.f.hp > 0 && b.state !== 'down') { q.burnT -= dt; q.burnA = (q.burnA || 0) + dt; if (q.burnA > 0.85) { q.burnA = 0; const d = Math.max(1, Math.round(q.burnD)); b.f.hp = Math.max(1, b.f.hp - d); q.lit = 'star'; q.litT = 0.5; this.floaters.push({ x: b.x + 4, y: b.y - 20, text: String(d), color: EL.star.color, t: 0.6 }); if (b.f.hp <= 1 && b.side === 'foe') { b.inv = 0; this.damage(q.burnBy || b, b, 4, 0.3, b.x, b.y + 4); } } }
    if (q.stopT > 0 && b.state !== 'down') { q.stopT -= dt; if (['held', 'thrown', 'floor', 'hurt'].includes(b.state) || b.ctl !== 'ai') return false; b.state = 'hurt'; b.t = 0.05; b.dur = 0.3; b.vx *= 0.8; b.vy *= 0.8; q.lit = q.stopK; q.litT = 0.2; if (q.stopT <= 0) { b.state = 'idle'; b.cd = 0.5; } return true; }
    return false;
  }
  throwProj(b: Body, tx: number, ty: number) {
    const kind = b.weapon.proj || 'card';
    const sp = kind === 'bullet' ? 230 : kind === 'spray' ? 90 : 140;
    const ang = Math.atan2(ty - (b.y - 8), tx - b.x);
    this.proj.push({ x: b.x + Math.cos(ang) * 8, y: b.y - 8 + Math.sin(ang) * 8, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, dmg: b.weapon.dmg, kb: b.weapon.kb, side: b.side, kind, life: kind === 'spray' ? 0.5 : 2, from: b });
  }

  // ---------- update ----------
  update(dt: number) {
    for (const b of this.bodies as any[]) if (b.ox || b.oy) { const k = Math.exp(-dt * 11); b.ox = Math.abs(b.ox * k) < 0.05 ? 0 : b.ox * k; b.oy = Math.abs(b.oy * k) < 0.05 ? 0 : b.oy * k; }
    this.t += dt; this.banner = Math.max(0, this.banner - dt); this.shake = Math.max(0, this.shake - dt);
    for (const f of this.floaters) { f.t -= dt; f.y -= dt * 18; }
    this.floaters = this.floaters.filter(f => f.t > 0);
    if (this.endT >= 0) {
      this.endT -= dt;
      for (const b of this.bodies) this.physics(b, dt);
      if (this.endT < 0) this.resolve({ outcome: this.outcome!, foes: this.bodies.filter(b => b.side === 'foe'), allies: this.bodies.filter(b => b.side === 'ally') });
      return;
    }
    if ((this.checkT -= dt) <= 0) { this.checkT = this.free_ ? 2.5 : 0.8; if (!this.free_ || this.alive('foe').some(b => { const me = this.bodies.find(q => q.ctl === 'p1'); return !!me && Math.hypot(b.x - me.x, b.y - me.y) < 120; })) this.untangle(); }
    if (this.free_) this.follow(dt);
    const engaged = this.bodies.filter(b => b.side === 'foe' && (b.state === 'windup' || b.state === 'attack' || b.state === 'aim')).length;
    let tokens = 1 + this.players - engaged;   // each player more, one enemy more dares to attack
    for (const b of this.bodies) {
      if (b.gone) continue;
      if (b.jumpT && b.jumpT > 0) b.jumpT = Math.max(0, b.jumpT - dt);
      if ((b as any).open > 0) (b as any).open -= dt;
      b.anim += dt; b.inv = Math.max(0, b.inv - dt); b.flash = Math.max(0, b.flash - dt); b.cd -= b.side === 'foe' ? dt * Brawl.pace[this.players] : dt; b.comboT = Math.max(0, b.comboT - dt);
      b.t += dt; if (this.status(b, dt)) { this.physics(b, dt); continue; }
      if ((b.ctl === 'p1' || b.ctl === 'p2') && b.state !== 'down') this.locking(b, b.ctl === 'p1' ? input : input2);   // in any state: a click mid-punch counts
      if (b.state === 'down') {
        if (b.side === 'foe' && b.t > 1.1) b.gone = true;
        if (b.side === 'ally') this.reviveCheck(b, dt);
        { const x = b.x, y = b.y; this.physics(b, dt); if (this.k3 < 1 && Math.hypot(b.x - x, b.y - y) > 0.05) (b as any).lay = this.world.layAngle(b.x, b.y - 4.5, (b as any).lay ?? 0); } continue;
      }
      if (b.state === 'hurt') { if (b.t >= b.dur) b.state = 'idle'; this.physics(b, dt); continue; }
      if (b.state === 'floor') { if (b.t >= b.dur) { b.state = 'idle'; b.inv = 0.35; b.cd = Math.max(b.cd, 0.4); } this.physics(b, dt); continue; }
      if (b.state === 'jkick') { this.kicking(b, dt); continue; }
      if (b.state === 'grab') { this.holding(b, dt); continue; }
      if (b.state === 'held') { this.struggle(b); continue; }
      if (b.state === 'thrown') { this.flying(b, dt); continue; }
      if (b.state === 'enter') { const tg = this.nearest(b, 'ally'); if (tg) this.faceTo(b, tg.x, tg.y); if (b.t >= 0.45) b.state = 'idle'; continue; }
      if (b.state === 'attack') {
        const k = b.t / b.dur;
            if (k > 0.3 && k < 0.75) this.meleeHits(b);
        if (k > 0.55 && (b as any).bufB > 0 && b.cd <= 0) { b.state = 'idle'; continue; }   // a dodge gets you out of the end of a swing
        if (b.t >= b.dur) { b.state = 'idle'; b.comboT = 0.32; if (b.side === 'foe') b.cd = ((b.ai === 'melee' ? 0.9 : 1.2) + Math.random() * 0.8) * (this.heavy(b) ? 0.6 : 1); }
        this.physics(b, dt); continue;
      }
      if (b.state === 'special') {
        if (b.t > 0.15 && b.t < 0.45) for (const o of this.bodies) if (o.side !== b.side && !b.hit.has(o.id) && Math.hypot(o.x - b.x, o.y - b.y) < 30 * this.k3) { b.hit.add(o.id); this.damage(b, o, b.weapon.dmg * 2.2 + 6, 2.2, b.x, b.y); }
        b.dir = (['down', 'left', 'up', 'right'] as Dir[])[Math.floor(b.t * 16) % 4]; (b as any).ang = undefined;
        if (b.t >= 0.55) b.state = 'idle';
        continue;
      }
      if (b.state === 'dodge') {
        const q = b as any, k = rollSpeed(b.t / 0.42); if (q.dvx !== undefined && b.vx) { this.move(b, q.dvx * k * dt, q.dvy * k * dt); } else this.move(b, b.vx * dt, b.vy * dt);
        if (b.t >= 0.42) { b.state = 'idle'; b.vx = b.vy = 0; }
        continue;
      }
      if (b.state === 'windup') {
        if (b.t >= b.dur) {
          if (b.ai === 'throw') { const tg = this.nearest(b, b.side === 'foe' ? 'ally' : 'foe'); if (tg) this.throwProj(b, tg.x, tg.y - 8); b.state = 'idle'; b.cd = 1.4 + Math.random(); }
          else { const nx = (b as any).next, tg = this.nearest(b, b.side === 'foe' ? 'ally' : 'foe'); (b as any).next = null; if (nx === 'jkick' && tg) this.jumpKick(b, { x: tg.x - b.x, y: tg.y - b.y }); else if (nx === 'grab') this.grab(b); else this.startAttack(b); }
        }
        continue;
      }
      if (b.state === 'aim') {
        const tg = this.nearest(b, 'ally');
        if (tg && b.t < b.dur - 0.18) { b.aimX = tg.x; b.aimY = tg.y - 8; this.faceTo(b, tg.x, tg.y); }
        if (b.t >= b.dur) { this.throwProj(b, b.aimX, b.aimY); b.state = 'idle'; b.cd = 1.8 + Math.random() * 0.8; this.shake = 0.1; }
        continue;
      }
      if (b.ctl === 'net') { this.physics(b, dt); continue; }
      // idle / walk: control
      if (b.ctl === 'ai') {
        const px = b.x, py = b.y;
        tokens = this.aiThink(b, dt, tokens);
        // safety net: an AI that keeps "walking" but stays within a few pixels (stuck, or jittering in a
        // corner behind furniture) is put back into play at a reachable spot
        const st = b as Body & { ax?: number; ay?: number };
        if (st.ax === undefined || Math.hypot(b.x - st.ax, b.y - (st.ay ?? b.y)) > 8 || b.state !== 'walk') { st.ax = b.x; st.ay = b.y; b.reviveT = 0; }
        else b.reviveT += dt;
        void px; void py;
        if (b.reviveT > (this.free_ ? 7 : 3.5) && !((b as any).orbT > 0 && b.cd > 0)) { const sp = this.spawnPoint(); b.x = sp.x; b.y = sp.y; st.ax = sp.x; st.ay = sp.y; b.reviveT = 0; b.state = 'enter'; b.t = 0; }
      }
      else this.playerControl(b, b.ctl === 'p1' ? input : input2, dt);
      this.physics(b, dt);
    }
    for (const b of this.bodies) if (b.ctl === 'net' && !b.gone && b.rx !== undefined && !['hurt', 'down', 'enter', 'held', 'thrown', 'floor'].includes(b.state)) { const k = Math.min(1, dt * 20); b.x += (b.rx - b.x) * k; b.y += (b.ry! - b.y) * k; }   // where he says he is
    this.updateProj(dt);
    // keep bodies from stacking
    for (const a of this.bodies) for (const b of this.bodies) {
      if (a === b || a.gone || b.gone || a.state === 'down' || b.state === 'down' || a.state === 'held' || b.state === 'held' || a.state === 'thrown' || b.state === 'thrown') continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      const sep = this.k3 < 1 ? 7 : 10;
      if (d > 0 && d < sep) { const p = (sep - d) / 2; if (a.ctl !== 'net') this.move(a, -dx / d * p, -dy / d * p); if (b.ctl !== 'net') this.move(b, dx / d * p, dy / d * p); }
    }
    // reinforcements
    if (this.queue.length && this.alive('foe').length < 3) { const q = this.addFoe(this.queue.shift()!), k = Brawl.tough[this.players]; q.max = Math.round(q.max * k); q.f.hp = q.max; }
    // end conditions
    if (this.free_ && this.endT < 0 && this.alive('ally').length && (this.farT > 2.2 || (this.farT > 0 && !this.alive('foe').length && !this.queue.length && this.bodies.some(b => (b as any).lost)))) { this.outcome = 'run'; this.endT = 0.05; return; }
    if (!this.alive('foe').length && !this.queue.length && this.bodies.every(b => b.side !== 'foe' || b.gone || b.state === 'down')) { this.outcome = 'win'; this.endT = this.free_ ? 0.9 : 1.6; }
    else if (!this.alive('ally').length) { this.outcome = 'lose'; this.endT = 1.6; }
  }
  physics(b: Body, dt: number) {
    if (!(b.jumpT && b.jumpT > 0.05) && !b.gone && b.state !== 'held') shove(this.world, b.x, b.y - (this.k3 < 1 ? 4.5 : 0), this.k3 < 1 ? 5 : 7, Math.hypot(b.vx, b.vy) + (b.state === 'walk' ? 40 : 0) + ((b as any).fast ? 40 : 0));
    if (Math.abs(b.vx) > 1 || Math.abs(b.vy) > 1) { this.move(b, b.vx * dt, b.vy * dt); const fr = Math.exp(-9 * dt); b.vx *= fr; b.vy *= fr; }
    else { b.vx = 0; b.vy = 0; }
  }
  reviveCheck(b: Body, dt: number) {
    const helper = this.alive('ally').find(o => Math.hypot(o.x - b.x, o.y - b.y) < 22);
    if (helper) { b.reviveT += dt; if (b.reviveT > 1.6) { b.state = 'idle'; b.f.hp = Math.ceil(b.max * 0.35); b.inv = 1; b.reviveT = 0; this.floaters.push({ x: b.x, y: b.y - 22, text: 'BACK UP!', color: '#7aff7a', t: 1 }); if (b.ctl === 'net') { b.rx = b.x; b.ry = b.y; this.onNet?.(b, 'up'); } } }
    else b.reviveT = Math.max(0, b.reviveT - dt);
  }
  /** a hit lands only if the target is in front, within the weapon's reach (fist, blade or swing) and roughly in line */
  meleeHits(b: Body) {
    const far = b.ctl === 'net' ? 2 : 0, r = this.rch(b) + far, [fx, fy] = this.look(b), t3 = this.k3 < 1;
    const swing = b.weapon.kind === 'club' || b.weapon.kind === 'chain' || b.weapon.kind === 'bottle' || b.weapon.kind === 'chair', chair = b.weapon.kind === 'chair'; let landed = 0;
    const maxF = r + (t3 ? 0.5 : 5), maxL = (t3 ? 5.5 : 10) * (swing ? 1.35 : 1);
    for (const o of this.bodies) {
      if (o.side === b.side || b.hit.has(o.id) || o.gone || o.state === 'down') continue;
      const dx = o.x - b.x, dy = o.y - b.y, fwd = dx * fx + dy * fy, lat = Math.abs(dx * fy - dy * fx);
      // somebody close on the diagonal counts too: otherwise two people standing still can miss each other forever
      // 2D sprites are chunky, so the flat fallback keeps its original, more generous box
      const cx = b.x + fx * r * 0.65, cy = b.y + fy * r * 0.65, hw = (DY[b.dir] === 0 ? r * 0.6 : r * 0.7) + 5, hh = (DX[b.dir] === 0 ? r * 0.6 : 10) + 7;
      const inBox = t3 ? (fwd > -2 && fwd < maxF && lat < maxL || fwd > 0 && lat <= fwd * 1.05 && Math.hypot(dx, dy) < maxF) : (Math.abs(o.x - cx) < hw && Math.abs(o.y - cy) < hh);
      if (inBox) {
        b.hit.add(o.id);
        const fin = b.combo === 3;
        this.damage(b, o, b.weapon.dmg * (fin ? 1.4 : 1), b.weapon.kb * (fin ? 2.2 : 1), b.x, b.y, chair); landed++;
        if (b.weapon.stun && Math.random() < b.weapon.stun && o.f.hp > 0 && !this.heavy(o) && o.ctl !== 'net') { o.state = 'hurt'; o.t = 0; o.dur = 0.9; o.vx = o.vy = 0; o.flash = 0.3; this.floaters.push({ x: o.x, y: o.y - 30, text: 'SHOCKED', color: '#8ad8ff', t: 0.8 }); }
      }
    }
    if (chair && landed) this.wearChair(b);
  }
  playerControl(b: Body, inp: Input, dt: number) {
    const v = inp.vec();
    const q0 = b as any, sprint = inp.isHeld('b') || inp.isHeld('run'), sp = T * (sprint ? 5.4 : 3.7) * this.pace(b), early = q0.bufA > 0; let earlyB = q0.bufB > 0; q0.bufA = q0.bufB = 0;
    // the run button, as on the street: a tap is a dodge, holding it is running
    if (inp.hit('b')) q0.bT = 0; else if (q0.bT >= 0) q0.bT += dt; if (q0.bT >= 0 && !inp.isHeld('b')) { earlyB = earlyB || q0.bT < 0.24; q0.bT = -1; } else if (q0.bT > 0.16) q0.bT = -1;
      // the same walk and run as on the street; a button pressed a moment too early still counts
    if ((b.jumpT || 0) > 0.06 && (inp.hit('a') || inp.hit('x'))) { { const lk = (b as any).lock as Body | null; this.jumpKick(b, lk ? { x: lk.x - b.x, y: lk.y - b.y } : v.x || v.y ? v : { x: DX[b.dir], y: DY[b.dir] }); } return; }   // in the air, a punch becomes a flying kick
    if (inp.hit('grab') || inp.hit('emote')) { if (v.x || v.y) this.faceVec(b, v); this.grab(b); return; }
    if (inp.hit('a') || early) { this.aimAt(b, v); this.startAttack(b); return; }
    if (inp.hit('jump') && !(b.jumpT && b.jumpT > 0)) { b.jumpT = 0.5; b.inv = Math.max(b.inv, 0.42); sfx.play('jump'); }
    if (earlyB && b.cd <= 0) {
      const d = (v.x || v.y) ? v : { x: DX[b.dir], y: DY[b.dir] }; const n = Math.hypot(d.x, d.y) || 1;
      b.state = 'dodge'; b.t = 0; b.dur = 0.42; (b as any).dvx = b.vx = d.x / n * 140; (b as any).dvy = b.vy = d.y / n * 140; b.inv = (b.effects.has('dodge') ? 0.45 : 0.32) + (b as any).pw.inv + 0.02 * skill(b.f, 'feet'); b.cd = 0.55; if (v.x || v.y) this.faceVec(b, v); sfx.play('jump'); return;
    }
    if (b.ctl === 'p1' && (inp.hit('inv') || inp.hit('map'))) this.glass(b);
    if (inp.hit('x') && b.meter < 100) { this.aimAt(b, v); this.startAttack(b); return; }   // C hits, like in the street, until the special is ready
    if (inp.hit('x') && b.meter >= 100) { b.state = 'special'; b.t = 0; b.meter = 0; b.hit.clear(); this.shake = 0.15; return; }
    if (inp.hit('y')) { if (this.reserve && b.ctl === 'p1') this.call(b); else this.eat(b); }
    if (v.x || v.y) {
      const n = Math.hypot(v.x, v.y);
      this.go(b, v.x / n * sp, v.y / n * sp, dt);
      this.faceVec(b, v); const lk = (b as any).lock as Body | null; if (lk) { this.faceTo(b, lk.x, lk.y); (b as any).ang = Math.atan2(lk.y - b.y, lk.x - b.x); }   // locked on: walk any way, keep facing him
      b.state = 'walk'; (b as any).fast = sprint;
    } else { this.go(b, 0, 0, dt); b.state = 'idle'; }
  }
  // ---------------------------------------------------------------- flying kicks, grabs and throws
  /** a jump kick: off the ground, one leg out, whoever it meets ends up on the floor */
  jumpKick(b: Body, v: { x: number; y: number }) {
    const n = Math.hypot(v.x, v.y) || 1, x = v.x / n, y = v.y / n; this.faceVec(b, { x, y }); (b as any).ang = Math.atan2(y, x);
    if (!((b.jumpT || 0) > 0)) { b.jumpT = 0.5; sfx.play('jump'); } b.jumpT = Math.max(b.jumpT!, 0.36);
    b.state = 'jkick'; b.t = 0; b.dur = b.jumpT! + 0.06; b.hit.clear(); b.vx = x * 125; b.vy = y * 125; b.inv = Math.max(b.inv, 0.12);
  }
  kicking(b: Body, dt: number) {
    const sp = Math.hypot(b.vx, b.vy); if (sp > 1) { this.move(b, b.vx * dt, b.vy * dt); const k = Math.exp(-2.2 * dt); b.vx *= k; b.vy *= k; }
    if (b.t > 0.05 && b.t < b.dur - 0.04) {
      const fx = sp > 1 ? b.vx / sp : DX[b.dir], fy = sp > 1 ? b.vy / sp : DY[b.dir], r = (this.rch(b) + 6) * (this.k3 < 1 ? 1 : 1.2), side = this.k3 < 1 ? 6.5 : 11;
      for (const o of this.bodies) {
        if (o.side === b.side || b.hit.has(o.id) || o.gone || ['down', 'floor', 'thrown'].includes(o.state)) continue;
        const dx = o.x - b.x, dy = o.y - b.y, fwd = dx * fx + dy * fy, lat = Math.abs(dx * fy - dy * fx);
        if (fwd > -2 && fwd < r && lat < side) { b.hit.add(o.id); this.damage(b, o, Math.max(9, b.weapon.dmg) * 1.7, 2.4, b.x, b.y, true); b.vx *= -0.25; b.vy *= -0.25; this.shake = Math.max(this.shake, 0.16); }
      }
    }
    if (b.t >= b.dur) { b.state = 'idle'; b.vx = b.vy = 0; b.cd = Math.max(b.cd, b.side === 'foe' ? 1.1 : 0.2); }
  }
  /** whoever is right in front and can be lifted; online, only the ones this PC moves */
  private grabbable(b: Body) {
    if ((this as any).mirror) return null; const fx = DX[b.dir], fy = DY[b.dir], r = this.k3 < 1 ? 12 : 18;
    let best: Body | null = null, bd = 1e9;
    for (const o of this.bodies) {
      if (o.side === b.side || o.gone || this.heavy(o) || !['idle', 'walk', 'hurt', 'windup', 'attack'].includes(o.state) || (o.jumpT || 0) > 0.05) continue;
      const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy); if (d < r && dx * fx + dy * fy > -3 && d < bd) { bd = d; best = o; }
    }
    return best;
  }
  grab(b: Body) {
    if ((this as any).mirror) { b.state = 'grab'; b.t = 0; b.dur = 0.28; (b as any).held = null; return; }   // a friend's PC: the owner of the fight decides what he got
    if ((b as any).chair) { this.dropChair(b, false); return; }   // grab with a chair in hand: put it down
    const o = this.grabbable(b); if (!o && this.pickChair(b)) return; b.t = 0; b.hit.clear(); (b as any).knees = 0; (b as any).kneeT = 0;
    if (!o) { b.state = 'grab'; b.dur = 0.28; (b as any).held = null; return; }   // grabbed air
    b.state = 'grab'; b.dur = b.side === 'foe' ? 0.8 : 1.7; (b as any).held = o; (o as any).holder = b; (o as any).esc = 0;
    o.state = 'held'; o.t = 0; o.vx = o.vy = 0; this.faceTo(o, b.x, b.y); sfx.play('bump'); if (o.ctl === 'net') this.onNet?.(o, 'held');
    if (o.ctl === 'p1' || o.ctl === 'p2') this.floaters.push({ x: o.x, y: o.y - 28, text: 'GRABBED! MASH TO BREAK FREE', color: '#ffd23a', t: 1.2 });
  }
  holding(b: Body, dt: number) {
    const o = (b as any).held as Body | null; (b as any).kneeT = Math.max(0, ((b as any).kneeT || 0) - dt);
    if (!o) { if (b.t >= b.dur) { b.state = 'idle'; b.cd = Math.max(b.cd, b.side === 'foe' ? 1 : 0.15); } return; }
    if (o.gone || o.state !== 'held' || (o as any).holder !== b) { (b as any).held = null; b.state = 'idle'; return; }
    const fx = DX[b.dir], fy = DY[b.dir], gap = this.k3 < 1 ? 6.5 : 10, ox = b.x + fx * gap, oy = b.y + fy * gap * 0.8;
    if (this.free(ox, oy)) { o.x = ox; o.y = oy; } this.faceTo(o, b.x, b.y);
    if (b.ctl === 'ai') { if (b.t >= b.dur) this.throwOut(b, o, fx, fy); return; }
    if (b.ctl === 'net') { const cmd = (b as any).netCmd; (b as any).netCmd = null; if (cmd === 'knee') this.knee(b, o); else if (cmd || b.t >= b.dur) this.throwOut(b, o, cmd ? cmd[1] : fx, cmd ? cmd[2] : fy); return; }   // a friend's PC sends what he presses
    const inp = b.ctl === 'p1' ? input : input2, v = inp.vec();
    if ((inp.hit('a') || inp.hit('x')) && (b as any).kneeT <= 0 && (b as any).knees < 3) { this.knee(b, o); return; }
    if (inp.hit('grab') || inp.hit('emote') || inp.hit('b') || inp.hit('jump') || b.t >= b.dur || ((b as any).knees >= 3 && (b as any).kneeT <= 0)) { const n = Math.hypot(v.x, v.y); this.throwOut(b, o, n ? v.x / n : fx, n ? v.y / n : fy); }
  }
  knee(b: Body, o: Body) {
    if ((b as any).knees >= 3) return; (b as any).knees++; (b as any).kneeT = 0.3; this.damage(b, o, Math.max(5, b.weapon.dmg * 0.7), 0, b.x, b.y); o.vx = o.vy = 0;
    if (o.f.hp > 0) { o.state = 'held'; (o as any).holder = b; } else { (b as any).held = null; b.state = 'idle'; }
  }
  /** off he goes: he flies, knocks over whoever he lands on, and stays down a moment */
  throwOut(b: Body, o: Body, x: number, y: number) {
    (b as any).held = null; (o as any).holder = null; b.state = 'grab'; b.t = 0; b.dur = 0.32; (b as any).threw = 0.32; this.faceVec(b, { x, y });
    o.state = 'thrown'; o.t = 0; o.dur = 0.5; o.vx = x * 175; o.vy = y * 175; o.jumpT = 0.44; o.inv = 0; o.hit.clear(); (o as any).by = b; sfx.play('jump'); if (o.ctl === 'net') this.onNet?.(o, 'thrown');
  }
  flying(o: Body, dt: number) {
    tipNear(this.world, o.x, o.y - 4.5, 7, o.x - o.vx, o.y - 4.5 - o.vy);
    const bx = o.x, by = o.y; this.move(o, o.vx * dt, o.vy * dt); const wall = Math.hypot(o.x - bx, o.y - by) < Math.hypot(o.vx, o.vy) * dt * 0.3, att = ((o as any).by as Body) || o;
    for (const q of this.bodies) if (q !== o && q.side === o.side && !q.gone && !o.hit.has(q.id) && !['down', 'floor', 'thrown', 'held'].includes(q.state) && Math.hypot(q.x - o.x, q.y - o.y) < (this.k3 < 1 ? 7 : 11)) { o.hit.add(q.id); this.damage(att, q, 8, 1.8, o.x, o.y, true); }   // bowling
    if (o.t >= o.dur || wall) { o.vx *= 0.2; o.vy *= 0.2; o.jumpT = 0; this.shake = Math.max(this.shake, 0.14); o.state = 'idle'; this.damage(att, o, Math.max(12, att.weapon.dmg * 1.6) * (wall ? 1.3 : 1) * (this.heavy(att) ? 1.4 : 1), 0.5, o.x - o.vx, o.y - o.vy, true); if (wall) this.floaters.push({ x: o.x, y: o.y - 26, text: 'WALL!', color: '#ffd23a', t: 0.8 }); }
  }
  /** held: mash anything to get out; let go when the one holding him is hit or falls */
  struggle(b: Body) {
    const h = (b as any).holder as Body | null; if (!h || h.gone || h.state !== 'grab' || (h as any).held !== b) { (b as any).holder = null; b.state = 'idle'; return; }
    if (b.ctl === 'net') { if (((b as any).esc || 0) >= 5) this.breakFree(b, h); return; }
    if (b.ctl !== 'p1' && b.ctl !== 'p2') return; const inp = b.ctl === 'p1' ? input : input2;
    if (inp.hit('a') || inp.hit('x') || inp.hit('b') || inp.hit('jump') || inp.hit('y')) { (b as any).esc = ((b as any).esc || 0) + 1; b.flash = 0.06; if ((b as any).esc >= 5) this.breakFree(b, h); }
  }
  breakFree(b: Body, h: Body) {
    { (b as any).esc = 0; if (b.ctl === 'net') this.onNet?.(b, 'free'); this.letGo(b); h.state = 'hurt'; h.t = 0; h.dur = 0.45; b.state = 'idle'; b.inv = 0.5; const a = Math.atan2(b.y - h.y, b.x - h.x); b.vx = Math.cos(a) * 70; b.vy = Math.sin(a) * 70; this.floaters.push({ x: b.x, y: b.y - 26, text: 'BROKE FREE', color: '#8affb0', t: 0.9 }); }
  }
  /** whatever grip there was on him, or his grip on somebody, ends */
  letGo(b: Body) {
    const h = (b as any).holder as Body | null; if (h && (h as any).held === b) { (h as any).held = null; if (h.state === 'grab') { h.state = 'idle'; } } (b as any).holder = null;
    const o = (b as any).held as Body | null; if (o && (o as any).holder === b) { (o as any).holder = null; if (o.state === 'held') o.state = 'idle'; } (b as any).held = null;
  }
  // ---------------------------------------------------------------- chairs
  pickChair(b: Body) {
    if (this.noProps || (this as any).mirror || (b as any).chair) return false; const c = nearChair(this.world, b.x + DX[b.dir] * 4, b.y - 4.5 + DY[b.dir] * 4, 12); if (!c) return false;
    c.held = b; c.tip = 0; (b as any).chair = c; (b as any).wpn0 = (b as any).wpn0 || b.weapon; b.weapon = CHAIR; b.state = 'grab'; b.t = 0; b.dur = 0.25; (b as any).held = null; sfx.play('select'); return true;
  }
  dropChair(b: Body, fallen: boolean) {
    const c = (b as any).chair as Loose | null; if (!c) return; (b as any).chair = null; if ((b as any).wpn0) b.weapon = (b as any).wpn0;
    if (c.held === b) putDown(this.world, c, b.x + DX[b.dir] * 5, b.y - 4.5 + DY[b.dir] * 5, Math.random() * 6.28, fallen);
  }
  /** a chair takes a few hits, then it's firewood */
  wearChair(b: Body) {
    const c = (b as any).chair as Loose | null; if (!c) return; c.hits++; this.shake = Math.max(this.shake, 0.18);
    if (c.hits >= CHAIR_HITS) { c.gone = true; c.held = null; (b as any).chair = null; if ((b as any).wpn0) b.weapon = (b as any).wpn0; this.floaters.push({ x: b.x, y: b.y - 30, text: 'CHAIR BROKEN', color: '#ffd23a', t: 1 }); sfx.play('hit'); }
  }
  // ---------------------------------------------------------------- lock-on (right stick click, R): face one enemy; the right stick (or Q / E) picks another
  /** an attack goes where the stick points, or at the one you're locked on */
  aimAt(b: Body, v: { x: number; y: number }) {
    const lk = (b as any).lock as Body | null, held = !!(v.x || v.y), k = this.k3; if (held && !lk) this.faceVec(b, v); let to = lk;
    if (!to) { const a = (() => { const [c, s] = this.look(b); return Math.atan2(s, c); })(); let bs = 1e9; for (const o of this.bodies) if (o.side !== b.side && !o.gone && o.state !== 'down') { const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy), da = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - a), Math.cos(Math.atan2(dy, dx) - a))); if (d > 52 * k || da > (held ? 0.9 : d < 26 * k ? 2.4 : 1.2)) continue; const sc = d + da * 14; if (sc < bs) { bs = sc; to = o; } } }
    if (!to) return; this.faceTo(b, to.x, to.y);   // the punch goes to the one you mean, with a short step in if he's just out of reach
    const d = Math.hypot(to.x - b.x, to.y - b.y), gap = Math.min(15, d - this.rch(b) + 2.5); if (gap > 0 && b.ctl !== 'net') { b.vx = (to.x - b.x) / d * gap * 10; b.vy = (to.y - b.y) / d * gap * 10; }
  }
  private lockable(o: Body) { return o.side === 'foe' && !o.gone && o.state !== 'down'; }
  locking(b: Body, inp: Input) {
    const q = b as any; if (b.state !== 'idle' && b.state !== 'walk') { q.mx = q.my = 0; if (b.state !== 'held' && b.state !== 'grab') { if (inp.hit('a') || (inp.hit('x') && b.meter < 100)) q.bufA = 0.3; if (inp.hit('b')) q.bufB = 0.3; } } q.bufA = Math.max(0, (q.bufA || 0) - 1 / 60); q.bufB = Math.max(0, (q.bufB || 0) - 1 / 60);
    let lk = q.lock as Body | null;
    if (lk && !this.lockable(lk)) { lk = q.lock = this.nearestFoe(b, null); }
    if (inp.hit('lock')) { if (lk) { q.lock = null; return; } lk = q.lock = this.nearestFoe(b, null); if (lk) sfx.play('tick'); return; }
    if (!lk) return;
    const r = inp.rstick, flick = !!r && !q.rWas; q.rWas = !!r;
    if (flick) { const n = this.foeToward(b, lk, Math.atan2(r!.y, r!.x)); if (n) { q.lock = n; sfx.play('move'); } }
    else if (inp.hit('tabl') || inp.hit('tabr')) { const L = this.bodies.filter(o => this.lockable(o)).sort((a, c) => Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x)); if (L.length > 1) { const i = L.indexOf(lk); q.lock = L[(i + (inp.hit('tabr') ? 1 : -1) + L.length) % L.length]; sfx.play('move'); } }
    if (q.lock && b.state !== 'walk') this.faceTo(b, q.lock.x, q.lock.y);
  }
  private nearestFoe(b: Body, not: Body | null) { let best: Body | null = null, bd = 1e9; for (const o of this.bodies) if (o !== not && this.lockable(o)) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; best = o; } } return best; }
  /** the enemy that lies the way the stick points (seen from you), other than the one you have */
  private foeToward(b: Body, cur: Body, a: number) {
    let best: Body | null = null, bs = 1e9; for (const o of this.bodies) { if (o === cur || !this.lockable(o)) continue; const oa = Math.atan2(o.y - b.y, o.x - b.x), da = Math.abs(Math.atan2(Math.sin(oa - a), Math.cos(oa - a))); if (da > 1.3) continue; const s = da * 60 + Math.hypot(o.x - b.x, o.y - b.y) * 0.3; if (s < bs) { bs = s; best = o; } }
    return best;
  }
  faceVec(b: Body, v: { x: number; y: number }) { (b as any).ang = Math.atan2(v.y, v.x); b.dir = Math.abs(v.x) >= Math.abs(v.y) ? (v.x > 0 ? 'right' : 'left') : (v.y > 0 ? 'down' : 'up'); }
  /** a crystal from the other side, smashed on the ground: everybody close loses their guard. Bosses too: that's what it's for */
  glass(b: Body) {
    const id = ['moonglass', 'dreamglass'].find(k => (this.bag[k] || 0) > 0); if (!id) { this.floaters.push({ x: b.x, y: b.y - 24, text: 'NO CRYSTALS', color: '#ff7a6a', t: 0.8 }); return; }
    const near = this.alive('foe').filter(o => Math.hypot(o.x - b.x, o.y - b.y) < 80); if (!near.length) { this.floaters.push({ x: b.x, y: b.y - 24, text: 'TOO FAR', color: '#ff7a6a', t: 0.8 }); return; }
    this.bag[id]--; this.onEat(id); this.shake = 0.25; sfx.play('whisper'); sfx.play('hit'); this.onGlass?.(b.x);
    for (const o of near) { const q = o as any; q.open = 7; o.state = 'hurt'; o.t = 0; o.dur = 1.6; o.flash = 0.3; o.vx = o.vy = 0; this.floaters.push({ x: o.x, y: o.y - 26, text: 'GUARD BROKEN', color: '#8affff', t: 1.3 }); }
  }
  eat(b: Body) {
    const food = Object.keys(this.bag).filter(k => (this.bag[k] || 0) > 0 && ITEMS[k]?.heal && ITEMS[k].brawl !== false && !ITEMS[k].party).sort((a, c) => ITEMS[a].heal! - ITEMS[c].heal!);
    const miss = b.max - b.f.hp, id = food.find(k => healOf(k, b.max) >= miss) || food[food.length - 1];
    if (!id) { this.floaters.push({ x: b.x, y: b.y - 24, text: 'NO FOOD', color: '#ff7a6a', t: 0.8 }); return; }
    if (b.f.hp >= b.max) return;
    this.bag[id]--; this.onEat(id);
    const h = healOf(id, b.max); b.f.hp = Math.min(b.max, b.f.hp + h);
    this.floaters.push({ x: b.x, y: b.y - 24, text: '+' + h, color: '#7aff7a', t: 0.9 });
  }
  /** Y: the crew member runs in from the side */
  call(me: Body) {
    const r = this.reserve!; this.reserve = null; let x = r.x, y = r.y;
    if (Math.hypot(x - me.x, y - me.y) < 40 || !this.free(x, y)) { const s = me.x < (this.bx0 + this.bx1) / 2 ? -1 : 1; for (const d of [70, 55, 40, 25]) for (const k of [s, -s]) if (this.free(me.x + k * d, me.y)) { x = me.x + k * d; y = me.y; break; } }
    const q = this.addAlly(r.f, x, y, 'ai', me.dir); q.inv = 0.6;
    this.floaters.push({ x, y: y - 28, text: r.f.name + '!', color: '#ffd23a', t: 1.1 }); this.calledT = 1.6; sfx.play('select');
  }
  aiThink(b: Body, dt: number, tokens: number): number {
    const enemySide = b.side === 'foe' ? 'ally' : 'foe';
    const tg = this.nearest(b, enemySide);
    if (!tg) { b.state = 'idle'; return tokens; }
    const dx = tg.x - b.x, dy = tg.y - b.y, d = Math.hypot(dx, dy) || 1;
    const far = d > 46, sp = T * (far ? (b.side === 'ally' ? 5.2 : 4.7) : b.side === 'ally' ? 3.9 : 3.3) * this.pace(b); (b as any).fast = far;
    b.think -= dt;
    // the tough ones grab a chair when one is close
    if (b.side === 'foe' && b.ai === 'melee' && !(b as any).chair && !this.heavy(b) && b.state !== 'windup' && Math.random() < dt * 4 && ARCH[b.arch].type !== 'BRAINS' && this.pickChair(b)) return tokens;
    if (b.ai === 'melee') {
      const t3 = this.k3 < 1, reach = this.rch(b) + (t3 ? 0 : 4);
      // line up horizontally-ish with the target, like a beat-'em-up
      const wantX = tg.x - Math.sign(dx || 1) * (reach - 2), wantY = tg.y;
      const ex = wantX - b.x, ey = wantY - b.y, ed = Math.hypot(ex, ey);
      const inRange = Math.abs(dx) < reach + (t3 ? 0.3 : 4) && Math.abs(dy) < (t3 ? 4 : 9) || d < reach;
      if (inRange && b.cd <= 0 && (b.side === 'ally' || tokens > 0)) {
        this.faceTo(b, tg.x, tg.y);
        if (b.side === 'foe') { tokens--; b.state = 'windup'; b.t = 0; b.dur = ((b as any).rage ? 0.18 : ARCH[b.arch].type === 'MUSCLE' ? 0.38 : 0.24) + (tg.ctl === 'net' ? 0.1 : 0); (b as any).rage = 0;  if (!(tg.jumpT! > 0) && Math.random() < (ARCH[b.arch].type === 'MUSCLE' ? 0.22 : 0.07)) (b as any).next = 'grab'; }
        else { this.startAttack(b); b.cd = 0.25 + Math.random() * 0.3; }
        return tokens;
      }
      // from a few steps away, now and then: a running jump kick
      const near = t3 ? [15, 36] : [24, 54]; if (b.side === 'foe' && b.cd <= 0 && tokens > 0 && b.think <= 0 && d > near[0] && d < near[1] && Math.abs(dy) < d * 0.7) { b.think = 0.8 + Math.random() * 0.7; if (Math.random() < (this.heavy(b) ? 0.12 : 0.35)) { tokens--; this.faceTo(b, tg.x, tg.y); b.state = 'windup'; b.t = 0; b.dur = 0.3; (b as any).next = 'jkick'; return tokens; } }
      if (ed > (t3 ? 1 : 3) && !(inRange && b.cd > 0)) {   // (stopping earlier than that is stopping just out of reach, and then nobody ever hits anybody)
        const u = b as any, wait = b.side === 'foe' && b.cd > 0 && d < 42 * (t3 ? 0.8 : 1);
        let st: { x: number; y: number };
        if (wait) {   // waiting for his moment: he keeps his distance and walks round you, instead of stepping back and forth
          if ((u.orbT = (u.orbT || 0) - dt) <= 0) { u.orbT = 1 + Math.random() * 1.6; u.orb = Math.random() < 0.5 ? 1 : -1; } const out = d < 17 ? -0.7 : d > 25 ? 0.5 : 0; st = { x: dx / d * out - dy / d * u.orb * 0.42, y: dy / d * out + dx / d * u.orb * 0.42 };
          if (!this.free(b.x + st.x * 7, b.y + st.y * 7)) { u.orb = -u.orb; u.orbT = 0.8; st = { x: 0, y: 0 }; }
        } else st = this.unstick(b, this.steer(b, this.free(wantX, wantY) ? wantX : tg.x, this.free(wantX, wantY) ? wantY : tg.y), dt);
        this.go(b, st.x * sp, st.y * sp, dt); if (far && !wait) this.faceVec(b, { x: u.mx || dx, y: u.my || dy }); else this.faceTo(b, tg.x, tg.y); b.state = Math.hypot(u.mx, u.my) > 6 ? 'walk' : 'idle';
      } else { this.go(b, 0, 0, dt); b.state = 'idle'; this.faceTo(b, tg.x, tg.y); }
      if (b.side === 'ally' && b.f.hp < b.max * 0.3 && b.think <= 0) { this.eat(b); b.think = 4; }
    } else {
      const want = b.ai === 'gun' ? 95 : 70;
      if (d < want - 15) { this.go(b, -dx / d * sp, -dy / d * sp, dt); b.state = 'walk'; }
      else if (d > want + 20 || !this.clearLine(b.x, b.y - 8, tg.x, tg.y - 8)) { const st = this.unstick(b, this.steer(b, tg.x, tg.y), dt); this.go(b, st.x * sp, st.y * sp, dt); b.state = 'walk'; }
      else { this.go(b, 0, 0, dt); b.state = 'idle'; }
      this.faceTo(b, tg.x, tg.y);
      if (b.cd <= 0 && tokens > 0 && this.clearLine(b.x, b.y - 8, tg.x, tg.y - 8)) {
        tokens--;
        if (b.ai === 'gun') { b.state = 'aim'; b.t = 0; b.dur = 0.75; b.aimX = tg.x; b.aimY = tg.y - 8; }
        else { b.state = 'windup'; b.t = 0; b.dur = 0.3; }
      }
    }
    return tokens;
  }
  updateProj(dt: number) {
    for (const p of this.proj) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (this.solidAt(p.x, p.y + (this.k3 < 1 ? 3.5 : 6)) && p.kind !== 'spray') p.life = 0;
      if (p.x < this.bx0 || p.x > this.bx1 || p.y < this.by0 || p.y > this.by1) p.life = 0;
      for (const o of this.bodies) {
        if (o.side === p.side || o.gone || o.state === 'down' || p.life <= 0) continue;
        if (Math.abs(o.x - p.x) < (this.k3 < 1 ? 4.5 : 7) && Math.abs((o.y - 8) - p.y) < (this.k3 < 1 ? 7 : 10)) {
          this.damage(p.from, o, p.dmg, p.kb, p.x - p.vx * 0.05, p.y - p.vy * 0.05);
          if (p.kind !== 'spray') p.life = 0;
        }
      }
    }
    this.proj = this.proj.filter(p => p.life > 0);
  }

  // ---------- drawing ----------
  render(g: CanvasRenderingContext2D, cx: number, cy: number, time: number) {
    const sx = (x: number) => Math.round(x - cx), sy = (y: number) => Math.round(y - cy);
    // gun aim lines under everything
    for (const b of this.bodies) if (b.state === 'aim' && !b.gone) {
      const x0 = b.x, y0 = b.y - 8, n = Math.hypot(b.aimX - x0, b.aimY - y0) || 1;
      g.fillStyle = Math.floor(time * 12) % 2 ? '#ff2a2a' : '#ff8a8a';
      for (let i = 6; i < 240; i += 3) { const px = x0 + (b.aimX - x0) / n * i, py = y0 + (b.aimY - y0) / n * i; g.fillRect(sx(px), sy(py), 1, 1); }
    }
    const list = this.bodies.filter(b => !b.gone).sort((a, b) => a.y - b.y);
    for (const b of list) this.drawBody(g, b, sx(b.x), sy(b.y), time);
    for (const p of this.proj) {
      const x = sx(p.x), y = sy(p.y);
      if (p.kind === 'bullet') { R(g, x - 1, y, 3, 1, '#fff27a'); P(g, x, y - 1, '#ffffff'); }
      else if (p.kind === 'card') { R(g, x - 1, y - 2, 3, 4, '#ffffff'); P(g, x, y - 1, '#e02828'); }
      else if (p.kind === 'keyboard') { R(g, x - 3, y - 1, 7, 3, '#2a2d36'); R(g, x - 2, y, 5, 1, '#9aa0a8'); }
      else { g.fillStyle = 'rgba(224,64,154,0.55)'; g.fillRect(x - 3, y - 3, 6, 6); P(g, x + 2, y - 4, '#ff7ad0'); }
    }
  }
  /** 3D mode: everything except the sprites (aim lines, projectiles, warning marks, health bars), placed by projection */
  overlay(g: CanvasRenderingContext2D, pj: (x: number, y: number, h?: number) => { x: number; y: number }, time: number) {
    for (const b of this.bodies) if (b.state === 'aim' && !b.gone) {
      const a = pj(b.x, b.y - 4, 12), t = pj(b.aimX, b.aimY + 4, 10);
      g.fillStyle = Math.floor(time * 12) % 2 ? '#ff2a2a' : '#ff8a8a';
      const n = Math.hypot(t.x - a.x, t.y - a.y) || 1;
      for (let i = 4; i < 300; i += 3) { const px = a.x + (t.x - a.x) / n * i, py = a.y + (t.y - a.y) / n * i; if (px < 0 || py < 0 || px > LW || py > LH) break; g.fillRect(px, py, 1, 1); }
    }
    for (const p of this.proj) {
      const q = pj(p.x, p.y + 4, 9), x = q.x, y = q.y;
      if (p.kind === 'bullet') { R(g, x - 1, y, 3, 1, '#fff27a'); P(g, x, y - 1, '#ffffff'); }
      else if (p.kind === 'card') { R(g, x - 1, y - 2, 3, 4, '#ffffff'); P(g, x, y - 1, '#e02828'); }
      else if (p.kind === 'keyboard') { R(g, x - 3, y - 1, 7, 3, '#2a2d36'); R(g, x - 2, y, 5, 1, '#9aa0a8'); }
      else { g.fillStyle = 'rgba(224,64,154,0.55)'; g.fillRect(x - 3, y - 3, 6, 6); P(g, x + 2, y - 4, '#ff7ad0'); }
    }
    for (const b of this.bodies) {
      if (b.gone) continue;
      const top = pj(b.x, b.y - 4, 26), x = top.x, y = top.y + 26;
      if (b.state === 'down') { if (b.side === 'ally') { const q = pj(b.x, b.y - 4, 8); R(g, q.x - 8, q.y - 4, 16, 3, '#202020'); R(g, q.x - 7, q.y - 3, Math.round(14 * b.reviveT / 1.6), 1, '#7aff7a'); } continue; }
      if (this.bodies.some(q => (q as any).lock === b && (q.ctl === 'p1' || q.ctl === 'p2'))) { const s = 1 + 0.12 * Math.sin(time * 8), f = pj(b.x, b.y - 4, 0); g.strokeStyle = '#ffd23a'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(f.x, f.y, 7.5 * s, 3.4 * s, 0, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(x - 2.2, y - 36); g.lineTo(x + 2.2, y - 36); g.lineTo(x, y - 33); g.closePath(); g.fill(); }   // locked on
      if (b.state === 'windup' || b.state === 'aim') { g.fillStyle = '#ff3a2a'; rrect(g, x - 0.9, y - 35, 1.8, 4.4, 0.9); g.fill(); g.beginPath(); g.arc(x, y - 29.4, 0.95, 0, Math.PI * 2); g.fill(); }
      if (b.side === 'foe' || b.ctl === 'ai' || b.ctl === 'net') {
        const w = 16, pct = b.f.hp / b.max;
        g.fillStyle = 'rgba(10,12,20,0.75)'; rrect(g, x - 8.5, y - 28.5, w + 1, 3, 1.5); g.fill();
        g.fillStyle = b.side === 'foe' ? (pct > 0.5 ? '#ea4335' : '#ff9a3a') : '#a9d25c'; rrect(g, x - 7.6, y - 27.6, Math.max(0.01, (w - 0.8) * pct), 1.2, 0.6); g.fill();
      } else {
        g.fillStyle = b.ctl === 'p1' ? '#4cc9f0' : '#ff6bcb'; g.beginPath(); g.moveTo(x - 2.4, y - 31.6); g.lineTo(x + 2.4, y - 31.6); g.lineTo(x, y - 28.8); g.closePath(); g.fill();
      }
    }
  }
  drawBody(g: CanvasRenderingContext2D, b: Body, x: number, y: number, time: number) {
    // shadow
    ell(g, x - 0.4, y, 5.6, 2.2, 'rgba(14,16,28,0.32)');
    if (b.state === 'down') {
      const img = lying(b.look);
      const fade = b.side === 'foe' ? Math.max(0, 1 - Math.max(0, b.t - 0.6) / 0.5) : 1;
      g.globalAlpha = fade; blit(g, img, x - 12, y - 10); g.globalAlpha = 1;
      if (b.side === 'ally') { // revive ring
        R(g, x - 8, y - 16, 16, 3, '#202020'); R(g, x - 7, y - 15, Math.round(14 * b.reviveT / 1.6), 1, '#7aff7a');
      }
      return;
    }
    let frame = 0, ox = 0, oy = 0;
    if (b.state === 'walk' || b.state === 'enter') frame = Math.floor(b.anim * 8) % 2 ? 1 : 2;
    if (b.state === 'attack') { frame = 1; const k = Math.sin(Math.min(1, b.t / b.dur) * Math.PI); ox = DX[b.dir] * Math.round(k * 3); oy = DY[b.dir] * Math.round(k * 3); }
    if (b.state === 'windup') { ox = Math.floor(time * 30) % 2 ? 1 : -1; }
    if (b.state === 'dodge') { frame = 1; }
    const img = charSprite(b.look, b.dir, frame);
    const blink = b.state === 'dodge' && Math.floor(b.t * 30) % 2 === 0;
    if (!blink) {
      // weapon behind body when facing up
      if (b.dir === 'up') this.drawWeapon(g, b, x + ox, y + oy);
      blit(g, b.flash > 0 ? whiteOf(img) : img, x - 10 + ox, y - 22 + oy);
      if (b.dir !== 'up') this.drawWeapon(g, b, x + ox, y + oy);
    }
    if (b.state === 'windup' || b.state === 'aim') { g.fillStyle = '#ff3a2a'; rrect(g, x - 0.9, y - 33, 1.8, 4.4, 0.9); g.fill(); g.beginPath(); g.arc(x, y - 27.4, 0.95, 0, Math.PI * 2); g.fill(); }
    // health bar (foes, and allies controlled by AI)
    if (b.side === 'foe' || b.ctl === 'ai') {
      const w = 16, pct = b.f.hp / b.max;
      g.fillStyle = 'rgba(10,12,20,0.75)'; rrect(g, x - 8.5, y - 25.5, w + 1, 3, 1.5); g.fill();
      g.fillStyle = b.side === 'foe' ? (pct > 0.5 ? '#ea4335' : '#ff9a3a') : '#a9d25c'; rrect(g, x - 7.6, y - 24.6, Math.max(0.01, (w - 0.8) * pct), 1.2, 0.6); g.fill();
    } else {
      g.fillStyle = b.ctl === 'p1' ? '#4cc9f0' : '#ff6bcb'; g.beginPath(); g.moveTo(x - 2.4, y - 29.6); g.lineTo(x + 2.4, y - 29.6); g.lineTo(x, y - 26.8); g.closePath(); g.fill(); // P1 / P2 marker
    }
  }
  drawWeapon(g: CanvasRenderingContext2D, b: Body, x: number, y: number) {
    const k = b.weapon.kind; if (k === 'fist' || k === 'throw') { if (b.state === 'attack') this.swingFx(g, b, x, y); return; }
    const swinging = b.state === 'attack';
    const p = swinging ? Math.min(1, b.t / b.dur) : 0;
    const hx = x + (b.dir === 'left' ? -6 : b.dir === 'right' ? 6 : b.dir === 'down' ? 5 : -5), hy = y - 6 + (b.dir === 'up' ? -2 : 0);
    const fx = DX[b.dir], fy = DY[b.dir];
    const ang = swinging ? -1.2 + p * 2.4 : 0.6;
    const ux = fx || Math.cos(ang), uy = fy || Math.sin(ang);
    const len = k === 'club' ? 9 : k === 'chain' ? 10 : k === 'knife' ? 5 : k === 'gun' ? 4 : k === 'bottle' ? 5 : 2;
    const col = k === 'club' ? '#8a5a32' : k === 'chain' ? '#9aa0a8' : k === 'knife' ? '#dfe6ee' : k === 'gun' ? '#1a1a1a' : k === 'bottle' ? '#3a8a4a' : '#f2c94c';
    const dirx = swinging ? (fx ? fx : Math.cos(ang)) : (fx ? fx * 0.4 : 0.3), diry = swinging ? (fy ? fy : Math.sin(ang)) : 0.9;
    for (let i = 0; i < len; i++) {
      const px = Math.round(hx + dirx * i + (k === 'chain' && i % 2 ? 1 : 0)), py = Math.round(hy + diry * i);
      R(g, px, py, k === 'club' && i > 4 ? 2 : 1, 1, col);
    }
    if (k === 'knife') R(g, hx, hy, 1, 1, '#3a2418');
    if (k === 'knuckles') R(g, hx - 1, hy, 3, 2, col);
    void ux; void uy;
    if (swinging) this.swingFx(g, b, x, y);
  }
  swingFx(g: CanvasRenderingContext2D, b: Body, x: number, y: number) {
    const k = b.t / b.dur; if (k < 0.3 || k > 0.75) return;
    const r = b.weapon.reach;
    const cx = x + DX[b.dir] * r * 0.7, cy = y - 7 + DY[b.dir] * r * 0.7;
    g.fillStyle = b.combo === 3 ? '#ffd23a' : '#ffffff';
    for (let i = -3; i <= 3; i++) {
      const px = b.dir === 'left' || b.dir === 'right' ? cx + Math.round(Math.abs(i) * -DX[b.dir] * 0.6) : cx + i * 2;
      const py = b.dir === 'up' || b.dir === 'down' ? cy + Math.round(Math.abs(i) * -DY[b.dir] * 0.6) : cy + i * 2;
      g.fillRect(Math.round(px), Math.round(py), 1, 1);
    }
  }
  hud(g: CanvasRenderingContext2D, hi: Hi, cx: number, cy: number) {
    for (const f of this.floaters) { if (f.text[0] === '\u200b') continue; const q = this.pj ? this.pj(f.x, f.y + 18, 24) : { x: f.x - cx, y: f.y - cy }; hi.text(q.x, q.y, f.text, f.color, 's', 'center', 'rgba(0,0,0,0.7)', undefined, 800); }
    if (this.pj) for (const b of this.bodies) if (b.ctl === 'net' && !b.gone) { const q = this.pj(b.x, b.y - 4, 26), w = Hi.width(b.name, 's', 800) + 7; pill(hi, q.x - w / 2, q.y - 12, w, 7.6, UI_C.accent); hi.text(q.x, q.y - 10.8, b.name, UI_C.accentDk, 's', 'center', undefined, undefined, 800); }   // friends have a name
    const allies = this.bodies.filter(b => b.side === 'ally' && !b.gone);
    if (this.free_) { const me = allies.find(b => b.ctl === 'p1'); if (me && me.meter > 2) { const full = me.meter >= 100; bar(hi, 47, 34.2, 40, 2.2, me.meter / 100, full && Math.floor(this.t * 6) % 2 ? '#ffffff' : UI_C.accent); if (full) hi.label(89, 33.4, 'C!', UI_C.accent); } }   // the walking HUD stays; just the special underneath
    allies.sort((a, b) => (a.ctl === 'p1' ? 0 : a.ctl === 'ai' ? 2 : 1) - (b.ctl === 'p1' ? 0 : b.ctl === 'ai' ? 2 : 1)).slice(0, 2).forEach((b, i) => { if (this.free_ && b.ctl !== 'p2') return;
      const w = 84, x = i === 0 ? 4 : LW - w - 4, y = 4;
      const tag = b.ctl === 'p1' ? UI_C.cyan : b.ctl === 'p2' ? UI_C.pink : 'rgba(220,224,236,0.7)';
      panel(hi, x, y, w, 23, { r: 7 });
      pill(hi, x + 5, y + 4, b.ctl === 'ai' || b.ctl === 'net' ? 18 : 12, 6.5, tag);
      hi.label(x + 5 + (b.ctl === 'ai' || b.ctl === 'net' ? 9 : 6), y + 4.9, b.ctl === 'ai' ? 'crew' : b.ctl === 'net' ? 'ally' : b.ctl, '#0c0e18', 'center');
      hi.text(x + (b.ctl === 'ai' || b.ctl === 'net' ? 26 : 20), y + 4, b.name, UI_C.text, 's', 'left', undefined, w - 28, 800);
      const pct = Math.max(0, b.f.hp / b.max);
      bar(hi, x + 5, y + 13, w - 10, 3.6, pct, pct > 0.5 ? UI_C.green : pct > 0.2 ? '#facc15' : UI_C.red);
      bar(hi, x + 5, y + 18.4, w - 10, 1.8, b.meter / 100, b.meter >= 100 && Math.floor(this.t * 6) % 2 ? '#ffffff' : UI_C.accent);
    });
    const boss = this.bodies.find(b => b.side === 'foe' && !b.gone && (ARCH[b.arch].boss || 0) >= 2);
    if (boss) {
      const pct = Math.max(0, boss.f.hp / boss.max), w = LW - 60, x = 30, y = LH - 20;
      panel(hi, x, y, w, 15, { r: 7 });
      hi.label(x + 7, y + 3, 'Boss', UI_C.red); { const n = (this.bag.moonglass || 0) + (this.bag.dreamglass || 0); if ((boss as any).open > 0) hi.label(x + w - 7, y + 3, 'guard broken', '#8affff', 'right'); else if (n) hi.label(x + w - 7, y + 3, `I: crystal (${n})`, '#8affff', 'right'); } hi.text(x + 26, y + 2.2, boss.name, UI_C.text, 's', 'left', undefined, w - 34, 800);
      bar(hi, x + 7, y + 10, w - 14, 2.6, pct, UI_C.red);
    }
    const left = this.alive('foe').length + this.queue.length;
    if (left) { pill(hi, LW / 2 - 24, 5, 48, 10, 'rgba(12,14,17,0.8)'); hi.label(LW / 2, 7.6, `Enemies ${left}`, '#ffb4a8', 'center'); }
    const big = (text: string, col: string, a: number, sub?: string) => {
      hi.vec(gg => {
        const gr = gg.createLinearGradient(0, 0, LW, 0);
        gr.addColorStop(0, 'rgba(8,10,20,0)'); gr.addColorStop(0.25, `rgba(8,10,20,${0.7 * a})`); gr.addColorStop(0.75, `rgba(8,10,20,${0.7 * a})`); gr.addColorStop(1, 'rgba(8,10,20,0)');
        gg.fillStyle = gr; gg.fillRect(0, LH / 2 - 18, LW, sub ? 38 : 30);
      });
      hi.text(LW / 2, LH / 2 - 13, text, col, 'b', 'center', 'rgba(0,0,0,0.6)', undefined, 900, 0.08);
      if (sub) hi.text(LW / 2, LH / 2 + 4, sub, UI_C.dim, 's', 'center', undefined, LW - 24, 600);
    };
    if (this.banner > 0 && !this.free_) big('FIGHT!', UI_C.accent, Math.min(1, this.banner * 3), this.showHelp ? (pads.used ? 'X punch  ·  B dodge  ·  A jump, then X: flying kick  ·  RB grab' : 'C punch  ·  X dodge  ·  F jump, then C: flying kick  ·  G grab') + ((this.bag.moonglass || 0) + (this.bag.dreamglass || 0) > 0 ? '  ·  I crystal' : '') : undefined);
    if (this.free_ && this.t < 7 && this.showHelp) { pill(hi, LW / 2 - 92, LH - 16, 184, 10, 'rgba(12,14,17,0.85)'); hi.label(LW / 2, LH - 13.4, pads.used ? 'X punch  ·  B dodge  ·  A jump, X in the air: kick  ·  RB grab' : 'C punch  ·  X dodge  ·  F jump, C in the air: kick  ·  G grab', '#e8eaf4', 'center'); }
    if (this.reserve && this.endT < 0 && this.alive('foe').length) { const t = (pads.used ? '' : 'V  ') + 'CALL ' + this.reserve.f.name, w = Hi.width(t, 'xs', 800) + 15.5, x = LW - w - 6, y = LH - 38; if (pads.used) yBubble(hi, x, y, w, t); else { pill(hi, x, y + 1, w, 9, 'rgba(12,14,17,0.84)'); hi.label(x + w / 2, y + 3.4, t, '#ffd23a', 'center'); } }
    if (this.farT > 0.3) { pill(hi, LW / 2 - 30, 18, 60, 10, 'rgba(12,14,17,0.8)'); hi.label(LW / 2, 20.6, 'Losing them...', '#8affb0', 'center'); }
    if (this.endT >= 0 && this.outcome !== 'run' && !(this.free_ && this.outcome === 'win')) big(this.outcome === 'win' ? 'K.O.!' : 'KNOCKED OUT', this.outcome === 'win' ? UI_C.accent : UI_C.red, 1);
  }
}

// sprite helpers
const whiteCache = new Map<HTMLCanvasElement, HTMLCanvasElement>();
function whiteOf(img: HTMLCanvasElement) {
  let c = whiteCache.get(img);
  if (!c) { const m = mkCanvas(20, 24); blit(m.g, img, 0, 0); m.g.globalCompositeOperation = 'source-in'; m.g.fillStyle = '#ffffff'; m.g.fillRect(0, 0, 20, 24); c = m.c; whiteCache.set(img, c); }
  return c;
}
const lyingCache = new Map<Look, HTMLCanvasElement>();
function lying(look: Look) {
  let c = lyingCache.get(look);
  if (!c) { const src = charSprite(look, 'down', 0); const m = mkCanvas(24, 20); m.g.translate(12, 10); m.g.rotate(-Math.PI / 2); blit(m.g, src, -10, -12); c = m.c; lyingCache.set(look, c); }
  return c;
}
export { makeFighter, clamp };

(window as any).__Brawl = Brawl;
