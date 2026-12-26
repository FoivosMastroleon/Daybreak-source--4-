// Vehicles: parked cars and bikes you can steal, arcade driving, and AI drivers for chases, tails and races.
import { T } from './core';
import type { Look } from './sprites';

export type VKind = 'car' | 'bike' | 'scooter';
export interface AIPath { pts: { x: number; y: number }[]; i: number; speed: number; loop?: boolean; done?: boolean; wait?: number; /** points where he pulls over */ stops?: number[] }
export interface Vehicle {
  id: number; kind: VKind; sport?: boolean; color: string; police?: boolean;
  x: number; y: number; ang: number; speed: number;
  /** which body style (kept when a traffic car becomes yours) */
  seed?: number;
  tag?: string; stolen?: boolean; rider?: Look | null; ai?: AIPath; hitT?: number;
  /** where it was parked when the map was built (for resetting the streets) */
  home?: { x: number; y: number; ang: number };
}
let seq = 1;
/** the ids up to here are taken (cars another PC made) */
export function idsAbove(n: number) { if (n >= seq) seq = n + 1; }
export const nextId = () => seq++;
export function newVehicle(p: Partial<Vehicle> & { kind: VKind; x: number; y: number }): Vehicle {
  return { id: seq++, color: '#c83030', ang: 0, speed: 0, ...p } as Vehicle;
}
/** Half length (along heading) and half width */
export function dims(v: Vehicle) { return v.kind === 'car' ? { l: 14.5, w: 6.6 } : v.kind === 'bike' ? { l: 9, w: 3.2 } : { l: 8, w: 3.2 }; }
/** Half length / half width of the 3D model itself (a little bigger than the driving hitbox): what people must not walk into */
export function bodyDims(v: Vehicle) { return v.kind === 'car' ? { l: v.sport ? 16 : 15.7, w: 7.4 } : v.kind === 'bike' ? { l: 9.8, w: 3.8 } : { l: v.tag === 'arman' ? 10.5 : 8.8, w: 3.8 }; }
/** does a person standing at (px, py) with body radius r touch the vehicle's model? */
export function touchesBody(v: Vehicle, px: number, py: number, r: number) {
  const { l, w } = bodyDims(v), dx = px - v.x, dy = py - v.y, c = Math.cos(v.ang), s = Math.sin(v.ang);
  const a = dx * c + dy * s, b = -dx * s + dy * c, qa = Math.max(-l, Math.min(l, a)), qb = Math.max(-w, Math.min(w, b));
  return (a - qa) * (a - qa) + (b - qb) * (b - qb) < r * r;
}
/** Axis-aligned box around a vehicle at a given position/heading (shrink: smaller box for gentler collisions) */
export function box(v: Vehicle, x = v.x, y = v.y, ang = v.ang, shrink = 0) {
  const { l, w } = dims(v), c = Math.abs(Math.cos(ang)), s = Math.abs(Math.sin(ang));
  const hx = c * l + s * w - shrink, hy = s * l + c * w - shrink;
  return { x: x - hx, y: y - hy, w: hx * 2, h: hy * 2 };
}
export const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export function maxSpeed(v: Vehicle) { return v.kind === 'car' ? (v.police ? 135 : v.sport ? 142 : 118) : v.kind === 'bike' ? (v.sport ? 150 : 130) : 92; }
export function label(v: Vehicle) {
  if (v.police) return 'police car';
  if (v.kind === 'car') return `${colorName(v.color)} car`;
  if (v.kind === 'bike') return v.sport ? 'sport bike' : 'motorbike';
  return 'scooter';
}
export function colorName(c: string) {
  const n = parseInt(c.slice(1, 7), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx < 70) return 'black'; if (mn > 200) return 'white'; if (mx - mn < 30) return mx > 150 ? 'silver' : 'grey';
  if (r >= g && r >= b) return g > 150 ? 'yellow' : g > 90 && b < 90 ? 'brown' : 'red';
  if (g >= r && g >= b) return 'green';
  return 'blue';
}
export function angleWrap(a: number) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
/** Heading → the 4-way direction used for character sprites */
export function dir4(ang: number): 'up' | 'down' | 'left' | 'right' {
  const a = angleWrap(ang);
  if (a > -Math.PI / 4 && a <= Math.PI / 4) return 'right';
  if (a > Math.PI / 4 && a <= Math.PI * 3 / 4) return 'down';
  if (a <= -Math.PI / 4 && a > -Math.PI * 3 / 4) return 'up';
  return 'left';
}
/** Move an AI vehicle along its path like somebody is really riding it: gas, brakes before corners and stops, and
 *  steering that needs some speed and some room. `hold`: something is in the way, brake. */
