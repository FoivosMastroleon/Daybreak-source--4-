// Fighting side by side. The fight runs on the PC of whoever started it (the owner). Friends who are close walk into it:
//  - everybody moves his own fighter himself, so the controls answer at once; the owner decides who gets hit, and by how much;
//  - the owner sends the whole fight 20 times a second, the others draw it a moment in the past.
import { T, LW, LH, input } from '../core';
import type { Game } from '../game';
import { Brawl, Body } from '../brawl';
import { ITEMS, biteOf } from '../data';
import { CHAIR, looseOf } from '../loose';
import { sfx } from '../sfx';
import type { Coop, Other } from './coop';
import { near, cross } from '../near';
import { HOOKS } from '../story';

const NEAR = 150, FAR = 240, r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100, secs = () => performance.now() / 1000;
const DIRS = ['up', 'down', 'left', 'right'] as const, STATES = ['idle', 'walk', 'attack', 'hurt', 'down', 'dodge', 'special', 'windup', 'aim', 'enter', 'jkick', 'grab', 'held', 'thrown', 'floor', 'cast', 'guard'] as const;
interface Ann { n: number; m: string; x: number; y: number; open: boolean; at: number }

export class Fights {
  // the fight that runs here
  private br: Brawl | null = null; private n = 0; private in = new Map<string, Body>(); private told = new Set<number>(); private annT = 0; private snapT = 0; private flo = new WeakSet<object>();
  // the fights of the others, and the one I'm helping in
  private ann = new Map<string, Ann>(); mirror: Brawl | null = null; private owner = ''; private on = 0; private askT = -9; private awayT = -9; private heard = 0; private rowT = 0; private meId = 0; private evT = 0; private wasDown = false;
  /** who helped in the last fight that ran here */
  helpers: string[] = [];
  constructor(private c: Coop, private g: Game) {}
  /** is he a fighter right now, drawn by the fight and not by the street? */
  inside(id: string) { return (this.mirror && (this.owner === id || this.mirror.bodies.some(b => (b as any).net === id && !b.gone))) || (!!this.br && this.in.has(id)); }

  frame(dt: number) {
    const g = this.g, c = this.c, now = secs(), br = g.brawl && g.brawl !== this.mirror ? g.brawl : null;
    if (br && br !== this.br) { this.br = br; this.n = (this.n % 1e6) + 1; this.in.clear(); this.told.clear(); this.annT = this.snapT = 0; this.helpers = []; br.onNet = (b, what) => this.tell(b, what); }
    if (!br && this.br) this.finish('');
    if (this.br) this.run(now);
    if (this.mirror) { if (now - this.heard > 7 || !c.s.online().includes(this.owner)) this.leave('THE FIGHT IS OVER'); return; }
    if (br || g.scene !== 'world' || g.busy || g.drive || g.riding || g.cine || g.hiding || g.climb || g.pause || g.fade > 0 || now - this.awayT < 5 || now - this.askT < 1) return;
    const p = g.bodies[g.me] as any; if (!p || p.hidden || (p.z || 0) > 0.5 && (p.z > 16 || p.zFrom !== p.z) || p.sitK > 0 || (g as any).flyH > 0) return;
    for (const [id, a] of this.ann) if (now - a.at < 1.2 && a.m === c.mapId() && (!a.open || Math.hypot(a.x - p.px - 8, a.y - p.py - 8) < NEAR)) { this.askT = now; this.join(id, a, p); break; }
    // the fight is a step over the border: I'm on that side then
    for (const [, a] of this.ann) if (now - a.at < 1.2 && a.open && a.m !== c.mapId()) { const n = near(g).find(q => q.id === a.m); if (!n) continue; const x = p.px + 8 - n.dx * T, y = p.py + 8 - n.dy * T, out = Math.max(-x, -y, x - n.w.w * T, y - n.w.h * T); if (out < 3 * T && Math.hypot(a.x - x, a.y - y) < NEAR * 0.8) { cross(g, n); break; } }
    void dt;
  }

  /** the world stands still: that's not the owner's silence */
  pause(dt: number) { this.heard += dt; }

