// Game data: types, moves, fighter archetypes, items, character looks.
// Everything here is placeholder content until the real characters/story are provided.
import type { Look } from './sprites';

export type Type = 'MUSCLE' | 'STREET' | 'BRAINS' | 'NORMAL';
export const TYPE_COLOR: Record<Type, string> = { MUSCLE: '#d0503a', STREET: '#7a5ad8', BRAINS: '#2a9ad0', NORMAL: '#8a8a7a' };
/** Rock-paper-scissors: MUSCLE > STREET > BRAINS > MUSCLE */
export function effectiveness(a: Type, d: Type): number {
  const beats: Record<string, string> = { MUSCLE: 'STREET', STREET: 'BRAINS', BRAINS: 'MUSCLE' };
  if (beats[a] === d) return 2;
  if (beats[d] === a) return 0.5;
  return 1;
}

export interface Move {
  name: string; type: Type; power: number; acc: number; pp: number;
  stat?: { target: 'self' | 'foe'; stat: 'atk' | 'def' | 'spd'; n: number };
}
export const MOVES: Record<string, Move> = {
  punch: { name: 'Punch', type: 'MUSCLE', power: 40, acc: 100, pp: 35 },
  trashtalk: { name: 'Trash Talk', type: 'NORMAL', power: 0, acc: 100, pp: 30, stat: { target: 'foe', stat: 'atk', n: -1 } },
  kick: { name: 'Kick', type: 'MUSCLE', power: 55, acc: 95, pp: 25 },
  hustle: { name: 'Hustle', type: 'STREET', power: 50, acc: 100, pp: 25 },
  dirtytrick: { name: 'Dirty Trick', type: 'STREET', power: 70, acc: 90, pp: 15 },
  outsmart: { name: 'Outsmart', type: 'BRAINS', power: 60, acc: 100, pp: 20 },
  swipe: { name: 'Swipe', type: 'STREET', power: 40, acc: 100, pp: 35 },
  distract: { name: 'Distract', type: 'NORMAL', power: 0, acc: 100, pp: 30, stat: { target: 'foe', stat: 'def', n: -1 } },
  headbutt: { name: 'Headbutt', type: 'MUSCLE', power: 60, acc: 90, pp: 20 },
  chant: { name: 'Stadium Chant', type: 'NORMAL', power: 0, acc: 100, pp: 20, stat: { target: 'self', stat: 'atk', n: 1 } },
  bottle: { name: 'Bottle Swing', type: 'MUSCLE', power: 50, acc: 85, pp: 25 },
  rant: { name: 'Drunk Rant', type: 'NORMAL', power: 0, acc: 100, pp: 30, stat: { target: 'foe', stat: 'atk', n: -1 } },
  spray: { name: 'Spray Paint', type: 'STREET', power: 45, acc: 100, pp: 30 },
  tagrun: { name: 'Tag & Run', type: 'NORMAL', power: 0, acc: 100, pp: 20, stat: { target: 'self', stat: 'spd', n: 1 } },
  bite: { name: 'Bite', type: 'MUSCLE', power: 50, acc: 100, pp: 25 },
  bark: { name: 'Bark', type: 'NORMAL', power: 0, acc: 100, pp: 30, stat: { target: 'foe', stat: 'def', n: -1 } },
  deal: { name: 'Shady Deal', type: 'STREET', power: 55, acc: 100, pp: 25 },
  pocketsand: { name: 'Pocket Sand', type: 'NORMAL', power: 0, acc: 100, pp: 20, stat: { target: 'foe', stat: 'spd', n: -1 } },
  hack: { name: 'Hack', type: 'BRAINS', power: 50, acc: 100, pp: 25 },
  lag: { name: 'Lag Spike', type: 'NORMAL', power: 0, acc: 100, pp: 20, stat: { target: 'foe', stat: 'spd', n: -1 } },
  flame: { name: 'Forum Flame', type: 'BRAINS', power: 65, acc: 90, pp: 15 },
  smash: { name: 'Smash', type: 'MUSCLE', power: 75, acc: 85, pp: 15 },
  glare: { name: 'Cold Stare', type: 'NORMAL', power: 0, acc: 100, pp: 20, stat: { target: 'foe', stat: 'atk', n: -1 } },
  swing: { name: 'Wild Swing', type: 'STREET', power: 45, acc: 95, pp: 30 },
  sobstory: { name: 'Sob Story', type: 'NORMAL', power: 0, acc: 100, pp: 25, stat: { target: 'foe', stat: 'atk', n: -1 } },
  frenzy: { name: 'Frenzy', type: 'MUSCLE', power: 65, acc: 85, pp: 15 },
  cardtrick: { name: 'Card Trick', type: 'BRAINS', power: 45, acc: 100, pp: 30 },
  doubledown: { name: 'Double Down', type: 'NORMAL', power: 0, acc: 100, pp: 20, stat: { target: 'self', stat: 'atk', n: 1 } },
  allin: { name: 'All In', type: 'BRAINS', power: 85, acc: 70, pp: 10 },
  slap: { name: 'Lazy Slap', type: 'NORMAL', power: 40, acc: 100, pp: 35 },
  smoke: { name: 'Smoke Cloud', type: 'NORMAL', power: 0, acc: 100, pp: 25, stat: { target: 'foe', stat: 'spd', n: -1 } },
  couchlock: { name: 'Couch Lock', type: 'NORMAL', power: 0, acc: 100, pp: 20, stat: { target: 'self', stat: 'def', n: 1 } },
  chain: { name: 'Chain Whip', type: 'MUSCLE', power: 60, acc: 95, pp: 20 },
  rev: { name: 'Rev Engine', type: 'NORMAL', power: 0, acc: 100, pp: 20, stat: { target: 'self', stat: 'atk', n: 1 } },
  pistolwhip: { name: 'Pistol Whip', type: 'MUSCLE', power: 60, acc: 90, pp: 20 },
  threat: { name: 'Threaten', type: 'NORMAL', power: 0, acc: 100, pp: 20, stat: { target: 'foe', stat: 'def', n: -1 } },
};

