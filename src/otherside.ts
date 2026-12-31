// THE OTHER SIDE: a mandatory mission in the Parnitha forest (amanitas and mad honey), and two other worlds behind it:
// the Dreamwood (amanita) and the Moon (honey). After the mission local dealers sell both. Eaten in the city they take
// you to the other world for a minute and a half, or, sometimes, the world you're standing in changes instead.
import { T, Dir } from './core';
import { HOOKS, SCRIPTS } from './story';
import { L, respect, Tg } from './story3';
import { LOOKS, ITEMS, statOf } from './data';
import { PEOPLE } from './people';
import { sfx } from './sfx';
import { makeEnt } from './world';
import type { Game } from './game';
import type { MapDef } from './maps';

export type Kind = 'dream' | 'moon' | 'dwarfs';
export interface Trip { kind: Kind; ret: { map: string; x: number; y: number; dir: Dir }; left: number; got: number; need: number; mission?: boolean; talked?: boolean }
const f = (g: Game, k: string) => g.flag(k);
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
export const tripOf = (g: Game) => (g.flag('trip') || null) as Trip | null;
const rng = (s: number) => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };

// ------------------------------------------------------------------ people
Object.assign(LOOKS, {
  thymios: { skin: '#dba882', hair: '#f0eee8', style: 'long', shirt: '#e8dcc0', jacket: '#6a5a3a', pants: '#5a4a34', shoes: '#3a2818', beard: true },
  poacher: { skin: '#e0b088', hair: '#3a2a1a', style: 'cap', cap: '#5a6a3a', shirt: '#7a3a2a', jacket: '#4a5a34', pants: '#3a3a2a', shoes: '#2a2018', mustache: true },
  poacherB: { skin: '#c89068', hair: '#1e1610', style: 'cap', cap: '#8a5a2a', shirt: '#4a5a6a', jacket: '#6a4a2a', pants: '#2e3428', shoes: '#2a2018', beard: true },
  poacherC: { skin: '#ecc4a0', hair: '#c8782a', style: 'short', shirt: '#8a8a4a', jacket: '#3a4a3a', pants: '#4a3a2a', shoes: '#2a2018', glasses: true },
  astrokiosk: { skin: '#e0b088', hair: '#6a6a6a', style: 'bald', shirt: '#f0f2f6', jacket: '#d8dce6', pants: '#d8dce6', shoes: '#8a8e9a', mustache: true },
});
ITEMS.amanita = { name: 'Amanita', price: 25, heal: undefined as any, trip: 'dream', desc: 'A red hat with white dots, prepared by an old man who knows how. Takes you somewhere else for a while.', icon: 'shroom', color: '#d8261e', brawl: false } as any;
ITEMS.madhoney = { name: 'Mad honey', price: 35, heal: undefined as any, trip: 'moon', desc: 'Dark, bitter honey from the rhododendron slopes. One spoon and gravity becomes a suggestion.', icon: 'honey', color: '#d8850e', brawl: false } as any;
// gathered raw in the forest: only an old man with a pot turns them into something you can take
ITEMS.rawcap = { name: 'Fresh red cap', price: 0, trip: 'dream', raw: true, desc: 'Picked in the forest. Better: let Old Hank prepare it first. Raw it works too, but it hurts, and you get less time over there.', icon: 'shroom', color: '#d8261e', brawl: false } as any;
ITEMS.rawcomb = { name: 'Dark honeycomb', price: 0, trip: 'moon', raw: true, desc: 'Dripping and almost black. Better: let Old Hank prepare it first. Raw it works too, but it hurts, and you get less time up there.', icon: 'honey', color: '#8a4a08', brawl: false } as any;
// only grows on the other side
ITEMS.moonglass = { name: 'Moonglass', price: 14, desc: 'A crystal from the Moon. Dealers pay well, gear gets better with it, and smashed on the ground ({items}, in a fight) it breaks anybody\'s guard. Even a boss\'s.', icon: 'crystal', color: '#a8d8ff', brawl: false } as any;
ITEMS.dreamglass = { name: 'Dreamglass', price: 12, desc: 'A crystal from the Dreamwood. It hums when you\'re tired. Sell it, build it into your gear, or smash it in a fight ({items}) to break everybody\'s guard.', icon: 'crystal', color: '#ff9ae8', brawl: false } as any;
PEOPLE.push({ key: 'thymios', name: 'OLD HANK', look: 'thymios', role: 'Beekeeper of Pinewood Ridge. Ninety-one. Maybe.', color: '#c8902a', names: ['OLD HANK'], traits: [
  'Lives in the forest with forty hives and no telephone. The bees tell him who\'s coming.',
  'Has picked mushrooms for sixty years. Has one good eye and says the two facts are connected.',
  'Never let anybody pick their own. "You\'ll find the wrong one. Everybody finds the wrong one."'] },
{ key: 'pigeonking', name: 'THE PIGEON KING', look: 'grandma', role: 'Ruler of the Dreamwood.', color: '#8a4ac8', names: ['THE PIGEON KING'], had: g => !!g.flag('metKing'), traits: [
  'Every pigeon you ever chased off a bench reports to him.', 'Knows what\'s coming. Says it in crumbs.'] },
{ key: 'moonqueen', name: 'MELISSA, QUEEN OF THE MOON', look: 'grandma', role: 'Beekeeper of the tides.', color: '#e0a930', names: ['MELISSA'], had: g => !!g.flag('metQueen'), traits: [
  'The moon is a honeycomb. She has the paperwork.', 'Bees go there in winter. Nobody ever asked.'] });

