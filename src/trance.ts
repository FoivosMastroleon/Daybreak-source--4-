// THE MAD HIPPY, a door in Mount Mercy that a bass line comes out of, and INSIDE THE MOUNTAIN: a gathering in the Echo Cave,
// three rounds of dancing to wake it up, two undercover agents in tie-dye, and Hoffman's Sceptre. The music is psy.ts.
import { HOOKS, SCRIPTS } from './story';
import { JOBS, jobState, startJob, finishJob, L } from './story3';
import { LOOKS, ARCH } from './data';
import { PEOPLE } from './people';
import { input, T, LW, LH } from './core';
import { room } from './maps';
import { activity, together, progress, mineToDo, waitingFor } from './together';
import { sfx } from './sfx';
import { psy, BEAT } from './psy';
import { score as songs } from './songs';
import { Hi, UI_C, slant } from './ui';
import { ink } from './kit';
import { at, clear, f, ME, pick, reg, wield } from './rasta';
import type { Game } from './game';
import type { MapDef } from './maps';

const M = 'mountain', CV = 'cave', HP = 'Mad Hippy', DJ = 'DJ Stalactite', RAY = 'Glowstick Ray';
reg('cavemouth', 4, 3, true, '#3a3440', (_o, W, H) => [[0, 0, W, H - 14], [-12, -12, 12, 14], [W - 12, -12, W + 10, 14], [-4, 12, 14, H - 15], [W - 14, 12, W + 4, H - 15], [2, H - 15, 15, H - 11], [W - 15, H - 15, W - 2, H - 11]]); reg('mandala', 4, 1, false, '#b050ff'); reg('lasers', 1, 1, false, '#ffffff'); reg('webs', 3, 2, false, '#ff70d0');
// the furniture of the cave (r3d/grotto.ts)
reg('grotpool', 3, 3, true, '#2ad0e0', (_o, W, H) => [[0, 11, W + 1, H - 6], [9, 4, W - 9, H - 1]]); reg('booth', 2, 1, true, '#2c2440', (_o, W) => [[-4, 3, W + 4, 15]]); reg('stack', 1, 1, true, '#3c2a4c', () => [[1, 2, 15, 13]]); reg('tent', 2, 2, true, '#e8604a', (_o, W, H) => [[1, 8, W - 1, H - 4], [5, 3, W - 5, H - 1]]); reg('chaistall', 2, 1, true, '#7a5236'); reg('roundrug', 4, 3, false, '#7a1e4a'); reg('teatable', 1, 1, true, '#5a3826', () => [[2, 3, 14, 13]]);
reg('drums', 1, 1, true, '#a8482a', () => [[2, 3, 14, 14]]); reg('geode', 1, 1, true, '#8a5c86', () => [[-3, 5, 20, 15], [0, 1, 16, 16]]); reg('orrery', 1, 1, true, '#d0a050', () => [[3, 3, 13, 13]]); reg('lightstone', 1, 1, true, '#8078a8', () => [[3, 4, 13, 12]]); reg('dripstone', 1, 1, true, '#5a5064', () => [[3, 3, 13, 13]]);
reg('totem', 1, 1, true, '#ff4a9a', () => [[2, 3, 14, 14]]); reg('pedestal', 1, 1, true, '#5a5064', () => [[3, 3, 13, 13]]); reg('stalag', 1, 1, true, '#5a5064', () => [[3, 3, 13, 13]]);

