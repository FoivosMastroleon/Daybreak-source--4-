// FOLLOW THE BASS. Most nights, from nine to five, there's a party. Nobody tells you where: a red door without a house stands in nine corners of the city, and one of them is open. You hear it
// (only the bass, through a door), louder the closer you get; the controller beats in your hand, and a few bars over the map show it to whoever plays without sound. Never on Mount Mercy, never near
// the Echo Cave: that's the other place with this song, and two of them would be confusing.
// Behind the door is Mrs. Halloway's back garden. The house it belongs to went somewhere else. Dance against tonight's guest of honor, eat something, and when somebody calls the police: the cellar.
//
// How it works. Which door and whether tonight is a night comes out of the day number, so it's the same for everybody. What is shared: `ptRaid` [night, when], `ptOver` night, `ptLate` night (the neighbor
// got paid), `ptBeen`. What is mine: `ptWon` and `ptAte` (night), `ptTold` (night), `ptWins` (= stamps on my card), `ptGift` (how many of the presents I have), `skGlow`. Whoever runs the garden (coop.ts: the host, or a friend who is there without him) moves the police.
import { T, LW, LH } from './core';
import { SCRIPTS, HOOKS } from './story';
import { LOOKS, GEAR } from './data';
import { PEOPLE } from './people';
import { makeEnt, Ent } from './world';
import { island } from './otherside';
import { city } from './near';
import { respect } from './story3';
import { at, pick, reg } from './rasta';
import { psy, BEAT } from './psy';
import { dance, D } from './trance';
import { ev, send, stride, come, closest, Ev } from './surprises';
import { Hi, UI_C, panel } from './ui';
import { ink } from './kit';
import { sfx } from './sfx';
import { thump } from './rumble';
import type { Game } from './game';
import type { MapDef } from './maps';

export const GD = 'garden'; const HOST = 'Mrs. Halloway', DJ = 'DJ Stalactite', NB = 'Mr. Crabb', ME = 'MARS', f = (g: Game, k: string) => g.flag(k) as any;
type E = Ent & Record<string, any>;
// ------------------------------------------------------------------ which night, which door
/** every one of them at least 46 tiles from the cave. What the message says about it */
export const SPOTS: { map: string; x: number; y: number; hint: string }[] = [
  { map: 'lake', x: 15, y: 16, hint: 'IT\'S THE ONE WITH WET SHOES. YOU KNOW THE DOOR. IT KNOWS YOU' }, { map: 'flats', x: 39, y: 38, hint: 'BRING WATER. THE NEIGHBORS ARE CACTUSES' },
  { map: 'stadium', x: 44, y: 26, hint: 'HOME TEAM LOST. NOBODY WENT HOME' }, { map: 'rustworks', x: 47, y: 20, hint: 'UNDER THE WATER THAT STANDS ON LEGS' },
  { map: 'harbor', x: 7, y: 5, hint: 'FOLLOW THE LIGHT THAT GOES ROUND' }, { map: 'panorama', x: 24, y: 29, hint: 'THE PARK WITH THE VIEW. DON\'T LOOK AT THE VIEW' },
  { map: 'overlook', x: 42, y: 6, hint: 'DRESS EXPENSIVE. THE HEDGES ARE LISTENING' }, { map: 'rustworks', x: 22, y: 20, hint: 'THE TRAIN ISN\'T COMING. WE ARE' }, { map: 'panorama', x: 48, y: 13, hint: 'BEHIND THE PINES. MIND THE PIGEONS' }];
