// The campaign on this PC. Two copies are written in turn, each with a checksum: if the power goes while one is being written,
// the other is still whole.
import { Campaign, newer } from './campaign';
export interface Disk { get(k: string): string | null; set(k: string, v: string): void }
/** `voted` = the highest host term this PC has agreed to. It has to survive a restart, or it could agree twice. */
export interface Kept { camp: Campaign; voted: number }
export function sum(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
export class Store {
  private n = 0;
  constructor(private disk: Disk, private id: string) {}
  private slot(i: number): (Kept & { n: number }) | null {
    try { const s = this.disk.get(`daybreak-co-${this.id}-${i}`); if (!s) return null; const j = s.indexOf(':'), body = s.slice(j + 1); if (s.slice(0, j) !== sum(body)) return null; return JSON.parse(body); } catch { return null; }
  }
  load(): Kept | null {
    const a = this.slot(0), b = this.slot(1), k = !a ? b : !b ? a : a.n > b.n ? a : b; if (!k) return null; this.n = k.n; void newer;
    return { camp: k.camp, voted: Math.max(a?.voted || 0, b?.voted || 0) };
  }
  /** throws when it couldn't be written: a save that isn't on the disk must not be confirmed to the others */
  save(k: Kept) { const n = this.n + 1, body = JSON.stringify({ n, voted: k.voted, camp: k.camp }); this.disk.set(`daybreak-co-${this.id}-${n % 2}`, sum(body) + ':' + body); this.n = n; }
}
