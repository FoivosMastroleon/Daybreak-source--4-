// MOUNT MERCY: Juniper (ten years of raves, ten years of yoga, no difference), her treehouse, three sunrise stones and a
// garden of King Caps. Her job teaches you two animals. The King Caps go down, not up: to the dwarfs, who are on strike.
import { T, input, clamp } from './core';
import { HOOKS, SCRIPTS } from './story';
import { JOBS, jobState, startJob, finishJob, L, respect } from './story3';
import { LOOKS, ITEMS, ARCH, Slot } from './data';
import { PEOPLE } from './people';
import { makeEnt } from './world';
import { add, spot } from './schedule';
import { island, holes, scatter, tripOf, leave, enter } from './otherside';
import { FORMS, JUNIPER_FORMS, FORGE_FORMS, known, learn, forget, refill, change } from './forms';
import { room } from './maps';
import { activity, together, mark, later, progress, did, mineToDo, waitingFor } from './together';
import { sfx } from './sfx';
import { Hi, panel, UI_C } from './ui';
import { LW } from './core';
import type { Game } from './game';
import type { MapDef } from './maps';

const f = (g: Game, k: string) => g.flag(k), pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)], ME = 'MARS', JU = 'Juniper';
const rng = (s: number) => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
const M = 'mountain', D = 'dwarfs';

// ------------------------------------------------------------------ who's who
Object.assign(LOOKS, {
  juniper: { female: true, skin: '#e2ae86', hair: '#b4522a', style: 'long', shirt: '#2ab0a4', pants: '#6a3aa0', shoes: '#d89c74', chain: true },
  zenceo: { skin: '#f0c8a4', hair: '#e8e0d0', style: 'short', shirt: '#f4f0e8', jacket: '#e8e2d4', pants: '#d8d0c0', shoes: '#f4f4f4', glasses: true, shades: '#6a5a4a' },
  mtnfox: { beast: 'fox', kind: 'dog', skin: '#000', hair: '#000', style: 'short', shirt: '#000', pants: '#000', shoes: '#000' }, mtncat: { beast: 'cat', kind: 'dog', skin: '#000', hair: '#000', style: 'short', shirt: '#000', pants: '#000', shoes: '#000' },
  brannigan: { dwarf: true, gnome: '#c8302a', skin: '#e2a880', hair: '#c8602a', style: 'short', shirt: '#5a4a3a', jacket: '#7a5a34', pants: '#3a3a44', shoes: '#2a1c14', beard: true },
  hilda: { dwarf: true, female: true, gnome: '#3a6a8a', skin: '#e8b48e', hair: '#e8c040', style: 'long', shirt: '#8a4a3a', pants: '#3a2e2a', shoes: '#2a1c14', apron: '#4a3a2e' },
  pip: { dwarf: true, gnome: '#4a8a3a', skin: '#ecbc98', hair: '#f0ece4', style: 'short', shirt: '#4a6a3a', pants: '#5a4a34', shoes: '#2a1c14', beard: true, apron: '#d8c8a0' },
  dusty: { dwarf: true, gnome: '#e8a020', skin: '#c88e68', hair: '#2e2420', style: 'short', shirt: '#6a6a72', jacket: '#4a4e5a', pants: '#3a3a44', shoes: '#2a1c14', beard: true },
  grubb: { troll: true, skin: '#7a9a5a', hair: '#2a2a22', style: 'bald', shirt: '#f0ead8', jacket: '#4a3a5a', pants: '#3a3040', shoes: '#1a1410', chain: true },
  goblin: { scale: 0.72, skin: '#8ab04a', hair: '#1a1a14', style: 'bald', shirt: '#e8e0c8', jacket: '#3a3a4a', pants: '#2a2a34', shoes: '#1a1410', glasses: true },
} as any);
ARCH.goblin = { name: 'RENT COLLECTOR', type: 'BRAINS', base: { hp: 40, atk: 54, def: 42, spd: 74 }, xp: 42, learn: [[1, 'punch']], look: LOOKS.goblin, recruit: 0, weapon: 'knife', ai: 'melee' } as any;
ARCH.troll = { name: 'MR. GRUBB', type: 'MUSCLE', base: { hp: 78, atk: 76, def: 66, spd: 44 }, xp: 150, learn: [[1, 'punch']], look: LOOKS.grubb, recruit: 0, weapon: 'club', ai: 'melee', boss: 2.6 } as any;
ARCH.dwarf = { name: 'BRANNIGAN', type: 'MUSCLE', base: { hp: 66, atk: 64, def: 66, spd: 46 }, xp: 60, learn: [[1, 'punch']], look: LOOKS.brannigan, recruit: 0, weapon: 'club', ai: 'melee' } as any;
Object.assign(ITEMS, {
  kingcap: { name: 'King Cap', price: 45, trip: 'dwarfs', desc: 'Violet, gold spots, a small crown. Grown, dried and labeled by Juniper. It doesn\'t take you up. It takes you down, to people with hammers.', icon: 'shroom', color: '#8a3ae0', brawl: false },
  stariron: { name: 'Star Iron', price: 22, desc: 'Metal that fell into the Dwarf Island from above. The forge makes gear out of it that no crystal can. Dealers pay for it too.', icon: 'crystal', color: '#dcecff', brawl: false },
  runestone: { name: 'Runestone', price: 30, desc: 'It\'s warm and it hums a tune you forgot. The dwarfs\' forge takes them for new shapes and a stronger spirit.', icon: 'rune', color: '#4ae8ff', brawl: false },
  dwarfale: { name: 'Dwarf Ale', price: 14, ale: true, desc: '+160 HP for the crew and 35% more damage for 75 seconds. The mug is part of the recipe.', icon: 'can', color: '#d8902a', brawl: false },
} as any);
PEOPLE.push({ key: 'juniper', name: 'JUNIPER HART', look: 'juniper', role: 'Yoga teacher. Mount Mercy and Skyline Park.', color: '#2ab0a4', names: ['JUNIPER'], traits: [
  'Thirty. Spent ten years learning yoga in the mornings and forgetting it at raves at night. Says it averaged out.',
  'Talks to trees. Listens, too, which is the part most people skip.',
  'Lives in the treehouse on Mount Mercy with two speakers, no clock and a garden you should ask about before you touch.',
  'Can stand on one leg longer than most people can stand their job.'] },
{ key: 'brannigan', name: 'BRANNIGAN', look: 'brannigan', role: 'Foreman, Local 207 of Hammers and Allied Trades.', color: '#c8302a', names: ['BRANNIGAN'], had: g => !!g.flag('dwMet'), traits: [
  'Has been on strike eleven times. Won twelve.', 'Four feet of beard and opinions. The rest is hat.', 'Will fight a troll. Will not fill in a form.'] },
{ key: 'hilda', name: 'HILDA', look: 'hilda', role: 'Smith of the Dwarf Island.', color: '#3a6a8a', names: ['HILDA'], had: g => !!g.flag('dwMet'), traits: [
  'Hammers iron into gear and people into other things. Says it\'s the same wrist.', 'Takes runestones. Doesn\'t take compliments.'] },
{ key: 'grubb', name: 'MR. GRUBB', look: 'grubb', role: 'Landlord. Troll. In that order.', color: '#7a9a5a', names: ['MR. GRUBB'], had: g => !!g.flag('dwarfDone'), traits: [
  'Owns the bridge, the island, and "the concept of warmth".', 'Raised the rent on fire. Fire is a utility.'] });