const mix = (n: number) => { let h = (n + 11) * 2654435761 >>> 0; h ^= h >>> 15; h = h * 2246822519 >>> 0; h ^= h >>> 13; return h >>> 0; };
/** the night belongs to the day it began on */
export const nightOf = (g: Game) => g.hour < 6 ? g.day - 1 : g.day;
const round = (b: number) => { const l = SPOTS.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = mix(b * 31 + i) % (i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };   // all nine of them in some order, and then again in another
export const spotOf = (n: number) => { const N = SPOTS.length, b = Math.floor(n / N), l = round(b), i = n - b * N; if (l[0] === round(b - 1)[N - 1]) [l[0], l[1]] = [l[1], l[0]]; return SPOTS[l[i]]; };
/** until somebody has found it there's one every night; after that two nights out of three */
export const isNight = (g: Game, n = nightOf(g)) => !!f(g, 'ch1Done') && (f(g, 'ptForce') === n || !f(g, 'ptBeen') || f(g, 'ptBeen') === n || mix(n * 3 + 1) % 3 !== 0);
const late = (g: Game) => g.hour >= 21 || g.hour < 5;
const raid = (g: Game): [number, number] | null => { const r = f(g, 'ptRaid'); return Array.isArray(r) && r[0] === nightOf(g) ? r as any : null; };
/** is there a party right now? */
export const on = (g: Game) => late(g) && isNight(g) && f(g, 'ptOver') !== nightOf(g);
const bark = (g: Game, who: string, text: string) => { g.ui.bark(who, text); g.coop?.heard(text, who); };

// ------------------------------------------------------------------ who's who
Object.assign(LOOKS, {
  halloway: { female: true, skin: '#f0cdb0', hair: '#e8e4f4', style: 'curly', shirt: '#8a5ac8', jacket: '#c85a8a', pants: '#5a4a6a', shoes: '#e8a0c0', glasses: true, x3: { height: 0.88, bulk: 1.15, belly: true, mouth: 'smile' } },
  crabb: { skin: '#eab898', hair: '#9a968e', style: 'bald', shirt: '#7a9ac8', pants: '#d8c8a8', shoes: '#8a6a4a', mustache: true, glasses: true, x3: { top: { kind: 'jacket', color: '#8a3a4a', inner: '#d8e4f4', long: true }, mouth: 'flat' } },
  ptnun: { female: true, skin: '#e8c0a0', hair: '#14141a', style: 'long', shirt: '#14141a', pants: '#14141a', shoes: '#0a0a0c', x3: { top: { kind: 'jacket', color: '#14141a', inner: '#f4f4f4', long: true }, cap: { color: '#14141a' } } },
  ptclerk: { skin: '#d8a078', hair: '#2a2018', style: 'short', shirt: '#f4f4f4', pants: '#4a4a52', shoes: '#1a1a1a', tie: '#c83a3a', glasses: true, x3: { top: { kind: 'tee', color: '#f4f4f4' }, mouth: 'flat' } },
  ptastro: { skin: '#8a5a3c', hair: '#c8c8cc', style: 'short', shirt: '#e8762a', pants: '#e8762a', shoes: '#f4f4f4', x3: { top: { kind: 'jacket', color: '#e8762a', inner: '#f4f4f4' }, bulk: 1.1, jaw: 0.9 } },
} as any);
PEOPLE.push({ key: 'halloway', name: 'MRS. HALLOWAY', look: 'halloway', role: 'Has people over.', color: '#8a5ac8', names: ['MRS. HALLOWAY'], had: g => !!g.flag('ptBeen'), traits: ['Eighty-two. Invited six people for lemonade in 1994. It has got a bit out of hand.', 'The house left in the night. She kept the garden, the door and the good plates.', 'Doesn\'t hear the music. "I FEEL it, dear. In the hip they replaced."'] });
/** the guest of honor: another one every night. need = how well you have to dance to beat him */
const RIVALS = [
  { look: 'ptclerk', name: 'Gerald from Accounting', need: 0.6, hi: ['I have danced for eleven minutes. By my estimate I am the best one here. I made a chart.', 'Step, step, deduct. Step, step, deduct. You won\'t keep up.'], win: 'I\'ll have to revise the chart.', lose: 'As projected.' },
  { look: 'ptnun', name: 'Sister Agnes', need: 0.66, hi: ['The Lord gave me two feet and forty years of silence. Move over, child.', 'I told the abbess I was at choir practice. This IS choir practice.'], win: 'Well, I\'ll be... blessed. I\'ll be blessed.', lose: 'Say ten Hail Marys and stretch your calves.' },
  { look: 'ptastro', name: 'Colonel Whitt, retired', need: 0.7, hi: ['I did this on the MOON, son. In a suit that weighed more than you.', 'You ever moonwalk? I INVOICED for a moonwalk.'], win: 'Houston, we have a dancer.', lose: 'One small step for you. Very small.' },
  { look: 'granny', alt: 'grandma', name: 'Dolores, 91', need: 0.63, hi: ['This is my song. They\'re all my song. Hold my purse.', 'My doctor said no dancing. My doctor is dead, honey.'], win: 'You\'ve got my third husband\'s hips. Look after them.', lose: 'And that was with the bad knee.' },
  { look: 'raver2', name: 'A man who says he\'s the wind', need: 0.72, hi: ['I don\'t dance. I am BLOWN.', 'You can\'t beat the wind, man. You can only close a window.'], win: '(He stops. For the first time in years the air is still.)', lose: 'Whoosh.' }];
const rivalOf = (n: number) => mix(n + 77) % RIVALS.length;

// ------------------------------------------------------------------ the garden: everything in it was already somewhere in the city
reg('ravefloor', 1, 1, false, '#ff5ad0'); reg('mirrorball', 1, 1, false, '#e8ecf8'); reg('drifthouse', 1, 1, false, '#e8c8b0');   // r3d/party3d.ts
const DOORX = { x: 5, y: 16 }, HATCH = { x: 27, y: 7 }, FLOOR = { x: 16, y: 11 }, IN = { x: 5, y: 18 };
const SPOT = [[12, 9], [20, 9], [11, 12], [21, 12], [13, 14], [19, 14], [16, 15], [15, 8], [18, 8], [10, 10], [14, 7], [17, 7], [19, 7], [11, 8], [21, 7], [12, 11], [20, 11], [14, 13], [18, 13], [15, 16], [18, 16], [13, 17], [23, 12], [24, 9], [13, 9], [19, 10], [14, 11], [18, 12]] as const;
/** they do yoga, a metre above the lawn */
const HOVER = [[26, 12], [17, 18], [10, 17]] as const;
function garden(): MapDef {
  const I = island('garden' as any, 34, 26, '.', 31, 'MRS. HALLOWAY\'S BACK GARDEN'), m = I.m as any, o = I.put; m.mood = 'party'; m.clean = true;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.ground[y][x] === '.') m.ground[y][x] = ((x - 16) / 6.5) ** 2 + ((y - 11) / 4.5) ** 2 < 1 ? 'p' : Math.hypot((x - 6) / 1.5, y - 18) < 1.7 || (y > 12 && y < 18 && Math.abs(x - 7 - (17 - y) * 0.9) < 1.1) || (x > 20 && x < 28 && Math.abs(y - 10 + (x - 20) * 0.35) < 1) ? 'd' : '.';
  o('lonedoor', DOORX.x, DOORX.y, { id: 'gdoor' }); o('manhole', HATCH.x, HATCH.y, { id: 'cellar' });
  // the music, at the top of the lawn
  o('booth', 15, 5, { id: 'booth' }); o('stack', 12, 5); o('stack', 11, 6, { v: 1 }); o('stack', 19, 5); o('stack', 20, 6, { v: 1 }); o('lasers', 16, 4); o('lasers', 12, 4, { v: 1 }); o('lasers', 20, 4, { v: 1 }); o('mandala', 14, 3); o('ravefloor', FLOOR.x, FLOOR.y); o('mirrorball', FLOOR.x, FLOOR.y - 1); o('drifthouse', FLOOR.x, FLOOR.y); o('webs', 21, 3, { v: 1 }); o('prayerflags', 8, 4, { v: 1 }); o('prayerflags', 23, 5, { v: 2 });
  for (const [x, y] of [[9, 9], [23, 10], [11, 16], [21, 15]]) if (I.free(x, y) || 'pd'.includes(m.ground[y][x])) o('totem', x, y, { v: x % 3, lit: true });   // (the faces from the cave have come along)
  // what has grown since 1994
  for (const [t, x, y, v] of [['spiraltree', 7, 13, 1], ['spiraltree', 26, 9, 2], ['spiraltree', 19, 20, 3], ['eyeflower', 10, 7, 0], ['eyeflower', 23, 7, 1], ['eyeflower', 8, 10, 2], ['eyeflower', 25, 13, 3], ['eyeflower', 14, 20, 4], ['eyeflower', 23, 18, 5], ['eyeflower', 6, 13, 1], ['gshroom', 4, 12, 1], ['gshroom', 28, 12, 2], ['lightstone', 9, 16, 1], ['lightstone', 24, 16, 2], ['webs', 6, 9, 2], ['webs', 23, 14, 3]] as [string, number, number, number][]) if (I.free(x, y)) o(t, x, y, { v });
  // garden life
  o('kiddiepool', 7, 8, {}); o('grill', 24, 12); o('cafetable', 23, 15, { id: 'buffet' }); o('cafetable', 25, 15); o('sofa', 21, 19); o('lavalamp', 24, 19); o('beanbag', 18, 19); o('beanbag', 16, 20); o('campfire', 12, 19, {}); o('log', 10, 20); o('swings', 24, 20); o('tree', 9, 12); o('orange', 27, 15); o('tree', 4, 11); o('orange', 20, 21, {}); o('flamingo', 9, 10); o('flamingo', 6, 11, { v: 1 }); o('flamingo', 13, 17, { v: 1 }); o('yogamat', 8, 6, { v: 2 });
  for (const [x, y] of [[10, 5], [22, 8], [8, 15], [14, 18], [22, 17], [28, 10]]) if (I.free(x, y)) o('glowcap', x, y, { v: x % 6 });
  // the hedge that used to go round the house
  for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { if (!I.free(x, y)) continue; const rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => m.ground[y + b]?.[x + a] === 'X' || m.ground[y + b]?.[x + a] === undefined); if (rim && !(Math.abs(x - IN.x) < 3 && Math.abs(y - IN.y) < 3) && Math.hypot(x - HATCH.x, y - HATCH.y) > 2.2) o('hedge', x, y); }
  m.npcs.push({ id: 'pthost', x: 7, y: 17, dir: 'left', look: 'halloway', name: HOST, script: 'ptHost' }, { id: 'ptdj', x: 15, y: 4, dir: 'down', look: 'djstal', name: DJ, script: 'ptDJ' }, { id: 'ptray', x: 22, y: 11, dir: 'left', look: 'glowray', name: 'Glowstick Ray', script: 'cavedeal' }, { id: 'ptcrabb', x: 26, y: 18, dir: 'left', look: 'crabb', name: NB, script: 'ptCrabb' });
  RIVALS.forEach((r, i) => m.npcs.push({ id: 'ptr' + i, x: FLOOR.x + 1, y: FLOOR.y, dir: 'down', look: (LOOKS as any)[r.look] ? r.look : r.alt || 'grandma', name: r.name, script: 'ptRival' }));
  SPOT.forEach(([x, y], i) => m.npcs.push({ id: 'ptd' + i, x, y, dir: 'down', look: ['raver1', 'suit', 'raver4', 'tourist', 'raver5', 'nurse', 'raver6', 'drunk', 'raver3', 'party', 'raver2', 'gymgirl', 'raver1', 'student', 'raver5', 'raver4', 'guy', 'raver6', 'nurse', 'raver3', 'raver2', 'raver1', 'zoe', 'raver4', 'raver5', 'suit', 'raver6', 'raver3'][i], nick: ['Dancer', 'Man who came with the house', 'Dancer', 'Tourist', 'Dancer', 'Night nurse', 'Somebody\'s uncle', 'Lemonade guest (1994)', 'Dancer', 'Birthday girl'][i] || 'Dancer', script: 'ptGuest' }));
  HOVER.forEach(([x, y], i) => m.npcs.push({ id: 'ptdz' + i, x, y, dir: 'down', look: ['raver5', 'madhippy', 'raver3'][i], nick: 'Somebody who forgot about gravity', script: 'ptHover' }));
  return m;
}
const cPrev = HOOKS.cityMaps;
HOOKS.cityMaps = (maps: Record<string, MapDef>) => { cPrev?.(maps); maps[GD] = garden(); for (const s of SPOTS) { const m = maps[s.map]; if (!m || s.map === 'lake') continue; m.objs = m.objs.filter(o => Math.abs(o.x - s.x) > 1 || Math.abs(o.y - s.y) > 1 || !['rock', 'bush', 'fern', 'tumble', 'cactus'].includes(o.t)); m.objs.push({ t: 'lonedoor', x: s.x, y: s.y, id: 'pt' + SPOTS.indexOf(s), shut: true } as any); } };

