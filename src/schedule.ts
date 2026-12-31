// Everybody has a day. People have places to be at certain hours: they walk there, sit on benches, smoke, chat, train,
// go to work and go home to sleep. If a mission needs somebody, they stay where the mission expects them.
// 1 real second = 1 game minute, so an hour is one real minute.
import { T, Dir, DX, DY } from './core';
import { HOOKS, SCRIPTS } from './story';
import { questTarget } from './story2';
import { makeEnt, Ent, World } from './world';
import { LOOKS } from './data';
import type { NpcDef } from './maps';
import { offRoad } from './widen';
import type { Game } from './game';
import { PEDS, pedHours, pedLook } from './law';

export interface Spot { m: string; x: number; y: number; d?: Dir; bench?: number; w?: number; act?: 'smoke' | 'chat' | 'box' | 'sweep' | 'yoga'; why: string }
/** [hour it starts, where]; 'B' = their usual place, null = at home */
export type Plan = [number, Spot | 'B' | null][];
export interface Who { id: string; plan: Plan; def?: NpcDef; base?: Spot; why?: string; speed?: number; act?: Spot['act']; cover?: string; off?: string[]; first?: Spot; /** lives on a map file: the exact tile matters (behind a counter...) */ fixed?: boolean }
export const WHO: Who[] = [];
const byId = new Map<string, Who>();
/** who this is, wherever he happens to be */
export const whoIs = (g: Game, id: string): NpcDef | undefined => { init(g); return byId.get(id)?.def; };
export const spot = (m: string, x: number, y: number, why: string, o: Partial<Spot> = {}): Spot => ({ m, x, y, why, ...o });
export const bench = (m: string, i: number, why: string, o: Partial<Spot> = {}): Spot => ({ m, x: 0, y: 0, bench: i, why, ...o });
export function add(w: Who) { WHO.push(w); byId.set(w.id, w); }