// ------------------------------------------------------------------ the mountain
const TH = { x: 25, y: 15 }, STONES = [{ x: 8, y: 31, id: 's1', pose: 1 }, { x: 46, y: 28, id: 's2', pose: 2 }, { x: 43, y: 8, id: 's3', pose: 3 }], CAPS: [number, number][] = [[20, 15], [22, 14], [20, 18], [21, 21], [33, 14], [34, 17], [33, 20], [34, 23]];
const NIGHT = { x: 4, y: 4 };
function mountain(): MapDef {
  const W = 54, H = 56, R = rng(9091), G = Array.from({ length: H }, () => Array(W).fill('.')) as string[][], objs: any[] = [], taken = new Set<string>(), RY = 50, hill = { x: 27, y: 20, r: 21, h: 8, flat: 0.56 };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = Math.sin(x * 0.47 + 0.6) * Math.cos(y * 0.39) + Math.sin((x - y) * 0.23 + 1) * 0.8; G[y][x] = v > 0.8 ? '"' : v > -0.75 ? '.' : 'd'; }
  for (let x = 0; x < W; x++) { G[RY - 1][x] = 's'; G[RY][x] = G[RY + 1][x] = 'r'; G[RY + 2][x] = 's'; }
  const trail = (pts: [number, number][], w = 3) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], l = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), hz = Math.abs(x1 - x0) > Math.abs(y1 - y0); for (let k = 0; k <= l; k++) { const wob = Math.round(Math.sin(k * 0.55 + i) * 0.7), cx = Math.round(x0 + (x1 - x0) * k / l) + (hz ? 0 : wob), cy = Math.round(y0 + (y1 - y0) * k / l) + (hz ? wob : 0); for (let b = -1; b < w - 1; b++) for (let a = -1; a < w - 1; a++) { const q = G[cy + b]?.[cx + a]; if (q && q !== 'r' && q !== 's') { G[cy + b][cx + a] = 'd'; taken.add(`${cx + a},${cy + b}`); } } } } };
  trail([[27, 49], [27, 42], [21, 37], [27, 32], [27, 26], [27, 21]]); trail([[21, 37], [12, 35], [8, 31]]); trail([[27, 42], [38, 38], [46, 34], [46, 28]]); trail([[8, 31], [6, 20], [11, 9], [24, 5], [36, 5], [43, 8]]); trail([[46, 28], [49, 18], [43, 8]]); 
  const clear = (cx: number, cy: number, r: number, ch?: string) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - cx, y - cy) <= r && !'rs'.includes(G[y][x])) { taken.add(`${x},${y}`); if (ch) G[y][x] = ch; } };
  const put = (t: string, x: number, y: number, o: any = {}) => objs.push({ t, x, y, ...o });
  clear(hill.x, hill.y, 11.6); for (const s of STONES) clear(s.x, s.y, 3.4, 'd'); clear(14, 44, 3.2, '"'); clear(41, 45, 3, '.');
  for (let y = 11; y < 29; y++) for (let x = 17; x < 38; x++) if (G[y][x] === 'd' && Math.abs(x - 27) > 2) G[y][x] = '.';
  // the garden: a fence with a gate to the south, beds of dark earth, the house in the middle
  for (let x = 18; x <= 36; x++) { put('fence', x, 11); if (Math.abs(x - 27) > 1) put('fence', x, 28); } for (let y = 12; y <= 27; y++) { put('fence', 18, y); put('fence', 36, y); }
  for (const [x, y] of CAPS) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (x + i > 18 && x + i < 36 && Math.abs(i) + Math.abs(j) < 2) G[y + j][x + i] = 'd';
  put('treehouse', TH.x, TH.y); CAPS.forEach(([x, y], i) => put('kingcap', x, y, { id: 'c' + (i + 1), v: i })); put('prayerflags', 26, 28); put('prayerflags', 19, 25, { v: 2 }); put('prayerflags', 32, 26, { v: 3 }); put('campfire', 31, 24); put('log', 30, 25, { v: 1 }); put('log', 32, 25); put('decks', 21, 24); put('speaker', 20, 24); put('speaker', 23, 24); put('yogamat', 24, 23); put('yogamat', 25, 24, { v: 1 }); put('yogamat', 29, 22, { v: 2 });
  for (const [x, y] of [[19, 13], [24, 13], [31, 13], [35, 20], [19, 22], [34, 27], [22, 27]]) put('glowcap', x, y, { v: (x + y) % 4 }); for (const [x, y] of [[30, 13], [19, 27], [35, 12], [35, 25]]) put('bush', x, y);
  for (const [x, y] of [[24, 23], [25, 24], [29, 22]]) G[y][x] = 'd';
  STONES.forEach((s, i) => put('sunstone', s.x, s.y, { id: s.id, v: i })); put('prayerflags', 7, 28, { v: 1 }); put('prayerflags', 45, 25, { v: 4 }); put('prayerflags', 42, 5, { v: 2 }); put('busstop', 29, RY - 1);
  const used = new Set<string>(); for (const o of objs) { const z = ({ treehouse: [4, 4], decks: [2, 1], prayerflags: [3, 1], busstop: [2, 1] } as any)[o.t] || [1, 1]; for (let j = -1; j <= z[1]; j++) for (let i = -1; i <= z[0]; i++) used.add(`${o.x + i},${o.y + j}`); }
  const ok = (x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = `${x + i},${y + j}`; if (x + i < 0 || y + j < 0 || x + i >= W || y + j > RY - 3 || taken.has(k) || used.has(k)) return false; } return true; }, take = (x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add(`${x + i},${y + j}`); };
  for (let y = 0; y < RY - 2; y++) for (let x = 0; x < W; x++) { const r = R(), d = Math.hypot(x + 1 - hill.x, y + 1 - hill.y), slope = d > 11.6 && d < 20, edge = x < 2 || x > W - 4 || y < 2, grove = Math.sin(x * 0.4 + 1.7) * Math.cos(y * 0.35 + 0.4) > 0.2;
    if (r < (edge ? 0.8 : slope ? 0.06 : grove ? 0.42 : 0.08) && ok(x, y, 2, 2)) { put(R() < 0.85 ? 'pine' : 'tree', x, y); take(x, y, 2, 2); } else if (r > (slope ? 0.945 : 0.985) && ok(x, y, 2, 2)) { put('boulder', x, y, { v: Math.floor(R() * 4) }); take(x, y, 2, 2); } else if (r > 0.93 && ok(x, y, 1, 1)) { put(['rock', 'stump', 'bush', 'log', 'toadstool', 'rock'][Math.floor(R() * 6)], x, y, { v: Math.floor(R() * 3) }); take(x, y, 1, 1); } else if (r > 0.82 && ok(x, y, 1, 1)) { put('fern', x, y, { v: Math.floor(R() * 3) }); take(x, y, 1, 1); } }
  // the far corner behind the pines: nothing points to it (what's there belongs to whoever walks that far, each player his own)
  for (let i = objs.length - 1; i >= 0; i--) if (objs[i].x >= 3 && objs[i].x <= 5 && objs[i].y >= 4 && objs[i].y <= 6 && !['pine', 'tree', 'boulder'].includes(objs[i].t)) objs.splice(i, 1); put('nightpost', NIGHT.x, NIGHT.y);
  for (let x = 0; x < W - 1; x++) for (const y of [RY + 3, RY + 4]) if (R() < 0.35 && !used.has(`${x},${y}`)) { put('fern', x, y); used.add(`${x},${y}`); }
  return { id: M, name: 'MOUNT MERCY', w: W, h: H, ground: G, objs, blds: [], warps: [], hills: [hill], high: 16, views: [{ x: 26, y: 20, r: 9, d: 36, up: 5 }],
    npcs: [
      { id: 'zenceo', x: 41, y: 10, dir: 'left', look: 'zenceo', name: 'Zen Ltd.', showIf: 'yogaGo', hideIf: 'yogaDone', trainer: { name: 'ZEN LTD.', range: 4, team: [['gambler', 8], ['nerd', 8], ['thug', 9]], flag: 'beatZen', money: 70, intro: 'Namaste, trespasser. This sunrise is under exclusive license. We\'re building a wellness resort. Parking for four hundred. The mountain is thrilled.', lose: 'You\'ll hear from our lawyers! They\'re VERY centered!', after: 'We\'ve pivoted. It\'s going to be an app.' } },
      { id: 'mtnfox', x: 14, y: 43, dir: 'right', look: 'mtnfox', script: 'mtnfox', name: 'Fox', wander: 4 }, { id: 'mtncat', x: 32, y: 22, dir: 'left', look: 'mtncat', script: 'mtncat', name: 'Kombucha', wander: 3 },
    ] as any, roads: [{ x: 0, y: RY, w: W, h: 2, dir: 'h' }], crossings: [], carLanes: [], locked: {}, mood: 'forest', wild: true } as any;
}
function house(): MapDef {
  const m = room('treehouse', 'JUNIPER\'S TREEHOUSE', 9, 7, 'w', '#c8a070', 4, { x: 26, y: 20 }, M); const o = (t: string, x: number, y: number, e: any = {}) => m.objs.push({ t, x, y, ...e } as any);
  o('tapestry', 3, 2); o('shelf', 6, 2); o('plant', 7, 5); o('lavalamp', 5, 2); o('beanbag', 1, 4); o('beanbag', 2, 5); o('ctable', 6, 4); o('rug', 4, 4); o('yogamat', 3, 4); o('speaker', 8, 2); o('sofa', 1, 2); return m;
}
function dwarfs(): MapDef {
  const I = island(D, 46, 38, 'd', 31, 'THE DWARF ISLAND'), C = { x: 23, y: 16 }, { put, m, R, free } = I; put('forge', 21, 7, { id: 'forge' }); put('brazier', 26, 10, { id: 'p0', lit: true }); put('brazier', 7, 22, { id: 'b1' }); put('brazier', 38, 25, { id: 'b2' }); put('brazier', 34, 9, { id: 'b3' });
  for (const [x, y, v] of [[12, 9, 0], [15, 6, 1], [30, 6, 2], [33, 16, 3], [10, 15, 2], [14, 25, 1]]) put('dwarfhut', x, y, { v }); put('alebarrel', 29, 12); put('alebarrel', 30, 12); put('minecart', 17, 13); put('minecart', 28, 22); put('table', 28, 14); for (const [x, y] of [[19, 11], [28, 9], [13, 13], [33, 20], [20, 25], [27, 28], [9, 19], [36, 13]]) put('crystallamp', x, y); put('log', 27, 16); put('log', 30, 16, { v: 1 });
  const path = (x: number, y: number) => Math.hypot((x - C.x) / 1.35, y - C.y) < 6 || Math.abs(x - 23 - Math.sin(y * 0.5) * 1.5) < 1.8 && y > 14 || Math.hypot(x - 23, y - 31) < 3 || (Math.abs(y - 22 - Math.sin(x * 0.4) * 1.5) < 1.6 && x < 40 && x > 5) || Math.hypot(x - 38, y - 24) < 3 || Math.hypot(x - 7, y - 23) < 2.6 || Math.hypot(x - 34, y - 11) < 2.8 || (Math.abs(y - 13) < 1.5 && x > 22 && x < 36) || [[12, 9], [15, 6], [30, 6], [33, 16], [10, 15], [14, 25]].some(([a, b]) => x >= a - 1 && x <= a + 2 && y >= b - 1 && y <= b + 3);
  holes(I, 6, path); scatter(I, [['pine', 0.08], ['boulder', 0.035], ['crystal', 0.05], ['toadstool', 0.06], ['rock', 0.05], ['glowcap', 0.08], ['stump', 0.02]], path); for (const o of m.objs as any[]) if (o.t === 'boulder') o.d = true;
  for (let i = 0; i < 10; i++) m.objs.push({ t: 'wisp', x: 23, y: 30, v: 30 + i } as any); for (let i = 0; i < 16; i++) m.objs.push({ t: 'glassnode', x: -9, y: -9, v: 40 + i, k: i % 3 === 0 ? 'rune' : 'iron', gone: true } as any);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if ((m.ground[y] as any)[x] === 'd' && !path(x, y) && Math.sin(x * 0.6 + 2) * Math.cos(y * 0.5) > -0.1) (m.ground[y] as any)[x] = '.'; for (let y = 10; y < 23; y++) for (let x = 14; x < 33; x++) if ((m.ground[y] as any)[x] !== 'X' && Math.hypot((x - C.x) / 1.35, y - C.y) < 4.4) (m.ground[y] as any)[x] = 'p'; void R; void free;
  m.npcs.push(...[
    { id: 'brannigan', x: 23, y: 13, dir: 'down', look: 'brannigan', script: 'brannigan', name: 'Brannigan' }, { id: 'hilda', x: 20, y: 10, dir: 'down', look: 'hilda', script: 'hilda', name: 'Hilda' }, { id: 'pip', x: 30, y: 13, dir: 'left', look: 'pip', script: 'pipale', name: 'Pip' }, { id: 'dusty', x: 18, y: 18, dir: 'right', look: 'dusty', script: 'dusty', name: 'Dusty', wander: 3 },
    { id: 'gob1', x: 36, y: 23, dir: 'left', look: 'goblin', name: 'Rent collector', hideIf: 'dwarfDone', trainer: { name: 'RENT COLLECTORS', range: 4, team: [['goblin', 10], ['goblin', 10]], flag: 'beatGob1', money: 45, intro: 'This brazier is behind on its payments. So is the wind around it. Step away from the arrears.', lose: 'I\'m only temping here!', after: 'I have a degree, you know.' } },
    { id: 'gob2', x: 32, y: 11, dir: 'left', look: 'goblin', name: 'Senior rent collector', hideIf: 'dwarfDone', trainer: { name: 'RENT COLLECTORS', range: 4, team: [['goblin', 11], ['goblin', 11], ['goblin', 12]], flag: 'beatGob2', money: 60, intro: 'Late fee. Then a fee for the late fee. Then, and this is my favorite part, violence.', lose: 'Mr. Grubb will ADJUST you!', after: 'Off the clock. Don\'t talk to me.' } },
    { id: 'grubb', x: 23, y: 19, dir: 'up', look: 'grubb', script: 'grubb', name: 'Mr. Grubb', showIf: 'dwTroll', hideIf: 'dwarfDone' },
  ] as any); m.views = [{ x: 22, y: 11, r: 8, d: 32, up: 2.5 }]; return m;
}
const extPrev = HOOKS.extendMaps;
HOOKS.extendMaps = (maps: Record<string, MapDef>) => { extPrev?.(maps); maps[M] = mountain(); maps.treehouse = house(); maps[D] = dwarfs(); const p = maps.panorama; if (p) for (let k = 0; k < 40; k++) { const x = 25 + k % 5, y = 22 + Math.floor(k / 5); if ('."d'.includes(p.ground[y][x]) && !p.objs.some(o => Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2)) { p.objs.push({ t: 'yogamat', x, y } as any); PARK.x = x; PARK.y = y; break; } } };
const PARK = spot('panorama', 26, 24, 'teaching sunrise yoga to three pigeons', { act: 'yoga' }), HOMEY = spot(M, 24, 23, 'on her mat in front of the treehouse', { act: 'yoga', d: 'down' });
add({ id: 'juniper', first: HOMEY, plan: [[0, spot(M, 30, 23, 'by the fire')], [7, PARK], [11, HOMEY], [20, spot(M, 30, 23, 'by the fire')]], def: { id: 'juniper', x: 24, y: 23, dir: 'down', look: 'juniper', name: 'Juniper', script: 'juniper' } as any });

