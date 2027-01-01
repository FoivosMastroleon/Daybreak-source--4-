// Rooftops: fire-escape ladders on some building fronts, roofs you can walk on, and stashes up there.
import type { MapDef } from './maps';
import { OBJ, facadeRows, doorTile, Bld } from './gfx';

/** roof height in 3D units for a building (its front is facadeRows tall, stretched 1.5x) */
export const roofH = (b: Bld) => facadeRows(b) * 2.25;

export interface Loot { id: string; x: number; y: number; item?: string; h: number }
export interface Ladder { x: number; y: number; h: number; bld: number }

/** what's hidden up there, map by map */
const STASH: Record<string, string[]> = {
  xaravgi: ['coke', 'tiedye', 'lsd', 'kalizoap', 'ecstasy', 'mdma'],   // (new finds go at the end: the numbers in front of them are what old saves remember)
  panorama: ['peyote', 'balaclava', 'mdma'],
  avenue: ['crewhood', 'coke', 'lsd', 'ecstasy'],
  kormazSt: ['peyote'],
  petarSt: ['kalizoap'],
  kritisSt: ['lsd'],
  paliatzi: ['kalizoap', 'coke'],
  lantern: ['coke', 'lsd', 'ecstasy'], hollow: ['peyote'], overlook: ['coke', 'coke', 'mdma'], stadium: ['kalizoap', 'lsd', 'coke', 'ecstasy'], rustworks: ['gasmask', 'peyote'], canal: ['lsd', 'kalizoap', 'mdma'], harbor: ['coke', 'peyote'],
};
/** how many ladders each street gets (one stash slot per ladder roof) */
const LADDERS: Record<string, number> = { xaravgi: 8, avenue: 5, panorama: 3, kormazSt: 2, petarSt: 2, kritisSt: 2, paliatzi: 3, lantern: 3, hollow: 1, overlook: 3, stadium: 4, rustworks: 2, canal: 3, harbor: 3 };
/** what can turn up on a roof on any given day */
export const ROOF_POOL = ['lsd', 'lsd', 'peyote', 'peyote', 'coke', 'mdma', 'mdma', 'ecstasy', 'ecstasy', 'kalizoap', 'kalizoap', 'tiedye', 'crewhood', 'balaclava', 'gasmask', 'rave', 'crown', 'bandana', 'cola', 'freddo'];
/** what's on this roof right now: the one-time find first, then something new most days */
export function lootNow(flag: (k: string) => any, day: number, l: Loot): { item: string; key: string } | null {
  if (l.item && !flag('loot_' + l.id)) return { item: l.item, key: 'loot_' + l.id };
  const r = (hash(l.id + '@' + day) % 1000) / 1000; if (r > 0.65) return null;
  const key = 'loot_' + l.id + '_d' + day; if (flag(key)) return null;
  return { item: ROOF_POOL[hash('i' + l.id + day) % ROOF_POOL.length], key };
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export function addRoofs(maps: Record<string, MapDef>, sizeOf: (o: any) => { w: number; h: number }) {
  for (const [id, m] of Object.entries(maps)) {
    if (m.indoor || !STASH[id]) continue;
    const want = STASH[id], W = m.w, H = m.h, nLad = Math.max(want.length, LADDERS[id] || 0);
    const solid = new Uint8Array(W * H);
    for (const b of m.blds) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) solid[(b.y + j) * W + b.x + i] = 1;
    for (const o of m.objs) { if (!OBJ[o.t]?.solid) continue; const z = sizeOf(o); for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) { const k = (o.y + j) * W + o.x + i; if (k >= 0 && k < W * H) solid[k] = 1; } }
    const ok = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !solid[y * W + x] && !'rXW'.includes(m.ground[y][x]) && !m.warps.some(w => Math.abs(w.x - x) + Math.abs(w.y - y) < 2);
    const cands: { b: Bld; bi: number; x: number; y: number; k: number }[] = [];
    m.blds.forEach((b, bi) => {
      if (b.w < 3) return;
      const d = doorTile(b), y = b.y + b.h;
      for (const x of [b.x, b.x + b.w - 1, b.x + 1, b.x + b.w - 2]) if (Math.abs(x - d.x) > 1 && ok(x, y)) { cands.push({ b, bi, x, y, k: hash(id + bi) }); break; }
    });
    cands.sort((a, c) => a.k - c.k);
    const pick = cands.slice(0, nLad);
    m.ladders = []; m.loot = [];
    pick.forEach((c, i) => {
      const h = roofH(c.b);
      m.ladders!.push({ x: c.x, y: c.y, h, bld: c.bi, out: c.b.kind === 'shop' || c.b.kind === 'house' ? 2.2 : 0 } as any);
      m.objs.push({ t: 'ladder', x: c.x, y: c.y, v: Math.round(h * 100), c: c.b.kind === 'shop' || c.b.kind === 'house' ? 'shop' : undefined });
      // the stash goes on the far side of that roof
      const far = c.x === c.b.x ? c.b.x + c.b.w - 2 : c.b.x + 1;
      m.loot!.push({ id: `${id}:${i}`, x: Math.max(c.b.x, Math.min(c.b.x + c.b.w - 1, far)), y: c.b.y + Math.max(0, Math.floor(c.b.h / 2) - 1), item: want[i], h });   // item: a one-time find (the extra roofs only get the daily ones)
    });
  }
}

