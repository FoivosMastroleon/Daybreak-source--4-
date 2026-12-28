// Everything that shows a Y does something: couches, beanbags and thrones are for sitting, the swing swings, the slide slides,
// the mat is for yoga, the decks play, the TV has channels, and a kiosk sells things whoever is behind the counter.
import { T, DX, DY } from './core';
import type { Game } from './game';
import { SCRIPTS, HOOKS } from './story';
import { sitOn } from './seat';
import { turn } from './walk';
import { pathTo } from './schedule';
import { sfx } from './sfx';
import { statOf } from './data';
import { refill } from './forms';

const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const S: any = SCRIPTS, own = S;
const heal = (g: Game, k: number) => { for (const f of g.save.party) { const m = statOf(f, 'hp'); f.hp = Math.min(m, f.hp + Math.round(m * k)); } };

// ---- couches and friends
const sofa0 = S.obj_sofa;
S.obj_sofa = async (g: Game, e: any) => { const o = g.lastObj as any; if (g.save.map === 'treehouse') { const i = await g.ask('(A couch made of pillows made of older pillows.)', ['SIT DOWN', 'LIE DOWN (2 HOURS)', 'NO'], undefined, 2); if (i === 0) sitOn(g, o); else if (i === 1) { await g.fadeTo(1); g.heal(); refill(g); g.save.time += 120; await g.wait(0.6); await g.fadeTo(0); g.ui.toast('CREW HEALED. SPIRIT FULL'); } return; } if (o) sitOn(g, o); else if (sofa0) await sofa0(g, e); };
S.obj_beanbag = async (g: Game) => { const o = g.lastObj as any; sitOn(g, o); if (!g.flag('bagJoke')) { g.set('bagJoke'); g.ui.bark('MARS', 'It remembers my shape better than anybody I\'ve dated.'); } };
S.obj_throne = async (g: Game) => { const o = g.lastObj as any; sitOn(g, o); g.wait(2.2).then(() => { if ((window as any).__seat.st === 'sit') { sfx.play('whisper'); g.ui.toast('IT FLUSHES'); } }); };