// ------------------------------------------------------------------ the job
const suns = (g: Game) => STONES.filter(s => f(g, 'sun_' + s.id)).length, Tg = (map: string, x: number, y: number) => ({ map, x, y });
const bus = (g: Game) => { const b = (g.world.def as any).bus; return b ? Tg(g.save.map, b.x, b.y) : Tg('xaravgi', 22, 4); };
const near = <Q extends { x: number; y: number }>(g: Game, l: Q[]) => l.slice().sort((a, b) => Math.hypot(a.x - g.player.x, a.y - g.player.y) - Math.hypot(b.x - g.player.x, b.y - g.player.y))[0];
const JUN = Tg(M, 24, 23);
/** online everybody has to: who we're waiting for once I've done all of mine ('' = there's still something for me) */
const onOthers = (g: Game, ids: string[]) => g.coop && !ids.some(id => mineToDo(g, id)) ? [...new Set(ids.map(id => waitingFor(g, id)).filter(Boolean).flatMap(t => t.split(' and ')))].join(' and ') : '';
/** what's left for me comes first; if that's nothing, where the others still have to go */
const mineFirst = <Q>(g: Game, l: Q[], id: (q: Q) => string) => { const m = l.filter(q => mineToDo(g, id(q))); return m.length ? m : l; };
JOBS.push({ id: 'yoga', title: 'Salute the Sun', giver: 'juniper', where: 'Juniper, on a mat in Skyline Park (mornings) or at her treehouse on Mount Mercy', avail: g => !!f(g, 'ch2Start'),
  line: g => !f(g, 'yogaGo') ? 'Take the bus to Mount Mercy and find Juniper at the treehouse.' : suns(g) < 3 ? (w => w ? `You've done your part. ${w} still has to hold the pose (${suns(g)}/3).` : `Hold the pose on the sunrise stones (${suns(g)}/3).`)(onOthers(g, STONES.map(s => 'sun_' + s.id))) : 'Go back to Juniper at the treehouse.',
  target: g => g.save.map === 'treehouse' ? Tg('treehouse', 4, 6) : g.save.map !== M ? bus(g) : !f(g, 'yogaGo') || suns(g) >= 3 ? JUN : (s => Tg(M, s.x, s.y))(near(g, mineFirst(g, STONES.filter(s => !f(g, 'sun_' + s.id)), s => 'sun_' + s.id))) },
{ id: 'dwarfs', title: 'No Fire, No Rent', giver: 'brannigan', where: 'Brannigan, on the Dwarf Island. Eat a King Cap from the garden on Mount Mercy', avail: g => !!f(g, 'yogaDone'),
  line: g => g.save.map !== D ? ((g.save.bag.kingcap || 0) > 0 ? 'Eat a King Cap ({items}) to go down to the Dwarf Island.' : 'Pick a King Cap in the garden on Mount Mercy, then eat it ({items}).') : lit(g) < 3 ? (w => w ? `Your flames are in. ${w} still has to bring one (${lit(g)}/3).` : `Carry the flame from the old brazier to the cold ones (${lit(g)}/3) before it dies.`)(onOthers(g, ['b1', 'b2', 'b3'].map(b => 'dw_' + b))) : 'Tell Brannigan the fires are lit.',
  target: g => g.save.map === D ? dwTarget(g) : (g.save.bag.kingcap || 0) > 0 ? null : g.save.map === M ? (c => c ? Tg(M, c.x, c.y) : JUN)(near(g, caps(g).filter(c => !c.gone))) : bus(g) });
