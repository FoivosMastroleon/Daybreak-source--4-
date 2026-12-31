// THE SPECIAL WEAPONS: the Giant Blunt (Rastaman's), Hoffman's Sceptre (the Mad Hippy's) and the Starcaller (nobody's: Signal Flats). They swing like a bat, and
// each has two tricks for close range: a throw (left trigger, or 1) and something bigger (hold it, or 2). What the tricks do
// to people is here in one table; brawl.ts runs them, r3d/arms.ts and r3d/fx.ts draw them, net/fight.ts shares them.
import { Hi, UI_C } from './ui';
import { ink, capW, cap } from './kit';
import { pads, LW, LH } from './core';

export interface Art { id: string; name: string; what: string; cd: number; cast: number; at: number; color: string }
export const ARTS: Record<string, Art> = {
  leaf: { id: 'leaf', name: 'Leaves', what: 'a fan of sharp leaves, and they stick', cd: 3.5, cast: 0.36, at: 0.16, color: '#7ed04a' },
  smoke: { id: 'smoke', name: 'Smoke', what: 'a cloud: they lose HP and can\'t walk straight', cd: 9, cast: 0.8, at: 0.5, color: '#c4e0a8' },
  blot: { id: 'blot', name: 'Blotters', what: 'whoever they stick to forgets who the enemy is', cd: 5, cast: 0.36, at: 0.16, color: '#ff7ae0' },
  comet: { id: 'comet', name: 'Comet', what: 'the star flies out and goes from one to the next', cd: 4.5, cast: 0.42, at: 0.2, color: '#ff9a4a' },
  meteor: { id: 'meteor', name: 'Falling stars', what: 'five of them, where they stand', cd: 12, cast: 0.75, at: 0.36, color: '#8ac8ff' },
  bloom: { id: 'bloom', name: 'Kaleidoscope', what: 'everything around you turns into something else', cd: 10, cast: 0.62, at: 0.3, color: '#7ad8ff' },
};
/** how long it lasts on somebody: [normal people, bosses] in seconds */
export const TRIP = [6, 2.5], HAZE = [4.4, 3];
/** what they say when it starts */
export const WHOA = ['WHOA', 'THE COLORS', 'HI, TREE', 'SO SOFT', 'MY HANDS', 'MOM?', 'IT\'S ALL ONE'];

/** the picture on the two buttons in a fight */
export function artIcon(c: CanvasRenderingContext2D, id: string, x: number, y: number, s: number, col: string) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 0.2; c.beginPath();
  if (id === 'leaf') { leafPath(c, 1, 0.35); c.fill(); }
  else if (id === 'smoke') { for (const [a, b, r] of [[-0.45, 0.25, 0.45], [0.2, 0.3, 0.5], [0.6, 0.1, 0.32], [-0.1, -0.2, 0.46], [0.35, -0.45, 0.28]]) { c.moveTo(a + r, b); c.arc(a, b, r, 0, 7); } c.fill(); }
  else if (id === 'blot') { c.rotate(0.16); c.fillRect(-0.8, -0.8, 1.6, 1.6); c.fillStyle = 'rgba(12,14,17,0.9)'; c.beginPath(); c.arc(0, 0, 0.42, 0, 7); for (let i = 0; i < 8; i++) { const a = i * 0.785; c.moveTo(Math.cos(a) * 0.62 + 0.08, Math.sin(a) * 0.62); c.arc(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.08, 0, 7); } c.fill(); }
  else if (id === 'comet') { c.arc(0.3, 0.3, 0.46, 0, 7); c.fill(); for (const [a, b, l] of [[-0.05, 0.12, 0.8], [0.12, -0.08, 0.95], [-0.2, 0.42, 0.55]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(a - l * 0.7, b - l * 0.7); c.stroke(); } }
  else if (id === 'meteor') { for (const [a, b, s] of [[-0.5, -0.25, 0.42], [0.42, -0.4, 0.34], [0.12, 0.42, 0.52]]) { c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.36 : s, q = i * 0.785 - 1.571; if (i) c.lineTo(a + Math.cos(q) * r, b + Math.sin(q) * r); else c.moveTo(a + Math.cos(q) * r, b + Math.sin(q) * r); } c.closePath(); c.fill(); } }
  else { for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.0472); c.beginPath(); c.ellipse(0, -0.55, 0.2, 0.44, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = 'rgba(12,14,17,0.9)'; c.beginPath(); c.arc(0, 0, 0.2, 0, 7); c.fill(); }
  c.restore();
}
/** seven leaflets out of one point (0, y0), one unit long */
export function leafPath(c: CanvasRenderingContext2D, L: number, y0: number) {
  for (const [a, l] of [[-2.15, 0.36], [-1.42, 0.68], [-0.7, 0.92], [0, 1.06], [0.7, 0.92], [1.42, 0.68], [2.15, 0.36]]) {
    const dx = Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx, P = (t: number, w: number): [number, number] => [dx * l * L * t + nx * w * l * L, y0 * L + dy * l * L * t + ny * w * l * L];
    c.moveTo(0, y0 * L); for (let i = 1; i <= 7; i++) { const t = i / 8, w = 0.16 * Math.sin(Math.PI * Math.pow(t, 0.8)); c.lineTo(...P(t + 0.03, w + 0.035)); c.lineTo(...P(t + 0.02, w * 0.86)); } c.lineTo(...P(1.04, 0)); for (let i = 7; i >= 1; i--) { const t = i / 8, w = 0.16 * Math.sin(Math.PI * Math.pow(t, 0.8)); c.lineTo(...P(t + 0.02, -w * 0.86)); c.lineTo(...P(t + 0.03, -w - 0.035)); } c.closePath();
  }
  c.rect(-0.035 * L, y0 * L, 0.07 * L, 0.42 * L);
}

