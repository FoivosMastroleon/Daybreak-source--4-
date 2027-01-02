// THE DEEP END. The Neptune Baths on Canal Street have been closed for cleaning since 1998, and officially they're full of water. Behind a grille with a duck on it there's the best bowl on the coast, and
// Marge Dunphy, who is still the lifeguard: nobody runs, nobody dives, and skating isn't on the sign. Job: find the ducks, get in, learn to ride, one good minute, and then the men with the hose.
//
// How it works. How the board rides is board.ts; here are the button, the tricks and what they're worth, the hall, the job. Shared: `skD0` `skD1` (the ducks), `skOpen` (the grille), `skLend` (Marge lends
// boards, in the hall only), `skMet`, `skHose`, and the two things everybody does for himself (together.ts): `skDrill`, `skRun`. Mine: `skb` (I have one), `skBest`, `skTip`, `skN`.
import { T, LW, input } from './core';
import { SCRIPTS, HOOKS } from './story';
import { JOBS, jobState, startJob, finishJob, respect, L } from './story3';
import { LOOKS, ARCH } from './data';
import { PEOPLE } from './people';
import { makeEnt } from './world';
import { at, pick, reg } from './rasta';
import { activity, mark, did, mineToDo, waitingFor, later } from './together';
import { aboard, stepOff } from './board';
import { going, halt, topAt } from './walk';
import { Hi, UI_C, panel } from './ui';
import { thump } from './rumble';
import { sfx } from './sfx';
import type { Game } from './game';
import type { MapDef } from './maps';

export const BATHS = 'baths'; const OL = 'Ollie', MG = 'Marge', ME = 'MARS', HO = 'Aqua Pleasure', f = (g: Game, k: string) => g.flag(k) as any;
const DUCKS = [{ id: 'dk0', map: 'panorama', x: 35, y: 9, v: 0, who: 'on the street along the top of Skyline Park', text: '(A grey box that hums. On it a sticker: a duck in sunglasses. Under the duck, in marker: "THE NEXT POND IS WHERE THE MONEY SLEEPS. LOOK BETWEEN THE HOUSES.")' },
  { id: 'dk1', map: 'avenue', x: 25, y: 4, v: 1, who: 'in an alley on the north side of Grand Ave', text: '(The same duck. It looks prouder. "NEPTUNE HAS LEFT THE BUILDING. CANAL STREET, THE WALL BEHIND THE MARKET. DON\'T BRING A TOWEL.")' }];
const HOLE = { x: 4, y: 4 }, W = 34, H = 25, CHAIR = { x: 17, y: 4 }, IN = { x: 3, y: 22 };
const ducks = (g: Game) => DUCKS.filter(d => f(g, 's' + d.id)).length;

// ------------------------------------------------------------------ who's who
Object.assign(LOOKS, {
  ollie: { female: true, skin: '#c98a5e', hair: '#2ad0c8', style: 'short', shirt: '#ffd83a', pants: '#3a3f52', shoes: '#f4f4f4', x3: { top: { kind: 'tee', color: '#ffd83a' }, height: 0.9, cap: { color: '#e8501f' }, mouth: 'smile' } },
  marge: { female: true, skin: '#e8b48e', hair: '#f0ece0', style: 'short', shirt: '#d8402a', pants: '#d8402a', shoes: '#f4f4f4', glasses: true, x3: { top: { kind: 'jacket', color: '#d8402a', inner: '#f4f4f4' }, height: 0.95, mouth: 'flat' } },
  hoseman: { skin: '#d8a078', hair: '#3a2a1a', style: 'short', shirt: '#2a9ad8', pants: '#1f5a8a', shoes: '#14141a', x3: { top: { kind: 'jacket', color: '#2a9ad8', inner: '#f4f4f4' }, bulk: 1.15, cap: { color: '#1f5a8a' }, mouth: 'flat' } },
} as any);
ARCH.hoseman = { name: 'AQUA PLEASURE', type: 'MUSCLE', base: { hp: 54, atk: 52, def: 54, spd: 50 }, xp: 50, learn: [[1, 'punch']], look: LOOKS.hoseman, recruit: 0, weapon: 'club', ai: 'melee' } as any;
PEOPLE.push({ key: 'ollie', name: 'OLLIE', look: 'ollie', role: 'Skates. Falls. Skates.', color: '#2ad0c8', names: ['OLLIE'], had: g => !!jobState(g, 'deepend'), traits: ['Olive Park, sixteen. Everybody calls her Ollie. She couldn\'t do one until this year and would rather you didn\'t bring it up.', 'Draws ducks. Won\'t say why ducks.', 'Has broken eleven boards and no bones. "So far I\'m winning."'] },
  { key: 'marge', name: 'MARGE', look: 'marge', role: 'Lifeguard, Neptune Public Baths. On duty.', color: '#d8402a', names: ['MARGE'], had: g => !!f(g, 'skMet'), traits: ['Marge Dunphy. Nobody has ever drowned on her watch. Since 1998 it has got easier.', 'The city still pays her. Somebody there thinks the pool is being cleaned. She sends them a picture of a mop every January.', 'The whistle is real. So is the arm.'] });

