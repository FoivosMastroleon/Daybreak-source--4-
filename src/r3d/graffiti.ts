// @ts-nocheck
// Wildstyle graffiti pieces with the crews' names, painted procedurally on a canvas:
// interlocking tilted letters, 3D block shadow, double outline, gradient fill with highlights, arrows, drips, sparkles.
import * as THREE from 'three';

const PAL = {
  REDLINE: ['#b03adf', '#ff3a6a', '#2a0a3a', '#ffd23a'], 'RUST SAINTS': ['#ff8a1a', '#ffd23a', '#1a1208', '#ffffff'], JOHNNY: ['#e0282a', '#ffb020', '#2a0606', '#ffffff'],
  DAYBREAK: ['#3ad06a', '#e8f040', '#08200e', '#3ab0ff'], MARS: ['#7aff3a', '#3ad0ff', '#0a1a2a', '#ff3ad0'], TANK: ['#ff5ab0', '#5ac8ff', '#200a1a', '#ffffff'],
  'BIG HOUSE': ['#ffd23a', '#ff7a1a', '#1a0a04', '#3ad0c0'], CG43: ['#ffd23a', '#e0282a', '#120808', '#ffffff'], DRLOVE: ['#ff3ad0', '#ffd23a', '#1a0418', '#3ad0ff'],
  PHARAOH: ['#f2c230', '#3a7ad8', '#0a0a1e', '#f4ecd8'], SYRUP: ['#7aff3a', '#3ad06a', '#08200e', '#ffd23a'],
};
const cache = new Map<string, THREE.Texture>();
function rng(seed: number) { let s = seed >>> 0 || 1; return () => (s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0, (s >>> 8) / 16777216); }

