import { hash } from './core';
// The avenue south of the square: four lanes of Athens traffic, a gas station, the police station,
// Stavros' chop shop, a boxing gym. Connects the square (north, via Plutonos St) and Panorama (east).
import type { MapDef, Warp, NpcDef } from './maps';
import { room } from './maps';
import type { Obj, Bld } from './gfx';
import { objSize } from './gfx';

export function buildAvenue(): MapDef {
  const W = 60, H = 24;
  const gr = Array.from({ length: H }, () => new Array(W).fill('s'));
  const fill = (x: number, y: number, w: number, h: number, c: string) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (gr[j] && i >= 0 && i < W) gr[j][i] = c; };
  const roads: MapDef['roads'] = [], crossings: MapDef['crossings'] = [];
  const road = (x: number, y: number, w: number, h: number, dir: 'h' | 'v') => { fill(x, y, w, h, 'r'); roads.push({ x, y, w, h, dir }); };
  road(0, 10, W, 4, 'h');                            // the avenue, two lanes each way
  road(9, 0, 2, 10, 'v');                            // Plutonos St, up to the square
  crossings.push({ x: 24, y: 10, w: 2, h: 4, dir: 'h' }, { x: 9, y: 8, w: 2, h: 1, dir: 'v' });

  const objs: Obj[] = [], blds: Bld[] = [], npcs: NpcDef[] = [];
  const o = (t: string, x: number, y: number, extra: Partial<Obj> = {}) => objs.push({ t, x, y, ...extra });

  // ---- north side
  blds.push({ x: 0, y: 0, w: 8, h: 8, kind: 'apt', door: 4, facade: 3 });
  fill(12, 0, 11, 9, 'p');                                                    // gas station forecourt
  blds.push({ id: 'gas', x: 18, y: 0, w: 5, h: 5, kind: 'shop', door: 2, sign: 'BREEZE GAS', signBg: '#0f6a3a', signFg: '#ffffff', awning: ['#0f6a3a', '#f4eee0'] });
  o('pump', 13, 3); o('pump', 15, 3); o('pump', 13, 6); o('pump', 15, 6);
  blds.push({ x: 27, y: 0, w: 9, h: 8, kind: 'shop', door: 4, sign: 'MINI MARKET 24/7', signBg: '#a8202a', awning: ['#a8202a', '#f4eee0'] });
  blds.push({ id: 'police', x: 38, y: 0, w: 10, h: 8, kind: 'school', door: 5, sign: 'POLICE', facade: 3, wall: '#dfe4ea' });
  blds.push({ id: 'museum', x: 50, y: 0, w: 10, h: 8, kind: 'school', door: 5, sign: 'CITY MUSEUM', facade: 3, wall: '#efe9dc' });
  o('lamp', 11, 8); o('lamp', 26, 8); o('lamp', 37, 8); o('lamp', 49, 8);
  o('car', 40, 8, { v: 4, c: 'police' }); o('car', 44, 8, { v: 4, c: 'police' });   // squad cars parked outside the station
  o('car', 1, 9, { v: 4, c: '#5a6a7a' }); o('car', 30, 9, { v: 3, c: '#e8e2d2' });
  o('scooter', 36, 9, { c: '#3a7ad8' }); o('bin', 23, 8);

  // ---- south side
  blds.push({ x: 0, y: 16, w: 9, h: 8, kind: 'apt', door: 4 });
  blds.push({ id: 'stavros', x: 12, y: 16, w: 8, h: 8, kind: 'shop', door: 3, sign: 'DUKE AUTO', signBg: '#1a1a1a', signFg: '#f2c230', awning: ['#2a2a2a', '#f2c230'], wall: '#8a8478', graffiti: true });
  fill(20, 16, 12, 8, 'd');                                                    // the yard
  fill(26, 19, 4, 3, 'p');                                                     // drop-off pad
  for (let x = 20; x < 32; x++) if (x < 20 || x > 24) o('fence', x, 16);       // yard fence with a gap for cars
  o('fence', 31, 17, { v: 1, h: 7 });
  o('car', 21, 19, { v: 1, c: '#6a5a4a' }); o('car', 23, 20, { v: 1, c: '#7a2a2a' }); o('dumpster', 20, 22); o('dumpster', 28, 22, { c: '#5a5f68' });
  o('car', 30, 18, { v: 1, c: '#f2f0ea', text: 'momcar' });                   // Petar's mother's white Fiat
  blds.push({ id: 'gym', x: 34, y: 16, w: 10, h: 8, kind: 'shop', door: 5, sign: 'TITAN BOXING', signBg: '#2a2a3a', signFg: '#ff5a5f', awning: ['#2a2a3a', '#ff5a5f'] });
  blds.push({ x: 46, y: 16, w: 6, h: 8, kind: 'house', door: 3 });
  blds.push({ x: 53, y: 16, w: 7, h: 8, kind: 'apt', door: 3 });
  o('lamp', 11, 15); o('lamp', 33, 15); o('lamp', 45, 15);
  o('bike', 44, 15, { c: '#1a1a1a', v: 1 }); o('car', 50, 14, { v: 3, c: '#2a5aa8' }); o('scooter', 10, 15, { c: '#e04040' });
  o('car', 15, 14, { v: 4, c: '#d0282a', text: 'lefteris' });
  o('car', 55, 14, { v: 3, c: '#141414', text: 'panazvan' });                // the Panaz van                 // Lefteris' street racer

  const warps: Warp[] = [];
  for (let x = 9; x <= 10; x++) warps.push({ x, y: 0, dir: 'up', to: 'xaravgi', tx: x, ty: 46, face: 'up' });
  // east end of the avenue: comes out on Kolokotroni St in Panorama, by the bus stop (not straight into the park)
  for (let y = 10; y <= 13; y++) warps.push({ x: W - 1, y, dir: 'right', to: 'panorama', tx: 2, ty: y <= 11 ? 4 : 5, face: 'right' });

  npcs.push(
    { id: 'stavros', x: 24, y: 18, dir: 'down', look: 'stavros', script: 'stavros', name: 'Duke' },
    { id: 'mechanic', x: 22, y: 17, dir: 'down', look: 'mechanic', script: 'mechanic', name: 'Mechanic', wander: 1 },
    { id: 'lefteris', x: 16, y: 15, dir: 'left', look: 'lefteris', script: 'lefteris', name: 'Fast Larry' },
    { id: 'kostas', x: 39, y: 15, dir: 'down', look: 'kostas', script: 'kostas', name: 'Karl' },
    { id: 'attendant', x: 17, y: 5, dir: 'left', look: 'attendant', script: 'attendant', name: 'Gas attendant' },
    { id: 'avenueCop', x: 43, y: 9, dir: 'down', look: 'cop', script: 'avenueCop', name: 'Police' },
    { id: 'curator', x: 57, y: 8, dir: 'down', look: 'curator', script: 'curator', name: 'Museum curator' },
    { id: 'avOld', x: 52, y: 9, dir: 'left', look: 'oldman', script: 'avOld', name: 'Old lady', wander: 2 },
    { id: 'avKid', x: 4, y: 14, dir: 'right', look: 'kid1', script: 'avKid', name: 'Kid', wander: 2 },
    // bounty targets (side job)
    { id: 'bounty1', x: 56, y: 14, dir: 'left', look: 'hooligan', name: 'Big Mitch', showIf: 'job_bounty', hideIf: 'beatBounty1',
      trainer: { name: 'BIG MITCH', range: 4, team: [['hooligan', 12], ['thug', 12], ['hooligan', 13]], flag: 'beatBounty1', money: 120, intro: 'A bounty? On ME? I\'m worth way more than that. Let me show you.', lose: 'Okay okay. Tell the old man I\'ll pay for the window.', after: 'I\'m retired. As of now.' } },
  );
  return {
    id: 'avenue', name: 'GRAND AVENUE', w: W, h: H, ground: gr, objs, blds, warps, npcs, roads, crossings,
    carLanes: [
      { dir: 'right', at: 13, color: '#3a7ad8', start: 4, speed: 75 }, { dir: 'right', at: 12, color: '#e8e8e8', start: 30, speed: 62 },
      { dir: 'left', at: 10, color: '#2a2a2a', start: 20, speed: 70 }, { dir: 'left', at: 11, color: '#f2c230', start: 50, speed: 58 },
      { dir: 'left', at: 11, color: 'police', start: 8, speed: 80 },
    ],
    locked: { '55,7': 'The Port Mercy City Museum. Closed on Mondays, Tuesdays, holidays, and whenever the guard feels like it.', '43,7': 'The police station. The duty officer is asleep behind the glass. Best not to wake him.', '20,4': 'BREEZE GAS. "Back in 5 minutes." The sign is from 2019.', '31,7': 'MINI MARKET 24/7. Closed.' },
  };
}