// ------------------------------------------------------------------ the three maps
function forest(): MapDef {
  const W = 46, H = 44, R = rng(4242), G = Array.from({ length: H }, () => Array(W).fill('d')) as string[][], objs: any[] = [], taken = new Set<string>();
  const n2 = (x: number, y: number) => Math.sin(x * 0.55 + 1.3) * Math.cos(y * 0.43) + Math.sin((x + y) * 0.27 + 2) * 0.8;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = n2(x, y); G[y][x] = v > 0.75 ? '"' : v > -0.35 ? '.' : 'd'; }
  // the road at the bottom, with the bus stop
  for (let x = 0; x < W; x++) { G[38][x] = 's'; G[39][x] = G[40][x] = 'r'; G[41][x] = 's'; }
  // trails: from the bus stop up to the hut, with branches to the clearings
  const BRUSH: [number, number][] = []; for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) if (!((a === -1 || a === 2) && (b === -1 || b === 2))) BRUSH.push([a, b]);   // four tiles wide
  const trail = (pts: [number, number][]) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= l; k++) { const wob = Math.round(Math.sin(k * 0.6 + i) * 0.7), hz = Math.abs(x1 - x0) > Math.abs(y1 - y0), x = Math.round(x0 + (x1 - x0) * k / l) + (hz ? 0 : wob), y = Math.round(y0 + (y1 - y0) * k / l) + (hz ? wob : 0); for (const [a, b] of BRUSH) if (G[y + b]?.[x + a] && G[y + b][x + a] !== 'r' && G[y + b][x + a] !== 's') { G[y + b][x + a] = 'd'; taken.add(`${x + a},${y + b}`); } } } };
  trail([[23, 37], [22, 30], [26, 23], [23, 15], [23, 9]]); trail([[22, 30], [12, 28], [7, 24]]); trail([[26, 23], [35, 24], [40, 20]]); trail([[23, 15], [12, 13], [7, 9]]); trail([[23, 12], [34, 11], [39, 8]]);
  const clear = (cx: number, cy: number, r: number, ch?: string) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - cx, y - cy) <= r && !'rs'.includes(G[y][x])) { taken.add(`${x},${y}`); if (ch) G[y][x] = ch; } };
  trail([[7, 24], [8, 16], [7, 9]]); trail([[40, 20], [41, 14], [39, 8]]); trail([[7, 24], [10, 32], [22, 34]]); trail([[40, 20], [38, 30], [26, 35]]);   // and round trips, so nowhere is a dead end
  clear(23, 7, 6.2, '.'); clear(7, 24, 3.8); clear(40, 20, 3.8); clear(7, 9, 3.8); clear(39, 8, 4.2, '"'); clear(17, 21, 4.6, '.'); clear(32, 17, 3.8, '.'); clear(32, 30, 4.2, '"'); clear(14, 33, 3.4, '.');   // meadows
  const put = (t: string, x: number, y: number, o: any = {}) => objs.push({ t, x, y, ...o });
  // the beekeeper's place
  for (const [x, y, v] of [[17, 6, 0], [18, 8, 1], [17, 10, 2], [28, 5, 3], [29, 7, 1], [28, 9, 0]]) put('beehive', x, y, { v });
  put('campfire', 24, 8); put('log', 22, 9); put('log', 25, 9, { v: 1 }); put('bin', 20, 5);
  put('amanita', 7, 23, { v: 1, id: 'a1' }); put('amanita', 40, 19, { v: 2, id: 'a2' }); put('amanita', 7, 8, { v: 3, id: 'a3' });
  put('amanita', 17, 19, { v: 1, id: 'a4' }); put('amanita', 33, 31, { v: 2, id: 'a5' }); put('amanita', 13, 33, { v: 3, id: 'a6' }); put('amanita', 34, 17, { v: 1, id: 'a7' });
  put('wildhive', 39, 6, { id: 'h1' }); put('wildhive', 19, 21, { id: 'h2' }); put('wildhive', 31, 28, { id: 'h3' });
  put('rock', 9, 24, { v: 1 }); put('rock', 42, 21, { v: 2 }); put('rock', 5, 10); put('rock', 36, 7, { v: 1 }); put('stump', 38, 21); put('stump', 9, 9); put('busstop', 25, 38);
  // the trees: thick, but never on a trail
  const used = new Set<string>(); for (const o of objs) for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) used.add(`${o.x + i},${o.y + j}`);
  const ok = (x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = `${x + i},${y + j}`; if (x + i < 0 || y + j < 0 || x + i >= W || y + j > 36 || taken.has(k) || used.has(k) || 'rs'.includes(G[y + j][x + i])) return false; } return true; };
  // groves with room between them: thick at the rim, scattered inside
  for (let y = 0; y < 37; y++) for (let x = 0; x < W; x++) { const r = R(), edge = x < 2 || x > W - 4 || y < 2, grove = Math.sin(x * 0.42 + 0.7) * Math.cos(y * 0.37 + 1.1) > 0.25; if (r < (edge ? 0.85 : grove ? 0.5 : 0.07) && ok(x, y, 2, 2)) { put(R() < 0.8 ? 'pine' : 'tree', x, y); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) used.add(`${x + i},${y + j}`); } else if (r > 0.975 && ok(x, y, 1, 1)) { put(pick2(R, ['rock', 'stump', 'bush', 'log', 'toadstool']), x, y, { v: Math.floor(R() * 3) }); used.add(`${x},${y}`); } else if (r > 0.84 && ok(x, y, 1, 1)) { put('fern', x, y, { v: Math.floor(R() * 3) }); used.add(`${x},${y}`); } }
  for (let k = 0; k < 200; k++) { const x = Math.floor(R() * W), y = 42 + Math.floor(R() * 2); if (x < W - 1 && !used.has(`${x},${y}`) && R() < 0.4) { put('fern', x, y); used.add(`${x},${y}`); } }
  return { id: 'forest', name: 'PINEWOOD RIDGE', w: W, h: H, ground: G, objs, blds: [{ x: 21, y: 2, w: 5, h: 3, kind: 'house', wall: '#a87a4a', door: 2 } as any], warps: [],
    npcs: [
      { id: 'thymios', x: 23, y: 7, dir: 'down', look: 'thymios', script: 'thymios', name: 'Old Hank' },
      // the three of them round the big hive, once it's honey time
      { id: 'poacher', x: 39, y: 8, dir: 'down', look: 'poacher', name: 'Honey hunter', showIf: 'sawKing', hideIf: 'beatPoachers',
        trainer: { name: 'THE HONEY HUNTERS', gang: ['poacherB', 'poacherC'], range: 4, team: [['thug', 11], ['hooligan', 11], ['pickpocket', 12]], flag: 'beatPoachers', money: 80, intro: 'This hive is ours. The honey is ours. The forest is ours. We have an app.', lose: 'Fine! Take the honey! The bees like you better anyway!', after: 'We\'re just... hiking. We\'re hikers now.' } },
      { id: 'poacherB', x: 38, y: 6, dir: 'right', look: 'poacherB', script: 'poacherB', name: 'Honey hunter', showIf: 'sawKing', hideIf: 'beatPoachers' }, { id: 'poacherC', x: 40, y: 6, dir: 'left', look: 'poacherC', script: 'poacherB', name: 'Honey hunter', showIf: 'sawKing', hideIf: 'beatPoachers' },
      { id: 'hiker', x: 20, y: 33, dir: 'right', look: 'tourist', script: 'hiker', name: 'Lost hiker', wander: 2 },
    ] as any, roads: [{ x: 0, y: 39, w: W, h: 2, dir: 'h' }], crossings: [], carLanes: [], locked: { '23,4': 'Old Hank\'s hut. A handwritten sign: "KNOCK. THE BEES WILL OPEN."' }, mood: 'forest', wild: true } as any;
}
/** the woods behind the hut, up to where the city ends (rows 0 to n - 1, added in widen.ts): a round trip along the top, a clearing with a view, and trees as thick as everywhere else. The trees that used to stand along the old edge make room where the trails come through */
export function northWoods(m: MapDef, n: number) {
  const W = m.w, R = rng(9191), G = m.ground, way = new Set<string>(), used = new Set<string>(), k = (x: number, y: number) => x + ',' + y, big = (t: string) => t === 'pine' || t === 'tree';
  for (let y = 0; y < n; y++) for (let x = 0; x < W; x++) { const v = Math.sin(x * 0.55 + 1.3) * Math.cos((y - n) * 0.43) + Math.sin((x + y - n) * 0.27 + 2) * 0.8; G[y][x] = v > 0.75 ? '"' : v > -0.35 ? '.' : 'd'; }
  const spot = (cx: number, cy: number, r: number, ch: string, low = n + 4) => { for (let y = 1; y < low; y++) for (let x = 1; x < W - 1; x++) if (Math.hypot(x - cx, y - cy) <= r) { way.add(k(x, y)); if (y < n || ch === 'd') if (!m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) G[y][x] = ch; } };
  const trail = (p: [number, number][]) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b] = p[i], [c, d] = p[i + 1], l = Math.ceil(Math.hypot(c - a, d - b) * 2); for (let q = 0; q <= l; q++) spot(a + (c - a) * q / l + Math.sin(q * 0.31 + i) * 0.5, b + (d - b) * q / l, 1.7, 'd', n + 12); } };
  spot(24, 5.5, 4.4, '.'); spot(8, 6, 3.2, '"'); spot(38, 6, 3.2, '"'); trail([[7, n + 9], [7, n + 2], [8, 6], [16, 4.5], [24, 6], [31, 4.5], [38, 6], [39, n + 1], [39, n + 7]]); trail([[17, n + 5], [17, n], [21, 7]]); trail([[29, n + 5], [29, n], [26, 7]]);
  m.objs = m.objs.filter((o: any) => { const s = big(o.t) ? 2 : 1; if (!big(o.t) && !['rock', 'stump', 'bush', 'log', 'toadstool', 'fern'].includes(o.t) || o.id || (o.t === 'log' || o.t === 'rock' || o.t === 'stump') && o.y > n + 3) return true; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (way.has(k(o.x + i, o.y + j))) return false; return true; });
  for (const o of m.objs as any[]) { const s = big(o.t) ? 2 : 1; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) used.add(k(o.x + i, o.y + j)); }
  const put = (t: string, x: number, y: number, e: any = {}) => { m.objs.push({ t, x, y, ...e } as any); const s = big(t) ? 2 : 1; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) used.add(k(x + i, y + j)); };
  put('log', 22, 4); put('log', 26, 4, { v: 1 }); put('stump', 24, 3); put('rock', 6, 5, { v: 2 }); put('rock', 40, 5, { v: 1 }); put('toadstool', 9, 8, { v: 1 }); put('toadstool', 36, 8, { v: 2 });
  const ok = (x: number, y: number, s: number) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (x + i >= W || y + j > n || way.has(k(x + i, y + j)) || used.has(k(x + i, y + j))) return false; return true; };
  for (let y = 0; y < n; y++) for (let x = 0; x < W; x++) { const r = R(), edge = x < 2 || x > W - 4 || y < 2, grove = Math.sin(x * 0.42 + 0.7) * Math.cos((y - n) * 0.37 + 1.1) > 0.25; if (r < (edge ? 0.85 : grove ? 0.5 : 0.1) && ok(x, y, 2)) put(R() < 0.8 ? 'pine' : 'tree', x, y); else if (r > 0.975 && ok(x, y, 1)) put(pick2(R, ['rock', 'stump', 'bush', 'log', 'toadstool']), x, y, { v: Math.floor(R() * 3) }); else if (r > 0.84 && ok(x, y, 1)) put('fern', x, y, { v: Math.floor(R() * 3) }); }
}
const pick2 = (R: () => number, a: string[]) => a[Math.floor(R() * a.length)];
/** an island floating in the void: X is nothing at all */
export function island(id: Kind, W: number, H: number, ch: string, seed: number, name: string): { m: MapDef; free: (x: number, y: number, w?: number, h?: number) => boolean; put: (t: string, x: number, y: number, o?: any) => void; R: () => number } {
  const R = rng(seed), G = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => { const a = Math.atan2(y - H / 2, x - W / 2), k = Math.hypot((x - W / 2 + 0.5) / (W / 2 - 1), (y - H / 2 + 0.5) / (H / 2 - 1)); return k < 0.9 + 0.09 * Math.sin(a * 5 + seed) + 0.05 * Math.sin(a * 9) ? ch : 'X'; })) as string[][];
  const objs: any[] = [], used = new Set<string>();
  const free = (x: number, y: number, w = 1, h = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (G[y + j]?.[x + i] !== ch || used.has(`${x + i},${y + j}`)) return false; return true; };
  const put = (t: string, x: number, y: number, o: any = {}) => { objs.push({ t, x, y, ...o }); const s = SIZE[t] || [1, 1]; for (let j = 0; j < s[1]; j++) for (let i = 0; i < s[0]; i++) used.add(`${x + i},${y + j}`); };
  return { m: { id, name, w: W, h: H, ground: G, objs, blds: [], warps: [], npcs: [], roads: [], crossings: [], carLanes: [], locked: {}, mood: id, wild: true, dream: true } as any, free, put, R };
}
export const SIZE: Record<string, [number, number]> = { gshroom: [2, 2], spiraltree: [1, 1], pigeonking: [2, 2], moonqueen: [2, 2], crater: [2, 2], lander: [3, 2], kiosk: [2, 1], forge: [3, 2], dwarfhut: [2, 2], boulder: [2, 2] };
/** ponds of nothing: holes right through the island, never on a path */
export function holes(I: ReturnType<typeof island>, n: number, keep: (x: number, y: number) => boolean) {
  const { m, R, free } = I; for (let k = 0, made = 0; k < 400 && made < n; k++) { const cx = 5 + R() * (m.w - 10), cy = 4 + R() * (m.h - 8), rx = 1.6 + R() * 1.9, ry = 1.3 + R() * 1.4, c: [number, number][] = []; let ok = true;
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1 && ok; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (d > 1.45) continue; if (keep(x, y) || !free(x, y)) { ok = false; break; } if (d < 1) c.push([x, y]); }
    if (!ok || c.length < 5) continue; for (const [x, y] of c) (m.ground[y] as any)[x] = 'X'; made++; }
}
/** keep the middle of the island open so you can always get about */
export function scatter(I: ReturnType<typeof island>, list: [string, number][], keep: (x: number, y: number) => boolean) {
  const { m, R, free, put } = I; for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { if (keep(x, y)) continue; const r = R(); let a = 0; for (const [t, p] of list) { a += p; if (r < a) { const s = SIZE[t] || [1, 1]; if (free(x, y, s[0], s[1]) && (s[0] < 2 || free(x - 1, y - 1, s[0] + 2, s[1] + 2))) put(t, x, y, { v: Math.floor(R() * 6) }); break; } } }
}
function dreamwood() {
  const I = island('dream', 42, 34, 'T', 7, 'THE DREAMWOOD'); I.put('pigeonking', 20, 5); const path = (x: number, y: number) => Math.abs(x - 21 - Math.sin(y * 0.5) * 3) < 1.6 || Math.abs(y - 18 - Math.sin(x * 0.4) * 2) < 1.4 || Math.hypot(x - 21, y - 7) < 5 || Math.hypot(x - 21, y - 28) < 3;
  holes(I, 7, path); scatter(I, [['gshroom', 0.2], ['spiraltree', 0.055], ['eyeflower', 0.13], ['glowcap', 0.15], ['crystal', 0.05]], path);
  for (let y = 2; y < I.m.h - 2; y++) for (let x = 2; x < I.m.w - 2; x++) if (I.free(x, y) && path(x, y) && I.R() < 0.16 && Math.hypot(x - 21, y - 28) > 1.5) I.put('glowcap', x, y, { v: Math.floor(I.R() * 6) });
  for (let i = 0; i < 10; i++) I.m.objs.push({ t: 'wisp', x: 21, y: 26, v: i } as any); for (let i = 0; i < 16; i++) I.m.objs.push({ t: 'glassnode', x: -9, y: -9, v: i, gone: true } as any); return I.m;
}
function moon() {
  const I = island('moon', 44, 36, 'M', 19, 'THE MOON');
  // the queen's comb stands on a rock in the middle of a crack: you have to jump
  I.put('moonqueen', 21, 5); for (let y = 2; y < 12; y++) for (let x = 15; x < 30; x++) { const d = Math.hypot((x - 21.5) / 1.25, y - 6); if (d > 3.3 && d < 4.75 && I.free(x, y)) I.put('crack', x, y); }
  I.put('lander', 31, 22); I.put('kiosk', 12, 20, { text: 'moon' }); I.m.npcs.push({ id: 'moonkiosk', x: 14, y: 21, dir: 'down', look: 'astrokiosk', script: 'moonkiosk', name: 'Honey Bob' } as any);
  const keep = (x: number, y: number) => Math.hypot((x - 21.5) / 1.25, y - 6) < 6 || Math.hypot(x - 22, y - 28) < 3 || Math.hypot(x - 14, y - 21) < 3 || Math.abs(x - 22 - Math.sin(y * 0.6) * 2) < 1.3;
  holes(I, 6, keep); scatter(I, [['crater', 0.06], ['moonrock', 0.07], ['moonflag', 0.005], ['combrock', 0.035]], keep);
  for (let i = 0; i < 10; i++) I.m.objs.push({ t: 'wisp', x: 22, y: 27, v: 10 + i } as any); for (let i = 0; i < 16; i++) I.m.objs.push({ t: 'glassnode', x: -9, y: -9, v: 20 + i, gone: true } as any); return I.m;
}
const extPrev = HOOKS.extendMaps;
HOOKS.extendMaps = (maps: Record<string, MapDef>) => { extPrev?.(maps); maps.forest = forest(); maps.dream = dreamwood(); maps.moon = moon(); };
const START: Record<Kind, { x: number; y: number }> = { dream: { x: 21, y: 28 }, moon: { x: 22, y: 28 }, dwarfs: { x: 23, y: 31 } };

