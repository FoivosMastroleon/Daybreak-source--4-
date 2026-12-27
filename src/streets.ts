// Street furniture that helps you find your way: red-and-white construction barriers where a street runs off the
// edge of the map without leading anywhere, and a bus stop in every area (the bus goes everywhere now).
import type { MapDef } from './maps';
import { OBJ, doorTile } from './gfx';

type SizeOf = (o: any) => { w: number; h: number };
export interface BusStop { x: number; y: number; ax: number; ay: number }
export interface Barricade { x0: number; y0: number; x1: number; y1: number; side: 'T' | 'B' | 'L' | 'R' }

function solidGrid(m: MapDef, sizeOf: SizeOf) {
  const W = m.w, H = m.h, s = new Uint8Array(W * H);
  for (const b of m.blds) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const x = b.x + i, y = b.y + j; if (x < W && y < H) s[y * W + x] = 1; }
  for (const o of m.objs) { const z = sizeOf(o); if (!OBJ[o.t]?.solid && o.t !== 'ladder' && o.t !== 'streetsign') continue; for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) { const x = o.x + i, y = o.y + j; if (x >= 0 && y >= 0 && x < W && y < H) s[y * W + x] = 1; } }
  for (const n of m.npcs) if (n.x >= 0 && n.y >= 0 && n.x < W && n.y < H) s[n.y * W + n.x] = 1;
  return s;
}

/** barriers across every road (and its pavements) that reaches a map edge with no exit on it */
export function addBarriers(maps: Record<string, MapDef>, sizeOf: SizeOf) {
  for (const [, m] of Object.entries(maps)) {
    if (m.indoor) continue;
    const W = m.w, H = m.h, out: Barricade[] = [];
    const g = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? 'X' : m.ground[y][x];
    const inBld = (x: number, y: number) => m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
    const warpAt = (x: number, y: number) => m.warps.some(w => w.x === x && w.y === y) || (m.ladders || []).some(l => l.x === x && l.y === y);   // (a ladder is a way in too: never block it)
    const roadAlong = (side: string, x: number, y: number) => m.roads.some(r => (side === 'T' || side === 'B') ? r.dir === 'h' && y >= r.y && y < r.y + r.h && x >= r.x && x < r.x + r.w : r.dir === 'v' && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    for (const r of m.roads) {
      const ends: ('T' | 'B' | 'L' | 'R')[] = [];
      if (r.dir === 'v') { if (r.y === 0) ends.push('T'); if (r.y + r.h >= H) ends.push('B'); }
      else { if (r.x === 0) ends.push('L'); if (r.x + r.w >= W) ends.push('R'); }
      for (const side of ends) {
        const vert = side === 'T' || side === 'B';
        const fixed = side === 'T' ? 0 : side === 'B' ? H - 1 : side === 'L' ? 0 : W - 1;
        const a0 = vert ? r.x : r.y, a1 = vert ? r.x + r.w - 1 : r.y + r.h - 1;
        const at = (a: number): [number, number] => vert ? [a, fixed] : [fixed, a];
        // a street that leads somewhere (an exit on any of its tiles), or a road that runs along this edge: leave it
        let open = false; for (let a = a0 - 1; a <= a1 + 1; a++) if (warpAt(...at(a))) open = true;
        if (open || roadAlong(side, ...at(a0)) || roadAlong(side, ...at(a1))) continue;
        // the pavements on either side, up to the first wall
        let lo = a0, hi = a1;
        while (lo - a0 > -3 && 'sp,.'.includes(g(...at(lo - 1))) && !inBld(...at(lo - 1)) && !warpAt(...at(lo - 1))) lo--;
        while (hi - a1 < 3 && 'sp,.'.includes(g(...at(hi + 1))) && !inBld(...at(hi + 1)) && !warpAt(...at(hi + 1))) hi++;
        // pull back one tile so it reads as a barrier, not a crop
        const mid = Math.round((a0 + a1) / 2);
        for (let a = lo; a <= hi; a++) {
          const [x, y] = at(a); const X = x, Y = y;
          m.objs = m.objs.filter(o => { if (o.t === 'barrier') return true; const z = sizeOf(o); return !(X >= o.x && X < o.x + z.w && Y >= o.y && Y < o.y + z.h) || OBJ[o.t]?.solid === false && o.t !== 'streetsign'; });
          m.objs.push({ t: 'barrier', x: X, y: Y, v: a === mid || a === lo || a === hi ? 1 : 0, c: vert ? undefined : 'v' } as any);
        }
        const [x0, y0] = at(lo), [x1, y1] = at(hi);
        out.push({ x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), side });
      }
    }
    (m as any).barricades = out;
  }
}

