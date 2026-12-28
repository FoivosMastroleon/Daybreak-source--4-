/**
 * Three different substances in your blood at once (Kali Zoap, cocaine, LSD, peyote, a Buruxi joint):
 * Marmito lifts off the ground and floats up above the rooftops, arms spread, legs dangling, while the
 * camera pulls back to show the whole neighbourhood. Fly anywhere over the map; when one of them wears off
 * he comes down where he is: on that roof, or on the nearest free bit of street. Z (or jump) lands him any time;
 * jump takes off again while all three still work.
 */
import { T } from './core';
import { HOOKS } from './story';
import type { Game } from './game';
import { input } from './core';
import { sfx } from './sfx';
import { turn } from './walk';

type Dir = 'up' | 'down' | 'left' | 'right';
const DX: Record<Dir, number> = { up: 0, down: 0, left: -1, right: 1 };
const DY: Record<Dir, number> = { up: -1, down: 1, left: 0, right: 0 };

const F = { st: 'off' as 'off' | 'up' | 'fly' | 'down', h: 0, base: 0, top: 10, land: 0, t: 0, map: '', target: null as null | { x: number; y: number; z: number }, hint: 0, hold: false, bank: 0, v: 0, vx: 0, vy: 0 };

/** how many different substances are working right now */
export function highCount(g: Game) {
  const a = g as any;
  return [g.zoapT > 0, g.drugT.coke > 0, g.drugT.lsd > 0, g.drugT.pey > 0, (a.buruxiT || 0) > 0].filter(Boolean).length;
}

const ease = (u: number) => u * u * (3 - 2 * u);

/** where to come down: right below if it's a free bit of roof or street, else the nearest spot that is */
function landingSpot(g: Game, x0: number, y0: number) {
  const w = g.world, W = w.w, H = w.h, p = g.player;
  const ok = (x: number, y: number) => {
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || w.def.warps.some(q => q.x === x && q.y === y)) return -1;
    const per = w.perchAt(x, y); if (per > 2.5) return w.entAt(x, y) ? -1 : per;   // a rooftop (never on top of a water heater)
    return !w.blocked(x, y, p) ? 0 : -1;
  };
  const seen = new Set<number>([y0 * W + x0]); let q = [[x0, y0]];
  while (q.length) {
    const n: number[][] = [];
    for (const [x, y] of q) { const z = ok(x, y); if (z >= 0) return { x, y, z }; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, k = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || seen.has(k)) continue; seen.add(k); n.push([X, Y]); } }
    q = n;
  }
  return { x: x0, y: y0, z: 0 };
}

function glideTo(g: Game, x: number, y: number, speed: number) {
  const p = g.player as any;
  const dx = Math.sign(x - p.x), dy = Math.sign(y - p.y);
  if (!dx && !dy) return false;
  p.fx = p.x; p.fy = p.y; p.x += dx; p.y += dy; p.moving = true; p.t = 0; p.speed = dx && dy ? speed / Math.SQRT2 : speed; p.steps++;
  p.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up'; p.diag = dx && dy ? { dx, dy } : null;
  p.resolve = () => { p.diag = null; };
  return true;
}

function touchDown(g: Game) {
  const p = g.player as any;
  p.z = p.zFrom = F.land; p.flying = false;
  F.st = 'off'; F.h = 0; (g as any).flyH = 0; (g as any).flyK = 0; (g as any).flyPose = 0;
  sfx.play('land'); (g as any).shakeT = 0.25;
  if ((g as any).form?.id !== 'hawk') g.ui.toast(F.land > 2.5 ? (highCount(g) >= 3 ? 'ROOFTOP. {jump}: TAKE OFF AGAIN' : 'ROOFTOP. JUMP ({jump}) OFF THE EDGE TO GET DOWN') : highCount(g) >= 3 ? 'TOUCHDOWN. {jump}: TAKE OFF AGAIN' : 'TOUCHDOWN. YOUR LEGS FORGOT HOW TO WALK.');
  if (F.land <= 2.5) (g as any).placeFollower?.();
}

