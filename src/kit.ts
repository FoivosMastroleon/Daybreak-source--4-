// The parts every screen is put together from: the dark backdrop, button caps, little signs, switches, sliders, tags, and
// movement that eases instead of jumping. Anything that looks the same on two screens belongs here (ui.ts has the text,
// the panels and the talking).
import { LW, LH, pads } from './core';
import { Hi, UI_C, cutRect, slant } from './ui';

type G = CanvasRenderingContext2D;
/** ink on paper colour, see-through: ink(0.6) = the usual quiet text */
export const ink = (a: number) => `rgba(243,238,226,${a})`;
export const now = () => performance.now() / 1000;

// ------------------------------------------------------------------ movement
let FR = 0; export const frame = () => { FR++; };   // counted by the picture, so a slow computer (or a hiccup) never makes a screen start its entrance again
const GL = new Map<string, { v: number; t: number; f: number }>();
/** a value that slides to where it should be. Not asked for a moment = it starts at the target, so nothing flies in from an old screen */
export function glide(key: string, to: number, speed = 20) {
  const t = now(); let q = GL.get(key); if (!q || FR - q.f > 2) { q = { v: to, t, f: FR }; GL.set(key, q); return to; }
  const dt = Math.min(0.25, t - q.t); q.t = t; q.f = FR; q.v += (to - q.v) * (1 - Math.exp(-dt * speed)); if (Math.abs(to - q.v) < 0.03) q.v = to; return q.v;
}
const BORN = new Map<string, { t: number; f: number }>();
/** 0..1 since this thing appeared (eased): for panels that slide in once */
export function since(key: string, dur = 0.22) { const t = now(); let q = BORN.get(key); if (!q || FR - q.f > 2) { q = { t, f: FR }; BORN.set(key, q); } q.f = FR; const k = Math.min(1, (t - q.t) / dur); return 1 - Math.pow(1 - k, 3); }

// ------------------------------------------------------------------ the backdrop of every full screen
let sky: { w: number; b: [number, number, number][] } | null = null;
function skyline(w: number) { if (sky && sky.w === w) return sky.b; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, b: [number, number, number][] = []; for (let x = -6; x < w + 6;) { const bw = 9 + r() * 17, h = 16 + r() * r() * 46; b.push([x, bw, h]); x += bw + (r() < 0.3 ? 2 + r() * 5 : 0); } sky = { w, b }; return b; }
let wall: { k: string; cv: HTMLCanvasElement } | null = null;   // the still part, painted once per window size
export function backdrop(hi: Hi, o: { see?: number } = {}) {
  hi.vec(C => {
    const t = now(), S = C.getTransform().a, pw = Math.ceil(LW * S), ph = Math.ceil(LH * S), key = pw + 'x' + ph; let c = C;
    if (wall?.k !== key) { const cv = wall?.cv || document.createElement('canvas'); cv.width = pw; cv.height = ph; wall = { k: key, cv }; c = cv.getContext('2d')!; c.setTransform(S, 0, 0, S, 0, 0); const gr = c.createLinearGradient(0, 0, 0, LH); gr.addColorStop(0, '#12161b'); gr.addColorStop(0.6, '#0c0f13'); gr.addColorStop(1, '#090b0e'); c.fillStyle = gr; c.fillRect(0, 0, LW, LH);
    // sunrise low on the left, the city in front of it
    const s = c.createRadialGradient(LW * 0.16, LH + 14, 4, LW * 0.16, LH + 14, LW * 0.62); s.addColorStop(0, 'rgba(255,122,31,0.2)'); s.addColorStop(0.45, 'rgba(255,90,40,0.06)'); s.addColorStop(1, 'rgba(255,90,40,0)'); c.fillStyle = s; c.fillRect(0, 0, LW, LH);
    c.fillStyle = 'rgba(7,9,12,0.75)'; for (const [x, w, h] of skyline(LW)) c.fillRect(x, LH - h, w, h);
    c.fillStyle = 'rgba(255,190,110,0.09)'; skyline(LW).forEach(([x, w, h], i) => { for (let k = 0; k < 3; k++) { const q = (i * 7 + k * 13) % 11; if (q < 5) c.fillRect(x + 2 + ((q * 3 + k * 4) % Math.max(1, w - 4)), LH - h + 3 + k * 6, 1.1, 1.6); } }); }
    c = C; c.globalAlpha = 1 - (o.see || 0); c.drawImage(wall!.cv, 0, 0, pw / S, ph / S); c.globalAlpha = 1;
    // wide slanted light, moving so slowly that you only notice it later
    c.fillStyle = 'rgba(243,238,226,0.013)'; const d = (t * 1.6) % 74; for (let x = -LH; x < LW + 74; x += 74) { c.beginPath(); c.moveTo(x + d + LH * 0.35, 0); c.lineTo(x + d + 30 + LH * 0.35, 0); c.lineTo(x + d + 30 - LH * 0.0, LH); c.lineTo(x + d, LH); c.closePath(); c.fill(); }
  });
}
/** covers a screen that is just coming in */
export const veil = (hi: Hi, k: number, y = 13) => { if (k < 0.995) hi.vec(c => { c.fillStyle = `rgba(12,15,19,${1 - k})`; c.fillRect(0, y, LW, LH - y); }); };

