// Loose things: the chairs at the café tables, the terraces and the restaurants. You can pick one up and hit people
// with it, and they fall over when somebody (or something) runs into them. They go back to their tables when you
// come back to the street.
import { T } from './core';
import type { World } from './world';
import type { WeaponDef } from './data';
import { objSize } from './gfx';
import { touchesBody } from './vehicles';

export interface Loose {
  id: number; kind: 'chair'; x: number; y: number; ang: number; color: string; steel: boolean;
  /** lying on its side (1) or standing (0), and which way it fell */
  tip: number; tipA: number; vx: number; vy: number;
  home: [number, number, number]; held: object | null; gone: boolean; hits: number;
}
/** a chair in the hands: slow, wide, and whoever it meets goes down. It breaks after a few hits */
export const CHAIR: WeaponDef = { name: 'Chair', dmg: 14, reach: 19, dur: 0.44, kb: 2.2, kind: 'chair' };
export const CHAIR_HITS = 3;

let nextId = 1;
export function looseOf(w: World): Loose[] { const q = w as any; if (!q.loose) q.loose = build(w); return q.loose; }
function chair(x: number, y: number, ang: number, color: string, steel = false): Loose { return { id: nextId++, kind: 'chair', x, y, ang, color, steel, tip: 0, tipA: 0, vx: 0, vy: 0, home: [x, y, ang], held: null, gone: false, hits: 0 }; }
function build(w: World): Loose[] {
  const L: Loose[] = [];
  for (const o of w.def.objs as any[]) {
    if (o.hide) continue; const sz = objSize(o), cx = (o.x + sz.w / 2) * T, cy = (o.y + sz.h / 2) * T;
    if (o.t === 'cafetable' || o.t === 'terrace') for (const s of [-1, 1]) L.push(chair(cx + s * 6.4, cy, (s > 0 ? -Math.PI / 2 : Math.PI / 2) + s * 0.12, o.t === 'terrace' ? '#3f7aa8' : '#8a5a32', o.t === 'terrace'));
    else if (o.t === 'table') for (const s of [-1, 1]) L.push(chair(cx + s * (sz.w * T / 2 + 3.5), cy + 1, s > 0 ? -Math.PI / 2 : Math.PI / 2, '#7a4a28'));
  }
  return L;
}
/** back to the tables (a new visit to the street) */
export function resetLoose(w: World) { for (const c of looseOf(w)) { [c.x, c.y, c.ang] = c.home; c.tip = 0; c.vx = c.vy = 0; c.held = null; c.gone = false; c.hits = 0; } }
/** the nearest chair on the ground within r of x,y */
export function nearChair(w: World, x: number, y: number, r: number): Loose | null {
  let best: Loose | null = null, bd = r; for (const c of looseOf(w)) { if (c.held || c.gone) continue; const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = c; } } return best;
}
/** something hit the ground (or the chair) here: the chairs close by fall over, away from where it came from */
export function tipNear(w: World, x: number, y: number, r: number, fromX = x, fromY = y - 1) {
  let n = 0; for (const c of looseOf(w)) {
    if (c.held || c.gone) continue; const d = Math.hypot(c.x - x, c.y - y); if (d > r) continue;
    const a = Math.atan2(c.y - fromY, c.x - fromX); if (!c.tip) { c.tip = 1; c.tipA = a; n++; } c.vx += Math.cos(a) * 55; c.vy += Math.sin(a) * 55;
  }
  return n;
}
/** down in front of you, standing */
export function putDown(w: World, c: Loose, x: number, y: number, ang: number, fallen = false) {
  c.held = null; c.x = x; c.y = y; c.ang = ang; c.vx = c.vy = 0; c.tip = fallen ? 1 : 0; c.tipA = ang; const t = Math.floor(x / T), u = Math.floor(y / T);
  if (t < 0 || u < 0 || t >= w.w || u >= w.h || w.solid[u * w.w + t]) { [c.x, c.y] = c.home; }
}
/** once a frame: sliding to a stop, and cars driving through them */
export function looseTick(w: World, dt: number) {
  const L = (w as any).loose as Loose[] | undefined; if (!L || !L.length) return;
  for (const c of L) {
    if (c.held || c.gone) continue;
    if (Math.abs(c.vx) + Math.abs(c.vy) > 1) {
      const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt, t = Math.floor(nx / T), u = Math.floor(ny / T);
      if (t >= 0 && u >= 0 && t < w.w && u < w.h && !w.full[u * w.w + t]) { c.x = nx; c.y = ny; } else { c.vx *= -0.3; c.vy *= -0.3; }
      const k = Math.exp(-6 * dt); c.vx *= k; c.vy *= k;
    } else c.vx = c.vy = 0;
    for (const v of w.vehicles) if (Math.abs(v.speed) > 12 && touchesBody(v, c.x, c.y, 3)) { const a = v.ang; if (!c.tip) { c.tip = 1; c.tipA = a; } c.vx = Math.cos(a) * Math.abs(v.speed) * 0.9; c.vy = Math.sin(a) * Math.abs(v.speed) * 0.9; }
  }
}
/** somebody walks or runs into a chair: it gets shoved out of the way (and falls over if he was going fast) */
export function shove(w: World, x: number, y: number, r: number, sp: number) {
  const L = (w as any).loose as Loose[] | undefined; if (!L) return;
  for (const c of L) {
    if (c.held || c.gone) continue; const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy); if (d >= r) continue;
    const ux = d > 0.01 ? dx / d : 1, uy = d > 0.01 ? dy / d : 0, nx = x + ux * r, ny = y + uy * r, t = Math.floor(nx / T), u = Math.floor(ny / T);
    if (t >= 0 && u >= 0 && t < w.w && u < w.h && !w.full[u * w.w + t]) { c.x = nx; c.y = ny; }
    if (sp > 70 && !c.tip) { c.tip = 1; c.tipA = Math.atan2(uy, ux); c.vx += ux * sp * 0.5; c.vy += uy * sp * 0.5; }
  }
}