// ------------------------------------------------------------------ the hall
reg('lifechair', 1, 1, true, '#d8402a'); reg('skvent', 1, 1, false, '#8a9098'); reg('duckbox', 1, 1, true, '#6f8a78', (o: any) => [[o.x * T + 3, o.y * T + 5, o.x * T + 13, o.y * T + 11]] as any);   // r3d/skate3d.ts
function baths(): MapDef {
  const gr = Array.from({ length: H }, (_, y) => new Array(W).fill(y < 2 ? 'W' : 'T')), o: any[] = [], put = (t: string, x: number, y: number, e: any = {}) => o.push({ t, x, y, ...e });
  put('lifechair', CHAIR.x, CHAIR.y, { id: 'skchair' }); for (const x of [6, 10, 22, 27]) put('bench', x, 3); put('vending', 30, 2, { v: 0 }); put('flamingo', 14, 3); put('flamingo', 31, 20, { v: 1 }); put('beanbag', 2, 4); put('beanbag', 4, 3); put('speaker', 1, 3); put('bin', 12, 3); put('cone', 29, 5); put('cone', 2, 18); put('kiddiepool', 29, 21); put('bench', 12, 22); put('bench', 20, 22); put('banner', 8, 1, { c: '#d8402a' }); put('poster', 20, 1, { c: '#3a7f9c' }); put('poster', 25, 1, { c: '#ffd83a' });
  return { id: BATHS, name: 'NEPTUNE PUBLIC BATHS', w: W, h: H, ground: gr, objs: o, blds: [], roads: [], crossings: [], indoor: true, wall: '#a8d0d8', floor: 'T', mat: { x: IN.x, y: H - 1 }, relief: { bowl: { x: 6, y: 7, w: 22, h: 12, r: 3.4, lip: 2.5, a: 1.0, b: 2.0 }, ramps: [{ x: 7, y: 20, w: 2.6, h: 2, z: 0.62, dir: 'right' }, { x: 24.4, y: 4, w: 2.6, h: 2, z: 0.62, dir: 'left' }] },
    warps: [{ x: IN.x, y: H - 1, dir: 'down', to: 'canal', tx: HOLE.x, ty: HOLE.y + 1, face: 'down' }],
    npcs: [{ id: 'marge', x: CHAIR.x + 1, y: 5, dir: 'down', look: 'marge', name: MG, script: 'skMarge' }, { id: 'skollie', x: 20, y: 5, dir: 'down', look: 'ollie', name: OL, script: 'skOllieIn', showIf: 'skOpen' }, ...[0, 1, 2].map(i => ({ id: 'skh' + i, x: 4 + i, y: 20 + (i % 2), dir: 'up', look: 'hoseman', name: HO, script: 'skHoseMen', showIf: 'skHose' }))] } as any;
}
const cPrev = HOOKS.cityMaps;
HOOKS.cityMaps = (maps: Record<string, MapDef>) => {
  cPrev?.(maps); maps[BATHS] = baths(); for (const d of DUCKS) maps[d.map]?.objs.push({ t: 'duckbox', x: d.x, y: d.y, id: d.id, v: d.v } as any);
  maps.xaravgi?.npcs.push({ id: 'ollie', x: 20, y: 21, dir: 'down', look: 'ollie', name: OL, script: 'skOllie', hideIf: 'skOpen' } as any);
  const c = maps.canal; if (c) { c.objs.push({ t: 'skvent', x: HOLE.x, y: HOLE.y, id: 'skvent' } as any); c.warps.push({ x: HOLE.x, y: HOLE.y, dir: 'up', to: BATHS, tx: IN.x, ty: IN.y, face: 'up', cond: 'skOpen', script: 'obj_skvent' } as any); }
};

