// A pretend network and pretend PCs with disks, on a clock the test controls.
import type { Transport } from '../src/net/wire';
import { Store, Disk } from '../src/net/store';
import { Session } from '../src/net/session';
import { Campaign } from '../src/net/campaign';
export const rng = (s: number) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export class Hub {
  now = 100; q: { at: number; n: number; f: () => void }[] = []; n = 0; nodes = new Map<string, Node>(); cut = new Set<string>(); last = new Map<string, number>(); loss = 0; /** a line of its own, one way: 'ann>bob' */ line = new Map<string, { lag: number; jit: number; loss: number }>(); /** these two have no line of their own until then: `over` passes everything on */ way: { a: string; b: string; over: string; until: number } | null = null; sent: { from: string; to: string; m: any }[] = []; watch = false;
  constructor(public rnd: () => number, public lag = 0.08) {}
  link(a: string, b: string) { return a < b ? a + '|' + b : b + '|' + a; }
  open(a: string, b: string) { return !this.cut.has(this.link(a, b)) && !!this.nodes.get(a)?.on && !!this.nodes.get(b)?.on; }
  far(a: string, b: string) { const w = this.way; return w && this.now < w.until && this.link(a, b) === this.link(w.a, w.b) ? w.over : null; }
  at(d: number, f: () => void) { this.q.push({ at: this.now + d, n: this.n++, f }); }
  setCut(a: string, b: string, on: boolean) { const k = this.link(a, b), was = this.open(a, b); if (on) this.cut.add(k); else this.cut.delete(k); const is = this.open(a, b); if (was !== is) this.flip(a, b, is); }
  flip(a: string, b: string, up: boolean) { for (const [x, y] of [[a, b], [b, a]]) { const nd = this.nodes.get(x), g = nd?.gen; this.at(this.lag * (up ? 1 : 1 + this.rnd() * 20), () => { if (nd?.on && nd.gen === g && this.open(x, y) === up) nd.wire?.onPeer(y, up); }); } }
  send(a: string, b: string, m: any, reliable: boolean) {
    const over = this.far(a, b), hops = over ? [a + '>' + over, over + '>' + b] : [a + '>' + b];
    if (this.watch) this.sent.push({ from: a, to: b, m }); if (!this.open(a, b) || (!reliable && hops.some(h => this.rnd() < (this.line.get(h)?.loss ?? this.loss)))) return; const s = JSON.stringify(m), A = this.nodes.get(a)!, B = this.nodes.get(b)!, ga = A.gen, gb = B.gen; let t = this.now; for (const h of hops) { const L = this.line.get(h); t += L ? L.lag + L.jit * this.rnd() : this.lag * (0.5 + this.rnd()); }
    if (reliable) { const k = a + '>' + b; t = Math.max(t, (this.last.get(k) || 0) + 1e-6); this.last.set(k, t); }
    this.q.push({ at: t, n: this.n++, f: () => { if (B.on && B.gen === gb && A.gen === ga && !this.cut.has(this.link(a, b))) B.wire?.onMessage(a, JSON.parse(s)); } });
  }
  run(sec: number, each?: () => void) { const end = this.now + sec; let nextTick = this.now; while (this.now < end) { this.q.sort((x, y) => x.at - y.at || x.n - y.n); const e = this.q[0], t = Math.min(e ? e.at : 1e9, nextTick); if (t > end) { this.now = end; break; } this.now = Math.max(this.now, t); if (e && e.at <= nextTick) { this.q.shift(); e.f(); } else { for (const nd of this.nodes.values()) if (nd.on) nd.s?.tick(this.now); each?.(); nextTick = this.now + 0.1; } } }
}
export class Node {
  on = false; gen = 0; wire: Transport | null = null; s: Session | null = null; disk = new Map<string, string>(); full = false; refusedStart = '';
  constructor(public hub: Hub, public id: string, public build = '5.5') { hub.nodes.set(id, this); }
  store(camp: string) { const d: Disk = { get: k => this.disk.get(k) ?? null, set: (k, v) => { if (this.full) throw new Error('disk full'); this.disk.set(k, v); } }; return new Store(d, camp); }
  start(c?: Campaign, id = 'k') {
    const st = this.store(id), k = st.load() || (c ? { camp: JSON.parse(JSON.stringify(c)), voted: 0 } : null); if (!k) throw new Error('no save'); this.on = true; this.gen++; const h = this.hub, me = this.id;
    this.wire = { self: me, send: (to, m, r) => h.send(me, to, m, r), onMessage: () => {}, onPeer: () => {}, peers: () => [], how: id => h.far(me, id) ? 'relayed' : 'direct', close: () => this.stop() };
    this.s = new Session(this.wire, st, k.camp, k.voted, this.build); this.s.clock = () => h.now; for (const o of h.nodes.values()) if (o !== this && h.open(me, o.id)) h.flip(me, o.id, true);
  }
  stop() { if (!this.on) return; for (const o of this.hub.nodes.values()) if (o !== this && this.hub.open(this.id, o.id)) { const g = o.gen, a = this.id; this.hub.at(this.hub.rnd() * 3, () => { if (o.on && o.gen === g && !this.on) o.wire?.onPeer(a, false); }); } this.on = false; this.gen++; this.s = null; }
}