// ---- the playground
S.obj_swings = async (g: Game) => { if (!g.flag('swingJoke')) { g.set('swingJoke'); g.ui.bark('MARS', 'Every kid on the square learned to fly here.'); } sitOn(g, g.lastObj as any); };
S.obj_slide = async (g: Game) => {
  const o = g.lastObj as any, p = g.player as any, w = g.world, W = o.w || 1, H = o.h || (window as any).objSize?.(o)?.h || 2; if (!g.flag('slideJoke')) { g.set('slideJoke'); await g.say('(Somebody carved "RUST SAINTS 4 LIFE" into the slide.)'); }
  void W; const cx = (o.x + ((window as any).objSize?.(o)?.w || 2) / 2) * T - 8, at = [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [2, 0]].map(([a, b]) => [o.x + a, o.y + H + b]).find(([a, b]) => !w.blocked(a, b, p)); if (!at) { g.ui.toast('SOMEBODY\'S STANDING AT THE BOTTOM'); return; }
  // round to the ladder at the back, up the rungs, sit down at the top, push off, and down the chute the way it bends
  const top = o.y * T, L = H * T, back = [0, 1].map(a => [o.x + a, o.y - 1]).find(([a, b]) => !w.blocked(a, b, p)), way = back && pathTo(w, p.x, p.y, back[0], back[1], p, true), ease = (u: number) => u * u * (3 - 2 * u); p.faceA = undefined;
  if (way && way.length < 30) { const pts: { x: number; y: number }[] = []; let x = p.x, y = p.y; for (const d of way) { x += DX[d]; y += DY[d]; pts.push({ x: x * T, y: y * T }); } pts.push({ x: cx, y: top - 12 }); await g.play(dt => { const q = pts[0]; if (!q) return true; const dx = q.x - p.px, dy = q.y - p.py, l = Math.hypot(dx, dy), k = 74 * dt; if (l <= k) { p.px = q.x; p.py = q.y; pts.shift(); } else { p.px += dx / l * k; p.py += dy / l * k; turn(p, Math.atan2(dy, dx)); } p.gait = 'walk'; return undefined; }); }
  p.gait = ''; p.rig = true; { const x0 = p.px, y0 = p.py; let t = 0; p.dir = 'down'; p.faceA = undefined; await g.play(dt => { t += dt; const u = Math.min(1, t / 1.05); p.px = x0 + (cx - x0) * Math.min(1, u * 5); p.py = y0 + (top - 9.5 - y0) * Math.min(1, u * 5); p.climbing = true; p.dir = 'down'; p.z = p.zFrom = 1.5 * Math.max(0, (u - 0.1) / 0.9); return u >= 1 ? true : undefined; }); }
  p.climbing = false; { let t = 0; await g.play(dt => { t += dt; const u = Math.min(1, t / 0.75); p.dir = 'down'; p.py = top - 9.5 + 8.4 * ease(u); p.z = p.zFrom = 1.5; p.sitK = ease(Math.max(0, (u - 0.35) / 0.65)); p.sitPose = 4; return u >= 1 ? true : undefined; }); }
  sfx.play('swing'); { let t = 0, d = 0, v = 0.25; const y0 = top - 1.1, D = L * 0.094; await g.play(dt => { t += dt; v = Math.min(1.9, v + dt * (d < 0.75 ? 3.4 : -2.6)); if (v < 0.35) v = 0.35; d = Math.min(1, d + v * dt); const y = 0.16 + 1.34 * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, d * 1.06)), 0.95); p.py = y0 + d * (D - 1) / 0.094; p.z = p.zFrom = Math.max(0, y - 0.3 * Math.min(1, d * 6)); p.sitK = 1; p.sitPose = 4; p.dir = 'down'; return d >= 1 ? true : undefined; }); }
  { const x0 = p.px, y0 = p.py, z0 = p.z; let t = 0; sfx.play('land', 0.6); await g.play(dt => { t += dt; const u = ease(Math.min(1, t / 0.45)); p.px = x0 + (at[0] * T - x0) * u; p.py = y0 + (at[1] * T - y0) * u; p.z = p.zFrom = z0 * (1 - u); p.sitK = 1 - u; p.sitUp = true; return t >= 0.45 ? true : undefined; }); }
  p.rig = false; p.sitK = 0; p.sitUp = false; p.sitPose = 0; p.z = p.zFrom = 0; p.x = p.fx = at[0]; p.y = p.fy = at[1]; p.px = p.x * T; p.py = p.y * T; g.onStep();
};

// ---- the mats
S.obj_yogamat = async (g: Game) => {
  const o = g.lastObj as any, p = g.player as any; if (await g.ask(pick(['(A yoga mat. It smells of lavender and ambition.)', '(Somebody\'s mat. There are two worn spots where the hands go.)']), ['STRETCH', 'NO'], undefined, 1) !== 0) return;
  HOOKS.formOff?.(g); p.x = p.fx = o.x; p.y = p.fy = o.y; p.px = o.x * T; p.py = o.y * T; p.dir = 'down'; p.faceA = undefined; p.moving = false;
  for (const k of [1, 2, 3]) { p.yoga = k; p.wob = 0; sfx.play('whisper'); await g.wait(1.6); } p.yoga = 0; g.save.time += 10; heal(g, 0.25); refill(g); sfx.play('success'); g.ui.toast('STRETCHED: +25% HP, SPIRIT FULL');
};

