// ONE CITY. Every area keeps its own map with its own coordinates (the story, the saves and the online game all count on that), but the areas around you are
// awake too: they're drawn next to yours (r3d/index.ts, `syncNear`), people walk there, cars drive there. Step over a border and the area on the other side
// simply becomes "the map": the numbers change by the distance between the two corners, nothing you can see does. No fade, no loading.
//
// Everything outdoors that hangs together is on one sheet (worldmap.ts). n.dx / n.dy: a tile (x, y) of the neighbour is tile (x + dx, y + dy) here.
import { T, LW, LH, DX, DY, Dir } from './core';
import type { Game } from './game';
import type { MapDef } from './maps';
import { World, Ent } from './world';
import { Traffic, TCar } from './traffic';
import { sheet } from './worldmap';
import { SCRIPTS, HOOKS } from './story';
import { box, newVehicle } from "./vehicles";
import { shifted } from './walk';

export interface Spot { id: string; x: number; y: number; w: number; h: number; name: string }
export interface Near { id: string; w: World; dx: number; dy: number; d: number; ghost?: any }
let memo: { k: any; l: Map<string, Spot>; W: number; H: number } | null = null;
/** where every area lies in the city, counted in tiles from its top left corner */
export function city(maps: Record<string, MapDef>) {
  const L = sheet(maps); if (memo && memo.k === L) return memo; const x0 = Math.min(...L.map(p => p.x)), y0 = Math.min(...L.map(p => p.y)), l = new Map<string, Spot>(); for (const p of L) l.set(p.id, { ...p, x: p.x - x0, y: p.y - y0 });
  return memo = { k: L, l, W: Math.max(...[...l.values()].map(p => p.x + p.w)), H: Math.max(...[...l.values()].map(p => p.y + p.h)) };
}
/** how far apart the corners of two areas are, or null if one of them isn't part of the city (a room, a dream, the sewers) */
export function between(maps: Record<string, MapDef>, from: string, to: string): { dx: number; dy: number } | null { const C = city(maps).l, a = C.get(from), b = C.get(to); return a && b ? { dx: b.x - a.x, dy: b.y - a.y } : null; }
/** a way out that needs no door: you just walk on */
export const seamless = (maps: Record<string, MapDef>, from: string, to: string) => !!between(maps, from, to);

/** once, when the maps are ready: the ways from one area straight into the next are open streets now, not doors; and every area knows what lies past its edge */
export function joinCity(maps: Record<string, MapDef>) {
  const C = city(maps).l; for (const [id, a] of C) { const m = maps[id];
    (m as any).cityAt = [a.x, a.y]; (m as any).past = (x: number, y: number) => { const X = a.x + x, Y = a.y + y; for (const q of C.values()) if (X >= q.x && Y >= q.y && X < q.x + q.w && Y < q.y + q.h) return maps[q.id].ground[Y - q.y][X - q.x]; return ''; };
    (m as any).road = (x: number, y: number): boolean | '' => { const X = a.x + x, Y = a.y + y; for (const q of C.values()) if (X >= q.x && Y >= q.y && X < q.x + q.w && Y < q.y + q.h) { const d = maps[q.id], u = X - q.x, v = Y - q.y; return d.ground[v][u] === 'r' && !d.blds.some(b => u >= b.x && u < b.x + b.w && v >= b.y && v < b.y + b.h); } return ''; };   // can a car be there? '' = out of the city
    for (const w of m.warps) { const b = C.get(w.to); if (!b) continue; const X = a.x + w.x + (w.dir === 'left' ? -1 : w.dir === 'right' ? 1 : 0), Y = a.y + w.y + (w.dir === 'up' ? -1 : w.dir === 'down' ? 1 : 0); if (X >= b.x && Y >= b.y && X < b.x + b.w && Y < b.y + b.h) w.seam = true; }
    // where a street goes over, that's the way; the step of pavement beside it isn't worth a sign
    const on = (w: any) => m.ground[w.y][w.x] === 'r' && maps[w.to].ground[w.ty]?.[w.tx] === 'r', way = (w: any) => w.to + w.dir, roads = new Set(m.warps.filter(w => w.seam && on(w)).map(way)); m.warps = m.warps.filter(w => !w.seam || on(w) || !roads.has(way(w))); }
  // a lane that scrapes along a house for a few tiles moves over a little, by no more than half a tile, to where it's free
  for (const [id] of C) { const m = maps[id] as any, road = m.road, done = new Map<string, number>();
    const best = (dir: string, at: number) => { const k = dir + at; let v = done.get(k); if (v !== undefined) return v; const h = dir === 'left' || dir === 'right', L = h ? m.w : m.h, M = (h ? m.h : m.w) - 1; let top = -1; v = at; for (const s of [0, 0.125, -0.125, 0.25, -0.25, 0.375, -0.375, 0.5, -0.5]) { const q = at + s; if (q < 0 || q > M) continue; const a = Math.floor(q + 0.125), b = Math.floor(q + 0.875); let n = 0; for (let i = -3; i < L + 3; i++) if ((h ? road(i, a) : road(a, i)) && (a === b || (h ? road(i, b) : road(b, i)))) n++; if (n > top) { top = n; v = q; } } done.set(k, v); return v; };
    for (const l of [...(m.lanes || []), ...(m.carLanes || [])]) l.at = best(l.dir, l.at); }
}
const SHOW = 24, SOON = 46;   // tiles: awake and drawn / being built
const S = { last: 0, t: 0, apart: false };

