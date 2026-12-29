// What people do about it: somebody you hit too hard doesn't get up again, somebody saw it and phones, the police go to where
// it happened and look for you there. Drivers whose car you hit get out, take your plate, or put their foot down.
// All of it runs where the street runs (alone: here; online: at the host's, `g` being the friend who did it).
import { T, Dir } from './core';
import type { Game } from './game';
import { makeEnt, type Ent } from './world';
import { sfx } from './sfx';
import { PEDS, driverOut, asParked, addCop } from './law';
import { newVehicle } from './vehicles';
import { streetFight, scatter } from './punch';
import { turn } from './walk';
import { gearStats, WEAPONS, LOOKS } from './data';
import { lose } from './respect';
import { powerOf } from './enchant';

type E = Ent & Record<string, any>;
const rnd = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const nm = (e: E) => (e.def as any)?.name || 'Passer-by';
export const isKid = (e: E) => /^kid|teen/.test(String((e.def as any)?.look || '')), isDog = (e: E) => (e.look as any)?.kind === 'dog';
const isCop = (e: E) => e.id.startsWith('cop') || (e.def as any)?.look === 'cop';
const ped = (e: E) => (e.def as any)?.ped as number | undefined;

/** how much somebody can take before he goes down, and how hard you hit */
const SOFT: Record<string, number> = { oldman: 2, grandma: 2, nightowl: 2.4, nurse: 2.6, tourist: 2.8, hooligan: 4.4, gymgirl: 4 };
export const tough = (e: E) => SOFT[(e.def as any)?.look] ?? 3;
export function force(g: Game) {
  const p = g.player as any; let k = 1, blade = false;
  try { const w = WEAPONS[gearStats(g.save.party[0]).weapon] as any; if (w && w.kind !== 'fist') { blade = ['knife', 'bottle', 'gun'].includes(w.kind); k = blade ? 1.8 : 1.45; } } catch { /* bare hands */ }
  const E = powerOf(g.save.party[0]).weapon; if (E) k *= 1 + 0.08 * E.n; if (p.heldChair) k = Math.max(k, 1.6); if ((g as any).form) k = Math.max(k, 1.8); if (p.punchC === 4) return { k: 2, lethal: 0.06 };   // a flying kick: he's on the floor, but that's all
  return { k: k * (p.punchC === 3 ? 1.5 : 1), lethal: blade ? 0.75 : k > 1.2 ? 0.5 : 0.28 };
}