const caps = (g: Game) => g.world.def.objs.filter(o => o.t === 'kingcap') as any[];

/** Balance: he leans one way, you lean him back. Three breaths in the green and the pose is done */
const B = { on: false, x: 0, v: 0, k: 0, n: 0, t: 0, dir: 0 }; (window as any).__pose = B;
async function balance(g: Game, pose: number): Promise<boolean> {
  const p = g.player as any, hard = [0, 0.8, 1.0, 1.25][pose]; Object.assign(B, { on: true, x: 0, v: 0.25 * (Math.random() < 0.5 ? -1 : 1), k: 0, n: 0, t: 0 }); p.yoga = pose; p.wob = 0;
  for (;;) {
    const r = await g.play(dt => {
      B.t += dt; const st = (input.isHeld('right') ? 1 : 0) - (input.isHeld('left') ? 1 : 0), gust = (Math.sin(B.t * 1.7) + Math.sin(B.t * 2.9 + 1) * 0.7) * 0.75 * hard; B.dir = st;
      B.v += (B.x * 2.1 * hard + gust + st * 4.2) * dt; B.v *= 1 - 0.9 * dt; B.x += B.v * dt; p.wob = clamp(B.x, -1, 1); if (Math.abs(B.x) < 0.42) { const n = Math.floor(B.k * 3); B.k = Math.min(1, B.k + dt / 10.5); if (Math.floor(B.k * 3) > n) sfx.play('coin'); } else B.k = Math.max(0, B.k - dt / 22); progress(B.k);
      return ['b', 'start', 'run'].some(k => input.hit(k)) ? 'left' : Math.abs(B.x) > 1 ? 'fell' : B.k >= 1 ? 'done' : undefined;
    });
    if (r === 'left') { B.on = false; p.yoga = 0; return false; }
    if (r === 'fell') { p.yoga = 0; p.crumple = 0.7; B.on = false; sfx.play('land'); sfx.play('bump'); g.shakeT = 0.2; await g.wait(0.9); if (await g.ask(pick(['(You fall over. A pine cone sees everything.)', '(Down you go. The mountain has had worse guests, but not many.)', '(You were almost a tree. A cut-down one, but a tree.)']), ['AGAIN', 'LATER'], undefined, 1) !== 0) return false; Object.assign(B, { on: true, x: 0, v: 0.2 * (Math.random() < 0.5 ? -1 : 1), k: Math.floor(B.k * 3) / 3, t: 0 }); p.yoga = pose; p.crumple = 0; }
    if (r === 'done') { B.on = false; await g.wait(0.5); return true; }
  }
}
const ovPrev = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => {
  ovPrev?.(g, hi); if (!B.on) return; const w = 124, x = LW / 2 - w / 2, y = 132, cx = LW / 2, mx = cx + clamp(B.x, -1, 1) * (w / 2 - 12), good = Math.abs(B.x) < 0.42;
  panel(hi, x, y, w, 30, { r: 9 }); hi.vec(c => { c.fillStyle = 'rgba(243,238,226,0.12)'; c.beginPath(); c.rect(x + 8, y + 7, w - 16, 7); c.fill(); c.fillStyle = good ? 'rgba(169,210,92,0.75)' : 'rgba(169,210,92,0.3)'; c.beginPath(); c.rect(cx - (w / 2 - 12) * 0.42, y + 7, (w - 24) * 0.42, 7); c.fill(); c.fillStyle = good ? '#ffffff' : '#ff7a5a'; c.beginPath(); c.arc(mx, y + 10.5, 4.6, 0, 7); c.fill(); for (let i = 0; i < 3; i++) { const q = clamp(B.k * 3 - i, 0, 1), X = cx - 16 + i * 16; c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.arc(X, y + 22, 4, 0, 7); c.fill(); c.fillStyle = '#ffc53d'; c.beginPath(); c.arc(X, y + 22, 4 * Math.sqrt(q), 0, 7); c.fill(); } });
  hi.text(x + 9, y + 19.6, '\u25C4', B.dir < 0 ? UI_C.accent : UI_C.dim, 's', 'left'); hi.text(x + w - 9, y + 19.6, '\u25BA', B.dir > 0 ? UI_C.accent : UI_C.dim, 's', 'right'); hi.text(cx, y - 9, 'LEAN BACK TO THE MIDDLE. BREATHE', '#ffffff', 'xs', 'center', 'rgba(0,0,0,0.6)', undefined, 800);
};
/** somebody shows up to look at the human standing on one leg */
async function spirit(g: Game, beast: string, lines: string[]) {
  const p = g.player as any, w = g.world, [dx, dy] = ([[2, 0], [-2, 0], [0, -2], [0, 2], [2, 1], [-2, 1]] as const).find(([a, b]) => !w.blocked(p.x + a, p.y + b, p)) || [2, 0]; const e = makeEnt('spirit_' + beast, p.x + dx, p.y + dy, dx > 0 ? 'left' : dx < 0 ? 'right' : dy > 0 ? 'up' : 'down', { beast, kind: 'dog', skin: '#000', hair: '#000', style: 'short', shirt: '#000', pants: '#000', shoes: '#000' } as any) as any; e.busy = true; e.local = e.only = true; w.ents.push(e); (g as any).morphFx = { t: 0, c: FORMS[beast].color }; sfx.play(beast === 'hawk' ? 'shriek' : beast === 'cat' ? 'whisper' : 'growl'); await g.wait(1.2); for (const l of lines) await g.say(l); (g as any).morphFx = { t: 0, c: '#ffffff' }; sfx.play('whisper'); w.ents.splice(w.ents.indexOf(e), 1); await g.wait(0.3);
}
/** the cloak and the armor: no job, no owner, no power. Every player finds his own (a personal flag) */
SCRIPTS.obj_nightpost = async g => {
  if (f(g, 'nightGot')) return; await g.say('(An old post in a ring of stones. A navy cloak hangs on it, and at its foot lies black armor that is still warm. There\'s no dust on any of it.)'); if (await g.ask('(No name. No note. It looks like it\'s your size.)', ['TAKE IT', 'LEAVE IT'], undefined, 1) !== 0) return;
  const b = g.save.gearBag || (g.save.gearBag = {}), L = g.save.party[0]; for (const id of ['nightcloak', 'sk_ember']) b[id] = (b[id] || 0) + 1; g.set('nightGot'); if (g.lastObj) (g.lastObj as any).gone = true; sfx.play('success'); g.ui.toast('GOT: NIGHTWATCH CLOAK, EMBERGUARD ARMOR');
  const i = await g.ui.choose(['THE ARMOR, HOOD AND CLOAK', 'JUST THE CLOAK', 'LATER'], { cancel: 2, title: 'PUT IT ON?' }); if (i > 1) return; const id = i ? 'nightcloak' : 'sk_ember', slot: Slot = i ? 'cloak' : 'skin'; L.gear = L.gear || {}; const old = L.gear[slot]; if (old) b[old] = (b[old] || 0) + 1; b[id]--; L.gear[slot] = id; if (i && L.gear.skin) { b[L.gear.skin] = (b[L.gear.skin] || 0) + 1; delete L.gear.skin; }
  sfx.play('success');
};
SCRIPTS.obj_sunstone = async g => {
  const o = g.lastObj as any, s = STONES.find(q => q.id === o.id)!, p = g.player as any; if (!f(g, 'yogaGo')) { await g.say('(A flat stone with a sun carved into it, worn smooth by a thousand years of feet. Somebody left a sticker on it: "BREATHE, IDIOT.")'); return; }
  if (f(g, 'sun_' + s.id) && !f(g, 'yogaDone') && (!g.coop || did(g, 'sun_' + s.id))) { await g.say('(The sun in the stone is glowing. This one\'s done.)'); return; }
  if (s.id === 's3' && !f(g, 'beatZen') && !f(g, 'yogaDone')) { await g.say('(Three men in linen are standing round it, discussing where the juice bar goes.)'); return; }
  if (await g.ask(['(One foot on the other knee, she said. Hands up. Be a tree. Trees don\'t check their phone.)', '(On one leg, flat like a table, arms out front. The Warrior. It looks like a man diving into nothing.)', '(Sit. Fold your legs until they complain, then thank them. The Lotus.)'][s.pose - 1], [POSES[s.pose - 1], 'NOT NOW'], undefined, 1) !== 0) return;
  if (f(g, 'yogaDone')) { HOOKS.formOff?.(g); onStone(g, s); if (await pose(g, s.pose)) { sfx.play('success'); g.heal(); refill(g); g.ui.toast('CREW HEALED. SPIRIT FULL'); } p.yoga = 0; return; }
  if (await together(g, 'sun_' + s.id) && suns(g) >= 3) { sfx.play('start'); await g.say('(All three stones are glowing. Up at the treehouse somebody turns the music down. That\'s how you know it\'s serious.)'); }
};
const POSES = ['THE TREE', 'THE WARRIOR', 'THE LOTUS'], GUESTS: [string, string[]][] = [
  ['wolf', ['(A wolf sits down two steps away. It looks at your raised foot, then at your face, and decides you\'re furniture.)', '(You breathe. It breathes. For the first time in years you aren\'t thinking about money.)']],
  ['bear', ['(A bear. An entire bear. It leans over and smells your outstretched hand like a man reading a menu.)', '(You don\'t move. Not out of courage. The bear nods, as if that was the right answer, and goes.)']],
  ['hawk', ['(A hawk lands on the stones. It turns its head all the way round to look at the city, then back at you.)', '(From up here Port Mercy is the size of a parking ticket.)']]];