// ------------------------------------------------------------------ or not: every player chooses for himself (Settings > City map)
// Apart: only the area you're in is awake and drawn, and every border is a door again, with the short black in between, like before 9.0. Same streets, same coordinates, same saves. Online it
// needs nothing of its own: whoever runs a street is decided by who has it awake, and a player with separate areas simply never has more than one.
const KEY = 'daybreak-city';
/** what he chose: the whole city in one piece, or area by area */
export const whole = (): boolean => { try { return localStorage.getItem(KEY) !== 'parts'; } catch { return true; } };
export const choose = (one: boolean) => { try { localStorage.setItem(KEY, one ? 'whole' : 'parts'); } catch { /* private window */ } };
/** are the borders doors right now? */
export const apart = () => S.apart;
/** his choice takes effect as soon as it can: never in the middle of a fight, and never while he's standing outside the lines. Helping in a friend's fight, the street goes on as far as the fight does */
function settle(g: Game) {
  const want = !whole() && !g.coop?.fights.mirror; if (want === S.apart) return; const p = g.player, D = g.drive, x = (D ? D.x : p.px + 8) / T, y = (D ? D.y : p.py + 8) / T; if (g.brawl && g.brawl !== g.coop?.fights.mirror) return; if (want && !(x >= 0 && y >= 0 && x < g.world.w && y < g.world.h)) return;
  S.apart = want; if (want) { for (const n of near(g)) { (n.w as any).leftAt = g.clock; g.coop?.asleep(n); } near(g).length = 0; }
}
/** the way out at the edge of an area, when the borders are doors: straight across, if there's room to stand on the other side */
function gate(g: Game, x: number, y: number, d: Dir): any {
  const w = g.world; if (!S.apart || w.def.indoor || !(d === 'left' ? x === 0 : d === 'right' ? x === w.w - 1 : d === 'up' ? y === 0 : y === w.h - 1)) return null;
  const C = city(g.maps).l, me = C.get(g.save.map); if (!me) return null; const X = me.x + x + DX[d], Y = me.y + y + DY[d];
  for (const q of C.values()) { if (X < q.x || Y < q.y || X >= q.x + q.w || Y >= q.y + q.h) continue; const tx = X - q.x, ty = Y - q.y, o = g.worlds[q.id] || g.makeWorld(q.id); return o.solid[ty * o.w + tx] || 'XW'.includes(o.tile(tx, ty)) ? null : { x, y, dir: d, to: q.id, tx, ty, face: d }; }
  return null;
}
HOOKS.gate = gate;
export const near = (g: Game): Near[] => (g as any).near || ((g as any).near = []);
export const soon = (g: Game): Near[] => (g as any).soon || [];
/** do something in another area as if we were there: the people of a street are placed with the same code everywhere */
export function asIf<R>(g: Game, n: Near, f: () => R): R {
  const W = g.world, m = g.save.map, p = g.player; g.world = n.w; g.save.map = n.id; g.player = ghostOf(g, n, p); (g as any).elsewhere = m; g.coop?.shift(-n.dx * T, -n.dy * T);
  try { return f(); } finally { g.world = W; g.save.map = m; g.player = p; (g as any).elsewhere = ''; g.coop?.shift(n.dx * T, n.dy * T); }
}