const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hashS = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h % 9973); };
let ready = false;
function init(g: Game) {
  if (ready) return; ready = true;
  for (const w of WHO) {
    for (const [m, d] of Object.entries(g.maps)) { const n = d.npcs.find(q => q.id === w.id); if (n) { w.fixed = true; w.def = n; w.base = { m, x: n.x, y: n.y, d: n.dir, w: n.wander || 0, why: w.why || 'at the usual place', act: w.act }; } }
    for (const [, s] of w.plan) if (s && s !== 'B' && s.bench !== undefined) { const b = g.maps[s.m].objs.filter(o => o.t === 'bench')[s.bench]; if (b) { s.x = b.x; s.y = b.y + 1; s.d = 'down'; } } else if (s && s !== 'B') [s.x, s.y] = offRoad(s.m, s.x, s.y);   // (the streets are wider than when this was written)
    if (w.def && !w.base) { const s = w.plan.map(q => q[1]).find(q => q && q !== 'B') as Spot; w.base = w.first || s; w.def.x = w.base.x; w.def.y = w.base.y; }
  }
}
/** people a mission is about to need: everyone whose usual place is near where a mission points */
let needT = -1, needSet = new Set<string>();
function needed(g: Game, id: string) {
  if (Math.abs(g.clock - needT) > 0.4) {
    needT = g.clock; needSet = new Set(); const ts: { map: string; x: number; y: number }[] = [];
    try { const q = questTarget(g); if (q) ts.push(q); for (const j of (HOOKS.activeJobs ? HOOKS.activeJobs(g) : [])) if (j.target) ts.push(j.target); } catch { /* nothing to point at */ }
    const obj = String(g.flag('obj') || '').toUpperCase();
    for (const w of WHO) { if (!w.base || !w.def) continue; if (ts.some(t => t.map === w.base!.m && Math.abs(t.x - w.base!.x) + Math.abs(t.y - w.base!.y) <= (g.maps[t.map].indoor ? 30 : 7))) needSet.add(w.id); else if (!w.cover && w.def.name && w.def.name.length > 3 && !g.flag('gameDone') && obj.includes(w.def.name.toUpperCase())) needSet.add(w.id); }
  }
  return needSet.has(id);
}
const shown = (g: Game, d: NpcDef) => !g.anyFlag(d.hideIf) && (!d.showIf || g.anyFlag(d.showIf));
/** where is this person supposed to be right now? (null = home) */
export function whereNow(g: Game, w: Who, at = g.save.time): Spot | null {
  if (w.cover) { const c = byId.get(w.cover); if (c && c.def && whereNow(g, c, at) === c.base && shown(g, c.def)) return null; }
  else if (needed(g, w.id)) return w.base!;
  const day = Math.floor(at / 1440), h = (((at / 60) + (rnd(hashS(w.id) + day) - 0.5) * 0.7) % 24 + 24) % 24;   // nobody is exactly on time
  let s = w.plan[w.plan.length - 1][1]; for (const [from, q] of w.plan) if (h >= from) s = q;
  return s === 'B' ? w.base! : s;
}
/** from one area to another takes a while: he has left the first one and isn't in the second one yet */
const TRIP = 12;
export interface Now { s: Spot | null; /** under way: where to, and where he comes from */ to?: Spot; from?: string }
/** where this person IS, as the world has it: the same answer for the street (who stands where, who comes in through which door) and for the menu */
export function nowOf(g: Game, w: Who, at = g.save.time): Now {
  const s = whereNow(g, w, at); if (!s) return { s: null }; if (s === w.base && (w.cover || needed(g, w.id))) return { s };
  for (const d of [TRIP * 0.5, TRIP]) { const q = whereNow(g, w, at - d); if (q && q.m !== s.m) return { s: null, to: s, from: q.m }; }
  return { s };
}
const nm = (g: Game, m: string) => nice(g.maps[m].name), cap1 = (s: string) => s[0].toUpperCase() + s.slice(1);
/** a line for the PEOPLE cards and the map: what's really going on. In the area you're in that's the person himself, wherever his plan says he should be */
export function nowLine(g: Game, id: string): string | null {
  init(g); const w = byId.get(id); if (!w || !w.def) return still(g, id); if (!shown(g, w.def)) return null;
  const n = nowOf(g, w), cur = g.save.map, e = g.world.ents.find(q => q.id === id && (q.def === w.def || !!q.def)) as X | undefined, back = () => {
    for (let k = 1; k < 48; k++) { const q = whereNow(g, w, g.save.time + k * 30); if (q) { const h = Math.floor((g.save.time + k * 30) / 60) % 24; return `. Out again around ${String(h).padStart(2, '0')}:00`; } } return ''; };
  if (e && !e.hidden && !e.away) {   // he's right here
    if (e.walk?.exit || (!n.s && e.walk)) return n.to ? `Leaving ${nm(g, cur)} for ${nm(g, n.to.m)}` : n.s && n.s.m !== cur ? `Leaving ${nm(g, cur)} for ${nm(g, n.s.m)}` : `On the way home, still in ${nm(g, cur)}`;
    const at = e.at || (g.coop?.pics && n.s?.m === cur ? n.s : null);   // (a guest only gets the pictures of the street: where they stand, not why)
    if (e.walk || !at) return `Walking through ${nm(g, cur)}`;
    return Math.abs(e.x - at.x) + Math.abs(e.y - at.y) <= 6 + (at.w || 0) && at.m === cur ? `${cap1(at.why)}, ${nm(g, cur)}` : `${g.coop?.pics ? 'Walking through' : 'Somewhere in'} ${nm(g, cur)}`;
  }
  if (n.to) return `On the way to ${nm(g, n.to.m)}`;
  if (n.s) return n.s.m === cur ? `On the way to ${nm(g, cur)}` : `${cap1(n.s.why)}, ${nm(g, n.s.m)}`;   // expected here, but not through the door yet
  return 'At home' + back();
}
/** people without a plan of their own: always at the same spot, as long as the story keeps them there */
function still(g: Game, id: string): string | null {
  const here = g.world.ents.find(q => q.id === id && !q.hidden && q.def); if (here) return `In ${nm(g, g.save.map)}`;
  for (const [m, d] of Object.entries(g.maps)) { if (m === g.save.map) continue; const n = d.npcs.find(q => q.id === id); if (n && shown(g, n)) return `In ${nm(g, m)}`; } return null;
}
const nice = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
/** for map pins: where to find somebody who has work for you */
export function findSpot(g: Game, id: string) { init(g); const w = byId.get(id); if (!w || !w.def) return undefined; const n = nowOf(g, w); return n.s || n.to || null; }

