// Trouble on the street: C throws a punch any time you're on foot. Some people run, some call the police, some hit back
// and bring a friend. The fight that follows happens right there, in the open street, and you can walk away from it.
import { T, DX, DY, Dir } from './core';
import type { Game } from './game';
import type { Ent } from './world';
import { sfx } from './sfx';
import { PEDS, streetCrime } from './law';
import { facing, turn, drift, halt } from './walk';
import { stepOff } from './board';
import { input } from './core';
import { artsTick, sober } from './streetarts';
import { WEAPONS, WeaponDef, gearStats } from './data';
import { bodyDims } from './vehicles';
import { lose } from './respect';
import { hitCar } from './law';
import { HOOKS, SCRIPTS } from './story';
import { tipNear } from './loose';
import { powerOf } from './enchant';
import { reactTick, wakes, witness, phone, goDown, kill, force, tough, owner } from './react';

type E = Ent & { hurtT?: number; downT?: number; panic?: number; mood?: 'fight' | 'run' | 'cops'; hits?: number; callT?: number; seat?: any; walk?: any; pT?: number };
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const DIRS: Dir[] = ['up', 'down', 'left', 'right'];
const kid = (e: E) => /^kid|teen/.test(String((e.def as any)?.look || '')), dog = (e: E) => (e.look as any)?.kind === 'dog';