/** street-name plates never stand in front of a way in: doors, map exits, park gates, ladders */
export function clearEntrances(maps: Record<string, MapDef>, sizeOf: (o: any) => { w: number; h: number }) {
  const moved: string[] = [];
  for (const [id, m] of Object.entries(maps)) {
    if (m.indoor) continue;
    const W = m.w, H = m.h, ent: [number, number][] = [];
    for (const w of m.warps) ent.push([w.x, w.y]);
    for (const b of m.blds) { const d = doorTile(b); ent.push([d.x, d.y], [d.x, d.y + 1], [d.x, d.y + 2]); }
    for (const o of m.objs) { if (o.t === 'ladder') ent.push([o.x, o.y]); if (o.t === 'gate') { const z = sizeOf(o); for (let j = -2; j <= z.h + 1; j++) for (let i = -2; i <= z.w + 1; i++) ent.push([o.x + i, o.y + j]); } }
    const near = (x: number, y: number) => ent.some(([ex, ey]) => Math.abs(ex - x) <= 1 && Math.abs(ey - y) <= 1);
    const solid = new Set<string>();
    for (const b of m.blds) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) solid.add(`${b.x + i},${b.y + j}`);
    for (const o of m.objs) { if (!OBJ[o.t]?.solid) continue; const z = sizeOf(o); for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) solid.add(`${o.x + i},${o.y + j}`); }
    for (const n of m.npcs) solid.add(`${n.x},${n.y}`);
    const gone = new Set<any>();
    for (const o of m.objs) {
      // and they stand on the pavement, never inside a park or a lawn
      if (o.t !== 'streetsign' || (!near(o.x, o.y) && m.ground[o.y][o.x] === 's')) continue;
      const orig = `${o.x},${o.y}`; solid.delete(orig);
      const okAt = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && m.ground[y][x] === 's' && !solid.has(`${x},${y}`) && !near(x, y) && !m.warps.some(w => w.x === x && w.y === y);
      let best: [number, number] | null = null;
      for (let r = 1; r <= 10 && !best; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (!best && okAt(o.x + dx, o.y + dy)) best = [o.x + dx, o.y + dy];
      if (best) { o.x = best[0]; o.y = best[1]; moved.push(`${id} ${o.text} ${orig}->${o.x},${o.y}`); } else { gone.add(o); moved.push(`${id} ${o.text} ${orig} removed`); }
      solid.add(`${o.x},${o.y}`);
    }
    if (gone.size) m.objs = m.objs.filter(o => !gone.has(o));
  }
  (globalThis as any).__signsMoved = moved;
}

/** what stands on each roof (one tile = one obstacle): shared by the walking rules and the 3D models.
 *  Every other roof tile stays reachable from the ladder, and stashes and ladder tops stay clear. */