function onStone(g: Game, s: { x: number; y: number }) { const p = g.player as any; p.x = p.fx = s.x; p.y = p.fy = s.y; p.px = s.x * T; p.py = s.y * T; p.dir = 'down'; p.faceA = undefined; p.moving = false; }
const pose = async (g: Game, n: number) => { if (!f(g, 'balTip')) { g.set('balTip'); g.ui.toast('LEFT AND RIGHT: KEEP YOUR BALANCE. STAY IN THE GREEN'); } return balance(g, n); };
// each of the three stones: everybody holds the pose, side by side, and everybody gets the visit of the animal
STONES.forEach((s, i) => activity({ id: 'sun_' + s.id, what: `hold ${POSES[s.pose - 1]} at a sunrise stone`, how: 'Left and right: keep your balance.', where: 'the sunrise stone', map: M, at: () => ({ x: s.x, y: s.y }), play: g => pose(g, s.pose), own: g => spirit(g, ...GUESTS[i]), end: g => { (g.player as any).yoga = 0; },
  done: g => !!f(g, 'sun_' + s.id), finish: g => g.set('sun_' + s.id), after: g => { for (const o of g.maps[M].objs.concat(g.worlds[M]?.def.objs || []) as any[]) if (o.id === s.id) o.lit = true; g.ui.toast(`SUNRISE STONE ${suns(g)}/3`); if (g.coop && suns(g) >= 3) g.ui.toast('ALL THREE ARE GLOWING. GO AND SEE JUNIPER'); } }));
const TREEY = ['The birch by the gate says you walk like somebody who owes money. I told it that\'s private.', 'I did ten years of raves. You know what a rave is? Four hundred people breathing together and not admitting it.', 'My ex says I talk to trees. My ex talks to a podcast.', 'I met myself once, in a warehouse in Reno. She was fine. A bit sweaty.', 'You carry your shoulders like groceries. Put them down. ...No, they\'re back.'];
/** pick an animal, read what it does, take it or look at another one */
async function chooseAnimal(g: Game, title: string, later = false): Promise<string> { for (;;) { const l = JUNIPER_FORMS.filter(q => !known(g).includes(q)), i = await g.ui.choose([...l.map(q => `THE ${FORMS[q].name}`), ...(later ? ['LATER'] : [])], later ? { title, cancel: l.length } : { title }); if (later && (i < 0 || i === l.length)) return ''; if (i < 0 || i >= l.length) continue; const F = FORMS[l[i]]; if (await g.ask(`The ${F.name.toLowerCase()}. ${F.desc} ({hit}: ${F.verb.toLowerCase()}.)`, ['THAT\'S ME', 'SHOW ME ANOTHER'], JU, 1) === 0) return F.id; } }
/** The jobs belong to everybody, the animals don't: each player picks his own, whoever was talking to her when the job was done (and also if he wasn't
 *  even there). Nobody has to be told: it's owed as long as the job is done and he doesn't have them */
const owedJuniper = (g: Game) => f(g, 'yogaDone') ? Math.max(0, 2 - known(g).filter(q => JUNIPER_FORMS.includes(q)).length) : 0;
const owedForge = (g: Game) => jobState(g, 'dwarfs') === 'done' && !known(g).some(q => FORGE_FORMS.includes(q));
async function pickAnimals(g: Game, later = false) {
  const n0 = owedJuniper(g); while (owedJuniper(g)) { const id = await chooseAnimal(g, n0 < 2 ? 'WHO ELSE WALKS WITH YOU?' : owedJuniper(g) === 2 ? 'THE FIRST ONE' : 'THE SECOND ONE', later); if (!id) return; learn(g, id); if (owedJuniper(g) || n0 < 2) g.set('formLast', id); sfx.play('success'); }
  if (n0) g.ui.toast(`YOU CAN BE: ${known(g).map(q => FORMS[q].name).join(', ')} ({shape})`);
}
HOOKS.owedForm = (g: Game) => owedJuniper(g) ? () => pickAnimals(g, true) : owedForge(g) ? async () => { await forgeShape(g, true, true); } : null;
let owedT = 0, owes: boolean | null = null, owesIn: any = null;
/** ... but a hint now and then helps */
const remind = (g: Game, dt: number) => {
  if (g.coop) { const o = !!owedJuniper(g) || owedForge(g); if (owesIn !== g.coop) { owesIn = g.coop; owes = null; } if (o && owes === false) { owedT = 120; later(g, async () => { const h = HOOKS.owedForm?.(g); if (!h) return; await g.say(owedJuniper(g) ? '(Something warm breathes on the back of your neck. They\'ve come for you too, and only you can say which.)' : '(The forge spits a spark at your feet. There\'s a shape in it for you too, and only you can say which.)'); await h(); }); } owes = o; }
  if (!owedJuniper(g) && !owedForge(g)) { owedT = 0; return; } if ((owedT -= dt) > 0) return; owedT = 120; sfx.play('success'); g.ui.toast(owedJuniper(g) ? 'JUNIPER HAS AN ANIMAL FOR YOU TOO. {shape}: PICK YOURS' : 'THE FORGE OWES YOU A SHAPE TOO. {shape}: PICK YOURS'); };
