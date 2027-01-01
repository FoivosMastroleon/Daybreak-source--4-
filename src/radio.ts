// PIRATE RADIO. Beatrix "Static" Novak did the weather on Channel 6 until the day she said it would rain, and it did. Now she has a transmitter, and nobody will ever look for it where it stands:
// on the roof of the police station. Job: Dead Air (turn three aerials back, go on the air, explain something to the Bureau). After that the city hears what YOU want, and behaves like it.
//
// How it works. What's on the air is shared: `rdSong` (which song, '' = nothing), `rdT` and `rdH` (since when, and how far the Bureau was at that moment). How close they are now is counted from
// those by every PC for itself (`heat`), so there is nothing to send. At 1 whoever runs the city sets `rdFound`: somebody has to go and stand in front of that ladder, or it's quiet until tomorrow (`rdOff`).
import { T, LH } from './core';
import { SCRIPTS, HOOKS } from './story';
import { JOBS, jobState, startJob, finishJob, respect, L } from './story3';
import { LOOKS, statOf } from './data';
import { PEOPLE } from './people';
import { PEDS } from './law';
import { at, pick } from './rasta';
import { tune } from './outback';
import { activity, together, mineToDo, waitingFor } from './together';
import { near } from './near';
import { SONGS } from './songs';
import { roofH } from './roofs';
import { wayTo, send, stride } from './surprises';
import { on as party, spotOf, nightOf } from './party';
import { Hi, UI_C } from './ui';
import { ink } from './kit';
import { sfx } from './sfx';
import type { Game } from './game';
import type { MapDef } from './maps';

const AV = 'avenue', ST = 'Static', ME = 'MARS', BU = 'Man in beige', f = (g: Game, k: string) => g.flag(k) as any;
/** the roof of the police station: the desk, the mast, and the ladder up */
const DESK = { x: 43, y: 3 }, MAST = { x: 46, y: 3 }, LAD = { x: 39, y: 8 };
const AER = [{ id: 'rda', map: 'stadium', x: 6, y: 12, who: 'by Liberty Field' }, { id: 'rdb', map: 'panorama', x: 50, y: 10, who: 'in Skyline Park' }, { id: 'rdc', map: 'rustworks', x: 4, y: 20, who: 'at the Rustworks' }];
const turned = (g: Game) => AER.filter(r => f(g, 'rd_' + r.id)).length;
export type Air = 'calm' | 'dance' | 'fight' | 'drive';
export const SHOWS: { id: string; air: Air; say: string; does: string }[] = [
  { id: 'gaia', air: 'calm', say: 'And now, Port Mercy: breathe in. ...You can breathe out again.', does: 'NOBODY WANTS TO FIGHT. YOU HEAL SLOWLY' }, { id: 'nature', air: 'calm', say: 'This one\'s for the trees. Both of them.', does: 'NOBODY WANTS TO FIGHT. YOU HEAL SLOWLY' },
  { id: 'losing', air: 'dance', say: 'If you\'re at a crosswalk, put your bags down.', does: 'THE STREET DANCES. THE BUCKET FILLS TWICE AS FAST' }, { id: 'electro', air: 'fight', say: 'Somebody took your parking spot. You know who. This is for him.', does: 'PEOPLE FIGHT. FIGHTS PAY HALF AS MUCH AGAIN' }, { id: 'green', air: 'drive', say: 'All lights are green if you believe in yourself. Legally I have to say: they aren\'t.', does: 'EVERYTHING YOU DRIVE IS FASTER' }];
const show = (g: Game) => SHOWS.find(s => s.id === f(g, 'rdSong')) || null;
/** what the city feels right now */
export const air = (g: Game): Air | null => show(g)?.air || null;
/** how close the Bureau is, 0 to 1. It goes up while you're on the air (a little over four minutes of ours) and down when you aren't */
const LEN = 250;
export const heat = (g: Game) => { const h = +(f(g, 'rdH') || 0), d = Math.max(0, g.save.time - (f(g, 'rdT') || g.save.time)); return Math.max(0, Math.min(1, f(g, 'rdSong') ? h + d / LEN : h - d / (LEN * 1.6))); };
const bucket = (g: Game) => Math.floor((f(g, 'rdCash') || 0) + (f(g, 'rdSong') ? Math.max(0, g.save.time - (f(g, 'rdT') || g.save.time)) * (air(g) === 'dance' ? 0.5 : 0.25) : 0));
function put(g: Game, id: string, h = heat(g)) { g.set('rdCash', bucket(g)); g.set('rdH', h); g.set('rdT', g.save.time); g.set('rdSong', id); g.coop?.persist(); }