/** the areas around the one you're in: built when you come near, put to sleep when you leave them behind */
export function around(g: Game, now = false) {
  settle(g); const C = city(g.maps), me = C.l.get(g.save.map), L = near(g), old = g.world as any;
  if (!me || S.apart || g.world.def.indoor) { L.length = 0; (g as any).soon = []; if (old) old.beyond = old.sides = null; return; }
  const b = g.brawl?.bodies.find((q: any) => q.ctl === 'p1'), px = (g.drive ? g.drive.x : b ? b.x : g.player.px + 8) / T, py = (g.drive ? g.drive.y : b ? b.y : g.player.py + 8) / T, fly = (g as any).flyH > 0 ? 6 : 0;
  const want: Near[] = [];
  for (const p of C.l.values()) {
    if (p.id === me.id) continue; const dx = p.x - me.x, dy = p.y - me.y, d = Math.max(dx - px, px - dx - p.w, dy - py, py - dy - p.h, 0); if (d > SOON + fly) continue;
    let w = g.worlds[p.id]; const born = !w; if (!w) { if (!now && d > SHOW + fly && g.clock - S.last < 0.4) continue; S.last = g.clock; w = g.makeWorld(p.id); }
    const was = L.find(q => q.w === w), n: Near = was || { id: p.id, w, dx, dy, d }; n.dx = dx; n.dy = dy; n.d = d; want.push(n); if (born) (w as any).raw = true; if ((w as any).raw && (!born || now || d <= SHOW + fly)) { (w as any).raw = false; asIf(g, n, () => g.settleWorld(true)); }   // (its people come a moment after its streets)
  }
  want.sort((p, q) => p.d - q.d); g.keepWorlds(want.map(n => n.id));
  const was = new Set(L.map(n => n.w)), awake = want.filter(n => n.d <= SHOW + fly + (was.has(n.w) ? 5 : 0)); for (const n of L) if (!awake.includes(n)) { (n.w as any).leftAt = g.clock; g.coop?.asleep(n); } L.length = 0;
  for (const n of awake) { L.push(n); (n.w as any).beyond = (n.w as any).sides = null; if (!was.has(n.w)) wake(g, n); }
  (g as any).soon = want.filter(n => !awake.includes(n));
  old.sides = L; old.beyond = (x: number, y: number) => { for (const n of L) { const X = x - n.dx, Y = y - n.dy; if (X >= 0 && Y >= 0 && X < n.w.w && Y < n.w.h) return { w: n.w, x: X, y: Y, n }; } return null; };
}
/** you're coming back to a street you left a while ago: it has lived on */
function wake(g: Game, n: Near) { const q = n.w as any, away = g.clock - (q.leftAt ?? g.clock); if (away > 90) asIf(g, n, () => g.settleWorld(true)); q.leftAt = undefined; }