SCRIPTS.juniper = async (g, e) => {
  const st = jobState(g, 'yoga'), up = g.save.map === M; if (e) (e as any).act = undefined;
  if (f(g, 'yogaDone')) {
    if (owedJuniper(g)) { await g.say('Yours have been waiting too. Behind you, all this time, being patient. You can carry two.', JU); await pickAnimals(g); await g.say('Of course. Nobody ever picks wrong. Rest, and it fills up again. Not indoors, please.', JU); return; }
    const i = await g.ask(pick(['There he is. All of him, for once.', 'The bear asked about you. Good things. Bear things.', 'Shoes off or on, the mountain doesn\'t mind. I mind a little.']), ['BREATHE WITH ME (HEAL)', 'SWAP AN ANIMAL', 'THE KING CAPS', 'JUST TALK', 'BYE'], JU, 4);
    if (i === 0) { await g.say('In through the nose. Out through whatever\'s left. Again. There.', JU); g.heal(); refill(g); sfx.play('success'); g.ui.toast('CREW HEALED. SPIRIT FULL'); }
    else if (i === 1) { const mine = known(g).filter(q => JUNIPER_FORMS.includes(q)), rest = JUNIPER_FORMS.filter(q => !known(g).includes(q)); if (!rest.length) { await g.say('You already know every animal I know. Now go and be them.', JU); return; } if (f(g, 'swapDay') === g.day) { await g.say('One a day. You can\'t rush a bear out of the house.', JU); return; } const k = await g.ui.choose([...mine.map(q => `LET GO OF THE ${FORMS[q].name}`), 'KEEP BOTH'], { cancel: mine.length, title: 'WHO GOES HOME?' }); if (k < 0 || k >= mine.length) return; const n = await chooseAnimal(g, 'AND WHO COMES IN?'); forget(g, mine[k]); learn(g, n); g.set('swapDay', g.day); sfx.play('success'); await g.say(`(You close your eyes. Something leaves through the window, politely. Something else comes in.)`); g.ui.toast(`YOU CAN BE: ${known(g).map(q => FORMS[q].name).join(', ')}`); }
    else if (i === 2) await g.say(pick(['They grow back overnight, all eight. I grow them, I dry them, I put the label on. That\'s the only reason you\'re allowed to touch them.', 'Hank\'s red ones open the wood. Mine are stronger and they go DOWN. Small people, big hammers. Say hi to Hilda.', 'Never pick a wild one because it looks like mine. Nothing out there looks like mine by accident.']), JU); else if (i === 3) await g.say(pick(TREEY), JU); return;
  }
  if (!f(g, 'ch2Start')) { await g.say(pick(['Sunrise class! It\'s free. The sunrise, too. For now.', 'You look like a man with a lot of tabs open. Come back when you\'ve closed a few.']), JU); return; }
  if (!st) {
    await g.say('(A woman is standing on one leg on a purple mat. She doesn\'t open her eyes.)'); await g.say('You breathe like a fax machine.', JU); await g.say('...Excuse me?', ME);
    await g.say('Juniper. Hi. I did ten years of yoga and ten years of raves, and they were the same ten years. I can hear breathing through a wall of speakers.', JU); await g.say('I\'m just walking here.', ME);
    await g.say(up ? 'No, you\'re walking HERE. People don\'t come up this mountain by accident. The mountain checks.' : 'No. You\'re running, very slowly. I live up on Mount Mercy, in a tree. There\'s something in you with four legs, and it\'s bored. Come up and I\'ll introduce you.', JU);
    if (await g.ask('It\'s free. It\'ll cost you your dignity, but honestly, I looked, and there isn\'t much on the shelf.', ['OKAY', 'I\'M BUSY'], JU, 1) !== 0) { await g.say('Everybody\'s busy. The trees aren\'t. Look how tall they are.', JU); return; } startJob(g, 'yoga'); if (!up) { await g.say('The bus goes there. The driver pretends it doesn\'t. Insist.', JU); return; }
  }
  if (!up) { await g.say('Not here. The park is for stretching. The mountain is for the other thing. Take the bus.', JU); return; }
  if (!f(g, 'yogaGo')) {
    await g.say('You came! Watch the roots. That one\'s shy.', JU); await g.say('Here\'s how it works. There are three sunrise stones on this mountain. West, east, and one up behind the hill. People have stood on them since before there were people to look at them.', JU);
    await g.say('On each one you hold a pose until the animals forget you\'re a man. Then one of them comes and tells you what you are.', JU); await g.say('And if I fall over?', ME); await g.say('Then you\'re a man who fell over. That\'s also information.', JU);
    await g.say('One thing. Some gentlemen in linen have been hanging around the third stone. Zen Limited. They want to put a wellness resort on top of my wellness. If they breathe at you, breathe back. Harder.', JU);
    g.set('yogaGo'); g.refreshNpcs(); g.ui.toast('FIND THE THREE SUNRISE STONES'); return;
  }
  if (suns(g) < 3) { await g.say(`${suns(g)} of three. ${pick(['Look at one point that doesn\'t move. Not your phone.', 'When you wobble, don\'t fight it. Lean the other way, like an argument you want to end.', 'The mountain likes you. It hasn\'t said so, but it hasn\'t dropped anything on you either.'])}`, JU); return; }
  await g.say('(She\'s turned the speakers off. You had stopped noticing them, and now the silence has a shape.)'); await g.say('I felt it. All three. The birch cried a little. Sit down.', JU); await g.say('(Tea from a dented kettle. It tastes of smoke and pine, and then of a night you\'d forgotten, when you were nine and ran for no reason at all.)');
  await g.fadeTo(1); sfx.play('whisper'); await g.wait(1); await g.fadeTo(0); await g.say('They\'re here. Four of them. They\'ve been behind you your whole life, being patient. You can carry two.', JU);
  const a = await chooseAnimal(g, 'THE FIRST ONE'); learn(g, a); sfx.play('success'); await g.say(`The ${FORMS[a].name.toLowerCase()}. Of course. I had money on it. And who does it walk with?`, JU); const b = await chooseAnimal(g, 'THE SECOND ONE'); learn(g, b); sfx.play('success');
  await g.say(`The ${FORMS[a].name.toLowerCase()} and the ${FORMS[b].name.toLowerCase()}. God. That explains your face.`, JU); g.set('yogaDone'); g.set('formLast', a); await g.say('It lasts about a minute, then you remember your name and you\'re back. Rest, and it fills up again. Not indoors, please. I have plants.', JU); await g.say('And the garden\'s yours to pick from now. One label, one mushroom. King Caps. They don\'t take you up, like Hank\'s. They take you DOWN. There are people there. Short, loud. They\'re having a terrible week.', JU);
  await finishJob(g, 'yoga', 0, undefined, 6); g.refreshNpcs(); g.ui.toast('NEW: {shape} CHANGES YOUR SHAPE'); g.runLater(async () => { await g.wait(0.4); change(g, a); });
};
SCRIPTS.obj_treehouse = async g => { if (!f(g, 'yogaDone')) { await g.say('(A house in a tree, with a chimney, a swing and two speakers the size of fridges. A sign on the ladder: "PRIVATE. LIKE A THOUGHT.")'); return; } if (await g.ask('(The ladder up to the treehouse.)', ['GO UP', 'STAY DOWN'], undefined, 1) !== 0) return; HOOKS.formOff?.(g); await g.fadeTo(1); g.loadMap('treehouse', 4, 5, 'up'); await g.fadeTo(0); g.ui.location(g.world.def.name); };
const sofaPrev = SCRIPTS.obj_sofa;
SCRIPTS.obj_sofa = async (g, e) => { if (g.save.map !== 'treehouse') { if (sofaPrev) await sofaPrev(g, e); return; } if (await g.ask('(A couch made of pillows made of older pillows.)', ['LIE DOWN (2 HOURS)', 'NO'], undefined, 1) !== 0) return; await g.fadeTo(1); g.heal(); refill(g); g.save.time += 120; await g.wait(0.6); await g.fadeTo(0); g.ui.toast('CREW HEALED. SPIRIT FULL'); };
SCRIPTS.obj_kingcap = async g => {
  const o = g.lastObj as any; if (o.gone) return; if (!f(g, 'yogaDone')) { await g.say(pick(['(Violet, gold spots, and a tiny crown it seems to have grown by itself. A label on a stick: "ASK FIRST. YES, YOU. - J.")', '(It\'s looking at you. Mushrooms don\'t have eyes. It\'s looking at you anyway. You leave it alone.)'])); return; }
  o.gone = true; g.set('cap_' + o.id, g.day); g.save.bag.kingcap = (g.save.bag.kingcap || 0) + 1; sfx.play('coin'); g.ui.toast('+1 KING CAP'); if (!f(g, 'capHint')) { g.set('capHint'); await g.say('(Grown by Juniper, dried by Juniper, labeled by Juniper: "GOES DOWN. BRING MANNERS." They grow back overnight. Eat it from your items: {items}.)'); }
};
SCRIPTS.obj_yogamat = async g => { await g.say(pick(['(A yoga mat. It smells of lavender and ambition.)', '(Somebody\'s mat. There are two worn spots where the hands go.)'])); };
SCRIPTS.obj_prayerflags = async g => { await g.say('(Flags. Every one has a wish on it. One of them just says "bass".)'); };
const decksPrev = SCRIPTS.obj_decks;
SCRIPTS.obj_decks = async (g, e) => { if (g.save.map === M) { await g.say('(Two decks, one tree root for a stand. The record on the left is whales. The record on the right is also whales, but angry.)'); return; } if (decksPrev) await decksPrev(g, e); };
SCRIPTS.mtnfox = async g => { await g.say(pick(['(A fox. It looks at your pockets, then at you, and seems disappointed in both.)', '(The fox sits down, scratches, and leaves. You feel audited.)'])); };
SCRIPTS.mtncat = async g => { await g.say(pick(['(A ginger cat with a collar: KOMBUCHA. She lets you pet her exactly four times.)', '(Kombucha looks at the treehouse, eight meters up, and yawns. She was up there a second ago.)'])); };

