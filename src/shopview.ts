// The lists with pictures: what a seller has (icon, price, what you own, what it does) and the skills (one card each, with
// the points as a row of lights). ui.choose() draws them when it gets `rich`; the choosing itself stays the same.
import { LW, LH } from './core';
import { Hi, UI_C, panel, cutRect, selRow, RICH } from './ui';
import { ink, glide, since, tag, sign, slab, hints } from './kit';
import { pads } from './core';
import { drawIcon } from './inventory';

export interface RichRow { name: string; icon: string; color: string; price?: string; own?: number | string; desc?: string; stat?: string; lock?: string; pips?: number; max?: number; now?: string; next?: string }
export interface Rich { kind: 'shop' | 'skills'; title: string; right?: string; rows: RichRow[]; foot?: string }

function skillIcon(c: CanvasRenderingContext2D, k: string, x: number, y: number, s: number, col: string) {
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.lineWidth = 0.22; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (k === 'power') { for (let i = 0; i < 4; i++) { c.roundRect(-0.85 + i * 0.42, -0.62, 0.36, 0.62, 0.14); } c.roundRect(-0.85, -0.02, 1.62, 0.66, 0.2); c.roundRect(-1.02, -0.18, 0.62, 0.36, 0.16); c.fill(); }
  else if (k === 'tough') { c.moveTo(0, -0.95); c.lineTo(0.82, -0.6); c.quadraticCurveTo(0.82, 0.55, 0, 0.98); c.quadraticCurveTo(-0.82, 0.55, -0.82, -0.6); c.closePath(); c.fill(); }
  else if (k === 'feet') { c.moveTo(-0.7, -0.75); c.lineTo(-0.1, -0.75); c.lineTo(0.02, -0.1); c.quadraticCurveTo(0.95, 0.02, 0.92, 0.5); c.lineTo(-0.72, 0.5); c.closePath(); c.fill(); c.beginPath(); for (const v of [-0.45, -0.1, 0.25]) { c.moveTo(-1.05, v); c.lineTo(-0.85, v); } c.stroke(); }
  else if (k === 'show') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.42 : 1; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); }
  else { c.arc(0, -0.2, 0.62, 0, 7); c.fill(); c.beginPath(); c.roundRect(-0.28, 0.42, 0.56, 0.2, 0.06); c.roundRect(-0.2, 0.68, 0.4, 0.16, 0.06); c.fill(); }
  c.restore();
}

export function drawRich(hi: Hi, r: Rich, idx: number, opts: string[], t: number, x0?: number, y0?: number) {
  if (r.kind === 'skills') return drawSkills(hi, r, idx, t);
  const n = opts.length, rowH = 11.6, max = Math.min(n, Math.floor((LH - 38) / rowH)), first = n > max ? Math.max(0, Math.min(n - max, idx - Math.floor(max / 2))) : 0, solo = x0 !== undefined, lw = 124, W = solo ? lw + 8 : 226, H = Math.max(solo ? 0 : 104, max * rowH + 20), x = x0 ?? (LW - W) / 2, y = (y0 ?? Math.max(4, (LH - H) / 2 - 4)) + (1 - since('shop' + r.title, 0.2)) * 5;
  panel(hi, x, y, W, H, { fill: UI_C.panelHi }); hi.label(x + 7, y + 4.4, r.title); if (r.right) hi.text(x + W - 8, y + 3.2, r.right, UI_C.green, 'd', 'right', undefined, undefined, 900); hi.vec(c => { c.fillStyle = ink(0.1); c.fillRect(x + 7, y + 13, W - 14, 0.35); });
  let yy = y + 14.5; { const gy = glide('shoprow' + r.title, yy + (idx - first) * rowH, 26); selRow(hi, x, gy, lw + 3, rowH - 0.6); } if (first > 0) hi.text(x + lw + 2, yy - 6, '\u25B2', UI_C.dim, 'xs', 'right'); if (first + max < n) hi.text(x + lw + 2, yy + max * rowH - 1.5, '\u25BC', UI_C.dim, 'xs', 'right');
  for (let i = first; i < first + max; i++) {
    const q = r.rows[i], on = i === idx, ry = yy + (i - first) * rowH;
    if (!q) { hi.text(x + 8, ry + 2.6, opts[i], on ? UI_C.accentDk : UI_C.dim, 'd', 'left', undefined, lw - 14, 700); continue; }
    hi.vec(c => { c.fillStyle = on ? 'rgba(24,10,2,0.55)' : ink(0.07); cutRect(c, x + 5, ry + 0.6, 12.4, rowH - 1.8, 2); c.fill(); if (q.lock) c.globalAlpha = 0.4; drawIcon(c, q.icon, x + 11.2, ry + rowH / 2 - 0.4, 3.9, q.color); c.globalAlpha = 1; });
    hi.text(x + 21, ry + 2.7, q.name, on ? UI_C.accentDk : q.lock ? UI_C.dim : UI_C.text, 'd', 'left', undefined, lw - 48, on ? 800 : 600); hi.text(x + lw - 1, ry + 2.9, q.lock || q.price || '', on ? UI_C.accentDk : q.lock === 'OWNED' ? ink(0.42) : q.lock ? '#ff8a6a' : UI_C.green, 's', 'right', undefined, undefined, 800);
  }
  if (solo) return; const q = r.rows[idx], X = x + lw + 10, w = W - lw - 17; if (!q) { hi.text(X + w / 2, y + H / 2 - 4, r.foot || 'Come back any time.', UI_C.dim, 's', 'center', undefined, w, 600); return; }
  const k = since('shopcard' + q.name, 0.18);
  hi.vec(c => { slab(c, X, y + 16, w, 38, q.color); c.save(); cutRect(c, X, y + 16, w, 38, 4); c.clip(); c.globalAlpha = 0.3; const g = c.createRadialGradient(X + w / 2, y + 34, 1, X + w / 2, y + 34, 28); g.addColorStop(0, q.color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X, y + 16, w, 38); c.restore(); c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(X + w / 2, y + 48.6, 12, 2, 0, 0, 7); c.fill(); drawIcon(c, q.icon, X + w / 2, y + 34 + Math.sin(t * 2.4) * 0.8, 11 * (0.86 + 0.14 * k), q.color); });
  if (q.own) tag(hi, X, y + 16, typeof q.own === 'number' ? `You have ${q.own}` : q.own, { bg: 'rgba(10,12,15,0.8)', fg: ink(0.8), h: 6.6 });
  hi.text(X, y + 57.4, q.name, UI_C.text, 'n', 'left', undefined, w, 800); let ly = y + 67; if (q.stat) { hi.text(X, ly, q.stat, UI_C.green, 'xs', 'left', undefined, w, 800); ly += 7.4; }
  if (q.desc) hi.text(X, ly, q.desc, ink(0.7), 'xs', 'left', undefined, w, 600);
  hints(hi, X, y + H - 11.5, [[pads.used ? 'A' : 'Z', 'Choose'], [pads.used ? 'B' : 'X', 'Leave']]);
}