// ------------------------------------------------------------------ going there and coming back
const nodes = (g: Game) => g.world.def.objs.filter(o => o.t === 'glassnode') as any[];
const wisps = (g: Game) => g.world.def.objs.filter(o => o.t === 'wisp') as any[];
function scatterWisps(g: Game, n: number, glass = 0) {
  const w = g.world, s = START[g.save.map as Kind], c: [number, number][] = [], seen = new Set([s.x + ',' + s.y]), q = [[s.x, s.y]];
  while (q.length) { const [x, y] = q.shift()!; if (Math.hypot(x - s.x, y - s.y) > 6) c.push([x, y]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (y + b); if (!seen.has(k) && !w.blocked(x + a, y + b, g.player)) { seen.add(k); q.push([x + a, y + b]); } } }
  const used: [number, number][] = [];
  // crystals grow away from the middle, never two together, and never where you'd be walled in
  nodes(g).forEach((o, i) => { o.gone = i >= glass; o.x = o.y = -9; if (o.gone) return; for (let k = 0; k < 40; k++) { const p = pick(c); if (!p || used.some(u => Math.hypot(u[0] - p[0], u[1] - p[1]) < 3) || w.def.objs.some(q => q !== o && q.t !== 'wisp' && q.x === p[0] && q.y === p[1])) continue; o.x = p[0]; o.y = p[1]; used.push(p); return; } o.gone = true; });
  wisps(g).forEach((o, i) => { o.gone = i >= n; if (o.gone) return; let best = c[0], bd = -1; for (let k = 0; k < 14; k++) { const p = pick(c); if (!p) break; const d = Math.min(20, ...used.map(u => Math.hypot(u[0] - p[0], u[1] - p[1]))); if (d > bd) { bd = d; best = p; } } if (best) { o.x = best[0]; o.y = best[1]; used.push(best); } });
}
/** online: whoever started the trip keeps the list of what still lies around over there, for everybody */
const lie = (l: any[]) => l.map(o => [o.x, o.y, o.gone ? 1 : 0]);
function note(g: Game) { const t = tripOf(g) as any; if (t && g.coop) { t.w = lie(wisps(g)); t.n = lie(nodes(g)); } }
function follow(g: Game, t: any) { for (const [l, q] of [[wisps(g), t.w], [nodes(g), t.n]] as [any[], any[]][]) if (q) l.forEach((o, i) => { if (!q[i]) return; o.x = q[i][0]; o.y = q[i][1]; if (q[i][2]) o.gone = true; else if (o.gone && !o.mine) o.gone = false; }); }
HOOKS.tripMsg = (g: Game, d: any) => { const t = tripOf(g) as any; if (!t || t.by !== g.coop?.s.me) return; const o = (d.w !== undefined ? wisps(g)[d.w] : nodes(g)[d.n]) as any; if (!o || o.gone) return; o.gone = true; if (d.w !== undefined) picked(g, t); note(g); };
function picked(g: Game, t: Trip) {
  t.got++; if (t.mission) g.ui.toast(`${t.kind === 'dream' ? 'THOUGHT' : 'HONEY DROP'} ${t.got}/${t.need}`);
  else { t.left += 8; g.ui.toast('+8 SECONDS'); }   // a thought, a drop: a little longer over there
  if (t.mission && t.got >= t.need) g.objective(t.kind === 'dream' ? 'Talk to the Pigeon King.' : 'Jump the crack and talk to the queen in the comb.');
}
export async function enter(g: Game, kind: Kind, mission = false, raw = false) {
  const p = g.player, ret = { map: g.save.map, x: p.x, y: p.y, dir: p.dir }; HOOKS.seatOff?.(g); HOOKS.flightOff?.(g);
  (g as any).warpK = 1; sfx.play('whisper'); await g.wait(1.1); await g.fadeTo(1);
  const dw = kind === 'dwarfs', need = mission ? (dw ? 0 : 3) : 6; g.set('trip', { kind, ret, left: mission ? -1 : dw ? 120 : raw ? 55 : 90, got: 0, need, mission, by: g.coop?.s.me, id: Math.floor(Math.random() * 1e9) } as any);
  g.loadMap(kind, START[kind].x, START[kind].y, 'up'); scatterWisps(g, need, mission && !dw ? 0 : 16); note(g); (g as any).warpK = 0; sfx.play('success');
  if (mission && !dw) g.objective(kind === 'dream' ? 'The Dreamwood: pick up your 3 lost thoughts (they glow).' : 'The Moon: catch 3 honey drops. Hold a direction and press jump: gravity is off duty.');
  await g.wait(0.4); await g.fadeTo(0); g.ui.location(g.world.def.name);
  if (dw) { g.ui.toast(mission ? 'SOMEBODY IS SHOUTING ABOUT RENT' : '120 SECONDS. BREAK THE ORE ({use})'); return; }
  g.ui.toast(mission ? (kind === 'dream' ? 'FIND YOUR 3 LOST THOUGHTS' : 'LOW GRAVITY: HOLD A DIRECTION AND JUMP ({jump})') : `${raw ? 55 : 90} SECONDS. BREAK THE CRYSTALS ({use})`);
}
export async function leave(g: Game) {
  const t = tripOf(g); if (!t) return; (g as any).warpK = 1; sfx.play('whisper'); await g.wait(0.7); await g.fadeTo(1);
  g.set('trip', null); const m = g.maps[t.ret.map] && !(g.maps[t.ret.map] as any).dream ? t.ret : { map: 'home', x: 1, y: 4, dir: 'down' as Dir };
  g.loadMap(m.map, m.x, m.y, m.dir); (g as any).warpK = 0; await g.wait(0.3); await g.fadeTo(0); g.ui.location(g.world.def.name);
  if (!t.mission) { for (const q of g.save.party) q.hp = statOf(q, 'hp'); const n = (t as any).glass || 0; g.ui.toast(n ? `BACK WITH ${n} ${t.kind === 'dream' ? 'DREAMGLASS' : t.kind === 'moon' ? 'MOONGLASS' : 'PIECES OF ORE'}, FULL HP` : 'BACK. EMPTY POCKETS, FULL HP'); if (n >= 25) respect(g, 1); }
}
let busyT = 0;
/** eat one, anywhere in the city */
export async function eat(g: Game, kind: Kind, raw = false): Promise<boolean> {
  if (g.drive) { await g.say('(Not while driving. You\'d end up on the moon AND in a fountain.)'); return false; }
  if (tripOf(g)) { await g.say('(You\'re already there. There is no more there than this.)'); return false; }
  if (morph.t > 0) { await g.say('(The world is still busy changing. Let it finish.)'); return false; }
  if (g.wanted >= 1 && !g.law.evading) { await g.say('(Not with the police watching. They\'d want to come along.)'); return false; }
  if (g.watch || g.chase) { await g.say('(Finish this first. One reality at a time.)'); return false; }
  if (raw) { if (await g.ask(kind === 'dream' ? '(Raw. Old Hank has a word for people who eat them raw. The word is "cousin".)' : '(Straight from the comb. Nobody has told you how much is too much, and the comb isn\'t going to.)', ['EAT IT ANYWAY', 'BETTER NOT'], undefined, 1) !== 0) return false; const q = g.save.party[0]; q.hp = Math.max(1, Math.round(q.hp * 0.6)); }
  HOOKS.act?.(g, g.player, 'eat', 2.6, kind === 'moon' ? 'honey' : 'shroom'); sfx.play('open'); await g.say(raw ? '(It tastes like a mistake. The mistake starts working at once. You\'ll have less time over there, and your stomach wants a word.)' : kind === 'dwarfs' ? pick(['(It tastes like a library that caught fire. The floor gets closer. No: you get shorter.)', '(You chew. Somewhere far below, somebody hits an anvil, and your teeth hear it first.)']) : kind === 'dream' ? pick(['(It tastes like a wet book. For a while, nothing. Then the sidewalk clears its throat.)', '(You chew. A pigeon stops, looks at you, and salutes.)']) : pick(['(Bitter. Then sweet. Then your feet stop agreeing with the ground.)', '(One spoon. Somewhere above you, something very big starts to buzz.)']));
  // (half the time it is only the city that changes, but never while Hank waits for his crystals, and never twice in a row)
  const need = f(g, 'o5Start') && !f(g, 'o5String') && !f(g, 'ch6Start');
  if (kind !== 'dwarfs' && !g.world.def.indoor && !need && !f(g, 'morphLast') && Math.random() < 0.4) { g.set('morphLast'); morph.kind = kind; morph.t = morph.max = 60; morph.seed++; morph.map = g.save.map; g.ui.toast(kind === 'dream' ? 'THE CITY IS GROWING. 60s' : 'GRAVITY HAS LEFT THE CITY. 60s'); sfx.play('success'); return true; }
  g.set('morphLast', false); g.runLater(() => enter(g, kind, kind === 'dwarfs' && !f(g, 'dwarfDone'), raw)); return true;
}
/** the world you're in changes instead: drawn by the renderer (r3d/wild.ts) */
export const morph = { kind: 'dream' as Kind, t: 0, max: 60, seed: 1, map: '' };
(window as any).__morph = morph;