/** the trick button: a tap for the first one, holding it for the second. A keyboard has a key for each. -1 = nothing */
export function artPick(inp: { hit(k: string): boolean; isHeld(k: string): boolean }, q: any, dt: number): number {
  let n = inp.hit('art1') ? 0 : inp.hit('art2') ? 1 : -1; if (inp.hit('art')) q.ltT = 0; else if (q.ltT >= 0) q.ltT += dt; if (q.ltT >= 0) { if (q.ltT > 0.26) { n = 1; q.ltT = -1; } else if (!inp.isHeld('art')) { n = 0; q.ltT = -1; } } return n;
}
/** the two tricks of a special weapon: right edge, with the button, and a shade that drains while it gets ready again. [mem] remembers when one got ready */
export function artHud(hi: Hi, L: string[], cds: number[], mem: any, t: number) {
  L.forEach((id, i) => { const A = ARTS[id], cd = cds[i], k = Math.max(0, Math.min(1, cd / A.cd)), x = LW - 19, y = LH - 74 + i * 17, ready = k <= 0, pop = Math.max(0, 1 - (t - (mem['rdy' + i] ?? -9)) * 3); if (ready && mem['was' + i]) mem['rdy' + i] = t; mem['was' + i] = !ready;
      hi.vec(c => { c.save(); c.beginPath(); c.moveTo(x + 2.6, y); c.lineTo(x + 15, y); c.lineTo(x + 12.4, y + 14); c.lineTo(x, y + 14); c.closePath(); c.fillStyle = 'rgba(12,14,17,0.86)'; c.fill(); c.clip(); if (ready) { c.fillStyle = A.color; c.globalAlpha = 0.2 + 0.5 * pop; c.fillRect(x, y, 16, 14); c.globalAlpha = 1; } artIcon(c, id, x + 7.6, y + 7, 4.3 + pop, ready ? A.color : ink(0.4)); if (!ready) { c.fillStyle = 'rgba(8,10,12,0.66)'; c.fillRect(x, y + 14 * (1 - k), 16, 14 * k); } c.restore(); c.fillStyle = ready ? A.color : ink(0.25); c.beginPath(); c.moveTo(x, y + 14); c.lineTo(x + 12.4, y + 14); c.lineTo(x + 12.6, y + 13); c.lineTo(x + 0.2, y + 13); c.closePath(); c.fill(); });
      const lb = pads.used ? 'LT' : String(i + 1), w = capW(lb); cap(hi, x - w - 1.6, y + 3, lb); if (pads.used && i) hi.text(x - w - 3, y + 4.4, 'Hold', ink(0.7), 'xs', 'right', 'rgba(0,0,0,0.8)', undefined, 700); if (!ready) hi.text(x + 7.5, y + 4, String(Math.ceil(cd)), UI_C.text, 'd', 'center', 'rgba(0,0,0,0.8)', undefined, 900); });
}
