// Things put down on the ground so somebody else can have them: one of a kind from the bag (a snack, a pill, a spare hoodie,
// a second pair of the same glasses). Online everybody sees them, on whichever map they are, and the first to come along takes it.
// Alone, they wait there for you. They are kept in the save.
import { T } from './core';
import type { Game } from './game';
import { ITEMS, GEAR } from './data';
import type { Entry } from './inventory';
import { sfx } from './sfx';

export interface Drop { id: string; m: string; x: number; y: number; k: 'i' | 'g'; key: string }
const MAX = 120;
/** what lies around, all maps */
export function dropsOf(g: Game): Drop[] { const c = g.coop as any; if (c) { const s = c.s.camp.shared; return Array.isArray(s.drops) ? s.drops : (s.drops = []); } const sv = g.save as any; return Array.isArray(sv.drops) ? sv.drops : (sv.drops = []); }
export const nameOf = (d: { k: string; key: string }) => (d.k === 'g' ? GEAR[d.key]?.name : ITEMS[d.key]?.name) || d.key;
/** '' = it may go on the ground; otherwise why not */
export function whyNot(g: Game, e: Entry): string {
  if (e.tab === 2) return 'YOU NEED THAT'; if (e.tab === 1 && e.note) return 'TAKE IT OFF FIRST';
  if (g.scene !== 'world' || g.drive || (g.world.def as any).dream || (g.player.z || 0) > 2.5) return 'NOT HERE';
  if (dropsOf(g).length >= MAX) return 'TOO MUCH LYING AROUND ALREADY'; return '';
}
/** one of it goes on the ground in front of you */
export function dropOne(g: Game, e: Entry): boolean {
  if (whyNot(g, e)) return false; const k: 'i' | 'g' = e.tab === 1 ? 'g' : 'i', key = e.id, bag = k === 'g' ? (g.save.gearBag || (g.save.gearBag = {})) : g.save.bag;
  if (!(bag[key] > 0)) return false; bag[key]--; if (!bag[key]) delete bag[key];
  const p = g.player as any, a = p.faceA !== undefined && p.faceDir === p.dir ? p.faceA : ({ up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 } as any)[p.dir], w = g.world;
  let x = p.px + 8 + Math.cos(a) * 9, y = p.py + 9 + Math.sin(a) * 9; const tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx < 0 || ty < 0 || tx >= w.w || ty >= w.h || w.solid[ty * w.w + tx]) { x = p.px + 8; y = p.py + 9; }
  const d: Drop = { id: (g.coop ? g.coop.s.me.slice(0, 4) : 'me') + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), m: g.save.map, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, k, key };
  if (g.coop) g.coop.addDrop(d); else dropsOf(g).push(d);
  sfx.play('bump'); g.ui.toast('DROPPED: ' + nameOf(d).toUpperCase()); return true;
}
/** the nearest one at your feet or in front of you, on this map */
export function nearDrop(g: Game, x: number, y: number, r = 11): Drop | null {
  let best: Drop | null = null, bd = r; for (const d of dropsOf(g)) { if (d.m !== g.save.map) continue; const q = Math.hypot(d.x - x, d.y - y); if (q < bd) { bd = q; best = d; } } return best;
}
/** pick it up (online the host makes sure only one of you gets it) */
export function takeDrop(g: Game, d: Drop) {
  if (g.coop) { g.coop.takeDrop(d); return; }
  const L = dropsOf(g), i = L.indexOf(d); if (i < 0) return; L.splice(i, 1); giveDrop(g, d);
}
export function giveDrop(g: Game, d: { k: string; key: string }) {
  if (d.k === 'g') { const b = g.save.gearBag || (g.save.gearBag = {}); b[d.key] = (b[d.key] || 0) + 1; } else g.save.bag[d.key] = (g.save.bag[d.key] || 0) + 1;
  sfx.play('coin'); g.ui.toast('GOT: ' + nameOf(d).toUpperCase());
}
/** a drop sent by somebody else: is it a real thing? */
export const valid = (d: any): d is Drop => !!d && typeof d.id === 'string' && d.id.length < 40 && typeof d.m === 'string' && isFinite(d.x) && isFinite(d.y) && (d.k === 'i' ? !!ITEMS[d.key] : d.k === 'g' ? !!GEAR[d.key] : false);
(window as any).__drops = { dropsOf, dropOne, whyNot, nearDrop, takeDrop };