// ------------------------------------------------------------------ the door
const placed = (g: Game, m: string, x: number, y: number) => { const s = SPOTS.find(q => q.map === m && Math.abs(q.x - x) < 3 && Math.abs(q.y - y) < 3); return s; };
/** out again: in front of tonight's door, on the mat */
async function out(g: Game, text = '') { const s = spotOf(nightOf(g)); await g.fadeTo(1); psy.near = 0.5; g.loadMap(s.map, s.x, s.y + 1, 'down'); if (text) await g.say(text); await g.fadeTo(0); g.ui.location(g.world.def.name); }
async function enter(g: Game) {
  const first = !f(g, 'ptIn'); HOOKS.formOff?.(g); sfx.play('open'); await g.fadeTo(1); if (!f(g, 'ptBeen')) g.set('ptBeen', nightOf(g)); g.set('ptIn'); psy.start(4, 1); g.loadMap(GD, IN.x, IN.y, 'down'); await g.fadeTo(0); g.ui.location(g.world.def.name);
  if (first) { await g.wait(0.8); await g.say('(It\'s a back garden. Lawn, paddling pool, flamingos, hedge. There\'s no house on the end of it. Behind the hedge there isn\'t anything else either.)'); await g.say('Come IN, dear, you\'re letting the dark in! Wipe your feet!', HOST); await g.say('...On what?', ME); await g.say('On principle! There\'s cake, there\'s a pool, and that nice girl with the headphones is playing her song. I invited six people. In 1994.', HOST); await g.say(`Dance with the guest of honor, everybody has to. And if somebody shouts "POLICE", it isn't a game: the cellar's in the back corner.`, HOST); }
  if (!raid(g) && stamps(g) >= (CARD[f(g, 'ptGift') || 0]?.at ?? 99)) { await g.wait(0.5); await g.say('There you are! You\'ve been winning in my garden and I never gave you a card. I\'ve counted. I always count.', HOST); await gifts(g); }
}
const LOCKED = ['(A red door with a brass knob. No house. You knock. Somewhere very far away a dog barks.)', '(Locked. You walk round it. It\'s locked from that side too.)', '(The mail slot is open a crack. It smells of cake and amplifiers. Nobody\'s home. There IS no home.)', '(A note: "NOT TONIGHT, DEAR. LISTEN FOR IT.")'];
const doorPrev = SCRIPTS.obj_lonedoor;
SCRIPTS.obj_lonedoor = async (g, e) => {
  if (g.save.map === GD) { if (raid(g)) { await g.say('(There are four flashlights behind it, and somebody is reading something aloud. Not this way.)'); return; } if (await g.ask('(The door. On the other side it\'s Port Mercy.)', ['GO HOME', 'ONE MORE SONG'], undefined, 1) === 0) await out(g); return; }
  const o = g.lastObj as any, n = nightOf(g), s = spotOf(n), here = !!o && s.map === g.save.map && Math.abs(s.x - o.x) < 2 && Math.abs(s.y - o.y) < 2, lake = !String(o?.id || '').startsWith('pt');   // the old door in the lake, the one with the vials
  if (here && on(g) && !raid(g)) { const i = await g.ask(pick(['(The door is shaking in its frame, a hundred and forty times a minute. Light comes out of the keyhole, and a smell of cake.)', '(You put your hand on the wood. It\'s warm, and it\'s dancing.)']), lake ? ['GO IN', 'LOOK UNDER THE MAT', 'NOT NOW'] : ['GO IN', 'NOT NOW'], undefined, lake ? 2 : 1); if (i === 0) { await enter(g); return; } if (lake && i === 1) await doorPrev?.(g, e); return; }
  if (here && late(g) && (raid(g) || f(g, 'ptOver') === n)) { await g.say('(Police tape across a door without a house. On it, in neat handwriting: "NOISE. ALSO: WHERE IS THE HOUSE?")'); return; }
  if (lake) { await doorPrev?.(g, e); return; } await g.say(pick(LOCKED));
};
// the way out at the back
const holePrev = SCRIPTS.obj_manhole;
SCRIPTS.obj_manhole = async (g, e) => {
  if (g.save.map !== GD) { await holePrev?.(g, e); return; } if (!raid(g)) { await g.say('(A cellar hatch in the lawn. The house is gone, but the cellar has decided to stay.)'); return; }
  await g.fadeTo(1); sfx.play('land'); g.loadMap('home', 3, 4, 'down'); HOOKS.awake?.(g); await g.fadeTo(0); g.ui.location(g.world.def.name); await g.say('(You climb down, and down, and then a bit up, and out of the closet in your own hallway. Neither of you is going to mention it.)'); respect(g, 2); g.ui.toast('YOU GOT AWAY');
};