// ------------------------------------------------------------------ who's who
const TD = { kind: 'tee', color: '#ffffff', pattern: 'tiedye' }, D0 = { skin: '#f0c8a4', style: 'long', shirt: '#e070a0', pants: '#5a4a7a', shoes: '#c89a6a' };
Object.assign(LOOKS, {
  madhippy: { skin: '#e8b890', hair: '#f0ece2', style: 'long', shirt: '#d84ac8', pants: '#5a7aa8', shoes: '#d8a878', beard: true, glasses: true, shades: '#ff5aa8', chain: true, x3: { top: { ...TD, chain: true, long: true }, glasses: '#ff5aa8', longBeard: true, height: 1.07, bulk: 0.94, lids: 0.24, brows: -0.16, mouth: 'smile', nose: 1.35 } },
  djstal: { skin: '#8a5a3a', hair: '#1a1410', style: 'cap', cap: '#7a3ad8', beanie: true, shirt: '#1a1a24', hood: '#7a3ad8', pants: '#1e1e28', shoes: '#30ffd0', shades: '#30ffd0' },
  raver1: { ...D0, female: true, hair: '#e04a8a', x3: { top: TD, glasses: '#ffd23a' } }, raver2: { ...D0, hair: '#3a2a1a', beard: true, style: 'long', x3: { top: { kind: 'tee', color: '#f07a2a' }, hairStyle: 'locs' } }, raver3: { ...D0, female: true, skin: '#8a5a3c', hair: '#1a1210', style: 'curly', shirt: '#30c8a0', pants: '#e8a030' },
  raver4: { ...D0, hair: '#40c0e0', style: 'short', x3: { top: { kind: 'jacket', color: '#8a3ad8', inner: '#c8ff40' }, glasses: '#1a1a1a' } }, raver5: { ...D0, female: true, hair: '#f0d890', shirt: '#ff70c0', x3: { top: { ...TD } } }, raver6: { ...D0, style: 'bald', skin: '#c08a60', beard: true, hair: '#6a4a2a', x3: { top: { kind: 'tee', color: '#c8ff40' }, bulk: 1.3, belly: true } },
  glowray: { ...D0, skin: '#c08a60', hair: '#40e0ff', style: 'short', shirt: '#1a1a24', pants: '#2a2a34', shoes: '#ff5aa8', x3: { top: { kind: 'jacket', color: '#ff5aa8', inner: '#c8ff40' }, glasses: '#40e0ff', height: 1.04, mouth: 'smile' } },
  narcA: { skin: '#eac09a', hair: '#3a2a1e', style: 'buzz', shirt: '#ffffff', pants: '#1a1c22', shoes: '#0a0a0c', mustache: true, glasses: true, shades: '#0e0e12', x3: { top: TD, bulk: 1.3, jaw: 0.85, mouth: 'flat', bandana: '#d8302a' } }, narcB: { skin: '#f0caa8', hair: '#c8a878', style: 'buzz', shirt: '#ffffff', pants: '#1a1c22', shoes: '#0a0a0c', glasses: true, shades: '#0e0e12', x3: { top: TD, bulk: 1.2, jaw: 0.8, mouth: 'flat' } },
} as any);
ARCH.narc = { name: 'AGENT', type: 'MUSCLE', base: { hp: 58, atk: 58, def: 56, spd: 56 }, xp: 60, learn: [[1, 'punch']], look: LOOKS.narcB, recruit: 0, weapon: 'club', ai: 'melee' } as any;
ARCH.agentdaisy = { name: 'AGENT DAISY', type: 'MUSCLE', base: { hp: 74, atk: 70, def: 64, spd: 60 }, xp: 160, learn: [[1, 'punch']], look: LOOKS.narcA, recruit: 0, weapon: 'knuckles', ai: 'melee', boss: 2.4 } as any;
PEOPLE.push({ key: 'madhippy', name: 'THE MAD HIPPY', look: 'madhippy', role: 'Chemist. Cyclist. Late.', color: '#d84ac8', names: ['MAD HIPPY'], traits: [
  'Leopold Finch, seventy-four. Borrowed a bicycle from a colleague called Hoffman one afternoon in the seventies, and has not finished the ride.',
  'Knows eleven languages. Three of them are only spoken by him.', 'Has never been lost. Places have been lost around him.', 'Barefoot since 1982. Says shoes are a rumor.'] },
{ key: 'djstal', name: 'DJ STALACTITE', look: 'djstal', role: 'Resident of the Echo Cave.', color: '#30ffd0', names: ['DJ STALACTITE'], had: g => !!g.flag('trIn'), traits: [
  'Hangs from the ceiling of the scene, says her biography. She wrote it.', 'Hasn\'t played a break since March. The song isn\'t finished.'] },
{ key: 'glowray', name: 'GLOWSTICK RAY', look: 'glowray', role: 'Sells happiness. No refunds on Tuesdays.', color: '#ff5aa8', names: ['GLOWSTICK RAY'], had: g => !!g.flag('trIn'), traits: [
  'Raymond Pruitt, forty-one. Used to sell insurance. Says it\'s the same job with better music.', 'Hugs every customer. Some of them twice, by accident.'] },
{ key: 'daisy', name: 'AGENT DAISY', look: 'narcA', role: 'Undercover. Extremely.', color: '#d8302a', names: ['AGENT DAISY', 'DAISY'], had: g => !!g.flag('trNarc'), traits: [
  'Bureau of Unlicensed Perception. Eleven years undercover, ten of them at the wrong festival.', 'Practices saying "groovy" in the car.'] });

