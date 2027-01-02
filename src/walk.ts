// Marmito on foot, free of the tile grid: he walks, runs, rolls and jumps in any of eight directions from exactly where
// he stands, slides along whatever he bumps into and steps round corners by himself. Streets, benches, car roofs and
// rooftops all use the same code. (Everybody else still walks from tile to tile; p.x / p.y is the tile he's nearest to.)
import { HOOKS } from './story';
import { pathTo } from './schedule';
import { shove } from './loose';
import { T, DX, DY, Dir, input, clamp } from './core';
import type { Game } from './game';
import type { World } from './world';
import { topOf } from './world';
import { BODY_R, circleRect } from './shapes';
import { touchesBody } from './vehicles';
import { sfx } from './sfx';
import { aboard, roll as rolls, launch } from './board';

const DIRS: Dir[] = ['up', 'down', 'left', 'right'];
export const dirAngle = (d: Dir) => Math.atan2(DY[d], DX[d]);
/** the way he's facing, in radians (0 = right, down the screen = positive) */
export const facing = (p: any): number => (p.faceA !== undefined && p.faceDir === p.dir ? p.faceA : dirAngle(p.dir));
/** turn: the angle for the body, and the nearest of the four directions for everything that thinks in tiles (it holds on to the last one on a diagonal) */
export function turn(p: any, a: number) {
  const c = Math.cos(a), s = Math.sin(a), h: Dir = c > 0 ? 'right' : 'left', v: Dir = s > 0 ? 'down' : 'up';
  p.dir = Math.abs(Math.abs(c) - Math.abs(s)) < 0.1 ? (p.dir === h || p.dir === v ? p.dir : v) : Math.abs(c) > Math.abs(s) ? h : v; p.faceA = a; p.faceDir = p.dir;
}
const at = (w: World, fx: number, fy: number) => { const x = Math.floor(fx / T), y = Math.floor(fy / T); return x < 0 || y < 0 || x >= w.w || y >= w.h ? -1 : y * w.w + x; };
/** the car (one that drives) under this spot; ahead = where it will be in that many seconds */
export function carAt(w: World, fx: number, fy: number, ahead = 0): any { for (const c of w.activeCars() as any[]) { const s = ahead && !c.turn && (c.v || 0) > 3 ? c.v * ahead : 0, x = c.x + DX[c.dir as Dir] * s, y = c.y + DY[c.dir as Dir] * s; if (fx > x + 1 && fx < x + c.w - 1 && fy > y + 1 && fy < y + c.h - 1) return c; } return null; }
let lead = 0;
/** the same spot, in the area it really lies in: past the edge of this one comes the next (near.ts) */
const over = (w: World, fx: number, fy: number): { w: World; fx: number; fy: number } | null => { const q = w.beyond?.(Math.floor(fx / T), Math.floor(fy / T)); return q ? { w: q.w, fx: fx - q.n.dx * T, fy: fy - q.n.dy * T } : null; };
/** the areas a body here touches, besides his own */
const sides = (g: Game, fx: number, fy: number, r: number) => { const w = g.world, m = r + 24; if (!w.beyond || (fx > m && fy > m && fx < w.w * T - m && fy < w.h * T - m)) return []; return ((g as any).near as any[] || []).filter(n => fx > n.dx * T - m && fy > n.dy * T - m && fx < (n.dx + n.w.w) * T + m && fy < (n.dy + n.w.h) * T + m); };
/** roofs count by their tile; a bench, a hedge or a car only where it really is */
const roofAt = (w: World, fx: number, fy: number): number => { const k = at(w, fx, fy); if (k < 0) { const q = over(w, fx, fy); return q ? roofAt(q.w, q.fx, q.fy) : 0; } return w.perch[k]; };
export function topAt(w: World, fx: number, fy: number): number {
  const k = at(w, fx, fy); if (k < 0) { const q = over(w, fx, fy); return q ? topAt(q.w, q.fx, q.fy) : 0; } const h = w.perch[k]; if (h > 2.5 || (h > 0 && w.full[k])) return h; if (w.def.ground[Math.floor(fy / T)][Math.floor(fx / T)] === 'X') return 0;   // water, or a hole: there is nothing to stand on, whatever floats there
  let top = 0; for (const s of w.shapeAt[k]) if (!(s.soft && w.knocked.has(s.tiles[0])) && fx > s.x0 - 1.5 && fx < s.x1 + 1.5 && fy > s.y0 - 1.5 && fy < s.y1 + 1.5) top = Math.max(top, topOf(s, fy)); if (top) return top;
  for (const v of w.vehicles) if (v.kind === 'car' && Math.abs(v.speed) < 1 && !(v as any).ai && touchesBody(v, fx, fy, 0.5)) return 1.33;
  if (carAt(w, fx, fy, lead)) return 1.33;   // and the ones that drive
  return 0;
}
export const FULL = 1, SHAPE = 2;
const DYN = 4, PEOPLE = 8;
/** in the air: is there something too high to pass over? (h = how high he gets). Things he can stand on don't count until he's right over them: he lands on those */
export function barred(w: World, fx: number, fy: number, h: number): boolean {
  for (let y = Math.floor((fy - 2.6) / T); y <= Math.floor((fy + 2.6) / T); y++) for (let x = Math.floor((fx - 2.6) / T); x <= Math.floor((fx + 2.6) / T); x++) {
    if (x < 0 || y < 0 || x >= w.w || y >= w.h) { if (!circleRect(fx, fy, 2.6, x * T, y * T, x * T + T, y * T + T)) continue; const q = w.beyond?.(x, y); if (!q || barred(q.w, fx - q.n.dx * T, fy - q.n.dy * T, h)) return true; continue; }
    const k = y * w.w + x; if (w.full[k] && circleRect(fx, fy, 2.6, x * T, y * T, x * T + T, y * T + T)) return true;
    for (const s of w.shapeAt[k]) { if (s.soft && w.knocked.has(s.tiles[0])) continue; const top = topOf(s, fy), fence = s.t === 'railing' || s.t === 'gate'; if (!fence && (top ? top : s.tall ? 9 : 1) < h) continue; if (circleRect(fx, fy, top && !fence ? 0.6 : 2.6, s.x0, s.y0, s.x1, s.y1)) return true; }
  }
  return false;
}
let ghost = 0;
/** what a body standing here would be inside of (bits). low = heights below this don't count (while jumping over them) */
export function inside(g: Game, fx: number, fy: number, r = BODY_R, over = 0): number { let b = part(g.world, fx, fy, r, over, true); for (const n of sides(g, fx, fy, r)) b |= part(n.w, fx - n.dx * T, fy - n.dy * T, r, over, false); return b; }
function part(w: World, fx: number, fy: number, r: number, over: number, home: boolean): number {
  let b = 0;
  for (let y = Math.floor((fy - r) / T); y <= Math.floor((fy + r) / T); y++) for (let x = Math.floor((fx - r) / T); x <= Math.floor((fx + r) / T); x++) {
    const out = x < 0 || y < 0 || x >= w.w || y >= w.h, k = y * w.w + x; if (out && (!home || w.beyond?.(x, y))) continue;
    if ((out || w.full[k] || w.def.ground[y][x] === 'X') && !(over && !out && w.full[k] && w.perch[k] > 0 && w.perch[k] < over) && circleRect(fx, fy, r, x * T, y * T, x * T + T, y * T + T)) b |= FULL;
    if (out) continue;
    for (const s of w.shapeAt[k]) { if (s.soft && w.knocked.has(s.tiles[0])) continue; if (over && (over > 4 || (!s.tall && s.t !== 'railing' && s.t !== 'gate'))) continue; if (circleRect(fx, fy, r, s.x0, s.y0, s.x1, s.y1)) b |= SHAPE; }
  }
  if (over) return b;
  for (const v of w.vehicles) if (v !== (w as any).ignoreVeh && touchesBody(v, fx, fy, r)) { b |= DYN; break; }
  if (!(b & DYN)) for (const c of w.activeCars()) if (circleRect(fx, fy, r, c.x, c.y, c.x + c.w, c.y + c.h)) { b |= DYN; break; }
  if (!(b & DYN)) for (const d of w.decor) if ((d.x - fx) ** 2 + (d.y - fy) ** 2 < (d.r + 1.6) ** 2) { b |= DYN; break; }
  if (ghost <= 0) for (const e of w.ents) if (!e.hidden && !(e as any).seat && !((e as any).downT > 0) && Math.abs(e.px + 8 - fx) < 7 && (e.px + 8 - fx) ** 2 + (e.py + 8.5 - fy) ** 2 < 39) { b |= PEOPLE; break; }
  return b;
}
export const roofFits = (w: World, fx: number, fy: number, z: number, m = 3) => [[-m, 0], [m, 0], [0, m], [0, -m], [-m * 0.7, -m * 0.7], [m * 0.7, -m * 0.7], [-m * 0.7, m * 0.7], [m * 0.7, m * 0.7]].every(([a, b]) => Math.abs(roofAt(w, fx + a, fy + b) - z) < 0.6) && !w.ents.some(e => !e.hidden && (e.z || 0) > 2.5 && (e.px + 8 - fx) ** 2 + (e.py + 8.5 - fy) ** 2 < 36);
/** the walls and props a body here overlaps, one by one (only asked when he is already stuck in something) */
function stuckIn(g: Game, fx: number, fy: number, r = BODY_R): Set<any> {
  const out = new Set<any>(); for (const [w, X, Y] of [[g.world, 0, 0], ...sides(g, fx, fy, r).map(n => [n.w, n.dx * T, n.dy * T])] as [World, number, number][]) stuckPart(w, fx - X, fy - Y, r, out, w === g.world); return out;
}
function stuckPart(w: World, fx: number, fy: number, r: number, out: Set<any>, home: boolean) {
  for (let y = Math.floor((fy - r) / T); y <= Math.floor((fy + r) / T); y++) for (let x = Math.floor((fx - r) / T); x <= Math.floor((fx + r) / T); x++) {
    const o = x < 0 || y < 0 || x >= w.w || y >= w.h, k = y * w.w + x; if (o && (!home || w.beyond?.(x, y))) continue;
    if ((o || w.full[k] || w.def.ground[y][x] === 'X') && circleRect(fx, fy, r, x * T, y * T, x * T + T, y * T + T)) out.add(o ? 'out' : home ? k : w.def.id + k);
    if (o) continue; for (const s of w.shapeAt[k]) if (!(s.soft && w.knocked.has(s.tiles[0])) && circleRect(fx, fy, r, s.x0, s.y0, s.x1, s.y1)) out.add(s);
  }
}
/** may he be there, at the height he's at now? */
function fits(g: Game, px: number, py: number, cur: number, from?: Set<any>): boolean {
  const p = g.player, z = p.z || 0, fx = px + 8, fy = py + 8.5;
  if (z > 2.5) return roofFits(g.world, fx, fy, z);
  if (z > 0) {   // up on a bench, a table, a car: the next spot has to be about as high, never through a wall
    const t = topAt(g.world, fx, fy); if (Math.abs(t - z) >= 0.45 || inside(g, fx, fy, BODY_R, z + 0.5) & FULL) return false;
    if (t === 0) { const b = inside(g, fx, fy); if (b & (FULL | DYN)) return false; if (b & SHAPE) for (const q of stuckIn(g, fx, fy)) if (!from?.has(q)) return false; }   // stepping down off a low bench: onto free ground only
    return true;
  }
  const now = inside(g, fx, fy); if (now & ~cur & ~((g as any).digging ? DYN | PEOPLE : 0)) return false;
  // already stuck in a wall or a table: he may work his way out, but not walk on through the next one
  if (now & (FULL | SHAPE) && from) { for (const q of stuckIn(g, fx, fy)) if (!from.has(q)) return false; }
  return true;
}