export interface Arch {
  name: string; type: Type; base: { hp: number; atk: number; def: number; spd: number };
  xp: number; learn: [number, string][]; look: Look; recruit: number; // recruit: 0 = never
  weapon?: string; ai?: 'melee' | 'throw' | 'gun'; drop?: [string, number]; // default weapon, behaviour, gear drop chance
  boss?: number; // HP multiplier when fighting against you
}
// ---- Looks (placeholders) ----
export const LOOKS: Record<string, Look> = {
  badluck: { skin: '#e8c4a0', hair: '#eeeeee', style: 'cap', cap: '#f6f6f2', shirt: '#f2f2ee', jacket: '#1f3a6a', pants: '#2a3a5a', shoes: '#1a1a1a', beard: true },
  tourist: { skin: '#f4c8b0', hair: '#d8b070', style: 'cap', cap: '#f4f4f0', shirt: '#3ab0c8', pants: '#e8d8b0', shoes: '#f4f4f4', shades: '#1a1a1a' },
  suit: { skin: '#e0b48c', hair: '#2a1a10', style: 'short', shirt: '#f4f4f0', jacket: '#2a3448', pants: '#2a3448', shoes: '#1a1a1a' },
  student: { skin: '#e8c0a0', hair: '#3a2a20', style: 'curly', shirt: '#8a3ac8', hood: '#5a5a6a', pants: '#3a5a8a', shoes: '#e8e8e8', glasses: true },
  frank: { skin: '#ecd2bc', hair: '#7a6a58', style: 'short', shirt: '#f4f4f0', jacket: '#e48ab4', pants: '#4a4a6a', shoes: '#e8e0d8', shades: '#141414', beard: true, glasses: true },
  paris: { kind: 'dog', skin: '#000000', hair: '#d8a070', style: 'short', shirt: '#e8c090', pants: '#000000', shoes: '#000000', jacket: '#f07ab0', chi: true },
  lakis: { skin: '#e0b890', hair: '#f2f2f2', style: 'buzz', shirt: '#f4f4f4', jacket: '#d8d8d8', pants: '#e8e8e8', shoes: '#f4f4f4', chain: true, shades: '#3a2a1a' },
  twin: { skin: '#d9a87c', hair: '#1a1410', style: 'curly', shirt: '#ffffff', jacket: '#2a2a2a', pants: '#1a1a1a', shoes: '#5a3a22', mustache: true, apron: '#3a2a20' },
  curator: { skin: '#f0d0b0', hair: '#9a9a9a', style: 'short', shirt: '#e8e8e8', jacket: '#5a4a3a', pants: '#3a3a3a', shoes: '#2a1a10', glasses: true },
  stavros: { skin: '#d8a880', hair: '#3a3a3a', style: 'bald', shirt: '#4a5a6a', pants: '#2a3a5a', shoes: '#1a1a1a', mustache: true, apron: '#5a4a3a' },
  mechanic: { skin: '#e0b088', hair: '#2a1a10', style: 'cap', cap: '#c8501e', shirt: '#3a5a8a', pants: '#3a5a8a', shoes: '#1a1a1a' },
  lefteris: { skin: '#f0c8a0', hair: '#c8a040', style: 'short', shirt: '#ffffff', jacket: '#d0282a', pants: '#1a1a1a', shoes: '#ffffff', glasses: true, shades: '#3a2a10', chain: true },
  kostas: { skin: '#c89a70', hair: '#1a1a1a', style: 'buzz', shirt: '#1a1a1a', pants: '#3a3a3a', shoes: '#d0282a', beard: true },
  attendant: { skin: '#f0c8a0', hair: '#6a4a2a', style: 'cap', cap: '#0f6a3a', shirt: '#0f6a3a', pants: '#2a2a2a', shoes: '#1a1a1a' },
  courier: { skin: '#e6b890', hair: '#1a1a1a', style: 'cap', cap: '#3ad0ff', shirt: '#1a1a1a', jacket: '#3ad0ff', pants: '#1a1a1a', shoes: '#ffffff' },
  dog2: { kind: 'dog', skin: '#000000', hair: '#3a2a1a', style: 'short', shirt: '#c89a60', pants: '#000000', shoes: '#000000' },
  player: { skin: '#f2c49a', hair: '#4a3020', style: 'short', shirt: '#1e1e24', hood: '#1e1e24', pants: '#16161b', shoes: '#e84a3a' },
  gioni: { skin: '#e6b890', hair: '#1a1a1a', style: 'bald', shirt: '#1a1a1a', jacket: '#3a2418', pants: '#1a1a1a', shoes: '#0a0a0a', chain: true, beard: true },
  chelo: { skin: '#e0b088', hair: '#1a1a1a', style: 'cap', cap: '#f4f4f4', shirt: '#24308a', pants: '#24308a', shoes: '#f4f4f4', chain: true },
  morello: { skin: '#f8ece4', hair: '#f4f4f4', style: 'short', shirt: '#141414', jacket: '#1e1e24', pants: '#141414', shoes: '#141414', glasses: true, shades: '#ff3ad0' },
  giorgio: { skin: '#e8b890', hair: '#141414', style: 'short', shirt: '#e8d8b8', jacket: '#2a2a3a', pants: '#2a2a3a', shoes: '#5a2a14', chain: true },
  biker: { skin: '#e8bc94', hair: '#3a2a1a', style: 'bald', shirt: '#5a5a5a', jacket: '#1e1e1e', pants: '#2a3a5a', shoes: '#1a1a1a', beard: true },
  biker2: { skin: '#e0b088', hair: '#6a6a6a', style: 'long', shirt: '#7a1a1a', jacket: '#1e1e1e', pants: '#2a2a2a', shoes: '#1a1a1a', beard: true, glasses: true },
  prospect: { skin: '#f0c8a0', hair: '#5a3a1a', style: 'buzz', shirt: '#d8d8d8', jacket: '#1e1e1e', pants: '#2a3a5a', shoes: '#1a1a1a' },
  bino: { skin: '#d08a5a', hair: '#1a1a1a', style: 'short', shirt: '#f4f4f4', pants: '#2a2a2a', shoes: '#f4f4f4', glasses: true, chain: true },
  nek: { skin: '#f0c8a0', hair: '#2a1a10', style: 'curly', shirt: '#a83a3a', pants: '#3a3a5a', shoes: '#3a3a3a' },
  goon: { skin: '#e8bc94', hair: '#141414', style: 'buzz', shirt: '#141414', jacket: '#2a2a2a', pants: '#141414', shoes: '#0a0a0a' },
  junkie: { skin: '#d8c0a8', hair: '#6a5a4a', style: 'long', shirt: '#6a6a5a', hood: '#4a4a52', pants: '#3a3a3a', shoes: '#5a5a5a' },
  gambler: { skin: '#e8bc94', hair: '#4a4a4a', style: 'short', shirt: '#c8a040', jacket: '#5a2a2a', pants: '#2a2a2a', shoes: '#3a2a1a', mustache: true },
  nezoski: { skin: '#e8bc94', hair: '#101010', style: 'short', shirt: '#f4f4f4', jacket: '#2a2a32', pants: '#2a2a32', shoes: '#101010', glasses: true },
  petar: { skin: '#f0c8a0', hair: '#6a4a2a', style: 'short', shirt: '#8a8aa8', hood: '#6a6a88', pants: '#3a5a8a', shoes: '#e8e8e8' },
  karaflodemon: { skin: '#f0c8a0', hair: '#c8a050', style: 'long', shirt: '#1a1a1a', pants: '#3a2a1a', shoes: '#3a2a1a', beard: true, chain: true },
  nio: { skin: '#f0c8a0', hair: '#c8a050', style: 'short', shirt: '#6a1a1a', jacket: '#1a1a1a', pants: '#2a2a2a', shoes: '#1a1a1a' },
  alejandro: { skin: '#f0c8a0', hair: '#c8a050', style: 'short', shirt: '#2a5a3a', jacket: '#1a1a1a', pants: '#2a2a2a', shoes: '#1a1a1a' },
  panaz: { skin: '#e8bc94', hair: '#1a1a1a', style: 'short', shirt: '#1a1a1a', hood: '#7a1a1a', pants: '#1a1a1a', shoes: '#7a1a1a' },
  cop: { skin: '#e8bc94', hair: '#2a1a10', style: 'cap', cap: '#1f2f5a', shirt: '#6a8ac8', jacket: '#1f2f5a', pants: '#1f2f5a', shoes: '#101010' },
  tamaloo: { skin: '#e0b088', hair: '#2a1a10', style: 'curly', shirt: '#f2c230', pants: '#7a6a4a', shoes: '#8a5a32' },
  petarMom: { skin: '#f4d0b0', hair: '#f4d878', style: 'long', shirt: '#d8306a', pants: '#1a1a1a', shoes: '#d8306a' },
  stoner: { skin: '#f0c8a0', hair: '#7a5a2a', style: 'long', shirt: '#4a8a3a', pants: '#3a4a6a', shoes: '#c8a060' },
  yiayia: { skin: '#f0c8a4', hair: '#d8d8d8', style: 'curly', shirt: '#4a3a5a', pants: '#2a2a2a', shoes: '#2a2a2a', apron: '#7a9ad8' },
  kiosk: { skin: '#e0b088', hair: '#6a6a6a', style: 'bald', shirt: '#d8c8a0', pants: '#5a4a3a', shoes: '#3a2a1a', mustache: true },
  lek: { skin: '#e6b890', hair: '#1a1a1a', style: 'buzz', shirt: '#1a1a1a', jacket: '#3a3a3a', pants: '#1a1a1a', shoes: '#0a0a0a', chain: true, beard: true },
  bodyguard: { skin: '#e8bc94', hair: '#141414', style: 'bald', shirt: '#141414', pants: '#141414', shoes: '#0a0a0a', glasses: true },
  waiter: { skin: '#e8bc94', hair: '#3a2a1a', style: 'short', shirt: '#f4f4f0', pants: '#1a1a1a', shoes: '#1a1a1a', apron: '#1a1a1a' },
  stelios: { skin: '#e8bc94', hair: '#3a2a1a', style: 'cap', cap: '#1a1a1a', shirt: '#d02a2a', pants: '#2a2a2a', shoes: '#f4f4f4' },
  akis: { skin: '#f0c8a0', hair: '#5a3a1a', style: 'short', shirt: '#3a3a3a', hood: '#3a9a5a', pants: '#2a3a5a', shoes: '#3ab0ff' },
  dealer: { skin: '#e0b088', hair: '#1a1a1a', style: 'short', shirt: '#2a2a2a', hood: '#2a2a2a', pants: '#2a2a2a', shoes: '#f4f4f4', chain: true },
  nerd: { skin: '#f4d0b0', hair: '#7a4a2a', style: 'curly', shirt: '#4a8a4a', pants: '#6a6a5a', shoes: '#5a3a2a', glasses: true },
  zacharias: { skin: '#e0b088', hair: '#1a1a1a', style: 'cap', cap: '#f2c230', shirt: '#7a2ad8', jacket: '#1a1a1a', pants: '#1a1a1a', shoes: '#f4f4f4', chain: true },
  cashier: { skin: '#f0c8a0', hair: '#a8302a', style: 'long', shirt: '#2a2a2a', pants: '#2a2a2a', shoes: '#2a2a2a' },
  cook: { skin: '#e8bc94', hair: '#2a2a2a', style: 'buzz', shirt: '#f4f4f0', pants: '#4a4a4a', shoes: '#2a2a2a', apron: '#f4f4f0', mustache: true },
  shopowner: { skin: '#e8c098', hair: '#4a3a2a', style: 'short', shirt: '#7a9ad8', pants: '#4a4a4a', shoes: '#2a2a2a' },
  oldman: { skin: '#eac4a0', hair: '#e8e8e8', style: 'bald', shirt: '#8a7a5a', jacket: '#5a5a4a', pants: '#5a5a4a', shoes: '#2a2a2a', mustache: true },
  kid1: { skin: '#f4d0b0', hair: '#f2c230', style: 'short', shirt: '#e04040', pants: '#3a7ad8', shoes: '#f4f4f4' },
  kid2: { skin: '#c8956a', hair: '#2a1a10', style: 'long', shirt: '#e070c0', pants: '#4a4a8a', shoes: '#f4f4f4' },
  mom: { skin: '#f0c8a0', hair: '#5a3a1a', style: 'long', shirt: '#40b060', pants: '#2a3a5a', shoes: '#5a3a2a' },
  woman: { skin: '#e8bc94', hair: '#2a1a10', style: 'long', shirt: '#f08a30', pants: '#3a3a3a', shoes: '#3a3a3a' },
  guy: { skin: '#e8bc94', hair: '#4a3020', style: 'short', shirt: '#3a7ad8', pants: '#3a3a3a', shoes: '#f4f4f4' },
  barista: { skin: '#f0c8a0', hair: '#1a1a1a', style: 'curly', shirt: '#2a2a2a', apron: '#8a5a32', pants: '#2a2a2a', shoes: '#2a2a2a' },
  // wild encounter looks
  pickpocket: { skin: '#e0b088', hair: '#3a2a1a', style: 'cap', cap: '#3a3a3a', shirt: '#5a5a5a', jacket: '#3a3a3a', pants: '#2a2a3a', shoes: '#4a4a4a' },
  hooligan: { skin: '#f0c8a0', hair: '#c8a060', style: 'buzz', shirt: '#2a8a3a', pants: '#3a3a3a', shoes: '#f4f4f4' },
  drunk: { skin: '#f0b8a0', hair: '#8a8a8a', style: 'bald', shirt: '#d8c8a0', pants: '#5a4a3a', shoes: '#3a2a1a', beard: true },
  graffiti: { skin: '#f0c8a0', hair: '#5a3a1a', style: 'short', shirt: '#3a3a3a', hood: '#e0409a', pants: '#2a3a5a', shoes: '#3ab0ff' },
  // Casa Grande 43
  arman: { skin: '#d6a47a', hair: '#1c140e', style: 'cap', cap: '#1a1a1e', shirt: '#f4f4f4', jacket: '#d8232a', pants: '#2a3242', shoes: '#f2f2f2', beard: true },
  drlove: { skin: '#b8835a', hair: '#1a1410', style: 'long', shirt: '#f2c230', jacket: '#c82a2a', pants: '#24242a', shoes: '#f4f4f4', chain: true, shades: '#1a1a22' },
  soroupis: { skin: '#f0c8a0', hair: '#4a3020', style: 'cap', cap: '#3a6a3a', beanie: true, shirt: '#5a7a3a', hood: '#4a6a34', pants: '#3a3a42', shoes: '#c8a060', beard: true },
  nitsiokan: { skin: '#a8714a', hair: '#141010', style: 'short', shirt: '#f4f0e6', jacket: '#1a1a1e', pants: '#1a1a1e', shoes: '#f4f4f4', chain: true, beard: true },
  straydog: { kind: 'dog', skin: '#000000', hair: '#8a5a2a', style: 'short', shirt: '#d8b078', pants: '#000', shoes: '#000' },
};

