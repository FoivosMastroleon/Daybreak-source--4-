// Street crime and the police: wanted stars, cops on foot, patrol cars that chase you, losing them,
// carjacking cars out of traffic, and people on the street you can chat to, rob or fight.
import { Traffic } from './traffic';
import { RM } from './widen';
import { T, Dir, DX, DY, clamp } from './core';
import type { Game } from './game';
import { makeEnt, Ent, Car } from './world';
import { LOOKS, ITEMS } from './data';
import { newVehicle, Vehicle, angleWrap, maxSpeed, overlap, label } from './vehicles';
import type { NpcDef } from './maps';
import { SCRIPTS, HOOKS as HK } from './story';
import { sfx } from './sfx';
import { rank, lose, cost } from './respect';
import { turn, inside } from './walk';
import { streetFight, scatter } from './punch';
import { bowled, caught, copWatching } from './react';

const ME = 'MARS';
const rnd = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const L = (g: Game) => g.save.party[0].level;
/** Police stations: cops come out of the door when you're wanted nearby */
const STATIONS: Record<string, { x: number; y: number }> = { avenue: { get x() { return RM.x('avenue', 43); }, get y() { return RM.y('avenue', 8); } } };
type PV = Vehicle & { pursuit?: boolean; path?: { x: number; y: number }[]; pT?: number; stuckT?: number };

// ------------------------------------------------------------------ people on the street
interface PedType { look: string; name: string; arch: string; rob: 'pay' | 'maybe' | 'fight' | 'guilt'; cash: [number, number]; hello: string[]; chat: string[]; fight: string;
  /** hours of the day you can meet them (from, to), where they like to go, and how fast they walk */
  hrs?: [number, number][]; likes?: string[]; pace?: number }
