// THINGS THAT JUST HAPPEN. Every few minutes on foot in the city somebody steals a bag in front of you, two drivers fight over a fender, a tourist is lost, a drunk wants to bet, a dog has had
// enough of its owner, a man runs away from his own wedding. Nothing of it is a mission: do something, or keep walking, and it goes on without you.
//
// How it works. Whoever runs the street (alone: you; online: the host, or a friend who is somewhere else) makes it happen: he picks the kind, turns passers-by into the people of the scene and
// moves them (`EV`). They're called ev_<kind>_<role>_<number>, so every PC knows who they are. TALKING to them runs at the PC of whoever talks, like everybody else's talk, and what came of it
// goes back to the one who runs the street in one flag, `evR`: which scene, what happened. When it's over they become ordinary passers-by again and walk off.
import { T, Dir, DX, DY } from './core';
import { SCRIPTS, HOOKS } from './story';
import { LOOKS } from './data';
import { makeEnt, Ent, World } from './world';
import { PEDS, driverOut, asParked } from './law';
import { pathTo } from './schedule';
import { near, city } from './near';
import { respect, L } from './story3';
import { lose } from './respect';
import { PLACES } from './worldmap';
import { sfx } from './sfx';
import { thump } from './rumble';
import type { Game } from './game';

type E = Ent & Record<string, any>;
export interface Ev { n: number; kind: string; w: World; who: Record<string, E>; t: number; st: string; cars?: { v: any; c: any; x: number; y: number }[]; d: Record<string, any> }
interface Kind { id: string; hrs?: [number, number][]; /** can it be now? */ ok?: (g: Game) => boolean; start: (g: Game) => Ev | null; tick: (g: Game, ev: Ev, dt: number) => void; talk: (g: Game, e: E, role: string, n: number) => Promise<void> }
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)], R = (a: number, b: number) => a + Math.random() * (b - a), ME = 'MARS';
Object.assign(LOOKS, { bride: { female: true, skin: '#f0c8a8', hair: '#6a3a20', style: 'long', shirt: '#ffffff', pants: '#ffffff', shoes: '#f4f4f4', x3: { top: { kind: 'jacket', color: '#ffffff', inner: '#f4ece4', long: true }, mouth: 'flat' } } } as any);

/** everybody near hears it, online too */
const bark = (g: Game, who: string, text: string) => { g.ui.bark(who, text); g.coop?.heard(text, who); };
const ped = (look: string) => Math.max(0, PEDS.findIndex(p => p.look === look));
/** what came of it: from whoever had to do with it to whoever runs the street */
const tell = (g: Game, n: number, st: string, x: any = 0) => { g.set('evR', [n, st, x, g.coop?.s.me || '']); g.coop?.persist(); };
const told = (g: Game, n: number): [number, string, any, string] | null => { const r = g.flag('evR') as any; return Array.isArray(r) && r[0] === n ? r as any : null; };
/** of these people, who and which scene? */
const roleOf = (e: Ent) => { const q = e.id.split('_'); return { kind: q[1], role: q[2], n: +q[3] }; };