export const ARCH: Record<string, Arch> = {
  junkie: { name: 'JUNKIE', type: 'STREET', base: { hp: 40, atk: 52, def: 32, spd: 70 }, xp: 50, learn: [[1, 'swing'], [1, 'sobstory'], [10, 'frenzy']], look: LOOKS.junkie, recruit: 170 , weapon: 'fists', ai: 'melee' },
  gambler: { name: 'GAMBLER', type: 'BRAINS', base: { hp: 46, atk: 54, def: 45, spd: 52 }, xp: 58, learn: [[1, 'cardtrick'], [1, 'doubledown'], [12, 'allin']], look: LOOKS.gambler, recruit: 160 , weapon: 'cards', ai: 'throw' },
  stoner: { name: 'STONER', type: 'NORMAL', base: { hp: 62, atk: 42, def: 56, spd: 25 }, xp: 52, learn: [[1, 'slap'], [1, 'smoke'], [9, 'couchlock']], look: LOOKS.stoner, recruit: 200 , weapon: 'fists', ai: 'melee' },
  kormaz: { name: 'RUST SAINT', type: 'MUSCLE', base: { hp: 58, atk: 62, def: 58, spd: 45 }, xp: 68, learn: [[1, 'punch'], [1, 'rev'], [5, 'chain']], look: LOOKS.prospect, recruit: 0 , weapon: 'chain', ai: 'melee', drop: ['chain', 0.15] },
  goon: { name: 'JOHNNY GOON', type: 'MUSCLE', base: { hp: 58, atk: 64, def: 52, spd: 48 }, xp: 70, learn: [[1, 'pistolwhip'], [1, 'threat']], look: LOOKS.goon, recruit: 0 , weapon: 'knuckles', ai: 'melee', drop: ['knuckles', 0.1] },
  gunman: { name: 'JOHNNY GUNMAN', type: 'STREET', base: { hp: 50, atk: 60, def: 50, spd: 50 }, xp: 80, learn: [[1, 'punch']], look: LOOKS.goon, recruit: 0, weapon: 'gun', ai: 'gun' },
  chelo: { name: 'SMILEY', type: 'STREET', base: { hp: 66, atk: 70, def: 60, spd: 72 }, xp: 150, learn: [[1, 'punch']], look: LOOKS.chelo, recruit: 0, weapon: 'knife', ai: 'melee', boss: 2.4 },
  nezoski: { name: 'NASH', type: 'BRAINS', base: { hp: 62, atk: 72, def: 62, spd: 60 }, xp: 170, learn: [[1, 'punch']], look: LOOKS.nezoski, recruit: 0, weapon: 'gun', ai: 'gun', boss: 2.4 },
  morello: { name: 'PINKY', type: 'STREET', base: { hp: 62, atk: 74, def: 58, spd: 88 }, xp: 180, learn: [[1, 'punch']], look: LOOKS.morello, recruit: 0, weapon: 'knife', ai: 'melee', boss: 2.6, drop: ['rave', 1] },
  gioni: { name: 'JOHNNY', type: 'MUSCLE', base: { hp: 80, atk: 82, def: 72, spd: 55 }, xp: 300, learn: [[1, 'punch']], look: LOOKS.gioni, recruit: 0, weapon: 'club', ai: 'melee', boss: 2.6, drop: ['goldchain', 1] },
  viking: { name: 'INKWELL', type: 'MUSCLE', base: { hp: 78, atk: 80, def: 66, spd: 58 }, xp: 240, learn: [[1, 'punch']], look: LOOKS.karaflodemon, recruit: 0, weapon: 'club', ai: 'melee', boss: 3.2 },
  nio: { name: 'NITRO', type: 'MUSCLE', base: { hp: 64, atk: 68, def: 60, spd: 60 }, xp: 120, learn: [[1, 'punch']], look: LOOKS.nio, recruit: 0, weapon: 'knuckles', ai: 'melee', boss: 1.7 },
  alejandro: { name: 'ALEJANDRO', type: 'MUSCLE', base: { hp: 64, atk: 66, def: 62, spd: 62 }, xp: 120, learn: [[1, 'punch']], look: LOOKS.alejandro, recruit: 0, weapon: 'chain', ai: 'melee', boss: 1.7 },
  panaz: { name: 'REDLINE', type: 'STREET', base: { hp: 52, atk: 62, def: 50, spd: 60 }, xp: 72, learn: [[1, 'punch']], look: LOOKS.panaz, recruit: 0, weapon: 'knife', ai: 'melee', drop: ['knife', 0.1] },
  petar: { name: 'SNITCH', type: 'NORMAL', base: { hp: 48, atk: 50, def: 42, spd: 80 }, xp: 50, learn: [[1, 'punch']], look: LOOKS.petar, recruit: 0, weapon: 'fists', ai: 'melee' },
  nek: { name: 'THE FREAK', type: 'MUSCLE', base: { hp: 62, atk: 70, def: 50, spd: 55 }, xp: 60, learn: [[1, 'punch']], look: LOOKS.nek, recruit: 0, weapon: 'club', ai: 'melee' },
  cop: { name: 'POLICE', type: 'MUSCLE', base: { hp: 60, atk: 60, def: 58, spd: 52 }, xp: 70, learn: [[1, 'punch']], look: LOOKS.cop, recruit: 0, weapon: 'club', ai: 'melee' },
  tamaloo: { name: 'NEIGHBOR', type: 'NORMAL', base: { hp: 58, atk: 55, def: 50, spd: 50 }, xp: 60, learn: [[1, 'slap'], [1, 'smoke']], look: LOOKS.tamaloo, recruit: 0, weapon: 'fists', ai: 'melee' },
  rookie: { name: 'STONER', type: 'NORMAL', base: { hp: 60, atk: 58, def: 52, spd: 55 }, xp: 60, learn: [[1, 'punch'], [1, 'trashtalk'], [7, 'hustle'], [10, 'kick'], [14, 'outsmart'], [18, 'dirtytrick']], look: LOOKS.player, recruit: 0 , weapon: 'fists', ai: 'melee' },
  pickpocket: { name: 'PICKPOCKET', type: 'STREET', base: { hp: 38, atk: 48, def: 35, spd: 72 }, xp: 50, learn: [[1, 'swipe'], [1, 'distract'], [9, 'hustle'], [14, 'dirtytrick']], look: LOOKS.pickpocket, recruit: 190 , weapon: 'knife', ai: 'melee', drop: ['knife', 0.12] },
  hooligan: { name: 'HOOLIGAN', type: 'MUSCLE', base: { hp: 55, atk: 62, def: 45, spd: 40 }, xp: 62, learn: [[1, 'punch'], [1, 'chant'], [8, 'headbutt'], [15, 'smash']], look: LOOKS.hooligan, recruit: 150 , weapon: 'fists', ai: 'melee', drop: ['knuckles', 0.08] },
  drunk: { name: 'DRUNK UNCLE', type: 'MUSCLE', base: { hp: 65, atk: 50, def: 50, spd: 25 }, xp: 58, learn: [[1, 'bottle'], [1, 'rant'], [12, 'headbutt']], look: LOOKS.drunk, recruit: 170 , weapon: 'bottle', ai: 'melee' },
  graffiti: { name: 'GRAFFITI KID', type: 'STREET', base: { hp: 42, atk: 45, def: 40, spd: 60 }, xp: 52, learn: [[1, 'spray'], [1, 'tagrun'], [10, 'outsmart'], [16, 'dirtytrick']], look: LOOKS.graffiti, recruit: 180 , weapon: 'spray', ai: 'throw' },
  dealer: { name: 'DEALER', type: 'STREET', base: { hp: 48, atk: 58, def: 45, spd: 55 }, xp: 70, learn: [[1, 'deal'], [1, 'pocketsand'], [10, 'dirtytrick']], look: LOOKS.dealer, recruit: 0 , weapon: 'knife', ai: 'melee', drop: ['knife', 0.15] },
  nerd: { name: 'NET NERD', type: 'BRAINS', base: { hp: 44, atk: 58, def: 42, spd: 58 }, xp: 66, learn: [[1, 'hack'], [1, 'lag'], [9, 'flame']], look: LOOKS.nerd, recruit: 0 , weapon: 'keyboard', ai: 'throw' },
  boss: { name: 'NET BOSS', type: 'STREET', base: { hp: 60, atk: 64, def: 55, spd: 58 }, xp: 90, learn: [[1, 'deal'], [1, 'glare'], [1, 'punch'], [8, 'dirtytrick']], look: LOOKS.zacharias, recruit: 0 , weapon: 'knuckles', ai: 'melee' },
  thug: { name: 'THUG', type: 'MUSCLE', base: { hp: 56, atk: 60, def: 50, spd: 42 }, xp: 64, learn: [[1, 'punch'], [1, 'glare'], [9, 'headbutt']], look: LOOKS.stelios, recruit: 0 , weapon: 'club', ai: 'melee', drop: ['club', 0.1] },
};