/** one bus stop per outdoor area: keep the ones the map already has, otherwise find a clear 2-tile kerb spot */
export function addBusStops(maps: Record<string, MapDef>, sizeOf: SizeOf) {
  for (const [, m] of Object.entries(maps)) {
    if (m.indoor) continue;
    const W = m.w, H = m.h, solid = solidGrid(m, sizeOf);
    const g = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? 'X' : m.ground[y][x];
    const doors = m.blds.map(b => doorTile(b));
    let paved = false;
    const free = (x: number, y: number) => x >= 1 && y >= 1 && x < W - 1 && y < H - 1 && !solid[y * W + x] && (g(x, y) === 's' || (paved && g(x, y) === 'p'));
    const nearThing = (x: number, y: number, r: number) => m.warps.some(w => Math.abs(w.x - x) + Math.abs(w.y - y) <= r) || doors.some(d => Math.abs(d.x - x) <= 1 && Math.abs(d.y - y) <= 2) || (m.ladders || []).some(l => Math.abs(l.x - x) + Math.abs(l.y - y) <= 2);
    const arrival = (x: number, y: number) => { for (const [ax, ay] of [[x - 1, y], [x + 2, y], [x, y - 1], [x + 1, y - 1], [x, y + 1]]) if (free(ax, ay) && !nearThing(ax, ay, 0)) return { ax, ay }; return null; };
    const have = m.objs.find(o => o.t === 'busstop');
    if (have) { solid[have.y * W + have.x] = 0; solid[have.y * W + have.x + 1] = 0; const a = arrival(have.x, have.y) || { ax: have.x - 1, ay: have.y }; (m as any).bus = { x: have.x, y: have.y, ...a } as BusStop; continue; }
    let best: BusStop | null = null, bs = 1e9;
    for (const q of [false, true]) { if (best) break; paved = q;   // (the pavement first, then the paving stones of a square)
    for (let y = 1; y < H - 2; y++) for (let x = 1; x < W - 2; x++) {
      if (!free(x, y) || !free(x + 1, y)) continue;
      const south = g(x, y + 1) === 'r' && g(x + 1, y + 1) === 'r', north = g(x, y - 1) === 'r' && g(x + 1, y - 1) === 'r';
      if (!south && !north) continue;                                          // facing the road
      if (nearThing(x, y, 2) || nearThing(x + 1, y, 2)) continue;
      if ((m as any).barricades?.some((b: Barricade) => x >= b.x0 - 4 && x <= b.x1 + 4 && y >= b.y0 - 4 && y <= b.y1 + 4)) continue;
      const a = arrival(x, y); if (!a) continue;
      const sc = Math.abs(x + 1 - W / 2) + Math.abs(y - H / 2) * 1.3;
      if (sc < bs) { bs = sc; best = { x, y, ...a, v: south ? 0 : 1 } as any; }
    }
    // streets that only run north-south: a stop standing along the kerb
    if (!best) for (let y = 1; y < H - 2; y++) for (let x = 1; x < W - 1; x++) {
      if (!free(x, y) || !free(x, y + 1)) continue;
      const east = g(x + 1, y) === 'r' && g(x + 1, y + 1) === 'r', west = g(x - 1, y) === 'r' && g(x - 1, y + 1) === 'r';
      if (!east && !west) continue;
      if (nearThing(x, y, 2) || nearThing(x, y + 1, 2)) continue;
      if ((m as any).barricades?.some((b: Barricade) => x >= b.x0 - 4 && x <= b.x1 + 4 && y >= b.y0 - 4 && y <= b.y1 + 4)) continue;
      let a: { ax: number; ay: number } | null = null;
      for (const [ax, ay] of [[x, y - 1], [x, y + 2], [east ? x - 1 : x + 1, y]]) if (!a && free(ax, ay) && !nearThing(ax, ay, 0)) a = { ax, ay };
      if (!a) continue;
      const sc = Math.abs(x - W / 2) + Math.abs(y - H / 2) * 1.3;
      if (sc < bs) { bs = sc; best = { x, y, ...a, v: east ? 2 : 3, tall: 1 } as any; }
    }
    }
    if (!best) continue;
    m.objs.push({ t: 'busstop', x: best.x, y: best.y, v: (best as any).v, ...((best as any).tall ? { w: 1, h: 2 } : {}) } as any);
    (m as any).bus = best;
  }
}