// ------------------------------------------------------------------ people
/** where I am, and my friends, seen from the area of this scene */
function us(g: Game, ev: Ev): { px: number; py: number; x: number; y: number }[] { const n = ev.w === g.world ? { dx: 0, dy: 0 } : near(g).find(q => q.w === ev.w); if (!n) return []; const b = g.brawl?.bodies.find((q: any) => q.ctl === 'p1') as any, me = b ? { px: b.x - 8, py: b.y - 13 } : g.drive ? { px: g.drive.x - 8, py: g.drive.y - 8 } : g.player; return [me, ...(g.world.mates || []).filter(m => !m.hidden)].map(p => { const px = p.px - n.dx * T, py = p.py - n.dy * T; return { px, py, x: Math.round(px / T), y: Math.round(py / T) }; }); }
export const closest = (g: Game, ev: Ev, e: Ent) => us(g, ev).map(p => ({ ...p, d: Math.hypot(p.px - e.px, p.py - e.py) / T })).sort((a, b) => a.d - b.d)[0] || { px: 0, py: 0, x: 0, y: 0, d: 999 };
const gap = (a: Ent, b: { px: number; py: number }) => Math.hypot(a.px - b.px, a.py - b.py) / T;
const look = (e: Ent, p: { px: number; py: number }) => { if (e.moving) return; const dx = p.px - e.px, dy = p.py - e.py; e.dir = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up'; (e as any).faceA = undefined; };
const defOf = (id: string, e: { x: number; y: number }, lk: string, name: string) => ({ id, x: e.x, y: e.y, dir: 'down', look: lk, script: 'surprise', name, wander: 0 } as any);
/** somebody new, round the corner: far enough that you don't see him appear, near enough that he can walk to you */
function arrive(g: Game, kind: string, role: string, n: number, lk: string, name: string, r0 = 14, r1 = 19): E | null {
  const w = g.world, p = g.player, W = w.w, seen = new Int16Array(W * w.h).fill(-1), q = [p.y * W + p.x], l: [number, number][] = []; if (p.x < 0 || p.y < 0 || p.x >= W || p.y >= w.h) return null; seen[q[0]] = 0;
  for (let i = 0; i < q.length; i++) { const k = q[i], x = k % W, y = (k / W) | 0; if (seen[k] > 34) break; for (const d of ['right', 'left', 'down', 'up'] as Dir[]) { const nx = x + DX[d], ny = y + DY[d], nk = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= w.h || seen[nk] >= 0 || (!w.roamOk(nx, ny) && (seen[k] > 6 || w.blocked(nx, ny))) /* you may be standing in the road yourself */ || w.edgeBlocked(x, y, d)) continue; seen[nk] = seen[k] + 1; q.push(nk); const dx = Math.abs(nx - p.x), dy = Math.abs(ny - p.y); if ((dx >= r0 || dy >= 11) && dx < r1 + 4 && !w.blocked(nx, ny) && !(g.world.mates || []).some(m => Math.abs(m.x - nx) < r0 && Math.abs(m.y - ny) < 10)) l.push([nx, ny]); } }
  if (!l.length) return null; const [x, y] = l[Math.floor(Math.random() * Math.min(l.length, 24))], id = `ev_${kind}_${role}_${n}`, e = makeEnt(id, x, y, 'down', LOOKS[lk], defOf(id, { x, y }, lk, name)) as E; w.ents.push(e); return e;
}
/** a passer-by who is already there gets a part in it */
function cast(g: Game, kind: string, role: string, n: number, looks: string[], name: (k: number) => string, d0 = 3.5, d1 = 10): E | null {
  const p = g.player, l = (g.world.ents as E[]).filter(e => { const k = (e.def as any)?.ped; if (k === undefined || e.hidden || e.busy || e.seat || e.walk || e.mad || e.downT > 0 || e.panic > 0 || e.dead || e.emote || !looks.includes(PEDS[k].look)) return false; const d = Math.hypot(e.px - p.px, e.py - p.py) / T; return d > d0 && d < d1; }); if (!l.length) return null;
  const e = pick(l), k = (e.def as any).ped as number; e.id = `ev_${kind}_${role}_${n}`; e.def = defOf(e.id, e, PEDS[k].look, name(k)); e.roam = undefined; e.pedK = k; return e;
}
/** back to being nobody in particular */
function nobody(e: E) { const k = e.pedK ?? ped(String(e.def?.look || 'guy')); e.prop = null; e.emote = null; e.rt = null; e.busy = false; e.bubbleT = 0; e.id = 'ped' + (900 + Math.floor(Math.random() * 90000)); e.def = { id: e.id, x: e.x, y: e.y, dir: 'down', look: PEDS[k].look, script: 'walker', name: PEDS[k].name, wander: 0, roam: true, ped: k } as any; e.roam = undefined; e.wanderT = 0.3; }
/** walks there, tile by tile, and finds another way if somebody stands in this one */
export function send(ev: Ev, e: E, x: number, y: number) { const path = pathTo(ev.w, e.x, e.y, x, y, e); e.rt = path && path.length ? { path, i: 0, tries: 0, x, y } : null; return !!e.rt; }
export function stride(ev: Ev, e: E, sp: number) {
  const r = e.rt; if (!r || e.moving || e.downT > 0 || e.busy) return; if (r.i >= r.path.length) { e.rt = null; return; }
  if (ev.w.step(e, r.path[r.i], sp)) { r.i++; r.tries = 0; if (e.carry > 0) { e.t = Math.min(0.9, e.carry * sp); e.carry = 0; } return; } if (++r.tries > 9) { r.tries = 0; const p = pathTo(ev.w, e.x, e.y, r.x, r.y, e, true); if (p && p.length) { r.path = p; r.i = 0; } else e.rt = null; }
}
/** runs wherever you aren't */
function flee(g: Game, ev: Ev, e: E, sp: number) {
  if (!e.moving && (!e.rt || e.rt.i >= e.rt.path.length || (e.rt.i > 2 && e.rt.i % 4 === 0 && closest(g, ev, e).d < 3))) { const P = us(g, ev); let best: Dir[] | null = null, top = -99; for (let k = 0; k < 5; k++) { const l = ev.w.roamRoute(e.x, e.y); if (!l) break; let x = e.x, y = e.y, m = 99; l.forEach((d, i) => { x += DX[d]; y += DY[d]; if (i < 9) for (const p of P) m = Math.min(m, Math.hypot(p.x - x, p.y - y) + i * 0.2); }); const s = m + Math.min(...P.map(p => Math.hypot(p.x - x, p.y - y)), 30) * 0.35; if (s > top) { top = s; best = l; } } e.rt = best ? { path: best, i: 0, tries: 0, x: e.x, y: e.y } : null; }
  stride(ev, e, sp);
}
/** comes up to whoever is nearest and stops in front of him. true = he's there */
export function come(g: Game, ev: Ev, e: E, sp: number, dt: number) { const p = closest(g, ev, e); if (p.d < 2.1 || (e.kerb && p.d < 6.5 && !e.moving && !e.rt && Math.round(p.px / T) === e.kerb[0] && Math.round(p.py / T) === e.kerb[1])) { if (!e.moving) { e.rt = null; look(e, p); } return !e.moving; } e.seekT = (e.seekT || 0) - dt; if (e.seekT <= 0 && !e.moving) { e.seekT = 1.1; const s = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([a, b]) => ({ x: p.x + a, y: p.y + b })).filter(q => !ev.w.blocked(q.x, q.y, e) && ev.w.tile(q.x, q.y) !== 'r').sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0]; if (s) { e.kerb = null; send(ev, e, s.x, s.y); } else {   // you're standing in the road: he comes as far as the kerb
      const l: { x: number; y: number; d: number }[] = []; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const x = p.x + i, y = p.y + j, d = Math.hypot(i, j); if (d <= 5.5 && ((x === e.x && y === e.y) || ev.w.roamOk(x, y) && !ev.w.blocked(x, y, e))) l.push({ x, y, d: d + 0.12 * Math.hypot(x - e.x, y - e.y) }); } l.sort((a, b) => a.d - b.d);
      for (const q of l.slice(0, 3)) if ((q.x === e.x && q.y === e.y) || send(ev, e, q.x, q.y)) { if (q.x === e.x && q.y === e.y) e.rt = null; e.kerb = [Math.round(p.px / T), Math.round(p.py / T)]; break; } } } stride(ev, e, sp); return false; }
const num = () => 1 + Math.floor(Math.random() * 1e6);
export const ev = (g: Game, n: number, kind: string, who: Record<string, E>, st: string, d: any = {}): Ev => ({ n, kind, w: g.world, who, t: 0, st, d });
const mark = (e: E, s: string, t = 1.6) => { e.bubble = s; e.bubbleT = t; };

// ------------------------------------------------------------------ my hands: a bag that isn't mine
let BAG: { n: number; cash: number; t: number; map: string } | null = null;
const free = (g: Game) => { const a = g as any; return !g.busy && g.scene === 'world' && !g.cine && g.fade === 0 && !g.pause && !g.ui.active && !g.drive && !g.riding && !g.hiding && !(a.flyH > 0) && !a.digging && !((g.player.z || 0) > 2.5); };