/** you, as the people and the drivers over there see you */
function ghostOf(g: Game, n: Near, p: any = g.player): Ent {
  const q = n.ghost && Object.getPrototypeOf(n.ghost) === p ? n.ghost : (n.ghost = Object.create(p)), X = n.dx * T, Y = n.dy * T;
  q.px = p.px - X; q.py = p.py - Y; q.x = p.x - n.dx; q.y = p.y - n.dy; q.fx = p.fx - n.dx; q.fy = p.fy - n.dy; q.moving = false; q.jumpT = 0; q.t = 0; q.hidden = p.hidden || !!g.drive; return q;
}
/** once a frame: who's near, and what they're up to */
export function nearTick(g: Game, dt: number, still: boolean) {
  around(g); const L = near(g); if (!L.length || still || dt <= 0) return;
  // whoever stands or drives right at a border sees what comes from the other side
  const boxes = (w: World): any[] => [...w.vehicles.filter(v => v !== g.drive || w === g.world).map(v => box(v)), ...w.activeCars().map(c => ({ x: c.x, y: c.y, w: c.w, h: c.h, dir: c.dir, id: c.id, v: (c as any).v, car: 1 }))];
  const mine = boxes(g.world); (g.world as any).foreign = [];
  for (const n of L) { const X = n.dx * T, Y = n.dy * T, W = n.w.w * T, H = n.w.h * T; const F: any[] = []; for (const b of mine) { const x = b.x - X, y = b.y - Y; if (x > -90 && y > -90 && x < W + 90 && y < H + 90 && (x < 60 || y < 60 || x > W - 60 || y > H - 60)) F.push({ ...b, x, y }); } (n.w as any).foreign = F;
    const M = g.world.w * T, N = g.world.h * T; for (const b of boxes(n.w)) { const x = b.x + X, y = b.y + Y; if (x > -90 && y > -90 && x < M + 90 && y < N + 90) (g.world as any).foreign.push({ ...b, x, y }); } }
  for (const n of L) { n.w.traffic.seen = g.world.traffic.seen; { const f = (g.world as any).fighters; (n.w as any).fighters = f ? f.map((q: any) => ({ x: q.x - n.dx * T, y: q.y - n.dy * T })) : null; } n.w.mates = g.world.mates.length ? g.world.mates.filter(e => !e.hidden).map(e => { const q = Object.create(e) as any; q.px = e.px - n.dx * T; q.py = e.py - n.dy * T; q.x = e.x - n.dx; q.y = e.y - n.dy; q.moving = false; return q; }) : []; n.w.update(dt, ghostOf(g, n), false, pic(g, n.w) ? [] : undefined); }
  if ((S.t -= dt) <= 0) { S.t = 1; for (const n of L) if (!pic(g, n.w)) asIf(g, n, () => { g.refreshNpcs(); idleCops(g, n.id); }); if (!g.coop?.pics) idleCops(g, g.save.map); }
  for (const n of L) if (!pic(g, n.w)) asIf(g, n, () => HOOKS.lifeOver?.(g, dt));
}

