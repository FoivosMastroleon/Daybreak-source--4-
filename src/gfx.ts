// Procedural painted art: ground, props, cars and buildings.
// Everything is drawn in logical 16px-tile coordinates onto canvases that hold D real pixels per
// logical pixel, so shapes can be smooth and detailed (gradients, soft shadows, texture noise).
import { T, D, hash } from './core';

export type G = CanvasRenderingContext2D;
/** One real pixel, in logical units */
export const PX = 1 / D;

/** soft = kept in ordinary memory instead of on the graphics card: much faster to read pieces from (the ground pictures) */
export function mkCanvas(w: number, h: number, soft = false) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * D)); c.height = Math.max(1, Math.ceil(h * D));
  const g = c.getContext('2d', soft ? { willReadFrequently: true } : undefined)! as CanvasRenderingContext2D;
  g.setTransform(D, 0, 0, D, 0, 0);
  g.imageSmoothingEnabled = true; (g as any).imageSmoothingQuality = 'high';
  return { c, g };
}
/** Draw a canvas made by mkCanvas at its logical size */
export function blit(g: G, img: HTMLCanvasElement, x: number, y: number) { g.drawImage(img, x, y, img.width / D, img.height / D); }

export const R = (g: G, x: number, y: number, w: number, h: number, c: string | CanvasGradient) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const P = (g: G, x: number, y: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
export function ell(g: G, cx: number, cy: number, rx: number, ry: number, c?: string | CanvasGradient, rot = 0) {
  if (c) g.fillStyle = c;
  g.beginPath(); g.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2); g.fill();
}
export function disc(g: G, cx: number, cy: number, r: number, c: string) { ell(g, cx, cy, r + 0.3, r + 0.3, c); }
export function oval(g: G, cx: number, cy: number, rx: number, ry: number, c: string) { ell(g, cx, cy, rx + 0.3, ry + 0.3, c); }
export function rrPath(g: G, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function rr(g: G, x: number, y: number, w: number, h: number, r: number, c: string | CanvasGradient) { g.fillStyle = c; rrPath(g, x, y, w, h, r); g.fill(); }
export function vgrad(g: G, y0: number, y1: number, stops: (string)[]) {
  const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), s)); return gr;
}
export function hgrad(g: G, x0: number, x1: number, stops: (string)[]) {
  const gr = g.createLinearGradient(x0, 0, x1, 0); stops.forEach((s, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), s)); return gr;
}
export function rgrad(g: G, x: number, y: number, r0: number, r1: number, stops: string[], fx = x, fy = y) {
  const gr = g.createRadialGradient(fx, fy, r0, x, y, r1); stops.forEach((s, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), s)); return gr;
}
function line(g: G, pts: number[], c: string, w: number) {
  g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke();
}
/** f<1 darkens, f>1 lightens toward white */
export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  if (f < 1) { r *= f; gg *= f; b *= f; }
  else { const t = f - 1; r += (255 - r) * t; gg += (255 - gg) * t; b += (255 - b) * t; }
  return '#' + [r, gg, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function mix(a: string, b: string, t: number): string {
  const A = parseInt(a.slice(1, 7), 16), B = parseInt(b.slice(1, 7), 16);
  const c = [16, 8, 0].map(s => Math.round(((A >> s) & 255) + ((((B >> s) & 255) - ((A >> s) & 255)) * Math.max(0, Math.min(1, t)))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
export function rgba(hex: string, a: number) { const n = parseInt(hex.slice(1, 7), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
/** Small seeded random generator (xorshift) for stable texture */
export function rng(a: number, b = 0, c = 0) {
  let s = (Math.floor(hash(a, b, c) * 4294967295) >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
/** Smooth value noise, 0..1 */
function vnoise(x: number, y: number, sc: number, seed: number) {
  const fx = x / sc, fy = y / sc, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function speckle(g: G, x: number, y: number, w: number, h: number, n: number, cols: string[], r: () => number, size = PX, tall = 1) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x + r() * w, y + r() * h, size, size * tall); }
}
/** Fill the silhouette drawn by fn with a soft drop shadow (light comes from the top right) */
export function dropShadow(g: G, fn: () => void, blur = 1.6, ox = -1.2, oy = 1.1, col = 'rgba(16,18,30,0.4)') {
  g.save(); g.shadowColor = col; g.shadowBlur = blur * D; g.shadowOffsetX = ox * D; g.shadowOffsetY = oy * D; fn(); g.restore();
}

// ---------------- Ground tiles ----------------
function grass(g: G, x: number, y: number, tx: number, ty: number, flowers = false) {
  const v = vnoise(tx, ty, 3, 7) * 0.7 + vnoise(tx, ty, 1.3, 8) * 0.3;
  R(g, x, y, T, T, mix('#628c47', '#71994f', v * 0.4 + 0.3));
  const r = rng(tx, ty, 11);
  // soft light/dark blotches that cross tiles smoothly
  for (let i = 0; i < 3; i++) ell(g, x + r() * T, y + r() * T, 2 + r() * 4, 1.5 + r() * 3, r() < 0.5 ? 'rgba(40,74,30,0.12)' : 'rgba(170,200,110,0.10)');
  // grass blades
  for (let i = 0; i < 85; i++) {
    const k = r();
    g.fillStyle = k < 0.42 ? 'rgba(40,78,32,0.55)' : k < 0.8 ? 'rgba(128,172,88,0.55)' : 'rgba(186,212,128,0.5)';
    g.fillRect(x + r() * T, y + r() * T, PX, PX * (2 + Math.floor(r() * 3)));
  }
  if (r() < 0.18) { const cx = x + 3 + r() * 10, cy = y + 3 + r() * 10; for (let i = 0; i < 6; i++) ell(g, cx + (r() - 0.5) * 3, cy + (r() - 0.5) * 2, 0.7, 0.5, 'rgba(70,120,50,0.7)'); }
  if (flowers) {
    const cols = ['#e86a5a', '#f6f1e6', '#f0cc48', '#b98ae0', '#f59ec2'];
    for (let i = 0; i < 4; i++) {
      const fx = x + 2 + r() * 12, fy = y + 2 + r() * 12, c = cols[Math.floor(r() * cols.length)];
      R(g, fx - PX, fy + 0.6, PX, 1.4, 'rgba(50,90,40,0.8)');
      for (const [dx, dy] of [[-0.6, 0], [0.6, 0], [0, -0.6], [0, 0.6]]) ell(g, fx + dx, fy + dy, 0.55, 0.55, c);
      ell(g, fx, fy, 0.4, 0.4, '#f2b01e');
    }
  }
}
function weedBlades(g: G, x: number, y: number, w: number, h: number, n: number, r: () => number) {
  for (let i = 0; i < n; i++) {
    const bx = x + r() * w, by = y + h - r() * 1.5, bh = 2.5 + r() * (h - 1), lean = (r() - 0.5) * 1.6;
    const k = r();
    const col = k < 0.35 ? '#2f5c2c' : k < 0.7 ? '#4f8a3e' : '#78ae58';
    line(g, [bx, by, bx + lean * 0.5, by - bh * 0.6, bx + lean, by - bh], col, 0.55);
    if (k > 0.6) ell(g, bx + lean, by - bh, 0.35, 0.35, '#a6cc78');
  }
}
function weeds(g: G, x: number, y: number, tx: number, ty: number) {
  R(g, x, y, T, T, mix('#45703a', '#557f40', vnoise(tx, ty, 2, 4)));
  const r = rng(tx, ty, 17);
  speckle(g, x, y, T, T, 50, ['rgba(30,56,26,0.6)', 'rgba(110,150,80,0.4)'], r, PX, 2);
  weedBlades(g, x - 1, y + 1, T + 2, 7, 26, r);
  weedBlades(g, x - 1, y + 9, T + 2, 7, 26, r);
}
/** Draw the lower half of tall weeds over a character standing in them */
export function weedsOverlay(g: G, x: number, y: number) {
  const r = rng(7, 7, 7);
  weedBlades(g, x + 1, y + 10, 14, 6, 22, r);
}
function sidewalk(g: G, x: number, y: number, tx: number, ty: number) {
  const r = rng(tx, ty, 3);
  for (let sy = 0; sy < 16; sy += 8) for (let sx = 0; sx < 16; sx += 8) {
    const v = hash(tx * 2 + sx / 8, ty * 2 + sy / 8, 3);
    R(g, x + sx, y + sy, 8, 8, mix('#c4bcab', '#d4cdbe', v));
    R(g, x + sx, y + sy, 8, PX * 2, 'rgba(255,255,250,0.3)'); R(g, x + sx, y + sy, PX * 2, 8, 'rgba(255,255,250,0.2)');
    R(g, x + sx, y + sy + 8 - PX * 2, 8, PX * 2, 'rgba(80,70,58,0.32)'); R(g, x + sx + 8 - PX * 2, y + sy, PX * 2, 8, 'rgba(80,70,58,0.26)');
  }
  speckle(g, x, y, T, T, 40, ['rgba(90,82,70,0.25)', 'rgba(255,255,255,0.25)', 'rgba(120,110,96,0.2)'], r);
  if (r() < 0.12) ell(g, x + 3 + r() * 10, y + 3 + r() * 10, 1.4 + r() * 1.5, 1 + r(), 'rgba(70,62,52,0.16)'); // stain
  if (r() < 0.08) { const cx = x + 2 + r() * 12, cy = y + 2 + r() * 4; line(g, [cx, cy, cx + 1.5, cy + 3, cx + 0.8, cy + 6, cx + 2, cy + 9], 'rgba(60,54,46,0.45)', PX * 1.2); }
  if (r() < 0.06) ell(g, x + 2 + r() * 12, y + 2 + r() * 12, 0.7, 0.5, 'rgba(60,60,60,0.35)'); // gum
}
function road(g: G, x: number, y: number, tx: number, ty: number) {
  R(g, x, y, T, T, '#474b53');
  const r = rng(tx, ty, 4);
  speckle(g, x, y, T, T, 110, ['rgba(22,24,28,0.45)', 'rgba(120,124,130,0.35)', 'rgba(84,88,96,0.55)', 'rgba(150,150,150,0.2)'], r);
  if (r() < 0.07) rr(g, x + r() * 7, y + r() * 7, 5 + r() * 6, 4 + r() * 5, 0.6, 'rgba(24,26,30,0.22)'); // patch
  if (r() < 0.06) { let cx = x + 3 + r() * 10, cy = y + 1; const pts = [cx, cy]; for (let k = 0; k < 5; k++) { cx += (r() - 0.5) * 3; cy += 2 + r() * 1.4; pts.push(cx, cy); } line(g, pts, 'rgba(20,22,26,0.7)', PX * 1.4); }
  if (r() < 0.05) ell(g, x + 4 + r() * 8, y + 4 + r() * 8, 2 + r() * 2, 1.2 + r(), rgrad(g, x + 8, y + 8, 0, 4, ['rgba(10,10,14,0.35)', 'rgba(10,10,14,0)']));
  if (hash(tx, ty, 60) < 0.015) { // manhole
    ell(g, x + 8, y + 8, 5, 5, '#2d3035'); ell(g, x + 8, y + 8, 4.4, 4.4, rgrad(g, x + 7, y + 7, 0, 5, ['#5f636a', '#3d4046']));
    g.save(); g.beginPath(); g.ellipse(x + 8, y + 8, 4, 4, 0, 0, 7); g.clip();
    for (let k = -4; k < 5; k += 1.4) { R(g, x + 4, y + 8 + k, 8, PX * 1.5, 'rgba(25,27,31,0.6)'); }
    g.restore();
  }
}
function paving(g: G, x: number, y: number, tx: number, ty: number) {
  g.save(); g.beginPath(); g.rect(x, y, T, T); g.clip();
  R(g, x, y, T, T, '#b6a582');
  for (let r = 0; r < 4; r++) {
    const off = (r + ty * 4) % 2 ? 4 : 0;
    for (let c = -1; c < 3; c++) {
      const bx = x + c * 8 + off, by = y + r * 4, v = hash(tx * 4 + c + (off ? 7 : 0), ty * 4 + r, 9);
      rr(g, bx + PX, by + PX, 8 - PX * 2, 4 - PX * 2, 0.5, mix('#d4c39e', '#e6d8b8', v));
      R(g, bx + 0.6, by + PX, 6.8, PX * 2, 'rgba(255,250,235,0.45)');
      R(g, bx + 0.6, by + 4 - PX * 3, 6.8, PX * 1.5, 'rgba(120,100,60,0.3)');
    }
  }
  speckle(g, x, y, T, T, 40, ['rgba(120,100,70,0.25)', 'rgba(255,255,255,0.25)'], rng(tx, ty, 10));
  g.restore();
}
function rubber(g: G, x: number, y: number, tx: number, ty: number) {
  R(g, x, y, T, T, '#b45e45');
  speckle(g, x, y, T, T, 160, ['#c9775e', '#8f4431', '#d99478', '#7b3a2a'], rng(tx, ty, 12), PX * 1.2);
  R(g, x, y, T, PX, 'rgba(70,30,20,0.35)'); R(g, x, y, PX, T, 'rgba(70,30,20,0.35)');
}
function sand(g: G, x: number, y: number, tx: number, ty: number) {
  R(g, x, y, T, T, '#dec894');
  const r = rng(tx, ty, 13);
  speckle(g, x, y, T, T, 110, ['rgba(160,130,70,0.45)', 'rgba(255,248,220,0.6)', 'rgba(130,110,70,0.3)'], r);
  for (let i = 0; i < 2; i++) { const cx = x + r() * T, cy = y + r() * T; g.strokeStyle = 'rgba(150,120,70,0.25)'; g.lineWidth = PX * 1.5; g.beginPath(); g.arc(cx, cy, 2 + r() * 2, 0.3, 2.6); g.stroke(); }
}
function dirt(g: G, x: number, y: number, tx: number, ty: number) {
  R(g, x, y, T, T, '#a98d61');
  const r = rng(tx, ty, 14);
  speckle(g, x, y, T, T, 90, ['rgba(90,70,40,0.4)', 'rgba(220,200,160,0.4)'], r);
  for (let i = 0; i < 5; i++) { const px = x + r() * 15, py = y + r() * 15; ell(g, px, py, 0.7, 0.5, '#7d6a4c'); ell(g, px - 0.2, py - 0.2, 0.35, 0.25, '#c9b48c'); }
}
function wood(g: G, x: number, y: number, tx: number, ty: number) {
  for (let r = 0; r < 4; r++) {
    const py = y + r * 4, rnd = rng(tx, ty * 4 + r, 1);
    const j = Math.floor(hash(tx, ty * 4 + r, 1) * 14) + 1;
    for (const [sx, w] of [[0, j], [j, 16 - j]]) {
      const v = rnd();
      R(g, x + sx, py, w, 4, vgrad(g, py, py + 4, [mix('#b47b49', '#c88d58', v), mix('#9c6537', '#ad7442', v)]));
      for (let k = 0; k < 3; k++) { const gy = py + 0.8 + k * 1.1 + rnd() * 0.4; line(g, [x + sx + 0.3, gy, x + sx + w * 0.4, gy + 0.2, x + sx + w - 0.3, gy - 0.1], 'rgba(90,50,20,0.22)', PX); }
      R(g, x + sx, py, PX, 4, 'rgba(60,32,14,0.5)');
    }
    R(g, x, py, T, PX, 'rgba(255,220,170,0.25)'); R(g, x, py + 4 - PX, T, PX, 'rgba(60,32,14,0.55)');
  }
}
function checker(g: G, x: number, y: number) {
  for (const [sx, sy, l] of [[0, 0, 1], [8, 8, 1], [8, 0, 0], [0, 8, 0]] as const) {
    R(g, x + sx, y + sy, 8, 8, vgrad(g, y + sy, y + sy + 8, l ? ['#f1ece2', '#e3dccd'] : ['#cdc3b1', '#bdb29e']));
    R(g, x + sx, y + sy, 8, PX, 'rgba(255,255,255,0.4)');
  }
  R(g, x, y, T, PX, 'rgba(90,80,70,0.25)'); R(g, x, y + 8, T, PX, 'rgba(90,80,70,0.25)'); R(g, x, y, PX, T, 'rgba(90,80,70,0.25)'); R(g, x + 8, y, PX, T, 'rgba(90,80,70,0.25)');
}
function carpet(g: G, x: number, y: number, tx: number, ty: number) {
  R(g, x, y, T, T, '#363a52');
  speckle(g, x, y, T, T, 120, ['rgba(80,86,120,0.6)', 'rgba(20,22,34,0.6)'], rng(tx, ty, 15));
  for (let j = 4; j < 16; j += 8) for (let i = 4; i < 16; i += 8) { g.save(); g.translate(x + i, y + j); g.rotate(Math.PI / 4); R(g, -1.2, -1.2, 2.4, 2.4, 'rgba(120,96,70,0.35)'); g.restore(); }
}
function mat(g: G, x: number, y: number, floor: string, tx: number, ty: number) {
  if (floor) drawGroundTile(g, floor, x, y, tx, ty);
  dropShadow(g, () => rr(g, x + 1, y + 4, 14, 10, 1.2, '#7c2a26'), 0.8, -0.3, 0.6);
  rr(g, x + 1.8, y + 4.8, 12.4, 8.4, 0.8, vgrad(g, y + 4, y + 14, ['#bb4a3e', '#9e3a31']));
  speckle(g, x + 2, y + 5, 12, 8, 60, ['rgba(60,20,16,0.4)', 'rgba(230,140,120,0.3)'], rng(tx, ty, 2));
}

export function drawGroundTile(g: G, ch: string, x: number, y: number, tx: number, ty: number) {
  switch (ch) {
    case '.': return grass(g, x, y, tx, ty);
    case ',': return grass(g, x, y, tx, ty, true);
    case '"': return weeds(g, x, y, tx, ty);
    case 's': return sidewalk(g, x, y, tx, ty);
    case 'r': return road(g, x, y, tx, ty);
    case 'p': return paving(g, x, y, tx, ty);
    case 'u': return rubber(g, x, y, tx, ty);
    case 'n': return sand(g, x, y, tx, ty);
    case 'd': return dirt(g, x, y, tx, ty);
    case 'w': return wood(g, x, y, tx, ty);
    case 'c': return checker(g, x, y);
    case 'k': return carpet(g, x, y, tx, ty);
    case 'T': R(g, x, y, T, T, '#2a8a7c'); speckle(g, x, y, T, T, 60, ['rgba(120,60,180,0.4)', 'rgba(120,255,220,0.35)', 'rgba(255,160,230,0.3)'], rng(tx, ty, 31)); return;
    case 'M': R(g, x, y, T, T, '#9c9ca4'); speckle(g, x, y, T, T, 60, ['rgba(60,60,70,0.3)', 'rgba(230,230,236,0.35)'], rng(tx, ty, 32)); return;
    default: return R(g, x, y, T, T, '#101014');
  }
}
export { mat as drawMat };

/** Large soft colour variation drawn after all tiles, so it flows across tile edges (no visible grid). */
export function groundVariation(g: G, ground: ArrayLike<ArrayLike<string>>, w: number, h: number) {
  const tones: Record<string, [string, string]> = {
    '.': ['rgba(36,70,28,0.16)', 'rgba(190,214,120,0.12)'], ',': ['rgba(36,70,28,0.16)', 'rgba(190,214,120,0.12)'],
    '"': ['rgba(24,50,22,0.18)', 'rgba(150,190,100,0.10)'], 'd': ['rgba(80,60,30,0.16)', 'rgba(240,220,170,0.14)'],
    'n': ['rgba(140,110,60,0.12)', 'rgba(255,250,220,0.14)'], 'r': ['rgba(16,18,22,0.18)', 'rgba(120,124,132,0.10)'],
    's': ['rgba(80,70,56,0.10)', 'rgba(255,255,250,0.08)'], 'p': ['rgba(110,90,50,0.10)', 'rgba(255,250,230,0.10)'], 'u': ['rgba(90,30,20,0.12)', 'rgba(240,160,130,0.10)'],
  };
  const same = (x: number, y: number, ch: string) => x >= 0 && y >= 0 && x < w && y < h && ground[y][x] === ch;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = ground[y][x], tn = tones[ch]; if (!tn) continue;
    if (!(same(x - 1, y, ch) && same(x + 1, y, ch) && same(x, y - 1, ch) && same(x, y + 1, ch))) continue;
    const r = rng(x, y, 404);
    for (let k = 0; k < 2; k++) {
      if (r() < 0.45) continue;
      const cx = (x + r()) * T, cy = (y + r()) * T, rad = 6 + r() * 12, col = tn[r() < 0.55 ? 0 : 1];
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rad, rad * (0.6 + r() * 0.4), r() * 3, 0, Math.PI * 2); g.fill();
    }
  }
}
/** Concrete curb on the side of a pavement tile that touches the road */
export function drawCurb(g: G, x: number, y: number, side: 'up' | 'down' | 'left' | 'right') {
  const w = 2.2;
  if (side === 'down') {
    R(g, x, y + T - w, T, w, vgrad(g, y + T - w, y + T, ['#e2ddd1', '#b9b2a4', '#8f897e']));
    R(g, x, y + T, T, 1.6, vgrad(g, y + T, y + T + 1.6, ['rgba(10,12,18,0.4)', 'rgba(10,12,18,0)']));
  } else if (side === 'up') {
    R(g, x, y, T, w, vgrad(g, y, y + w, ['#8f897e', '#c9c3b6', '#e2ddd1']));
  } else if (side === 'right') {
    R(g, x + T - w, y, w, T, hgrad(g, x + T - w, x + T, ['#e2ddd1', '#b9b2a4', '#8f897e']));
    R(g, x + T, y, 1.4, T, hgrad(g, x + T, x + T + 1.4, ['rgba(10,12,18,0.3)', 'rgba(10,12,18,0)']));
  } else {
    R(g, x, y, w, T, hgrad(g, x, x + w, ['#8f897e', '#c9c3b6', '#e2ddd1']));
  }
  for (let k = 4; k < T; k += 8) {
    if (side === 'down' || side === 'up') R(g, x + k, side === 'down' ? y + T - w : y, PX, w, 'rgba(70,64,56,0.45)');
    else R(g, side === 'right' ? x + T - w : x, y + k, w, PX, 'rgba(70,64,56,0.45)');
  }
}
/** Painted road marking with worn spots */
export function roadPaint(g: G, x: number, y: number, w: number, h: number, seed: number) {
  R(g, x, y, w, h, 'rgba(232,230,218,0.88)');
  speckle(g, x, y, w, h, Math.ceil(w * h * 1.2), ['rgba(70,74,80,0.55)', 'rgba(70,74,80,0.3)'], rng(seed, 3, 9), PX * 1.3);
}

export function drawWall(g: G, x: number, y: number, row: number, color: string, tx: number) {
  R(g, x, y, T, T, vgrad(g, y - row * T, y + (2 - row) * T, [shade(color, 1.05), shade(color, 0.9)]));
  speckle(g, x, y, T, T, 30, ['rgba(120,100,80,0.12)', 'rgba(255,255,255,0.2)'], rng(tx, row, 31));
  if (row === 0) {
    R(g, x, y, T, 3, vgrad(g, y, y + 3, [shade(color, 0.7), shade(color, 0.85)]));
    R(g, x, y + 3, T, 0.7, shade(color, 1.15)); R(g, x, y + 3.7, T, 1.2, vgrad(g, y + 3.7, y + 4.9, ['rgba(0,0,0,0.15)', 'rgba(0,0,0,0)']));
  }
  if (row === 1) {
    R(g, x, y + 9, T, 7, vgrad(g, y + 9, y + 16, ['#9a6c44', '#7a5232']));
    R(g, x, y + 9, T, 0.8, '#c4946a');
    for (let i = 0; i < T; i += 4) R(g, x + i, y + 10, PX, 5, 'rgba(50,30,15,0.4)');
    R(g, x, y + 15, T, 1, '#4e321e');
  }
}

// ---------------- Cars ----------------
const carCache = new Map<string, HTMLCanvasElement>();
/** Top-down car. dir: direction of travel. */
export function carSprite(color: string, dir: 'up' | 'down' | 'left' | 'right'): HTMLCanvasElement {
  const key = color + dir;
  if (carCache.has(key)) return carCache.get(key)!;
  // base drawn facing down (front at the bottom), 16x32 with room for the shadow
  const b = mkCanvas(18, 34), g = b.g;
  const police = color === 'police';
  if (police) color = '#f2f2f0';
  const dk = shade(color, 0.55), lt = shade(color, 1.35);
  g.translate(1, 1);
  // soft shadow
  dropShadow(g, () => rr(g, 1.4, 1.2, 13.2, 29.8, 4, '#000'), 2.2, -1.4, 1.3, 'rgba(8,10,18,0.55)');
  // tyres
  for (const [tx, ty] of [[0.6, 5.5], [13.4, 5.5], [0.6, 21], [13.4, 21]]) rr(g, tx, ty, 2, 5, 0.8, '#141418');
  // body: cylinder shading left→right
  rr(g, 1.4, 1, 13.2, 30, 4, hgrad(g, 1.4, 14.6, [dk, color, lt, color, dk]));
  rr(g, 1.4, 1, 13.2, 30, 4, vgrad(g, 1, 31, ['rgba(0,0,0,0.18)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(255,255,255,0.12)']));
  // hood crease lines
  line(g, [5, 24.5, 5.2, 30], rgba(dk, 0.5), PX * 1.2); line(g, [11, 24.5, 10.8, 30], rgba(dk, 0.5), PX * 1.2);
  // rear window
  g.beginPath(); g.moveTo(3.4, 6.4); g.lineTo(12.6, 6.4); g.lineTo(11.8, 9.6); g.lineTo(4.2, 9.6); g.closePath();
  g.fillStyle = vgrad(g, 6.4, 9.6, ['#33465c', '#18212d']); g.fill();
  // roof
  rr(g, 3.4, 9.6, 9.2, 9.4, 1.6, hgrad(g, 3.4, 12.6, [shade(color, 0.8), lt, shade(color, 0.92)]));
  R(g, 4.4, 10.4, 2.2, 7.6, 'rgba(255,255,255,0.25)');
  // windshield with sky reflection
  g.beginPath(); g.moveTo(3.4, 19); g.lineTo(12.6, 19); g.lineTo(13.4, 24.4); g.lineTo(2.6, 24.4); g.closePath();
  g.fillStyle = vgrad(g, 19, 24.4, ['#162030', '#3d5876', '#7d9ab8']); g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.moveTo(4, 24.4); g.lineTo(7, 19); g.lineTo(8.6, 19); g.lineTo(5.6, 24.4); g.fill(); g.restore();
  // side windows hints + mirrors
  R(g, 2.3, 10, 1, 8.5, 'rgba(20,28,40,0.75)'); R(g, 12.7, 10, 1, 8.5, 'rgba(20,28,40,0.75)');
  ell(g, 1.3, 19.4, 1, 0.6, dk); ell(g, 14.7, 19.4, 1, 0.6, dk);
  // lights
  ell(g, 3.8, 30.2, 1.5, 0.7, '#fff6c8'); ell(g, 12.2, 30.2, 1.5, 0.7, '#fff6c8');
  R(g, 2.6, 1.4, 2.8, 0.9, '#d8262a'); R(g, 10.6, 1.4, 2.8, 0.9, '#d8262a');
  if (police) {
    R(g, 1.6, 13, 12.8, 2.2, '#1e4ea6'); R(g, 1.8, 3.6, 12.4, 1.6, '#1e4ea6'); R(g, 2.6, 26.2, 10.8, 1.2, '#1e4ea6');
    rr(g, 4, 14.2, 3.8, 1.8, 0.6, '#e0262a'); rr(g, 8.2, 14.2, 3.8, 1.8, 0.6, '#2a66e6');
  }
  let out: HTMLCanvasElement;
  if (dir === 'down') out = b.c;
  else {
    const vertical = dir === 'up';
    const o = mkCanvas(vertical ? 18 : 34, vertical ? 34 : 18);
    o.g.translate(vertical ? 9 : 17, vertical ? 17 : 9);
    o.g.rotate(dir === 'up' ? Math.PI : dir === 'left' ? Math.PI / 2 : -Math.PI / 2);
    o.g.drawImage(b.c, -9, -17, 18, 34);
    out = o.c;
  }
  carCache.set(key, out);
  return out;
}

// ---------------- Props ----------------
export interface Obj { t: string; x: number; y: number; w?: number; h?: number; c?: string; v?: number; text?: string; hide?: string; show?: string }
type ObjDef = {
  w: number; h: number; solid: boolean;
  draw: (g: G, x: number, y: number, o: Obj) => void;
  top?: (g: G, x: number, y: number, o: Obj) => void;
  /** silhouette for the soft ground-shadow pass (opaque fills) */
  shadow?: (g: G, x: number, y: number, o: Obj) => void;
};

/** Painterly leafy blob: gradient body plus leaf dabs lit from the top right */
function foliage(g: G, cx: number, cy: number, rad: number, pal: string[], r: () => number, dabs = 1) {
  ell(g, cx, cy, rad, rad * 0.92, rgrad(g, cx, cy, 0, rad, [pal[2], pal[1], pal[0]], cx + rad * 0.35, cy - rad * 0.4));
  const n = Math.floor(rad * rad * 1.6 * dabs);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad * 0.95;
    const lx = cx + Math.cos(a) * d, ly = cy + Math.sin(a) * d * 0.92;
    const lit = ((lx - cx) * 0.6 - (ly - cy)) / rad; // light from the top right
    const k = lit + (r() - 0.5) * 0.9;
    const col = k > 0.55 ? pal[3] : k > 0.05 ? pal[2] : k > -0.45 ? pal[1] : pal[0];
    ell(g, lx, ly, 0.9 + r() * 0.7, 0.6 + r() * 0.4, rgba(col, 0.85), r() * 3);
  }
}
const LEAF = { tree: ['#24452a', '#3f6d38', '#5e9147', '#9cc46a'], pine: ['#1b352c', '#2c5440', '#467454', '#7aa07a'], orange: ['#22442a', '#3a6a36', '#56904a', '#8fc06a'] };
function trunk(g: G, x: number, y: number) {
  rr(g, x + 14.6, y + 18, 2.8, 9, 1, hgrad(g, x + 14.6, x + 17.4, ['#3e2a1a', '#6c4a2e', '#4a3220']));
  ell(g, x + 16, y + 27, 3, 1, 'rgba(40,28,18,0.5)');
}
function treeCanopy(g: G, x: number, y: number, o: Obj) {
  const r = rng(o.x, o.y, 5), pal = (LEAF as any)[o.t] || LEAF.tree;
  const blobs: [number, number, number][] = o.t === 'pine'
    ? [[16, 8, 9], [9, 12, 7], [23, 12, 7], [16, 15, 9], [12, 4, 6], [21, 5, 6]]
    : [[16, 9, 10], [8, 13, 7.5], [24, 13, 7.5], [16, 17, 9], [11, 4, 7], [21, 5, 7]];
  // dark under-layer gives depth between blobs
  for (const [bx, by, rad] of blobs) ell(g, x + bx - 0.6, y + by + 1, rad + 0.6, rad * 0.9 + 0.5, rgba(pal[0], 0.9));
  for (const [bx, by, rad] of blobs.slice().sort((a, b) => a[1] - b[1])) foliage(g, x + bx, y + by, rad, pal, r);
  if (o.t === 'orange') for (let i = 0; i < 14; i++) {
    const fx = x + 6 + r() * 20, fy = y + 2 + r() * 18;
    ell(g, fx, fy, 0.9, 0.9, '#e7861a'); ell(g, fx + 0.3, fy - 0.3, 0.35, 0.35, '#ffd17a');
  }
}
function cypress(g: G, x: number, y: number, o: Obj) {
  const r = rng(o.x, o.y, 8);
  ell(g, x + 8, y + 15, 6.5, 13.5, '#1a3524');
  for (let k = 0; k < 6; k++) foliage(g, x + 8 + (r() - 0.5) * 2, y + 4 + k * 4.2, 5.2 - Math.abs(k - 3) * 0.5, ['#1a3524', '#2a5236', '#3f6e48', '#6e9c6a'], r, 0.8);
}
function bush(g: G, x: number, y: number, tx = 0, ty = 0) {
  const r = rng(tx, ty, 9);
  foliage(g, x + 8, y + 8.5, 7, ['#24452a', '#3f6d38', '#5e9147', '#9cc46a'], r);
  if (r() < 0.35) for (let i = 0; i < 5; i++) ell(g, x + 3 + r() * 10, y + 4 + r() * 9, 0.5, 0.5, '#f4efe6');
}
function hedge(g: G, x: number, y: number, o: Obj) {
  const w = (o.w || 1) * T, h = (o.h || 1) * T, r = rng(o.x, o.y, 6);
  rr(g, x, y + 1, w, h - 1, 2, '#2a4a2a');
  R(g, x + 0.5, y + h - 5, w - 1, 4, vgrad(g, y + h - 5, y + h - 1, ['#2f5530', '#1e3a22'])); // front face in shade
  rr(g, x + 0.3, y + 1, w - 0.6, h - 5, 2, vgrad(g, y + 1, y + h - 4, ['#6a9a4e', '#4a7a3c']));
  for (let i = 0; i < w * h * 0.5; i++) {
    const lx = x + r() * w, ly = y + 1.5 + r() * (h - 6), k = r() - (ly - y) / h * 0.6;
    ell(g, lx, ly, 0.9, 0.6, k > 0.35 ? 'rgba(160,200,110,0.8)' : k > -0.1 ? 'rgba(90,140,70,0.8)' : 'rgba(40,80,40,0.8)', r() * 3);
  }
}
function bench(g: G, x: number, y: number) {
  dropShadow(g, () => R(g, x + 1, y + 2, 30, 10, '#000'), 1.4, -1.2, 1.3, 'rgba(16,18,30,0.38)');
  for (const lx of [2, 28]) rr(g, x + lx, y + 1, 2, 12, 0.6, hgrad(g, x + lx, x + lx + 2, ['#2a2d33', '#555a63', '#2a2d33']));
  const slats = [[1.5, 2.6], [5, 2.6], [8.5, 3]] as const;
  for (const [sy, sh] of slats) {
    rr(g, x + 0.6, y + sy, 30.8, sh, 0.6, vgrad(g, y + sy, y + sy + sh, ['#d39a62', '#a8703f', '#7a4b26']));
    R(g, x + 1, y + sy + 0.3, 30, PX, 'rgba(255,230,190,0.5)');
  }
}
function lampBase(g: G, x: number, y: number) {
  ell(g, x + 8, y + 13.5, 3.6, 1.4, 'rgba(10,12,20,0.35)');
  rr(g, x + 5.2, y + 9.5, 5.6, 4.5, 1, hgrad(g, x + 5.2, x + 10.8, ['#1c2a24', '#3e5a4c', '#1c2a24']));
  R(g, x + 7.1, y, 1.8, 10, hgrad(g, x + 7.1, x + 8.9, ['#1c2a24', '#557a66', '#1c2a24']));
}
function lampTop(g: G, x: number, y: number) {
  R(g, x + 7.1, y - 12, 1.8, 12, hgrad(g, x + 7.1, x + 8.9, ['#1c2a24', '#557a66', '#1c2a24']));
  // lantern
  g.beginPath(); g.moveTo(x + 3.6, y - 19); g.lineTo(x + 12.4, y - 19); g.lineTo(x + 10.6, y - 13); g.lineTo(x + 5.4, y - 13); g.closePath(); g.fillStyle = '#1e2a26'; g.fill();
  g.beginPath(); g.moveTo(x + 5, y - 18); g.lineTo(x + 11, y - 18); g.lineTo(x + 9.8, y - 14); g.lineTo(x + 6.2, y - 14); g.closePath(); g.fillStyle = vgrad(g, y - 18, y - 14, ['#fff8d0', '#ffd77a']); g.fill();
  rr(g, x + 4.4, y - 21, 7.2, 2.4, 1, hgrad(g, x + 4.4, x + 11.6, ['#1c2a24', '#4a6a5a', '#1c2a24']));
  ell(g, x + 8, y - 21.6, 1, 0.9, '#2a3a32');
}
function bin(g: G, x: number, y: number) {
  dropShadow(g, () => ell(g, x + 8, y + 9, 4.6, 5, '#000'));
  rr(g, x + 3.6, y + 4, 8.8, 9.5, 1.6, hgrad(g, x + 3.6, x + 12.4, ['#24452e', '#4f8a5e', '#2f5a3a']));
  ell(g, x + 8, y + 4.4, 4.6, 1.8, '#1c3622'); ell(g, x + 8, y + 4.2, 3.6, 1.2, '#0e1a12');
  ell(g, x + 7.2, y + 3.8, 1, 0.5, '#e8e2d2');
}
function dumpster(g: G, x: number, y: number, o: Obj) {
  const c = o.c || '#3f7f4a';
  dropShadow(g, () => rr(g, x + 1.5, y + 1, 29, 13, 1.5, '#000'));
  rr(g, x + 1.5, y + 4, 29, 10, 1.4, vgrad(g, y + 4, y + 14, [shade(c, 1.05), shade(c, 0.6)]));
  for (let i = 5; i < 28; i += 5) R(g, x + i, y + 5, 1, 8, rgba(shade(c, 0.5), 0.6));
  rr(g, x + 1, y + 1, 30, 4.4, 1.2, vgrad(g, y + 1, y + 5.4, [shade(c, 1.35), shade(c, 0.75)]));
  R(g, x + 1.5, y + 1.3, 29, PX * 1.5, 'rgba(255,255,255,0.35)');
  rr(g, x + 12, y + 7, 8, 3.2, 0.5, '#ece8de'); R(g, x + 13, y + 8.2, 6, PX * 2, c);
  ell(g, x + 5, y + 14, 1.6, 1, '#111'); ell(g, x + 27, y + 14, 1.6, 1, '#111');
  if (!o.c) { ell(g, x + 8, y + 1.2, 1.8, 1, '#d8d4c0'); ell(g, x + 22, y + 1.5, 1.4, 0.9, '#7a5a3a'); }
}
/** vending machine against a wall: v 0 = drinks (red), 1 = snacks (blue), 2 = coffee (brown) */
export const VEND_C = ['#c8202a', '#2456b8', '#6a4024'];
function vending(g: G, x: number, y: number, o: Obj) {
  const c = VEND_C[o.v ?? 0], top = y - 9, bot = y + 14.5;
  dropShadow(g, () => R(g, x + 1.5, top, 13, bot - top, '#000'), 1.6, -1.4, 1.2);
  rr(g, x + 1.5, top, 13, bot - top, 1.2, hgrad(g, x + 1.5, x + 14.5, [shade(c, 0.75), shade(c, 1.15), shade(c, 0.8)]));
  rr(g, x + 1.5, top, 13, 3.4, 1.2, shade(c, 1.4)); R(g, x + 2.5, top + 0.8, 11, 0.7, 'rgba(255,255,255,0.55)');     // lit header
  // glass front with three shelves of products
  rr(g, x + 2.6, top + 4.2, 8.2, 13.5, 0.6, vgrad(g, top + 4, top + 18, ['#1c2a3a', '#0e1620']));
  const prod = [['#d0282c', '#36c46a', '#7ac8f0'], ['#f0c040', '#7a4424', '#e0a050'], ['#e8d8c0', '#4a2c18', '#c89a6a']][o.v ?? 0];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { const px = x + 3.4 + i * 2.6, py = top + 5.4 + r * 4.3; rr(g, px, py, 1.8, 2.8, 0.4, prod[(i + r) % 3]); R(g, px + 0.3, py + 0.3, 0.4, 2, 'rgba(255,255,255,0.45)'); }
  for (let r = 1; r < 3; r++) R(g, x + 2.6, top + 4.2 + r * 4.4, 8.2, 0.5, 'rgba(160,170,190,0.5)');
  R(g, x + 3, top + 4.6, 1, 12, 'rgba(255,255,255,0.14)');
  // keypad, coin slot and the pickup flap
  rr(g, x + 11.4, top + 4.4, 2.4, 6, 0.4, '#1a1c22');
  for (let i = 0; i < 3; i++) R(g, x + 11.9, top + 5 + i * 1.7, 1.4, 1, '#8aa0b8');
  R(g, x + 12.2, top + 11.6, 0.8, 2.2, '#111');
  rr(g, x + 3, top + 19, 10, 3.2, 0.6, '#14161c'); R(g, x + 3.5, top + 19.4, 9, 0.6, 'rgba(255,255,255,0.18)');
}
function kiosk(g: G, x: number, y: number) {
  // the Athens periptero: a tiny metal booth drowning in magazines, snacks and a drinks fridge
  dropShadow(g, () => R(g, x + 1, y + 3, 30, 26, '#000'), 2, -1.8, 1.4);
  R(g, x + 1, y + 8, 30, 21, vgrad(g, y + 8, y + 29, ['#7d5232', '#5a3820']));
  R(g, x + 2, y + 9, 28, 19, '#e8ddc4');
  const mags = ['#d84a40', '#3a74c8', '#f0c43a', '#3ea25e', '#d870b8', '#ee8a34', '#f4f2ec', '#8a5ad0'];
  const r = rng(1, 2, 3);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
    const c = mags[(i + row * 3) % 8], mx = x + 2.8 + i * 4, my = y + 9.8 + row * 5.4;
    rr(g, mx, my, 3.4, 4.8, 0.3, vgrad(g, my, my + 4.8, [shade(c, 1.15), shade(c, 0.8)]));
    R(g, mx + 0.4, my + 0.6, 2.6, 0.7, 'rgba(255,255,255,0.65)'); R(g, mx + 0.4, my + 2.4, 1.8 + r(), 0.4, 'rgba(20,20,20,0.5)');
  }
  rr(g, x + 5.5, y + 21, 15, 6, 0.6, vgrad(g, y + 21, y + 27, ['#5e7c98', '#22303e']));
  R(g, x + 6.5, y + 21.8, 4, 0.6, 'rgba(255,255,255,0.4)');
  R(g, x + 4, y + 26, 18, 2, vgrad(g, y + 26, y + 28, ['#b47a48', '#7a4b26']));
  // drinks fridge
  rr(g, x + 21.5, y + 14.5, 9, 13.5, 0.8, '#b52a2a');
  rr(g, x + 22.5, y + 16.5, 7, 10.5, 0.4, vgrad(g, y + 16.5, y + 27, ['#d8f2f6', '#9cc8d0']));
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) rr(g, x + 23.2 + i * 2.2, y + 17.3 + k * 3.3, 1.4, 2.6, 0.5, ['#e04040', '#f2c230', '#3a7ad8'][(i + k) % 3]);
  R(g, x + 23, y + 16.8, 0.6, 9.5, 'rgba(255,255,255,0.5)');
  // roof with striped valance
  rr(g, x - 0.5, y + 0.6, 33, 3.6, 0.8, vgrad(g, y + 0.6, y + 4.2, ['#3a3e46', '#1e2026']));
  for (let i = 0; i < 32; i += 4) { R(g, x + i, y + 4, 4, 4.4, vgrad(g, y + 4, y + 8.4, (i / 4) % 2 ? ['#f6f0e2', '#d6cfbf'] : ['#d4473a', '#a2302a'])); }
  for (let i = 0; i < 32; i += 4) { g.fillStyle = (i / 4) % 2 ? '#d6cfbf' : '#a2302a'; g.beginPath(); g.arc(x + i + 2, y + 8.4, 2, 0, Math.PI); g.fill(); }
  R(g, x, y + 4, 32, 0.6, 'rgba(255,255,255,0.35)');
}
function tube(g: G, pts: number[], c: string, w: number) {
  line(g, pts, shade(c, 0.6), w + PX * 2); line(g, pts, c, w); line(g, pts.map((v, i) => v - (i % 2 ? w * 0.25 : -w * 0.15)), rgba(shade(c, 1.5), 0.7), w * 0.3);
}
function slide(g: G, x: number, y: number) {
  dropShadow(g, () => { R(g, x + 2, y + 6, 14, 40, '#000'); g.beginPath(); g.moveTo(x + 13, y + 6); g.lineTo(x + 22, y + 6); g.lineTo(x + 32, y + 45); g.lineTo(x + 23, y + 45); g.fill(); }, 2.4, -2.5, 1.5, 'rgba(16,18,30,0.3)');
  tube(g, [x + 4, y + 46, x + 4, y + 6], '#2f5fbf', 1.8); tube(g, [x + 12, y + 46, x + 12, y + 6], '#2f5fbf', 1.8);
  for (let k = 0; k < 8; k++) tube(g, [x + 4, y + 12 + k * 4, x + 12, y + 12 + k * 4], '#9aa2ac', 0.8);
  rr(g, x + 1, y + 3.6, 16, 5, 1, vgrad(g, y + 3.6, y + 8.6, ['#e05a48', '#9a2a24']));
  // chute
  g.beginPath(); g.moveTo(x + 13, y + 6); g.lineTo(x + 22, y + 6); g.lineTo(x + 32, y + 45); g.lineTo(x + 23, y + 45); g.closePath();
  g.fillStyle = hgrad(g, x + 13, x + 32, ['#b8841a', '#f6d055', '#ffe9a0', '#e2b230', '#a8781a']); g.fill();
  line(g, [x + 13.5, y + 6, x + 23.5, y + 45], '#9a6a14', 0.8); line(g, [x + 21.5, y + 6, x + 31.5, y + 45], '#9a6a14', 0.8);
}
function swings(g: G, x: number, y: number) {
  dropShadow(g, () => R(g, x + 2, y + 2, 44, 3, '#000'), 2, -2, 3, 'rgba(16,18,30,0.3)');
  tube(g, [x + 3.5, y + 30, x + 3.5, y + 3], '#2f5fbf', 2); tube(g, [x + 44.5, y + 30, x + 44.5, y + 3], '#2f5fbf', 2);
  tube(g, [x + 2, y + 2.6, x + 46, y + 2.6], '#244c9c', 2.2);
  for (const sx of [10, 28]) {
    line(g, [x + sx, y + 4, x + sx, y + 20], '#a8aeb6', 0.5); line(g, [x + sx + 9, y + 4, x + sx + 9, y + 20], '#a8aeb6', 0.5);
    ell(g, x + sx + 4.5, y + 24, 6, 1.4, 'rgba(16,18,30,0.25)');
    rr(g, x + sx - 1, y + 19.6, 11, 3, 0.8, vgrad(g, y + 19.6, y + 22.6, ['#e86050', '#9e2c24']));
  }
}
function seesaw(g: G, x: number, y: number) {
  ell(g, x + 16, y + 12.5, 14, 2.4, 'rgba(16,18,30,0.3)');
  rr(g, x + 13, y + 7, 6, 7, 1, hgrad(g, x + 13, x + 19, ['#2e3238', '#60666e', '#2e3238']));
  g.save(); g.translate(x + 16, y + 9); g.rotate(-0.25); rr(g, -14, -1.4, 28, 2.8, 1, vgrad(g, -1.4, 1.4, ['#ffe07a', '#e2a828', '#a8781a'])); g.restore();
  tube(g, [x + 4, y + 10, x + 4, y + 7], '#c0342c', 1.2); tube(g, [x + 27, y + 4, x + 27, y + 1], '#c0342c', 1.2);
}
function rider(g: G, x: number, y: number) {
  ell(g, x + 8, y + 13.6, 5, 1.6, 'rgba(16,18,30,0.3)');
  for (let i = 0; i < 4; i++) ell(g, x + 8, y + 12.5 - i * 1.1, 2.2, 0.8, i % 2 ? '#6d737c' : '#b8bec6');
  rr(g, x + 3, y + 4, 10, 5, 2, vgrad(g, y + 4, y + 9, ['#7fe09a', '#3ea25e', '#2a7a44']));
  rr(g, x + 10, y + 0.6, 4.4, 5.4, 1.6, vgrad(g, y + 0.6, y + 6, ['#7fe09a', '#3ea25e']));
  ell(g, x + 12.6, y + 2.4, 0.5, 0.5, '#1a1a1a'); rr(g, x + 4.6, y + 2, 2.4, 2.4, 0.6, '#f2c230');
}
function sandboxBorder(g: G, x: number, y: number, o: Obj) {
  const w = (o.w || 3) * T, h = (o.h || 3) * T;
  const beam = (bx: number, by: number, bw: number, bh: number, horiz: boolean) => rr(g, bx, by, bw, bh, 0.8, horiz ? vgrad(g, by, by + bh, ['#c99462', '#8a5a32', '#62401f']) : hgrad(g, bx, bx + bw, ['#c99462', '#8a5a32', '#62401f']));
  R(g, x + 3, y + 3, w - 6, 2, 'rgba(60,40,20,0.3)'); R(g, x + 3, y + 3, 2, h - 6, 'rgba(60,40,20,0.25)');
  beam(x, y, w, 3, true); beam(x, y + h - 3, w, 3, true); beam(x, y, 3, h, false); beam(x + w - 3, y, 3, h, false);
  rr(g, x + 10, y + 12, 6, 5, 1, vgrad(g, y + 12, y + 17, ['#ff6a5a', '#c02a22'])); ell(g, x + 13, y + 12.2, 3, 0.8, '#7a1a16');
  line(g, [x + 28.5, y + 26, x + 28.5, y + 31], '#3a74c8', 0.7); rr(g, x + 27, y + 31, 3, 3, 0.8, '#3a74c8');
  ell(g, x + 30, y + 14, 3.4, 2.6, '#c9ad6a'); ell(g, x + 29.5, y + 13.2, 2.6, 1.8, '#e6cf96');
}
function fence(g: G, x: number, y: number, o: Obj) {
  const vertical = o.v === 1, n = vertical ? (o.h || 1) : (o.w || 1);
  const c = '#2a5242';
  if (!vertical) {
    const W = n * T;
    R(g, x, y + 13.5, W, 1.4, 'rgba(16,18,30,0.25)');
    for (let k = 1; k < W; k += 2.5) line(g, [x + k, y + 14, x + k, y + 4.6], c, 0.7);
    tube(g, [x, y + 6, x + W, y + 6], c, 1); tube(g, [x, y + 12, x + W, y + 12], c, 1);
    for (let k = 0; k <= W; k += T) tube(g, [x + k + 1, y + 14.5, x + k + 1, y + 3.5], '#1e3e32', 1.4);
  } else {
    const H = n * T;
    R(g, x + 6.4, y, 1.6, H, 'rgba(16,18,30,0.25)');
    tube(g, [x + 8, y, x + 8, y + H], c, 1.2);
    for (let k = 2; k < H; k += 5) tube(g, [x + 6.6, y + k, x + 9.4, y + k], c, 0.9);
  }
}
function chair(g: G, x: number, y: number, c = '#7a4a28') {
  rr(g, x, y, 6, 5, 1, vgrad(g, y, y + 5, [shade(c, 1.35), shade(c, 0.8)]));
  rr(g, x + 0.5, y - 1.2, 5, 1.6, 0.6, shade(c, 0.7));
}
function table(g: G, x: number, y: number, o: Obj) {
  const w = (o.w || 2) * T, cloth = o.c || '#c83a3a';
  for (let i = 4; i < w - 4; i += 12) chair(g, x + i + 1, y + 0.4);
  dropShadow(g, () => rr(g, x + 1, y + 4, w - 2, 11, 1, '#000'));
  rr(g, x + 1, y + 4, w - 2, 10.6, 1, '#ece6dc');
  g.save(); rrPath(g, x + 1, y + 4, w - 2, 10.6, 1); g.clip();
  for (let i = 0; i < w; i += 2) for (let j = 0; j < 11; j += 2) if (((i + j) / 2) % 2 === 0) R(g, x + 1 + i, y + 4 + j, 2, 2, rgba(cloth, 0.85));
  R(g, x, y + 12.6, w, 2, rgba(shade(cloth, 0.4), 0.55));
  g.restore();
  for (const px of [5, w - 6]) { ell(g, x + px, y + 8, 2.4, 1.8, '#f6f4ee'); ell(g, x + px, y + 8, 1.6, 1.1, '#e2dcd0'); }
  ell(g, x + w / 2, y + 6.6, 0.9, 0.9, 'rgba(160,200,240,0.8)'); ell(g, x + w / 2 + 2.2, y + 7.4, 0.8, 0.8, '#7a2a3a');
}
function cafeTable(g: G, x: number, y: number) {
  chair(g, x + 0.2, y + 7, '#2e5a4a'); chair(g, x + 9.8, y + 7, '#2e5a4a');
  dropShadow(g, () => ell(g, x + 8, y + 6.5, 5.2, 4.4, '#000'));
  ell(g, x + 8, y + 6.5, 5.2, 4.4, rgrad(g, x + 8, y + 6.5, 0, 5.2, ['#f4f6f8', '#c6ccd4', '#8e959e'], x + 9.5, y + 5));
  ell(g, x + 6.4, y + 5.6, 1.4, 1, '#f6f4ee'); ell(g, x + 6.4, y + 5.5, 0.8, 0.55, '#5a3418');
  rr(g, x + 9.4, y + 4.4, 1.3, 2.4, 0.4, 'rgba(240,230,200,0.9)'); // frappe glass
}
function counter(g: G, x: number, y: number, o: Obj) {
  const w = (o.w || 1) * T, h = (o.h || 1) * T;
  dropShadow(g, () => R(g, x, y + 2, w, h - 2, '#000'), 1.4, -0.8, 1);
  R(g, x, y + 7, w, h - 7, vgrad(g, y + 7, y + h, ['#7a4a28', '#4e2e16']));
  for (let i = 4; i < w; i += 8) R(g, x + i, y + 9, PX * 1.5, h - 10, 'rgba(30,16,6,0.5)');
  rr(g, x - 0.3, y + 2, w + 0.6, 5.4, 0.6, vgrad(g, y + 2, y + 7.4, ['#e6dccc', '#c8bba6', '#9e917c'])); // marble top
  R(g, x, y + 2.3, w, PX * 1.5, 'rgba(255,255,255,0.6)');
  if (o.c === 'register') { dropShadow(g, () => rr(g, x + 3, y - 2.5, 10, 6, 1, '#000')); rr(g, x + 3, y - 2.5, 10, 6, 1, vgrad(g, y - 2.5, y + 3.5, ['#5a5e68', '#2c2f36'])); rr(g, x + 4, y - 1.5, 8, 2.2, 0.4, '#7ae09a'); }
}
function shelf(g: G, x: number, y: number, o: Obj) {
  const w = (o.w || 1) * T;
  rr(g, x, y, w, 16, 0.6, vgrad(g, y, y + 16, ['#8a5a32', '#5a3a1e']));
  R(g, x + 1, y + 1, w - 2, 14, '#3e2814');
  const cols = o.c ? o.c.split(',') : ['#e04040', '#3a7ad8', '#f2c230', '#40b060', '#f08a30', '#e070c0', '#ffffff'];
  for (let r = 0; r < 3; r++) {
    R(g, x + 1, y + 5 + r * 5, w - 2, 1, vgrad(g, y + 5 + r * 5, y + 6 + r * 5, ['#c08a56', '#7a4a28']));
    for (let i = 2; i < w - 2; i += 3) {
      const c = cols[Math.floor(hash(o.x * 16 + i, o.y + r, 3) * cols.length)], ph = 2.8 + hash(i, r, 4) * 1.2;
      rr(g, x + i, y + 5 + r * 5 - ph, 2.2, ph, 0.4, hgrad(g, x + i, x + i + 2.2, [shade(c, 1.3), c, shade(c, 0.7)]));
    }
  }
}
function pc(g: G, x: number, y: number, o: Obj) {
  const scr = hash(o.x, o.y) < 0.5 ? ['#7ae8ff', '#2a8cc8'] : ['#9aff9a', '#2a9a4a'];
  dropShadow(g, () => R(g, x, y + 8, 16, 7, '#000'));
  R(g, x, y + 8, 16, 7, vgrad(g, y + 8, y + 15, ['#6a7088', '#3a3e50']));
  rr(g, x + 2, y - 0.5, 12, 9.5, 0.8, '#15171e');
  rr(g, x + 3, y + 0.5, 10, 6.6, 0.4, vgrad(g, y + 0.5, y + 7.1, scr));
  R(g, x + 4, y + 1.6, 5, 0.6, 'rgba(255,255,255,0.7)'); R(g, x + 4, y + 3, 7, 0.5, 'rgba(0,0,0,0.35)'); R(g, x + 4, y + 4.2, 4, 0.5, 'rgba(0,0,0,0.35)');
  R(g, x + 6.6, y + 9, 2.8, 1, '#15171e'); rr(g, x + 2.5, y + 10.6, 11, 2.4, 0.4, '#22252e');
  for (let k = 0; k < 10; k++) R(g, x + 3 + k, y + 11.1, 0.7, 0.6, '#4a4f60');
  rr(g, x + 4, y + 13.6, 8, 2.6, 1, vgrad(g, y + 13.6, y + 16.2, ['#b03a3a', '#6a1e1e']));
}
function bed(g: G, x: number, y: number) {
  dropShadow(g, () => rr(g, x, y, 16, 32, 1, '#000'));
  rr(g, x, y, 16, 32, 1, vgrad(g, y, y + 32, ['#8a5a32', '#5a3a1e']));
  rr(g, x + 1.5, y + 1.5, 13, 6.5, 2, vgrad(g, y + 1.5, y + 8, ['#ffffff', '#d8d6d0']));
  R(g, x + 1, y + 8, 14, 22.5, vgrad(g, y + 8, y + 30.5, ['#5f92e2', '#2f5eb0']));
  for (let i = 12; i < 30; i += 5) line(g, [x + 1.5, y + i, x + 8, y + i + 1, x + 14.5, y + i], 'rgba(20,40,90,0.35)', 0.5);
  R(g, x + 1, y + 8, 14, 1.4, 'rgba(255,255,255,0.35)');
}
function tv(g: G, x: number, y: number) {
  R(g, x + 1, y + 8, 14, 7, vgrad(g, y + 8, y + 15, ['#7a4a28', '#4e2e16']));
  rr(g, x + 1.5, y - 0.5, 13, 9.5, 0.6, '#121318');
  R(g, x + 2.5, y + 0.5, 11, 7, vgrad(g, y + 0.5, y + 7.5, ['#6a8ac8', '#2a3a6a']));
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(x + 2.5, y + 0.5); g.lineTo(x + 8, y + 0.5); g.lineTo(x + 4, y + 7.5); g.lineTo(x + 2.5, y + 7.5); g.fill();
}
function sofa(g: G, x: number, y: number, o: Obj) {
  const c = o.c || '#8a3a5a';
  dropShadow(g, () => rr(g, x, y + 1.5, 32, 13, 2, '#000'));
  rr(g, x, y + 1.5, 32, 13, 2, shade(c, 0.6));
  rr(g, x + 1, y + 2, 30, 6, 2, vgrad(g, y + 2, y + 8, [shade(c, 1.2), c]));
  for (const cx of [3, 16.5]) rr(g, x + cx, y + 7.5, 12.5, 6, 1.6, vgrad(g, y + 7.5, y + 13.5, [shade(c, 1.35), shade(c, 0.9)]));
  rr(g, x - 0.2, y + 3.5, 3.4, 11, 1.4, hgrad(g, x, x + 3.4, [shade(c, 0.7), shade(c, 1.1)]));
  rr(g, x + 28.8, y + 3.5, 3.4, 11, 1.4, hgrad(g, x + 28.8, x + 32.2, [shade(c, 1.1), shade(c, 0.7)]));
}
function plant(g: G, x: number, y: number) {
  rr(g, x + 4.8, y + 9.5, 6.4, 5.5, 1, hgrad(g, x + 4.8, x + 11.2, ['#8a4024', '#d47448', '#8a4024']));
  ell(g, x + 8, y + 9.8, 3.2, 0.8, '#4a2a18');
  foliage(g, x + 8, y + 6, 5, ['#24452a', '#3f6d38', '#5e9147', '#9cc46a'], rng(x, y, 4));
}
function fridge(g: G, x: number, y: number) {
  dropShadow(g, () => rr(g, x + 1, y, 14, 16, 1, '#000'));
  rr(g, x + 1, y, 14, 16, 1, hgrad(g, x + 1, x + 15, ['#c8ccd4', '#f6f7f9', '#d8dbe0']));
  R(g, x + 1, y + 6, 14, PX * 2, '#9aa0a8');
  rr(g, x + 11, y + 2.4, 0.9, 2.6, 0.4, '#7a7f88'); rr(g, x + 11, y + 8.5, 0.9, 3.4, 0.4, '#7a7f88');
}
function drinksFridge(g: G, x: number, y: number) {
  dropShadow(g, () => rr(g, x + 1, y, 14, 16, 1, '#000'));
  rr(g, x + 1, y, 14, 16, 1, '#23262e');
  rr(g, x + 2, y + 1, 12, 14, 0.5, vgrad(g, y + 1, y + 15, ['#e4f6fa', '#a8d6e0']));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) rr(g, x + 2.8 + i * 3, y + 1.8 + r * 4.4, 1.9, 3.4, 0.6, ['#3ae080', '#3ab0ff', '#ff4080', '#f2c230'][(i + r) % 4]);
  R(g, x + 3, y + 1.2, 0.8, 13.6, 'rgba(255,255,255,0.5)');
}
function stove(g: G, x: number, y: number) {
  rr(g, x + 1, y + 2, 14, 13, 0.8, vgrad(g, y + 2, y + 15, ['#eeeeee', '#bdbdbd']));
  rr(g, x + 1, y + 2, 14, 4.4, 0.8, '#2e3036');
  ell(g, x + 5, y + 4.2, 1.5, 1.1, rgrad(g, x + 5, y + 4.2, 0, 1.5, ['#ff7a40', '#a02020'])); ell(g, x + 11, y + 4.2, 1.5, 1.1, '#5a5e66');
  rr(g, x + 3, y + 8, 10, 5.4, 0.6, vgrad(g, y + 8, y + 13.4, ['#3a3d44', '#15161a']));
}
function spit(g: G, x: number, y: number) { // gyros spit with its glowing grill
  rr(g, x + 0.6, y - 0.5, 14.8, 16.5, 1, hgrad(g, x, x + 16, ['#6a6f78', '#c8ccd4', '#7a7f88']));
  R(g, x + 1.8, y + 0.6, 12.4, 14.4, vgrad(g, y, y + 15, ['#ff9040', '#e0461a', '#ff7a30']));
  g.beginPath(); g.moveTo(x + 4.4, y + 1.6); g.lineTo(x + 11.6, y + 1.6); g.lineTo(x + 10.4, y + 14); g.lineTo(x + 5.6, y + 14); g.closePath();
  g.fillStyle = hgrad(g, x + 4.4, x + 11.6, ['#6a2a0c', '#b86a2a', '#e0a050', '#9a4a1a']); g.fill();
  for (let i = 0; i < 12; i += 1.5) line(g, [x + 5 + i * 0.05, y + 2 + i, x + 11 - i * 0.05, y + 2 + i], 'rgba(90,40,10,0.45)', 0.35);
  R(g, x + 7.4, y - 0.5, 1.2, 16.5, '#4a4e56');
}
// ---- Marmito's place (2D versions; the 3D ones are in r3d/props.ts) ----
function weed2(g: G, x: number, y: number) {
  rr(g, x + 4.5, y + 10, 7, 5, 1.2, '#22222a');
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; ell(g, x + 8 + Math.cos(a) * 3.6, y + 6 + Math.sin(a) * 2.6, 2.6, 1.1, i % 2 ? '#3f8a34' : '#5aa848', a); }
  ell(g, x + 8, y + 3.5, 1.6, 2.2, '#8ad05a'); ell(g, x + 8, y + 3, 0.7, 0.7, '#c8a0e0');
}
function bong2(g: G, x: number, y: number) {
  ell(g, x + 8, y + 12.5, 3.6, 2.2, 'rgba(120,220,180,0.55)'); R(g, x + 6.6, y + 2, 2.8, 10, 'rgba(120,220,180,0.5)'); ell(g, x + 8, y + 12.8, 2.8, 1.2, 'rgba(60,160,90,0.7)');
  R(g, x + 9.2, y + 8, 2.6, 0.8, '#b8c0c8'); ell(g, x + 12, y + 8, 1.1, 0.9, '#9aa0a8');
}
function stash2(g: G, x: number, y: number) { rr(g, x + 2, y + 8, 12, 7, 1, '#5a3a24'); rr(g, x + 5, y + 2, 6, 7, 1.5, 'rgba(220,240,255,0.6)'); ell(g, x + 8, y + 6.5, 2.2, 1.6, '#7ac04a'); R(g, x + 5, y + 2, 6, 1.4, '#2a2a30'); }
function lava2(g: G, x: number, y: number) { rr(g, x + 6, y + 11, 4, 4, 1, '#c0c4cc'); rr(g, x + 6.4, y + 3, 3.2, 8.5, 1.6, '#f06a2a'); ell(g, x + 8, y + 6, 1, 1.3, '#ffd23a'); }
function beanbag2(g: G, x: number, y: number) { ell(g, x + 8, y + 10, 6.5, 5, '#6a2a9a'); ell(g, x + 7, y + 8.5, 3.5, 2.4, '#8a4ab8'); }
function ctable2(g: G, x: number, y: number) { rr(g, x + 2, y + 4, 28, 9, 1.4, '#4a3020'); ell(g, x + 9, y + 8, 2, 1.4, '#9aa0a8'); R(g, x + 15, y + 5, 2.2, 6, 'rgba(120,220,180,0.6)'); ell(g, x + 23, y + 8, 2.2, 2.2, '#2a2a30'); }
function pizza2(g: G, x: number, y: number) { for (let i = 0; i < 4; i++) rr(g, x + 2 + (i % 2), y + 11 - i * 2.4, 12, 2.4, 0.4, i % 2 ? '#e8dcc0' : '#d8c8a0'); }
function tapestry2(g: G, x: number, y: number) { R(g, x + 2, y + 1, 28, 12, '#2a1a4a'); for (let r = 6; r > 0; r -= 1.5) ell(g, x + 16, y + 7, r, r * 0.8, ['#e04a8a', '#f2c230', '#3ad0c0', '#8a4ae0'][Math.floor(r) % 4]); }
function leafposter2(g: G, x: number, y: number) { R(g, x + 3, y + 2, 10, 12, '#141418'); for (let i = -3; i <= 3; i++) ell(g, x + 8 + i * 0.9, y + 7, 0.9, 3.4 - Math.abs(i) * 0.6, '#4ab040', i * 0.4); }
function poster(g: G, x: number, y: number, o: Obj) {
  const c = o.c || '#e04040';
  dropShadow(g, () => R(g, x + 3, y + 3, 10, 10, '#000'), 0.8, -0.4, 0.5);
  R(g, x + 3, y + 3, 10, 10, '#f4eee0'); R(g, x + 4, y + 4, 8, 6, vgrad(g, y + 4, y + 10, [shade(c, 1.2), shade(c, 0.75)])); R(g, x + 4, y + 11, 8, 0.8, '#3a3d44');
}
function frame(g: G, x: number, y: number, o: Obj) {
  dropShadow(g, () => R(g, x + 2, y + 3, 12, 9, '#000'), 0.8, -0.4, 0.5);
  R(g, x + 2, y + 3, 12, 9, hgrad(g, x + 2, x + 14, ['#a07a2a', '#f2d070', '#a07a2a']));
  R(g, x + 3, y + 4, 10, 7, vgrad(g, y + 4, y + 11, [o.c || '#7ab0e8', '#cfe4f4']));
  g.fillStyle = '#4a7a3e'; g.beginPath(); g.moveTo(x + 3, y + 11); g.lineTo(x + 6, y + 7); g.lineTo(x + 9, y + 9.5); g.lineTo(x + 13, y + 6.5); g.lineTo(x + 13, y + 11); g.fill();
}
function flagBanner(g: G, x: number, y: number) {
  R(g, x + 2, y + 2, 12, 11, vgrad(g, y + 2, y + 13, ['#e0262e', '#a8141c']));
  g.fillStyle = '#141414';
  g.beginPath(); g.moveTo(x + 8, y + 3.5); g.lineTo(x + 9.5, y + 6); g.lineTo(x + 12.5, y + 4.8); g.lineTo(x + 11, y + 8); g.lineTo(x + 9, y + 9); g.lineTo(x + 8.6, y + 11.5); g.lineTo(x + 7.4, y + 11.5); g.lineTo(x + 7, y + 9); g.lineTo(x + 5, y + 8); g.lineTo(x + 3.5, y + 4.8); g.lineTo(x + 6.5, y + 6); g.closePath(); g.fill();
}
function rug(g: G, x: number, y: number, o: Obj) {
  const w = (o.w || 2) * T, h = (o.h || 1) * T;
  rr(g, x + 1, y + 1, w - 2, h - 2, 0.6, '#7a2232'); rr(g, x + 2.5, y + 2.5, w - 5, h - 5, 0.4, '#b8453a'); rr(g, x + 4.5, y + 4.5, w - 9, h - 9, 0.4, '#d89a40');
  speckle(g, x + 1, y + 1, w - 2, h - 2, w * h * 0.4, ['rgba(0,0,0,0.12)', 'rgba(255,255,255,0.1)'], rng(o.x, o.y, 3));
}
function scooter(g: G, x: number, y: number, o: Obj) {
  const c = o.c || '#d83a3a';
  ell(g, x + 8.5, y + 14, 7, 1.6, 'rgba(10,12,20,0.35)');
  for (const wx of [4, 12.5]) { ell(g, x + wx, y + 12, 2.4, 2.4, '#121214'); ell(g, x + wx, y + 12, 1, 1, '#8a9098'); }
  rr(g, x + 3.5, y + 7, 10, 4.5, 2, vgrad(g, y + 7, y + 11.5, [shade(c, 1.3), c, shade(c, 0.6)]));
  rr(g, x + 2.5, y + 5.6, 5.5, 2.2, 1, vgrad(g, y + 5.6, y + 7.8, ['#3a3a3a', '#101010']));
  tube(g, [x + 12, y + 9, x + 12.6, y + 3], shade(c, 0.85), 1.2); tube(g, [x + 10.6, y + 2.6, x + 14.6, y + 2.6], '#2a2a2a', 0.8);
  ell(g, x + 13.6, y + 5, 0.8, 0.8, '#fff6c8');
}
function motorbike(g: G, x: number, y: number, o: Obj) {
  // side view, facing right. c = body colour; v=1 → sport bike (fairing), else cruiser
  const c = o.c || '#1e1e1e', sport = o.v === 1;
  ell(g, x + 8.5, y + 14.6, 8, 1.6, 'rgba(10,12,20,0.38)');
  for (const wx of [3.2, 13]) { ell(g, x + wx, y + 11.2, 3.2, 3.2, '#0e0e10'); ell(g, x + wx, y + 11.2, 2, 2, '#3a3d44'); ell(g, x + wx, y + 11.2, 0.8, 0.8, '#c8ccd4'); }
  tube(g, [x + 3.5, y + 11, x + 8, y + 9.5, x + 13, y + 11], '#5a5f68', 0.9);
  ell(g, x + 7, y + 10, 2.4, 1.2, hgrad(g, x + 4.6, x + 9.4, ['#9aa0a8', '#e8ecf0', '#7a7f88']));
  if (sport) {
    g.beginPath(); g.moveTo(x + 5, y + 9); g.lineTo(x + 8, y + 4.5); g.lineTo(x + 12.5, y + 3); g.lineTo(x + 15, y + 6.5); g.lineTo(x + 13.5, y + 9.4); g.closePath();
    g.fillStyle = vgrad(g, y + 3, y + 9.4, [shade(c, 1.5), c, shade(c, 0.6)]); g.fill();
    R(g, x + 7.4, y + 5.8, 5, 0.8, '#f4f4f4'); rr(g, x + 11.6, y + 2.4, 2.6, 1.4, 0.6, 'rgba(140,200,240,0.85)');
    rr(g, x + 2.6, y + 5.2, 5, 2, 0.8, '#151515'); ell(g, x + 14.6, y + 6.4, 0.7, 0.6, '#fff6c8');
  } else {
    rr(g, x + 5, y + 5.6, 7.4, 3.4, 1.4, vgrad(g, y + 5.6, y + 9, [shade(c, 1.6), c, shade(c, 0.6)]));
    rr(g, x + 2.6, y + 4.8, 4.6, 2, 0.9, '#3a2418');
    tube(g, [x + 12.4, y + 8, x + 12.4, y + 2.4, x + 14.4, y + 2], '#c8ccd4', 0.6);
    ell(g, x + 14.4, y + 7, 0.8, 0.8, '#fff6c8');
  }
}
function laptopTable(g: G, x: number, y: number) {
  dropShadow(g, () => R(g, x + 1, y + 7, 14, 3, '#000'));
  line(g, [x + 3.5, y + 9, x + 3.5, y + 14], '#3a3d44', 0.8); line(g, [x + 12.5, y + 9, x + 12.5, y + 14], '#3a3d44', 0.8);
  rr(g, x + 1, y + 7, 14, 3, 0.6, vgrad(g, y + 7, y + 10, ['#b8bec8', '#6a707a']));
  rr(g, x + 4, y + 0.6, 9, 6.6, 0.6, '#1c1e26'); rr(g, x + 4.8, y + 1.4, 7.4, 5, 0.3, '#3a3d48');
  ell(g, x + 6.2, y + 3, 0.7, 0.7, '#e8303a'); ell(g, x + 9.2, y + 4.4, 0.8, 0.6, '#f2c230'); ell(g, x + 10.6, y + 2.4, 0.6, 0.6, '#3ab0ff');
  R(g, x + 3.4, y + 7.2, 10.4, 0.8, '#2a2d36');
}
function busstop(g: G, x: number, y: number) {
  dropShadow(g, () => R(g, x + 1, y, 30, 4, '#000'), 2, -2, 2.5, 'rgba(16,18,30,0.3)');
  tube(g, [x + 3, y + 14, x + 3, y + 2], '#5a606c', 1.2); tube(g, [x + 29, y + 14, x + 29, y + 2], '#5a606c', 1.2);
  rr(g, x + 4, y + 4, 24, 6.5, 0.4, 'rgba(180,220,240,0.45)'); R(g, x + 5, y + 4.6, 22, 0.5, 'rgba(255,255,255,0.6)');
  rr(g, x + 5, y + 10, 22, 2.2, 0.6, vgrad(g, y + 10, y + 12.2, ['#b47a48', '#7a4b26']));
  rr(g, x + 0.6, y - 0.4, 30.8, 4.4, 1, vgrad(g, y - 0.4, y + 4, ['#4a80d8', '#1e4a98']));
  R(g, x + 1, y, 30, 0.6, 'rgba(255,255,255,0.45)');
}
/** construction barrier: red/white striped board on two legs, an amber lamp on top */
function barrier(g: G, x: number, y: number, v = 0) {
  dropShadow(g, () => R(g, x + 1, y + 6, 14, 3, '#000'));
  for (const s of [2, 13]) R(g, x + s, y + 3, 1.2, 11, '#d8d8d8');
  rr(g, x, y + 4, 16, 4.6, 0.4, '#f4f4f4');
  for (let i = 0; i < 4; i++) { g.fillStyle = '#d8232a'; g.beginPath(); g.moveTo(x + i * 4.2, y + 4); g.lineTo(x + i * 4.2 + 2.2, y + 4); g.lineTo(x + i * 4.2 + 0.2, y + 8.6); g.lineTo(x + i * 4.2 - 2, y + 8.6); g.closePath(); g.fill(); }
  if (v === 1) { ell(g, x + 8, y + 2.6, 1.3, 1.3, '#ffb020'); ell(g, x + 8, y + 2.6, 2.6, 2.6, 'rgba(255,176,32,0.25)'); }
}
function pump(g: G, x: number, y: number) {
  dropShadow(g, () => rr(g, x + 4, y + 2, 8, 12, 1.2, '#000'));
  rr(g, x + 4, y + 2, 8, 12, 1.2, vgrad(g, y + 2, y + 14, ['#f4f4f0', '#c8ccd2']));
  R(g, x + 4, y + 2, 8, 3.4, '#0f6a3a'); rr(g, x + 5.4, y + 6.4, 5.2, 3, 0.4, '#1a2230'); R(g, x + 6, y + 7, 2.4, 0.8, '#7ae09a');
  line(g, [x + 11.6, y + 8, x + 14, y + 10, x + 13.4, y + 13], '#1a1a1a', 0.6);
}
const vehCache = new Map<string, HTMLCanvasElement>();
/** Top-down motorbike or scooter facing down (front at the bottom), 12x22 logical, centred at (6,11). */
export function bikeTop(color: string, kind: 'bike' | 'sport' | 'scooter'): HTMLCanvasElement {
  const key = color + kind; const hit = vehCache.get(key); if (hit) return hit;
  const m = mkCanvas(12, 22), g = m.g, sc = kind === 'scooter';
  dropShadow(g, () => rr(g, 3.6, 2, 4.8, 18, 2.4, '#000'), 1.6, -1.2, 1.2, 'rgba(8,10,18,0.5)');
  rr(g, 4.6, 1.4, 2.8, 5, 1.3, '#121214'); rr(g, 4.6, 15.6, 2.8, 5, 1.3, '#121214');           // tyres
  if (sc) {
    rr(g, 3.4, 4, 5.2, 13, 2.4, hgrad(g, 3.4, 8.6, [shade(color, 0.6), shade(color, 1.25), shade(color, 0.7)]));
    rr(g, 4.2, 5, 3.6, 5, 1.6, '#1a1a1a');
  } else {
    rr(g, 4.2, 4.6, 3.6, 4.6, 1.4, '#1a1a1a');                                                  // seat
    rr(g, 3.2, 8.4, 5.6, 7.6, 2.4, hgrad(g, 3.2, 8.8, [shade(color, 0.55), shade(color, 1.35), shade(color, 0.6)])); // tank / fairing
    if (kind === 'sport') { rr(g, 3.6, 14.4, 4.8, 3.4, 1.6, hgrad(g, 3.6, 8.4, [shade(color, 0.6), shade(color, 1.2), shade(color, 0.6)])); R(g, 4.4, 14.8, 3.2, 1, 'rgba(160,210,240,0.8)'); }
  }
  line(g, [1.2, 15.2, 10.8, 15.2], '#2a2d33', 0.8); ell(g, 1.2, 15.2, 0.7, 0.5, '#111'); ell(g, 10.8, 15.2, 0.7, 0.5, '#111'); // handlebar
  ell(g, 6, 20.6, 1.3, 0.6, '#fff6c8'); R(g, 5, 1.2, 2, 0.7, '#d8262a');
  vehCache.set(key, m.c); return m.c;
}
/** Street-name plate on a pole (blue, like Athens; v=1: green direction sign). The text is drawn by the sign layer. */
function signPole(g: G, x: number, y: number) {
  ell(g, x + 8, y + 14.6, 2.2, 0.9, 'rgba(10,12,20,0.35)');
  R(g, x + 7.4, y - 3, 1.2, 17.5, hgrad(g, x + 7.4, x + 8.6, ['#3a3f48', '#9aa0aa', '#3a3f48']));
}
export const SIGN_W = 34, SIGN_H = 8.4;
function signPlate(g: G, x: number, y: number, o: Obj) {
  const px = x + 8 - SIGN_W / 2, py = y - 11, c = o.v === 1 ? '#1d6b3a' : '#1f4fa8';
  dropShadow(g, () => rr(g, px, py, SIGN_W, SIGN_H, 1.2, '#000'), 1.2, -1, 1);
  rr(g, px, py, SIGN_W, SIGN_H, 1.2, '#f4f4f0');
  rr(g, px + 0.6, py + 0.6, SIGN_W - 1.2, SIGN_H - 1.2, 0.9, vgrad(g, py, py + SIGN_H, [shade(c, 1.15), shade(c, 0.85)]));
  R(g, px + 1, py + 0.9, SIGN_W - 2, 0.5, 'rgba(255,255,255,0.3)');
}
const MARBLE = ['#ffffff', '#ece8df', '#c9c2b4', '#9a9284'];
/** Marble bust on a plinth (v=1: a whole kouros statue, two tiles tall) */
function statue(g: G, x: number, y: number, o: Obj) {
  const m = (cx: number, cy: number, rx: number, ry: number) => ell(g, cx, cy, rx, ry, rgrad(g, cx, cy, 0, Math.max(rx, ry), MARBLE.slice(0, 3).concat(MARBLE[3]), cx + rx * 0.4, cy - ry * 0.4));
  if (o.v === 1) {
    dropShadow(g, () => R(g, x + 3, y + 26, 10, 5, '#000'), 1.6, -1.6, 1.2);
    rr(g, x + 2.5, y + 26, 11, 5.5, 0.6, vgrad(g, y + 26, y + 31.5, ['#d8d2c6', '#8f887c']));
    for (const lx of [5.6, 9]) rr(g, x + lx, y + 17, 2.2, 9.4, 1, hgrad(g, x + lx, x + lx + 2.2, [MARBLE[2], MARBLE[0], MARBLE[2]]));
    rr(g, x + 4.6, y + 8.4, 6.8, 9.4, 2.4, hgrad(g, x + 4.6, x + 11.4, [MARBLE[3], MARBLE[1], MARBLE[0], MARBLE[2]]));
    for (const ax of [3.2, 11.2]) rr(g, x + ax, y + 9, 1.8, 9, 0.9, hgrad(g, x + ax, x + ax + 1.8, [MARBLE[2], MARBLE[0]]));
    m(x + 8, y + 5.6, 2.8, 3.1);
    for (let k = 0; k < 4; k++) R(g, x + 5.4 + k * 1.4, y + 3.2, 0.8, 4, 'rgba(150,140,120,0.35)'); // archaic braids
    R(g, x + 6.2, y + 12.8, 3.6, 0.4, 'rgba(120,110,95,0.4)');
    return;
  }
  dropShadow(g, () => R(g, x + 3.5, y + 8, 9, 7, '#000'), 1.2, -1.2, 1);
  rr(g, x + 3.5, y + 9.5, 9, 6, 0.6, vgrad(g, y + 9.5, y + 15.5, ['#d8d2c6', '#8f887c']));
  m(x + 8, y + 8.4, 4.4, 2.4);
  m(x + 8, y + 4.4, 2.9, 3.3);
  ell(g, x + 8, y + 6.4, 2.3, 1.9, rgrad(g, x + 8, y + 6.4, 0, 2.3, [MARBLE[1], MARBLE[2]])); // the philosopher's beard
  R(g, x + 6.6, y + 3.6, 0.8, 0.5, 'rgba(110,100,90,0.6)'); R(g, x + 8.6, y + 3.6, 0.8, 0.5, 'rgba(110,100,90,0.6)');
}
function amphora(g: G, x: number, y: number) {
  dropShadow(g, () => ell(g, x + 8, y + 9, 4, 5.5, '#000'));
  ell(g, x + 8, y + 9.5, 4.2, 5.2, rgrad(g, x + 8, y + 9.5, 0, 5.4, ['#e8935a', '#c46a3a', '#7a3a1a'], x + 9.6, y + 7.6));
  R(g, x + 3.9, y + 8.4, 8.2, 2.4, '#1a1410'); for (let k = 0; k < 4; k++) ell(g, x + 5 + k * 2, y + 9.6, 0.6, 0.9, '#c46a3a');
  rr(g, x + 6.4, y + 2, 3.2, 3.6, 0.6, hgrad(g, x + 6.4, x + 9.6, ['#7a3a1a', '#d47a48', '#7a3a1a']));
  line(g, [x + 6.4, y + 3, x + 4.6, y + 3.6, x + 5, y + 6], '#8a4424', 0.7); line(g, [x + 9.6, y + 3, x + 11.4, y + 3.6, x + 11, y + 6], '#8a4424', 0.7);
  ell(g, x + 8, y + 14.6, 1.6, 0.7, '#6a3418');
}
function carObj(g: G, x: number, y: number, o: Obj) {
  const d = (o.v === 1 ? 'down' : o.v === 2 ? 'up' : o.v === 3 ? 'left' : 'right') as any;
  blit(g, carSprite(o.c || '#c83030', d), x - 1, y - 1);
}
function doorDeco(g: G, x: number, y: number) { // back-room door on interior wall
  rr(g, x + 2, y + 1.5, 12, 14.5, 0.6, '#3a200e');
  rr(g, x + 3, y + 2.5, 10, 13.5, 0.4, vgrad(g, y + 2.5, y + 16, ['#8a5530', '#6a3e20']));
  R(g, x + 4.2, y + 4, 7.6, 4.5, 'rgba(0,0,0,0.12)'); R(g, x + 4.2, y + 10, 7.6, 4.5, 'rgba(0,0,0,0.12)');
  ell(g, x + 11, y + 10, 0.6, 0.6, '#f2c230');
}