// ------------------------------------------------------------------ the mission
const THY = 'Old Hank', ME = 'MARS';
const sms = (g: Game, who: string, text: string) => g.say(`"${text}"`, `${who} (SMS)`);
const OBJ1 = 'First the red caps: find 3 patches in the forest (west, east, up by the rocks) and bring them to Old Hank. The honey comes later.', OBJ2 = 'Now the honey: find the big wild hive, high up in the north-east of the forest, and bring the dark honey to Old Hank.';
const PATCH = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'];
const shrooms = (g: Game) => PATCH.filter(k => f(g, 'shroom_' + k)).length;
async function begin(g: Game) {
  g.set('forestStart'); g.set('objAfterForest', g.flag('obj') || '');
  await g.say('*BZZZT*');
  await sms(g, 'MR BADLUCK', 'My boy. My knee hurts. The left one. It only hurts when something is coming, and it has not hurt like this since the great flood.');
  await sms(g, 'MR BADLUCK', 'Half my regulars sit in front of a drink and forget to drink it. In MY bar. When my grandfather did not understand a thing, he went up to the ridge and asked.');
  await g.say('...Did you say your KNEE?', ME);
  await sms(g, 'MR BADLUCK', 'Old Hank. The beekeeper, on Pinewood Ridge. Take the bus. Bring respect. Do NOT bring perfume.');
  g.objective('Take the bus to Pinewood Ridge and find Old Hank, the beekeeper.');
}
SCRIPTS.thymios = async g => {
  if (f(g, 'forestDone') || !f(g, 'forestStart')) {
    if (!f(g, 'forestDone')) { await g.say('You smell of the city. The bees don\'t like it. Come back when somebody sends you.', THY); return; }
    const i = await g.ask(pick(['The boy who went to the moon. The bees talk about you.', 'Sit. Or don\'t. The forest doesn\'t mind.']), ['PREPARE WHAT I FOUND', 'BUY', 'CRYSTALS INTO GEAR', 'JUST TALK', 'BYE'], THY, 4);
    if (i === 0) { const b = g.save.bag, a = b.rawcap || 0, c = b.rawcomb || 0; if (!a && !c) { await g.say('Found what? Your hands are empty. Seven patches, three wild hives. They come back every night.', THY); return; } sfx.play('open'); await g.say('(He works over the fire without talking. The bees supervise.)'); b.rawcap = b.rawcomb = 0; b.amanita = (b.amanita || 0) + a; b.madhoney = (b.madhoney || 0) + c; sfx.play('success'); g.ui.toast([a ? `+${a} AMANITA` : '', c ? `+${c} MAD HONEY` : ''].filter(Boolean).join('  ·  ')); await g.say('There. Prepared. One at a time, boy. Not like my cousin.', THY); }
    else if (i === 1) await g.shop(['amanita', 'madhoney'], THY); else if (i === 2) { await g.say('Glass from over there. My grandfather put it in his knife. Nobody argued with my grandfather.', THY); await g.glassUpgrade(THY); } else if (i === 3) await g.say(pick(['Never pick them yourself. There are nine that look like this one, and eight of them send you somewhere you don\'t come back from.', 'The pigeon says hello. He says you still owe him a pretzel.', 'City people ask what it means. It means you ate something from an old man in a forest.']), THY); return;
  }
  const n = shrooms(g);
  if (!f(g, 'forestAsked')) {
    await g.say('(An old man in a coat full of bees. The bees seem to like it there.)');
    await g.say('BadLuck sent you. The knee, was it? In \'74 he sent me a senator.', THY);
    await g.say('People are waking up empty. Somebody\'s digging up their dreams and selling them. A man in a hat told me you know the way in.', ME);
    await g.say('I know the old way. Not the door. A door is for taking things. The old way is only for looking. For that I need two things, and my legs are older than the road.', THY);
    await g.say('One. The red hats, with white dots. Three patches of them. And only then, two: the honey. Never the other way round. Honey on an empty head is how I lost my cousin.', THY);
    await g.say('So. First the red hats. West, east, up by the rocks. I won\'t point. Walk slowly and look between the trees: they\'re red, boy, they\'re not hiding. You bring, I prepare.', THY);
    await g.say('Can\'t I just eat one on the way?', ME);
    await g.say('You can. My cousin did. He was a very good cousin. You bring, I PREPARE.', THY);
    g.set('forestAsked'); g.objective(OBJ1); return;
  }
  if (n < 3 && !f(g, 'sawKing')) { await g.say(n ? `Red hats: ${n} of 3. Walk, boy. The forest only opens for feet.` : 'No red hats yet. First the red hats, then the honey. West, east, up by the rocks. The forest only opens for feet.', THY); return; }
  if (!f(g, 'sawKing')) {
    if (!f(g, 'gaveCaps')) { g.set('gaveCaps'); await g.say('Three red hats. Beautiful. Give them here.', THY); HOOKS.give?.(g, g.player, g.world.ents.find(e => e.id === 'thymios'), 'shroom'); await g.wait(1.5); }
    await g.say('(He works by the fire for an hour without a word. A pot, a cloth, something he counts under his breath. The bees go quiet.)');
    await g.say('First the red hat. It opens the wood. Somebody there will talk to you. Be polite. He has a lot of cousins.', THY);
    if (await g.ask('(He holds out a wooden cup. It smells like rain in a library.)', ['DRINK IT', 'GIVE ME A MINUTE'], THY, 1) !== 0) return;
    HOOKS.act?.(g, g.world.ents.find(e => e.id === 'thymios'), 'lookdown', 2, null); HOOKS.act?.(g, g.player, 'drink', 2.4, 'cup'); await g.wait(1.5);
    g.runLater(() => enter(g, 'dream', true)); return;
  }
  if (!f(g, 'gotComb')) {
    if (!f(g, 'honeyAsked')) {
      g.set('honeyAsked'); await g.say('You\'re back. Your eyes are the right size again. Good. Now, two: the honey.', THY);
      await g.say('Not from my hives. The wild one. It hangs in a split tree, high up in the north-east, and the honey in it is almost black. There are small wild hives too. Leave those: that\'s breakfast honey.', THY);
      await g.say('And there are three men standing round it, with nets. They have an app. You\'ll hear them before you see them.', THY); g.objective(OBJ2); return;
    }
    await g.say('The dark honey, boy. The big wild hive, north-east. Follow the arguing.', THY); g.objective(OBJ2); return;
  }
  await g.say('That\'s the one. Look how slowly it moves. It has nowhere to be. This one goes up.', THY);
  if (await g.ask('(A spoon. The honey is almost black. It moves very slightly on its own.)', ['EAT IT', 'GIVE ME A MINUTE'], THY, 1) !== 0) return;
  HOOKS.act?.(g, g.world.ents.find(e => e.id === 'thymios'), 'lookdown', 2, null); HOOKS.act?.(g, g.player, 'eat', 2.4, 'honey'); await g.wait(1.5);
  g.runLater(() => enter(g, 'moon', true));
};
SCRIPTS.poacherB = async g => { await g.say(pick(['Don\'t touch the net. It\'s a rental.', 'Forty dollars a gram. FORTY. And he wants to sell it for thirty-five. That\'s my partner. That\'s who I work with.', 'The bees keep looking at me. Why do they only look at me?']), 'Honey hunter'); if (!f(g, 'beatPoachers')) { const q = g.world.ents.find(e => e.id === 'poacher' && !e.hidden); if (q) { await g.trainerEncounter(q); g.refreshNpcs(); } } };
SCRIPTS.hiker = async g => { await g.say(pick(['Hello! Is this Yosemite?', 'I followed the app. The app followed a raccoon. Now it is me, the app and the raccoon.', 'I have been here since Sunday. The bees are very nice hosts.']), 'Lost hiker'); };
SCRIPTS.obj_amanita = async g => {
  const o = g.lastObj; if (o.gone) return;
  if (f(g, 'forestDone')) { g.set('pick_' + o.id, g.day); o.gone = true; const n = 1 + (Math.random() < 0.35 ? 1 : 0); g.save.bag.rawcap = (g.save.bag.rawcap || 0) + n; sfx.play('coin'); g.ui.toast(`+${n} FRESH RED CAP`); if (!f(g, 'gatherHint')) { g.set('gatherHint'); await g.say('(You wrap them in your sleeve. Raw, they\'re no use to anybody. The old man prepares them. They grow back overnight.)'); } return; }
  if (!f(g, 'forestAsked')) { await g.say('(Red hats with white dots. Beautiful, and none of your business. Old Hank picks these. Nobody else.)'); return; }
  if (shrooms(g) >= 3) { await g.say('(You have three. Greedy people in this forest end up in Old Hank\'s stories.)'); return; }
  HOOKS.act?.(g, g.player, 'kneel', 1.6, 'shroom'); await g.wait(0.9); g.set('shroom_' + o.id); o.gone = true; sfx.play('coin'); const n = shrooms(g); g.ui.toast(`AMANITA ${n}/3`);
  await g.say(['(You put them in your hoodie pocket. The hoodie feels warmer.)', '(Second patch. One of them seems to be looking at you. You apologise and take it anyway.)', '(That\'s all three. The forest has gone very quiet, like a waiter when you ask for the check.)'][n - 1] || '(Got it.)');
  if (n >= 3) g.objective('Bring the three red caps to Old Hank at his hut.');
};
SCRIPTS.obj_wildhive = async g => {
  if (f(g, 'forestDone')) {
    const o = g.lastObj; if (f(g, 'pick_' + o.id) === g.day) { await g.say('(Empty for today. The bees are writing a complaint.)'); return; }
    const k = await g.ask('(Dark honey, slow as tar. The bees are watching your hands.)', ['REACH IN SLOWLY', 'REACH IN FAST (2 COMBS)', 'LEAVE IT'], undefined, 2); if (k === 2 || k < 0) return;
    if (k === 1) { const q = g.save.party[0], d = Math.max(1, Math.round(statOf(q, 'hp') * 0.12)); q.hp = Math.max(1, q.hp - d); (g.player as any).shakeT = 1; sfx.play('hit'); g.ui.toast(`BEES: -${d} HP`); }
    g.set('pick_' + o.id, g.day); const n = k === 1 ? 2 : 1; g.save.bag.rawcomb = (g.save.bag.rawcomb || 0) + n; sfx.play('success'); g.ui.toast(`+${n} DARK HONEYCOMB`); return;
  }
  const big = (g.lastObj as any)?.id === 'h1'; if (!f(g, 'forestAsked') || f(g, 'gotComb')) { await g.say(big ? '(A wild hive as big as a fridge, hanging in a split tree. It hums in B flat.)' : '(A small wild hive. The honey is as pale as tea. It smells like breakfast.)'); return; }
  if (!f(g, 'sawKing')) { await g.say('(Old Hank was very clear: first the red caps, THEN the honey. You think of his cousin, and put your hands back in your pockets.)'); return; }
  if (!big) { await g.say('(The honey in this one is as pale as tea. Hank said dark, almost black: the BIG wild hive, high up in the north-east, with the three men round it.)'); return; }
  if (!f(g, 'beatPoachers')) { const q = g.world.ents.find(e => e.id === 'poacher' && !e.hidden); await g.say('Hey! Hands off. We were here first. We have a WEBSITE.', 'Honey hunter'); if (q) { await g.trainerEncounter(q); g.refreshNpcs(); } return; }
  const i = await g.ask('(The comb drips something almost black. Forty thousand bees look at you.)', ['REACH IN SLOWLY', 'REACH IN FAST', 'WALK AWAY'], undefined, 2); if (i === 2 || i < 0) return;
  if (i === 1) { const q = g.save.party[0], d = Math.max(1, Math.round(q.hp * 0.15)); q.hp = Math.max(1, q.hp - d); (g.player as any).shakeT = 1; sfx.play('hit'); g.ui.toast(`BEES: -${d} HP`); await g.say('(You reach in fast. The bees are faster.)'); }
  else await g.say('(Slowly. You hum along. B flat. A bee sits on your nose, thinks about it, and leaves.)');
  g.set('gotComb'); sfx.play('success'); HOOKS.act?.(g, g.player, 'carry', 2.4, 'comb'); g.ui.toast('GOT: DARK HONEYCOMB'); g.objective('Bring the dark honey to Old Hank at his hut.');
};
SCRIPTS.obj_pigeonking = async g => {
  const t = tripOf(g), K = 'The Pigeon King'; g.set('metKing'); if (!t) return;
  if (!t.mission) {
    if (t.talked) { await g.say(pick(['Coo.', 'You again. Bring bread next time. Real bread. Not "sourdough".']), K); }
    else { t.talked = true; await g.say(pick(['Every bench is a throne if you sit on it long enough.', 'You spend your life looking for your keys. The keys are fine. Look for the door.', 'The kiosk was here before the square. Think about that. Then stop thinking about it.', 'A pigeon has never paid rent. Who is the stupid one?']), K); respect(g, 1); }
    if (await g.ask('Shall I open the way back?', ['WAKE UP', 'STAY A BIT'], K, 1) === 0) g.runLater(() => leave(g)); return;
  }
  if (t.got < t.need) { await g.say(`A visitor with holes in his head. You dropped ${t.need - t.got === 1 ? 'one more thought' : `${t.need - t.got} thoughts`} on the way in. They glow. Pick them up, I don't speak to empty people.`, K); return; }
  await g.say('(A pigeon the size of a taxi. A crown made of pretzels. Behind him, in every tree, ten thousand quiet eyes.)');
  await g.say('Mars. You once gave my nephew half a bagel. In the rain. We don\'t forget.', K);
  await g.say('Somebody\'s digging over here. Who?', ME);
  if (f(g, 'ch5Start')) { await g.say('It came already. You were there. RED HOODS, three flocks. You think it\'s over because you slept.', K); await g.say('It\'s not over?', ME); await g.say('It\'s a city. It\'s never over. It only changes jackets.', K); }
  else {
  await g.say('LOOK. (Between the trees, something flashes. Pink. White hair, rave glasses, a pickaxe. Behind him, ten men with sacks. He hits a crystal as tall as a child, and somewhere very far away, somebody stops snoring.)', K);
  { const w = g.world, p = g.player; for (const [dx, dy] of [[4, 0], [-4, 0], [4, 1], [-4, 1], [3, 2], [-3, 2], [5, 0], [-5, 0]]) if (!w.blocked(p.x + dx, p.y + dy, p)) { const e = makeEnt('digger', p.x + dx, p.y + dy, dx > 0 ? 'left' : 'right', LOOKS.morello); e.bubble = '!'; e.bubbleT = 1.4; w.ents.push(e); sfx.play('hit'); await g.wait(1.5); w.ents.splice(w.ents.indexOf(e), 1); sfx.play('whisper'); break; } }
  await g.say('PINKY?! From the internet cafe?', ME); await g.say('He comes when it is dark for you. He takes. He never says thank you.', K); await g.say('And you? Others have noticed. RED HOODS. Three flocks. They come for your square when you wake up. It\'s always when you wake up.', K);
  }
  await g.say('Now, who SENDS the pink one, that I can\'t see. Too high for a pigeon. Ask the bees. They go further up.', K);
  g.set('sawKing'); g.runLater(async () => { await leave(g); await g.say('(Fire. Smoke. An old man poking it with a stick. You have a feather in your mouth.)'); await g.say('And? What did he want for it?', THY); await g.say('...A bagel.', ME); g.objective('Talk to Old Hank again: the honey is next.'); });
};
SCRIPTS.obj_glassnode = async g => {
  const o = g.lastObj, t = tripOf(g) as any; if (o.gone || !t) return; const p = g.player as any; p.punchT = p.punchD = 0.3; p.punchC = 1 + ((o.hit || 0) % 3); p.punchHit = true; o.hit = (o.hit || 0) + 1; o.shake = 1; sfx.play('hit'); await g.wait(0.16);
  if (o.hit < 3) return; breakNode(g, o);
};
/** a crystal (or a piece of ore) comes apart: also by a wolf's teeth, a frog's tongue or a golem's foot */
function breakNode(g: Game, o: any) {
  const t = tripOf(g) as any; if (o.gone || !t) return; o.gone = true; o.hit = 0; const id = o.k === 'iron' ? 'stariron' : o.k === 'rune' ? 'runestone' : t.kind === 'dream' ? 'dreamglass' : 'moonglass', n = o.k === 'rune' ? 1 : 1 + Math.floor(Math.random() * (o.k ? 2 : 3)); g.save.bag[id] = (g.save.bag[id] || 0) + n; if (!g.coop || t.by === g.coop.s.me) t.glass = (t.glass || 0) + n; sfx.play('coin'); g.ui.toast(`+${n} ${ITEMS[id].name.toUpperCase()}`); o.x = o.y = -9;
}
HOOKS.breakNode = (g: Game, o: any) => { sfx.play('hit'); breakNode(g, o); };
SCRIPTS.obj_moonqueen = async g => {
  const t = tripOf(g), Q = 'Melissa'; g.set('metQueen'); if (!t) return;
  if (!t.mission) {
    if (!t.talked) { if (!g.coop) t.talked = true; await g.say(pick(['Down there you call it Monday. From here it\'s just the dark bit.', 'Your moon landing? Lovely boys. They took a rock and left a golf ball.', 'Every spoon of honey is a flower that went travelling.']), Q); g.heal(); g.ui.toast('CREW FULLY HEALED'); } else await g.say('Bzz.', Q);
    if (await g.ask('Do you want to fall back down now?', ['LET GO', 'STAY A BIT'], Q, 1) === 0) g.runLater(() => leave(g)); return;
  }
  if (t.got < t.need) { await g.say(`Little man, my children dropped ${t.need - t.got} of my honey drops on the way up. They float. You jump. It's a good arrangement.`, Q); return; }
  await g.say('(The comb opens like a window. Something golden and very old looks out of it, with a crown and six hands, all of them busy.)');
  await g.say('You jumped the crack. Most of them just stand there and explain gravity to me.', Q);
  await g.say('Who sends the diggers?', ME);
  await g.say('A man who found my door and put a price on it. I\'ve never seen his face. He never comes in himself. He holds it open, and he looks at his watch. Very nice shoes. No dreams at all: I looked. There\'s just a parking lot.', Q);
  await g.say('So what do I do?', ME); await g.say('What a bee does. You\'re small, there are many of you, and it\'s YOUR house. And when you find him, little man: I want my door back.', Q);
  g.runLater(async () => {
    await leave(g); await g.say('(You\'re lying on your back in the grass. Old Hank has put a blanket on you, and a bee on the blanket.)');
    if (f(g, 'ch5Start')) { await g.say('It never stops. It only changes jackets. And the hive is empty.', ME); await g.say('Then you know more than the ones who sit on chairs.', THY); }
    else { await g.say('Pinky does the digging. Somebody in nice shoes holds the door. And Redline is coming for the square.', ME); await g.say('Then you know more than the ones who sit on chairs. Go home, sleep, and wake up angry.', THY); }
    await g.say('Take these. I\'ll send more down with the honey van. The boys who sell on your corners will have them by tonight. PREPARED ones. Tell your friends: never, ever pick your own.', THY);
    g.set('forestDone'); g.save.bag.amanita = (g.save.bag.amanita || 0) + 1; g.save.bag.madhoney = (g.save.bag.madhoney || 0) + 1; g.ui.toast('+1 AMANITA, +1 MAD HONEY'); respect(g, 5); g.refreshNpcs();
    g.ui.toast('DEALERS NOW SELL AMANITA AND MAD HONEY');
    if (f(g, 'ch5Start')) { const back = String(g.flag('objAfterForest') || ''); if (back) g.objective(back); }
  });
};
SCRIPTS.moonkiosk = async g => { const i = await g.ask(pick(['Honey! Even here! Rent is lower, but there\'s no air.', 'Pretzel? It\'s the same pretzel. It just takes longer to fall.']), ['BUY', 'HOW ARE YOU HERE?', 'BYE'], 'Honey Bob', 2); if (i === 0) await g.shop(['koulouri', 'frappe', 'cola'], 'Honey Bob'); else if (i === 1) await g.say('I have a kiosk everywhere, honey. That\'s what a kiosk IS.', 'Honey Bob'); };
SCRIPTS.obj_lander = async g => { await g.say('(An old lander made of kitchen foil. On the door, in marker: "BACK IN 5 MINUTES. 1972.")'); };
SCRIPTS.obj_campfire = async g => { await g.say('(The fire talks quietly to itself. A pot hangs over it. You decide not to look in the pot.)'); };
SCRIPTS.obj_beehive = async g => { await g.say(pick(['(A painted hive. The bees come and go like people with jobs.)', '(You put your ear to it. It sounds like Grand Avenue, but happy.)'])); };

