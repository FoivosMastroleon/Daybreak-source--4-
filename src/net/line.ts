// How good is everybody's connection? Each PC pings the others, counts what comes through and tells everybody what it saw. From
// that table everybody works out the same order: who would be the best host (session.ts asks for it).
//
// Not how fast somebody's internet is, but how it behaves: how long a message takes (rtt), how unevenly it arrives (jitter), how much
// gets lost, and how often the line broke. Unevenness and loss are measured one way and only count for whoever SENT it, and of the round trips
// the shortest counts: otherwise one friend with a bad line makes everybody else look bad too, and just as bad. No network in here.
/** what one PC says about the messages it gets from somebody: there and back (ms), unevenness (ms), lost (0 to 1), broken lines */
export type Report = [rtt: number, jitter: number, loss: number, drops: number];
const KEEP = 40, FORGET = 300;

class Ear {
  private trips: number[] = []; jit = 0; private trip: number | null = null; private seen: number[] = []; private top = -1; private first = -1; drops: number[] = []; heard = 0;
  /** his ping number n, sent at his moment t, came in at my moment now */
  ping(n: number, t: number, now: number) { const d = (now - t) * 1000; if (this.trip !== null) this.jit += (Math.abs(d - this.trip) - this.jit) / 8; this.trip = d; this.heard++; if (n < this.first || this.first < 0) this.first = n; if (n > this.top) this.top = n; this.seen.push(n); if (this.seen.length > KEEP) this.seen.shift(); }
  pong(ms: number) { this.trips.push(ms); if (this.trips.length > 20) this.trips.shift(); }
  get rtt() { return this.trips.length ? Math.min(...this.trips) : -1; }
  /** of his last pings, how many never came */
  get loss() { if (this.heard < 4) return 0; const from = Math.max(this.first, this.top - KEEP + 1), n = this.top - from + 1; return Math.max(0, 1 - new Set(this.seen.filter(q => q >= from)).size / n); }
  clear() { this.trip = null; this.seen = []; this.top = this.first = -1; this.heard = 0; this.trips = []; this.jit = 0; }
}

export class Lines {
  private ears = new Map<string, Ear>(); private said = new Map<string, Record<string, Report>>(); private n = 0;
  private ear(id: string) { let e = this.ears.get(id); if (!e) this.ears.set(id, e = new Ear()); return e; }
  /** he's only reached through somebody else at the moment, and a line of his own is on its way: what we hear now says nothing about him */
  detour: (id: string) => boolean = () => false;
  constructor(private me: string) {}
  /** the next ping, for everybody */
  next(now: number) { return { n: this.n++, s: Math.round(now * 1e4) / 1e4 }; }
  heard(id: string, n: number, s: number, now: number) { if (Number.isFinite(n) && Number.isFinite(s)) this.ear(id).ping(n, s, now); }
  back(id: string, s: number, now: number) { const ms = (now - s) * 1000; if (ms >= 0 && ms < 10000) this.ear(id).pong(ms); }
  /** the line to him broke (that's remembered for five minutes), or there's a new one */
  broke(id: string, now: number) { const e = this.ear(id); e.clear(); e.drops.push(now); }
  fresh(id: string) { this.ear(id).clear(); }
  /** enough heard of him to judge? */
  knows(id: string, n = 8) { const e = this.ears.get(id); return !!e && e.heard >= n && e.rtt >= 0; }
  /** what I tell the others */
  mine(now: number): Record<string, Report> { const o: Record<string, Report> = {}; for (const [id, e] of this.ears) { if (this.detour(id) || e.heard < 12) continue; while (e.drops.length && now - e.drops[0] > FORGET) e.drops.shift(); if (e.rtt >= 0) o[id] = [Math.round(e.rtt), Math.round(e.jit * 10) / 10, Math.round(e.loss * 1000) / 1000, e.drops.length]; } return o; }
  told(id: string, l: any) { const o: Record<string, Report> = {}; for (const k in l || {}) { const r = l[k]; if (Array.isArray(r) && r.length === 4 && r.every(Number.isFinite)) o[k] = r.map(v => Math.max(0, v)) as Report; } this.said.set(id, o); }
  /** how much his friends would suffer if this one hosted: 0 is perfect. null = we don't know enough yet */
  cost(id: string, all: string[], now: number): number | null {
    const says = (who: string) => who === this.me ? this.mine(now) : this.said.get(who) || {}, L = all.filter(q => q !== id); if (!L.length) return null; let sum = 0, worst = 0;
    for (const q of L) { const out = says(q)[id]; if (!out) return null;   // what q gets from him
      const c = out[0] + 3 * out[1] + 2000 * out[2] + 60 * out[3]; sum += c; if (c > worst) worst = c; }
    return Math.round((sum / L.length + worst) / 2);
  }
  /** everybody in `all`, the best host first. Lines that are about as good count as equal: then it's the order of `all` */
  rank(all: string[], now: number): string[] { const C = new Map(all.map(id => [id, this.cost(id, all, now)])), v = (id: string) => { const c = C.get(id); return c === null || c === undefined ? 1e9 : Math.round(c / 25); }; return [...all].sort((a, b) => v(a) - v(b) || all.indexOf(a) - all.indexOf(b)); }
  text(all: string[], name: (id: string) => string, now: number) { return all.map(id => { const c = this.cost(id, all, now); return `${name(id)} ${c === null ? '?' : c}`; }).join(', '); }
}
