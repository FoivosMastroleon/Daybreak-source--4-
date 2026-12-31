// Map definitions. The overworld is Xaravgi Square, laid out from the user's map:
//   west:  Πλούτωνος (vertical road)  — Net cafe (B) and the shop that keeps closing (C) on its west side
//   centre: the long square/park (playground in the middle, benches, kiosk)
//   east:  pedestrian lane, then the building row with the Albanian restaurant (A) at the north tip
//   then Πεντέλης, Ορφέως (vertical) and Π. Μελά (horizontal), Ευριπίδου across the top.
import type { Dir } from './core';
import type { Obj, Bld } from './gfx';
import { doorTile } from './gfx';
import type { Look } from './sprites';

export interface Warp { x: number; y: number; dir: Dir; to: string; tx: number; ty: number; face: Dir; cond?: string; locked?: string; seam?: boolean }
export interface TrainerDef { name: string; range: number; team: [string, number][]; flag: string; money: number; intro: string; lose: string; after: string; cond?: string; allies?: [string, number][] }
export interface NpcDef {
  id: string; x: number; y: number; dir: Dir; look: string | Look;
  script?: string; wander?: number; spin?: boolean; trainer?: TrainerDef; name?: string; hideIf?: string; showIf?: string; // flags; '|' = any of
}
export interface MapDef {
  id: string; name: string; w: number; h: number;
  ground: string[][]; objs: Obj[]; blds: Bld[]; warps: Warp[]; npcs: NpcDef[];
  roads: { x: number; y: number; w: number; h: number; dir: 'h' | 'v' }[];
  crossings: { x: number; y: number; w: number; h: number; dir: 'h' | 'v' }[];
  encounters?: { rate: number; day: [string, number, number][]; night: [string, number, number][] };
  indoor?: boolean; wall?: string; floor?: string; mat?: { x: number; y: number }; wallpaper?: string; haze?: boolean; ladders?: { x: number; y: number; h: number; bld: number }[]; hills?: { x: number; y: number; r: number; h: number; flat?: number }[]; mood?: string; wild?: boolean; water?: boolean; sewer?: boolean; clean?: boolean; dream?: boolean; high?: number; views?: { x: number; y: number; r: number; d: number; up: number }[]; loot?: { id: string; x: number; y: number; item: string; h: number }[];
  carLanes?: { dir: Dir; at: number; color: string; start: number; speed: number }[];
  locked?: Record<string, string>; // "x,y" -> message for doors you can't enter
}

function grid(w: number, h: number, ch: string) { return Array.from({ length: h }, () => new Array(w).fill(ch)); }