// ------------------------------------------------------------------ the places
/** where the dancers stand: a ring on the floor, and further out when there's trouble */
const C = { x: 14, y: 12.4 }, RING = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * 6.283 + 0.25; return { x: Math.round(C.x + Math.cos(a) * 5.6), y: Math.round(C.y + Math.sin(a) * 3.6), X: Math.round(C.x + Math.cos(a) * 9.2), Y: Math.round(C.y + Math.sin(a) * 6) }; });
function cave(): MapDef {
  const W = 28, H = 22, m = room(CV, 'THE ECHO CAVE', W, H, 'd', '#4a4058', 13, { x: 0, y: 0 }, M) as any, inside = (x: number, y: number) => { const a = Math.atan2(y - 11.5, x - 13.5), k = 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 9); return ((x - 13.5) / 12.2) ** 2 + ((y - 11.6) / 8.1) ** 2 < k || ((x === 13 || x === 14) && y > 15 && y < H); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m.ground[y][x] = inside(x, y) ? (Math.hypot((x - 13.5) / 1.5, y - 12.4) < 4.3 ? 'p' : 'd') : 'W';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m.ground[y][x] === 'W') { let near = false; for (let j = -2; j <= 2 && !near; j++) for (let i = -2; i <= 2; i++) { const c = m.ground[y + j]?.[x + i]; if (c === 'd' || c === 'p') { near = true; break; } } if (!near) m.ground[y][x] = 'X'; }
  const o = (t: string, x: number, y: number, e: any = {}) => m.objs.push({ t, x, y, ...e });
  // the stage; the dance; the water; the fire; tea and cushions; the way in. RING and the crowd's places (X, Y) stay free
  o('mandala', 12, 4); o('lasers', 14, 4); o('booth', 13, 5, { id: 'booth' }); o('stack', 10, 5); o('stack', 9, 6, { v: 1 }); o('stack', 17, 5); o('stack', 18, 6, { v: 1 }); o('totem', 5, 10, { id: 't0', v: 0 }); o('totem', 22, 10, { id: 't1', v: 1 }); o('totem', 7, 17, { id: 't2', v: 2 }); o('pedestal', 14, 8, { id: 'ped' }); o('webs', 19, 7, { v: 1 });
  o('grotpool', 5, 5); o('geode', 20, 5); o('orrery', 23, 8); o('campfire', 4, 13); o('log', 4, 14); o('drums', 3, 11); o('tent', 4, 16); o('chaistall', 23, 12); o('roundrug', 18, 15); o('teatable', 20, 16); o('beanbag', 19, 17); o('beanbag', 22, 16); o('lavalamp', 20, 18); o('lightstone', 11, 18); o('lightstone', 16, 18, { v: 1 });
  for (const [x, y] of [[3, 9], [25, 14], [9, 18], [3, 15]]) if ('dp'.includes(m.ground[y][x])) o('dripstone', x, y);
  m.warps = [13, 14].map(x => ({ x, y: H - 1, dir: 'down', to: M, tx: 41, ty: 35, face: 'down' })); m.mood = 'cave'; m.mat = undefined; m.high = 0; m.views = [{ x: 14, y: 12, r: 14, d: 27, up: 2 }];
  const busy = (x: number, y: number) => m.objs.some((q: any) => q.t !== 'webs' && q.x === x && q.y === y) || !'dp'.includes(m.ground[y]?.[x] || 'X');
  RING.forEach((r, i) => { if (busy(r.x, r.y)) return; m.npcs.push({ id: 'rave' + i, x: r.x, y: r.y, dir: 'down', look: 'raver' + (1 + i % 6), nick: ['Dancer', 'Elf (accountant)', 'Dancer', 'Man from another party', 'Dancer', 'Somebody\'s uncle'][i % 6], script: 'trDancer' }); });
  m.npcs.push({ id: 'djstal', x: 13, y: 4, dir: 'down', look: 'djstal', name: DJ, script: 'trDJ' }, { id: 'madhippy2', x: 17, y: 9, dir: 'down', look: 'madhippy', name: HP, script: 'madhippy', showIf: 'trIn' }, { id: 'chai', x: 22, y: 13, dir: 'left', look: 'raver3', name: 'Chai lady', script: 'trChai' }, { id: 'glowray', x: 8, y: 7, dir: 'down', look: 'glowray', name: RAY, script: 'cavedeal' },
    { id: 'narc0', x: 9, y: 9, dir: 'right', look: 'narcA', name: 'Totally a hippie', script: 'trNarc', showIf: 'trIn', hideIf: 'trDone' }, { id: 'narc1', x: 8, y: 10, dir: 'right', look: 'narcB', name: 'Also a hippie', script: 'trNarc', showIf: 'trIn', hideIf: 'trDone' });
  return m;
}
const cPrev = HOOKS.cityMaps;
HOOKS.cityMaps = (maps: Record<string, MapDef>) => {
  cPrev?.(maps); const m = maps[M]; if (!m) return; const cut = (x0: number, y0: number, x1: number, y1: number) => { m.objs = m.objs.filter(o => { const big = o.t === 'pine' || o.t === 'tree' || o.t === 'boulder' ? 2 : 1; return o.x + big <= x0 || o.x >= x1 || o.y + big <= y0 || o.y >= y1; }); };
  // the door: in the south-east side of the hill, with a bit of trodden ground in front. His camp: by the trail
  cut(38, 29, 46, 38); cut(36, 41, 45, 47); for (let y = 34; y < 38; y++) for (let x = 40; x < 44; x++) m.ground[y][x] = 'd'; m.objs.push({ t: 'cavemouth', x: 40, y: 31, id: 'mouth' } as any, { t: 'campfire', x: 40, y: 44 } as any, { t: 'log', x: 38, y: 44, v: 1 } as any, { t: 'log', x: 41, y: 45 } as any, { t: 'prayerflags', x: 38, y: 42, v: 1 } as any, { t: 'yogamat', x: 42, y: 43, v: 2 } as any);
  m.npcs.push({ id: 'madhippy', x: 40, y: 42, dir: 'down', look: 'madhippy', name: HP, script: 'madhippy', hideIf: 'trIn' } as any, { id: 'gary', x: 44, y: 35, dir: 'left', look: 'bodyguard', name: 'Gary', script: 'trGary' } as any);
  (m as any).views = [...((m as any).views || []), { x: 42, y: 35, r: 5, d: 27, up: 2.5 }]; maps[CV] = cave();
};

// ------------------------------------------------------------------ the job
JOBS.push({ id: 'trance', title: 'Inside the Mountain', giver: 'madhippy', where: 'the Mad Hippy, at a campfire on the slopes of Mount Mercy. Take the bus', avail: (g: Game) => !!f(g, 'ch2Start'),
  line: (g: Game) => !f(g, 'trPass') ? 'Get past Gary at the cave door on Mount Mercy.' : g.save.map !== CV ? 'Go into the cave on Mount Mercy.' : (f(g, 'trD') || 0) < 3 ? (n => g.coop && !mineToDo(g, 'trD' + n) && waitingFor(g, 'trD' + n) ? `You\'ve danced this one. ${waitingFor(g, 'trD' + n)} still has to (${n}/3).` : `Talk to DJ Stalactite and dance the cave awake (${n}/3).`)(f(g, 'trD') || 0) : 'Two "hippies" want the sceptre. Talk to them.',
  target: (g: Game) => g.save.map === CV ? ((f(g, 'trD') || 0) < 3 ? { map: CV, x: 13, y: 6 } : { map: CV, x: 9, y: 9 }) : g.save.map === M ? { map: M, x: 41, y: 34 } : (b => b ? { map: g.save.map, x: b.x, y: b.y } : at(g, 'xaravgi', 'kioskman'))((g.world.def as any).bus) } as any);
HOOKS.jobsTotal = JOBS.length;