/** where the guide arrow points during the mission */
const mtPrev = HOOKS.mainTarget;
const at = (m: string, x: number, y: number) => ({ map: m, x, y });
HOOKS.mainTarget = (g: Game) => {
  const t = tripOf(g), m = g.save.map, p = g.player, near = (a: any[]) => a.slice().sort((q, r) => Math.hypot(q.x - p.x, q.y - p.y) - Math.hypot(r.x - p.x, r.y - p.y))[0];
  if (t && m === 'dwarfs' && !t.mission) { const w = near(nodes(g).filter(o => !o.gone)); if (w) return at(m, w.x, w.y); }
  if (t && (m === 'dream' || m === 'moon')) { const w = near((t.mission ? wisps(g) : nodes(g)).filter(o => !o.gone)); if (w && (!t.mission || t.got < t.need)) return at(m, w.x, w.y); const k = g.world.def.objs.find(o => o.t === 'pigeonking' || o.t === 'moonqueen')!; return at(m, k.x, k.y + 2); }
  if (f(g, 'forestStart') && !f(g, 'forestDone')) {
    if (m !== 'forest') { const b = (g.world.def as any).bus; return b ? at(m, b.x, b.y) : Tg('xaravgi', 22, 4); }
    const th = g.world.ents.find(e => e.id === 'thymios'); return at(m, th?.x ?? 23, th?.y ?? 18);
  }
  return mtPrev ? mtPrev(g) : null;
};
/** in the forest you look for things yourself: no arrow while you do */
(HOOKS as any).noArrow = (g: Game) => g.save.map === 'forest' && !tripOf(g) && !!f(g, 'forestAsked') && !f(g, 'forestDone') && (f(g, 'sawKing') ? !!f(g, 'honeyAsked') && !f(g, 'gotComb') : shrooms(g) < 3);
const note0 = HOOKS.objNote; HOOKS.objNote = (g: Game) => f(g, 'forestAsked') && !f(g, 'sawKing') && !tripOf(g) ? `RED CAPS ${Math.min(3, shrooms(g))}/3` : note0 ? note0(g) : '';
/** the Panaz don't come until you've been to the other side */
const wakePrev = SCRIPTS.onWake;
SCRIPTS.onWake = async (g, e) => { if (f(g, 'ch4Done') && !f(g, 'ch5Start') && !f(g, 'forestDone')) { if (f(g, 'forestStart')) await g.say('(You dream of bees. Something is unfinished up on the mountain.)'); return; } if (wakePrev) await wakePrev(g, e); };

