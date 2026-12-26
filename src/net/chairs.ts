// Chairs online: whoever moves, picks up, knocks over or breaks a chair tells everybody. Each PC has the same chairs in the
// same order (they come from the map), so a chair is just its number.
import type { Game } from '../game';
import type { Coop } from './coop';
import { looseOf, Loose } from '../loose';

const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;
export class ChairSync {
  private sent = new Map<number, string>(); private t = 0; private map = '';
  constructor(private c: Coop, private g: Game) {}
  /** who holds it, as everybody can say it: a player's id, 'f' for somebody in a fight, '' for nobody */
  private holder(c: Loose): string {
    const h = c.held as any; if (!h) return ''; const g = this.g, c2 = this.c;
    if (h === g.bodies[g.me] || h === g.player) return c2.s.me;
    for (const o of c2.others.values()) if (o.b === h) return o.id;
    if (h.net) return h.net; if (h.ctl === 'p1') return c2.s.me; return h.remote || 'f';
  }
  private row(i: number, c: Loose) { return [i, r1(c.x), r1(c.y), r2(c.ang), c.tip, r2(c.tipA), this.holder(c), c.gone ? 1 : 0, c.hits]; }
  private sig(r: any[]) { return r.slice(1).join(','); }
  frame(dt: number) {
    const w = this.g.world, m = this.c.mapId(); if (!w || !m) return;
    if (m !== this.map) { this.map = m; this.sent.clear(); const L = looseOf(w); L.forEach((c, i) => this.sent.set(i, this.sig(this.row(i, c)))); if (L.length) this.c.s.toAll({ k: 'ch?', m }); return; }
    if ((this.t -= dt) > 0) return; this.t = 0.15;
    const L = (w as any).loose as Loose[] | undefined; if (!L) return; const l: any[] = [];
    L.forEach((c, i) => { const r = this.row(i, c), s = this.sig(r); if (this.sent.get(i) !== s) { this.sent.set(i, s); l.push(r); } });
    if (l.length) this.c.s.toAll({ k: 'ch', m, l });
  }
  /** somebody just came: the chairs that aren't where they belong */
  answer(from: string, d: any) {
    const w = this.g.world; if (!w || d.m !== this.c.mapId()) return; const l: any[] = [];
    looseOf(w).forEach((c, i) => { if (c.held || c.gone || c.tip || Math.hypot(c.x - c.home[0], c.y - c.home[1]) > 1) l.push(this.row(i, c)); });
    if (l.length) this.c.s.send(from, { k: 'ch', m: d.m, l }, true);
  }
  hear(d: any) {
    const g = this.g, w = g.world; if (!w || d.m !== this.c.mapId()) return; const L = looseOf(w), me = g.bodies[g.me] as any;
    for (const r of d.l || []) {
      const c = L[r[0]]; if (!c) continue; const [, x, y, ang, tip, tipA, who, gone, hits] = r;
      if ((c.held as any)?.ctl && (c.held as any).ctl !== 'net' && who !== this.c.s.me && who) continue;   // a fighter here holds it: this PC decides
      const was = c.held as any; c.x = x; c.y = y; c.ang = ang; c.tip = tip; c.tipA = tipA; c.gone = !!gone; c.hits = hits; c.vx = c.vy = 0;
      let h: any = null; if (who === this.c.s.me) h = (was && was.ctl === 'p1') ? was : me; else if (who === 'f') h = was && !was.ctl ? { remote: 'f' } : was || { remote: 'f' }; else if (who) h = this.c.others.get(who)?.b || { remote: who };
      if (was && was !== h && was.heldChair === c) was.heldChair = null; if (c.gone) h = null; c.held = h;
      if (h && !h.remote && !h.ctl) h.heldChair = c;   // on the street: over his head
      this.sent.set(r[0], this.sig(this.row(r[0], c)));
    }
  }
}