let vx = 0, vy = 0, push = 0;
/** start a glide to an exact spot (px): jumps, rolls, hops. The world's own step code plays it. */
export function glide(g: Game, tx: number, ty: number, z: number, dur: number, h: number, done?: () => void) {
  const p = g.player as any; p.fx = p.px / T; p.fy = p.py / T; p.ex = tx; p.ey = ty; p.x = Math.round(tx / T); p.y = Math.round(ty / T); p.moving = true; p.t = 0; p.speed = 1 / dur; p.steps++;
  p.zFrom = p.z || 0; p.z = z; if (h > 0) { p.jumpT = p.jumpDur = dur; p.jumpH = h; } p.resolve = () => { p.zFrom = p.z; done && done(); };
}
/** pushed along by his own flight (a jump kick): as far as there's room. false = something's in the way */
export function drift(g: Game, dx: number, dy: number): boolean {
  const p = g.player as any, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 1.6)), zz = p.z || 0, cur = zz > 0 ? 0 : inside(g, p.px + 8, p.py + 8.5);
  for (let i = 0; i < n; i++) { if (!fits(g, p.px + dx / n, p.py + dy / n, cur) || g.world.warpTiles.has(Math.floor((p.px + 8 + dx / n) / T) + ',' + Math.floor((p.py + 8.5 + dy / n) / T))) return false; p.px += dx / n; p.py += dy / n; tileChange(g); } return true;
}
function tileChange(g: Game) { const p = g.player, x = Math.round(p.px / T), y = Math.round(p.py / T); if (x === p.x && y === p.y) return; p.x = p.fx = x; p.y = p.fy = y; p.steps++; g.onStep(); }