// ------------------------------------------------------------------ inside
SCRIPTS.ptHost = async g => {
  if (raid(g)) { await g.say('CELLAR, dear! Back corner! I\'ll talk to them, I\'ve got CAKE!', HOST); return; } const n = nightOf(g), r = RIVALS[rivalOf(n)];
  const i = await g.ask(pick(['Are you having a nice time? You look like you need feeding.', 'The police were here in ninety-six as well. Lovely boys. One of them still dances by the pool.', 'Shoes off in the pool, dear. Other than that there aren\'t really rules.']), ['CAKE, PLEASE', 'WHO\'S THE GUEST OF HONOR?', 'WHERE\'S THE HOUSE?', 'MY STAMPS', 'BYE'], HOST, 4);
  if (i === 0) await cake(g); else if (i === 1) { await g.say(`Tonight it's ${r.name}. Very good. Very full of themselves. Somebody should dance them down a peg, in the middle, where everybody can see.`, HOST); } else if (i === 2) await g.say(pick(['It left. It was a Tuesday. I came out to water the roses, and when I turned round there was only the door.', 'It writes sometimes. It\'s by the sea now. It\'s happier.']), HOST); else if (i === 3) { showCard(g); const q = CARD.find(c => c.at > stamps(g)); await g.say(q ? `${stamps(g)} so far. At ${q.at} you get something. Beat the guest of honor, one a night. They come to a different door every time, the devils.` : 'Full. I could draw you another circle, but it wouldn\'t mean anything.', HOST); await gifts(g); }
};
async function cake(g: Game) { const n = nightOf(g); if (f(g, 'ptAte') === n) { await g.say('You\'ve HAD cake, dear. I count.', HOST); return; } g.set('ptAte', n); HOOKS.act?.(g, g.player, 'eat', 2, 'pie'); g.heal(); g.giveAll({ koulouri: 1 }); sfx.play('success'); g.ui.toast('CREW HEALED. AND SOMETHING FOR THE ROAD'); await g.say('There. And take one with you, you\'re all elbows.', HOST); }
const tablePrev = SCRIPTS.obj_cafetable; SCRIPTS.obj_cafetable = async (g, e) => { if (g.save.map === GD) { await cake(g); return; } if (tablePrev) await tablePrev(g, e); };
SCRIPTS.ptDJ = async g => { await g.say(pick(['Same song as in the cave? It\'s the same SONG everywhere. I just bring it out for air.', 'I do weddings, funerals, mountains and gardens.', 'Don\'t touch the knob. The knob is the only thing holding the lawn up.']), DJ); };
const boothPrev = SCRIPTS.obj_booth; SCRIPTS.obj_booth = async (g, e) => { await (g.save.map === GD ? SCRIPTS.ptDJ : boothPrev)?.(g, e); };
const LINES = ['I came for lemonade.', 'If you fall off the edge you come back in through the door. Ask Keith. Keith\'s doing it again now.', 'I thought this was a bus stop.', 'The flamingos are plastic. MOST of the flamingos are plastic.', 'I\'ve never met her. Nobody has ever met her before. That\'s the magic.', 'Somebody\'s birthday! Nobody knows whose! We sang anyway!', 'I work nights. This is my night.', 'The hedge is load-bearing.'];
SCRIPTS.ptGuest = async (g, e) => { await g.say(raid(g) ? pick(['RUN!', 'I have a COURT DATE!', 'Not again! I\'m a TEACHER!']) : pick(LINES), (e?.def as any)?.nick || 'Dancer'); };
SCRIPTS.ptHover = async (g, e) => { const n = (e?.def as any)?.nick; if (raid(g)) { await g.say('I can\'t come down! I\'ve forgotten how! ...Ow. There we are.', n); return; } await g.say(pick(['Don\'t look down. I did once. There was a lawn.', 'It\'s easy. You sit down, and then you don\'t.', 'I\'m not high. You\'re low.', 'The house went by earlier. It waved.']), n); };
SCRIPTS.ptCrabb = async g => {
  const n = nightOf(g); if (raid(g)) { await g.say('I TOLD you. I have a WATCH.', NB); return; } if (f(g, 'ptLate') === n) { await g.say('I\'m giving it until the next song ends. ...It\'s the same song, isn\'t it.', NB); return; }
  await g.say('(A man in a dressing gown is standing in the hedge with a telephone. The telephone isn\'t connected to anything. Neither is the hedge.)'); const i = await g.ask('I live next door. I HAVE no next door, I have been looking for it since ninety-four, but I KNOW my rights, and it\'s after ten.', ['HERE\'S $40. GO TO BED', 'COME AND DANCE', 'CALL THEM, THEN'], NB, 2);
  if (i === 0) { if (g.save.money < 40) { await g.say('With WHAT? You have less than I have, and I have a hedge.', NB); return; } g.addMoney(-40); g.set('ptLate', n); g.coop?.persist(); await g.say('...Forty? That\'s two nights\' sleep. Three, if I skip the shouting.', NB); g.ui.toast('HE\'LL WAIT A LITTLE BEFORE HE CALLS'); }
  else if (i === 1) await g.say('I don\'t dance. (His slippers are dancing. He hasn\'t noticed, and you decide not to say anything.)', NB); else await g.say('I will. When it\'s at its best. I\'m not a monster.', NB);
};
SCRIPTS.ptRival = async (g, e) => {
  const n = nightOf(g), k = +(e?.id || 'ptr0').slice(3) || 0, r = RIVALS[k]; if (raid(g)) { await g.say('We finish this next time. RUN.', r.name); return; } if (f(g, 'ptWon') === n) { if (await g.ask(r.win, ['ONE MORE, FOR FUN', 'BYE'], r.name, 1) !== 0) return; } else if (await g.ask(pick(r.hi), ['DANCE', 'NOT YET'], r.name, 1) !== 0) return;
  const was = f(g, 'ptWon') === n, p = g.player as any, l = [[0, 0], [-2, 0], [0, 2], [-2, 2], [2, 2]].map(([a, b]) => [FLOOR.x - 1 + a, FLOOR.y + b]).find(([x, y]) => !g.world.blocked(x, y, p)) || [p.x, p.y]; p.x = p.fx = l[0]; p.y = p.fy = l[1]; p.px = p.x * T; p.py = p.y * T; p.moving = false; if (e) { e.busy = false; }
  const ok = await dance(g, Math.min(2, 1 + Math.floor((f(g, 'ptWins') || 0) / 2)), { who: r.name, need: r.need }); if (g.save.map !== GD) return; if (raid(g)) return;
  if (!ok) { await g.say(r.lose, r.name); g.ui.toast(`${Math.round(D.ok / Math.max(1, D.n) * 100)}%. YOU NEEDED ${Math.round(r.need * 100)}%`); return; }
  sfx.play('success'); thump(0.7, 0.5, 0.3); await g.say(r.win, r.name); if (was) return; g.set('ptWon', n); const w = (f(g, 'ptWins') || 0) + 1; g.set('ptWins', w); await g.say('Oh, WELL done! We had a collection. It was for the roof, but there\'s no roof.', HOST); g.addMoney(90 + Math.min(6, w) * 15); respect(g, 3); g.coop?.persist(); showCard(g, w); sfx.play('bump'); await g.say(w === 1 ? 'And give me your hand. No, the CARD. Everybody who wins gets a stamp. Keep it, dear: one, three and five are worth something.' : pick(['And your stamp, dear. Hold still, it\'s beetroot.', 'Stamp! I love this bit.', 'And a stamp. I do it harder for the nice ones.']), HOST); await gifts(g);
};