const RIDDLE = ['I invented a color once. I had to give it back.', 'Time is a flat circle. I had it pumped up.', 'You have a lovely aura. It\'s on backwards, but it\'s lovely.', 'Hoffman said, "Leopold, have you got my bicycle?" I said, "Hoffman, who has ANYTHING?"', 'I talked to God. He was on hold.', 'I used to be afraid of the dark. Then we were introduced.'];
const HAVE = (g: Game) => (g.save.gearBag?.sceptre || 0) > 0;
SCRIPTS.madhippy = async g => {
  const st = jobState(g, 'trance');
  if (f(g, 'trDone')) {
    const i = await g.ask(pick(['There you are! Or there you were. Hold still, it\'s hard to tell.', 'Is it a fish at the moment? It\'s usually a fish on Tuesdays.', 'The mountain says you owe it a dance. No, wait. The mountain says YOU ARE a dance. Bad line.']), ['HOW DOES IT WORK AGAIN?', 'JUST TALK', 'ANYTHING FOR THE ROAD?', 'BYE'], HP, 3);
    if (i === 2) { await g.say(pick(['For the road? It IS the road. It comes in a little vial, and it\'s over before the kettle boils.', 'The Committee sends its regards. They asked if you\'re eating properly.']), HP); await g.shop(['dmt'], HP); return; }
    if (i === 0) { await g.say('It doesn\'t WORK. It never had a job. It hits people, and it\'s something else every two seconds, so they never know what hit them. That\'s half the fun and all of the evidence.', HP); await g.say('{art1}: the little squares. Whoever they stick to forgets who he came with, and goes for his own friends. The last one just dances. {art2}: the kaleidoscope. Everybody around you turns into something. I stopped guessing what.', HP); if (HAVE(g) && await g.ask('You put it in a BAG? With THINGS?', ['TAKE IT OUT', 'LATER'], HP, 1) === 0) { wield(g, 'sceptre'); g.ui.toast('YOU\'RE HOLDING HOFFMAN\'S SCEPTRE'); } } else if (i === 1) await g.say(pick(RIDDLE), HP); return;
  }
  if (!f(g, 'ch2Start')) { await g.say(pick(RIDDLE), HP); return; }
  if (!st) {
    songs.moment('losing', M, 700);   // from the first word, from inside the mountain; it opens up when you put your ear to the stone
    await g.say('(An old man in every color at once is holding a stone to his ear.)'); await g.say('Shh. It\'s for you.', HP); await g.say('It\'s a stone.', ME); await g.say('It SAYS it\'s a stone. ...Put your ear on it. What do you hear?', HP); songs.open(); psy.start(1, 0.3); await g.wait(2.2);
    await g.say('...Is that a bass line?', ME); await g.say('One hundred and forty beats a minute. It\'s coming from inside the mountain. They\'ve got a gathering in the Echo Cave. It started in 1997 and nobody\'s found a good moment to leave.', HP);
    await g.say('Leopold Finch. Chemist. They call me the Mad Hippy, but I\'m not a hippy, I own a tie. A long time ago I borrowed something from a colleague. Hoffman. Lovely man, rode a bicycle like it was falling. A sceptre. I put it somewhere safe.', HP); await g.say('Where?', ME);
    await g.say('In the cave. In the FLOOR of the cave. It only comes up when the whole room dances at the same time, and lately they\'ve all been dancing at different times. Standing next to each other! It\'s heartbreaking. It\'s like a bus stop.', HP);
    if (await g.ask('You\'ve got two feet, I counted. Go in and wake them up, and it\'s yours. I\'m too old to carry something that\'s sometimes a cactus.', ['I\'M IN', 'I DON\'T DANCE'], HP, 1) !== 0) { psy.stop(); await g.say('Everybody dances. Some people do it so slowly they call it sitting.', HP); return; }
    startJob(g, 'trance'); await g.say('The door\'s up the trail, round the side of the hill. Gary will ask you for the password. There ISN\'T one. Don\'t let him know that you know.', HP); await g.say('...Then what do I say?', ME); await g.say('Exactly.', HP); return;
  }
  if (g.save.map === CV) { const n = f(g, 'trD') || 0; await g.say(n < 3 ? pick(['Look at them. Forty people, forty dances. Talk to the lady with the green eyes, up there. She\'s driving.', 'I came in after you. Or before. Gary was asleep, or I was.', 'When the faces open their eyes, you\'re doing it right. When they close them, try the other foot.']) : 'It\'s UP! Look at it! And look at those two over there. Did you ever see anybody clap on one and three?', HP); return; }
  await g.say(pick(['Round the side of the hill. Follow your knees, they\'re already nodding.', 'Remember: there\'s no password. Say it with confidence, but don\'t say it.']), HP);
};
SCRIPTS.trGary = async g => {
  if (f(g, 'trDone')) { await g.say(pick(['Go on in. You\'re on the list. There\'s no list.', 'Nine years on this door. Never been inside. I\'m told it\'s loud.']), 'Gary'); return; }
  if (!jobState(g, 'trance')) { await g.say(pick(['Private cave.', 'Nothing to see here, sir. It\'s a cave. It\'s dark. (The cave says: WUB.)']), 'Gary'); return; }
  if (f(g, 'trPass')) { await g.say('You\'re good. Mind your head, and everybody else\'s.', 'Gary'); return; }
  const i = await g.ask('Password.', ['SWORDFISH', 'THERE ISN\'T ONE', 'LEOPOLD SENT ME'], 'Gary', 0);
  if (i === 1) { await g.say('...', 'Gary'); await g.say('Nine years. NINE YEARS I\'ve been asking. You\'re the first one who... You know what they say to me? They say "swordfish". Every night. Forty times. Swordfish.', 'Gary'); g.set('trPass'); sfx.play('success'); g.ui.toast('GARY LETS YOU IN'); await g.say('Go in. Before I hug you.', 'Gary'); }
  else await g.say(i === 0 ? 'Swordfish. Sure. Everybody\'s so original. No.' : 'Leopold sends everybody. Last week he sent a goat. Password.', 'Gary');
};
SCRIPTS.obj_cavemouth = async g => {
  if (!f(g, 'trPass')) { await g.say(jobState(g, 'trance') ? '(A crack in the mountain, painted pink. Gary clears his throat, which sounds like the door closing.)' : '(A crack in the mountain. Somebody painted a spiral next to it. A very low note comes out, politely.)'); return; }
  const first = !f(g, 'trIn'); HOOKS.formOff?.(g); sfx.play('whisper'); await g.fadeTo(1); if (first) { g.set('trIn'); g.refreshNpcs(); } psy.start((f(g, 'trD') || 0) + (f(g, 'trDone') ? 1 : 0), 0.6); if (first) await g.say('(You go in sideways. Then down. The wall is warm, and it\'s humming in E.)'); g.loadMap(CV, 13, 18, 'up'); await g.fadeTo(0); g.ui.location(g.world.def.name);
  if (first) { await g.wait(1); await g.say('(The mountain is hollow. Somebody has filled it with light. Forty people are dancing, and no two of them to the same thing.)'); await g.say('...Mom was right about the bus.', ME); }
};
const DANCER = ['I\'m not dancing. This is my knee.', 'Is it still Saturday? Which one?', 'I came for a hike in 2011.', 'You\'re so real. You\'re the realest one. Sorry, I was talking to the speaker.', 'The chai is free, the hugs are free, the parking is eleven dollars.', 'I do taxes. But in HERE I do taxes barefoot.', 'Every song is the same song. That\'s the good news.', 'Don\'t look at the wheel for too long. Or do. I did. Hi.'];
SCRIPTS.trDancer = async (g, e) => { await g.say(pick(DANCER), (e?.def as any)?.nick || 'Dancer'); };
SCRIPTS.trChai = async g => { const i = await g.ask(pick(['Chai? It\'s got everything in it. I stopped asking.', 'You\'re dehydrated, sweetheart. I can hear it.']), ['WATER, PLEASE (HEAL)', 'WHO ARE THOSE TWO?', 'BYE'], 'Chai lady', 2); if (i === 0) { g.heal(); sfx.play('success'); g.ui.toast('CREW HEALED. DRINK WATER, PEOPLE'); } else if (i === 1) await g.say(f(g, 'trDone') ? 'They went home. One of them left his tie-dye on. I think he meant it, in the end.' : 'The ones with the earpieces? They asked me for "one illegal, please". I gave them a cookie.', 'Chai lady'); };
SCRIPTS.cavedeal = async g => {
  const first = !f(g, 'rayMet'); if (first) { g.set('rayMet'); await g.say('Welcome, welcome. Can I hug you? Too late. Ray. They call me Glowstick Ray.', RAY); await g.say('I\'ve got the crystals and I\'ve got the ducks. Crystals, you love everybody. Ducks, your feet love everybody. Drink water. Sit down sometimes. And don\'t plan anything for Tuesday.', RAY); }
  else await g.say(pick(['My friend! You ARE my friend. Same as last time, or are we feeling brave?', 'The ducks are fresh. The ducks are always fresh. They\'re ducks.', 'Two guys in sunglasses asked me for a receipt. I gave them a hug. One of them cried.', 'You look like a Tuesday. Let\'s fix that, and then not talk about the next one.', 'Ask the chai lady for water. I mean it. That part isn\'t a joke.']), RAY);
  const l = ['mdma', 'ecstasy', 'kalizoap', 'lsd']; if (HOOKS.deal) await HOOKS.deal(g, RAY, l); else await g.shop(l, RAY);
};
SCRIPTS.obj_totem = async g => { await g.say((g.lastObj as any).lit ? '(All six eyes are open. They\'re all looking at your feet, and they approve.)' : '(Three faces on top of each other, asleep. The one in the middle is snoring in four-four.)'); };
SCRIPTS.obj_pedestal = async g => { await g.say((g.lastObj as any).up ? '(It\'s a flamingo. It\'s a wheel. It\'s a fish. It\'s looking at you.)' : '(A flat-topped stone with a glowing ring. Something under it is waiting for a better song.)'); };
SCRIPTS.obj_mandala = async g => { await g.say('(You look at the wheel. The wheel looks at you. After a while you agree to leave it there.)'); };
SCRIPTS.obj_booth = (g, e) => SCRIPTS.trDJ(g, e);
SCRIPTS.obj_grotpool = async g => { await g.say(pick(['(The water glows by itself. It comes from the top of the mountain and it isn\'t in a hurry.)', '(Something in the pool blinks. It could be a fish. It could be a very small DJ.)', '(You see your face in the water. It\'s dancing. You aren\'t.)'])); };
SCRIPTS.obj_stack = async g => { sfx.play('hit'); await g.say(pick(['(You put your hand on the speaker. Now your hand has an opinion about music.)', '(Hand-painted, twelve layers. The paint is what holds it together.)'])); };
SCRIPTS.obj_tent = async g => { await g.say(pick(['(A patched tent with the light on. A pair of boots outside. Someone inside is snoring on the off-beat.)', '"Occupied!" (Then, after a while:) "...What year is it?"'])); };
SCRIPTS.obj_chaistall = async g => SCRIPTS.trChai(g, undefined as any);
SCRIPTS.obj_drums = async g => { sfx.play('hit'); await g.say(pick(['(You hit the big one once. Three people across the room nod, as if you\'d said something wise.)', '(Bom. Badabom. You\'re in the band now. There\'s no band.)'])); };
SCRIPTS.obj_geode = async g => { await g.say('(A plain grey boulder that broke in two and turned out to be purple inside. There\'s a lesson here. The boulder isn\'t telling.)'); };
SCRIPTS.obj_orrery = async g => { await g.say('(Rings inside rings round a tiny sun. It keeps perfect time, but not ours.)'); };
SCRIPTS.obj_lightstone = async g => { await g.say('(A spiral, cut into the stone by hand. Under it: "THE EXIT IS WHERE YOU LEFT IT".)'); };
SCRIPTS.obj_teatable = async g => { await g.say('(Four cups, still warm. Nobody has sat here for an hour. The tea is patient.)'); };
const decksPrev = SCRIPTS.obj_decks; SCRIPTS.obj_decks = async (g, e) => { if (g.save.map === CV) { await SCRIPTS.trDJ(g, e); return; } if (decksPrev) await decksPrev(g, e); };