Object.assign(LOOKS, { statik: { female: true, skin: '#e8b894', hair: '#e8603a', style: 'curly', shirt: '#f2c230', jacket: '#f2c230', pants: '#3a4a6a', shoes: '#3a6a8a', x3: { top: { kind: 'jacket', color: '#f2c230', inner: '#2a2a34', long: true }, height: 0.97, mouth: 'smile' } } } as any);
PEOPLE.push({ key: 'statik', name: 'STATIC', look: 'statik', role: 'Dead Air FM. Mornings, evenings, until they find us.', color: '#f2c230', names: ['STATIC'], had: g => !!jobState(g, 'radio'), traits: ['Beatrix Novak. Eleven years of weather on Channel 6. Fired for being right on a Tuesday.', 'Still wears the raincoat. It hasn\'t rained since. She takes that personally.', 'Put the transmitter on the police roof. "Where would YOU look last?"'] });
const cPrev = HOOKS.cityMaps;
HOOKS.cityMaps = (maps: Record<string, MapDef>) => {
  cPrev?.(maps); const m = maps[AV]; if (!m) return; const b = m.blds.find(q => DESK.x >= q.x && DESK.x < q.x + q.w && DESK.y >= q.y && DESK.y < q.y + q.h); if (b) { const up = roofH(b); m.objs.push({ t: 'booth', x: DESK.x, y: DESK.y, id: 'rddesk', up } as any, { t: 'relay', x: MAST.x, y: MAST.y, id: 'rdmast', up } as any, { t: 'stack', x: DESK.x - 1, y: DESK.y, v: 1, up } as any); }
  m.npcs.push({ id: 'statik', x: 36, y: 8, dir: 'down', look: 'statik', name: ST, script: 'rdStatic' } as any); [0, 1, 2].forEach(i => m.npcs.push({ id: 'rdb' + i, x: [40, 38, 37][i], y: [8, 7, 7][i], dir: 'down', look: 'beige', name: BU, script: 'rdBureau', showIf: 'rdVan' } as any));
  for (const a of AER) { const q = maps[a.map]; if (!q) continue; q.objs = q.objs.filter(o => Math.abs(o.x - a.x) > 1 || Math.abs(o.y - a.y) > 1 || !['rock', 'bush', 'fern', 'scrap'].includes(o.t)); q.objs.push({ t: 'relay', x: a.x, y: a.y, id: a.id } as any); }
};

// ------------------------------------------------------------------ the job
JOBS.push({ id: 'radio', title: 'Dead Air', giver: 'statik', where: 'a woman in a yellow raincoat on Grand Ave, next to the police station', avail: (g: Game) => !!f(g, 'ch2Start'),
  line: (g: Game) => turned(g) < 3 ? (l => g.coop && !l.some(r => mineToDo(g, 'rd_' + r.id)) ? `Yours are done. ${[...new Set(l.map(r => waitingFor(g, 'rd_' + r.id)).filter(Boolean))].join(' and ') || 'Somebody'} still has to (${turned(g)}/3).` : `Turn the three aerials back (${turned(g)}/3): ${l.map(r => r.who).join(', ')}.`)(AER.filter(r => !f(g, 'rd_' + r.id))) : !f(g, 'rdAir') ? 'Up the ladder by the police station, and go on the air.' : 'The Bureau is in front of the ladder. Explain something to them.',
  target: (g: Game) => { const k0 = AER.filter(r => !f(g, 'rd_' + r.id)), k1 = k0.filter(r => mineToDo(g, 'rd_' + r.id)), k = k1.length ? k1 : k0; if (k.length) { const a = k.find(r => r.map === g.save.map) || k[0]; return { map: a.map, x: a.x, y: a.y }; } return f(g, 'rdAir') ? at(g, AV, 'rdb0') : { map: AV, x: LAD.x, y: LAD.y }; } } as any);