// ------------------------------------------------------------------ the card: a stamp for every guest of honor you dance down. Every player has his own, and what he got before there was a card counts too
export const CARD = [{ at: 1, name: 'Glow sticks' }, { at: 3, name: 'Mirror-ball suit' }, { at: 5, name: 'Glowing skateboard' }]; const FULL = 5, SHOW = { t: 0, n: 0 };
export const stamps = (g: Game): number => f(g, 'ptWins') || 0;
/** for the menu: how many, and what comes next */
export function cardLine(g: Game): string | null { if (!f(g, 'ptTold') && !f(g, 'ptIn') && !stamps(g)) return null; const n = stamps(g), q = CARD.find(c => c.at > n); return q ? `${n} of ${q.at}: ${q.name.toLowerCase()}` : `${n}, card full`; }
HOOKS.cardLine = cardLine;   // (pause.ts asks for it here: importing this file there would build the maps in another order, and the doors would be gone)
const showCard = (g: Game, n = 0) => { SHOW.t = 7; SHOW.n = n || stamps(g) + 1; };
const putOn = (g: Game, id: string) => { const L = g.save.party[0], b = g.save.gearBag || (g.save.gearBag = {}), s = GEAR[id].slot; L.gear = L.gear || {}; const old = L.gear[s]; if (old) b[old] = (b[old] || 0) + 1; b[id]--; L.gear[s] = id; };
/** whatever is on the card and hasn't been handed out yet */
async function gifts(g: Game) {
  for (let i = f(g, 'ptGift') || 0; i < CARD.length && stamps(g) >= CARD[i].at; i++) {
    g.set('ptGift', i + 1); showCard(g, -1); await g.say(['One stamp already! Then these are yours, dear. They were meant to last ONE night. I opened the packet in 1994.', 'Three stamps! Wait, wait, I\'ve got it in the shed. We had a mirror ball that fell down in ninety-seven. I don\'t throw things away. I SEW.', 'Five. That\'s a full card. Nobody\'s ever had a full card, I only drew five circles because I ran out of cardboard. Somebody left this in the pool. It was already glowing.'][i], HOST);
    if (i < 2) { const id = ['glowsticks', 'sk_mirror'][i], b = g.save.gearBag || (g.save.gearBag = {}); b[id] = (b[id] || 0) + 1; sfx.play('success'); g.ui.toast(`GOT: ${GEAR[id].name.toUpperCase()}`); g.coop?.persist(); if (await g.ui.choose(['PUT IT ON', 'LATER'], { cancel: 1, title: GEAR[id].name.toUpperCase() }) === 0) putOn(g, id); }
    else { const had = f(g, 'skb'); g.set('skb'); g.set('skGlow'); g.set('skDeck', 4); (g.player as any).deck = 4; sfx.play('success'); g.ui.toast(had ? 'YOUR SKATEBOARD GLOWS NOW' : 'A SKATEBOARD THAT GLOWS. {board}: ON AND OFF'); g.coop?.persist(); await g.say('It leaves a mess of light behind it. I\'ve mopped and mopped.', HOST); }
    g.coop?.persist();
  }
}