export interface RoofItem { t: string; x: number; y: number; w?: number; s: number; solid: boolean; b: Bld }
const itemCache = new WeakMap<MapDef, RoofItem[]>();
export function roofItems(m: MapDef): RoofItem[] {
  if (itemCache.has(m)) return itemCache.get(m)!;
  const out: RoofItem[] = [];
  if (!m.indoor) m.blds.forEach((b, bi) => {
    const lad = (m.ladders || []).filter(l => l.bld === bi), loot = (m.loot || []).filter(l => l.x >= b.x && l.x < b.x + b.w && l.y >= b.y && l.y < b.y + b.h);
    const keep = new Set<string>(); for (const l of lad) for (let j = 1; j <= 2; j++) for (let i = -1; i <= 1; i++) keep.add(`${l.x + i},${l.y - j}`); for (const l of loot) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) keep.add(`${l.x + i},${l.y + j}`);
    for (const o of m.objs as any[]) if (o.up && o.x >= b.x && o.x < b.x + b.w && o.y >= b.y && o.y < b.y + b.h) for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) keep.add(`${o.x + i},${o.y + j}`);   // (radio.ts)
    const taken = new Set<string>(), solid = new Set<string>();
    const joined = () => {   // is the rest of the roof still one piece?
      const free: string[] = []; for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const k = `${b.x + i},${b.y + j}`; if (!solid.has(k)) free.push(k); }
      if (!free.length) return false; const seen = new Set([free[0]]), st = [free[0]];
      while (st.length) { const [x, y] = st.pop()!.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + dx},${y + dy}`; if (!seen.has(k) && !solid.has(k) && x + dx >= b.x && x + dx < b.x + b.w && y + dy >= b.y && y + dy < b.y + b.h) { seen.add(k); st.push(k); } } }
      return seen.size === free.length;
    };
    const kinds = b.kind === 'house' ? ['chimney'] : ['hut', 'solar', 'solar', 'ac', 'tank', 'laundry', 'lounge', 'plants', 'dish', 'plants'];
    const want = b.kind === 'house' ? 1 : Math.max(2, Math.min(7, Math.floor(b.w * b.h / 5)));
    let n = 0;
    // the health inspector hid his sample here: a chimney next to the stash
    if (m.id === 'xaravgi' && loot.some(l => l.id === 'xaravgi:5')) { out.push({ t: 'chimney', x: 40, y: 21, w: 1, s: 7, solid: true, b }); solid.add('40,21'); taken.add('40,21'); }
    for (let q = 0; q < 60 && n < want; q++) {
      const r = (k: number) => (hash(`${m.id}:${bi}:${q}:${k}`) % 10007) / 10007, t = kinds[b.kind === 'house' ? 0 : n === 0 ? 0 : Math.floor(r(1) * kinds.length)];
      if (t === 'hut' && (n > 0 || b.w < 5)) { if (n === 0) n = 0.001; continue; }
      const w = t === 'hut' || t === 'laundry' ? 2 : 1, x = b.x + Math.floor(r(2) * (b.w - w + 1)), y = b.y + Math.floor(r(3) * (t === 'hut' ? Math.max(1, b.h - 2) : b.h)), isSolid = t !== 'laundry' && t !== 'dish';
      const tiles: string[] = []; for (let i = 0; i < w; i++) tiles.push(`${x + i},${y}`);
      let ok = tiles.every(k => !keep.has(k)); for (let i = -1; i <= w && ok; i++) for (let j = -1; j <= 1; j++) if (taken.has(`${x + i},${y + j}`)) ok = false;
      if (!ok) continue; if (isSolid) { tiles.forEach(k => solid.add(k)); if (!joined()) { tiles.forEach(k => solid.delete(k)); continue; } }
      tiles.forEach(k => taken.add(k)); out.push({ t, x, y, w, s: hash(`${bi}${q}`) % 97, solid: isSolid, b }); n = Math.floor(n) + 1;
    }
  });
  itemCache.set(m, out); return out;
}
