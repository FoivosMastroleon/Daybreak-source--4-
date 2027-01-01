// Street traffic. Every car keeps its distance to whatever is really in front of it and never moves into anything;
// crossings are taken in turns (all cars going one way, then the other) and only when there's room on the far side,
// so nothing can pile up or block a junction. A car stuck behind something parked pulls round it.
// Drivers pull away gently, brake for what they see, slow down for corners and turn into side streets on a real curve.
// They need a moment to react: step out right in front of one and it hits you (Traffic.onHit).
import { T, Dir, DX, DY } from './core';
import { box } from './vehicles';
import { circleRect } from './shapes';
import type { World, Ent, Car } from './world';

interface R { x: number; y: number; w: number; h: number }
export interface Junction { rect: R; axis: 'h' | 'v' | 't' | null; in: Set<Car>; wait: { h: number; v: number }; lit?: boolean; off?: number }
/** the lights: green, yellow, then a moment of red on every side before the others get theirs */
const GREEN = 6.5, YELLOW = 1.5, ALLRED = 1.1, HALF = GREEN + YELLOW + ALLRED;
export interface TCar extends Car { v?: number; off?: number; want?: number; lane?: number; blockT?: number; pulled?: boolean; ready?: boolean; gone?: boolean; grant?: Junction | null; yaw?: number; why?: string;
  a?: number; ang?: number; turn?: Turn | null; plan?: { j: Junction; t: Turn | null } | null; planT?: number; seeT?: number; stun?: number; shakeT?: number; hdir?: Dir; hlane?: number; rev?: number; revT?: number; tries?: number; backing?: boolean; back?: boolean; zT?: number; sig?: -1 | 0 | 1; round?: boolean; wantU?: boolean; who?: TCar | null }
/** a corner: a curve from the lane you're in to the lane you want */
interface Turn { j: Junction; dir: Dir; lane: number; p0: P2; p1: P2; p2: P2; len: number; s: number; v: number }
interface P2 { x: number; y: number }
/** a stretch of road, in px along the lane */
interface Run { lo: number; hi: number; openLo: boolean; openHi: boolean }
const HEAD: Record<Dir, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const wrapA = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const hit = (a: R, b: R, m = 0) => a.x < b.x + b.w + m && a.x + a.w > b.x - m && a.y < b.y + b.h + m && a.y + a.h > b.y - m;
/** how far a car drives on outside the city before it's gone: that's deep in the haze (r3d/rim.ts lays the road) */
const OUT = 30 * T;
const GAP = 9, BRAKE = 105, HARD = 300, ACC = 62;

export class Traffic {
  junctions: Junction[] = []; started = false;
  /** while a fight is on, cars wait outside this area */
  zone: R | null = null;
  /** a car ran into the player */
  static onHit: ((c: TCar, v: number, dx: number, dy: number) => void) | null = null;
  lanes: { dir: Dir; lane: number }[] = [];
  /** a driver has had enough of waiting for you and drives round */
  static onRoof: ((c: TCar) => void) | null = null;
  static onRound: ((c: TCar) => void) | null = null;
  /** over the border into the next area (near.ts); and: is the far side of this edge in sight? */
  static over: ((w: World, c: TCar) => boolean) | null = null;
  static live: ((w: World, x: number, y: number) => boolean) | null = null;
  /** can anybody see this spot right now? Nobody turns up there, nobody disappears there */
  /** the areas next door don't exist for this player: near.ts */
  static alone: (() => boolean) | null = null;
  static inView: ((w: World, x: number, y: number) => boolean) | null = null;
  /** you're wearing something bright: nobody misses you */
  seen = false;
  clock = Math.random() * 18; muted = false; zebras: { r: R; ax: 'h' | 'v' }[] = [];
  light(j: Junction, ax: 'h' | 'v'): 'g' | 'y' | 'r' { let t = (this.clock + (j.off || 0)) % (HALF * 2); if (ax === 'v') t = (t + HALF) % (HALF * 2); return t < GREEN ? 'g' : t < GREEN + YELLOW ? 'y' : 'r'; }
  /** the stretches of road a lane is made of (a house may stand in the middle of its line), and which of their ends lead somewhere */
  spans = new Map<string, Run[]>();
  /** road under the whole car on line i of this lane? Past the edge of the map it asks the area next door; '' = out of the city */
  private free(h: boolean, a: number, b: number, i: number): boolean | '' {
    const w = this.w, past = (w.def as any).road, L = h ? w.w : w.h; let out = false;
    for (const k of a === b ? [a] : [a, b]) { const x = h ? i : k, y = h ? k : i; if (i >= 0 && i < L) { if (k < 0 || k >= (h ? w.h : w.w)) continue; if (w.tile(x, y) !== 'r' || w.solid[y * w.w + x]) return false; } else { const c = past ? past(x, y) : ''; if (c === '') out = true; else if (!c) return false; } }
    return out ? '' : true;
  }
  /** can a car be on this tile? Works past the edge of the map too */
  private drivable(x: number, y: number): boolean { const w = this.w, r = (w.def as any).road; return x >= 0 && y >= 0 && x < w.w && y < w.h ? w.tile(x, y) === 'r' && !w.solid[y * w.w + x] : r ? r(x, y) !== false : false; }
  /** over the edge at line i: does the street really go on there (three tiles is a street, one is only the kerb of the next one)? */
  private onward(h: boolean, a: number, b: number, i: number, s: number): boolean { for (let k = 0; k < 3; k++) { const f = this.free(h, a, b, i + k * s); if (f === '') return true; if (!f) return false; } return true; }
  runs(dir: Dir, lane: number): Run[] {
    const k = dir + lane; let q = this.spans.get(k); if (q) return q; const w = this.w, h = dir === 'left' || dir === 'right', L = h ? w.w : w.h, a = Math.floor((lane + 2) / T), b = Math.floor((lane + 14) / T); q = [];
    for (let i = 0; i < L; i++) { if (!this.free(h, a, b, i)) continue; let j = i; while (j + 1 < L && this.free(h, a, b, j + 1)) j++; q.push({ lo: i * T, hi: (j + 1) * T, openLo: i === 0 && this.onward(h, a, b, -1, -1), openHi: j === L - 1 && this.onward(h, a, b, L, 1) }); i = j; }
    if (!q.length) q.push({ lo: 0, hi: 0, openLo: false, openHi: false }); this.spans.set(k, q); return q;
  }
  /** the stretch a car at `at` (the middle of it) is on, or the nearest one */
  span(dir: Dir, lane: number, at: number): Run { let best: Run | null = null, bd = 1e9; for (const r of this.runs(dir, lane)) { const d = Math.max(r.lo - at, at - r.hi, 0); if (d < bd) { bd = d; best = r; } } return best!; }
  private mid(c: Car) { return this.axis(c) === 'h' ? c.x + c.w / 2 : c.y + c.h / 2; }
  /** he puts his foot down and gets away from you */
  flee(c: TCar) { (c as any).calm = (c as any).calm || c.speed; c.speed = Math.max(c.speed, 150); c.stun = 0; c.v = Math.max(c.v || 0, 45); (c as any).fleeT = 5; }
/** does the street go on to the edge of the map on the far side of this crossing, and over it? */
  through(c: TCar, j: Junction) {
    const w = this.w, h = this.axis(c) === 'h', s = DX[c.dir] + DY[c.dir], a = Math.floor((c.lane! + 2) / T), b = Math.floor((c.lane! + 14) / T), L = h ? w.w : w.h;
    let i = Math.floor((h ? (s > 0 ? j.rect.x + j.rect.w : j.rect.x - 1) : s > 0 ? j.rect.y + j.rect.h : j.rect.y - 1) / T); for (; i >= 0 && i < L; i += s) if (!this.free(h, a, b, i)) return false; return this.onward(h, a, b, i, s);
  }
  constructor(public w: World) {}
  axis(c: Car): 'h' | 'v' { return c.dir === 'left' || c.dir === 'right' ? 'h' : 'v'; }
  /** the strip a car sweeps over in the next `d` pixels */
  strip(c: TCar, d: number, side = 1): R { const h = this.axis(c) === 'h', f = c.dir === 'right' || c.dir === 'down'; return h ? { x: f ? c.x + c.w : c.x - d, y: c.y - side, w: d, h: c.h + side * 2 } : { x: c.x - side, y: f ? c.y + c.h : c.y - d, w: c.w + side * 2, h: d }; }
  /** distance from the car's nose to the near side of r, along its way */
  dist(c: Car, r: R) { return c.dir === 'right' ? r.x - (c.x + c.w) : c.dir === 'left' ? c.x - (r.x + r.w) : c.dir === 'down' ? r.y - (c.y + c.h) : c.y - (r.y + r.h); }
  cars() { return (this.w.cars as TCar[]).filter(c => !c.gone && (!c.police || (this.w.policeActive && c.ready))); }

