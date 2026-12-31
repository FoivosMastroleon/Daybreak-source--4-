// A co-op session: who is here, who hosts, and keeping everybody's save the same.
//
// The rules (they are what makes it impossible for a campaign to split in two):
//  1. Only founders get in.
//  2. To become host you need the agreement of 2 founders, counting yourself. Each founder agrees once per term, only to somebody
//     whose save is at least as new as their own, and not while they can still hear a host.
//  3. A change is committed when 2 founders have it on their disk.
//  4. The world only runs while 2 founders are connected.
//  5. Whoever has the best connection asks first (line.ts), so he's the one who gets it. Nobody asks before everybody names the same one. If his save is older than somebody else's, that one
//     hosts for a moment, brings him up to date and hands it over. The same when a line goes bad later on.
// Any two pairs out of 2 or 3 founders have a person in common, so a new host always knows about every committed change.
import { Campaign, Differ, Head, MIN_ONLINE, Op, apply, copy, isFounder, newer, sameCampaign } from './campaign';
import type { Transport } from './wire';
import type { Store } from './store';
import { Lines, Report } from './line';

export const PROTO = 2;
const BEAT = 1, QUIET = 5, ASK_AGAIN = 2, RESEND = 1.5;
/** seconds: how long the lines are tried out before the first host is chosen (at most; two who have no line of their own after DETOUR are judged by the way round), how often a ping goes out then and later, how long somebody
 *  else has to be clearly better before the hosting moves to him, and how long it stays there at least */
/** ... and how much later than me the best of us may notice that the host is gone */
const LATE = 2;
const PROBE = 2, PROBE_MAX = 9, DETOUR = 6, PING_FAST = 0.1, PING = 0.5, WORSE = 15, STAY = 90;
export type Refusal = 'not-a-founder' | 'other-campaign' | 'other-version';
type Msg =
  | { t: 'hi'; proto: number; build: string; camp: string; founders: string; created: number; head: Head; back?: boolean }
  | { t: 'no'; why: Refusal }
  | { t: 'ask'; term: number; head: Head; moved?: boolean }
  | { t: 'yes'; term: number }
  | { t: 'nah'; term: number; newer: boolean }
  | { t: 'beat'; term: number; head: Head; done: Head }
  | { t: 'all'; term: number; camp: Campaign }
  | { t: 'ops'; term: number; rev: number; ops: Op[] }
  | { t: 'have'; head: Head }
  | { t: 'lost'; head: Head }
  | { t: 'your-turn'; term: number }
  | { t: 'hey' }
  | { t: 'ping'; n: number; s: number }
  | { t: 'pong'; s: number }
  | { t: 'net'; l: Record<string, Report>; b: string | null }
  | { t: 'app'; d: any };
interface Peer { up: boolean; ok: boolean; heard: number; head: Head; sentAll: number }

export class Session {
  role: 'waiting' | 'asking' | 'host' | 'guest' = 'waiting';
  hostId: string | null = null;
  camp: Campaign;
  voted: number;
  /** the newest change that 2 founders have on their disks */
  done: Head;
  refused = new Map<string, Refusal>();
  onChange: () => void = () => {};
  /** the campaign was replaced (joined, or a new host's version): rebuild the world from it */
  onLoad: () => void = () => {};
  /** my copy is about to be replaced by the host's */
  onBefore: () => void = () => {};
  /** some values changed */
  onOps: (ops: Op[]) => void = () => {};
  onApp: (from: string, d: any) => void = () => {};
  /** a value the player at this PC has just changed himself: the host's older one must not overwrite it */
  keepOwn: (op: Op) => boolean = () => false;
  /** somebody connected who isn't in a session yet (the lobby) */
  onStray: (from: string, m: any) => void = () => {};
  /** the exact time (tick() only comes once a frame) */
  clock: () => number = () => this.now;
  /** the host: is this a good moment to give the hosting to somebody with a better line? */
  mayMove: () => boolean = () => true;
  lines: Lines; private pingAt = 0; private netAt = 0; private probe = -1; private bad = 0; private ledAt = -99;
  private peers = new Map<string, Peer>(); private yes = new Set<string>();
  private now = 0; private heardHost = -99; private askAt = 0; private beatAt = 0; private term = 0; private diff: Differ; private moved = false; private dead = false; private behind = 0; private kept: Head = { term: 0, rev: -1 }; private owed: Op[] = []; private top = 0;