// ------------------------------------------------------------------ the police hear about it
/** can somebody at (ax, ay) see (bx, by)? Walls and buildings are in the way, benches and bushes aren't */
function sees(g: Game, ax: number, ay: number, bx: number, by: number) {
  const W = g.world, n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2); for (let i = 1; i < n; i++) { const x = Math.floor(ax + 0.5 + (bx - ax) * i / n), y = Math.floor(ay + 0.5 + (by - ay) * i / n); if ((x === ax && y === ay) || (x === bx && y === by)) continue; if (x < 0 || y < 0 || x >= W.w || y >= W.h || W.full[y * W.w + x]) return false; } return true;
}
const at = (g: Game) => g.law.playerTile(g);
/** a policeman (or a police car in the traffic) who can see this spot */
export function copWatching(g: Game, x: number, y: number) {
  const W = g.world; if ((g as any).form?.id === 'cat') return false;
  return W.ents.some((e: E) => isCop(e) && !e.hidden && !(e.downT > 0) && Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) <= 9 && sees(g, e.x, e.y, x, y))
    || (W.cars as any[]).some(c => c.police && c.ready && !c.gone && Math.hypot(c.x + c.w / 2 - x * T - 8, c.y + c.h / 2 - y * T - 8) < 10 * T) || (W.vehicles as any[]).some(v => v.pursuit && Math.hypot(v.x - x * T - 8, v.y - y * T - 8) < 10 * T);
}
/** at least this many stars, and a little more if you already had them */
export function stars(g: Game, n: number) { const d = n - g.wanted; if (d <= 0) { g.addWanted(0.35); return; } const fx = gearStats(g.save.party[0]).effects; g.addWanted((d + 0.05) / (fx.has('mask') ? 0.5 : 1) / (fx.has('quiet') ? 0.75 : 1)); }
/** a police car that happens to be driving past turns its lights on */
function respond(g: Game, x: number, y: number) {
  const W = g.world, c = (W.cars as any[]).filter(c => c.police && c.ready && !c.gone).sort((a, b) => Math.hypot(a.x - x * T, a.y - y * T) - Math.hypot(b.x - x * T, b.y - y * T))[0]; if (!c || Math.hypot(c.x - x * T, c.y - y * T) > 16 * T) return;
  W.cars.splice(W.cars.indexOf(c), 1); const v = newVehicle({ kind: 'car', x: c.x + c.w / 2, y: c.y + c.h / 2, ang: c.ang ?? 0, color: '#f2f2f0', police: true }) as any; v.pursuit = true; v.speed = c.v || 0; W.vehicles.push(v); sfx.play('siren', 0.5);
}
/** a policeman saw it: no phone call needed */
export function caught(g: Game, x: number, y: number, n: number) { if (!copWatching(g, x, y)) return false; if (g.wanted < n) g.ui.toast('THE POLICE SAW THAT'); stars(g, n); respond(g, x, y); return true; }
/** somebody who saw it gets his phone out: in a few seconds the police know, unless something stops him */
export function witness(g: Game, x: number, y: number, n: number, max = 1, not: E[] = []) {
  if (caught(g, x, y, n >= 2 ? 3 : 1)) return 1; const W = g.world;
  const l = (W.ents as E[]).filter(e => !not.includes(e) && ped(e) !== undefined && !e.hidden && !isKid(e) && !isDog(e) && !isCop(e) && !(e.downT > 0) && !(e.callT > 0) && !e.mad && (!e.busy || e.panic > 0) && Math.hypot(e.x - x, e.y - y) <= 9 && sees(g, e.x, e.y, x, y)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, max);
  l.forEach((e, i) => phone(g, e, x, y, n, 3 + i * 1.4 + Math.random() * 1.5)); if (l.length) g.ui.toast('SOMEBODY\'S CALLING THE POLICE'); return l.length;
}
export function phone(g: Game, e: E, x: number, y: number, n: number, t: number, stay = false) { e.callT = t; e.callN = n; e.callAt = [x, y]; e.by = g; e.busy = true; if (!stay) e.panic = Math.max(e.panic || 0, t + 3); e.bubble = '!'; e.bubbleT = t; }
const CALL = { hit: ['Police?! There\'s a guy here HITTING people!', 'Hello, police? Yes. Yes, him AGAIN.', 'I\'m calling them! I\'m CALLING them!'], dead: ['POLICE! He KILLED him! He just... he KILLED him!', 'Send everybody. EVERYBODY. There\'s a man on the ground and he\'s not getting up!', 'He\'s DEAD! No, not the caller, ma\'am, the OTHER one!'], car: ['Yes, officer, a hoodie. No, I don\'t have insurance. Is that relevant?', 'I have his plate! It ends in... a number!', 'He hit my car and he\'s LEAVING! They always leave!'] };
/** the call went through: they know what happened, and where. Not where you are now */
function called(g0: Game, e: E) {
  const g = (e.by || g0) as Game, [x, y] = e.callAt || [e.x, e.y], n = e.callN || 0.6, me = at(g), was = g.wanted; e.by = undefined;
  g.ui.bark(nm(e), rnd(e.car ? CALL.car : n >= 2 ? CALL.dead : CALL.hit)); if (n < 1) g.addWanted(n); else stars(g, n);
  if (g.wanted >= 1 && was < 1 && Math.hypot(me.x - x, me.y - y) > 3) { g.law.last = { x, y, map: g.save.map }; g.law.seenT = Math.min(g.law.seenT, 0.4); }
  if (g.wanted >= 1) { g.law.hold = Math.max(g.law.hold, 16); g.law.spawnT = Math.min(g.law.spawnT, 0.8); }
  if (!(e.panic > 0) && !e.car) e.busy = false;
}

// ------------------------------------------------------------------ people on the ground
export function floor(g: Game, e: E, a: number, secs: number) { const w = g.world; e.mad = null; e.panic = 0; e.callT = 0; e.walk = null; e.moving = false; e.px = e.x * T; e.py = e.y * T; e.busy = true; e.downT = secs; e.kos = (e.kos || 0) + 1; turn(e, w.layAngle(e.px + 8, e.py + 8.5, a)); }
/** he isn't getting up again */
export function kill(g: Game, e: E, a?: number) {
  if (e.dead || isKid(e) || isDog(e)) return; if (a !== undefined) floor(g, e, a, 600); e.dead = true; e.deadT = 0; e.downT = 600; e.busy = true; e.callT = 0; e.panic = 0; e.mad = null; e.bubbleT = 0; (e.def as any).script = undefined; e.def = { ...(e.def as any), script: undefined, roam: true } as any;
  g.ui.toast(rnd([`${nm(e).toUpperCase()} IS DEAD`, `${nm(e).toUpperCase()} ISN'T GETTING UP`])); lose(g, 2, 'THAT WENT TOO FAR'); scatter(g, e.px + 8, e.py + 8, 130); e.found = witness(g, e.x, e.y, 2.05, 2, [e]) > 0;
}
/** out cold, or worse */
export function goDown(g: Game, e: E, a: number, lethal: number, secs = 6) { floor(g, e, a, secs); if (Math.random() < lethal + (e.kos > 1 ? 0.35 : 0)) kill(g, e); else witness(g, e.x, e.y, 1.02, 1, [e]); }
/** back on his feet: he runs, he phones, or he has a word with you */
function upAgain(g: Game, e: E) {
  e.busy = false; e.dmg = 0; e.hits = 1; const who = (e.by || g) as Game, t = PEDS[ped(e) ?? 5], me = at(who), d = Math.hypot(me.x - e.x, me.y - e.y), r = Math.random();
  if (ped(e) !== undefined && d < 9 && r < { fight: 0.55, maybe: 0.2, pay: 0.05, guilt: 0.05 }[t.rob]) { e.mad = { t: 0, g: who }; e.busy = true; who.ui.bark(nm(e), rnd(['Is that ALL you got?', 'I\'m not done. I\'m NOT done.', 'My turn.'])); return; }
  e.panic = 8; e.busy = true; if (ped(e) !== undefined && r > 0.6) { phone(who, e, e.x, e.y, 1.02, 3.5); }
}
const FOUND = ['There\'s a man lying here! He\'s not MOVING!', 'Oh my God. Oh my GOD. Somebody call somebody!', 'Sir? Sir? ...He\'s not a sir anymore.'];