// ---- things in the rooms
const decks0 = S.obj_decks;
S.obj_decks = async (g: Game, e: any) => {
  if (g.save.map === 'mountain') return decks0?.(g, e); if (await g.ask('(Two decks, a mixer, and a crate of records nobody has put back in the right sleeve since March.)', ['DROP A BEAT', 'LEAVE IT'], undefined, 1) !== 0) return;
  const p = g.player as any; for (const q of g.world.ents as any[]) if (!q.hidden && !q.busy && Math.hypot(q.x - p.x, q.y - p.y) < 8) { q.bubble = '\u266A'; q.bubbleT = 5; }
  for (let i = 0; i < 16; i++) { sfx.play(i % 4 === 0 ? 'heavy' : i % 4 === 2 ? 'thud' : 'step', i % 2 ? 0.7 : 0.9); if (i % 8 === 6) sfx.play('swing'); if (i % 4 === 0) g.shakeT = 0.04; await g.wait(0.21); }
  g.ui.toast(pick(['THE ROOM NODS', 'SOMEBODY IN THE CORNER SAID "YO"', 'THE BASS MOVED A CUP']));
};
const NEWS = ['"...and in sports, the Possums lost again. The coach called it \'a different kind of losing\'."', '"The weather: cold, and it won\'t apologize."', '"A city official denies the alligator. The alligator could not be reached."', '"Police remind drivers that sidewalks are not \'a third lane\'."', '"Rent is up nine percent. Hope is down eleven."', '"Tonight at nine: a man in a black hoodie. Who is he? Why is he on every roof?"'];
const CHANNELS: [string, string[]][] = [['NEWS', NEWS], ['COOKING', ['"First you brown the onions. Then you call your mother. In that order."', '"Forty minutes at three-fifty, or until your landlord smells it."']], ['CARTOONS', ['(A duck falls off a cliff. It\'s the fourth time. It\'s still good.)', '(A cat with a law degree sues a mouse. You\'re on the mouse\'s side.)']], ['SHOPPING', ['"Only nine left! We say that every night!"', '"This knife cuts a shoe. WHY would you cut a shoe? Exactly! Call now!"']]];
const tv0 = S.obj_tv;
S.obj_tv = async (g: Game, e: any) => { if (!g.flag('tvSeen')) { g.set('tvSeen'); if (tv0) await tv0(g, e); } for (;;) { const i = await g.ask('(The remote works if you hit it.)', [...CHANNELS.map(c => c[0]), 'SWITCH IT OFF'], undefined, CHANNELS.length); if (i < 0 || i >= CHANNELS.length) return; sfx.play('tick'); g.save.time += 5; await g.say(pick(CHANNELS[i][1])); } };
S.obj_pizza = async (g: Game) => { if (g.flag('pizzaDay') === g.day) { await g.say('(You already had today\'s brave slice.)'); return; } if (await g.ask('(Pizza boxes from Tuesday. And from last month. One slice looks almost legal.)', ['EAT IT', 'WALK AWAY'], undefined, 1) !== 0) return; g.set('pizzaDay', g.day); heal(g, 0.15); sfx.play('success'); g.ui.toast('COLD PIZZA: +15% HP'); if (Math.random() < 0.3) await g.say('(Something in there was not an olive.)'); };

// ---- kiosks: whoever is behind the counter
const kiosk0 = S.obj_kiosk;
S.obj_kiosk = async (g: Game, e: any) => {
  if (g.save.map === 'panorama') return kiosk0(g, e); const o = g.lastObj as any, id = o?.text === 'moon' ? ['moonkiosk'] : ['kioskman', 'takis', 'kiosk', 'agapoula'];
  const k = g.world.ents.find(q => id.includes(q.id) && !q.hidden && (!o || Math.hypot(q.x - o.x, q.y - o.y) < 7)) || g.world.ents.find(q => id.includes(q.id) && !q.hidden) as any;
  if (k?.def?.trainer && !g.flag(k.def.trainer.flag)) return g.trainerEncounter(k); if (k?.def?.script && S[k.def.script]) return S[k.def.script](g, k);
  await g.say('(The shutter\'s half down. Prices on cardboard, a jar for the money, and a camera that might be a potato.)'); await g.shop(['cola', 'water', 'chips', 'beer'], 'Honor system');
};
const fallback = (t: string, line: string) => { const f = own[t]; S[t] = async (g: Game, e: any) => { const n = g.ui.toasts.length, d = g.clock; if (f) await f(g, e); if (g.clock - d < 0.05 && g.ui.toasts.length === n) await g.say(line); }; };
fallback('obj_pigeonking', '(The throne is still warm. A single feather. It judges you.)'); fallback('obj_moonqueen', '(She isn\'t looking at you. She isn\'t looking at anything. It\'s very restful.)');