/** Street-name plates and direction signs, plus the direct road between the square and Panorama. */
export function addStreetSigns(maps: Record<string, MapDef>) {
  const S = (m: string, x: number, y: number, text: string, dirSign = false) => maps[m].objs.push({ t: 'streetsign', x, y, text, v: dirSign ? 1 : 0 });
  // Xaravgi Square
  S('xaravgi', 12, 4, 'EVERETT ST'); S('xaravgi', 36, 7, 'EVERETT ST');
  S('xaravgi', 8, 7, 'PLUTO ST'); S('xaravgi', 11, 39, 'PLUTO ST');
  S('xaravgi', 35, 4, 'PENN ST'); S('xaravgi', 32, 36, 'PENN ST');
  S('xaravgi', 45, 7, 'ORCHARD ST'); S('xaravgi', 42, 39, 'ORCHARD ST');
  S('xaravgi', 24, 36, 'MILL ST'); S('xaravgi', 4, 19, 'ARCHER ST'); S('xaravgi', 14, 45, 'KIRBY ST');
  S('xaravgi', 1, 4, '\u2190 SKYLINE PARK', true); S('xaravgi', 11, 45, 'GRAND AVE \u2193', true);
  S('xaravgi', 45, 4, 'RUST SAINTS MC \u2191', true); S('xaravgi', 50, 36, 'PETE\'S BLOCK \u2192', true);
  // Patision Avenue
  S('avenue', 12, 9, 'GRAND AVE'); S('avenue', 40, 15, 'GRAND AVE'); S('avenue', 8, 8, 'PLUTO ST');
  S('avenue', 8, 9, 'DAYBREAK SQ \u2191', true); S('avenue', 57, 9, 'SKYLINE PARK \u2192', true);
  // Panorama
  S('panorama', 4, 6, 'COLTON ST'); S('panorama', 2, 10, 'COMMERCE ST'); S('panorama', 4, 32, 'CREEK ST');
  S('panorama', 2, 14, '\u2190 GRAND AVE', true); S('panorama', 57, 6, 'DAYBREAK SQ \u2192', true);
  // Petar's block, the Kormaz street
  S('petarSt', 5, 6, 'MILL ST'); S('petarSt', 1, 6, '\u2190 DAYBREAK SQ', true);
  S('kormazSt', 9, 7, 'ORCHARD ST'); S('kormazSt', 9, 12, 'DAYBREAK SQ \u2193', true);
  // the direct road: Evripidou St runs west straight into Kolokotroni St at Panorama
  for (const y of [5, 6]) maps.xaravgi.warps.push({ x: 0, y, dir: 'left', to: 'panorama', tx: 58, ty: y - 1, face: 'left' });
  for (const y of [4, 5]) maps.panorama.warps.push({ x: maps.panorama.w - 1, y, dir: 'right', to: 'xaravgi', tx: 1, ty: y + 1, face: 'right' });
}

