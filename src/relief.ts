// Floors that aren't flat: a drained pool, a ramp. One function says how high the floor is, for the picture (r3d/skate3d.ts), for the camera and for whoever rolls over it (board.ts).
// (Hills in the parks are something else: those are bumps on a flat street, `hills` in world3d.ts.)
export interface Relief { bowl?: { x: number; y: number; w: number; h: number; r: number; lip: number; a: number; b: number }; ramps?: { x: number; y: number; w: number; h: number; z: number; dir: 'left' | 'right' | 'up' | 'down' }[] }
/** how high the floor is at a spot. In: tiles. Out: units of the picture (a tile is 1.5 of them), less than nothing in the pool */
export function relief(def: any, X: number, Y: number): number {
  const R = def?.relief as Relief | undefined; if (!R) return 0; let y = 0; const b = R.bowl;
  if (b) {
    const qx = Math.abs(X - b.x - b.w / 2) - (b.w / 2 - b.r), qy = Math.abs(Y - b.y - b.h / 2) - (b.h / 2 - b.r), d = b.r - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0);
    if (d > 0) { const k = Math.max(0, Math.min(1, (X - b.x - b.w * 0.3) / (b.w * 0.4))), deep = b.a + (b.b - b.a) * k * k * (3 - 2 * k); y = -deep * (1 - Math.pow(1 - Math.min(1, d / b.lip), 2.1)); }
  }
  for (const r of R.ramps || []) { const u = X - r.x, v = Y - r.y; if (u < 0 || v < 0 || u > r.w || v > r.h) continue; const hz = r.dir === 'left' || r.dir === 'right', along = r.dir === 'right' ? u / r.w : r.dir === 'left' ? 1 - u / r.w : r.dir === 'down' ? v / r.h : 1 - v / r.h, side = hz ? Math.min(v, r.h - v) : Math.min(u, r.w - u); y = Math.max(y, r.z * Math.min(along, side / 0.35)); }
  return y;
}
/** which way is up, and how steep: units per tile */
export function steep(def: any, X: number, Y: number): [number, number] { if (!def?.relief) return [0, 0]; const e = 0.16; return [(relief(def, X + e, Y) - relief(def, X - e, Y)) / (2 * e), (relief(def, X, Y + e) - relief(def, X, Y - e)) / (2 * e)]; }