/** online: this area is only pictures of what the host runs */
const pic = (g: Game, w: any) => !!g.coop?.guest && !!w.net?.pic;
/** the police are after somebody in another area: whoever is left here gives up when it's over, or when he's out of reach */
function idleCops(g: Game, id: string) {
  const w = g.world as any; if (((g.law as any).on || g.save.map) === id && (g.law as any).on !== undefined) return; if (!(g.law as any).on && !(g as any).elsewhere) return; const p = g.player, far = (x: number, y: number, r: number) => g.wanted < 1 || Math.hypot(x - p.px, y - p.py) > r * T;
  if (w.ents.some((e: any) => e.id.startsWith('cop') && !e.busy && far(e.px, e.py, 15))) w.ents = w.ents.filter((e: any) => !(e.id.startsWith('cop') && !e.busy && far(e.px, e.py, 15))); for (const v of w.vehicles) if (v.pursuit && far(v.x, v.y, 20)) { v.pursuit = false; v.speed = 0; }
}
/** a driver goes over the border: he's one of theirs now. The lane goes on over there, that's what openUp (widen.ts) is for */
Traffic.over = (w: World, c: TCar): boolean => {
  const g = (window as any).game as Game; if (!g || c.police) return false; const me = w === g.world, L = near(g), cx = c.x + c.w / 2, cy = c.y + c.h / 2;
  const list: { w: World; dx: number; dy: number }[] = me ? L : (() => { const n = L.find(q => q.w === w); if (!n) return []; return [{ w: g.world, dx: -n.dx, dy: -n.dy }, ...L.filter(q => q !== n).map(q => ({ w: q.w, dx: q.dx - n.dx, dy: q.dy - n.dy }))]; })();
  for (const n of list) {
    const X = cx - n.dx * T, Y = cy - n.dy * T; if (X < 0 || Y < 0 || X >= n.w.w * T || Y >= n.w.h * T) continue; if (pic(g, n.w)) return false; const id0 = c.id;
    const h = c.dir === 'left' || c.dir === 'right', tr = n.w.traffic; if (!tr.started) tr.build(); const lane = tr.lanes.filter(l => l.dir === c.dir).map(l => ({ l, d: Math.abs(l.lane + 8 - (h ? Y : X)) })).sort((a, b) => a.d - b.d)[0]; if (!lane || lane.d > 24) return false; { const q = tr.span(c.dir, lane.l.lane, h ? X : Y), at = h ? X : Y; if (at < q.lo || at > q.hi) return false; }   // never into a house
    const i = w.cars.indexOf(c); if (i < 0) return false; w.cars.splice(i, 1); for (const j of w.traffic.junctions) j.in.delete(c); c.x -= n.dx * T; c.y -= n.dy * T; c.off = Math.round((h ? c.y : c.x) - lane.l.lane); c.want = 0; c.lane = c.hlane = lane.l.lane; c.hdir = c.dir; if (Math.abs(c.off) < 2) { c.off = 0; if (h) c.y = c.lane; else c.x = c.lane; }
    c.plan = null; c.grant = null; c.blockT = 0; c.who = null; if (n.w.cars.some(o => o.id === c.id)) c.id = Math.max(200, ...n.w.cars.map(o => o.id)) + 1; n.w.cars.push(c); if (g.coop?.host) { const nm = (q: World) => q === g.world ? g.save.map : L.find(o => o.w === q)?.id || ''; g.coop.went('c', nm(w), nm(n.w), id0, c.id); } return true;
  }
  return false;
};
/** could anybody see this spot? You by what the camera shows, friends by how far off they are */
Traffic.inView = (w: World, x: number, y: number): boolean => {
  const g = (window as any).game as Game; if (!g || g.scene !== 'world') return false; const n = w === g.world ? null : near(g).find(q => q.w === w); if (w !== g.world && !n) return false; const X = x + (n ? n.dx * T : 0), Y = y + (n ? n.dy * T : 0);
  if (g.world.mates.some(m => !m.hidden && Math.hypot(m.px - X, m.py - Y) < 26 * T)) return true; if (!g.r3d) return false; const vx = LW, vy = LH, q = g.r3d.proj(X, Y, 8); return q.z < 1 && q.x > -vx * 0.06 && q.x < vx * 1.06 && q.y > -vy * 0.04 && q.y < vy * 1.1;
};
/** is somebody awake on the far side of this edge? Then nobody may pop up there out of nothing */
Traffic.live = (w: World, x: number, y: number): boolean => { const g = (window as any).game as Game; if (!g) return false; const L = near(g); if (!L.length) return false; const n = L.find(q => q.w === w), ox = n ? n.dx : 0, oy = n ? n.dy : 0, X = x / T + ox, Y = y / T + oy; if (n && X >= 0 && Y >= 0 && X < g.world.w && Y < g.world.h) return true; return L.some(q => q !== n && X >= q.dx && Y >= q.dy && X < q.dx + q.w.w && Y < q.dy + q.w.h); };