  constructor(public net: Transport, private store: Store, camp: Campaign, voted: number, private build: string) {
    this.camp = camp; this.voted = Math.max(voted, camp.term); this.done = { term: camp.term, rev: camp.rev }; this.diff = new Differ(camp);
    this.lines = new Lines(net.self); this.lines.detour = id => this.relayed.has(id) && this.now - this.relayed.get(id)! < DETOUR; if (!isFounder(camp, net.self)) throw new Error('not-a-founder');
    this.keep(); net.onMessage = (from, d) => this.receive(from, d); net.onPeer = (id, up) => this.peer(id, up);
    for (const id of net.peers()) this.peer(id, true);
  }
  get me() { return this.net.self; }
  get head(): Head { return { term: this.camp.term, rev: this.camp.rev }; }
  get isHost() { return this.role === 'host'; }
  /** founders who are here right now, me included, in founder order */
  online() { return this.camp.founders.map(f => f.id).filter(id => id === this.me || this.alive(id)); }
  missing() { return this.camp.founders.filter(f => f.id !== this.me && !this.alive(f.id)); }
  /** may the world run? */
  get playable() { return !this.dead && (this.role === 'host' ? this.online().length >= MIN_ONLINE : this.role === 'guest' && this.now - this.heardHost < QUIET && this.camp.term === this.term); }
  private alive(id: string) { const p = this.peers.get(id); return !!p && p.up && p.ok && this.now - p.heard < QUIET; }
  /** everybody who's here, the best host first */
  ranking() { return this.lines.rank(this.online(), this.clock()); }
  /** still trying out the lines: nobody asks yet */
  private get probing() { const L = this.online(); if (L.length < MIN_ONLINE) { this.probe = -1; return true; } if (this.probe < 0) this.probe = this.now; const t = this.now - this.probe; if (t >= PROBE_MAX) return false; return t < PROBE || L.some(id => this.lines.cost(id, L, this.now) === null); }

  // ---------------------------------------------------------------- people coming and going
  private peer(id: string, up: boolean) {
    if (this.dead) return;
    if (!isFounder(this.camp, id)) { if (up) { this.refused.set(id, 'not-a-founder'); this.tell(id, { t: 'no', why: 'not-a-founder' }); } return; }
    const p = this.peers.get(id) || { up: false, ok: false, heard: this.now, head: { term: 0, rev: 0 }, sentAll: -99 }; if (up && !p.up) this.lines.fresh(id); else if (!up && p.up) this.lines.broke(id, this.clock()); p.up = up; p.ok = up && p.ok; if (up) p.heard = this.now; this.peers.set(id, p);
    if (!up && id === this.hostId && this.role === 'guest') this.heardHost = -99;   // no line to him any more, not even through somebody else: no use waiting for him
    if (up) this.hi(id); this.onChange();
  }
  private hi(id: string, back = false) { this.tell(id, { t: 'hi', proto: PROTO, build: this.build, camp: this.camp.id, founders: JSON.stringify(this.camp.founders.map(f => f.id)), created: this.camp.created, head: this.head, back }); }
  private tell(id: string, m: Msg, reliable = true) { this.net.send(id, m, reliable); }
  private all(m: Msg, reliable = true) { for (const [id, p] of this.peers) if (p.up && p.ok) this.tell(id, m, reliable); }