/** heal: HP for one crew member · party: heals everybody to full · speed: seconds of faster running · stars: wanted stars removed
 *  icon/color: how it's drawn in the inventory · brawl: false = can't be eaten mid-fight with V */
export interface Item { name: string; price: number; zoap?: boolean; drug?: 'coke' | 'lsd' | 'pey' | 'dmt' | 'mdma' | 'xtc'; trip?: 'dream' | 'moon' | 'dwarfs'; heal?: number; party?: boolean; speed?: number; stars?: number; recruit?: boolean; desc: string; icon: string; color: string; brawl?: boolean }
export const ITEMS: Record<string, Item> = {
  koulouri: { name: 'Pretzel', price: 2, heal: 40, desc: 'Salt, twist, regret. The breakfast of Port Mercy. +40 HP.', icon: 'ring', color: '#c8904a' },
  spanakopita: { name: 'Cherry Pie', price: 5, heal: 110, desc: 'Still warm. Somebody\'s mother made it. +110 HP.', icon: 'pie', color: '#d8a850' },
  frappe: { name: 'Iced Coffee', price: 4, heal: 70, desc: 'More ice than coffee. More sugar than ice. +70 HP.', icon: 'cup', color: '#c89a6a' },
  beer: { name: 'Beer', price: 4, recruit: true, desc: 'Offer it to a beaten rival. They might join your crew.', icon: 'bottle', color: '#3a8a3a', brawl: false },
  water: { name: 'Water', price: 1, heal: 25, desc: 'Cold, if the machine is in a good mood. +25 HP.', icon: 'bottle', color: '#7ac8f0' },
  cola: { name: 'Cola', price: 2, heal: 45, desc: 'Sugar, bubbles, regret. +45 HP.', icon: 'can', color: '#d0282c' },
  energy: { name: 'Energy Drink', price: 3, heal: 30, speed: 60, desc: 'Tastes like a battery. +30 HP and you run faster for 60 seconds.', icon: 'can', color: '#36c46a' },
  chips: { name: 'Chips', price: 2, heal: 35, desc: 'Sour cream flavor. The bag is 80% air. +35 HP.', icon: 'bag', color: '#f0c040' },
  choco: { name: 'Chocolate Bar', price: 2, heal: 50, desc: 'Melts in your pocket, not in your mouth. +50 HP.', icon: 'bar', color: '#7a4424' },
  croissant: { name: 'Croissant', price: 2, heal: 55, desc: 'Vending-machine croissant. Best before 2031. +55 HP.', icon: 'croissant', color: '#e0a050' },
  freddo: { name: 'Cold Brew', price: 3, heal: 60, desc: 'The official drink of people with nowhere to be. +60 HP.', icon: 'cup', color: '#4a2c18' },
  firstaid: { name: 'First Aid Kit', price: 18, heal: 9999, party: true, desc: 'Bandages, iodine, a lollipop. Heals the whole crew to full.', icon: 'kit', color: '#e8e8e8', brawl: false },
  kalizoap: { name: 'Cali Zoap', price: 15, zoap: true, desc: 'A sticky purple-green nug of Cali Zoap. Smells like grape candy and bad decisions. Smoke it: 90 seconds of colors and superpowers.', icon: 'nug', color: '#8ad04a', brawl: false },
  coke: { name: 'Cocaine', price: 40, drug: 'coke', desc: 'A tiny folded bag of "marching powder". 45 seconds of speed and fury (run faster, punch faster), then a nasty comedown.', icon: 'baggie', color: '#f4f4f4', brawl: false },
  lsd: { name: 'LSD Tab', price: 25, drug: 'lsd', desc: 'A tab with a little smiling sun printed on it. 75 seconds where the city melts. You feel no pain (half damage) and everybody gets a new name.', icon: 'tab', color: '#f2c230', brawl: false },
  peyote: { name: 'Peyote', price: 30, drug: 'pey', desc: 'A dried cactus button. 90 seconds: the spirits light up every ladder and rooftop stash on the map, and you slowly heal.', icon: 'cactus', color: '#7aa860', brawl: false },
  mdma: { name: 'MDMA', price: 35, drug: 'mdma', desc: 'A few crystals in a folded napkin. 60 seconds where you love everybody, and it turns out they love you: nobody starts a fight with you and blows land softer. Then it\'s Tuesday.', icon: 'molly', color: '#e8c49a', brawl: false },
  ecstasy: { name: 'Ecstasy', price: 30, drug: 'xtc', desc: 'A pink pill with a tiny duck pressed into it. 50 seconds of happy feet: you run and punch faster, and you heal for as long as you keep moving. Then it\'s Tuesday.', icon: 'pill', color: '#ff7ab8', brawl: false },
  disguise: { name: 'Cap & Shades', price: 25, stars: 1, desc: 'Change your look while nobody\'s watching: -1 wanted star. Only works out of police sight.', icon: 'cap', color: '#2a6ad0', brawl: false },
};