  // ---------------------------------------------------------------- the owner
  /** what my friends look like can change in the middle of it (an animal) */
  private looks(b: any) { for (const q of b.bodies) if (q.net) { const l = this.c.others.get(q.net)?.b.look; if (l && q.look !== l) q.look = l; } }
  private run(now: number) {
    this.looks(this.br!); const b = this.br!, c = this.c, me = b.bodies.find(q => q.ctl === 'p1'); if (!me) return;
    for (const [id, q] of this.in) if (!c.s.online().includes(id)) { q.gone = true; this.in.delete(id); this.dismiss(b, id); b.crowd(1 + this.in.size); }
    if (now - this.annT > 0.4) { this.annT = now; c.s.toAll({ k: 'fb', n: this.n, m: c.mapId(), x: r1(me.x), y: r1(me.y), open: b.free_ ? 1 : 0, end: b.endT >= 0 ? 1 : 0 }, false); }
    if (this.in.size && now - this.snapT > 0.05) { this.snapT = now; this.snap(b); }
  }
  private intro(b: any) { return { id: b.id, side: b.side, net: b.net || (b.ctl === 'p1' ? this.c.s.me : ''), ...(b.called ? { by: b.by || this.c.s.me, key: b.key } : {}), f: b.f, max: b.max, x: r1(b.x), y: r1(b.y) }; }
  private row(b: any): any[] { return [b.id, r1(b.x), r1(b.y), DIRS.indexOf(b.dir), STATES.indexOf(b.state), r2(b.t), r2(b.dur), b.combo, b.f.hp, Math.round(b.meter), (b.flash > 0 ? 1 : 0) + (b.gone ? 2 : 0) + (b.fast ? 4 : 0) + (b.open > 0 ? 8 : 0) + (b.chair ? 16 : 0) + (b.hazeT > 0 ? 32 : 0) + (b.tripT > 0 ? 64 : 0) + (b.alone ? 128 : 0), r2(b.jumpT || 0), b.ang === undefined ? 0 : r2(b.ang), b.lay === undefined ? 0 : r2(b.lay), r2(b.reviveT || 0), Math.round(b.aimX), Math.round(b.aimY), b.max]; }
  private snap(b: Brawl) {
    const fresh = b.bodies.filter(q => !this.told.has(q.id)); if (fresh.length) { for (const q of fresh) this.told.add(q.id); this.send({ k: 'fw', n: this.n, l: fresh.map(q => this.intro(q)) }, true); }
    const F: any[] = []; for (const f of b.floaters) if (!this.flo.has(f)) { this.flo.add(f); F.push([r1(f.x), r1(f.y), f.text, f.color, r2(f.t)]); }
    this.send({ k: 'fs', n: this.n, t: r2(this.c.now), b: b.bodies.filter(q => !q.gone || (q as any).net).map(q => this.row(q)), p: b.proj.map(p => [r1(p.x), r1(p.y), r1(p.vx), r1(p.vy), p.kind]), q: b.queue.length, bx: [b.bx0, b.by0, b.bx1, b.by1], e: b.endT >= 0 ? b.outcome : '', s: r2(b.shake), f: r1(b.farT) }, false); if (F.length) this.send({ k: 'ff', n: this.n, F }, true);
  }
  /** whoever leaves takes his own people with him */
  private dismiss(b: Brawl, id: string) { for (const o of b.bodies as any[]) if (o.called && o.by === id) o.gone = true; }
  private send(d: any, sure: boolean) { for (const id of this.in.keys()) this.c.s.send(id, d, sure); }
  /** something happened to a friend's fighter: he has to know at once */
  private tell(b: any, what: string) { if (b.net) this.c.s.send(b.net, { k: 'fh', n: this.n, w: what, hp: b.f.hp, vx: r1(b.vx), vy: r1(b.vy), dur: r2(b.dur), lay: r2(b.lay || 0) }); }
  /** the fight here is over: everybody goes back to the street */
  finish(o: string) { if (!this.br) return; this.send({ k: 'fe', n: this.n, o }, true); this.c.s.toAll({ k: 'fb', n: this.n, end: 1 }); this.helpers = [...this.in.keys()]; this.br = null; this.in.clear(); }