// ------------------------------------------------------------------ button caps
const XB: Record<string, [string, string]> = { A: ['#6cc04a', '#0d2206'], B: ['#e5533d', '#2a0804'], X: ['#4a90e2', '#04152c'], Y: ['#f2bd2c', '#2a1c00'] };
export function capW(t: string, kb = false) { return !kb && pads.used && XB[t] ? 7.6 : Math.max(7.6, Hi.width(t, 'xs', 800) + 5); }
/** a button as it looks in your hands: a round coloured one on the controller, a key on the keyboard (kb = always a key) */
export function cap(hi: Hi, x: number, y: number, t: string, o: { kb?: boolean; a?: number } = {}) {
  const w = capW(t, o.kb), a = o.a ?? 1, q = !o.kb && pads.used ? XB[t] : undefined;
  hi.vec(c => {
    c.globalAlpha = a; if (q) { const cx = x + 3.8, cy = y + 3.8; c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(cx, cy + 0.5, 3.75, 0, 7); c.fill(); c.fillStyle = q[0]; c.beginPath(); c.arc(cx, cy, 3.6, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); c.ellipse(cx, cy - 1.7, 2.3, 1.1, 0, 0, 7); c.fill(); return; }
    c.beginPath(); c.roundRect(x, y + 0.5, w, 7.3, 1.2); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fill(); c.beginPath(); c.roundRect(x, y, w, 6.7, 1.2); const g = c.createLinearGradient(0, y, 0, y + 6.7); g.addColorStop(0, '#454c55'); g.addColorStop(1, '#2b3037'); c.fillStyle = g; c.fill(); c.fillStyle = ink(0.28); c.fillRect(x + 1, y, w - 2, 0.35);
  });
  hi.text(x + w / 2, y + (q ? 1.45 : 1.05), t, q ? q[1] : `rgba(243,238,226,${a})`, 'xs', 'center', undefined, undefined, 800); return w;
}
/** "(A) choose  (B) back": caps with a word each. x is the left edge, the right edge or the middle */
export function hints(hi: Hi, x: number, y: number, l: [string, string][], align: 'left' | 'right' | 'center' = 'left', col = ink(0.62)) {
  const W = l.reduce((a, [k, t]) => a + k.split(' ').reduce((q, s) => q + capW(s) + 1.2, 0) + 1.2 + Hi.width(t, 'xs', 600) + 6.5, -6.5); let X = align === 'left' ? x : align === 'right' ? x - W : x - W / 2;
  for (const [k, t] of l) { for (const s of k.split(' ')) X += cap(hi, X, y, s) + 1.2; X += 1.2; hi.text(X, y + 1.3, t, col, 'xs', 'left', undefined, undefined, 600); X += Hi.width(t, 'xs', 600) + 6.5; } return W;
}
/** the strip at the bottom of every menu: what the buttons do here */
export function foot(hi: Hi, l: [string, string][], right?: [string, string][]) {
  hi.vec(c => { c.fillStyle = 'rgba(6,8,10,0.72)'; c.fillRect(-60, LH - 13, LW + 120, 13); c.fillStyle = ink(0.1); c.fillRect(-60, LH - 13, LW + 120, 0.35); }); hints(hi, 10, LH - 10.4, l); if (right) hints(hi, LW - 10, LH - 10.4, right, 'right');
}