export function buildXaravgi(): MapDef {
  const W = 52, H = 48;
  const gr = grid(W, H, 's');
  const fill = (x: number, y: number, w: number, h: number, c: string) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (gr[j] && i >= 0 && i < W) gr[j][i] = c; };
  const roads: MapDef['roads'] = [], crossings: MapDef['crossings'] = [];
  const road = (x: number, y: number, w: number, h: number, dir: 'h' | 'v') => { fill(x, y, w, h, 'r'); roads.push({ x, y, w, h, dir }); };
  const objs: Obj[] = [], blds: Bld[] = [], warps: Warp[] = [], npcs: NpcDef[] = [];
  const o = (t: string, x: number, y: number, extra: Partial<Obj> = {}) => objs.push({ t, x, y, ...extra });

  // ---------- Roads ----------
  road(0, 5, W, 2, 'h');    // Evripidou St
  road(0, 46, W, 2, 'h');   // southern street
  road(9, 0, 2, 48, 'v');   // Plutonos St
  road(33, 0, 2, 48, 'v');  // K. Palaiologou St -> Pentelis St
  road(43, 0, 2, 48, 'v');  // Orfeos St
  road(11, 37, W - 11, 2, 'h'); // P. Mela St: runs along the south end of the square
  road(0, 20, 9, 2, 'h');   // Aristofanous St (west)
  crossings.push({ x: 9, y: 14, w: 2, h: 1, dir: 'v' }, { x: 9, y: 30, w: 2, h: 1, dir: 'v' },
    { x: 33, y: 14, w: 2, h: 1, dir: 'v' }, { x: 33, y: 30, w: 2, h: 1, dir: 'v' },
    { x: 16, y: 5, w: 3, h: 2, dir: 'h' }, { x: 16, y: 37, w: 3, h: 2, dir: 'h' }, { x: 16, y: 46, w: 3, h: 2, dir: 'h' },
    { x: 37, y: 37, w: 2, h: 2, dir: 'h' });

  // ---------- The square (park strip between Πλούτωνος and Πλ. Μακρυγιάννη) ----------
  fill(12, 8, 11, 29, '.');
  fill(16, 8, 3, 29, 'p');                                   // central promenade
  for (const y of [14, 20, 30]) fill(12, y, 11, 1, 'p');      // cross paths
  const gapRows = new Set([14, 20, 30]);
  for (let y = 9; y <= 35; y++) if (!gapRows.has(y)) { o('hedge', 12, y); o('hedge', 22, y); }
  for (let x = 12; x <= 22; x++) if (x < 16 || x > 18) { o('hedge', x, 8); o('hedge', x, 36); }

  // C — north tip: where people gather (the Kormaz hang out here)
  fill(13, 9, 9, 5, 'p');
  o('bench', 13, 9); o('bench', 20, 9);
  o('bike', 13, 12, { c: '#1e1e1e' }); o('bike', 14, 12, { c: '#5a1a1a' }); o('bike', 20, 12, { c: '#1e1e1e' });
  o('laptop', 21, 10, { hide: 'hasLaptop' });
  o('lamp', 15, 13); o('lamp', 19, 13); o('bin', 21, 13);

  // B — the kiosk (περίπτερο) on the west edge
  o('kiosk', 13, 15); o('orange', 19, 15); fill(15, 15, 1, 2, ','); o('bench', 19, 18); o('bush', 13, 18); o('bin', 21, 18);

  // A — playground in the middle
  fill(13, 21, 9, 9, 'u');
  for (let x = 13; x <= 21; x++) if (x < 16 || x > 18) { const c = x === 13 ? 'w' : x === 21 ? 'e' : ''; o('fence', x, 21, { e: 'n' + c } as any); o('fence', x, 29, { e: 's' + c } as any); }   // right on the edge, against the hedge: the whole playground is for playing
  o('fence', 13, 22, { v: 1, h: 7, e: 'w' } as any); o('fence', 21, 22, { v: 1, h: 7, e: 'e' } as any);
  o('slide', 14, 22); o('swings', 18, 22); o('seesaw', 14, 26); o('rider', 15, 25);
  fill(18, 25, 3, 3, 'n'); o('sandbox', 18, 25); o('bench', 14, 28);

  // D — south end: benches where people gather, weedy corners (random fights)
  fill(13, 32, 3, 4, '"'); fill(20, 32, 2, 4, '"');
  o('bench', 13, 31); o('lamp', 15, 31); o('bench', 19, 31); o('bush', 21, 31); o('lamp', 19, 35);

  // ---------- Buildings ----------
  const bld = (b: Bld) => blds.push(b);
  // West of Πλούτωνος
  bld({ x: 0, y: 0, w: 8, h: 4, kind: 'school', sign: 'SCHOOL', door: 4, facade: 2, wall: '#f2c9a0' });
  bld({ id: 'netcafe', x: 0, y: 8, w: 8, h: 6, kind: 'shop', door: 4, sign: 'BYTE ME', signBg: '#141824', signFg: '#3ad0ff', awning: ['#1a1a1a', '#3ad0ff'], graffiti: true, wall: '#d8d4cc' });
  bld({ x: 0, y: 15, w: 8, h: 4, kind: 'house', door: 2 });
  bld({ id: 'shopC', x: 0, y: 23, w: 8, h: 6, kind: 'shop', door: 4, sign: '', signBg: '#3a2a4a', signFg: '#ffd23a', awning: ['#6a3a8a', '#f4eee0'], shutterable: true, wall: '#efe0c8' });
  bld({ id: 'market', x: 0, y: 30, w: 8, h: 7, kind: 'shop', door: 4, sign: 'SUPERMARKET', signBg: '#1f4fa8', awning: ['#1f4fa8', '#f4eee0'] });
  bld({ x: 0, y: 39, w: 8, h: 6, kind: 'apt', door: 5 });
  // North row (above Ευριπίδου)
  bld({ id: 'gyros', x: 12, y: 0, w: 6, h: 4, kind: 'shop', facade: 2, door: 2, sign: 'RIB SHACK', signBg: '#a8302a', awning: ['#a8302a', '#f4eee0'] });
  bld({ x: 18, y: 0, w: 5, h: 4, kind: 'apt', facade: 2, door: 2 });
  bld({ x: 36, y: 0, w: 6, h: 4, kind: 'apt', facade: 2, door: 3 });
  bld({ x: 46, y: 0, w: 6, h: 4, kind: 'apt', facade: 2, door: 2 });
  fill(25, 0, 7, 4, '.'); o('cypress', 25, 0); o('tree', 29, 0); o('bush', 27, 2); fill(26, 0, 2, 2, ','); o('bench', 26, 3);
  // East row, across Πλ. Μακρυγιάννη: Gioni's gyros restaurant at the north end
  bld({ id: 'restaurant', x: 25, y: 8, w: 7, h: 7, kind: 'shop', door: 3, sign: 'THE SMOKEHOUSE', signBg: '#1a1a1a', signFg: '#e8303a', awning: ['#c8202a', '#1a1a1a'], wall: '#efe2c6' });
  o('terrace', 25, 16); o('terrace', 30, 16);
  bld({ x: 25, y: 17, w: 7, h: 8, kind: 'apt', door: 3 });
  bld({ x: 25, y: 26, w: 7, h: 10, kind: 'apt', door: 3, facade: 3 });
  bld({ id: 'cafe', x: 12, y: 40, w: 11, h: 5, kind: 'shop', facade: 3, door: 5, sign: 'COFFEESHOP', signBg: '#3a2418', signFg: '#f2c230', awning: ['#2f6a3a', '#f4eee0'] });
  bld({ x: 25, y: 40, w: 7, h: 5, kind: 'house', door: 3 });
  // Between Πεντέλης and Ορφέως
  bld({ x: 36, y: 8, w: 6, h: 8, kind: 'apt', door: 2 });
  bld({ x: 36, y: 17, w: 6, h: 8, kind: 'apt', door: 3 });
  bld({ id: 'home', x: 36, y: 26, w: 6, h: 10, kind: 'apt', door: 2, wall: '#f2dfb0' });
  bld({ x: 36, y: 40, w: 6, h: 5, kind: 'house', door: 2 });
  // East of Ορφέως
  bld({ x: 46, y: 8, w: 6, h: 8, kind: 'apt', door: 3 });
  bld({ x: 46, y: 17, w: 6, h: 8, kind: 'house', door: 2 });
  bld({ x: 46, y: 26, w: 6, h: 10, kind: 'apt', door: 3 });
  bld({ x: 46, y: 40, w: 6, h: 5, kind: 'house', door: 3 });
  // Street props
  o('dumpster', 0, 14); o('bike', 2, 14, { c: '#e8303a', v: 1 }); o('scooter', 1, 29); o('busstop', 20, 4);
  o('car', 23, 9, { v: 1, c: '#8a1a1a' }); o('car', 47, 36, { v: 4, c: '#3a3a3a' });
  o('dumpster', 36, 36); o('dumpster', 40, 36, { c: '#2f6fbf' });
  o('bin', 32, 45); o('bin', 8, 45); o('lamp', 32, 8); o('lamp', 32, 25); o('lamp', 8, 24); o('lamp', 42, 16); o('lamp', 24, 39);
  o('scooter', 35, 44, { c: '#f2c230' });

  // ---------- Doors ----------
  const door = (id: string, to: string, tx: number, ty: number) => {
    const b = blds.find(b => b.id === id)!; const d = doorTile(b);
    warps.push({ x: d.x, y: d.y + 1, dir: 'up', to, tx, ty, face: 'up' });
  };
  door('netcafe', 'netcafe', 6, 9); door('shopC', 'shopC', 4, 7); door('market', 'market', 5, 9);
  door('gyros', 'gyros', 4, 7); door('restaurant', 'restaurant', 7, 9); door('cafe', 'cafe', 5, 7); door('home', 'home', 4, 7);
  // street exits: north up Ορφέως → Kormaz clubhouse; east along Π. Μελά → Petar's block
  for (let x = 42; x <= 45; x++) warps.push({ x, y: 0, dir: 'up', to: 'kormazSt', tx: x - 33, ty: 13, face: 'up' });
  for (let y = 36; y <= 39; y++) warps.push({ x: W - 1, y, dir: 'right', to: 'petarSt', tx: 0, ty: y - 30, face: 'right' });

  // ---------- People ----------
  npcs.push(
    // B — kiosk
    { hideIf: 'ch5Active', id: 'kioskman', x: 15, y: 17, dir: 'left', look: 'kiosk', script: 'kiosk', name: 'Honey Bob' },
    // C — Kormaz MC hangout
    { hideIf: 'sidedGioni|ch5Active', id: 'kormazPres', x: 19, y: 11, dir: 'left', look: 'biker2', script: 'kormazPres', name: 'Saints President' },
    { hideIf: 'sidedGioni|ch5Active', id: 'kormazGuy', x: 14, y: 10, dir: 'right', look: 'biker', script: 'kormazGuy', name: 'Rust Saint' },
    { hideIf: 'sidedGioni|ch5Active|prospectJoined', id: 'prospect', x: 20, y: 11, dir: 'down', look: 'prospect', script: 'prospect', name: 'Prospect' },
    // A — playground
    { hideIf: 'ch5Active', id: 'kid1', x: 16, y: 24, dir: 'down', look: 'kid1', script: 'kid', wander: 2 },
    { hideIf: 'ch5Active', id: 'kid2', x: 19, y: 26, dir: 'down', look: 'kid2', script: 'kid2', wander: 1 },
    { hideIf: 'ch5Active', id: 'mom', x: 20, y: 28, dir: 'left', look: 'mom', script: 'mom' },
    { hideIf: 'ch5Active', id: 'punk', x: 17, y: 26, dir: 'down', look: 'stelios', spin: true, name: 'Punk',
      trainer: { name: 'PUNK', range: 3, team: [['hooligan', 4], ['junkie', 5]], flag: 'beatPunk', money: 60,
        intro: 'Oi. Stoner. This playground has a fee now. Pay up or lie down.', lose: 'Fine, fine. Don\'t tell the Saints about this.', after: 'Johnny\'s out, man. Everybody\'s picking a side. What\'s yours?' } },
    // D — Bino the Greek and Nek the Freak
    { hideIf: 'ch4Deal|ch5Active', id: 'bino', x: 18, y: 33, dir: 'left', look: 'bino', script: 'bino', name: 'Beans' },
    { hideIf: 'ch4Deal|ch5Active', id: 'nek', x: 19, y: 33, dir: 'left', look: 'nek', script: 'nek', name: 'Zeke the Freak' },
    // COSMICON door — Morello on his CBR
    { id: 'morello', x: 3, y: 14, dir: 'right', look: 'morello', script: 'morello', name: 'Pinky' },
    // Gioni's men outside the restaurant
    { id: 'goon', x: 27, y: 15, dir: 'down', look: 'goon', script: 'goonOutside', name: 'Johnny\'s goon' },
    // street
    { hideIf: 'ch5Active', id: 'tagger', x: 24, y: 21, dir: 'left', look: 'akis', name: 'Tagger',
      trainer: { name: 'TAGGER', range: 3, team: [['graffiti', 4], ['stoner', 5]], flag: 'beatTagger', money: 45,
        intro: 'You\'re standing on my fresh piece, man. That\'s disrespect.', lose: 'Okay, okay. Respect. You can keep the wall.', after: 'The weeds by the south benches? Junkies at night. Watch your pockets.' } },
    { id: 'shopper', x: 3, y: 38, dir: 'down', look: 'woman', script: 'shopper', wander: 2 },
    { id: 'dog1', x: 30, y: 25, dir: 'left', look: 'straydog', script: 'dog', wander: 3 },
    { hideIf: 'ch5Active', id: 'oldman', x: 18, y: 18, dir: 'left', look: 'oldman', script: 'oldman', name: 'Old Man' },
    // ---- Gioni's crew patrols the square from chapter 2 (GTA-style street gang) ----
    { id: 'goonA', x: 24, y: 31, dir: 'left', look: 'goon', name: 'Johnny\'s goon', showIf: 'ch2Start', hideIf: 'ch7Done|ch5Active',
      trainer: { name: 'JOHNNY\'S GOONS', range: 3, team: [['goon', 7], ['goon', 8]], flag: 'beatGoonA', money: 70, intro: 'This square pays Johnny now. Starting with your face.', lose: 'Johnny\'s gonna hear about this...', after: 'Walk on, stoner.' } },
    { id: 'goonB', x: 11, y: 28, dir: 'down', look: 'goon', name: 'Johnny\'s goon', showIf: 'ch3Done', hideIf: 'ch7Done|ch5Active',
      trainer: { name: 'JOHNNY\'S GOONS', range: 3, team: [['goon', 9], ['gunman', 9]], flag: 'beatGoonB', money: 90, intro: 'Heard you were hiding behind a sofa. Hide from this.', lose: 'Okay okay! Truce! Truce!', after: 'I never saw you.' } },
    // ---- the Kormaz turn hostile if you planted the gun ----
    { id: 'kormazAngry', x: 18, y: 10, dir: 'down', look: 'biker2', name: 'Rust Saint', showIf: 'sidedGioni', hideIf: 'ch5Active',
      trainer: { name: 'RUST SAINTS', range: 4, team: [['kormaz', 9], ['kormaz', 9], ['kormaz', 10]], flag: 'beatKormazAngry', money: 100, intro: 'You planted that gun. Our VP is in a cell because of you. RIDE OR DIE, rat.', lose: '...This isn\'t over. Nothing on this square is ever over.', after: 'Rat.' } },
    // ---- chapter 5: the Panaz attack the square ----
    { id: 'panaz1', x: 17, y: 11, dir: 'down', look: 'panaz', name: 'Redline', showIf: 'ch5Active',
      trainer: { name: 'REDLINE', range: 4, team: [['panaz', 10], ['panaz', 10]], flag: 'beatPanaz1', money: 60, intro: 'Daybreak belongs to Redline now! Inkwell said so!', lose: 'Fall back! FALL BACK!', after: '...', allies: [['kormaz', 10]] } },
    { id: 'panaz2', x: 17, y: 17, dir: 'up', look: 'panaz', name: 'Redline', showIf: 'ch5Active',
      trainer: { name: 'REDLINE', range: 4, team: [['panaz', 10], ['panaz', 11], ['panaz', 10]], flag: 'beatPanaz2', money: 60, intro: 'Nice kiosk. We\'re taking the kiosk too.', lose: 'The kiosk guy hits harder than you!', after: '...', allies: [['goon', 10]] } },
    { id: 'panaz3', x: 17, y: 33, dir: 'up', look: 'panaz', name: 'Redline', showIf: 'ch5Active',
      trainer: { name: 'REDLINE', range: 4, team: [['panaz', 11], ['panaz', 11]], flag: 'beatPanaz3', money: 60, intro: 'Nobody gets out of the south side, stoner!', lose: 'Tell Inkwell... I tried...', after: '...', allies: [['goon', 10], ['kormaz', 10]] } },
    { id: 'karaflodemon', x: 17, y: 24, dir: 'down', look: 'karaflodemon', script: 'karaflodemon', name: 'Inkwell', showIf: 'ch5Active' },
    { id: 'nioE', x: 16, y: 24, dir: 'down', look: 'nio', script: 'karaflodemon', name: 'Nitro', showIf: 'ch5Active' },
    { id: 'alejandroE', x: 18, y: 24, dir: 'down', look: 'alejandro', script: 'karaflodemon', name: 'Alejandro', showIf: 'ch5Active' },
    // ---- chapter 7: the assault on the gyros restaurant ----
    { id: 'assault1', x: 29, y: 15, dir: 'left', look: 'goon', name: 'Johnny\'s guard', showIf: 'ch7Start', hideIf: 'ch7Inside',
      trainer: { name: 'JOHNNY\'S GUARD', range: 4, team: [['goon', 12], ['gunman', 12], ['gunman', 12]], flag: 'beatAssault1', money: 80, intro: 'The boss said you\'d come. The boss said bring a mop.', lose: 'Go in, then. Nobody comes out of the back room.', after: '...' } },
    { id: 'tamaloo', x: 39, y: 36, dir: 'down', look: 'tamaloo', script: 'tamaloo', name: 'Tank', hideIf: 'tamalooJoined' },
    { id: 'bodyCops', x: 15, y: 19, dir: 'left', look: 'cop', script: 'bodyCops', name: 'Police', showIf: 'ch2Done|ch2Tape', hideIf: 'ch3Done' },
    { id: 'guy1', x: 47, y: 39, dir: 'down', look: 'guy', script: 'neighbor', wander: 2 },
  );

  return {
    id: 'xaravgi', name: 'DAYBREAK SQUARE', w: W, h: H, ground: gr, objs, blds, warps, npcs, roads, crossings,
    encounters: { rate: 0.12, day: [['pickpocket', 2, 4], ['junkie', 2, 4], ['stoner', 3, 4], ['graffiti', 3, 4]], night: [['drunk', 3, 5], ['hooligan', 3, 5], ['junkie', 3, 5], ['gambler', 4, 5]] },
    carLanes: [
      { dir: 'down', at: 9, color: '#c83030', start: 2, speed: 60 }, { dir: 'up', at: 10, color: '#e8e8e8', start: 30, speed: 55 },
      { dir: 'down', at: 33, color: '#2a5aa8', start: 20, speed: 50 }, { dir: 'up', at: 34, color: '#f2c230', start: 40, speed: 65 },
      { dir: 'left', at: 5, color: '#3a3a3a', start: 40, speed: 70 }, { dir: 'right', at: 6, color: '#40a060', start: 4, speed: 60 },
      { dir: 'right', at: 47, color: '#8a1a1a', start: 20, speed: 55 }, { dir: 'down', at: 43, color: '#e8e8e8', start: 10, speed: 50 },
      { dir: 'up', at: 44, color: 'police', start: 30, speed: 45 },
    ],
    locked: {},
  };
}

