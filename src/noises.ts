// The street by ear, kept small: a horn when a driver loses his patience, a siren while they're after you. Quieter further away.
import type { Game } from './game';
import { sfx } from './sfx';
import { motors } from './motor';
const was = new WeakMap<any, number>(); let sirenT = 0;
export function noises(g: Game, dt: number) {
  motors(g, dt); if (g.pause || g.cine) return; const p = g.player, x = g.drive ? g.drive.x : p.px + 8, y = g.drive ? g.drive.y : p.py + 8, near = (a: number, b: number, r: number) => Math.max(0, 1 - Math.hypot(a - x, b - y) / r);
  for (const c of g.world.activeCars() as any[]) { const h = c.honkT || 0, w = was.get(c) || 0; if (h > 0.8 && w <= 0.8) { const k = near(c.x + c.w / 2, c.y + c.h / 2, 210); if (k > 0) sfx.play('horn', 0.25 + 0.75 * k); } was.set(c, h > 2.6 ? 0 : h); if (h > 2.6) c.honkT = 0.1; }
  sirenT -= dt; if (sirenT <= 0) { let k = 0; for (const v of g.world.vehicles as any[]) if (v.pursuit) k = Math.max(k, near(v.x, v.y, 420)); if (k > 0) { sfx.play('siren', 0.2 + 0.6 * k); sirenT = 0.7; } else sirenT = 0.3; }
}