// ---------------- street-name plates and exit signs ----------------
export interface Exit { to: string; name: string; side: 'L' | 'R' | 'T' | 'B'; x0: number; y0: number; x1: number; y1: number; cx: number; cy: number }
const ARROW: Record<string, string> = { L: '\u2190', R: '\u2192', T: '\u2191', B: '\u2193' };
export const pretty = (n: string) => n.split(' ').map(w => /^\d/.test(w) ? w : w[0] + w.slice(1).toLowerCase()).join(' ');

/** take every street sign off the maps before the clean-up passes shuffle them; placeSigns puts them back properly */
export function stashSigns(maps: Record<string, MapDef>) {
  for (const m of Object.values(maps)) {
    if (m.indoor) continue;
    const keep = m.objs.filter(o => o.t === 'streetsign' && o.text && (o.v !== 1 || /THE MAP/.test(o.text)));
    (m as any).signsWanted = keep.map(o => ({ ...o }));
    m.objs = m.objs.filter(o => o.t !== 'streetsign');
  }
}

/** where each street leaves the map, and to which area */
export function findExits(maps: Record<string, MapDef>) {
  for (const m of Object.values(maps)) {
    if (m.indoor) continue;
    const W = m.w, H = m.h, out: Exit[] = [];
    const side = (w: { x: number; y: number; dir: string }) => w.x === 0 && w.dir === 'left' ? 'L' : w.x === W - 1 && w.dir === 'right' ? 'R' : w.y === 0 && w.dir === 'up' ? 'T' : w.y === H - 1 && w.dir === 'down' ? 'B' : null;
    const ws = [...m.warps].sort((a, b) => (a.x - b.x) || (a.y - b.y));
    for (const w of ws) {
      const s = side(w), to = maps[w.to]; if (!s || !to || to.indoor) continue;
      const along = s === 'L' || s === 'R' ? w.y : w.x;
      const g = out.find(e => e.to === w.to && e.side === s && ((s === 'L' || s === 'R') ? w.y >= e.y0 - 1 && w.y <= e.y1 + 1 : w.x >= e.x0 - 1 && w.x <= e.x1 + 1));
      if (g) { g.x0 = Math.min(g.x0, w.x); g.x1 = Math.max(g.x1, w.x); g.y0 = Math.min(g.y0, w.y); g.y1 = Math.max(g.y1, w.y); }
      else out.push({ to: w.to, name: to.name, side: s, x0: w.x, x1: w.x, y0: w.y, y1: w.y, cx: 0, cy: 0 });
      void along;
    }
    for (const e of out) { e.cx = (e.x0 + e.x1) / 2; e.cy = (e.y0 + e.y1) / 2; }
    (m as any).exits = out;
  }
}

/** street-name plates back near where they were meant to be (on the pavement, by the kerb, clear of doors and
 *  exits), plus a green sign at every street exit saying where it goes */
export function placeSigns(maps: Record<string, MapDef>, sizeOf: SizeOf) {
  findExits(maps);
  for (const m of Object.values(maps)) {
    if (m.indoor) continue;
    const W = m.w, H = m.h, solid = solidGrid(m, sizeOf);
    const g = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? 'X' : m.ground[y][x];
    const doors = m.blds.map(b => doorTile(b));
    const busy = new Set<string>();
    for (const o of m.objs) if (['busstop', 'barrier', 'ladder', 'gate', 'vending'].includes(o.t)) { const z = sizeOf(o); for (let j = -1; j <= z.h; j++) for (let i = -1; i <= z.w; i++) busy.add(`${o.x + i},${o.y + j}`); }
    const placed: { x: number; y: number }[] = [];
    const ok = (x: number, y: number) => x >= 1 && y >= 1 && x < W - 1 && y < H - 1 && g(x, y) === 's' && !solid[y * W + x] && !busy.has(`${x},${y}`)
      && !doors.some(d => Math.abs(d.x - x) <= 1 && y >= d.y - 1 && y <= d.y + 2)
      && !m.warps.some(w => Math.abs(w.x - x) + Math.abs(w.y - y) <= 1)
      && !placed.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) < 3);
    const kerb = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g(x + a, y + b) === 'r');
    const put = (o: any, x0: number, y0: number, R: number) => {
      let best: [number, number] | null = null, bs = 1e9;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const x = Math.round(x0) + dx, y = Math.round(y0) + dy; if (!ok(x, y)) continue;
        const sc = Math.abs(x - x0) + Math.abs(y - y0) + (kerb(x, y) ? 0 : 2.5);
        if (sc < bs) { bs = sc; best = [x, y]; }
      }
      if (!best) return false;
      o.x = best[0]; o.y = best[1]; m.objs.push(o); placed.push({ x: o.x, y: o.y }); return true;
    };
    // exit signs first: they matter most
    for (const e of ((m as any).exits || []) as Exit[]) {
      const inX = e.side === 'L' ? 2 : e.side === 'R' ? W - 3 : e.cx, inY = e.side === 'T' ? 2 : e.side === 'B' ? H - 3 : e.cy;
      const txt = e.side === 'L' || e.side === 'T' ? `${ARROW[e.side]} ${e.name}` : `${e.name} ${ARROW[e.side]}`;
      // beside the road, on the pavement just past the street's edge
      const ox = e.side === 'T' || e.side === 'B' ? e.x0 - 1 : inX, oy = e.side === 'L' || e.side === 'R' ? e.y0 - 1 : inY;
      put({ t: 'streetsign', text: txt, v: 1 }, ox, oy, 5);
    }
    for (const s of ((m as any).signsWanted || []) as any[]) put(s, s.x, s.y, 5);
  }
}