// ------------------------------------------------------------------ once a frame
const P = { sting: 0, kick: 0, dist: 99, late: 0, told: 0, raidT: 0, ev: null as Ev | null, siren: 0, seen: false, out: false };
/** how far is the open door, over the roofs of the city? */
export function away(g: Game): number { const s = spotOf(nightOf(g)), C = city(g.maps).l, a = C.get(g.save.map), b = C.get(s.map); if (!a || !b) return 999; const q = g.drive || { x: g.player.px + 8, y: g.player.py + 8 }; return Math.hypot(a.x + q.x / T - b.x - s.x - 0.5, a.y + q.y / T - b.y - s.y - 1); }
const REACH = 44, HOLD = 24;
/** whoever runs the garden: who is there tonight, when the police come, and where they walk */
function runs(g: Game, dt: number) {
  const n = nightOf(g), R = raid(g), w = g.world; if (!R) { P.ev = null; if (!on(g)) return; const won = [f(g, 'ptWon'), ...Object.values(g.coop?.s.camp.players || {}).map((p: any) => p.flags?.ptWon)].includes(n); P.late = won ? P.late + dt : 0; if (P.late > (f(g, 'ptLate') === n ? 150 : 70) || g.hour >= 4.6 && g.hour < 5) { g.set('ptRaid', [n, g.save.time]); g.coop?.persist(); P.late = 0; } return; }
  if (!P.ev) { const c = [0, 1].map(i => { const q = makeEnt('ptcop' + i, IN.x + i, IN.y + 1, 'up', LOOKS.cop, { id: 'ptcop' + i, x: IN.x + i, y: IN.y + 1, dir: 'up', look: 'cop', script: 'ptCop', name: 'Officer', wander: 0 } as any) as E; q.hidden = true; w.ents.push(q); return q; }); P.ev = ev(g, n, 'raid', { a: c[0], b: c[1] }, 'come'); bark(g, HOST, 'It\'s the POLICE! Cellar, dears! Back corner! Take the CAKE!'); }
  const V = P.ev; V.t += dt; for (const q of w.ents as E[]) { if (q.hidden || !/^pt(d|r\d)/.test(q.id)) continue; q.emote = null; if (!q.rt && !q.moving) { if (Math.hypot(q.x - HATCH.x, q.y - HATCH.y) < 1.9 || q.lost > 6) { q.hidden = true; continue; } q.lost = (q.lost || 0) + 1; send(V, q, HATCH.x - 1, HATCH.y); } stride(V, q, 4.6 + (q.home?.x || 0) % 4 * 0.35); }
  for (const c of Object.values(V.who)) { if (V.t < 5) continue; if (c.hidden) { c.hidden = false; c.busy = false; bark(g, 'Officer', c === V.who.a ? 'NOBODY MOVE! Whose garden is this? WHERE is this?' : 'Sir, there\'s no house, sir!'); } come(g, V, c, c === V.who.a ? 3.9 : 3.4, dt); } if (V.t > HOLD + 8) { g.set('ptOver', n); g.coop?.persist(); w.ents = w.ents.filter(q => !q.id.startsWith('ptcop')); P.ev = null; }
}
SCRIPTS.ptCop = async g => { await g.say('Sir, I\'m going to need you to step out of the garden and into... is that SPACE?', 'Officer'); };
const calm = (g: Game) => !g.busy && g.scene === 'world' && !g.cine && g.fade === 0 && !g.ui.active && !g.pause;
async function busted(g: Game) { sfx.play('hit'); const c = Math.min(60, g.save.money); await g.say(pick(['Dancing without a house. That\'s a new one. Sixty dollars.', 'Name? Address? ...The DOOR\'s address, then. Sixty dollars.']), 'Officer'); g.addMoney(-c); await out(g, '(They put you out like a cat. Behind you the door locks itself, and the bass stops in the middle of a bar.)'); }
const tick = (g: Game, dt = 1 / 60) => {
  if (g.scene === 'title') return; const n = nightOf(g), m = g.save.map, open = on(g), R = raid(g); (psy as any).held = false;
  if (m === GD) {
    (psy as any).held = true; if (!psy.on || psy.near < 1) psy.start(4, 1); psy.near = 1; if (!D.on) psy.layers = 4; psy.quiet += ((R ? 0.85 : g.ui.active && !D.on ? 0.7 : 0) - psy.quiet) * 0.1; const own = !g.coop?.pics, k = rivalOf(n);
    if (own) { for (const e of g.world.ents as E[]) { if (e.id.startsWith('ptr') && e.id !== 'ptray') { if (!R) e.hidden = +e.id.slice(3) !== k; } if (e.id.startsWith('ptdz')) { const i = +e.id.slice(4); e.z = e.zFrom = R || e.hidden ? 0 : 0.95 + 0.3 * Math.sin(psy.beat * 0.3927 + i * 2.1); if (!R && !e.hidden && !e.busy) { if (e.emote?.id !== 'lotus') e.emote = { id: 'lotus', t: 0, dur: 1, end: 0 } as any; e.emote!.t = 1 + psy.beat * BEAT * 0.5; } continue; }
      if (e.hidden || e.moving || R || e.busy || !/^pt(d|r)\d/.test(e.id)) continue; const i = +e.id.slice(3) || 0, all = Math.floor(psy.beat / 16) % 4, id = D.on ? (g.player as any).emote?.id || 'twostep' : all === 1 ? 'cheer' : all === 3 ? 'robot' : ['twostep', 'cheer', 'twostep', 'robot', 'clap', 'twostep', 'flex'][i % 7]; if (!e.emote || e.emote.id !== id) e.emote = { id, t: 0, dur: 1, end: 0 } as any; e.emote!.t = !D.on && all % 2 ? psy.beat * BEAT : psy.beat * BEAT * (0.8 + (i % 3) * 0.2) + i * 0.6;   // sixteen beats each for himself, sixteen beats all together
      } runs(g, dt); }
    if (R) { P.raidT += dt; if ((P.siren -= dt) <= 0) { P.siren = 1.5; sfx.play('siren' as any, 0.5); } if (calm(g)) { const c = (g.world.ents as E[]).find(e => e.id.startsWith('ptcop') && !e.hidden && Math.hypot(e.px - g.player.px, e.py - g.player.py) < 15); if (c || P.raidT > HOLD + 6) { P.raidT = 0; void g.runScript(() => busted(g), 'must' as any); } } } else { P.raidT = 0; if (!open && calm(g)) void g.runScript(() => out(g, '(The song ends. It really does. The birds start, and the door is already holding itself open for you.)'), 'must' as any); }
    return;
  }
  P.raidT = 0; for (const o of g.world.def.objs as any[]) if (o.t === 'lonedoor' && o.id !== 'door') { const s = spotOf(n); o.shut = !(open && !R && s.map === m && s.x === o.x && s.y === o.y); }
  if (!open || R || g.world.def.indoor || (g.world.def as any).dream || (g.world.def as any).sewer || m === 'mountain') { P.dist = 999; return; }
  if (f(g, 'ptTold') !== n && calm(g) && !g.drive && g.wanted < 1 && !g.chase && !g.watch && g.hour >= 21 && f(g, 'ptBeen') !== n) { g.set('ptTold', n); sfx.play('open'); g.ui.toast('TONIGHT. FOLLOW THE BASS'); g.ui.bark('NO NUMBER (SMS)', `"${spotOf(n).hint}."`); }
  P.dist = away(g); const k = 1 - P.dist / REACH; if (k <= 0) return; if (g.busy && !psy.on) return; (psy as any).held = true; if (!psy.on) psy.start(4, 0); psy.layers = 4; psy.near = Math.min(0.92, 0.03 + 0.85 * k * k); psy.quiet = 0;
};
const tkPrev = HOOKS.tick; HOOKS.tick = (g: Game, dt = 1 / 60) => { tick(g, dt); return tkPrev ? tkPrev(g, dt) : undefined; };
(HOOKS.own = HOOKS.own || []).push((g: Game, dt: number) => { tick(g, dt); return undefined; });