// ground-shadow silhouettes (cast toward the bottom left: the sun sits in the north-east)
const sh = {
  tree: (g: G, x: number, y: number) => ell(g, x + 11, y + 26, 13, 6.5, '#000'),
  cypress: (g: G, x: number, y: number) => ell(g, x + 4, y + 27, 5, 5, '#000', 0.6),
};
function footShadow(dx: number, dy: number, inset: number) {
  return (g: G, x: number, y: number, o: Obj) => { const s = objSize(o); R(g, x + inset + dx, y + inset + dy, s.w * T - inset * 2, s.h * T - inset * 2, '#000'); };
}
function lampShadow(g: G, x: number, y: number) {
  g.save(); g.translate(x + 8, y + 13); g.rotate(0.45); R(g, -0.8, -1, 1.6, 26, '#000'); ell(g, 0, 26, 3.5, 2.5, '#000'); g.restore();
}

export const OBJ: Record<string, ObjDef> = {
  tree: { w: 2, h: 2, solid: true, draw: (g, x, y) => trunk(g, x, y), top: treeCanopy, shadow: sh.tree },
  orange: { w: 2, h: 2, solid: true, draw: (g, x, y) => trunk(g, x, y), top: treeCanopy, shadow: sh.tree },
  pine: { w: 2, h: 2, solid: true, draw: (g, x, y) => trunk(g, x, y), top: treeCanopy, shadow: sh.tree },
  pool: { w: 2, h: 1, solid: true, draw: (g, x, y) => poolTable(g, x, y) },
  cypress: { w: 1, h: 2, solid: true, draw: () => {}, top: cypress, shadow: sh.cypress },
  bush: { w: 1, h: 1, solid: true, draw: (g, x, y, o) => bush(g, x, y, o.x, o.y), shadow: (g, x, y) => ell(g, x + 6, y + 11, 7, 5, '#000') },
  hedge: { w: 1, h: 1, solid: true, draw: hedge, shadow: footShadow(-2, 2, 0.5) },
  bench: { w: 2, h: 1, solid: true, draw: (g, x, y) => bench(g, x, y) },
  lamp: { w: 1, h: 1, solid: true, draw: (g, x, y) => lampBase(g, x, y), top: (g, x, y) => lampTop(g, x, y), shadow: lampShadow },
  bin: { w: 1, h: 1, solid: true, draw: (g, x, y) => bin(g, x, y) },
  dumpster: { w: 2, h: 1, solid: true, draw: dumpster },
  kiosk: { w: 2, h: 2, solid: true, draw: (g, x, y) => kiosk(g, x, y), shadow: footShadow(-3, 2, 1) },
  vending: { w: 1, h: 1, solid: true, draw: vending },
  slide: { w: 2, h: 3, solid: true, draw: (g, x, y) => slide(g, x, y) },
  swings: { w: 3, h: 2, solid: true, draw: (g, x, y) => swings(g, x, y) },
  seesaw: { w: 2, h: 1, solid: true, draw: (g, x, y) => seesaw(g, x, y) },
  rider: { w: 1, h: 1, solid: true, draw: (g, x, y) => rider(g, x, y) },
  sandbox: { w: 3, h: 3, solid: false, draw: sandboxBorder },
  fence: { w: 1, h: 1, solid: true, draw: fence },
  table: { w: 2, h: 1, solid: true, draw: table },
  cafetable: { w: 1, h: 1, solid: true, draw: (g, x, y) => cafeTable(g, x, y) },
  terrace: { w: 1, h: 1, solid: true, draw: (g, x, y) => cafeTable(g, x, y) },
  counter: { w: 1, h: 1, solid: true, draw: counter },
  shelf: { w: 1, h: 1, solid: true, draw: shelf },
  pc: { w: 1, h: 1, solid: true, draw: pc },
  bed: { w: 1, h: 2, solid: true, draw: (g, x, y) => bed(g, x, y) },
  tv: { w: 1, h: 1, solid: true, draw: (g, x, y) => tv(g, x, y) },
  sofa: { w: 2, h: 1, solid: true, draw: sofa },
  plant: { w: 1, h: 1, solid: true, draw: (g, x, y) => plant(g, x, y) },
  fridge: { w: 1, h: 1, solid: true, draw: (g, x, y) => fridge(g, x, y) },
  drinks: { w: 1, h: 1, solid: true, draw: (g, x, y) => drinksFridge(g, x, y) },
  stove: { w: 1, h: 1, solid: true, draw: (g, x, y) => stove(g, x, y) },
  spit: { w: 1, h: 1, solid: true, draw: (g, x, y) => spit(g, x, y) },
  poster: { w: 1, h: 1, solid: false, draw: poster },
  frame: { w: 1, h: 1, solid: false, draw: frame },
  banner: { w: 1, h: 1, solid: false, draw: (g, x, y) => flagBanner(g, x, y) },
  backdoor: { w: 1, h: 1, solid: true, draw: (g, x, y) => doorDeco(g, x, y) },
  rug: { w: 2, h: 1, solid: false, draw: rug },
  weed: { w: 1, h: 1, solid: true, draw: (g, x, y) => weed2(g, x, y) },
  bong: { w: 1, h: 1, solid: true, draw: (g, x, y) => bong2(g, x, y) },
  stash: { w: 1, h: 1, solid: true, draw: (g, x, y) => stash2(g, x, y) },
  lavalamp: { w: 1, h: 1, solid: true, draw: (g, x, y) => lava2(g, x, y) },
  beanbag: { w: 1, h: 1, solid: true, draw: (g, x, y) => beanbag2(g, x, y) },
  ctable: { w: 2, h: 1, solid: true, draw: (g, x, y) => ctable2(g, x, y) },
  pizza: { w: 1, h: 1, solid: true, draw: (g, x, y) => pizza2(g, x, y) },
  tapestry: { w: 2, h: 1, solid: false, draw: (g, x, y) => tapestry2(g, x, y) },
  leafposter: { w: 1, h: 1, solid: false, draw: (g, x, y) => leafposter2(g, x, y) },
  minifountain: { w: 1, h: 1, solid: true, draw: (g, x, y) => { ell(g, x + 8, y + 10, 6, 4.5, '#b8b0a2'); ell(g, x + 8, y + 9.6, 4.6, 3.2, '#5ab8e0'); R(g, x + 7, y + 3, 2, 7, '#c8c0b2'); ell(g, x + 8, y + 3, 2.4, 1.4, '#9ad8f4'); } },
  railing: { w: 1, h: 1, solid: false, draw: (g, x, y, o) => { for (const sd of (o.c || 'n').split('')) { const v = sd === 'w' || sd === 'e'; if (v) { const X = x + (sd === 'w' ? 1 : 14); R(g, X, y, 1, 16, '#24262c'); for (let i = 1; i < 16; i += 3) R(g, X - 0.5, y + i, 2, 0.8, '#3a3d44'); } else { const Y = y + (sd === 'n' ? 2 : 13); R(g, x, Y, 16, 1, '#24262c'); for (let i = 1; i < 16; i += 3) R(g, x + i, Y - 4, 0.8, 5, '#3a3d44'); } } } },
  gate: { w: 1, h: 1, solid: false, draw: (g, x, y, o) => { const v = o.c === 'w' || o.c === 'e', n = (v ? o.h : o.w) || 1; for (const s of [0, n * 16 - 3]) v ? R(g, x + 6, y + s, 3, 3, '#5a5e66') : R(g, x + s, y + 2, 3, 6, '#5a5e66'); } },
  parkstatue: { w: 1, h: 1, solid: true, draw: statue },
  decks: { w: 2, h: 1, solid: true, draw: (g, x, y) => { rr(g, x + 1, y + 4, 30, 10, 1, '#1a1a1e'); ell(g, x + 8, y + 9, 4, 3, '#0a0a0c'); ell(g, x + 24, y + 9, 4, 3, '#0a0a0c'); R(g, x + 14, y + 6, 4, 6, '#3a3a42'); } },
  speaker: { w: 1, h: 1, solid: true, draw: (g, x, y) => { rr(g, x + 3, y, 10, 15, 1, '#141418'); ell(g, x + 8, y + 4, 2.5, 2.5, '#2a2a30'); ell(g, x + 8, y + 10, 3.5, 3.5, '#2a2a30'); } },
  mic: { w: 1, h: 1, solid: true, draw: (g, x, y) => { R(g, x + 7.5, y + 2, 1, 12, '#2a2a30'); ell(g, x + 8, y + 2, 2, 2.6, '#b8bcc4'); } },
  cgposter: { w: 1, h: 1, solid: false, draw: (g, x, y) => { R(g, x + 3, y + 2, 10, 12, '#3a0a1a'); R(g, x + 5, y + 5, 6, 2, '#ffd23a'); R(g, x + 5, y + 9, 6, 3, '#e0282a'); } },
  pharaohposter: { w: 1, h: 1, solid: false, draw: (g, x, y) => { R(g, x + 3, y + 2, 10, 12, '#0e1a3a'); R(g, x + 5, y + 4, 6, 8, '#f2c230'); } },
  // Mount Mercy and the Dwarf Island (r3d/mount.ts)
  treehouse: { w: 4, h: 4, solid: true, draw: (g, x, y) => { ell(g, x + 32, y + 24, 14, 12, '#6a4c34'); R(g, x + 8, y + 4, 48, 28, '#8a5a34'); ell(g, x + 32, y, 34, 16, '#3f6d38'); } }, kingcap: { w: 1, h: 1, solid: false, draw: (g, x, y) => ell(g, x + 8, y + 8, 5, 4, '#7a2ad8') }, nightpost: { w: 1, h: 1, solid: true, draw: (g, x, y) => { ell(g, x + 8, y + 10, 7, 5, '#8d8b84'); R(g, x + 4, y + 1, 8, 10, '#13203c'); } }, sunstone: { w: 1, h: 1, solid: false, draw: (g, x, y) => { ell(g, x + 8, y + 8, 7, 6, '#a89a86'); ell(g, x + 8, y + 8, 2.5, 2.5, '#f2b83a'); } }, prayerflags: { w: 3, h: 1, solid: false, draw: (g, x, y) => { for (let i = 0; i < 9; i++) R(g, x + 3 + i * 5, y + 4, 3, 4, ['#3a7ad8', '#f4f4f0', '#d8483a', '#40a060', '#f2c230'][i % 5]); } }, boulder: { w: 2, h: 2, solid: true, draw: (g, x, y) => ell(g, x + 16, y + 17, 13, 11, '#8a8a88') }, yogamat: { w: 1, h: 1, solid: false, draw: (g, x, y) => R(g, x + 4, y + 1, 8, 14, '#8a4ac8') },
  dwarfhut: { w: 2, h: 2, solid: true, draw: (g, x, y) => { ell(g, x + 16, y + 18, 11, 10, '#efe2c8'); ell(g, x + 16, y + 8, 16, 9, '#c8402a'); } }, forge: { w: 3, h: 2, solid: true, draw: (g, x, y) => { R(g, x + 6, y, 36, 24, '#6a6a70'); R(g, x + 18, y + 10, 12, 12, '#ff7a2a'); } }, brazier: { w: 1, h: 1, solid: true, draw: (g, x, y) => ell(g, x + 8, y + 8, 5, 5, '#ff8a2a') }, alebarrel: { w: 1, h: 1, solid: true, draw: (g, x, y) => ell(g, x + 8, y + 8, 6, 6, '#8a5a34') }, minecart: { w: 1, h: 1, solid: true, draw: (g, x, y) => R(g, x + 2, y + 4, 12, 9, '#7a5030') }, crystallamp: { w: 1, h: 1, solid: true, draw: (g, x, y) => R(g, x + 7, y - 4, 2, 16, '#5a3a22') },
  // the forest and the other worlds (3D models in r3d/wild.ts; flat fallback here)
  amanita: { w: 1, h: 1, solid: true, draw: (g, x, y) => { R(g, x + 6, y + 7, 3, 6, '#f0e8d8'); ell(g, x + 7.5, y + 6, 5, 3, '#d8302a'); } }, toadstool: { w: 1, h: 1, solid: false, draw: (g, x, y) => ell(g, x + 8, y + 9, 3, 2, '#a87a4a') },
  beehive: { w: 1, h: 1, solid: true, draw: (g, x, y) => R(g, x + 3, y + 3, 10, 10, '#e8c84a') }, wildhive: { w: 1, h: 2, solid: true, draw: (g, x, y) => { R(g, x + 5, y - 10, 6, 40, '#5a3e2a'); ell(g, x + 8, y + 6, 6, 8, '#c8801a'); } },
  campfire: { w: 1, h: 1, solid: true, draw: (g, x, y) => ell(g, x + 8, y + 8, 4, 4, '#ff8a2a') }, log: { w: 1, h: 1, solid: true, draw: (g, x, y) => R(g, x + 1, y + 6, 14, 5, '#6a4a2a') }, rock: { w: 1, h: 1, solid: true, draw: (g, x, y) => ell(g, x + 8, y + 9, 6, 4, '#8a8a88') }, stump: { w: 1, h: 1, solid: true, draw: (g, x, y) => ell(g, x + 8, y + 9, 4, 3, '#8a6a42') }, fern: { w: 1, h: 1, solid: false, draw: (g, x, y) => ell(g, x + 8, y + 9, 5, 3, '#4a8a3a') },
  gshroom: { w: 2, h: 2, solid: true, draw: (g, x, y) => { R(g, x + 12, y + 6, 8, 20, '#e8e0f0'); ell(g, x + 16, y + 2, 16, 9, '#c83ad8'); } }, spiraltree: { w: 1, h: 1, solid: true, draw: (g, x, y) => R(g, x + 6, y - 12, 4, 26, '#3ad8c8') }, eyeflower: { w: 1, h: 1, solid: false, draw: (g, x, y) => ell(g, x + 8, y + 5, 3, 3, '#f2f2f2') }, glowcap: { w: 1, h: 1, solid: false, draw: (g, x, y) => ell(g, x + 8, y + 9, 3, 2, '#5affd8') }, crystal: { w: 1, h: 1, solid: true, draw: (g, x, y) => R(g, x + 6, y, 4, 13, '#8a7aff') },
  glassnode: { w: 1, h: 1, solid: false, draw: (g, x, y) => { if (x >= 0) R(g, x + 5, y + 1, 5, 12, '#a8d8ff'); } }, wisp: { w: 1, h: 1, solid: false, draw: (g, x, y) => ell(g, x + 8, y + 6, 3, 3, '#fff6b0') }, pigeonking: { w: 2, h: 2, solid: true, draw: (g, x, y) => ell(g, x + 16, y + 14, 14, 12, '#8a8e9e') }, moonqueen: { w: 2, h: 2, solid: true, draw: (g, x, y) => ell(g, x + 16, y + 14, 12, 12, '#f2b82a') },
  crater: { w: 2, h: 2, solid: true, draw: (g, x, y) => ell(g, x + 16, y + 16, 13, 10, '#6a6a72') }, crack: { w: 1, h: 1, solid: true, draw: (g, x, y) => R(g, x, y, 16, 16, '#0a0a12') }, lander: { w: 3, h: 2, solid: true, draw: (g, x, y) => R(g, x + 8, y, 32, 26, '#d8b84a') }, moonrock: { w: 1, h: 1, solid: true, draw: (g, x, y) => ell(g, x + 8, y + 9, 6, 4, '#9a9aa2') }, moonflag: { w: 1, h: 1, solid: true, draw: (g, x, y) => { R(g, x + 7, y - 6, 1, 20, '#ddd'); R(g, x + 8, y - 6, 8, 5, '#3a7ad8'); } }, combrock: { w: 1, h: 1, solid: true, draw: (g, x, y) => ell(g, x + 8, y + 8, 6, 5, '#e0a02a') },
  ladder: { w: 1, h: 1, solid: false, draw: (g, x, y) => { for (const s of [4, 11]) R(g, x + s, y - 14, 1.2, 15, '#5a5e66'); for (let i = 0; i < 6; i++) R(g, x + 4, y - 13 + i * 2.6, 8.2, 0.9, '#8a9098'); } },
  scooter: { w: 1, h: 1, solid: true, draw: scooter },
  busstop: { w: 2, h: 1, solid: true, draw: (g, x, y) => busstop(g, x, y) },
  shelter: { w: 2, h: 2, solid: true, draw: (g, x, y) => { R(g, x + 2, y + 4, 2, 26, '#6a4426'); R(g, x + 28, y + 4, 2, 26, '#6a4426'); rr(g, x - 1, y - 2, 34, 9, 1, '#8a5a32'); R(g, x + 5, y + 18, 22, 3, '#a87444'); } },
  barrier: { w: 1, h: 1, solid: true, draw: (g, x, y, o) => barrier(g, x, y, o?.v) },
  bike: { w: 1, h: 1, solid: true, draw: motorbike },
  laptop: { w: 1, h: 1, solid: true, draw: (g, x, y) => laptopTable(g, x, y) },
  car: { w: 1, h: 2, solid: true, draw: carObj },
  pump: { w: 1, h: 1, solid: true, draw: (g, x, y) => pump(g, x, y) },
  statue: { w: 1, h: 1, solid: true, draw: statue },
  amphora: { w: 1, h: 1, solid: true, draw: (g, x, y) => amphora(g, x, y) },
  streetsign: { w: 1, h: 1, solid: false, draw: (g, x, y) => signPole(g, x, y), top: signPlate },
};
function poolTable(g: G, x: number, y: number) {
  dropShadow(g, () => rr(g, x, y + 1, 32, 13, 1.4, '#000'));
  rr(g, x, y + 1, 32, 13, 1.4, vgrad(g, y + 1, y + 14, ['#7a4a24', '#4a2a12']));
  R(g, x + 2, y + 3, 28, 9, rgrad(g, x + 16, y + 7.5, 0, 16, ['#3fa064', '#2a7046']));
  for (const [px, py] of [[2, 3], [16, 3], [30, 3], [2, 12], [16, 12], [30, 12]]) ell(g, x + px, y + py, 1, 0.8, '#0a0a0a');
  for (const [bx, by, c] of [[9, 7, '#f6f6f6'], [20, 6, '#e02828'], [23, 8.4, '#f2c230'], [22, 5, '#1a1a1a']] as [number, number, string][]) { ell(g, x + bx, y + by, 1, 1, c); ell(g, x + bx + 0.3, y + by - 0.3, 0.35, 0.35, 'rgba(255,255,255,0.7)'); }
}
export function objSize(o: Obj) {
  const d = OBJ[o.t];
  if (o.t === 'car') return o.v === 3 || o.v === 4 ? { w: 2, h: 1 } : { w: 1, h: 2 };
  if (o.t === 'statue' && o.v === 1) return { w: 1, h: 2 };
  return { w: o.w ?? d.w, h: o.h ?? d.h };
}
/** Default ground shadow for solid props without their own */
export function objShadow(g: G, o: Obj) {
  const d = OBJ[o.t]; if (!d) return;
  const x = o.x * T, y = o.y * T;
  if (d.shadow) return d.shadow(g, x, y, o);
  if (!d.solid || o.t === 'car') return;
}