// ------------------------------------------------------------------ what can happen
export const KINDS: Kind[] = [];
// ---- a bag changes hands
KINDS.push({ id: 'thief', hrs: [[8, 24], [0, 2]],
  start: g => { const n = num(), v = cast(g, 'thief', 'owner', n, ['tourist', 'grandma', 'suit', 'party', 'nurse', 'oldman'], k => PEDS[k].name); if (!v) return null; const t = arrive(g, 'thief', 'thief', n, 'hooligan', 'Bag thief', 12, 17); if (!t) { nobody(v); return null; } const q = ev(g, n, 'thief', { owner: v, thief: t }, 'come'); send(q, t, v.x, v.y); return q; },
  tick(g, q, dt) {
    const v = q.who.owner, t = q.who.thief, r = told(g, q.n);
    if (q.st === 'come') { stride(q, t, 4.9); if (!t.rt && !t.moving && gap(t, v) > 1.6) { if (q.t > 12 || !send(q, t, v.x, v.y)) q.st = 'end'; } if (gap(t, v) < 1.5) { q.st = 'run'; q.t = 0; t.rt = null; t.prop = { k: 'bag' }; v.hurtT = 0.4; mark(v, '!', 3); mark(t, '!'); sfx.play('swing'); bark(g, v.def!.name!, pick(['MY BAG! STOP HIM! HE\'S GOT MY BAG!', 'HEY! That\'s my BAG! Somebody! You! In the hoodie!', 'THIEF! He took my bag! My SANDWICH is in there!'])); g.ui.toast('CATCH THE THIEF, OR DON\'T'); } return; }
    if (q.st === 'run') { look(v, t); if (r && r[1] !== 'go') { q.st = 'held'; q.t = 0; t.rt = null; } else flee(g, q, t, 4.55); if (q.st !== 'run') return; if (q.t > 42 || closest(g, q, t).d > 30) { bark(g, v.def!.name!, pick(['Gone. My keys were in there. And my OTHER keys.', 'It\'s fine. It was a fake. Like him. Like everything.'])); q.st = 'end'; } return; }
    if (q.st === 'held') { if (r?.[1] === 'bag' || r?.[1] === 'go') { if (r[1] === 'bag') { t.prop = null; nobody(t); t.panic = 5; t.busy = true; delete q.who.thief; q.st = 'wait'; q.t = 0; } else { q.st = 'run'; q.t = 20; tell(g, 0, ''); } } else if (q.t > 45) q.st = 'end'; return; }
    if (q.st === 'wait') { const p = closest(g, q, v); if (p.d < 9) look(v, p); if (Math.floor(q.t / 6) !== Math.floor((q.t - dt) / 6)) mark(v, '!'); if (r?.[1] === 'back' || r?.[1] === 'kept' || q.t > 140) { if (r?.[1] === 'kept') { v.emote = { id: 'finger', t: 0, dur: 2, end: 0 }; } q.st = 'end'; } }
  },
  async talk(g, e, role, n) {
    const name = e.def!.name!;
    if (role === 'owner') {
      if (BAG?.n === n) { const c = BAG.cash, i = await g.ask(pick(['You got it! Is that it? That\'s it! Give it here, give it here!', 'I saw it all. You FLEW. Well, you jogged, with feeling. Can I have it?']), ['HERE\'S YOUR BAG', 'WHAT BAG?'], name, -1);
        if (i < 0) return; BAG = null; if (i === 0) { const tip = Math.round(R(35, 80) / 5) * 5; await g.say(pick(['Everything\'s still in it! Even the sandwich! ...He took a bite. Who takes a BITE?', 'You\'re a good kid. I\'m going to tell people there\'s one.', 'I have to give you something. It\'s what was in the side pocket. Don\'t look at the receipts.']), name); g.addMoney(tip); respect(g, 2); tell(g, n, 'back'); }
        else { await g.say(pick(['THAT bag. In your HAND.', 'The one with my NAME on it!']), name); g.addMoney(c); lose(g, 4, 'YOU ROBBED THE ROBBED'); tell(g, n, 'kept'); if (Math.random() < 0.4) { await g.say('I\'m calling somebody. I\'m calling EVERYBODY.', name); g.addWanted(1); } } return; }
      await g.say(pick(['Don\'t stand here! RUN! He went THAT way!', 'He\'s got a green shirt and my whole LIFE!']), name); return;
    }
    await g.say(pick(['What? Never seen a man with a handbag? It\'s the twenty-first century.', '(He\'s breathing like a man who steals things for a living and smokes for a hobby.)']), name);
  } });
/** you ran into him */
async function caught(g: Game, e: E, n: number) {
  tell(g, n, 'caught'); thump(0.8, 0.6, 0.2); sfx.play('hit'); g.shakeT = 0.15; e.hurtT = 0.4; e.rt = null; const N = 'Bag thief';
  const i = await g.ask(pick(['OKAY! Okay. You\'re fast. Do you ever think about doing this professionally?', 'Ow! It isn\'t even HEAVY! Who carries a bag this light? It\'s a cry for help!', 'Fine. FINE. You know what, I was about to give it back. Ask anybody. Ask me.']), ['GIVE ME THE BAG', 'GO. I DIDN\'T SEE YOU'], N, 1);
  if (i !== 0) { await g.say('You\'re a gentleman. I\'m going to steal something really nice and think of you.', N); tell(g, n, 'go'); return; }
  if (Math.random() < 0.35) { await g.say(pick(['Then TAKE it.', 'You want the bag? You get the hand that holds the bag.']), N); const r = await g.startBattle([['pickpocket', L(g)]], undefined, 20, [e], { street: true }); if (r !== 'win') { tell(g, n, 'go'); return; } } else await g.say(pick(['Here. It smells of mints anyway.', 'Take it. I only wanted to FEEL something.']), N);
  BAG = { n, cash: Math.round(R(45, 130) / 5) * 5, t: 130, map: g.save.map }; tell(g, n, 'bag'); sfx.play('success'); g.ui.toast('GOT: SOMEBODY\'S BAG. THEY\'RE WAITING FOR IT');
}