const calmEnough = (g: Game) => !f(g, 'ch5Active') && !(f(g, 'ch7Start') && !f(g, 'gameDone')) && !(f(g, 'ch6Card') && !f(g, 'hasDrive')) && !(f(g, 'binoCar') && !f(g, 'binoCarDone')) && !g.watch && !g.chase && !g.drive && g.wanted < 1 && !tripOf(g);
let doneT = 0;
function tick(g: Game, dt: number, lone = true): (() => Promise<void>) | null {
  if (morph.t > 0) { morph.t = Math.max(0, morph.t - dt); if (g.save.map !== morph.map) morph.t = 0; if (morph.t === 0) g.ui.toast('THE CITY GOES BACK TO NORMAL. MORE OR LESS'); }
  if (g.save.map === 'forest' && !g.coop?.guest) for (const e of g.world.ents as any[]) if (e.id === 'poacherB' || e.id === 'poacherC') { if (!e.hidden && f(g, 'beatPoachers') && !g.busy && g.scene === 'world') { g.refreshNpcs(); break; } if (!e.prop) e.prop = { k: 'net' }; }
  // picked mushrooms stay picked
  if (g.save.map === 'forest') for (const o of g.world.def.objs as any[]) if (o.t === 'amanita') o.gone = f(g, 'forestDone') ? f(g, 'pick_' + o.id) === g.day : !!f(g, 'shroom_' + o.id);
  const t = tripOf(g) as any, C = g.coop; if (t && C && t.by !== C.s.me) {   // somebody else's trip: I'm along for the ride
    if (g.save.map === t.kind) { for (const [k, l] of [['w', wisps(g)], ['n', nodes(g)]] as [string, any[]][]) l.forEach((o, i) => { if (o.gone && !o.mine && !t[k]?.[i]?.[2] && o.seen === t.id) { o.mine = true; C.s.toAll({ k: 'trip', [k]: i }); } }); for (const o of [...wisps(g), ...nodes(g)]) if (o.seen !== t.id) { o.seen = t.id; o.mine = false; } follow(g, t); const p = g.player; wisps(g).forEach((o, i) => { if (!o.gone && Math.hypot(p.px / T - o.x, p.py / T - o.y) < 0.95) { o.gone = o.mine = true; sfx.play('coin'); C.s.toAll({ k: 'trip', w: i }); } }); }
    if (C.host && !C.s.online().includes(t.by)) t.by = C.s.me; return null;
  }
  if (t) {
    if (C && g.save.map === t.kind && nodes(g).filter(o => o.gone).length !== (t.n || []).filter((q: any) => q[2]).length) note(g);
    if (g.save.map !== t.kind) { g.set('trip', null); return null; }
    const p = g.player; for (const o of wisps(g)) if (!o.gone && Math.hypot(p.px / T - o.x, p.py / T - o.y) < 0.95) {
      o.gone = true; sfx.play('coin'); picked(g, t); note(g);
    }
    if (!t.mission && doneT <= 0) { t.left -= dt; if (t.left <= 0) { doneT = 3; return () => leave(g); } }
  }
  if (doneT > 0) doneT -= dt;
  if (lone && (busyT -= dt) <= 0) { busyT = 1; if (f(g, 'ch4Done') && !f(g, 'forestStart') && calmEnough(g) && !g.world.def.indoor) return () => begin(g); }
  return null;
}
const tickPrev = HOOKS.tick;
HOOKS.tick = (g: Game, dt = 1 / 60) => tick(g, dt) || (tickPrev ? tickPrev(g, dt) : undefined);
(HOOKS.own = HOOKS.own || []).push((g: Game, dt: number) => tick(g, dt, false));
(HOOKS as any).eat = eat; (HOOKS as any).tripLeft = (g: Game) => { const t = tripOf(g); return t && !t.mission ? t.left : 0; };
(HOOKS as any).tripLine = (g: Game) => { const t = tripOf(g); if (t && t.kind === 'dwarfs' && !t.mission) return `Break star iron and runestones: ${(t as any).glass || 0} so far. Sparks give you 8 more seconds`; return t && !t.mission ? `Break the crystals: ${(t as any).glass || 0} so far. ${t.kind === 'dream' ? 'Lost thoughts' : 'Honey drops'} give you 8 more seconds` : ''; };
/** the moon has one sixth of the gravity, and sometimes so does Kypseli */
(HOOKS as any).lowG = (g: Game) => (g.world.def as any).mood === 'moon' || (morph.t > 0 && morph.kind === 'moon');