// ------------------------------------------------------------------ the Dwarf Island
const BR = 'Brannigan', HI = 'Hilda', lit = (g: Game) => ['b1', 'b2', 'b3'].filter(k => f(g, 'dw_' + k)).length;
const obj = (g: Game, id: string) => g.world.def.objs.find(o => (o as any).id === id) as any;
function dwTarget(g: Game) { if (!f(g, 'dwMet')) return Tg(D, 23, 14); if (f(g, 'dwTroll') && !f(g, 'dwarfDone')) return Tg(D, 23, 14); if (lit(g) >= 3) return Tg(D, 23, 14); if (!((g as any).flameT > 0)) return Tg(D, 26, 11); const b = near(g, ['b1', 'b2', 'b3'].filter(k => !f(g, 'dw_' + k) && (!g.coop || mineToDo(g, 'dw_' + k) || !['b1', 'b2', 'b3'].some(q => mineToDo(g, 'dw_' + q)))).map(k => obj(g, k))); return Tg(D, b.x, b.y + 1); }
const FLAME = 10;
SCRIPTS.obj_brazier = async g => {
  const o = g.lastObj as any, a = g as any; if (o.id === 'p0') { if (!f(g, 'dwMet') || lit(g) >= 3) { await g.say('(The old fire. It was here before the island, the dwarfs say, and it\'s in a bad mood about the rent.)'); return; } a.flameT = FLAME; sfx.play('start'); g.ui.toast(`YOU'RE CARRYING THE FLAME. ${FLAME} SECONDS. RUN!`); if (!f(g, 'flameHint') && known(g).length) { g.set('flameHint'); g.ui.toast('AN ANIMAL IS FASTER THAN YOU (T)'); } return; }
  if (o.lit) { await g.say('(Burning like it never stopped.)'); return; } if (g.coop && did(g, 'dw_' + o.id)) { await g.say(`(Your flame is in there, smoking. It takes one from everybody. ${waitingFor(g, 'dw_' + o.id) || 'Nobody'} still has to bring one.)`); return; } if (!f(g, 'dwMet')) { await g.say('(A big iron bowl, cold as a letter from the bank. A sticker: "DISCONNECTED FOR NON-PAYMENT.")'); return; } if (!(a.flameT > 0)) { await g.say('(Cold. It needs the old flame, from the brazier by the forge.)'); return; }
  const gb = o.id === 'b2' ? 'beatGob1' : o.id === 'b3' ? 'beatGob2' : ''; if (gb && !f(g, gb)) { const e = g.world.ents.find(q => q.id === (o.id === 'b2' ? 'gob1' : 'gob2')); if (e) { await g.trainerEncounter(e); return; } }
  a.flameT = 0; sfx.play('success'); g.shakeT = 0.2; mark(g, 'dw_' + o.id); if (g.coop) { await g.wait(1); const w = waitingFor(g, 'dw_' + o.id); if (w) { g.ui.toast(`IT'S SMOKING. IT WANTS A FLAME FROM ${w.toUpperCase()} TOO`); return; } } if (lit(g) >= 3) await g.say('(All three. The whole island takes a breath. Somewhere behind the forge a door the size of a garage opens, and somebody very heavy says a very short word.)');
};
// each fire takes a flame from everybody who's on the island (nobody is called, everybody runs his own)
for (const b of ['b1', 'b2', 'b3']) activity({ id: 'dw_' + b, what: 'bring the flame', how: '', where: 'the brazier', map: D, at: g => obj(g, b), loose: true, play: async () => true, done: g => !!f(g, 'dw_' + b), finish: g => g.set('dw_' + b), after: g => { for (const o of (g.worlds[D]?.def.objs || []) as any[]) if (o.id === b) o.lit = true; g.ui.toast(`FIRE LIT ${lit(g)}/3`); } });
SCRIPTS.brannigan = async g => {
  const t = tripOf(g);
  if (!f(g, 'dwMet')) {
    await g.say('(A dwarf in a red hat is standing on a crate, shouting at eleven other dwarfs and one bucket.)'); await g.say('WHAT DO WE WANT?', BR); await g.say('(The bucket falls over.)'); await g.say('...FIRE! And you, long one, are you management?', BR); await g.say('I\'m barely staff.', ME);
    await g.say('Good. Brannigan. Foreman, Local 207. That\'s our forge. It hasn\'t been cold in nine hundred years. It\'s been cold since Tuesday.', BR); await g.say('What happened Tuesday?', ME);
    await g.say('Mr. Grubb happened. Troll. Owns the bridge, so he says he owns what the bridge goes to. He put up the rent on FIRE. "Fire is a utility", he says. "Utilities went up." Then he sent the small ones round to put out the braziers.', BR);
    await g.say('Can\'t you light them again?', ME); await g.say('We\'re on STRIKE, lad. If I light a brazier, that\'s work. If YOU light it, that\'s weather.', BR);
    await g.say('Take the flame from the old brazier, there by the forge. It dies fast in your hands, so run. West, east, and up by the north-east huts. Juniper\'s people usually turn into something with better legs.', BR);
    g.set('dwMet'); if (!jobState(g, 'dwarfs')) startJob(g, 'dwarfs'); return;
  }
  if (!f(g, 'dwarfDone')) {
    if (lit(g) < 3) { const i = await g.ask(`${lit(g)} of three burning. The old flame\'s right there. Don\'t think, run. Thinking puts it out.`, ['ON IT', 'WAKE ME UP'], BR, 0); if (i === 1 && t) g.runLater(() => leave(g)); return; }
    g.set('dwTroll'); g.refreshNpcs(); await g.say('Three fires! Did you hear that? That was the chimney saying thank you.', BR); g.shakeT = 0.5; sfx.play('growl'); await g.wait(0.6); await g.say('WHO. TURNED ON. MY HEATING.', 'Mr. Grubb'); await g.say('That\'s him. Big fellow. Small print.', BR);
    await g.say('Unauthorized warmth. Three counts. Plus standing on my island, that\'s a surface fee. Plus breathing, but the first month is free.', 'Mr. Grubb'); await g.say('What do you even DO with the rent?', ME); await g.say('I raise it.', 'Mr. Grubb'); await fightGrubb(g); return;
  }
  const i = await g.ask(pick(['Nine hundred years and it\'s never burned better. The union voted you honorary short.', 'Work, work, work. Isn\'t it beautiful? We\'re thinking of striking about it.']), ['TRADE: 3 STAR IRON FOR 1 RUNESTONE', 'JUST TALK', 'WAKE ME UP', 'BYE'], BR, 3);
  if (i === 0) { if ((g.save.bag.stariron || 0) < 3) { await g.say('Three pieces, lad. I can count. It\'s most of the job.', BR); return; } g.save.bag.stariron -= 3; g.save.bag.runestone = (g.save.bag.runestone || 0) + 1; sfx.play('coin'); g.ui.toast('+1 RUNESTONE'); } else if (i === 1) await g.say(pick(['Grubb? He\'s in dispute resolution now. We resolved him off the bridge.', 'You people up there sell your dreams to a man in a van. Down here we\'d call that a safety violation.', 'You know why we wear the hats? So the ceiling knows where we stop.']), BR); else if (i === 2 && t) g.runLater(() => leave(g));
};
async function fightGrubb(g: Game) {
  const r = await g.startBattle([['troll', L(g) + 2], ['goblin', L(g)], ['goblin', L(g)]], 'MR. GRUBB', 180, g.world.ents.filter(e => e.id === 'grubb' && !e.hidden), { allies: [['dwarf', L(g) + 1]] }); if (r !== 'win') return; g.set('dwarfDone'); g.refreshNpcs(); const fo = obj(g, 'forge'); if (fo) fo.lit = true;
  await g.say('I\'ll sue! I\'ll sue the FIRE!', 'Mr. Grubb'); await g.say('(He goes back over his bridge. The bridge, which has carried him for six hundred years, picks this moment to stop.)'); sfx.play('hit'); g.shakeT = 0.6; await g.wait(0.6); await g.say('(A very long whistle. No splash. There\'s nothing down there to splash.)');
  await g.say('LOCAL TWO! OH! SEVEN! Hilda! Light her up!', BR); sfx.play('start'); await g.say('(The forge comes on like a sunrise with a job. Twelve dwarfs take off their hats, and there\'s no end to the hats.)'); await g.say('Come here, long one. The forge doesn\'t only do iron. It does PEOPLE. First one\'s on the union.', HI);
  const id = await forgeShape(g, true); if (id) { await g.say(`${FORMS[id].name[0]}${FORMS[id].name.slice(1).toLowerCase()}. Good wrists, for a beginner. Bring me runestones and I\'ll teach you the others.`, HI); } g.giveAll({ runestone: 3, stariron: 4, dwarfale: 2 }); g.ui.toast('+3 RUNESTONES, +4 STAR IRON, +2 DWARF ALE'); await finishJob(g, 'dwarfs', 0, undefined, 6); const t = tripOf(g); if (t) { t.mission = false; t.left = 150; } g.ui.toast('THE FORGE IS OPEN. 150 SECONDS BEFORE YOU WAKE UP');
}
SCRIPTS.grubb = async g => { await g.say('You again. There\'s a fee for "again".', 'Mr. Grubb'); await fightGrubb(g); };
/** a new shape, hammered. The first is free */
async function forgeShape(g: Game, free = false, later = false): Promise<string | null> {
  for (;;) { const l = FORGE_FORMS.filter(q => !known(g).includes(q)), n = FORGE_FORMS.length - l.length, cost = free ? 0 : 5 + n * 2; if (!l.length) { await g.say('That\'s everything the forge knows. The rest is up to you.', HI); return null; }
    const i = await g.ui.choose([...l.map(q => `${FORMS[q].name}${free ? '' : `  ·  ${cost} RUNESTONES`}`), ...(free && !later ? [] : [later ? 'LATER' : 'BACK'])], { cancel: free && !later ? undefined : l.length, title: free ? 'WHAT WILL YOU BE?' : `YOU HAVE ${g.save.bag.runestone || 0} RUNESTONES` } as any); if (i < 0 || i >= l.length) { if (free && !later) continue; return null; } const F = FORMS[l[i]];
    if (await g.ask(`${F.desc} ({hit}: ${F.verb.toLowerCase()}.)`, ['HAMMER IT IN', 'SHOW ME ANOTHER'], HI, 1) !== 0) continue; if (!free && (g.save.bag.runestone || 0) < cost) { await g.say(`That\'s ${cost} runestones. You can owe a troll. You can\'t owe me.`, HI); continue; }
    if (!free) g.save.bag.runestone -= cost; for (let k = 0; k < 3; k++) { sfx.play('hit'); g.shakeT = 0.25; await g.wait(0.45); } learn(g, F.id); g.set('formLast', F.id); sfx.play('success'); g.ui.toast(`NEW SHAPE: ${F.name} ({shape})`); return F.id; }
}
/** star iron goes further than crystals: up to +10 */
async function ironGear(g: Game) {
  const slots: [Slot, string][] = [['weapon', 'WEAPON'], ['outfit', 'OUTFIT'], ['shoes', 'SHOES'], ['acc', 'EXTRA'], ['eyes', 'GLASSES'], ['face', 'FACE']];
  for (;;) { const q = g.save.party[0]; q.gearLv = q.gearLv || {}; const lv = (k: Slot) => q.gearLv![k] || 0, pr = (k: Slot) => 2 + lv(k); const i = await g.ui.choose([...slots.map(([k, n]) => lv(k) >= 10 ? `${n} +10 MAX` : `${n} +${lv(k)}   ${pr(k)} STAR IRON`), 'DONE'], { cancel: slots.length, title: `YOU HAVE ${g.save.bag.stariron || 0} STAR IRON` }); if (i < 0 || i >= slots.length) return; const k = slots[i][0]; if (lv(k) >= 10) continue; const c = pr(k); if ((g.save.bag.stariron || 0) < c) { await g.say(`${c} pieces. Go and hit something shiny.`, HI); continue; } g.save.bag.stariron -= c; q.gearLv[k] = lv(k) + 1; sfx.play('hit'); await g.wait(0.2); sfx.play('success'); g.ui.toast(`${slots[i][1]} +${q.gearLv[k]}`); }
}
SCRIPTS.hilda = async g => {
  if (!f(g, 'dwarfDone')) { await g.say(f(g, 'dwMet') ? pick(['A cold forge is just a very heavy cupboard. Light those braziers.', 'Don\'t touch the anvil. She\'s on strike too.']) : 'Talk to the hat on the crate. I\'m on strike. This is me striking.', HI); return; }
  if (owedForge(g)) { await g.say('You too, long one. First one\'s on the union.', HI); await forgeShape(g, true); return; }
  const plus = g.flag('formPlus') || 0, c = 3 + plus * 2, i = await g.ask(pick(['Iron or you? What are we hammering?', 'Stand closer. Closer. There\'s the heat. Now, what are we making?']), ['LEARN A SHAPE', 'STAR IRON INTO GEAR', plus >= 3 ? 'SPIRIT: MAX' : `STRONGER SPIRIT, +20s (${c} RUNESTONES)`, 'BYE'], HI, 3);
  const t = tripOf(g), hold = t && !t.mission ? t.left : 0; if (i === 0) await forgeShape(g); else if (i === 1) { const k = await g.ui.choose(['STRONGER, UP TO +10', 'ENCHANT IT', 'BACK'], { cancel: 2, title: 'THE ANVIL' }); if (k === 0) await ironGear(g); else if (k === 1) await (HOOKS as any).enchant(g, HI); } else if (i === 2) { if (plus >= 3) await g.say('Any more and you\'d forget to come back.', HI); else if ((g.save.bag.runestone || 0) < c) await g.say(`${c} runestones. They stand about on the island doing nothing, like my brother.`, HI); else { g.save.bag.runestone -= c; g.set('formPlus', plus + 1); refill(g); sfx.play('hit'); await g.wait(0.3); sfx.play('success'); g.ui.toast(`YOUR SPIRIT LASTS ${60 + 20 * (plus + 1)}s NOW`); } } if (t && hold) t.left = Math.max(t.left, hold);
};
SCRIPTS.obj_forge = async (g, e) => { await SCRIPTS.hilda(g, e); };
SCRIPTS.pipale = async g => { const i = await g.ask(pick(['Ale? We\'re on strike, but not from THAT.', 'It\'s got iron in it. Not vitamins. Iron.']), ['A MUG FOR 1 STAR IRON', 'BUY ($14)', 'BYE'], 'Pip', 2); if (i === 0) { if (!(g.save.bag.stariron > 0)) { await g.say('One piece. It\'s a fair price. It\'s the ONLY price, that\'s why it\'s fair.', 'Pip'); return; } g.save.bag.stariron--; g.save.bag.dwarfale = (g.save.bag.dwarfale || 0) + 1; sfx.play('coin'); g.ui.toast('+1 DWARF ALE'); } else if (i === 1) await g.shop(['dwarfale'], 'Pip'); };
SCRIPTS.obj_alebarrel = async (g, e) => { await SCRIPTS.pipale(g, e); };
SCRIPTS.dusty = async g => { await g.say(pick(['Star iron glitters. Runestones hum. If it does both, that\'s me, I had the ale.', 'I dug a hole once and came out in a parking lot. Put it straight back.', 'You\'re very tall. Is it hard? It looks hard.', 'We had a surface man here before you. White hair, pink glasses, a pickaxe. Didn\'t say please. Brannigan bit him.']), 'Dusty'); };
SCRIPTS.obj_dwarfhut = async g => { await g.say(pick(['(A door as high as your belt. Inside, somebody\'s snoring in a minor key.)', '(A note on the door: "OUT ON STRIKE. BACK WHEN IT\'S WARM.")', '(It smells of soup and gunpowder.)'])); };
SCRIPTS.obj_minecart = async g => { await g.say('(The ore in it is spoken for. There\'s a union sticker on every single piece.)'); };