  build() {
    // junctions = where lanes of the two directions cross, neighbouring crossings joined into one
    const rs: R[] = [], cs = this.w.cars as TCar[], roads = (this.w.def as any).roads || [], L = (this.w.def as any).lanes as { dir: Dir; at: number }[] | undefined, used = (r: any) => L ? L.some(l => (l.dir === 'left' || l.dir === 'right' ? 'h' : 'v') === r.dir && l.at + 0.5 >= (r.dir === 'h' ? r.y : r.x) && l.at + 0.5 <= (r.dir === 'h' ? r.y + r.h : r.x + r.w)) : cs.some(c => (c.hdir ? (c.hdir === 'left' || c.hdir === 'right' ? 'h' : 'v') : this.axis(c)) === r.dir && (r.dir === 'h' ? (c.hlane ?? c.y) >= r.y * T - 2 && (c.hlane ?? c.y) < (r.y + r.h) * T : (c.hlane ?? c.x) >= r.x * T - 2 && (c.hlane ?? c.x) < (r.x + r.w) * T));
    for (const h of roads) if (h.dir === 'h' && used(h)) for (const v of roads) if (v.dir === 'v' && used(v) && v.y <= h.y + h.h && v.y + v.h >= h.y && h.x <= v.x + v.w && h.x + h.w >= v.x) {
      const q = { x: v.x * T, y: h.y * T, w: v.w * T, h: h.h * T }; if (!rs.some(o => hit(o, q, -1))) rs.push(q);
    }
    // lights only where two streets really cross (all four ways go on); T-junctions and bends take turns without them
    const four = (r: R) => { const t = (x: number, y: number) => this.w.tile(Math.floor(x / T), Math.floor(y / T)) === 'r', mx = r.x + r.w / 2, my = r.y + r.h / 2; return t(r.x - 10, my) && t(r.x + r.w + 10, my) && t(mx, r.y - 10) && t(mx, r.y + r.h + 10); };
    this.junctions = rs.map((rect, i) => ({ rect, axis: null, in: new Set<Car>(), wait: { h: 0, v: 0 }, lit: four(rect), off: (rect.x / T * 0.23 + rect.y / T * 0.17) % (HALF * 2) + i * 0 }));
    this.zebras = ((this.w.def as any).crossings || []).map((z: any) => { const r = roads.find((q: any) => z.x < q.x + q.w && z.x + z.w > q.x && z.y < q.y + q.h && z.y + z.h > q.y && (q.dir === 'h' ? z.h >= q.h : z.w >= q.w)); return { r: { x: z.x * T, y: z.y * T, w: z.w * T, h: z.h * T }, ax: r ? r.dir : z.h > z.w ? 'h' : 'v' }; });
    this.lanes = (L || []).map(l => ({ dir: l.dir, lane: l.at * T })); for (const c of cs) { const lane = c.hlane ?? (this.axis(c) === 'h' ? c.y : c.x), dir = c.hdir || c.dir; if (!this.lanes.some(l => l.dir === dir && l.lane === lane)) this.lanes.push({ dir, lane }); }
    // fewer cars, but each of them somebody: the lanes stay, and about three in five of the drivers
    { const k = cs.filter(c => !c.police), want = Math.max(2, Math.round(k.length * 0.6)), seen = new Set<string>(), keep = new Set<TCar>(); for (const c of k) { const q = c.dir; if (!seen.has(q) && keep.size < want) { seen.add(q); keep.add(c); } } for (const c of k) if (keep.size < want) keep.add(c); for (let i = cs.length - 1; i >= 0; i--) if (!cs[i].police && !keep.has(cs[i])) cs.splice(i, 1); }
    this.base = cs.filter(c => !c.police).map(c => ({ ...c }));
    // starting places: nobody on top of anybody, nobody parked across a junction
    const placed: TCar[] = [];
    for (const c of cs) { c.v = 0; c.a = 0; c.turn = c.plan = null; c.stun = 0; c.ang = HEAD[c.dir]; c.hdir = c.hdir || c.dir; c.off = 0; c.want = 0; c.lane = this.axis(c) === 'h' ? c.y : c.x; c.hlane = c.hlane ?? c.lane; c.ready = !c.police; c.rev = 0; c.back = c.backing = c.round = false; c.tries = 0; if (c.police) continue;
      if (this.scramble) { const h = this.axis(c) === 'h', L = (h ? this.w.w : this.w.h) * T, p = Math.random() * (L - 3 * T); if (h) c.x = p; else c.y = p; }
      this.settle(c, placed); c.hx = c.x; c.hy = c.y; placed.push(c); }
    this.started = true;
  }
  spaceFree(c: TCar, others: TCar[], m = 14) { if (others.some(o => o !== c && !o.gone && hit(c, o, m))) return false; if (this.junctions.some(j => hit(c, j.rect, 3))) return false; if (this.zone && hit(c, this.zone, 10)) return false; return !this.w.vehicles.some(v => hit(c, box(v), 6)); }
  /** slide a car along its lane until it stands clear */
  settle(c: TCar, others: TCar[], from?: { x: number; y: number }, minD = 0) {
    const h = this.axis(c) === 'h', L = (h ? this.w.w : this.w.h) * T, x0 = c.x, y0 = c.y, Q = this.runs(c.dir, c.lane ?? (h ? c.y : c.x)), f = c.dir === 'right' || c.dir === 'down', n = 2 * T;
    for (let k = 0; k < L; k += 10) for (const s of [-1, 1]) { const p = (h ? x0 : y0) + k * s; if (!Q.some(q => p >= q.lo + 2 && p <= q.hi - n - 2 && ((f ? q.openHi : q.openLo) || this.junctions.some(j => { const r = h ? j.rect.x : j.rect.y, e = r + (h ? j.rect.w : j.rect.h); return hit(j.rect, h ? { x: q.lo - 1, y: c.lane ?? c.y, w: q.hi - q.lo + 2, h: T } : { x: c.lane ?? c.x, y: q.lo - 1, w: T, h: q.hi - q.lo + 2 }) && (f ? r >= p + n : e <= p); })))) continue; if (h) c.x = p; else c.y = p; if (from && Math.hypot(c.x - from.x, c.y - from.y) < minD) continue; if (this.spaceFree(c, others) && !(from && !this.muted && Traffic.inView?.(this.w, c.x + c.w / 2, c.y + c.h / 2))) return true; }
    c.x = x0; c.y = y0; return false;
  }
  /** a fight starts here: cars inside drive off (they reappear further up their street), the rest wait outside */
  clearFor(zone: R) {
    if (!this.started) this.build(); this.zone = zone; const from = { x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 };
    for (const c of this.cars()) if (c.turn) this.endTurn(c);
    for (const c of this.cars()) if (hit(c, zone, 12)) { c.v = 0; c.off = c.want = 0; if (this.axis(c) === 'h') c.y = c.lane!; else c.x = c.lane!; for (const j of this.junctions) j.in.delete(c); c.grant = null; if (!this.settle(c, this.cars(), from, 11 * T)) c.gone = true; }
  }
  reopen() { this.zone = null; for (const c of this.w.cars as TCar[]) if (c.gone) { c.gone = false; if (!this.settle(c, this.cars())) c.gone = true; } }

