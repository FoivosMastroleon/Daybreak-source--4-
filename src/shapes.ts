// The real footprint of every solid prop, measured from its 3D model (px, from the object's top-left corner).
// Walking, fighting and driving all use these, so what blocks you is what you see: a tree blocks at its trunk, not
// four whole tiles; a slide at its chute; a fence at its planks.
import { T } from './core';

export type Rect = [number, number, number, number];
export interface Shape { x0: number; y0: number; x1: number; y1: number; t: string; soft: boolean; tall: boolean; tiles: number[]; o?: any }
/** how wide a person is at the feet (radius) */
export const BODY_R = 3.3;

type F = (o: any, W: number, H: number, ctx: { h: boolean; v: boolean }) => Rect[];
const mid = (x0: number, y0: number, x1: number, y1: number): F => () => [[x0, y0, x1, y1]];
const inset = (l: number, t: number, r: number, b: number): F => (_o, W, H) => [[l, t, W - r, H - b]];
const trunk: F = (_o, W, H) => [[W / 2 - 2.8, H / 2 - 2.8, W / 2 + 2.8, H / 2 + 2.8]];
export const FOOT: Record<string, F> = {
  hedge: inset(0, 0, 0, 0), bench: (_o, W) => [[2, 4, W - 2, 10.8]], tree: trunk, orange: trunk, pine: inset(0, 0, 0, 0), cypress: mid(1.6, 10, 14.4, 22), bush: inset(1, 1, 1, 1),
  lamp: o => [o.v === 1 ? [6.4, 4.2, 9.6, 7.4] : o.v === 2 ? [4.2, 6.4, 7.4, 9.6] : o.v === 3 ? [8.6, 6.4, 11.8, 9.6] : [6.4, 8.6, 9.6, 11.8]],
  kiosk: (_o, W, H) => [[2, 2, W - 2, H + 0.4]], bin: mid(4.6, 4.6, 11.4, 11.4), dumpster: inset(1.4, 2, 1.4, 2),
  // o.e = the edge(s) of the tile it stands on (n, s, w, e); without it, it runs through the middle. A corner only has the two halves that meet
  fence: (o, W, H, c: any) => o.e ? [...o.e].map((q: string) => (q === 'n' ? [0, 0, W, 1.8] : q === 's' ? [0, H - 1.8, W, H] : q === 'w' ? [0, 0, 1.8, H] : [W - 1.8, 0, W, H]) as Rect)
    : [...(c.h ? [[c.v && !c.l ? 6.8 : 0, 7, c.v && !c.r ? 9.2 : W, 9.2] as Rect] : []), ...(c.v ? [[6.8, c.h && !c.u ? 7 : 0, 9.2, c.h && !c.d ? 9.2 : H] as Rect] : [])],
  slide: () => [[11.6, 0, 20.4, 7.6], [12.8, 7, 19.2, 45.4]], swings: (_o, W) => [[1.4, 12, 4, 20], [W - 4, 12, W - 1.4, 20], [W * 0.28 - 3, 14.8, W * 0.28 + 3, 17.2], [W * 0.72 - 3, 14.8, W * 0.72 + 3, 17.2]], seesaw: (_o, W) => [[1.2, 6.2, W - 1.2, 9.8]], rider: mid(5.6, 2.6, 10.4, 14.2),
  terrace: mid(0, 3.4, 16, 12.6), cafetable: mid(0, 3.4, 16, 12.6), busstop: (o, W, H) => [o.v === 1 ? [1, 5, W - 1, 12.4] : o.v === 2 ? [3.6, 1, 11, H - 1] : o.v === 3 ? [5, 1, 12.4, H - 1] : [1, 3.6, W - 1, 11]],
  vending: mid(2.4, 3, 13.6, 11), barrier: (o, W, H) => [o.c === 'v' ? [4.7, 0, 11.3, H] : [0, 4.7, W, 11.3]], statue: (_o, W, H) => [[3.2, H / 2 - 4.8, 12.8, H / 2 + 4.8]], parkstatue: mid(2.9, 2.9, 13.1, 13.1), minifountain: mid(1.4, 1.4, 14.6, 14.6),
  shelter: (_o, W) => [[3, 3.2, W - 3, 9], [11, 13, 21, 21.6]], pump: mid(3.2, 4.2, 14, 11.8), amphora: mid(4.6, 4.6, 11.4, 11.4), plant: mid(4.2, 4.2, 12, 12), bong: mid(5.6, 5.6, 11.2, 10.4), lavalamp: mid(4.8, 3.8, 11.2, 10), mic: mid(5.6, 5.6, 10.4, 10.4), speaker: mid(4, 3, 12, 11),
  treehouse: (_o, W, H) => [[W / 2 - 12, H / 2 - 14, W / 2 + 12, H / 2 + 8], [14, H / 2 + 20, 22.5, H / 2 + 31]], boulder: (_o, W, H) => [[3.4, 9, W - 3, H - 8], [8, 4, W - 7, H - 4], [25, 19, 29.6, 26]], dwarfhut: (_o, W, H) => [[4, 4, W - 4, H - 3]], forge: (_o, W, H) => [[4, 2, W - 4, H - 10], [W - 14, H - 11, W - 5, H - 3], [5, H - 11, 13, H - 3]], brazier: mid(3.6, 3.6, 12.4, 12.4), alebarrel: mid(3, 2, 13, 14), minecart: mid(2, 3.4, 14, 12.6), crystallamp: mid(6.4, 6.4, 9.6, 9.6),
  amanita: mid(5, 5, 11, 11), beehive: mid(3, 4, 13, 12), wildhive: (_o, W, H) => [[4, H / 2 - 4, 12, H / 2 + 5]], campfire: mid(4, 4, 12, 12), log: mid(0.6, 5.4, 15.4, 10.8), rock: () => [[2, 5, 14.4, 11.8], [4, 3, 12.6, 13.6]], stump: mid(4, 4, 12, 12), gshroom: (_o, W, H) => [[W / 2 - 4, H / 2 - 4, W / 2 + 4, H / 2 + 4]], spiraltree: mid(5.4, 5.4, 10.6, 10.6), crystal: mid(4, 4, 12, 12), moonrock: () => [[2.6, 4.6, 13.4, 11.6], [4.4, 3, 12, 12.8]], combrock: mid(3, 3, 13, 13), moonflag: mid(7, 7, 9, 9), crater: inset(2, 3, 2, 3), crack: inset(0, 0, 0, 0), lander: inset(6, 4, 6, 4), pigeonking: inset(3, 5, 3, 5), moonqueen: inset(4, 6, 4, 6),
  // what used the whole tile although it's smaller (or bigger) than that; round things are two crossed boxes
  beanbag: () => [[2, 4.4, 14, 11.8], [4.4, 2.2, 11.6, 13.8]], weed: mid(3.4, 3.4, 12.4, 12.6), stash: mid(3.6, 3.6, 12.4, 11), pizza: mid(2.8, 3.2, 12.8, 13.2), ctable: (_o, W) => [[2.6, 2.8, W - 2.6, 13.2]], fishrack: (_o, W) => [[4, 6, W - 4, 10]],
  nightpost: () => [[-1.4, 3, 17.4, 13], [2, -1.6, 14, 17]],
  shelf: (_o, W) => [[0.9, 0, W - 0.9, 7]], tv: mid(1, 2, 15, 9), sofa: (_o, W) => [[1, 2.8, W - 1, 13]], fridge: mid(2.4, 0, 13.6, 11.6), drinks: mid(2.4, 0, 13.6, 11), stove: mid(2, 0, 14, 12.6), spit: mid(3, 0, 13, 11),
};
/** things with parts that aren't "solid" in the tile sense but still are when you bump into them */
const GATE = (o: any, W: number, H: number): Rect[] => { const s = o.c || 'n', r = 1.9; return s === 'n' || s === 's' ? [0, W].map(x => { const y = s === 'n' ? 1 : H - 1; return [x - r, y - r, x + r, y + r] as Rect; }) : [0, H].map(y => { const x = s === 'w' ? 1 : W - 1; return [x - r, y - r, x + r, y + r] as Rect; }); };
const RAIL = (o: any): Rect[] => (o.c || 'n').split('').map((s: string) => (s === 'n' ? [0, 0.4, 16, 1.8] : s === 's' ? [0, 14.2, 16, 15.6] : s === 'w' ? [0.4, 0, 1.8, 16] : [14.2, 0, 15.6, 16]) as Rect);
const LOWISH = new Set(['hedge', 'bench', 'bin', 'bush', 'fence', 'seesaw', 'rider', 'cafetable', 'terrace', 'table', 'barrier', 'pool', 'sofa', 'bed', 'ctable', 'counter', 'railing', 'gate', 'amphora', 'minifountain', 'log', 'stump', 'rock', 'crates', 'pipes', 'propane', 'kiddiepool', 'villapool', 'dumpster', 'cone', 'mooring', 'boulderS', 'crack', 'crater', 'moonrock', 'campfire', 'plant', 'grill', 'beanbag', 'amanita', 'laptop', 'ballot', 'scrap']);

export function shapesOf(o: any, w: number, h: number, solid: boolean, soft: boolean, mapW: number, fence: { h: boolean; v: boolean }): Shape[] {
  const W = w * T, H = h * T, r = o.t === 'gate' ? GATE(o, W, H) : o.t === 'railing' ? RAIL(o) : !solid ? [] : (FOOT[o.t] || inset(1, 1, 1, 1))(o, W, H, fence);
  const tiles: number[] = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) tiles.push((o.y + j) * mapW + o.x + i);
  return r.map(q => ({ x0: o.x * T + q[0], y0: o.y * T + q[1], x1: o.x * T + q[2], y1: o.y * T + q[3], t: o.t, soft, tall: !LOWISH.has(o.t), tiles, o }));
}
/** does a circle touch a rectangle? */
export const circleRect = (x: number, y: number, r: number, x0: number, y0: number, x1: number, y1: number) => { const dx = x - Math.max(x0, Math.min(x1, x)), dy = y - Math.max(y0, Math.min(y1, y)); return dx * dx + dy * dy < r * r; };