// ---------- Interiors ----------
export function room(id: string, name: string, w: number, h: number, floor: string, wall: string, matX: number, outside: { x: number; y: number }, outMap = 'xaravgi'): MapDef {
  const gr = grid(w, h, floor);
  for (let x = 0; x < w; x++) { gr[0][x] = 'W'; gr[1][x] = 'W'; }
  return {
    id, name, w, h, ground: gr, objs: [], blds: [], npcs: [], roads: [], crossings: [], indoor: true, wall, floor,
    mat: { x: matX, y: h - 1 },
    warps: [{ x: matX, y: h - 1, dir: 'down', to: outMap, tx: outside.x, ty: outside.y + 1, face: 'down' }],
  };
}

export function buildInteriors(xa: MapDef): Record<string, MapDef> {
  const out = (id: string) => doorTile(xa.blds.find(b => b.id === id)!);
  const maps: Record<string, MapDef> = {};
  const add = (m: MapDef) => (maps[m.id] = m);

  // B — Net cafe
  const nc = add(room('netcafe', 'BYTE ME', 13, 10, 'k', '#2a2e44', 6, out('netcafe')));
  for (const x of [1, 2, 3, 4, 8, 9, 10, 11]) nc.objs.push({ t: 'pc', x, y: 2 });
  for (const x of [2, 3, 4, 8, 9, 10]) nc.objs.push({ t: 'pc', x, y: 5 });
  nc.objs.push({ t: 'backdoor', x: 12, y: 1 }, { t: 'counter', x: 0, y: 7, w: 3, c: 'register' }, { t: 'drinks', x: 12, y: 7 }, { t: 'poster', x: 6, y: 0, c: '#3ad0ff' }, { t: 'poster', x: 1, y: 0, c: '#e0409a' }, { t: 'poster', x: 11, y: 0, c: '#7aff3a' });
  nc.npcs.push(
    { id: 'nccashier', x: 1, y: 6, dir: 'down', look: 'cashier', script: 'ncCashier', name: 'Cashier' },
    { id: 'babis', x: 4, y: 7, dir: 'right', look: 'dealer', name: 'Dealer',
      trainer: { name: 'DEALER', range: 2, team: [['dealer', 5], ['pickpocket', 5]], flag: 'beatBabis', money: 80,
        intro: 'Whoa. Vincent\'s errand boy. You buying, or you just lost?', lose: 'Ugh. Fine. Vincent\'s in the back. Your funeral.', after: 'Pinky says hi. Pinky never says hi.' } },
    { id: 'fotis', x: 11, y: 4, dir: 'left', look: 'nerd', name: 'Gamer',
      trainer: { name: 'GAMER', range: 5, team: [['nerd', 6]], flag: 'beatFotis', money: 70,
        intro: 'You just made me lose my ranked match. Now I\'m ANGRY.', lose: 'Lag. It was lag. 100% lag.', after: 'Vincent pays me to watch the cameras. He has cameras EVERYWHERE, man.' } },
    { id: 'giorgio', x: 6, y: 3, dir: 'down', look: 'giorgio', script: 'giorgio', name: 'Vincent', hideIf: 'ch6Heist' },
    { id: 'giorgio2', x: 6, y: 3, dir: 'down', look: 'giorgio', script: 'giorgio', name: 'Vincent', showIf: 'ch7Gioni', hideIf: 'gameDone' },
  );

  nc.warps.push({ x: 12, y: 2, dir: 'up', to: 'office', tx: 4, ty: 6, face: 'up', cond: 'ch6Heist', locked: 'A door marked PRIVATE. Vincent\'s office. Locked.' });
  const of = add(room('office', 'VINCENT\'S OFFICE', 9, 7, 'k', '#24283a', 4, { x: 12, y: 1 }, 'netcafe'));
  of.objs.push({ t: 'pc', x: 4, y: 2 }, { t: 'shelf', x: 0, y: 2, c: '#3a3a5a,#d8d8d8,#3ad0ff' }, { t: 'shelf', x: 8, y: 2, c: '#3a3a5a,#d8d8d8,#f2c230' }, { t: 'sofa', x: 1, y: 5, c: '#2a2a3a' }, { t: 'poster', x: 2, y: 0, c: '#3ad0ff' }, { t: 'frame', x: 6, y: 0, c: '#c8a040' }, { t: 'plant', x: 8, y: 5 });

  // C — the shop that never stays open
  const sc = add(room('shopC', '???', 9, 8, 'c', '#d8c8e8', 4, out('shopC')));
  sc.objs.push({ t: 'shelf', x: 0, y: 2, w: 1 }, { t: 'shelf', x: 1, y: 2 }, { t: 'shelf', x: 7, y: 2 }, { t: 'shelf', x: 8, y: 2 },
    { t: 'counter', x: 3, y: 3, w: 3, c: 'register' }, { t: 'plant', x: 0, y: 6 }, { t: 'plant', x: 8, y: 6 });
  sc.npcs.push({ id: 'owner', x: 4, y: 2, dir: 'down', look: 'shopowner', script: 'shopOwner', name: 'Owner' });

  // Supermarket
  const mk = add(room('market', 'SUPERMARKET', 11, 10, 'c', '#e8eef4', 5, out('market')));
  for (const y of [3, 5]) for (const x of [2, 3, 4, 6, 7, 8]) mk.objs.push({ t: 'shelf', x, y });
  mk.objs.push({ t: 'counter', x: 0, y: 7, w: 2, c: 'register' }, { t: 'fridge', x: 10, y: 2 }, { t: 'fridge', x: 9, y: 2 }, { t: 'drinks', x: 0, y: 2 }, { t: 'drinks', x: 1, y: 2 });
  mk.npcs.push({ id: 'mkcashier', x: 1, y: 6, dir: 'down', look: 'cashier', script: 'market', name: 'Cashier' });

  // Gyros shop (heals your crew, like a Pokémon Center)
  const gy = add(room('gyros', 'RIB SHACK', 9, 8, 'c', '#f4e4c8', 4, out('gyros')));
  gy.objs.push({ t: 'counter', x: 1, y: 3, w: 7 }, { t: 'spit', x: 2, y: 2 }, { t: 'spit', x: 3, y: 2 }, { t: 'stove', x: 6, y: 2 }, { t: 'drinks', x: 7, y: 2 },
    { t: 'cafetable', x: 1, y: 5 }, { t: 'cafetable', x: 7, y: 5 }, { t: 'poster', x: 4, y: 0, c: '#f2c230' });
  gy.npcs.push({ id: 'cook', x: 4, y: 2, dir: 'down', look: 'cook', script: 'gyros', name: 'Grill Man' });

  // A — Albanian restaurant
  const rs = add(room('restaurant', 'SMOKEHOUSE', 15, 10, 'w', '#5a2a2a', 7, out('restaurant')));
  rs.objs.push({ t: 'spit', x: 9, y: 1 }, { t: 'spit', x: 10, y: 1 }, { t: 'table', x: 1, y: 3 }, { t: 'table', x: 1, y: 6 }, { t: 'table', x: 5, y: 3 }, { t: 'table', x: 5, y: 6 },
    { t: 'counter', x: 9, y: 2, w: 5 }, { t: 'shelf', x: 11, y: 1, w: 3, c: '#6a2a1a,#2a6a2a,#e8e0c0,#c8a040' }, { t: 'table', x: 11, y: 6, c: '#1a1a1a' },
    { t: 'banner', x: 7, y: 0 }, { t: 'frame', x: 3, y: 0 }, { t: 'frame', x: 5, y: 0, c: '#d8a040' }, { t: 'backdoor', x: 14, y: 1 }, { t: 'plant', x: 0, y: 8 }, { t: 'plant', x: 14, y: 8 });
  rs.npcs.push(
    { id: 'gioni', x: 12, y: 5, dir: 'down', look: 'gioni', script: 'gioni', name: 'Johnny', hideIf: 'ch7Start' },
    { id: 'chelo', x: 10, y: 5, dir: 'down', look: 'chelo', script: 'chelo', name: 'Smiley', hideIf: 'ch7Inside' },
    { id: 'waiter', x: 4, y: 5, dir: 'down', look: 'waiter', script: 'waiter', wander: 2, name: 'Waiter' },
  );

  rs.warps.push({ x: 14, y: 2, dir: 'up', to: 'backroom', tx: 5, ty: 7, face: 'up', cond: 'ch7Inside', locked: 'The back room. A voice behind the door: "Boss is busy. Forever busy."' });
  const br = add(room('backroom', 'THE BACK ROOM', 11, 8, 'w', '#3a1818', 5, { x: 14, y: 1 }, 'restaurant'));
  br.objs.push({ t: 'spit', x: 4, y: 2 }, { t: 'spit', x: 5, y: 2 }, { t: 'stove', x: 6, y: 2 }, { t: 'table', x: 1, y: 4, c: '#1a1a1a' }, { t: 'table', x: 8, y: 4, c: '#1a1a1a' }, { t: 'banner', x: 5, y: 0 }, { t: 'frame', x: 2, y: 0, c: '#c8a040' }, { t: 'shelf', x: 9, y: 2, c: '#c8a040,#e8e8e8' });
  br.npcs.push(
    { id: 'gioniB', x: 5, y: 3, dir: 'down', look: 'gioni', script: 'gioniFinal', name: 'Johnny', showIf: 'ch7Inside', hideIf: 'ch7Gioni' },
    { id: 'nezoskiB', x: 3, y: 4, dir: 'down', look: 'nezoski', script: 'gioniFinal', name: 'Nash', showIf: 'ch7Inside', hideIf: 'beatBackroom1' },
    { id: 'morelloB', x: 7, y: 4, dir: 'down', look: 'morello', script: 'gioniFinal', name: 'Pinky', showIf: 'ch7Inside', hideIf: 'beatBackroom1' },
  );

  // The coffeeshop (was Cafe Avgi)
  const cf = add(room('cafe', 'COFFEESHOP', 11, 8, 'w', '#e8d8b8', 5, out('cafe')));
  cf.objs.push({ t: 'counter', x: 6, y: 3, w: 4, c: 'register' }, { t: 'cafetable', x: 1, y: 3 }, { t: 'cafetable', x: 3, y: 3 }, { t: 'cafetable', x: 1, y: 5 }, { t: 'cafetable', x: 8, y: 5 }, { t: 'plant', x: 10, y: 2 }, { t: 'frame', x: 2, y: 0 });
  cf.npcs.push({ id: 'barista', x: 8, y: 2, dir: 'down', look: 'barista', script: 'barista', name: 'Barista' }, { id: 'regular', x: 2, y: 4, dir: 'up', look: 'oldman', script: 'regular', name: 'Regular' },
    { id: 'gamblerT', x: 6, y: 5, dir: 'down', look: 'gambler', name: 'Gambler',
      trainer: { name: 'GAMBLER', range: 0, team: [['gambler', 5], ['gambler', 6]], flag: 'beatGambler', money: 90,
        intro: 'Backgammon? Cards? A fight? I bet on everything, kid. Let\'s go.', lose: 'Double or nothing next week. I always come back.', after: 'Beans owes me 400 dollars. Beans owes EVERYBODY 400 dollars.' } });

  // Player's home
  const hm = add(room('home', 'MARS\'S PLACE', 9, 8, 'w', '#3b2a5c', 4, out('home')));
  hm.wallpaper = 'stoner'; hm.haze = true;
  // a stoner's flat: psychedelic wallpaper, a tapestry, the bong, the stash, a grow corner under pink light
  hm.objs.push({ t: 'bed', x: 0, y: 2 }, { t: 'lavalamp', x: 2, y: 2 }, { t: 'tv', x: 4, y: 2 }, { t: 'stash', x: 5, y: 2 }, { t: 'fridge', x: 8, y: 2 }, { t: 'stove', x: 7, y: 2 },
    { t: 'rug', x: 3, y: 3 }, { t: 'ctable', x: 3, y: 3 }, { t: 'sofa', x: 3, y: 5, c: '#7a3a6a', v: 1 }, { t: 'bong', x: 2, y: 5 }, { t: 'beanbag', x: 6, y: 4 },
    { t: 'weed', x: 8, y: 5, v: 1 }, { t: 'weed', x: 8, y: 6 }, { t: 'weed', x: 7, y: 6 }, { t: 'pizza', x: 0, y: 6 },
    { t: 'tapestry', x: 1, y: 2 }, { t: 'leafposter', x: 6, y: 2 }, { t: 'poster', x: 3, y: 2, c: '#e0409a' });
  // Marmito lives alone: the bed heals the crew

  return maps;
}