// ---- a dog who has had enough
KINDS.push({ id: 'dog', hrs: [[7, 22]],
  start: g => { const n = num(), d = arrive(g, 'dog', 'dog', n, pick(['dog2', 'straydog']), 'Biscuit', 12, 17), o = d && arrive(g, 'dog', 'owner', n, pick(['guy', 'nurse', 'student']), 'Dog owner', 15, 21); if (!d || !o) { if (d) g.world.ents.splice(g.world.ents.indexOf(d), 1); return null; } const q = ev(g, n, 'dog', { dog: d, owner: o }, 'in'), p = g.player; send(q, d, p.x, p.y); return q; },
  tick(g, q, dt) {
    const d = q.who.dog, o = q.who.owner, r = told(g, q.n); void dt;
    if (q.st === 'in') { stride(q, d, 4.7); if ((closest(g, q, d).d < 5.5 || !d.rt && !d.moving || q.t > 7) && !d.moving) { q.st = 'run'; q.t = 0; d.rt = null; bark(g, 'Dog owner', pick(['BISCUIT! Biscuit, come BACK! He doesn\'t come back. He\'s never come back!', 'Somebody grab that dog! He answers to Biscuit! He DOESN\'T answer to Biscuit!'])); g.ui.toast('CATCH BISCUIT, OR DON\'T'); } }
    else if (q.st === 'run') { if (r && r[1] !== 'go') { q.st = 'held'; q.t = 0; d.rt = null; } else { flee(g, q, d, 4.7); if (q.t > 45 || closest(g, q, d).d > 30) { bark(g, 'Dog owner', 'He\'ll be home before me. He has a key. Don\'t ask.'); q.st = 'end'; } } }
    else if (q.st === 'held') { if (r?.[1] === 'go') { q.st = 'run'; q.t = 22; tell(g, 0, ''); } else if (r?.[1] === 'back' || q.t > 40) q.st = 'end'; }
    if (q.st !== 'end') { o.seekT = (o.seekT || 0) - dt; if (gap(o, d) > 1.6) { if (o.seekT <= 0 && !o.moving) { o.seekT = 0.9; send(q, o, d.x, d.y); } stride(q, o, q.st === 'held' ? 5.2 : 3.4); } else { o.rt = null; look(o, d); } }
  },
  async talk(g, _e, role) { if (role === 'dog') await g.say('(He looks at you as if you were both late for the same train.)'); else await g.say(pick(['Did he say where he was going?', 'I trained him myself. I\'ve trained him to do THIS.']), 'Dog owner'); } });
async function gotDog(g: Game, d: E, n: number) {
  tell(g, n, 'caught'); thump(0.4, 0.5, 0.2); sfx.play('grass'); if (await g.ask('(You\'ve got him. He\'s got your sleeve. It\'s not clear who caught whom.)', ['HOLD HIM', 'RUN, BISCUIT. BE FREE'], undefined, 1) !== 0) { await g.say('(He looks back once. It\'s a good look. It says: I won\'t forget this. He\'s forgotten it already.)'); tell(g, n, 'go'); return; }
  const o = g.world.ents.find(q => q.id === `ev_dog_owner_${n}`) as E | undefined; await g.play(dt => { d.px += 0 * dt; return !o || o.hidden || gap(o, d) < 2.4 || (d.holdK = (d.holdK || 0) + dt) > 9 ? 'ok' : undefined; }); d.holdK = 0;
  await g.say(pick(['BISCUIT! Oh, thank you. He never lets ANYBODY... is he eating your sleeve? He\'s eating your sleeve.', 'You caught him! Nobody\'s ever caught him! The last one was a mailman, and he moved to Ohio.']), 'Dog owner'); const c = Math.round(R(20, 45) / 5) * 5; await g.say('Here, for the sleeve.', 'Dog owner'); g.addMoney(c); respect(g, 1); tell(g, n, 'back');
}

// ---- where is...?
const WAYS: [string, number, number][] = [['NORTH', 0, -1], ['EAST', 1, 0], ['SOUTH', 0, 1], ['WEST', -1, 0]];
/** which way is it from here? null if it's too close, or neither one way nor the other */
export function wayTo(g: Game, map: string, x: number, y: number): string | null { const C = city(g.maps).l, a = C.get(g.save.map), b = C.get(map); if (!a || !b) return null; const dx = b.x + x - a.x - g.player.x, dy = b.y + y - a.y - g.player.y; if (Math.hypot(dx, dy) < 22 || Math.abs(Math.abs(dx) - Math.abs(dy)) < Math.max(Math.abs(dx), Math.abs(dy)) * 0.3) return null; return Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'EAST' : 'WEST' : dy > 0 ? 'SOUTH' : 'NORTH'; }
KINDS.push({ id: 'tourist', hrs: [[8, 22]],
  start: g => { const n = num(), u = cast(g, 'tourist', 'lost', n, ['tourist'], () => 'Lost tourist', 3.5, 14) || arrive(g, 'tourist', 'lost', n, 'tourist', 'Lost tourist'); if (!u) return null; u.prop = { k: 'map' }; return ev(g, n, 'tourist', { lost: u }, 'come'); },
  tick(g, q, dt) { const u = q.who.lost, r = told(g, q.n); if (r) { q.st = 'end'; return; } if (u.busy) { q.t = Math.min(q.t, 20); return; } if (come(g, q, u, 2.9, dt)) { if (q.st === 'come') { q.st = 'ask'; q.t = 0; mark(u, '?', 3); bark(g, 'Lost tourist', pick(['Excuse me! You look like you live here. I\'m sorry.', 'Hello! Please! My map is from 1988 and it\'s in German!', 'Excuse me, do you speak map?'])); } else if (Math.floor(q.t / 7) !== Math.floor((q.t - dt) / 7)) mark(u, '?'); } if (q.t > 32) { if (q.st === 'ask') bark(g, 'Lost tourist', 'Nobody here speaks map.'); q.st = 'end'; } },
  async talk(g, e, _r, n) {
    const N = 'Lost tourist', l = PLACES.filter(p => !(p as any).when && city(g.maps).l.has(p.map)).map(p => ({ p, w: wayTo(g, p.map, p.x, p.y) })).filter(q => q.w); if (!l.length) { await g.say('We\'re looking for the sea. Is it... wet? Near here?', N); tell(g, n, 'done'); return; }
    const { p, w } = pick(l), o = WAYS.map(q => q[0]), i = await g.ask(pick([`We have been walking for three hours. Where is "${p.label}"?`, `My wife says "${p.label}" is behind us. I say it's in front of us. We don't talk anymore. Who is right?`, `"${p.label}". It has four stars. One of them is mine. Which way?`]), [...o.map(s => 'GO ' + s), 'I\'M LOST TOO'], N, 4);
    e.prop = null; if (i < 0 || i === 4) { await g.say(pick(['Then we\'ll be lost together! No? No. Okay.', 'Honest. My guidebook says that doesn\'t happen here.']), N); tell(g, n, 'done'); return; }
    if (o[i] === w) { const c = Math.round(R(15, 45) / 5) * 5; await g.say(pick([`${w}! I SAID ${w}! Ha! I'm going to be unbearable at dinner. Here, for you.`, 'You are a lighthouse! A small, tired lighthouse! Take this, please.']), N); g.addMoney(c); respect(g, 1); }
    else { await g.say(pick([`${o[i]}! Thank you! You have a very honest face!`, `${o[i]}. Good. Finally somebody who KNOWS.`]), N); await g.wait(0.4); g.ui.toast(`IT'S ${w} OF HERE. HE'LL SEE MORE OF THE CITY THIS WAY`); } tell(g, n, 'done');
  } });

