// Playing together: what goes on the wire while the session (session.ts) keeps the saves the same.
//
//  - Everybody moves their own character and tells the others where he is, 15 times a second.
//  - The host runs the people, the traffic and the lights and sends them 10 times a second. Guests only draw them, a moment
//    in the past (DELAY), so there are always two known positions to move between.
//  - Everybody goes where he likes. The city is one piece (near.ts): the host runs the people and the traffic of the area he's in and of the ones
//    around him that are awake. All others are run by whoever is there (`alone`). What we know of an area is kept with that area (`Street`), and
//    when the host comes near one that somebody else was running, it's handed over as it is: who stands where, which cars are parked, who drives by.
//  - A friend's place is kept in tiles of the whole city, so nothing jumps when he walks from one area into the next.
//  - Each player looks after his own money, bag and clothes; what he changes goes to the host, who puts it in the save.
//  - A conversation, a shop or a scene runs on the PC of whoever started it. The host hands out the turns: one story scene at a time, and
//    nobody talks to somebody who is already talking. What the scene changes in the story goes to the host as it happens, but is only
//    saved for good when the scene is over; if its player drops out in the middle, the host takes it back.
//  - Cars are driven on the PC of the driver, fights run on the PC of whoever started them (fight.ts), and punches are judged by the host,
//    who also sends the police after whoever is closest.
//  - There's one clock, the host's (`time_`). Nobody else's runs by itself: they work out what his says right now. Whoever sleeps or takes the bus asks
//    the host to move it on, and then it's later for everybody.
//  - The people a guest's scene moves (`drive`) are moved by that guest until it's over; the host passes it on.
import { T, Dir, input } from '../core';
import type { Game } from '../game';
import { makeEnt, Ent } from '../world';
import type { Vehicle } from '../vehicles';
import type { TCar } from '../traffic';
import { LOOKS, ITEMS, GEAR, WEAPONS, gearStats, xpNeed } from '../data';
import { sfx } from '../sfx';
import { score } from '../songs';
import { voice } from '../voice';
import { MISSIONS } from '../missions';
import { ChairSync } from './chairs';
import { HOOKS, SCRIPTS } from '../story';
import { Hi, UI_C, panel, wrapW } from '../ui';
import { Session } from './session';
import { Fights } from './fight';
import { newVehicle, idsAbove, nextId } from '../vehicles';
import { whoIs } from '../schedule';
import { hitPerson, after, whenFree } from '../punch';
import { busted, dragged, hitCar, runOver, PEDS } from '../law';
import { crash } from '../react';
import { glowCode, readGlow } from '../enchant';
import { apply, copy, Op, Campaign, saveView } from './campaign';
import { glog } from '../log';
import { dropsOf, giveDrop, valid, Drop } from '../drops';
import { near, asIf, between, city, cross, apart, Near } from '../near';
import { SONGS } from '../songs';
import { togetherTick, mySign, amAway, rejoin } from '../together';
import { daze, friendArt } from '../streetarts';
/** "the whole of Losing Control", the way score.tell() says it */
const LOSING_WHOLE = Object.keys(SONGS).indexOf('losing') * 2 + 1;

const DIRS: Dir[] = ['up', 'down', 'left', 'right'], DELAY = 0.14, LEAVE = 4;
/** minutes a second while everybody sits on a bench */
const FLIES = 10;
const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100, wrapA = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const secs = () => performance.now() / 1000;

/** where something was, and when: gives the position in between */
class Track {
  a: number[][] = [];
  push(t: number, x: number, y: number, ang = 0) { const l = this.a[this.a.length - 1]; if (l && t <= l[0]) return; if (l && Math.hypot(x - l[1], y - l[2]) > 48) this.a = []; this.a.push([t, x, y, ang]); if (this.a.length > 6) this.a.shift(); }
  at(t: number) {
    const a = this.a, n = a.length; if (!n) return null; if (t <= a[0][0]) return [...a[0]]; const l = a[n - 1];
    if (t >= l[0]) { if (n < 2) return [...l]; const p = a[n - 2], d = Math.min(0.12, t - l[0]) / Math.max(0.03, l[0] - p[0]); return [t, l[1] + (l[1] - p[1]) * d, l[2] + (l[2] - p[2]) * d, l[3]]; }   // a little further than the last news, never far
    let i = n - 2; while (a[i][0] > t) i--; const p = a[i], q = a[i + 1], k = (t - p[0]) / (q[0] - p[0]); return [t, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k, p[3] + wrapA(q[3] - p[3]) * k];
  }
}
/** the other PC's clock, seen from here (the fastest message says the most about it) */
class Clock {
  off = Infinity; at = 0; private late = 0; delay = DELAY;
  /** something from his moment t came in. The quickest one of the last seconds says how far apart our clocks are; how much later the others are says how long to wait before drawing */
  see(t: number) { const now = secs(), o = now - t; if (o < this.off || now - this.at > 8) { this.off = o; this.at = now; } const l = o - this.off; this.late = l > this.late ? this.late + (l - this.late) * 0.4 : this.late * 0.994; const want = Math.max(DELAY, Math.min(0.45, this.late + 0.06)); this.delay += (want - this.delay) * 0.06; }
  get then() { return secs() - this.off - this.delay; }
}
export interface Other { /** what he's doing with everybody (together.ts): which, how far in it, 0 to 1 */ ac?: [string, string, number] | null; /** nobody has touched a button at his PC for a while */ aw?: boolean; /** what he's after right now, if his mission has a moving target */ goal?: [number, number] | null; /** the song he hears: which, where in it, when he said so */ mu?: [number, number] | null; muAt?: number; id: string; name: string; b: Ent & Record<string, any>; map: string; tr: Track; clock: Clock; last: number; busy: string; here: boolean; /** he sits on a bench, all the way down */ sits?: boolean; hid?: boolean; job?: boolean; /** the bench he's on, in his area's own numbers */ seat?: number[] | null }

/** what this PC knows of one area of the city, kept with the world it belongs to. pic: its people and cars are pictures of the host's */
class Street {
  pic = false; tr = new Map<string, Track>(); vids = new Map<number, Vehicle>(); cids = new Map<number, TCar>(); defs = new Map<string, any>(); rows = new Map<string, string>(); told = new Map<string, string>(); known = new WeakSet<object>(); nudge = new Map<Vehicle, number>(); dead = new Map<number, number>(); deadC = new Map<number, number>();
  knSent: Set<number>; light: { t: number; v: number } | null = null; fullT = 0; asked = 0; /** I asked the host to take it over: when, and the people he has told me about since */ wait = 0; who: any[] = []; /** the host: somebody has handed it to me already */ given = false;
  constructor(w: any) { this.knSent = new Set(w?.knocked?.keys() || []); }
}
const street = (w: any): Street => w ? w.net || (w.net = new Street(w)) : new Street(null);
/** messages about the people and cars of one area: they're heard in that area */
const LOCAL = new Set(['n', 'drv', 'dv', 'jack', 'carhit', 'bowl', 'crash', 'honk', 'vanish', 'kn', 'hit', 'daze', 'refresh', 'fought', 'wanted', 'lock?', 'free', 'who?', 'want', 'vmove']), ANYWAY = new Set(['lock?', 'free', 'wanted']);

export class Coop {
  others = new Map<string, Other>(); entered = false; left = false;
  private at = 0; private snapT = 0; private meT = 0; private saveT = 0;
  private who = new Map<any, string>();
  private get S() { return street(this.g.world); }
  private get tr() { return this.S.tr; } private get vids() { return this.S.vids; } private get cids() { return this.S.cids; } private get defs() { return this.S.defs; } private get rows() { return this.S.rows; } private get told() { return this.S.told; } private get known() { return this.S.known; } private get nudge() { return this.S.nudge; } private get dead() { return this.S.dead; } private get deadC() { return this.S.deadC; } private get knSent() { return this.S.knSent; }
  private get light() { return this.S.light; } private set light(v) { this.S.light = v; } private get fullT() { return this.S.fullT; } private set fullT(v) { this.S.fullT = v; } private get asked() { return this.S.asked; } private set asked(v) { this.S.asked = v; }
  private world = new Clock();
  private own = new Map<string, string>();
  /** changes of mine the host hasn't answered yet (key -> number of the message), and everything this scene has changed so far */
  private pend = new Map<string, number>(); private msgN = 0; private journal = new Map<string, Op>();
  /** at the host: whose turn it is to play a scene, and what to put back if he disappears */
  lock: { who: string; t: number; undo: Map<string, Op> } | null = null; private holds = new Map<string, string[]>();
  /** at this PC: the scene I'm playing */
  talking = false; private askT = 0; private answer: ((ok: boolean) => void) | null = null; deniedAt = -9; private mineEnts = new Set<Ent>(); private entT = 0; private late: (() => void) | null = null;
  private weakT = 0; private wSeen = 0; private objSeen: any = null; private chapter: Game['ui']['chapter'];
  /** somebody is about to leave the area */
  leaving: { who: string; map: string; x: number; y: number; dir: Dir; end: number } | null = null; private go: { map: string; x: number; y: number; dir: Dir; who?: string } | null = null; private film: number | null = null; private waits: ((ok: boolean) => void)[] = []; private quiet = false;
  onEnd: (why: string) => void = () => {}; private logK = ''; private toldHost = '';
  /** a guest in an area the host is far from: this PC runs that street itself, people, traffic and police */
  get alone() { return this.guest && !this.S.pic; } private switchT = 0;
  /** this street is pictures of the host's. (It's asked about the area we're looking at: `asIf` in near.ts) */
  get pics() { return this.guest && this.S.pic; }
  /** the areas the host runs, as he last said (null = we don't know yet) */
  private runs: Set<string> | null = null;
  /** the area we're in and the ones around it that are awake, each looked at from its own corner */
  private each(f: (id: string) => void) { const g = this.g, m = this.mapId(); if (m) f(m); for (const n of [...near(g)]) asIf(g, n, () => f(n.id)); }
  private at_<R>(m: string, f: () => R): R | undefined { const g = this.g; if (!m || m === this.mapId()) return f(); const n = near(g).find(q => q.id === m); return n ? asIf(g, n, f) : undefined; }
  /** where an area's corner is in the city */
  private org(m: string) { const p = city(this.g.maps).l.get(m); return p ? { x: p.x * T, y: p.y * T } : { x: 0, y: 0 }; }
  /** looking at another area: my friends stand where they stand, counted from its corner */
  shift(x: number, y: number) { for (const o of this.others.values()) { const b = o.b as any; b.px += x; b.py += y; b.x = b.fx = Math.round(b.px / T); b.y = b.fy = Math.round(b.py / T); } }
  fights: Fights; chairs: ChairSync; private carT = 0; private tmp = 0; private knT = 0; private births: { from: string; d: any; t: number }[] = []; private preyId = ''; private preyT = 0;

  constructor(public g: Game, public s: Session) {
    this.fights = new Fights(this, g); this.chairs = new ChairSync(this, g); { const th = s.toHost.bind(s); s.toHost = (d: any, sure = true) => { if (d && LOCAL.has(d.k) && d.A === undefined) d.A = this.mapId(); th(d, sure); }; }   // (which area it's about)
    s.clock = secs; s.mayMove = () => this.calm; s.onApp = (from, d) => { try { this.hear(from, d); } catch (e: any) { console.warn('co-op message', e); glog(`!! online message '${d?.k}' from ${this.nameOf(from)} failed: ${String(e?.stack || e).split('\n').slice(0, 4).join(' | ')}`); } };
    this.chapter = g.ui.chapter.bind(g.ui); g.ui.chapter = (a: string, b: string) => { this.chapter(a, b); if (this.talking) this.s.toAll({ k: 'chapter', a, b }); };
    s.onBefore = () => this.before_(); s.onOps = () => { if (!this.talking) for (const k of [...this.journal.keys()]) if (!this.pend.has(k)) this.journal.delete(k); };
    s.onLoad = () => this.load(); s.keepOwn = op => this.mine(op); s.onChange = () => { for (const o of this.others.values()) o.name = this.nameOf(o.id); };
    for (const f of s.camp.founders) if (f.id !== s.me) this.others.set(f.id, { id: f.id, name: f.name, b: Object.assign(makeEnt('mate_' + f.id, 0, 0, 'down', LOOKS.player), { hidden: true }) as any, map: '', tr: new Track(), clock: new Clock(), last: -99, busy: '', here: false });
  }
  get now() { return this.at; }
  /** nobody is in the middle of anything: the hosting could go to somebody with a better line now */
  private get calm() { const g = this.g; return this.entered && !this.lock && !this.holds.size && !this.talking && !this.free_ && g.scene === 'world' && !g.busy && !g.cine && !g.brawl && g.fade === 0 && !g.watch && !g.chase && g.wanted < 1 && !this.leaving && !this.go && !this.births.length && [...this.others.values()].every(o => this.gone(o.id) || (!o.job && !['talk', 'fight', 'ride'].includes(o.busy))); }
  gone(id: string) { return !this.s.online().includes(id); }
  get host() { return this.s.isHost; } get guest() { return !this.s.isHost; }
  /** the world stands still: not enough of us, or we haven't started yet */
  get stopped() { return !this.entered || !this.s.playable; }
  nameOf(id: string) { return this.s.camp.founders.find(f => f.id === id)?.name || '?'; }
  get myName() { return this.nameOf(this.s.me); }
  /** the other players' bodies on this map, to draw and to walk around */
  bodies(): Ent[] { return [...this.others.values()].filter(o => o.here).map(o => o.b); }