/** over the border. Everything that's with you comes along; everything else stays exactly where it is */
export function cross(g: Game, n: Near) {
  const p = g.player as any, old = g.world as any, from = g.save.map, dx = n.dx, dy = n.dy, X = dx * T, Y = dy * T, D = g.drive as any, w = n.w as any;
  const move = (e: any) => { if (!e) return; e.px -= X; e.py -= Y; e.x -= dx; e.y -= dy; e.fx -= dx; e.fy -= dy; if (e.ex !== undefined) e.ex -= X; if (e.ey !== undefined) e.ey -= Y; if (e.home && e !== p && e !== g.follower) { e.home.x -= dx; e.home.y -= dy; } };
  move(p); move(g.follower); if (D) { D.x -= X; D.y -= Y; old.vehicles = old.vehicles.filter((v: any) => v !== D); if (!w.vehicles.includes(D)) w.vehicles.push(D); D.home = undefined; }
  // the police don't stop at a line on the map (online they're the host's: he moves them)
  const real = !pic(g, old) && !pic(g, w), cx = D ? D.x : p.px, cy = D ? D.y : p.py;
  for (const e of [...old.ents]) if (real && e.id.startsWith('cop') && !e.hidden && Math.hypot(e.px - X - cx, e.py - Y - cy) < 15 * T) { move(e); if (e.x < 0 || e.y < 0 || e.x >= w.w || e.y >= w.h || w.solid[e.y * w.w + e.x]) { let best: number[] | null = null, bd = 1e9; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const a = e.x + i, b = e.y + j; if (a < 0 || b < 0 || a >= w.w || b >= w.h || w.solid[b * w.w + a] || 'XW'.includes(w.tile(a, b))) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = [a, b]; } } if (!best) { move({ ...e }); continue; } (e as any).slide = { x: e.px, y: e.py }; e.x = e.fx = best[0]; e.y = e.fy = best[1]; e.px = e.x * T; e.py = e.y * T; e.moving = false; } e.walk = undefined; old.ents.splice(old.ents.indexOf(e), 1); if (!w.ents.includes(e)) w.ents.push(e); g.coop?.went('e', from, n.id, e.id); }
  for (const v of [...old.vehicles]) if (real && v.pursuit && Math.hypot(v.x - X - cx, v.y - Y - cy) < 20 * T) { v.x -= X; v.y -= Y; old.vehicles.splice(old.vehicles.indexOf(v), 1); w.vehicles.push(v); g.coop?.went('v', from, n.id, v.id); }
  if (old.policeActive) { w.policeActive = true; }
  HOOKS.crossed?.(g, from, n.id, dx, dy); shifted(X, Y); g.law.crossed(from, n.id, dx, dy); g.coop?.crossing(from, n.id, dx, dy);
  g.world = n.w; g.save.map = n.id; g.save.x = p.x; g.save.y = p.y; old.leftAt = undefined; old.beyond = old.sides = null; w.leftAt = undefined; w.noGo = undefined;
  g.r3d?.cross(old, n.w, dx, dy); near(g).length = 0; around(g, false);
  g.coop?.crossed(from, n.id); g.refreshNpcs(); g.ui.location(g.world.def.name); if (SCRIPTS.onEnter && !g.busy && !g.watch && !g.chase) void g.runScript(() => g.entered(), 'free'); else if (SCRIPTS.onEnter) g.runLater(() => g.entered());
}
/** at the end of every step: has he left the map? */
export function seam(g: Game): boolean {
  if (g.scene !== 'world' || !near(g).length || g.brawl) return false; const p = g.player as any, D = g.drive, x = Math.floor((D ? D.x : p.px + 8) / T), y = Math.floor((D ? D.y : p.py + 8) / T); if (x >= 0 && y >= 0 && x < g.world.w && y < g.world.h) return false; if (g.cine || g.riding) return false;
  const q = (g.world as any).beyond?.(x, y); if (!q) return false; cross(g, q.n); return true;
}
HOOKS.seam = seam;
Traffic.alone = apart;
(window as any).__near = { apart, whole, choose, gate, newVehicle, city, near, soon, between, cross, seam, around };