// ---------- Panorama (Άλσος Άρη Αλεξάνδρου) — the big grove where half the city buys and smokes ----------
export function buildPanorama(): MapDef {
  const W = 60, H = 36;
  const gr = grid(W, H, 's');
  const fill = (x: number, y: number, w: number, h: number, c: string) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (gr[j] && i >= 0 && i < W) gr[j][i] = c; };
  const roads: MapDef['roads'] = [], crossings: MapDef['crossings'] = [];
  const road = (x: number, y: number, w: number, h: number, dir: 'h' | 'v') => { fill(x, y, w, h, 'r'); roads.push({ x, y, w, h, dir }); };
  const objs: Obj[] = [], blds: Bld[] = [], npcs: NpcDef[] = [];
  const o = (t: string, x: number, y: number, extra: Partial<Obj> = {}) => objs.push({ t, x, y, ...extra });
  road(0, 4, W, 2, 'h');      // Kolokotroni St
  road(0, 33, W, 2, 'h');     // Kritis / Papaflessa St
  road(0, 0, 2, H, 'v');      // Konstantinoupoleos St
  road(58, 0, 2, H, 'v');     // east side
  crossings.push({ x: 28, y: 4, w: 2, h: 2, dir: 'h' }, { x: 28, y: 33, w: 2, h: 2, dir: 'h' });
  // north side of Κολοκοτρώνη
  const b = (x: number, w: number, kind: Bld['kind'], extra: Partial<Bld> = {}) => blds.push({ x, y: 0, w, h: 4, kind, facade: 2, door: Math.floor(w / 2), ...extra });
  b(2, 8, 'apt'); b(11, 8, 'shop', { sign: 'GYM', signBg: '#1f7a3a', awning: ['#1f7a3a', '#f4eee0'] }); b(20, 7, 'apt'); b(28, 7, 'shop', { sign: 'REAL ESTATE', signBg: '#3a3a5a', awning: ['#3a3a5a', '#f4eee0'] });
  b(36, 7, 'apt'); b(44, 6, 'house'); b(51, 6, 'apt');
  // the grove
  fill(3, 7, 54, 25, 'd');
  fill(3, 19, 54, 1, 'p'); fill(28, 7, 2, 25, 'p');        // main paths
  fill(32, 9, 6, 5, '"'); fill(12, 24, 7, 5, '"'); fill(46, 9, 7, 5, '"'); // tall grass: random fights
  fill(40, 25, 17, 7, 's');                                  // south-east corner is streets/houses
  blds.push({ x: 42, y: 26, w: 7, h: 6, kind: 'apt', door: 3 }, { x: 50, y: 27, w: 7, h: 5, kind: 'house', door: 2 });
  blds.push({ x: 5, y: 11, w: 6, h: 5, kind: 'shop', door: 3, sign: 'CANTEEN', signBg: '#5a3a1a', awning: ['#b8603a', '#f4eee0'], graffiti: true });
  const free = (x: number, y: number, w: number, h: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (i < 3 || i > 56 || j < 7 || j > 31) return false;
      if (gr[j][i] !== 'd') return false;
      if (i >= 4 && i <= 11 && j >= 10 && j <= 16) return false;
    }
    return true;
  };
  for (let y = 8; y < 30; y += 4) for (let x = 4; x < 55; x += 4) {
    const px = x + (((x * 7 + y * 13) % 3) - 1), py = y;
    if (((x * 31 + y * 17) % 10) < 8 && free(px, py, 2, 2)) o('pine', px, py);
  }
  for (const x of [6, 14, 22, 34, 42, 50]) if (free(x, 18, 2, 1)) o('bench', x, 18); else o('bench', x, 20);
  o('cafetable', 31, 22); o('cafetable', 24, 10); o('cafetable', 40, 23);
  o('lamp', 27, 9); o('lamp', 30, 24); o('lamp', 10, 20); o('lamp', 46, 20); o('bin', 30, 18); o('bin', 26, 20);
  o('busstop', 3, 6);
  npcs.push(
    { id: 'pStoner1', x: 34, y: 15, dir: 'right', look: 'stoner', script: 'panStoner', name: 'Stoner' },
    { id: 'pStoner2', x: 36, y: 15, dir: 'left', look: 'junkie', script: 'panStoner2', name: 'Stoner' },
    { id: 'guitar', x: 20, y: 21, dir: 'down', look: 'guy', script: 'guitar', name: 'Guitar guy' },
    { id: 'pigeonLady', x: 50, y: 21, dir: 'left', look: 'woman', script: 'pigeonLady', wander: 2, name: 'Pigeon lady' },
    { id: 'pDealer', x: 44, y: 16, dir: 'left', look: 'dealer', name: 'Dealer', script: 'panDealerShop',
      trainer: { name: 'DEALER', range: 3, team: [['dealer', 7], ['junkie', 6]], flag: 'beatPanDealer', money: 90,
        intro: 'Nash\'s park, Nash\'s product. You buying, or bleeding?', lose: 'Okay, okay! Nash is going to hear about this. Not from me, though.', after: 'You didn\'t see me. I sell oregano. Very strong oregano.' } },
    { id: 'pGambler', x: 15, y: 22, dir: 'down', look: 'gambler', name: 'Card shark',
      trainer: { name: 'CARD SHARK', range: 0, team: [['gambler', 7], ['gambler', 7]], flag: 'beatCardShark', money: 120,
        intro: 'Three-card monte, my friend. Or we skip the cards and go straight to the fight.', lose: 'Bah! The cards were wet. It\'s the humidity in this park.', after: 'Find the lady, find the lady... no? Get lost then.' } },
    { id: 'jogger', x: 29, y: 26, dir: 'up', look: 'kid1', script: 'jogger', wander: 4, name: 'Jogger' },
    { id: 'seller', x: 11, y: 17, dir: 'down', look: 'pickpocket', script: 'seller', name: 'Seller' },
    { id: 'runner', x: 38, y: 22, dir: 'left', look: 'junkie', script: 'runner', name: 'Nash\'s runner', showIf: 'ch3Start', hideIf: 'runnerCaught' },
    { id: 'petarP', x: 23, y: 17, dir: 'down', look: 'petar', script: 'petarMeet', name: 'Pete', showIf: 'runnerCaught', hideIf: 'petarJoined' },
    { id: 'binoP', x: 31, y: 22, dir: 'left', look: 'bino', script: 'binoDeal', name: 'Beans', showIf: 'ch4Deal', hideIf: 'ch4Done' },
    { id: 'nekP', x: 32, y: 22, dir: 'left', look: 'nek', script: 'binoDeal', name: 'Zeke the Freak', showIf: 'ch4Deal', hideIf: 'ch4Done' },
  );
  return {
    id: 'panorama', name: 'SKYLINE PARK', w: W, h: H, ground: gr, objs, blds, warps: [], npcs, roads, crossings,
    encounters: { rate: 0.14, day: [['stoner', 4, 6], ['junkie', 4, 6], ['pickpocket', 4, 6]], night: [['junkie', 5, 7], ['drunk', 5, 7], ['gambler', 5, 7], ['hooligan', 5, 7]] },
    carLanes: [{ dir: 'right', at: 5, color: '#3a7ad8', start: 3, speed: 60 }, { dir: 'left', at: 4, color: '#e8e8e8', start: 40, speed: 55 },
      { dir: 'left', at: 33, color: '#c83030', start: 20, speed: 55 }, { dir: 'down', at: 0, color: '#3a3a3a', start: 10, speed: 50 }],
    locked: { '8,15': 'The canteen has been "closed for renovation" since 2015. Somebody lives in it now.' },
  };
}