export function graffitiTex(name: string, seed = 1): THREE.Texture {
  const key = name + seed; if (cache.has(key)) return cache.get(key)!;
  const W = 1024, H = 420, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, r = rng(seed * 977 + name.length * 31);
  const [c1, c2, dark, accent] = PAL[name] || PAL.DAYBREAK;
  const font = (px: number) => `900 ${px}px "Arial Black", Impact, InterV, sans-serif`;
  // background cloud ("bubble") behind the piece
  g.save(); g.translate(W / 2, H / 2 + 10);
  g.beginPath();
  const n = 22;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rx = W * 0.47 * (0.9 + r() * 0.12), ry = H * 0.36 * (0.85 + r() * 0.25); const x = Math.cos(a) * rx, y = Math.sin(a) * ry; if (i === 0) g.moveTo(x, y); else g.quadraticCurveTo(Math.cos(a - 0.14) * rx * 1.1, Math.sin(a - 0.14) * ry * 1.15, x, y); }
  g.closePath(); g.fillStyle = accent; g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1; g.lineWidth = 10; g.strokeStyle = dark; g.stroke();
  g.restore();
  // letters: measure, then lay out tight and overlapping with tilt/skew/offset per letter
  const size = Math.min(230, (W * 0.95) / (name.length * 0.62));
  g.font = font(size);
  const letters = name.split('').map(ch => ({ ch, w: g.measureText(ch).width, rot: (r() - 0.5) * 0.45, dy: (r() - 0.5) * size * 0.25, sk: (r() - 0.5) * 0.5, sc: 0.9 + r() * 0.28 }));
  const total = letters.reduce((s, l) => s + l.w * 0.74 * l.sc, 0);
  let x = (W - total) / 2;
  const pos = letters.map(l => { const p = { ...l, x: x + l.w * 0.37 * l.sc, y: H / 2 + size * 0.34 + l.dy }; x += l.w * 0.74 * l.sc; return p; });
  const each = (fn: (l: any) => void) => { for (const l of pos) { g.save(); g.translate(l.x, l.y); g.rotate(l.rot); g.transform(1, 0, l.sk, 1, 0, 0); g.scale(l.sc, l.sc); g.font = font(size); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; fn(l); g.restore(); } };
  // arrows sticking out of a couple of letters
  const arrows: [number, number, number, number][] = [];
  for (let k = 0; k < 2 + Math.floor(r() * 2); k++) { const l = pos[Math.floor(r() * pos.length)], up = r() < 0.5; arrows.push([l.x, l.y - (up ? size * 0.8 : 0), l.x + (r() - 0.3) * size * 1.6, l.y + (up ? -size * 1.15 : size * 0.35)]); }
  const arrow = (stroke: boolean, lw: number, col: string) => { for (const [x0, y0, x1, y1] of arrows) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 40, (y0 + y1) / 2 - 30, x1, y1); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); const a = Math.atan2(y1 - (y0 + y1) / 2 + 30, x1 - (x0 + x1) / 2 - 40); g.beginPath(); g.moveTo(x1 + Math.cos(a) * 34, y1 + Math.sin(a) * 34); g.lineTo(x1 + Math.cos(a + 2.4) * 30, y1 + Math.sin(a + 2.4) * 30); g.lineTo(x1 + Math.cos(a - 2.4) * 30, y1 + Math.sin(a - 2.4) * 30); g.closePath(); if (stroke) { g.lineJoin = 'round'; g.stroke(); } g.fillStyle = col; g.fill(); } };
  // 3D block shadow
  for (let d = 18; d > 0; d -= 3) { g.save(); g.translate(d, d); each(l => { g.fillStyle = dark; g.fillText(l.ch, 0, 0); }); arrow(false, 22, dark); g.restore(); }
  // outer outline, colour outline
  arrow(true, 34, dark); each(l => { g.lineJoin = 'round'; g.lineWidth = 30; g.strokeStyle = dark; g.strokeText(l.ch, 0, 0); });
  arrow(true, 18, '#ffffff'); each(l => { g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#ffffff'; g.strokeText(l.ch, 0, 0); });
  // gradient fill with a band through the middle
  const gr = g.createLinearGradient(0, H * 0.2, 0, H * 0.85); gr.addColorStop(0, c2); gr.addColorStop(0.45, c1); gr.addColorStop(0.55, accent); gr.addColorStop(0.62, c1); gr.addColorStop(1, c2);
  arrow(false, 10, c1);
  each(l => { g.fillStyle = gr; g.fillText(l.ch, 0, 0); });
  // shine: thin white strokes on the upper left of each letter, and bubbles
  each(l => { g.save(); g.beginPath(); g.rect(-l.w / 2, -size * 0.75, l.w * 0.5, size * 0.3); g.clip(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.strokeText(l.ch, -3, -3); g.restore(); for (let k = 0; k < 2; k++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc((r() - 0.5) * l.w * 0.5, -size * (0.2 + r() * 0.4), 4 + r() * 5, 0, 7); g.fill(); } });
  // drips
  for (let k = 0; k < 7; k++) { const l = pos[Math.floor(r() * pos.length)], dx = l.x + (r() - 0.5) * l.w * 0.6, y0 = l.y - 6, len = 20 + r() * 70; g.fillStyle = c1; g.strokeStyle = dark; g.lineWidth = 3; g.beginPath(); g.moveTo(dx - 5, y0); g.lineTo(dx - 4, y0 + len); g.arc(dx, y0 + len, 5, Math.PI, 0, true); g.lineTo(dx + 5, y0); g.closePath(); g.fill(); g.stroke(); }
  // sparkles
  for (let k = 0; k < 5; k++) { const sx = r() * W, sy = r() * H * 0.5 + 20, s = 10 + r() * 16; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(sx, sy - s); g.quadraticCurveTo(sx, sy, sx + s, sy); g.quadraticCurveTo(sx, sy, sx, sy + s); g.quadraticCurveTo(sx, sy, sx - s, sy); g.quadraticCurveTo(sx, sy, sx, sy - s); g.fill(); }
  // tag under the piece
  g.save(); g.translate(W * 0.68, H * 0.93); g.rotate(-0.08); g.font = 'italic 700 40px "Brush Script MT", cursive, InterV'; g.fillStyle = dark; g.fillText(['crew', 'since 09', 'PM', 'DBK'][Math.floor(r() * 4)], 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(key, t); return t;
}