// ------------------------------------------------------------------ once a frame
const mtPrev = HOOKS.mainTarget;
HOOKS.mainTarget = (g: Game) => (g.save.map === D && !f(g, 'dwarfDone') ? dwTarget(g) : null) || (mtPrev ? mtPrev(g) : null);
const tkPrev = HOOKS.tick;
const mountainTick = (g: Game, dt: number) => {
  remind(g, dt); const a = g as any; if (a.aleT > 0) a.aleT = Math.max(0, a.aleT - dt); if (a.flameT > 0) { a.flameT = g.save.map === D ? Math.max(0, a.flameT - dt) : 0; if (a.flameT === 0) { sfx.play('close'); g.ui.toast('THE FLAME WENT OUT. BACK TO THE OLD BRAZIER'); } }
  if (!B.on && (g.player as any).yoga) (g.player as any).yoga = 0;
  if (g.save.map === M) { for (const o of g.world.def.objs as any[]) if (o.t === 'kingcap') o.gone = f(g, 'cap_' + o.id) === g.day; else if (o.t === 'sunstone') o.lit = !!f(g, 'sun_' + o.id); else if (o.t === 'nightpost') o.gone = !!f(g, 'nightGot'); }
  else if (g.save.map === D) for (const o of g.world.def.objs as any[]) if (o.t === 'brazier') o.lit = o.id === 'p0' || !!f(g, 'dw_' + o.id) || !!f(g, 'dwarfDone'); else if (o.t === 'forge') o.lit = !!f(g, 'dwarfDone');
};
HOOKS.tick = (g: Game, dt = 1 / 60) => { mountainTick(g, dt); return tkPrev ? tkPrev(g, dt) : undefined; };
(HOOKS.own = HOOKS.own || []).push(mountainTick);
const btPrev = HOOKS.brawlTick;
HOOKS.brawlTick = (g: Game, b: any, dt: number) => { btPrev?.(g, b, dt); const a = g as any; if (a.aleT > 0) a.aleT = Math.max(0, a.aleT - dt); };
void respect;

// test cheats: Y-O-G-A goes to Juniper's mountain with the job open, D-W-A-R-F straight down to the island
let typed = '';
addEventListener('keydown', ev => {
  if (ev.repeat || !/^Key[A-Z]$/.test(ev.code)) return; typed = (typed + ev.code.slice(3)).slice(-5); const g = (window as any).game as Game | undefined; if (!g || g.scene !== 'world' || g.busy || g.ui.active || g.drive) return;
  if (typed.endsWith('YOGA')) { typed = ''; g.set('ch2Start'); g.runScript(async () => { await g.fadeTo(1); g.loadMap(M, 27, 30, 'up'); await g.fadeTo(0); g.ui.location(g.world.def.name); }); }
  else if (typed === 'DWARF') { typed = ''; if (tripOf(g)) g.runScript(() => leave(g)); else g.runScript(() => enter(g, 'dwarfs', !f(g, 'dwarfDone'))); }
});
(window as any).__LK = (k: string) => LOOKS[k]; (window as any).__mt = { B, STONES, CAPS, suns, lit, balance };