// ---- Runtime fighter ----
export type Slot = 'weapon' | 'head' | 'outfit' | 'pants' | 'shoes' | 'acc' | 'back' | 'eyes' | 'face' | 'cloak' | 'skin';
/** every slot, for the menus. A skin is only a look: it goes over whatever you're wearing, and the clothes underneath still count */
export const SLOTS: [Slot, string][] = [['weapon', 'WEAPON'], ['head', 'HEAD'], ['outfit', 'OUTFIT'], ['pants', 'PANTS'], ['shoes', 'SHOES'], ['acc', 'EXTRA'], ['back', 'BAG'], ['eyes', 'GLASSES'], ['face', 'FACE'], ['cloak', 'CLOAK'], ['skin', 'SKIN']];
// ---- what kind of thing it is, for the lists. The slot says where it's worn; this only says under which heading you find it, so saves and friends don't notice
export type GearCat = 'weapons' | 'hoodies' | 'jackets' | 'pants' | 'shoes' | 'head' | 'face' | 'extras' | 'skins';
export const GEAR_CATS: [GearCat, string][] = [['weapons', 'Weapons'], ['hoodies', 'Hoodies'], ['jackets', 'Jackets'], ['pants', 'Pants'], ['shoes', 'Shoes'], ['head', 'Head'], ['face', 'Face'], ['extras', 'Extras'], ['skins', 'Skins']];
const CAT_OF: Record<string, GearCat> = { hoodie: 'hoodies', tiedye: 'hoodies', crewhood: 'hoodies', cghood: 'hoodies', /* waders go over the shoes */ waders: 'shoes' };
export const gearCat = (id: string): GearCat => CAT_OF[id] || ({ weapon: 'weapons', outfit: 'jackets', pants: 'pants', shoes: 'shoes', head: 'head', back: 'extras', acc: 'extras', eyes: 'face', face: 'face', skin: 'skins' } as Record<Slot, GearCat>)[GEAR[id]?.slot] || 'extras';
export const UPGRADES = [60, 150, 350, 700, 1300];
/** glasses, masks, hats and the backpack used to share the accessory slot, and the racing helmet was worn instead of a jacket. Whatever an old save (or an old campaign)
 *  has in the wrong place moves to where it's worn now, and what the accessory slot was upgraded with goes along. If that place is taken it goes into the bag: nothing is lost. Always in the same order, so every PC online comes to the same answer */
export function tidyGear(f: Fighter, bag: Record<string, number>) {
  const G = f.gear as Record<string, string> | undefined; if (!G) return; const lv = f.gearLv as Record<string, number> | undefined;
  for (const s of Object.keys(G).sort().reverse()) { const id: string = G[s], to: Slot | undefined = GEAR[id]?.slot; if (!to || to === s) continue; delete G[s]; if (G[to]) { bag[id] = (bag[id] || 0) + 1; continue; } G[to] = id; if (s === 'acc' && lv?.acc && !lv[to]) { lv[to] = lv.acc; delete lv.acc; } }
}
export interface Fighter { arch: string; name: string; level: number; xp: number; hp: number; moves: { id: string; pp: number }[]; gear?: Partial<Record<Slot, string>>; gearLv?: Partial<Record<Slot, number>>; look?: string; skills?: Partial<Record<SkillId, number>>; xv?: number }

// ---- Weapons (real-time brawling). dmg per hit, reach in px, dur = swing time (s), kb = knockback ----
export interface WeaponDef { name: string; dmg: number; reach: number; dur: number; kb: number; kind: 'fist' | 'knuckles' | 'knife' | 'club' | 'chain' | 'bottle' | 'throw' | 'gun' | 'chair'; proj?: 'card' | 'spray' | 'keyboard' | 'bullet'; mesh?: string; stun?: number; /** two extra tricks (arts.ts) */ arts?: string[] }
export const WEAPONS: Record<string, WeaponDef> = {
  fists: { name: 'Fists', dmg: 7, reach: 15, dur: 0.24, kb: 1, kind: 'fist' },
  knuckles: { name: 'Iron Fists', dmg: 10, reach: 15, dur: 0.24, kb: 1.25, kind: 'knuckles' },
  knife: { name: 'Knife', dmg: 9, reach: 17, dur: 0.19, kb: 0.6, kind: 'knife' },
  club: { name: 'Club', dmg: 16, reach: 21, dur: 0.42, kb: 2.2, kind: 'club' },
  chain: { name: 'Bike Chain', dmg: 12, reach: 24, dur: 0.34, kb: 1.4, kind: 'chain' },
  bottle: { name: 'Bottle', dmg: 11, reach: 17, dur: 0.32, kb: 1.2, kind: 'bottle' },
  cards: { name: 'Cards', dmg: 7, reach: 0, dur: 0.3, kb: 0.4, kind: 'throw', proj: 'card' },
  spray: { name: 'Spray Can', dmg: 6, reach: 0, dur: 0.3, kb: 0.3, kind: 'throw', proj: 'spray' },
  keyboard: { name: 'Keyboard', dmg: 9, reach: 0, dur: 0.35, kb: 0.8, kind: 'throw', proj: 'keyboard' },
  bat: { name: 'Baseball Bat', dmg: 16, reach: 22, dur: 0.37, kb: 2, kind: 'club', mesh: 'bat' },
  pan: { name: 'Frying Pan', dmg: 14, reach: 17, dur: 0.31, kb: 1.8, kind: 'club', mesh: 'pan' },
  golf: { name: 'Nine Iron', dmg: 15, reach: 26, dur: 0.4, kb: 1.8, kind: 'club', mesh: 'golf' },
  hammer: { name: 'Sledgehammer', dmg: 27, reach: 21, dur: 0.6, kb: 3, kind: 'club', mesh: 'hammer' },
  machete: { name: 'Machete', dmg: 13, reach: 21, dur: 0.26, kb: 0.8, kind: 'knife', mesh: 'machete' },
  nunchaku: { name: 'Nunchaku', dmg: 10, reach: 21, dur: 0.21, kb: 1, kind: 'chain', mesh: 'nunchaku' },
  taser: { name: 'Shock Gloves', dmg: 9, reach: 16, dur: 0.24, kb: 0.5, kind: 'knuckles', mesh: 'taser', stun: 0.25 },
  blunt: { name: 'Giant Blunt', dmg: 18, reach: 24, dur: 0.4, kb: 2.1, kind: 'club', mesh: 'blunt', arts: ['leaf', 'smoke'] },
  starcaller: { name: 'Starcaller', dmg: 19, reach: 27, dur: 0.46, kb: 2.1, kind: 'chain', mesh: 'starcaller', arts: ['comet', 'meteor'] },
  sceptre: { name: 'Hoffman\'s Sceptre', dmg: 17, reach: 23, dur: 0.36, kb: 1.8, kind: 'club', mesh: 'sceptre', arts: ['blot', 'bloom'] },
  gun: { name: 'Pistol', dmg: 15, reach: 0, dur: 0.2, kb: 1.5, kind: 'gun', proj: 'bullet' },
};