/** once a frame for the whole street (punch.ts calls it) */
let findT = 0;
export function reactTick(g: Game, dt: number) {
  const W = g.world, pics = !!g.coop?.pics; findT -= dt; const look = findT <= 0; if (look) findT = 0.5;
  for (const e of [...W.ents] as E[]) {
    if (pics) continue;
    if (e.dead) {
      e.deadT += dt; e.downT = 600; const near = Math.min(...[g.player, ...(W.mates || [])].map((p: any) => Math.hypot(p.px - e.px, p.py - e.py)));
      if ((e.deadT > 45 && near > 15 * T) || (e.deadT > 150 && near > 9 * T)) { W.ents.splice(W.ents.indexOf(e), 1); continue; }
      // nobody saw it happen, but somebody comes past
      if (look && !e.found && e.deadT > 5) { const f = (W.ents as E[]).find(q => q !== e && ped(q) !== undefined && !q.hidden && !q.busy && !q.seat && !isKid(q) && !isDog(q) && Math.hypot(q.x - e.x, q.y - e.y) < 4.5 && sees(g, q.x, q.y, e.x, e.y)); if (f) { e.found = true; g.ui.bark(nm(f), rnd(FOUND)); phone(g, f, e.x, e.y, 1.05, 4); } }
      continue;
    }
    if (e.callT > 0 && !e.hidden && !(g.busy && !g.coop)) { e.callT = Math.max(0, e.callT - dt); if (e.callT === 0) called(g, e); }
    if (e.mad) angry(e, dt);
    else if (e.car && !(e.callT > 0) && !(e.panic > 0) && !(e.downT > 0) && !e.hidden) backIn(g, e, dt);
  }
}
export function wakes(g: Game, e: E) { if (ped(e) === undefined) { e.panic = 8; e.busy = false; } else upAgain(g, e); }

// ------------------------------------------------------------------ somebody's coming for you
/** he walks (well, storms) over to whoever did it */
function angry(e: E, dt: number) {
  const m = e.mad, g = m.g as Game, W = g.world, d: any = g.drive, p = g.player as any, px = d ? d.x : p.px + 8, py = d ? d.y : p.py + 8.5, r = Math.hypot(e.px + 8 - px, e.py + 8.5 - py); m.t += dt; if (e.moving || e.hidden || e.downT > 0) return;
  if (r < (d ? 30 : 22) && (!d || Math.abs(d.speed) < 16)) { m.w = (m.w || 0) + dt; turn(e, Math.atan2(py - e.py - 8.5, px - e.px - 8)); if (m.w > (d ? 0.7 : 0.15) && !g.busy) { e.mad = null; e.busy = false; if (d) g.ui.bark(nm(e), rnd(['OUT. Out of the car. NOW.', 'Get OUT here and say that to my BUMPER!'])); streetFight(g, e as any); } return; }
  if (m.t > 11 || r > 13 * T) { e.mad = null; if (m.told) { e.panic = 0; e.busy = false; return; } g.ui.bark(nm(e), rnd(['Yeah, RUN! I saw your FACE!', 'I got your plate! I GOT your PLATE!'])); phone(g, e, e.x, e.y, 1.02, 2.5, true); return; }
  const me = at(g), q = g.pathStep(e.x, e.y, me.x, me.y, e as any); if (!q || !W.step(e, q as Dir, 4.6)) { m.stuck = (m.stuck || 0) + dt; if (m.stuck > 3) m.t = 99; }
}
/** all quiet: a driver who left his car in the road goes back to it and drives on */
function backIn(g: Game, e: E, dt: number) {
  const W = g.world, { v, c } = e.car; if (!W.vehicles.includes(v) || v.stolen || v.rider || g.drive === v || Math.hypot(v.x - c.x - c.w / 2, v.y - c.y - c.h / 2) > 6) { e.car = null; e.busy = false; return; }
  e.busy = true; e.backT = (e.backT || 0) + dt; if (e.backT < 3 || e.moving) return;
  const [hx, hy] = e.home0 || [e.x, e.y], r = Math.hypot(e.x - hx, e.y - hy) * T; if (r > 27 && e.backT < 14) { const q = g.pathStep(e.x, e.y, hx, hy, e as any); if (q) W.step(e, q as Dir, 2.6); else e.backT += 0.5; return; }
  if (r > 27) { const far = Math.min(...[g.player, ...(W.mates || [])].map((p: any) => Math.hypot(p.px - e.px, p.py - e.py))) > 10 * T; if (!far) { e.tries = (e.tries || 0) + 1; e.backT = 4; if (e.tries > 3) { e.car = null; e.busy = false; } return; } }   // no way through, and nobody's looking: he's in his car
  W.ents.splice(W.ents.indexOf(e), 1); W.vehicles.splice(W.vehicles.indexOf(v), 1); c.v = 0; c.a = 0; c.stun = 0.6; c.dents = 0; W.cars.push(c); sfx.play('door', 0.5);
}

