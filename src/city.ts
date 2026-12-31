// THE REST OF PORT MERCY. Seven districts that fill every hole on the map, so the city is one solid rectangle and every
// street that leaves a map arrives on the next one, on foot or behind the wheel. Built after the older maps have had
// their roads widened, so everything in this file is in final tiles.
//
//      HOLLOW PINES (trailers) | LANTERN ROW (night market) | RUST SAINTS | OVERLOOK DRIVE
//      SKYLINE PARK            | DAYBREAK SQUARE                          | LIBERTY FIELD (ballpark)
//      CREEK ST | CANAL MARKET |                            PETE'S BLOCK  | PALISADE 43
//      MERCY HARBOR            | GRAND AVENUE                             | RUSTWORKS
import type { MapDef, NpcDef } from './maps';
import type { Bld } from './gfx';
import { OBJ } from './gfx';
import { FOOT } from './shapes';
import { HOOKS } from './story';
import { northWoods } from './otherside';
import { NORTH } from './net/campaign';

type Side = 'L' | 'R' | 'T' | 'B';
const DIR = { L: 'left', R: 'right', T: 'up', B: 'down' } as const;

// ------------------------------------------------------------------ new things to stand around (3D models: r3d/city3d.ts)
const flat = (c: string) => (g: any, x: number, y: number) => { g.fillStyle = c; g.fillRect(x + 1, y + 3, 14, 10); };
const reg = (t: string, w: number, h: number, solid: boolean, c: string, foot?: (o: any, W: number, H: number) => [number, number, number, number][]) => { (OBJ as any)[t] = { w, h, solid, draw: flat(c) }; if (foot) (FOOT as any)[t] = foot; };
const mid = (l: number, t: number, r: number, b: number) => (_o: any, W: number, H: number) => [[l, t, W - r, H - b]] as [number, number, number, number][];
reg('trailer', 4, 2, true, '#d8d4c8', mid(2, 2, 2, 4)); reg('flamingo', 1, 1, false, '#ff7ab0'); reg('kiddiepool', 2, 2, true, '#4ab8e8', mid(3, 3, 3, 3)); reg('propane', 1, 1, true, '#e8e8ec', mid(4, 4, 4, 4)); reg('grill', 1, 1, true, '#1a1a1e', mid(4, 4, 4, 4));
reg('lanterns', 5, 1, false, '#d8302a'); reg('stall', 2, 1, true, '#c8402a', mid(1, 3, 1, 2)); reg('fortunebox', 1, 1, true, '#8a2ac8', mid(3, 3, 3, 4)); reg('pailou', 5, 1, false, '#c8302a');
reg('villapool', 4, 2, true, '#4ac0e8', mid(2, 2, 2, 2)); reg('palm', 1, 1, true, '#3a8a3a', mid(6, 6, 6, 6)); reg('telescope', 1, 1, true, '#8a9098', mid(5, 5, 5, 5));
reg('bleachers', 8, 2, true, '#9aa0a8', mid(1, 1, 1, 2)); reg('floodlight', 1, 1, true, '#d8dce4', mid(5, 5, 5, 5)); reg('scoreboard', 6, 1, true, '#1a3a2a', mid(2, 4, 2, 3)); reg('base', 1, 1, false, '#ffffff'); reg('cage', 3, 2, true, '#5a6068', mid(1, 1, 1, 6)); reg('mascot', 1, 1, true, '#8a8e96', mid(3, 3, 3, 3));
reg('container', 3, 1, true, '#c85a2a', mid(1, 1, 1, 1)); reg('crane', 3, 3, true, '#e8b020', (_o, W, H) => [[5, 6, 11, 14], [W - 11, 6, W - 5, 14], [5, H - 14, 11, H - 6], [W - 11, H - 14, W - 5, H - 6]]); reg('boat', 4, 2, true, '#e8e8ec', mid(0, 0, 0, 0)); reg('lighthouse', 2, 2, true, '#f4f4f0', mid(4, 4, 4, 4)); reg('mooring', 1, 1, true, '#2a2a2e', mid(5, 5, 5, 5)); reg('crates', 1, 1, true, '#a87a44', mid(2, 2, 2, 2)); reg('outflow', 2, 1, true, '#7a7a78', mid(2, 2, 2, 2));
reg('rails', 6, 1, false, '#5a4a3a'); reg('traincar', 6, 2, true, '#8a3a2a', mid(2, 6, 2, 4)); reg('silo', 2, 2, true, '#b8bcc4', mid(3, 3, 3, 3)); reg('scrap', 2, 2, true, '#8a6a4a', mid(3, 4, 3, 4)); reg('watertower', 2, 2, true, '#a85a3a', (_o, W, H) => [[4, 4, 9, 9], [W - 9, 4, W - 4, 9], [4, H - 9, 9, H - 4], [W - 9, H - 9, W - 4, H - 4]]); reg('pipes', 2, 1, true, '#8a8e96', mid(1, 3, 1, 3));
reg('valve', 1, 1, true, '#d8302a', mid(4, 4, 4, 4)); reg('sewergate', 5, 1, true, '#5a5046', mid(0, 5, 0, 5)); reg('floater', 1, 1, false, '#f4f4f8'); reg('duck', 1, 1, false, '#ffd23a'); reg('sewerlamp', 1, 1, false, '#9aff60'); reg('bigpipe', 1, 1, false, '#1a1a14'); reg('throne', 1, 1, true, '#e8e8ea', mid(1, 2, 1, 2)); reg('ballot', 1, 1, true, '#2a4a9a', mid(3, 4, 3, 4));
reg('manhole', 1, 1, false, '#4a4c52'); reg('cone', 1, 1, false, '#ff7a1a'); reg('fishrack', 2, 1, true, '#a8c0c8', mid(1, 4, 1, 4)); reg('fishspot', 1, 1, false, '#4ac0e8');