  private receive(from: string, m: Msg) {
    if (this.dead || !m || typeof m !== 'object') return; if ((m as any).lobby) { this.onStray(from, m); return; }
    if (!isFounder(this.camp, from)) { this.refused.set(from, 'not-a-founder'); if (m.t === 'hi') this.tell(from, { t: 'no', why: 'not-a-founder' }); return; }
    if (!this.peers.has(from)) this.peer(from, true); const p = this.peers.get(from)!;
    if (m.t === 'no') { this.refused.set(from, m.why); p.ok = false; this.onChange(); return; }
    if (m.t === 'hi') {
      const why: Refusal | null = m.proto !== PROTO || m.build !== this.build ? 'other-version' : m.camp !== this.camp.id || m.created !== this.camp.created || m.founders !== JSON.stringify(this.camp.founders.map(f => f.id)) ? 'other-campaign' : null;
      if (why) { this.refused.set(from, why); p.ok = false; this.tell(from, { t: 'no', why }); this.onChange(); return; }
      this.refused.delete(from); p.ok = true; p.up = true; p.heard = this.now; p.head = m.head; if (!m.back) this.hi(from, true);
      if (this.role === 'host') this.sendAll(from); this.onChange(); return;
    }
    if (!p.ok) { this.hi(from); return; }
    p.heard = this.now;
    if (m.t === 'ping') { this.lines.heard(from, +m.n, +m.s, this.clock()); this.tell(from, { t: 'pong', s: m.s }, false); return; } if (m.t === 'pong') { this.lines.back(from, +m.s, this.clock()); return; } if (m.t === 'net') { this.lines.told(from, m.l); this.said.set(from, typeof m.b === 'string' ? m.b : null); return; }
    switch (m.t) {
      case 'ask': {
        const hearsHost = !m.moved && (this.role === 'host' ? this.online().length >= MIN_ONLINE : this.now - this.heardHost < QUIET);
        if (m.term <= this.voted || hearsHost || newer(m.head, this.head) < 0) {
          const better = newer(m.head, this.head) < 0; this.top = Math.max(this.top, m.term); this.tell(from, { t: 'nah', term: this.voted, newer: better }); if (better && !hearsHost && this.role !== 'host') this.askAt = Math.min(this.askAt, this.now + 0.1); return;   // mine is newer: I should be asking
        }
        this.voted = m.term; if (!this.keep()) return; if (this.role !== 'guest') { this.role = 'waiting'; this.hostId = null; this.onChange(); } this.askAt = this.now + QUIET; this.tell(from, { t: 'yes', term: m.term }); return;
      }
      case 'yes': if (this.role === 'asking' && m.term === this.term) { this.yes.add(from); if (this.yes.size >= MIN_ONLINE) this.lead(); } return;
      case 'nah': this.top = Math.max(this.top, m.term); if (this.role === 'asking' && m.newer) { this.role = 'waiting'; this.askAt = this.now + ASK_AGAIN * 2; this.onChange(); } else if (this.role === 'asking') this.askAt = Math.min(this.askAt, this.now + 0.7 + this.wait(this.now)); return;   // somebody has a newer save: let them. Or he still hears the old host: he won't for long, ask again soon
      case 'beat': case 'all': case 'ops': {
        if (m.term < this.voted) { this.tell(from, { t: 'have', head: { term: this.voted, rev: -1 } }); return; }   // a host from the past
        if (m.term > this.voted) { this.voted = m.term; if (!this.keep()) return; }
        if (this.role === 'host' && m.term === this.term) return;   // can't happen: nobody else can win my term
        if (this.role !== 'guest' || this.hostId !== from) { this.role = 'guest'; this.hostId = from; this.onChange(); } this.term = m.term; this.heardHost = this.now;
        if (m.t === 'beat') { this.done = m.done; if (newer(this.head, m.head) !== 0) { if (++this.behind > 1) { this.behind = 0; this.tell(from, { t: 'lost', head: this.head }); } } else { this.behind = 0; if (newer(this.kept, this.head) < 0 && !this.keep()) return; this.tell(from, { t: 'have', head: this.kept }, false); } return; }
        if (m.t === 'all') { if (!sameCampaign(m.camp, this.camp) || (m.camp.term === this.camp.term && m.camp.rev < this.camp.rev)) return; this.onBefore(); this.replace(m.camp); if (this.keep()) this.tell(from, { t: 'have', head: this.head }); this.onLoad(); this.onChange(); return; }
        if (this.camp.term !== m.term || m.rev !== this.camp.rev + 1) { if (this.camp.term !== m.term || m.rev > this.camp.rev + 1) this.tell(from, { t: 'lost', head: this.head }); return; }
        apply(this.camp, m.ops.filter(o => !this.keepOwn(o))); this.camp.rev = m.rev; if (this.keep()) this.tell(from, { t: 'have', head: this.head }); this.onOps(m.ops); return;
      }
      case 'have': {
        if (m.head.term > this.term && m.head.rev < 0) { this.voted = Math.max(this.voted, m.head.term); this.stepDown(); return; }
        if (this.role !== 'host') return; if (newer(m.head, p.head) > 0) p.head = m.head; this.count(); return;
      }
      case 'lost': if (this.role === 'host') this.sendAll(from); return;
      case 'your-turn': if (this.role === 'guest' && from === this.hostId && m.term === this.term) { this.heardHost = -99; this.moved = true; this.ask(); } return;
      case 'app': this.onApp(from, m.d); return;
    }
  }