// ------------------------------------------------------------------ little signs
/** one-colour signs, all drawn in the same weight. (x, y) is the middle, s the half size */
export function sign(c: G, k: string, x: number, y: number, s: number, col: string) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = col; c.lineWidth = 0.26; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  const poly = (p: number[]) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }, cut = (f: () => void) => { c.globalCompositeOperation = 'source-over'; f(); };
  switch (k) {
    case 'goal': poly([0, -1, 1, 0, 0, 1, -1, 0]); c.fill(); break;
    case 'crown': poly([-0.95, 0.7, -1, -0.45, -0.45, 0, 0, -0.8, 0.45, 0, 1, -0.45, 0.95, 0.7]); c.fill(); break;
    case 'cash': c.arc(0, 0, 0.92, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0.34, -0.36); c.quadraticCurveTo(-0.3, -0.62, -0.32, -0.2); c.quadraticCurveTo(-0.3, 0.02, 0, 0.02); c.quadraticCurveTo(0.36, 0.04, 0.34, 0.26); c.quadraticCurveTo(0.3, 0.62, -0.34, 0.36); c.lineWidth = 0.2; c.stroke(); break;
    case 'sun': c.arc(0, 0, 0.46, 0, 7); c.fill(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(Math.cos(a) * 0.74, Math.sin(a) * 0.74); c.lineTo(Math.cos(a), Math.sin(a)); } c.lineWidth = 0.2; c.stroke(); break;
    case 'moon': c.arc(0, 0, 0.85, 0.6, 4.7); c.quadraticCurveTo(-0.4, 0.3, 0.7, 0.48); c.fill(); break;
    case 'clock': c.arc(0, 0, 0.86, 0, 7); c.moveTo(0, -0.45); c.lineTo(0, 0); c.lineTo(0.36, 0.2); c.stroke(); break;
    case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.44 : 1; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); break;
    case 'person': c.arc(0, -0.45, 0.46, 0, 7); c.fill(); c.beginPath(); c.moveTo(-0.85, 0.9); c.quadraticCurveTo(-0.8, 0.12, 0, 0.12); c.quadraticCurveTo(0.8, 0.12, 0.85, 0.9); c.closePath(); c.fill(); break;
    case 'crew': c.arc(-0.42, -0.36, 0.36, 0, 7); c.fill(); c.beginPath(); c.arc(0.5, -0.3, 0.3, 0, 7); c.fill(); c.beginPath(); c.moveTo(-1.05, 0.8); c.quadraticCurveTo(-1, 0.12, -0.42, 0.12); c.quadraticCurveTo(0.14, 0.12, 0.2, 0.8); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0.38, 0.8); c.quadraticCurveTo(0.36, 0.34, 0.2, 0.16); c.quadraticCurveTo(1.05, -0.02, 1.08, 0.8); c.closePath(); c.fill(); break;
    case 'skull': c.moveTo(-0.5, 0.9); c.lineTo(-0.5, 0.52); c.bezierCurveTo(-1.1, 0.3, -1.1, -0.95, 0, -0.95); c.bezierCurveTo(1.1, -0.95, 1.1, 0.3, 0.5, 0.52); c.lineTo(0.5, 0.9); c.closePath(); c.moveTo(-0.14, -0.12); c.arc(-0.4, -0.12, 0.26, 0, 7, true); c.moveTo(0.66, -0.12); c.arc(0.4, -0.12, 0.26, 0, 7, true); c.fill('evenodd'); break;
    case 'check': c.moveTo(-0.75, 0.05); c.lineTo(-0.2, 0.6); c.lineTo(0.8, -0.6); c.lineWidth = 0.34; c.stroke(); break;
    case 'bag': c.roundRect(-0.8, -0.35, 1.6, 1.25, 0.22); c.fill(); c.beginPath(); c.arc(0, -0.35, 0.42, Math.PI, 0); c.stroke(); break;
    case 'alert': c.roundRect(-0.16, -0.9, 0.32, 1.12, 0.14); c.fill(); c.beginPath(); c.arc(0, 0.68, 0.21, 0, 7); c.fill(); break;
    case 'play': poly([-0.55, -0.85, 0.85, 0, -0.55, 0.85]); c.fill(); break;
    case 'save': poly([-0.85, -0.85, 0.5, -0.85, 0.85, -0.5, 0.85, 0.85, -0.85, 0.85]); c.moveTo(-0.42, -0.85); c.lineTo(-0.42, -0.3); c.lineTo(0.3, -0.3); c.lineTo(0.3, -0.85); c.closePath(); c.moveTo(-0.5, 0.15); c.lineTo(-0.5, 0.85); c.lineTo(0.5, 0.85); c.lineTo(0.5, 0.15); c.closePath(); c.fill('evenodd'); break;
    case 'load': c.arc(0, 0.02, 0.72, -0.5, 4.1); c.stroke(); c.beginPath(); poly([-0.95, -0.55, -0.1, -0.95, -0.12, -0.2]); c.fill(); break;
    case 'exit': c.moveTo(0.05, -0.85); c.lineTo(-0.8, -0.85); c.lineTo(-0.8, 0.85); c.lineTo(0.05, 0.85); c.moveTo(-0.25, 0); c.lineTo(0.85, 0); c.moveTo(0.45, -0.42); c.lineTo(0.88, 0); c.lineTo(0.45, 0.42); c.stroke(); break;
    case 'pin': c.arc(0, -0.3, 0.62, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(0, 0.95); c.closePath(); c.moveTo(0.24, -0.3); c.arc(0, -0.3, 0.24, 0, 7, true); c.fill('evenodd'); break;
    case 'note': c.arc(-0.45, 0.6, 0.32, 0, 7); c.fill(); c.beginPath(); c.moveTo(-0.16, 0.6); c.lineTo(-0.16, -0.8); c.lineTo(0.72, -0.55); c.lineWidth = 0.3; c.stroke(); break;
    case 'heart': c.moveTo(0, 0.85); c.bezierCurveTo(-1.5, -0.2, -0.75, -1.15, 0, -0.42); c.bezierCurveTo(0.75, -1.15, 1.5, -0.2, 0, 0.85); c.fill(); break;
    case 'fist': c.roundRect(-0.8, -0.55, 1.6, 1.2, 0.32); c.fill(); break;
    case 'shield': c.moveTo(0, -0.95); c.lineTo(0.82, -0.6); c.quadraticCurveTo(0.82, 0.55, 0, 0.98); c.quadraticCurveTo(-0.82, 0.55, -0.82, -0.6); c.closePath(); c.fill(); break;
    case 'bolt': poly([0.25, -1, -0.65, 0.15, -0.05, 0.15, -0.25, 1, 0.65, -0.2, 0.05, -0.2]); c.fill(); break;
    case 'lock': c.roundRect(-0.65, -0.1, 1.3, 1, 0.16); c.fill(); c.beginPath(); c.arc(0, -0.15, 0.42, Math.PI, 0); c.stroke(); break;
    default: c.arc(0, 0, 0.4, 0, 7); c.fill();
  }
  void cut; c.restore();
}
export const signAt = (hi: Hi, k: string, x: number, y: number, s: number, col: string) => hi.vec(c => sign(c, k, x, y, s, col));