function flight(g: Game, dt: number): boolean {
  const p = g.player as any, w = g.world, a = g as any, hawk = a.form?.id === 'hawk', n = hawk ? (a.hawkTired ? 0 : 3) : a.devFly ? 3 : highCount(g);
  const mapId = (w.def as any).id || w.def.name;
  if (F.st !== 'off' && F.map !== mapId) { F.st = 'off'; F.h = 0; a.flyH = 0; a.flyK = 0; a.flyPose = 0; p.flying = false; }   // a script moved us somewhere else: we're simply on the ground there
  if (F.st === 'off') {
    if (n < 3) F.hold = false;
    if (F.hold && input.hit('jump') && !p.moving) { F.hold = false; input.pressed.delete('jump'); }   // landed on purpose: F takes off again
    if (hawk && !(input.hit('jump') || a.hawkGo)) return false; a.hawkGo = false; if (hawk) { F.hold = false; input.pressed.delete('jump'); }
    if (n < 3 || F.hold || w.def.indoor || g.drive || p.moving || a.hiding || a.fclimb || a.climb || g.scene !== 'world') return false;
    // lift-off
    let top = 0; for (let i = 0; i < w.perch.length; i++) top = Math.max(top, w.perch[i]);
    F.st = 'up'; F.t = 0; F.base = p.z || 0; F.h = F.base; F.top = Math.max(10, top + 4); F.map = mapId; F.hint = 0;
    p.flying = true; p.jumpT = 0;
    if (!hawk) { g.ui.toast(a.devFly ? 'UP YOU GO. TYPE fly AGAIN TO LAND' : 'THREE AT ONCE. YOUR FEET LEAVE THE GROUND'); sfx.play('start'); } else { F.hint = 1; sfx.play('jump'); }
  }
  F.t += dt;
  // height: up to above the rooftops, a slow bob up there, down onto the landing spot
  if (F.st === 'up') { const u = Math.min(1, F.t / (hawk ? 1.5 : 2.6)); F.h = F.base + (F.top - F.base) * ease(u); if (u >= 1) { F.st = 'fly'; if (!F.hint) { F.hint = 1; g.ui.toast('{run}: FASTER  ·  {use}: LAND (ROOFS TOO)'); } } }
  if (F.st === 'fly') F.h = F.top + Math.sin(F.t * 1.6) * 0.35;
  if ((F.st === 'up' || F.st === 'fly') && n < 3) {
    F.st = 'down'; F.t = 0; F.vx = F.vy = 0; a.flyMove = false; F.target = landingSpot(g, p.x, p.y); F.land = F.target.z;
    g.ui.toast(hawk ? 'YOUR WINGS ARE TIRED' : !a.devFly && highCount(g) === 0 ? 'DOWN YOU GO' : 'ONE OF THEM WORE OFF. GRAVITY REMEMBERS YOU');
  }
  if (F.st === 'down') {
    const tg = F.target!; if (!p.moving) { const gx = tg.x * T - p.px, gy = tg.y * T - p.py, gd = Math.hypot(gx, gy), st = (hawk ? 9 : 6) * T * dt; if (gd <= st) { p.px = tg.x * T; p.py = tg.y * T; } else { p.px += gx / gd * st; p.py += gy / gd * st; turn(p, Math.atan2(gy, gx)); } p.x = p.fx = Math.round(p.px / T); p.y = p.fy = Math.round(p.py / T); }
    const there = Math.abs(p.px - tg.x * T) < 0.5 && Math.abs(p.py - tg.y * T) < 0.5 && !p.moving;
    // a swoop, not a lift: sink while gliding over, flare just above the ground
    const left = F.h - F.land, near = there || Math.abs(p.x - tg.x) + Math.abs(p.y - tg.y) <= 1;
    if (there || near) { F.h = Math.max(F.land, F.h - dt * Math.max(1.6, Math.min(hawk ? 14 : 9, left * (hawk ? 3.2 : 2.1)))); if (there && F.h <= F.land + 0.03) { touchDown(g); return true; } }
    else F.h = Math.max(F.land + 2.2, F.h - dt * 3.2);
  }
  a.flyH = F.h; a.flyK = Math.max(0, Math.min(1, (F.h - Math.min(F.base, F.land || 0)) / 8)); a.flyPose = Math.max(0, Math.min(1, (F.h - (F.st === 'down' ? F.land : F.base)) / 1.2));
  a.flyDown = F.st === 'down' ? Math.max(0, 1 - (F.h - F.land) / 3) : 0;   // legs come forward for the landing
  // trail of colour behind him (drawn by the 3D renderer from flyTrail)
  a.flyTrail = F.st === 'fly' && (p.moving || a.flyMove) && !hawk;
  if (hawk && F.st === 'fly' && input.hit('x')) HOOKS.screech?.(g);
  if (F.st === 'down' || p.moving) return true;
  // the menu would save you inside a building: not up here. Map and bag are fine.
  if (input.hit('start')) { g.ui.toast('THE MENU IS ON THE GROUND. YOU ARE NOT.'); return true; }
  if (input.hit('map')) { g.runScript(() => (g as any).openMap()); return true; }
  if (input.hit('inv')) { g.runScript(() => (g as any).openInventory()); return true; }
  if (F.st === 'fly' && (input.hit('a') || input.hit('jump'))) { F.st = 'down'; F.t = 0; F.vx = F.vy = 0; a.flyMove = false; F.target = landingSpot(g, p.x, p.y); F.land = F.target.z; F.hold = true; sfx.play('jump'); return true; }
  // free flying: any direction, the stick's angle as it is, with a little drift like a real glide
  const v = input.vec(), m = Math.hypot(v.x, v.y), held = m > 0.01, ux = held ? v.x / Math.max(1, m) : 0, uy = held ? v.y / Math.max(1, m) : 0;
  const run = input.isHeld('b') || input.isHeld('run'), sp = T * (run ? 8 : 5) * (hawk ? 1.35 : 1) * (F.st === 'up' ? 0.6 : 1), k = 1 - Math.exp(-dt * (held ? 7 : 4));
  F.vx += (ux * sp - F.vx) * k; F.vy += (uy * sp - F.vy) * k; const s2 = Math.hypot(F.vx, F.vy);
  if (s2 < 1.5 && !held) { F.vx = F.vy = 0; p.moving = false; a.flyMove = false; a.flyFast = false; return true; }
  p.px = Math.max(T, Math.min((w.w - 2) * T, p.px + F.vx * dt)); p.py = Math.max(T, Math.min((w.h - 2) * T, p.py + F.vy * dt));
  if (held) turn(p, Math.atan2(uy, ux)); p.diag = null;
  const tx = Math.round(p.px / T), ty = Math.round(p.py / T); if (tx !== p.x || ty !== p.y) p.steps++; p.x = p.fx = tx; p.y = p.fy = ty;
  a.flyMove = s2 > sp * 0.25; a.flyFast = run && a.flyMove;
  void T;
  return true;
}

HOOKS.flight = flight; HOOKS.flyNow = () => { F.hold = false; };
/** a fight or a script needs him on the ground, now */
(HOOKS as any).flightOff = (g: Game) => { if (F.st === 'off') return; const a = g as any, p = g.player as any; F.st = 'off'; F.h = 0; a.flyH = a.flyK = a.flyPose = 0; p.flying = false; p.z = p.zFrom = 0; const q = landingSpot(g, p.x, p.y); p.x = q.x; p.y = q.y; p.px = q.x * T; p.py = q.y * T; p.moving = false; if (q.z > 2.5) p.z = p.zFrom = q.z; };
(window as any).__flight = F;