// ------------------------------------------------------------------ moving about
type X = Ent & { walk?: { path: Dir[]; i: number; tries: number; wait: number; then?: () => void; tx: number; ty: number; exit?: boolean; at?: number } | null; seat?: { b: any; k: number; up: boolean; then?: () => void; t: number; fx: number; fy: number; wait?: number } | null; away?: boolean; clone?: boolean; key?: string; wr?: number; act?: string; actT?: number; sitK?: number; sitPose?: number; sitUp?: boolean; smokeT?: number; smokeKind?: string; chatting?: boolean; pace?: number; at?: Spot | null; leaving?: boolean; goal?: any };
export function pathTo(w: World, sx: number, sy: number, tx: number, ty: number, self: Ent, ents = false): Dir[] | null {
  const W = w.w, H = w.h;
  for (const road of [false, true]) {
    const prev = new Int32Array(W * H).fill(-1), q = [sy * W + sx]; prev[q[0]] = q[0];
    for (let i = 0; i < q.length; i++) {
      const k = q[i], x = k % W, y = (k / W) | 0; if (x === tx && y === ty) break;
      for (const d of ['right', 'left', 'down', 'up'] as Dir[]) {
        const nx = x + DX[d], ny = y + DY[d], nk = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || prev[nk] >= 0) continue;
        const goal = nx === tx && ny === ty; if (w.solid[nk] && !goal) continue; const t = w.tile(nx, ny); if (t === 'X' || t === 'W') continue;
        if (!goal && (w.warpTiles.has(nx + ',' + ny) || (!road && t === 'r' && !w.crossTiles.has(nx + ',' + ny)))) continue;
        if (w.edgeBlocked(x, y, d) || (ents && !goal && w.blocked(nx, ny, self))) continue;
        prev[nk] = k; q.push(nk);
      }
    }
    let k = ty * W + tx; if (prev[k] < 0) continue;
    const path: Dir[] = []; while (prev[k] !== k) { const p = prev[k], dx = k % W - p % W, dy = ((k / W) | 0) - ((p / W) | 0); path.push(dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up'); k = p; }
    return path.reverse();
  }
  return null;
}
/** would standing here block the only way through? (the passages to the doors are one tile wide) */
const wallAt = (w: World, x: number, y: number) => x < 0 || y < 0 || x >= w.w || y >= w.h || !!w.solid[y * w.w + x];
const narrow = (w: World, x: number, y: number) => (wallAt(w, x, y - 1) && wallAt(w, x, y + 1)) || (wallAt(w, x - 1, y) && wallAt(w, x + 1, y));
/** the nearest free bit of floor to a spot: never in a doorway, never in the road */
function free(w: World, x: number, y: number, self: Ent, exact = false) {
  const ok = (a: number, b: number) => !w.blocked(a, b, self) && !narrow(w, a, b) && !w.warpTiles.has(a + ',' + b) && (w.def.indoor || (w.tile(a, b) !== 'r' && !w.def.warps.some(q => Math.abs(q.x - a) + Math.abs(q.y - b) < 2)));
  if (exact && !w.ents.some(e => e !== self && !e.hidden && e.x === x && e.y === y)) return { x, y };
  if (benchOf(w, x, y) && !w.blocked(x, y, self)) return { x, y };
  for (let r = 0; r < 7; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && ok(x + i, y + j)) return { x: x + i, y: y + j };
  return { x, y };
}
const set = (e: Ent, x: number, y: number) => { e.x = x; e.y = y; e.px = x * T; e.py = y * T; e.fx = x; e.fy = y; e.moving = false; };
function go(w: World, e: X, tx: number, ty: number, then?: () => void, exit = false) {
  if (e.seat && !e.seat.up) { e.seat.up = true; e.seat.then = () => go(w, e, tx, ty, then, exit); return; }
  const path = pathTo(w, e.x, e.y, tx, ty, e); e.roam = undefined; e.chatting = false;
  if (!path) { if (exit) { e.hidden = true; e.away = true; } else set(e, tx, ty); then?.(); return; }
  e.walk = { path, i: 0, tries: 0, wait: 0, then, tx, ty, exit };
}
function exitOf(w: World, e: Ent, to?: string) {
  let ws = w.def.warps.filter(q => !w.solid[q.y * w.w + q.x]); if (!ws.length) return null; const pref = to ? ws.filter(q => q.to === to) : []; if (pref.length) ws = pref;
  return ws.reduce((a, b) => Math.abs(a.x - e.x) + Math.abs(a.y - e.y) <= Math.abs(b.x - e.x) + Math.abs(b.y - e.y) ? a : b);
}
function benchOf(w: World, x: number, y: number) { return w.def.objs.find(o => o.t === 'bench' && y === o.y + 1 && (x === o.x || x === o.x + 1)); }
const seatXY = (b: any) => ({ x: b.x * T + 8 + 7, y: b.y * T - 1.5 });
/** is somebody sitting on this bench? (they always take the right half) */
export const sitter = (w: World, b: any) => (w.ents as X[]).find(e => !e.hidden && e.seat && e.seat.b === b);
/** the seated body is on the bench, so that's the tile it takes: the pavement in front stays free to walk on */
const onBench = (e: X) => { const st = e.seat!; e.x = e.fx = st.b.x + 1; e.y = e.fy = st.b.y; };
function sit(w: World, e: X, b: any, now = false) {
  const me = (window as any).__seat, g = (window as any).game; if (sitter(w, b) || (me && me.st !== 'off' && me.bench === b && g?.follower)) return false;
  e.dir = 'down'; e.seat = { b, k: now ? 1 : 0, up: false, t: 0, fx: e.x, fy: e.y }; e.sitPose = [0, 3, 2][Math.floor(Math.random() * 3)]; if (now) onBench(e); return true;
}
/** a free tile in front of (or beside) the bench to stand up onto */
function offBench(w: World, e: X, p: Ent) { const st = e.seat!, b = st.b; return [[st.fx, st.fy], [b.x + 1, b.y + 1], [b.x, b.y + 1], [b.x + 2, b.y + 1], [b.x - 1, b.y + 1], [b.x + 2, b.y], [b.x - 1, b.y]].find(([x, y]) => !w.blocked(x, y, e) && !(p.x === x && p.y === y)); }

/** he's where he should be: do what people do there */
function settle(w: World, e: X, s: Spot) {
  e.at = s; e.home = { x: e.x, y: e.y }; e.wr = s.w || 0; e.act = s.act; e.actT = 1 + Math.random() * 4; e.wanderT = 1 + Math.random() * 3;
  if (s.bench !== undefined) { const b = benchOf(w, e.x, e.y); if (b) sit(w, e, b, true); } else if (s.d) e.dir = s.d;
}
function arrive(w: World, e: X, s: Spot) { e.at = s; e.home = { x: e.x, y: e.y }; e.wr = s.w || 0; e.act = s.act; e.actT = 0.5; if (s.bench !== undefined) { const b = benchOf(w, e.x, e.y); if (b) sit(w, e, b); } else if (s.d) e.dir = s.d; }
const keyOf = (s: Spot | null) => s ? s.m + s.x + ',' + s.y + (s.bench ?? '') : 'home';

/** put everyone where they belong at this hour (entering a map, or after sleeping) */
export function placeAll(g: Game) {
  init(g); const w = g.world, m = g.save.map; needT = -1;
  w.ents = w.ents.filter(e => !(e as X).clone);
  for (const e of w.ents as X[]) { e.seat = null; e.walk = null; e.sitK = 0; e.away = false; e.chatting = false; e.act = undefined; e.smokeT = 0; e.wr = undefined; }
  for (const p of WHO) {
    if (!p.def) continue; const s = nowOf(g, p).s; let e = w.ents.find(q => q.def === p.def || (q.id === p.id && !(q as X).clone)) as X | undefined;
    if (!s || s.m !== m) { if (e) { e.away = true; e.hidden = true; e.key = keyOf(s); } continue; }
    if (!e) { e = makeEnt(p.id, s.x, s.y, s.d || 'down', typeof p.def.look === 'string' ? LOOKS[p.def.look] : p.def.look, p.def) as X; e.clone = true; w.ents.push(e); }
    e.pace = p.speed || 2.1; e.key = keyOf(s); e.hidden = !shown(g, p.def); if (e.hidden) { set(e, s.x, s.y); continue; }
    e.hidden = true; const q = free(w, s.x, s.y, e, (!!p.fixed && s === p.base) || !!p.cover); e.hidden = false; set(e, q.x, q.y); settle(w, e, s);
  }
}

function tick(g: Game, dt: number) {
  if (g.scene !== 'world' || g.cine) return; const w = g.world, p = g.player, C = (w as any).clocks || ((w as any).clocks = { t0: 0, check: 0, ped: 0 });   // (the areas next door live by the same rules: near.ts)
  let held = false; if (Math.abs(g.save.time - C.t0) > 45 && C.t0) { if ((w.ents as X[]).some(e => e.busy)) held = true; else placeAll(g); }   // you slept, or took the bus (while somebody is in the middle of something it waits)
  if (!held) C.t0 = g.save.time;
  // --- who has to be somewhere else?
  if ((C.check -= dt) <= 0 && !g.chase) {
    C.check = 0.5; init(g);
    for (const q of WHO) {
      if (!q.def || !shown(g, q.def)) continue; const N = nowOf(g, q), s = N.s, k = keyOf(s), here = !!s && s.m === g.save.map; let e = w.ents.find(z => z.id === q.id) as X | undefined;
      if (!e) { if (!here) continue; e = makeEnt(q.id, s!.x, s!.y, 'down', typeof q.def.look === 'string' ? LOOKS[q.def.look] : q.def.look, q.def) as X; e.clone = true; e.away = true; e.hidden = true; e.pace = q.speed || 2.1; e.key = 'home'; w.ents.push(e); }
      if (e.key === k || e.busy || (e.walk && !e.walk.exit && e.walk.tries < 3 && !here)) { if (!(e.key !== k && !e.busy)) continue; }
      if (e.busy) continue; const from = e.key; e.key = k; e.pace = q.speed || 2.1;
      if (here) {
        const inX = !e.away && !e.hidden;
        if (!inX) {   // comes in through a door or from the end of the street
          e.walk = null; e.seat = null; e.sitK = 0; const door = exitOf(w, { x: s!.x, y: s!.y } as Ent, whereNow(g, q, g.save.time - TRIP * 1.5)?.m);
          const at = door && [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([i, j]) => ({ x: door.x + i, y: door.y + j })).filter(z => !w.blocked(z.x, z.y, e) && !w.warpTiles.has(z.x + ',' + z.y)).map(z => ({ ...z, n: pathTo(w, z.x, z.y, s!.x, s!.y, e!)?.length ?? 999 })).sort((a, b) => a.n - b.n)[0];   // the side of the door he needs
          if (!at || (Math.abs(at.x - p.x) + Math.abs(at.y - p.y) < 2)) { if (at) { e.key = from; continue; } const z = free(w, s!.x, s!.y, e, (!!q.fixed && s === q.base) || !!q.cover); set(e, z.x, z.y); e.away = false; e.hidden = false; settle(w, e, s!); continue; }
          set(e, at.x, at.y); e.away = false; e.hidden = false;
        }
        const z = free(w, s!.x, s!.y, e, (!!q.fixed && s === q.base) || !!q.cover), sp = s!; go(w, e, z.x, z.y, () => arrive(w, e!, sp));
      } else if (!e.away) { const door = exitOf(w, e, s ? s.m : N.to?.m), me = e; if (door) go(w, e, door.x, door.y, () => { me.hidden = true; me.away = true; }, true); else { e.hidden = true; e.away = true; } }
    }
  }
  // --- passers-by come and go with the hour
  if (!w.def.indoor && !(w.def as any).wild && (C.ped -= dt) <= 0) { C.ped = 2.5; pedsFlow(g, w); }
  // --- walking, sitting, and what they do when they get there
  for (const e of w.ents as X[]) {
    if (e.smokeT && e.smokeT > 0) e.smokeT = Math.max(0, e.smokeT - dt);
    if (e.hidden) continue;
    const st = e.seat;
    if (st) {
      if (st.up && e.y === st.b.y) { if ((st.wait = (st.wait || 0) - dt) > 0) continue; const f = offBench(w, e, p); if (!f) { st.wait = 0.5; continue; } st.fx = f[0]; st.fy = f[1]; e.x = e.fx = f[0]; e.y = e.fy = f[1]; }
      const was = st.k; st.k = Math.max(0, Math.min(1, st.k + (st.up ? -dt / 0.7 : dt / 0.85))); st.t += dt; const k = st.k * st.k * (3 - 2 * st.k), q = seatXY(st.b), fx = st.fx * T, fy = st.fy * T;
      e.sitK = st.k; e.sitUp = st.up; e.px = fx + (q.x - fx) * k; e.py = fy + (q.y - fy) * k; if (!e.busy) e.dir = 'down'; if (!st.up && was < 1 && st.k >= 1) onBench(e);
      if (st.up && st.k <= 0) { e.seat = null; e.sitK = 0; e.px = fx; e.py = fy; st.then?.(); }
      else if (!st.up && e.goal && st.t > e.goal.t) { e.goal = null; st.up = true; }
      else if (Math.random() < dt / 11) { const me = (window as any).__seat; e.sitPose = [0, me && me.st !== 'off' && me.bench === st.b ? 2 : 3, 2][Math.floor(Math.random() * 3)]; }
    }
    const wk = e.walk;
    if (wk && !st && !e.busy && !e.moving) {
      if ((wk.wait -= dt) > 0) continue;
      if (wk.i >= wk.path.length) { e.walk = null; wk.then?.(); continue; }
      if (wk.at !== undefined && wk.at !== e.y * w.w + e.x) { const np = pathTo(w, e.x, e.y, wk.tx, wk.ty, e); if (np) { wk.path = np; wk.i = 0; } wk.at = e.y * w.w + e.x; if (!wk.path.length) continue; }   // somebody pushed past: find the way again
      const d = wk.path[wk.i], nx = e.x + DX[d], ny = e.y + DY[d], last = wk.i === wk.path.length - 1; e.dir = d;
      const me = (p.x === nx && p.y === ny) || (p.moving && p.fx === nx && p.fy === ny);
      if (!me && !w.edgeBlocked(e.x, e.y, d) && (!w.blocked(nx, ny, e) || (last && wk.exit && !w.entAt(nx, ny)) || (last && w.solid[ny * w.w + nx] && !w.entAt(nx, ny)))) { e.fx = e.x; e.fy = e.y; e.x = nx; e.y = ny; e.moving = true; e.t = 0; e.speed = e.pace || 2.1; e.steps++; wk.i++; wk.tries = 0; wk.at = ny * w.w + nx; }
      else {
        // face to face with somebody going the other way: squeeze past each other
        const o = w.entAt(nx, ny) as X | undefined, back = ({ up: 'down', down: 'up', left: 'right', right: 'left' } as Record<Dir, Dir>)[d], od = o?.walk ? o.walk.path[o.walk.i] : o?.roam ? o.roam.path[o.roam.i] : null;
        if (wk.tries > 0 && !me && o && !o.moving && !o.busy && !o.seat && od === back && !w.edgeBlocked(e.x, e.y, d)) {
          for (const [q, tx, ty, sp] of [[o, e.x, e.y, o.pace || 1.8], [e, nx, ny, e.pace || 2.1]] as [X, number, number, number][]) { q.fx = q.x; q.fy = q.y; q.x = tx; q.y = ty; q.moving = true; q.t = 0; q.speed = sp; q.steps++; if (q.walk) { q.walk.i++; q.walk.tries = 0; q.walk.at = ty * w.w + tx; } else if (q.roam) q.roam.i++; }
          continue;
        }
        wk.tries++; wk.wait = 0.35 + Math.random() * 0.25; const far = Math.abs(p.x - e.x) + Math.abs(p.y - e.y) > 14;
        // he's in front of a car that's waiting for him, and the car is in his way: step aside, then go on
        if (wk.tries >= 3 && wk.tries % 3 === 0 && w.tile(e.x, e.y) === 'r') { const c = (['up', 'down', 'left', 'right'] as Dir[]).filter(z => !w.edgeBlocked(e.x, e.y, z) && !w.blocked(e.x + DX[z], e.y + DY[z], e) && !(p.x === e.x + DX[z] && p.y === e.y + DY[z])).sort((a, b) => (w.tile(e.x + DX[a], e.y + DY[a]) === 'r' ? 1 : 0) - (w.tile(e.x + DX[b], e.y + DY[b]) === 'r' ? 1 : 0) || Math.random() - 0.5)[0]; if (c) { w.step(e, c, 3.2); wk.at = -1; continue; } }
        if (wk.tries === 4 || wk.tries === 10) { let tx = wk.tx, ty = wk.ty; if (!wk.exit && w.blocked(tx, ty, e)) { const z = free(w, tx, ty, e); tx = z.x; ty = z.y; } const np = pathTo(w, e.x, e.y, tx, ty, e, true); if (np) { wk.path = np; wk.i = 0; wk.tx = tx; wk.ty = ty; } }
        else if (wk.tries > 14 && far) { set(e, wk.tx, wk.ty); e.walk = null; wk.then?.(); } else if (wk.tries > 40) wk.tries = 3;
      }
      continue;
    }
    if (e.busy || e.moving || wk) continue;
    if (e.act === 'smoke') { e.actT = (e.actT || 0) - dt; if (e.actT <= 0) { e.actT = 6 + Math.random() * 9; e.smokeT = 2.6; e.smokeKind = 'zoap'; } }
    else if (e.act === 'chat') { e.actT = (e.actT || 0) - dt; if (e.actT <= 0) { e.chatting = !e.chatting; e.actT = e.chatting ? 1.5 + Math.random() * 3 : 1.5 + Math.random() * 4; } }
  }
}

// ------------------------------------------------------------------ passers-by
/** where this kind of person likes to go at the moment: a bench, the kiosk, the bus stop, a shop window, the playground */
function goalFor(w: World, e: X): boolean {
  const d = e.def as any; if (Math.random() < 0.35) return false; const likes = PEDS[d.ped ?? 5].likes || ['bench'];
  const k = likes[Math.floor(Math.random() * likes.length)], T0 = w.def;
  let c: { x: number; y: number; b?: any; d?: Dir }[] = [];
  if (k === 'bench') c = T0.objs.filter(o => o.t === 'bench' && !sitter(w, o) && (window as any).__seat?.bench !== o).flatMap(o => [{ x: o.x, y: o.y + 1, b: o }, { x: o.x + 1, y: o.y + 1, b: o }]);
  else if (k === 'shops') c = T0.warps.filter(q => /market|gyros|cafe|netcafe|shopC|restaurant|themap/.test(q.to)).flatMap(q => [{ x: q.x + 2, y: q.y + 1, d: 'up' as Dir }, { x: q.x - 2, y: q.y + 1, d: 'up' as Dir }]);
  else c = T0.objs.filter(o => (k === 'play' ? /slide|swings|seesaw|sandbox/ : k === 'bus' ? /busstop/ : k === 'kiosk' ? /kiosk/ : k === 'trees' ? /pine|cypress|orange|tree|statue/ : /vending/).test(o.t)).flatMap(o => [{ x: o.x, y: o.y + 2, d: 'up' as Dir }, { x: o.x + 2, y: o.y + 1, d: 'left' as Dir }, { x: o.x - 1, y: o.y + 1, d: 'right' as Dir }]);
  c = c.filter(q => w.tile(q.x, q.y) !== 'r' && w.roamOk(q.x, q.y) && !narrow(w, q.x, q.y) && !w.blocked(q.x, q.y, e) && Math.abs(q.x - e.x) + Math.abs(q.y - e.y) < 34); if (!c.length) return false;
  const q = c[Math.floor(Math.random() * c.length)]; e.pace = PEDS[d.ped ?? 5].pace || 1.7;
  go(w, e, q.x, q.y, () => { if (q.b) { if (sit(w, e, q.b)) e.goal = { t: 10 + Math.random() * 16 }; } else if (q.d) e.dir = q.d; e.wanderT = 3 + Math.random() * 6; });
  return true;
}
const crowd = (h: number) => h < 3 ? 0.55 : h < 6 ? 0.3 : h < 9 ? 0.8 : h < 22 ? 1 : 0.7;
function pedsFlow(g: Game, w: World) {
  const peds = w.ents.filter(e => e.def && (e.def as any).roam && !e.hidden) as X[], h = g.hour, max = (w as any).pedMax || 6, want = Math.round(max * crowd(h));
  const out = peds.find(e => !e.leaving && !e.busy && !pedHours((e.def as any).ped, h)) || (peds.length > want + 1 ? peds.find(e => !e.leaving && !e.busy) : undefined);
  if (out) { const door = exitOf(w, out); out.leaving = true; if (door) go(w, out, door.x, door.y, () => { const i = w.ents.indexOf(out); if (i >= 0) w.ents.splice(i, 1); }, true); }
  if (peds.length < want) {
    const ks = PEDS.map((_, i) => i).filter(i => pedHours(i, h)), k = ks[Math.floor(Math.random() * ks.length)], ws = w.def.warps, door = ws[Math.floor(Math.random() * ws.length)]; if (!door || k === undefined) return;
    const at = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([i, j]) => ({ x: door.x + i, y: door.y + j })).find(z => w.roamOk(z.x, z.y) && !w.blocked(z.x, z.y) && Math.abs(z.x - g.player.x) + Math.abs(z.y - g.player.y) > 3); if (!at) return;
    const id = 'ped' + Math.floor(Math.random() * 1e6), def: any = { id, x: at.x, y: at.y, dir: 'down', look: PEDS[k].look, script: 'walker', name: PEDS[k].name, wander: 0, roam: true, ped: k };
    w.ents.push(makeEnt(id, at.x, at.y, 'down', LOOKS[pedLook(k)], def));
  }
}

