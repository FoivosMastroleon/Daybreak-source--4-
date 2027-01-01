// Wider streets: every road gets an extra lane's worth of tiles (2-wide streets become 3, the 4-wide avenue becomes 6).
// Done once on the finished map definitions: columns/rows are inserted in the middle of each road and everything
// after them shifts. Story code keeps its original coordinates; RM converts them (old tile/px -> new).
import { T } from './core';
import type { MapDef } from './maps';
import { NORTH } from './net/campaign';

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
  // Pinewood Ridge reaches as far north as the mountain and the flats beside it: new rows on top, everything else moves down (otherside.ts, `northWoods`, plants them)
  if (REMAP.forest) REMAP.forest.ys.unshift({ at: 0, k: NORTH });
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

/** Last of all, when everything stands where it will stand: nobody in a hedge, in a parked car or (if the street came to him) in the traffic. He takes the nearest free spot, and so does whoever the story sends there */
export function settle(maps: Record<string, MapDef>, sizeOf: (o: any) => { w: number; h: number }) {
  const SEAT = new Set(['bench', 'cafetable', 'terrace', 'sofa', 'table', 'counter', 'tree', 'orange', 'pine', 'cypress']), moved: string[] = [];   // (and under a tree there's room next to the trunk)
  for (const id in maps) {
    const m = maps[id]; if (m.indoor) continue; const full = new Set<string>(), key = (x: number, y: number) => x + ',' + y; for (const o of m.objs) if (SOLIDISH.has(o.t) && !SEAT.has(o.t) && !(o as any).up) { const z = sizeOf(o); for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) full.add(key(o.x + i, o.y + j)); }
    const free = (x: number, y: number, self?: any) => 'sp.,d"un'.includes(m.ground[y]?.[x] || 'X') && !full.has(key(x, y)) && !m.objs.some(o => { const z = sizeOf(o); return x >= o.x && x < o.x + z.w && y >= o.y && y < o.y + z.h; }) && !m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) && !m.warps.some(w => w.x === x && w.y === y) && !m.npcs.some(n => n !== self && n.x === x && n.y === y);
    const near = (x: number, y: number, self?: any): [number, number] | null => { let best: [number, number] | null = null, bd = 1e9; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i, j); if (d < bd && free(x + i, y + j, self)) { bd = d; best = [x + i, y + j]; } } return best; };
    const went: { a: [number, number]; b: [number, number] }[] = [];   // (two who stood together still stand together: Frank and his dog)
    for (const n of m.npcs) if (full.has(key(n.x, n.y)) || (m.ground[n.y]?.[n.x] === 'r' && !MEANT.has(id + ':' + n.id))) { const pal = went.find(w => Math.abs(w.a[0] - n.x) + Math.abs(w.a[1] - n.y) < 2), q = pal ? near(pal.b[0], pal.b[1], n) : near(n.x, n.y, n); if (!q) continue; went.push({ a: [n.x, n.y], b: q }); moved.push(`${id} ${n.id} ${n.x},${n.y} -> ${q}`); [n.x, n.y] = q; }
    for (const [k, v] of STEPPED[id] || []) if (full.has(key(v[0], v[1])) || m.ground[v[1]]?.[v[0]] === 'r') { const q = near(v[0], v[1]); if (q) STEPPED[id].set(k, q); }
  }
  (window as any).__settled = moved;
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

// ------------------------------------------------------------------ one city, one set of streets
/** where every area lies in the city, in tiles from its top left corner (worldmap.ts, `layout`) */
export interface Spot { id: string; x: number; y: number; w: number; h: number }
/** tiles that used to be pavement and are street now -> the nearest pavement. Story code keeps its old places; people who'd stand in the road step back */
const STEPPED: Record<string, Map<string, [number, number]>> = {};
/** who stood in the road on purpose, before the streets got wider */
const MEANT = new Set<string>();
export const offRoad = (map: string, x: number, y: number): [number, number] => STEPPED[map]?.get(x + ',' + y) || [x, y];
/** Every street of the city, seen as one line across all the areas it runs through, gets the same width, the same edges and the same lanes everywhere, so a car can
 *  follow it from one end of town to the other. It takes the pavement, and where houses turn their back or their side to it a strip of the house. Nothing moves. */