// ---- a man with a theory and twenty dollars
KINDS.push({ id: 'drunk', hrs: [[17, 24], [0, 5]],
  start: g => { const n = num(), u = arrive(g, 'drunk', 'man', n, 'drunk', 'Betting man'); if (!u) return null; u.prop = { k: 'beer' }; u.pedK = ped('oldman'); return ev(g, n, 'drunk', { man: u }, 'come'); },
  tick(g, q, dt) { const u = q.who.man, r = told(g, q.n); if (r?.[1] === 'fall') { u.downT = 2.6; u.hurtT = 0.2; sfx.play('land'); tell(g, 0, ''); q.st = 'end'; return; } if (r) { q.st = 'end'; return; } if (u.busy) { q.t = Math.min(q.t, 20); return; } if (come(g, q, u, 1.9, dt)) { if (q.st === 'come') { q.st = 'ask'; q.t = 0; mark(u, '$', 3); bark(g, 'Betting man', pick(['You. YOU. You look like somebody who\'d bet twenty dollars.', 'Hey! Champion! I\'ve got twenty dollars and a THEORY!'])); } } if (q.t > 36) { if (q.st === 'ask') bark(g, 'Betting man', 'I\'d have won. I\'d have WON, pal!'); q.st = 'end'; } },
  async talk(g, e, _r, n) {
    const N = 'Betting man', $ = 20, k = Math.floor(Math.random() * 4); if (g.save.money < $) { await g.say('You haven\'t got twenty dollars? Me neither! Ha! ...Then what are we DOING here?', N); tell(g, n, 'done'); return; }
    const pay = async (won: boolean, a: string, b: string) => { await g.say(won ? a : b, N); g.addMoney(won ? $ : -$); if (won) { sfx.play('coin'); } };
    if (k === 0) { const i = await g.ask('Twenty dollars says I can stand on one leg for five seconds. FIVE. People have been to the moon for less.', ['YOU\'LL FALL ($20)', 'NO, THANKS'], N, 1); if (i !== 0) { await g.say('Coward. Beautiful coward.', N); tell(g, n, 'done'); return; } e.prop = null; e.emote = { id: 'tree', t: 0, dur: 1, end: 0 }; for (const s of ['ONE...', 'TWO...', 'THR...']) { g.ui.bark(N, s); await g.wait(0.9); } e.emote = null;
      if (Math.random() < 0.7) { tell(g, n, 'fall'); e.downT = 2.4; sfx.play('land'); await g.wait(1.1); await pay(true, '(From the ground:) The moon was easier. Here. Don\'t tell my leg.', ''); } else { await pay(false, '', 'FIVE! FIVE! Did you SEE that? I used to be a flamingo! Twenty, please!'); tell(g, n, 'done'); } return; }
    if (k === 1) { const i = await g.ask('I flip a coin. You say heads, or you say tails. If you\'re right, it\'s twenty. That\'s the whole idea. It took me all day.', ['HEADS ($20)', 'TAILS ($20)', 'NO, THANKS'], N, 2); if (i === 2 || i < 0) { await g.say('Wise. I don\'t trust the coin either.', N); tell(g, n, 'done'); return; } sfx.play('swing'); await g.wait(0.7); sfx.play('coin'); if (Math.random() < 0.12) await g.say('(It lands in his beer. You both look at it for a while. Nobody wins. Everybody learns something.)'); else await pay(Math.random() < 0.5, 'You\'re a witch. Take it. TAKE it.', 'HA! The coin knows me! The coin and I go way BACK!'); tell(g, n, 'done'); return; }
    if (k === 2) { const i = await g.ask('Twenty dollars says I can guess your name. First try.', ['GO AHEAD ($20)', 'NO, THANKS'], N, 1); if (i !== 0) { await g.say('It\'s Kevin. I knew it. Bye, Kevin.', N); tell(g, n, 'done'); return; } await g.say('Hmmmm. Don\'t help me. Don\'t HELP me. It\'s short. It\'s angry. It\'s...', N); await g.say(pick(['KEVIN.', 'BARBARA.', 'STEVE. With two E\'s. In different places.']), N); await pay(true, 'No? ...Your parents made a mistake, pal. But a bet\'s a bet.', ''); tell(g, n, 'done'); return; }
    const i = await g.ask('One hand has a twenty in it. The other hand has... I don\'t remember. Pick.', ['LEFT ($20)', 'RIGHT ($20)', 'NO, THANKS'], N, 2); if (i === 2 || i < 0) { await g.say('That\'s what my wife said. About the hand.', N); tell(g, n, 'done'); return; } await pay(Math.random() < 0.5, 'That\'s the one! How did you... I have to change my hands.', '(It\'s a very old shrimp.) House wins!'); tell(g, n, 'done');
  } });