  // ---------------------------------------------------------------- the friend
  private join(id: string, a: Ann, p: any) {
    const g = this.g, f = g.save.party[0], food: Record<string, number> = {}; for (const k in g.save.bag) if (ITEMS[k]?.heal || k.endsWith('glass')) food[k] = g.save.bag[k]; if (f.hp <= 0) f.hp = 1;
    const ch = p.heldChair ? looseOf(g.world).indexOf(p.heldChair) : -1; this.c.s.send(id, { k: 'fj', n: a.n, f, x: r1(p.px + 8), y: r1(p.py + 13), d: DIRS.indexOf(p.dir), mods: g.fightMods(), ch, cm: g.crewMax() });
  }
  private enter(from: string, d: any) {
    const g = this.g; if (g.busy || g.scene !== 'world') { this.c.s.send(from, { k: 'fl', n: d.n }); return; } const p = g.bodies[g.me] as any; g.beforeFight(); p.z = p.zFrom = 0;   // (on a bench or a bush he stays up there: the fight sees what is under him)
    const br = new Brawl(g.world, { x: p.px + 8 - LW / 2, y: p.py + 8 - LH / 2 }, g.save.bag, eaten => this.c.s.send(this.owner, { k: 'fi', n: this.on, id: eaten }), d.open ? { w: 416, h: 320 } : { w: 150, h: 104 }); br.free_ = !!d.open; br.k3 = 0.62; br.banner = d.open ? 0 : 1.2; [br.bx0, br.by0, br.bx1, br.by1] = d.bx; br.tw = Math.max(1, Math.floor((br.bx1 - br.bx0) / 8)); br.th = Math.max(1, Math.floor((br.by1 - br.by0) / 8)); br.mods = () => g.fightMods();
    (br as any).onForm = (id: string) => this.c.s.send(this.owner, { k: 'ft', n: this.on, id, mods: g.fightMods() }); this.mirror = br; this.owner = from; this.on = d.n; this.meId = d.you; this.heard = secs(); this.wasDown = false; (br as any).friend = true; (br as any).mirror = true; br.meBy = this.c.s.me; br.crew = g.crewList().filter(q => q.f !== g.save.party[0]); br.crewMax = g.crewMax(); br.onCrew = (a, key, f) => this.c.s.send(this.owner, { k: 'fc', n: this.on, a, key, f: a === 'call' ? f : 0 }); this.meet(d.l); g.brawl = br; g.scene = 'brawl'; g.ui.toast(`YOU'RE IN: HELP ${this.c.nameOf(from).toUpperCase()}`);
  }
  private meet(l: any[]) {
    const br = this.mirror!, g = this.g; for (const q of l) { if (br.bodies.some(b => b.id === q.id)) continue; const mine = q.id === this.meId, b = br.makeBody(mine ? g.save.party[0] : { ...q.f }, q.side, q.x, q.y, mine ? 'p1' : q.net ? 'net' : 'ai', 'down') as any; if (mine) b.artCd = g.artCd; b.id = q.id; b.max = q.max; b.f.hp = mine ? b.f.hp : q.f.hp; b.net = mine ? '' : q.net; b.tr = []; if (q.by) { b.called = true; b.by = q.by; b.key = q.key; if (q.by === this.c.s.me) b.src = br.crew.find(o => o.key === q.key)?.f; } if (mine) { b.look = g.playerLook(); if ((g.bodies[g.me] as any)?.heldChair) { b.wpn0 = b.weapon; b.weapon = CHAIR; } } else if (q.net) { b.look = this.c.others.get(q.net)?.b.look || b.look; b.name = this.c.nameOf(q.net); } }
  }
  /** a frame of somebody else's fight: my own fighter for real, the rest from the news */
  mirrorFrame(dt: number) {
    const br = this.mirror as any, g = this.g, now = secs(), me = br?.bodies.find((b: any) => b.id === this.meId); if (!br || !me) return; this.looks(br); const o = this.c.others.get(this.owner), t = o ? o.clock.then + 0.04 : 0;
    br.t += dt; br.banner = Math.max(0, br.banner - dt); br.shake = Math.max(0, br.shake - dt); for (const f of br.floaters) { f.t -= dt; f.y -= dt * 18; } br.floaters = br.floaters.filter((f: any) => f.t > 0); for (const q of br.proj) { q.x += q.vx * dt; q.y += q.vy * dt; }
    for (const b of br.bodies) { b.anim += dt; b.t += dt; b.flash = Math.max(0, b.flash - dt); br.feet(b, dt, b !== me); if (b === me) continue; const a = b.tr as number[][], n = a.length; if (!n) continue; let q = a[n - 1]; if (n > 1 && t < q[0]) { let i = n - 2; while (i > 0 && a[i][0] > t) i--; const p = a[i], z = a[i + 1], k = Math.max(0, Math.min(1, (t - p[0]) / (z[0] - p[0] || 1))); q = [t, p[1] + (z[1] - p[1]) * k, p[2] + (z[2] - p[2]) * k]; } b.x = q[1]; b.y = q[2]; }
    for (const b of br.bodies) if (b.src) b.src.hp = b.f.hp;   // your own crew: what happens to them there happens to them
    // me
    me.inv = Math.max(0, me.inv - dt); me.cd -= dt; if (me.artCd) { me.artCd[0] = Math.max(0, me.artCd[0] - dt); me.artCd[1] = Math.max(0, me.artCd[1] - dt); } me.comboT = Math.max(0, me.comboT - dt); if (me.eatT > 0) me.eatT -= dt; const was = me.state, act = (a: string) => this.c.s.send(this.owner, { k: 'fa', n: this.on, a, c: me.combo, d: DIRS.indexOf(me.dir), g: me.ang === undefined ? 0 : r2(me.ang), x: r1(me.x), y: r1(me.y), vx: r1(me.vx), vy: r1(me.vy) });
    if (me.state !== 'down') br.locking(me, input);
    if (br.endT >= 0 || me.state === 'down') br.physics(me, dt);
    else if (me.state === 'hurt') { if (me.t >= me.dur) me.state = 'idle'; br.physics(me, dt); }
    else if (me.state === 'attack') { if (me.t >= me.dur || ((me.t > me.dur * 0.55 || me.t < me.dur * 0.3) && me.bufB > 0 && me.cd <= 0)) { me.state = 'idle'; me.comboT = 0.32; } br.physics(me, dt); }
    else if (me.state === 'special') { me.dir = (['down', 'left', 'up', 'right'] as const)[Math.floor(me.t * 16) % 4]; if (me.t >= 0.55) me.state = 'idle'; }
    else if (me.state === 'dodge') { br.move(me, me.vx * dt, me.vy * dt); if (me.t >= 0.42) { me.state = 'idle'; me.vx = me.vy = 0; } }
    else if (me.state === 'cast') { if (me.t >= me.dur) { me.state = 'idle'; me.combo = 0; } br.physics(me, dt); }
    else if (me.state === 'jkick') { br.move(me, me.vx * dt, me.vy * dt); const k = Math.exp(-2.2 * dt); me.vx *= k; me.vy *= k; if (me.t >= me.dur) { me.state = 'idle'; me.vx = me.vy = 0; } }
    else if (me.state === 'floor' || me.state === 'thrown') { if (me.t >= me.dur + 0.6) me.state = 'idle'; }
    else if (me.state === 'held') { if (input.hit('a') || input.hit('x') || input.hit('b') || input.hit('jump') || input.hit('y')) { me.flash = 0.06; this.c.s.send(this.owner, { k: 'fg', n: this.on, a: 'esc' }); } if (me.t > 4) me.state = 'idle'; }
    else if (me.state === 'grab') { const v = input.vec(), n = Math.hypot(v.x, v.y);
      if (input.hit('a') || input.hit('x')) this.c.s.send(this.owner, { k: 'fg', n: this.on, a: 'knee' });
      else if (input.hit('grab') || input.hit('emote') || input.hit('b') || input.hit('jump')) this.c.s.send(this.owner, { k: 'fg', n: this.on, a: 'throw', vx: r2(n ? v.x / n : (me.dir === 'left' ? -1 : me.dir === 'right' ? 1 : 0)), vy: r2(n ? v.y / n : (me.dir === 'up' ? -1 : me.dir === 'down' ? 1 : 0)) });
      if (me.t >= Math.max(me.dur, 0.35) + 0.5) me.state = 'idle'; br.physics(me, dt); }
    else { br.playerControl(me, input, dt); if (me.state !== was && ['attack', 'special', 'dodge', 'jkick', 'grab', 'cast'].includes(me.state)) act(me.state); br.physics(me, dt); }
    if (now - this.rowT > 0.05) { this.rowT = now; this.c.s.send(this.owner, { k: 'fp', n: this.on, x: r1(me.x), y: r1(me.y), d: DIRS.indexOf(me.dir), s: STATES.indexOf(me.state), j: r2(me.jumpT || 0), a: me.ang === undefined ? 0 : r2(me.ang), f: me.fast ? 1 : 0 }, false); }
    const p = g.bodies[g.me] as any; p.px = me.x - 8; p.py = me.y - 13; p.x = p.fx = Math.round(p.px / T); p.y = p.fy = Math.round(p.py / T); p.dir = me.dir; p.moving = false; br.cam = { x: p.px + 8 - LW / 2, y: p.py + 8 - LH / 2 };
    if (br.free_) { const w = br.bodies.find((b: any) => b.net === this.owner); if (w && Math.hypot(w.x - me.x, w.y - me.y) > FAR) { this.c.s.send(this.owner, { k: 'fl', n: this.on }); this.awayT = now; this.leave('YOU LEFT THE FIGHT'); } }
  }
  quit() { this.c.s.send(this.owner, { k: 'fl', n: this.on }); this.awayT = secs(); this.leave('YOU LEFT THE FIGHT'); }
  private leave(why = '') {
    const br = this.mirror as any, g = this.g; if (!br) return; const me = br.bodies.find((b: any) => b.id === this.meId), p = g.bodies[g.me] as any; this.mirror = null; for (const b of br.bodies) if (b.src && b.src.hp <= 0) b.src.hp = Math.ceil(b.max * 0.2); if (g.brawl === br) { g.brawl = null; g.scene = 'world'; } (g.world as any).fighters = null;
    if (me) { p.px = me.x - 8; p.py = me.y - 13; p.x = p.fx = Math.round(p.px / T); p.y = p.fy = Math.round(p.py / T); p.z = p.zFrom = me.h || 0; p.faceA = undefined; const f = g.save.party[0]; if (f.hp <= 0 || me.state === 'down') f.hp = Math.max(1, Math.ceil(me.max * 0.25)); } (g as any).calmT = g.clock + 5; if (why) g.ui.toast(why);
  }