// ---------------- Buildings ----------------
export interface Bld {
  id?: string; x: number; y: number; w: number; h: number;
  kind: 'apt' | 'house' | 'shop' | 'school';
  wall?: string; door?: number; facade?: number;
  sign?: string; signBg?: string; signFg?: string; awning?: [string, string];
  graffiti?: boolean; shutterable?: boolean;
}
export interface SignDef { x: number; y: number; w: number; h: number; text: string; fg: string; bg: string; id?: string }

const WALLS = ['#e9dcc4', '#e4dccf', '#ead6a8', '#e6cdbd', '#d8ddd6', '#ece4d8', '#d9c9b0'];

export function facadeRows(b: Bld) { return b.facade ?? (b.kind === 'house' ? 2 : 3); }
export function doorTile(b: Bld) { return { x: b.x + (b.door ?? Math.floor(b.w / 2)), y: b.y + b.h - 1 }; }

/** Building ground shadow, cast to the lower left. Taller buildings throw longer shadows. */
export function buildingShadow(g: G, b: Bld) {
  const X = b.x * T, Y = b.y * T, W = b.w * T, H = b.h * T;
  const L = 4 + facadeRows(b) * 2.2;
  g.beginPath(); g.moveTo(X, Y + 2); g.lineTo(X - L, Y + 2 + L * 0.35); g.lineTo(X - L, Y + H + L * 0.3); g.lineTo(X + W - L, Y + H + L * 0.3); g.lineTo(X + W, Y + H); g.lineTo(X + W, Y); g.closePath();
  g.fillStyle = '#000'; g.fill();
}