// ---------- The Kormaz MC clubhouse, just north of the square up Ορφέως ----------
export function buildKormaz(): MapDef[] {
  const W = 24, H = 14;
  const gr = grid(W, H, 's');
  const fill = (x: number, y: number, w: number, h: number, c: string) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (gr[j] && i >= 0 && i < W) gr[j][i] = c; };
  fill(10, 0, 2, H, 'r');
  const blds: Bld[] = [
    { id: 'club', x: 13, y: 2, w: 9, h: 7, kind: 'shop', door: 4, sign: 'RUST SAINTS MC', signBg: '#141414', signFg: '#f08a30', awning: ['#141414', '#f08a30'], wall: '#7a6a5e', graffiti: true },
    { x: 0, y: 1, w: 9, h: 6, kind: 'apt', door: 4 },
    { x: 0, y: 9, w: 9, h: 4, kind: 'house', door: 3 },
  ];
  fill(13, 11, 9, 3, '.');
  const objs: Obj[] = [
    { t: 'bike', x: 13, y: 9 }, { t: 'bike', x: 14, y: 9, c: '#5a1a1a' }, { t: 'bike', x: 15, y: 9 }, { t: 'bike', x: 19, y: 9, c: '#3a3a5a' }, { t: 'bike', x: 20, y: 9 },
    { t: 'dumpster', x: 13, y: 11 }, { t: 'tree', x: 19, y: 11 }, { t: 'lamp', x: 12, y: 3 }, { t: 'bin', x: 9, y: 8 },
  ];
  const warps: Warp[] = [{ x: 17, y: 9, dir: 'up', to: 'clubhouse', tx: 6, ty: 8, face: 'up' }];
  for (let x = 9; x <= 12; x++) warps.push({ x, y: H - 1, dir: 'down', to: 'xaravgi', tx: x + 33, ty: 0, face: 'down' });
  const ext: MapDef = {
    id: 'kormazSt', name: 'RUST SAINTS MC', w: W, h: H, ground: gr, objs, blds, warps, roads: [{ x: 10, y: 0, w: 2, h: H, dir: 'v' }], crossings: [],
    npcs: [
      { id: 'kormazVP', x: 18, y: 10, dir: 'down', look: 'biker', script: 'kormazVP', name: 'Saints VP', hideIf: 'sidedGioni' },
      { id: 'clubBiker', x: 12, y: 7, dir: 'down', look: 'biker2', name: 'Rust Saint',
        trainer: { name: 'RUST SAINTS', range: 3, team: [['kormaz', 6], ['kormaz', 7]], flag: 'beatClubBiker', money: 80,
          intro: 'Members and friends only, kid. You\'re neither. Let me show you the way out.', lose: '...Tough little stoner. Fine. Go in. Don\'t touch the jukebox.', after: 'The jukebox only plays Iron Maiden. It\'s in the bylaws.' } },
    ],
    carLanes: [{ dir: 'down', at: 10, color: '#2a2a2a', start: 2, speed: 55 }],
    locked: {},
  };
  const club = room('clubhouse', 'RUST SAINTS CLUBHOUSE', 13, 9, 'w', '#3a2a24', 6, { x: 17, y: 8 }, 'kormazSt');
  club.objs.push({ t: 'counter', x: 8, y: 3, w: 5 }, { t: 'shelf', x: 8, y: 1, w: 5, c: '#6a2a1a,#c8a040,#e8e0c0,#2a6a2a' }, { t: 'pool', x: 2, y: 4 },
    { t: 'sofa', x: 1, y: 7, c: '#4a2a1a' }, { t: 'poster', x: 1, y: 0, c: '#f08a30' }, { t: 'poster', x: 4, y: 0, c: '#e8e8e8' }, { t: 'frame', x: 6, y: 0, c: '#3a3a3a' }, { t: 'bike', x: 11, y: 7, c: '#5a1a1a' });
  club.npcs.push(
    { id: 'bartender', x: 10, y: 2, dir: 'down', look: 'biker', script: 'clubBartender', name: 'Bartender' },
    { id: 'poolGuy', x: 4, y: 5, dir: 'up', look: 'prospect', script: 'clubPool', name: 'Rust Saint' },
  );
  return [ext, club];
}