// ------------------------------------------------------------------ the board: who has one, and the button
const owns = (g: Game) => !!f(g, 'skb') || (g.save.map === BATHS && !!f(g, 'skLend'));
const S = { hold: -1, air: false, sp: 0, list: [] as { n: string; p: number }[], show: null as null | { a: string[]; p: number; t: number; x: number }, last: '', chain: 0, chainT: 0, run: null as null | { t: number; p: number; got: number }, drill: [0, 0, 0], nag: 0, snd: null as any, tick: 0 };
const can = (g: Game) => { const p = g.player as any, a = g as any, d = g.world.def as any; return !g.drive && !p.hidden && !p.climbing && !(p.sitK > 0) && !a.form && !(a.flyH > 0) && !(p.downT > 0) && !p.heldChair && !p.prop && !p.lie && !p.yoga && !g.riding && g.scene === 'world' && !((p.z || 0) > 2.5) && !d.dream && (!d.indoor || !!d.relief); };
export function toggle(g: Game) {
  const p = g.player as any; if (aboard(p)) { const v = going(); stepOff(p); if (v < 30) halt(); sfx.play('land', 0.6); return; } if (!owns(g)) return;
  if (!can(g)) { g.ui.toast((g.world.def as any).indoor ? 'NOT IN THE HOUSE' : 'NOT HERE'); sfx.play('back'); return; } p.skate = 1; p.deck = f(g, 'skDeck') || 0; p.emote = null; p.tricks = []; sfx.play('jump', 0.7); S.air = false;
  if (!f(g, 'skTip')) { g.set('skTip'); g.ui.toast('{jump}: OLLIE. IN THE AIR {hit}: KICKFLIP, {use}: THREE-SIXTY'); g.ui.toast('{run}: PUSH HARDER'); }
}
/** the snack and the board share a button on a controller (game.ts). true = this frame is used up */
HOOKS.boardKey = (g: Game, dt: number) => {
  if (input.hit('board')) { if (owns(g)) toggle(g); return false; } if (!owns(g)) { S.hold = -1; if (input.hit('y')) g.snack(); return false; }
  if (input.hit('y')) S.hold = 0; if (S.hold < 0) return false; S.hold += dt; if (!input.isHeld('y')) { S.hold = -1; g.snack(); } else if (S.hold > 0.28) { S.hold = -1; toggle(g); } return false;
};
// ------------------------------------------------------------------ what a trick is worth
const NAMES = ['', 'KICKFLIP', 'THREE-SIXTY'], WORTH = [0, 100, 120];
/** down again: what was it? The same thing twice is worth half, something else after it is worth more */
function landed(g: Game) {
  const p = g.player as any, tr = (p.tricks || []) as number[], big = !!p.airT; p.tricks = []; p.airT = 0; if (S.sp < 12 && !tr.length) return; const a: string[] = []; let pts = 0;
  const give = (n: string, v: number) => { S.chain = S.chainT > 0 ? S.chain + 1 : 1; v = Math.round(v * (n === S.last ? 0.5 : 1) * (1 + 0.25 * Math.min(6, S.chain - 1)) / 5) * 5; S.last = n; S.chainT = 3.2; a.push(n); pts += v; };
  if (big) give('AIR', 60); for (const k of tr) give(NAMES[k], WORTH[k]); if (!tr.length && !big) give('OLLIE', 40); if (p.z > 0) give('ON TOP', 50);
  S.show = { a, p: pts, t: 1.7, x: S.chain }; sfx.play('land', 1); thump(0.35, 0.35, 0.12); if (tr.length) sfx.play('coin', 0.6); if (S.run) S.run.p += pts; g.set('skN', (f(g, 'skN') || 0) + 1);
  if (g.save.map === BATHS && f(g, 'skMet') && mineToDo(g, 'skDrill')) { const D = S.drill, was = D.join(); D[0] = Math.min(3, D[0] + 1); D[1] = Math.min(2, D[1] + tr.length); D[2] = Math.min(1, D[2] + (big ? 1 : 0)); if (D.join() !== was && D[0] >= 3 && D[1] >= 2 && D[2] >= 1) { sfx.play('success'); mark(g, 'skDrill'); S.drill = [0, 0, 0]; if (!g.coop) void g.runScript(() => drilled(g), 'story'); else g.ui.toast('YOU CAN RIDE. TALK TO MARGE'); } }
}
/** the wheels: a soft roar that goes with the speed, and the joints between the slabs */
function noise(g: Game, on: boolean, v: number) {
  const b = sfx.bus(); if (!b) { S.snd = null; return; } if (S.snd && S.snd.c !== b.c) S.snd = null;
  if (!S.snd) { if (!on) return; const n = b.c.sampleRate, buf = b.c.createBuffer(1, n, n), d = buf.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { q = q * 0.86 + (Math.random() * 2 - 1) * 0.14; d[i] = q * 2.4; } const s = b.c.createBufferSource(); s.buffer = buf; s.loop = true; const l = b.c.createBiquadFilter(); l.type = 'bandpass'; l.Q.value = 0.6; const a = b.c.createGain(); a.gain.value = 0; s.connect(l); l.connect(a); a.connect(b.out); s.start(); S.snd = { c: b.c, s, l, a }; }
  const q = S.snd, t = b.c.currentTime, k = Math.min(1, v / 140); q.a.gain.setTargetAtTime(on ? 0.16 * k : 0, t, on ? 0.05 : 0.03); q.l.frequency.setTargetAtTime(260 + 620 * k, t, 0.08);
  if (on && 'sp'.includes(g.world.tile(g.player.x, g.player.y)) && (S.tick += v / 60) > 24) { S.tick = 0; sfx.play('step', 0.28 * k); }
}
const RUN = 60, NEED = 1500;
const tick = (g: Game, dt: number) => {
  const p = g.player as any; if (!p || g.scene === 'title') return; const on = aboard(p);
  if (on && (!can(g) || !owns(g) || p.hurtT > 0)) { stepOff(p); halt(); }
  if (p.flipT > 0) p.flipT = Math.max(0, p.flipT - dt); S.chainT = Math.max(0, S.chainT - dt); if (S.show && (S.show.t -= dt) <= 0) S.show = null; if (aboard(p)) { const air = (p.jumpT || 0) > 0; if (S.air && !air) landed(g); S.air = air; S.sp = going(); } else S.air = false;
  if (S.run) { if (g.save.map !== BATHS) S.run = null; else if (!g.busy && (S.run.t -= dt) <= 0) { const q = S.run; S.run = null; void g.runScript(() => minute(g, q.p), 'free'); } else if (S.run.t < 5.02 && Math.ceil(S.run.t) !== S.run.got) { S.run.got = Math.ceil(S.run.t); sfx.play('tick'); } }
};
/** two kids who have been going round in there since before you came. They're only a picture: nobody bumps into them, everybody sees them in the same place */
function rollers(g: Game) {
  const a = g as any; if (g.save.map !== BATHS || g.scene !== 'world' || f(g, 'skHose')) { a.rollers = null; return; }
  if (!a.rollers) a.rollers = ['student', 'raver4'].map((l, i) => { const e = makeEnt('skr' + i, 10, 10, 'down', (LOOKS as any)[l] || LOOKS.guy, { id: 'skr' + i, x: 10, y: 10, dir: 'down', look: l } as any) as any; e.skate = 1; e.deck = 1 + i; return e; });
  const t = Date.now() / 1000; a.rollers.forEach((e: any, i: number) => { const w = 0.62 - i * 0.13, F = (s: number) => { const q = s * w + i * 2.4; return [(17 + (9.4 - i * 2.2) * Math.sin(q)) * T, (13 + (5.6 - i * 1.2) * Math.sin(q * 2 + 0.3 + i)) * T]; }, [x, y] = F(t), [u, v] = F(t + 0.05), an = Math.atan2(v - y, u - x), c = Math.cos(an), s = Math.sin(an); e.px = x - 8; e.py = y - 8.5; e.x = Math.round(e.px / T); e.y = Math.round(e.py / T); e.dir = Math.abs(c) > Math.abs(s) ? c > 0 ? 'right' : 'left' : s > 0 ? 'down' : 'up'; e.faceA = an; e.faceDir = e.dir;
    const k = (t * w / Math.PI + i * 0.5) % 1, J = 0.13; e.jumpDur = J * Math.PI / w; e.jumpH = 1.1; e.jumpT = k < J ? (1 - k / J) * e.jumpDur : 0; e.flipD = e.jumpDur * 0.6; e.flipK = 1 + Math.floor(t * w / Math.PI) % 2; e.flipT = k > J * 0.2 && k < J * 0.8 ? e.flipD * (1 - (k - J * 0.2) / (J * 0.6)) : 0; e.pushT = 0; });
}
(HOOKS.own = HOOKS.own || []).push((g: Game, dt: number) => { tick(g, dt); return undefined; });
const tkPrev = HOOKS.tick; HOOKS.tick = (g: Game, dt = 1 / 60) => { tick(g, dt); return tkPrev ? tkPrev(g, dt) : undefined; };

