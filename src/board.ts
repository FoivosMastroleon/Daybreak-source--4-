// THE SKATEBOARD, how it rides. It isn't a vehicle: he's on foot, only with wheels under him, so doors, borders, people, benches and everything online work the way they do when he walks (walk.ts does
// the bumping into things). What's different is the speed: it builds up, it rolls out by itself, he carves instead of turning on the spot, grass slows him down and a slope speeds him up.
// `p.skate` = on the board. `p.pushT` = a foot on the ground, pushing. `p.flipT/flipD/flipK` = a trick in the air (1 kickflip, 2 three-sixty). What the tricks are worth and the whole park: skate.ts.
import { T } from './core';
import { relief, steep } from './relief';
import { sfx } from './sfx';
import type { Game } from './game';

/** pixels per second: rolling along, pushing hard (the run button), and on grass. Running is 86 */
export const CRUISE = 108, PUSH = 140, ROUGH = 64;
const PULL = 2700, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const aboard = (p: any) => !!p.skate;
const st = { climb: 0, h: 0, last: 0, map: '' };
/** the next speed, from this one and what he wants. m = everything that makes him faster or slower anyway */
export function roll(g: Game, dt: number, vx: number, vy: number, held: boolean, ang: number, run: boolean, m: number, face: number): [number, number] {
  const p = g.player as any, w = g.world, fx = (p.px + 8) / T, fy = (p.py + 8.5) / T, air = (p.jumpT || 0) > 0.02, rough = !(p.z > 0) && '.,"dn'.includes(w.tile(Math.floor(fx), Math.floor(fy))), top = (rough ? ROUGH : run ? PUSH : CRUISE) * m;
  let s = Math.hypot(vx, vy), a = s > 3 ? Math.atan2(vy, vx) : face; p.pushT = Math.max(0, (p.pushT || 0) - dt);
  if (air) { if (held) a += Math.max(-1.7 * dt, Math.min(1.7 * dt, wrap(ang - a))); }
  else if (held) {
    let d = wrap(ang - a); if (s < 16) { a = ang; d = 0; }
    else if (Math.abs(d) > 2.2) { s = Math.max(0, s - 330 * dt); if (s < 16) { s = 12; a = ang; d = 0; } }   // the other way: brake first
    else { const r = (8 - s * 0.022) * dt; a += Math.max(-r, Math.min(r, d)); s *= 1 - Math.min(0.5, Math.abs(d) * 0.55 * dt); }
    if (Math.abs(d) < 2.2 && s < top) { s += Math.min(top - s, (34 + (top - s) * 1.7) * dt); if (p.pushT <= 0 && (s < top * 0.86 || g.clock - st.last > (run ? 1.1 : 2.1))) { p.pushT = 0.5; st.last = g.clock; } }
  } else { s = s * Math.exp(-dt * (rough ? 2.6 : 0.5)) - 7 * dt; if (s < 4) s = 0; }
  if (s > top && !air) s -= (s - top) * (1 - Math.exp(-dt * (rough ? 4 : 0.5)));
  let X = Math.cos(a) * s, Y = Math.sin(a) * s;
  if ((w.def as any).relief) {
    const h = relief(w.def, fx, fy), up = st.map === w.def.id && dt > 0 ? (h - st.h) / dt : 0, was = st.climb;
    if (!air) { const [gx, gy] = steep(w.def, fx, fy); X -= PULL * gx / T * dt; Y -= PULL * gy / T * dt; st.climb += (Math.max(-20, Math.min(20, up)) - st.climb) * Math.min(1, dt * 30); }
    // over the edge with speed: he flies, and that's the time for a trick
    if (!air && was > 3.2 && st.climb < was * 0.55) { const k = Math.min(1, was / 11); launch(p, 0.42 + 0.4 * k, 0.55 + 1.25 * k); if (h > -0.35 && h < 0.1) { X *= 0.62; Y *= 0.62; } p.airT = 1; st.climb = 0; sfx.play('jump'); }
    st.h = h; st.map = w.def.id;
  } else { st.climb = 0; st.map = ''; }
  return [X, Y];
}
/** up, on the spot he's rolling over: he keeps going while he's in the air */
export function launch(p: any, dur: number, h: number) { p.jumpT = p.jumpDur = dur; p.jumpH = h; }
/** a trick, if there's still time for it before he's down again */
export function flip(p: any, k: number): boolean { if ((p.flipT || 0) > 0 || !((p.jumpT || 0) > 0.17)) return false; p.flipK = k; p.flipT = p.flipD = Math.min(0.44, p.jumpT - 0.02); (p.tricks = p.tricks || []).push(k); sfx.play('swing', 0.7); return true; }
/** off it */
export function stepOff(p: any) { p.skate = 0; p.pushT = p.flipT = 0; p.tricks = []; p.airT = 0; }