export const PEDS: PedType[] = [
  { look: 'tourist', hrs: [[9, 21]], likes: ['trees', 'shops', 'bench'], pace: 1.5, name: 'Tourist', arch: 'drunk', rob: 'pay', cash: [25, 60],
    hello: ['Excuse me, where is the lighthouse? We walk two hours. My map says it is here.', 'Hello! Is this the real America? It is very... real.'],
    chat: ['We wanted the "authentic Port Mercy". A man sold us a bracelet and now we have no wallet. Very authentic!', 'Your ribs are incredible. I have eaten six racks. My wife has stopped talking to me.'],
    fight: 'I have done krav maga! On YouTube!' },
  { look: 'suit', hrs: [[7, 10], [13, 15], [17, 20]], likes: ['bus', 'shops', 'kiosk'], pace: 2.4, name: 'Office guy', arch: 'gambler', rob: 'maybe', cash: [40, 90],
    hello: ['Not now, I have a call in four minutes. Three. Three minutes.', 'Do you know if the ATM on the square works? It ate my card yesterday. Personally.'],
    chat: ['I work in "digital transformation". No, I also don\'t know what it means.', 'Rent went up again. My apartment has one window and it faces another window.'],
    fight: 'I did two years of kickboxing. In 2009. It\'s like riding a bike.' },
  { look: 'student', hrs: [[11, 24], [0, 3]], likes: ['bench', 'kiosk', 'shops'], name: 'Student', arch: 'graffiti', rob: 'pay', cash: [3, 12],
    hello: ['Bro, do you have a lighter? Or a job? Either.', 'I\'m going to the sit-in at the college. Or the beach. Depends on the weather.'],
    chat: ['I study philosophy. My dad asks every Sunday what the plan is. The plan is Heraclitus, Dad.', 'My rent is half my student loan. The other half is also rent.'],
    fight: 'Fine. FINE. I\'ve been waiting all year for this.' },
  { look: 'hooligan', hrs: [[14, 24], [0, 4]], likes: ['kiosk', 'vending', 'bench'], name: 'Tough guy', arch: 'hooligan', rob: 'fight', cash: [0, 0],
    hello: ['What are you looking at?', 'You a Possums fan? You have the face of a man who\'s used to losing.'],
    chat: ['Possums till I die, my friend. The way they play, that\'s next week.', 'I\'m on my way to the gym. I\'m always on my way to the gym. I never arrive.'],
    fight: 'FINALLY. Something interesting today.' },
  { look: 'oldman', hrs: [[6, 13], [17, 21]], likes: ['bench', 'bench', 'kiosk'], pace: 1.2, name: 'Old man', arch: 'drunk', rob: 'guilt', cash: [5, 5],
    hello: ['In my time, the square had trees. And manners. Mostly trees.', 'Young man, help me cross. No? Then get out of my way, I\'ll cross alone.'],
    chat: ['I sold lottery tickets on this corner for forty years. Never won once. Fair business.', 'My social security is six hundred and eighty dollars. I spend it on cigarettes and complaining.'],
    fight: 'I fought in the streets in \'73. I can still throw a chair.' },
  { look: 'guy', hrs: [[0, 24]], likes: ['bus', 'shops', 'vending'], name: 'Passer-by', arch: 'pickpocket', rob: 'maybe', cash: [15, 40],
    hello: ['Hey. Do you know if the bus is coming? Nobody knows. Nobody has ever known.', 'Nice hoodie. Did you steal it? ...Joking. Unless.'],
    chat: ['I\'m going to the farmers market for tomatoes. Six dollars a pound. Six! Revolution is coming.', 'My cousin knows Johnny. Everybody\'s cousin knows Johnny.'],
    fight: 'Okay, you asked for it.' },
  { look: 'grandma', name: 'Grandma', arch: 'drunk', rob: 'guilt', cash: [5, 5], hrs: [[7, 13], [17, 20]], likes: ['shops', 'bench', 'trees'], pace: 1.15,
    hello: ['Are you eating? You\'re not eating. I can see your bones through the hoodie.', 'Whose boy are you? A Miller? ...Which Miller? There were some bad ones.'],
    chat: ['The farmers market is on Thursday. Go early. At eight the good eggplants are gone and so are the good people.', 'My grandson is in Germany. He has a dishwasher. He calls me about the dishwasher.'],
    fight: 'I raised five boys with this slipper.' },
  { look: 'party', name: 'Party girl', arch: 'graffiti', rob: 'maybe', cash: [15, 50], hrs: [[20, 24], [0, 6]], likes: ['kiosk', 'vending', 'shops', 'bench'], pace: 2.0,
    hello: ['Is this the way to the party? What do you mean, which party. THE party.', 'Do I know you? You look like the guy who cried at the New Year\'s thing.'],
    chat: ['We\'ve been to four bars and one christening. The christening had the best DJ.', 'My shoes are in my bag. My phone is in my shoe. It\'s a system.'],
    fight: 'Hold my heels. HOLD THEM.' },
  { look: 'gymgirl', name: 'Runner', arch: 'hooligan', rob: 'fight', cash: [0, 0], hrs: [[6, 10], [18, 22]], likes: ['trees', 'trees', 'vending'], pace: 3.6,
    hello: ['Can\'t stop! Heart rate!', 'Eight miles! In THIS air! I\'m basically a filter!'],
    chat: ['I run so I can eat the ribs. The ribs are winning.', 'Port Mercy has seven hills. I hate six of them.'],
    fight: 'Leg day was yesterday. You\'re lucky. Kind of.' },
  { look: 'nurse', name: 'Nurse', arch: 'pickpocket', rob: 'guilt', cash: [5, 5], hrs: [[6, 9], [14, 16], [22, 24]], likes: ['bus', 'bench', 'kiosk'], pace: 2.3,
    hello: ['Sixteen-hour shift. If you\'re bleeding, do it quietly.', 'You\'re pale. When did you last drink water? Water. Not that.'],
    chat: ['Friday nights I stitch up the same nine people. One of them brings me cookies now.', 'I can tell from here which knee is going to give up on you first.'],
    fight: 'I know where all the nerves are. All of them.' },
  { look: 'delivery', name: 'Delivery guy', arch: 'pickpocket', rob: 'maybe', cash: [10, 35], hrs: [[11, 16], [19, 24], [0, 2]], likes: ['shops', 'shops', 'bus'], pace: 3.0,
    hello: ['Fourth floor, no elevator. Always the fourth floor. Never an elevator.', 'Is this number twelve? It says twelve. It says twelve on every door in this street.'],
    chat: ['The app says I\'m "a partner". My partner is a bicycle.', 'Dash has a scooter and a legend. I have a bag and a bad knee.'],
    fight: 'You\'re making me late. That\'s one star. For YOU.' },
  { look: 'teen', name: 'Teenager', arch: 'graffiti', rob: 'pay', cash: [2, 10], hrs: [[14, 22]], likes: ['play', 'kiosk', 'vending', 'bench'], pace: 2.2,
    hello: ['Bro is that hoodie vintage or is it just old?', 'Can you buy us beers? No? Can you buy us chips?'],
    chat: ['School\'s fine. I sleep in math, and in history I dream about math.', 'My mom tracks my phone. So my phone is at the library and I\'m here.'],
    fight: 'I\'m filming this. My followers are going to love it. All eleven of them.' },
  { look: 'nightowl', name: 'Night owl', arch: 'drunk', rob: 'guilt', cash: [5, 5], hrs: [[21, 24], [0, 7]], likes: ['bench', 'kiosk', 'trees'], pace: 1.4,
    hello: ['You can\'t sleep either? Nobody here sleeps. We take turns pretending.', 'Three a.m. is when this town tells the truth.'],
    chat: ['I used to drive a night taxi. Now I just walk the same routes. Better conversations. No meter.', 'The bakery opens at five. The smell at quarter to five is the best thing in this city and it\'s free.'],
    fight: 'All right. I wasn\'t doing anything anyway.' },
];
/** is this kind of person out at this hour? */
export const pedHours = (k: number, h: number) => (PEDS[k ?? 5]?.hrs || [[0, 24]]).some(([a, b]) => h >= a && h < b);
export const pedLook = (k: number) => PEDS[k].look;
/** Fill an outdoor street with a few people walking around (once per visit to a fresh map) */
export function spawnPeds(g: Game) {
  const W = g.world as any; if (W.def.indoor || W.def.wild) return;
  if (W.__peds !== undefined && Math.abs(g.save.time - W.__peds) < 90) return; W.__peds = g.save.time;   // back after a while: other people are out
  W.ents = W.ents.filter((e: any) => !e.def?.roam);
  W.pedMax = clamp(Math.round(W.w * W.h / 200), 3, 14); const h = g.hour, n = Math.round(W.pedMax * (h < 3 ? 0.55 : h < 6 ? 0.3 : h < 9 ? 0.8 : h < 22 ? 1 : 0.7)), kinds = PEDS.map((_, i) => i).filter(i => pedHours(i, h)), cand: { x: number; y: number }[] = [];
  const near = (x: number, y: number, ch: string, r: number) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (W.tile(x + i, y + j) === ch) return true; return false; };
  for (let y = 1; y < W.h - 1; y++) for (let x = 1; x < W.w - 1; x++) {
    const t = W.tile(x, y);
    if (!'sp.'.includes(t) || W.solid[y * W.w + x] || W.blocked(x, y) || near(x, y, 'r', 1)) continue;
    if (W.def.warps.some((w: any) => Math.abs(w.x - x) + Math.abs(w.y - y) < 3)) continue;
    cand.push({ x, y });
  }
  for (let i = 0; i < n && cand.length; i++) {
    const c = cand.splice(Math.floor(Math.random() * cand.length), 1)[0], k = rnd(kinds), t = PEDS[k];
    const def: NpcDef & { ped?: number } = { id: `ped${i}`, x: c.x, y: c.y, dir: rnd(['up', 'down', 'left', 'right'] as Dir[]), look: t.look, script: 'walker', name: t.name, wander: 0, roam: true, ped: k } as any;
    W.ents.push(makeEnt(def.id, c.x, c.y, def.dir, LOOKS[t.look], def));
  }
}
/** How hot a street crime gets: a cop who saw it, witnesses, or nobody */
function crime(g: Game, base: number) {
  const p = g.player, W = g.world;
  const cop = copWatching(g, p.x, p.y);
  const eyes = W.ents.filter(e => !e.hidden && !e.id.startsWith('cop') && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 7).length;
  if (!cop && rank(g) >= 3) base *= 0.5;   // nobody saw anything
  if (base > 0) g.addWanted(cop ? base + 0.7 : eyes > 1 ? base : eyes ? base * 0.6 : base * 0.25);   // no witnesses, hardly a crime
}
export const streetCrime = crime;
function vanish(g: Game, e: Ent) { if (g.coop?.pics) g.coop.vanish(e.id); const W = g.world; const i = W.ents.indexOf(e); if (i >= 0) W.ents.splice(i, 1); }
SCRIPTS.walker = async (g, e) => {
  const t = PEDS[(e.def as any).ped ?? 5];
  const i = await g.ask(rnd(t.hello), ['CHAT', 'ROB', 'FIGHT', 'LEAVE'], t.name, 3);
  if (i === 3) return;
  if (i === 0) { await g.say(rnd(t.chat), t.name); return; }
  if (i === 1) {
    await g.say(rnd(['Wallet. Phone. Everything. Slowly.', 'Empty the pockets, friend. Today is not your day.', 'This is a robbery. Sorry. It\'s the economy.']), ME);
    let mode = t.rob; if (mode === 'maybe') mode = rank(g) >= 2 || Math.random() < 0.5 ? 'pay' : 'fight';   // they know your name: better to pay
    if (mode === 'pay') {
      const n = t.cash[0] + Math.floor(Math.random() * (t.cash[1] - t.cash[0] + 1));
      await g.say(t.look === 'tourist' ? 'Okay okay! Take, take! Is this part of the tour?' : t.look === 'student' ? `Here. ${n} dollars. That's my whole week. Enjoy my week.` : 'Fine! Take it! Just don\'t hurt me!', t.name);
      g.addMoney(n); crime(g, 0.7);
      await g.say('(They run off, yelling for the police.)'); vanish(g, e); return;
    }
    if (mode === 'guilt') {
      await g.say('Five dollars. That\'s all I have. It was for my pills. But take it, take it, you need it more. Clearly.', t.name);
      const k = await g.ask('(He holds out a crumpled fiver with a shaking hand.)', ['TAKE IT', 'GIVE HIM $10 INSTEAD'], undefined, 1);
      if (k === 0) { g.addMoney(5); crime(g, 0.7); lose(g, 3, 'SHAME ON YOU'); await g.say('(He shuffles away. You feel about an inch tall.)'); vanish(g, e); }
      else { g.addMoney(-10); g.save.respect += 2; g.ui.toast('RESPECT +2'); await g.say('...You\'re a strange robber. Your mother raised you well. Badly, but well.', t.name); }
      return;
    }
    await g.say(rnd(['Rob ME? On MY street?', 'You picked the wrong guy, pal.', 'Ha. HA. No.']), t.name);
  } else await g.say(t.fight, t.name);
  const team: [string, number][] = [[t.arch, L(g)]];
  if (t.look === 'hooligan') { team.push(['hooligan', L(g)]); await g.say('(His friend from the kiosk joins in. Of course he has a friend at the kiosk.)'); }
  const r = await g.startBattle(team, t.name.toUpperCase(), t.rob === 'pay' ? t.cash[1] : 25, [e]);
  if (r !== 'win') return;
  crime(g, 0.5);
  await g.say(rnd(['(They limp away as fast as they can.)', '(They pick up what\'s left of their dignity and leave.)']));
  vanish(g, e);
};