// ------------------------------------------------------------------ hooks
(HOOKS as any).lifeOver = tick;
(HOOKS as any).placeAll = (g: Game) => { placeAll(g); const w = g.world as any; w.clocks = { t0: g.save.time, check: 0, ped: 0 }; w.goal = (e: X) => goalFor(w, e); };
(HOOKS as any).away = (e: X) => !!e.away;
(HOOKS as any).standUp = (g: Game, e: X) => { if (!e.seat) return; const f = offBench(g.world, e, g.player) || [e.seat.fx, e.seat.fy]; e.seat = null; e.sitK = 0; e.goal = null; set(e, f[0], f[1]); };
(HOOKS as any).nowLine = nowLine; (HOOKS as any).findSpot = findSpot; (HOOKS as any).sitter = sitter;
/** away from their usual place, mission characters make small talk instead of talking business */
(HOOKS as any).offTalk = async (g: Game, e: X): Promise<boolean> => {
  const w = byId.get(e.id); if (!w || !w.off || !e.at || e.at === w.base || needed(g, w.id)) return false;
  if ((HOOKS.giverIds ? HOOKS.giverIds(g) : []).includes(e.id)) return false;
  await g.say(w.off[Math.floor(Math.random() * w.off.length)], w.def!.name); return true;
};
const tickPrev = HOOKS.tick;
HOOKS.tick = (g: Game, dt = 1 / 60) => { tick(g, dt); return tickPrev ? tickPrev(g, dt) : undefined; };
(window as any).__sched = { WHO, whereNow, nowOf, placeAll, nowLine, pathTo }; void SCRIPTS;