export function openUp(maps: Record<string, MapDef>, spots: Spot[], sizeOf: (o: any) => { w: number; h: number }) {
  type Band = { dir: 'h' | 'v'; a0: number; a1: number; lo: number; hi: number; bad?: number[]; rs: { m: string; r: any; s: Spot }[] };
  for (const id in maps) for (const n of maps[id].npcs) if (maps[id].ground[n.y]?.[n.x] === 'r') MEANT.add(id + ':' + n.id);
  const log: string[] = [], FIX = new Set(['gate', 'pumps', 'pump', 'kiosk', 'traincar', 'rails', 'boat', 'crane', 'container', 'lighthouse', 'ladder', 'telescope', 'bleachers', 'pailou']), PAVE = 'sp.,d"un';
  const spotOf = (x: number, y: number) => spots.find(s => x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h);
  const bands: Band[] = []; for (const s of spots) for (const r of maps[s.id].roads || []) { const h = r.dir === 'h', a0 = (h ? s.y + r.y : s.x + r.x), a1 = a0 + (h ? r.h : r.w) - 1, lo = h ? s.x + r.x : s.y + r.y, hi = lo + (h ? r.w : r.h) - 1; if (hi - lo < 3 && a1 - a0 > hi - lo) continue; bands.push({ dir: r.dir as any, a0, a1, lo, hi, rs: [{ m: s.id, r, s }] }); }
  for (let again = true; again;) { again = false; out: for (let i = 0; i < bands.length; i++) for (let j = i + 1; j < bands.length; j++) { const a = bands[i], b = bands[j]; if (a.dir !== b.dir || a.lo > b.hi + 2 || b.lo > a.hi + 2 || a.a0 > b.a1 - 1 || b.a0 > a.a1 - 1) continue; a.a0 = Math.min(a.a0, b.a0); a.a1 = Math.max(a.a1, b.a1); a.lo = Math.min(a.lo, b.lo); a.hi = Math.max(a.hi, b.hi); a.rs.push(...b.rs); bands.splice(j, 1); again = true; break out; } }
  /** what it would take to turn line k of a street into road. s = away from the street */
  const look = (B: Band, k: number, s: number) => {
    const h = B.dir === 'h', trims: [any, MapDef][] = [], objs: [any, MapDef][] = []; let cost = 0;
    const cut = (m: MapDef, x: number, y: number, deep: number): string => {   // a house in the way: only its back or its side, never its front, never its door
      const b = m.blds.find(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h) as any; if (!b) return ''; const side = h ? (s > 0 ? y - b.y : -1) : s > 0 ? x - b.x : b.x + b.w - 1 - x; if (side !== deep) return 'front ' + m.id + ' ' + x + ',' + y; const d = b.door ?? Math.floor(b.w / 2);
      if (h ? b.h - deep - 1 < 3 : b.w - deep - 1 < 4 || (s > 0 ? d - deep - 1 < 1 : d > b.w - deep - 3)) return 'small ' + m.id + ' ' + b.x + ',' + b.y; const t = trims.find(q => q[0] === b); if (!t) { trims.push([b, m]); b._n = 0; cost += 0.5; } b._n = Math.max(b._n, deep + 1); return '';
    };
    for (let i = B.lo; i <= B.hi; i++) {
      const X = h ? i : k, Y = h ? k : i, sp = spotOf(X, Y); if (!sp) return { bad: 'edge' }; const m = maps[sp.id], x = X - sp.x, y = Y - sp.y, ch = m.ground[y][x]; if (ch === 'r') continue; if (!PAVE.includes(ch)) return { bad: `ground ${ch} ${sp.id} ${x},${y}` };
      const c1 = cut(m, x, y, 0); if (c1) return { bad: c1 }; const inB = m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
      if (m.warps.some(w => w.x === x && w.y === y && maps[w.to]?.indoor)) return { bad: `door ${sp.id} ${x},${y}` };
      const X2 = X + (h ? 0 : s), Y2 = Y + (h ? s : 0), s2 = spotOf(X2, Y2); if (s2) { const m2 = maps[s2.id], x2 = X2 - s2.x, y2 = Y2 - s2.y, c2 = cut(m2, x2, y2, inB && m2 === m ? 1 : 0); if (c2) return { bad: 'behind ' + c2 }; }
      for (const o of m.objs as any[]) { const z = sizeOf(o); if (x < o.x || x >= o.x + z.w || y < o.y || y >= o.y + z.h || objs.some(q => q[0] === o)) continue; if (o.t === 'railing') continue; if (FIX.has(o.t)) return { bad: `${o.t} ${sp.id} ${x},${y}` }; objs.push([o, m]); cost++; }
    }
    return { bad: '', trims, objs, cost };
  };
  // a hedge or a fence is a row: every piece takes one step back and nothing else, and what stands behind it (a bench, a table, whoever sits there) takes the same step, so that the place still looks like itself
  const ROW = new Set(['hedge', 'fence']);
  const back = (m: MapDef, o: any, dx: number, dy: number): boolean => {
    if (m.objs.some(p => p !== o && p.t === o.t && p.x === o.x + dx && p.y === o.y + dy)) { m.objs = m.objs.filter(p => p !== o); return true; }   // (the corner: there's a piece there already)
    const go = new Set<any>([o]), todo: any[] = [o]; const area = (q: any) => { const z = q.t ? sizeOf(q) : { w: 1, h: 1 }; return { x: q.x, y: q.y, w: z.w, h: z.h + (q.t === 'bench' ? 1 : 0) }; }, over = (a: any, b: any) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    while (todo.length) { if (go.size > 12) return false; const q = todo.pop(), a = area(q); a.x += dx; a.y += dy; const solid = q.t ? sizeOf(q) : { w: 1, h: 1 };
      for (let j = 0; j < solid.h; j++) for (let i = 0; i < solid.w; i++) { const x = a.x + i, y = a.y + j; if (!PAVE.includes(m.ground[y]?.[x] || 'X') || m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) || m.warps.some(w => w.x === x && w.y === y)) return false; }
      for (const p of [...m.objs, ...m.npcs] as any[]) if (!go.has(p) && p.t !== 'ladder' && p.t !== 'manhole' && over(a, area(p))) { go.add(p); todo.push(p); } }
    for (const q of go) { if (!q.t) (STEPPED[m.id] ||= new Map()).set(q.x + ',' + q.y, [q.x + dx, q.y + dy]); q.x += dx; q.y += dy; } return true;
  };
  const pave = (m: MapDef, x: number, y: number) => { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => m.ground[y + b]?.[x + a]).find(c => c && 'sp'.includes(c)); return n || 's'; };
  for (const B of bands.sort((a, b) => (b.hi - b.lo) - (a.hi - a.lo))) {
    const h = B.dir === 'h', w0 = B.a1 - B.a0 + 1, want = w0 >= 6 ? 7 : 5, why: string[] = [];
    const take = (k: number, s: number, q: any) => {
      for (const [b, m] of q.trims) { const n = b._n; delete b._n; if (h) { for (let j = 0; j < n; j++) for (let i = 0; i < b.w; i++) m.ground[b.y + j][b.x + i] = 's'; b.y += n; b.h -= n; } else { for (let j = 0; j < b.h; j++) for (let i = 0; i < n; i++) m.ground[b.y + j][s > 0 ? b.x + i : b.x + b.w - 1 - i] = 's'; if (b.door === undefined) b.door = Math.floor(b.w / 2); if (s > 0) { b.x += n; b.door -= n; } b.w -= n; } }
      for (let i = B.lo; i <= B.hi; i++) { const X = h ? i : k, Y = h ? k : i, sp = spotOf(X, Y)!, m = maps[sp.id], x = X - sp.x, y = Y - sp.y; if (m.ground[y][x] === 'r') continue; m.ground[y][x] = 'r'; const T1 = STEPPED[sp.id] ||= new Map(), t: [number, number] = [x + (h ? 0 : s), y + (h ? s : 0)]; T1.set(x + ',' + y, t); for (const [kk, v] of T1) if (v[0] === x && v[1] === y) T1.set(kk, t); for (const n of m.npcs) if (n.x === x && n.y === y) { [n.x, n.y] = t; } void pave; }
      for (const [o, m] of q.objs) {
        if (ROW.has(o.t) && back(m, o, h ? 0 : s, h ? s : 0)) continue;
        const z = sizeOf(o), fits = (nx: number, ny: number) => { for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) { const x = nx + i, y = ny + j; if (x < 0 || y < 0 || x >= m.w || y >= m.h || !PAVE.includes(m.ground[y][x]) || m.blds.some((b: any) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) || m.warps.some((w: any) => w.x === x && w.y === y) || m.npcs.some((n: any) => n.x === x && n.y === y) || m.objs.some((p: any) => { if (p === o) return false; const t = sizeOf(p); return x >= p.x && x < p.x + t.w && y >= p.y && y < p.y + t.h; })) return false; } return true; };
        let ok = false; for (let d = 1; d <= (o.t === 'fence' ? 1 : 4) && !ok; d++) for (const e of o.t === 'fence' ? [0] : [0, 1, -1, 2, -2, ...(o.id || o.text ? [3, -3, 4, -4, 5, -5] : [])]) { const nx = o.x + (h ? e : s * d), ny = o.y + (h ? s * d : e); if (fits(nx, ny)) { o.x = nx; o.y = ny; ok = true; break; } } if (!ok) { m.objs = m.objs.filter((p: any) => p !== o); log.push(`dropped ${o.t}${o.id ? '#' + o.id : ''} ${m.id} ${o.x},${o.y}`); }
      }
      if (s > 0) B.a1 = k; else B.a0 = k;
    };
    // first the same width everywhere along the street, then wider
    for (let k = B.a0; k <= B.a1; k++) { const q = look(B, k, k - B.a0 < (B.a1 - B.a0) / 2 ? -1 : 1) as any; if (q.bad) { const q2 = look(B, k, k - B.a0 < (B.a1 - B.a0) / 2 ? 1 : -1) as any; if (q2.bad) { why.push(`line ${k}: ${q.bad} / ${q2.bad}`); (B.bad = B.bad || []).push(k); continue; } take2(k, 1, q2); } else take2(k, k - B.a0 < (B.a1 - B.a0) / 2 ? -1 : 1, q); }
    function take2(k: number, s: number, q: any) { const a0 = B.a0, a1 = B.a1; take(k, s, q); B.a0 = a0; B.a1 = a1; }
    while (B.a1 - B.a0 + 1 < want) { const A = look(B, B.a1 + 1, 1) as any, Z = look(B, B.a0 - 1, -1) as any; if (A.bad && Z.bad) { why.push(A.bad + ' / ' + Z.bad); break; } const far = !A.bad && (Z.bad || A.cost <= Z.cost); take(far ? B.a1 + 1 : B.a0 - 1, far ? 1 : -1, far ? A : Z); }
    // the road pieces, the zebras, the ways out and the lanes follow
    // a line that couldn't be road everywhere stays road where it is, but nobody drives on it: the lanes keep to what's free from one end to the other
    const A0 = B.a0, A1 = B.a1; while (B.bad?.includes(B.a0) && B.a1 - B.a0 > 2) B.a0++; while (B.bad?.includes(B.a1) && B.a1 - B.a0 > 2) B.a1--;
    const W = B.a1 - B.a0 + 1; log.push(`${B.dir} ${B.lo}-${B.hi}: ${w0} -> ${W} [${B.a0}-${B.a1}] ${[...new Set(B.rs.map(q => q.m))].join(',')} ${why.join('; ')}`);
    for (const { m: id, r, s } of B.rs) { const m = maps[id], o = h ? s.y : s.x, whole = (k: number) => { for (let i = h ? r.x : r.y, n = i + (h ? r.w : r.h); i < n; i++) if ((h ? m.ground[k]?.[i] : m.ground[i]?.[k]) !== 'r') return false; return true; }; let a = Math.max(A0, o) - o, b = Math.min(A1, o + (h ? s.h : s.w) - 1) - o; while (b - a > 2 && !whole(a)) a++; while (b - a > 2 && !whole(b)) b--;
      for (const c of m.crossings) { const c0 = h ? c.y : c.x, c1 = c0 + (h ? c.h : c.w) - 1, l0 = h ? c.x : c.y, l1 = l0 + (h ? c.w : c.h) - 1, r0 = h ? r.x : r.y, r1 = r0 + (h ? r.w : r.h) - 1, ro = h ? r.y : r.x, rn = ro + (h ? r.h : r.w) - 1; if (l1 < r0 || l0 > r1 || c0 > ro || c1 < rn) continue; if (h) { c.y = a; c.h = b - a + 1; } else { c.x = a; c.w = b - a + 1; } }
      if (h) { r.y = a; r.h = b - a + 1; } else { r.x = a; r.w = b - a + 1; } r.mid = (B.a0 + B.a1 + 1) / 2 - o; r.wide = W; }
    // lanes: down / left on the near side, up / right on the far side; the boulevard has two each way
    const at = W >= 6 ? [W / 8, W * 3 / 8, W * 5 / 8, W * 7 / 8] : [W / 4, W * 3 / 4], dirs = h ? ['left', 'right'] : ['down', 'up'];
    for (const s of spots) { const m = maps[s.id] as any, o = h ? s.y : s.x, L = h ? s.x : s.y, len = h ? s.w : s.h; if (B.lo > L + len - 1 || B.hi < L || B.a1 < o || B.a0 > o + (h ? s.h : s.w) - 1 || !B.rs.some(q => q.m === s.id)) continue; const rs = B.rs.filter(q => q.m === s.id), cars = (m.carLanes || []).filter((l: any) => dirs.includes(l.dir) && l.at + o >= B.a0 - 1.2 && l.at + o <= B.a1 + 1.2 && rs.some(q => { const r0 = h ? q.r.x : q.r.y, n = h ? q.r.w : q.r.h; return l.start >= r0 - 8 && l.start <= r0 + n + 8; }) && !(l as any).set);
      const max = (h ? s.h : s.w) - 1, clip = (v: number) => v < -0.6 || v > max + 0.6 ? null : Math.max(0, Math.min(max, v));   // (a street right on the border belongs to both sides)
      m.lanes = m.lanes || []; at.forEach((c, i) => { const v = clip(B.a0 - o + c - 0.5); if (v !== null) m.lanes.push({ dir: dirs[i < at.length / 2 ? 0 : 1], at: v }); });
      for (const l of cars) { const half = l.dir === dirs[0] ? 0 : at.length / 2, i = half + (at.length > 2 ? (cars.filter((q: any) => q.dir === l.dir).indexOf(l) % 2) : 0); const v = clip(B.a0 - o + at[i] - 0.5); if (v !== null) l.at = v; l.set = 1; } }
  }
  for (const id in maps) for (const l of (maps[id] as any).carLanes || []) delete l.set;
  // a street that stops a step short of the next one, for no better reason than a border: the last bit of pavement goes
  for (const B of bands) if (B.dir === 'v') for (const s of [-1, 1]) {
    const from = s < 0 ? B.lo - 1 : B.hi + 1; let n = 0, ok = false; const at = (x: number, y: number) => { const q = spotOf(x, y); return q ? maps[q.id].ground[y - q.y][x - q.x] : ''; };
    for (; n < 3 && !ok; n++) { let r = 0, p = 0; for (let x = B.a0; x <= B.a1; x++) { const c = at(x, from + s * n); if (c === 'r') r++; else if (c && 'sp'.includes(c) && !maps[spotOf(x, from + s * n)!.id].blds.some(b => { const q = spotOf(x, from + s * n)!; return x - q.x >= b.x && x - q.x < b.x + b.w && from + s * n - q.y >= b.y && from + s * n - q.y < b.y + b.h; })) p++; } if (r === B.a1 - B.a0 + 1) { ok = true; break; } if (p + r < B.a1 - B.a0 + 1) break; } if (!ok || !n) continue;
    for (let k = 0; k < n; k++) for (let x = B.a0; x <= B.a1; x++) { const q = spotOf(x, from + s * k)!, m = maps[q.id], X = x - q.x, Y = from + s * k - q.y; m.ground[Y][X] = 'r'; m.objs = m.objs.filter((o: any) => { const z = sizeOf(o); return !(X >= o.x && X < o.x + z.w && Y >= o.y && Y < o.y + z.h) || o.t === 'ladder'; }); for (const e of m.npcs) if (e.x === X && e.y === Y) { const free = (a: number) => a >= 0 && a < m.w && !(a + q.x >= B.a0 && a + q.x <= B.a1); for (let d = 1; d < 8; d++) { const a = [X + d, X - d].find(free); if (a !== undefined) { (STEPPED[q.id] ||= new Map()).set(X + ',' + Y, [a, Y]); e.x = a; break; } } } }
    const L = new Set<string>(); for (let k = 0; k < n; k++) for (let x = B.a0; x <= B.a1; x++) L.add(spotOf(x, from + s * k)!.id);
    for (const id of L) { const q = spots.find(z => z.id === id)!, m = maps[id] as any, a = Math.max(B.a0, q.x) - q.x, b = Math.min(B.a1, q.x + q.w - 1) - q.x, y0 = Math.max(q.y, s < 0 ? from - n + 1 : from), y1 = Math.min(q.y + q.h - 1, s < 0 ? from : from + n - 1), W = B.a1 - B.a0 + 1; m.roads.push({ x: a, y: y0 - q.y, w: b - a + 1, h: y1 - y0 + 1, dir: 'v', mid: (B.a0 + B.a1 + 1) / 2 - q.x, wide: W }); [W / 4, W * 3 / 4].forEach((c, i) => { const v = B.a0 - q.x + c - 0.5; if (v > -0.6 && v < q.w - 0.4) { m.lanes = m.lanes || []; m.lanes.push({ dir: i ? 'up' : 'down', at: Math.max(0, Math.min(q.w - 1, v)) }); } }); }
    // the way over the border
    for (let x = B.a0; x <= B.a1; x++) { const p = spotOf(x, s < 0 ? B.lo : B.hi)!, q = spotOf(x, from)!; if (p.id === q.id) continue; const X = x - p.x, Y = (s < 0 ? B.lo : B.hi) - p.y, X2 = x - q.x, Y2 = from - q.y, d = s < 0 ? 'up' : 'down', e = s < 0 ? 'down' : 'up'; maps[p.id].warps.push({ x: X, y: Y, dir: d as any, to: q.id, tx: X2, ty: Y2, face: d as any }); maps[q.id].warps.push({ x: X2, y: Y2, dir: e as any, to: p.id, tx: X, ty: Y, face: e as any }); }
    log.push(`joined v ${B.a0}-${B.a1} at ${from} (${[...L].join(',')})`);
  }
  // the ways out of an area are as wide as the street that leaves by them
  for (const id in maps) { const d = maps[id]; if (d.indoor) continue; for (const w of [...d.warps]) { if (maps[w.to]?.indoor) continue; const v = w.dir === 'left' || w.dir === 'right'; for (const s of [-1, 1]) for (let q = 1; q <= 3; q++) { const x = v ? w.x : w.x + s * q, y = v ? w.y + s * q : w.y, tx = v ? w.tx : w.tx + s * q, ty = v ? w.ty + s * q : w.ty; if (d.ground[y]?.[x] !== 'r' || maps[w.to].ground[ty]?.[tx] !== 'r') break; if (!d.warps.some(e => e.x === x && e.y === y && e.dir === w.dir)) d.warps.push({ ...w, x, y, tx, ty }); } } }
  (window as any).__open = log;
}