// ------------------------------------------------------------------ the job
const here = (g: Game) => at(g, BATHS, 'marge');
JOBS.push({ id: 'deepend', title: 'The Deep End', giver: 'ollie', where: 'a girl with half a skateboard on Daybreak Square', avail: (g: Game) => !!f(g, 'ch1Done'),
  line: (g: Game) => { const w = (id: string) => g.coop && !mineToDo(g, id) ? `You're done. ${waitingFor(g, id) || 'Somebody'} still has to. ` : ''; return !f(g, 'skOpen') ? ducks(g) < 2 ? `Find the duck ${DUCKS.find(d => !f(g, 's' + d.id))!.who}.` : 'The grille with the duck: Canal Street, the wall behind the market stalls.' : !f(g, 'skMet') ? 'Talk to the lifeguard.' : !f(g, 'skDrill') ? w('skDrill') || `{board}: board. {jump}: ollies ${S.drill[0]}/3. In the air {hit} or {use}: tricks ${S.drill[1]}/2. Out over the edge of the pool ${S.drill[2]}/1.` : !f(g, 'skRun') ? w('skRun') || `Ask Marge for your minute, and make ${NEED} points.` : f(g, 'skHose') ? 'The men with the hose. Talk to them.' : 'Talk to Marge.'; },
  target: (g: Game) => { if (!f(g, 'skOpen')) { const d = DUCKS.find(d => !f(g, 's' + d.id)); return d ? { map: d.map, x: d.x, y: d.y } : { map: 'canal', x: HOLE.x, y: HOLE.y }; } return f(g, 'skHose') ? at(g, BATHS, 'skh0') : here(g); } } as any);