// ---------- Petar's block: three blocks east of the square along Π. Μελά ----------
export function buildPetarSt(): MapDef {
  const W = 22, H = 14;
  const gr = grid(W, H, 's');
  const fill = (x: number, y: number, w: number, h: number, c: string) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (gr[j] && i >= 0 && i < W) gr[j][i] = c; };
  fill(0, 7, W, 2, 'r');
  fill(9, 10, 5, 4, '.');
  const blds: Bld[] = [
    { x: 1, y: 1, w: 6, h: 5, kind: 'apt', door: 3 },
    { id: 'petar', x: 8, y: 0, w: 7, h: 6, kind: 'apt', door: 3, wall: '#e8d8c8' },
    { x: 16, y: 1, w: 6, h: 5, kind: 'house', door: 2 },
    { x: 0, y: 10, w: 8, h: 4, kind: 'house', door: 3 },
    { x: 15, y: 10, w: 7, h: 4, kind: 'apt', door: 3, facade: 2 },
  ];
  const objs: Obj[] = [{ t: 'bench', x: 10, y: 12 }, { t: 'bush', x: 9, y: 10 }, { t: 'bush', x: 13, y: 10 }, { t: 'car', x: 18, y: 6, v: 4, c: '#e8e8e8' }, { t: 'scooter', x: 14, y: 9 }, { t: 'lamp', x: 15, y: 6 }];
  const warps: Warp[] = [{ x: 11, y: 6, dir: 'up', to: 'petarHome', tx: 5, ty: 7, face: 'up', cond: 'petarJoined', locked: 'You ring the bell for Pete\'s apartment. Nobody answers... but something very green is drifting out of the third-floor window.' }];
  for (let y = 6; y <= 9; y++) warps.push({ x: 0, y, dir: 'left', to: 'xaravgi', tx: 51, ty: y + 30, face: 'left' });
  return {
    id: 'petarSt', name: 'PETE\'S BLOCK', w: W, h: H, ground: gr, objs, blds, warps, roads: [{ x: 0, y: 7, w: W, h: 2, dir: 'h' }], crossings: [],
    npcs: [
      { id: 'kyria', x: 5, y: 9, dir: 'up', look: 'mom', script: 'kyria', name: 'Neighbor' },
      { id: 'cat', x: 12, y: 11, dir: 'left', look: 'straydog', script: 'dog', wander: 1 },
    ],
    carLanes: [{ dir: 'left', at: 7, color: '#f2c230', start: 10, speed: 50 }],
    locked: {},
  };
}