// ------------------------------------------------------------------ building a map
interface B { m: MapDef; fill: (x: number, y: number, w: number, h: number, c: string) => void; road: (x: number, y: number, w: number, h: number, dir: 'h' | 'v') => void; bld: (x: number, y: number, w: number, h: number, kind: Bld['kind'], o?: Partial<Bld>) => void; o: (t: string, x: number, y: number, e?: any) => void; npc: (n: Partial<NpcDef> & { id: string; x: number; y: number; look: string }) => void; lane: (dir: 'left' | 'right' | 'up' | 'down', at: number, start: number, color: string, speed?: number) => void }
function make(id: string, name: string, w: number, h: number, ch: string, extra: any = {}): B {
  const m: MapDef = { id, name, w, h, ground: Array.from({ length: h }, () => new Array(w).fill(ch)), objs: [], blds: [], warps: [], npcs: [], roads: [], crossings: [], carLanes: [], locked: {}, ...extra };
  const fill = (x: number, y: number, ww: number, hh: number, c: string) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (m.ground[j] && i >= 0 && i < w) m.ground[j][i] = c; };
  return { m, fill, road: (x, y, ww, hh, dir) => { fill(x, y, ww, hh, 'r'); m.roads.push({ x, y, w: ww, h: hh, dir }); }, bld: (x, y, ww, hh, kind, o = {}) => { m.blds.push({ x, y, w: ww, h: hh, kind, door: Math.floor(ww / 2), ...o }); }, o: (t, x, y, e = {}) => { m.objs.push({ t, x, y, ...e }); }, npc: n => { m.npcs.push({ dir: 'down', script: 'ct_' + n.id, ...n } as NpcDef); }, lane: (dir, at, start, color, speed = 58) => { m.carLanes!.push({ dir, at, start, color, speed } as any); } };
}
const CARS = ['#c83030', '#e8e8e8', '#2a5aa8', '#f2c230', '#3a3a3a', '#40a060', '#8a1a1a'];