/** what he has to hit with, if it's more than his hands. (An animal has no hands, and a chair over his head comes first) */
export function armOf(g: Game): { id: string; w: WeaponDef } | null { const p = g.player as any; if ((g as any).form || p.heldChair) return null; const id = gearStats(g.save.party[0]).weapon, w = WEAPONS[id]; return w && w.kind !== 'fist' ? { id, w } : null; }
/** fists, or a swing (nobody of us owns anything you throw) */
export const armMode = (w?: WeaponDef | null): 'attack' | 'swing' => !w || w.kind === 'fist' || w.kind === 'knuckles' ? 'attack' : 'swing';
const OUT = 3.2;   // seconds it stays in his hand after the last blow
export function punch(g: Game) {
  const p = g.player as any; if (p.skate) { stepOff(p); halt(); }
  if (p.punchT > 0 || p.castT > 0 || p.kickT > 0 || p.moving || (p.jumpT || 0) > 0 || ((g as any).flyH || 0) > 0 || p.glide) return;   // on a roof is fine, in the air it's a kick
  const A = armOf(g), base = A ? Math.max(0.3, A.w.dur * 1.2) : 0.32; p.punchC = g.clock - (p.punchAt ?? -9) < 0.45 + base ? ((p.punchC || 0) % 3) + 1 : 1; p.punchAt = g.clock; p.punchT = p.punchD = p.punchC === 3 ? base * 1.3 : base; p.punchHit = false; p.gait = '';
  p.arm = A ? A.id : ''; p.armT = A ? p.punchD + OUT : 0;
}
/** in the air, the hit button is a flying kick: from a standing jump he shoots forward, from a running one he's on his way already. Whoever it meets is on the floor */
export function kick(g: Game): boolean {
  const p = g.player as any; if (!((p.jumpT || 0) > 0.05) || p.kickT > 0 || (g as any).form || ((g as any).flyH || 0) > 0 || p.fall || p.climbing || p.rollT > 0) return false;
  const v = input.vec(), a = p.moving ? facing(p) : v.x || v.y ? Math.atan2(v.y, v.x) : facing(p); if (!p.moving) turn(p, a);
  p.kickT = p.kickD = Math.max(0.34, p.jumpT + 0.05); p.kickA = a; p.kickV = p.moving ? 0 : 118; p.kickHit = false; p.punchT = 0; p.gait = ''; p.emote = null; return true;
}
function kicking(g: Game, dt: number) {
  const p = g.player as any; p.kickT = Math.max(0, p.kickT - dt); const t = p.kickD - p.kickT, c = Math.cos(p.kickA), s = Math.sin(p.kickA);
  if (Math.abs(p.kickV) > 2 && !p.moving) { if (!drift(g, c * p.kickV * dt, s * p.kickV * dt)) p.kickV = 0; p.kickV *= Math.exp(-2.2 * dt); }
  if (p.kickHit || t < 0.05 || p.kickT < 0.03) return; const cx = p.px + 8, cy = p.py + 8.5, w = g.world; let best: E | null = null, bd = 99;
  for (const e of w.ents as E[]) { if (e.hidden || Math.abs((e.z || 0) - (p.z || 0)) > 2.5 || (e.downT || 0) > 0) continue; const dx = e.px + 8 - cx, dy = e.py + 8.5 - cy, f = dx * c + dy * s, l = Math.abs(dx * s - dy * c), d = Math.hypot(dx, dy); if (f > -2 && f < 18 && l < 8 && d < bd) { bd = d; best = e; } }
  if (best) { p.kickHit = true; p.punchC = 4; hitPerson(g, best, p.kickA); p.kickV *= -0.25; return; }
  if ((p.z || 0) < 2.5 && things(g, cx + c * 10, cy + s * 10, p.kickA, cx, cy, 6)) { p.kickHit = true; p.kickV *= -0.25; }
}
/** once a frame, in the street and during street fights: punches landing, people reeling, running, phoning */
export function streetTick(g: Game, dt: number) {
  const p = g.player as any, w = g.world;
  reactTick(g, dt); artsTick(g, dt); if (p.eatT > 0) p.eatT = Math.max(0, p.eatT - dt);
  if (p.armT > 0) { p.armT = Math.max(0, p.armT - dt); if (g.drive || p.sitK > 0 || p.climbing || (g as any).form || p.heldChair || p.prop || g.scene !== 'world' || (g as any).flyH > 0) p.armT = 0; }
  if (p.punchT > 0) { p.punchT = Math.max(0, p.punchT - dt); const at = p.arm && p.armT > 0 && armMode(WEAPONS[p.arm]) !== 'attack' ? p.punchD * 0.42 : 0.11; if (!p.punchHit && p.punchD - p.punchT > at) { p.punchHit = true; land(g); } }
  if (p.kickT > 0) kicking(g, dt);
  for (const e of w.ents as E[]) {
    if ((e as any).litT > 0) (e as any).litT -= dt; if ((e as any).dazeT > 0 && !g.coop?.pics) sober(e, dt);
    if ((e.hurtT || 0) > 0) e.hurtT = Math.max(0, e.hurtT! - dt);
    if ((e.downT || 0) > 0) { if ((e as any).dead) continue; e.downT = Math.max(0, e.downT! - dt); if (e.downT === 0 && !g.coop?.pics) wakes(g, e as any); continue; }
    if ((e.panic || 0) > 0) {
      e.panic! -= dt; if (e.moving || e.hidden) continue; let best: Dir | null = null, bd = -1;
      for (const d of DIRS) { const x = e.x + DX[d], y = e.y + DY[d]; if (!w.roamOk(x, y) && w.tile(x, y) !== 'r') continue; if (w.blocked(x, y, e) || w.edgeBlocked(e.x, e.y, d)) continue; const q = Math.hypot(x * T - p.px, y * T - p.py) + Math.random() * 14; if (q > bd) { bd = q; best = d; } }
      if (best) w.step(e, best, 5.6); if (e.panic! <= 0) { e.panic = 0; e.busy = false; e.wanderT = 1; (e as any).roam = undefined; }
    }
  }
}
/** everybody near a fight gets out of the way */
export function scatter(g: Game, x: number, y: number, r = 90) { for (const e of g.world.ents as E[]) if (!e.hidden && !e.busy && !e.seat && (e.def as any)?.roam && !(e.panic! > 0) && Math.hypot(e.px + 8 - x, e.py + 8 - y) < r) { e.panic = 2.5 + Math.random() * 2; if (Math.random() < 0.5) { e.bubble = '!'; e.bubbleT = 1; } } }