  // ---------------------------------------------------------------- the campaign arrives
  private ran = false; private boss = ''; private liveAt = 0; private apart = 0; private ahead = ''; private aheadT = 0; private undone = new Set<string>(); private asked2 = false;
  /** what my scene has overwritten, so it can be taken back (a guest), and the campaign as it was before my scene (the host) */
  private back = new Map<string, Op>(); private base: Campaign | null = null; private free_ = false; private kept: { party: any[]; bag: any; gearBag: any } | null = null; toHome = false;
  /** the host's copy is about to replace mine: hold on to what he doesn't know yet, and to the things a fight or a script has in its hands */
  private before_() {
    if (!this.entered) return; const me = this.s.camp.players[this.s.me]; this.kept = { party: me.party, bag: me.bag, gearBag: me.gearBag }; this.filmT = this.s.camp.shared.time; if (this.ran) return;
    const n = ++this.msgN; for (const op of this.ownOps()) { const k = op[0].join('/'); this.pend.set(k, n); this.journal.set(k, op); }
  }
  private hold() {
    const K = this.kept, me = this.s.camp.players[this.s.me]; this.kept = null; if (!K || !me) return; const into = (o: any, n: any) => { if (!o || !n || o === n) return n; for (const k in o) if (!(k in n)) delete o[k]; return Object.assign(o, n); };
    me.party = me.party.map(f => into(K.party.find(q => q.name === f.name), f)); me.bag = into(K.bag, me.bag); if (me.gearBag) me.gearBag = into(K.gearBag, me.gearBag);
  }
  private load() {
    const g = this.g, c = this.s.camp, ran = this.ran, boss = this.boss, moved = this.entered && this.boss !== (this.s.hostId || ''); this.ran = this.host; this.boss = this.s.hostId || ''; const here = this.entered ? this.mapId() || g.save.map : ''; g.useCampaign(c, this.s.me); if (here) c.shared.map = here;   // (the save says where the host is)

    if (this.entered && this.guest && this.talking && (ran || secs() - this.liveAt > 14)) { this.over(); return; }   // the others went on without me
    this.asked2 = false; this.own.clear(); this.ownOps(); this.wSeen = c.shared.wanted || 0; if (this.entered) c.shared.time = this.film_ ? this.filmT : this.T; else this.T = c.shared.time; if (!this.entered) this.objSeen = c.shared.flags.obj;
    if (!this.entered) {
      this.entered = true; const p = c.players[this.s.me]; this.told.clear(); this.rows.clear(); this.lock = null; this.base = null; this.holds.clear(); this.pend.clear(); this.journal.clear(); this.back.clear(); g.clean(); g.waiters = []; g.scene = 'world'; g.worlds = {}; g.busy = false; g.ui.say = g.ui.choice = null; this.arrive(p.map && g.maps[p.map] ? p.map : c.shared.map, p.x, p.y, p.dir as Dir); g.fade = 1; g.fadeTarget = 0; g.ui.location(g.world.def.name); (g as any).calmT = g.clock + 8;   // nobody picks a fight with you in your first seconds
      if (this.guest) this.s.toHost({ k: 'fresh' });
      if (this.host && !c.shared.flags.begun) { c.shared.flags.begun = true; void g.beginStory(); } return;
    }
    if (this.journal.size && this.guest) apply(c, [...this.journal.values()]); this.hold();   // what I did a moment ago, or in the middle of a scene, isn't in that save yet
    if (moved || ran !== this.host) this.change(ran);
    if (moved) { const o = this.others.get(boss); if (this.host && o?.job) { o.job = false; this.redo = true; this.off.add(boss); } }
    if (this.guest) { const ids = [...this.mineEnts].map(e => e.id); this.asked2 = this.talking; if (this.talking || this.free_) this.s.toHost({ k: 'lock?', again: 1, free: this.talking ? 0 : 1, ids }); if (!this.talking) this.flush(); }
  }
  /** another PC runs the street from now on: mine, or somebody else's */
  private change(ran: boolean) {
    const g = this.g; this.leaving = null; this.runs = null; this.said_ = null; this.each(() => { const S = this.S; S.told.clear(); S.rows.clear(); S.fullT = 0; S.tr.clear(); S.dead.clear(); S.deadC.clear(); S.nudge.clear(); S.wait = 0; S.who = []; S.given = false; }); this.births = []; this.views.clear(); this.ahead = ''; this.apart = 0; this.undone.clear(); this.show = null; this.showK = ''; this.preyId = ''; this.askT = 0; if (this.waits.length && !this.go) this.done(false);
    if (this.host) {
      const c = this.s.camp; this.lock = null; this.holds.clear(); this.base = null; if (this.talking) { this.lock = { who: this.s.me, t: secs(), undo: new Map() }; this.base = copy(c); apply(this.base, [...this.back.values()]); } this.pend.clear(); this.journal.clear(); this.back.clear();
      if (this.answer) { const f = this.answer; this.answer = null; f(false); } if (g.cine && !(g.cine as any).street) { g.worlds = {};   // after the film the street is built for real, not brought back as pictures
      this.late = () => { if (!this.mapId()) g.worlds[g.save.map] = g.world; this.promote(); }; } else this.promote();   // (what a guest ran himself is real already)
    } else { this.lock = null; this.base = null; this.holds.clear(); if (this.answer) { const f = this.answer; this.answer = null; f(false); } this.world = new Clock(); this.each(() => { this.light = null; }); if (ran) this.demote(); else this.newBoss(); }
  }
  /** I ran on pictures of the people and cars until now. From here on they're real, where I last saw them. The world, the people and the cars stay the same
   *  objects: a fight, a scene or the wheel of a car goes on as if nothing had happened */
  private promote() {
    const g = this.g; if (!this.mapId()) return; for (const n of near(g)) if (street(n.w).pic) asIf(g, n, () => this.toReal()); if (this.S.pic) this.toReal(); this.forget();
    this.births = []; this.entered = true;
  }
  /** worlds full of pictures that nobody is looking at: they're built again when somebody comes */
  private forget() { const g = this.g, on = [g.world, ...near(g).map(n => n.w)]; for (const k in g.worlds) if (street(g.worlds[k]).pic && !on.includes(g.worlds[k])) delete g.worlds[k]; }
  /** pictures become people: this street is mine to run from here on */
  private toReal() {
    const g = this.g, w = g.world as any, map = this.mapId(), main = !(g as any).elsewhere, host = this.host; if (!map) return; this.S.pic = false; this.S.wait = 0; if (main) g.save.map = map; const mine = new Set<any>(main ? [...this.mineEnts, ...((g.brawl?.bodies || []) as any[]).map(b => b.ent).filter(Boolean)] : []), was = new Map<any, any>();
    for (const e of w.ents as any[]) {
      was.set(e.id, { x: e.x, y: e.y, px: e.px, py: e.py, dir: e.dir, hid: !!e.hidden, sit: e.sitK > 0 }); e.holdT = 0; const me = mine.has(e); if (!me) e.moving = false; if (e.local || !e.def) continue; const d = e.def as any;
      if (d.roam || d.ped !== undefined) { d.script = 'walker'; d.wander = 0; d.roam = true; }
      if (me) { e.busy = true; e.lent = true; } else e.busy = false;
      if (e.id.startsWith('cop')) g.copSeq = Math.max(g.copSeq, +e.id.slice(3) || 0);
    }
    const keep = (w.ents as any[]).filter(e => mine.has(e)), drop = (e: any) => e.hidden && ((e.def as any)?.roam || e.id.startsWith('cop')); w.ents = (w.ents as any[]).filter(e => !mine.has(e) && !drop(e) && !(e.pic && whoIs(g, e.id)));
    this.placed(was, keep);
    if (main) { if (host && (this.talking || this.free_ || keep.length)) this.holds.set(this.s.me, keep.map(e => e.id)); this.mineEnts.clear(); }
    // cars somebody sits in, parked cars, and the traffic
    const D = main ? g.drive as any : null; idsAbove(Math.max(0, ...(w.vehicles as any[]).map(v => v.id)));
    w.vehicles = (w.vehicles as any[]).filter(v => v === D || v.mine || (!v.far && (host || !v.who))); if (D && !w.vehicles.includes(D)) w.vehicles.push(D);
    for (const v of w.vehicles) { if (v.id < 0) v.id = nextId(); const who = v.who; v.who = null; v.holdT = 0; if (v === D || v.mine) { v.mine = false; v.by = null; continue; } v.by = host && who && who !== this.s.me && this.s.online().includes(who) ? who : null; if (!v.by && !v.pursuit) { v.speed = 0; if (who) v.rider = null; } }
    this.vids.clear(); w.traffic.takeOver([...this.cids.values()]); this.cids.clear(); w.policeActive = true; const b = main ? g.brawl : null; if (b && !b.free_ && b !== this.fights.mirror) w.traffic.clearFor({ x: b.bx0, y: b.by0, w: b.bx1 - b.bx0, h: b.by1 - b.by0 });
    this.S.knSent = new Set(w.knocked.keys()); if (!host) glog(`online: I run ${map} from here on`);
  }
  /** everybody on this street where he was last seen, and from there on with what he'd be doing at this hour */
  private placed(was: Map<any, any>, keep: any[] = []) {
    const g = this.g, w = g.world as any, gone = (e: any) => { const t = e.y * w.w + e.x; return e.x < 0 || e.y < 0 || e.x >= w.w || e.y >= w.h || w.solid[t]; };
    HOOKS.placeAll?.(g); w.ents = [...(w.ents as any[]).filter(e => !keep.some(k => k.id === e.id)), ...keep];
    for (const e of w.ents as any[]) {
      if (keep.includes(e) || e.local || !e.def) continue; const o = was.get(e.id), here = !!o && !o.hid; if (!whoIs(g, e.id)) { if (!e.sitK) { e.px = e.x * T; e.py = e.y * T; } e.fx = e.x; e.fy = e.y; if (e.def.roam) { e.home = { x: e.x, y: e.y }; e.sitK = 0; if (gone(e)) { const q = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1]].map(([a, b]) => [e.x + a, e.y + b]).find(([x, y]) => !w.blocked(x, y, e)); if (q) { e.x = e.fx = q[0]; e.y = e.fy = q[1]; e.px = e.x * T; e.py = e.y * T; } } } continue; }
      if (here && (e.hidden || Math.hypot(e.x - o.x, e.y - o.y) > 1.5 || (o.sit && !e.seat)) && this.cond(e)) { e.seat = null; e.sitK = 0; e.walk = null; e.away = false; e.hidden = false; e.key = '?'; Object.assign(e, { x: o.x, y: o.y, dir: o.dir }); if (gone(e) || w.warpTiles.has(e.x + ',' + e.y)) { const q = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1]].map(([a, b]) => [o.x + a, o.y + b]).find(([x, y]) => !w.blocked(x, y, e) && !w.warpTiles.has(x + ',' + y)); if (q) { e.x = q[0]; e.y = q[1]; } } e.fx = e.x; e.fy = e.y; e.px = e.x * T; e.py = e.y * T; }   // on his way somewhere: he walks on from there
      else if (!here && !e.hidden) { e.hidden = true; e.away = true; e.seat = null; e.sitK = 0; e.key = 'home'; }   // he'll come in through a door
    }
  }
  /** I ran the street, and while I was away somebody else took over */
  private demote() { this.quitJob(); this.redo = false; this.off.clear(); this.mineEnts.clear(); this.each(() => { this.S.pic = false; for (const v of this.g.world.vehicles as any[]) if (v.by) { v.by = null; v.rider = null; v.speed = 0; } }); this.switchT = 0; }   // (as soon as the new one says he runs it too, it's handed to him: `split`)
  /** still a guest, but somebody else's */
  private newBoss() { this.each(() => { if (!this.S.pic) return; for (const e of this.g.world.ents as any[]) e.holdT = 0; for (const [id, v] of [...this.vids] as [number, any][]) { v.holdT = 0; if (id < 0) { this.vids.delete(id); this.known.delete(v); } else if (v.mine) this.s.toHost({ k: 'drv', id, on: 1 }); } }); }
  /** the scene I was in is over for the others: start again from the save */
  private over() { this.talking = this.free_ = false; this.gifts = []; this.journal.clear(); this.pend.clear(); this.back.clear(); this.mineEnts.clear(); this.holds.clear(); this.lock = null; this.base = null; this.late = null; this.kept = null; this.done(false); this.answer = null; this.g.fadeRes = null; this.entered = false; this.ran = false; this.again = secs(); this.s.again(); }
  private again = 0;
  /** the street changes hands. A new host builds it again from the map (a guest only had pictures of the people and cars) and puts
   *  everybody back where he last saw them; an old host lets go of his */
  private swap(map: string, old: Game['world']) {
    const g = this.g, p = g.player, k = { px: p.px, py: p.py, z: p.z || 0 }; this.quiet = true; g.loadMap(map, p.x, p.y, p.dir); this.quiet = false; Object.assign(g.player, { px: k.px, py: k.py, z: k.z, zFrom: k.z }); { const p = street(old).pic; (g.world as any).net = null; this.S.pic = p; } const w = g.world;
    for (const [t, a] of old.knocked) if (!w.knocked.has(t)) { w.knocked.set(t, a); w.solid[t] = 0; w.low[t] = 0; w.perch[t] = 0; }
    if (this.pics) { this.empty(); return; }
    for (const e of w.ents) { const o = old.ents.find(q => q.id === e.id); if (!o || o.hidden || e.hidden || w.solid[o.y * w.w + o.x]) continue; e.x = e.fx = o.x; e.y = e.fy = o.y; e.px = o.x * T; e.py = o.y * T; e.dir = o.dir; e.moving = false; }
    for (const v of w.vehicles) { const o = old.vehicles.find(q => q.id === v.id); if (o && !v.ai) { v.x = o.x; v.y = o.y; v.ang = o.ang; } }
  }
  /** the area I'm in, also while we're looking at another one */
  private get home_() { return (this.g as any).elsewhere || this.mapId(); }
  mapId() { for (const k in this.g.worlds) if (this.g.worlds[k] === this.g.world) return k; return ''; }
  /** put me on a map, a step aside if somebody stands there already */
  private arrive(map: string, x: number, y: number, dir: Dir, lead = '') {
    const g = this.g, L = this.s.camp.founders.map(f => f.id), i = lead === this.s.me ? 0 : lead ? 1 + L.filter(q => q !== lead).indexOf(this.s.me) : L.indexOf(this.s.me);
    this.quiet = true; g.loadMap(map, x, y, dir); this.quiet = false;
    if (i > 0) { const w = g.world, p = g.player; let n = i; out: for (let r = 1; r < 4; r++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = p.x + a * r, Y = p.y + b * r; if (!w.blocked(X, Y, p) && !w.warpTiles.has(X + ',' + Y) && !--n) { p.x = p.fx = X; p.y = p.fy = Y; p.px = X * T; p.py = Y * T; p.z = p.zFrom = 0; break out; } } }
    this.settle();
  }
  private settle() {
    const g = this.g; (g.world as any).net = null; this.mineEnts.clear(); for (const o of this.others.values()) o.here = false; const m = this.mapId(); this.switchT = this.at; this.S.given = true;
    if (this.guest) { this.S.pic = !this.runs || this.runs.has(m); if (this.S.pic) { this.empty(); this.s.toHost({ k: 'who?' }); } else glog(`online: I run ${m} myself (the host is in ${this.others.get(this.s.hostId || '')?.map || '?'})`); }
  }
  // ---- you walk or drive over a border: nothing is loaded, but the car you're in and whoever runs the street are another area's now
  /** just before (the car has the other area's numbers already) */
  crossing(from: string, to: string, _dx: number, _dy: number) {
    const g = this.g, D = g.drive as any, a = this.S, b = street(g.worlds[to]); if (this.host) { if (D) this.went('v', from, to, D.id); return; } if (!D) return;
    if (a.pic) { a.vids.delete(D.id); a.tr.delete('v' + D.id); a.dead.set(D.id, this.at + 4); if (D.id > 0) this.s.toHost({ k: 'vmove', id: D.id, to, x: r1(D.x), y: r1(D.y), a: r2(D.ang), keep: b.pic ? 1 : 0 }); }
    if (b.pic) { D.mine = true; D.holdT = 0; if (a.pic && D.id > 0) { b.dead.delete(D.id); b.vids.set(D.id, D); b.known.add(D); } } else { D.mine = false; D.by = null; if (D.id < 0) D.id = nextId(); }
  }
  /** right after */
  crossed(from: string, to: string) { void from; this.mineEnts.clear(); this.S.given = true; this.flush(); this.saveT = 0; if (this.guest) glog(`online: over to ${to}${this.S.pic ? '' : ' (I run it)'}`); }
  /** an area nobody is near any more. Pictures don't keep */
  asleep(n: Near) { const S = street(n.w); S.given = false; S.wait = 0; S.who = []; if (S.pic) asIf(this.g, n, () => this.toReal()); }
  /** the host: somebody (or a car) is in another area now. The others hear it at once, so he's never in two places or in none */
  went(t: 'v' | 'c' | 'e', a: string, b: string, id: any, nid: any = id, but = '') {
    if (!this.host || !this.entered) return; const w = this.g.worlds, A = street(w[a]), B = street(w[b]), k = t === 'e' ? String(id) : t + id, q = t === 'e' ? String(nid) : t + nid, o = between(this.g.maps, a, b);
    A.rows.delete(k); if (t === 'e' && A.told.has(k)) { B.told.set(q, A.told.get(k)!); A.told.delete(k); } const tr = A.tr.get(k); A.tr.delete(k); if (tr && o) { for (const p of tr.a) { p[1] -= o.dx * T; p[2] -= o.dy * T; } B.tr.set(q, tr); }
    for (const id2 of this.s.online()) if (id2 !== this.s.me && id2 !== but) this.s.send(id2, { k: 'mv', t, a, b, id, nid });
  }
  private moved_(d: any) {
    const g = this.g, L = [{ id: this.mapId(), w: g.world as any, x: 0, y: 0 }, ...near(g).map(n => ({ id: n.id, w: n.w as any, x: n.dx, y: n.dy }))], a = L.find(q => q.id === d.a), b = L.find(q => q.id === d.b), A = a && street(a.w), B = b && street(b.w); if (!a || !A?.pic) return;
    const k = d.t === 'e' ? String(d.id) : d.t + d.id, q = d.t === 'e' ? String(d.nid) : d.t + d.nid, tr = A.tr.get(k); let o: any;
    if (d.t === 'v') { o = A.vids.get(d.id); if (!o || o === g.drive) return; A.vids.delete(d.id); A.dead.set(d.id, this.at + 1); a.w.vehicles = a.w.vehicles.filter((v: any) => v !== o); } else if (d.t === 'c') { o = A.cids.get(d.id); if (!o) return; A.cids.delete(d.id); A.deadC.set(d.id, this.at + 1); a.w.cars = [...A.cids.values()]; } else { o = a.w.ents.find((e: any) => e.id === d.id); if (!o || this.mineEnts.has(o)) return; a.w.ents = a.w.ents.filter((e: any) => e !== o); }
    A.tr.delete(k); if (!b || !B?.pic) return; const X = (a.x - b.x) * T, Y = (a.y - b.y) * T; if (tr) { for (const p of tr.a) { p[1] += X; p[2] += Y; } B.tr.set(q, tr); }
    if (d.t === 'v') { o.x += X; o.y += Y; o.id = d.nid; B.dead.delete(d.nid); B.vids.set(d.nid, o); B.known.add(o); if (!b.w.vehicles.includes(o)) b.w.vehicles.push(o); } else if (d.t === 'c') { o.x += X; o.y += Y; o.id = d.nid; B.deadC.delete(d.nid); B.cids.set(d.nid, o); b.w.cars = [...B.cids.values()]; } else { o.px += X; o.py += Y; o.x = o.fx = Math.round(o.px / T); o.y = o.fy = Math.round(o.py / T); if (!b.w.ents.some((e: any) => e.id === o.id)) b.w.ents.push(o); }
  }
  before(map: string) { this.loadingMap = true; const g = this.g; if (this.guest) for (const k in g.worlds) if (k === map || street(g.worlds[k]).pic) delete g.worlds[k]; }   // (a map a guest has been to before may only hold pictures: they'd confuse the real thing)
  /** a guest's own people and cars make room for the host's */
  private empty() { const w = this.g.world; this.vids.clear(); this.cids.clear(); this.tr.clear(); this.defs.clear(); for (const e of w.ents) this.defs.set(e.id, e.def); w.ents = w.ents.filter(e => e.def && !(e.def as any).roam && (e.def as any).ped === undefined && !e.id.startsWith('cop')); for (const e of w.ents as any[]) { e.hidden = true; e.busy = false; e.c0 = this.cond(e); e.holdT = 0; }   // the people with a name stay, unseen, until the host says where they are
    this.S.known = new WeakSet(); w.vehicles = []; w.cars = []; w.policeActive = true; if (!w.traffic.started) w.traffic.build(); }

  // ---------------------------------------------------------------- once a frame, before the game. false = the world stands still
  frame(dt: number): boolean {
    if (this.left) return false; const g = this.g, now = secs(); this.at = now; this.s.tick(now);
    { const on = this.s.online().map(id => this.nameOf(id)).sort().join(', '), k = `${on} | host ${this.s.hostId ? this.nameOf(this.s.hostId) : '-'} | ${this.stopped ? 'waiting' : 'playing'}`; if (k !== this.logK) { this.logK = k; if (this.s.hostId && this.s.hostId !== this.toldHost) { const L = this.s.online(); glog(`online: connections (0 is perfect): ${this.s.lines.text(L, id => this.nameOf(id), now)}`); if (this.toldHost && this.entered) g.ui.toast(this.host ? 'YOUR PC RUNS THE GAME NOW' : `${this.nameOf(this.s.hostId).toUpperCase()}'S PC RUNS THE GAME NOW`); this.toldHost = this.s.hostId; } glog(`online: here ${on}; host ${this.s.hostId ? this.nameOf(this.s.hostId) : 'none'}${this.host ? ' (me)' : ''}; ${this.stopped ? 'the world waits' : 'playing'}`); } }
    for (const o of this.others.values()) this.move(o, dt);
    if (!this.entered && this.again && now - this.again > 2) { this.again = now; this.s.again(); }
    if (this.stopped) { this.timeAt = now; g.ui.mirror = null; g.ui.toasts = []; this.fights.pause(dt); return false; }
    this.liveAt = now; this.time_(now); if (this.host) this.jobs(); if (this.guest && !g.cine) { this.split(); if (this.pics) this.myCars(); } this.fights.frame(dt); if (!g.cine) this.chairs.frame(dt);
    if (this.film !== null && !g.busy) { const n = this.film; this.film = null; void g.runScript(async () => { this.shown = true; try { await g.filmFor(n); } finally { this.shown = false; } }); }
    if (this.late && !g.busy && g.scene === 'world' && !g.cine) { const f = this.late; this.late = null; f(); }
    if (this.answer && now - this.askT > 4) { const f = this.answer; this.answer = null; f(false); }
    if (this.lock && this.lock.who !== this.s.me && !this.s.online().includes(this.lock.who)) this.undo();
    this.watch(); this.idle(dt); this.entering(); this.lookOn(); togetherTick(g, dt);
    if (this.go && !g.cine && g.scene === 'world' && !(g.busy && this.film !== null)) this.follow();
    if (now - this.meT > 1 / 15) { this.meT = now; this.sayMe(); }
    if (this.host) { if (!g.cine) this.theirCars(dt); if (now - this.snapT > 0.1 && !g.cine) { this.snapT = now; const O = [...this.others.values()].filter(o => o.map && this.at - o.last < 5).map(o => { const l = o.tr.a[o.tr.a.length - 1]; return { m: o.map, x: l ? l[1] / T : 0, y: l ? l[2] / T : 0 }; }), C = city(g.maps).l; this.each(m => { const p = C.get(m); if (!(g as any).elsewhere || O.some(o => o.m === m || (p && C.has(o.m) && Math.max(p.x - o.x, o.x - p.x - p.w, p.y - o.y, o.y - p.y - p.h) < 34))) this.snap(); }); } if (now - this.saveT > 1 && !g.cine && (!this.lock || now - this.lock.t > 120)) { this.saveT = now; this.keep(); } }   // a scene is saved whole, or not at all
    else { this.each(() => { if (this.pics) this.draw(dt); }); if (now - this.saveT > 0.5) { this.saveT = now; this.flush(); } if (this.pics && this.mineEnts.size && now - this.entT > 1 / 15) { this.entT = now; this.s.toHost({ k: 'n', l: [...this.mineEnts].map(e => this.entRow(e)) }, false); } }
    return true;
  }
  /** whoever was tailing, chasing or racing somebody is gone: the part of the story that needs it starts again, here */
  private redo = false; private off = new Set<string>();
  private jobs() {
    for (const o of this.others.values()) if (o.job && this.gone(o.id)) { o.job = false; this.redo = true; this.off.add(o.id); }
    const g = this.g; if (!this.redo || g.busy || g.scene !== 'world' || g.cine || g.fade > 0 || g.pause || this.lock || this.leaving || this.go) return; this.redo = false; if (!g.watch && SCRIPTS.onEnter) void g.runScript(async () => { await SCRIPTS.onEnter(g, null as any); }, 'story');
  }
  private quitJob() { const g = this.g; if (g.chase) g.chase.ent.busy = false; g.chase = null; g.watch = null; g.guideOverride = null; g.world.vehicles = g.world.vehicles.filter(v => !v.ai); }
  /** a guest whose host left his map takes the street over; when the host comes to his map, he goes back to the host's pictures */
  private split() {
    const g = this.g, R = this.runs, m = this.mapId(); if (!R || !m || this.loadingMap || this.at - this.switchT < 0.3) return;
    for (const n of [...near(g)]) { const S = street(n.w), on = R.has(n.id); if (S.pic === on) continue; asIf(g, n, () => { if (on) this.offer(n.id); else this.toReal(); }); }
    const on = R.has(m); if (on === this.S.pic || this.tied()) return; if (on) this.offer(m); else { this.switchT = this.at; this.toReal(); }
  }
  /** in the middle of something: the people around me stay who they are until it's over */
  private tied() { const g = this.g; return g.busy || g.scene !== 'world' || !!g.cine || !!g.brawl || this.talking || g.fade > 0 || !!this.fights.mirror || !!g.watch || !!g.chase; }
  /** the host is near: he runs this street from now on. He gets it the way it is */
  private offer(m: string) {
    const g = this.g, w = g.world, S = this.S; if (S.wait && this.at - S.wait < 2) return; S.wait = this.at; S.who = []; const E: any[] = [], V: any[] = [], D = g.drive;
    for (const e of w.ents as any[]) if (e.def && !e.local && !e.id.startsWith('cop')) E.push(e.hidden ? [e.id] : [e.id, r1(e.px), r1(e.py), DIRS.indexOf(e.dir), e.def.ped ?? -1, e.sitK > 0 ? 1 : 0]);
    for (const v of w.vehicles as any[]) if (v !== D && !v.ai && !v.pursuit) V.push({ kind: v.kind, color: v.color, x: r1(v.x), y: r1(v.y), ang: r2(v.ang), police: v.police, seed: v.seed, tag: v.tag, sport: v.sport, stolen: v.stolen });
    this.s.toHost({ k: 'want', A: m, E, V, C: (w.activeCars() as any[]).map(c => [r1(c.x), r1(c.y), c.w, c.h, DIRS.indexOf(c.dir), r2(c.ang ?? 0), Math.round(c.v || 0), c.color, c.police ? 1 : 0]) });
  }
  /** ... and the host takes it as it is, unless he (or somebody before) has been there already */
  private take_(d: any) {
    const g = this.g, w = g.world as any, S = this.S; S.told.clear(); S.rows.clear(); S.fullT = 0; if (S.given || !(g as any).elsewhere) return; S.given = true; const was = new Map<any, any>();
    w.ents = (w.ents as any[]).filter(e => (e.def as any)?.ped === undefined || !(e.def as any)?.roam);
    for (const [id, x, y, dir, ped, sit] of (d.E || []).slice(0, 80)) { if (x === undefined) { was.set(id, { hid: true, x: 0, y: 0 }); continue; } const X = Math.round(x / T), Y = Math.round(y / T); was.set(id, { x: X, y: Y, px: x, py: y, dir: DIRS[dir] || 'down', hid: false, sit: !!sit });
      if (ped >= 0 && PEDS[ped] && !w.ents.some((e: any) => e.id === id)) w.ents.push(makeEnt(id, X, Y, DIRS[dir] || 'down', LOOKS[PEDS[ped].look], { id, x: X, y: Y, dir: DIRS[dir] || 'down', look: PEDS[ped].look, script: 'walker', name: PEDS[ped].name, wander: 0, roam: true, ped } as any)); }
    this.placed(was); w.vehicles = [...(w.vehicles as any[]).filter(v => v.by || v.pursuit || v.ai || v === g.drive), ...(d.V || []).slice(0, 60).map((v: any) => newVehicle({ ...v }))];
    w.traffic.takeOver((d.C || []).slice(0, 60).map((r: any, i: number) => ({ id: 900 + i, x: r[0], y: r[1], w: r[2], h: r[3], dir: DIRS[r[4]], ang: r[5], v: r[6], speed: r[6], color: r[7], police: !!r[8], stopT: 0, honkT: 0, ready: true }))); glog(`online: ${this.mapId()} was handed to me`);
  }
  /** the host's save: everybody's last position goes in with it */
  keep() { const g = this.g; if ((g as any).elsewhere) { this.saveT = 0; return; } const c = this.s.camp, me = c.players[this.s.me], p = g.bodies[g.me], m = this.mapId(); if (p) { me.x = p.x; me.y = p.y; me.dir = p.dir; } if (m) me.map = m; for (const o of this.others.values()) { const q = c.players[o.id], l = o.tr.a[o.tr.a.length - 1]; if (!q || !o.map || !l || this.at - o.last > 5) continue; const O = this.org(o.map); q.map = o.map; q.x = Math.round((l[1] - O.x) / T); q.y = Math.round((l[2] - O.y) / T); q.dir = o.b.dir; } this.s.commit(); }

  // ---------------------------------------------------------------- my own profile
  private ownLeaves(): [string[], any][] { const out: [string[], any][] = [], id = this.s.me, me = this.s.camp.players[id]; if (!me) return out; for (const k in me) if (k === 'flags') for (const f in me.flags) out.push([['players', id, 'flags', f], me.flags[f]]); else if (k !== 'x' && k !== 'y' && k !== 'dir' && k !== 'map') out.push([['players', id, k], me[k]]); const F = this.s.camp.shared.flags; for (const f in F) out.push([['shared', 'flags', f], F[f]]); return out; }
  private ownOps(): Op[] { const ops: Op[] = [], left = new Set(this.own.keys()); for (const [p, v] of this.ownLeaves()) { const k = p.join('/'), s = JSON.stringify(v); if (s === undefined) continue; left.delete(k); if (this.own.get(k) !== s) { this.undoable(k, p); this.own.set(k, s); ops.push([p, JSON.parse(s)]); } } for (const k of left) { this.undoable(k, k.split('/')); this.own.delete(k); ops.push([k.split('/')]); } return ops; }
  private undoable(k: string, p: string[]) { if (!this.talking || this.host || this.back.has(k)) return; const o = this.own.get(k); this.back.set(k, o === undefined ? [p] : [p, JSON.parse(o)]); }
  /** a guest's changes, on their way to the host */
  private flush() { if (!this.guest || this.asked2) return; const ops = this.ownOps(); if (!ops.length) return; const n = ++this.msgN; for (const op of ops) { const k = op[0].join('/'); this.pend.set(k, n); this.journal.set(k, op); } this.s.toHost({ k: 'mine', n, ops }); }
  /** news from the host about a value I have just changed myself: mine is newer, leave it (true) */
  private mine(op: Op): boolean {
    if (this.host) return false; const p = op[0], k = p.join('/'); if (k === 'shared/time') return true;   // the clock comes with the pictures of the street; this one is a second old
    if (k === 'shared/map') return true;   // where the host is. I am where I am
    if (k === 'shared/wanted') { this.wSeen = +op[1] || 0; return false; } if (!(p[0] === 'players' && p[1] === this.s.me) && !(p[0] === 'shared' && p[1] === 'flags')) return false; if (this.pend.has(k)) return true;
    let o: any = this.s.camp; for (const q of p) o = o?.[q]; const now = o === undefined ? undefined : JSON.stringify(o); if (now === (op.length < 2 ? undefined : JSON.stringify(op[1]))) { if (now === undefined) this.own.delete(k); else this.own.set(k, now); return true; } if (now !== this.own.get(k)) return true;   // (only an echo: a fight or a script may be holding on to the object that's here) changed here a moment ago, not sent yet
    if (op.length < 2) this.own.delete(k); else this.own.set(k, JSON.stringify(op[1])); if (!this.talking) this.journal.delete(k); return false;
  }
  /** things scripts change that everybody shares, but that also move by themselves: only the difference is sent. And the objective, for whoever didn't start it */
  private jobsOn: Set<string> | null = null;
  private watch() {
    const g = this.g, c = this.s.camp.shared, O = c.flags.obj; if (O !== this.objSeen) { this.objSeen = O; if (O && !this.talking) { if (g.flag('activeJob')) g.set('activeJob', null); g.set('trackOff', false); }   // somebody else moved the story on: the pin comes back for me too
      if (O && !this.talking && !g.cine) { g.ui.toast('NEW OBJECTIVE'); g.ui.objective(String(O)); } }
    // a job somebody took is everybody's job: it's in my list anyway, and now the arrow and the line at the bottom go there too
    { const on = new Set<string>(); for (const k in c.flags) if (k.startsWith('job_') && c.flags[k] === 'active') on.add(k.slice(4)); if (this.jobsOn) for (const id of on) if (!this.jobsOn.has(id) && !this.talking && g.flag('activeJob') !== id) { g.track('job:' + id); const t = (HOOKS.jobsList?.(g) || []).find((j: any) => j.id === id)?.title; g.ui.toast('JOB STARTED: ' + (t || id).toUpperCase()); } this.jobsOn = on; }
    if (this.host) return; const w = c.wanted || 0; if (Math.abs(w - this.wSeen) > 0.01) this.s.toHost({ k: 'wanted', n: r2(w - this.wSeen) }); this.wSeen = w;
  }

  // ---------------------------------------------------------------- whose turn it is
  /** may I start this? e = who I want to talk to; free = nothing to do with the story (a shop, a passer-by), so others can be in a scene */
  take(e: Ent | null, free = false): Promise<boolean> {
    this.small = (e?.def as any)?.ped !== undefined;
    if (this.host) { const why = this.grant(this.s.me, e?.id || '', free, this.soft); if (why) this.deny(why); else { this.talking = !free; this.free_ = free; this.base = free ? null : copy(this.s.camp); } return Promise.resolve(!why); }
    if (e && ((e as any).local || this.alone)) e = null; this.flush(); this.askT = secs(); this.s.toHost({ k: 'lock?', id: e?.id || '', free: free ? 1 : 0, soft: this.soft ? 1 : 0 });
    return new Promise(res => { this.answer = ok => { if (ok) { this.talking = !free; this.free_ = free; this.back.clear(); if (e) { if (this.guest) this.drive(e); else { (e as any).busy = (e as any).lent = true; } } } res(ok); }; });
  }
  /** wait for my turn, however long it takes */
  async must(e: Ent | null) { let told = false; for (;;) { if (this.left) return false; if (this.host ? !this.lock : true) { const quiet = this.deniedAt; this.hush = true; const ok = await this.take(e); this.hush = false; void quiet; if (ok) return true; } if (!told) { told = true; this.g.ui.toast('WAITING FOR THE OTHERS TO FINISH TALKING'); } await this.g.wait(0.4); } }
  /** somebody wants to talk while I'm in a scene. If nobody is at this PC, the scene goes on by itself: a line after 10 seconds, a question
   *  (one that can be refused) after 20 */
  private hurryT = -99; private hurryWho = ''; private idleT = 0; private idleOn: any = null; movedT = 0; private posK = '';
  private hurry(who: string) { if (!this.talking) return; if (secs() - this.hurryT > 12 || this.hurryWho !== who) this.g.ui.toast(`${this.nameOf(who).toUpperCase()} IS WAITING FOR YOU`); this.hurryT = secs(); this.hurryWho = who; }
  private idle(dt: number) {
    const g = this.g, p = g.bodies[g.me], k = p ? p.px + ',' + p.py : ''; if (k !== this.posK) { this.posK = k; this.movedT = this.at; } const u = g.ui.choice || g.ui.say, held = ['a', 'b', 'up', 'down', 'left', 'right', 'start'].some(q => input.isHeld(q as any)); if (!u || u !== this.idleOn || held || this.at - this.hurryT > 60) { this.idleOn = u; this.idleT = 0; return; } this.idleT += dt;
    if (!this.talking) return; const c = g.ui.choice, s = g.ui.say; if (c) { if (c.cancel >= 0 && this.idleT > 20) { g.ui.choice = null; c.resolve(c.cancel); } } else if (s && this.idleT > 10) { g.ui.say = null; s.resolve(); }
  }
  /** I've come to a new place: whatever the story has waiting here starts as soon as nobody else is in a scene (nobody is told to hurry up for it) */
  enterSoon() { this.enter = this.mapId(); this.enterT = this.at + 0.1; }
  private enter = ''; private enterT = 0; private soft = false;
  private entering() {
    const g = this.g; if (!this.enter || this.at < this.enterT || g.busy || g.scene !== 'world' || g.cine || g.fade > 0 || g.pause || g.ui.active || this.go) return; const m = this.enter; this.enter = ''; if (m !== this.mapId() || this.othersJob()) return;
    let ok = false; this.soft = true; void g.runScript(async () => { ok = true; this.soft = false; await SCRIPTS.onEnter(g, null as any); }, 'story').then(() => { this.soft = false; if (!ok && !this.left) { this.enter = m; this.enterT = this.at + 1.5; } });
  }

  // ---------------------------------------------------------------- everybody's in on it
  /** the scene a friend is in: his dialogue box, live */
  private show: { from: string; m: string; say: any; choice: any; t: number } | null = null; private showK = '';
  /** a friend's scene is going on (whether or not his box is on my screen) */
  get hearing() { return !!this.show; }
  /** what's in my box right now goes to the others, every time it changes: the line, the page, the answers and the one I'm on */
  private tellScene() {
    const g = this.g, u = g.ui, s = u.say, c = u.choice, d: any = !this.talking || this.small || g.scene !== 'world' || g.cine ? null : { k: 'sc', m: this.mapId() }; if (d && s && !(c && c.rich)) { d.t = s.text.slice(0, 700); d.w = s.who || ''; d.p = s.page; } if (d && c && !c.rich) { d.o = c.opts.slice(0, 40).map(q => q.slice(0, 80)); d.i = c.idx; d.h = c.title || ''; }
    const k = d ? JSON.stringify(d) : ''; if (k === this.showK) return; this.showK = k; this.s.toAll(d || { k: 'sc', end: 1 });
  }
  private onScene(from: string, d: any) {
    if (d.end) { if (this.show?.from === from) this.show = null; return; } const o = this.show?.from === from ? this.show : { from, m: '', say: null as any, choice: null as any, t: 0 }; o.m = String(d.m || ''); o.t = this.at; const no = () => {};
    if (typeof d.t === 'string') { const w = d.w ? String(d.w).slice(0, 40) : undefined, p = +d.p || 0; if (!o.say || o.say.text !== d.t || o.say.page !== p) { const ask = Array.isArray(d.o); if (!this.g.ui.active && !this.g.cine && (!o.say || o.say.text !== d.t)) voice.speak(w, d.t, { vol: 0.65, max: 1.7 }); o.say = { text: d.t.slice(0, 700), who: w, page: p, chars: ask ? 9999 : 0, resolve: no, auto: -1 }; } } else o.say = null;
    if (Array.isArray(d.o)) { if (!o.choice || o.choice.opts.join('|') !== d.o.join('|')) o.choice = { opts: d.o.slice(0, 40).map(String), idx: 0, resolve: no, cancel: -1, title: d.h ? String(d.h).slice(0, 80) : undefined, t: 0 }; o.choice.idx = Math.max(0, Math.min(o.choice.opts.length - 1, +d.i || 0)); } else o.choice = null; this.show = o;
  }
  /** may a friend's box be on my screen? Not while I'm busy with something of my own: then his lines are only subtitles */
  private get idleHere() { const g = this.g; return g.scene === 'world' && !g.busy && !g.pause && !g.cine && !g.drive && !g.riding && !g.hiding && !g.ui.active && !(((g as any).flyH || 0) > 0) && !(g as any).form; }
  /** once a frame: his words are on my screen wherever I am. My camera and my feet stay mine */
  private lookOn() {
    this.tellScene(); const g = this.g, w = this.show, o = w && this.others.get(w.from); if (w && (!o || this.gone(w.from) || this.at - o.last > 3)) this.show = null;
    g.ui.mirror = this.show && o && this.idleHere ? { say: w!.say, choice: w!.choice, by: o.name } : null;
  }
  /** the short film a mission starts with is for whoever started it. The others get its name on the screen and keep their own camera */
  introToo(key: string) { this.s.toAll({ k: 'intro', key }); }
  /** where a friend's race, tail or chase is going */
  palTarget(): { map: string; x: number; y: number } | null { for (const o of this.others.values()) if (o.job && o.goal && !this.gone(o.id) && this.at - o.last < 3 && o.map) return { map: o.map, x: o.goal[0], y: o.goal[1] }; return null; }
  /** I'm only chatting with somebody who's walking by: that's no scene for everybody (they get his lines as subtitles) */
  private small = false;
  private hush = false; private lastWhy = ''; private whyT = -9;
  private deny(why: string) { if (this.soft || rejoin(this.g)) return; this.deniedAt = secs(); if (this.hush || (why === this.lastWhy && secs() - this.whyT < 2.5)) return; this.lastWhy = why; this.whyT = secs(); this.g.ui.toast(why); sfx.play('bump'); }
  /** the host decides; '' = yes */
  private grant(who: string, id: string, free: boolean, soft = false): string {
    const g = this.g, nm = (q: string) => this.nameOf(q).toUpperCase(); if (!free && this.lock && this.lock.who !== who) { if (!soft) { if (this.lock.who === this.s.me) this.hurry(who); else this.s.send(this.lock.who, { k: 'hurry', who }); } return `ONE STORY AT A TIME: ${nm(this.lock.who)} IS IN THE MIDDLE OF SOMETHING`; }
    const e = id ? g.world.ents.find(q => q.id === id) as any : null; for (const [w, l] of this.holds) if (w !== who && id && l.includes(id)) return `${nm(w)} IS TALKING TO THEM`;
    if (id) { const l = this.holds.get(who) || []; l.push(id); this.holds.set(who, l); } if (e && who !== this.s.me) { e.busy = true; e.moving = false; e.px = e.x * T; e.py = e.y * T; const b = this.others.get(who)?.b; if (b && !e.seat) e.dir = ({ up: 'down', down: 'up', left: 'right', right: 'left' } as any)[b.dir]; }
    if (!this.holds.has(who)) this.holds.set(who, []); if (!free) this.lock = { who, t: secs(), undo: new Map() }; return '';
  }
  /** my scene is over */
  release() { const was = this.talking; this.talking = this.free_ = false; this.give(); this.back.clear(); this.base = null; this.mineEnts.clear(); if (this.host) this.freeUp(this.s.me, was); else { this.flush(); this.s.toHost({ k: 'free' }); } }
  private freeUp(who: string, scene: boolean) {
    for (const id of this.holds.get(who) || []) { const e = this.g.world.ents.find(q => q.id === id) as any; if (!e || (who === this.s.me && !e.lent)) continue; if (e.lentT) { e.lentT = 0; e.emote = e.prop = null; e.lie = 0; e.blanket = ''; } e.lent = false; e.busy = false; e.moving = false; e.x = e.fx = Math.round(e.px / T); e.y = e.fy = Math.round(e.py / T); if (!e.seat) { e.px = e.x * T; e.py = e.y * T; } } this.holds.delete(who);
    if (scene && this.lock?.who === who) { this.lock = null; this.keep(); }
  }
  /** whoever was in a scene is gone: nothing of it happened */
  private undo() { const l = this.lock!; this.lock = null; this.undone.add(l.who); this.s.send(l.who, { k: 'over' }); apply(this.s.camp, [...l.undo.values()]); this.freeUp(l.who, false); this.g.refreshNpcs(); this.g.ui.toast(`${this.nameOf(l.who).toUpperCase()} DROPPED OUT: THAT SCENE STARTS OVER`); this.keep(); }
  /** this person does what my script says now, not what the host says */
  drive(e: Ent) { if (!this.pics || !e || (e as any).local || this.mineEnts.has(e)) return; this.mineEnts.add(e); e.moving = false; if (!(e as any).sitK) { e.x = e.fx = Math.round(e.px / T); e.y = e.fy = Math.round(e.py / T); } this.tr.delete(e.id); }
  /** whom a guest's PC moves itself */
  get driven(): Ent[] { return [...this.mineEnts]; }
  /** somebody else is in the middle of a mission (tailing, chasing, a race): arriving somewhere doesn't start the story's own again */
  othersJob() { return [...this.others.values()].some(o => o.job && !this.gone(o.id) && this.at - o.last < 3); }
  private entRow(e: any) { const x: any = {}; if (e.faceA !== undefined && e.faceDir === e.dir) x.f = r2(e.faceA); if (e.emote) x.e = [e.emote.id, r1(e.emote.t), e.emote.dur]; if (e.prop) x.p = e.prop.k; if (e.lie) x.l = 1; if (e.blanket) x.k = e.blanket; return [e.id, r1(e.px), r1(e.py), DIRS.indexOf(e.dir), e.hidden ? 1 : 0, e.moving ? 1 : 0, e.bubbleT > 0 ? [e.bubble, r1(e.bubbleT)] : 0, x]; }
  /** somebody has something to do in my scene (stage.ts): then he's mine to move until it's over, and everybody sees what his hands do */
  cast(e: Ent) { if (this.pics && (this.talking || this.free_) && e.def && !this.bodies().includes(e) && this.g.world.ents.includes(e)) this.drive(e); }
  /** the host: a friend's scene is moving this person right now */
  lent(e: Ent) { return this.host && ((e as any).lentT || 0) > this.at; }
  private cond(e: any) { const d = e.def; return !(this.g.anyFlag(d.hideIf) || (!!d.showIf && !this.g.anyFlag(d.showIf))); }
  /** a guest's story made people come or go: show it here at once, and tell the host */
  refresh() { for (const e of this.g.world.ents as any[]) { if (!e.def || e.local) continue; const c = this.cond(e); if (c === e.c0) continue; e.c0 = c; e.hidden = !c; e.holdT = secs() + 1.5; if (c) { e.x = e.fx = e.home.x; e.y = e.fy = e.home.y; e.px = e.x * T; e.py = e.y * T; e.dir = e.def.dir; } } this.flush(); this.s.toHost({ k: 'refresh' }); }
  /** the map itself changed (somebody took the laptop off the table): build it again, here and at the others */
  rebuild() { const m = this.mapId(), o = this.g.world, k = [...this.mineEnts].map(e => e.id); delete this.g.worlds[m]; this.swap(m, o); for (const id of k) { const e = this.g.world.ents.find(q => q.id === id); if (e) this.drive(e); } this.flush(); this.s.toAll({ k: 'rebuild', m }); }
  /** while a map loads, a guest's people are placed like anybody's */
  get settling() { return this.quiet || this.loadingMap; }
  loadingMap = false;
  persist() { this.give(); if (this.host) { this.lock?.undo.clear(); if (this.base) this.base = copy(this.s.camp); this.keep(); } else { this.flush(); this.s.toHost({ k: 'persist' }); } }

  // ---------------------------------------------------------------- what everybody gets
  /** a reward from the story: the others get the same. `crew` joins absent players too */
  gift(d: { money?: number; respect?: number; gear?: string[]; items?: Record<string, number>; xp?: number; job?: number; crew?: any; tank?: boolean }, to?: string[]) { if (this.talking) { this.gifts.push([d, to]); return; } if (to) { for (const id of to) this.s.send(id, { k: 'gift', d, me: 1 }); return; } this.s.toAll({ k: 'gift', d }); if (this.host) this.absent(d); }
  /** what a scene gives is given when it's over: if it never ends, nobody got anything */
  private gifts: [any, string[] | undefined][] = [];
  private give() { const l = this.gifts; this.gifts = []; const t = this.talking; this.talking = false; for (const [d, to] of l) this.gift(d, to); this.talking = t; }
  /** what the others who are here carry (as of the last save, a second ago) */
  pockets() { return this.s.online().filter(id => id !== this.s.me && this.s.camp.players[id]).map(id => ({ id, bag: this.s.camp.players[id].bag })); }
  private absent(d: any) { const own = (d.gear || []).filter((k: string) => WEAPONS[k]?.arts); if (!d.crew && !d.tank && !own.length) return; for (const f of this.s.missing()) { const p = this.s.camp.players[f.id]; if (p) for (const k of own) { const b = p.gearBag || (p.gearBag = {}); b[k] = (b[k] || 0) + 1; }   // there's only one chance to get these
    if (d.crew && p && !p.party.some(q => q.name === d.crew.name) && p.party.length < 6) p.party.push(JSON.parse(JSON.stringify(d.crew))); } }
  private got(d: any) {
    const g = this.g, b = g.save.bag, G = g.save.gearBag || (g.save.gearBag = {}); if (d.money) g.addMoney(d.money); if (d.respect) { g.save.respect += d.respect; g.ui.toast('RESPECT +' + d.respect); } for (const k of d.gear || []) { G[k] = (G[k] || 0) + 1; g.ui.toast('GOT: ' + (GEAR[k]?.name || k).toUpperCase()); HOOKS.handed?.(g, k); } for (const k in d.items || {}) { b[k] = Math.max(0, (b[k] || 0) + d.items[k]); g.ui.toast(`${d.items[k] > 0 ? '+' : ''}${d.items[k]} ${(ITEMS[k]?.name || k).toUpperCase()}`); }
    if (d.xp) g.gainXp(d.xp); if (d.job) g.gainXp(xpNeed(g.save.party[0].level) * Math.min(1, +d.job || 0)); if (d.crew && !g.save.party.some(f => f.name === d.crew.name)) { g.addToCrew(d.crew, true); g.ui.toast(d.crew.name + ' JOINED YOUR CREW'); } if (d.tank) g.addTamaloo(true);
  }

  // ---------------------------------------------------------------- things on the ground (drops.ts): the host keeps the list in the save
  addDrop(d: Drop) { const L = dropsOf(this.g); if (!L.some(q => q.id === d.id)) L.push(d); if (this.host) this.keep(); else this.s.toHost({ k: 'drop', d }); glog(`drop: ${this.myName} put down ${d.key} in ${d.m}`); }
  takeDrop(d: Drop) { const L = dropsOf(this.g), i = L.findIndex(q => q.id === d.id); if (i < 0) return; L.splice(i, 1); if (this.host) { this.keep(); giveDrop(this.g, d); } else this.s.toHost({ k: 'take', id: d.id }); }

  // ---------------------------------------------------------------- positions
  private sayMe() {
    const g = this.g, p = g.bodies[g.me] as any, b = g.scene === 'brawl' ? g.brawl?.bodies.find(q => q.ctl === 'p1') : null; if (!p) return; const zb = p.z || p.zFrom ? (p.moving ? (p.zFrom || 0) + ((p.z || 0) - (p.zFrom || 0)) * Math.min(1, p.t) : p.z || 0) : 0, d: any = { k: 'p', t: r2(this.at), m: g.cine ? '' : this.mapId(), x: r1(b ? b.x - 8 : p.px), y: r1(b ? b.y - 13 : p.py), d: DIRS.indexOf(b ? b.dir : p.dir), l: this.dress() }; if (apart()) d.ap = 1; if (this.host) { d.T = r2(this.T); if (this.rate !== 1) d.Tr = this.rate; if (!g.cine) d.R = [this.mapId(), ...near(g).map(n => n.id)]; } { const m = score.tell(); if (m) d.mu = m; }
    { const a = g as any; if (a.flyH > 0) { d.z = r2(a.flyH); d.f = [r2(a.flyPose || 0), a.flyMove ? 1 : 0, a.flyFast ? 1 : 0, r2(a.flyDown || 0)]; } else if (zb) d.z = r2(zb); } if (p.faceA !== undefined && p.faceDir === p.dir) d.a = r2(p.faceA); if (p.moving) d.v = p.gait === 'run' ? 2 : 1; if (p.jumpT > 0) d.j = [r2(p.jumpT), p.jumpDur, p.jumpH]; if (p.rollT > 0) d.r = [r2(p.rollT), p.rollDur]; if (p.castT > 0) d.ct = [p.castI, r2(p.castT), r2(p.castD), p.castN]; if (p.smokeT > 0) d.sm = [r2(p.smokeT), p.smokeKind || 'zoap', p.smokeBong ? 1 : 0]; if (p.punchT > 0) d.u = [r2(p.punchT), r2(p.punchD), p.punchC]; if (p.skate) d.sk = [r2(p.pushT || 0), p.flipT > 0 ? p.flipK : 0, r2(p.flipT || 0), r2(p.flipD || 0), p.deck || 0]; if (p.kickT > 0) d.kk = [r2(p.kickT), r2(p.kickD)]; if (p.armT > 0 && p.arm) d.ar = p.arm; if (p.emote) d.e = [p.emote.id, r1(p.emote.t), p.emote.dur]; { const q = (window as any).__seat, on = q && q.st !== 'off' && q.st !== 'up' && q.bench ? [q.bench.x, q.bench.y, q.side] : null; if (p.sitK > 0 || on) d.s = [r2(p.sitK || 0), p.sitPose || 0, p.sitUp ? 1 : 0, ...(on || [])]; } if (p.climbing) d.c = 1; if (p.prop) d.pr = p.prop.k; if (p.lie) d.li = 1; if (p.blanket) d.bl = p.blanket; if (p.hidden) d.h = 1; if (p.crumple > 0) d.o = r1(p.crumple); if (p.downT > 0) d.dn = r2(p.downT);
    if (b) d.b = 'fight'; else if (g.drive) d.b = 'drive'; else if (g.riding) d.b = 'ride'; else if (g.pause) d.b = 'menu'; else if (g.ui.say || g.ui.choice) d.b = 'talk'; if ((window as any).__seat?.st === 'sit') d.sb = 1; if (p.yoga) d.yo = [p.yoga, r2(p.wob || 0)]; { const q = mySign(); if (q) d.ac = q; if (amAway()) d.aw = 1; } if (g.watch || g.chase || g.guideOverride) { d.w = 1; const q = g.chase ? g.chase.ent : g.guideOverride?.(); if (q) d.q = [Math.round(q.x), Math.round(q.y)]; } this.s.toAll(d, false);
  }
  /** what I have on, as text */
  private dress() { const g = this.g, q = this.s.camp.players[g.me], w = q.party[0].gear || {}, F = (g as any).form; return [q.face || 0, w.outfit || '', w.acc || '', w.shoes || '', F ? F.id : '', w.eyes || '', w.face || '', w.skin || '', glowCode(q.party[0]), w.cloak || '', !F && WEAPONS[gearStats(q.party[0]).weapon]?.arts ? gearStats(q.party[0]).weapon : '', w.head || '', w.back || '', w.pants || ''].join('|'); }
  private move(o: Other, dt: number) {
    const b = o.b, m = this.mapId(), live = this.at - o.last < 3 && !!o.map && (o.map === m || near(this.g).some(n => n.id === o.map)) && !this.g.cine; o.here = live; if (!live) { b.hidden = true; return; } const q = o.tr.at(o.clock.then); if (!q) { o.here = false; return; }
    { const H = this.org(m), O = this.org(o.map); q[1] -= H.x; q[2] -= H.y; b.seatAt = o.seat ? [o.seat[0] + (O.x - H.x) / T, o.seat[1] + (O.y - H.y) / T] : null; }
    b.px = q[1]; b.py = q[2]; b.x = b.fx = Math.round(q[1] / T); b.y = b.fy = Math.round(q[2] / T); for (const k of ['jumpT', 'rollT', 'punchT', 'castT', 'smokeT', 'kickT', 'flipT', 'pushT', 'crumple', 'downT']) if (b[k] > 0) b[k] = Math.max(0, b[k] - dt); if (b.emote) b.emote.t += dt; b.hidden = !!o.hid || this.fights.inside(o.id);
  }

  // ---------------------------------------------------------------- the host's world
  private lookOf(e: any): any { let k = this.who.get(e.look); if (k === undefined) { k = Object.keys(LOOKS).find(n => LOOKS[n] === e.look) || ''; this.who.set(e.look, k); } return k || e.look; }
  private snap() {
    const g = this.g, w = g.world, map = this.mapId(), full = this.at - this.fullT > 1; if (full) { this.fullT = this.at; this.rows.clear(); } const intro: any[] = [], E: any[] = [], V: any[] = [], C: any[] = [], on: string[] = [];
    for (const e of w.ents as any[]) {
      if (e.only) continue;   // (something only I see: the animal that visits me)
      if (e.hidden) { if (this.rows.get(e.id) && this.rows.get(e.id) !== 'h') { this.rows.set(e.id, 'h'); E.push([e.id]); } continue; } on.push(e.id);
      const lk = this.lookOf(e), id = typeof lk === 'string' ? lk : 'x' + JSON.stringify(lk).length; if (this.told.get(e.id) !== id) { this.told.set(e.id, id); intro.push([e.id, lk, e.def?.name || '', e.def?.ped, e.def?.trainer && !g.flag(e.def.trainer.flag) ? 1 : 0, e.id.startsWith('cop') ? e.def?.trainer : 0]); }
      const a = e.faceA !== undefined && e.faceDir === e.dir ? r2(e.faceA) : 0, x: any = {}; if (e.z) x.z = r2(e.z); if (e.act) x.a = e.act; if (e.sitK > 0) x.s = [r2(e.sitK), e.sitPose || 0, e.sitUp ? 1 : 0]; if (e.emote) x.e = [e.emote.id, r1(e.emote.t), e.emote.dur]; if (e.hurtT > 0) x.h = r2(e.hurtT); if (e.downT > 0) x.d = r1(e.downT); if (e.chatting) x.c = 1; if (e.smokeT > 0) x.m = r1(e.smokeT); if (e.bubbleT > 0) x.b = [e.bubble, r1(e.bubbleT)]; if (e.yoga) x.y = e.yoga; if (e.prop) x.p = e.prop.k; if (e.lie) x.l = 1; if (e.blanket) x.k = e.blanket;
      const row: any[] = [e.id, r1(e.px), r1(e.py), DIRS.indexOf(e.dir), a, e.moving ? 1 : 0, Object.keys(x).length ? x : 0], s = JSON.stringify(row); if (this.rows.get(e.id) !== s) { this.rows.set(e.id, s); E.push(row); }
    }
    for (const v of w.vehicles as any[]) { const row = [v.id, r1(v.x), r1(v.y), r2(v.ang), Math.round(v.speed), v.kind, v.color, (v.police ? 1 : 0) + (v.sport ? 2 : 0) + (v.stolen ? 4 : 0) + (v.pursuit ? 8 : 0) + (v.ai ? 16 : 0), v.seed ?? null, v.tag || 0, v === g.drive ? '@' + this.s.me : v.by ? '@' + v.by : v.rider ? this.lookOf({ look: v.rider }) : 0], s = JSON.stringify(row), k = 'v' + v.id; if (this.rows.get(k) !== s) { this.rows.set(k, s); V.push(row); } }
    for (const c of w.activeCars() as TCar[]) { const row = [c.id, r1(c.x), r1(c.y), c.w, c.h, DIRS.indexOf(c.dir), r2(c.ang ?? 0), Math.round(c.v || 0), c.color, c.police ? 1 : 0, c.sig || 0, c.honkT > 0.8 ? 1 : 0, c.shakeT ? r1(c.shakeT) : 0], s = JSON.stringify(row), k = 'c' + c.id; if (this.rows.get(k) !== s) { this.rows.set(k, s); C.push(row); } }
    if (intro.length) this.s.toAll({ k: 'who', m: map, l: intro }); const d: any = { k: 'w', m: map, t: r2(this.at), L: r2(w.traffic.clock), ev: g.law.evading ? 1 : 0, la: g.law.last && g.wanted >= 1 && g.law.last.map === map ? [g.law.last.x, g.law.last.y] : 0 }; if (E.length) d.E = E; if (V.length) d.V = V; if (C.length) d.C = C;
    if (full) { d.on = on; d.vs = w.vehicles.map(v => v.id); d.cs = w.activeCars().map(c => c.id); if (w.knocked.size) d.kn = [...w.knocked].slice(0, 60); } this.s.toAll(d, false);
  }
  /** the cars on this map as a guest knows them, and any my own game has put there since the last frame (I took one from the traffic, or arrived in one): myCars() tells the host about those next */
  private listCars() { const w = this.g.world, L = [...this.vids.values()]; for (const v of L) this.known.add(v); w.vehicles = [...L, ...w.vehicles.filter(v => !this.known.has(v))]; }
  /** who the people of this street are */
  private meet(l: any[]) {
    const g = this.g; for (const [id, lk, name, ped, bad, tr] of l) { const w = g.world; let e = w.ents.find(q => q.id === id) as any; const look = typeof lk === 'string' ? LOOKS[lk] : lk; if (!look) continue; const pd = ped !== undefined && ped !== null;   // a passer-by is whoever the host says he is: my own game has other people under the same names
        const def = (pd ? undefined : this.defs.get(id) || whoIs(g, id)) || { id, x: 0, y: 0, dir: 'down', look: typeof lk === 'string' ? lk : (pd && PEDS[ped]?.look) || 'guy', name, ped, roam: pd, ...(pd ? { script: 'walker', wander: 0 } : id.startsWith('ev_') ? { script: 'surprise', wander: 0 } : {}), ...(tr ? { trainer: tr } : {}) }; if (ped === null) def.ped = undefined; if (!e) { e = makeEnt(id, 0, 0, 'down', look, def); e.pic = true; e.hidden = true; w.ents.push(e); } else { e.look = look; if (pd && e.def?.ped !== ped) e.def = def; } e.foe = !!bad; }
  }
  /** a guest hears about the world */
  private see(d: any) {
    const g = this.g, w = g.world; if (d.m !== this.mapId()) return; this.world.see(d.t); this.light = { t: d.t, v: d.L }; g.law.evading = !!d.ev; if (d.la) g.law.last = { x: d.la[0], y: d.la[1], map: d.m }; else if (g.law.last?.map === d.m) g.law.last = null;
    const put = (k: string, x: number, y: number, a = 0) => { let q = this.tr.get(k); if (!q) this.tr.set(k, q = new Track()); const l = q.a[q.a.length - 1]; if (l && d.t - l[0] > 0.35) q.push(d.t - 0.1, l[1], l[2], l[3]); q.push(d.t, x, y, a); };   // it stood still until now
    for (const r of d.E || []) { const e = w.ents.find(q => q.id === r[0]) as any; if (e && (this.mineEnts.has(e) || e.holdT > this.at)) continue; if (!e) { if (r.length > 1 && this.at - this.asked > 1) { this.asked = this.at; this.s.toHost({ k: 'who?' }); } continue; } if (r.length === 1) { e.hidden = true; this.tr.delete(e.id); continue; }
      e.hidden = false; put(e.id, r[1], r[2]); e.dir = DIRS[r[3]]; if (r[4]) { e.faceA = r[4]; e.faceDir = e.dir; } else e.faceA = undefined; const x = r[6] || {}; e.z = e.zFrom = x.z || 0; e.act = x.a; e.sitK = x.s ? x.s[0] : 0; e.sitPose = x.s ? x.s[1] : 0; e.sitUp = x.s ? !!x.s[2] : false; e.emote = x.e ? { id: x.e[0], t: x.e[1], dur: x.e[2] } : null; e.hurtT = x.h || 0; e.downT = x.d || 0; e.chatting = !!x.c; if (x.m) e.smokeT = x.m; if (x.b) { e.bubble = x.b[0]; e.bubbleT = x.b[1]; } e.yoga = x.y; e.prop = x.p ? { k: x.p } : null; e.lie = x.l || 0; e.blanket = x.k || ''; }
    for (const r of d.V || []) { let v = this.vids.get(r[0]) as any; if ((this.dead.get(r[0]) || 0) > this.at || (v && (v.mine || v.holdT > this.at))) continue; if (!v || v.color !== r[6] || v.kind !== r[5]) { v = { id: r[0], kind: r[5], color: r[6], x: r[1], y: r[2], ang: r[3], speed: 0 }; this.vids.set(r[0], v); this.listCars(); } put('v' + r[0], r[1], r[2], r[3]); v.speed = r[4]; v.police = !!(r[7] & 1); v.sport = !!(r[7] & 2); v.stolen = !!(r[7] & 4); v.pursuit = !!(r[7] & 8); v.far = !!(r[7] & 16); v.seed = r[8] ?? undefined; v.tag = r[9] || undefined; v.who = typeof r[10] === 'string' && r[10][0] === '@' ? r[10].slice(1) : null; v.rider = !r[10] || (v.who && v.kind === 'car') ? null : v.who ? this.others.get(v.who)?.b.look || LOOKS.player : typeof r[10] === 'string' ? LOOKS[r[10]] || LOOKS.player : v.rider || r[10]; }
    for (const r of d.C || []) { if ((this.deadC.get(r[0]) || 0) > this.at) continue; let c = this.cids.get(r[0]) as any; if (!c) { c = { id: r[0], x: r[1], y: r[2], speed: 0, stopT: 0, honkT: 0, color: r[8] }; this.cids.set(r[0], c); w.cars = [...this.cids.values()]; } put('c' + r[0], r[1] + r[3] / 2, r[2] + r[4] / 2, r[6]); c.w = r[3]; c.h = r[4]; c.dir = DIRS[r[5]]; c.a = (r[7] - (c.v || 0)) * 10; c.v = c.speed = r[7]; c.color = r[8]; c.police = !!r[9]; c.ready = true; c.sig = r[10]; c.honkT = r[11] ? 1 : 0; c.shakeT = r[12]; }
    if (d.on) { const on = new Set(d.on); for (const e of w.ents as any[]) if (!on.has(e.id) && !e.local && !this.mineEnts.has(e) && !(e.holdT > this.at)) e.hidden = true; for (const id of d.on) if (!w.ents.some(e => e.id === id) && this.at - this.asked > 1) { this.asked = this.at; this.s.toHost({ k: 'who?' }); } }
    if (d.vs) { const s = new Set(d.vs); for (const [id, q] of [...this.vids] as [number, any][]) if (!s.has(id) && !q.mine && id > 0) { this.vids.delete(id); this.tr.delete('v' + id); } this.listCars(); } if (d.cs) { const s = new Set(d.cs); for (const id of [...this.cids.keys()]) if (!s.has(id)) { this.cids.delete(id); this.tr.delete('c' + id); } w.cars = [...this.cids.values()]; }
    for (const [k, a] of d.kn || []) if (!w.knocked.has(k)) { w.knocked.set(k, a); this.knSent.add(k); w.solid[k] = 0; w.low[k] = 0; w.perch[k] = 0; }
  }
  /** a guest's people and cars, wherever they were DELAY ago */
  private draw(dt: number) {
    const w = this.g.world, t = this.world.then;
    for (const e of w.ents as any[]) { if (this.mineEnts.has(e)) { if (e.bubbleT > 0) e.bubbleT = Math.max(0, e.bubbleT - dt); continue; } if (e.hidden) continue; const q = this.tr.get(e.id)?.at(t); if (!q) continue; const far = Math.hypot(q[1] - e.px, q[2] - e.py); e.px = q[1]; e.py = q[2]; e.x = e.fx = Math.round(q[1] / T); e.y = e.fy = Math.round(q[2] / T); e.moving = false; void far; for (const k of ['hurtT', 'downT', 'smokeT', 'bubbleT']) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt); if (e.emote) e.emote.t += dt; }
    for (const v of w.vehicles as any[]) { if (v.mine || v.holdT > this.at) continue; const q = this.tr.get('v' + v.id)?.at(t); if (q) { v.x = q[1]; v.y = q[2]; v.ang = q[3]; } } for (const c of w.cars as any[]) { const q = this.tr.get('c' + c.id)?.at(t); if (q) { c.x = q[1] - c.w / 2; c.y = q[2] - c.h / 2; c.ang = q[3]; } }
    if (this.light) w.traffic.clock = this.light.v + Math.max(0, t - this.light.t);
  }

  // ---------------------------------------------------------------- the clock
  /** T = what time it is for everybody (in a film, the save has the film's clock and this one goes on), and what the host last said about it */
  private T = 0; private rate = 1; private timeAt = 0; private film_ = false; private said_: { T: number; t: number; r: number; c: Clock } | null = null; private benchT = 0; private benchTip = false; private filmT = 0;
  /** the only place where time passes. A second is a minute; when everybody who's here sits on a bench, it flies */
  private time_(now: number) {
    const g = this.g, c = this.s.camp.shared, el = Math.max(0, Math.min(5, now - (this.timeAt || now))), film = !!g.cine && !(g.cine as any).street, was = this.film_; this.timeAt = now; this.film_ = film;
    if (was && !film) c.time = this.T;   // the film is over: back to the real time, which didn't wait
    else if (!film && Math.abs(c.time - this.T) > 0.01) { if (this.host) { const min = c.time - this.T; this.T = c.time; if (min > 0) this.later(this.s.me, min); } else if (c.time > this.T) this.s.toHost({ k: 'time', to: r2(c.time) }); }   // a scene here moved it on: a nap, the bus. The host decides, a guest waits for his answer
    const sit = (window as any).__seat?.st === 'sit'; this.benchT = sit ? this.benchT + el : 0;
    if (this.host) { const L = [...this.others.values()].filter(o => !this.gone(o.id)); this.rate = sit && L.every(o => o.sits && this.at - o.last < 2) ? FLIES : 1; this.T += el * this.rate; }
    else { const s = this.said_, T0 = this.T; if (s) this.rate = s.r; this.T += el * this.rate; if (s) { const e = s.T + Math.max(0, Math.min(5, now - s.c.off - s.t)) * s.r - this.T; if (Math.abs(e) > 2 * s.r) this.T += e; else this.T = Math.max(T0, this.T + e * Math.min(1, el * 3)); } }   // a little ahead: it waits, it never runs backwards
    if (!this.benchTip && this.benchT > 3 && this.rate === 1) { this.benchTip = true; g.ui.toast('TIME FLIES WHEN YOU ALL SIT DOWN'); }
    if (!film) c.time = this.T; if (this.toastAt && now > this.toastAt) { this.toastAt = 0; if (!film) this.clockToast(this.T); }
  }
  /** it's suddenly later. The host tells everybody; a street that runs here starts afresh */
  private later(who: string, min: number, told = false) {
    const g = this.g; if (!told) this.s.toAll({ k: 'later', who, min: Math.round(min) }); if (who === this.s.me) return; const go = () => { if (!this.pics) { for (const w of Object.values(g.worlds)) if (!street(w).pic) (w as any).resetTraffic?.(); g.world.traffic.catchUp(6, g.player); } };
    if (min > 30 && !g.cine) go(); if (min > 8) this.toastAt = this.at + 0.4;
  }
  private toastAt = 0;
  private clockToast(t: number) { const m = Math.floor(t) % 1440; this.g.ui.toast(`TIME FLIES: IT'S ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`); }

  // ---------------------------------------------------------------- cars
  /** who drives this one, if it's a friend */
  driverOf(v: Vehicle): string | null { const id = this.host ? (v as any).by : (v as any).who; return id && id !== this.s.me && !(v as any).mine ? id : null; }
  carOf(id: string): Vehicle | null { return (this.g.world.vehicles as any[]).find(v => (this.host ? v.by : v.who) === id && !v.mine) || null; }
  /** I'm at the wheel: from now on this PC says where the car is */
  /** the friend whose car I'm in has gone over a border: which way */
  carNear(id: string): Near | null { return near(this.g).find(n => (n.w.vehicles as any[]).some(v => (this.host ? v.by : v.who) === id && !v.mine)) || null; }
  took(v: Vehicle) { if (this.host || this.alone) return; const q = v as any; q.mine = true; this.tr.delete('v' + v.id); if (v.id > 0 && this.vids.get(v.id) === v) this.s.toHost({ k: 'drv', id: v.id, on: 1 }); }
  left_(v: Vehicle) { if (this.host || this.alone) return; const q = v as any; q.mine = false; q.holdT = this.at + 1.2; if (v.id > 0) this.s.toHost({ k: 'drv', id: v.id, on: 0, x: r1(v.x), y: r1(v.y), a: r2(v.ang) }); }
  /** I bumped into a parked one */
  nudged(v: Vehicle) { if (this.host || this.alone || (v as any).mine) return; (v as any).holdT = this.at + 0.8; this.tr.delete('v' + v.id); this.nudge.set(v, this.at + 0.4); }
  jacked(id: number) { if (this.host || this.alone) return; this.cids.delete(id); this.tr.delete('c' + id); this.deadC.set(id, this.at + 4); this.s.toHost({ k: 'jack', id }); }
  vanish(id: string) { if (this.alone) return; this.s.toHost({ k: 'vanish', id }); }
  /** a guest: cars my game made or removed go to the host, and so does where I drive */
  private myCars() {
    const w = this.g.world, L = w.vehicles as any[], here = new Set(L);
    for (const [id, v] of [...this.vids] as [number, any][]) if (!here.has(v)) { this.vids.delete(id); this.tr.delete('v' + id); this.dead.set(id, this.at + 4); if (id > 0) this.s.toHost({ k: 'vdel', id }); }
    for (const v of L) if (this.vids.get(v.id) !== v) { v.id = -(++this.tmp); v.mine = true; this.vids.set(v.id, v); this.known.add(v); const { kind, color, x, y, ang, police, seed, tag, sport, stolen } = v; this.s.toHost({ k: 'vnew', m: this.mapId(), tmp: v.id, v: { kind, color, x: r1(x), y: r1(y), ang: r2(ang), police, seed, tag, sport, stolen }, ai: v.ai ? 1 : 0, on: v === this.g.drive ? 1 : 0 }); }
    if (this.at - this.carT > 0.05) { this.carT = this.at; const l: any[] = []; for (const v of L) { if (v.id < 0) continue; const n = (this.nudge.get(v) || 0) > this.at; if (v.mine || n) l.push([v.id, r1(v.x), r1(v.y), r2(v.ang), Math.round(v.speed), v.mine ? 1 : 0]); } if (l.length) this.s.toHost({ k: 'dv', t: r2(this.at), l }, false); }
    if (this.at - this.knT > 0.3) { this.knT = this.at; if (w.knocked.size > this.knSent.size) { const l: any[] = []; for (const [k, a] of w.knocked) if (!this.knSent.has(k)) { this.knSent.add(k); l.push([k, r2(a)]); } if (l.length) this.s.toHost({ k: 'kn', m: this.mapId(), l }); } }
  }
  /** the host: the cars his friends drive */
  private theirCars(_dt: number) {
    const g = this.g; this.each(() => { for (const v of g.world.vehicles as any[]) { if (!v.by) continue; const o = this.others.get(v.by); if (!o || this.gone(v.by)) { v.by = null; v.rider = null; v.speed = 0; continue; } if (v.kind !== 'car' && v.rider !== o.b.look) v.rider = o.b.look; const q = this.tr.get('v' + v.id)?.at(o.clock.then); if (q) { v.x = q[1]; v.y = q[2]; v.ang = q[3]; } g.dive(v); } });
    if (this.births.length) { const L = this.births; this.births = []; for (const b of L) { let ok = false; this.at_(String(b.d.m), () => { ok = true; this.birth(b.from, b.d); }); if (!ok && this.at - b.t < 12) this.births.push(b); } }
  }
  private birth(from: string, d: any) { const v = newVehicle({ ...d.v }) as any; v.by = from; v.ghost = !d.on; if (v.kind !== 'car') v.rider = this.others.get(from)?.b.look; this.g.world.vehicles.push(v); this.s.send(from, { k: 'vid', tmp: d.tmp, id: v.id }); }

  // ---------------------------------------------------------------- punches and the police
  /** I hit a passer-by: the host says what he does about it */
  carHit(id: number) { this.s.toHost({ k: 'carhit', id }); } bowl(id: string, a: number, i = 80) { this.s.toHost({ k: 'bowl', id, a: r2(a), i: Math.round(i) }); }
  crash(id: number, i: number) { this.s.toHost({ k: 'crash', id, i: Math.round(i) }); }
  hit(id: string, a: number, c: number, far = false) { this.s.toHost({ k: 'hit', id, a: r2(a), c, w: far ? 1 : 0 }); }
  /** a blotter or the smoke of my weapon got somebody of his street */
  daze(id: string, w: string) { this.s.toHost({ k: 'daze', id, w }); }
  /** the game as seen by a friend: his body, his car, his level, his pockets. The street and the police only need to know who they deal with */
  private views = new Map<string, Game>();
  view(id: string): Game {
    let v = this.views.get(id); if (v) return v; const g = this.g, o = this.others.get(id)!, over: any = {}, me = this; let sv: any = null, of: any = null;
    const say = (d: any) => this.s.send(id, d), ui = new Proxy(g.ui, { get: (t: any, k) => k === 'toast' ? (x: string) => say({ k: 'toast', t: x }) : k === 'bark' ? (w: string, x: string) => { t.bark(w, x); me.s.toAll({ k: 'say', m: me.mapId(), text: x, who: w }); } : t[k] });
    v = new Proxy(g, {
      get(t: any, k, r) { switch (k) {
        case 'player': return o.b; case 'ui': return ui; case 'drive': return me.carOf(id); case 'me': case 'actor': return id; case 'hiding': return o.busy === 'hide' ? {} : null; case 'busy': return o.busy === 'talk'; case 'digging': return false;
        case 'save': if (of !== me.s.camp) { of = me.s.camp; sv = saveView(of, () => id); } return sv; case 'form': { const f = String((o.b as any).lk || '').split('|')[4]; return f ? { id: f } : null; }
        case 'addMoney': return (n: number) => say({ k: 'gift', d: { money: n } }); case 'remote': return (w: string, d: any) => me.remote(id, w, d); case 'runScript': return () => Promise.resolve(); }
        return k in over ? over[k] : Reflect.get(t, k, r); },
      set(t: any, k, x) { if (k === 'copSeq') t[k] = x; else over[k] = x; return true; },
    }) as Game; this.views.set(id, v); return v;
  }
  private remote(id: string, w: string, d: any) { if (w === 'fight') { const l = this.holds.get(id) || []; l.push(...d.ids); this.holds.set(id, l); } this.s.send(id, { k: 'do', w, ...(d || {}) }); }
  /** whom the police are after: the nearest one, and they don't change their minds all the time */
  /** whoever did it: they go after him first (after a few seconds, after whoever is closest) */
  hunt(id: string) { if (this.host) { this.preyId = id; this.preyT = this.at + 12; } }
  prey(frozen: boolean): Game | null {
    const g = this.g, C: { id: string; x: number; y: number }[] = []; const p = g.bodies[g.me]; if (!frozen && g.scene === 'world') C.push({ id: this.s.me, x: p.px, y: p.py }); for (const o of this.others.values()) if (o.here && !['talk', 'menu', 'fight', 'ride'].includes(o.busy)) C.push({ id: o.id, x: o.b.px, y: o.b.py });
    const W = [{ w: g.world, x: 0, y: 0 }, ...near(g).map(n => ({ w: n.w, x: n.dx * T, y: n.dy * T }))], cops = W.flatMap(q => q.w.ents.filter(e => e.id.startsWith('cop')).map(e => [e.px + q.x, e.py + q.y]));
    if (g.wanted >= 1 && [...[...this.others.values()].filter(o => o.here && (o.busy === 'talk' || o.busy === 'fight')).map(o => o.b as any), ...(frozen || g.scene === 'brawl' ? [g.bodies[g.me]] : [])].some(b => b && cops.some(e => Math.hypot(e[0] - b.px, e[1] - b.py) < 48))) return null;   // a cop has one of us by the collar: the others don't get their stars wiped meanwhile
    if (!C.length) return g.wanted >= 1 && !g.world.def.indoor ? null : g; if (this.at - this.preyT > 0.6 || !C.some(c => c.id === this.preyId)) { this.preyT = this.at; const E = [...cops, ...W.flatMap(q => (q.w.vehicles as any[]).filter(v => v.pursuit).map(v => [v.x + q.x, v.y + q.y]))], far = (c: any) => (E.length ? Math.min(...E.map(e => Math.hypot(e[0] - c.x, e[1] - c.y))) : 0) * (c.id === this.preyId ? 0.7 : 1); const q = C.map(c => [far(c), c.id] as [number, string]).sort((a, b) => a[0] - b[0]); this.preyId = E.length || !C.some(c => c.id === this.preyId) ? q[0][1] : this.preyId; }
    return this.preyId === this.s.me ? g : this.view(this.preyId);
  }
  /** the police work in the area of whoever they're after */
  police(q: Game, dt: number) {
    const g = this.g, id = q === g ? this.mapId() : this.others.get(q.me)?.map || this.mapId(), l = g.law.last; if (l && l.map !== id) { const o = between(g.maps, l.map, id); if (o) g.law.last = { x: l.x - o.dx, y: l.y - o.dy, map: id }; }
    (g.law as any).on = id; this.at_(id, () => g.law.tick(q, dt));
  }
  /** after the opening film everybody is in the same flat, even if somebody is still watching */
  async home() { const g = this.g; await g.fadeTo(1); if (this.guest || this.late) { this.late = null; this.arrive('home', 1, 3, 'down', this.s.hostId || ''); g.ui.location(g.world.def.name); if ([...this.others.values()].some(o => !o.map)) g.ui.toast('THE OTHERS ARE STILL WATCHING THE FILM'); await g.fadeTo(0); } }

  // ---------------------------------------------------------------- going somewhere together
  /** somebody at this PC walks through a door or off the edge of the map. Resolves when the group has moved (true) or not (false) */
  leave(map: string, x: number, y: number, dir: Dir): Promise<boolean> { return new Promise(res => { if (!this.g.maps[map]) { res(false); return; } this.waits.push(res); this.go = { map, x, y, dir, who: this.s.me }; }); }   // everybody goes his own way
  private done(ok: boolean) { const w = this.waits; this.waits = []; for (const f of w) f(ok); }
  /** somebody's story moved him to another map: everybody follows */
  /** a friend in the same place is already listening to this: where he is in it now (null = nobody is) */
  hears(k: number, /** only somebody I go by: the host, or whoever's before me in the list */ lead = false): number | null { let r: number | null = null; if (lead && this.host) return r; for (const o of this.others.values()) if ((!lead || o.id === this.s.hostId || o.id < this.s.me) && o.mu && o.mu[0] === k && o.map === this.mapId() && this.at - o.last < 1.5) r = Math.max(r ?? 0, o.mu[1] + this.at - (o.muAt || this.at)); return r; }
  moved(map: string, x: number, y: number, dir: Dir) {
    this.loadingMap = false;
    if (this.quiet || this.g.cine || !this.entered) return; this.leaving = null; const d = { map, x, y, dir, who: this.s.me };
    void d; if (this.host) { this.told.clear(); this.fullT = 0; this.rows.clear(); } else { this.flush(); this.settle(); }
  }
  private follow() {
    const g = this.g, to = this.go!; this.go = null; this.leaving = null; if (to.map === this.mapId() && !this.waits.length) return; const mine = this.waits.length > 0, L = this.s.camp.founders.map(f => f.id), nth = to.who === this.s.me ? 0 : 1 + L.filter(q => q !== to.who).indexOf(this.s.me), car = !g.maps[to.map]?.indoor ? g.drive : null, load = async () => { await g.fadeTo(1); const w = g.world as any; if (car) { w.vehicles = w.vehicles.filter((v: any) => v !== car); if (this.host) this.went('v', this.mapId(), to.map, car.id, 100000 + this.tmp + 1); else if (this.S.pic && car.id > 0) this.s.toHost({ k: 'vdel', id: car.id }); } if (this.host) { if (!g.maps[to.map]?.indoor) w.vehicles = w.vehicles.filter((v: any) => !v.by); else for (const v of w.vehicles) if (v.by) { v.by = null; v.rider = null; v.speed = 0; } } this.arrive(to.map, to.x, to.y, to.dir, to.who); if (car) { car.id = -(++this.tmp); if (this.host) car.id = 100000 + this.tmp; g.parkAt(car, to.x, to.y, to.dir, nth); } await g.fadeTo(0); g.ui.location(g.world.def.name); };
    if (g.drive) { g.drive.speed = 0; if (!car) { g.drive.rider = null; this.left_(g.drive); g.drive = null; g.player.hidden = false; } else g.drive = null; } if (g.riding && g.maps[to.map]?.indoor) g.riding = null;
    if (mine) { void load().then(() => this.done(true)); return; }   // the door I walked through is waiting for this
    this.free(); if (g.busy) { void load(); } else void g.runScript(load);
  }
  /** close whatever menu or conversation is open: we're leaving */
  private free() { const g = this.g; g.pause?.close(); const s = g.ui.say, c = g.ui.choice; if (this.talking) return; if (c) { g.ui.choice = null; c.resolve(c.cancel >= 0 ? c.cancel : c.opts.length - 1); } if (s) { g.ui.say = null; s.resolve(); } (g as any).hiding && g.unhide(true); }
  /** the film that's running came from somebody else: it isn't passed on, or it would go round for ever */
  private shown = false;
  playFilm(n: number) { if (this.shown) return; this.s.toAll({ k: 'film', n }); }
  /** what is said in my scene, as a subtitle for the others */
  /** somebody in the street says something about me, and it isn't a scene: whoever is near hears it */
  heard(text: string, who: string) { this.s.toAll({ k: 'say', m: this.mapId(), text: text.slice(0, 300), who, s: 1 }); }
  said(text: string, who?: string) { if (this.talking && !this.g.cine) this.s.toAll({ k: 'say', m: this.mapId(), text: text.slice(0, 300), who, s: this.small ? 1 : 0 }); }
  /** the hero of the story is whoever is playing the scene: Mars gets the player's name */
  names(text: string) { const n = this.myName; return text.replace(/\bMars\b/g, n).replace(/\bMARS\b/g, n.toUpperCase()); }

  // ---------------------------------------------------------------- messages
  private hear(from: string, d: any) {
    if (!d || typeof d !== 'object') return; const g = this.g, h = from === this.s.hostId; if (typeof d.k === 'string' && d.k[0] === 'f' && d.k.length === 2 && this.fights.hear(from, d)) return;
    if (this.host && d.A && LOCAL.has(d.k) && d.A !== this.mapId() && !(g as any).elsewhere) { const n = near(g).find(q => q.id === d.A); if (n) { asIf(g, n, () => this.hear(from, d)); return; } if (!ANYWAY.has(d.k)) return; }   // it's about an area next door, or about one I'm nowhere near
    switch (d.k) {
      case 'p': { const o = this.others.get(from); if (!o) return; o.last = this.at; o.mu = d.mu || null; o.muAt = this.at; if (d.mu && d.mu[0] === LOSING_WHOLE && d.m === 'mountain' && this.mapId() === 'mountain') score.moment('losing', 'mountain', 18000, d.mu[1]);   // the stone sings for everybody who's standing around
 if (d.m && d.m !== o.map) { glog(`online: ${o.name} is in ${d.m}`); if (o.map && !between(g.maps, o.map, d.m)) o.tr = new Track(); if (g.riding === from && d.m !== this.mapId() && (apart() || d.ap || !between(g.maps, this.mapId(), d.m)) && !this.go && !g.cine && g.maps[d.m]) this.go = { map: d.m, x: Math.round(d.x / T), y: Math.round(d.y / T), dir: DIRS[d.d] || 'down', who: from }; }   // a passenger goes where the car goes
        o.map = d.m; o.busy = d.b || ''; o.ac = Array.isArray(d.ac) ? [String(d.ac[0]), String(d.ac[1]), +d.ac[2] || 0] : null; o.aw = !!d.aw; (o.b as any).yoga = d.yo ? +d.yo[0] || 0 : 0; (o.b as any).wob = d.yo ? +d.yo[1] || 0 : 0; o.job = !!d.w; o.goal = d.q || null; if (o.job && this.host && this.off.has(from)) { this.off.delete(from); this.s.send(from, { k: 'nojob' }); } o.clock.see(d.t); o.sits = !!d.sb; if (h && Number.isFinite(d.T) && (!this.said_ || d.t > this.said_.t)) this.said_ = { T: d.T, t: d.t, r: d.Tr === FLIES ? FLIES : 1, c: o.clock }; { const O = this.org(d.m); o.tr.push(d.t, d.x + O.x, d.y + O.y); } if (h && Array.isArray(d.R)) this.runs = new Set(d.R.map(String)); const b = o.b; b.dir = DIRS[d.d] || 'down'; b.z = b.zFrom = d.z || 0; b.flyN = d.f; b.flying = !!d.f; if (d.a !== undefined) { b.faceA = d.a; b.faceDir = b.dir; } else b.faceA = undefined; b.gait = d.v === 2 ? 'run' : ''; b.steps = d.v || 0; if (d.j) { b.jumpT = d.j[0]; b.jumpDur = d.j[1]; b.jumpH = d.j[2]; } if (d.r) { b.rollT = d.r[0]; b.rollDur = d.r[1]; } b.downT = d.dn || 0; if (d.u) { b.punchT = d.u[0]; b.punchD = d.u[1]; b.punchC = d.u[2]; } { const q = Array.isArray(d.sk) ? d.sk : null; b.skate = q ? 1 : 0; if (q) { b.pushT = +q[0] || 0; if (+q[1]) { b.flipK = +q[1]; b.flipT = +q[2] || 0; b.flipD = +q[3] || 0.4; } b.deck = +q[4] || 0; } } if (d.kk) { b.kickT = d.kk[0]; b.kickD = d.kk[1]; } b.arm = typeof d.ar === 'string' ? d.ar : ''; b.armT = b.arm ? 1 : 0; if (d.ct) { b.castI = d.ct[0]; b.castT = d.ct[1]; b.castD = d.ct[2]; if (b.castN !== d.ct[3]) { b.castN = d.ct[3]; if (o.here) friendArt(g, b, b.arm, b.castI); } } if (d.sm) { b.smokeT = d.sm[0]; b.smokeKind = String(d.sm[1]); b.smokeBong = !!d.sm[2]; }
        b.emote = d.e ? (b.emote?.id === d.e[0] ? b.emote : { id: d.e[0], t: d.e[1], dur: d.e[2] }) : null; b.sitK = d.s ? d.s[0] : 0; b.sitPose = d.s ? d.s[1] : 0; b.sitUp = d.s ? !!d.s[2] : false; o.seat = d.s && d.s.length > 3 ? [d.s[3], d.s[4]] : null; b.seatSide = d.s?.[5] || 0; b.climbing = !!d.c; b.prop = d.pr ? { k: d.pr } : null; b.lie = d.li || 0; b.blanket = d.bl || ''; b.crumple = d.o || 0; o.hid = !!d.h; if (b.lk !== d.l) { b.lk = d.l; const q = String(d.l).split('|'); b.glow = readGlow(q[8]); b.sling = WEAPONS[q[10]]?.arts ? q[10] : ''; b.look = g.dress({ outfit: q[1], acc: q[2], shoes: q[3], eyes: q[5] || '', face: q[6] || '', skin: q[7] || '', cloak: q[9] || '', head: q[11] || '', back: q[12] || '', pants: q[13] || '' }, +q[0] || 0, q[4]); } return; }
      case 'w': if (h && this.guest && this.entered && !g.cine) this.at_(String(d.m), () => {
        const S = this.S; if (!S.pic) { if (!S.wait || !d.on || (!(g as any).elsewhere && this.tied())) return; const D = (g as any).elsewhere ? null : g.drive as any, l = S.who; S.wait = 0; S.who = []; S.pic = true; this.switchT = this.at; this.empty(); S.dead.clear(); S.deadC.clear(); S.knSent = new Set(g.world.knocked.keys()); if (D) { D.mine = false; g.world.vehicles = [D]; } this.meet(l); glog(`online: the host runs ${d.m} now`); }   // he has it: his people and cars from here on, and they stand where mine stood
        this.see(d); }); return;
      case 'mv': if (h && this.guest && this.entered) this.moved_(d); return;
      case 'who': if (h && this.guest) this.at_(String(d.m), () => { if (this.S.pic) this.meet(d.l); else if (this.S.wait) this.S.who.push(...d.l); }); return;
      case 'who?': if (this.host) { this.told.clear(); this.fullT = 0; } return;
      case 'mine': { if (!this.host || !Array.isArray(d.ops) || this.undone.has(from)) return;   // (his scene was called off: he starts again from the save)
 const ops = (d.ops as Op[]).filter(o => Array.isArray(o?.[0]) && ((o[0][0] === 'players' && o[0][1] === from) || (o[0][0] === 'shared' && o[0][1] === 'flags' && o[0].length === 3)));
        if (this.lock?.who === from) for (const o of ops) { const k = o[0].join('/'); if (this.lock.undo.has(k)) continue; let q: any = this.s.camp; for (const p of o[0]) q = q?.[p]; this.lock.undo.set(k, q === undefined ? [o[0]] : [o[0], JSON.parse(JSON.stringify(q))]); }
        apply(this.s.camp, ops); if (this.base) apply(this.base, JSON.parse(JSON.stringify(ops))); this.s.send(from, { k: 'ok', n: d.n }); return; }
      case 'ok': if (h) for (const [k, n] of this.pend) if (n <= d.n) this.pend.delete(k); return;
      case 'lock?': { if (!this.host) return; if (d.again) {   // he was in the middle of something when the host changed, or when he lost us for a moment
          const l = (Array.isArray(d.ids) ? d.ids : []).map(String), gone = this.undone.has(from); if (!d.free && (gone || (this.lock && this.lock.who !== from))) { this.s.send(from, { k: 'over' }); return; }
          if (!d.free && !this.lock) this.lock = { who: from, t: this.at, undo: new Map() }; this.holds.set(from, l); for (const e of g.world.ents as any[]) if (l.includes(e.id)) { e.busy = true; e.moving = false; e.hidden = false; } this.s.send(from, { k: 'again' }); return;
        } if (this.undone.has(from)) { this.s.send(from, { k: 'over' }); return; } const why = this.grant(from, String(d.id || ''), !!d.free, !!d.soft); this.s.send(from, { k: 'lock', why }); return; }
      case 'lock': if (h && this.answer) { const f = this.answer; this.answer = null; if (d.why) this.deny(String(d.why).slice(0, 80)); f(!d.why); } else if (h && !d.why) this.s.toHost({ k: 'free' }); return;   // too late: I gave up waiting
      case 'again': if (h) { this.asked2 = false; this.flush(); } return;
      case 'over': if (h && this.guest && this.entered) this.over(); return;
      case 'want': if (this.host && !g.cine) this.take_(d); return;
      case 'vmove': { if (!this.host) return; const w = g.world as any, i = w.vehicles.findIndex((v: any) => v.id === d.id && v.by === from), v = w.vehicles[i], from_ = String(d.A), to = String(d.to); if (i < 0) return; w.vehicles.splice(i, 1); const n = to === this.home_ ? g.worlds[to] : near(g).find(q => q.id === to)?.w; if (n && d.keep) { v.x = d.x; v.y = d.y; v.ang = d.a; n.vehicles.push(v); } this.went('v', from_, to, v.id, v.id, from); return; }
      case 'fresh': this.undone.delete(from); return;
      case 'free': if (this.host) this.freeUp(from, true); return;
      case 'persist': if (this.host) { this.lock?.undo.clear(); this.keep(); } return;
      case 'refresh': if (this.host) g.refreshNpcs(); return;
      case 'rebuild': if (this.host) this.s.toAll({ k: 'rebuild', m: d.m, but: from }); if (d.m === this.mapId() && d.but !== this.s.me && !g.cine && !near(g).some(n => n.id === d.m)) { const f = () => { if (d.m !== this.mapId()) return; const o = g.world; delete g.worlds[d.m]; this.swap(d.m, o); }; if (g.busy || g.scene !== 'world') this.late = f; else f(); } return;
      case 'wanted': if (this.host && Math.abs(+d.n) < 9) { const c = this.s.camp.shared; c.wanted = Math.max(0, Math.min(5, (c.wanted || 0) + d.n)); if (d.n > 0) { if (this.others.get(from)?.here) this.hunt(from); g.law.alarm(this.view(from)); } } return;
      case 'time': if (this.host && d.to > this.T && d.to - this.T < 3000) { const min = d.to - this.T; this.T = +d.to; if (!this.film_) g.save.time = this.T; this.later(from, min); } return;   // two who sleep till ten at the same moment wake up at ten, not at ten the day after
      case 'later': if (h) this.later(String(d.who), +d.min || 0, true); return;
      case 'n': if (this.host) for (const r of d.l || []) { const e = g.world.ents.find(q => q.id === r[0]) as any; if (!e) continue; const l = this.holds.get(from); if (!l) continue; if (!l.includes(e.id)) l.push(e.id); e.busy = true; if (Math.hypot(r[1] - e.px, r[2] - e.py) > 0.6) { e.px = r[1]; e.py = r[2]; e.x = e.fx = Math.round(r[1] / T); e.y = e.fy = Math.round(r[2] / T); e.moving = false; } if (!e.seat) e.dir = DIRS[r[3]] || e.dir; e.hidden = !!r[4]; if (r[6]) { e.bubble = r[6][0]; e.bubbleT = r[6][1]; } const x = r[7] || {}; e.lentT = this.at + 1; if (x.f !== undefined) { e.faceA = x.f; e.faceDir = e.dir; } e.emote = x.e ? { id: String(x.e[0]), t: +x.e[1] || 0, dur: +x.e[2] || 1 } : null; e.prop = x.p ? { k: String(x.p) } : null; e.lie = x.l || 0; e.blanket = x.k || ''; } return;
      case 'gift': if (this.host) this.absent(d.d); this.got(d.d); return;
      case 'hurry': if (h) this.hurry(String(d.who)); return;
      case 'drv': { if (!this.host) return; const v = g.world.vehicles.find(q => q.id === d.id) as any; if (!v) { if (d.on) this.s.send(from, { k: 'nov', id: d.id }); return; } v.ghost = false; if (d.on) { v.by = from; v.stolen = true; v.rider = v.kind === 'car' ? null : this.others.get(from)?.b.look; this.tr.delete('v' + v.id); } else { v.by = null; v.rider = null; v.speed = 0; v.x = d.x; v.y = d.y; v.ang = d.a; this.tr.delete('v' + v.id); } return; }
      case 'dv': if (this.host) for (const r of d.l) { const v = g.world.vehicles.find(q => q.id === r[0]) as any; if (!v || v === g.drive) continue; if (!r[5]) { if (!v.by && !v.ai) { v.x = r[1]; v.y = r[2]; v.ang = r[3]; } continue; } if (v.by !== from) continue; let q = this.tr.get('v' + v.id); if (!q) this.tr.set('v' + v.id, q = new Track()); q.push(d.t, r[1], r[2], r[3]); v.speed = r[4]; } return;
      case 'vnew': if (this.host) this.births.push({ from, d, t: this.at }); return;
      case 'vid': if (h) { let done = false; this.each(() => { if (done || !this.vids.has(d.tmp)) return; done = true; const v = this.vids.get(d.tmp) as any; const old = this.vids.get(d.id); this.vids.delete(d.tmp); if (old) this.tr.delete('v' + d.id); v.id = d.id; this.vids.set(d.id, v); this.listCars(); if (v === g.drive) this.s.toHost({ k: 'drv', id: v.id, on: 1 }); else if (!v.ai) this.left_(v); }); if (!done) this.s.toHost({ k: 'vdel', id: d.id }); } return;
      case 'nojob': if (h) this.quitJob(); return;
      case 'nov': if (h) this.each(() => { const v = this.vids.get(d.id); if (v) { this.vids.delete(d.id); this.known.delete(v); } }); return;   // he doesn't know my car: tell him about it from the start
      case 'vdel': if (this.host) this.each(() => { g.world.vehicles = g.world.vehicles.filter(v => v.id !== d.id || v === g.drive); }); return;
      case 'jack': if (this.host) { const W = g.world, i = W.cars.findIndex(c => c.id === d.id); if (i >= 0) { const c = W.cars[i] as any; W.cars.splice(i, 1); if (!g.cine && this.others.has(from)) dragged(this.view(from), { x: c.x, y: c.y, w: c.w, h: c.h, ang: c.ang, dir: c.dir }, !!c.police); } } return;
      case 'carhit': if (this.host && !g.cine && this.others.has(from)) { const c = g.world.cars.find(c => c.id === d.id); if (c) hitCar(this.view(from), c); } return;
      case 'bowl': if (this.host && !g.cine) { const e = g.world.ents.find(e => e.id === d.id) as any; if (e && !e.hidden && e.def?.ped !== undefined) runOver(this.view(from), e, +d.a || 0, Math.min(200, +d.i || 80)); } return;
      case 'crash': if (this.host && !g.cine && this.others.has(from)) { const c = g.world.cars.find(c => c.id === d.id); if (c) crash(this.view(from), c, Math.min(200, +d.i || 80)); } return;
      case 'honk': if (this.host) { const c = g.world.cars.find(q => q.id === d.id) as any; if (c) { c.stopT = Math.max(c.stopT || 0, 1.5); c.honkT = 1.6; } } return;
      case 'vanish': if (this.host) { const W = g.world, i = W.ents.findIndex(e => e.id === d.id && ((e.def as any)?.ped !== undefined || e.id.startsWith('cop'))); if (i >= 0) W.ents.splice(i, 1); } return;
      case 'drop': if (this.host && valid(d.d)) { const L = dropsOf(g); if (!L.some(q => q.id === d.d.id) && L.length < 150) { L.push({ id: d.d.id, m: d.d.m, x: +d.d.x, y: +d.d.y, k: d.d.k, key: d.d.key }); this.keep(); } } return;
      case 'take': if (this.host) { const L = dropsOf(g), i = L.findIndex(q => q.id === d.id); if (i < 0) { this.s.send(from, { k: 'toast', t: 'SOMEBODY WAS FASTER' }); return; } const q = L.splice(i, 1)[0]; this.keep(); this.s.send(from, { k: 'gift', d: q.k === 'g' ? { gear: [q.key] } : { items: { [q.key]: 1 } }, me: 1 }); glog(`drop: ${this.nameOf(from)} took ${q.key}`); } return;
      case 'ch': this.at_(String(d.m), () => this.chairs.hear(d)); return;
      case 'ch?': this.at_(String(d.m), () => this.chairs.answer(from, d)); return;
      case 'kn': if (this.host) for (const [k, a] of d.l) { const w = g.world; if (!w.knocked.has(k)) { w.knocked.set(k, a); w.solid[k] = 0; w.low[k] = 0; w.perch[k] = 0; } } return;
      case 'hit': { if (!this.host || g.cine) return; const e = g.world.ents.find(q => q.id === d.id) as any, o = this.others.get(from); if (!e || e.hidden || !o || (e.busy && !(e.panic > 0)) || Math.hypot(e.px - o.b.px, e.py - o.b.py) > (d.w ? 230 : 60)) return; (o.b as any).punchC = d.c; hitPerson(this.view(from), e, d.a, !!d.w); return; }
      case 'daze': { if (!this.host || g.cine) return; const e = g.world.ents.find(q => q.id === d.id) as any, o = this.others.get(from); if (e && !e.hidden && o && Math.hypot(e.px - o.b.px, e.py - o.b.py) < 230) daze(this.view(from), e, d.w === 'trip' ? 'trip' : 'haze'); return; }
      case 'toast': g.ui.toast(String(d.t).slice(0, 80)); return;
      case 'do': if (h) this.obey(d); return;
      case 'fought': if (this.host) this.fought(from, d); return;
      case 'trip': HOOKS.tripMsg?.(g, d); return;
      case 'chapter': this.chapter(String(d.a), String(d.b)); return;
      case 'leaving': if (h) { this.leaving = { who: d.who, map: d.map, x: d.x, y: d.y, dir: d.dir, end: this.at + d.s }; if (d.s > 1 && d.who !== this.s.me) sfx.play('talk'); } return;
      case 'no': if (h) { g.ui.toast(String(d.why).slice(0, 60)); this.done(false); } return;
      case 'film': this.film = d.n; return;
      case 'sc': this.onScene(from, d); return;
      case 'intro': { const m = MISSIONS.find(q => q.key === d.key); if (m && !g.cine) this.chapter('NEW MISSION', m.title.toUpperCase()); return; }
      case 'say': if (!g.cine && (d.m === this.mapId() || (this.others.get(from)?.here && Math.hypot(this.others.get(from)!.b.px - g.player.px, this.others.get(from)!.b.py - g.player.py) < 14 * T))) { if (d.k === 'say' && !g.ui.active && (d.s || !this.idleHere)) g.ui.bark(d.who || this.nameOf(from), d.text); (HOOKS as any).line?.(g, d.text, d.who, from); } return;
    }
  }
  /** a fight with people from the street is over: they're back, and they remember */
  private fought(from: string, d: any) { const g = this.g; const l = this.holds.get(from) || []; this.holds.set(from, l.filter(id => !d.ids.includes(id))); const E: Ent[] = []; for (const [id, x, y] of d.at) { const e = g.world.ents.find(q => q.id === id) as any; if (!e) continue; e.hidden = false; e.moving = false; const tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx >= 0 && ty >= 0 && tx < g.world.w && ty < g.world.h && !g.world.solid[ty * g.world.w + tx]) { e.x = e.fx = tx; e.y = e.fy = ty; e.px = tx * T; e.py = ty * T; } E.push(e); } after(E, d.r, from === this.s.me ? g : this.others.has(from) ? this.view(from) : undefined); }
  /** the host tells me what the street does to me */
  private obey(d: any) {
    const g = this.g; if (d.w === 'ram') { if (g.drive) g.drive.speed *= 0.55; g.shakeT = 0.2; sfx.play('hit'); return; }
    if (d.w === 'busted') { if (g.drive) void g.runScript(() => busted(g), 'must'); return; }
    if (d.w === 'lid') { const c = g.world.ents.find(e => e.id === d.id); if (g.hiding && c && !g.busy) { g.unhide(true); void g.runScript(async () => { await g.say('(The lid lifts. A flashlight. A mustache.)'); await g.say('Well, well. Taking out the trash?', 'Police'); await g.trainerEncounter(c); }, 'must', c); } return; }
    if (d.w !== 'fight') return; const ents = (d.ids as string[]).map(id => g.world.ents.find(e => e.id === id)).filter(Boolean) as Ent[], done = (r: string) => { const q = { k: 'fought', ids: d.ids, r, at: ents.map(e => [e.id, r1(e.px + 8), r1(e.py + 8)]) }; if (this.host) this.fought(this.s.me, q); else this.s.toHost(q); for (const e of ents) { this.mineEnts.delete(e); (e as any).holdT = this.at + 0.4; } };
    if (ents.length < d.ids.length && (d.n || 0) < 12) { (g as any).jackFight = true; void g.wait(0.1).then(() => this.obey({ ...d, n: (d.n || 0) + 1 })); return; }   // somebody who only just turned up: his picture is still on its way
    if (g.scene !== 'world' || !ents.length) { done('run'); return; } (g as any).jackFight = true; for (const e of ents) this.drive(e);
    whenFree(g, () => void g.runScript(async () => { let r = 'run'; try { await g.wait(0.3); if (g.drive) g.exitVehicle(); r = await g.startBattle((d.team as [string, number][]).slice(0, ents.length), undefined, 0, ents, { street: true }); } finally { done(r); } }), () => done('run'));
  }
  /** what I only half did never happened: the save goes back to before my scene (the others' own things stay) */
  private rollback() { const b = this.base, c = this.s.camp; if (!b || !this.host || !this.talking) return; c.players[this.s.me] = b.players[this.s.me]; c.shared.flags = b.shared.flags; this.base = null; }
  /** out. quick = the window is closing: there's no time left for anything */
  close(quick = false) { if (this.left) return; this.left = true; this.g.ui.mirror = null; this.g.ui.chapter = this.chapter; if (this.host && this.entered) { this.rollback(); this.keep(); const l = this.s.online().filter(id => id !== this.s.me); if (l.length > 1) this.s.handOver(this.s.ranking().find(id => l.includes(id)) || l[0]); } this.s.close(quick); this.done(false); }

  // ---------------------------------------------------------------- on the screen
  hud(hi: Hi, W: number, H: number) {
    // somebody's line is bad: say so, or it looks as if the game is
    { const L = [...this.others.values()].filter(o => o.map && this.s.online().includes(o.id) && (this.at - o.last > 1.5 || o.clock.delay > 0.3)); if (L.length) this.weakT = Math.min(3, this.weakT + 0.05); else this.weakT = Math.max(0, this.weakT - 0.02); if (this.weakT > 1.5 && L.length) hi.text(W / 2, 30, `Weak connection: ${L.map(o => o.name).join(', ')}`, UI_C.accent, 's', 'center', undefined, undefined, 700); }
    const l = this.leaving; if (l && l.end - this.at > 0.2) { const n = Math.ceil(l.end - this.at), t = l.who === this.s.me ? `Leaving for ${this.title(l.map)} in ${n}` : `${this.nameOf(l.who)} is leaving for ${this.title(l.map)}: ${n}`, w = Hi.width(t, 's', 800) + 14; panel(hi, W / 2 - w / 2, 36, w, 11, { fill: 'rgba(12,14,17,0.86)', glow: UI_C.accent }); hi.text(W / 2, 38.6, t, UI_C.text, 's', 'center', undefined, undefined, 800); }
    void H;
  }
  private title(map: string) { const n = this.g.maps[map]?.name || map; return n.toLowerCase().replace(/(^|[\s-])\p{L}/gu, c => c.toUpperCase()).replace(/\bMc\b/g, 'MC'); }
  waiting(hi: Hi, W: number, H: number) {
    hi.vec(c => { c.fillStyle = 'rgba(9,11,14,0.86)'; c.fillRect(0, 0, W, H); const l = c.createLinearGradient(0, 0, W, 0); l.addColorStop(0.2, 'rgba(255,122,31,0)'); l.addColorStop(0.5, UI_C.accent); l.addColorStop(0.8, 'rgba(255,122,31,0)'); c.fillStyle = l; c.fillRect(0, H / 2 - 8.4, W, 0.7); const k = (performance.now() / 1000) % 1.8 / 1.8; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.25 + 0.75 * Math.max(0, 1 - Math.abs(k * 4 - i - 0.5)); c.fillStyle = UI_C.accent; c.fillRect(W / 2 - 7 + i * 6, H / 2 - 32, 3, 3); } c.globalAlpha = 1; }); const miss = this.s.missing().map(f => f.name), one = this.s.online().length < 2, t = one ? `Waiting for ${miss.length > 1 ? miss.slice(0, -1).join(', ') + ' or ' + miss[miss.length - 1] : miss[0]}` : 'Finding the best connection';
    hi.text(W / 2, H / 2 - 22, t, UI_C.text, 'b', 'center', undefined, W - 20, 900); const p = one ? 'The world stands still until two of you are here. Everything is saved.' : 'Whoever has the steadiest line runs the game for all of you. One moment.'; wrapW(p, 150, 'd', 500).forEach((q, i) => hi.text(W / 2, H / 2 - 4 + i * 7.4, q, UI_C.dim, 'd', 'center', undefined, undefined, 500));
    const bad = [...this.s.refused].filter(([id]) => this.s.camp.founders.some(f => f.id === id)).map(([id, why]) => why === 'other-version' ? `${this.nameOf(id)} has a different version of the game. You both need the newest one.` : why === 'other-campaign' ? `${this.nameOf(id)} opened a different campaign.` : ''); bad.filter(Boolean).forEach((q, i) => hi.text(W / 2, H / 2 + 14 + i * 7, q, UI_C.red, 's', 'center', undefined, W - 20, 600));
    if (one) hi.text(W / 2, H / 2 + 30, 'Looking for them. Press {menu} for other ways to connect', UI_C.accent, 's', 'center', undefined, undefined, 800);
  }
  /** Enter or Start on the waiting screen */
  wantsInvite() { return this.entered && this.stopped && this.s.online().length < 2 && (input.hit('start') || input.hit('a')); }
}
export type { Campaign };