  /** cars start all over their streets, not lined up at the same spots every time */
  scramble = true;
  /** who drives here. Take a car and, after a while, another one comes round the corner */
  base: TCar[] = []; private newT = 25; eye = { x: -9999, y: -9999 };
  /** you were away, or asleep: let the street live on for a moment before you see it, so it is moving when you arrive */
  catchUp(sec: number, player: Ent) { if (!(this.w.cars.length)) return; if (!this.started) this.build(); this.muted = true; try { for (let t = 0; t < sec; t += 0.1) this.step(0.1, player, null, true); } finally { this.muted = false; } for (const c of this.w.cars as TCar[]) { c.honkT = 0; c.shakeT = 0; } }
  /** which way will this driver go at the next crossing? */
  choose(c: TCar, j: Junction): Turn | null {
    const must = !this.through(c, j); if (!must && (c.police || Math.random() > 0.5)) return null; const w = this.w, h = this.axis(c) === 'h', n = (d: Dir, l: number) => (w.cars as TCar[]).filter(o => !o.gone && o.dir === d && o.lane === l).length, opts: Turn[] = [];
    for (const l of this.lanes) {
      const lh = l.dir === 'left' || l.dir === 'right'; if (lh === h || (!must && n(l.dir, l.lane) > (h ? w.h : w.w) / 14)) continue;
      if (h ? l.lane + T <= j.rect.x || l.lane >= j.rect.x + j.rect.w : l.lane + T <= j.rect.y || l.lane >= j.rect.y + j.rect.h) continue;
      const p1 = h ? { x: l.lane + 8, y: c.lane! + 8 } : { x: c.lane! + 8, y: l.lane + 8 };
      let ok = true; for (let k = 1; k <= 9 && ok; k++) { const x = Math.floor(p1.x / T) + DX[l.dir] * k, y = Math.floor(p1.y / T) + DY[l.dir] * k; if (x < 0 || y < 0 || x >= w.w || y >= w.h) { const H = !h; ok = k > 1 && this.onward(H, Math.floor((l.lane + 2) / T), Math.floor((l.lane + 14) / T), H ? x : y, DX[l.dir] + DY[l.dir]); break; } if (w.tile(x, y) !== 'r' || w.solid[y * w.w + x]) ok = false; }
      if (!ok) continue;
      const right = DX[c.dir] * DY[l.dir] - DY[c.dir] * DX[l.dir] > 0, R = right ? 15 : 21;
      const t: Turn = { j, dir: l.dir, lane: l.lane, p1, p0: { x: p1.x - DX[c.dir] * R, y: p1.y - DY[c.dir] * R }, p2: { x: p1.x + DX[l.dir] * R, y: p1.y + DY[l.dir] * R }, len: 0, s: 0, v: right ? 34 : 42 };
      if ((h ? (t.p0.x - c.x - c.w / 2) * DX[c.dir] : (t.p0.y - c.y - c.h / 2) * DY[c.dir]) < -6) continue;   // too late for that one
      let q = t.p0; for (let k = 1; k <= 12; k++) { const r = this.at(t, k / 12); t.len += Math.hypot(r.x - q.x, r.y - q.y); q = r; }
      opts.push(t);
    }
    return opts.length ? opts[Math.floor(Math.random() * opts.length)] : null;
  }
  at(t: Turn, u: number) { const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; return { x: a * t.p0.x + b * t.p1.x + c * t.p2.x, y: a * t.p0.y + b * t.p1.y + c * t.p2.y, ang: Math.atan2(2 * (1 - u) * (t.p1.y - t.p0.y) + 2 * u * (t.p2.y - t.p1.y), 2 * (1 - u) * (t.p1.x - t.p0.x) + 2 * u * (t.p2.x - t.p1.x)) }; }
  /** the turn is done: from now on it's an ordinary car in its new lane */
  endTurn(c: TCar) {
    const t = c.turn; if (!t) return; const h = t.dir === 'left' || t.dir === 'right', cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    c.dir = t.dir; c.lane = t.lane; c.off = c.want = 0; c.w = h ? 2 * T : T; c.h = h ? T : 2 * T;
    if (h) { c.y = t.lane; c.x = (t.s >= t.len ? t.p2.x : cx) - T; } else { c.x = t.lane; c.y = (t.s >= t.len ? t.p2.y : cy) - T; }
    c.ang = HEAD[c.dir]; c.turn = c.plan = null; t.j.axis = h ? 'h' : 'v';
  }
  turnStep(c: TCar, dt: number, cars: TCar[], vb: { v: any; b: R }[], P: { x: number; y: number; me: boolean }[], soft: boolean) {
    const t = c.turn!, v = c.v || 0; let gap = 1e9, why = '';
    if (c.back) {   // somebody won't move: back out of the corner and take another way
      const s0 = t.s; t.s -= 18 * dt; const q = this.at(t, Math.max(0, t.s) / t.len), hitB = (o: R) => [-9.5, 0, 9.5].some(k => circleRect(q.x + Math.cos(q.ang) * k, q.y + Math.sin(q.ang) * k, 5.5, o.x, o.y, o.x + o.w, o.y + o.h)), was = this.at(t, s0 / t.len), wasB = (o: R) => [-9.5, 0, 9.5].some(k => circleRect(was.x + Math.cos(was.ang) * k, was.y + Math.sin(was.ang) * k, 5.5, o.x, o.y, o.x + o.w, o.y + o.h));
      if (cars.some(o => o !== c && hitB(o) && !wasB(o)) || vb.some(o => hitB(o.b) && !wasB(o.b)) || P.some(m => circleRect(q.x - Math.cos(q.ang) * 14, q.y - Math.sin(q.ang) * 14, 6, m.x - 3, m.y - 3, m.x + 3, m.y + 3))) { t.s = s0; c.back = false; c.blockT = 0; c.v = 0; return; }
      c.backing = true; c.v = 0; const co = Math.abs(Math.cos(q.ang)), si = Math.abs(Math.sin(q.ang)); c.w = 2 * (co * 15 + si * 7); c.h = 2 * (si * 15 + co * 7); c.x = q.x - c.w / 2; c.y = q.y - c.h / 2; c.ang = q.ang;
      if (t.s <= 0) { const h = this.axis(c) === 'h'; c.turn = null; c.back = c.backing = false; c.plan = { j: t.j, t: null }; c.w = h ? 2 * T : T; c.h = h ? T : 2 * T; c.x = t.p0.x - c.w / 2; c.y = t.p0.y - c.h / 2; if (h) c.y = c.lane!; else c.x = c.lane!; c.ang = HEAD[c.dir]; c.blockT = 0; if (!this.through(c, t.j)) c.plan = null; t.j.in.delete(c); c.rev = 16; c.revT = 0; }
      return;
    }
    c.backing = false;
    // look along the curve (and a little way down the new street) for anything in the way
    for (let k = 4; k <= 30 && gap > 1e8; k += 4) {
      const q = this.at(t, Math.min(1, (t.s + k) / t.len)), over = Math.max(0, t.s + k - t.len), nx = q.x + Math.cos(q.ang) * (13 + over), ny = q.y + Math.sin(q.ang) * (13 + over);
      if (cars.some(o => o !== c && circleRect(nx, ny, 6.5, o.x, o.y, o.x + o.w, o.y + o.h))) { gap = k - 4; why = 'car'; }
      else if (vb.some(o => circleRect(nx, ny, 6, o.b.x, o.b.y, o.b.x + o.b.w, o.b.y + o.b.h))) { gap = k - 4; why = 'veh'; }
      else { const m = P.find(o => Math.hypot(o.x - nx, o.y - ny) < 11); if (m && !(m.me && !soft && !this.seen && (c.seeT || 0) < 0.22 && v > 22)) { gap = k - 4; why = m.me ? 'me' : 'man'; } if (m?.me) c.seeT = (c.seeT || 0) + dt; }
    }
    this.drive(c, dt, gap >= 1e8 ? t.v : Math.min(t.v, Math.sqrt(2 * BRAKE * Math.max(0, gap - 3))), gap);
    c.blockT = c.v! < 2 ? (c.blockT || 0) + dt : 0; if (why === 'veh' && c.blockT > 3) c.v = 10;   // squeeze past
    if ((why === 'me' || why === 'man' || why === 'car') && c.blockT > (why === 'me' ? 2.4 : 5)) { c.back = true; if (why === 'me' && !this.muted) Traffic.onRound?.(c); }
    const ox = c.x, oy = c.y, ow = c.w, oh = c.h, oa = c.ang, os = t.s; t.s += c.v! * dt; const q = this.at(t, Math.min(1, t.s / t.len)), co = Math.abs(Math.cos(q.ang)), si = Math.abs(Math.sin(q.ang));
    c.w = 2 * (co * 15 + si * 7); c.h = 2 * (si * 15 + co * 7); c.x = q.x - c.w / 2; c.y = q.y - c.h / 2; c.ang = q.ang; c.yaw = 0; c.why = why;
    // the real outline (three discs along the car), not its bounding box: that one touches cars waiting at the corner
    const body = (x: number, y: number, ang: number) => cars.some(o => o !== c && [-9.5, 0, 9.5].some(k => circleRect(x + Math.cos(ang) * k, y + Math.sin(ang) * k, 5, o.x, o.y, o.x + o.w, o.y + o.h)));
    const into = P.some(m => (!m.me || soft) && circleRect(m.x, m.y, 5, c.x, c.y, c.x + c.w, c.y + c.h) && !circleRect(m.x, m.y, 5, ox, oy, ox + ow, oy + oh));   // never onto somebody's feet
    if (into || (body(q.x, q.y, q.ang) && !body(ox + ow / 2, oy + oh / 2, oa ?? 0))) { c.x = ox; c.y = oy; c.w = ow; c.h = oh; c.ang = oa; t.s = os; c.v = 0; }
    if (c.v! < 2) { c.stopT += dt; c.honkT = why === 'me' ? c.honkT + dt : 0; } else c.stopT = c.honkT = 0;
    if (t.s >= t.len) this.endTurn(c);
  }
  /** pedals: ease onto the gas, brake as hard as it takes (within what brakes can do) */
  drive(c: TCar, dt: number, goal: number, gap: number) {
    const v = c.v || 0, top = c.speed; if ((c.stun || 0) > 0) { c.stun! -= dt; c.v = 0; c.a = 0; return; }
    const need = goal < v - 0.5 ? -Math.max(40, Math.min(HARD, gap < 1e8 ? Math.max((v * v - goal * goal) / (2 * Math.max(1.5, gap - 3)), (v - goal) / 0.25) : (v - goal) / 0.35)) : goal > v + 0.5 ? ACC * (1 - 0.65 * v / top) : 0;
    const a = c.a || 0; c.a = a + (need - a) * Math.min(1, dt * (need < a ? 14 : 3.2));
    if (need > 0 && c.a < 0) c.a = 0;
    let nv = v + c.a * dt; if (need < 0 && nv < goal) nv = goal; if (need > 0 && nv > goal) nv = goal; if (need === 0) { nv = goal; }
    c.v = Math.max(0, nv);
  }