/** more street lights: along every pavement by the kerb, every ~7 tiles, only where the pavement is wide enough
 *  to walk past (a free tile behind the lamp), clear of doors, exits, ladders, bus stops, signs and other lamps */
export function addLamps(maps: Record<string, MapDef>, sizeOf: SizeOf) {
  for (const m of Object.values(maps)) {
    if (m.indoor) continue;
    const W = m.w, H = m.h, solid = solidGrid(m, sizeOf);
    const g = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? 'X' : m.ground[y][x];
    const doors = m.blds.map(b => doorTile(b));
    const lamps: { x: number; y: number }[] = m.objs.filter(o => o.t === 'lamp').map(o => ({ x: o.x, y: o.y }));
    const near = new Set<string>();
    for (const o of m.objs) if (['busstop', 'barrier', 'ladder', 'streetsign', 'gate', 'vending', 'kiosk', 'bench'].includes(o.t)) { const z = sizeOf(o); for (let j = -1; j <= z.h; j++) for (let i = -1; i <= z.w; i++) near.add(`${o.x + i},${o.y + j}`); }
    const free = (x: number, y: number) => x >= 1 && y >= 1 && x < W - 1 && y < H - 1 && !solid[y * W + x] && 'sp'.includes(g(x, y));
    const walk = (i: number) => !solid[i] && m.ground[(i / W) | 0][i % W] !== 'X';
    const reach = () => {   // size of the largest walkable area (flood fill)
      const seen = new Uint8Array(W * H); let best = 0;
      for (let s0 = 0; s0 < W * H; s0++) { if (seen[s0] || !walk(s0)) continue; let n = 0; const st = [s0]; seen[s0] = 1;
        while (st.length) { const i = st.pop()!; n++; const x = i % W, y = (i / W) | 0;
          for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && !seen[j] && walk(j)) { seen[j] = 1; st.push(j); } }
        best = Math.max(best, n); }
      return best; };
    let base = reach();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (g(x, y) !== 's' || solid[y * W + x] || near.has(`${x},${y}`)) continue;
      // which side is the road, and is there a walkable tile on the other side
      const sides: [number, number, number][] = [[0, 1, 1], [0, -1, 0], [1, 0, 2], [-1, 0, 3]];   // road direction -> lamp arm (v)
      const sd = sides.find(([dx, dy]) => g(x + dx, y + dy) === 'r'); if (!sd) continue;
      if (!free(x - sd[0], y - sd[1])) continue;
      if (doors.some(d => Math.abs(d.x - x) <= 1 && y >= d.y - 1 && y <= d.y + 2)) continue;
      if (m.warps.some(w => Math.abs(w.x - x) + Math.abs(w.y - y) <= 2)) continue;
      if ((m.ladders || []).some(l => Math.abs(l.x - x) + Math.abs(l.y - y) <= 1)) continue;
      if (m.npcs.some(n => Math.abs(n.x - x) + Math.abs(n.y - y) <= 1)) continue;
      if (lamps.some(l => Math.max(Math.abs(l.x - x), Math.abs(l.y - y)) < 7)) continue;
      // never cut a pocket of pavement (or a door) off from the rest of the map
      solid[y * W + x] = 1;
      if (reach() < base - 1) { solid[y * W + x] = 0; continue; }
      base -= 1;
      m.objs.push({ t: 'lamp', x, y, v: sd[2] } as any); lamps.push({ x, y });
    }
  }
}
