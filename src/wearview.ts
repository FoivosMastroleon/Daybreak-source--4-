// The try-on picture: Mars, head to toe, in whatever you're looking at (inventory and clothes shops).
import { Hi, panel } from './ui';
import { GEAR, SETS, setCount } from './data';
import type { Game } from './game';

// ------------------------------------------------------------------ the picture of Mars in it
const pics = new Map<string, HTMLCanvasElement | null>();
/** what he'd have on with this piece added */
export function wornWith(g: Game, id: string | null): Record<string, string> { const w: any = { ...(g.save.party[0].gear || {}) }; if (id && GEAR[id]) w[GEAR[id].slot] = id; return w; }
export function mannequin(g: Game, hi: Hi, x: number, y: number, w: number, h: number, gear: Record<string, string>, bare = false) {
  if (!bare) panel(hi, x, y, w, h, { fill: 'rgba(243,238,226,0.05)' }); const r3 = (g as any).r3d; if (!r3) return; const key = [gear.outfit, gear.acc, gear.shoes, gear.eyes, gear.face, gear.skin, gear.cloak].join('|'); let c = pics.get(key);
  if (c === undefined) {
    if (pics.size > 40) pics.clear(); const form = (g as any).form, party = g.save.party[0], old = party.gear; (g as any).form = null; party.gear = gear as any;
    try { c = r3.still({ ...g.playerLook(), gearKey: key }, 'try' + key, 'body', -0.42, null, true) as HTMLCanvasElement; } catch { c = null; }
    party.gear = old; (g as any).form = form; pics.set(key, c!);
  }
  if (!c) return; const k = Math.min((w - 4) / (c.width * 0.62), (h - 4) / c.height), dw = c.width * k, dh = c.height * k;
  hi.vec(q => {
    q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip();
    q.save(); q.translate(x + w / 2, y + h * 0.5); q.scale(1, h / w); const gr = q.createRadialGradient(0, 0, 1, 0, 0, w * 0.5); gr.addColorStop(0, 'rgba(255,146,66,0.26)'); gr.addColorStop(0.6, 'rgba(255,122,31,0.1)'); gr.addColorStop(1, 'rgba(255,122,31,0)'); q.fillStyle = gr; q.beginPath(); q.arc(0, 0, w * 0.5, 0, 7); q.fill(); q.restore();
    q.fillStyle = 'rgba(0,0,0,0.45)'; q.beginPath(); q.ellipse(x + w / 2, y + h - 6.4, w * 0.32, 3, 0, 0, 7); q.fill(); q.drawImage(c!, x + w / 2 - dw / 2, y + h - dh - 1, dw, dh); q.restore();
  });
}
/** "ROAD CAPTAIN 2/3" for the sets a piece belongs to */
export function setLine(g: Game, id: string) { const f = g.save.party[0]; return SETS.filter(s => s.parts.includes(id)).slice(0, 2).map(s => { const n = Math.min(s.need, setCount(f, s)); return `${s.name} ${n}/${s.need}${n >= s.need ? ' ON' : ''}`; }).join(' · '); }