/** The Map: Mr BadLuck's cafe-bar on the corner of Panorama */
export function addTheMap(maps: Record<string, MapDef>) {
  const pan = maps.panorama;
  const b = pan.blds.find(b => b.x === 42 && b.y === 26);
  if (b) Object.assign(b, { id: 'themap', kind: 'shop', door: 3, sign: 'THE MAP', signBg: '#1f3a6a', signFg: '#f2d070', awning: ['#1f3a6a', '#f4eee0'], wall: '#e8dcc4' });
  pan.warps.push({ x: 45, y: 32, dir: 'up', to: 'themap', tx: 7, ty: 7, face: 'up' });
  pan.objs.push({ t: 'scooter', x: 48, y: 32, c: '#9fd4c4', text: 'vespa' }, { t: 'streetsign', x: 41, y: 32, text: 'THE MAP \u2192', v: 1 });
  // the Socrates thieves' hideout in the weeds
  pan.objs.push({ t: 'statue', x: 35, y: 12, show: 'blQ1', hide: 'beatBustThieves' });
  pan.npcs.push({ id: 'bustThief', x: 34, y: 11, dir: 'down', look: 'junkie', name: 'Junkie', showIf: 'blQ1', hideIf: 'beatBustThieves',
    trainer: { name: 'FRANKLIN THIEVES', range: 4, team: [['junkie', 10], ['stoner', 10], ['dealer', 11]], flag: 'beatBustThieves', money: 40,
      intro: 'This old head? Some guy at the flea market said he\'d give us fifty dollars for it. Fifty! For a head!', lose: 'Take it, take it! It keeps looking at us. Judging us.', after: 'We\'re thinking about our lives now. Thanks a lot.' } });
  const m = room('themap', 'THE MAP', 14, 9, 'w', '#e6d6b4', 7, { x: 45, y: 31 }, 'panorama');
  m.objs.push(
    { t: 'counter', x: 1, y: 3, w: 6, c: 'register' }, { t: 'drinks', x: 0, y: 2 }, { t: 'shelf', x: 1, y: 2, w: 2, c: '#3a7a3a,#d8b040,#8a2a2a,#f4f4f0' },
    { t: 'frame', x: 4, y: 0, c: '#c8a46a' }, { t: 'frame', x: 9, y: 0, c: '#8ab0c8' }, { t: 'poster', x: 12, y: 0, c: '#1f3a6a' },
    { t: 'statue', x: 6, y: 2 }, { t: 'amphora', x: 13, y: 2 }, { t: 'amphora', x: 0, y: 7 }, { t: 'plant', x: 13, y: 7 },
    { t: 'cafetable', x: 9, y: 3 }, { t: 'cafetable', x: 11, y: 3 }, { t: 'cafetable', x: 9, y: 6 }, { t: 'cafetable', x: 11, y: 6 }, { t: 'rug', x: 3, y: 6 },
    { t: 'statue', x: 12, y: 2, v: 1, show: 'blKouros', hide: 'blKourosGone' },
  );
  m.npcs.push(
    { id: 'badluck', x: 3, y: 2, dir: 'down', look: 'badluck', script: 'badluck', name: 'Mr BadLuck' },
    { id: 'andreas', x: 8, y: 4, dir: 'left', look: 'twin', script: 'twin', name: 'Andy', wander: 1 },
    { id: 'giwrgos', x: 10, y: 5, dir: 'right', look: 'twin', script: 'twin', name: 'Randy', wander: 1 },
    { id: 'mapDizzy', x: 12, y: 4, dir: 'left', look: 'guy', script: 'mapDizzy', name: 'Customer' },
    { id: 'cheloMap', x: 10, y: 7, dir: 'up', look: 'chelo', script: 'mapBuyer', name: 'Smiley', showIf: 'blKouros', hideIf: 'blKourosGone|blBuyerNez' },
    { id: 'nezMap', x: 10, y: 7, dir: 'up', look: 'nezoski', script: 'mapBuyer', name: 'Nash', showIf: 'blBuyerNez', hideIf: 'blKourosGone' },
  );
  maps.themap = m;
}