// ---- Gear: one thing in each slot (SLOTS), and no slot knows about another ----
export interface Gear { name: string; slot: Slot; atk?: number; def?: number; spd?: number; weapon?: string; effect?: string; price: number; lvl?: number; desc: string }
export const GEAR: Record<string, Gear> = {
  // ---- things worth saving for (lvl = you have to be this level to buy it)
  pan: { name: 'Frying Pan', slot: 'weapon', weapon: 'pan', atk: 3, def: 3, price: 90, desc: 'Cast iron, seasoned since 1961. It has never lost an argument.' },
  bat: { name: 'Baseball Bat', slot: 'weapon', weapon: 'bat', atk: 6, price: 180, lvl: 8, desc: 'Ash wood, one careful owner. He wasn\'t careful with it.' },
  nunchaku: { name: 'Nunchaku', slot: 'weapon', weapon: 'nunchaku', atk: 5, spd: 3, price: 320, lvl: 14, desc: 'Very fast. The first person you hit is usually yourself, but that\'s behind you now.' },
  golf: { name: 'Nine Iron', slot: 'weapon', weapon: 'golf', atk: 7, effect: 'crit', price: 480, lvl: 20, desc: 'The longest reach in town. Shout FORE. It\'s only polite.' },
  machete: { name: 'Machete', slot: 'weapon', weapon: 'machete', atk: 8, price: 750, lvl: 28, desc: 'For the garden. You don\'t have a garden. Nobody asks.' },
  taser: { name: 'Shock Gloves', slot: 'weapon', weapon: 'taser', atk: 6, spd: 2, price: 1200, lvl: 36, desc: 'One hit in four leaves them standing there, humming.' },
  hammer: { name: 'Sledgehammer', slot: 'weapon', weapon: 'hammer', atk: 10, spd: -5, price: 1600, lvl: 45, desc: 'It takes a while to arrive. Nobody is there when it leaves.' },
  // ---- not for sale: somebody has to trust you with these
  bigblunt: { name: 'Giant Blunt', slot: 'weapon', weapon: 'blunt', atk: 9, price: 0, desc: 'Eleven years to grow, one night to roll. It hits like a fence post. {art1}: leaves. {art2}: smoke.' },
  starcaller: { name: 'Starcaller', slot: 'weapon', weapon: 'starcaller', atk: 11, price: 0, desc: 'A fist of star iron on a chain. It fell on a satellite and won. {art1}: the comet, from one to the next. {art2}: falling stars.' },
  sceptre: { name: 'Hoffman\'s Sceptre', slot: 'weapon', weapon: 'sceptre', atk: 8, spd: 3, price: 0, desc: 'It\'s never the same thing twice, and it never asks first. {art1}: blotters. {art2}: kaleidoscope.' },
  kevlar: { name: 'Quiet Vest', slot: 'outfit', def: 14, spd: -1, effect: 'tough', price: 950, lvl: 30, desc: 'It says NOT A COP on the back. That helps nobody.' },
  velvet: { name: 'Velvet Tracksuit', slot: 'outfit', def: 9, atk: 6, spd: 5, effect: 'runner', price: 1500, lvl: 42, desc: 'Purple. Soft. You could rob a bank in it and they\'d ask where you bought it.' },
  steel: { name: 'Steel Stompers', slot: 'shoes', def: 9, atk: 5, spd: -1, effect: 'tough', price: 1100, lvl: 38, desc: 'Boots for people who build bridges, and people who don\'t need them.' },
  moons: { name: 'Moon Runners', slot: 'shoes', spd: 11, atk: 2, effect: 'jump', price: 1400, lvl: 48, desc: 'Silver, springy, and slightly illegal in the long jump.' },
  glowsticks: { name: 'Glow Sticks', slot: 'acc', spd: 5, def: 2, effect: 'dodge', price: 0, desc: 'One round the neck, two on each arm. They were supposed to last one night. That was a while ago.' },
  signet: { name: 'Signet Ring', slot: 'acc', atk: 7, def: 3, effect: 'crit', price: 1300, lvl: 40, desc: 'It leaves a little crown wherever it lands.' },
  wallet: { name: 'Fat Wallet', slot: 'acc', def: 5, spd: 3, effect: 'money', price: 900, lvl: 25, desc: 'It\'s full of receipts. People see the size and pay up.' },
  nightvis: { name: 'Night Goggles', slot: 'eyes', atk: 4, spd: 4, effect: 'dodge', price: 1000, lvl: 32, desc: 'Everything is green. Everything has always been green.' },
  // ---- skins: a whole look, worn over everything else. No numbers, all style
  // ---- found, never sold: they do nothing, and they look like everything
  nightcloak: { name: 'Nightwatch Cloak', slot: 'cloak', price: 0, desc: 'Navy wool, a sunrise in silver thread. It was waiting on the mountain. It fits.' },
  sk_ember: { name: 'Emberguard', slot: 'skin', price: 0, desc: 'Black plate with the fire still in it, a hood and a cloak. Nobody knows who took it off up there.' },
  sk_mirror: { name: 'Mirror-Ball Suit', slot: 'skin', price: 0, desc: 'Eleven hundred small mirrors and one large opinion. At night it throws lights on the street around you. Won at a party that isn\'t there.' },
  sk_beach: { name: 'Beach Day', slot: 'skin', price: 150, desc: 'A shirt so loud the neighbors have called about it.' },
  sk_jail: { name: 'Orange Jumpsuit', slot: 'skin', price: 220, desc: 'Port Mercy County, extra large. Technically still theirs.' },
  sk_chef: { name: 'Pitmaster', slot: 'skin', price: 260, desc: 'White hat, clean apron. It won\'t stay clean.' },
  sk_captain: { name: 'Harbor Captain', slot: 'skin', price: 420, desc: 'You don\'t have a boat. You have the jacket.' },
  sk_night: { name: 'Night Shift', slot: 'skin', price: 600, lvl: 10, desc: 'All black, with stripes that glow. You\'re hard to see and impossible to miss.' },
  sk_racer: { name: 'Redline Racer', slot: 'skin', price: 850, lvl: 15, desc: 'Red leathers and a helmet. You walk to work in it.' },
  sk_shadow: { name: 'Rooftop Shadow', slot: 'skin', price: 1100, lvl: 20, desc: 'Black from head to toe, one red belt. You were never here.' },
  sk_white: { name: 'White Suit', slot: 'skin', price: 1600, lvl: 28, desc: 'For somebody who plans never to eat ribs again.' },
  sk_space: { name: 'Moon Suit', slot: 'skin', price: 2400, lvl: 38, desc: 'Been there. Bought the suit. The air is optional.' },
  sk_gold: { name: 'Solid Gold', slot: 'skin', price: 4000, lvl: 55, desc: 'Gold jacket, gold trousers, gold shoes. Subtle was sold out.' },
  sk_king: { name: 'King of Daybreak', slot: 'skin', price: 10000, lvl: 80, desc: 'A red robe and a crown. The square is yours. So is the rent.' },
  // ---- outfits
  puffer: { name: 'Mountain Puffer', slot: 'outfit', def: 9, spd: -2, effect: 'tough', price: 140, desc: 'You look like a stack of tires. You also feel like one, in the good way.' },
  bomber: { name: 'Port Mercy Bomber', slot: 'outfit', def: 6, atk: 3, effect: 'meter', price: 130, desc: 'Satin, with the harbor stitched on the back by somebody\'s aunt.' },
  jersey: { name: 'Possums Jersey', slot: 'outfit', def: 3, spd: 4, effect: 'crit', price: 70, desc: 'Number 43. He retired. Nobody noticed.' },
  hivis: { name: 'Hi-Vis Vest', slot: 'outfit', def: 4, effect: 'seen', price: 35, desc: 'Drivers see you a block away. Nobody asks a man in a vest what he\'s doing here.' },
  raincoat: { name: 'Yellow Raincoat', slot: 'outfit', def: 5, effect: 'regen', price: 85, desc: 'Fisherman\'s yellow. Everything runs off it, including bad news.' },
  suit: { name: 'Court Suit', slot: 'outfit', def: 4, atk: 1, effect: 'charm', price: 260, desc: 'Worn once, found not guilty. Shopkeepers call you "sir" and mean it.' },
  robe: { name: 'Monday Robe', slot: 'outfit', def: 2, spd: 1, effect: 'regen', price: 40, desc: 'Terry cloth. You\'re not lazy, you\'re recovering.' },
  mail: { name: 'Dwarf Mail', slot: 'outfit', def: 13, spd: -3, effect: 'thorns', price: 0, desc: 'Four thousand rings of star iron. Hilda counted. Twice.' },
  varsity: { name: 'Home Run Jacket', slot: 'outfit', def: 7, atk: 3, spd: 3, effect: 'crit', price: 0, desc: 'Wool, leather sleeves, a big P. For five out of five.' },
  // ---- pants and shorts: over whatever trousers the outfit brings
  jeans: { name: 'Baggy Jeans', slot: 'pants', def: 3, spd: 1, price: 45, desc: 'Two sizes too big, cuffs turned up twice. The nineties called. They want to know if you\'re eating.' },
  ripped: { name: 'Ripped Jeans', slot: 'pants', atk: 3, def: 1, price: 60, desc: 'Black, with holes in both knees. The holes were extra.' },
  cargos: { name: 'Cargo Pants', slot: 'pants', def: 4, effect: 'loot', price: 90, desc: 'Eleven pockets. You\'ve lost your keys in nine of them.' },
  joggers: { name: 'Side-Stripe Joggers', slot: 'pants', spd: 5, price: 65, desc: 'Tight at the ankle, loose everywhere else. For running, or for looking like you could.' },
  plaids: { name: 'Golf Plaids', slot: 'pants', spd: 1, def: 2, effect: 'charm', price: 120, lvl: 6, desc: 'Red, yellow and unafraid. You don\'t play golf. You don\'t have to.' },
  chaps: { name: 'Biker Leathers', slot: 'pants', def: 7, atk: 2, spd: -1, price: 280, lvl: 14, desc: 'Black leather, pads on the knees. They creak when you sneak, so don\'t.' },
  hoops: { name: 'Court Shorts', slot: 'pants', spd: 5, price: 40, desc: 'Down to the knee and wide as a tent. You still can\'t dunk.' },
  cutoffs: { name: 'Denim Cut-Offs', slot: 'pants', spd: 3, atk: 1, price: 30, desc: 'They were jeans once. There was an incident with a fence.' },
  boardies: { name: 'Board Shorts', slot: 'pants', spd: 4, def: 1, price: 50, desc: 'Big flowers. Dry in ten minutes. Never been near a board.' },
  utility: { name: 'Cargo Shorts', slot: 'pants', def: 2, spd: 2, effect: 'loot', price: 70, desc: 'All the pockets, none of the ankles. Every dad in Port Mercy has these.' },
  // ---- shoes
  volts: { name: 'Volt Runners', slot: 'shoes', spd: 9, effect: 'runner', price: 160, desc: 'They glow. You\'ll be fast, and everybody will know where you went.' },
  slippers: { name: 'Bunny Slippers', slot: 'shoes', spd: 1, effect: 'quiet', price: 20, desc: 'Silent, soft, pink. Nobody has ever been afraid of them. That\'s their power.' },
  cowboy: { name: 'Cowboy Boots', slot: 'shoes', atk: 5, def: 2, effect: 'crit', price: 110, desc: 'Snake leather. The snake is still upset, and it helps you kick.' },
  // ---- accessories
  cap43: { name: 'Possums Cap', slot: 'head', spd: 3, effect: 'loot', price: 30, desc: 'Worn backwards since 1994. You find things when your eyes are in the shade.' },
  bucket: { name: 'Bucket Hat', slot: 'head', def: 3, effect: 'quiet', price: 35, desc: 'You could be anybody. You could be a lamp.' },
  phones: { name: 'Big Headphones', slot: 'head', spd: 2, effect: 'meter', price: 90, desc: 'The beat tells you when to swing.' },
  backpack: { name: 'Courier Backpack', slot: 'back', def: 4, effect: 'loot', price: 75, desc: 'Every stash gives you one more. There\'s simply room.' },
  bandana: { name: 'Red Bandana', slot: 'face', atk: 3, effect: 'mask', price: 45, desc: 'Covers your face. Not your intentions.' },
  crown: { name: 'Paper Crown', slot: 'head', atk: 3, def: 3, spd: 3, effect: 'charm', price: 0, desc: 'From a burger place that closed. You kept the title.' },
  watch: { name: 'Gold Watch', slot: 'acc', atk: 3, spd: 3, effect: 'dodge', price: 220, desc: 'It\'s always ten to nine. You\'re always just in time.' },
  waders: { name: 'City Waders', slot: 'shoes', spd: 3, def: 6, effect: 'wade', price: 0, desc: 'Property of the Water Department. You walk through sludge like it owes you money.' },
  duckchain: { name: 'The Order of the Duck', slot: 'acc', atk: 4, def: 4, effect: 'money', price: 0, desc: 'A golden rubber duck on a chain, awarded by the Mayor.' },
  knuckles: { name: 'Iron Fists', slot: 'weapon', weapon: 'knuckles', atk: 3, price: 45, desc: 'Brass knuckles. Harder punches.' },
  knife: { name: 'Knife', slot: 'weapon', weapon: 'knife', atk: 2, spd: 2, price: 60, desc: 'Fast, light cuts. No one-hit kills.' },
  club: { name: 'Club', slot: 'weapon', weapon: 'club', atk: 5, spd: -3, price: 50, desc: 'Slow swings, huge knockback.' },
  chain: { name: 'Bike Chain', slot: 'weapon', weapon: 'chain', atk: 4, price: 70, desc: 'Long reach. Saints favorite.' },
  hoodie: { name: 'Old Hoodie', slot: 'outfit', def: 2, effect: 'quiet', price: 15, desc: 'Smells like Mars. In it, you\'re nobody.' },
  tracksuit: { name: 'Tracksuit', slot: 'outfit', def: 4, spd: 5, effect: 'runner', price: 55, desc: 'Two stripes. The third was extra. Built for running from things.' },
  leather: { name: 'Biker Jacket', slot: 'outfit', def: 8, effect: 'thorns', price: 95, desc: 'Real leather, real studs. Whoever punches it regrets it with his own knuckles.' },
  sneakers: { name: 'High-Tops', slot: 'shoes', spd: 5, effect: 'jump', price: 45, desc: 'Fresh kicks with air in the soles. Not a lot of air. Enough.' },
  boots: { name: 'Work Boots', slot: 'shoes', def: 4, atk: 2, effect: 'tough', price: 50, desc: 'Steel toes. The street hurts itself on you.' },
  rave: { name: 'Rave Glasses', slot: 'eyes', spd: 2, effect: 'dodge', price: 65, desc: 'Everything looks slow and blue. Including fists.' },
  aviators: { name: 'Aviators', slot: 'eyes', spd: 2, effect: 'quiet', price: 40, desc: 'Gold frames, mirror lenses. Nobody knows where you\'re looking. Neither do you.' },
  surgical: { name: 'Paper Mask', slot: 'face', def: 2, effect: 'mask', price: 15, desc: 'Blue, crumpled, from a box at the pharmacy. Crimes draw half the heat. Germs too.' },
  goldchain: { name: 'Gold Chain', slot: 'acc', atk: 2, effect: 'money', price: 120, desc: 'Money attracts money. And magnets, if it\'s not real gold.' },
  dolphin: { name: 'Dolphin Zero', slot: 'acc', spd: 2, effect: 'meter', price: 0, desc: 'A gadget on a string. It hacks doors, and somehow also your adrenaline.' },
  crowbar: { name: 'Crowbar', slot: 'weapon', weapon: 'club', atk: 7, spd: -2, price: 0, desc: 'Opens car doors and arguments.' },
  tiedye: { name: 'Tie-Dye Hoodie', slot: 'outfit', def: 4, spd: 2, effect: 'regen', price: 0, desc: 'Every color at once. Found on a roof, smells like patchouli. Time heals. So does this.' },
  crewhood: { name: 'Redline Crew Hoodie', slot: 'outfit', def: 6, atk: 3, effect: 'crit', price: 0, desc: 'Blood-red, hood up. Redline crew colors: people step aside.' },
  balaclava: { name: 'Balaclava', slot: 'face', atk: 2, effect: 'mask', price: 0, desc: 'Nobody can tell who you are. Crimes you commit draw half the heat.' },
  cghood: { name: 'Big House 43 Hoodie', slot: 'outfit', def: 8, atk: 4, effect: 'meter', price: 0, desc: 'Maroon, hood up, BH43 on the back. DrLove signed the sleeve.' },
  pharaoh: { name: 'Pharaoh\'s Chain', slot: 'acc', atk: 4, def: 4, effect: 'crit', price: 0, desc: 'A gold cartouche on a chain, a copy Nile had made for you.' },
  gasmask: { name: 'Gas Mask', slot: 'face', def: 4, effect: 'mask', price: 0, desc: 'Black rubber, two round lenses, one filter. Crimes draw half the heat.' },
  helmet: { name: 'Racing Helmet', slot: 'head', def: 7, spd: 2, effect: 'tough', price: 0, desc: 'Larry\'s lucky helmet. Smells of victory and garlic.' },
  gloves: { name: 'Driving Gloves', slot: 'acc', atk: 3, spd: 3, effect: 'crit', price: 0, desc: 'Leather, fingerless, very 1987.' },
  belt: { name: 'Fight Night Belt', slot: 'acc', atk: 5, def: 3, effect: 'vamp', price: 0, desc: 'Champion of a parking lot behind a gym. Every hit you land feels like applause.' },
  frankshades: { name: 'Frank\'s Shades', slot: 'eyes', atk: 2, spd: 4, effect: 'dodge', price: 0, desc: 'Pink frames. Frank wore them indoors for eleven years. Paris approves.' },
  sailorhat: { name: 'Sailor\'s Cap', slot: 'head', def: 3, spd: 2, effect: 'meter', price: 0, desc: 'Mr BadLuck\'s spare. Smells of salt, bourbon and Benjamin Franklin.' },
  apronArmor: { name: 'Pitmaster\'s Apron', slot: 'outfit', def: 5, atk: 2, effect: 'chef', price: 0, desc: 'Grease-proof. Almost knife-proof. Food tastes better in it.' },
};
/** what a piece of gear can do, in words */
export const EFFECTS: Record<string, [string, string]> = {
  money: ['CASH MAGNET', 'half again as much money from fights'], meter: ['PUMPED', 'your special charges twice as fast'], dodge: ['SLIPPERY', 'your dodge protects you longer'], mask: ['NO FACE', 'crimes draw half the heat'],
  quiet: ['LOW PROFILE', 'crimes draw a quarter less heat'], runner: ['RUNNER', 'you run 14% faster'], thorns: ['STUDS', 'whoever hits you takes a fifth of it back'], jump: ['SPRINGS', 'you jump further and falls hurt half as much'],
  tough: ['TOUGH', 'you take 15% less damage'], crit: ['SHARP', 'three times as many critical hits'], regen: ['RECOVERY', 'your HP slowly comes back, fights included'], vamp: ['SHOWMAN', 'every hit you land gives you a little HP'],
  chef: ['GOOD APPETITE', 'food heals half again as much'], seen: ['HI-VIS', 'cars always see you and stop in time'], charm: ['SMOOTH', 'everything in the shops is 10% cheaper'], loot: ['DEEP POCKETS', 'every stash gives you one more'], wade: ['DRY FEET', 'sludge doesn\'t slow you down'],
};
/** wear a matching set and it does something extra */
export const SETS: { id: string; name: string; parts: string[]; need: number; atk?: number; def?: number; spd?: number; effect?: string }[] = [
  { id: 'street', name: 'TRACK STAR', parts: ['tracksuit', 'volts', 'sneakers', 'goldchain', 'phones'], need: 3, spd: 6, effect: 'dodge' },
  { id: 'biker', name: 'ROAD CAPTAIN', parts: ['leather', 'boots', 'cowboy', 'bandana', 'chain'], need: 3, atk: 5, def: 3, effect: 'tough' },
  { id: 'fan', name: 'NUMBER ONE FAN', parts: ['jersey', 'varsity', 'cap43', 'sneakers', 'club'], need: 3, atk: 4, spd: 3, effect: 'crit' },
  { id: 'sewer', name: 'SEWER ROYALTY', parts: ['raincoat', 'hivis', 'waders', 'duckchain'], need: 3, def: 7, effect: 'regen' },
  { id: 'court', name: 'NOT GUILTY', parts: ['suit', 'cowboy', 'watch', 'frankshades', 'crown'], need: 3, atk: 4, def: 4, effect: 'money' },
  { id: 'home', name: 'DAY OFF', parts: ['robe', 'slippers', 'crown', 'phones'], need: 3, def: 5, spd: 5, effect: 'chef' },
  { id: 'ghost', name: 'NOBODY AT ALL', parts: ['hoodie', 'crewhood', 'cghood', 'balaclava', 'bandana', 'slippers', 'knife'], need: 3, atk: 5, effect: 'crit' },
];
export const setCount = (f: Fighter, s: { parts: string[] }) => Object.values(f.gear || {}).filter(id => id && s.parts.includes(id)).length;
export const hasFx = (f: Fighter | undefined, e: string) => !!f && gearStats(f).effects.has(e);
export function gearStats(f: Fighter) {
  const g = { atk: 0, def: 0, spd: 0, raw: 0, weapon: ARCH[f.arch].weapon || 'fists', effects: new Set<string>() };
  for (const id of Object.values(f.gear || {})) {
    const it = id && GEAR[id]; if (!it) continue;
    g.atk += it.atk || 0; g.def += it.def || 0; g.spd += it.spd || 0;
    if (it.weapon) g.weapon = it.weapon;
    if (it.effect) g.effects.add(it.effect);
  }
  for (const q of SETS) if (setCount(f, q) >= q.need) { g.atk += q.atk || 0; g.def += q.def || 0; g.spd += q.spd || 0; if (q.effect) g.effects.add(q.effect); }
  const lv = f.gearLv || {};
  g.atk += 2 * (lv.weapon || 0); g.def += 2 * (lv.outfit || 0); g.spd += 2 * (lv.shoes || 0);
  for (const s of ['acc', 'head', 'back'] as const) { const n = lv[s] || 0; g.atk += n; g.def += n; g.spd += n; } g.def += lv.pants || 0; g.spd += lv.pants || 0;
  if (lv.eyes) { g.spd += lv.eyes; g.atk += lv.eyes; } if (lv.face) { g.def += lv.face; g.atk += lv.face; }
  g.raw = g.spd; const k = gearK(f.level); g.atk = Math.round(g.atk * k); g.def = Math.round(g.def * k); g.spd = Math.round(g.spd * k);
  return g;
}

