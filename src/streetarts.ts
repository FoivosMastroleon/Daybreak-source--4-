// THE SPECIAL WEAPONS OUTSIDE A FIGHT: the same tricks (arts.ts), run by the same code (brawl.ts), in the open street. The air over the
// street is a fight without a fight: it knows who stands near, and whoever gets hit is told by punch.ts, like after a punch.
// How long a trick needs to get ready is kept on the game (artCd), so a fight and the street share it.
import { input } from './core';
import type { Game } from './game';
import type { Ent } from './world';
import { Brawl, Body } from './brawl';
import { ARTS, WHOA, artPick } from './arts';
import { armOf, hitPerson, things, scatter } from './punch';
import { streetCrime } from './law';
import { facing, turn } from './walk';
import { makeFighter, WEAPONS, gearStats } from './data';
import { sfx } from './sfx';

const story = (e: any) => e.def?.ped === undefined && !e.id.startsWith('cop') && !e.def?.trainer, small = (e: any) => /^kid|teen/.test(String(e.def?.look || '')) || e.look?.kind === 'dog';
const dummy = makeFighter('thug', 1);
/** what hangs in the air over the street: things that were thrown, clouds, falling stars and small words. [mine] = it hits people; what a friend throws is only a picture here, his own PC knows whom it hit */
export class Air extends Brawl {
  casts: { b: Body; id: string; t: number; at: number }[] = [];
  constructor(public g: Game, private mine: boolean) { super(g.world, { x: 0, y: 0 }, {}, () => {}); this.free_ = true; this.k3 = 0.62; this.mods = () => ({ dmg: 1, kb: 1, taken: 1, haste: 1 }); }
  get quiet() { return !this.casts.length && !this.proj.length && !this.zones.length && !this.rocks.length && !this.floaters.length; }
  /** somebody (p) does the trick [id] */
  cast(p: any, f: any, id: string) {
    const x = p.px + 8, y = p.py + 13; this.bodies = this.bodies.filter(o => this.casts.some(c => c.b === o) || this.proj.some(q => q.from === o) || this.zones.some(z => z.by === o) || this.rocks.some(r => r.by === o));
    const b = this.makeBody({ ...dummy, ...f, hp: 1 }, 'ally', x, y, 'net', p.dir) as any; b.ang = facing(p); this.casts.push({ b, id, t: 0, at: ARTS[id].at }); this.around(x, y);
  }
  /** who's standing around: each of them is somebody the tricks can find */
  private around(x: number, y: number) {
    this.bx0 = x - 260; this.bx1 = x + 260; this.by0 = y - 220; this.by1 = y + 220; if (!this.mine) return; const has = new Set(this.bodies.map(b => b.ent));
    for (const e of this.g.world.ents as any[]) if (!has.has(e) && !e.hidden && !(e.downT > 0) && !(e.z > 2.5) && !story(e) && !small(e) && Math.hypot(e.px + 8 - x, e.py + 13 - y) < 170) this.bodies.push({ id: 1e6 + this.bodies.length + Math.floor(Math.random() * 1e6), side: 'foe', f: { hp: 1 }, arch: 'thug', x: e.px + 8, y: e.py + 13, vx: 0, vy: 0, ent: e, state: 'idle', gone: false, ctl: 'ai', cd: 0, dir: e.dir, inv: 0 } as any);
  }
  damage(att: Body, o: Body, _dmg: number, kb: number, fx: number, fy: number) { const e = o.ent as Ent | undefined; if (!e || (o as any).got || !this.mine) return; (o as any).got = true; if (this.proj.some(p => p.kind === 'blot')) return; o.state = 'down'; (this.g.player as any).punchC = kb > 1 ? 4 : 1; hitPerson(this.g, e as any, Math.atan2(o.y - fy, o.x - fx), true); void att; }
  trip(o: Body) { if (o.ent && this.mine && o.state !== 'down') { o.state = 'down'; daze(this.g, o.ent, 'trip'); } }
  haze(o: Body) { if (o.ent && this.mine && o.state !== 'down') { o.state = 'down'; daze(this.g, o.ent, 'haze'); } }
  tick(dt: number) {
    if (this.quiet) { if (this.bodies.length) this.bodies = []; return; } const g = this.g, was = this.proj.filter(p => p.kind === 'comet'), rocks = this.rocks.slice();
    for (const b of this.bodies) if (b.ent) { b.x = b.ent.px + 8; b.y = b.ent.py + 13; if (b.ent.hidden) b.gone = true; }
    for (const c of this.casts) if ((c.t += dt) >= c.at) this.release(c.b, c.id); this.casts = this.casts.filter(c => c.t < c.at);
    for (const f of this.floaters) { f.t -= dt; f.y -= f.text[0] === '\u200b' ? 0 : dt * 18; } this.floaters = this.floaters.filter(f => f.t > 0); this.smoke(dt); this.updateProj(dt);
    if (this.mine) { for (const p of was) if (!this.proj.includes(p)) this.knock(p.x, p.y + 4, Math.atan2(p.vy, p.vx), p.from); for (const r of rocks) if (r.t <= 0) { this.knock(r.x, r.y - 4, Math.random() * 6.28, r.by); scatter(g, r.x, r.y, 90); } if (this.shake > 0) { g.shakeT = Math.max(g.shakeT, this.shake * 0.5); } } this.shake = 0;
  }
  /** a car, a bin or a chair stands where it came down */
  private knock(x: number, y: number, a: number, by: Body) { things(this.g, x, y, a, by.x, by.y, 12); }
}