// ------------------------------------------------------------------ carjacking
/** Z next to a car in traffic: pull the driver out and take it */
export function carInReach(g: Game): Car | null {
  const p = g.player, W = g.world, fx = p.x + DX[p.dir], fy = p.y + DY[p.dir];
  const front = { x: fx * T - 3, y: fy * T - 3, w: T + 6, h: T + 6 }, around = { x: p.x * T - 9, y: p.y * T - 9, w: T + 18, h: T + 18 };
  const c = W.activeCars().find(c => overlap(front, c)) || W.activeCars().find(c => overlap(around, c));
  return c || null;
}
export function tryCarjack(g: Game): boolean { const c = carInReach(g); if (!c) return false; g.runScript(() => carjack(g, c), 'free'); return true; }
const ANG: Record<Dir, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
// what people do when it happens to them. All of it runs where the street runs (alone: here; online: at the host's, for whichever friend did it)
/** a driver on his feet next to his car */
export function driverOut(g: Game, c: { x: number; y: number; w: number; h: number; ang?: number; dir?: Dir }, look?: number): (Ent & any) | null {
  const W = g.world, p = g.player as any, a = c.ang ?? ANG[c.dir || 'right'], cx = c.x + c.w / 2, cy = c.y + c.h / 2, k = look ?? rnd(PEDS.map((_, i) => i).filter(i => !['oldman', 'grandma', 'teen', 'gymgirl'].includes(PEDS[i].look)));
  let best: any = null, bd = 1e9; for (const s of [1, -1]) for (const r of [15, 20, 26]) for (const o of [0, -10, 10, 20, -20]) { const x = cx - Math.sin(a) * r * s + Math.cos(a) * o, y = cy + Math.cos(a) * r * s + Math.sin(a) * o, tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx < 0 || ty < 0 || tx >= W.w || ty >= W.h || W.blocked(tx, ty) || W.tile(tx, ty) === 'X') continue; const d = Math.hypot(tx * T + 8 - p.px - 8, ty * T + 8 - p.py - 8), q = Math.abs(d - 20) + r; if (q < bd) { bd = q; best = { x: tx, y: ty }; } }
  if (!best) return null; const t = PEDS[k], id = 'drv' + Math.floor(Math.random() * 1e6), e = makeEnt(id, best.x, best.y, 'down', LOOKS[t.look], { id, x: best.x, y: best.y, dir: 'down', look: t.look, script: 'walker', name: 'Driver', wander: 0, roam: true, ped: k } as any) as any;
  W.ents.push(e); turn(e, Math.atan2(p.py - e.py, p.px - e.px)); return e;
}
/** he gets out and leaves it right there, keys in it */
export function asParked(g: Game, c: any) { const W = g.world, i = W.cars.indexOf(c); if (i >= 0) W.cars.splice(i, 1); const v = newVehicle({ kind: 'car', x: c.x + c.w / 2, y: c.y + c.h / 2, ang: c.ang ?? ANG[c.dir as Dir], color: c.color, seed: c.id }); W.vehicles.push(v); return { v, c }; }
const MAD = ['Out of MY car? You picked the wrong car, pal.', 'I just washed this car. You touched the door. Now we fight.', 'Eleven payments left. ELEVEN. Come here.'];
const SCARED = ['My car! MY CAR! I just finished paying for it!', 'You can\'t do this! I have a dentist appointment!', 'Take it! Take it! The brakes are bad anyway!', 'POLICE! HE\'S GOT MY CAR! AND MY SANDWICH!'];
/** pulled out of his car: he goes for you, or he runs and calls the police */
export function dragged(g: Game, c: any, police: boolean) {
  if (police) { for (let i = 0; i < 2; i++) { const e = driverOut(g, c); if (!e) continue; g.world.ents.splice(g.world.ents.indexOf(e), 1); addCop(g, e.x, e.y, 1); } g.ui.bark('Police', 'Did he just... HE\'S TAKING OUR CAR!'); return; }
  const e = driverOut(g, c); if (!e) return; const brave = { fight: 0.9, maybe: 0.55, pay: 0.2, guilt: 0.25 }[PEDS[e.def.ped].rob]; scatter(g, e.px + 8, e.py + 8, 60);
  if (Math.random() < brave) { e.hits = 1; streetFight(g, e); g.ui.bark('Driver', rnd(MAD)); }
  else { e.downT = 0.7; e.busy = true; e.callT = 4.5; g.ui.bark('Driver', rnd(SCARED)); }
}
/** you hit a car with somebody in it: once is a honk, twice and he gets out, or he's had enough of this town */
export function hitCar(g: Game, c: any) {
  c.shakeT = 0.4; c.dents = (c.dents || 0) + 1; const W = g.world; if (c.police) { g.addWanted(1); g.ui.bark('Police', 'Sir. SIR. That is a POLICE car.'); return; }
  if (c.dents === 1 && !caught(g, Math.floor((c.x + c.w / 2) / T), Math.floor((c.y + c.h / 2) / T), 1)) { sfx.play('bump'); c.honkT = 1; g.ui.bark('Driver', rnd(['HEY! Hands off the paint!', 'Do that again. DO that again.', 'Are you out of your MIND?'])); return; }
  streetCrime(g, 0.4); if (c.turn || Math.random() < 0.45) { W.traffic.flee(c); g.ui.bark('Driver', 'NOPE. Nope nope nope.'); return; }
  const e = driverOut(g, c); if (!e) return; (e as any).car = asParked(g, c); (e as any).home0 = [e.x, e.y]; e.hits = 1; streetFight(g, e); g.ui.bark('Driver', rnd(MAD));
}
/** somebody didn't get out of the way of your car in time */
export function runOver(g: Game, e: any, a: number, impact = 80) { if (e.downT > 0) return; HOOKS_up(g, e); sfx.play('hit'); scatter(g, e.px + 8, e.py + 8, 80); bowled(g, e, a, impact); }
const HOOKS_up = (g: Game, e: any) => (HK as any).standUp?.(g, e);
/** a fight in the street: people looking for one are nobody's business, unless a cop is standing there */
export function fightHeat(g: Game, story: boolean) { crime(g, story ? 0.12 : 0.3); }
/** a cop in the street, with his orders */
export function addCop(g: Game, x: number, y: number, stars: number) {
  const n = ++g.copSeq, lv = L(g), team: [string, number][] = stars >= 4 ? [['cop', lv], ['cop', lv + 1], ['cop', lv + 1]] : stars >= 3 ? [['cop', lv], ['cop', lv], ['cop', lv]] : stars >= 2 ? [['cop', lv], ['cop', lv]] : [['cop', lv]];
  const def: NpcDef = { id: 'cop' + n, x, y, dir: 'down', look: 'cop', name: 'Police',
    trainer: { name: 'POLICE', range: 5, team, flag: '__cop' + n, money: 0, intro: rnd(['Stop right there! You match the description: hoodie, red eyes, smells like a festival.', 'POLICE! Hands where I can see them! ...Slowly! I said slowly!', 'You! Yes, you! Don\'t make me run, I just ate.']), lose: 'Ugh... Fine. Get lost before backup gets here.', after: '' } };
  const e = makeEnt(def.id, x, y, 'down', LOOKS.cop, def); g.world.ents.push(e); return e;
}
/** what it costs to make them look the other way */
export const fineOf = (g: Game) => { const s = Math.floor(g.wanted); return Math.round((25 + 45 * s * s) * (0.6 + L(g) / 25) / 5) * 5; };
/** caught by a cop: with a star or two there's still something to talk about */
export async function payFine(g: Game, e: Ent) {
  const s = Math.floor(g.wanted), n = fineOf(g); if (s >= 4 || (g as any).form) { await g.say(e.def!.trainer!.intro, 'POLICE'); return false; }
  const i = await g.ask(s >= 3 ? 'Three stars. That\'s not a fine anymore, that\'s a donation. Or we do it the hard way.' : e.def!.trainer!.intro, [`PAY $${n}`, 'FIGHT'], 'POLICE', 1); if (i === 1) return false;
  if (g.save.money < n) { await g.say('That\'s all you have? That\'s not a fine, that\'s an insult.', 'POLICE'); return false; }
  g.addMoney(-n); g.save.wanted = 0; g.law.evading = false; g.law.seenT = 0; (g as any).calmT = g.clock + 6; g.ui.toast('FINE PAID. YOU\'RE FREE TO GO'); await g.say(rnd(['Drive safe. Walk safe. Whatever it is you do, do it over there.', 'A receipt? Funny. He wants a receipt.']), 'POLICE'); return true;
}
async function carjack(g: Game, c: Car) {
  const W = g.world; const i = W.cars.indexOf(c); if (i < 0) return;
  W.cars.splice(i, 1); (g as any).jackFight = false; g.coop?.jacked(c.id);
  const v = newVehicle({ kind: 'car', x: c.x + c.w / 2, y: c.y + c.h / 2, ang: (c as any).ang ?? ANG[c.dir], color: c.police ? '#f2f2f0' : c.color, police: c.police, seed: c.id });
  W.vehicles.push(v); sfx.play('hit'); g.shakeT = 0.15; (v as any).shakeT = 0.5; { const p = g.player as any; turn(p, Math.atan2(v.y - p.py - 8, v.x - p.px - 8)); p.punchC = 1; p.punchT = p.punchD = 0.32; p.punchHit = true; }
  await g.wait(0.4);
  // the driver is out on the asphalt before you're in. A friend's street: his PC says who it is and what he does about it
  if (!g.coop?.pics) dragged(g, { x: c.x, y: c.y, w: c.w, h: c.h, ang: (c as any).ang, dir: c.dir }, !!c.police);
  else if (!c.police) await g.wait(0.3);
  if (c.police) g.addWanted(2); else crime(g, 0.8);
  if ((g as any).jackFight) { if (!W.vehicles.includes(v)) W.vehicles.push(v); return; }   // he has you by the hood: first him, then the car
  g.set('stoleCount', (g.flag('stoleCount') || 0) + 1); g.set('jackCount', (g.flag('jackCount') || 0) + 1);
  if (!W.vehicles.includes(v)) W.vehicles.push(v);
  g.enterVehicle(v);
  if (!g.flag('driveTut') || !g.flag('driveTut2')) await g.driveTutorial();
}