// ------------------------------------------------------------------ dancing: arrows run into a ring on the beat
type Note = { b: number; d: number; hit: number };
const DIR = ['left', 'down', 'up', 'right'];
export const D = { who: '', need: 0.55, on: false, notes: [] as Note[], n: 0, ok: 0, bad: 0, flash: 0, miss: 0, word: '', wt: 0, round: 0, first: 0 };
const WIN = 0.17 / BEAT;   // how far off the beat still counts, in beats
function score(round: number): Note[] {
  const l: Note[] = [], b0 = Math.ceil(psy.beat / 4) * 4 + 4, bars = [6, 7, 8][round]; let last = -1; const next = () => { let d = Math.floor(Math.random() * 4); if (d === last) d = (d + 1 + Math.floor(Math.random() * 3)) % 4; return last = d; };
  for (let i = 0; i < bars * 4; i++) { const s = i % 4; if (round === 0 ? s % 2 === 0 : round === 1 ? s !== 3 || i % 8 === 7 : true) l.push({ b: b0 + i, d: next(), hit: 0 }); if (round === 2 && i % 8 === 6) l.push({ b: b0 + i + 0.5, d: next(), hit: 0 }); } return l;
}
/** vs = somebody you have to beat (party.ts): his name, and how much of it you need */
export async function dance(g: Game, round: number, vs?: { who: string; need: number }): Promise<boolean> {
  const p = g.player as any; if (!psy.on || psy.near < 1) { psy.start(round + 1, 1); psy.near = 1; } Object.assign(D, { on: true, notes: score(round), ok: 0, bad: 0, flash: 0, miss: 0, word: '', wt: 0, round, who: vs?.who || '', need: vs?.need || 0.55 }); D.n = D.notes.length; D.first = D.notes[0].b; psy.layers = Math.max(psy.layers, round + 1); p.dir = 'down'; p.faceA = undefined; p.emote = { id: 'twostep', t: 0, dur: 1, end: 0, at: 99, who: null, seen: true };
  const say = (w: string) => { D.word = w; D.wt = 0.55; };
  const r = await g.play(dt => {
    const b = psy.beat; D.flash = Math.max(0, D.flash - dt * 5); D.miss = Math.max(0, D.miss - dt * 4); D.wt = Math.max(0, D.wt - dt); if (p.emote) p.emote.t += dt;
    DIR.forEach((k, d) => { if (!input.hit(k)) return; let best: Note | null = null; for (const n of D.notes) if (!n.hit && Math.abs(n.b - b) < WIN && (!best || Math.abs(n.b - b) < Math.abs(best.b - b))) best = n; if (!best) return; if (best.d === d) { best.hit = 1; D.ok++; D.flash = 1; say(Math.abs(best.b - b) < WIN * 0.45 ? pick(['YES', 'IN THE POCKET', 'WUB']) : 'OK'); if (D.ok % 6 === 0 && p.emote) { p.emote.id = pick(['twostep', 'robot', 'cheer', 'flex']); p.emote.t = 0; } } else { best.hit = -1; D.bad++; D.miss = 1; say('WRONG FOOT'); } });
    for (const n of D.notes) if (!n.hit && b > n.b + WIN) { n.hit = -1; D.bad++; D.miss = 0.6; }
    progress((b - D.first) / Math.max(1, D.notes[D.n - 1].b - D.first)); if (input.hit('b') || input.hit('start')) return 'left'; return D.notes[D.n - 1].b + 1 < b ? 'end' : undefined;
  });
  D.on = false; if (p.emote) p.emote = null; return r === 'end' && D.ok >= D.n * D.need;
}
const ovPrev = HOOKS.overlay, COL = ['#ff5aa8', '#5ad8ff', '#ffd23a', '#9aff5a'];
HOOKS.overlay = (g: Game, hi: Hi) => {
  ovPrev?.(g, hi); if (!D.on) return; const W = Math.min(230, LW - 64), x0 = LW < 330 ? 57 : (LW - W) / 2, y = LH - 36, X = x0 + 30, b = psy.beat, sp = 27, k = 1 - (b % 1);
  hi.vec(c => {
    slant(c, x0, y, W, 24, 0.24); const gr = c.createLinearGradient(x0, 0, x0 + W, 0); gr.addColorStop(0, 'rgba(38,16,56,0.94)'); gr.addColorStop(1, 'rgba(12,12,20,0.9)'); c.fillStyle = gr; c.fill(); c.save(); c.clip(); c.fillStyle = ink(0.07); for (let i = Math.floor(b); i < b + 9; i++) c.fillRect(X + (i - b) * sp - 0.2, y, 0.5, 24);
    const arrow = (x: number, d: number, s: number, col: string, a: number) => { c.save(); c.globalAlpha = a; c.translate(x, y + 12); c.rotate([Math.PI, Math.PI / 2, -Math.PI / 2, 0][d]); c.fillStyle = col; c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * 0.1, -s * 0.95); c.lineTo(-s * 0.1, -s * 0.4); c.lineTo(-s * 0.9, -s * 0.4); c.lineTo(-s * 0.9, s * 0.4); c.lineTo(-s * 0.1, s * 0.4); c.lineTo(-s * 0.1, s * 0.95); c.closePath(); c.fill(); c.restore(); };
    for (const n of D.notes) { const x = X + (n.b - b) * sp; if (x < x0 + 6 || x > x0 + W + 10) continue; if (n.hit === 1) continue; arrow(x, n.d, 6.4, n.hit ? '#5a5660' : COL[n.d], n.hit ? 0.4 : 1); }
    c.restore(); c.strokeStyle = D.miss > 0.05 ? UI_C.red : ink(0.55 + 0.45 * k); c.lineWidth = 1 + 1.4 * D.flash; c.beginPath(); c.arc(X, y + 12, 9.5 + 1.2 * k + 5 * D.flash, 0, 7); c.stroke(); if (D.flash > 0.02) { c.globalAlpha = 0.5 * D.flash; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(X, y + 12, 9, 0, 7); c.fill(); c.globalAlpha = 1; }
    const u = D.ok / Math.max(1, D.n); c.fillStyle = ink(0.16); c.fillRect(x0 + 4, y + 26.4, W - 8, 2); c.fillStyle = u >= D.need ? UI_C.green : UI_C.accent; c.fillRect(x0 + 4, y + 26.4, (W - 8) * u, 2); c.fillStyle = UI_C.text; c.fillRect(x0 + 4 + (W - 8) * D.need, y + 25.6, 0.8, 3.6);
  });
  hi.text(x0 + 4, y - 7, D.who ? `You and ${D.who}` : `Round ${D.round + 1}/3`, UI_C.text, 's', 'left', 'rgba(0,0,0,0.7)', undefined, 800); hi.text(x0 + W - 4, y - 7, '{back}: stop', ink(0.6), 'xs', 'right', 'rgba(0,0,0,0.7)', undefined, 600); if (b < D.first - 0.5) hi.text(LW / 2, y - 24, D.first - b > 4 ? 'Press the arrow when it\'s in the ring' : String(Math.max(1, Math.ceil(D.first - b))), UI_C.text, D.first - b > 4 ? 'd' : 'b', 'center', 'rgba(0,0,0,0.7)', undefined, 900); else if (D.wt > 0) hi.text(X, y - 14 - (0.55 - D.wt) * 8, D.word, D.word === 'WRONG FOOT' ? UI_C.red : UI_C.text, 'd', 'center', 'rgba(0,0,0,0.7)', undefined, 900);
};
const floor = (g: Game) => { const p = g.player as any; p.x = p.fx = 14; p.y = p.fy = 11; p.px = 14 * T; p.py = 11 * T; p.moving = false; p.dir = 'down'; p.faceA = undefined; };
// three rounds, and the cave only wakes up if everybody dances: each has his own arrows, on the same floor
[0, 1, 2].forEach(r => activity({ id: 'trD' + r, what: `dance in the Echo Cave, round ${r + 1} of 3`, how: 'Press the arrow when it\'s in the ring.', where: 'the dance floor in the Echo Cave', map: CV, at: () => ({ x: 14, y: 11 }), room: [[-3, 0], [3, 0], [-2, 1], [2, 1], [0, 2], [-1, -2], [1, -2]], row: 'dance',
  play: async g => { for (;;) { if (await dance(g, r)) return true; psy.layers = f(g, 'trD') || 0; await g.say(pick(['Hm. You were counting. Don\'t count. Counting is for money.', 'That was a very good impression of a man falling down stairs. Again.', 'Close! Half of them copied you and half of them asked if you\'re okay.']), DJ); if (await g.ask('Once more?', ['DANCE', 'NOT YET'], DJ, 1) !== 0) return false; progress(0); } },
  done: g => (f(g, 'trD') || 0) > r, finish: g => g.set('trD', r + 1), after: g => { psy.layers = r + 1; if (g.save.map === CV) { sfx.play('success'); g.shakeT = 0.25; } g.ui.toast(`THE CAVE IS WAKING UP ${r + 1}/3`); } }));