// ------------------------------------------------------------------ tags, switches, sliders
/** a leaning tag with a word in it. Returns its width */
export function tag(hi: Hi, x: number, y: number, t: string, o: { bg?: string; fg?: string; align?: 'left' | 'right' | 'center'; h?: number; sign?: string } = {}) {
  const h = o.h || 7.2, sg = o.sign ? 5.4 : 0, w = Hi.width(t.toUpperCase(), 'xs', 800, 0.04) + 8 + sg, X = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x, fg = o.fg || UI_C.accentDk;
  hi.vec(c => { slant(c, X, y, w, h); c.fillStyle = o.bg || UI_C.accent; c.fill(); if (o.sign) sign(c, o.sign, X + 6.2, y + h / 2, 1.8, fg); }); hi.text(X + w / 2 + sg / 2, y + h / 2 - 2.35, t.toUpperCase(), fg, 'xs', 'center', undefined, undefined, 800, 0.04); return w;
}
/** on or off, as a switch */
export function toggle(hi: Hi, x: number, y: number, on: boolean, sel: boolean, key: string) {
  const k = glide('tg' + key, on ? 1 : 0, 16); hi.vec(c => { slant(c, x, y, 13, 5.6, 0.34); c.fillStyle = sel ? (on ? UI_C.accentDk : 'rgba(24,10,2,0.35)') : on ? UI_C.accent : ink(0.16); c.fill(); slant(c, x + 0.9 + k * 5.5, y + 0.8, 5.7, 4, 0.34); c.fillStyle = sel ? (on ? '#ff9a52' : 'rgba(24,10,2,0.6)') : on ? '#fff4e6' : ink(0.55); c.fill(); });
}
/** 0..1 as a track with a handle, and the number */
export function slider(hi: Hi, x: number, y: number, w: number, v: number, sel: boolean, key: string) {
  const k = glide('sl' + key, v, 22); hi.vec(c => { c.fillStyle = sel ? 'rgba(24,10,2,0.28)' : ink(0.16); c.fillRect(x, y - 0.8, w, 1.6); c.fillStyle = sel ? UI_C.accentDk : UI_C.accent; c.fillRect(x, y - 0.8, w * k, 1.6); c.fillStyle = sel ? '#fff4e6' : UI_C.text; slant(c, x + w * k - 1.9, y - 2.6, 3.8, 5.2, 0.28); c.fill(); });
}
/** what a screen or a card is about, and a line under it */
export function heading(hi: Hi, x: number, y: number, t: string, sub?: string) { hi.text(x, y, t, UI_C.text, 'b', 'left', undefined, undefined, 900); if (sub) hi.text(x + Hi.width(t, 'b', 900) + 6, y + 5.8, sub, ink(0.5), 's', 'left', undefined, undefined, 600); }
/** a small caption with a line running off to the right */
export function caption(hi: Hi, x: number, y: number, t: string, w: number, col = UI_C.accent) { hi.label(x, y, t, col); const a = Hi.width(t.toUpperCase(), 'xs', 800, 0.08) + 3; if (w > a + 4) hi.vec(c => { const g = c.createLinearGradient(x + a, 0, x + w, 0); g.addColorStop(0, ink(0.2)); g.addColorStop(1, ink(0)); c.fillStyle = g; c.fillRect(x + a, y + 2.2, w - a, 0.4); }); }
/** the slab a portrait stands on */
export function slab(c: G, x: number, y: number, w: number, h: number, col?: string) { cutRect(c, x, y, w, h, 4); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#39414b'); g.addColorStop(1, '#171b20'); c.fillStyle = g; c.fill(); if (col) { const r = c.createRadialGradient(x + w / 2, y + h, 1, x + w / 2, y + h, h * 0.95); r.addColorStop(0, col); r.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.clip(); c.globalAlpha = 0.62; c.fillStyle = r; c.fillRect(x, y, w, h); c.restore(); } }