// ---- two drivers and one fender
const YELL = [['You BRAKED!', 'It was RED!'], ['It was orange!', 'Orange is a FRUIT! Stop is a LIGHT!'], ['My mother gave me that bumper!', 'Your mother drives BETTER!'], ['I\'m a dentist! I need these hands!', 'Then put them DOWN!'], ['Say that again!', 'I can\'t, I forgot it!']];
KINDS.push({ id: 'drivers', hrs: [[7, 24], [0, 1]],
  start: g => {
    const p = g.player, at = (c: any) => Math.hypot(c.x + c.w / 2 - p.px - 8, c.y + c.h / 2 - p.py - 8) / T, l = (g.world.activeCars() as any[]).filter(c => !c.police && !c.turn && at(c) > 3 && at(c) < 12 && c.x > 24 && c.y > 24 && c.x + c.w < g.world.w * T - 24 && c.y + c.h < g.world.h * T - 24).sort((a, b) => at(a) - at(b)), c = l[0]; if (!c) return null;
    const d = l.filter(q => q !== c && Math.hypot(q.x - c.x, q.y - c.y) < 5 * T)[0], n = num(), a = driverOut(g, c) as E | null; if (!a) return null; const b = (d ? driverOut(g, d) : driverOut(g, c)) as E | null; if (!b || (b.x === a.x && b.y === a.y)) { g.world.ents = g.world.ents.filter(q => q !== a && q !== b); return null; }
    const nm = ['Dentist', 'Plumber']; [a, b].forEach((e, i) => { e.pedK = (e.def as any).ped; e.id = `ev_drivers_${i ? 'b' : 'a'}_${n}`; e.def = defOf(e.id, e, PEDS[e.pedK].look, nm[i]); e.roam = undefined; }); const q = ev(g, n, 'drivers', { a, b }, 'walk', { i: 0, one: !d }); q.cars = [c, ...(d ? [d] : [])].map(k => { const r = asParked(g, k); return { ...r, x: r.v.x, y: r.v.y }; }); sfx.play('dent'); g.coop?.heard('(A crunch. Then two doors. Then two voices.)', ''); return q;
  },
  tick(g, q, dt) {
    const { a, b } = q.who, r = told(g, q.n), L0 = q.d;
    if (q.st === 'walk') { if (gap(a, b) < 1.3 && !a.moving && !b.moving) { q.st = 'fight'; q.t = 0; } else { b.seekT = (b.seekT || 0) - dt; if (b.seekT <= 0 && !b.moving) { b.seekT = 1; const s = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([i, j]) => ({ x: a.x + i, y: a.y + j })).find(z => !q.w.blocked(z.x, z.y, b)); if (s && !send(q, b, s.x, s.y) && q.t > 5) q.st = 'end'; } stride(q, b, 4); if (q.t > 9) q.st = 'end'; } return; }
    if (q.st !== 'fight') return; if (r) { if (r[1] === 'win') { const lo = r[2] ? a : b; lo.downT = 3.5; } q.st = 'end'; return; } if (a.busy || b.busy) { q.t = Math.min(q.t, 30); return; }
    look(a, b); look(b, a); L0.hit = (L0.hit ?? 0.6) - dt; if (L0.hit <= 0) { L0.hit = R(0.55, 1.1); const [x, y] = Math.random() < 0.5 ? [a, b] : [b, a]; x.punchT = x.punchD = 0.32; x.punchC = 1 + Math.floor(Math.random() * 3); y.hurtT = 0.3; const k = closest(g, q, a).d; if (k < 12) sfx.play('hit', Math.max(0.15, 0.7 - k * 0.05)); }
    for (const e of [a, b]) if (e.punchT > 0) e.punchT = Math.max(0, e.punchT - dt); L0.say = (L0.say ?? 0.2) - dt; if (L0.say <= 0 && closest(g, q, a).d < 10) { L0.say = 2.6; const y = L0.one && L0.i < 2 ? ['You walked into my CAR!', 'I was on a CROSSWALK! Mentally!'] : YELL[Math.floor(L0.i / 2) % YELL.length]; bark(g, L0.i % 2 ? 'Plumber' : 'Dentist', y[L0.i % 2]); L0.i++; }
    if (q.t > 44) { const lo = Math.random() < 0.5 ? a : b; lo.downT = 3.5; sfx.play('heavy'); bark(g, lo === a ? 'Plumber' : 'Dentist', 'And THAT\'S for the bumper.'); q.st = 'end'; }
  },
  async talk(g, e, role, n) {
    const N = e.def!.name!, other = g.world.ents.find(q => q.id === `ev_drivers_${role === 'a' ? 'b' : 'a'}_${n}`) as E | undefined; if (!other || other.hidden) { await g.say('He RAN. You saw it. He ran.', N); return; } other.busy = true;
    try {
      const i = await g.ask(pick(['What do YOU want? Can\'t you see we\'re exchanging insurance details?', 'Stay out of this! Or hold my glasses!']), ['BREAK IT UP', '$20 ON THE DENTIST', '$20 ON THE PLUMBER', 'JUST LOOKING'], N, 3); if (i < 0 || i === 3) return;
      if (i === 0) { if (Math.random() < 0.6) { await g.say(pick(['It\'s a scratch. Look at it. It\'s the best-looking thing on that car.', 'You\'re both blocking the street, and the street is winning.']), ME); await g.say('...It IS a scratch.', 'Dentist'); await g.say('I could fix that with a hammer. I fix everything with a hammer.', 'Plumber'); await g.say('You should come in about that tooth.', 'Dentist'); respect(g, 2); tell(g, n, 'peace'); }
        else { await g.say('Oh, NOW there\'s three of us.', 'Plumber'); await g.say('You know what we have in common, you and me?', 'Dentist'); await g.say('HIM.', 'Plumber'); const r = await g.startBattle([['gambler', L(g)], ['thug', L(g)]], undefined, 45, [role === 'a' ? e : other, role === 'a' ? other : e], { street: true }); if (r === 'win') respect(g, 1); tell(g, n, 'peace'); } return; }
      if (g.save.money < 20) { await g.say('With WHAT money?', N); return; } const on = i === 1 ? 0 : 1, lost = Math.random() < 0.5 ? 0 : 1; g.ui.toast('TWENTY DOLLARS. NO PRESSURE'); await g.say('(You step back. They look at each other. Somebody has put MONEY on this. They both stand up straighter.)');
      const A = role === 'a' ? [e, other] : [other, e]; await g.play(dt => { const d = e as any; d.fightT = (d.fightT || 0) + dt; const k = Math.floor(d.fightT / 0.42); if (k !== d.fightK) { d.fightK = k; const x = A[k % 2], y = A[1 - k % 2]; x.punchT = x.punchD = 0.3; x.punchC = 1 + k % 3; y.hurtT = 0.28; sfx.play('hit'); thump(0.2, 0.2, 0.08); } for (const q of A) if (q.punchT > 0) q.punchT = Math.max(0, q.punchT - dt); return d.fightT > 3.2 ? 'ok' : undefined; }); (e as any).fightT = 0;
      const lo = A[lost]; lo.downT = 3.5; sfx.play('heavy'); g.shakeT = 0.2; tell(g, n, 'win', lost ? 0 : 1); await g.wait(0.8); if (on !== lost) { await g.say(on ? 'THAT\'S plumbing.' : 'And don\'t eat anything solid for two hours.', on ? 'Plumber' : 'Dentist'); g.addMoney(20); } else { await g.say('(Your man is looking at the sky. He seems happy there.)'); g.addMoney(-20); }
    } finally { other.busy = false; }
  } });

