// Wider streets: every road gets an extra lane's worth of tiles (2-wide streets become 3, the 4-wide avenue becomes 6).
// Done once on the finished map definitions: columns/rows are inserted in the middle of each road and everything
// after them shifts. Story code keeps its original coordinates; RM converts them (old tile/px -> new).
import { T } from './core';
import type { MapDef } from './maps';

interface Ins { at: number; k: number }
const REMAP: Record<string, { xs: Ins[]; ys: Ins[] }> = {};
const shift = (ins: Ins[], v: number) => { let s = 0; for (const i of ins) if (v >= i.at) s += i.k; return v + s; };
export const RM = {
  x: (m: string, x: number) => REMAP[m] ? shift(REMAP[m].xs, x) : x,
  y: (m: string, y: number) => REMAP[m] ? shift(REMAP[m].ys, y) : y,
  px: (m: string, px: number) => { const t = Math.floor(px / T); return RM.x(m, t) * T + (px - t * T); },
  py: (m: string, py: number) => { const t = Math.floor(py / T); return RM.y(m, t) * T + (py - t * T); },
  /** extra px the street grew by between two old px positions (for distances) */
  ready: () => Object.keys(REMAP).length > 0,
};

export function widenMaps(maps: Record<string, MapDef>) {
  // pass 1: where each map's roads get wider
  for (const id in maps) {
    const d = maps[id], xs = new Map<number, number>(), ys = new Map<number, number>();
    for (const r of d.roads || []) {
      if (r.dir === 'v' && r.w >= 2) { const at = r.x + Math.floor(r.w / 2); xs.set(at, Math.max(xs.get(at) || 0, r.w >= 4 ? 2 : 1)); }
      if (r.dir === 'h' && r.h >= 2) { const at = r.y + Math.floor(r.h / 2); ys.set(at, Math.max(ys.get(at) || 0, r.h >= 4 ? 2 : 1)); }
    }
    REMAP[id] = { xs: [...xs].map(([at, k]) => ({ at, k })).sort((a, b) => a.at - b.at), ys: [...ys].map(([at, k]) => ({ at, k })).sort((a, b) => a.at - b.at) };
  }
  // pass 2: rebuild each map
  for (const id in maps) {
    const d = maps[id], R = REMAP[id];
    if (!R.xs.length && !R.ys.length) continue;
    const X = (x: number) => RM.x(id, x), Y = (y: number) => RM.y(id, y);
    const src = (n: number, ins: Ins[]) => { const out: number[] = []; for (let i = 0; i < n; i++) { const a = ins.find(q => q.at === i); if (a) for (let k = 0; k < a.k; k++) out.push(i - 1); out.push(i); } return out; };
    const sx = src(d.w, R.xs), sy = src(d.h, R.ys);
    d.ground = sy.map(oy => sx.map(ox => d.ground[Math.max(0, oy)][Math.max(0, ox)]));
    const rect = (o: { x: number; y: number; w: number; h: number }) => { const x0 = X(o.x), y0 = Y(o.y); o.w = X(o.x + o.w - 1) + 1 - x0; o.h = Y(o.y + o.h - 1) + 1 - y0; o.x = x0; o.y = y0; };
    for (const r of d.roads) rect(r);
    for (const c of d.crossings) rect(c);
    for (const b of d.blds) rect(b);
    for (const o of d.objs) { if (o.w || o.h) { const r = { x: o.x, y: o.y, w: o.w || 1, h: o.h || 1 }; rect(r); o.x = r.x; o.y = r.y; if (o.w) o.w = r.w; if (o.h) o.h = r.h; } else { o.x = X(o.x); o.y = Y(o.y); } }
    for (const n of d.npcs) { n.x = X(n.x); n.y = Y(n.y); }
    if (d.mat) d.mat = { x: X(d.mat.x), y: Y(d.mat.y) };
    for (const l of d.carLanes || []) { const v = l.dir === 'up' || l.dir === 'down'; if (v) { l.at = X(l.at); l.start = Y(l.start); } else { l.at = Y(l.at); l.start = X(l.start); } }
    if (d.locked) { const nl: Record<string, string> = {}; for (const k in d.locked) { const [x, y] = k.split(',').map(Number); nl[X(x) + ',' + Y(y)] = d.locked[k]; } d.locked = nl; }
    d.w = sx.length; d.h = sy.length;
  }
  // pass 3: warps (their targets live in other maps), plus copies on the new road tiles at map edges
  for (const id in maps) {
    const d = maps[id], R = REMAP[id], extra: typeof d.warps = [];
    for (const w of d.warps) {
      const ox = w.x, oy = w.y, otx = w.tx, oty = w.ty, TR = REMAP[w.to];
      w.x = RM.x(id, ox); w.y = RM.y(id, oy); w.tx = RM.x(w.to, otx); w.ty = RM.y(w.to, oty);
      // the inserted columns/rows copy the one before them: give them the same exit (onto the matching new lane if the street continues)
      for (const a of R.xs) if (ox === a.at - 1) for (let k = 1; k <= a.k; k++) extra.push({ ...w, x: w.x + k, tx: w.tx + (TR?.xs.some(q => q.at === otx + 1) ? k : 0) });
      for (const a of R.ys) if (oy === a.at - 1) for (let k = 1; k <= a.k; k++) extra.push({ ...w, y: w.y + k, ty: w.ty + (TR?.ys.some(q => q.at === oty + 1) ? k : 0) });
    }
    for (const e of extra) if (!d.warps.some(w => w.x === e.x && w.y === e.y && w.dir === e.dir)) d.warps.push(e);
  }
}