// ------------------------------------------------------------------ police
/** Can a cop at (ax, ay) see the tile (bx, by)? Buildings, walls and big props block the view. */
export function lineOfSight(g: Game, ax: number, ay: number, bx: number, by: number) {
  const W = g.world, n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2);
  for (let i = 1; i < n; i++) {
    const x = Math.floor(ax + 0.5 + (bx - ax) * i / n), y = Math.floor(ay + 0.5 + (by - ay) * i / n);
    if ((x === ax && y === ay) || (x === bx && y === by)) continue;
    if (x < 0 || y < 0 || x >= W.w || y >= W.h || W.solid[y * W.w + x]) return false;
  }
  return true;
}
const COP_EYES = 8, CAR_EYES = 10;
type Cop = Ent & { search?: { x: number; y: number }; lostT?: number };
/** nobody arrests a cat, and nobody sees a mole */
const unseen = (g: Game) => (g as any).form?.id === 'cat' || !!(g as any).digging;
export class Law {
  /** somebody has just reported it: for a while they look for you with everything they have, and no star goes out */
  hold = 0;
  evading = false; seenT = 0; spawnT = 2; carT = 4; bustT = 0; moveT = 0;
  /** where the police last saw you: they head there and search around it */
  last: { x: number; y: number; map: string } | null = null;
  /** stars went up: everybody now knows where you are, for a moment */
  alarm(g?: Game) {
    this.seenT = Math.max(this.seenT, 3); this.spawnT = Math.min(this.spawnT, 1.2); this.carT = Math.min(this.carT, 2.5);
    if (g) this.last = { ...this.playerTile(g), map: g.save.map };
  }
  /** you went over into the next area: they still know where they saw you */
  crossed(from: string, to: string, dx: number, dy: number) { const l = this.last; if (l && l.map === from) this.last = { x: l.x - dx, y: l.y - dy, map: to }; }
  /** how far around the last place they saw you they look (tiles). It's the red circle on the map */
  radius(g: Game) { return 6 + 2 * Math.min(5, Math.floor(g.wanted)); }
  outside(g: Game) { const l = this.last; if (!l) return false; if (l.map !== g.save.map) return true; const p = this.playerTile(g); return Math.hypot(p.x - l.x, p.y - l.y) > this.radius(g); }
  playerTile(g: Game) { return g.drive ? { x: Math.floor(g.drive.x / T), y: Math.floor(g.drive.y / T) } : { x: g.player.x, y: g.player.y }; }
  /** is the player currently visible to this cop? */
  copSees(g: Game, c: Ent) {
    if (g.hiding || c.hidden || unseen(g)) return false;
    const p = this.playerTile(g);
    return Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)) <= COP_EYES && lineOfSight(g, c.x, c.y, p.x, p.y);
  }
  carSees(g: Game, v: Vehicle) {
    if (g.hiding || unseen(g)) return false;
    const p = this.playerTile(g), vx = Math.floor(v.x / T), vy = Math.floor(v.y / T);
    return Math.max(Math.abs(vx - p.x), Math.abs(vy - p.y)) <= CAR_EYES && lineOfSight(g, vx, vy, p.x, p.y);
  }
  tick(g: Game, dt: number) {
    const W = g.world, p = g.player, stars = Math.floor(g.wanted);
    for (const c of W.ents.filter(e => e.id.startsWith('cop'))) if (g.flag(c.def!.trainer!.flag)) { vanish(g, c); this.spawnT = Math.max(this.spawnT, 7); this.seenT = 0; } // beat them: a few seconds to run
    const cops = W.ents.filter(e => e.id.startsWith('cop')) as Cop[];
    const cars = W.vehicles.filter(v => (v as PV).pursuit) as PV[];
    if (stars < 1 || W.def.indoor) {
      // under one star it's only "heat": nobody is after you yet, and it cools off by itself
      if (cops.length) W.ents = W.ents.filter(e => !e.id.startsWith('cop'));
      for (const v of cars) { v.pursuit = false; v.speed = 0; }
      if (W.def.indoor && stars >= 1) { this.evading = true; g.save.wanted = Math.max(0, g.wanted - dt / 5); } // lying low indoors
      else { this.evading = false; g.save.wanted = Math.max(0, g.wanted - dt / 25); }
      this.bustT = 0;
      return;
    }
    if (!this.last || this.last.map !== g.save.map) this.last = { ...this.playerTile(g), map: g.save.map };
    const me = this.playerTile(g), last = this.last;
    // --- who can see you right now?
    const seenBy = cops.filter(c => this.copSees(g, c)), carsSee = cars.filter(v => this.carSees(g, v));
    const seen = seenBy.length > 0 || carsSee.length > 0;
    if (seen) { this.seenT = Math.max(this.seenT, 1.5); last.x = me.x; last.y = me.y; } else this.seenT -= dt;
    // a cop walking right past your dumpster might lift the lid
    if (g.hiding && !g.busy) for (const c of cops) if (!c.moving && Math.abs(c.x - me.x) + Math.abs(c.y - me.y) <= 1 && Math.random() < dt * 0.3) {
      const R = (g as any).remote; if (R) { c.dir = 'down'; R('lid', { id: c.id }); break; }
      g.unhide(true); c.dir = Math.abs(me.x - c.x) > Math.abs(me.y - c.y) ? (me.x > c.x ? 'right' : 'left') : (me.y > c.y ? 'down' : 'up');
      g.runScript(async () => { await g.say('(The lid lifts. A flashlight. A mustache.)'); await g.say('Well, well. Taking out the trash?', 'Police'); await g.trainerEncounter(c); });
      break;
    }
    this.evading = this.seenT <= 0;
    // nobody sees you: a star goes out every ten seconds, faster outside the circle they're searching and faster in a dumpster
    this.hold = Math.max(0, this.hold - dt);
    if (this.evading && this.hold <= 0) { g.save.wanted = Math.max(0, g.wanted - dt / (g.hiding ? 4 : this.outside(g) ? 5 : 10) * (rank(g) >= 3 ? 1.5 : 1)); if (g.wanted < 1) { g.save.wanted = Math.min(g.wanted, 0.4); g.ui.toast('YOU LOST THEM'); sfx.play('success'); } }
    // --- reinforcements: one cop per star (max 3), out of your sight, near where you were last seen.
    //     Near the Patision police station they come straight out of the door.
    const st = STATIONS[g.save.map], nearSt = !!st && Math.abs(st.x - me.x) + Math.abs(st.y - me.y) < 18;
    const want = Math.min(3, stars) + (nearSt ? 1 : 0);
    this.spawnT -= dt;
    if (cops.length < want && this.spawnT <= 0) {
      this.spawnT = stars >= 3 ? 4 : 6;
      let spot: { x: number; y: number } | null = null;
      if (nearSt && !W.blocked(st!.x, st!.y)) spot = st!;
      for (let i = 0; i < 80 && !spot; i++) {
        const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 6, x = Math.round(last.x + Math.cos(a) * r), y = Math.round(last.y + Math.sin(a) * r);
        if (W.blocked(x, y) || W.tile(x, y) === '"' || Math.max(Math.abs(x - me.x), Math.abs(y - me.y)) < 6) continue;
        if (i < 60 && lineOfSight(g, x, y, me.x, me.y) && Math.max(Math.abs(x - me.x), Math.abs(y - me.y)) <= COP_EYES) continue; // don't pop up in plain view
        spot = { x, y };
      }
      if (spot) {
        addCop(g, spot.x, spot.y, stars);
        g.ui.toast(spot === st ? 'COPS LEAVING THE STATION' : 'POLICE SEARCHING THE AREA');
      }
    }
    // --- cops on foot: chase you while they see you, otherwise go to where you were last seen and search around it
    this.moveT -= dt;
    if (this.moveT <= 0) {
      this.moveT = stars >= 3 ? 0.24 : 0.32;
      for (const c of cops) {
        if (c.moving || c.busy || c.hidden) continue;
        if (Math.abs(c.x - me.x) + Math.abs(c.y - me.y) > 26) { vanish(g, c); continue; }
        let tx: number, ty: number;
        if (seenBy.includes(c)) {
          tx = me.x; ty = me.y; c.search = undefined;
          if (Math.abs(me.x - c.x) + Math.abs(me.y - c.y) <= 1) { c.dir = Math.abs(me.x - c.x) > Math.abs(me.y - c.y) ? (me.x > c.x ? 'right' : 'left') : (me.y > c.y ? 'down' : 'up'); continue; }
        } else {
          if (!c.search || (c.x === c.search.x && c.y === c.search.y) || Math.random() < 0.04) {
            const r = Math.abs(c.x - last.x) + Math.abs(c.y - last.y) > 2 ? 0 : 5; // first walk to the spot, then poke around it
            c.search = { x: last.x + Math.round((Math.random() * 2 - 1) * r), y: last.y + Math.round((Math.random() * 2 - 1) * r) };
          }
          tx = c.search.x; ty = c.search.y;
        }
        const d = g.pathStep(c.x, c.y, tx, ty, c);
        if (d && !W.step(c, d, seenBy.includes(c) ? (stars >= 4 ? 5.6 : stars >= 3 ? 5.2 : 4.6) : 3.6)) c.dir = d;
        else if (!d) c.search = undefined;
      }
    }
    // --- patrol cars while you drive
    if (g.drive || stars >= 3) {   // from three stars on they come by car, even when you're on foot
      this.carT -= dt;
      const wantCars = !g.drive ? (stars >= 5 ? 2 : 1) : stars >= 4 ? 3 : stars >= 2 ? 2 : 1;
      if (cars.length < wantCars && this.carT <= 0) { this.carT = 7; spawnPatrol(g, last); }
    }
    for (const v of cars) stepPatrol(g, v, dt, stars, carsSee.includes(v) ? null : last);
    // they pull up next to you and jump out
    if (!g.drive) for (const v of cars as any[]) if (!v.empty && Math.abs(v.speed) < 14 && Math.hypot(v.x / T - me.x, v.y / T - me.y) < 5) { v.empty = true; v.pursuit = false; v.speed = 0; let n = 0; for (const [ox, oy] of [[0, -2], [0, 2], [2, 0], [-2, 0], [1, -2], [1, 2]]) { const x = Math.floor(v.x / T) + ox, y = Math.floor(v.y / T) + oy; if (n >= (stars >= 4 ? 2 : 1) || x < 0 || y < 0 || x >= W.w || y >= W.h || W.blocked(x, y) || W.tile(x, y) === 'X') continue; addCop(g, x, y, stars); n++; } this.carT = 14; }
    // --- boxed in by a patrol car while (almost) stopped = busted
    if (g.drive && !g.busy) {
      const d = g.drive, close = cars.some(v => Math.hypot(v.x - d.x, v.y - d.y) < 34);
      this.bustT = close && Math.abs(d.speed) < 20 ? this.bustT + dt : Math.max(0, this.bustT - dt * 2);
      if (this.bustT > 1.2) { this.bustT = 0; const R = (g as any).remote; if (R) R('busted'); else g.runScript(() => busted(g), 'must'); }
    }
  }
}
export async function busted(g: Game) {
  if (!g.drive) return;
  const W = g.world, d = g.drive;
  g.exitVehicle();
  await g.say(rnd(['OUT OF THE CAR! NOW! On the ground!', 'Engine off! Hands on the wheel! ...Then out! Then hands up! Then on the ground!']), 'Police');
  const stars = Math.floor(g.wanted), lv = L(g);
  const team: [string, number][] = stars >= 3 ? [['cop', lv], ['cop', lv + 1], ['cop', lv + 1]] : [['cop', lv], ['cop', lv]];
  const r = await g.startBattle(team, 'POLICE', 0);
  if (r !== 'win') return;
  // their car is now sitting there with the keys in it
  const pc = (W.vehicles.filter(v => (v as PV).pursuit) as PV[]).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
  if (pc) { pc.pursuit = false; pc.speed = 0; await g.say('(The officers are down. Their patrol car sits there, engine running, lights spinning. Just saying.)'); }
}
/** a patrol car appears on a road out of sight, already heading your way */
function spawnPatrol(g: Game, last: { x: number; y: number }) {
  const W = g.world, me = g.law.playerTile(g), px = me.x, py = me.y, tx = last.x, ty = last.y, cand: { x: number; y: number; ang: number }[] = [];
  for (const r of W.def.roads) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    const dist = Math.max(Math.abs(x - tx), Math.abs(y - ty)), dp = Math.max(Math.abs(x - px), Math.abs(y - py)); if (dist < 7 || dist > 18 || dp < 9) continue;
    const ang = r.dir === 'h' ? (x < tx ? 0 : Math.PI) : (y < ty ? Math.PI / 2 : -Math.PI / 2);
    cand.push({ x, y, ang });
  }
  const away = cand.filter(c => !Traffic.inView?.(W, c.x * T + 8, c.y * T + 8)); if (away.length) cand.splice(0, cand.length, ...away);   // never out of thin air in front of you
  for (let k = 0; k < 20 && cand.length; k++) {
    const c = cand.splice(Math.floor(Math.random() * cand.length), 1)[0];
    const v = newVehicle({ kind: 'car', x: c.x * T + 8, y: c.y * T + 8, ang: c.ang, color: '#f2f2f0', police: true }) as PV;
    if (g.vehHits(v, v.x, v.y, v.ang)) continue;
    v.pursuit = true; v.speed = 40; W.vehicles.push(v);
    g.ui.toast('POLICE CAR IN PURSUIT');
    return;
  }
}
/** BFS over road tiles towards the target; ends at the road tile nearest to it */
function roadPath(g: Game, sx: number, sy: number, tx: number, ty: number) {
  const W = g.world, w = W.w, h = W.h, prev = new Int32Array(w * h).fill(-1);
  const ok = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && W.def.ground[y][x] === 'r' && !W.solid[y * w + x];
  const start = sy * w + sx; prev[start] = start;
  const q = [start]; let best = start, bd = Math.abs(sx - tx) + Math.abs(sy - ty);
  for (let i = 0; i < q.length; i++) {
    const k = q[i], x = k % w, y = (k - x) / w, dd = Math.abs(x - tx) + Math.abs(y - ty);
    if (dd < bd) { bd = dd; best = k; } if (dd === 0) break;
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ax, ny = y + ay; if (!ok(nx, ny)) continue; const nk = ny * w + nx; if (prev[nk] >= 0) continue; prev[nk] = k; q.push(nk); }
  }
  const out: { x: number; y: number }[] = [];
  for (let k = best; k !== start; k = prev[k]) out.push({ x: (k % w) * T + 8, y: Math.floor(k / w) * T + 8 });
  return out.reverse();
}
function stepPatrol(g: Game, v: PV & { cruise?: { x: number; y: number } }, dt: number, stars: number, search: { x: number; y: number } | null) {
  const W = g.world, d = g.drive;
  let tx = d ? d.x : g.player.px + 8, ty = d ? d.y : g.player.py + 8;
  if (search) {
    // lost sight of you: drive to the last place they saw you, then cruise the nearby streets
    if (!v.cruise || Math.hypot(v.cruise.x - v.x, v.cruise.y - v.y) < 30) {
      const near = Math.hypot(search.x * T + 8 - v.x, search.y * T + 8 - v.y) < 60;
      v.cruise = near ? { x: (search.x + Math.round((Math.random() * 2 - 1) * 12)) * T + 8, y: (search.y + Math.round((Math.random() * 2 - 1) * 12)) * T + 8 } : { x: search.x * T + 8, y: search.y * T + 8 };
    }
    tx = v.cruise.x; ty = v.cruise.y;
  } else v.cruise = undefined;
  const dist = Math.hypot(tx - v.x, ty - v.y);
  v.pT = (v.pT ?? 0) - dt;
  if (v.pT <= 0) { v.pT = 0.45; v.path = roadPath(g, Math.floor(v.x / T), Math.floor(v.y / T), Math.floor(tx / T), Math.floor(ty / T)); }
  let aim = { x: tx, y: ty };
  if (dist > 46 && v.path) {
    while (v.path.length > 1 && Math.hypot(v.path[0].x - v.x, v.path[0].y - v.y) < 18) v.path.shift();
    if (v.path.length) aim = v.path[Math.min(2, v.path.length - 1)];
  }
  const diff = angleWrap(Math.atan2(aim.y - v.y, aim.x - v.x) - v.ang);
  if (v.speed >= 0) v.ang += clamp(diff, -3.3 * dt, 3.3 * dt);
  let top = maxSpeed(v) * (search ? 0.6 : d ? 0.82 + 0.04 * stars : 0.45) * (Math.abs(diff) > 1.2 ? 0.4 : Math.abs(diff) > 0.5 ? 0.7 : 1);
  if (!d && !search && dist < 56) top = 0;                // you're on foot: they pull up and the officers get out
  if ((v.stuckT ?? 0) < 0) { v.stuckT! += dt; top = -45; }   // backing out of a dead end
  v.speed += (top - v.speed) * Math.min(1, dt * 2);
  const nx = v.x + Math.cos(v.ang) * v.speed * dt, ny = v.y + Math.sin(v.ang) * v.speed * dt;
  const hit = g.vehHits(v, nx, ny, v.ang);
  if (!hit || hit.kind === 'ent') { if (!hit) { v.x = nx; v.y = ny; } if ((v.stuckT ?? 0) > 0) v.stuckT = 0; return; }
  if (hit.kind === 'veh' && d && Math.hypot(d.x - v.x, d.y - v.y) < 40) {
    // ramming you
    if (Math.abs(v.speed) > 30 && g.hitCool <= 0) { g.hitCool = 0.6; d.speed *= 0.55; g.shakeT = 0.2; sfx.play('hit'); (g as any).remote?.('ram'); }
    v.speed *= 0.4; return;
  }
  v.speed *= 0.3;
  if ((v.stuckT ?? 0) >= 0) { v.stuckT = (v.stuckT ?? 0) + dt; if (v.stuckT! > 1) { v.stuckT = -0.8; v.ang += (Math.random() < 0.5 ? 1 : -1) * 0.5; } }
}