// ---- a man in a suit, running
KINDS.push({ id: 'groom', hrs: [[10, 21]],
  start: g => { const n = num(), u = arrive(g, 'groom', 'man', n, 'suit', 'Man in a suit'); return u ? ev(g, n, 'groom', { man: u }, 'come') : null; },
  tick(g, q, dt) {
    const u = q.who.man, r = told(g, q.n);
    if (q.st === 'come' || q.st === 'ask') { if (r?.[1] === 'told') { q.st = 'off'; q.t = 0; u.rt = null; return; } if (u.busy) { q.t = Math.min(q.t, 14); return; } if (come(g, q, u, 4.6, dt) && q.st === 'come') { q.st = 'ask'; q.t = 0; mark(u, '!', 3); bark(g, 'Man in a suit', 'You! You never saw me! ...Come here, I have to tell you that you never saw me!'); } if (q.t > 24) { q.st = 'off'; q.t = 0; u.rt = null; } return; }
    if (u && q.st === 'off') { flee(g, q, u, 5); if (q.t > 7 && (closest(g, q, u).d > 11 || q.t > 13)) { nobody(u); delete q.who.man; const b = arrive(g, 'groom', 'bride', q.n, 'bride', 'Woman in white'); if (!b || q.w !== g.world) { q.st = 'end'; if (b) q.who.bride = b; return; } b.pedK = ped('party'); q.who.bride = b; q.st = 'bride'; q.t = 0; } else if (q.t > 20) q.st = 'end'; return; }
    const b = q.who.bride; if (!b) { q.st = 'end'; return; } if (r?.[1] === 'truth') { b.rt = null; q.st = 'after'; q.t = 0; tell(g, 0, ''); return; } if (r?.[1] === 'lie') { q.st = 'end'; return; } if (q.st === 'after') { flee(g, q, b, 5); if (q.t > 6) q.st = 'end'; return; }
    if (b.busy) { q.t = Math.min(q.t, 14); return; } if (come(g, q, b, 4.4, dt) && !q.d.b) { q.d.b = 1; q.t = 0; mark(b, '?', 3); bark(g, 'Woman in white', 'YOU! Did a man in a suit come past here? Sweating?'); } if (q.t > 26) q.st = 'end';
  },
  async talk(g, _e, role, n) {
    if (role === 'man') { const N = 'Man in a suit'; await g.say('(He\'s in a very good suit, with a flower in it. The flower is out of breath too.)'); const i = await g.ask('There are two hundred people in a church and one of them isn\'t me. If anybody asks, I went the other way. ANY other way. Fifty dollars.', ['I NEVER SAW YOU', 'GO BACK, MAN'], N, 1); if (i === 0) { g.addMoney(50); await g.say('You\'re the best man. I mean it. I HAD a best man. He\'s the one chasing me.', N); } else { await g.say('You haven\'t met her mother.', N); await g.say('(He has. You can see it.)'); } tell(g, n, 'told'); return; }
    const N = 'Woman in white'; await g.say('(A wedding dress, running shoes, and the look of somebody who did athletics in high school.)'); const i = await g.ask('Which way?', ['THAT WAY', 'NEVER SEEN HIM', 'WAS HE WORTH IT?'], N, 2);
    if (i === 0) { await g.say('Thank you. My father said whoever helps gets this. He had it ready. He\'s known for WEEKS.', N); g.addMoney(60); await g.say('(She ties her dress in a knot and goes. She\'s much faster than he is. He has perhaps four minutes left.)'); tell(g, n, 'truth'); return; }
    await g.say(i === 1 ? '...You\'re lying. You have a fifty sticking out of your pocket, and it smells of his aftershave.' : '...You know what? The DJ was. And the cake.', N); await g.say('(She sits down on the curb for a second. Then she starts to laugh, and it goes on for a while, and it\'s a good one.)'); await g.say('The cake is for two hundred people. I\'m going back to eat it. Take a piece of something. Take this.', N); g.giveAll({ koulouri: 1 }); respect(g, 2); tell(g, n, 'lie');
  } });