  // ---------------------------------------------------------------- messages
  hear(from: string, d: any): boolean {
    const b = this.br, br = this.mirror as any, mine = !!b && d.n === this.n, his = !!br && from === this.owner && d.n === this.on;
    switch (d.k) {
      case 'fb': if (d.end) this.ann.delete(from); else this.ann.set(from, { n: d.n, m: d.m, x: d.x, y: d.y, open: !!d.open, at: secs() }); return true;
      case 'fj': { if (!mine || b!.endT >= 0 || this.in.has(from) || !d.f || this.in.size > 1) return true; const f = JSON.parse(JSON.stringify(d.f)), q = b!.addAlly(f, d.x, d.y, 'net', DIRS[d.d] || 'down') as any; q.net = from; q.cm = Math.max(1, Math.min(3, d.cm | 0)); q.mods = d.mods; q.name = this.c.nameOf(from); q.rx = d.x; q.ry = d.y; q.look = this.c.others.get(from)?.b.look || q.look; this.in.set(from, q);
        { const ch = d.ch >= 0 ? looseOf(this.g.world)[d.ch] : null; if (ch && !ch.gone) { q.wpn0 = q.weapon; q.weapon = CHAIR; q.chair = ch; ch.held = q; } }   // he brought a chair
        b!.crowd(1 + this.in.size);   // two against one is no fight
        { const fresh = b!.bodies.filter(o => !this.told.has(o.id)).map(o => this.intro(o)); for (const id of this.in.keys()) if (id !== from && fresh.length) this.c.s.send(id, { k: 'fw', n: this.n, l: fresh }, true); }   // whoever was here already has to hear about the new one too
        for (const o of b!.bodies) this.told.add(o.id); this.c.s.send(from, { k: 'fw', n: this.n, you: q.id, open: b!.free_ ? 1 : 0, bx: [b!.bx0, b!.by0, b!.bx1, b!.by1], l: b!.bodies.filter(o => !o.gone).map(o => this.intro(o)) }); this.g.ui.toast(this.c.nameOf(from).toUpperCase() + ' JUMPS IN'); return true; }
      case 'fp': { const q = mine && this.in.get(from) as any; if (q) { q.rx = d.x; q.ry = d.y; if (d.j > 0 && !(q.jumpT > 0)) { q.jumpT = d.j; q.landed = false; q.z0 = q.h || 0; q.inv = Math.max(q.inv, 0.42); } if (['idle', 'walk'].includes(q.state)) { q.state = STATES[d.s] === 'walk' ? 'walk' : 'idle'; q.dir = DIRS[d.d]; } q.ang = d.a || undefined; q.fast = !!d.f; } return true; }
      case 'fa': { const q = mine && this.in.get(from) as any; if (!q || q.state === 'down' || q.state === 'hurt') return true; q.dir = DIRS[d.d]; q.ang = d.g || undefined; q.x = q.rx = d.x; q.y = q.ry = d.y; if (d.a === 'attack') { q.comboT = 1; q.combo = d.c - 1; b!.startAttack(q); q.combo = d.c; } else if (d.a === 'special') { q.state = 'special'; q.t = 0; q.meter = 0; q.hit.clear(); b!.shake = 0.15; } else if (d.a === 'dodge') { q.state = 'dodge'; q.t = 0; q.vx = d.vx; q.vy = d.vy; q.inv = q.effects.has('dodge') ? 0.45 : 0.32; } else if (d.a === 'jkick') b!.jumpKick(q, { x: d.vx, y: d.vy }); else if (d.a === 'grab') b!.grab(q); else if (d.a === 'cast') b!.art(q, d.c === 2 ? 1 : 0); return true; }
      case 'ft': { const q = mine && this.in.get(from) as any; if (q) { q.mods = d.mods; if (q.weapon.kind !== 'chair') HOOKS.beast?.(q, String(d.id || '')); } return true; }   // he has turned into something, or back
      case 'fg': { const q = mine && this.in.get(from) as any; if (!q) return true; if (d.a === 'knee') q.netCmd = 'knee'; else if (d.a === 'throw') q.netCmd = ['throw', d.vx || 0, d.vy || 0]; else if (d.a === 'esc') q.esc = (q.esc || 0) + 1; return true; }
      case 'fi': { const q = mine && this.in.get(from) as any; if (!q) return true; const h = ITEMS[d.id]?.heal ? biteOf(q.f, d.id, q.max) : 0; if (h) { q.f.hp = Math.min(q.max, q.f.hp + h); b!.floaters.push({ x: q.x, y: q.y - 24, text: '+' + h, color: '#7aff7a', t: 0.9 }); } else if (String(d.id).endsWith('glass')) { const bag = b!.bag; b!.bag = { [d.id]: 1 }; b!.glass(q); b!.bag = bag; } return true; }
      case 'fl': { const q = mine && this.in.get(from); if (q) { q.gone = true; this.in.delete(from); this.dismiss(b!, from); b!.crowd(1 + this.in.size); } return true; }
      case 'fc': {   // a friend calls one of his people, or sends him home. Only this PC adds anybody, so nobody can be here twice
        const q = mine && this.in.get(from) as any; if (!q || q.state === 'down' && d.a === 'call') return true; if (d.a === 'home') { const h = b!.bodies.find((o: any) => o.called && !o.gone && o.by === from && o.key === d.key); if (h) b!.sendHome(h); return true; }
        if (!d.f || !d.key || !b!.canCall(from, q.cm)) return true; b!.bringIn(q, JSON.parse(JSON.stringify(d.f)), String(d.key), from); return true; }
      case 'fw': if (his) this.meet(d.l); else if (!br && d.you) this.enter(from, d); return true;
      case 'fs': { if (!his) return true; this.heard = secs(); this.c.others.get(from)?.clock.see(d.t); br.queue = { length: d.q } as any; [br.bx0, br.by0, br.bx1, br.by1] = d.bx; br.farT = d.f; if (d.s > br.shake) br.shake = d.s; if (d.e && br.endT < 0) { br.endT = 9; br.outcome = d.e; } br.proj = d.p.map((p: any[]) => ({ x: p[0], y: p[1], vx: p[2], vy: p[3], kind: p[4], life: 1 })); const seen = new Set<number>();
        for (const r of d.b) { const q = br.bodies.find((o: any) => o.id === r[0]); if (!q) continue; seen.add(r[0]); q.f.hp = r[8]; if (r[17] > 0 && q.id !== this.meId) q.max = r[17]; q.meter = r[9]; q.reviveT = r[14]; if (r[10] & 1 && q.flash <= 0) q.flash = 0.1; q.open = r[10] & 8 ? 1 : 0; q.hazeT = r[10] & 32 ? 1 : 0; q.tripT = r[10] & 64 ? 1 : 0; q.alone = !!(r[10] & 128); if (r[10] & 16) { if (q.weapon.kind !== 'chair') { q.wpn0 = q.weapon; q.weapon = CHAIR; } } else if (q.weapon.kind === 'chair' && q.wpn0) q.weapon = q.wpn0;
          if (q.id === this.meId && (['held', 'thrown', 'floor', 'grab'].includes(STATES[r[4]]) || (['held', 'thrown', 'floor'].includes(q.state) && q.t > 0.3) || (q.state === 'grab' && q.t > 0.4))) { const st = STATES[r[4]]; if (q.state !== st) { q.state = st; q.t = r[5]; } q.dur = r[6]; if (st !== 'grab') { q.x = r[1]; q.y = r[2]; q.jumpT = r[11]; } q.held = st === 'grab' && r[6] > 0.5 ? q.held || {} : null; continue; }   // the owner moves me while I'm held, flying or down
          if (q.id === this.meId) { if (STATES[r[4]] === 'down' && q.state !== 'down') this.ouch(q, { w: 'hit', hp: 0, vx: 0, vy: 0, dur: 0, lay: r[13] }); continue; }
          q.gone = !!(r[10] & 2); q.tr.push([d.t, r[1], r[2]]); if (q.tr.length > 8) q.tr.shift(); q.dir = DIRS[r[3]]; const st = STATES[r[4]]; if (q.state !== st || r[5] < q.t - 0.25) { q.state = st; q.t = r[5]; } q.dur = r[6]; q.combo = r[7]; q.fast = !!(r[10] & 4); if (r[11] > (q.jumpT || 0)) q.jumpT = r[11]; q.ang = r[12] || undefined; q.lay = r[13]; q.aimX = r[15]; q.aimY = r[16]; }
        for (const q of br.bodies) if (!seen.has(q.id) && q.id !== this.meId) q.gone = true; return true; }
      case 'ff': if (his) { let hit = false; for (const f of d.F) { br.floaters.push({ x: f[0], y: f[1], text: f[2], color: f[3], t: f[4] }); if (/^\d/.test(f[2])) hit = true; } if (hit && secs() - this.evT > 0.05) { this.evT = secs(); sfx.play('hit'); } } return true;
      case 'fh': { const q = his && br.bodies.find((o: any) => o.id === this.meId); if (q) this.ouch(q, d); return true; }
      case 'fe': if (his) { const lost = d.o === 'lose'; this.leave(lost ? 'EVERYBODY LOST THIS ONE' : d.o === 'win' ? 'YOU WON, TOGETHER' : 'THEY GOT AWAY FROM IT'); } this.ann.delete(from); return true;
    }
    return false;
  }
  /** the owner says I was hit, knocked down or helped up */
  private ouch(q: any, d: any) {
    q.f.hp = d.hp; if (d.w === 'up') { q.state = 'idle'; q.t = 0; q.inv = 1; this.wasDown = false; return; } if (q.state === 'down') return; q.flash = 0.15; q.vx = d.vx; q.vy = d.vy;
    if (d.hp <= 0) { q.state = 'down'; q.t = 0; q.lay = d.lay; if (!this.wasDown) this.g.ui.toast('YOU\'RE DOWN: A FRIEND CAN HELP YOU UP'); this.wasDown = true; } else if (d.w === 'hurt' || d.w === 'floor') { q.state = d.w; q.t = 0; q.dur = d.dur; } else if (d.w === 'held') { q.state = 'held'; q.t = 0; this.g.ui.toast('GRABBED! MASH ANY BUTTON'); } else if (d.w === 'thrown') { q.state = 'thrown'; q.t = 0; q.dur = 0.5; } else if (d.w === 'free') { q.state = 'idle'; q.t = 0; q.inv = 0.5; }
  }
}
export type { Other };