// dumpsters: lift the lid and hide inside while the police are after you
{
  const base = SCRIPTS.obj_dumpster;
  SCRIPTS.obj_dumpster = async (g, e) => {
    if (g.wanted < 1) return base(g, e);
    const i = await g.ask('(It smells like the end of the world in there. But nobody looks inside a dumpster.)', ['HIDE INSIDE', 'NO'], undefined, 1);
    if (i === 0) { g.hide(); await g.say('(You climb in and pull the lid down. Something squishes. Don\'t think about it.)'); }
  };
}

// vending machines: buy a drink or a snack, use it right away to get your HP back, or keep it for later
export const VEND = [
  { name: 'DRINKS', items: ['water', 'cola', 'energy'] },
  { name: 'SNACKS', items: ['chips', 'choco', 'croissant'] },
  { name: 'COFFEE', items: ['freddo', 'frappe', 'water'] },
];
SCRIPTS.obj_vending = async (g) => {
  const m = VEND[g.lastObj?.v ?? 0];
  for (;;) {
    const opts = [...m.items.map(k => `${ITEMS[k].name}  $${cost(g, ITEMS[k].price)}   +${ITEMS[k].heal} HP${ITEMS[k].speed ? ' · FAST' : ''}`), 'LEAVE'];
    const i = await g.ui.choose(opts, { cancel: opts.length - 1, rich: { kind: 'shop', title: `${m.name} MACHINE`, right: `$${g.save.money}`, foot: '(It hums. It always hums.)', rows: m.items.map(k => ({ name: ITEMS[k].name, icon: ITEMS[k].icon, color: ITEMS[k].color, price: `$${cost(g, ITEMS[k].price)}`, own: g.save.bag[k] || 0, desc: ITEMS[k].desc, stat: `+${ITEMS[k].heal} HP${ITEMS[k].speed ? ' · FAST' : ''}` })) } });
    if (i === opts.length - 1) return;
    const id = m.items[i], it = ITEMS[id];
    if (g.save.money < cost(g, it.price)) { await g.say('(The machine looks at your coins with contempt.)'); continue; }
    g.addMoney(-cost(g, it.price));
    if (Math.random() < 0.08) {
      sfx.play('bump');
      const k = await g.ask(`(*whirr... clunk.* The ${it.name} is stuck behind the glass, hanging by one corner.)`, ['KICK IT', 'WALK AWAY'], undefined, 1);
      if (k === 1) continue;
      sfx.play('hit'); g.shakeT = 0.15;
      if (Math.random() < 0.6) { g.save.bag[id] = (g.save.bag[id] || 0) + 1; await g.say(`(*BANG* Two ${it.name}s fall out. Justice.)`); }
      else { await g.say('(*BANG* Nothing. The machine wins. The machine always wins.)'); continue; }
    } else sfx.play('bump');
    const k = await g.ask(`(*CLUNK* A ${it.name} drops into the tray.)`, ['USE IT NOW', 'KEEP IT'], undefined, 1);
    const n = g.save.bag[id] = (g.save.bag[id] || 0) + 1; if (k === 0) { if (await g.useItem(id)) g.save.bag[id]--; if (g.save.bag[id] < n) continue; }   // it's in the bag first, so using it is the same as always
    g.ui.toast(`+1 ${it.name.toUpperCase()}`);
  }
};