function lantern() {
  const { m, fill, road, bld, o, npc, lane } = make('lantern', 'LANTERN ROW', 35, 14, 's'); fill(0, 5, 35, 3, 'p'); fill(12, 11, 23, 3, 'p'); road(0, 8, 35, 3, 'h'); road(9, 11, 3, 3, 'v'); m.crossings.push({ x: 20, y: 8, w: 2, h: 3, dir: 'h' });
  bld(0, 0, 8, 5, 'apt', { door: 5 }); bld(9, 0, 8, 5, 'shop', { door: 3, sign: 'GOLDEN DUMPLING', signBg: '#a8202a', signFg: '#ffd23a', awning: ['#a8202a', '#f2c230'], wall: '#e8c8a0' }); bld(18, 0, 7, 5, 'shop', { door: 3, sign: 'LUCKY 8 ARCADE', signBg: '#1a1a3a', signFg: '#ff5ac8', awning: ['#2a1a5a', '#ff5ac8'], wall: '#c8c0d8' }); bld(27, 0, 8, 5, 'shop', { door: 4, sign: 'HERBS & FORTUNES', signBg: '#1a4a3a', signFg: '#f2e0a0', awning: ['#1a5a4a', '#f4eee0'], wall: '#d8e0c8' });
  o('lanterns', 2, 7); o('lanterns', 13, 7, { v: 1 }); o('lanterns', 25, 7, { v: 2 }); o('lanterns', 15, 12, { v: 2 }); o('lanterns', 26, 12); o('stall', 14, 12, { v: 0 }); o('stall', 18, 12, { v: 1 }); o('stall', 23, 12, { v: 2 }); o('stall', 28, 12, { v: 3 }); o('fortunebox', 25, 5); o('cafetable', 32, 12); o('cafetable', 21, 13); o('plant', 17, 5); o('plant', 8, 5); o('bin', 31, 7); o('lamp', 7, 7); o('bench', 5, 12); o('car', 30, 7, { v: 3, c: '#e8b020' }); m.objs.pop(); o('scooter', 2, 12, { c: '#d8302a' });
  npc({ id: 'mei', x: 15, y: 13, look: 'ct_mei', name: 'Auntie Mei', dir: 'up' }); npc({ id: 'arcade', x: 22, y: 6, look: 'student', name: 'Arcade kid', wander: 2 }); npc({ id: 'walt', x: 29, y: 13, look: 'ct_walt', name: 'Noodle Walt', dir: 'up' }); npc({ id: 'soles', x: 24, y: 13, look: 'oldman', name: 'Mr. Sole', dir: 'up' });
  lane('left', 8, 30, CARS[0]); lane('right', 10, 4, CARS[3]); lane('down', 9, 11, CARS[1], 46); lane('up', 11, 12, CARS[4], 46); return m;
}
function hollow() {
  const { m, fill, road, bld, o, npc, lane } = make('hollow', 'HOLLOW PINES', 63, 15, 'd');
  for (let y = 0; y < 15; y++) for (let x = 0; x < 63; x++) if (Math.sin(x * 0.7 + 1) * Math.cos(y * 0.9 + x * 0.13) > 0.12) m.ground[y][x] = '.'; fill(0, 7, 63, 1, 's'); fill(0, 11, 63, 1, 's'); road(0, 8, 63, 3, 'h'); road(0, 11, 3, 4, 'v'); fill(3, 11, 1, 4, 's');
  bld(29, 0, 7, 5, 'shop', { door: 3, sign: 'PINES OFFICE', signBg: '#2f5a3a', signFg: '#f4eee0', awning: ['#2f6a3a', '#f4eee0'], wall: '#d8d0b8' }); fill(28, 5, 9, 2, 's');
  [[3, 1, 0], [10, 3, 1], [17, 1, 2], [23, 3, 3], [38, 1, 1], [44, 3, 0], [51, 1, 3], [57, 3, 2]].forEach(([x, y, v]) => o('trailer', x, y, { v })); [[8, 12, 2], [18, 12, 0], [30, 12, 3], [42, 12, 1], [54, 12, 0]].forEach(([x, y, v]) => o('trailer', x, y, { v, s: 1 }));
  o('kiddiepool', 14, 0); o('kiddiepool', 48, 5); m.objs.pop(); o('kiddiepool', 48, 1); for (const [x, y] of [[8, 5], [9, 6], [15, 6], [22, 1], [42, 5], [43, 1], [55, 5], [56, 1], [61, 6], [13, 13], [23, 13], [35, 13], [47, 13], [48, 12], [60, 13]]) o('flamingo', x, y, { v: x % 3 });
  for (const [x, y] of [[8, 2], [28, 6], [36, 0], [56, 6], [17, 13], [41, 13]]) o('propane', x, y); for (const [x, y] of [[9, 1], [22, 6], [43, 6], [49, 5], [24, 13], [48, 13]]) o('grill', x, y); for (const [x, y] of [[0, 0], [5, 4], [20, 5], [40, 5], [61, 0], [27, 12], [39, 13], [51, 13]]) o(x % 2 ? 'pine' : 'bush', x, y); o('sofa', 12, 6); o('tv', 11, 6); m.objs.pop(); o('car', 26, 6, { v: 3, c: '#6a7a5a' }); m.objs.pop(); o('car', 38, 5, { v: 4, c: '#7a5a3a' }); o('bench', 33, 6);
  npc({ id: 'darlene', x: 31, y: 6, look: 'ct_darlene', name: 'Darlene' }); npc({ id: 'earl', x: 14, y: 6, look: 'ct_earl', name: 'Cousin Earl', dir: 'left' }); npc({ id: 'hpkid', x: 50, y: 4, look: 'kid2', name: 'Kid', wander: 3 });
  lane('left', 8, 50, CARS[4]); lane('right', 10, 10, CARS[2]); lane('left', 8, 24, CARS[6]); return m;
}
function overlook() {
  const { m, fill, road, bld, o, npc, lane } = make('overlook', 'OVERLOOK DRIVE', 53, 14, '.', { clean: true }); fill(0, 9, 53, 1, 's'); fill(0, 13, 53, 1, 's'); road(0, 10, 50, 3, 'h'); fill(50, 9, 3, 5, 's'); road(24, 13, 3, 1, 'v');
  bld(2, 0, 8, 5, 'house', { door: 4, wall: '#f4f0e8' }); bld(15, 0, 9, 5, 'house', { door: 5, wall: '#f0e0d0' }); bld(29, 0, 8, 5, 'house', { door: 3, wall: '#e4eaf0' }); bld(42, 0, 9, 5, 'house', { door: 4, wall: '#f4e8c8' }); for (const [x, d] of [[2, 4], [15, 5], [29, 3], [42, 4]]) fill(x + d - 1, 5, 3, 4, 'p');
  o('villapool', 9, 6); o('villapool', 23, 6); o('villapool', 35, 6); for (const [x, y] of [[0, 5], [1, 8], [12, 2], [13, 7], [22, 8], [27, 3], [27, 7], [33, 8], [39, 2], [40, 7], [48, 8], [51, 6]]) o('palm', x, y); for (const [x, w] of [[2, 3], [17, 2], [44, 1]]) for (let i = 0; i < w; i++) o('hedge', x + i, 8);
  o('telescope', 51, 9); o('bench', 50, 10); o('car', 8, 8, { v: 4, c: '#e8b020' }); m.objs.pop(); o('car', 31, 5, { v: 1, c: '#d0282a', text: 'ovsport' }); m.objs.pop(); o('bike', 45, 9, { c: '#e8e8f0', v: 1 }); o('parkstatue', 19, 8);
  npc({ id: 'preston', x: 46, y: 7, look: 'zenceo', name: 'Preston III' }); npc({ id: 'gardener', x: 13, y: 5, look: 'ct_earl', name: 'Gardener', wander: 2 }); npc({ id: 'jogger', x: 30, y: 9, look: 'gymgirl', name: 'Jogger', wander: 4 });
  lane('left', 10, 40, CARS[4], 64); lane('right', 12, 6, CARS[1], 64); return m;
}
function stadium() {
  const { m, fill, road, bld, o, npc, lane } = make('stadium', 'LIBERTY FIELD', 58, 32, 's'); road(0, 5, 56, 3, 'h'); road(29, 0, 3, 5, 'v'); road(53, 8, 3, 24, 'v'); m.roads[2].y = 5; m.roads[2].h = 27; m.crossings.push({ x: 24, y: 5, w: 2, h: 3, dir: 'h' });
  bld(1, 0, 9, 4, 'shop', { door: 4, facade: 2, sign: 'HOME PLATE DINER', signBg: '#d8304a', signFg: '#ffffff', awning: ['#d8304a', '#f4f4f4'], wall: '#d8e4e8' }); bld(12, 0, 10, 4, 'shop', { door: 5, facade: 2, sign: 'MERCY MOTEL', signBg: '#2a4a8a', signFg: '#ffd23a', awning: ['#2a4a8a', '#f4eee0'], wall: '#f0c8b0' }); bld(36, 0, 9, 4, 'shop', { door: 4, facade: 2, sign: 'POSSUM FAN SHOP', signBg: '#1a5a3a', signFg: '#ffffff', awning: ['#1a5a3a', '#f4eee0'], wall: '#d8d8d0' }); bld(46, 0, 7, 4, 'apt', { door: 3, facade: 2 });
  // the ballpark
  fill(5, 10, 41, 19, '.'); for (let y = 10; y < 29; y++) for (let x = 5; x < 46; x++) { const d = Math.abs(x - 25) + Math.abs(y - 21) * 1.0; if (d >= 4.5 && d <= 7.2) m.ground[y][x] = 'n'; if (Math.hypot(x - 25, y - 27) < 2.4) m.ground[y][x] = 'n'; if (Math.hypot(x - 25, y - 21) < 1.2) m.ground[y][x] = 'n'; if (y === 10 || x === 5 || x === 45) m.ground[y][x] = 'd'; } o('base', 25, 27, { v: 1 }); o('base', 31, 21); o('base', 25, 15); o('base', 19, 21); o('base', 25, 21, { v: 2 });
  for (let x = 5; x < 46; x++) { if (Math.abs(x - 25) > 3) o('fence', x, 9); if (Math.abs(x - 25) > 11 || Math.abs(x - 25) === 3 || Math.abs(x - 25) === 2) o('fence', x, 29); } for (let y = 10; y < 29; y++) { if (y < 18 || y > 20) o('fence', 4, y); if (y < 18 || y > 20) o('fence', 46, y); }
  o('bleachers', 14, 29); o('bleachers', 29, 29); o('scoreboard', 36, 10); o('mascot', 21, 9); m.objs = m.objs.filter(q => !(q.t === 'fence' && q.x === 21 && q.y === 9)); for (const [x, y] of [[3, 9], [48, 9], [3, 30], [48, 30]]) o('floodlight', x, y); o('cage', 8, 24); o('stall', 12, 8, { v: 1 }); m.objs.pop(); o('bench', 36, 27); o('bench', 12, 27); m.objs.pop();
  // the parking lot
  for (const [x, y, v, c] of [[49, 12, 1, '#2a5aa8'], [51, 12, 1, '#e8e2d2'], [49, 17, 1, '#c83030'], [51, 22, 1, '#3a3a3a'], [49, 26, 1, '#40a060']] as [number, number, number, string][]) o('car', x, y, { v, c }); o('bin', 47, 11); o('lamp', 47, 21); o('vending', 23, 4); o('bench', 33, 4); o('bike', 11, 3, { c: '#2a2a2a' });
  npc({ id: 'coach', x: 12, y: 25, look: 'ct_coach', name: 'Coach Dutch', dir: 'left' }); npc({ id: 'fan', x: 27, y: 9, look: 'ct_fan', name: 'Superfan', wander: 2 }); npc({ id: 'waitress', x: 5, y: 4, look: 'waiter', name: 'Diner waiter' }); npc({ id: 'motel', x: 17, y: 4, look: 'ct_darlene', name: 'Motel clerk' }); npc({ id: 'merch', x: 42, y: 4, look: 'ct_fan', name: 'Fan shop guy' });
  lane('left', 5, 44, CARS[2]); lane('right', 7, 8, CARS[5]); lane('down', 53, 14, CARS[1]); lane('up', 55, 24, CARS[3]); lane('down', 29, 1, CARS[6], 46); lane('right', 7, 36, CARS[0]); return m;
}
function rustworks() {
  const { m, fill, road, bld, o, npc, lane } = make('rustworks', 'RUSTWORKS', 52, 26, 'd'); fill(0, 8, 52, 2, 's'); fill(0, 16, 52, 1, 's'); road(0, 10, 50, 6, 'h'); road(11, 0, 3, 10, 'v'); road(47, 0, 3, 10, 'v'); m.roads[1].h = 16; m.roads[2].h = 16; fill(10, 0, 1, 10, 's'); fill(14, 0, 1, 10, 's'); fill(46, 0, 1, 10, 's'); fill(50, 0, 2, 26, 's');
  bld(16, 0, 11, 7, 'shop', { door: 5, sign: 'MERCY STEEL CO.', signBg: '#3a3a3e', signFg: '#ff8a2a', awning: ['#3a3a3e', '#8a4a2a'], wall: '#9a8a7a', graffiti: true }); bld(0, 0, 9, 7, 'shop', { door: 4, sign: 'NIGHT SHIFT BAR', signBg: '#1a1a2a', signFg: '#5ad8ff', awning: ['#1a2a4a', '#c8d8e8'], wall: '#8a8a94' }); bld(26, 19, 9, 7, 'apt', { door: 4, wall: '#a88a74' }); m.blds.pop();
  o('silo', 29, 1); o('silo', 32, 1); o('silo', 35, 1); o('scrap', 39, 1, { id: 'sc1' }); o('scrap', 42, 5, { id: 'sc2', v: 1 }); o('scrap', 30, 5, { id: 'sc3', v: 2 }); o('scrap', 5, 22, { id: 'sc4', v: 1 }); o('pipes', 36, 7); o('pipes', 38, 6); o('crates', 34, 6); o('crates', 41, 2); o('watertower', 44, 22); o('dumpster', 27, 8); o('crates', 28, 23); o('pipes', 18, 24); o('crates', 14, 24); o('crates', 15, 24);
  for (const y of [18, 21]) for (let x = 0; x < 48; x += 6) o('rails', x, y); o('traincar', 2, 17, { v: 0 }); o('traincar', 9, 17, { v: 1 }); o('traincar', 27, 20, { v: 2 }); o('traincar', 34, 20, { v: 0 }); o('traincar', 38, 17, { v: 1 }); for (const [x, y] of [[20, 23], [38, 24], [24, 25], [1, 24]]) o('bush', x, y); o('lamp', 28, 9); o('lamp', 24, 16);
  npc({ id: 'gladys', x: 40, y: 5, look: 'ct_gladys', name: 'Gladys Scrap' }); npc({ id: 'hobo', x: 17, y: 19, look: 'junkie', name: 'Boxcar Ben' }); npc({ id: 'foreman2', x: 21, y: 8, look: 'attendant', name: 'Foreman' });
  lane('left', 10, 40, CARS[1], 70); lane('left', 11, 18, CARS[4], 62); lane('right', 14, 8, CARS[2], 62); lane('right', 15, 30, CARS[0], 72); lane('down', 11, 1, CARS[5], 48); lane('up', 13, 6, CARS[6], 48); lane('down', 47, 2, CARS[3], 48); return m;
}
function canal() {
  const { m, fill, road, bld, o, npc, lane } = make('canal', 'CANAL MARKET', 35, 17, 's', { water: true }); fill(0, 4, 17, 4, 'p'); road(0, 8, 20, 3, 'h'); road(17, 0, 3, 17, 'v'); road(17, 10, 18, 3, 'h'); fill(24, 0, 5, 17, 'X'); fill(24, 10, 5, 3, 'r'); fill(24, 9, 5, 1, 's'); fill(24, 13, 5, 1, 's'); fill(24, 3, 5, 2, 'w'); fill(20, 7, 4, 2, 'p');
  bld(0, 0, 8, 4, 'shop', { door: 4, facade: 2, sign: 'CANAL FISH CO.', signBg: '#1a4a6a', signFg: '#f4f4f0', awning: ['#1a5a8a', '#f4f4f0'], wall: '#d8e0e4' }); bld(9, 0, 7, 4, 'apt', { door: 3, facade: 2 }); bld(1, 12, 9, 4, 'house', { door: 4 }); bld(30, 0, 5, 7, 'apt', { door: 2 });
  for (let y = 0; y < 17; y++) { if (y !== 3 && y !== 4 && (y < 9 || y > 13)) { if (y !== 7) o('railing', 23, y, { c: 'e' }); o('railing', 29, y, { c: 'w' }); } } for (let x = 24; x < 29; x++) { o('railing', x, 9, { c: 'n' }); o('railing', x, 13, { c: 's' }); o('railing', x, 3, { c: 'n' }); o('railing', x, 4, { c: 's' }); }
  o('stall', 2, 6, { v: 4 }); o('stall', 6, 6, { v: 2 }); o('stall', 10, 6, { v: 0 }); o('fishrack', 13, 5); o('crates', 9, 4); o('crates', 15, 6); o('fishspot', 23, 7); o('mooring', 22, 6); o('boat', 24, 14, { v: 1 }); m.objs.pop(); o('bench', 21, 15); o('tree', 12, 13); o('bush', 14, 15); o('bench', 31, 15); o('lamp', 22, 2); o('bin', 16, 5); m.objs.pop();
  npc({ id: 'finn', x: 3, y: 5, look: 'ct_finn', name: 'Fishmonger Finn' }); npc({ id: 'fisher', x: 22, y: 8, look: 'oldman', name: 'Old fisherman', dir: 'right' }); npc({ id: 'cnkid', x: 12, y: 7, look: 'mom', name: 'Shopper', wander: 2 }); npc({ id: 'tess', x: 8, y: 7, look: 'amara', name: 'Second-Hand Tess', dir: 'down' });
  lane('left', 8, 12, CARS[2], 52); lane('right', 12, 22, CARS[3], 52); lane('down', 17, 2, CARS[0], 50); lane('up', 19, 14, CARS[1], 50); lane('left', 10, 32, CARS[4], 52); return m;
}
function harbor() {
  const { m, fill, road, bld, o, npc, lane } = make('harbor', 'MERCY HARBOR', 63, 22, 's', { water: true }); fill(0, 0, 19, 15, 'n'); fill(0, 14, 63, 8, 'X'); fill(0, 14, 16, 2, 'n'); fill(16, 12, 47, 4, 's'); road(20, 6, 43, 6, 'h'); road(20, 0, 3, 12, 'v'); road(45, 0, 3, 12, 'v'); for (const x of [24, 39, 55]) fill(x, 16, 3, 6, 'w');
  bld(25, 0, 9, 4, 'shop', { door: 4, facade: 2, sign: 'PIER 13 STORAGE', signBg: '#3a4a5a', signFg: '#f2c230', awning: ['#3a4a5a', '#c8d0d8'], wall: '#a8b0b8', graffiti: true }); bld(36, 0, 7, 4, 'apt', { door: 3, facade: 2 }); bld(50, 0, 11, 4, 'shop', { door: 5, facade: 2, sign: 'THE DROWNED RAT', signBg: '#1a2a2a', signFg: '#8affc0', awning: ['#1a3a3a', '#8ac8a8'], wall: '#8a9a94' });
  o('lighthouse', 4, 5); o('outflow', 11, 13, {}); o('boat', 28, 17, { v: 0 }); o('boat', 43, 18, { v: 1 }); o('boat', 33, 19, { v: 2 }); m.objs.pop(); o('boat', 58, 18, { v: 2 }); o('boat', 17, 18, { v: 1 }); o('crane', 30, 13); m.objs.pop(); o('crane', 33, 13); for (const [x, v, id] of [[26, 0, 'k1'], [29, 1, 'k2'], [42, 2, 'k3'], [49, 3, 'k4'], [58, 0, 'k5']] as [number, number, string][]) o('container', x, 14, { v, id });
  for (const x of [18, 23, 38, 47, 54, 61]) o('mooring', x, 15); o('crates', 25, 12); m.objs.pop(); o('crates', 37, 13); o('crates', 46, 14); o('crates', 53, 13); o('pipes', 20, 14); o('fishspot', 25, 20); o('fishspot', 40, 20); o('palm', 1, 2); o('palm', 9, 3); o('palm', 14, 7); o('bush', 2, 11); o('log', 7, 11); o('campfire', 9, 10); o('log', 11, 10, { v: 1 }); o('bench', 15, 4); m.objs.pop(); o('lamp', 24, 5); o('lamp', 44, 5); o('lamp', 32, 12); o('lamp', 52, 12); o('busstop', 37, 5);
  npc({ id: 'captain', x: 25, y: 17, look: 'ct_captain', name: 'Captain Lou' }); npc({ id: 'dockhand', x: 40, y: 13, look: 'ct_gladys', name: 'Dockworker', wander: 2 }); npc({ id: 'smuggler', x: 56, y: 19, look: 'dealer', name: 'Quiet man', dir: 'up' }); npc({ id: 'surfer', x: 7, y: 9, look: 'stoner', name: 'Beach guy', wander: 2 });
  lane('left', 6, 50, CARS[0], 66); lane('left', 7, 30, CARS[1], 58); lane('right', 10, 26, CARS[5], 58); lane('right', 11, 54, CARS[4], 70); lane('down', 20, 1, CARS[3], 48); lane('up', 47, 4, CARS[6], 48); return m;
}