// Petar's mother's flat
export function buildPetarHome(): MapDef {
  const m = room('petarHome', 'PETE\'S APARTMENT', 11, 8, 'w', '#f0d8dc', 5, { x: 11, y: 5 }, 'petarSt');
  m.objs.push({ t: 'sofa', x: 4, y: 4, c: '#c84a7a' }, { t: 'tv', x: 5, y: 2 }, { t: 'table', x: 1, y: 3, c: '#e070a0' }, { t: 'plant', x: 0, y: 6 }, { t: 'plant', x: 10, y: 6 },
    { t: 'frame', x: 2, y: 0, c: '#d8a040' }, { t: 'frame', x: 8, y: 0, c: '#e070a0' }, { t: 'fridge', x: 9, y: 2 }, { t: 'stove', x: 8, y: 2 }, { t: 'rug', x: 4, y: 6 });
  m.npcs.push(
    { id: 'petarMom', x: 7, y: 4, dir: 'left', look: 'petarMom', script: 'petarMom', name: 'Pete\'s mom' },
    { id: 'nezoskiH', x: 1, y: 2, dir: 'down', look: 'nezoski', script: 'petarMom', name: 'Nash', showIf: 'petarJoined', hideIf: 'ch3Done' },
    { id: 'cheloH', x: 2, y: 2, dir: 'down', look: 'chelo', script: 'petarMom', name: 'Smiley', showIf: 'petarJoined', hideIf: 'ch3Done' },
  );
  return m;
}