export function walk(g: Game, dt: number): void {
  const p = g.player as any, w = g.world, v = input.vec(), a = g as any, sk = aboard(p); ghost = Math.max(0, ghost - dt);
  const run = input.isHeld('b') || input.isHeld('run'), z = p.z || 0; let held = !!(v.x || v.y);
  if (held) {
    const dirs: Dir[] = []; if (v.y) dirs.push(v.y < 0 ? 'up' : 'down'); if (v.x) dirs.push(v.x < 0 ? 'left' : 'right');
    // doors, exits and ladders: you go through when you head for them, not when you brush past
    if (z === 0) for (const d of dirs) {
      const q = w.def.warps.find(q => !q.seam && q.x === p.x && q.y === p.y && q.dir === d) || HOOKS.gate?.(g, p.x, p.y, d), L = d === 'up' ? g.ladderAt(p.x, p.y) : null; if (!q && !L) continue;
      const rim = (d === 'left' && p.x === 0) || (d === 'right' && p.x === w.w - 1) || (d === 'up' && p.y === 0) || (d === 'down' && p.y === w.h - 1); if (dirs.length > 1 && !rim) continue;
      const along = (p.px - p.x * T) * DX[d] + (p.py - p.y * T) * DY[d], bits = inside(g, p.px + 8, p.py + 8.5); if (along < -1 && fits(g, p.px + DX[d] * 1.5, p.py + DY[d] * 1.5, bits)) continue;
      vx = vy = 0; turn(p, dirAngle(d)); if (q) { if (g.useWarp(q, d)) return; } else if (Math.abs(p.px - L!.x * T) < 7.5) { g.startClimb(L!, false); return; }
    }
    if (z > 2.5 && dirs.length === 1 && dirs[0] === 'down') { const L = g.ladderAt(p.x, p.y + 1); if (L && Math.abs(p.px - L.x * T) < 7.5 && !fits(g, p.px, p.py + 1.5, 0)) { vx = vy = 0; g.startClimb(L, true); return; } }
  }
  const roof = z > 2.5, mul = (a.buruxiT > 0 ? 0.6 : 1) * (p.punchT > 0 ? 0.35 : 1) * (g.speedT > 0 ? 1.3 : 1) * (g.zoapT > 0 ? 1.4 : 1) * (a.form ? a.form.speed * (a.digging ? 1.5 : 1) : 1) * (a.wade || 1) * (a.fxRun || 1) * (g.drugT.coke > 0 ? 1.6 : g.drugT.xtc > 0 ? 1.35 : g.drugT.crash > 0 ? 0.8 : 1); let sp = T * (z > 0 ? (run ? (roof ? 5.4 : 4.2) : 3.5) : (run ? 5.4 : 3.5)) * mul;
  let ang = Math.atan2(v.y, v.x); if (held && g.dizzyT > 0) ang += Math.sin(g.clock * 2.3) * 0.9 * Math.min(1, g.dizzyT / 6);
  // on the board: it rolls on by itself, and the way it rolls is the way he goes (board.ts)
  if (sk) { [vx, vy] = rolls(g, dt, vx, vy, held, ang, run, mul, facing(p)); sp = Math.hypot(vx, vy); held = sp > 9; if (held) ang = Math.atan2(vy, vx); }
  else { const k = 1 - Math.exp(-dt * (held ? 18 : 24)), wx = held ? Math.cos(ang) * sp : 0, wy = held ? Math.sin(ang) * sp : 0; vx += (wx - vx) * k; vy += (wy - vy) * k; }
  if (held) turn(p, ang); p.gait = held && !sk ? (run ? 'run' : 'walk') : ''; p.skV = sk ? sp : 0;
  let len = Math.hypot(vx, vy) * dt; if (!held && len < 0.12) { vx = vy = 0; push = 0; return; }
  const n = Math.max(1, Math.ceil(len / 1.6)); len /= n; const ux = vx / (Math.hypot(vx, vy) || 1), uy = vy / (Math.hypot(vx, vy) || 1); let stuck = 0;
  for (let i = 0; i < n; i++) {
    const zz = p.z || 0, cur = zz > 0 ? 0 : inside(g, p.px + 8, p.py + 8.5), from = zz > 0 || cur & (FULL | SHAPE) ? stuckIn(g, p.px + 8, p.py + 8.5) : undefined, ok = (x: number, y: number) => fits(g, x, y, cur, from), X = p.px + ux * len, Y = p.py + uy * len, mx = Math.abs(ux) > 0.25, my = Math.abs(uy) > 0.25;
    if (ok(X, Y)) { p.px = X; p.py = Y; }
    else if (mx && my && ok(p.px + Math.sign(ux) * len * 0.92, p.py)) p.px += Math.sign(ux) * len * 0.92;     // along the wall, nearly at full speed
    else if (mx && my && ok(p.px, p.py + Math.sign(uy) * len * 0.92)) p.py += Math.sign(uy) * len * 0.92;
    else if (!(mx && my) && held) {
      // straight into the corner of something: slip round it
      let best = 0; for (let q = 1; q <= 7 && !best; q++) for (const s of [1, -1]) { const ax = mx ? Math.sign(ux) * 2 : s * q, ay = mx ? s * q : Math.sign(uy) * 2; if (ok(p.px + ax, p.py + ay) && ok(p.px + (mx ? 0 : s * 0.8), p.py + (mx ? s * 0.8 : 0))) { best = s; break; } }
      if (best) { if (mx) p.py += best * Math.min(len * 0.8, 1); else p.px += best * Math.min(len * 0.8, 1); } else stuck++;
    } else stuck++;
    if (stuck) break; if (z > 0 && z <= 2.5) p.z = p.zFrom = topAt(w, p.px + 8, p.py + 8.5); tileChange(g); if (g.busy || g.scene !== 'world' || p.moving || g.player !== p) return;
  }
  if (sk && stuck && held) bumped(g, ang, sp);
  if (z === 0) shove(w, p.px + 8, p.py + 8.5, 5.2, Math.hypot(vx, vy));   // chairs in the way get pushed
  if (z > 0 && !roof) p.z = p.zFrom = topAt(w, p.px + 8, p.py + 8.5);   // walked off something low: back on the ground
  else if (roof) p.z = p.zFrom = roofAt(w, p.px + 8, p.py + 8.5) || z;   // from one roof to the next, a step up or down
  if (!stuck || !held) { push = 0; return; }
  const kx = vx, ky = vy; vx *= 0.2; vy *= 0.2; push += dt;
  // off the edge of a bench, a bush or a car: down to the ground, or over to whatever stands next to it. He keeps his speed
  if (z > 0 && !roof) { let q = off(g, ang, 3, 22, run ? 7 : 2);
    // something in the way down there: the nearest free spot more or less that way, a little further if need be. Nobody stays stuck on a bush
    if (!q && push > 0.12) for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, ...(push > 0.6 ? [1.9, -1.9, 2.5, -2.5, 3.14] : [])]) { const k = off(g, ang + o, 3, 46, 2); if (k && (!q || k.d < q.d - 6)) { q = k; ang += o; if (k.d < 26) break; } }
    const c = Math.cos(ang), s = Math.sin(ang); if (q) { vx = kx; vy = ky; glide(g, p.px + c * q.d, p.py + s * q.d, q.z, Math.max(0.16, Math.min(0.3, q.d / Math.max(40, sp))), 0.16 + 0.1 * Math.abs(q.z - z), () => { sfx.play('land', 0.6); g.onStep(); }); } return; }
  if (roof) { if (push > 0.25 && !g.flag('roofEdgeHint')) { g.set('roofEdgeHint'); g.ui.toast('THE EDGE: JUMP ({jump}). THE RING SHOWS WHERE YOU\'LL LAND'); } return; }
  // somebody in the way: they step aside; if they can't, you squeeze past each other
  if (push > 0.1 && inside(g, p.px + 8 + Math.cos(ang) * 3, p.py + 8.5 + Math.sin(ang) * 3) & PEOPLE) {
    const e = w.ents.find(e => !e.hidden && (e.px - p.px - Math.cos(ang) * 6) ** 2 + (e.py - p.py - Math.sin(ang) * 6) ** 2 < 90) as any;
    if (e && ((e.def as any)?.roam || e.walk) && !e.busy && !e.moving && !e.seat) { const sd: Dir[] = p.dir === 'up' || p.dir === 'down' ? ['left', 'right'] : ['up', 'down']; if (Math.random() < 0.5) sd.reverse(); if (![...sd, p.dir].some(d => w.roamOk(e.x + DX[d as Dir], e.y + DY[d as Dir]) && w.step(e, d as Dir, 4)) && push > 0.3) ghost = 0.7; else { e.roam = undefined; e.wanderT = 1.5; } }
    else if (e && e.moving && push > 0.25) ghost = 0.6;
  }
}
/** on the board, into something: people let him through, a wall doesn't */
function bumped(g: Game, a: number, s: number) {
  const p = g.player as any; if (inside(g, p.px + 8 + Math.cos(a) * 3, p.py + 8.5 + Math.sin(a) * 3) & PEOPLE) { ghost = 0.45; return; }
  if (s > 60 && !(p.z > 0)) { sfx.play(s > 100 ? 'thud' : 'bump'); if (s > 100) { g.shakeT = Math.max(g.shakeT, 0.1); vx *= -1.1; vy *= -1.1; } }
}
/** how fast he's going (the board keeps it over a jump, a border and a landing), and a way to take it from him */
export const going = () => Math.hypot(vx, vy);
export function halt() { vx = vy = 0; }
/** from up here, this way: the first place to stand past the edge, and up to `more` px further if there's room */
function off(g: Game, a: number, from: number, to: number, more: number): { d: number; z: number } | null {
  const p = g.player as any, w = g.world, z = p.z || 0, c = Math.cos(a), s = Math.sin(a); let r: { d: number; z: number } | null = null;
  for (let d = from; d <= to + (r ? more : 0); d++) {
    const x = p.px + 8 + c * d, y = p.py + 8.5 + s * d; if (r && d > r.d + 1) break; if (inside(g, x, y, BODY_R, z + 0.6) & FULL) break;
    if (w.warpTiles.has(Math.floor(x / T) + ',' + Math.floor(y / T))) continue;
    const t = topAt(w, x, y); if (t > 0) { if (!r && Math.abs(t - z) >= 0.45 && t - z < 0.6 && t < 2.5 && topAt(w, x + c * 3, y + s * 3) === t) return { d: d + 2, z: t }; continue; }
    if (!inside(g, x, y)) { const first: number = r ? (r as any).f : d; if (d - first <= more) r = { d, z: 0, f: first } as any; else break; }
  }
  return r;
}
/** he's inside something he shouldn't be in (a car parked on him, a script put him there): the nearest free spot */
export function unstick(g: Game) {
  const p = g.player as any; if ((p.z || 0) > 0 || p.moving) return; const fx = p.px + 8, fy = p.py + 8.5; if (!(inside(g, fx, fy) & (FULL | SHAPE))) return;
  for (let r = 1; r < 40; r += 1.5) for (let i = 0; i < 16; i++) { const x = fx + Math.cos(i * Math.PI / 8) * r, y = fy + Math.sin(i * Math.PI / 8) * r; if (!inside(g, x, y)) { p.px = x - 8; p.py = y - 8.5; tileChange(g); return; } }
}

