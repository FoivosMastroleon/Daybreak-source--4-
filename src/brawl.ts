// Real-time street brawls, fought on the map itself (screen-locked like Streets of Rage).
// Up to two players (P1 keyboard/controller, P2 second controller) or AI crew vs a gang.
import { BODY_HP, BOSS_HP, CREW_ADDS, MOST, PLAIN, Style, styleOf, TOUGH, TOUGH_BOSS, Tune } from './combat';
import { box, touchesBody } from './vehicles';
import { barred, carAt, topAt } from './walk';
import { circleRect, BODY_R } from './shapes';
import { sfx } from './sfx';
import { T, LW, LH, Dir, DX, DY, Input, input, input2, clamp, pads } from './core';
import { R, P, mkCanvas, oval, blit, ell } from './gfx';
import { charSprite, Look } from './sprites';
import { powerOf, EL, El, Power } from './enchant';
import { ARCH, LOOKS, ITEMS, WEAPONS, WeaponDef, Fighter, statOf, gearStats, effectiveness, makeFighter, snackFor, biteOf, hitK, skill } from './data';
import type { World, Ent } from './world';
import { ARTS, TRIP, HAZE, WHOA, artIcon, artPick, artHud } from './arts';
import { nearChair, putDown, tipNear, shove, CHAIR, CHAIR_HITS, Loose } from './loose';
import { Hi, UI_C, panel, bar, pill, rrect, yBubble } from './ui';
import { ink, hints, capW, cap, signAt, sign, tag, since } from './kit';

type Ctl = 'p1' | 'p2' | 'ai' | 'net';   // net = a friend, moved by his own PC (net/fight.ts)
type State = 'idle' | 'walk' | 'attack' | 'hurt' | 'down' | 'dodge' | 'special' | 'windup' | 'aim' | 'enter' | 'jkick' | 'grab' | 'held' | 'thrown' | 'floor' | 'cast' | 'guard';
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
/** a cloud of smoke that hangs in the street */
interface Zone { x: number; y: number; vx: number; vy: number; r: number; t: number; by: Body; seen: Set<number> }
interface Floater { x: number; y: number; text: string; color: string; t: number }
/** a roll starts with a push and runs out into a step: its speed over the time it takes (1 on average) */
export const rollSpeed = (u: number) => 1.38 - 0.76 * Math.max(0, Math.min(1, u));
export interface BrawlResult { outcome: 'win' | 'lose' | 'run'; foes: Body[]; allies: Body[] }

const SOLID_TILES = new Set(['X', 'W']);
let nextId = 1;

