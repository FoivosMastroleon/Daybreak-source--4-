// Panorama park dressing: a grassy hill with little fountains, an iron railing all round with open iron gates, statues on the west side.
import type { MapDef } from './maps';
import { OBJ } from './gfx';

export function dressPanorama(maps: Record<string, MapDef>, sizeOf: (o: any) => { w: number; h: number }) {
  const m = maps.panorama; if (!m || (m as any).__dressed) return; (m as any).__dressed = true;
  const W = m.w, H = m.h, G = m.ground;
  const taken = new Set<string>();
  for (const o of m.objs) { const z = sizeOf(o); for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) taken.add(`${o.x + i},${o.y + j}`); }
  for (const n of m.npcs) taken.add(`${n.x},${n.y}`);
  for (const w of m.warps) taken.add(`${w.x},${w.y}`);
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !taken.has(`${x},${y}`) && !'rsWX'.includes(G[y][x]) && !m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  const put = (t: string, x: number, y: number, extra: any = {}) => { if (!free(x, y)) return false; m.objs.push({ t, x, y, ...extra }); taken.add(`${x},${y}`); return true; };

  // ---- Skyline Drive: a real street along the park's east side, where the cars from Daybreak Square come in. The park gives up a strip for it:
  // five tiles of pavement along the fence, three of road, and nothing in front of you when you arrive
  const FX = 53, RX = 59, RW = 3; {
    for (const b of m.blds) if (b.x + b.w > RX - 1 && b.y > 20) b.w = RX - 1 - b.x;   // a step of pavement round the corner house too
    const east = m.roads.filter(r => r.dir === 'v' && r.x >= W - 6), inB = (x: number, y: number) => m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h), top = m.roads.find(r => r.dir === 'h' && r.y < 8)!, bot = m.roads.find(r => r.dir === 'h' && r.y > 30)!;
    m.roads = m.roads.filter(r => !east.includes(r)); m.crossings = m.crossings.filter(c => !(c.x >= W - 6 && c.w <= 5));
    for (let y = 0; y < H; y++) for (let x = FX + 1; x < W; x++) { const onH = (y >= top.y && y < top.y + top.h) || (y >= bot.y && y < bot.y + bot.h); if (inB(x, y)) continue; if (x >= RX && x < RX + RW && y >= top.y && y < bot.y + bot.h) G[y][x] = 'r'; else if (!onH || (x >= RX + RW && y >= bot.y)) G[y][x] = 's'; }
    bot.w = RX + RW - bot.x; m.roads.push({ x: RX, y: top.y, w: RW, h: bot.y + bot.h - top.y, dir: 'v' });
    const rows = m.warps.filter(q => q.x === W - 1 && q.dir === 'right' && q.y > 12 && q.y < 30).map(q => q.y); for (const y of rows) G[y][W - 1] = 'r';
    const strip = (o: any) => { const z = sizeOf(o); return o.x + z.w > FX && o.y + z.h > 8 && o.y < bot.y && !inB(o.x, o.y) && !(o.x + z.w <= RX && o.y > 25); };
    for (const o of m.objs) if (strip(o) || (o.x >= RX && o.y < bot.y + bot.h && o.y >= top.y)) { const z = sizeOf(o); for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) taken.delete(`${o.x + i},${o.y + j}`); (o as any).off = 1; } m.objs = m.objs.filter(o => !(o as any).off);
    for (const n of m.npcs) if (n.x >= FX && n.y > 7 && n.y < bot.y) { taken.delete(`${n.x},${n.y}`); n.x = FX - 2; taken.add(`${n.x},${n.y}`); }
    m.crossings.push({ x: RX, y: 24, w: RW, h: 2, dir: 'v' }); (m.carLanes = m.carLanes || []).push({ dir: 'down', at: RX + 0.25, start: 12, speed: 52, color: '#d8a23a' }, { dir: 'up', at: RX + 1.75, start: 28, speed: 54, color: '#5a7a9a' });
  }

  // ---- the hill: a grassy mound in the west lawn, a paved path up to the top ----
  const hill = { x: 20, y: 13, r: 6.4, h: 4.4, flat: 0.34 };
  m.hills = [hill];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x + 0.5 - hill.x, y + 0.5 - hill.y) < hill.r - 0.3 && G[y][x] === 'd') G[y][x] = '.';
  for (let y = 14; y <= 19; y++) if (G[y][20] === '.' || G[y][20] === 'd') G[y][20] = 'p';
  for (const [x, y] of [[17, 11], [24, 12], [18, 16]]) put('minifountain', x, y);
  // a wooden shelter with a bench on the very top: the best view of Athens, and of everyone else's business
  m.objs = m.objs.filter(o => !(['pine', 'tree', 'cypress', 'orange', 'bush'].includes(o.t) && Math.hypot(o.x + 0.5 - hill.x, o.y + 0.5 - hill.y) < 3.6));   // a clear summit
  for (const k of [...taken]) { const [x, y] = k.split(',').map(Number); if (Math.hypot(x + 0.5 - hill.x, y + 0.5 - hill.y) < 3.6 && !m.objs.some(o => o.x === x && o.y === y)) taken.delete(k); }
  put('shelter', 19, 12, { w: 2, h: 2 });

  // ---- iron railing round the park, open gates where the paths come in; no gaps ----
  // runs: [x0, y0, x1, y1, side] where side = the tile edge that faces the pavement (n, s, w, e)
  const runs: [number, number, number, number, string][] = [
    [4, 8, FX, 8, 'n'], [4, 32, 41, 32, 's'], [4, 8, 4, 32, 'w'], [FX, 8, FX, 25, 'e'], [41, 26, 41, 32, 'e'], [42, 25, FX, 25, 's'],
  ];
  const gates: [number, number, number, 'n' | 's' | 'w' | 'e'][] = [[30, 8, 2, 'n'], [30, 32, 2, 's'], [4, 20, 1, 'w'], [FX, 20, 1, 'e']];
  const gateTiles = new Set<string>();
  for (const [x, y, n, side] of gates) for (let k = 0; k < n; k++) gateTiles.add(side === 'n' || side === 's' ? `${x + k},${y}` : `${x},${y + k}`);
  const sides = new Map<string, string>();
  for (const [x0, y0, x1, y1, side] of runs) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = `${x},${y}`; if (gateTiles.has(k)) continue; if (!(sides.get(k) || '').includes(side)) sides.set(k, (sides.get(k) || '') + side); }
  // clear the line: small props go, people step one tile into the park
  const DECOR = new Set(['lamp', 'bin', 'bench', 'bush', 'tree', 'pine', 'orange', 'cypress', 'plant', 'streetsign', 'cafetable', 'dumpster', 'hedge', 'fence']);
  m.objs = m.objs.filter(o => { const z = sizeOf(o); for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) if (sides.has(`${o.x + i},${o.y + j}`) || gateTiles.has(`${o.x + i},${o.y + j}`)) { if (DECOR.has(o.t)) { for (let jj = 0; jj < z.h; jj++) for (let ii = 0; ii < z.w; ii++) taken.delete(`${o.x + ii},${o.y + jj}`); return false; } } return true; });
  for (const n of m.npcs) if (sides.has(`${n.x},${n.y}`)) {
    const sd = sides.get(`${n.x},${n.y}`)!; taken.delete(`${n.x},${n.y}`);
    if (sd.includes('n')) n.y++; else if (sd.includes('s')) n.y--; else if (sd.includes('w')) n.x++; else n.x--;
    taken.add(`${n.x},${n.y}`);
  }
  const gaps: string[] = [];
  for (const [k, sd] of sides) { const [x, y] = k.split(',').map(Number); if (!put('railing', x, y, { c: sd })) gaps.push(k); }
  if (gaps.length) console.warn('park railing gaps at', gaps.join(' '));
  for (const [x, y, n, side] of gates) m.objs.push({ t: 'gate', x, y, w: side === 'n' || side === 's' ? n : 1, h: side === 'w' || side === 'e' ? n : 1, c: side });

  // ---- Big Gus' kiosk on the wide pavement by the east gate, out of the way of the cars
  m.objs.push({ t: 'kiosk', x: FX + 1, y: 15, text: 'giorgaras' } as any); put('cafetable', FX + 3, 13); put('bench', FX + 2, 24); put('bin', FX + 1, 12);
  m.npcs.push({ id: 'giorgaras', x: FX + 1, y: 18, dir: 'right', look: 'giorgaras', name: 'Big Gus', script: 'giorgaras' } as any);
  m.npcs.push({ id: 'ferip', x: FX + 1, y: 22, dir: 'right', look: 'ferip', name: 'Phil', script: 'ferip' } as any);

  // ---- statues along the west side, looking into the park ----
  put('parkstatue', 5, 23, { v: 0 }); put('parkstatue', 5, 27, { v: 1 }); put('parkstatue', 5, 30, { v: 2 });
  void OBJ;
}