/** Kritis St: a short dead-end street south of Panorama where Frank lives with Paris, his chihuahua */
export function addKritis(maps: Record<string, MapDef>) {
  const W = 26, H = 16;
  const gr = Array.from({ length: H }, () => new Array(W).fill('s'));
  const fill = (x: number, y: number, w: number, h: number, c: string) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (gr[j] && i >= 0 && i < W) gr[j][i] = c; };
  const roads: MapDef['roads'] = [];
  const road = (x: number, y: number, w: number, h: number, dir: 'h' | 'v') => { fill(x, y, w, h, 'r'); roads.push({ x, y, w, h, dir }); };
  road(11, 0, 2, 8, 'v'); road(0, 8, W, 2, 'h');
  fill(20, 12, 5, 3, '.');
  const blds: Bld[] = [
    { x: 0, y: 0, w: 10, h: 7, kind: 'apt', door: 5, facade: 2 },
    { id: 'frank', x: 14, y: 0, w: 7, h: 7, kind: 'apt', door: 3, wall: '#f0c8d4', facade: 2 },
    { x: 22, y: 1, w: 4, h: 6, kind: 'house', door: 2 },
    { x: 0, y: 11, w: 9, h: 5, kind: 'house', door: 4 },
    { x: 10, y: 11, w: 7, h: 5, kind: 'shop', door: 3, sign: 'LAUNDRY', signBg: '#2a7ab8', awning: ['#2a7ab8', '#f4eee0'] },
  ];
  const objs: Obj[] = [
    { t: 'lamp', x: 13, y: 7 }, { t: 'lamp', x: 4, y: 10 }, { t: 'bin', x: 21, y: 7 }, { t: 'plant', x: 15, y: 7 }, { t: 'cafetable', x: 19, y: 7 },
    { t: 'car', x: 3, y: 8, v: 3, c: '#8a8a8a' }, { t: 'scooter', x: 7, y: 10 }, { t: 'bush', x: 20, y: 12 }, { t: 'tree', x: 23, y: 12 }, { t: 'bench', x: 21, y: 14 },
    { t: 'streetsign', x: 10, y: 7, text: 'CREEK ST' }, { t: 'streetsign', x: 13, y: 2, text: 'SKYLINE PARK \u2191', v: 1 },
  ];
  const warps: Warp[] = [];
  for (let x = 10; x <= 13; x++) warps.push({ x, y: 0, dir: 'up', to: 'panorama', tx: x, ty: 34, face: 'up' });
  const npcs: NpcDef[] = [
    { id: 'frank', x: 17, y: 7, dir: 'down', look: 'frank', script: 'frank', name: 'Frank' },
    { id: 'paris', x: 18, y: 7, dir: 'down', look: 'paris', script: 'paris', name: 'Paris', wander: 1, hideIf: 'frank2Lost' },
    { id: 'kritisGran', x: 5, y: 7, dir: 'right', look: 'mom', script: 'kritisGran', name: 'Mrs. Sullivan', wander: 1 },
  ];
  maps.kritisSt = { id: 'kritisSt', name: 'CREEK ST', w: W, h: H, ground: gr, objs, blds, warps, npcs, roads, crossings: [], carLanes: [],
    locked: { '17,6': 'Frank\'s building. Somebody has taped a note to the door: "PARIS IS NOT A DOG. PARIS IS A LIFESTYLE."', '13,15': 'The laundry. Closed. Every machine is spinning anyway.' } };
  // the 'bakery' van, parked across from the Kormaz clubhouse
  maps.kormazSt.objs.push({ t: 'car', x: 11, y: 4, v: 0, c: '#f4f4f0', text: 'frankvan', show: 'frank3', hide: 'frank3Done' });
  // Panorama: Kritis St leaves the park's south road, plus Lakis, and Paris when he runs away
  const pan = maps.panorama;
  for (let x = 11; x <= 12; x++) pan.ground[35][x] = 'r';
  pan.roads.push({ x: 11, y: 33, w: 2, h: 3, dir: 'v' });
  for (let x = 10; x <= 13; x++) pan.warps.push({ x, y: pan.h - 1, dir: 'down', to: 'kritisSt', tx: x, ty: 1, face: 'down' });
  pan.objs.push({ t: 'streetsign', x: 14, y: 35, text: 'CREEK ST \u2193', v: 1 });
  pan.npcs.push(
    { id: 'lakis', x: 13, y: 15, dir: 'left', look: 'lakis', script: 'lakis', name: 'Louie Snowman' },
    { id: 'parisLost', x: 44, y: 22, dir: 'left', look: 'paris', script: 'parisLost', name: 'Paris', wander: 2, showIf: 'frank2Lost', hideIf: 'frank2Caught' },
  );
}