// ------------------------------------------------------------------ joining it all together
/** the street of A that leaves on side s at tiles a0..a1 comes out on B, d tiles further along. Both ways */
function join(maps: Record<string, MapDef>, A: string, s: Side, a0: number, a1: number, Bn: string, d: number) {
  const opp = { L: 'R', R: 'L', T: 'B', B: 'T' } as Record<Side, Side>, a = maps[A], b = maps[Bn];
  const put = (m: MapDef, to: MapDef, side: Side, k: number, k2: number) => { const v = side === 'L' || side === 'R', x = side === 'L' ? 0 : side === 'R' ? m.w - 1 : k, y = side === 'T' ? 0 : side === 'B' ? m.h - 1 : k, ch = m.ground[y]?.[x]; if (!ch || 'XW'.includes(ch) || m.warps.some(w => w.x === x && w.y === y && w.dir === DIR[side])) return; m.warps.push({ x, y, dir: DIR[side], to: to.id, tx: v ? (side === 'L' ? to.w - 2 : 1) : k2, ty: v ? k2 : (side === 'T' ? to.h - 2 : 1), face: DIR[side] } as any); };
  for (let k = a0 - 1; k <= a1 + 1; k++) { const k2 = k + d, ok = (m: MapDef, side: Side, q: number) => { const x = side === 'L' ? 0 : side === 'R' ? m.w - 1 : q, y = side === 'T' ? 0 : side === 'B' ? m.h - 1 : q; return !!m.ground[y]?.[x] && !'XW'.includes(m.ground[y][x]) && !m.blds.some(w => x >= w.x && x < w.x + w.w && y >= w.y && y < w.y + w.h); }; if (!ok(a, s, k) || !ok(b, opp[s], k2)) continue; put(a, b, s, k, k2); put(b, a, opp[s], k2, k); }
}
const cut = (m: MapDef, f: (o: any) => boolean) => { m.objs = m.objs.filter(o => !f(o)); };
const fillM = (m: MapDef, x: number, y: number, w: number, h: number, c: string) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (m.ground[j] && i >= 0 && i < m.w) m.ground[j][i] = c; };
const roadM = (m: MapDef, x: number, y: number, w: number, h: number, dir: 'h' | 'v') => { fillM(m, x, y, w, h, 'r'); m.roads.push({ x, y, w, h, dir }); };
const grow = (m: MapDef, w: number, h: number, c: string) => { for (const r of m.ground) while (r.length < w) r.push(c); while (m.ground.length < h) m.ground.push(new Array(w).fill(c)); m.w = w; m.h = h; };
const hits = (o: any, x: number, y: number, w: number, h: number) => { const z = OBJ[o.t] || { w: 1, h: 1 }, ow = o.w || z.w, oh = o.h || z.h; return o.x < x + w && o.x + ow > x && o.y < y + h && o.y + oh > y; };