// ------------------------------------------------------------------ cars
const MAD = ['Do you know what this car COSTS? Neither do I! I\'m still paying it!', 'That\'s it. THAT\'S IT. Out I come.', 'My CAR! You animal! My CAR!'];
/** you drove into a car with somebody in it */
export function crash(g: Game, c: any, impact: number) {
  const W = g.world; c.shakeT = 0.5; c.dents = (c.dents || 0) + (impact > 105 ? 2 : 1); const x = Math.floor((c.x + c.w / 2) / T), y = Math.floor((c.y + c.h / 2) / T);
  if (c.police) { g.ui.bark('Police', rnd(['You hit a police car. A POLICE car.', 'Dispatch? You won\'t believe this one.'])); stars(g, 2); respond(g, x, y); return; }
  if (!caught(g, x, y, 1)) g.addWanted(0.2); const r = Math.random();
  if (c.turn || (c.dents < 2 && r < 0.4)) { c.honkT = 1; g.ui.bark('Driver', rnd(['HEY! Where did you learn to drive? DID you?', 'The red one is the BRAKE!', 'Are you BLIND?'])); return; }
  if (r < 0.55) { W.traffic.flee(c); g.ui.bark('Driver', rnd(['NOPE. Nope nope nope.', 'Not my car. Not my problem. Not my car!'])); return; }
  const e = driverOut(g, c) as E; if (!e) { c.honkT = 1; return; } e.car = asParked(g, c); e.home0 = [e.x, e.y]; scatter(g, e.px + 8, e.py + 8, 40);
  if (r < 0.85 || PEDS[ped(e)!].rob === 'fight') { e.mad = { t: 0, g }; e.busy = true; e.hits = 1; g.ui.bark('Driver', rnd(MAD)); } else { phone(g, e, e.x, e.y, 1.02, 4, true); g.ui.bark('Driver', 'Don\'t move! I\'m calling the police! And my wife!'); }
}
/** you beat up a parked car, and it's somebody's */
export function owner(g: Game, v: any) {
  if (v.told || v.stolen) return; v.told = true; const W = g.world; const l: E[] = (W.ents as E[]).filter(e => ped(e) !== undefined && !e.busy && !e.hidden && !e.seat && !isKid(e) && !(e.downT > 0) && Math.hypot(e.px - v.x, e.py - v.y) < 11 * T).sort((a, b) => Math.hypot(a.px - v.x, a.py - v.y) - Math.hypot(b.px - v.x, b.py - v.y)); const e = l[0]; if (!e) return;
  e.walk = null; e.busy = true; e.hits = 1; e.mad = { t: 0, g }; e.bubble = '!'; e.bubbleT = 2; g.ui.bark(nm(e), rnd(['That\'s MY car! HEY! That\'s MY CAR!', 'Get away from my car! She\'s SENSITIVE!']));
}
/** a car and a person, and the car won */
export function bowled(g: Game, e: E, a: number, impact: number) {
  goDown(g, e, a + Math.PI, impact > 118 ? 0.75 : impact > 90 ? 0.4 : 0.1, 4); if (!e.dead) g.ui.bark(nm(e), rnd(['...I\'m fine. I\'m FINE. I\'m suing.', 'Did anybody get the plate?', 'My hip! My OTHER hip!']));
}
(window as any).__react = { goDown, kill, crash, bowled, witness, phone, owner, makeEnt, LOOKS, get PEDS() { return PEDS; }, get addCop() { return addCop; } };