export function statOf(f: Fighter, s: 'hp' | 'atk' | 'def' | 'spd') {
  const b = ARCH[f.arch].base[s];
  return s === 'hp' ? Math.round((Math.floor(2 * b * f.level / 100) + f.level + 10) * 4 * (1 + 0.05 * skill(f, 'tough'))) : Math.floor(2 * b * f.level / 100) + 5;
}
// ---- Levels (1 to 100). The numbers behind it are explained in levels.ts
export const MAX_LEVEL = 100;
/** XP from this level to the next: about two beaten rivals of your own level at the start, nine and a half near the top */
export const xpNeed = (lv: number) => Math.round(60 * lv / 7 * (1.5 + 0.08 * lv));
const XP_SUM: number[] = [0, 0]; for (let l = 1; l <= MAX_LEVEL; l++) XP_SUM[l + 1] = XP_SUM[l] + xpNeed(l);
/** all the XP it takes to be this level */
export const xpFor = (lv: number) => XP_SUM[Math.max(1, Math.min(MAX_LEVEL + 1, Math.floor(lv)))];
/** a punch grows with the level exactly as fast as health does: a fair fight takes about as many hits at level 90 as at level 9 */
export const hitK = (lv: number) => 0.7 + 0.11 * lv;
/** what clothes and weapons add grows along too (their numbers are for level 20) */
export const gearK = (lv: number) => (1.1 * lv + 5) / 27;
/** food: at least what it says, and more for somebody with more health */
/** what this one gets out of it (a pitmaster's apron makes food better) */
export const biteOf = (f: Fighter, id: string, max: number) => Math.round(healOf(id, max) * (gearStats(f).effects.has('chef') ? 1.5 : 1));
/** something to eat out of this bag for somebody who misses this much: the smallest that's enough, else the biggest */
export function snackFor(bag: Record<string, number>, miss: number, max: number): string | null { const L = Object.keys(bag).filter(k => (bag[k] || 0) > 0 && ITEMS[k]?.heal && ITEMS[k].brawl !== false && !ITEMS[k].party).sort((a, c) => ITEMS[a].heal! - ITEMS[c].heal!); return L.find(k => healOf(k, max) >= miss) || L[L.length - 1] || null; }
export const healOf = (id: string, max: number) => Math.round(Math.max(ITEMS[id]?.heal || 0, (ITEMS[id]?.heal || 0) * max / 260));
/** a point every five levels, spent in CREW > SKILLS */
export type SkillId = 'power' | 'tough' | 'feet' | 'show' | 'smart';
export const SKILLS: Record<SkillId, [string, string]> = { power: ['HEAVY HANDS', '+4% damage'], tough: ['THICK SKIN', '+5% health'], feet: ['QUICK FEET', '+3% speed, longer dodge'], show: ['SHOWTIME', 'special charges 15% faster'], smart: ['STREET SMART', '+6% money and XP'] };
export const SKILL_MAX = 5;
export const skill = (f: Fighter | undefined, k: SkillId) => f?.skills?.[k] || 0;
export const skillPoints = (f: Fighter) => Math.max(0, Math.floor(f.level / 5) - Object.values(f.skills || {}).reduce((a, b) => a + (b || 0), 0));
export function makeFighter(arch: string, level: number, name?: string): Fighter {
  const a = ARCH[arch];
  const moves = a.learn.filter(([l]) => l <= level).map(([, m]) => m).slice(-4).map(id => ({ id, pp: MOVES[id].pp }));
  level = Math.max(1, Math.min(MAX_LEVEL, Math.round(level)));
  const f: Fighter = { arch, name: name || a.name, level, xp: xpFor(level), hp: 0, moves, xv: 2 };
  f.hp = statOf(f, 'hp');
  return f;
}
(window as any).__data = { makeFighter, statOf, xpFor, xpNeed, GEAR, ITEMS, ARCH, gearStats, WEAPONS };