/** One more tile of road where the pavement can spare it: nothing on the map moves, so every place in the story stays where it was.
 *  A street takes a strip off one of its pavements if that leaves people somewhere to walk; what stood there steps back. */
export function broaden(maps: Record<string, MapDef>, sizeOf: (o: any) => { w: number; h: number }) {
  const done: string[] = [], not: string[] = [], WALK = 'sp.,d"u', LOOSE = new Set(['bin', 'tree', 'orange', 'bush', 'bench', 'streetsign', 'lamp', 'planter', 'plant', 'scooter', 'bike', 'busstop', 'vending', 'dumpster', 'hedge', 'car']);
  for (const id in maps) {
    const d = maps[id]; if (d.indoor || (d as any).dream || (d as any).wild || (d as any).sewer) continue; const W = d.w, H = d.h;
    const g = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? 'X' : d.ground[y][x], bld = (x: number, y: number) => d.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
    for (const r of [...d.roads]) {
      const h = r.dir === 'h', n = h ? r.w : r.h, th = h ? r.h : r.w; if (th < 3 || n < 8) continue; let ok: { k: number; mv: any[]; cost: number } | null = null;
      for (const s of [1, -1]) {   // the far side of the street first, then the near one
        const k = s > 0 ? (h ? r.y + r.h : r.x + r.w) : (h ? r.y : r.x) - 1; let good = k > 0 && k < (h ? H : W) - 1; const mv: any[] = []; let cost = 0;
        for (let i = 0; i < n && good; i++) {
          const x = h ? r.x + i : k, y = h ? k : r.y + i, X = h ? x : x + s, Y = h ? y + s : y, X2 = h ? x : x + s * 2, Y2 = h ? y + s * 2 : y; if (g(x, y) === 'r') continue;
          if (!'sp'.includes(g(x, y)) || bld(x, y) || !(WALK + 'r').includes(g(X, Y)) || bld(X, Y) || bld(X2, Y2) || d.objs.some(o => o.t === 'fence' && (o as any).x === X && (o as any).y === Y)) { good = false; break; }   // (two tiles of pavement stay in front of a house)
          if (d.warps.some(w => w.x === x && w.y === y && maps[w.to]?.indoor)) { good = false; break; }
          for (const o of d.objs) { const z = sizeOf(o); if (x >= o.x && x < o.x + z.w && y >= o.y && y < o.y + z.h && !mv.includes(o)) { if (!LOOSE.has(o.t)) { good = false; break; } mv.push(o); cost++; } }
        }
        if (good && (!ok || cost < ok.cost)) ok = { k, mv, cost };
      }
      if (!ok) { not.push(id + ':' + r.dir + r.x + ',' + r.y); continue; }
      const { k, mv } = ok, after = k > (h ? r.y : r.x), dx = h ? 0 : after ? 1 : -1, dy = h ? (after ? 1 : -1) : 0;
      // what stood on that strip steps back, or goes if there's no room behind it
      for (const o of mv) {
        const z = sizeOf(o), st = h ? (after ? k + 1 - o.y : o.y + z.h - k) : after ? k + 1 - o.x : o.x + z.w - k, keep = o.t === 'busstop' || o.t === 'vending' || o.t === 'bench' || o.id, was = { x: o.x, y: o.y };
        const fits = (nx: number, ny: number) => { for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) { const x = nx + i, y = ny + j; if (!WALK.includes(g(x, y)) || bld(x, y) || d.warps.some(w => w.x === x && w.y === y) || d.npcs.some(q => q.x === x && q.y === y) || d.objs.some(q => { if (q === o) return false; const t = sizeOf(q); return x >= q.x && x < q.x + t.w && y >= q.y && y < q.y + t.h; })) return false; } return true; };
        let put = false; for (let q = 0; q <= (keep ? 18 : 0) && !put; q++) for (const e of q ? [q, -q] : [0]) { const nx = was.x + dx * st + (h ? e : 0), ny = was.y + dy * st + (h ? 0 : e); if (fits(nx, ny)) { o.x = nx; o.y = ny; put = true; break; } }   // a bus stop moves up the street if it has to
        if (!put) d.objs = d.objs.filter(q => q !== o);
      }
      for (const q of d.npcs) if (h ? q.y === k && q.x >= r.x && q.x < r.x + n : q.x === k && q.y >= r.y && q.y < r.y + n) { q.x += dx; q.y += dy; }
      for (let i = 0; i < n; i++) d.ground[h ? k : r.y + i][h ? r.x + i : k] = 'r';
      const a0 = h ? r.y : r.x, a1 = a0 + th - 1;
      for (const c of d.crossings) if (h ? c.x < r.x + r.w && c.x + c.w > r.x && c.y <= a0 && c.y + c.h > a1 : c.y < r.y + r.h && c.y + c.h > r.y && c.x <= a0 && c.x + c.w > a1) { if (h) { if (!after) c.y--; c.h++; } else { if (!after) c.x--; c.w++; } }
      // the way out at the edge of the map is as wide as the street
      for (const w of [...d.warps]) { const near = after ? a1 : a0; if ((h ? w.y === near && (w.dir === 'left' || w.dir === 'right') : w.x === near && (w.dir === 'up' || w.dir === 'down')) && (h ? w.x >= r.x && w.x < r.x + n : w.y >= r.y && w.y < r.y + n) && !maps[w.to]?.indoor) { const e = { ...w, x: h ? w.x : k, y: h ? k : w.y }; if (!d.warps.some(q => q.x === e.x && q.y === e.y && q.dir === e.dir)) d.warps.push(e); } }
      // the lanes spread out a little: more room between oncoming cars, and between the cars and the kerb
      for (const l of d.carLanes || []) { const lh = l.dir === 'left' || l.dir === 'right'; if (lh !== h || l.at < a0 || l.at > a1) continue; const out = after ? l.at === a1 : l.at === a0; l.at += out ? (after ? 0.7 : -0.7) : l.at === (after ? a0 : a1) ? (after ? 0.3 : -0.3) : after ? 0.4 : -0.4; }
      if (h) { r.h++; if (!after) r.y--; } else { r.w++; if (!after) r.x--; } done.push(id + ':' + r.dir + r.x + ',' + r.y);
    }
  }
  (window as any).__broad = { done, not };
}