function drawSkills(hi: Hi, r: Rich, idx: number, t: number) {
  const W = 206, rowH = 19.5, H = r.rows.length * rowH + 36, k0 = since('skills', 0.2), x = (LW - W) / 2, y = Math.max(4, (LH - H) / 2) + (1 - k0) * 5; hi.vec(c => { c.fillStyle = `rgba(8,10,12,${0.62 * k0})`; c.fillRect(-LW, 0, LW * 3, LH); }); panel(hi, x, y, W, H, { fill: '#161a20' }); hi.label(x + 8, y + 5, r.title);
  const pts = +(r.right || 0), pulse = 0.5 + 0.5 * Math.sin(t * 5), pw = 0; void pw; tag(hi, x + W - 7, y + 3.4, pts ? `${pts} point${pts > 1 ? 's' : ''} to spend` : 'No points left', { align: 'right', h: 8.6, bg: pts ? `rgba(255,122,31,${0.8 + 0.2 * pulse})` : ink(0.09), fg: pts ? UI_C.accentDk : UI_C.dim, sign: pts ? 'star' : undefined });
  r.rows.forEach((q, i) => {
    const on = i === idx, up = glide('sk' + i, on ? 1 : 0, 18), ry = y + 17 + i * rowH, full = (q.pips || 0) >= (q.max || 5);
    hi.vec(c => { c.fillStyle = ink(0.05); cutRect(c, x + 5, ry, W - 10, rowH - 2.4, 3); c.fill(); if (up > 0.02) { c.save(); c.globalAlpha = up; const q2 = c.createLinearGradient(x, 0, x + W, 0); q2.addColorStop(0, 'rgba(255,122,31,0.4)'); q2.addColorStop(1, 'rgba(255,122,31,0.06)'); c.fillStyle = q2; c.fill(); c.restore(); } if (on) { c.fillStyle = UI_C.accent; c.fillRect(x + 5, ry, 1.6, rowH - 2.4); } c.fillStyle = q.color; c.globalAlpha = on ? 1 : 0.75; c.beginPath(); c.arc(x + 17, ry + rowH / 2 - 1.2, 6.8, 0, 7); c.fill(); c.globalAlpha = 1; skillIcon(c, q.icon, x + 17, ry + rowH / 2 - 1.2, 3.9, '#12100c');
      // the points: a row of lights, the next one breathing if you can afford it
      const m = q.max || 5; for (let k = 0; k < m; k++) { const px = x + W - 62 + k * 10.4, py = ry + 3.6; c.fillStyle = k < (q.pips || 0) ? q.color : ink(0.13); cutRect(c, px, py, 9, 5, 1.6); c.fill(); if (on && pts && k === (q.pips || 0)) { c.strokeStyle = `rgba(255,180,90,${0.4 + 0.6 * pulse})`; c.lineWidth = 0.7; cutRect(c, px, py, 9, 5, 1.6); c.stroke(); } } });
    hi.text(x + 28, ry + 2.7, q.name, on ? UI_C.text : 'rgba(243,238,226,0.85)', 'd', 'left', undefined, undefined, 800); hi.text(x + 28, ry + 10.4, q.desc || '', UI_C.dim, 'xs', 'left', undefined, 106, 600);
    hi.text(x + W - 10, ry + 10.6, full ? 'FULL' : q.now ? (on && pts ? `${q.now}  \u2192  ${q.next}` : q.now) : '', full ? UI_C.green : on && pts ? UI_C.accent : ink(0.5), 'xs', 'right', undefined, undefined, 800);
  });
  const by = y + H - 16; hi.text(x + 8, by + 1.5, r.foot || '', ink(0.45), 'xs', 'left', undefined, undefined, 600); const on = idx >= r.rows.length; hi.vec(c => { cutRect(c, x + W - 45, by - 1, 38, 10.5, 2.4); c.fillStyle = on ? UI_C.accent : ink(0.09); c.fill(); }); hi.text(x + W - 26, by + 1.2, 'Back', on ? UI_C.accentDk : UI_C.dim, 's', 'center', undefined, undefined, 800);
}
RICH.draw = drawRich;
void sign;
