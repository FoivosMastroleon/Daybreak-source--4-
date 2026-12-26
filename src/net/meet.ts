// A room on the meeting point (post.ts): whoever is in it calls the others until there's a direct line to each of them.
import { Post } from './post';
import type { RtcTransport } from './rtc';
import type { Campaign } from './campaign';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // none that look alike
/** a code that can be said over the phone: 8 characters, about 40 bits, good for one evening */
export function newRoom() { let s = ''; while (s.length < 8) { const v = crypto.getRandomValues(new Uint8Array(1))[0]; if (v < 248) s += LETTERS[v % 31]; } return s.slice(0, 4) + '-' + s.slice(4); }
/** what somebody typed, or null */
export function readRoom(t: string) { const m = /(?:^|[^A-Z0-9])([A-HJKMNP-Z2-9]{4})[-\u2013 ]?([A-HJKMNP-Z2-9]{4})\s*$/.exec(' ' + t.toUpperCase().trim()); return m ? m[1] + '-' + m[2] : null; }
/** the members of a campaign share this without ever having typed it: nobody else has seen all of it */
export const roomOf = (c: Campaign) => ['campaign', c.id, c.created, ...c.founders.map(f => f.id)].join('|');

export class Meet {
  private post: Post | null = null; private timer: any; private asked = new Map<string, number>(); private born = 0; onLook: () => void = () => {};
  /** may = who is welcome here */
  constructor(private secret: string, private net: RtcTransport, private name: string, private may: (id: string) => boolean = () => true) {}
  get state() { return this.post ? this.post.state : null; }
  get awake() { return !!this.post; }
  wake() {
    if (this.post) return; const p = this.post = new Post(this.secret); this.born = Date.now(); this.asked.clear(); p.onMessage = m => void this.hear(m); p.onLook = () => { if (p.state) this.call(); this.onLook(); }; let n = 0;
    this.timer = setInterval(() => { n++; if (Date.now() - this.born < 60000 ? n % 3 === 0 : n % 8 === 0) this.call(); }, 1000);
  }
  /** everybody is here: no need to stay connected to it */
  sleep() { if (!this.post) return; clearInterval(this.timer); this.post.close(); this.post = null; }
  close() { this.sleep(); }
  private call() { void this.post?.send({ k: 'here', from: this.net.self }); }
  private async hear(m: any) {
    const p = this.post, from = m.from; if (!p || typeof from !== 'string' || from === this.net.self || from.length > 40 || !this.may(from) || (m.to && m.to !== this.net.self) || this.net.how(from) === 'direct') return;
    if (m.k === 'here') {   // the one with the smaller id makes the offer, so there's only one
      if (this.net.self > from) { if (Date.now() - (this.asked.get('hi' + from) || 0) > 2500) { this.asked.set('hi' + from, Date.now()); this.call(); } return; }
      if (Date.now() - (this.asked.get(from) || 0) < 14000) return; this.asked.set(from, Date.now()); try { void p.send({ k: 'offer', from: this.net.self, to: from, c: await this.net.invite(this.name, 14000) }); } catch { /* the next round */ }
    } else if (m.k === 'offer' && typeof m.c === 'string') { try { const r = await this.net.join(m.c, this.name); if (r.host === from) void p.send({ k: 'answer', from: this.net.self, to: from, c: r.answer }); } catch { /* damaged */ } }
    else if (m.k === 'answer' && typeof m.c === 'string') try { await this.net.accept(m.c); } catch { /* too late: the next round */ }
  }
}