/** Keep the kerbs clear: bins, dumpsters and street-name plates that stand next to a road (or in front of parked
 *  bikes/cars, or a door) are moved back against the nearest building wall, or removed if there's no good spot. */
export function tidyStreets(maps: Record<string, MapDef>, sizeOf: (o: any) => { w: number; h: number }) {
  const MOVABLE = new Set(['bin', 'dumpster', 'streetsign']);
  for (const id in maps) {
    const d = maps[id]; if (d.indoor) continue;
    const W = d.w, H = d.h, gch = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? 'X' : d.ground[y][x];
    const occ = new Uint8Array(W * H), bld = new Uint8Array(W * H);
    for (const b of d.blds) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const x = b.x + i, y = b.y + j; if (x < W && y < H) { occ[y * W + x] = 1; bld[y * W + x] = 1; } }
    const mark = (o: any, v: number) => { const s = sizeOf(o); for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const x = o.x + i, y = o.y + j; if (x >= 0 && y >= 0 && x < W && y < H) occ[y * W + x] = v; } };
    for (const o of d.objs) mark(o, 1);
    const veh = d.objs.filter(o => o.t === 'car' || o.t === 'bike' || o.t === 'scooter');
    const npcAt = new Set(d.npcs.map(n => n.x + ',' + n.y));
    const kerb = (x: number, y: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => gch(x + a, y + b) === 'r');
    const nearWarp = (x: number, y: number) => d.warps.some(w => Math.abs(w.x - x) + Math.abs(w.y - y) <= 1);
    const nearVeh = (x: number, y: number) => veh.some(v => { const s = sizeOf(v); return x >= v.x - 2 && x < v.x + s.w + 2 && y >= v.y - 2 && y < v.y + s.h + 4; });
    const tileBad = (x: number, y: number) => '.,spdnu'.indexOf(gch(x, y)) < 0 || kerb(x, y) || nearWarp(x, y) || nearVeh(x, y) || npcAt.has(x + ',' + y);
    const keep: typeof d.objs = [], moved = new Set<any>(), origObjs = d.objs.map(o => ({ ...o }));
    for (const o of d.objs) {
      if (!MOVABLE.has(o.t)) { keep.push(o); continue; }
      const s = sizeOf(o);
      let bad = false; for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (tileBad(o.x + i, o.y + j)) bad = true;
      if (!bad) { keep.push(o); continue; }
      mark(o, 0);
      let best: { x: number; y: number } | null = null, bs = 1e9;
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
        const x = o.x + dx, y = o.y + dy; let ok = true, wall = false;
        for (let j = 0; j < s.h && ok; j++) for (let i = 0; i < s.w && ok; i++) {
          const tx = x + i, ty = y + j;
          if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1 || occ[ty * W + tx] || tileBad(tx, ty)) { ok = false; break; }
          if (bld[(ty - 1) * W + tx] || bld[ty * W + tx - 1] || bld[ty * W + tx + 1] || gch(tx, ty - 1) === 'W') wall = true;
          // never in a corridor: at most one closed side (the wall it leans on), counting the object's own other tiles as open
          let closed = 0;
          for (const [a, b2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = tx + a, ny = ty + b2; const own = nx >= x && nx < x + s.w && ny >= y && ny < y + s.h; if (!own && (occ[ny * W + nx] || 'XW'.includes(gch(nx, ny)))) closed++; }
          if (closed > 1) ok = false;
        }
        if (!ok) continue;
        const sc = Math.abs(dx) + Math.abs(dy) + (wall ? 0 : 4);
        if (sc < bs) { bs = sc; best = { x, y }; }
      }
      if (best) { o.x = best.x; o.y = best.y; mark(o, 1); keep.push(o); moved.add(o); }
    }
    // safety net: if anything that used to be reachable (exits, doors, people) no longer is, drop the moved objects
    const reach = (objs: typeof d.objs) => {
      const o2 = new Uint8Array(W * H); for (let k = 0; k < W * H; k++) o2[k] = bld[k];
      for (const o of objs) { const s = sizeOf(o); for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const x = o.x + i, y = o.y + j; if (x >= 0 && y >= 0 && x < W && y < H && SOLIDISH.has(o.t)) o2[y * W + x] = 1; } }
      const seen = new Uint8Array(W * H), q: number[] = [];
      for (const w of d.warps) { const k = w.y * W + w.x; if (w.x >= 0 && w.y >= 0 && w.x < W && w.y < H && !seen[k]) { seen[k] = 1; q.push(k); } }
      for (let i = 0; i < q.length; i++) { const k = q[i], x = k % W, y = (k / W) | 0; for (const [a, b2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b2, nk = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[nk] || o2[nk] || 'XW'.includes(gch(nx, ny))) continue; seen[nk] = 1; q.push(nk); } }
      return seen;
    };
    const before = reach(origObjs), after = reach(keep);
    let lost = false; for (let k = 0; k < W * H; k++) if (before[k] && !after[k]) { lost = true; break; }
    d.objs = lost ? keep.filter(o => !moved.has(o)) : keep;
  }
}
const SOLIDISH = new Set(['tree', 'orange', 'pine', 'pool', 'cypress', 'bush', 'hedge', 'bench', 'lamp', 'bin', 'dumpster', 'kiosk', 'vending', 'slide', 'swings', 'seesaw', 'rider', 'fence', 'table', 'cafetable', 'terrace', 'counter', 'shelf', 'pc', 'bed', 'tv', 'sofa', 'plant', 'fridge', 'drinks', 'stove', 'spit', 'backdoor', 'scooter', 'busstop', 'bike', 'laptop', 'car', 'pump', 'statue', 'amphora', 'barrier']);
(window as any).__RM = RM;