SCRIPTS.trDJ = async g => {
  const n = f(g, 'trD') || 0;
  if (f(g, 'trDone')) { if (await g.ask(pick(['Requests? No.', 'It\'s still the first song. It\'s getting good.', 'You. Feet. Floor.']), ['ONE MORE DANCE', 'BYE'], DJ, 1) !== 0) return; await g.fadeTo(1); floor(g); await g.fadeTo(0); psy.layers = 4; const ok = await dance(g, 2); if (ok) { g.heal(); sfx.play('success'); g.ui.toast('CREW HEALED'); if (f(g, 'trDay') !== g.day) { g.set('trDay', g.day); g.save.respect = (g.save.respect || 0) + 2; g.ui.toast('RESPECT +2'); } } else await g.say('Water. Then again.', DJ); return; }
  if (n >= 3) { await g.say('It\'s up. I\'d go and hold it, before those two do.', DJ); return; }
  if (!f(g, 'trDJ')) { g.set('trDJ'); await g.say('(A woman with green glasses is moving one knob, very slowly, as if it were connected to the sun.)'); await g.say('You\'re not on the list. There\'s no list. You\'re still not on it.', DJ); await g.say('Leopold sent me. He says they\'re all dancing at different times.', ME); await g.say('I know. I\'ve been up here since March trying to get two of them to blink together. They don\'t need more bass. They need somebody to COPY.', DJ); await g.say('So stand in the middle. When the arrow hits the ring, you move. If you mean it, they\'ll follow. If you don\'t, they\'ll know. They always know.', DJ); }
  for (let r = f(g, 'trD') || 0; r < 3; r++) {
    if (await g.ask(['Round one. Easy. It\'s just walking, but you\'ve admitted it.', 'Round two. Now with hips.', 'Last one. This is where the mountain joins in.'][r], ['DANCE', 'NOT YET'], DJ, 1) !== 0) return;
    if (!await together(g, 'trD' + r)) return; await g.say(['(Somewhere on your left a stone face opens both eyes. Ten people have started doing what you\'re doing.)', '(A second face. The crystals are nodding. A man who came for a hike in 2011 is crying, in time.)', '(The third face opens its eyes, and for four bars there aren\'t forty people in the cave. There\'s one, with eighty feet.)'][r]);
  }
  psy.layers = 4; g.shakeT = 0.6; sfx.play('growl'); await g.wait(1.2); await g.say('(The floor hums. The flat stone opens like a flower, and something comes up out of it. It\'s a sceptre. It\'s an umbrella. It\'s a trout.)'); await g.say('THERE it is! Hello! You haven\'t changed! You\'ve changed COMPLETELY!', HP); await g.wait(0.6); await narcs(g);
};
SCRIPTS.trNarc = async (g, e) => { if ((f(g, 'trD') || 0) >= 3) { await narcs(g); return; } await g.say(e?.id === 'narc1' ? pick(['Hello, fellow youth. I too am high on... the altitude.', '(Into his sleeve.) Subject has approached. Subject has FEET.']) : pick(['Groovy. Far out. I enjoy the frequencies.', 'Peace, brother. Do you have any crimes I could look at?', 'My name is Daisy. It\'s a normal name for a man of my shoulders.']), e?.id === 'narc1' ? 'Also a hippie' : 'Totally a hippie'); };
/** the crowd makes room: everybody out to the walls, or back on the floor */
function crowd(g: Game, out: boolean) { RING.forEach((r, i) => { const e = g.world.ents.find(q => q.id === 'rave' + i) as any; if (!e) return; const x = out ? r.X : r.x, y = out ? r.Y : r.y; if (out && (g.world.def.ground[y]?.[x] === 'W' || g.world.def.ground[y]?.[x] === 'X' || !g.world.def.ground[y]?.[x])) { e.hidden = true; return; } e.hidden = false; e.x = e.fx = x; e.y = e.fy = y; e.px = x * T; e.py = y * T; e.moving = false; if (e.home) { e.home.x = x; e.home.y = y; } }); }
async function narcs(g: Game) {
  const e = (id: string) => g.world.ents.find(q => q.id === id && !q.hidden) as any;
  if (!f(g, 'trNarc')) {
    g.set('trNarc'); psy.quiet = 0.5; await g.say('NOBODY MOVE. I mean... keep moving, brothers, but slower.', 'Agent Daisy'); await g.say('Agent Daisy. Agent Moonbeam. Bureau of Unlicensed Perception. That item has been missing from an evidence locker since 1971.', 'Agent Daisy'); await g.say('It\'s on LOAN!', HP); await g.say('Sir, right now it\'s a duck.', 'Agent Moonbeam'); await g.say('And in a minute it\'ll be a bicycle wheel, and then what do you write in the report?', HP); await g.say('...', 'Agent Daisy'); await g.say('Eleven years undercover. I learned the TAMBOURINE. Take the kid down, Moonbeam.', 'Agent Daisy');
  } else await g.say('Back again, citizen? Moonbeam, tambourine down.', 'Agent Daisy');
  await g.fadeTo(1); crowd(g, true); floor(g); await g.fadeTo(0); psy.quiet = 0; psy.layers = 4;
  const r = await g.startBattle([['agentdaisy', L(g) + 1], ['narc', L(g)], ['narc', L(g)]], 'AGENT DAISY', 220, [e('narc0'), e('narc1')].filter(Boolean)); if (g.save.map !== CV) return; if (r !== 'win') { crowd(g, false); return; }
  g.set('trDone'); g.refreshNpcs(); await g.fadeTo(1); crowd(g, false); await g.fadeTo(0); await g.say('(Agent Daisy lies on the floor and looks at the wheel for a while.)'); await g.say('...Is it always this nice?', 'Agent Daisy'); await g.say('Only when you look up, my dear.', HP); await g.say('(They leave the way they came in, sideways. Moonbeam keeps the shirt.)');
  await g.say('Well, take it, take it! It likes you. It\'s being an umbrella, it only does that for people it wants to keep dry.', HP); await finishJob(g, 'trance', 0, 'sceptre', 6); await g.say('Hit people with it. {art1} throws the little squares: they forget who their friends are. {art2} opens the kaleidoscope. Stand in the middle, it\'s the only place where things stay what they are.', HP);
  if (await g.ask('Do you want to hold it, or do you want to think about holding it?', ['HOLD IT', 'THINK ABOUT IT'], HP, 1) === 0) { wield(g, 'sceptre'); sfx.play('start'); g.ui.toast('YOU\'RE HOLDING HOFFMAN\'S SCEPTRE'); } await g.say('And if you see Hoffman, tell him I\'ll bring the bicycle back on Sunday.', HP); await g.say('Which Sunday?', ME); await g.say('THAT\'s the spirit.', HP);
}