function rooftopClutter(g: G, X: number, Y: number, W: number, RH: number, h: (i: number) => number) {
  const r = rng(X, Y, 77);
  // stairwell box ("doma") on most apartment blocks
  if (W >= 48 && RH >= 26 && h(30) < 0.7) {
    const sx = X + 4 + Math.floor(h(31) * (W - 22)), sy = Y + 4;
    dropShadow(g, () => R(g, sx, sy, 14, 10, '#000'), 2, -2.4, 2);
    R(g, sx, sy + 3, 14, 7, vgrad(g, sy + 3, sy + 10, ['#d9d1c2', '#b6ad9c']));
    rr(g, sx - 0.4, sy - 0.4, 14.8, 4, 0.5, vgrad(g, sy, sy + 3.6, ['#cfc8ba', '#a9a294']));
    R(g, sx + 9, sy + 4.5, 3.2, 5.5, '#5a4634'); R(g, sx + 1.5, sy + 5, 3, 2.4, '#3a4a5a');
  }
  const n = Math.max(1, Math.floor(W * RH / 1300));
  for (let i = 0; i < n; i++) {
    if (RH < 24) break;
    const sx = X + 6 + Math.floor(((i + h(i + 3) * 0.6) / n) * (W - 24)), sy = Y + 6 + Math.floor(h(i + 7) * Math.max(1, RH - 26));
    const kind = h(i + 11);
    if (kind < 0.5) { // solar water heater: white tank + tilted blue panel
      dropShadow(g, () => R(g, sx, sy, 14, 14, '#000'), 1.6, -2, 1.6);
      rr(g, sx, sy, 14, 4.4, 2, vgrad(g, sy, sy + 4.4, ['#ffffff', '#e2e2e2', '#9e9e9e']));
      R(g, sx, sy + 4.4, 14, 9.6, '#cfd3d8');
      R(g, sx + 0.6, sy + 5, 12.8, 8.4, vgrad(g, sy + 5, sy + 13.4, ['#3e5c96', '#1c2f5a']));
      for (let k = 3.2; k < 13; k += 3.2) R(g, sx + 0.6 + k, sy + 5, PX * 1.5, 8.4, 'rgba(160,190,230,0.5)');
      g.save(); g.beginPath(); g.rect(sx + 0.6, sy + 5, 12.8, 8.4); g.clip(); g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(sx + 3, sy + 13.4); g.lineTo(sx + 8, sy + 5); g.lineTo(sx + 10.5, sy + 5); g.lineTo(sx + 5.5, sy + 13.4); g.fill(); g.restore();
    } else if (kind < 0.72) { // AC condensers
      for (const [ox, oy] of [[0, 0], [12, 2]]) {
        dropShadow(g, () => R(g, sx + ox, sy + oy, 9.5, 7, '#000'));
        rr(g, sx + ox, sy + oy, 9.5, 7, 0.6, vgrad(g, sy + oy, sy + oy + 7, ['#f0f0f0', '#bfc2c6']));
        ell(g, sx + ox + 4, sy + oy + 3.5, 2.6, 2.6, rgrad(g, sx + ox + 4, sy + oy + 3.5, 0, 2.6, ['#3a3d44', '#6a6f78', '#2a2d33']));
        for (let k = 0; k < 4; k++) R(g, sx + ox + 7.4, sy + oy + 1 + k * 1.4, 1.4, PX * 1.5, '#8a8f98');
      }
    } else if (kind < 0.86) { // black water tanks
      for (const ox of [0, 9]) { dropShadow(g, () => ell(g, sx + ox + 4, sy + 4, 4, 4, '#000')); ell(g, sx + ox + 4, sy + 4, 4, 4, rgrad(g, sx + ox + 4, sy + 4, 0, 4, ['#5a5e66', '#22252a', '#101114'], sx + ox + 5, sy + 2.6)); ell(g, sx + ox + 4, sy + 4, 1.2, 1.2, '#3a3d44'); }
    } else { // laundry line
      line(g, [sx, sy + 10, sx, sy], '#5a5f68', 0.5); line(g, [sx + 22, sy + 10, sx + 22, sy], '#5a5f68', 0.5); line(g, [sx, sy + 1, sx + 22, sy + 1.4], '#c8ccd4', PX * 1.5);
      const cl = ['#e04040', '#ffffff', '#3a7ad8', '#f2c230', '#e070c0', '#7ad0a0'];
      for (let k = 2; k < 20; k += 4.5) { const c = cl[Math.floor(h(k) * cl.length)], ch = 4 + h(k + 1) * 3; dropShadow(g, () => R(g, sx + k, sy + 1.4, 3.4, ch, c), 1, -1.6, 1.2); R(g, sx + k, sy + 1.4, 3.4, ch, vgrad(g, sy, sy + ch + 1.4, [shade(c, 1.1), shade(c, 0.82)])); }
    }
  }
  // antenna + satellite dish
  if (h(40) < 0.8) { const ax = X + W - 10; line(g, [ax - 1.6, Y + 15, ax, Y + 4], 'rgba(0,0,0,0.22)', 0.6); line(g, [ax, Y + 14, ax, Y + 4], '#3e434c', 0.5); line(g, [ax - 4, Y + 5, ax + 4, Y + 5], '#3e434c', 0.45); line(g, [ax - 3, Y + 8, ax + 3, Y + 8], '#3e434c', 0.45); }
  if (h(41) < 0.5 && RH >= 20) { const dx = X + 8 + h(42) * (W - 16), dy = Y + RH - 9; dropShadow(g, () => ell(g, dx, dy, 3, 2.4, '#000')); ell(g, dx, dy, 3, 2.4, rgrad(g, dx, dy, 0, 3, ['#ffffff', '#c8ccd2'], dx + 1, dy - 1)); }
  void r;
}