// ------------------------------------------------------------------ jumping
export interface Plan { d: number; a: number; z: number; dur: number; h: number; kind: 'hop' | 'jump' | 'roof' | 'drop'; dmg?: number; over?: boolean }
/** where a jump would take him right now. Decided once, at take-off, so it always ends somewhere he can stand */
/** is there enough of it to stand on, going this way? (a fence is only a plank thick: you go over it) */
function wide(w: World, x: number, y: number, c: number, s: number, t: number) { if (Math.abs(t - 1.33) < 0.01 && w.vehicles.some(v => v.kind === 'car' && touchesBody(v, x, y, 0.5))) return true; const k = at(w, x, y), sh = k < 0 ? null : w.shapeAt[k].find(q => q.tiles.includes(k)); if (sh && (sh.t === 'fence' || sh.t === 'railing')) return Math.abs(topAt(w, x + c * 15, y + s * 15) - t) < 0.3 && Math.abs(topAt(w, x + c * 24, y + s * 24) - t) < 0.3; return true; }
const a_ = (g: Game) => g as any;
export function plan(g: Game): Plan { lead = (g.player.z || 0) > 2.5 ? 0 : 0.42; try { return plan0(g); } finally { lead = 0; } }
function plan0(g: Game): Plan {
  const p = g.player as any, w = g.world, v = input.vec(), sk = aboard(p) ? Math.hypot(vx, vy) : 0, held = sk ? sk > 20 : !!(v.x || v.y), run = held && (sk ? sk > 60 : input.isHeld('b') || input.isHeld('run')), z = p.z || 0, a = sk > 20 ? Math.atan2(vy, vx) : held ? Math.atan2(v.y, v.x) : facing(p), c = Math.cos(a), s = Math.sin(a), fx = p.px + 8, fy = p.py + 8.5;
  const zp = g.zoapT > 0, ck = g.drugT.coke > 0, lg = !!(g as any).lowG?.(), warp = (x: number, y: number) => w.warpTiles.has(Math.floor(x / T) + ',' + Math.floor(y / T)), P = (d: number): [number, number] => [fx + c * d, fy + s * d];
  const form = (g as any).form?.id as string | undefined;
  const hop: Plan = { d: 0, a, z, dur: lg ? 1.5 : zp ? 0.85 : 0.42, h: lg ? 2.6 : zp ? 3.2 : 0.9, kind: 'hop' };
  if (z > 2.5) {
    const nom = held ? (run ? 44 : 30) + (zp ? 14 : 0) + (ck ? 30 : 0) + (form === 'frog' ? 34 : 0) : 0, max = ck || form === 'frog' ? 150 : zp || form === 'cat' || form === 'wolf' ? 88 : (run ? 66 : 54) + (a_(g).fxJump ? 14 : 0), up = form === 'cat' || form === 'frog' ? 7 : zp ? 4.6 : 2.4; let edge = 0, last = 0;
    const go = (d: number, h: number): Plan => ({ d, a, z: h, dur: Math.max(0.42, d / (ck ? 130 : run ? 90 : 74)) + Math.max(0, h - z) * 0.08, h: 0.7 + d * 0.009 + Math.max(0, h - z) * 0.6 + (zp ? 0.8 : 0), kind: 'roof' });
    for (let d = 1; d <= max; d++) {
      const [x, y] = P(d), q0 = at(w, x, y) < 0 ? over(w, x, y) : null, w1 = q0 ? q0.w : w, k = q0 ? at(q0.w, q0.fx, q0.fy) : at(w, x, y); if (k < 0) break; const h = w1.perch[k], same = Math.abs(h - z) < 0.6;
      if (!edge) { if (same) { if (roofFits(w, x, y, h)) last = d; if (nom ? d >= nom && last >= nom : d > 11) return nom ? go(nom, roofAt(w, ...P(nom))) : hop; continue; } if (w1.roofTall.has(k)) return last > 7 && nom ? go(last, z) : hop; edge = d; }
      if (h > 2.5 && h - z > up) break;                                            // a wall too high to get over
      if (h > 2.5 && roofFits(w, x, y, h)) { const f = [6, 4, 2, 0].find(q => { const [X, Y] = P(d + q); return roofFits(w, X, Y, h); })!; return go(d + f, h); }
    }
    if (!edge) return last > 7 && nom ? go(Math.min(last, nom), z) : hop;
    // no roof in reach. Right at the edge: down to the street. Further back: up to the edge and no further
    if (edge > (held ? 20 : 11)) return nom && last > 9 ? go(Math.min(last, nom), z) : hop;
    for (let d = edge; d < edge + 46; d++) { const [x, y] = P(d); if (roofAt(w, x, y) > 0) { if (roofAt(w, x, y) > 2.5) break; continue; } if (inside(g, x, y) || warp(x, y)) continue; const hp = g.save.party[0].hp, soft = a_(g).fxJump ? 0.5 : 1, frac = z <= 3 || zp || form === 'cat' || form === 'frog' || form === 'golem' ? 0 : z <= 5 ? 0.25 : 0.5; return { d, a, z: 0, dur: 0.3 + Math.sqrt(z) * 0.2, h: 0.5, kind: 'drop', dmg: Math.min(hp - 1, Math.round(hp * frac * soft)) }; }
    return hop;
  }
  // a frog doesn't care what's in between: over hedges, cars and walls, down on the far side or up on a low roof
  if (form === 'frog' && held && !z) {
    const far = run ? 118 : 78; let q: Plan | null = null; for (let d = 8; d <= far; d++) { const [x, y] = P(d), k = at(w, x, y); if (k < 0) break; const h = w.perch[k]; if (w.def.ground[Math.floor(y / T)][Math.floor(x / T)] === 'X') continue; if (h > 6) break; if (h > 2.5) { if (roofFits(w, x, y, h)) q = { d, a, z: h, dur: 0.55 + d * 0.004, h: 2.2 + h * 0.5, kind: 'jump' }; continue; } if (!inside(g, x, y) && !warp(x, y)) q = { d, a, z: 0, dur: 0.45 + d * 0.0045, h: 1.6 + d * 0.022, kind: 'jump' }; }
    if (q) return q;
  }
  const reach = lg ? 3.2 : zp ? 3 : run ? 2.5 : 1.95, nom = !held ? 0 : sk ? Math.max(24, Math.min(66, sk * 0.46)) : lg ? 66 : ck || form === 'wolf' ? 56 : (run ? 40 : 27) * (zp ? 1.5 : 1) + (a_(g).fxJump ? (run ? 14 : 9) : 0), lim = Math.max(nom + (lg ? 44 : 26), held ? 0 : 20); let last = 0, vault = false;
  for (let d = 1; d <= lim; d++) {
    const [x, y] = P(d), t = topAt(w, x, y);
    // running: thin things (a hedge) are cleared; benches, cars, tables, dumpsters... he lands on, once he's off the ground
    if (t > 0 && Math.abs(t - z) >= 0.3 && t - z < reach && !((lg || ck) && d < 40) && (!run || lg || ck || (d >= 3 && wide(w, x, y, c, s, t)))) { const f = [5, 3, 1, 0].find(q => { const [X, Y] = P(d + q); return Math.abs(topAt(w, X, Y) - t) < 0.3; })!; return { d: d + f, a, z: t, dur: Math.max(0.42, Math.min(0.62, 0.34 + d * 0.006)) * (lg ? 1.9 : 1) + Math.max(0, t - z - 1) * 0.1, h: lg ? 2.4 : Math.max(0.45, (t - z) * 0.62 + 0.45), kind: 'jump' }; }
    if (barred(w, x, y, (lg ? 6 : zp ? 3 : 1.4) + z)) break;                                // too tall to jump over
    if (z > 0 && t > 0 && Math.abs(t - z) < 0.3) { last = d; if (d >= nom && nom) break; continue; }
    if (inside(g, x, y)) { vault = true; continue; } if (warp(x, y)) continue;
    last = d; if (d >= nom) break;
  }
  if (!held || last < 5) return hop; const [lx, ly] = P(last), lz = z > 0 && Math.abs(topAt(w, lx, ly) - z) < 0.3 ? z : 0;
  return { d: last, a, z: lz, over: vault, dur: Math.max(0.42, last / (sk ? Math.max(60, sk) : run ? 92 : 58)) * (lg ? 1.5 : 1), h: lg ? 3 : zp ? 3.2 : ck ? 1.7 : vault ? 1.4 : run ? 1.05 : 0.9, kind: 'jump' };
}
export function jump(g: Game) {
  const p = g.player as any; if (p.moving) return; const q = plan(g); sfx.play('jump'); turn(p, q.a); p.gait = '';
  // an ollie: with nothing to jump on or over he simply takes off where he rolls, and rolls on where he comes down
  if (aboard(p) && (q.kind === 'hop' || (q.kind === 'jump' && q.z === (p.z || 0) && !q.over))) { launch(p, 0.56, Math.max(1, q.h)); return; }
  if (q.kind === 'hop') { p.jumpT = p.jumpDur = q.dur; p.jumpH = q.h; g.wait(q.dur).then(() => sfx.play('land')); return; }
  const tx = p.px + Math.cos(q.a) * q.d, ty = p.py + Math.sin(q.a) * q.d; if (g.drugT.coke > 0 && q.d > 60) g.ui.toast(['THE WHOLE STREET. IN ONE JUMP', 'COCAINE: A TERRIBLE IDEA WITH GREAT HANG TIME', 'YOUR HEART LANDED FIRST'][Math.floor(q.d) % 3]);
  { const c = q.z > 1.2 && q.z < 1.5 ? carAt(g.world, tx + 8, ty + 8.5, 0.42) : null; ride.c = c; if (c) { const s = !c.turn && (c.v || 0) > 3 ? c.v * 0.42 : 0; ride.dx = tx - c.x - DX[c.dir as Dir] * s; ride.dy = ty - c.y - DY[c.dir as Dir] * s; ride.x = c.x; ride.y = c.y; } }
  p.fall = q.kind === 'drop'; glide(g, tx, ty, q.z, q.dur, q.h, () => { p.fall = false; sfx.play('land'); if (q.kind === 'drop') g.landed(q.dmg || 0); g.onStep(); });
}
const ride = { c: null as any, dx: 0, dy: 0, x: 0, y: 0 };
/** on the roof of a car that is still rolling: he goes where it goes. In the air on his way to one: so does the landing spot */
export function carried(g: Game) {
  const p = g.player as any, w = g.world, z = p.z || 0; if (g.drive || p.hidden || g.scene !== 'world') { ride.c = null; return; }
  if (p.moving) { const c = ride.c; if (c && z > 1.2 && z < 1.5 && p.jumpT > 0 && w.activeCars().includes(c)) { p.ex = c.x + Math.max(0, Math.min(c.w - 16 + 5, ride.dx)); p.ey = c.y + Math.max(-1, Math.min(c.h - 16 + 4, ride.dy)); ride.x = c.x; ride.y = c.y; } return; }
  if (!(z > 0.2 && z < 2.4)) { ride.c = null; return; }
  const c = ride.c && w.activeCars().includes(ride.c) ? ride.c : carAt(w, p.px + 8, p.py + 8.5);
  if (c) { if (c === ride.c) { const dx = c.x - ride.x, dy = c.y - ride.y; if (Math.abs(dx) + Math.abs(dy) < 14) { p.px += dx; p.py += dy; } } ride.c = c; ride.x = c.x; ride.y = c.y; if (!carAt(w, p.px + 8, p.py + 8.5)) ride.c = null; else { const x = Math.round(p.px / T), y = Math.round(p.py / T); if (x !== p.x || y !== p.y) { p.x = p.fx = x; p.y = p.fy = y; } } }
  if (!topAt(w, p.px + 8, p.py + 8.5) && !(p.jumpT > 0) && !(p.sitK > 0) && !p.rig && !g.climb) { ride.c = null; p.z = p.zFrom = 0; sfx.play('land', 0.5); unstick(g); }   // it drove out from under him
}
/** dodge roll, any direction: as far as there's room, up to two tiles */
export function roll(g: Game) {
  const p = g.player as any; if (p.moving) return; const v = input.vec(), a = v.x || v.y ? Math.atan2(v.y, v.x) : facing(p); turn(p, a); p.gait = ''; let d = 0; const cur = (p.z || 0) > 0 ? 0 : inside(g, p.px + 8, p.py + 8.5);
  for (let k = 2; k <= 34; k += 2) { if (!fits(g, p.px + Math.cos(a) * k, p.py + Math.sin(a) * k, cur)) break; d = k; }
  const z0 = p.z || 0; if (z0 > 0 && z0 <= 2.5 && d < 28) { const q = off(g, a, Math.max(3, d), 34, Math.max(4, 30 - d)); if (q) { sfx.play('jump'); p.rollT = p.rollDur = 0.46; glide(g, p.px + Math.cos(a) * q.d, p.py + Math.sin(a) * q.d, q.z, 0.46, 0.22, () => { sfx.play('land', 0.6); g.onStep(); }); return; } }   // off the bush and on along the ground
  sfx.play('jump'); p.rollT = p.rollDur = 0.5; if (d < 3) return; glide(g, p.px + Math.cos(a) * d, p.py + Math.sin(a) * d, p.z || 0, 0.46, 0, () => { vx = Math.cos(a) * 62; vy = Math.sin(a) * 62; g.onStep(); }); p.ease = true;   // out of the roll straight into the next step
}