// ------------------------------------------------------------------ dealers
/** dealers pay for crystals: more each at once, less if you flood them the same day */
async function sellGlass(g: Game, who: string) {
  for (;;) { const b = g.save.bag, ids = ['moonglass', 'dreamglass', 'stariron', 'runestone', 'ring'].filter(k => (b[k] || 0) > 0); if (!ids.length) { await g.say('Come back when your pockets rattle.', who); return; } const sold = f(g, 'glassDay') === g.day ? f(g, 'glassSold') || 0 : 0, rate = sold > 30 ? 0.5 : 1, pr = (k: string) => Math.max(1, Math.floor(ITEMS[k].price * rate));
    const i = await g.ui.choose([...ids.map(k => `${ITEMS[k].name} x${b[k]}  $${pr(k) * b[k]}`), 'DONE'], { cancel: ids.length, rich: { kind: 'shop', title: rate < 1 ? 'HALF PRICE: HE HAS PLENTY TODAY' : 'SELL ALL OF', right: `$${g.save.money}`, rows: ids.map(k => ({ name: `${ITEMS[k].name} x${b[k]}`, icon: ITEMS[k].icon, color: ITEMS[k].color, price: `$${pr(k) * b[k]}`, desc: ITEMS[k].desc, stat: `$${pr(k)} EACH` })) } }); if (i < 0 || i >= ids.length) return; const n = b[ids[i]]; g.addMoney(pr(ids[i]) * n); b[ids[i]] = 0; g.set('glassDay', g.day); g.set('glassSold', sold + n); await g.say(pick(['Don\'t tell me where. I don\'t want to know where.', 'It\'s warm. Why is it warm?', 'People ask for this now. Quiet people. With good shoes.']), who); }
}
HOOKS.deal = (g: Game, who: string, items: string[]) => deal(g, who, items);
async function deal(g: Game, who: string, items: string[]) { if (['moonglass', 'dreamglass', 'stariron', 'runestone', 'ring'].some(k => (g.save.bag[k] || 0) > 0)) { const i = await g.ask('Buying or selling?', ['BUY', 'SELL CRYSTALS', 'BYE'], who, 2); if (i === 1) { await sellGlass(g, who); return; } if (i !== 0) return; } await g.shop(items, who); }
const stock = (g: Game) => ['kalizoap', ...(f(g, 'forestDone') ? ['amanita', 'madhoney'] : [])];
SCRIPTS.panDealerShop = async g => { await g.say(f(g, 'forestDone') ? pick(['Psst. New in: red hats and black honey. From the mountain. An old man sends them with instructions. I lost the instructions.', 'The honey van came. Don\'t tell the bees.']) : 'Psst. Since you\'re still standing... Cali Zoap. Best in Skyline Park.', 'Dealer'); await deal(g, 'Dealer', stock(g)); };
SCRIPTS.cosmiDealer = async g => { await deal(g, 'Dealer', stock(g)); };
const lakisPrev = SCRIPTS.lakis;
SCRIPTS.lakis = async (g, e) => { if (f(g, 'forestDone') && f(g, 'job_frank1') !== 'active') { const i = await g.ask('I\'m not here. But if I WAS here, I\'d have mountain things.', ['LOOK', 'BYE'], 'Louie Snowman', 1); if (i === 0) await deal(g, 'Louie Snowman', ['amanita', 'madhoney']); return; } return lakisPrev(g, e); };
const ext2 = HOOKS.extendMaps; HOOKS.extendMaps = (maps: Record<string, MapDef>) => { ext2?.(maps); const b = maps.netcafe?.npcs.find(n => n.id === 'babis'); if (b) b.script = 'cosmiDealer'; };