const ANCH = [0, 2, -2, 3.9, -3.9].flatMap(y => [0, 2, -2, 3.9, -3.9].map(x => [x, y])).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
/** how far from where it started a fight in the street goes, in px */
const LEASH = 18 * T;
export class Brawl {
  bodies: Body[] = []; proj: Proj[] = []; zones: Zone[] = []; floaters: Floater[] = [];
  queue: Fighter[] = []; t = 0; shake = 0; endT = -1; outcome: 'win' | 'lose' | 'run' | null = null;
  /** out in the open: the area moves with you, life goes on around it, and you can get away */
  free_ = false; farT = 0; onGlass: ((n: number) => void) | null = null;
  bx0: number; by0: number; bx1: number; by1: number;
  resolve!: (r: BrawlResult) => void;
  banner = 1.2; showHelp = false; checkT = 0.8;
  /** the crew member who waits until you call him (Y), and where he comes from */
  /** your crew, waiting for a sign from you. Nobody is in this fight because he happens to be yours: you call him (Y), or he stays out of it.
   *  [meBy] is who's asking: '' on the PC that runs the fight, a player's id in a friend's copy of it */
  crew: { f: Fighter; key: string; x?: number; y?: number; pend?: number }[] = []; crewMax = 1; meBy = ''; calledT = -1;
  /** a friend's copy of the fight can't add anybody itself: it asks the owner */
  onCrew: ((a: 'call' | 'home', key: string, f: Fighter) => void) | null = null;
  static ALL = 3;   // never more than three of them at once, however many of us there are
  private calledBy(by: string) { return this.bodies.filter(b => (b as any).called && !b.gone && ((b as any).by || '') === by); }
  /** who could come right now: in shape, not here already */
  waiting() { const here = new Set(this.calledBy(this.meBy).map(b => (b as any).key)); return this.crew.filter(c => c.f.hp > 0 && !here.has(c.key) && !((c.pend || 0) > this.t)); }
  canCall(by = this.meBy, max = this.crewMax) { const up = (b: Body) => b.state !== 'down' && !((b as any).leaving > 0); return this.calledBy(by).filter(up).length < max && this.bodies.filter(b => (b as any).called && !b.gone && up(b)).length < Brawl.ALL; }
  /** the one a quick tap brings */
  get reserve() { return this.canCall() ? this.waiting()[0] || null : null; }
  private foodLeft() { return !!snackFor(this.bag, 1, 1); }
  /** what holding the button offers */
  orders(): { k: 'call' | 'home' | 'eat'; name: string; hp: number; c?: Brawl['crew'][0]; b?: Body }[] {
    const L: ReturnType<Brawl['orders']> = []; if (this.canCall()) for (const c of this.waiting()) L.push({ k: 'call', name: c.f.name, hp: c.f.hp / statOf(c.f, 'hp'), c });
    for (const b of this.calledBy(this.meBy)) if (b.state !== 'down' && !((b as any).leaving > 0)) L.push({ k: 'home', name: b.f.name, hp: b.f.hp / b.max, b }); if (this.foodLeft()) L.push({ k: 'eat', name: 'Eat', hp: 1 }); return L;
  }
  wheel = -1;
  private order(me: Body, o: ReturnType<Brawl['orders']>[0]) { if (o.k === 'eat') this.eat(me); else if (o.k === 'call') this.call(me, o.c!); else if (this.onCrew) this.onCrew('home', (o.b as any).key, o.b!.f); else this.sendHome(o.b!); }
  /** he waves and goes: he's out of it, with whatever health he has left */
  sendHome(b: Body) { const q = b as any; if (!q.called || b.gone || q.leaving > 0) return; this.letGo(b); q.leaving = 1.1; b.inv = 2; b.state = 'walk'; this.floaters.push({ x: b.x, y: b.y - 28, text: 'LATER!', color: '#cfeaff', t: 0.9 }); sfx.play('move'); this.balance(); }
  /** no picking things up (online: the others wouldn't see it) */
  noProps = false;
  /** set by the 3D renderer: game px (+height) -> screen */
  pj: ((x: number, y: number, h?: number) => { x: number; y: number; z: number }) | null = null;
  /** how this fight is set (combat.ts) */
  tune: Tune = PLAIN;
  constructor(public world: World, public cam: { x: number; y: number }, public bag: Record<string, number>, public onEat: (id: string) => void, size = { w: LW, h: LH }) {
    const W = world.w * T, H = world.h * T;
    // the arena: the screen in 2D; a slightly smaller box in 2.5D so everyone stays in view
    const ox = (LW - size.w) / 2, oy = (LH - size.h) / 2;
    // (where the city goes on past the edge of this map, so does the area of the fight: near.ts)
    const on = !!world.beyond && size.w > LW; this.bx0 = Math.floor((on ? cam.x + ox : Math.max(0, cam.x + ox)) / 8) * 8; this.by0 = Math.floor((on ? cam.y + oy : Math.max(0, cam.y + oy)) / 8) * 8;
    this.bx1 = on ? this.bx0 + size.w : Math.min(W, cam.x + ox + size.w); this.by1 = on ? this.by0 + size.h : Math.min(H, cam.y + oy + size.h);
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
      max: Math.round(statOf(f, 'hp') * (side === 'foe' ? (a.boss ? a.boss * ((a.boss || 0) >= 2 ? BOSS_HP(this.tune.grit) : 1.2) : this.gang * BODY_HP(this.tune.grit) * styleOf(f.arch).hp) * this.tune.hp : 1)), atk: statOf(f, 'atk') + g.atk, def: statOf(f, 'def') + g.def, spd: statOf(f, 'spd') + g.spd,
      weapon: WEAPONS[g.weapon] || WEAPONS.fists, ai: a.ai || 'melee', effects: g.effects,
      state: 'idle', t: 0, dur: 0, combo: 0, comboT: 0, hit: new Set(), inv: 0, flash: 0, meter: 0, cd: 0.6 + Math.random() * 0.6, ctl, anim: 0,
      reviveT: 0, gone: false, aimX: 0, aimY: 0, tx: x, ty: y, think: 0,
    };
    { const q = b as any; q.pw = powerOf(f); q.spdK = Math.max(1, b.spd); q.pace0 = 1 + (a.base.spd - 55) / 260 + g.raw * 0.01 + 0.03 * skill(f, 'feet'); q.pace0 *= q.pw.pace; }
    if (f.hp <= 0) f.hp = 1;
    if (side === 'foe') { f.hp = b.max; const q = b as any; q.st = styleOf(f.arch); q.hitK = q.st.dmg * this.tune.dmg; q.wt = 1; this.weigh(b); }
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
    const me = this.bodies.find(b => b.ctl === 'p1' && !b.gone); if (!me) return; const W = this.world.w * T, H = this.world.h * T, m = 96, on = !!this.world.beyond;
    if ((me.x - this.bx0 < m && (on || this.bx0 > 0)) || (this.bx1 - me.x < m && (on || this.bx1 < W)) || (me.y - this.by0 < m && (on || this.by0 > 0)) || (this.by1 - me.y < m && (on || this.by1 < H))) {
      const w = this.bx1 - this.bx0, h = this.by1 - this.by0, x = on ? me.x - w / 2 : clamp(me.x - w / 2, 0, Math.max(0, W - w)), y = on ? me.y - h / 2 : clamp(me.y - h / 2, 0, Math.max(0, H - h));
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
    const w = this.world as any, L = this.world.sides, n = this.world.knocked.size + (L ? L.reduce((s, q) => s + q.w.knocked.size + 1000, 0) : 0); if (!w.anchors || w.anchorsN !== n || w.anchorsK !== this.k3) { w.anchors = new Map(); w.links = new Map(); w.anchorsN = n; w.anchorsK = this.k3; }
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
  static tough = TOUGH; static pace = [1, 1, 1.45, 1.9];
  crowd(n: number) { this.players = Math.max(1, Math.min(3, n)); this.balance(); }
  /** crew members who are in it, called by somebody */
  helpers() { return this.bodies.filter(b => b.side === 'ally' && b.ctl === 'ai' && (b as any).called && !b.gone && b.state !== 'down' && !((b as any).leaving > 0)).length; }
  /** everybody's health fits the number of people against them. It only changes by the difference, so nobody is healed or hurt by it */
  balance() { for (const o of this.bodies) if (o.side === 'foe' && !o.gone && o.state !== 'down') this.weigh(o); }
  private weigh(o: Body) { const q = o as any, w = (this.heavy(o) ? TOUGH_BOSS : Brawl.tough)[this.players] * (1 + CREW_ADDS * this.helpers()), k = w / (q.wt || 1); q.wt = w; if (Math.abs(k - 1) < 1e-6) return; const hp = o.f.hp / Math.max(1, o.max); o.max = Math.max(1, Math.round(o.max * k)); o.f.hp = Math.max(1, Math.round(o.max * hp)); }
  run(): Promise<BrawlResult> { return new Promise(r => (this.resolve = r)); }

  // ---------- collision ----------
  /** what stops a bullet or a card: walls, cars, tall things (they fly over hedges, benches and fences) */
  solidAt(px: number, py: number, w: World = this.world): boolean {
    const tx = Math.floor(px / T), ty = Math.floor(py / T);
    if (tx < 0 || ty < 0 || tx >= w.w || ty >= w.h) { const q = w.beyond?.(tx, ty); return !q || this.solidAt(px - q.n.dx * T, py - q.n.dy * T, q.w); }
    if (w.full[ty * w.w + tx] || SOLID_TILES.has(w.def.ground[ty][tx])) return true;
    for (const s of w.shapeAt[ty * w.w + tx]) if (s.tall && !w.knocked.has(s.tiles[0]) && px > s.x0 && px < s.x1 && py > s.y0 && py < s.y1) return true;
    for (const c of w.activeCars()) if (px >= c.x && px < c.x + c.w && py >= c.y && py < c.y + c.h) return true;
    for (const v of w.vehicles) if (v.kind === 'car' && touchesBody(v, px, py, 1)) return true;
    return false;
  }
  /** what a body standing here would be inside of: 1 = walls and props, 2 = cars, 4 = people, 8 = outside the area of the fight. The same body, shapes and sizes as on the street (walk.ts) */
  bits(x: number, y: number): number {
    let b = x < this.bx0 + 5 || x > this.bx1 - 5 || y < this.by0 + 14 || y > this.by1 - 2 ? 8 : 0; if (!this.room(x, y)) b |= 1;
    const fy = y + (this.k3 < 1 ? -4.5 : 1), r = this.k3 < 1 ? BODY_R : 4.5;
    b |= this.moving(this.world, x, fy, r); for (const n of this.world.next(x, fy, r)) b |= this.moving(n.w, x - n.dx * T, fy - n.dy * T, r);
    return b;
  }
  private moving(w: World, x: number, fy: number, r: number) {
    let b = 0; for (const v of w.vehicles) if (touchesBody(v, x, fy, r)) { b |= 2; break; }
    if (!(b & 2)) for (const c of w.activeCars()) if (circleRect(x, fy, r, c.x, c.y, c.x + c.w, c.y + c.h)) { b |= 2; break; }
    for (const e of w.ents) if (!e.hidden && !(e as any).seat && (e.px + 8 - x) ** 2 + (e.py + 8.5 - fy) ** 2 < 39) { b |= 4; break; }
    return b;
  }
  free(x: number, y: number) { return this.bits(x, y) === 0; }
  /** room for a whole body here, arms and all, next to walls, props and flower pots (b.y is 4.5px below the feet you see: that's where walls have to be checked) */
  room(x: number, y: number) {
    const w = this.world, fy = y + (this.k3 < 1 ? -4.5 : 1); if (this.k3 >= 1) return !w.hits(x, fy, 4.5, false);
    for (let v = Math.floor((fy - BODY_R) / T); v <= Math.floor((fy + BODY_R) / T); v++) for (let u = Math.floor((x - BODY_R) / T); u <= Math.floor((x + BODY_R) / T); u++) { if (!circleRect(x, fy, BODY_R, u * T, v * T, u * T + T, v * T + T)) continue; const out = u < 0 || v < 0 || u >= w.w || v >= w.h, q = out ? w.beyond?.(u, v) : { w, x: u, y: v }; if (!q || q.w.full[q.y * q.w.w + q.x] || q.w.def.ground[q.y][q.x] === 'X') return false; }
    const things = (a: World, X: number, Y: number) => a.hitShapes(X, Y, BODY_R) || a.decor.some(d => (d.x - X) ** 2 + (d.y - Y) ** 2 < (d.r + 1.6) ** 2);
    return !things(w, x, fy) && !w.next(x, fy, BODY_R).some(n => things(n.w, x - n.dx * T, fy - n.dy * T));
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
  settle() { for (const b of this.bodies) if (!b.gone && !this.free(b.x, b.y) && !(b.ctl !== 'ai' && this.perch(b.x, b.y))) { const q = this.nearestFree(b.x, b.y); this.put(b, q.x, q.y); } this.ok = null; this.fields.clear(); this.untangle(); }
  /** move somebody, sliding along whatever he bumps into and slipping round corners, exactly like walking down the street */
  move(b: Body, dx: number, dy: number, held = false) {
    if (this.k3 < 1 && (this.airborne(b) || (b as any).h > 0)) { this.above(b, dx, dy); return; }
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
  // ---------- jumping onto and over things, as on the street (walk.ts) ----------
  /** the top of a bush, a bench or a parked car under somebody standing here (0 = the ground). No roofs, and no cars that drive */
  perch(x: number, y: number): number { if (this.k3 >= 1) return 0; const t = topAt(this.world, x, y - 4.5); return t > 2.4 || (t && carAt(this.world, x, y - 4.5)) ? 0 : t; }
  /** in the air, and not down on something yet */
  airborne(b: Body) { return (b.jumpT || 0) > 0.05 && !(b as any).landed; }
  hop(b: Body) { const q = b as any; b.jumpT = 0.5; q.landed = false; q.z0 = q.h || 0; sfx.play('jump'); }
  /** one frame of his height: the jump, where it ends, what he stands on. h = the height he stands at, hv = the one you see.
   *  It follows from where he is, so online everybody works it out for himself and nothing has to be sent. far = somebody moved by another PC */
  feet(b: Body, dt: number, far = false) {
    const q = b as any; if (b.jumpT && b.jumpT > 0) b.jumpT = Math.max(0, b.jumpT - dt); if (this.k3 >= 1 || b.gone) return;
    const top = this.perch(b.x, b.y), air = this.airborne(b), u = 1 - (b.jumpT || 0) / 0.5; let see = top;
    if (q.h === undefined || far || b.state === 'held') { q.h = top; if (air && u < 0.45) see = q.hv || 0; }
    else if (air) {
      const lands = top > 0 && top < (q.z0 || 0) + 1.95, early = Math.max(0.18, Math.min(0.3, top * 0.35)); see = u < 0.4 ? q.z0 || 0 : lands ? top : 0; q.air = true;
      if (lands && u > early && Math.abs(top - (q.z0 || 0)) > 0.3 && b.state !== 'jkick' && b.state !== 'thrown' && !this.thin(b.x, b.y)) { q.landed = true; q.air = false; q.h = see = top; b.jumpT = Math.min(b.jumpT!, 0.2); this.onto(b, top); sfx.play('land', 0.6); }
    } else if (q.h > 0 || q.air) { q.h = top; q.air = false; if (!top && !this.free(b.x, b.y)) { const p = this.nearestFree(b.x, b.y); this.put(b, p.x, p.y); } }   // down again, or the thing is gone from under him
    else see = 0;
    q.hv = (q.hv ?? see) + (see - (q.hv ?? see)) * Math.min(1, dt * 15);
  }
  /** down on it with both feet, not on its rim (a bench is only half a tile deep) */
  private onto(b: Body, top: number) {
    const w = this.world, fy = b.y - 4.5, s = w.shapeAt[Math.floor(fy / T) * w.w + Math.floor(b.x / T)]?.find(o => b.x > o.x0 - 2 && b.x < o.x1 + 2 && fy > o.y0 - 2 && fy < o.y1 + 2), c = (v: number, a: number, z: number) => { const m = Math.min(3.5, (z - a) / 2); return clamp(v, a + m, z - m); };
    if (!s) return; const x = c(b.x, s.x0, s.x1), y = c(fy, s.y0, s.y1) + 4.5; if (Math.abs(this.perch(x, y) - top) < 0.45) { this.put(b, x, y); (b as any).mx = (b as any).my = 0; }
  }
  /** a fence is only a plank thick: you go over it */
  private thin(x: number, y: number) { const w = this.world, k = Math.floor((y - 4.5) / T) * w.w + Math.floor(x / T), s = w.shapeAt[k]?.find(o => o.tiles.includes(k)); return !!s && (s.t === 'fence' || s.t === 'railing'); }
  /** one of them up on something, the other one not: arms and weapons have to bridge the edge */
  private lift(a: Body, b: Body) { return ((a as any).h || 0) > 0.2 !== ((b as any).h || 0) > 0.2 ? 5 : 0; }
  /** moving in the air or on top of something: over what is low enough, along its top, and off its edge down to the ground */
  private above(b: Body, dx: number, dy: number) {
    const q = b as any, len0 = Math.hypot(dx, dy); if (len0 < 1e-4) return; const air = this.airborne(b), z = air ? q.z0 || 0 : q.h, w = this.world, ux = dx / len0, uy = dy / len0, n = Math.max(1, Math.ceil(len0 / 1.6)), len = len0 / n;
    const inn = (x: number, y: number) => x > this.bx0 + 5 && x < this.bx1 - 5 && y > this.by0 + 14 && y < this.by1 - 2, was = inn(b.x, b.y);
    const ok = (x: number, y: number) => { if (was && !inn(x, y)) return false; const t = this.perch(x, y); if (!air) return t > 0 && Math.abs(t - z) < 0.45; if (t) return t < z + 1.95; const g = w.def.ground[Math.floor((y - 4.5) / T)]?.[Math.floor(x / T)]; return g !== 'X' && !barred(w, x, y - 4.5, 1.4 + z); };
    for (let i = 0; i < n; i++) {
      if (ok(b.x + ux * len, b.y + uy * len)) { b.x += ux * len; b.y += uy * len; continue; }
      // the edge holds him for a moment: you run with the stick pushed all the time in a fight, and would be off again at once. A hit or a roll takes him straight over
      if (!air && b.state === 'walk') { if (this.t - (q.edgeT ?? -9) > 0.12) q.edgeF = this.t; q.edgeT = this.t; if (this.t - q.edgeF < 0.3) { q.mx = q.my = 0; return; } }
      if (!air) for (const o of [0, 0.35, -0.35, 0.7, -0.7]) { const c = Math.cos(o) * ux - Math.sin(o) * uy, s = Math.sin(o) * ux + Math.cos(o) * uy; for (let d = 2; d < 24; d++) { const x = b.x + c * d, y = b.y + s * d; if (barred(w, x, y - 4.5, 2.6)) break; if (this.free(x, y)) { this.put(b, x, y); q.h = 0; sfx.play('land', 0.5); return; } } }
      if (Math.abs(ux) > 0.25 && Math.abs(uy) > 0.25) { if (ok(b.x + ux * len, b.y)) { b.x += ux * len; continue; } if (ok(b.x, b.y + uy * len)) { b.y += uy * len; continue; } }
      b.vx = b.vy = 0; q.mx = q.my = 0; return;
    }
  }
  /** walk: up to speed and to a stop the way he does on the street (wx, wy = the speed he wants, px a second) */
  go(b: Body, wx: number, wy: number, dt: number) {
    const q = b as any, held = !!(wx || wy), k = 1 - Math.exp(-dt * (held ? (b.ctl === 'ai' ? 10 : 18) : 24)); q.mx = (q.mx || 0) + (wx - (q.mx || 0)) * k; q.my = (q.my || 0) + (wy - (q.my || 0)) * k;
    if (!held && Math.hypot(q.mx, q.my) < 5) { q.mx = q.my = 0; return; } this.move(b, q.mx * dt, q.my * dt, held);
  }
  /** quick or slow on his feet: who he is, what he's wearing, his skills. Never his level: at level 100 you still run like a person */
  pace(b: Body) { const q = b as any; return Math.max(0.8, Math.min(1.45, q.pace0 * (b.spd / Math.max(1, q.spdK)))) * (q.slowT > 0 ? 0.55 : 1) * (b.side === 'foe' ? this.slow() : 1); }
  /** time goes slower for them (the player is somewhere else at the moment) */
  slow: () => number = () => 1;
  /** which way he looks, as a vector */
  look(b: Body): [number, number] { const a = (b as any).ang; if (a !== undefined) { const c = Math.cos(a), s = Math.sin(a); if (c * DX[b.dir] + s * DY[b.dir] > 0.5) return [c, s]; } return [DX[b.dir], DY[b.dir]]; }

  // ---------- combat helpers ----------
  alive(side: 'ally' | 'foe') { return this.bodies.filter(b => b.side === side && b.state !== 'down' && !b.gone); }
  /** whom he goes for. Alone against you: you. Against several he picks somebody and sticks with him for a while; whoever hit him last is on his mind */
  private mark(b: Body, side: 'ally' | 'foe') {
    const near = this.nearest(b, side); if (b.side !== 'foe' || !near) return near; const L = this.alive(side); if (L.length < 2) return near; const q = b as any;
    if ((q.markT = (q.markT || 0) - 1 / 60) <= 0 || !q.mark_ || q.mark_.state === 'down' || q.mark_.gone) { q.markT = 2.5 + Math.random() * 2.5; let bs = 1e9; for (const o of L) { const s = Math.hypot(o.x - b.x, o.y - b.y) * (o.ctl === 'ai' ? 1.25 : 1) - (q.hurtBy === o ? 26 : 0) + Math.random() * (this.heavy(b) ? 40 : 18); if (s < bs) { bs = s; q.mark_ = o; } } }
    return Math.hypot(q.mark_.x - b.x, q.mark_.y - b.y) > 70 && Math.hypot(near.x - b.x, near.y - b.y) < 20 ? near : q.mark_ as Body;
  }
  nearest(b: Body, side: 'ally' | 'foe') {
    let best: Body | null = null, bd = 1e9;
    for (const o of this.alive(side)) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  faceTo(b: Body, x: number, y: number) {
    const dx = x - b.x, dy = y - b.y; if (dx || dy) (b as any).ang = Math.atan2(dy, dx);
    b.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }
  // ---------------------------------------------------------------- hands up, out of the way, and bosses who have had enough
  /** a raised guard: punches from the front do next to nothing. Two or three good ones, a finisher, a flying kick, a throw or a hit from behind open it */
  private blocked(att: Body, def: Body, base: number, kb: number, knock: boolean): boolean {
    const q = def as any, [fx, fy] = this.look(def), dx = att.x - def.x, dy = att.y - def.y, front = dx * fx + dy * fy > -0.2 * Math.hypot(dx, dy); if (!front) return false;
    q.held_ = (q.held_ || 0) + (knock ? 9 : att.combo === 3 || kb > 1.9 ? 1.6 : 1); const max = this.heavy(def) ? 4.4 : 2.5;
    if (q.held_ >= max) { q.held_ = 0; q.open_ = this.t; def.state = 'hurt'; def.t = 0; def.dur = this.heavy(def) ? 0.7 : 0.95; def.inv = 0; def.flash = 0.2; def.cd = 0.4; this.floaters.push({ x: def.x, y: def.y - 30, text: 'GUARD BROKEN', color: '#8affff', t: 0.9 }); sfx.play('heavy', 0.7); this.shake = Math.max(this.shake, 0.14); return knock; }   // (a kick that breaks it also lands)
    const d = Math.max(1, Math.round(base * hitK(att.f.level) * 0.12)); def.f.hp = Math.max(1, def.f.hp - d); def.inv = 0.12; const a = Math.atan2(-dy, -dx); def.vx = Math.cos(a) * 22 * kb; def.vy = Math.sin(a) * 22 * kb; def.t = Math.max(0, def.t - 0.12);
    this.floaters.push({ x: def.x, y: def.y - 24, text: 'BLOCK', color: '#9fc4d8', t: 0.55 }); this.floaters.push({ x: def.x - Math.cos(a) * 5, y: def.y - 4 - Math.sin(a) * 5, text: '\u200bblock8', color: '#cfeaff', t: 0.25 }); sfx.play('bump'); this.shake = Math.max(this.shake, 0.05); att.meter = Math.min(100, att.meter + 3); this.onBlock?.(att); return true;
  }
  onBlock: ((att: Body) => void) | null = null;
  /** three quick ones and you get a moment: nobody is juggled to death by a crowd */
  private mercy(b: Body) { const q = b as any; q.chain = this.t - (q.chainT ?? -9) < 0.95 ? (q.chain || 0) + 1 : 1; q.chainT = this.t; if (q.chain >= 3) { q.chain = 0; b.inv = 0.75; } }
  /** a boss: at two thirds and at one third he changes, and if you take a lot off him at once he throws you off */
  private angry(b: Body, dmg: number) {
    const q = b as any, k = b.f.hp / Math.max(1, b.max), ph = k < 0.34 ? 2 : k < 0.67 ? 1 : 0; q.sum = (this.t - (q.sumT ?? -9) < 2.4 ? q.sum || 0 : 0) + dmg; if (this.t - (q.sumT ?? -9) >= 2.4) q.sumT = this.t; if (b.f.hp <= 0) return;
    const next = ph > (q.phase || 0), enough = q.sum > b.max * 0.15 && this.t - (q.offT ?? -9) > 7; if (!next && !enough || b.state === 'special' || q.stopT > 0) return;
    q.sum = 0; q.offT = this.t; if (next) { q.phase = ph; q.calm = 1.6; } this.letGo(b); b.state = 'windup'; b.t = 0; b.dur = 0.42; q.next = 'slam'; b.vx = b.vy = 0; b.inv = 0.42; q.held_ = 0;
    this.floaters.push({ x: b.x, y: b.y - 34, text: next ? (ph === 2 ? 'NOW I\'M SERIOUS' : 'ROUND TWO') : 'ENOUGH!', color: '#ff8a4a', t: 1.3 }); this.ring(b.x, b.y, 'dawn', 20); sfx.play('heavy', 0.8);
  }
  /** a punch is on its way: hands up or step aside. He gets one look at each punch */
  private react(b: Body, tg: Body, d: number): boolean {
    const q = b as any, st = q.st as Style | undefined; if (!st || b.side !== 'foe' || q.stopT > 0) return false; const coming = (tg.state === 'attack' && tg.t < tg.dur * 0.35 || tg.state === 'jkick' && tg.t < 0.1) && d < this.rch(tg) + 9; if (!coming) return false;
    const id = tg.id * 1e4 + ((tg as any).atk0 || 0); if (q.sawA === id) return false; q.sawA = id; const [fx, fy] = this.look(tg); if (((b.x - tg.x) * fx + (b.y - tg.y) * fy) < 0) return false;   // aimed at somebody else
    const big = this.heavy(b), G = this.tune.grit, k = this.tune.react * (0.4 + 0.6 * G) * (tg.ctl === 'ai' ? 0.45 : 1) * (q.tired > 0 ? 0 : 1), r = Math.random(), pb = (big ? 0.3 + 0.08 * (q.phase || 0) : st.block) * k, pd = (big ? 0.14 + st.dodge * 0.3 : st.dodge) * k;
    if (tg.state === 'attack' && r < pb) { this.faceTo(b, tg.x, tg.y); b.state = 'guard'; b.t = 0; b.dur = 0.5 + Math.random() * 0.45; b.vx = b.vy = 0; return true; }
    if (r < pb + pd && this.t - (q.slipT ?? -9) > (big ? 2.6 : 1.5)) { q.slipT = this.t; this.slip(b, tg); return true; }
    return false;
  }
  /** a step to the side (or back), low and quick; from there he hits back */
  slip(b: Body, tg: Body, back = false) {
    const dx = b.x - tg.x, dy = b.y - tg.y, n = Math.hypot(dx, dy) || 1, s = Math.random() < 0.5 ? 1 : -1; let x = back ? dx / n : -dy / n * s * 0.85 + dx / n * 0.5, y = back ? dy / n : dx / n * s * 0.85 + dy / n * 0.5; if (!this.free(b.x + x * 12, b.y + y * 12)) { x = dx / n; y = dy / n; }
    this.faceTo(b, tg.x, tg.y); b.state = 'dodge'; b.t = 0; b.dur = 0.42; (b as any).dvx = b.vx = x * 105; (b as any).dvy = b.vy = y * 105; b.inv = 0.26; b.cd = Math.min(b.cd, 0.12); if ((b as any).rage !== undefined || Math.random() < 0.5) (b as any).rage = 1; sfx.play('jump');
  }
  startAttack(b: Body) {
    (b as any).atk0 = ((b as any).atk0 || 0) + 1;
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
    if (att.side === 'foe') base *= ((att as any).hitK || 1) * (att.state === 'attack' && (att as any).run > 0 ? 0.62 : 1);   // the second and third of a string are lighter
    if (def.state === 'guard' && this.blocked(att, def, base, kb, knock)) return;
    if (def.side === 'foe' && (def as any).tired > 0) base *= 1.25;
    const eff = effectiveness(ARCH[att.arch].type, ARCH[def.arch].type);
    const mult = eff > 1 ? 1.25 : eff < 1 ? 0.8 : 1;
    const crit = Math.random() < (att.effects.has('crit') ? 0.18 : 0.06); if (def.effects.has('tough')) base *= 0.85; const PA = (att as any).pw as Power, PD = (def as any).pw as Power; base *= PA.dmg * PD.taken;
    // online: a friend many levels above or below fights as if he were close to the level of this fight, so it is fair for everybody
    const near = (l: number, o: number) => Math.max(o - 2, Math.min(o + 2, l)), aL = att.net ? near(att.f.level, def.f.level) : att.f.level, dL = def.net ? near(def.f.level, att.f.level) : def.f.level;
    const lv = hitK(aL) * (2.1 * def.f.level + 10) / (2.1 * dL + 10) * (att.side === 'ally' ? 1 + 0.04 * skill(att.f, 'power') : 1), atkS = att.atk * (1.1 * aL + 5) / (1.1 * att.f.level + 5), defS = def.def * (1.1 * dL + 5) / (1.1 * def.f.level + 5);
    let dmg = Math.max(1, Math.round(base * lv * (atkS / (atkS + defS)) * 2 * mult * (crit ? 1.5 : 1) * (0.85 + Math.random() * 0.3)));
    if ((def as any).open > 0) dmg = Math.round(dmg * 1.9);
    if ((att as any).tripT > 0) dmg = Math.max(1, Math.round(dmg * (this.heavy(att) ? 0.55 : 1.5)));   // on the blotters a boss hits air, and a friend hits a friend properly
    if (this.heavy(att)) dmg = Math.max(1, Math.round(dmg * (0.33 + 0.28 * this.tune.grit) * [1, 1.08, 1.18][(att as any).phase || 0]));
    if (def.side === 'foe') dmg = Math.min(dmg, Math.max(3, Math.round(def.max * (this.heavy(def) ? MOST.boss * ((def as any).tired > 0 ? 1.5 : 1) : MOST.body))));
    if (this.heavy(def) && (def as any).calm > 0) dmg = Math.max(1, Math.round(dmg * 0.4));
    def.f.hp = Math.max(0, def.f.hp - dmg); (def as any).hurtBy = att; (def as any).hurtAt = this.t; if (PA.weapon) this.touched(att, def, dmg);
    if (def.f.hp <= 0 && def.side === 'ally' && PD.again && !(def as any).rose) { (def as any).rose = true; def.f.hp = Math.max(1, Math.round(def.max * 0.35)); def.inv = 1.2; this.ring(def.x, def.y, 'dream', 34); this.floaters.push({ x: def.x, y: def.y - 32, text: 'NOT TODAY', color: EL.dream.color, t: 1.2 }); }
    if (def.effects.has('thorns') && att.f.hp > 1) { const back = Math.min(att.f.hp - 1, Math.max(1, Math.round(dmg * 0.2))); att.f.hp -= back; this.floaters.push({ x: att.x, y: att.y - 26, text: String(back), color: '#c8d0dc', t: 0.6 }); }
    if (att.effects.has('vamp') && att.f.hp < att.max) att.f.hp = Math.min(att.max, att.f.hp + Math.max(1, Math.round(dmg * 0.12)));
    def.flash = 0.15; def.inv = 0.14; sfx.play('hit'); if (def.side === 'ally' && def.ctl !== 'ai') this.mercy(def); if (this.heavy(def)) this.angry(def, dmg);
    const ang = Math.atan2(def.y - fromY, def.x - fromX);
    def.vx = Math.cos(ang) * 55 * kb; def.vy = Math.sin(ang) * 55 * kb;
    att.meter = Math.min(100, att.meter + (att.effects.has('meter') ? 16 : 8) * PA.meter * (1 + 0.15 * skill(att.f, 'show'))); def.meter = Math.min(100, def.meter + 5);
    this.floaters.push({ x: def.x, y: def.y - 22, text: String(dmg) + (crit ? '!' : ''), color: def.side === 'foe' ? (crit ? '#ffd23a' : '#ffffff') : '#ff7a6a', t: 0.7 });
    this.shake = Math.max(this.shake, crit || kb > 1.5 ? 0.18 : 0.08);
    if (def.f.hp <= 0) { this.letGo(def); def.state = 'down'; def.t = 0; def.vx *= 1.6; def.vy *= 1.6; (def as any).lay = this.world.layAngle(def.x, def.y - 4.5, ang + Math.PI); }
    else if (knock && !this.heavy(def)) { this.letGo(def); def.state = 'floor'; def.t = 0; def.dur = 1.05; def.inv = 1.15; }   // on the ground, then back up
    else if (this.heavy(def)) { const q = def as any, busy = ['windup', 'attack', 'special', 'aim'].includes(def.state); def.vx *= 0.3; def.vy *= 0.3; q.poise = (q.poise || 0) + kb; if (q.poise >= (busy ? 4.5 : 2.6)) { q.poise = 0; def.state = 'hurt'; def.t = 0; def.dur = 0.3; q.rage = 1; def.cd = 0; } }   // a boss doesn't flinch at every punch: it takes a few, then he staggers once and comes back angry
    else if (def.side === 'foe' && ((def as any).took = this.t - ((def as any).tookT || -9) < 0.9 ? ((def as any).took || 0) + 1 : 1, (def as any).tookT = this.t, (def as any).took > (this.tune.grit > 0.35 ? 2 : 3)) && kb < 1.6) { (def as any).took = 0; (def as any).rage = 1; def.inv = 0.3; def.cd = 0; def.vx *= 0.4; def.vy *= 0.4; }   // nobody lets himself be hit forever: after three in a row he shrugs one off and swings back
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
    if (q.artCd) { q.artCd[0] = Math.max(0, q.artCd[0] - dt); q.artCd[1] = Math.max(0, q.artCd[1] - dt); }
    if (q.tripT > 0) { q.tripT -= dt; if (q.tripT <= 0) { q.alone = false; if (b.state !== 'down' && b.f.hp > 0) { b.cd = Math.max(b.cd, 0.7); this.floaters.push({ x: b.x, y: b.y - 30, text: '...WHAT?', color: '#ffffff', t: 0.7 }); } } }
    if (q.hazeT > 0 && b.f.hp > 0 && b.state !== 'down') {   // the smoke: a little less of him every moment, and the street won't stay level
      q.hazeT -= dt; q.slowT = Math.max(q.slowT || 0, 0.2); q.hazeA = (q.hazeA || 0) + dt;
      if (q.hazeA > 0.6) { q.hazeA = 0; const big = this.heavy(b), d = Math.max(1, Math.round(b.max * (big ? 0.011 : 0.032))); b.f.hp = Math.max(1, b.f.hp - d); this.floaters.push({ x: b.x + 4, y: b.y - 20, text: String(d), color: ARTS.smoke.color, t: 0.6 }, { x: b.x, y: b.y, text: '\u200bhaze8', color: '', t: 0.4 }); if (!big && b.ctl === 'ai' && Math.random() < 0.5 && !(q.stopT > 0)) { q.stopT = 0.5; q.stopK = 'haze'; } if (b.f.hp <= 1 && b.side === 'foe') { b.inv = 0; this.damage(q.hazeBy || b, b, 4, 0.3, b.x, b.y + 4); } }
    }
    if (q.stopT > 0 && b.state !== 'down') { q.stopT -= dt; if (['held', 'thrown', 'floor', 'hurt'].includes(b.state) || b.ctl !== 'ai') return false; b.state = 'hurt'; b.t = 0.05; b.dur = 0.3; b.vx *= 0.8; b.vy *= 0.8; q.lit = q.stopK; q.litT = 0.2; if (q.stopT <= 0) { b.state = 'idle'; b.cd = 0.5; } return true; }
    return false;
  }
  // ---------- special weapons (arts.ts) ----------
  /** the trick of what he's holding: i = 0 the quick one, 1 the big one. false = it isn't ready */
  art(b: Body, i: number): boolean {
    const id = b.weapon.arts?.[i], q = b as any; if (!id) return false; const A = ARTS[id]; q.artCd = q.artCd || [0, 0];
    if (q.artCd[i] > 0 && b.ctl !== 'net') { if (b.ctl === 'p1') sfx.play('bump'); return false; }
    q.artCd[i] = A.cd * (b.effects.has('meter') ? 0.75 : 1); q.artDone = false; b.state = 'cast'; b.t = 0; b.dur = A.cast; b.combo = i + 1; b.comboT = 0; b.inv = Math.max(b.inv, 0.15); b.vx = b.vy = 0; q.mx = q.my = 0; sfx.play(id === 'leaf' || id === 'blot' || id === 'comet' ? 'swing' : 'whisper'); return true;
  }
  private casting(b: Body, dt: number) {
    const q = b as any, id = b.weapon.arts?.[b.combo - 1], A = id ? ARTS[id] : null;
    if (A && !q.artDone && b.t >= A.at) { q.artDone = true; if (!(this as any).mirror) this.release(b, A.id); }
    if (b.t >= b.dur) { b.state = 'idle'; b.combo = 0; b.cd = Math.max(b.cd, b.ctl === 'ai' ? 0.5 : 0.1); } this.physics(b, dt);
  }
  protected release(b: Body, id: string) {
    const [fx, fy] = this.look(b), a = Math.atan2(fy, fx), k = this.k3 < 1 ? 1 : 1.3;
    if (id === 'leaf' || id === 'blot') {
      const n = id === 'leaf' ? 7 : 5, wide = id === 'leaf' ? 1.0 : 0.8; for (let i = 0; i < n; i++) { const g = a + (i / (n - 1) - 0.5) * wide, sp = (id === 'leaf' ? 185 : 160) * (0.86 + 0.28 * Math.random()); this.proj.push({ x: b.x + Math.cos(g) * 7, y: b.y - 8 + Math.sin(g) * 7, vx: Math.cos(g) * sp, vy: Math.sin(g) * sp, dmg: b.weapon.dmg * (id === 'leaf' ? 0.62 : 0.34), kb: id === 'leaf' ? 0.7 : 0.3, side: b.side, kind: id, life: 0.36 * k, from: b }); }
      sfx.play('swing', 0.7); return;
    }
    if (id === 'smoke') {
      let d = 26; while (d > 6 && !this.clearLine(b.x, b.y, b.x + fx * d, b.y + fy * d)) d -= 5; const r = 27 * k, z: Zone = { x: b.x + fx * d, y: b.y + fy * d, vx: fx * 5, vy: fy * 5, r, t: 3.4, by: b, seen: new Set() }; this.zones.push(z);
      this.floaters.push({ x: z.x, y: z.y, text: `\u200bsmoke${Math.round(r)}`, color: '', t: 0.45 }); this.shake = Math.max(this.shake, 0.06); sfx.play('whisper'); return;
    }
    if (id === 'comet') { this.proj.push({ x: b.x + fx * 8, y: b.y - 8 + fy * 8, vx: fx * 215, vy: fy * 215, dmg: b.weapon.dmg * 0.95, kb: 1.5, side: b.side, kind: 'comet', life: 0.62 * k, from: b, was: new Set(), left: 3 } as any); this.shake = Math.max(this.shake, 0.08); sfx.play('swing'); return; }
    if (id === 'meteor') {   // one for each of them, the rest near by. A ring on the ground says where, a moment before
      const L = this.bodies.filter(o => o.side !== b.side && !o.gone && o.state !== 'down' && Math.hypot(o.x - b.x, o.y - b.y) < 120 * k).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y));
      for (let i = 0; i < 5; i++) { const o = L[i % Math.max(1, L.length)], j = i < L.length ? 5 : 26, x = (o ? o.x + o.vx * 0.2 : b.x + fx * 40) + (Math.random() - 0.5) * j, y = (o ? o.y + o.vy * 0.2 : b.y + fy * 40) + (Math.random() - 0.5) * j; this.rocks.push({ x, y, t: 0.55 + i * 0.17, by: b, said: false }); }
      this.shake = Math.max(this.shake, 0.1); sfx.play('drone', 0.7); return;
    }
    const R = 44 * k; this.floaters.push({ x: b.x, y: b.y, text: `\u200bbloom${Math.round(R)}`, color: '', t: 0.45 }); this.shake = Math.max(this.shake, 0.22); sfx.play('start', 0.7);
    for (const o of this.bodies) {
      if (o.side === b.side || o.gone || o.state === 'down' || Math.hypot(o.x - b.x, o.y - b.y) > R) continue; o.inv = 0; this.damage(b, o, b.weapon.dmg * 0.9, 1.9, b.x, b.y); if (o.f.hp <= 0) continue;
      const z = o as any, u = Math.random(); if (this.heavy(o)) { this.trip(o); continue; }
      if (u < 0.45) this.trip(o); else if (u < 0.75) { z.stopT = 2; z.stopK = 'dream'; this.floaters.push({ x: o.x, y: o.y - 32, text: 'ZZZ', color: '#ff7ae0', t: 1 }); } else { z.stopT = 1.5; z.stopK = 'moon'; this.floaters.push({ x: o.x, y: o.y - 32, text: 'A STATUE', color: '#7ad0ff', t: 1 }); }
    }
  }
  /** a blotter: for a few seconds he doesn't know who he came with. He goes for his own friends, or dances if he's the last one */
  trip(o: Body) {
    const q = o as any; if (o.ctl !== 'ai' || o.f.hp <= 0) return; const fresh = !(q.tripT > 0); q.tripT = Math.max(q.tripT || 0, TRIP[this.heavy(o) ? 1 : 0]); if (this.heavy(o)) q.slowT = Math.max(q.slowT || 0, TRIP[1]);
    if (fresh) { if (o.state === 'windup' || o.state === 'aim') { o.state = 'idle'; } o.cd = Math.max(o.cd, 0.35); this.floaters.push({ x: o.x, y: o.y - 32, text: WHOA[Math.floor(Math.random() * WHOA.length)], color: '#ff9af0', t: 1 }); }
  }
  haze(o: Body, by: Body) { const q = o as any; if (o.f.hp <= 0) return; if (!(q.hazeT > 0)) { q.hazeA = 0.35; this.floaters.push({ x: o.x, y: o.y - 32, text: 'DIZZY', color: ARTS.smoke.color, t: 0.9 }); } q.hazeT = Math.max(q.hazeT || 0, HAZE[this.heavy(o) ? 1 : 0]); q.hazeBy = by; }
  /** stars on their way down */
  rocks: { x: number; y: number; t: number; by: Body; said: boolean }[] = [];
  protected smoke(dt: number) {
    for (const q of this.rocks) { q.t -= dt; if (!q.said && q.t < 0.55) { q.said = true; this.floaters.push({ x: q.x, y: q.y, text: '\u200bmark18', color: '', t: 0.4 }); }
      if (q.t <= 0) { const R = 19 * (this.k3 < 1 ? 1 : 1.3); this.floaters.push({ x: q.x, y: q.y, text: `\u200bstrike${Math.round(R)}`, color: '', t: 0.45 }); this.shake = Math.max(this.shake, 0.26); sfx.play('crash', 0.6); for (const o of this.bodies) if (o.side !== q.by.side && !o.gone && o.state !== 'down' && Math.hypot(o.x - q.x, o.y - q.y) < R) { o.inv = 0; this.damage(q.by, o, q.by.weapon.dmg * 1.05, 2, q.x, q.y); } } }
    if (this.rocks.length) this.rocks = this.rocks.filter(q => q.t > 0);
    for (const z of this.zones) { z.t -= dt; z.x += z.vx * dt; z.y += z.vy * dt; const k = Math.min(1, z.t / 0.6); for (const o of this.bodies) if (o.side !== z.by.side && !o.gone && o.state !== 'down' && Math.hypot(o.x - z.x, o.y - z.y) < z.r * k) this.haze(o, z.by); }
    if (this.zones.length) this.zones = this.zones.filter(z => z.t > 0);
  }
  /** what somebody on the blotters does instead of thinking */
  private tripping(b: Body, dt: number) {
    const q = b as any; let tg: Body | null = null, bd = 1e9; if (b.ai === 'melee') for (const o of this.alive(b.side)) if (o !== b && o.state !== 'held') { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; tg = o; } }
    q.alone = !tg; if (!tg) { b.state = 'idle'; this.go(b, 0, 0, dt); q.ang = undefined; b.dir = (['down', 'left', 'up', 'right'] as Dir[])[Math.floor(b.anim * 1.2) % 4]; return; }
    this.faceTo(b, tg.x, tg.y); if (bd < this.rch(b) + 1.5) { if (b.cd <= 0) { this.startAttack(b); b.cd = 0.75; } else { b.state = 'idle'; this.go(b, 0, 0, dt); } return; }
    const st = this.steer(b, tg.x, tg.y), sp = T * (bd > 34 ? 5 : 3.8) * this.pace(b); this.go(b, st.x * sp, st.y * sp, dt); b.state = 'walk'; q.fast = bd > 34;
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
    if (this.free_) { this.follow(dt); if (!this.home) { const me = this.bodies.find(b => b.ctl === 'p1'); if (me) this.home = { x: me.x, y: me.y }; } }
    const engaged = this.bodies.filter(b => b.side === 'foe' && (b.state === 'windup' || b.state === 'attack' || b.state === 'aim')).length;
    let tokens = 1 + this.players + (this.tune.grit > 0.45 && this.alive('foe').length > 3 ? 1 : 0) + (this.helpers() > 1 ? 1 : 0) - engaged;   // each player more, one enemy more dares to attack
    for (const b of this.bodies) {
      if (b.gone) continue;
      this.feet(b, dt, b.ctl === 'net');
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
      if ((b as any).tired > 0) (b as any).tired -= dt; if ((b as any).calm > 0) (b as any).calm -= dt; if ((b as any).eatT > 0) (b as any).eatT -= dt;
      if (b.state === 'guard') { const tg = this.nearest(b, b.side === 'foe' ? 'ally' : 'foe'), Q = b as any; if (tg && this.t > (Q.turnT || 0)) { Q.turnT = this.t + 0.4; this.faceTo(b, tg.x, tg.y); } /* behind his arms he turns slowly: get round him */ this.physics(b, dt); if (b.t >= b.dur) { b.state = 'idle'; (b as any).held_ = Math.max(0, ((b as any).held_ || 0) - 1); b.cd = Math.min(b.cd, 0.1); (b as any).rage = 1; } continue; }   // hands down, and straight back at you
      if (b.state === 'jkick') { this.kicking(b, dt); continue; }
      if (b.state === 'grab') { this.holding(b, dt); continue; }
      if (b.state === 'held') { this.struggle(b); continue; }
      if (b.state === 'thrown') { this.flying(b, dt); continue; }
      if (b.state === 'enter') { const tg = this.nearest(b, 'ally'); if (tg) this.faceTo(b, tg.x, tg.y); if (b.t >= 0.45) b.state = 'idle'; continue; }
      if (b.state === 'attack') {
        const k = b.t / b.dur;
            if (k > 0.3 && k < 0.75) this.meleeHits(b);
        if ((k < 0.3 || k > 0.55) && (b as any).bufB > 0 && b.cd <= 0) { b.state = 'idle'; continue; }   // a dodge gets you out of a swing, except in the instant it lands
        if (b.t >= b.dur) { b.state = 'idle'; b.comboT = 0.32; if (b.side === 'foe') {
          const q = b as any, st = q.st as Style, tg = this.nearest(b, 'ally'), big = this.heavy(b), G = this.tune.grit, more = big ? 1 + (q.phase || 0) + (G > 0.3 ? 1 : 0) : 1 + (st.combo - 1) * (0.5 + 0.5 * G), d = tg ? Math.hypot(tg.x - b.x, tg.y - b.y) : 99; q.run = (q.run || 0) + 1;
          if (q.whiff) { q.whiff = 0; q.run = 0; b.comboT = 0; q.tired = big ? 1.05 : 0.8; b.cd = big ? 1.05 : 1; }   // he hit the air: he is off balance and wide open for a moment
          else if (b.ai === 'melee' && tg && d < this.rch(b) + 9 && q.run < more + Math.random() * 0.6 && Math.random() < (big ? 0.6 + 0.25 * G : 0.4 + 0.35 * G)) { b.comboT = 1; this.faceTo(b, tg.x, tg.y); this.startAttack(b); if (d > this.rch(b) - 1) { b.vx += (tg.x - b.x) / d * 60; b.vy += (tg.y - b.y) / d * 60; } }   // a second one, a third one
          else { q.run = 0; b.comboT = 0; b.cd = ((b.ai === 'melee' ? 0.85 : 1.15) + Math.random() * 0.75) * st.pace * (1 - 0.28 * G) * (big ? [0.95, 0.78, 0.62][q.phase || 0] : 1); }
        } }
        this.physics(b, dt); continue;
      }
      if (b.state === 'special') {
        if (b.t > 0.15 && b.t < 0.45) for (const o of this.bodies) if (o.side !== b.side && !b.hit.has(o.id) && Math.hypot(o.x - b.x, o.y - b.y) < 30 * this.k3) { b.hit.add(o.id); this.damage(b, o, b.weapon.dmg * (b.side === 'foe' ? 1.2 : 2.2) + 6, 2.2, b.x, b.y, b.side === 'foe'); }
        b.dir = (['down', 'left', 'up', 'right'] as Dir[])[Math.floor(b.t * 16) % 4]; (b as any).ang = undefined;
        if (b.t >= 0.55) { b.state = 'idle'; if (b.side === 'foe') { b.cd = 1.15; (b as any).tired = 1.15; } }   // after a big one he needs a breath: that's your moment
        continue;
      }
      if (b.state === 'cast') { this.casting(b, dt); continue; }
      if (b.state === 'dodge') {
        const q = b as any, k = rollSpeed(b.t / 0.42); if (q.dvx !== undefined && b.vx) { this.move(b, q.dvx * k * dt, q.dvy * k * dt); } else this.move(b, b.vx * dt, b.vy * dt);
        if (b.t >= 0.42) { b.state = 'idle'; b.vx = b.vy = 0; }
        continue;
      }
      if (b.state === 'windup') {
        if (b.t >= b.dur) {
          if (b.ai === 'throw') { const tg = this.nearest(b, b.side === 'foe' ? 'ally' : 'foe'); if (tg) this.throwProj(b, tg.x, tg.y - 8); const q = b as any; q.run = (q.run || 0) + 1; if (b.side === 'foe' && q.run < 2 && Math.random() < 0.3 + 0.5 * this.tune.grit) { b.t = 0; b.dur = 0.22; } else { q.run = 0; b.state = 'idle'; b.cd = (1.3 + Math.random()) * (1 - 0.25 * this.tune.grit); } }
          else { const nx = (b as any).next, tg = this.nearest(b, b.side === 'foe' ? 'ally' : 'foe'); (b as any).next = null; if (nx === 'slam') { b.state = 'special'; b.t = 0; b.hit.clear(); this.shake = 0.2; } else if (nx === 'jkick' && tg) this.jumpKick(b, { x: tg.x - b.x, y: tg.y - b.y }); else if (nx === 'grab') this.grab(b); else this.startAttack(b); }
        }
        continue;
      }
      if (b.state === 'aim') {
        const tg = this.nearest(b, 'ally');
        if (tg && b.t < b.dur - 0.18) { b.aimX = tg.x; b.aimY = tg.y - 8; this.faceTo(b, tg.x, tg.y); }
        if (b.t >= b.dur) { this.throwProj(b, b.aimX, b.aimY); const q = b as any; q.run = (q.run || 0) + 1; this.shake = 0.1; if (this.heavy(b) && q.run < 2 + (q.phase || 0)) { b.t = 0; b.dur = 0.42; } else { q.run = 0; b.state = 'idle'; b.cd = (1.7 + Math.random() * 0.8) * (this.heavy(b) ? 0.6 : 1 - 0.2 * this.tune.grit); } }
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
    this.updateProj(dt); this.smoke(dt);
    // keep bodies from stacking
    for (const a of this.bodies) for (const b of this.bodies) {
      if (a === b || a.gone || b.gone || a.state === 'down' || b.state === 'down' || a.state === 'held' || b.state === 'held' || a.state === 'thrown' || b.state === 'thrown') continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      const sep = this.k3 < 1 ? 7 : 10;
      if (d > 0 && d < sep) { const p = (sep - d) / 2; if (a.ctl !== 'net') this.move(a, -dx / d * p, -dy / d * p); if (b.ctl !== 'net') this.move(b, dx / d * p, dy / d * p); }
    }
    // reinforcements
    if (this.queue.length && this.alive('foe').length < 3) { const me = this.bodies.find(b => b.ctl === 'p1' && !b.gone); if (me && this.home && Math.hypot(me.x - this.home.x, me.y - this.home.y) > LEASH) this.home = { x: me.x, y: me.y }; this.addFoe(this.queue.shift()!); }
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
      const up = this.lift(b, o);
      if ((b as any).tripT > 0 && !this.heavy(b) ? o.side !== b.side || o === b : o.side === b.side) continue; if (b.hit.has(o.id) || o.gone || o.state === 'down') continue;
      const dx = o.x - b.x, dy = o.y - b.y, fwd = dx * fx + dy * fy, lat = Math.abs(dx * fy - dy * fx);
      // somebody close on the diagonal counts too: otherwise two people standing still can miss each other forever
      // 2D sprites are chunky, so the flat fallback keeps its original, more generous box
      const cx = b.x + fx * r * 0.65, cy = b.y + fy * r * 0.65, hw = (DY[b.dir] === 0 ? r * 0.6 : r * 0.7) + 5, hh = (DX[b.dir] === 0 ? r * 0.6 : 10) + 7;
      const inBox = t3 ? (fwd > -2 && fwd < maxF + up && lat < maxL || fwd > 0 && lat <= fwd * 1.05 && Math.hypot(dx, dy) < maxF + up) : (Math.abs(o.x - cx) < hw && Math.abs(o.y - cy) < hh);
      if (inBox) {
        b.hit.add(o.id); if (b.side === 'foe' && o.side === 'ally' && o.inv > 0 && (o.state === 'dodge' || (o.jumpT || 0) > 0) && !((b as any).whiff > 0)) { (b as any).whiff = 1; this.floaters.push({ x: o.x, y: o.y - 28, text: 'DODGED', color: '#9affc8', t: 0.6 }); o.meter = Math.min(100, o.meter + 6); }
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
    if (b.weapon.arts) {   // the left trigger: a tap for the first trick, holding it for the second. A keyboard has a key for each
      const n = artPick(inp, q0, dt);
      if (n >= 0) { this.aimAt(b, v); b.vx = b.vy = 0; if (this.art(b, n)) return; }
    } else if (inp.hit('art1') || inp.hit('art2') || inp.hit('art')) sfx.play('bump');
    if (inp.hit('jump') && !(b.jumpT && b.jumpT > 0)) { this.hop(b); b.inv = Math.max(b.inv, 0.42); }
    if (earlyB && b.cd <= 0) {
      const d = (v.x || v.y) ? v : { x: DX[b.dir], y: DY[b.dir] }; const n = Math.hypot(d.x, d.y) || 1;
      b.state = 'dodge'; b.t = 0; b.dur = 0.42; (b as any).dvx = b.vx = d.x / n * 140; (b as any).dvy = b.vy = d.y / n * 140; b.inv = (b.effects.has('dodge') ? 0.45 : 0.32) + (b as any).pw.inv + 0.02 * skill(b.f, 'feet'); b.cd = 0.55; if (v.x || v.y) this.faceVec(b, v); sfx.play('jump'); return;
    }
    if (b.ctl === 'p1' && (inp.hit('inv') || inp.hit('map'))) this.glass(b);
    if (inp.hit('x') && b.meter < 100) { this.aimAt(b, v); this.startAttack(b); return; }   // C hits, like in the street, until the special is ready
    if (inp.hit('x') && b.meter >= 100) { b.state = 'special'; b.t = 0; b.meter = 0; b.hit.clear(); this.shake = 0.15; return; }
    // Y: a tap eats when you're hurt and have something, else it calls the first one who can come. Holding it, you choose who comes, who goes home, or a snack
    if (inp.hit('y')) { if (b.ctl === 'p1' && this.crew.length) { q0.yT = 0; this.wheel = -1; } else this.eat(b); }
    if (b.ctl === 'p1' && q0.yT >= 0) {
      if (this.t - (q0.yAt ?? this.t) > Math.max(0.12, dt * 2.5)) { q0.yT = -1; this.wheel = -1; } q0.yAt = this.t;   // somebody hit you in the middle of it: never mind
      if (q0.yT >= 0) { const L = this.orders(); q0.yT += dt; if (inp.isHeld('y')) { if (q0.yT > 0.24 && this.wheel < 0 && L.length) { this.wheel = 0; sfx.play('tick'); } if (this.wheel >= 0 && inp.hit('b')) { q0.yT = -1; this.wheel = -1; return; } if (this.wheel >= 0) { const d = (inp.hit('down') || inp.hit('right') ? 1 : 0) - (inp.hit('up') || inp.hit('left') ? 1 : 0); if (d && L.length) { this.wheel = (this.wheel + d + L.length) % L.length; sfx.play('move'); } this.go(b, 0, 0, dt); b.state = 'idle'; return; } }
        else { const o = this.wheel >= 0 ? L[Math.min(this.wheel, L.length - 1)] : null; q0.yT = -1; this.wheel = -1; if (o) this.order(b, o); else if (this.reserve && !this.hungry(b)) this.call(b); else this.eat(b); } }
    } else q0.yAt = undefined;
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
    if (!((b.jumpT || 0) > 0)) this.hop(b); b.jumpT = Math.max(b.jumpT!, 0.36);
    b.state = 'jkick'; b.t = 0; b.dur = b.jumpT! + 0.06; b.hit.clear(); b.vx = x * 125; b.vy = y * 125; b.inv = Math.max(b.inv, 0.12);
  }
  kicking(b: Body, dt: number) {
    const sp = Math.hypot(b.vx, b.vy); if (sp > 1) { this.move(b, b.vx * dt, b.vy * dt); const k = Math.exp(-2.2 * dt); b.vx *= k; b.vy *= k; }
    if (b.t > 0.05 && b.t < b.dur - 0.04) {
      const fx = sp > 1 ? b.vx / sp : DX[b.dir], fy = sp > 1 ? b.vy / sp : DY[b.dir], r = (this.rch(b) + 6) * (this.k3 < 1 ? 1 : 1.2), side = this.k3 < 1 ? 6.5 : 11;
      for (const o of this.bodies) {
        if (o.side === b.side || b.hit.has(o.id) || o.gone || ['down', 'floor', 'thrown'].includes(o.state)) continue;
        const dx = o.x - b.x, dy = o.y - b.y, fwd = dx * fx + dy * fy, lat = Math.abs(dx * fy - dy * fx);
        if (fwd > -2 && fwd < r + this.lift(b, o) && lat < side) { b.hit.add(o.id); this.damage(b, o, Math.max(9, b.weapon.dmg) * (b.side === 'foe' ? 1.15 : 1.7), 2.4, b.x, b.y, true); b.vx *= -0.25; b.vy *= -0.25; this.shake = Math.max(this.shake, 0.16); }
      }
    }
    if (b.t >= b.dur) { b.state = 'idle'; b.vx = b.vy = 0; b.cd = Math.max(b.cd, b.side === 'foe' ? 1.1 : 0.2); }
  }
  /** whoever is right in front and can be lifted; online, only the ones this PC moves */
  private grabbable(b: Body) {
    if ((this as any).mirror) return null; const fx = DX[b.dir], fy = DY[b.dir], r = this.k3 < 1 ? 12 : 18;
    let best: Body | null = null, bd = 1e9;
    for (const o of this.bodies) {
      if (o.side === b.side || o.gone || this.heavy(o) || !['idle', 'walk', 'hurt', 'windup', 'attack', 'guard'].includes(o.state) || (o.jumpT || 0) > 0.05) continue;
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
    o.state = 'thrown'; o.t = 0; o.dur = 0.5; o.vx = x * 175; o.vy = y * 175; o.jumpT = 0.44; (o as any).landed = false; (o as any).z0 = (o as any).h || 0; o.inv = 0; o.hit.clear(); (o as any).by = b; sfx.play('jump'); if (o.ctl === 'net') this.onNet?.(o, 'thrown');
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
    const q = b as any; if (b.state !== 'idle' && b.state !== 'walk') { q.mx = q.my = 0; if (b.state !== 'held' && b.state !== 'grab') { if (inp.hit('a') || (inp.hit('x') && b.meter < 100)) q.bufA = 0.3; if (inp.hit('b')) { q.bufB = 0.3; q.bufA = 0; } } } q.bufA = Math.max(0, (q.bufA || 0) - 1 / 60); q.bufB = Math.max(0, (q.bufB || 0) - 1 / 60);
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
  /** hurt enough for a snack, and there is one: then the button feeds you, whoever is waiting to be called */
  hungry(b: Body): string | null { const miss = b.max - b.f.hp, id = miss > 0 ? snackFor(this.bag, miss, b.max) : null; return id && (biteOf(b.f, id, b.max) <= miss * 1.25 || b.f.hp < b.max * 0.6) ? id : null; }
  eat(b: Body) {
    const id = snackFor(this.bag, b.max - b.f.hp, b.max);
    if (!id) { this.floaters.push({ x: b.x, y: b.y - 24, text: 'NO FOOD', color: '#ff7a6a', t: 0.8 }); return; }
    if (b.f.hp >= b.max) return; if ((b as any).eatT > 0) { this.floaters.push({ x: b.x, y: b.y - 24, text: 'STILL CHEWING', color: '#ffd23a', t: 0.6 }); return; } (b as any).eatT = 3;
    this.bag[id]--; this.onEat(id); sfx.play('coin');
    const h = biteOf(b.f, id, b.max); b.f.hp = Math.min(b.max, b.f.hp + h);
    this.floaters.push({ x: b.x, y: b.y - 24, text: '+' + h, color: '#7aff7a', t: 0.9 });
  }
  /** he runs in from the side */
  call(me: Body, r: Brawl['crew'][0] | null = this.reserve) {
    if (!r) return; if (this.onCrew) { r.pend = this.t + 1.5; this.onCrew('call', r.key, r.f); sfx.play('select'); return; }
    this.bringIn(me, r.f, r.key, '', r.x, r.y);
  }
  bringIn(me: Body, f: Fighter, key: string, by: string, x0?: number, y0?: number): Body | null {
    if (this.endT >= 0 || this.calledBy(by).some(b => (b as any).key === key)) return null; let x = x0 ?? me.x, y = y0 ?? me.y;
    if (Math.hypot(x - me.x, y - me.y) < 40 || Math.hypot(x - me.x, y - me.y) > 120 || !this.free(x, y)) { const s = me.x < (this.bx0 + this.bx1) / 2 ? -1 : 1; for (const d of [70, 55, 40, 25]) for (const k of [s, -s]) if (this.free(me.x + k * d, me.y)) { x = me.x + k * d; y = me.y; break; } }
    const q = this.addAlly(f, x, y, 'ai', me.dir) as any; q.inv = 0.6; q.called = true; q.key = key; q.by = by; this.balance();
    this.floaters.push({ x, y: y - 28, text: f.name + '!', color: '#ffd23a', t: 1.1 }); this.calledT = 1.6; sfx.play('select'); return q;
  }
  /** the corner that says who you can call; held down, a list to choose from */
  private drawCrew(hi: Hi) {
    const r = this.reserve, L = this.wheel >= 0 ? this.orders() : [];
    if (L.length) {
      const w = 74, h = 10, x = LW - w - 6, y = LH - 26 - L.length * h, i = Math.min(this.wheel, L.length - 1);
      hi.vec(c => { c.fillStyle = 'rgba(12,14,17,0.88)'; c.fillRect(x, y - 11, w, L.length * h + 12); c.fillStyle = UI_C.gold; c.fillRect(x, y - 11, w, 0.7); c.fillStyle = 'rgba(255,210,58,0.2)'; c.fillRect(x, y + i * h, w, h); c.fillStyle = UI_C.gold; c.fillRect(x, y + i * h, 1.4, h); L.forEach((o, k) => { if (o.k === 'eat') return; const Y = y + k * h; c.fillStyle = ink(0.16); c.fillRect(x + w - 20, Y + 4.1, 15, 1.8); c.fillStyle = o.hp > 0.35 ? UI_C.green : UI_C.red; c.fillRect(x + w - 20, Y + 4.1, 15 * Math.max(0.05, Math.min(1, o.hp)), 1.8); }); });
      hi.text(x + 5, y - 9, this.crewMax > 1 ? `Your crew: ${this.calledBy(this.meBy).filter(b => b.state !== 'down').length} of ${this.crewMax} here` : 'Your crew', UI_C.dim, 'xs', 'left', undefined, undefined, 700);
      L.forEach((o, k) => { hi.text(x + 5, y + k * h + 1.4, o.k === 'eat' ? 'Eat something' : (o.k === 'call' ? 'Call ' : 'Send off ') + o.name[0] + o.name.slice(1).toLowerCase(), k === i ? UI_C.gold : UI_C.text, 's', 'left', undefined, w - 30, k === i ? 800 : 600); }); return;
    }
    const me = this.bodies.find(b => b.ctl === 'p1'), bite = me && me.state !== 'down' ? this.hungry(me) : null; if (!r && !bite) return; const y = LH - 38, t = bite ? 'EAT: ' + ITEMS[bite].name.toUpperCase() : 'CALL ' + r!.f.name, w = Hi.width(t, 'xs', 800) + 15.5, x = LW - w - 6, more = this.orders().length > 1;
    if (pads.used) yBubble(hi, x, y, w, t); else { const n = bite ? 'Eat: ' + ITEMS[bite].name : 'Call ' + r!.f.name, W = Hi.width(n, 's', 800) + 21, X = LW - W - 5; hi.vec(c => { c.fillStyle = 'rgba(12,14,17,0.84)'; c.beginPath(); c.moveTo(X + 2.5, y); c.lineTo(X + W, y); c.lineTo(X + W, y + 11); c.lineTo(X, y + 11); c.closePath(); c.fill(); }); cap(hi, X + 5, y + 1.7, 'V'); hi.text(X + 16, y + 2.5, n, UI_C.gold, 's', 'left', undefined, undefined, 800); }
    if (more) hi.text(LW - 7, y + 12.5, 'Hold to choose', UI_C.dim, 'xs', 'right', 'rgba(0,0,0,0.6)', undefined, 600);
  }
  /** where the fight is. Nobody chases you through half the city: past LEASH he turns back, and if you don't come after him you got away */
  home: { x: number; y: number } | null = null;
  private goHome(b: Body, tg: Body, d: number, dt: number): boolean {
    const h = this.home, q = b as any; if (!h || !this.free_ || b.side !== 'foe') return false; const far = Math.hypot(b.x - h.x, b.y - h.y), hisTurn = this.t - (q.hurtAt ?? -9) < 3 && d < 60;
    if (q.back ? hisTurn || Math.hypot(tg.x - h.x, tg.y - h.y) < LEASH - 32 : !hisTurn && far > LEASH && d > 24) q.back = !q.back; if (!q.back) return false;
    if (far < LEASH * 0.4) { b.state = 'idle'; this.faceTo(b, tg.x, tg.y); this.go(b, 0, 0, dt); return true; }
    const st = this.unstick(b, this.steer(b, h.x, h.y), dt), sp = T * 3.6 * this.pace(b); this.go(b, st.x * sp, st.y * sp, dt); this.faceVec(b, st); b.state = 'walk'; q.fast = false; return true;
  }
  aiThink(b: Body, dt: number, tokens: number): number {
    if ((b as any).tripT > 0 && !this.heavy(b)) { this.tripping(b, dt); return tokens; }
    if ((b as any).leaving > 0) { const q = b as any, me = this.bodies.find(o => o !== b && o.side === 'ally' && o.ctl !== 'ai') || b, k = b.x < me.x ? -1 : 1; q.leaving -= dt; b.inv = 1; this.faceVec(b, { x: k, y: 0 }); this.go(b, k * T * 6, 0, dt); b.state = 'walk'; q.fast = true; if (q.leaving <= 0) { b.gone = true; this.balance(); } return tokens; }
    const enemySide = b.side === 'foe' ? 'ally' : 'foe';
    const tg = this.mark(b, enemySide);
    if (!tg) { b.state = 'idle'; return tokens; }
    const dx = tg.x - b.x, dy = tg.y - b.y, d = Math.hypot(dx, dy) || 1;
    { const q = b as any; if (this.airborne(b) && q.hx !== undefined) { this.move(b, q.hx * dt, q.hy * dt); b.state = 'idle'; return tokens; }
      // you're up on something and he can't get at you from down here: he comes up too
      if (((tg as any).h || 0) > 0.2 && !(q.h > 0.2) && b.ai === 'melee' && d < 44 && d > this.rch(b) + 3 && !((tg.jumpT || 0) > 0)) { if ((q.upT = (q.upT || 0) + dt) > 0.7) { q.upT = -0.6; const v = Math.min(95, d / 0.3); q.hx = dx / d * v; q.hy = dy / d * v; this.faceTo(b, tg.x, tg.y); this.hop(b); return tokens; } } else if (q.upT > 0) q.upT = 0; }
    const far = d > 46, sp = T * (far ? (b.side === 'ally' ? 5.2 : 4.7) : b.side === 'ally' ? 3.9 : 3.3) * this.pace(b); (b as any).fast = far; if (this.goHome(b, tg, d, dt)) return tokens;
    b.think -= dt; if (this.react(b, tg, d)) return tokens; const big = this.heavy(b), Q = b as any, G = this.tune.grit;
    // somebody who throws or shoots doesn't let you stand next to him
    if (b.side === 'foe' && b.ai !== 'melee' && d < 19 && this.t - (Q.slipT ?? -9) > 2.4 - G && Math.random() < dt * (3 + 4 * G)) { Q.slipT = this.t; this.slip(b, tg, true); return tokens; }
    if (b.weapon.arts && d < 40 * (this.k3 < 1 ? 1 : 1.3) && b.cd <= 0 && Math.random() < dt * 1.6) { this.faceTo(b, tg.x, tg.y); if (this.art(b, Math.random() < 0.35 ? 1 : 0)) return tokens; }   // a crew member who carries one knows how it works
    // the tough ones grab a chair when one is close
    if (b.side === 'foe' && b.ai === 'melee' && !(b as any).chair && !this.heavy(b) && b.state !== 'windup' && Math.random() < dt * 4 && ARCH[b.arch].type !== 'BRAINS' && this.pickChair(b)) return tokens;
    if (b.ai === 'melee') {
      const t3 = this.k3 < 1, reach = this.rch(b) + (t3 ? this.lift(b, tg) : 4);
      // line up horizontally-ish with the target, like a beat-'em-up
      // two on the same side get in each other's way: the quick ones go round
      const other = b.side === 'foe' && Q.st?.flank && this.bodies.some(o => o !== b && o.side === 'foe' && !o.gone && o.state !== 'down' && Math.sign(tg.x - o.x) === Math.sign(dx) && Math.hypot(o.x - tg.x, o.y - tg.y) < Math.min(d - 2, 30)), sx = other ? -Math.sign(dx || 1) : Math.sign(dx || 1);
      const wantX = tg.x - sx * (reach - 2), wantY = tg.y;
      const ex = wantX - b.x, ey = wantY - b.y, ed = Math.hypot(ex, ey);
      const inRange = Math.abs(dx) < reach + (t3 ? 0.3 : 4) && Math.abs(dy) < (t3 ? 4 : 9) || d < reach;
      if (inRange && b.cd <= 0 && (b.side === 'ally' || tokens > 0)) {
        this.faceTo(b, tg.x, tg.y);
        if (b.side === 'foe') { tokens--; b.state = 'windup'; b.t = 0; b.dur = (Q.rage ? (big ? 0.34 : 0.2) : big ? 0.46 : (ARCH[b.arch].type === 'MUSCLE' ? 0.36 : 0.25) * (Q.st?.wind || 1)) + (tg.ctl === 'net' ? 0.1 : 0); Q.rage = 0; Q.run = 0; if (big && (Q.phase || 0) > 0 && this.t - (Q.offT ?? -9) > 5 && Math.random() < 0.22) { Q.next = 'slam'; Q.offT = this.t; b.dur = 0.62; this.ring(b.x, b.y, 'dawn', 20); } else if (!(tg.jumpT! > 0) && Math.random() < (ARCH[b.arch].type === 'MUSCLE' ? 0.22 : 0.07)) (b as any).next = 'grab'; }
        else { this.startAttack(b); b.cd = 0.25 + Math.random() * 0.3; }
        return tokens;
      }
      // from a few steps away, now and then: a running jump kick
      const near = t3 ? [15, 36] : [24, 54]; if (b.side === 'foe' && b.cd <= 0 && tokens > 0 && b.think <= 0 && d > near[0] && d < near[1] && Math.abs(dy) < d * 0.7) { b.think = 0.8 + Math.random() * 0.7; if (Math.random() < (big ? 0.38 + 0.12 * (Q.phase || 0) : 0.3 + 0.12 * G)) { tokens--; this.faceTo(b, tg.x, tg.y); b.state = 'windup'; b.t = 0; b.dur = big ? 0.4 : 0.32; (b as any).next = 'jkick'; return tokens; } }
      if (ed > (t3 ? 1 : 3) && !(inRange && b.cd > 0)) {   // (stopping earlier than that is stopping just out of reach, and then nobody ever hits anybody)
        const u = b as any, wait = b.side === 'foe' && b.cd > 0 && d < 42 * (t3 ? 0.8 : 1);
        let st: { x: number; y: number };
        if (wait) {   // waiting for his moment: he keeps his distance and walks round you, instead of stepping back and forth
          if ((u.orbT = (u.orbT || 0) - dt) <= 0) { u.orbT = 1 + Math.random() * 1.6; u.orb = Math.random() < 0.5 ? 1 : -1; } const out = d < 17 ? -0.7 : d > 25 ? 0.5 : 0; st = { x: dx / d * out - dy / d * u.orb * 0.42, y: dy / d * out + dx / d * u.orb * 0.42 };
          if (!this.free(b.x + st.x * 7, b.y + st.y * 7)) { u.orb = -u.orb; u.orbT = 0.8; st = { x: 0, y: 0 }; }
        } else st = this.unstick(b, this.steer(b, this.free(wantX, wantY) ? wantX : tg.x, this.free(wantX, wantY) ? wantY : tg.y), dt);
        this.go(b, st.x * sp, st.y * sp, dt); if (far && !wait) this.faceVec(b, { x: u.mx || dx, y: u.my || dy }); else this.faceTo(b, tg.x, tg.y); b.state = Math.hypot(u.mx, u.my) > 6 ? 'walk' : 'idle';
      } else { this.go(b, 0, 0, dt); b.state = 'idle'; this.faceTo(b, tg.x, tg.y); }
      if (b.side === 'ally' && !(b as any).by && b.f.hp < b.max * 0.3 && b.think <= 0) { this.eat(b); b.think = 4; }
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
        if (p.kind === 'comet') {   // it hits, and swings on to whoever stands nearest
          const C = p as any; if (C.was.has(o.id) || Math.hypot(o.x - p.x, o.y - 8 - p.y) > 10 * (this.k3 < 1 ? 1 : 1.3)) continue; C.was.add(o.id); this.damage(p.from, o, p.dmg, p.kb, p.x - p.vx * 0.05, p.y - p.vy * 0.05); this.shake = Math.max(this.shake, 0.14); this.floaters.push({ x: o.x, y: o.y, text: '\u200bspark12', color: '', t: 0.3 });
          let n: Body | null = null, bd = 88; for (const z of this.bodies) if (z.side !== p.side && !z.gone && z.state !== 'down' && !C.was.has(z.id)) { const d = Math.hypot(z.x - o.x, z.y - o.y); if (d < bd) { bd = d; n = z; } } if (--C.left <= 0 || !n) { p.life = 0; break; } const an = Math.atan2(n.y - 8 - p.y, n.x - p.x); p.vx = Math.cos(an) * 235; p.vy = Math.sin(an) * 235; p.life = 0.5; p.dmg *= 0.85; break;
        }
        const wide = p.kind === 'leaf' || p.kind === 'blot' ? 1.7 : 1; if (Math.abs(o.x - p.x) < (this.k3 < 1 ? 4.5 : 7) * wide && Math.abs((o.y - 8) - p.y) < (this.k3 < 1 ? 7 : 10) * (wide > 1 ? 1.25 : 1)) {
          if (wide > 1 && (p as any).was?.has(o.id)) continue; if (wide > 1) for (const q of this.proj) if (q.from === p.from && q.kind === p.kind) ((q as any).was = (q as any).was || new Set()).add(o.id);   // one leaf a person: the others go on to the next
          this.damage(p.from, o, p.dmg, p.kb, p.x - p.vx * 0.05, p.y - p.vy * 0.05); if (p.kind === 'leaf') { (o as any).slowT = Math.max((o as any).slowT || 0, 1.6); this.floaters.push({ x: o.x, y: o.y, text: '\u200bleaf10', color: '', t: 0.3 }); } else if (p.kind === 'blot') { this.trip(o); this.floaters.push({ x: o.x, y: o.y, text: '\u200bblot10', color: '', t: 0.3 }); }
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
      else if (p.kind === 'comet') { if (!this.pj) artIcon(g, 'comet', x, y, 4, '#ff9a4a'); }
      else if (p.kind === 'leaf' || p.kind === 'blot') { if (!this.pj) artIcon(g, p.kind, x, y, 3, p.kind === 'leaf' ? '#5ab03a' : '#ff7ae0'); }   // in 3D they're real (r3d/fx.ts)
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
      else if (p.kind === 'comet') { if (!this.pj) artIcon(g, 'comet', x, y, 4, '#ff9a4a'); }
      else if (p.kind === 'leaf' || p.kind === 'blot') { if (!this.pj) artIcon(g, p.kind, x, y, 3, p.kind === 'leaf' ? '#5ab03a' : '#ff7ae0'); }   // in 3D they're real (r3d/fx.ts)
      else { g.fillStyle = 'rgba(224,64,154,0.55)'; g.fillRect(x - 3, y - 3, 6, 6); P(g, x + 2, y - 4, '#ff7ad0'); }
    }
    for (const b of this.bodies) {
      if (b.gone) continue;
      const top = pj(b.x, b.y - 4, 26), x = top.x, y = top.y + 26;
      if (b.state === 'down') { if (b.side === 'ally') { const q = pj(b.x, b.y - 4, 8); R(g, q.x - 8, q.y - 4, 16, 3, '#202020'); R(g, q.x - 7, q.y - 3, Math.round(14 * b.reviveT / 1.6), 1, '#7aff7a'); } continue; }
      if (this.bodies.some(q => (q as any).lock === b && (q.ctl === 'p1' || q.ctl === 'p2'))) { const s = 1 + 0.12 * Math.sin(time * 8), f = pj(b.x, b.y - 4, 0); g.strokeStyle = '#ffd23a'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(f.x, f.y, 7.5 * s, 3.4 * s, 0, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(x - 2.2, y - 36); g.lineTo(x + 2.2, y - 36); g.lineTo(x, y - 33); g.closePath(); g.fill(); }   // locked on
      if ((b as any).hazeT > 0 || (b as any).tripT > 0) {   // stars going round his head
        const trip = (b as any).tripT > 0; for (let i = 0; i < 5; i++) { const a = time * (trip ? 5 : 3.2) + i * 1.2566, X = x + Math.cos(a) * 6.4, Y = y - 27 + Math.sin(a) * 1.9, r = 1.05 + 0.35 * Math.sin(a); g.fillStyle = trip ? `hsl(${(time * 160 + i * 72) % 360},95%,66%)` : i % 2 ? '#e4f4cc' : '#a8d078'; g.beginPath(); if (trip) for (let k = 0; k < 10; k++) { const w = k * 0.628 + a, q = k % 2 ? r * 0.45 : r * 1.25; g.lineTo(X + Math.cos(w) * q, Y + Math.sin(w) * q); } else g.arc(X, Y, r * 0.8, 0, 7); g.closePath(); g.fill(); }
      }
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
    if (this.free_) { const me = allies.find(b => b.ctl === 'p1'); if (me && me.meter > 2) { const full = me.meter >= 100; bar(hi, 47, 34.2, 40, 2.2, me.meter / 100, full && Math.floor(this.t * 6) % 2 ? '#ffffff' : UI_C.accent); if (full) cap(hi, 89.5, 31.6, pads.used ? 'X' : 'C'); } }   // the walking HUD stays; just the special underneath
    allies.sort((a, b) => (a.ctl === 'p1' ? 0 : a.ctl === 'ai' ? 2 : 1) - (b.ctl === 'p1' ? 0 : b.ctl === 'ai' ? 2 : 1)).slice(0, 2).forEach((b, i) => { if (this.free_ && b.ctl !== 'p2') return;
      const w = 84, x = i === 0 ? 4 : LW - w - 4, y = 4;
      const col = b.ctl === 'p1' ? UI_C.cyan : b.ctl === 'p2' ? UI_C.pink : '#d4d0c6', nm = b.ctl === 'ai' ? 'Crew' : b.ctl === 'net' ? 'Ally' : b.ctl.toUpperCase();
      panel(hi, x, y, w, 23, { glow: col }); const tw = tag(hi, x + 5, y + 3.4, nm, { bg: col, fg: '#0e1114', h: 6.8 });
      hi.text(x + 7.5 + tw, y + 3.4, b.name, UI_C.text, 's', 'left', undefined, w - tw - 32, 800); hi.text(x + w - 5, y + 4, String(Math.max(0, Math.ceil(b.f.hp))), ink(0.7), 'xs', 'right', undefined, undefined, 700);
      const pct = Math.max(0, b.f.hp / b.max);
      bar(hi, x + 5, y + 12.6, w - 10, 3.4, pct, pct > 0.5 ? UI_C.green : pct > 0.2 ? UI_C.gold : UI_C.red, undefined, 'al' + b.name + i);
      bar(hi, x + 5, y + 18.4, w - 10, 1.6, b.meter / 100, b.meter >= 100 && Math.floor(this.t * 6) % 2 ? '#ffffff' : UI_C.accent);
    });
    const boss = this.bodies.find(b => b.side === 'foe' && !b.gone && (ARCH[b.arch].boss || 0) >= 2);
    if (boss) {
      const pct = Math.max(0, boss.f.hp / boss.max), w = Math.min(230, LW - 60), k = since('boss' + boss.name, 0.4), x = (LW - w) / 2, y = LH - 20 + (1 - k) * 12;
      panel(hi, x, y, w, 15, { glow: UI_C.red }); signAt(hi, 'crown', x + 9.4, y + 5, 3, UI_C.red); { const n = (this.bag.moonglass || 0) + (this.bag.dreamglass || 0); if ((boss as any).open > 0) hi.label(x + w - 7, y + 3, 'guard broken', '#8affff', 'right'); else if (n) hi.label(x + w - 7, y + 3, `I: crystal (${n})`, '#8affff', 'right'); } hi.text(x + 16, y + 1.9, boss.name, UI_C.text, 'd', 'left', undefined, w - 76, 900);
      bar(hi, x + 7, y + 10, w - 14, 2.6, pct, UI_C.red, undefined, 'boss' + boss.name);
    }
    // the two tricks of a special weapon: right edge, with the button, and a shade that drains while it gets ready again
    { const me = allies.find(b => b.ctl === 'p1'), L = me?.weapon.arts; if (me && L && this.endT < 0) artHud(hi, L, (me as any).artCd || [0, 0], me, this.t); }
    const left = this.alive('foe').length + this.queue.length;
    // the enemies: a skull, how many are left, and a mark for each (hollow = down)
    if (left) { const most = (this as any).most = Math.max((this as any).most || 0, left), pn = Math.min(12, most), w = Math.max(38, 27 + pn * 4.2), x = LW / 2 - w / 2; hi.vec(c => { c.beginPath(); c.moveTo(x + 3, 4); c.lineTo(x + w, 4); c.lineTo(x + w - 3, 14.6); c.lineTo(x, 14.6); c.closePath(); c.fillStyle = 'rgba(12,14,17,0.82)'; c.fill(); sign(c, 'skull', x + 10, 9.3, 3.4, '#ff8a76'); const px = x + 24; for (let i = 0; i < pn; i++) { c.beginPath(); const X = px + i * 4.2; c.moveTo(X + 1, 7); c.lineTo(X + 3.2, 7); c.lineTo(X + 2.2, 11.6); c.lineTo(X, 11.6); c.closePath(); c.fillStyle = i < left ? UI_C.red : ink(0.16); c.fill(); } }); hi.text(x + 19, 5.4, String(left), UI_C.text, 'd', 'center', undefined, undefined, 900); }
    const big = (text: string, col: string, a: number, sub?: string) => {
      hi.vec(gg => {
        const gr = gg.createLinearGradient(0, 0, LW, 0);
        gr.addColorStop(0, 'rgba(9,11,14,0)'); gr.addColorStop(0.25, `rgba(9,11,14,${0.82 * a})`); gr.addColorStop(0.75, `rgba(9,11,14,${0.82 * a})`); gr.addColorStop(1, 'rgba(9,11,14,0)');
        gg.fillStyle = gr; const h = sub ? 38 : 30; gg.fillRect(0, LH / 2 - 18, LW, h); gg.globalAlpha = a; const l = gg.createLinearGradient(0, 0, LW, 0); l.addColorStop(0.2, 'rgba(0,0,0,0)'); l.addColorStop(0.5, col); l.addColorStop(0.8, 'rgba(0,0,0,0)'); gg.fillStyle = l; gg.fillRect(0, LH / 2 - 18, LW, 0.7); gg.fillRect(0, LH / 2 - 18.7 + h, LW, 0.7);
      });
      hi.text(LW / 2, LH / 2 - 13, text, col, 'b', 'center', 'rgba(0,0,0,0.6)', undefined, 900, 0.08);
      if (sub) hi.text(LW / 2, LH / 2 + 4, sub, UI_C.dim, 's', 'center', undefined, LW - 24, 600);
    };
    if (this.banner > 0 && !this.free_) big('FIGHT!', UI_C.accent, Math.min(1, this.banner * 3), this.showHelp ? (pads.used ? 'X punch  ·  B dodge  ·  A jump, then X: flying kick  ·  RB grab' : 'C punch  ·  X dodge  ·  F jump, then C: flying kick  ·  G grab') + ((this.bag.moonglass || 0) + (this.bag.dreamglass || 0) > 0 ? '  ·  I crystal' : '') : undefined);
    if (this.free_ && this.t < 7 && this.showHelp) { const P = pads.used, mx = LW < 330 ? (LW + 50) / 2 : LW / 2, L: [string, string][] = [[P ? 'X' : 'C', 'Punch'], [P ? 'B' : 'X', 'Dodge'], [P ? 'A' : 'F', 'Jump'], [P ? 'A X' : 'F C', 'Flying kick'], [P ? 'RB' : 'G', 'Grab']], w = L.reduce((a, [k, t]) => a + k.split(' ').reduce((q, z) => q + capW(z) + 1.4, 0) + Hi.width(t, 's', 600) + 10, 2); hi.vec(c => { c.fillStyle = 'rgba(12,14,17,0.82)'; c.beginPath(); c.moveTo(mx - w / 2 + 3, LH - 16.5); c.lineTo(mx + w / 2, LH - 16.5); c.lineTo(mx + w / 2 - 3, LH - 4); c.lineTo(mx - w / 2, LH - 4); c.closePath(); c.fill(); }); hints(hi, mx, LH - 14.2, L, 'center', ink(0.86)); }
    if (this.crew.length && this.endT < 0 && left) this.drawCrew(hi);
    if (this.farT > 0.3) tag(hi, LW / 2, 18, 'Losing them...', { align: 'center', bg: 'rgba(12,14,17,0.84)', fg: UI_C.green, h: 9 });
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