HOOKS.jobsTotal = JOBS.length;
SCRIPTS.skOllie = async g => {
  if (!f(g, 'ch1Done')) { await g.say(pick(['(A girl is looking at two halves of a skateboard as if one of them had started it.)', 'It was ONE board this morning. I want that written down.']), OL); return; } const st = jobState(g, 'deepend');
  if (!st) {
    await g.say('(A girl is sitting next to half a skateboard. The other half is in the fountain.)'); await g.say('Number eleven. Cobblestones. This whole CITY is cobblestones and grandmas.', OL); await g.say('So skate somewhere else.', ME);
    await g.say('There IS a somewhere else. Everybody knows somebody who\'s been. An old pool, no water in it, smooth as a bald man. They say the ducks show you the way.', OL); await g.say('...What ducks?', ME); await g.say('Yellow. Sunglasses. STICKERS, man. I\'ve seen one from the bus, up by Skyline Park. But I fall off things, so I can\'t look at walls AND skate.', OL);
    if (await g.ask('You look at walls. I saw you. You find it, and I\'ll make sure you get a board. I know a lady.', ['I\'LL FIND YOUR DUCKS', 'NOT TODAY'], OL, 1) !== 0) { await g.say('The ducks aren\'t going anywhere. That\'s the thing about stickers.', OL); return; } startJob(g, 'deepend'); await g.say('The street at the top of Skyline Park. It\'s on something grey that hums. I\'m Ollie, by the way. No. I can\'t do one. Don\'t.', OL); return;
  }
  await g.say(ducks(g) < 2 ? pick(['Anything yellow? Anything with SUNGLASSES?', `${ducks(g)} of two. That's half a duck more than I've got.`]) : 'Canal Street! Behind the MARKET! I\'ve bought fish there! ...Go, go, I\'ll find my shoe and come after you!', OL);
};
const boxes = async (g: Game) => { const d = DUCKS.find(q => q.id === (g.lastObj as any)?.id); if (!d) return; if (!jobState(g, 'deepend')) { await g.say('(A grey box that hums. Somebody has stuck a duck on it. The duck wears sunglasses. You feel judged.)'); return; } const i = DUCKS.indexOf(d); if (i === 1 && !f(g, 'sdk0')) { await g.say('(Another duck. This must be the second one: it looks as if it was expecting somebody who had already seen the first.)'); return; } const first = !f(g, 's' + d.id); await g.say(d.text); if (!first) return; g.set('s' + d.id); sfx.play('success'); g.ui.toast(`DUCK ${ducks(g)}/2`); g.coop?.persist(); };
SCRIPTS.obj_duckbox = boxes;
SCRIPTS.obj_skvent = async g => {
  if (f(g, 'skOpen')) { await g.warp(BATHS, IN.x, IN.y, 'up'); return; } if (!jobState(g, 'deepend') || ducks(g) < 2) { await g.say('(A ventilation grille with a duck on it. It smells of chlorine and of somebody having a good time. It\'s bolted shut, and the bolts are shiny.)'); return; }
  await g.say('(The third duck. It isn\'t wearing sunglasses. It\'s holding them, as if to say: here. The bolts are only painted on.)'); g.set('skOpen'); g.refreshNpcs(); g.coop?.persist(); sfx.play('open'); await g.warp(BATHS, IN.x, IN.y, 'up');
  await g.say('(You crawl for a while. Then you stand up, in a swimming pool. In the place where the swimming pool ISN\'T, two kids are going round and round.)'); await g.say('(A whistle. It goes through your head and out the other side.)'); await g.say('WALK! NO RUNNING ON THE DECK!', MG);
};
SCRIPTS.skOllieIn = async g => { await g.say(pick(!f(g, 'skDrill') ? ['I came in head first. It\'s FINE. Look at it! It\'s like the inside of an egg!', 'You go down one side, and then you\'re on the other side. That\'s the whole secret. I fell in the middle.'] : ['I DID one. An ollie. Just now. You were looking the other way. EVERYBODY was looking the other way.', 'Do something different every time. The same trick twice is only half as good. Like jokes.', 'If you go over the edge fast enough, you get to be nowhere for a second. That\'s my favorite bit.']), OL); if (!f(g, 'skb')) return;
  if (await g.ask('Want yours painted? I\'ve got paint. Don\'t ask whose.', ['PAINT IT', 'IT\'S FINE'], OL, 1) !== 0) return; const C = ['ORANGE', 'TEAL', 'PINK', 'PURPLE', ...(f(g, 'skGlow') ? ['THE ONE THAT GLOWS'] : [])], i = await g.ui.choose([...C, 'LATER'], { cancel: C.length, title: 'WHICH COLOR?' }); if (i < 0 || i >= C.length) return; g.set('skDeck', i); (g.player as any).deck = i; g.coop?.persist(); sfx.play('success'); await g.say('Done. Don\'t touch it for an hour. You touched it.', OL); };