// test cheats: T-R-E-E starts the mission, G-L-O-B-E goes straight to another world (the wood, then the moon, in turns)
let typed = '', turn = 0;
addEventListener('keydown', ev => {
  if (ev.repeat || !/^Key[A-Z]$/.test(ev.code)) return; typed = (typed + ev.code.slice(3)).slice(-5);
  const g = (window as any).game as Game | undefined; if (!g || g.scene !== 'world' || g.ui.active || g.busy || g.drive) return;
  if (typed.endsWith('TREE') && !typed.endsWith('HREE')) { typed = ''; for (const k of ['forestStart', 'gaveCaps', 'honeyAsked', 'forestAsked', 'forestDone', 'sawKing', 'gotComb', 'beatPoachers', 'shroom_a1', 'shroom_a2', 'shroom_a3']) g.set(k, false); g.runScript(() => begin(g)); }
  else if (typed === 'GLOBE') { typed = ''; if (tripOf(g)) g.runScript(() => leave(g)); else { const k = turn++ % 2 ? 'moon' : 'dream'; g.runScript(() => enter(g, k as Kind)); } }
});
(window as any).__other = { enter, leave, begin, eat, tripOf }; Object.assign(window as any, { __SCRIPTS: SCRIPTS, __HOOKS: HOOKS }); void L;