export function stepAI(v: Vehicle, dt: number, hold = false) {
  const a = v.ai; if (!a || a.done) return;
  const brake = 150, ease = (goal: number) => { const d = goal - v.speed; v.speed += d > 0 ? Math.min(d, a.speed * 0.85 * dt * (1.15 - v.speed / (a.speed * 1.2))) : Math.max(d, -(hold ? 260 : brake) * dt); };
  if (a.wait && a.wait > 0) { a.wait = Math.max(0, a.wait - dt); ease(0); v.x += Math.cos(v.ang) * v.speed * dt; v.y += Math.sin(v.ang) * v.speed * dt; return; }
  const n = a.pts.length, p = a.pts[a.i]; if (!p) { a.done = true; v.speed = 0; return; }
  const dx = p.x - v.x, dy = p.y - v.y, d = Math.hypot(dx, dy), last = !a.loop && a.i === n - 1, stop = !!a.stops?.includes(a.i), nx = last ? null : a.pts[(a.i + 1) % n];
  const diff = angleWrap(Math.atan2(dy, dx) - v.ang), corner = nx ? Math.abs(angleWrap(Math.atan2(nx.y - p.y, nx.x - p.x) - Math.atan2(dy, dx))) : 0;
  const vc = stop ? 8 : corner > 0.35 ? Math.max(30, a.speed * (1 - 0.5 * Math.min(1, corner / 1.4))) : a.speed;   // speed to have when you get there
  let goal = Math.min(a.speed, Math.sqrt(vc * vc + 2 * brake * 0.6 * Math.max(0, d - 6)));
  if (Math.abs(diff) > 0.5) goal = Math.min(goal, Math.max(24, a.speed * 0.45));
  ease(hold ? 0 : goal);
  const rate = Math.min(4.6, v.speed / 10); v.ang = angleWrap(v.ang + Math.max(-dt * rate, Math.min(dt * rate, diff)));
  const step = v.speed * dt; v.x += Math.cos(v.ang) * step; v.y += Math.sin(v.ang) * step;
  const cut = stop || last ? 5 : corner > 0.35 ? Math.max(8, Math.min(20, v.speed * 0.26)) : 8;
  if (d <= cut + step) { a.i++; if (a.i >= n) { if (a.loop) a.i = 0; else { a.done = true; v.speed = 0; } } }
}
/** Tile centre in pixels */
export const tc = (x: number, y: number) => ({ x: x * T + 8, y: y * T + 8 });
/** Points along the vehicle's real (rotated) outline: accurate collisions at any angle */
export function outline(v: Vehicle, x = v.x, y = v.y, ang = v.ang, shrink = 0) {
  const { l, w } = dims(v), L = l - shrink, Wd = w - shrink, c = Math.cos(ang), s = Math.sin(ang), out: { x: number; y: number }[] = [];
  const at = (a: number, b: number) => out.push({ x: x + c * a - s * b, y: y + s * a + c * b });
  for (const a of [-1, -0.5, 0, 0.5, 1]) { at(a * L, -Wd); at(a * L, Wd); }
  at(L, 0); at(-L, 0);
  return out;
}
export function insideVeh(o: Vehicle, px: number, py: number, pad = 0) {
  const { l, w } = dims(o), dx = px - o.x, dy = py - o.y, c = Math.cos(o.ang), s = Math.sin(o.ang);
  const a = dx * c + dy * s, b = -dx * s + dy * c;
  return Math.abs(a) <= l + pad && Math.abs(b) <= w + pad;
}