/** Vending machines: stood against shop and apartment walls along the sidewalks, a few per street.
 *  Placed automatically on free sidewalk tiles right under a building, away from doors, signs and people. */
export function addVending(maps: Record<string, MapDef>) {
  const want: Record<string, number> = { xaravgi: 4, avenue: 3, panorama: 2, kormazSt: 1, petarSt: 1, kritisSt: 1 };
  const kinds = [0, 1, 2, 0];
  for (const [id, n] of Object.entries(want)) {
    const m = maps[id]; if (!m) continue;
    const taken = (x: number, y: number) => m.objs.some(o => { const z = objSize(o); return x >= o.x - 1 && y >= o.y - 1 && x < o.x + z.w + 1 && y < o.y + z.h + 1; })
      || m.npcs.some(e => Math.abs(e.x - x) + Math.abs(e.y - y) < 2) || m.warps.some(w => Math.abs(w.x - x) + Math.abs(w.y - y) < 3);
    const cand: { x: number; y: number; k: number }[] = [];
    for (const b of m.blds) {
      const y = b.y + b.h; if (y >= m.h - 1) continue;
      for (let x = b.x + 1; x < b.x + b.w - 1; x++) {
        if (Math.abs(x - (b.x + (b.door ?? -9))) < 2 || !'sp'.includes(m.ground[y]?.[x]) || m.ground[y + 1]?.[x] === undefined || m.ground[y + 1][x] === 'W') continue;
        if (taken(x, y)) continue;
        cand.push({ x, y, k: hash(x, y, 77) });
      }
    }
    cand.sort((a, b) => a.k - b.k);
    const placed: { x: number; y: number }[] = [];
    for (const c of cand) {
      if (placed.length >= n) break;
      if (placed.some(p => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) < 12)) continue;
      placed.push(c);
      m.objs.push({ t: 'vending', x: c.x, y: c.y, v: kinds[placed.length - 1] });
    }
  }
}