activity({ id: 'skDrill', what: 'learn to skate in the old pool', how: 'Three ollies, two tricks in the air, and once over the edge.', where: 'the Neptune Baths', map: BATHS, at: () => ({ x: CHAIR.x, y: 6 }), loose: true, play: async () => false, done: g => !!f(g, 'skDrill'), finish: g => g.set('skDrill') },
  { id: 'skRun', what: `skate for a minute and make ${NEED} points`, how: 'Never the same trick twice in a row.', where: 'the Neptune Baths', map: BATHS, at: () => ({ x: CHAIR.x, y: 6 }), loose: true, play: async () => false, done: g => !!f(g, 'skRun'), finish: g => { g.set('skRun'); g.set('skHose'); g.refreshNpcs(); }, after: g => { if (g.save.map === BATHS) later(g, () => hoseCome(g)); } });
async function drilled(g: Game) { await g.say('(The whistle. Short, this time. It\'s nearly a compliment.)'); await g.say('Knees. You\'ve got KNEES. Nobody told me you had knees. Come here, and I\'ll give you a minute on the clock.', MG); }
async function minute(g: Game, p: number) {
  const best = f(g, 'skBest') || 0; sfx.play('siren' as any, 0.4); if (p > best) g.set('skBest', p); g.ui.toast(`TIME! ${p} POINTS${p > best && best ? '. YOUR BEST' : ''}`);
  if (!f(g, 'skMet') || f(g, 'skRun') || did(g, 'skRun')) { await g.say(p >= 7000 ? 'I\'ve been sitting here since before you were born, and I have never stood up for anybody. (She stands up.)' : p > best && best ? 'Better than last time. I write everything down.' : p >= NEED ? 'That was a minute. I\'ve seen worse. I\'ve seen it today.' : 'A minute is long, isn\'t it. Ask anybody who\'s been under water.', MG); if (p >= NEED) { const m = Math.min(60, Math.round(p / 100)); if (f(g, 'skPaid') !== g.day) { g.set('skPaid', g.day); g.addMoney(m); } } return; }
  if (p < NEED) { await g.say(`${p}. I need ${NEED}. Something different every time, and don't wait too long between them. Again?`, MG); return; }
  await g.say(`${p}. (She writes it on the wall, under a name from 2003.) That's a swimmer.`, MG); mark(g, 'skRun'); if (!g.coop) await hoseCome(g); else if (!f(g, 'skRun')) g.ui.toast('YOURS COUNTS. THE OTHERS STILL HAVE THEIRS');
}
async function hoseCome(g: Game) { if (!f(g, 'skHose')) return; await g.say('(The door at the front of the building, the real one, which hasn\'t been opened since 1998, opens. Three men in blue come in. They have a hose. It\'s a very big hose.)'); await g.say('Evening! Aqua Pleasure. We bought the place. Wave machine goes there, juice bar goes there. Everybody out, we\'re filling her up.', HO); await g.say('(The whistle doesn\'t work on them. You can see that this has never happened to her before.)'); }
SCRIPTS.skHoseMen = async (g, e) => {
  void e; await g.say('You can stay if you can swim, pal.', HO); await g.say('There\'s no swimming.', ME); await g.say('It\'s a POOL.', HO); await g.say('There\'s a sign.', ME);
  const all = [0, 1, 2].map(i => g.world.ents.find(q => q.id === 'skh' + i && !q.hidden)).filter(Boolean) as any[], lv = L(g), r = await g.startBattle([['hoseman', lv + 1], ['hoseman', lv], ['hoseman', Math.max(1, lv - 1)]], undefined, 120, all); if (r !== 'win') return;
  g.set('skHose', false); g.set('skDone'); g.refreshNpcs(); await g.say('(They leave. They leave the hose. Ollie is already looking at it as if it were a rail.)'); await g.say('NO RUNNING!', MG); await g.say('(They walk.)'); await boardFor(g); await finishJob(g, 'deepend', 200, undefined, 6);
};
/** a board of his own: everybody who's here, and whoever comes later gets it from Marge */
async function boardFor(g: Game) { if (f(g, 'skb')) { await g.say('You\'ve got one that GLOWS. Of course you have. Take this one for the daytime. Ollie does the painting.', MG); g.coop?.persist(); return; } await g.say('Twenty-eight years, and somebody finally reads the sign. Here. Lost property, August of ninety-eight. He isn\'t coming back for it, he\'s a dentist now.', MG); g.set('skb'); g.coop?.persist(); sfx.play('success'); g.ui.toast('YOUR OWN SKATEBOARD. {board}: ON AND OFF, ANYWHERE'); await g.say('It goes everywhere that\'s flat, and a lot of places that aren\'t. And WEAR something on your head. ...A hat. Any hat. It\'s about respect.', MG); }
SCRIPTS.skMarge = async g => {
  if (f(g, 'skHose')) { await g.say('They don\'t listen to the WHISTLE. Do something. You\'re the only one in here with shoulders.', MG); return; }
  if (!f(g, 'skMet')) {
    await g.say('(A small woman in red, next to a very high chair. There\'s a whistle round her neck, and it has won.)'); await g.say('Season ticket?', MG); await g.say('...There\'s no water.', ME); await g.say('It\'s being cleaned.', MG); await g.say('Since when?', ME); await g.say('Ninety-eight. They\'re thorough.', MG);
    await g.say('Rules. No running. No diving. No petting. No food within one hour of the food. Skating isn\'t on the sign. I\'ve looked. Every morning I look.', MG); g.set('skMet'); g.set('skLend'); g.coop?.persist(); await g.say('You can borrow one. Three ollies, two of those where the board goes round, and once out over the edge of my pool. Then I know you won\'t die in here. I have a RECORD.', MG); g.ui.toast('{board}: ON AND OFF THE BOARD'); return;
  }
  if (f(g, 'skDone') && !f(g, 'skb')) { await boardFor(g); return; }
  if (!f(g, 'skDrill') && !did(g, 'skDrill')) { await g.say(`Ollies, ${S.drill[0]} of three. The ones where it turns, ${S.drill[1]} of two. Over the edge, ${S.drill[2]} of one. For the edge you start at the other side and you DON'T brake. Everybody brakes.`, MG); return; }
  const best = f(g, 'skBest') || 0; if (await g.ask(f(g, 'skRun') ? pick([`Your best is ${best}. The wall says 9000. The wall is from a boy called Dennis.`, 'The city called. I told them it\'s nearly clean.']) : `One minute. ${NEED} points. Never the same thing twice in a row, and don't stand around in between.`, ['START THE CLOCK', 'NOT YET'], MG, 1) !== 0) return;
  const p = g.player as any; if (!aboard(p)) toggle(g); S.run = { t: RUN, p: 0, got: 0 }; S.chain = 0; S.chainT = 0; S.last = ''; sfx.play('start'); g.ui.toast('ONE MINUTE. GO');
};