/** set while the 3D renderer paints a wall: railings, awnings, plants, AC units and roof clutter are real models there */
export const FLAT = { wall: false };
export function drawBuilding(g: G, b: Bld, signs: SignDef[], wins?: { x: number; y: number; w: number; h: number }[]) {
  const X = b.x * T, Y = b.y * T, W = b.w * T;
  const f = facadeRows(b), rr_ = b.h - f;
  const RH = rr_ * T, Y2 = Y + RH, FH = f * T;
  const wall = b.wall || WALLS[Math.floor(hash(b.x, b.y, 1) * WALLS.length)];
  const h = (i: number) => hash(b.x * 7 + i, b.y * 13 + i, 99);
  const r = rng(b.x, b.y, 55);

  // ---- roof
  if (b.kind === 'house') {
    // terracotta tiles in rows, ridge across the middle
    R(g, X, Y, W, RH, '#8e3f28');
    for (let ry = 0; ry < RH; ry += 3.2) {
      const rowLight = 1 - Math.abs(ry - RH / 2) / RH * 0.5;
      for (let i = (Math.floor(ry / 3.2) % 2) * 1.5; i < W; i += 3) {
        const v = hash(Math.floor(i), Math.floor(ry), b.x);
        rr(g, X + i, Y + ry, 2.7, 3.6, 1.2, hgrad(g, X + i, X + i + 2.7, [shade('#9c4529', rowLight * 0.9), shade(mix('#cf6e48', '#d98258', v), rowLight), shade('#9c4529', rowLight * 0.85)]));
      }
      R(g, X, Y + ry + 3.1, W, 0.4, 'rgba(60,20,10,0.35)');
    }
    R(g, X, Y + RH / 2 - 1.5, W, 3, vgrad(g, Y + RH / 2 - 1.5, Y + RH / 2 + 1.5, ['#e08a62', '#a4482c', '#6e2c1a']));
    R(g, X, Y, 1, RH, 'rgba(60,20,10,0.6)'); R(g, X + W - 1, Y, 1, RH, 'rgba(60,20,10,0.6)');
    if (h(1) < 0.7) { const cx = X + 8 + Math.floor(h(2) * (W - 24)); dropShadow(g, () => R(g, cx, Y + 2, 7, 8, '#000'), 1.4, -2, 1.6); R(g, cx, Y + 2, 7, 8, vgrad(g, Y + 2, Y + 10, ['#b0a596', '#7a7064'])); R(g, cx + 1, Y + 2.6, 5, 2, '#3a332c'); }
  } else {
    const roofC = b.kind === 'school' ? '#b9ad9a' : mix('#aea697', '#bdb5a6', h(3));
    R(g, X, Y, W, RH, roofC);
    // insulation pavers and weathering
    for (let yy = Y + 3; yy < Y + RH - 2; yy += 5) R(g, X + 2, yy, W - 4, PX, 'rgba(70,64,54,0.16)');
    for (let xx = X + 3 + (h(5) * 5); xx < X + W - 2; xx += 5) R(g, xx, Y + 2, PX, RH - 4, 'rgba(70,64,54,0.12)');
    speckle(g, X, Y, W, RH, W * RH * 0.15, ['rgba(70,64,54,0.25)', 'rgba(255,255,250,0.25)', 'rgba(120,110,90,0.2)'], r);
    for (let i = 0; i < 3; i++) { const cx = X + r() * W, cy = Y + r() * RH, rad = 3 + r() * 5; ell(g, cx, cy, rad, rad * 0.7, rgrad(g, cx, cy, 0, rad, ['rgba(60,54,44,0.16)', 'rgba(60,54,44,0)'])); }
    // parapet: lit top/right, shaded left/bottom, with an inner shadow
    R(g, X + 2, Y + 2, W - 4, 3, vgrad(g, Y + 2, Y + 5, ['rgba(20,18,14,0.28)', 'rgba(20,18,14,0)']));
    R(g, X + W - 5, Y + 2, 3, RH - 4, hgrad(g, X + W - 5, X + W - 2, ['rgba(20,18,14,0)', 'rgba(20,18,14,0.18)']));
    R(g, X, Y, W, 2, vgrad(g, Y, Y + 2, ['#ece6da', '#cbc4b6']));
    R(g, X, Y, 2, RH, hgrad(g, X, X + 2, ['#d8d1c3', '#b6ae9f']));
    R(g, X + W - 2, Y, 2, RH, hgrad(g, X + W - 2, X + W, ['#f0ebe0', '#d6cfc1']));
    R(g, X, Y + RH - 2, W, 2, vgrad(g, Y + RH - 2, Y + RH, ['#d9d2c4', '#a7a093']));
    R(g, X, Y, W, PX, 'rgba(50,44,36,0.6)'); R(g, X, Y, PX, RH, 'rgba(50,44,36,0.6)'); R(g, X + W - PX, Y, PX, RH, 'rgba(50,44,36,0.6)');
    if (!FLAT.wall) rooftopClutter(g, X, Y, W, RH, h);
  }
  // cornice and its shadow onto the facade
  R(g, X - 0.4, Y2 - 0.6, W + 0.8, 1.6, vgrad(g, Y2 - 0.6, Y2 + 1, [shade(wall, 1.1), shade(wall, 0.55)]));

  // ---- facade
  R(g, X, Y2 + 1, W, FH - 1, vgrad(g, Y2, Y2 + FH, [shade(wall, 1.02), shade(wall, 0.88)]));
  R(g, X, Y2 + 1, W, 3, vgrad(g, Y2 + 1, Y2 + 4, ['rgba(0,0,0,0.22)', 'rgba(0,0,0,0)']));
  speckle(g, X, Y2, W, FH, W * FH * 0.12, ['rgba(110,96,76,0.14)', 'rgba(255,255,250,0.18)'], r);
  R(g, X, Y2, 1.4, FH, hgrad(g, X, X + 1.4, [shade(wall, 0.6), shade(wall, 0.85)]));
  R(g, X + W - 3, Y2, 3, FH, hgrad(g, X + W - 3, X + W, [rgba(shade(wall, 0.9), 0), shade(wall, 0.75)]));
  const shutter = h(50) < 0.5 ? '#3d6e4c' : (h(51) < 0.5 ? '#7a4a2a' : '#3a6080');
  const tenta: [string, string] = h(52) < 0.5 ? ['#3e7a5a', '#e8e0cc'] : ['#c8743a', '#ece2cc'];
  for (let row = 0; row < f - 1; row++) { // upper floors
    const fy = Y2 + row * T;
    // floor slab band (very Athens: one concrete band per floor)
    if (row > 0) { R(g, X, fy - 0.2, W, 1.3, shade(wall, 0.84)); R(g, X, fy - 0.2, W, PX, 'rgba(255,255,255,0.35)'); }
    for (let i = 0; i < b.w; i++) {
      const wx = X + i * T;
      if (i === 0 && b.w > 3 && h(60 + row) < 0.3) continue;
      const closed = h(i * 5 + row + 70) < 0.25;
      // grime streak under the window
      R(g, wx + 4.5, fy + 12, 7, 4, vgrad(g, fy + 12, fy + 16, ['rgba(90,78,60,0.12)', 'rgba(90,78,60,0)']));
      rr(g, wx + 3.4, fy + 2.4, 9.2, 10, 0.3, '#f4f0e6');
      if (closed) {
        R(g, wx + 4, fy + 3, 8, 9, vgrad(g, fy + 3, fy + 12, [shade(shutter, 1.15), shade(shutter, 0.8)]));
        for (let k = 3.6; k < 12; k += 1.1) R(g, wx + 4, fy + k, 8, PX * 1.6, rgba(shade(shutter, 0.55), 0.7));
        R(g, wx + 7.9, fy + 3, PX * 2, 9, shade(shutter, 0.5));
      } else {
        if (wins && !(b.sign !== undefined && row === f - 2) && h(i * 11 + row * 5 + 300) < 0.45) wins.push({ x: wx + 4.4, y: fy + 3.4, w: 7.2, h: 8.2 });
        R(g, wx + 4.4, fy + 3.4, 7.2, 8.2, vgrad(g, fy + 3.4, fy + 11.6, ['#8ea8c0', '#3a4e66', '#1e2a3a']));
        g.save(); g.beginPath(); g.rect(wx + 4.4, fy + 3.4, 7.2, 8.2); g.clip(); g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(wx + 4.4, fy + 9); g.lineTo(wx + 9, fy + 3.4); g.lineTo(wx + 11, fy + 3.4); g.lineTo(wx + 4.4, fy + 11); g.fill(); g.restore();
        if (h(i + row * 7 + 75) < 0.35) R(g, wx + 4.4, fy + 3.4, 3, 8.2, vgrad(g, fy + 3.4, fy + 11.6, ['rgba(240,230,210,0.85)', 'rgba(200,190,170,0.85)'])); // curtain
        R(g, wx + 7.8, fy + 3.4, PX * 1.6, 8.2, '#f4f0e6');
        R(g, wx + 1.8, fy + 2.6, 1.8, 9.6, vgrad(g, fy, fy + 12, [shade(shutter, 1.1), shade(shutter, 0.75)])); R(g, wx + 12.4, fy + 2.6, 1.8, 9.6, vgrad(g, fy, fy + 12, [shade(shutter, 1.1), shade(shutter, 0.75)]));
      }
      if (!FLAT.wall && b.kind === 'apt' && h(i + row * 3 + 80) < 0.12) { dropShadow(g, () => R(g, wx + 5, fy + 12.6, 6, 3, '#000'), 0.8, -0.6, 0.8); rr(g, wx + 5, fy + 12.6, 6, 3, 0.4, vgrad(g, fy + 12.6, fy + 15.6, ['#f2f2f2', '#c2c5ca'])); ell(g, wx + 8, fy + 14.1, 1, 1, '#6a6f78'); }
    }
    if (!FLAT.wall && (b.kind === 'apt' || b.kind === 'shop')) {
      // striped awning ("tenta") over some balconies
      if (h(row + 95) < 0.35) {
        const ay = fy + 1.4;
        for (let i = 0; i < W - 2; i += 2.4) R(g, X + 1 + i, ay, Math.min(2.4, W - 2 - i), 3.6, vgrad(g, ay, ay + 3.6, (Math.round(i / 2.4) % 2 ? [tenta[1], shade(tenta[1], 0.8)] : [tenta[0], shade(tenta[0], 0.7)])));
        R(g, X + 1, ay + 3.6, W - 2, 1.4, vgrad(g, ay + 3.6, ay + 5, ['rgba(0,0,0,0.25)', 'rgba(0,0,0,0)']));
      }
      // balcony slab and railing
      R(g, X + 0.5, fy + 13.4, W - 1, 1.6, vgrad(g, fy + 13.4, fy + 15, [shade(wall, 1.12), shade(wall, 0.8)]));
      R(g, X + 1, fy + 15, W - 2, 1, vgrad(g, fy + 15, fy + 16, ['rgba(0,0,0,0.28)', 'rgba(0,0,0,0)']));
      R(g, X + 1, fy + 9.4, W - 2, 0.7, '#2c3037'); R(g, X + 1, fy + 9.4, W - 2, PX, 'rgba(255,255,255,0.4)');
      for (let k = X + 2; k < X + W - 2; k += 1.4) R(g, k, fy + 10, PX * 1.4, 3.4, 'rgba(36,40,46,0.85)');
      for (let i = 0; i < b.w; i++) if (h(i + row + 90) < 0.28) { // potted plants
        const px = X + i * T + (h(i + 91) < 0.5 ? 2.5 : 11.5);
        rr(g, px, fy + 10.6, 3, 2.8, 0.5, hgrad(g, px, px + 3, ['#8a4024', '#d47448']));
        foliage(g, px + 1.5, fy + 9.2, 2.2, ['#24452a', '#3f6d38', '#5e9147', '#9cc46a'], r, 0.6);
        if (h(i + 93) < 0.5) ell(g, px + 1, fy + 8.4, 0.6, 0.6, '#e0405a');
      }
    }
  }
  // ---- ground floor
  const gy = Y2 + (f - 1) * T;
  const dt = b.door ?? Math.floor(b.w / 2);
  const dx = X + dt * T;
  R(g, X, gy + 14.4, W, 1.6, vgrad(g, gy + 14.4, gy + 16, ['#d6d0c4', '#9a9488'])); // marble plinth
  if (b.kind === 'shop') {
    R(g, X + 0.6, gy + 0.6, W - 1.2, 14, '#2e2622');
    for (let i = 0; i < b.w; i++) {
      if (i === dt) continue;
      const wx = X + i * T;
      if (wins && !b.shutterable) wins.push({ x: wx + 1, y: gy + 2.6, w: 14, h: 11.4 });
      R(g, wx + 1, gy + 2.6, 14, 11.4, vgrad(g, gy + 2.6, gy + 14, ['#a6d0de', '#6a98aa', '#3e5e6c']));
      const it = ['#e04040', '#f2c230', '#40b060', '#ffffff', '#3a7ad8', '#e070c0'];
      for (let k = 0; k < 4; k++) { const c = it[Math.floor(h(i * 3 + k + 100) * it.length)]; rr(g, wx + 2.4 + k * 3.2, gy + 9.4 - h(k + i) * 2, 2.6, 3.6 + h(k + i) * 2, 0.4, vgrad(g, gy + 8, gy + 13, [shade(c, 1.2), shade(c, 0.8)])); }
      R(g, wx + 1, gy + 12.4, 14, 1.6, '#5a4a3e');
      g.save(); g.beginPath(); g.rect(wx + 1, gy + 2.6, 14, 11.4); g.clip(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(wx + 1, gy + 10); g.lineTo(wx + 8, gy + 2.6); g.lineTo(wx + 11, gy + 2.6); g.lineTo(wx + 2.5, gy + 14); g.lineTo(wx + 1, gy + 14); g.fill(); g.restore();
    }
    rr(g, dx + 2, gy + 1.6, 12, 14.4, 0.4, '#1e2228');
    R(g, dx + 3, gy + 2.6, 10, 13.4, vgrad(g, gy + 2.6, gy + 16, ['#8ab8cc', '#3e6070']));
    R(g, dx + 4, gy + 3.4, 2, 8, 'rgba(255,255,255,0.35)'); rr(g, dx + 10.8, gy + 7.6, 0.8, 3.4, 0.3, '#e0e0e0');
    // fabric awning with scalloped edge
    const [a1, a2] = b.awning || ['#c83a3a', '#f4eee0'];
    if (!FLAT.wall) { for (let i = 0; i < W; i += 4) R(g, X + i, gy - 3.4, Math.min(4, W - i), 6, vgrad(g, gy - 3.4, gy + 2.6, (i / 4) % 2 ? [shade(a2, 1.05), shade(a2, 0.78)] : [shade(a1, 1.15), shade(a1, 0.72)]));
    for (let i = 0; i < W; i += 4) { g.fillStyle = (i / 4) % 2 ? shade(a2, 0.78) : shade(a1, 0.72); g.beginPath(); g.arc(X + i + 2, gy + 2.6, 2, 0, Math.PI); g.fill(); }
    R(g, X, gy - 3.4, W, 0.6, 'rgba(255,255,255,0.4)'); }
    R(g, X + 0.6, gy + 4.6, W - 1.2, 2.4, vgrad(g, gy + 4.6, gy + 7, ['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)']));
    if (b.sign !== undefined) {
      const sy = gy - 13.4, bg = b.signBg || '#202838';
      dropShadow(g, () => rr(g, X + 2, sy, W - 4, 9, 1.2, '#000'), 1.2, -0.8, 0.8);
      rr(g, X + 2, sy, W - 4, 9, 1.2, vgrad(g, sy, sy + 9, [shade(bg, 1.25), shade(bg, 0.7)]));
      rr(g, X + 2.6, sy + 0.6, W - 5.2, 7.8, 0.9, bg);
      R(g, X + 3, sy + 0.8, W - 6, 0.7, 'rgba(255,255,255,0.25)');
      signs.push({ x: X + 3, y: sy + 1, w: W - 6, h: 7, text: b.sign, fg: b.signFg || '#ffffff', bg, id: b.id });
    }
  } else if (b.kind === 'school') {
    for (let i = 0; i < b.w; i++) {
      if (i === dt) continue; const wx = X + i * T;
      rr(g, wx + 2, gy + 2, 12, 10, 0.3, '#f4f0e6'); R(g, wx + 2.8, gy + 2.8, 10.4, 8.4, vgrad(g, gy + 2.8, gy + 11.2, ['#7e9ab4', '#2e4a66']));
      R(g, wx + 7.8, gy + 2.8, 0.5, 8.4, '#f4f0e6'); R(g, wx + 2.8, gy + 6.8, 10.4, 0.5, '#f4f0e6');
    }
    rr(g, dx + 1, gy + 1, 14, 15, 0.4, '#3a2e28'); R(g, dx + 2, gy + 2, 5.8, 14, vgrad(g, gy + 2, gy + 16, ['#3e72c8', '#1e4a98'])); R(g, dx + 8.2, gy + 2, 5.8, 14, vgrad(g, gy + 2, gy + 16, ['#3e72c8', '#1e4a98']));
    if (b.sign) { const sy = gy - 13.4; rr(g, X + 8, sy, W - 16, 9, 1.2, vgrad(g, sy, sy + 9, ['#3e72c8', '#1e4a98'])); signs.push({ x: X + 9, y: sy + 1, w: W - 18, h: 7, text: b.sign, fg: '#ffffff', bg: '#2a5aa8' }); }
  } else {
    for (let i = 0; i < b.w; i++) {
      if (i === dt) continue;
      const wx = X + i * T;
      if (b.kind === 'apt' && h(i + 120) < 0.25) { // garage roller
        R(g, wx + 1, gy + 1.6, 14, 12.8, vgrad(g, gy + 1.6, gy + 14.4, ['#b8bcc2', '#82868c']));
        for (let k = 2.4; k < 14.4; k += 1.3) R(g, wx + 1, gy + k, 14, PX * 1.6, 'rgba(60,62,66,0.55)');
      } else {
        rr(g, wx + 3.4, gy + 2.4, 9.2, 9.2, 0.3, '#f4f0e6');
        R(g, wx + 4, gy + 3, 8, 8, vgrad(g, gy + 3, gy + 11, ['#7e96ae', '#2a3a4e']));
        for (let k = 5; k < 12; k += 1.6) R(g, wx + k, gy + 3, 0.45, 8, '#22252a'); // security bars
        R(g, wx + 3, gy + 11.4, 10, 0.8, shade(wall, 0.7));
      }
    }
    if (b.kind === 'house') {
      rr(g, dx + 3, gy + 1, 10, 15, 0.6, '#3a200e');
      R(g, dx + 4, gy + 2, 8, 14, vgrad(g, gy + 2, gy + 16, ['#9a6238', '#6a3e20']));
      R(g, dx + 5, gy + 3, 6, 5, 'rgba(0,0,0,0.12)'); R(g, dx + 5, gy + 9, 6, 6, 'rgba(0,0,0,0.12)'); ell(g, dx + 10.4, gy + 9.4, 0.6, 0.6, '#f2c230');
    } else {
      rr(g, dx + 1, gy + 1, 14, 15, 0.4, '#a8aeb6');
      R(g, dx + 2, gy + 2, 12, 14, vgrad(g, gy + 2, gy + 16, ['#5a7088', '#2a3848']));
      R(g, dx + 7.8, gy + 2, 0.5, 14, '#a8aeb6'); R(g, dx + 3.4, gy + 3, 1.6, 9, 'rgba(255,255,255,0.3)'); R(g, dx + 9.4, gy + 3, 1.6, 9, 'rgba(255,255,255,0.2)');
      rr(g, dx + 13.6, gy + 4, 0.9, 5, 0.3, '#e8e8e8');
    }
    R(g, dx, gy + 15.2, 16, 0.8, '#8a8478');
  }
  if (b.graffiti) {
    const cols = ['#e0409a', '#3ab0ff', '#7ae03a', '#ffd23a', '#202020'];
    for (let k = 0; k < 4; k++) {
      const i = Math.floor(h(200 + k) * b.w); if (i === dt) continue;
      const px = X + i * T + 2, py = gy + 5 + Math.floor(h(210 + k) * 5), c = cols[k % cols.length];
      const pts: number[] = []; for (let s = 0; s <= 11; s += 1) pts.push(px + s, py + Math.sin(s * 1.3 + k) * 2.2 + (s % 3 === 0 ? -1.4 : 0));
      g.save(); g.shadowColor = rgba(c, 0.6); g.shadowBlur = 0.8 * D; line(g, pts, c, 0.75); g.restore();
    }
  }
}

/** Metal roller shutter drawn over a shopfront when the shop is closed. */
export function drawShutter(g: G, b: Bld, t: number) {
  const X = b.x * T, W = b.w * T, gy = (b.y + b.h - 1) * T;
  R(g, X + 0.6, gy - 2.4, W - 1.2, 18, '#4a4e56');
  R(g, X + 1.4, gy - 1.6, W - 2.8, 16.2, vgrad(g, gy - 1.6, gy + 14.6, ['#c2c6cc', '#8e9298']));
  for (let k = 0; k < 16; k += 1.6) { R(g, X + 1.4, gy - 1.6 + k, W - 2.8, PX * 2, 'rgba(70,72,78,0.6)'); R(g, X + 1.4, gy - 1.6 + k + PX * 2, W - 2.8, PX, 'rgba(255,255,255,0.35)'); }
  R(g, X + 1.4, gy + 14, W - 2.8, 0.8, '#2e3036');
  const px = X + Math.floor(W / 2) - 7;
  dropShadow(g, () => R(g, px, gy + 2, 14, 9, '#000'), 0.6, -0.4, 0.4);
  R(g, px, gy + 2, 14, 9, '#f6f4ec'); R(g, px + 2, gy + 3.6, 10, 1.4, '#d02020'); R(g, px + 2, gy + 6, 8, 0.6, '#3a3d44'); R(g, px + 2, gy + 7.6, 9, 0.6, '#3a3d44');
  const pts: number[] = []; for (let s = 0; s <= 10; s += 0.5) pts.push(X + 6 + s, gy + 9 + Math.sin(s + t) * 1.5);
  g.save(); g.shadowColor = 'rgba(224,64,154,0.6)'; g.shadowBlur = D; line(g, pts, '#e0409a', 0.7); g.restore();
}