HOOKS.jobsTotal = JOBS.length;
SCRIPTS.rdStatic = async g => {
  if (!f(g, 'ch2Start')) { await g.say(pick(['Sixty percent chance of nothing. That\'s what they wanted me to say. Every night.', 'You\'re standing in a low-pressure area. It\'s me. I\'m the low-pressure area.']), ST); return; } const st = jobState(g, 'radio');
  if (!st) {
    await g.say('(A woman in a yellow raincoat is looking at the sky as if it owed her money. There isn\'t a cloud in it.)'); await g.say('Rain by six.', ST); await g.say('...It\'s clear.', ME); await g.say('That\'s what Channel 6 said. Eleven years I did their weather. Then I said it would rain on the mayor\'s garden party, and it RAINED on the mayor\'s garden party. They said I\'d started it.', ST);
    await g.say('So I got a transmitter. Dead Air FM. Nobody tells us what the weather is. Only the pigeons sat on my aerials, three of them, all over the city, and now I\'m broadcasting to the sea.', ST); await g.say('Where\'s the station?', ME); await g.say('(She points straight up. You\'re standing next to the police station.)'); await g.say('Nobody\'s ever looked up there. They think the hum is the coffee machine.', ST);
    if (await g.ask('Turn my aerials back, and I\'ll let you press the button. Do you know what it\'s like when a whole city hears the same song? It does something to them.', ['I\'M IN', 'NOT TODAY'], ST, 1) !== 0) { await g.say('Take an umbrella.', ST); return; } startJob(g, 'radio'); await g.say(`One ${AER[0].who}, one ${AER[1].who}, one ${AER[2].who}. Turn the needle to the light. And if a pigeon looks at you, look back.`, ST); return;
  }
  if (st !== 'done') { if (turned(g) < 3) await g.say(pick([`${turned(g)} of three. I can nearly hear myself.`, 'The sea called. It wants us to play something else.']), ST); else if (!f(g, 'rdAir')) await g.say('It\'s clean! It\'s CLEAN! Up the ladder, right there. The big desk. Press the thing that looks as if you shouldn\'t.', ST); else await g.say('Beige. I KNEW it would be beige. They\'re by the ladder. Tell them it\'s a coffee machine.', ST); return; }
  const n = bucket(g), s = show(g), i = await g.ask(s ? pick(['Listen to that. Every window. You can hear them THINKING it.', 'They\'re getting closer. They go round the block with a thing that beeps.']) : f(g, 'rdOff') === g.day ? 'They took the fuse. I\'ve got another one, I\'ve got a whole drawer of fuses. Tomorrow.' : pick(['We\'re off the air. It\'s so quiet. I can hear the mayor.', 'Ladder\'s there. Desk\'s up there. City\'s all around.']), ['WHAT DOES EACH SONG DO?', 'WHERE\'S THE BASS TONIGHT?', 'RAIN?', 'BYE'], ST, 3); void n;
  if (i === 0) { await g.say('The slow ones and nobody lifts a hand. Good for the knees, too. The cave one, and they put their bags down and dance. The hard one, and they remember who took their parking spot; there\'s money in that, if you fight. And the green one makes the whole city drive like it\'s late.', ST); await g.say('They look for us while we\'re on. The bar fills up. Switch off before it\'s full and they lose the trail. If it\'s full, somebody has to stand in front of that ladder.', ST); }
  else if (i === 1) { if (!party(g)) { await g.say(pick(['Nothing tonight. I\'d hear it. It makes my needle dance.', 'Ask me after nine. Before nine it\'s only thunder.']), ST); return; } const q = spotOf(nightOf(g)), w = wayTo(g, q.map, q.x, q.y); await g.say(w ? `(She holds up a finger, like somebody feeling for wind.) ${w}. A hundred and forty beats a minute, moving in from the ${w.toLowerCase()}. It'll last until five.` : 'Close. VERY close. Don\'t use your eyes, use your stomach.', ST); } else if (i === 2) await g.say('By six. (She doesn\'t say which day.)', ST);
};
AER.forEach((r, i) => activity({ id: 'rd_' + r.id, what: 'turn an aerial back for Dead Air FM', how: 'Left and right: turn the needle to the light.', where: 'the aerial ' + r.who, map: r.map, at: () => ({ x: r.x, y: r.y }), stay: true, play: g => tune(g, i + 1), done: g => !!f(g, 'rd_' + r.id), finish: g => g.set('rd_' + r.id), after: g => { sfx.play('success'); g.ui.toast(`AERIAL ${turned(g)}/3`); } }));
const relayPrev = SCRIPTS.obj_relay;
SCRIPTS.obj_relay = async (g, e) => {
  const r = AER.find(q => q.id === (g.lastObj as any)?.id); if (!r) { await relayPrev?.(g, e); return; } const i = AER.indexOf(r);
  if (!jobState(g, 'radio')) { await g.say('(An aerial, held together with yellow tape. It points at the sea. There\'s a pigeon on it. The pigeon has been here longer than you.)'); return; } if (f(g, 'rd_' + r.id)) { await g.say('(It hums. The pigeon hums along. It has made its peace with the new direction.)'); return; }
  await g.say(['(A crank, a dial, and a pigeon who sits on both.)', '(Yellow tape, a dial, and a note: "IF FOUND, PLEASE TURN LEFT".)', '(The last one. Somebody has hung his washing on it. It\'s been picking up Channel 6 through a sock.)'][i]); if (!await together(g, 'rd_' + r.id)) return;
  await g.say(['(Static. Static. Then, very clearly, a woman\'s voice: "...rain by six.")', '(The needle jumps. Somewhere across the city another one answers.)', '(All three of them agree. For the first time in a year Dead Air FM isn\'t talking to fish.)'][turned(g) - 1] || '(It clicks into place.)');
};
// ------------------------------------------------------------------ on the roof
async function desk(g: Game) {
  if (!jobState(g, 'radio')) { await g.say('(A mixing desk, a microphone and a deck chair, on the roof of the police station. A yellow raincoat hangs over the chair. You decide that you haven\'t seen this.)'); return; }
  if (turned(g) < 3) { await g.say('(You press the button. Far out at sea a fishing boat asks who you are.)'); return; }
  if (!f(g, 'rdAir')) {
    await g.say('(The button is red, and somebody has written DON\'T next to it, and somebody else has crossed that out.)'); await g.say('You\'re on. Say something. Say WHO YOU ARE. ...No, don\'t say who you are.', ST + ' (radio)');
    const i = await g.ask('(The red light goes on. A whole city stops chewing.)', ['GOOD EVENING, PORT MERCY', 'IS THIS ON?', '(BREATHE INTO IT)'], undefined, 0); await g.say(['(Four hundred thousand people say "good evening" back. You can hear it from up here. It\'s like surf.)', '(Across the street a man drops his sandwich and says: "...Yes.")', '(In eleven apartments the lights go out. In one of them they go on.)'][Math.max(0, i)]);
    if (!await choose(g)) return; g.set('rdAir'); g.set('rdVan'); g.refreshNpcs(); await g.wait(0.8); await g.say('(Down in the street a beige van stops. Three beige men get out. They look at their machine. They look at the police station. They look at their machine again.)'); await g.say('They\'re HERE? Already? Go down, go DOWN! Tell them it\'s a coffee machine!', ST + ' (radio)'); return;
  }
  if (!f(g, 'rdDone')) { await g.say('(Three of them are standing in front of the ladder. First that, then the music.)'); return; }
  if (f(g, 'rdOff') === g.day) { await g.say('(Where the fuse was there\'s a small beige card: "THIS WAS NEVER A RADIO". Static has a drawer full of fuses. Tomorrow.)'); return; }
  const n = bucket(g), s = show(g), o = ['PUT ON A SONG', n > 0 ? `TAKE THE BUCKET ($${n})` : 'THE BUCKET IS EMPTY', s ? 'GO OFF THE AIR' : 'SAY SOMETHING', 'BYE'], i = await g.ask(s ? `(On the air: "${SONGS[s.id].title}". The Bureau is ${Math.round(heat(g) * 100)}% of the way here.)` : '(The desk hums. Down in the street nobody is humming anything.)', o, undefined, 3);
  if (i === 0) await choose(g); else if (i === 1 && n > 0) { put(g, f(g, 'rdSong') || ''); g.set('rdCash', 0); g.addMoney(n); g.coop?.persist(); await g.say('(There\'s a bucket on a rope. People have put money in it, two buttons, and a note: "MORE DRUMS".)'); } else if (i === 2) { if (s) { put(g, ''); sfx.play('back'); g.ui.toast('OFF THE AIR. THEY\'RE LOSING THE TRAIL'); } else await g.say(pick(['(You say hello. A dog in Hollow Pines answers.)', '(You read the weather. Rain by six. It feels good to say it.)', '(You sing. Nobody will ever know that it was you. Everybody will always remember it.)'])); }
}
async function choose(g: Game): Promise<boolean> {
  const i = await g.ask('(Five records. That\'s the whole collection. They\'re all good.)', [...SHOWS.map(s => SONGS[s.id].title.replace(/ \(feat.*/, '').toUpperCase()), 'NOT NOW'], undefined, SHOWS.length); if (i < 0 || i >= SHOWS.length) return false; const s = SHOWS[i], was = f(g, 'rdSong'); if (was === s.id) return true;
  put(g, s.id, Math.min(0.94, heat(g) + (was ? 0.06 : 0))); sfx.play('start'); HOOKS.act?.(g, g.player, 'point', 1.2); await g.say(s.say, ME); g.ui.toast(s.does); g.coop?.heard(s.say, 'Dead Air FM'); return true;
}
(HOOKS as any).roofAct = (g: Game, x: number, y: number) => { if (g.save.map !== AV) return null; const X = DESK.x * T + 16, Y = DESK.y * T + 12; return Math.hypot(X - x, Y - y) > 24 ? null : { x: X, y: Y, h: (g.player.z || 0) * T / 1.5 + 26, verb: 'Radio', run: () => { void g.runScript(() => desk(g), f(g, 'rdDone') ? 'free' : 'story'); } }; };
SCRIPTS.rdBureau = async (g, e) => {
  const first = !f(g, 'rdDone'), all = [0, 1, 2].map(i => g.world.ents.find(q => q.id === 'rdb' + i && !q.hidden)).filter(Boolean) as any[]; void e;
  if (first) { await g.say('Good evening. Bureau of Reasonable Explanations. Our machine says that there\'s a pirate radio station on top of a police station.', BU); await g.say('It\'s a coffee machine.', ME); await g.say('...It\'s playing MUSIC.', BU); await g.say('It\'s an ITALIAN coffee machine.', ME); await g.say('(He writes it down. He looks at it for a while. You can see that he wants it to be true.)'); await g.say('I\'m sorry. I really am. That was a very reasonable explanation.', BU); }
  else await g.say(pick(['It\'s us again. About the coffee machine.', 'Sir, step away from the ladder. We have a form for the ladder.']), BU);
  const lv = L(g), r = await g.startBattle([['beige', lv], ['beige', lv], ['beige', Math.max(1, lv - 1)]], undefined, first ? 60 : 90, all, { street: true }); if (r !== 'win') return;
  g.set('rdVan', false); if (first) { g.set('rdDone'); g.refreshNpcs(); await g.say('(They get back into the van. One of them is humming.)'); await g.say('You were on the AIR! They all heard it! A man in Canal Street CRIED! He cries a lot, but this time he said why!', ST); await finishJob(g, 'radio', 250, undefined, 5); await g.say('The ladder\'s there whenever you want. You pick the song, the city does the rest. But look at the bar: when it\'s full, they\'re back.', ST); return; }
  g.set('rdFound', 0); put(g, f(g, 'rdSong') || '', 0); g.refreshNpcs(); respect(g, 2); g.ui.toast('STILL ON THE AIR. THEY START LOOKING FROM ZERO');
};

// ------------------------------------------------------------------ what it does to a city
const S = { t: 0, heal: 0, fight: null as any, next: 6, warned: false, said: 0 }, LATE = 110;
const outdoors = (g: Game) => { const d = g.world.def as any; return !d.indoor && !d.dream && !d.sewer; };
/** whoever runs the street: the people in it */
function street(g: Game, dt: number) {
  const a = air(g), F = S.fight; if (F?.go) {   // he's on his way over
    const [x, y] = F.l; F.go -= dt; x.wanderT = y.wanderT = Math.max(y.wanderT || 0, 2); stride({ w: g.world } as any, x, 4.2); const near_ = Math.hypot(x.px - y.px, x.py - y.py) < 1.6 * T;
    if (F.go <= 0 || a !== 'fight' || x.hidden || y.hidden || x.busy || y.busy || x.downT > 0 || y.downT > 0) { x.rt = null; S.fight = null; S.next = 2; } else if (near_ && !x.moving && !y.moving) { x.rt = null; F.go = 0; for (const [q, o] of [[x, y], [y, x]]) { q.busy = true; q.emote = null; const dx = o.px - q.px, dy = o.py - q.py; q.dir = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'; q.faceA = undefined; } } return;
  }
  if (F) { F.t -= dt; F.hit -= dt; const [x, y] = F.l; if (F.t <= 0 || x.hidden || y.hidden || a !== 'fight' || !g.world.ents.includes(x) || !g.world.ents.includes(y)) { for (const e of F.l) { e.busy = false; e.punchT = 0; } if (F.t <= 0 && !x.hidden) { const lo = F.l[Math.random() < 0.5 ? 0 : 1]; lo.downT = 2.6; lo.busy = true; } S.fight = null; S.next = 7 + Math.random() * 8; } else { for (const e of F.l) if (e.punchT > 0) e.punchT = Math.max(0, e.punchT - dt); if (F.hit <= 0) { F.hit = 0.5 + Math.random() * 0.4; const [p, q] = Math.random() < 0.5 ? [x, y] : [y, x]; p.punchT = p.punchD = 0.32; p.punchC = 1 + Math.floor(Math.random() * 3); q.hurtT = 0.3; const d = Math.hypot(p.px - g.player.px, p.py - g.player.py) / T; if (d < 12) sfx.play('hit', Math.max(0.1, 0.5 - d * 0.04)); } } return; }
  if (!a || (S.next -= dt) > 0) return; const p = g.player, l = (g.world.ents as any[]).filter(e => { const k = e.def?.ped; return k !== undefined && !e.hidden && !e.busy && !e.seat && !e.walk && !e.mad && !e.dead && !(e.downT > 0) && !(e.panic > 0) && !e.moving && PEDS[k]?.arch && !/kid|teen/.test(PEDS[k].look) && !(e.look?.kind) && Math.hypot(e.px - p.px, e.py - p.py) < 13 * T; }); S.next = 1.2;
  if (a === 'dance') { for (const e of l) if (!e.emote && Math.random() < 0.6) { e.emote = { id: pick(['twostep', 'twostep', 'cheer', 'robot', 'clap']), t: 0, dur: 5 + Math.random() * 5, end: 0 }; e.wanderT = Math.max(e.wanderT || 0, 6); } return; }
  if (a === 'fight') for (const x of l) {
    const y = l.filter(q => q !== x && Math.hypot(q.x - x.x, q.y - x.y) < 9 && Math.hypot(q.px - p.px, q.py - p.py) > 30).sort((q, r) => Math.hypot(q.x - x.x, q.y - x.y) - Math.hypot(r.x - x.x, r.y - x.y))[0]; if (!y) continue;
    const to = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => ({ x: y.x + i, y: y.y + j })).filter(q => !g.world.blocked(q.x, q.y, x) && g.world.tile(q.x, q.y) !== 'r').sort((q, r) => Math.hypot(q.x - x.x, q.y - x.y) - Math.hypot(r.x - x.x, r.y - x.y))[0]; if (!to || !(Math.hypot(x.x - y.x, x.y - y.y) < 1.5 || send({ w: g.world } as any, x, to.x, to.y))) continue;
    x.emote = y.emote = null; S.fight = { l: [x, y], go: 9, t: 5 + Math.random() * 3, hit: 0.3 }; const w = pick(['That was MY spot!', 'You LOOKED at my sandwich!', 'This SONG! It makes me so... COME HERE!']), n = PEDS[x.def.ped].name; if (Math.hypot(x.px - p.px, x.py - p.py) < 9 * T) { g.ui.bark(n, w); g.coop?.heard(w, n); } return;
  }
}
const tick = (g: Game, dt: number, boss: boolean) => {
  if (g.scene === 'title') return; if ((S.t -= dt) <= 0) { S.t = 0.5; for (const o of g.world.def.objs as any[]) if (o.t === 'relay' && o.id[0] === 'r' && o.id[1] === 'd') o.lit = o.id === 'rdmast' ? !!f(g, 'rdSong') : !!f(g, 'rd_' + o.id); }
  if (!f(g, 'rdAir')) return; const s = show(g), found = f(g, 'rdFound') || 0;
  if (boss) {
    if (s && f(g, 'rdDone') && !found && heat(g) >= 1) { g.set('rdFound', g.save.time); g.set('rdVan'); g.refreshNpcs(); g.coop?.persist(); } else if (found && g.save.time - found > LATE) { g.set('rdFound', 0); g.set('rdVan', false); put(g, '', 0); g.set('rdOff', g.day); g.refreshNpcs(); g.coop?.persist(); }
    else if (found && f(g, 'rdVan')) { /* they wait */ }
  }
  if (!g.coop?.pics) { for (const w of [g.world, ...near(g).map(n => n.w)]) if (w.def.id === AV) for (const e of w.ents as any[]) if (/^rdb\d/.test(e.id) && !e.busy) e.hidden = !f(g, 'rdVan'); if (outdoors(g)) street(g, dt); }
  if (found && S.warned !== found) { S.warned = found; sfx.play('siren' as any, 0.5); g.ui.toast('THE BUREAU FOUND THE ANTENNA. POLICE ROOF, GRAND AVE'); } if (!found) { if (S.warned && f(g, 'rdOff') === g.day && !s) { g.ui.toast('DEAD AIR. THEY TOOK THE FUSE. TOMORROW'); } S.warned = false; }
  if (!s || !outdoors(g) || g.cine) return;
  if (s.air === 'calm') { (g as any).calmT = Math.max((g as any).calmT || 0, g.clock + 0.6); if ((S.heal += dt) > 1.5) { S.heal = 0; for (const q of g.save.party) { const top = statOf(q, 'hp'); if (q.hp > 0 && q.hp < top) q.hp = Math.min(top, q.hp + Math.max(1, Math.round(top * 0.012))); } } }
};
const tkPrev = HOOKS.tick; HOOKS.tick = (g: Game, dt = 1 / 60) => { tick(g, dt, true); return tkPrev ? tkPrev(g, dt) : undefined; };
(HOOKS.own = HOOKS.own || []).push((g: Game, dt: number) => { tick(g, dt, false); return undefined; });
/** the song for whoever is out in the street (songs.ts) */
export const onAir = (g: Game) => { if (!g.world || !outdoors(g)) return null; const s = show(g); return s ? { id: s.id, vol: g.drive ? 0.36 : 0.26, lp: g.drive ? 9000 : 3400, fade: 1.5 } : null; };
const ovPrev = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => {
  ovPrev?.(g, hi); const s = show(g); if (!s || g.scene !== 'world' || g.cine || g.pause || g.busy || !outdoors(g) || (window as any).__psy?.held) return; const h = heat(g), y = LH - 68, bad = f(g, 'rdFound') || h > 0.8; hi.text(9, y - 6, `ON AIR: ${SONGS[s.id].title.replace(/ \(feat.*/, '')}`, UI_C.text, 'xs', 'left', 'rgba(0,0,0,0.7)', undefined, 800); hi.vec(c => { c.fillStyle = ink(0.22); c.fillRect(9, y + 3, 46, 2.2); c.fillStyle = bad ? Math.floor(g.clock * 4) % 2 ? UI_C.red : UI_C.text : UI_C.accent; c.fillRect(9, y + 3, 46 * h, 2.2); });
};
(window as any).__radio = { S, SHOWS, AER, air, heat, bucket, put, show, DESK, onAir, desk };