  step(dt: number, player: Ent, people: { x: number; y: number }[] | null = null, soft = false) {
    const w = this.w; if (!this.started) this.build(); this.eye = { x: player.px, y: player.py };
    for (const c of w.cars as TCar[]) {
      if (c.police && !w.policeActive) c.ready = false;
      // a patrol car joins the traffic where there's room and you can't see it appear
      else if (c.police && !c.ready) { c.ready = this.settle(c, this.cars(), { x: player.px, y: player.py }, 13 * T); c.v = 0; }
      if (c.gone && !this.zone) c.gone = !this.settle(c, this.cars(), this.eye, 13 * T);
    }
    this.clock += dt;
    if (!people && !this.zone && this.base.length && w.cars.filter(c => !c.police).length < this.base.length && (this.newT -= dt) <= 0) {
      this.newT = 25; const q = this.base[Math.floor(Math.random() * this.base.length)], c = { ...q, id: Math.max(90, ...w.cars.map(c => c.id), ...this.base.map(c => c.id)) + 1 + Math.floor(Math.random() * 50), color: this.base[Math.floor(Math.random() * this.base.length)].color, v: 0, a: 0, turn: null, plan: null, stun: 0, stopT: 0, honkT: 0, off: 0, want: 0, ready: true, rev: 0, tries: 0 } as TCar;
      c.dir = q.hdir || q.dir; c.lane = c.hlane = q.hlane ?? (this.axis(c) === 'h' ? q.y : q.x); c.hdir = c.dir; c.ang = HEAD[c.dir]; if (this.settle(c, this.cars(), { x: player.px, y: player.py }, 13 * T)) (w.cars as TCar[]).push(c);
    }
    const cars = this.cars(), W = w.w * T, H = w.h * T, P: { x: number; y: number; me: boolean }[] = [];
    if (people) for (const q of people) P.push({ ...q, me: false });
    else for (const e of [player, ...((w as any).crew || []), ...w.mates, ...w.ents] as Ent[]) { if (e.hidden || (e as any).flying || (e.z || 0) > 2) continue; P.push({ x: e.px + 8, y: e.py + 8.5, me: e === player || w.mates.includes(e), air: ((e as any).jumpT || 0) > 0 && e.moving } as any); if (e.moving) P.push({ x: e.x * T + 8, y: e.y * T + 8.5, me: e === player || w.mates.includes(e) }); }
    const vb = w.vehicles.map(v => ({ v, b: box(v) }));
    for (const j of this.junctions) { for (const c of j.in) if (!cars.includes(c)) j.in.delete(c); if (!j.in.size) j.axis = null; j.wait.h = Math.max(0, j.wait.h - dt * 0.2); j.wait.v = Math.max(0, j.wait.v - dt * 0.2); }
    if (people) soft = true; const far = ((w as any).foreign || []) as any[]; for (const b of far) if (!b.car) vb.push({ v: {} as any, b });   // whoever stands just past the border
    for (const c of cars) {
      if ((c as any).fleeT > 0 && ((c as any).fleeT -= dt) <= 0) c.speed = (c as any).calm || 80;
      if ((c.shakeT || 0) > 0) c.shakeT = Math.max(0, c.shakeT! - dt);
      const was = { x: c.x, y: c.y }, me = P.find(q => q.me);
      // somebody is standing on the roof of the car: nobody drives anywhere like that
      if (!people && !player.hidden && (player.z || 0) > 0.5 && (player.z || 0) < 2 && player.px + 8 > c.x - 1 && player.px + 8 < c.x + c.w + 1 && player.py + 8.5 > c.y - 1 && player.py + 8.5 < c.y + c.h + 1) { this.brakeUnder(c, dt, cars, vb, P); c.why = 'me'; c.honkT = (c.honkT || 0) + dt; if (!c.round) { c.round = true; Traffic.onRoof?.(c); } continue; }
      if (c.turn) { this.turnStep(c, dt, cars, vb, P, soft); this.bump(c, me, soft, was); continue; }
      const ax = this.axis(c), v = c.v || 0, look = 30 + v * v / (2 * BRAKE) * 1.25, plan = c.plan?.t && c.plan.j.in.has(c) ? c.plan.t : null;
      c.sig = c.plan?.t ? ((DX[c.dir] * DY[c.plan.t.dir] - DY[c.dir] * DX[c.plan.t.dir] > 0 ? 1 : -1) as 1 | -1) : c.want !== c.off ? (Math.sign((c.want! - c.off!) * (ax === 'h' ? DX[c.dir] : -DY[c.dir])) as -1 | 1) : 0; c.backing = false;
      if ((c.rev || 0) > 0 && this.reverse(c, dt, cars, vb, P)) continue;
      if (c.wantU) { c.wantU = false; const u = this.uTurn(c, cars, vb, P); if (u) { c.turn = u; c.off = c.want = 0; c.plan = null; for (const j of this.junctions) j.in.delete(c); c.blockT = 0; c.tries = 0; continue; } }
      const toTurn = plan ? (ax === 'h' ? (plan.p0.x - c.x - c.w / 2) * DX[c.dir] : (plan.p0.y - c.y - c.h / 2) * DY[c.dir]) : 1e9, st = this.strip(c, Math.min(look, toTurn + 12));
      let seen = false;
      let gap = 1e9, why = '', who: any = null; const near = (d: number, k: string, o: any = null) => { if (d < gap) { gap = d; why = k; who = o; } };
      const st0 = this.strip(c, Math.min(look, toTurn + 12), -0.5);   // somebody waiting at the corner is close, but not in the way
      for (const o of cars) if (o !== c && hit(this.axis(o) !== ax && !o.turn && (o.v || 0) < 1 ? st0 : st, o)) near(Math.max(0, this.dist(c, o)), 'car', o);
      for (const o of far) if (o.car && o.dir && hit(st, o) && !hit(c, o)) near(Math.max(0, this.dist(c, o)), 'car', o);
      for (const { v: o, b } of vb) { if ((o as any).yieldTo === c.id && !hit(this.strip(c, look, -1), b)) continue; if (hit(st, b)) near(Math.max(0, this.dist(c, b)), 'veh', o); }
      for (const q of P) if (circleRect(q.x, q.y, 5.5, st.x, st.y, st.x + st.w, st.y + st.h)) {
        if (q.me) { seen = true; if (!soft && !this.seen && (c.seeT || 0) < 0.22 && v > 22) continue; }   // it takes a moment to notice you
        near(Math.max(0, this.dist(c, { x: q.x - 4, y: q.y - 4, w: 8, h: 8 })), q.me ? 'me' : 'man'); }
      c.seeT = seen ? (c.seeT || 0) + dt : 0;
      // zebra crossings: people first
      for (const z of this.zebras) { if (z.ax !== ax || (ax === 'h' ? z.r.y > c.y + c.h || z.r.y + z.r.h < c.y : z.r.x > c.x + c.w || z.r.x + z.r.w < c.x)) continue; const d = this.dist(c, z.r); if (d < 1 || d > look) continue; const m = c.police ? null : P.find(q => circleRect(q.x, q.y, q.me ? 9 : 3, z.r.x + (ax === 'h' ? 2 : 0), z.r.y + (ax === 'h' ? 0 : 2), z.r.x + z.r.w - (ax === 'h' ? 2 : 0), z.r.y + z.r.h - (ax === 'h' ? 0 : 2))); if (m && (c.zT || 0) < 5) { near(d + GAP - 4, 'zebra'); if (v < 4) c.zT = (c.zT || 0) + dt; } else if (!m) c.zT = 0; }
      if (!plan) { const Q = this.span(c.dir, c.lane!, this.mid(c)), f = c.dir === 'right' || c.dir === 'down'; if (f ? !Q.openHi : !Q.openLo) { const d = c.dir === 'right' ? Q.hi - c.x - c.w : c.dir === 'down' ? Q.hi - c.y - c.h : c.dir === 'left' ? c.x - Q.lo : c.y - Q.lo; if (d < look) near(Math.max(0, d), 'end'); } }   // the street stops here
      if (c.off) { const h = ax === 'h', f = c.dir === 'right' || c.dir === 'down', y = c.lane! + c.off, a = Math.floor((y + 2) / T), b = Math.floor((y + 14) / T), e = h ? (f ? c.x + c.w : -c.x) : f ? c.y + c.h : -c.y;   /* e: the nose, counted the way it drives */ for (let k = Math.ceil(e / T); k * T - e < look; k++) if (this.free(h, a, b, f ? k : -k - 1) === false) { near(k * T - e, 'end'); break; } }   // round somebody: the other lane may stop sooner than its own
      if (this.zone && hit(st, this.zone)) near(Math.max(0, this.dist(c, this.zone)) - 4, 'zone');
      // junctions: ask for a turn before driving in
      for (const j of this.junctions) {
        const lane = ax === 'h' ? j.rect.y < c.y + c.h && j.rect.y + j.rect.h > c.y : j.rect.x < c.x + c.w && j.rect.x + j.rect.w > c.x; if (!lane) continue;
        const d = this.dist(c, j.rect), len = ax === 'h' ? j.rect.w : j.rect.h, clen = ax === 'h' ? c.w : c.h;
        if (d < -(len + clen)) { j.in.delete(c); if (c.plan?.j === j) c.plan = null; continue; }          // through
        if (j.in.has(c)) { if (d > 2 && v < 1 && (c.blockT || 0) > 2.5) j.in.delete(c); continue; }
        if (d < 0 && (this.through(c, j) || (d < -12 && !(c.plan?.j === j && c.plan.t) && !(c.plan = { j, t: this.choose(c, j) }).t))) { j.in.add(c); j.axis = j.axis || ax; continue; }   // already inside (started there)
        if (d > look) continue;
        if (j.lit && !c.police) { const L = this.light(j, ax); if (L === 'r' || (L === 'y' && d > v * v / (2 * BRAKE) + 5)) { near(d + GAP - 5, 'light'); continue; } }
        if (!c.plan || c.plan.j !== j) { c.plan = { j, t: c.off ? null : this.choose(c, j) }; c.planT = 0; }
        const other = ax === 'h' ? 'v' : 'h', starving = j.wait[other] > 2.2 && j.wait[other] > j.wait[ax], room = gap > d + len + clen + 12 || why === 'me' || why === 'man' ? gap > d + 2 : false;
        const t = c.plan.t;
        if (!t && !this.through(c, j)) { near(d - 2, 'end'); if (d < 26) { c.planT = (c.planT || 0) + dt; if (c.planT! > 1.5) { c.planT = 0; c.plan = null; } } continue; }   // has to turn, but can't yet
        if (t) {   // turning: the whole crossing to yourself, and room in the street you're turning into
          const ex = { x: Math.min(t.p1.x - 8, t.p1.x + DX[t.dir] * 58), y: Math.min(t.p1.y - 8, t.p1.y + DY[t.dir] * 58), w: DX[t.dir] ? 66 : 16, h: DY[t.dir] ? 66 : 16 };
          if (![...j.in].some(q => (q as TCar).turn || q.dir !== c.dir || (q as TCar).lane !== c.lane) && !starving && gap > d + 2 && !cars.some(o => o !== c && hit(o, ex)) && !vb.some(q => hit(q.b, ex)) && !(this.zone && hit(ex, this.zone, 20))) { j.axis = 't'; j.in.add(c); j.wait[ax] = 0; }
          else { near(d - 2, 'turn'); if (d < 26) { if (!j.lit) j.wait[ax] += dt; c.planT = (c.planT || 0) + dt; if (c.planT! > 3.5) { if (this.through(c, j)) c.plan.t = null; else if (c.planT! > 7) c.plan = null; } } }
        } else if ((!j.in.size || j.axis === ax) && !starving && room) { j.axis = ax; j.in.add(c); j.wait[ax] = 0; } else { near(d - 2, 'turn'); if (d < 26 && !j.lit) j.wait[ax] += dt; }
      }
      // round a parked or abandoned car: use the free part of the road beside it, then come back
      c.blockT = gap < GAP + 4 && v < 4 ? (c.blockT || 0) + dt : 0;
      c.who = why === 'car' ? who : null;
      const past = why === 'veh' && who ? (() => { const b = box(who); return Math.max(30, Math.min(80, this.dist(c, b) + (ax === 'h' ? b.w : b.h) + 8)); })() : why === 'me' || why === 'man' ? Math.max(26, gap + 24) : 44;
      const lat = (off: number): R => { const p = c.lane! + off, a = this.strip(c, past, 0.5), s = ax === 'h' ? { x: Math.min(a.x, c.x), y: p, w: a.w + c.w, h: c.h } : { x: p, y: Math.min(a.y, c.y), w: c.w, h: a.h + c.h }; return s; };
      const clear = (r: R) => { for (let y = Math.floor(r.y / T); y <= Math.floor((r.y + r.h - 1) / T); y++) for (let x = Math.floor(r.x / T); x <= Math.floor((r.x + r.w - 1) / T); x++) if (!this.drivable(x, y)) return false; return !far.some(o => hit(r, o, 2)) && !cars.some(o => o !== c && hit(r, o, 3)) && !vb.some(q => hit(r, q.b, 1)) && !P.some(q => circleRect(q.x, q.y, 5, r.x, r.y, r.x + r.w, r.y + r.h)) && !this.junctions.some(j => hit(r, j.rect) && j.in.size && !(j.in.size === 1 && j.in.has(c))) && !(this.zone && hit(r, this.zone)); };
      if (why === 'veh' && (c.blockT || 0) > (who?.stolen ? 3 : 1.2) && c.want === c.off) { for (const o of [16, -16, 32, -32]) if (clear(lat(o))) { c.want = o; break; } }
      // you (or somebody else) standing in the road: a moment, a honk, then back a little and round
      else if ((why === 'me' || why === 'man') && !people && (c.blockT || 0) > (why === 'me' ? 1.5 : 2.6) && c.want === c.off) {
        let ok = false; for (const o of [16, -16, 32, -32, 0]) if (o !== c.off && clear(lat(o))) { c.want = o; ok = true; break; }
        if (ok) { if (gap < 11) c.rev = 11 - gap; if (why === 'me' && !this.muted && !c.round) { c.round = true; Traffic.onRound?.(c); } }
      }
      // nose to nose with an oncoming car (both pulled out): one of them moves over
      else if (why === 'car' && (c.blockT || 0) > 0.8 + (c.id % 3) * 0.7 && c.want === c.off && who && this.axis(who) === ax && who.dir !== c.dir) { for (const o of [0, 16, -16, 32, -32]) if (o !== c.off && clear(lat(o))) { c.want = o; break; } }
      else if (c.want && c.off === c.want && clear(lat(0))) c.want = 0;
      // too close to steer round it: back up a car length first, then pull out
      if (c.want !== c.off && gap < 14 && v < 3 && !c.pulled && !c.police) { c.rev = Math.max(c.rev || 0, 26 - gap); c.revT = 0; c.pulled = true; }
      // a car sticking out into the crossing: it backs up for you
      if (why === 'car' && (c.blockT || 0) > 5 && who && this.axis(who) !== ax && !who.turn && (who.v || 0) < 1 && !(who.rev > 0)) { who.rev = 18; who.revT = 0; for (const j of this.junctions) if (this.dist(who, j.rect) > -4) j.in.delete(who); }
      // no way round at all: back up, then turn the car around
      if ((c.blockT || 0) > (why === 'end' ? 1.2 : 4.5) && c.want === c.off && !c.police && !people && (why === 'me' || why === 'man' || why === 'veh' || why === 'end' || (why === 'car' && this.jammed(c, who)))) {
        const u = this.uTurn(c, cars, vb, P); if (u) { c.turn = u; c.off = c.want = 0; c.plan = null; for (const j of this.junctions) j.in.delete(c); c.blockT = 0; c.tries = 0; continue; }
        c.tries = (c.tries || 0) + 1; c.rev = c.tries % 3 ? 28 : 10; c.wantU = true; c.revT = 0; c.blockT = 2.5 - (c.id % 3) * 0.5;
      }
      if (v > 20) { c.tries = 0; c.round = false; c.pulled = false; }
      // still stuck after a good while and out of your sight: take another street
      if (c.stopT > 24 && why !== 'light' && why !== 'man' && why !== 'zone' && Math.hypot(c.x - player.px, c.y - player.py) > 13 * T) { const x = c.x, y = c.y; c.off = c.want = 0; if (ax === 'h') c.y = c.lane!; else c.x = c.lane!; if (this.settle(c, cars, { x: player.px, y: player.py }, 13 * T)) { c.stopT = 0; for (const j of this.junctions) j.in.delete(c); continue; } c.x = x; c.y = y; c.off = c.want = ax === 'h' ? y - c.lane! : x - c.lane!; }
      const top = c.speed; let goal = gap <= GAP ? 0 : Math.min(top, Math.sqrt(2 * BRAKE * (gap - GAP)));
      if (c.plan?.t && c.plan.j) { const dj = this.dist(c, c.plan.j.rect); goal = Math.min(goal, Math.sqrt(c.plan.t.v ** 2 + 2 * BRAKE * 0.7 * Math.max(0, plan ? toTurn : dj))); }   // slow down for the corner
      this.drive(c, dt, goal, gap); let nv = c.v || 0;
      if (c.want !== c.off && nv < 16 && gap > 2) nv = Math.min(16, gap * 4, Math.max(2, v + 45 * dt));                    // creep while pulling out
      let mv = Math.max(0, why === 'me' && !soft ? (nv < 14 ? Math.min(nv * dt, gap - 2.5) : nv * dt) : Math.min(nv * dt, gap - 2.5));
      const ox = c.x, oy = c.y; c.yaw = 0;
      // a car steers out while it rolls: it doesn't slide sideways standing still
      if (c.want !== c.off) { const d = Math.sign(c.want! - c.off!) * Math.min(Math.abs(c.want! - c.off!), Math.min(Math.max(12, nv) * 0.85, mv / Math.max(dt, 1e-3) * 0.85 + 1.5) * dt); if (ax === 'h') c.y += d; else c.x += d; if (cars.some(o => o !== c && hit(c, o)) || vb.some(q => hit(c, q.b, 0.5)) || P.some(q => circleRect(q.x, q.y, 5, c.x, c.y, c.x + c.w, c.y + c.h))) { c.x = ox; c.y = oy; } else { c.off! += d; if (Math.abs(c.off! - c.want!) < 0.01) c.off = c.want; c.yaw = Math.sign(d) * (ax === 'h' ? (c.dir === 'right' ? 1 : -1) : (c.dir === 'down' ? -1 : 1)) * Math.min(0.5, Math.max(0.12, Math.atan2(Math.abs(d), Math.max(mv, 0.05)) * 0.8)); } }
      c.x += DX[c.dir] * mv; c.y += DY[c.dir] * mv;
      if (mv > 0 && cars.some(o => o !== c && hit(c, o) && !hit({ x: ox, y: oy, w: c.w, h: c.h }, o))) { c.x -= DX[c.dir] * mv; c.y -= DY[c.dir] * mv; mv = 0; }      // belt and braces: never into another car
      c.v = mv < nv * dt * 0.5 ? mv / Math.max(dt, 1e-3) : nv; c.why = why;
      { const go = HEAD[c.dir] + (c.yaw || 0); c.ang = (c.ang ?? go) + wrapA(go - (c.ang ?? go)) * Math.min(1, dt * 7); }
      this.bump(c, me, soft, was);
      if (plan && toTurn - mv <= 0.5 && c.off === 0) { c.turn = plan; plan.s = Math.max(0, mv - toTurn); continue; }
      if (c.v < 2) { c.stopT += dt; if (gap < 30 && (why === 'me' || (why === 'veh' && who?.stolen))) c.honkT += dt; else c.honkT = 0; } else { c.stopT = 0; c.honkT = 0; }
      this.wrap(c, W, H, cars);
    }
  }
  /** is the car in front really stuck (and not just waiting at a light or in a queue for one)? */
  jammed(c: TCar, who: TCar | null) {
    let q = who, k = 0; while (q && q.why === 'car' && q.who && q.who !== c && k++ < 12) q = q.who; if (!q) return false; if (q.why === 'car' && q.who === c) return true;
    return ['me', 'man', 'veh', 'end'].includes(q.why || '') && (q.blockT || 0) > 6;
  }
  /** back up: the car behind has to make room too */
  reverse(c: TCar, dt: number, cars: TCar[], vb: { v: any; b: R }[], P: { x: number; y: number; me: boolean }[]) {
    const ax = this.axis(c), mv = Math.min(c.rev!, 17 * dt), dx = -DX[c.dir] * mv, dy = -DY[c.dir] * mv, to = { x: c.x + dx, y: c.y + dy, w: c.w, h: c.h }, w = this.w;
    const tail = { x: Math.floor((ax === 'h' ? (c.dir === 'right' ? to.x : to.x + c.w - 1) : to.x + 8) / T), y: Math.floor((ax === 'v' ? (c.dir === 'down' ? to.y : to.y + c.h - 1) : to.y + 8) / T) };
    const b = cars.find(o => o !== c && hit(o, to, 1.5) && !hit(o, c)), man = P.some(q => circleRect(q.x, q.y, 6, to.x, to.y, to.x + to.w, to.y + to.h) && !circleRect(q.x, q.y, 6, c.x, c.y, c.x + c.w, c.y + c.h));
    if (b && b.dir === c.dir && !b.turn && !(b.rev! > 0) && (b.v || 0) < 3 && (c.revT || 0) < 1) b.rev = Math.min(30, c.rev! + 6), b.revT = 0;
    c.v = 0; c.a = 0; c.why = 'rev'; c.revT = (c.revT || 0) + dt;
    if ((b || man || vb.some(q => hit(to, q.b, 1) && !hit(c, q.b, 1)) || !this.drivable(tail.x, tail.y))) { if (c.revT! > 1.6 || !b) { c.rev = 0; c.revT = 0; } return true; }
    c.x = to.x; c.y = to.y; c.rev! -= mv; c.backing = true; if (c.rev! <= 0.01) { c.rev = 0; c.revT = 0; } return true;
  }
  /** room to swing round into the lane going the other way? */
  uTurn(c: TCar, cars: TCar[], vb: { v: any; b: R }[], P: { x: number; y: number; me: boolean }[]): Turn | null {
    const h = this.axis(c) === 'h', back = ({ left: 'right', right: 'left', up: 'down', down: 'up' } as Record<Dir, Dir>)[c.dir], w = this.w, cx = c.x + c.w / 2, cy = c.y + c.h / 2, me = c.lane!, road = ((w.def as any).roads || []).find((r: any) => r.dir === (h ? 'h' : 'v') && (h ? me >= r.y * T - 2 && me < (r.y + r.h) * T && cx >= r.x * T && cx <= (r.x + r.w) * T : me >= r.x * T - 2 && me < (r.x + r.w) * T && cy >= r.y * T && cy <= (r.y + r.h) * T)); if (!road) return null;
    const lo = (h ? road.y : road.x) * T, n = h ? road.h : road.w, cand = this.lanes.filter(l => l.dir === back && Math.abs(l.lane - me) < 70 && l.lane >= lo - 2 && l.lane < lo + n * T).map(l => l.lane); if (!cand.length && n > 1) cand.push(me - lo < n * T / 2 - 8 ? lo + (n - 1) * T : lo);
    const s = DX[c.dir] + DY[c.dir];
    for (const lane of cand) {
      const mid = ((h ? cy : cx) + lane + 8) / 2, t: Turn = { j: { rect: { x: 0, y: 0, w: 0, h: 0 }, axis: null, in: new Set(), wait: { h: 0, v: 0 } }, dir: back, lane, p0: { x: cx, y: cy }, p1: h ? { x: cx + 46 * s, y: mid } : { x: mid, y: cy + 46 * s }, p2: h ? { x: cx - 8 * s, y: lane + 8 } : { x: lane + 8, y: cy - 8 * s }, len: 0, s: 0, v: 20 };
      let ok = true, q: any = t.p0; for (let k = 1; k <= 14 && ok; k++) { const r = this.at(t, k / 14); t.len += Math.hypot(r.x - q.x, r.y - q.y); q = r; for (const e of [-11, 0, 11]) { const x = r.x + Math.cos(r.ang) * e, y = r.y + Math.sin(r.ang) * e, tx = Math.floor(x / T), ty = Math.floor(y / T); if ((e <= 0 && !this.drivable(tx, ty)) || cars.some(o => o !== c && circleRect(x, y, 6.5, o.x, o.y, o.x + o.w, o.y + o.h)) || vb.some(o => circleRect(x, y, 6, o.b.x, o.b.y, o.b.x + o.b.w, o.b.y + o.b.h)) || P.some(o => Math.hypot(o.x - x, o.y - y) < 10)) { ok = false; break; } } }
      if (ok) return t;
    }
    return null;
  }
  /** somebody landed on the roof: the driver stands on the brake, and the car rolls to a stop with him on top */
  brakeUnder(c: TCar, dt: number, cars: TCar[], vb: { v: any; b: R }[], P: { x: number; y: number; me: boolean }[]) {
    c.a = 0; c.v = Math.max(0, (c.v || 0) - 95 * dt); if (c.turn || c.off !== c.want) { c.v = 0; return; } const mv = c.v * dt; if (mv <= 0) return; const to = { x: c.x + DX[c.dir] * mv, y: c.y + DY[c.dir] * mv, w: c.w, h: c.h }, st = this.strip(c, mv + 3, -1);
    if (cars.some(o => o !== c && hit(st, o)) || vb.some(q => hit(st, q.b)) || P.some(q => !q.me && circleRect(q.x, q.y, 4, st.x, st.y, st.x + st.w, st.y + st.h)) || this.w.tile(Math.floor((to.x + (c.dir === 'right' ? c.w : 0) + (DY[c.dir] ? 8 : 0)) / T), Math.floor((to.y + (c.dir === 'down' ? c.h : 0) + (DX[c.dir] ? 8 : 0)) / T)) !== 'r') { c.v = 0; return; } c.x = to.x; c.y = to.y;
  }
  /** did it run into you? */
  bump(c: TCar, me: P2 | undefined, soft: boolean, was: P2) {
    // a friend's body (he counts the hit on his own screen): the car stops for him all the same
    for (const m of soft ? [] : [...((this.w as any).crew || []), ...this.w.mates] as Ent[]) if (!m.hidden && !((m.z || 0) > 0.6) && !((m as any).jumpT > 0) && circleRect(m.px + 8, m.py + 8.5, 4.4, c.x, c.y + 1, c.x + c.w, c.y + c.h - 1)) { if ((c.v || 0) >= 14) { c.stun = 1.3; c.shakeT = 1; } c.v = 0; c.a = 0; if (!c.turn && !c.off) { c.x = was.x; c.y = was.y; } }
    if (!me || soft || (me as any).air || !circleRect(me.x, me.y, 4.4, c.x, c.y + 1, c.x + c.w, c.y + c.h - 1)) return;
    if (this.seen) { if (!c.turn && !c.off) { c.x = was.x; c.y = was.y; } c.v = 0; return; }
    if ((c.v || 0) >= 14 && !((c.stun || 0) > 0)) { const v = c.v!, a = c.ang ?? HEAD[c.dir]; c.v = 0; c.a = 0; c.stun = 1.3; c.shakeT = 1; Traffic.onHit?.(c, v, Math.cos(a), Math.sin(a)); }
    if (!c.turn && !c.off) { c.x = was.x; c.y = was.y; }
  }
  /** off one end of the street and back in at the other (at a construction barrier: just before it), only if there's room */
  wrap(c: TCar, W: number, H: number, cars: TCar[]) {
    { const x = c.x + c.w / 2, y = c.y + c.h / 2; if ((x < 0 || y < 0 || x >= W || y >= H) && Traffic.over?.(this.w, c)) return; }
    const bars = ((this.w.def as any).barricades || []) as { x0: number; y0: number; x1: number; y1: number; side: string }[], mx = c.x + c.w / 2, my = c.y + c.h / 2;
    const on = (s: string) => bars.some(b => b.side === s && (s === 'T' || s === 'B' ? mx >= b.x0 * T && mx <= (b.x1 + 1) * T : my >= b.y0 * T && my <= (b.y1 + 1) * T));
    // where the city ends the road goes on into the haze; at a border nobody is awake behind, a car's length is enough
    const past = (this.w.def as any).past, tx = Math.floor(mx / T), ty = Math.floor(my / T), far = (X: number, Y: number) => Traffic.alone?.() ? 6 * T : past && past(X, Y) === '' ? OUT : 48, V = this.axis(c) === 'v', e0 = V ? far(tx, -1) : far(-1, ty), e1 = V ? far(tx, this.w.h) : far(this.w.w, ty);
    let x = c.x, y = c.y, go = false;
    if (c.dir === 'down' && (c.y > H + e1 || (on('B') && c.y + c.h > H - T - 2))) { y = on('T') ? T + 2 : -e0 - 16; go = true; }
    if (c.dir === 'up' && (c.y < -e0 - 16 || (on('T') && c.y < T + 2))) { y = on('B') ? H - T - c.h - 2 : H + e1; go = true; }
    if (c.dir === 'right' && (c.x > W + e1 || (on('R') && c.x + c.w > W - T - 2))) { x = on('L') ? T + 2 : -e0 - 16; go = true; }
    if (c.dir === 'left' && (c.x < -e0 - 16 || (on('L') && c.x < T + 2))) { x = on('R') ? W - T - c.w - 2 : W + e1; go = true; }
    if (!go) return;
    // out of the city, or at the end of what's awake. If there are more drivers here than there should be, that was the last we saw of him. And nobody turns up out of nothing where you could be looking
    if (!c.police && this.base.length && cars.filter(o => !o.police).length > this.base.length + 1) { const i = (this.w.cars as TCar[]).indexOf(c); if (i >= 0) this.w.cars.splice(i, 1); for (const j of this.junctions) j.in.delete(c); return; }
    if (Traffic.live?.(this.w, x + c.w / 2, y + c.h / 2)) { for (const j of this.junctions) j.in.delete(c); c.off = c.want = 0; c.plan = null; if (this.axis(c) === 'h') { c.y = c.lane!; c.x = Math.max(0, Math.min(W - c.w, c.x)); } else { c.x = c.lane!; c.y = Math.max(0, Math.min(H - c.h, c.y)); } if (!this.settle(c, cars, this.eye, 15 * T)) c.gone = true; return; }
    { const f = c.dir === 'right' || c.dir === 'down', Q = this.span(c.dir, c.lane!, f ? 0 : 1e9); if (f ? !(Q.openLo && Q.lo === 0) : !Q.openHi) {   // this street doesn't start at an edge: drive in from another one
      const L = this.lanes.filter(l => { const g = l.dir === 'right' || l.dir === 'down', q = this.span(l.dir, l.lane, g ? 0 : 1e9); return g ? q.openLo : q.openHi; }), l = L[Math.floor(Math.random() * L.length)]; if (!l) return;
      const h = l.dir === 'left' || l.dir === 'right', nw = h ? 2 * T : T, nh = h ? T : 2 * T, o = Math.floor((l.lane + 8) / T), q = { x: l.dir === 'right' ? -far(-1, o) - 16 : l.dir === 'left' ? W + far(this.w.w, o) : l.lane, y: l.dir === 'down' ? -far(o, -1) - 16 : l.dir === 'up' ? H + far(o, this.w.h) : l.lane, w: nw, h: nh };
      const side = ({ right: 'L', left: 'R', down: 'T', up: 'B' } as any)[l.dir]; if (bars.some(b => b.side === side && (h ? l.lane + 8 >= b.y0 * T && l.lane + 8 <= (b.y1 + 1) * T : l.lane + 8 >= b.x0 * T && l.lane + 8 <= (b.x1 + 1) * T))) return;
      if (cars.some(o => o !== c && hit(q, o, 14)) || Traffic.live?.(this.w, q.x + nw / 2, q.y + nh / 2)) { c.v = 0; return; }
      c.dir = l.dir; c.lane = l.lane; c.w = nw; c.h = nh; c.x = q.x; c.y = q.y; c.off = c.want = 0; c.ang = HEAD[c.dir]; c.plan = null; for (const j of this.junctions) j.in.delete(c); return; } }
    const to = { x: this.axis(c) === 'h' ? x : c.lane!, y: this.axis(c) === 'h' ? c.lane! : y, w: c.w, h: c.h };
    if (cars.some(o => o !== c && hit(to, o, 14)) || this.w.vehicles.some(v => hit(to, box(v), 4)) || this.w.ents.some(e => !e.hidden && hit(to, { x: e.px, y: e.py, w: 16, h: 16 }))) { c.v = 0; return; }   // no room yet: wait
    c.x = to.x; c.y = to.y; c.off = c.want = 0; for (const j of this.junctions) j.in.delete(c);
  }
  /** another PC ran these streets until now, and `seen` is where its cars were last: go on from there */
  takeOver(seen: TCar[]) {
    const clock = this.clock, zone = this.zone; this.w.makeCars(); this.build(); this.clock = clock; this.zone = zone; const by = new Map(seen.map(c => [c.id, c])), done: TCar[] = [];
    const cs = this.w.cars as TCar[]; for (const c of cs) {
      const o = by.get(c.id); if (!o) { if (!c.police) c.gone = true; continue; } const h = o.w > o.h, at = h ? o.y : o.x, l = this.lanes.filter(q => q.dir === o.dir).sort((a, b) => Math.abs(a.lane - at) - Math.abs(b.lane - at))[0];
      if (!l || Math.abs(l.lane - at) > 10 || Math.abs(Math.sin(((o.ang ?? HEAD[o.dir]) - HEAD[o.dir]))) > 0.4) continue;   // in the middle of a corner: he turns up somewhere else on his street
      c.dir = o.dir; c.lane = l.lane; c.w = h ? 2 * T : T; c.h = h ? T : 2 * T; c.x = h ? o.x : l.lane; c.y = h ? l.lane : o.y; c.ang = HEAD[c.dir]; c.v = o.v || 0; c.ready = true; done.push(c); for (const j of this.junctions) if (hit(c, j.rect)) { j.in.add(c); j.axis = this.axis(c); }
    }
    for (const c of cs) if (!c.gone && !c.police && !done.includes(c)) { if (this.settle(c, done)) done.push(c); else c.gone = true; }
  }
  reset() { if (!this.scramble) return; this.started = false; for (const c of this.w.cars as TCar[]) { if (c.hdir) { c.dir = c.hdir; const h = c.dir === 'left' || c.dir === 'right'; c.w = h ? 2 * T : T; c.h = h ? T : 2 * T; c.lane = c.hlane ?? c.lane; } c.turn = c.plan = null; c.stun = 0; c.shakeT = 0; if (c.hx !== undefined) { c.x = c.hx; c.y = c.hy!; } if (c.lane !== undefined) { if (this.axis(c) === 'h') c.y = c.lane; else c.x = c.lane; } c.gone = false; c.stopT = 0; c.honkT = 0; } this.junctions = []; }
}
export type { Dir };
