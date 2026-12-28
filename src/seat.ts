// Sitting on a bench: walk round to the front, turn, sit down properly, look around (the street keeps going), roll a
// Buruxi if you like, and get up again. Your partner takes the other half of the bench.
import { T, DX, DY, Dir, input } from './core';
import { HOOKS } from './story';
import type { Game } from './game';
import { sfx } from './sfx';
import { statOf } from './data';
import { pathTo } from './schedule';

type P = { x: number; y: number };
/** what you can sit on: how wide it is, which way you face, how high the seat is */
const wide = (b: any) => b.w || ({ beanbag: 1, sofa: 2, bench: 2 } as Record<string, number>)[b.t] || (window as any).objSize?.(b)?.w || 2, up = (b: any) => b.t === 'sofa' && b.v === 1, one = (b: any) => b.t === 'beanbag' || b.t === 'throne', lift = (b: any) => b.t === 'throne' ? 0.16 : b.t === 'swings' ? 0.2 : 0, deep = (b: any) => (window as any).objSize?.(b)?.h || 1;
const S = { side: -1, sw: 0, st: 'off' as 'off' | 'walk' | 'down' | 'sit' | 'up', way: [] as P[], k: 0, bench: null as any, exit: null as null | { x: number; y: number }, map: '', roll: false, hint: false, pose: 0, poseT: 0, busy: false, heal: 0 };
export const seat = S;
const taken = (g: Game) => !!(HOOKS as any).sitter?.(g.world, S.bench);
const two = (g: Game) => !one(S.bench) && (!!g.follower || taken(g) || mates(g).length > 0);
/** friends already sitting on this one */
const mates = (g: Game, b = S.bench) => ((g.coop?.bodies() || []) as any[]).filter(q => q.sitK > 0 && Math.hypot(q.px + 8 - (b.x + wide(b) / 2) * T, q.py + 8 - (b.y + deep(b) / 2) * T) < wide(b) * 8 + 4);
/** half a bench each when there are two of you */
const place = (g: Game, side: number) => ({ x: S.bench.x * T + (wide(S.bench) * T) / 2 - 8 + (S.bench.t === 'swings' ? (side * S.side > 0 ? -1 : 1) * 9.6 : side * -S.side * (two(g) ? 7 : 0)), y: (S.bench.y + (deep(S.bench) - 1) / 2) * T - 1.5 });
const face = (): Dir => up(S.bench) ? 'up' : 'down', front = () => up(S.bench) ? S.bench.y * T - 7 : (S.bench.y + deep(S.bench) - 1) * T + 6;

/** sit down on this bench (roll = light one up once seated) */
export function sitOn(g: Game, bench: any, roll = false) {
  const p = g.player as any, w = g.world; if (S.st !== 'off' || g.drive) return;
  { const m = mates(g, bench); S.side = -1; if (m.length && (one(bench) || m.length > 1)) { g.ui.toast('TAKEN'); return; } if (m.length && m[0].px + 8 < (bench.x + wide(bench) / 2) * T) S.side = 1; }
  S.bench = bench; S.map = g.save.map; S.roll = roll; S.k = 0; S.hint = false; S.busy = false; S.pose = 0; S.poseT = 6;
  const bx = bench.x, by = bench.y, W = w.w;
  // walk round to the front like anybody else: along free tiles, never through the hedge or the bench
  let best: { x: number; y: number; path: Dir[] } | null = null;
  const fy = up(bench) ? by - 1 : by + deep(bench), n = wide(bench);
  for (let x = bx; x < bx + n; x++) { if ((p.x !== x || p.y !== fy) && w.blocked(x, fy, p)) continue; const path = pathTo(w, p.x, p.y, x, fy, p, true); if (path && path.length <= 16 && (!best || path.length < best.path.length)) best = { x, y: fy, path }; }
  // no room in front (a fence, somebody standing there): from the side, and if you're right next to it just sit down
  if (!best) for (const x of [bx - 1, bx + n]) { if ((p.x !== x || p.y !== by) && w.blocked(x, by, p)) continue; const path = pathTo(w, p.x, p.y, x, by, p, true); if (path && path.length <= 16 && (!best || path.length < best.path.length)) best = { x, y: by, path }; }
  if (!best && Math.hypot(p.px + 8 - (bx + n / 2) * T, p.py + 8 - (by + deep(bench) / 2) * T) < 24 + n * 8) best = { x: p.x, y: p.y, path: [] };
  if (!best) { g.ui.toast('CAN\'T GET THERE FROM HERE'); S.st = 'off'; return; }
  S.exit = { x: best.x, y: best.y }; S.way = []; let cx = p.x, cy = p.y; for (const d of best.path) { cx += DX[d]; cy += DY[d]; S.way.push({ x: cx * T, y: cy * T }); }
  p.z = p.zFrom = 0; void W;
  const a = place(g, -1); S.way.push({ x: a.x, y: front() + (up(bench) ? -1 : 1) }); S.st = 'walk'; p.moving = false; p.dir = 'down'; p.faceA = undefined; p.gait = '';
}
const step = (e: any, q: P, d: number) => { const dx = q.x - e.px, dy = q.y - e.py, l = Math.hypot(dx, dy); if (l <= d) { e.px = q.x; e.py = q.y; return true; } e.px += dx / l * d; e.py += dy / l * d; e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; return false; };