  // ---------------------------------------------------------------- the clock (seconds; call it every frame)
  tick(now: number) {
    if (this.dead) return; const was = this.playable; this.now = now;
    for (const [id, p] of this.peers) if (p.up && !p.ok && !this.refused.has(id) && now - p.heard > RESEND) { p.heard = now; this.hi(id); }
    if (now >= this.beatAt) { this.beatAt = now + BEAT; if (this.role === 'host') this.all({ t: 'beat', term: this.term, head: this.head, done: this.done }, false); else this.all({ t: 'hey' }, false); }   // guests keep in touch with each other too: if the host goes, they're the ones who have to agree
    this.listen(now);
    if (this.role === 'guest' && now - this.heardHost >= QUIET) { this.role = 'waiting'; this.hostId = null; this.askAt = now + 0.2 + this.wait(now) + (this.pick === this.me ? 0 : LATE); this.onChange(); }
    if ((this.role === 'waiting' || this.role === 'asking') && now >= this.askAt && this.online().length >= MIN_ONLINE && (this.chosen || this.choose(now))) this.ask();
    if (was !== this.playable) this.onChange();
  }
  /** the first host of this evening: once the lines are known, the best one asks and the others give him the time to */
  private chosen = false;
  private choose(now: number) {
    if (this.hostId) return this.chosen = true; if (this.probing) return false; const L = this.online(), agreed = L.every(id => id === this.me || this.said.get(id) === this.best(now)); if (!agreed && now - this.probe < PROBE_MAX) return false;
    this.chosen = true; const n = agreed ? this.wait(now) : this.seat(this.me) * 1.2; if (n > 0.6) { this.askAt = now + n; return false; } return true;   // no agreement in time (a line that jumps up and down): then the order of the campaign decides, that's the same for everybody
  }
  /** who should host, as I see it (I don't change my mind over a trifle, and between two who are about as good the first in the campaign it is), and what the others said */
  private pick: string | null = null; private said = new Map<string, string | null>();
  private best(now: number) {
    const L = this.online(), c = (id: string | null) => id && L.includes(id) ? this.lines.cost(id, L, now) : null, top = this.ranking()[0], t = c(top); if (t === null || L.length < MIN_ONLINE) return this.pick = null; const near = (id: string | null) => { const v = c(id); return v !== null && v <= t * 1.1 + 15; };
    const same = [this.pick, top, ...this.said.values()].filter(near) as string[]; return this.pick = same.sort((a, b) => this.seat(a) - this.seat(b))[0] ?? top;
  }
  /** how long I let others go first: the best one asks at once. Never the same for two people, so if both think it's them, that doesn't go on */
  private wait(now: number) { return (this.best(now) === this.me ? 0 : 1.2) + this.seat(this.me) * 0.3; }
  private seat(id: string) { return this.camp.founders.findIndex(f => f.id === id); }
  /** pings, and what they say. The host also watches whether somebody else has had the better line for a while */
  private relayed = new Map<string, number>();
  private listen(now: number) {
    for (const [id, p] of this.peers) { const far = p.up && this.net.how?.(id) === 'relayed'; if (far && !this.relayed.has(id)) this.relayed.set(id, now); else if (!far && this.relayed.delete(id)) this.lines.fresh(id); }   // three people: two of them reach each other through the third at first. That's his line, not theirs: it doesn't count
    const fast = !this.chosen && this.role !== 'guest' && this.role !== 'host'; if (now >= this.pingAt) { this.pingAt = now + (fast ? PING_FAST : PING); const q = this.lines.next(this.clock()); this.all({ t: 'ping', ...q }, false); }
    if (now >= this.netAt) { this.netAt = now + (fast ? 0.3 : 1); this.all({ t: 'net', l: this.lines.mine(now), b: this.best(now) }, false); if (this.role === 'host') this.weigh(now); } if (this.role === 'guest') this.chosen = this.hosted = true;
  }
  private weigh(now: number) {
    const L = this.online(), best = this.ranking()[0]; if (L.length < MIN_ONLINE || best === this.me || !this.lines.knows(best, 12)) { this.bad = 0; return; } const a = this.lines.cost(this.me, L, now), b = this.lines.cost(best, L, now); if (a === null || b === null || a < b * 1.5 + 40) { this.bad = 0; return; }   // about as good: it stays where it is
    if (!this.bad) this.bad = now; const p = this.peers.get(best)!, early = this.first && now - this.ledAt < 6; if ((!early && (now - this.bad < WORSE || now - this.ledAt < STAY)) || newer(p.head, this.head) !== 0 || !this.mayMove()) return; this.bad = 0; this.handOver(best);
  }
  /** I only host because my save was the newest */
  private first = false; private hosted = false;
  private ask() {
    const mine = Math.max(this.voted, this.camp.term, this.top) + 1; this.voted = mine; if (!this.keep()) return; this.role = 'asking'; this.hostId = null; this.term = mine; this.yes = new Set([this.me]);
    this.askAt = this.now + ASK_AGAIN + this.wait(this.now); this.all({ t: 'ask', term: mine, head: this.head, moved: this.moved }); this.moved = false; this.onChange();
  }
  /** two founders agreed: the save goes on from mine, under a new term */
  private lead() {
    this.first = !this.hosted; this.hosted = true; this.ledAt = this.now; this.bad = 0; this.chosen = true; this.role = 'host'; this.hostId = this.me; this.camp.term = this.term; this.camp.rev++; this.diff.reset(this.camp); this.owed = []; for (const p of this.peers.values()) p.sentAll = -99;
    if (!this.keep()) { this.stepDown(); return; } for (const [id, p] of this.peers) if (p.up && p.ok) this.sendAll(id); this.beatAt = 0; this.onLoad(); this.onChange();
  }
  private stepDown() { if (this.role === 'waiting') return; this.role = 'waiting'; this.hostId = null; this.askAt = this.now + 0.5 + this.wait(this.now); this.onChange(); }
  private sendAll(id: string) { const p = this.peers.get(id)!; if (this.now - p.sentAll < 0.4) return; p.sentAll = this.now; this.commit(); this.tell(id, { t: 'all', term: this.term, camp: copy(this.camp) }); }