// ------------------------------------------------------------------ on the screen
const ovPrev = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => {
  ovPrev?.(g, hi); rollers(g); { const p = g.player as any, on = !!p && aboard(p) && g.scene === 'world' && !g.busy && !g.pause && !((p.jumpT || 0) > 0); noise(g, on, on ? going() : 0); }   // (this runs in every picture, the tick doesn't)
  if (g.brawl && aboard(g.player)) { stepOff(g.player); halt(); }   // a fight is on foot
  if (g.scene !== 'world' || g.cine || g.pause) return; const R = S.run;
  if (R && !g.ui.active) { const w = 78, x = LW / 2 - w / 2; panel(hi, x, 6, w, 19, { r: 6, fill: 'rgba(12,14,17,0.86)' }); hi.text(x + 8, 11.5, String(Math.max(0, Math.ceil(R.t))), R.t < 10 && Math.floor(R.t * 3) % 2 ? UI_C.red : UI_C.text, 'd', 'left', undefined, undefined, 900); hi.text(x + w - 8, 11.5, String(R.p), UI_C.accent, 'd', 'right', undefined, undefined, 900); }
  const q = S.show; if (!q || g.ui.active) return; const u = 1.7 - q.t, a = Math.min(1, q.t * 3), y = 62 - Math.min(1, u * 6) * 5 - (q.t < 0.35 ? (0.35 - q.t) * 14 : 0), t = q.a.join(' + '); hi.vec(c => { c.globalAlpha = a; }); hi.text(LW / 2, y, t, UI_C.text, 'd', 'center', 'rgba(0,0,0,0.75)', undefined, 900); hi.text(LW / 2, y + 11, `+${q.p}${q.x > 1 ? `   x${q.x}` : ''}`, UI_C.accent, 's', 'center', 'rgba(0,0,0,0.75)', undefined, 900); hi.vec(c => { c.globalAlpha = 1; });
};
void respect; void topAt; (window as any).__skate = { S, toggle, owns, can, DUCKS, HOLE, BATHS, IN, CHAIR, minute, going };