HOOKS.cityMaps = (maps: Record<string, MapDef>) => {
  const X = maps.xaravgi, P = maps.panorama, A = maps.avenue, K = maps.kormazSt, PE = maps.petarSt, PA = maps.paliatzi, KR = maps.kritisSt, F = maps.forest, MT = maps.mountain;
  for (const m of [lantern(), hollow(), overlook(), stadium(), rustworks(), canal(), harbor()]) maps[m.id] = m;

  // ---- room to move: a real forecourt in front of BYTE ME and the Smokehouse (and the shop by the market)
  X.blds = X.blds.filter(b => !(b.kind === 'house' && b.x === 0 && b.y === 16)); fillM(X, 0, 15, 8, 5, 'p'); for (const o of X.objs) { if (o.t === 'bike' && o.x === 2 && o.y === 15) { o.x = 0; o.y = 17; } if (o.t === 'scooter' && o.x === 1 && o.y === 31) { o.x = 0; o.y = 24; } }
  cut(X, o => o.t === 'dumpster' && o.x < 8 && o.y < 20); X.objs.push({ t: 'plant', x: 0, y: 15 }, { t: 'bench', x: 5, y: 19 } as any); cut(X, o => o.t === 'scooter' && o.x === 0 && o.y === 24);
  { const mk = X.blds.find(b => b.id === 'market'); if (mk) { mk.y += 1; mk.h -= 1; fillM(X, 0, 31, 8, 2, 's'); } }
  { const b = X.blds.find(q => q.kind === 'apt' && q.x === 26 && q.y === 18); if (b) { b.y = 22; b.h = 5; } fillM(X, 25, 16, 8, 6, 'p'); cut(X, o => (o.t === 'terrace' && o.y === 17) || (o.t === 'car' && o.x === 24 && o.y === 10)); X.objs.push({ t: 'terrace', x: 26, y: 20 }, { t: 'terrace', x: 28, y: 20 }, { t: 'terrace', x: 31, y: 20 }); }

  // ---- the older maps get the streets they were missing
  // more cars about, on every street that has lights
  const cars = (m: any, l: [string, number, number, string, number][]) => { if (m) m.carLanes.push(...l.map(([dir, at, start, color, speed]) => ({ dir, at, start, color, speed }))); };
  cars(X, [['left', 39, 48, '#c9b28a', 58], ['right', 41, 22, '#6a3a8a', 56], ['left', 49, 12, '#d8d8d8', 60], ['right', 7, 36, '#b5562a', 62], ['up', 36, 16, '#4a6a4a', 55]]);
  cars(A, [['down', 9, 2, '#d8a23a', 55], ['up', 11, 6, '#7a8a9a', 56]]);
  cars(PA, [['down', 31, 2, '#e8e8e8', 52], ['up', 33, 14, '#8a1a1a', 54]]);
  P.warps = P.warps.filter(w => w.to !== 'avenue'); A.warps = A.warps.filter(w => w.to !== 'panorama');
  cut(P, o => hits(o, 44, 33, 5, 5) && o.t !== 'ladder'); roadM(P, 45, 37, 3, 1, 'v'); P.roads[P.roads.length - 1].y = 34; P.roads[P.roads.length - 1].h = 4; { const r = P.roads.find(q => q.dir === 'v' && q.x === 0); if (r) r.h = 37; fillM(P, 0, 37, 3, 1, 's'); }
  K.blds = K.blds.filter(b => !(b.x === 0 && b.y === 9)); cut(K, o => hits(o, 0, 7, 10, 7) && o.t !== 'streetsign'); roadM(K, 0, 8, 10, 3, 'h'); K.roads[K.roads.length - 1].w = 13; fillM(K, 0, 11, 9, 3, 'p'); K.objs.push({ t: 'tree', x: 1, y: 12 }, { t: 'bench', x: 5, y: 12 }, { t: 'bin', x: 8, y: 13 }); cut(K, o => hits(o, 13, 10, 12, 4)); roadM(K, 13, 11, 12, 2, 'h'); fillM(K, 13, 10, 12, 4, 's'); fillM(K, 13, 10, 12, 3, 'r'); Object.assign(K.roads[K.roads.length - 1], { x: 10, y: 10, w: 15, h: 3 });
  grow(PE, 22, 20, 's'); roadM(PE, 0, 17, 20, 3, 'h'); fillM(PE, 20, 15, 2, 5, 's'); PE.objs.push({ t: 'tree', x: 3, y: 15 }, { t: 'bench', x: 8, y: 15 }, { t: 'bin', x: 12, y: 15 }); PE.roads.push({ x: 17, y: 17, w: 3, h: 3, dir: 'v' });
  grow(PA, 36, 20, 's'); { const r = PA.roads.find(q => q.dir === 'h')!; r.w = 34; fillM(PA, 30, r.y, 4, 3, 'r'); } roadM(PA, 31, 0, 3, 20, 'v'); PA.objs.push({ t: 'tree', x: 34, y: 3 }, { t: 'tree', x: 34, y: 14 });
  cut(KR, o => hits(o, 18, 11, 5, 6)); roadM(KR, 19, 11, 3, 6, 'v'); fillM(KR, 22, 11, 1, 6, 's'); fillM(KR, 18, 11, 1, 6, 's'); KR.roads[KR.roads.length - 1].y = 8; KR.roads[KR.roads.length - 1].h = 9;
  if (F) { const n = NORTH; northWoods(F, n); cut(F, o => hits(o, 21, 41 + n, 5, 4) && o.t !== 'busstop'); roadM(F, 22, 42 + n, 3, 3, 'v'); F.roads[F.roads.length - 1].y = 39 + n; F.roads[F.roads.length - 1].h = 6; F.carLanes = [{ dir: 'left', at: 39 + n, start: 30, speed: 60, color: '#6a7a5a' }, { dir: 'right', at: 41 + n, start: 6, speed: 60, color: '#e8e8e8' }] as any; }
  if (MT) { MT.ground.length = 56; MT.h = 56; MT.objs = MT.objs.filter(o => o.y < 56); MT.carLanes = [{ dir: 'left', at: 50, start: 40, speed: 58, color: '#8a5a3a' }, { dir: 'right', at: 52, start: 8, speed: 58, color: '#2a5aa8' }] as any; }

  // ---- the joins. World position of each map's corner: see the drawing at the top
  join(maps, 'xaravgi', 'T', 9, 11, 'lantern', 0); join(maps, 'lantern', 'L', 8, 10, 'hollow', 0); join(maps, 'lantern', 'R', 8, 10, 'kormazSt', 0); join(maps, 'hollow', 'B', 0, 2, 'panorama', 0);
  join(maps, 'kormazSt', 'R', 10, 12, 'overlook', 0); join(maps, 'overlook', 'B', 24, 26, 'stadium', 5); join(maps, 'xaravgi', 'R', 5, 7, 'stadium', 0); join(maps, 'stadium', 'B', 53, 55, 'paliatzi', -22);
  join(maps, 'paliatzi', 'B', 31, 33, 'rustworks', 16); join(maps, 'petarSt', 'B', 17, 19, 'rustworks', -6); join(maps, 'avenue', 'R', 10, 15, 'rustworks', 0); join(maps, 'xaravgi', 'R', 49, 51, 'petarSt', -32);
  join(maps, 'xaravgi', 'L', 49, 51, 'canal', -39); join(maps, 'kritisSt', 'R', 8, 10, 'canal', 0); join(maps, 'panorama', 'B', 45, 47, 'canal', -28); join(maps, 'canal', 'B', 17, 19, 'harbor', 28); join(maps, 'kritisSt', 'B', 19, 21, 'harbor', 1); join(maps, 'avenue', 'L', 10, 15, 'harbor', -4);
  join(maps, 'xaravgi', 'L', 21, 23, 'panorama', -1); if (F) join(maps, 'kormazSt', 'T', 10, 12, 'forest', 12); if (F && MT) join(maps, 'forest', 'L', 39 + NORTH, 41 + NORTH, M, 11 - NORTH);
  // the street signs people put up before the city was finished
  for (const [m, a, b] of [['avenue', /SKYLINE PARK/, 'RUSTWORKS \u2192'], ['panorama', /GRAND AVE/, 'HOLLOW PINES \u2191']] as [string, RegExp, string][]) for (const o of maps[m].objs) if (o.t === 'streetsign' && a.test(o.text || '')) o.text = b;
};
const M = 'mountain';