/** knock over whatever loose thing stands on this tile */
export function knockSoft(w: Game['world'], tx: number, ty: number, a: number) { const k = ty * w.w + tx; if (tx < 0 || ty < 0 || tx >= w.w || ty >= w.h || !w.soft[k] || w.knocked.has(k)) return false; for (const q of w.shapeAt[k]) if (q.soft) for (const kk of q.tiles) { w.knocked.set(kk, a); w.solid[kk] = 0; w.low[kk] = 0; w.perch[kk] = 0; } w.knocked.set(k, a); w.solid[k] = 0; w.low[k] = 0; w.perch[k] = 0; return true; }
function land(g: Game) {
  const p = g.player as any, w = g.world, a = facing(p), c = Math.cos(a), s = Math.sin(a), cx = p.px + 8, cy = p.py + 8.5; let best: E | null = null, bd = 99; const W = p.arm && p.armT > 0 ? WEAPONS[p.arm] : null;
  const far = W ? Math.max(19, W.reach + 4) : 19;
  for (const e of w.ents as E[]) { if (e.hidden || Math.abs((e.z || 0) - (p.z || 0)) > 2.5 || (e.downT || 0) > 0) continue; const dx = e.px + 8 - cx, dy = e.py + 8.5 - cy, d = Math.hypot(dx, dy); if (d > far || (dx * c + dy * s) / (d || 1) < 0.45) continue; if (d < bd) { bd = d; best = e; } }
  if (best) { hitPerson(g, best, a); return; }
  if ((w.def as any).dream) { const o = w.def.objs.find(o => o.t === 'glassnode' && !(o as any).gone && Math.hypot(o.x * T + 8 - cx, o.y * T + 8 - cy) < 22 && (o.x * T + 8 - cx) * c + (o.y * T + 8 - cy) * s > -4); if (o) { g.lastObj = o as any; g.runScript(() => SCRIPTS.obj_glassnode(g, null as any)); return; } }
  // chairs, cars, bins, cafe tables (down on the street)
  if ((p.z || 0) > 2.5) return;
  const n = W ? Math.min(16, Math.max(9, W.reach - 8)) : 9; for (const k of n > 11 ? [9, n] : [n]) if (things(g, cx + c * k, cy + s * k, a, cx, cy, p.heldChair || W && W.kb > 1.5 ? 11 : 6)) return;
}
/** chairs, cars, bins and tables standing here get it (true = there was something) */
export function things(g: Game, hx: number, hy: number, a: number, cx: number, cy: number, r: number): boolean {
  const w = g.world; if (tipNear(w, hx, hy, r, cx, cy)) { sfx.play('bump'); g.shakeT = 0.06; return true; } for (const v of w.vehicles) { const { l, w: wd } = bodyDims(v), C = Math.cos(v.ang), S = Math.sin(v.ang), dx = hx - v.x, dy = hy - v.y; if (Math.abs(dx * C + dy * S) < l + 2 && Math.abs(-dx * S + dy * C) < wd + 2) { (v as any).shakeT = 0.35; sfx.play('hit'); (v as any).dents = ((v as any).dents || 0) + 1; if ((v as any).dents === 4) { g.ui.toast('CAR ALARM'); sfx.play('horn', 0.5); (v as any).shakeT = 1; streetCrime(g, 0.3); } if ((v as any).dents === 2 && (v as any).kind !== 'scooter' && !g.coop?.pics && Math.random() < 0.6) owner(g, v); return true; } }
  for (const c of w.activeCars() as any[]) if (hx > c.x - 2 && hx < c.x + c.w + 2 && hy > c.y - 2 && hy < c.y + c.h + 2) { c.shakeT = 0.35; sfx.play('hit'); if (g.coop?.pics) g.coop.carHit(c.id); else hitCar(g, c); return true; }   // somebody's sitting in that one
  const tx = Math.floor(hx / T), ty = Math.floor(hy / T), k = ty * w.w + tx;
  if (tx >= 0 && ty >= 0 && tx < w.w && ty < w.h && w.soft[k] && !w.knocked.has(k) && w.hitShapes(hx, hy, 2)) { for (const q of w.shapeAt[k]) if (q.soft) for (const kk of q.tiles) { w.knocked.set(kk, a); w.solid[kk] = 0; w.low[kk] = 0; w.perch[kk] = 0; } w.knocked.set(k, a); w.solid[k] = 0; w.low[k] = 0; w.perch[k] = 0; sfx.play('bump'); g.shakeT = 0.08; tipNear(w, tx * T + 8, ty * T + 8, 13, cx, cy); return true; }
  return false;
}
/** as soon as you're done with what you're doing (a moment at most, or it's off) */
export function whenFree(g: Game, go: () => void, off: () => void, n = 0) { if (!g.busy && g.scene === 'world') go(); else if (n > 20) off(); else void g.wait(0.1).then(() => whenFree(g, go, off, n + 1)); }
/** this one's had enough of you: the fight starts right here, and people like him may join in */
export function streetFight(g: Game, e: E) {
  const w = g.world, d = e.def as any, t = PEDS[d.ped], name = d?.name || 'Passer-by', L = g.save.party[0].level;
  e.panic = 0; const pals = (w.ents as E[]).filter(q => q !== e && !q.hidden && !q.busy && !q.seat && (q.def as any)?.ped !== undefined && !kid(q) && !(q.panic! > 0 && PEDS[(q.def as any).ped].rob !== 'fight') && Math.hypot(q.px - e.px, q.py - e.py) < 110 && (PEDS[(q.def as any).ped].rob === 'fight' ? Math.random() < 0.7 : (q.def as any).ped === d.ped ? Math.random() < 0.5 : Math.random() < 0.08)).slice(0, 2);
  g.ui.bark(name, t.fight); if (pals.length) g.ui.toast(pals.length > 1 ? 'HIS FRIENDS ARE COMING' : 'SOMEBODY\'S JOINING IN');
  { const R = (g as any).remote; if (R) { R('fight', { ids: [e, ...pals].map(q => q.id), team: [[t.arch, L], ...pals.map(q => [PEDS[(q.def as any).ped].arch, Math.max(3, L - 1)])] }); for (const q of [e, ...pals]) { q.panic = 0; q.hits = 0; q.busy = true; } return; } }   // a friend started it: the fight runs at his PC
  (g as any).jackFight = true; for (const q of [e, ...pals]) q.busy = true;   // (you were about to drive off in his car: not anymore)
  whenFree(g, () => void g.runScript(async () => { await g.wait(0.3); const team = [[t.arch, L], ...pals.map(q => [PEDS[(q.def as any).ped].arch, Math.max(3, L - 1)])] as [string, number][]; for (const q of [e, ...pals]) { q.panic = 0; q.hits = 0; } if (g.drive) g.exitVehicle(); const r = await g.startBattle(team, undefined, 0, [e, ...pals], { street: true }); after([e, ...pals], r, g); }), () => after([e, ...pals], 'run'));
}
/** how the people of a street fight end up */
export function after(l: Ent[], r: string, g?: Game) { for (const q of l as E[]) { q.mood = undefined; (q as any).mad = null; if (r === 'win') { q.downT = 5; q.busy = true; if (g) { if ((q.def as any)?.ped !== undefined && Math.random() < force(g).lethal * 0.8) kill(g, q as any); else witness(g, q.x, q.y, 1.02, 1, l as any); } } else if (r === 'run') { q.busy = false; q.wanderT = 2; } else q.busy = false; } }
const DODGE = ['Hey! Watch it!', 'What is WRONG with you today?', 'Touch me again and I tell your mother.', 'Save it for somebody who deserves it.', 'Did you just... no. We\'re not doing this.'];
/** [far] = with something thrown, not with his hands */
export function hitPerson(g: Game, e: E, a: number, far = false) {
  const p = g.player as any, w = g.world, d = e.def as any, back = (Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? 'right' : 'left') : Math.sin(a) > 0 ? 'down' : 'up') as Dir, name = d?.name || 'Passer-by';
  if ((HOOKS as any).surpriseHit?.(g, e)) return; if (dog(e)) { g.ui.toast((g as any).form ? 'HE\'S JUST SAYING HELLO' : 'NOT A DOG. NEVER A DOG'); return; } if (kid(e)) { g.ui.toast('HE\'S A KID. NO'); return; }
  if (e.busy && !(e.panic! > 0)) return;
  if (g.coop?.pics && d?.ped !== undefined) { sfx.play('hit'); g.shakeT = Math.max(g.shakeT, 0.08); e.hurtT = 0.35; g.coop.hit(e.id, a, p.punchC || 1, far); return; }   // the host knows what he does about it
  const L = g.save.party[0].level; sfx.play('hit'); g.shakeT = Math.max(g.shakeT, 0.08);
  if (e.id.startsWith('cop')) { e.hurtT = 0.3; g.addWanted(1); g.runScript(async () => { await g.wait(0.35); await g.trainerEncounter(e); }, 'story', e); return; }
  if (d?.trainer && !g.flag(d.trainer.flag)) { e.hurtT = 0.3; g.runScript(async () => { await g.wait(0.35); await g.trainerEncounter(e); }, 'story', e); return; }
  if (d?.ped === undefined) { e.hurtT = 0.3; turn(e, a + Math.PI); g.ui.bark(name, pick(DODGE)); if (!(e as any).slapped) { (e as any).slapped = true; lose(g, 1, 'THAT WAS UNNECESSARY'); } return; }   // people of the story don't go down in the street
  const t = PEDS[d.ped], q = e as any, F = force(g), was = e.callT || 0; HOOKS.standUp?.(g, e); e.hits = (e.hits || 0) + 1; e.hurtT = 0.35; (e as any).roam = undefined; e.walk = null; q.mad = null; q.dmg = (q.dmg || 0) + F.k; { const E = powerOf(g.save.party[0]).weapon; if (E) { q.lit = E.k; q.litT = 1.4; } } e.callT = 0; if (was > 0 && q.bubbleT > 0) q.bubbleT = 0;   // (whoever he was calling hears a crunch)
  if (!e.moving && (p.punchC === 3 || p.punchC === 4)) w.step(e, back, 7); e.dir = ({ up: 'down', down: 'up', left: 'right', right: 'left' } as Record<Dir, Dir>)[back];
  if (q.dmg >= tough(q)) {   // that was enough: he's down. He may not get up again
    streetCrime(g, 0.3); const n = Math.max(1, Math.round((t.cash[0] + Math.random() * (t.cash[1] - t.cash[0])) * 0.5)); g.addMoney(n); g.ui.toast(`${name.toUpperCase()} DROPPED $${n}`); e.hits = 0; q.dmg = 0; e.moving = false; scatter(g, e.px + 8, e.py + 8, 90); goDown(g, q, a + Math.PI, F.lethal); return;
  }
  scatter(g, e.px + 8, e.py + 8, 70);
  if (p.punchC === 4) { streetCrime(g, 0.4); e.moving = false; goDown(g, q, a + Math.PI, F.lethal, 3.2); return; }   // off his feet. What he thinks about it he'll tell you when he's up again
  if (e.hits === 1) {
    streetCrime(g, 0.4); const brave = { fight: 0.95, maybe: 0.45, pay: 0.15, guilt: 0.12 }[t.rob]; e.mood = Math.random() < brave ? 'fight' : Math.random() < 0.5 ? 'cops' : 'run'; if (t.rob === 'guilt') lose(g, 2, 'SHAME ON YOU');
    if (e.mood === 'fight') { streetFight(g, e); return; }
    e.panic = 6; e.busy = true;
    if (e.mood === 'cops') { g.ui.bark(name, pick(['HELP! POLICE!', 'He\'s crazy! Somebody call somebody!'])); phone(g, q, e.x, e.y, 1.02, 3.4); return; }
    if (t.rob === 'pay' && Math.random() < 0.5) { const n = Math.max(1, Math.round(t.cash[0] * 0.4)); g.addMoney(n); g.ui.toast(`+$${n}`); g.ui.bark(name, pick(['Take it! TAKE it! Just don\'t hit me!', 'Money! You want money! Here! Bye!'])); }
    else g.ui.bark(name, pick(['Okay! OKAY! I\'m going!', 'Not the face! NOT THE FACE!', 'What did I DO?!']));
    witness(g, e.x, e.y, 0.6, 1, [q]); return;
  }
  // you keep at it: even the quiet ones have a limit
  if (Math.random() < { fight: 0.8, maybe: 0.4, pay: 0.15, guilt: 0.1 }[t.rob]) { g.ui.bark(name, 'ENOUGH!'); streetFight(g, e); return; }
  e.panic = 6; e.busy = true; if (Math.random() < 0.4) phone(g, q, e.x, e.y, 1.02, 3.4);
}
(window as any).__punch = { punch, kick, armOf };