// ------------------------------------------------------------------ once a frame: the music finds you, and everybody dances
const MOVES = ['twostep', 'cheer', 'twostep', 'robot', 'twostep', 'tree'];
const tick = (g: Game) => {
  const a = g as any, m = g.save.map, n = f(g, 'trD') || 0, done = !!f(g, 'trDone'); if (g.scene === 'title') { psy.stop(); return; }
  if (m === CV) {
    if (!psy.on || psy.near < 1) psy.start(done ? 4 : n + (n >= 3 ? 1 : 0), 1); psy.near = 1; if (!D.on && !g.busy) psy.layers = done ? 4 : n + (n >= 3 ? 1 : 0); psy.quiet += ((g.ui.active && !D.on ? 0.7 : 0) - psy.quiet) * 0.1; const lay = psy.layers;
    for (const o of g.world.def.objs as any[]) if (o.t === 'totem') o.lit = done || n > +o.id[1]; else if (o.t === 'pedestal') o.up = !done && n >= 3;
    for (const e of g.world.ents as any[]) { if (e.hidden || e.moving || !(e.id.startsWith('rave') || e.id.startsWith('narc') || e.id === 'madhippy2')) continue; if (e.busy || a.ui.say && e === a.actorNpc) { continue; } const i = +e.id.replace(/\D/g, '') || 0, narc = e.id.startsWith('narc'), one = n >= 3 || done || D.on && D.ok > D.n * 0.4; if (e.emote?.stage) continue; const id = narc ? 'clap' : one ? (D.on && a.player.emote ? a.player.emote.id : 'twostep') : MOVES[i % 6]; if (!e.emote || e.emote.id !== id) e.emote = { id, t: 0, dur: 1, end: 0 }; e.emote.t = psy.beat * BEAT * (one || narc ? 1 : 0.7 + (i % 5) * 0.14) + (one ? 0 : i * 0.7); void lay; }
  } else if (m === M && jobState(g, 'trance')) { const p = g.player, q = at(g, M, 'mouth'); if (!q) return; const d = Math.hypot(p.x - q.x - 1.5, p.y - q.y - 2), k = Math.max(0, 1 - d / 17); if (k > 0.02) { if (!psy.on) psy.start(1, 0); psy.layers = Math.max(1, Math.min(4, n + 1)); psy.near = 0.06 + 0.5 * k * k; psy.quiet = 0; } else psy.stop(); }
  else if (psy.on && !g.busy && !(psy as any).held) psy.stop();   // (held: the party has it, party.ts)
};
const tkPrev = HOOKS.tick; HOOKS.tick = (g: Game, dt = 1 / 60) => { tick(g); return tkPrev ? tkPrev(g, dt) : undefined; };
(HOOKS.own = HOOKS.own || []).push(tick);
(window as any).__trance = { D, dance, RING, psy, cave };
void clear;