// ------------------------------------------------------------------ your partner follows in your footsteps
/** he's in the next area now, and everything is counted from another corner: his partner's trail and the car under his feet too */
export function shifted(X: number, Y: number) { for (const q of tr.pts) { q.x -= X; q.y -= Y; } tr.x -= X; tr.y -= Y; ride.c = null; ride.x -= X; ride.y -= Y; }
const tr = { f: null as any, pts: [] as { x: number; y: number; z: number; s: number }[], s: 0, x: 0, y: 0, hold: 0 };
/** any car or scooter, parked or driving, under a body here */
const carBody = (w: World, x: number, y: number, r: number) => w.vehicles.some(v => touchesBody(v, x, y, r)) || w.activeCars().some(c => circleRect(x, y, r, c.x, c.y, c.x + c.w, c.y + c.h));
export function trail(g: Game, dt: number) {
  const f = g.follower as any, p = g.player as any; if (!f || (g as any).fclimb || g.climb || f.moving || f.sitK > 0 || g.drive || p.hidden) { tr.f = null; return; }
  const j = p.jumpT > 0 && p.moving ? 1 - p.jumpT / p.jumpDur : 0, z = (p.moving ? (p.zFrom || 0) + ((p.z || 0) - (p.zFrom || 0)) * (p.fall ? Math.min(1, p.t) ** 2 : Math.min(1, p.t)) : p.z || 0) + (j ? 4 * p.jumpH * j * (1 - j) : 0);
  if (tr.f !== f || Math.hypot(f.px - tr.x, f.py - tr.y) > 1.5) { tr.f = f; const l = Math.hypot(p.px - f.px, p.py - f.py); tr.pts = [{ x: f.px, y: f.py, z: f.z || 0, s: 0 }, { x: p.px, y: p.py, z, s: l }]; tr.s = 0; }
  const e = tr.pts[tr.pts.length - 1], d = Math.hypot(p.px - e.x, p.py - e.y); if (d > 60) { tr.f = null; g.placeFollower(); return; }
  if (d > 1.2 || Math.abs(z - e.z) > 0.08) tr.pts.push({ x: p.px, y: p.py, z, s: e.s + d });
  const L = tr.pts[tr.pts.length - 1].s, want = L - 17; let step = 0; if (want > tr.s) step = Math.min(want - tr.s, Math.max(20, (want - tr.s) * 7) * dt, 190 * dt); tr.s += step;
  while (tr.pts.length > 2 && tr.pts[1].s < tr.s - 0.001) tr.pts.shift();
  // a car where he wants to go: he waits, and if it stays there he walks round it like anybody else
  if (step > 0) { const A = tr.pts[0], B = tr.pts[1], u = B.s > A.s ? clamp((tr.s - A.s) / (B.s - A.s), 0, 1) : 1, x = A.x + (B.x - A.x) * u, y = A.y + (B.y - A.y) * u;
    if (!((f.z || 0) > 0.3) && A.z < 0.3 && carBody(g.world, x + 8, y + 8.5, 4.2) && !carBody(g.world, f.px + 8, f.py + 8.5, 3)) { tr.s -= step; step = 0; tr.hold += dt; if (tr.hold > 0.7 && p.z < 0.3 && !p.moving) { tr.hold = 0.2; const q = pathTo(g.world, f.x, f.y, p.x, p.y, f, true); if (q && q.length > 1 && q.length < 24) { const pts = [{ x: f.px, y: f.py, z: 0, s: 0 }]; let cx = f.x, cy = f.y, s = 0; for (const d of q) { cx += DX[d]; cy += DY[d]; const l = pts[pts.length - 1], X = cx * T, Y = cy * T; s += Math.hypot(X - l.x, Y - l.y); pts.push({ x: X, y: Y, z: 0, s }); } tr.pts = pts; tr.s = 0; } } } else tr.hold = 0; }
  const A = tr.pts[0], B = tr.pts[1], u = B.s > A.s ? clamp((tr.s - A.s) / (B.s - A.s), 0, 1) : 1, x = A.x + (B.x - A.x) * u, y = A.y + (B.y - A.y) * u;
  if (step > 0.15 && Math.hypot(x - f.px, y - f.py) > 0.05) turn(f, Math.atan2(y - f.py, x - f.px)); f.px = tr.x = x; f.py = tr.y = y; f.z = f.zFrom = A.z + (B.z - A.z) * u; f.x = f.fx = Math.round(x / T); f.y = f.fy = Math.round(y / T); f.gait = step > 0.1 ? p.gait || 'walk' : '';
}
(window as any).__walk = { inside, plan, topAt, fits, unstick }; void DIRS;
(window as any).__roll = roll;
(window as any).__walkFree = (x: number, y: number) => !inside((window as any).game, x, y); (window as any).__haltSk = halt;