// ------------------------------------------------------------------ when, and who moves them
const S = { ev: null as Ev | null, next: 55, last: [] as string[], t: 0 };
const mayBe = (g: Game) => { const w = g.world.def as any; return free(g) && !w.indoor && !w.dream && !w.wild && !w.sewer && g.wanted < 1 && !g.chase && !g.watch && !g.flag('trip') && !g.flag('glassTrip') && !!g.flag('metGiorgio'); };
export function begin(g: Game, id?: string): boolean {
  if (S.ev) finish(g, S.ev); const h = g.hour, l = KINDS.filter(k => id ? k.id === id : !S.last.slice(-Math.min(4, KINDS.length - 2)).includes(k.id) && (k.hrs || [[0, 24]]).some(([a, b]) => h >= a && h < b) && (!k.ok || k.ok(g))).sort(() => Math.random() - 0.5);
  for (const k of l.slice(0, 3)) { const q = k.start(g); if (q) { S.ev = q; S.last.push(k.id); if (S.last.length > 8) S.last.shift(); return true; } } return false;
}
/** over: they go their way, the cars drive on */
function finish(g: Game, q: Ev) {
  S.ev = null; S.next = R(130, 230); const gone = q.w !== g.world && !near(g).some(n => n.w === q.w);
  for (const e of Object.values(q.who)) { if (gone || (e.look as any)?.kind === 'dog') { if (gone) q.w.ents = q.w.ents.filter(x => x !== e); else LEFT.push({ w: q.w, e, t: 25 }); } else { const d = e.downT || 0; nobody(e); if (d > 0) { e.downT = d; e.busy = true; } } }
  for (const k of q.cars || []) { const i = q.w.vehicles.indexOf(k.v); if (i < 0 || k.v.rider || k.v === g.drive || k.v.by || Math.hypot(k.v.x - k.x, k.v.y - k.y) > 3) continue; q.w.vehicles.splice(i, 1); k.c.v = 0; k.c.stun = 1.2; k.c.stopT = k.c.honkT = 0; q.w.cars.push(k.c); }
}
/** a dog goes home by himself: out of the picture, and then he's gone */
let LEFT: { w: World; e: E; t: number }[] = [];
function runs(g: Game, dt: number) {
  for (const q of LEFT) { q.t -= dt; const v = ev(g, 0, '', {}, ''); v.w = q.w; flee(g, v, q.e, 4); if (q.t <= 0 || closest(g, v, q.e).d > 17) { q.w.ents = q.w.ents.filter(x => x !== q.e); q.t = -1; } } LEFT = LEFT.filter(q => q.t > 0);
  const q = S.ev; if (q) { q.t += dt; const K = KINDS.find(k => k.id === q.kind)!; if ((q.w !== g.world && !near(g).some(n => n.w === q.w)) || Object.values(q.who).some(e => !q.w.ents.includes(e) || e.dead)) { finish(g, q); return; } K.tick(g, q, dt); if (q.st === 'end' && !Object.values(q.who).some(e => e.busy)) finish(g, q); else if (q.t > 200) finish(g, q); return; }
  if ((S.next -= dt) > 0) return; S.next = mayBe(g) ? begin(g) ? 999 : 9 : 6;
}
/** I've had this conversation: nobody pays twice */
const DONE = new Set<string>(), AFTER = ['We\'re good. We\'re GOOD. Go.', 'You again. I\'ve said everything I had.', 'This was nice. Let\'s not make it a thing.'];
SCRIPTS.surprise = async (g, e) => { const { kind, role, n } = roleOf(e), k = KINDS.find(q => q.id === kind); if (!k) { await g.say('...', e.def?.name); return; } const key = role + n; if (DONE.has(key)) { await g.say(pick(AFTER), e.def?.name); return; } await k.talk(g, e as E, role, n); const r = told(g, n); if (r && !(role === 'owner' && BAG?.n !== n && r[1] === 'bag') && r[1] !== 'caught' && !(role === 'thief')) { DONE.add(key); if (DONE.size > 40) DONE.clear(); } };
/** you hit one of them: a thief that runs is caught, the rest have an opinion */
(HOOKS as any).surpriseHit = (g: Game, e: E): boolean => { if (!e.id.startsWith('ev_')) return false; const { role, n } = roleOf(e); if (role === 'thief' && e.prop) { if (free(g)) void g.runScript(() => caught(g, e, n), 'free', e); return true; } return false; };

/** once a frame, for every player: what runs into ME, and the bag in MY hand. Whoever has the street also moves everybody */
const tick = (g: Game, dt = 1 / 60) => {
  if (g.scene === 'title' || g.cine) return; if (!g.coop?.pics) runs(g, dt); else if (S.ev) S.ev = null;
  if (BAG && (BAG.t -= dt) <= 0) { const c = BAG.cash; BAG = null; g.ui.toast('NOBODY CAME FOR THE BAG. IT HAD MONEY IN IT'); g.addMoney(c); }
  if (!free(g)) return; const p = g.player; for (const e of g.world.ents as E[]) { if (e.hidden || e.id[0] !== 'e' || !e.id.startsWith('ev_') || Math.hypot(e.px - p.px, e.py - p.py) > 15) continue; const { role, n } = roleOf(e); if (role === 'thief' && e.prop && told(g, n)?.[1] !== 'caught') { void g.runScript(() => caught(g, e, n), 'free', e); return; } if (role === 'dog' && !e.busy && !told(g, n) && S.ev?.st !== 'in' && !LEFT.some(q => q.e === e)) { void g.runScript(() => gotDog(g, e, n), 'free', e); return; } }
};
const tkPrev = HOOKS.tick; HOOKS.tick = (g: Game, dt = 1 / 60) => { tick(g, dt); return tkPrev ? tkPrev(g, dt) : undefined; };
(HOOKS.own = HOOKS.own || []).push((g: Game, dt: number) => { tick(g, dt); return undefined; });
(window as any).__surprise = { S, KINDS, begin: (id?: string) => begin((window as any).game, id), wayTo, get bag() { return BAG; } };