  // ---------------------------------------------------------------- the host's changes
  /** the host calls this a few times a second: whatever changed in the campaign goes out to everybody */
  commit() {
    if (this.role !== 'host') return false; const ops = [...this.owed, ...this.diff.take(this.camp)]; this.owed = []; if (!ops.length) return false; this.camp.rev++;
    if (!this.keep()) { this.camp.rev--; this.owed = ops; return false; }   // tried again next time
    this.all({ t: 'ops', term: this.term, rev: this.camp.rev, ops }); return true;
  }
  /** the newest change that at least 2 of us have */
  private count() { const l = [this.head, ...[...this.peers.values()].filter(p => p.head.term === this.term).map(p => p.head)].sort((a, b) => newer(b, a)), q = l[MIN_ONLINE - 1]; if (q && newer(q, this.done) > 0) { this.done = q; this.onChange(); } }
  /** give the hosting to somebody else who is here */
  handOver(to: string) { if (this.role !== 'host' || !this.alive(to)) return false; this.commit(); this.tell(to, { t: 'your-turn', term: this.term }); return true; }
  /** I need the whole save once more */
  again() { if (this.hostId && this.hostId !== this.me) this.tell(this.hostId, { t: 'lost', head: this.head }); }
  private replace(c: Campaign) { this.camp = c; this.diff.reset(c); this.owed = []; }
  /** onto the disk. `kept` is what really is there: the only thing I may tell the others I have */
  private keep() { try { this.store.save({ camp: this.camp, voted: this.voted }); this.kept = this.head; return true; } catch { return false; } }

  // ---------------------------------------------------------------- everything that isn't the save (positions, dialogue, fights)
  send(to: string, d: any, reliable = true) { const p = this.peers.get(to); if (p?.up && p.ok) this.tell(to, { t: 'app', d }, reliable); }
  toHost(d: any, reliable = true) { if (this.hostId && this.hostId !== this.me) this.send(this.hostId, d, reliable); }
  toAll(d: any, reliable = true) { this.all({ t: 'app', d }, reliable); }
  close(quick = true) { if (this.dead) return; if (this.role === 'host') this.commit(); this.dead = true; if (quick) this.net.close(); else setTimeout(() => this.net.close(), 500); }
}