// ------------------------------------------------------------------ on the screen: a few bars that jump, the nearer the more of them; and the way to the cellar
let cardAt = 0;
function drawCard(g: Game, hi: Hi) {
  const now = performance.now() / 1000, dt = Math.min(0.1, now - cardAt); cardAt = now; if (SHOW.t <= 0) return; SHOW.t -= dt; const u = 7 - SHOW.t, a = Math.min(1, u * 5, SHOW.t * 3), n = stamps(g), w = 172, h = 58, x = LW / 2 - w / 2, y = 26 - (1 - a) * 8;
  hi.vec(c => { c.globalAlpha = a; c.save(); c.translate(LW / 2, y + h / 2); c.rotate(-0.018); c.translate(-LW / 2, -y - h / 2); c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.roundRect(x + 2, y + 3, w, h, 4); c.fill(); c.fillStyle = '#f3e9d2'; c.beginPath(); c.roundRect(x, y, w, h, 4); c.fill(); c.strokeStyle = '#b8342c'; c.lineWidth = 0.9; c.beginPath(); c.roundRect(x + 2.5, y + 2.5, w - 5, h - 5, 2.5); c.stroke();
    for (let i = 0; i < FULL; i++) { const X = x + 22 + i * 32, Y = y + 29, on = i < n, gift = CARD.find(q => q.at === i + 1); c.save(); c.translate(X, Y); c.strokeStyle = gift ? '#b8342c' : 'rgba(120,96,70,0.6)'; c.lineWidth = gift ? 1 : 0.6; if (!on) c.setLineDash([1.6, 1.4]); c.beginPath(); c.arc(0, 0, 10, 0, 7); c.stroke(); c.setLineDash([]);
      if (on) { const fresh = i === SHOW.n - 1, k = fresh ? Math.max(0, Math.min(1, (u - 0.45) * 6)) : 1; if (k > 0) { c.globalAlpha = a * k; c.rotate((i * 37 % 11 - 5) * 0.06); c.scale(2.2 - 1.2 * k, 2.2 - 1.2 * k); c.fillStyle = '#b8342c'; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.fillStyle = '#f3e9d2'; c.fillRect(-3.4, -6, 6.8, 11.5); c.fillStyle = '#b8342c'; c.fillRect(-2.5, -5.1, 5, 9.8); c.fillStyle = '#f3e9d2'; c.beginPath(); c.arc(1.4, 0.2, 0.75, 0, 7); c.fill(); } } c.restore(); } c.restore(); c.globalAlpha = 1; });
  if (a < 0.6) return; hi.text(LW / 2, y + 5.5, 'THE HOUSE THAT LEFT', '#b8342c', 's', 'center', undefined, undefined, 900); for (const q of CARD) hi.text(x + 22 + (q.at - 1) * 32, y + 43.5, q.name.split(' ').slice(-1)[0], n >= q.at ? '#b8342c' : '#7a6248', 'xs', 'center', undefined, undefined, 800);
}
const ovPrev = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => {
  ovPrev?.(g, hi); if (g.scene !== 'world' || g.cine || g.pause) return; const R = raid(g); drawCard(g, hi);
  if (g.save.map === GD && R) { const s = Math.max(0, Math.ceil(HOLD - P.raidT)), w = 118, x = LW / 2 - w / 2; if (!g.busy) { panel(hi, x, 30, w, 20, { r: 6 }); const dx = HATCH.x - g.player.x, dy = HATCH.y - g.player.y; hi.text(LW / 2, 37, `THE CELLAR  ${s}`, Math.floor(g.clock * 4) % 2 ? UI_C.red : UI_C.text, 'd', 'center', undefined, undefined, 900); hi.vec(c => { c.save(); c.translate(x + w + 12, 40); c.rotate(Math.atan2(dy, dx)); c.fillStyle = UI_C.accent; c.beginPath(); c.moveTo(8, 0); c.lineTo(-5, -6); c.lineTo(-2, 0); c.lineTo(-5, 6); c.closePath(); c.fill(); c.restore(); }); } return; }
  if (g.busy || P.dist >= REACH || !psy.on || !(psy as any).held || g.save.map === GD) return; const u = 1 - P.dist / REACH, b = psy.beat, kick = (1 - b % 1) ** 2, x = 9, y = LH - 66;
  hi.vec(c => { for (let i = 0; i < 9; i++) { const lit = u * 9 > i, h = lit ? 2.5 + (3 + i * 0.5) * (0.35 + 0.65 * kick * (0.6 + 0.4 * Math.sin(i * 2.1 + Math.floor(b) * 1.7))) : 1.4; c.fillStyle = lit ? i > 6 ? '#ff5aa8' : i > 3 ? '#b07aff' : '#5ad8ff' : ink(0.25); c.fillRect(x + i * 4.2, y - h, 2.9, h); } });
};
(window as any).__party = { P, CARD, SHOW, stamps, gifts, showCard, cardLine, SPOTS, spotOf, nightOf, isNight, on, raid, away, GD, HATCH, get red() { const g = (window as any).game; return !!g && g.save.map === GD && !!raid(g); } };