/** let go of the bench at once (a fight, a new map...) */
export function seatOff(g: Game) {
  if (S.st === 'off') return; const p = g.player as any, f = g.follower as any; S.st = 'off'; p.sitK = 0; p.z = p.zFrom = 0; if (f) f.sitK = 0;
  if (g.save.map === S.map && S.exit) { p.x = S.exit.x; p.y = S.exit.y; p.px = p.x * T; p.py = p.y * T; p.fx = p.x; p.fy = p.y; p.moving = false; (g as any).placeFollower(); }
}
function run(g: Game, dt: number): boolean {
  if (S.st === 'off') return false; const p = g.player as any, f = g.follower as any;
  if (g.save.map !== S.map) { S.st = 'off'; p.sitK = 0; return false; }
  if (S.st === 'walk') {
    if (step(p, S.way[0], 52 * dt)) S.way.shift();
    if (f && !one(S.bench)) step(f, { x: place(g, 1).x, y: front() }, 60 * dt);
    if (!S.way.length) { S.st = 'down'; S.k = 0; p.dir = face(); if (f && !one(S.bench)) f.dir = face(); }
  } else if (S.st === 'down' || S.st === 'up') {
    S.k = Math.max(0, Math.min(1, S.k + (S.st === 'down' ? dt / 0.85 : -dt / 0.7)));
    const e = S.k * S.k * (3 - 2 * S.k), a = place(g, -1), b = place(g, 1), y0 = front();
    p.sitK = S.k; p.px = a.x; p.py = y0 + (a.y - y0) * e; p.dir = face(); if (lift(S.bench)) p.z = p.zFrom = lift(S.bench) * e; p.sitUp = S.st === 'up';
    if (f && !one(S.bench)) { f.sitK = S.k; f.px = b.x; f.py = y0 + (b.y - y0) * e; f.dir = face(); f.sitUp = p.sitUp; f.sitPose = 2; }
    if (S.k >= 1 && S.st === 'down') { S.st = 'sit'; p.x = p.fx = S.bench.x; p.y = p.fy = S.bench.y; sfx.play('open'); }
    if (S.k <= 0 && S.st === 'up') p.z = p.zFrom = 0;
    if (S.k <= 0 && S.st === 'up') {
      S.st = 'off'; p.sitK = 0; if (f) f.sitK = 0;
      let x = S.exit!; if (g.world.blocked(x.x, x.y, p)) { const bx = S.bench.x, by = S.bench.y, wd = wide(S.bench), q = [[bx, by + deep(S.bench)], [bx + wd - 1, by + deep(S.bench)], [bx - 1, by], [bx + wd, by], [bx, by - 1], [bx - 1, by + 1], [bx + 2, by + 1], [bx, by + 2], [bx + 1, by + 2], [bx, by - 1], [bx + 1, by - 1]].find(c => !g.world.blocked(c[0], c[1], p)); if (q) x = { x: q[0], y: q[1] }; }   // someone is standing there now
      p.fx = p.px / T; p.fy = p.py / T; p.x = x.x; p.y = x.y; p.moving = true; p.t = 0; p.speed = 3.4 / Math.max(0.3, Math.hypot(p.x - p.fx, p.y - p.fy)); p.steps++; p.resolve = undefined;
      if (f) { const q = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([i, j]) => !g.world.blocked(x.x + i, x.y + j, p)) || [0, 0]; f.fx = f.px / T; f.fy = f.py / T; f.x = x.x + q[0]; f.y = x.y + q[1]; f.moving = true; f.t = 0; f.speed = 2.5; f.steps++; }
    }
  } else if (S.st === 'sit') {
    { const a = place(g, -1); p.px += (a.x - p.px) * Math.min(1, dt * 3); if (S.bench.t === 'swings') { S.sw += dt; const an = 0.5 * Math.min(1, S.sw / 3) * Math.sin(S.sw * 2.3); p.py = a.y + Math.sin(an) * 17.6; p.z = p.zFrom = lift(S.bench) + 1.65 * (1 - Math.cos(an)); if (Math.floor(S.sw * 2.3 / Math.PI) !== Math.floor((S.sw - dt) * 2.3 / Math.PI)) sfx.play('swing', 0.35); (window as any).__swing = { x: S.bench.x, y: S.bench.y, side: a.x < (S.bench.x + wide(S.bench) / 2) * T - 8 ? 0 : 1, a: an }; } else S.sw = 0; }   // budge up if somebody sits down next to you
    S.poseT -= dt; if (S.poseT <= 0) { S.poseT = 7 + Math.random() * 6; S.pose = [1, 2, 0][S.pose] ?? 0; } p.sitPose = S.busy ? 0 : S.pose === 1 && two(g) ? 0 : S.pose;   // no arm in your neighbour's face
    if (S.busy) return true;
    if (S.roll) { S.roll = false; S.busy = true; g.runScript(async () => { await (HOOKS as any).smoke(g); S.busy = false; }); return true; }
    // resting: everybody in the crew slowly gets their health back
    S.heal += dt; if (S.heal > 0.5) { S.heal = 0; for (const q of g.save.party) { const m = statOf(q, 'hp'); if (q.hp < m) { q.hp = Math.min(m, q.hp + Math.max(1, Math.round(m * 0.02))); if (q === g.save.party[0] && q.hp >= m) g.ui.toast('RESTED: FULL HP'); } } }
    if (!S.hint && S.bench.t === 'swings') { S.hint = true; g.ui.toast('{ok}: JUMP OFF'); } if (!S.hint) { S.hint = true; g.ui.toast(g.save.party[0].hp < statOf(g.save.party[0], 'hp') ? 'RESTING: HP COMES BACK  ·  {hit}: STOGIE = FULL HP' : '{ok}: STAND UP  ·  {hit}: ROLL A STOGIE'); }
    if (input.hit('x')) { S.busy = true; g.runScript(async () => { await (HOOKS as any).smoke(g); S.busy = false; }); return true; }
    if (input.hit('map')) { g.runScript(() => g.openMap()); return true; }
    if (input.hit('inv')) { g.runScript(() => g.openInventory()); return true; }
    if (input.hit('a') || input.hit('b') || input.hit('jump') || input.hit('start') || (['up', 'down', 'left', 'right'] as Dir[]).some(d => input.hit(d))) { S.st = 'up'; S.k = 1; }
  }
  return true;
}
(HOOKS as any).seat = run; (HOOKS as any).seatOff = seatOff; void DX; void DY;
(window as any).__seat = S; (window as any).__sit = sitOn;