/** one for me, one for what the friends do. A new area gets new air */
const S: { me: Air | null; pals: Air | null } = { me: null, pals: null };
export function air(g: Game, pal = false): Air { const k = pal ? 'pals' : 'me'; if (!S[k] || S[k]!.world !== g.world || S[k]!.g !== g) S[k] = new Air(g, !pal); return S[k]!; }
/** everything the 3D view has to draw: things that fly, and rings */
export const inAir = (g: Game) => [S.me, S.pals].filter((a): a is Air => !!a && a.world === g.world && !a.quiet);
/** a small word over somebody's head: +40 */
export function word(g: Game, p: { px: number; py: number }, text: string, color: string) { air(g).floaters.push({ x: p.px + 8, y: p.py - 11, text, color, t: 1.1 }); }

/** a blotter or the smoke got somebody of the street: for a few seconds he's somewhere else. The police and people who want a fight take it as a punch */
export function daze(g: Game, e0: Ent, k: 'trip' | 'haze') {
  const e = e0 as any; if (e.def?.ped === undefined) { (g.player as any).punchC = 1; hitPerson(g, e, Math.atan2(e.py - g.player.py, e.px - g.player.px), true); return; } if ((e.busy && !(e.panic > 0)) || e.dead) return;
  if (g.coop?.pics) { g.coop.daze(e.id, k); return; } streetCrime(g, 0.25); e.panic = 0; e.callT = 0; e.mad = null; e.walk = null; e.busy = true; e.dazeT = k === 'trip' ? 6 : 3.2; e.dazeK = k; e.emote = { id: k === 'trip' ? 'twostep' : 'facepalm', t: 0, dur: 0 }; e.bubble = '?'; e.bubbleT = 1.4; e.lit = 'dream'; e.litT = e.dazeT;
  g.ui.bark(e.def?.name || 'Passer-by', k === 'trip' ? WHOA[Math.floor(Math.random() * WHOA.length)].toLowerCase().replace(/^./, (c: string) => c.toUpperCase()) + '...' : ['*cough* What IS that?', 'I can hear my own hair.', '*cough* I should call my mom. *cough* In a nice way.'][Math.floor(Math.random() * 3)]);
}
/** he comes back to himself: from the squares he remembers nothing, out of the smoke he goes for some air */
export function sober(e: any, dt: number) { if (!(e.dazeT > 0)) return; e.dazeT -= dt; if (e.emote) e.emote.t += dt; if (e.downT > 0 || e.dead) { e.dazeT = 0; e.emote = null; return; } if (e.dazeT <= 0) { e.dazeT = 0; e.emote = null; if (e.dazeK === 'haze') e.panic = 2.5; else { e.busy = false; e.wanderT = 1; } } }

/** the trick button on foot. true = it did something */
const Q: any = {};
export function streetArt(g: Game, dt: number): boolean {
  const p = g.player as any, A = armOf(g), n = artPick(input, Q, dt); if (n < 0) return false; const id = A?.w.arts?.[n];
  if (!A || !id || p.castT > 0 || p.punchT > 0 || p.kickT > 0 || p.moving || (p.jumpT || 0) > 0 || p.glide || ((g as any).flyH || 0) > 0 || (p.z || 0) > 2.5) { sfx.play('bump'); return false; }
  const cd = (g as any).artCd as number[]; if (cd[n] > 0) { sfx.play('bump'); return false; }
  const v = input.vec(); if (v.x || v.y) turn(p, Math.atan2(v.y, v.x)); cd[n] = ARTS[id].cd * (gearStats(g.save.party[0]).effects.has('meter') ? 0.75 : 1);
  p.castT = p.castD = ARTS[id].cast; p.castI = n; p.castN = ((p.castN || 0) + 1) % 100; p.emote = null; p.gait = ''; p.arm = A.id; p.armT = p.castD + 3.2; sfx.play(['leaf', 'blot', 'comet'].includes(id) ? 'swing' : 'whisper'); air(g).cast(p, g.save.party[0], id); return true;
}
/** once a frame on the street */
export function artsTick(g: Game, dt: number) {
  const p = g.player as any, cd = (g as any).artCd as number[]; if (g.scene === 'world') { for (const i of [0, 1]) if (cd[i] > 0) cd[i] = Math.max(0, cd[i] - dt); if (p.castT > 0) p.castT = Math.max(0, p.castT - dt); S.me?.world === g.world && S.me.tick(dt); }
  S.pals?.world === g.world && S.pals.tick(dt);
}
/** a friend did one: his weapon, which of the two */
export function friendArt(g: Game, b: any, arm: string, n: number) { const id = WEAPONS[arm]?.arts?.[n]; if (id) air(g, true).cast(b, {}, id); }
/** the fight starts while things are still in the air: they go on in there */
export function intoFight(g: Game, br: Brawl) { const a = S.me, me = br.bodies[0]; (me as any).artCd = (g as any).artCd; (g.player as any).castT = 0; if (!a || a.world !== g.world) return; for (const p of a.proj) br.proj.push({ ...p, from: me } as any); for (const z of a.zones) br.zones.push({ ...z, by: me }); for (const r of a.rocks) br.rocks.push({ ...r, by: me }); a.proj = []; a.zones = []; a.rocks = []; a.casts = []; }
(window as any).__arts = { S, air, daze };
