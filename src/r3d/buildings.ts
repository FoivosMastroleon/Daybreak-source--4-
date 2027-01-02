// @ts-nocheck
// Everything that sticks out of a building: window frames, sills, louvred shutters, balconies, awnings, doors, cornices,
// drainpipes, clay roof tiles, parapets and what Athenians keep on the roof. One merged mesh set per building, so it all
// fades together when you walk behind it.
import * as THREE from 'three';
import { T, hash } from '../core';
import { facadeRows, doorTile, shade, mix } from '../gfx';
import { S_T, S_P } from './props';
import { roofItems } from '../roofs';
import { surface } from './surfaces';
const VS = 1.5, FL = T * S_P * VS;

const S1 = new THREE.Vector3(), _col = new Map(), TM = new THREE.Matrix4(), TN = new THREE.Matrix3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
const _g = new Map(); const tpl = (k, f) => { if (!_g.has(k)) { const g = f(); const q = g.index ? g.toNonIndexed() : g; _g.set(k, { p: q.attributes.position.array, n: q.attributes.normal.array, c: q.attributes.position.count }); } return _g.get(k); };
/** collects transformed copies of little shapes into one coloured mesh */
class Build {
  p = []; n = []; c = []; base = new THREE.Matrix4();
  put(t, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, k2 = 1) {
    TM.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S1.set(sx, sy, sz)).premultiply(this.base); TN.getNormalMatrix(TM); let q = _col.get(col); if (!q) { C.set(col); _col.set(col, q = [C.r, C.g, C.b]); }
    const m = TM.elements, k = TN.elements, a = t.p, b = t.n, P = this.p, N = this.n, K = this.c, r = q[0] * k2, g = q[1] * k2, bl = q[2] * k2;
    for (let i = 0, e = t.c * 3; i < e; i += 3) { const X = a[i], Y = a[i + 1], Z = a[i + 2]; P.push(m[0] * X + m[4] * Y + m[8] * Z + m[12], m[1] * X + m[5] * Y + m[9] * Z + m[13], m[2] * X + m[6] * Y + m[10] * Z + m[14]); const u = b[i], v = b[i + 1], w = b[i + 2], nx = k[0] * u + k[3] * v + k[6] * w, ny = k[1] * u + k[4] * v + k[7] * w, nz = k[2] * u + k[5] * v + k[8] * w, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); N.push(nx * l, ny * l, nz * l); K.push(r, g, bl); }
  }
  box(x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) { if (h > 0.95 && !rx && !rz) { const n = Math.ceil(h / 0.55), q = h / n; for (let i = 0; i < n; i++) this.put(tpl('box', () => new THREE.BoxGeometry(1, 1, 1)), x, y - h / 2 + (i + 0.5) * q, z, w, q, d, col, rx, ry, rz); return; }   // (tall ones in pieces: a house that turns on its foot has no straight posts, bend.ts)
    this.put(tpl('box', () => new THREE.BoxGeometry(1, 1, 1)), x, y, z, w, h, d, col, rx, ry, rz); }
  quad(x, y, z, w, h, col, rx = 0, ry = 0, rz = 0) { this.put(tpl('q', () => new THREE.PlaneGeometry(1, 1)), x, y, z, w, h, 1, col, rx, ry, rz); }
  cyl(x, y, z, r, h, col, rx = 0, ry = 0, rz = 0, r2?) { this.put(tpl('cy' + (r2 ?? 1), () => new THREE.CylinderGeometry(r2 ?? 1, 1, 1, 12)), x, y, z, r, h, r, col, rx, ry, rz); }
  ball(x, y, z, r, col, s = [1, 1, 1]) { this.put(tpl('ba', () => new THREE.SphereGeometry(1, 12, 9)), x, y, z, r * s[0], r * s[1], r * s[2], col); }
  leaf(x, y, z, r, col, seed) { this.put(tpl('ic', () => new THREE.IcosahedronGeometry(1, 1)), x, y, z, r, r * 0.85, r, col, seed, seed * 2, 0); for (let k = 0; k < 7; k++) { const a = seed * 9 + k * 0.9; this.put(tpl('lf', () => { const g = new THREE.PlaneGeometry(1, 0.42, 2, 1); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, -Math.abs(q.getX(i)) * 0.5); g.computeVertexNormals(); return g; }), x + Math.cos(a) * r * 0.8, y + r * (0.1 + (k % 3) * 0.35), z + Math.sin(a) * r * 0.8, r * 1.1, r * 1.1, r, col, -0.9, -a, (k % 2 - 0.5), 1.15 + (k % 3) * 0.12); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
const barrel = () => tpl('barrel', () => { const g = new THREE.CylinderGeometry(1, 0.86, 1, 7, 1, true, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); return g; });
const FLOWER = ['#e0405a', '#f2c230', '#f4f0e8', '#c86ad8', '#f08a40', '#e8508a'];

/** the painted wall gets dirtier where rain runs: under sills and slabs, at the foot, in the corners */
export function weather(c: HTMLCanvasElement, seed: number, plinth = true) {
  const g = c.getContext('2d'), W = c.width, H = c.height; let a = (seed * 7919 + 13) >>> 0; const r = () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
  for (let i = 0; i < W / 26; i++) { const x = r() * W, y = r() * H * 0.7, l = 20 + r() * 90, w = 2 + r() * 7; const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, `rgba(70,58,44,${0.07 + r() * 0.09})`); gr.addColorStop(1, 'rgba(70,58,44,0)'); g.fillStyle = gr; g.fillRect(x, y, w, l); }
  for (let i = 0; i < 5; i++) { const x = r() * W, y = r() * H, q = 20 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(${r() < 0.5 ? '255,250,235' : '96,82,62'},0.11)`); gr.addColorStop(1, 'rgba(120,100,80,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
  if (plinth) { const gr = g.createLinearGradient(0, H * 0.86, 0, H); gr.addColorStop(0, 'rgba(50,42,34,0)'); gr.addColorStop(1, 'rgba(50,42,34,0.3)'); g.fillStyle = gr; g.fillRect(0, H * 0.86, W, H * 0.14); }
  if (r() < 0.6) { g.strokeStyle = 'rgba(60,50,40,0.35)'; g.lineWidth = 1; let x = r() * W, y = r() * H * 0.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 12; k++) { x += (r() - 0.5) * 9; y += 3 + r() * 6; g.lineTo(x, y); } g.stroke(); }
}
export function wallNormal(mat, wu: number, hu: number) { const n = surface('plaster').normal.clone(); n.repeat.set(wu / 5, hu / 5); n.needsUpdate = true; mat.normalMap = n; mat.normalScale = new THREE.Vector2(0.55, 0.55); }

/** a graffiti piece on the ground floor, between the door and a corner: which tiles it covers (they get a blank wall), or null */
export function frontPiece(b, def) {
  if (def.clean) return null;
  if (!((b.kind === 'apt' || b.kind === 'house' || b.kind === 'school' || (b.kind === 'shop' && !b.sign)) && b.w >= 4) || b.kind === 'shop') return null;
  let q = Math.imul(b.x, 374761393) + Math.imul(b.y, 668265263) + Math.imul(13, 1274126177) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); if (((q ^ (q >>> 16)) >>> 0) / 4294967296 >= 0.55) return null;
  const d = b.door ?? Math.floor(b.w / 2), bays = (def.ladders || []).filter(l => def.blds[l.bld] === b).map(l => l.x - b.x);
  // the longest free run of wall that isn't the door or a ladder
  let best = null, s = -1; for (let i = 0; i <= b.w; i++) { const wall = i < b.w && i !== d && !bays.includes(i); if (wall && s < 0) s = i; if (!wall && s >= 0) { if (!best || i - s > best.to - best.from) best = { from: s, to: i }; s = -1; } }
  if (!best || best.to - best.from < 2) return null; if (best.to - best.from > 3) best = best.from > d ? { from: best.to - 3, to: best.to } : { from: best.from, to: best.from + 3 }; return best;
}

export function buildingParts(b, def, world) {
  const B = new Build(), G = new Build(), M = new Build(), W = new Build();   // matte, glass, metal, emissive lamps
  const h = i => hash(b.x * 7 + i, b.y * 13 + i, 99), f = facadeRows(b), H = f * FL, x0 = b.x * S_T, x1 = (b.x + b.w) * S_T, z0 = b.y * S_T, z1 = (b.y + b.h) * S_T, w = x1 - x0, d = z1 - z0, wall = b.wall || '#e4dccf';
  const trim = mix(shade(wall, 1.12), '#ffffff', 0.35), shut = h(50) < 0.5 ? '#3d6e4c' : h(51) < 0.5 ? '#7a4a2a' : '#3a6080', dt = b.door ?? Math.floor(b.w / 2), u = S_P, house = b.kind === 'house', apt = b.kind === 'apt', shop = b.kind === 'shop', school = b.kind === 'school';
  const Y = (row, py) => H - (row * T + py) * u * VS;    // facade pixels -> height
  const solidB = (x, y) => def.blds.some(q => q !== b && x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
  /** one window in the current wall frame (local x along the wall, z out of it) */
  const window_ = (cx, top, hh, closed, bars, wd = 0.8625) => {
    const cy = top - hh / 2, t = 0.075, z = 0.05;
    B.box(cx - wd / 2 - t / 2, cy, z, t, hh + t * 2, 0.1, trim); B.box(cx + wd / 2 + t / 2, cy, z, t, hh + t * 2, 0.1, trim); B.box(cx, top + t / 2, z, wd, t, 0.1, trim);
    B.box(cx, top + t * 1.5, z + 0.03, wd + t * 4, 0.06, 0.17, trim); B.box(cx, top - hh - 0.04, z + 0.06, wd + t * 4, 0.075, 0.24, '#e9e4d8');     // lintel and marble sill
    if (closed) { for (const s of [-1, 1]) { B.box(cx + s * wd / 4, cy, 0.035, wd / 2 - 0.02, hh, 0.05, shut); for (let k = 0; k < 9; k++) B.quad(cx + s * wd / 4, top - (k + 0.7) * hh / 9.4, 0.075, wd / 2 - 0.1, hh / 9.4 * 0.95, k % 2 ? shade(shut, 1.12) : shade(shut, 1.0), 0.5); } M.box(cx, cy, 0.075, 0.025, 0.12, 0.02, '#8a8e96'); return; }
    G.quad(cx, cy, 0.028, wd, hh, '#ffffff'); B.box(cx, cy, 0.04, 0.045, hh, 0.04, trim); B.box(cx, top - hh * 0.3, 0.04, wd, 0.035, 0.035, trim);
    if (bars) { for (let k = 0; k < 6; k++) M.cyl(cx - wd / 2 + (k + 0.5) * wd / 6, cy, 0.12, 0.014, hh, '#2a2d33'); for (const y of [0.18, 0.82]) M.box(cx, top - hh * y, 0.12, wd, 0.025, 0.02, '#2a2d33'); return; }
    for (const s of [-1, 1]) { const sw = wd * 0.42, a = s * (0.16 + 0.12 * h(cx * 10 | 0)), sx = cx + s * (wd / 2 + t + sw / 2 * Math.cos(a)), sz = 0.045 + Math.abs(Math.sin(a)) * sw / 2; B.box(sx, cy, sz, sw, hh, 0.04, shut, 0, -a, 0); for (let k = 0; k < 9; k++) B.quad(sx, top - (k + 0.7) * hh / 9.4, sz + 0.026, sw - 0.07, hh / 9.4 * 0.95, k % 2 ? shade(shut, 1.12) : shut, 0.5, -a); }
  };
  const face = (ox, oz, ry) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(ox, 0, oz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)); for (const q of [B, G, M, W]) q.base.copy(m); };
  // ---------------- front ----------------
  face(x0, z1, 0);
  // a ladder gets a bay of its own, all the way up: no window, no balcony, no awning in its way
  const bays = (def.ladders || []).filter(l => def.blds[l.bld] === b).map(l => l.x - b.x), inBay = i => bays.includes(i), BW = 1.24;
  const art = frontPiece(b, def), inArt = i => !!art && i >= art.from && i < art.to;   // the blank wall under a graffiti piece
  /** what's left of the front between the ladder bays, as [from, to] in local x */
  const spans = (pad = 0.08) => { let out = [[pad, w - pad]]; for (const i of bays) { const c = (i + 0.5) * S_T, q = []; for (const [a, z] of out) { if (c - BW / 2 > a + 0.3) q.push([a, Math.min(z, c - BW / 2)]); if (c + BW / 2 < z - 0.3) q.push([Math.max(a, c + BW / 2), z]); } out = q; } return out; };
  for (const i of bays) { const c = (i + 0.5) * S_T, hs = shop && b.sign !== undefined; for (const [ya, yb] of hs ? [[0.11, Y(f - 1, -4.2)], [Y(f - 2, 0) - 0.02, H - 0.06]] : [[0.11, H - 0.06]]) { if (yb - ya < 0.2) continue; B.box(c, (ya + yb) / 2, 0.012, S_T - 0.1, yb - ya, 0.06, shade(wall, 0.99)); for (const q of [-1, 1]) B.box(c + q * (S_T / 2 - 0.09), (ya + yb) / 2, 0.03, 0.09, yb - ya, 0.07, trim); } }
  if (art) B.box((art.from + art.to) / 2 * S_T, 0.42 + 0.86, 0.008, (art.to - art.from) * S_T - 0.12, 1.72, 0.05, shade(wall, 0.98));
  const railK = Math.floor(h(53) * 3), railC = ['#2c3037', '#4a5a52', '#e8e4da'][Math.floor(h(54) * 3)];
  for (let row = 0; row < f - 1; row++) {
    const signRow = shop && b.sign !== undefined && row === f - 2, sSign = school && b.sign && row === f - 2;
    if (row > 0 || house) if (!apt && !shop) B.box(w / 2, Y(row, 0.4), 0.03, w + 0.04, 0.12, 0.1, trim);
    for (let i = 0; i < b.w; i++) {
      if (signRow || sSign || inBay(i)) continue; if (i === 0 && b.w > 3 && h(60 + row) < 0.3) continue;
      window_((i * T + 8) * u, Y(row, 2.9), 9 * u * VS, h(i * 5 + row + 70) < 0.25, false);
    }
    if ((apt || shop) && !signRow) {
      // a balcony along the front (in two parts if a ladder goes up between them)
      const sy = Y(row, 13.9), bd = 0.56, rh = 0.62;
      for (const [bx0, bx1] of spans()) { const bw = bx1 - bx0, mx = (bx0 + bx1) / 2, nb = Math.max(1, Math.round(bw / S_T)); B.box(mx, sy, bd / 2, bw, 0.13, bd, trim); B.box(mx, sy - 0.085, bd / 2 - 0.03, bw - 0.1, 0.05, bd - 0.08, shade(wall, 0.72));
      if (railK === 1) { B.box(mx, sy + 0.24, bd - 0.03, bw, 0.36, 0.06, shade(wall, 1.05)); for (const s of [0, 1]) B.box(bx0 + 0.03 + s * (bw - 0.06), sy + 0.24, bd / 2, 0.06, 0.36, bd - 0.04, shade(wall, 1.05)); M.cyl(mx, sy + rh - 0.06, bd - 0.03, 0.02, bw, railC, 0, 0, Math.PI / 2); for (let k = 0; k <= nb; k++) M.cyl(bx0 + 0.02 + k * (bw - 0.04) / nb, sy + 0.47, bd - 0.03, 0.014, 0.18, railC); }
      else { for (const y of [0.09, rh]) { M.box(mx, sy + y, bd - 0.03, bw, 0.032, 0.035, railC); for (const s of [0, 1]) M.box(bx0 + 0.02 + s * (bw - 0.04), sy + y, bd / 2, 0.035, 0.032, bd - 0.04, railC); }
        const n = Math.round(bw / 0.13); for (let k = 0; k <= n; k++) M.box(bx0 + 0.02 + k * (bw - 0.04) / n, sy + 0.35, bd - 0.03, 0.016, rh - 0.1, 0.016, railC); for (const s of [0, 1]) for (let k = 1; k < 4; k++) M.box(bx0 + 0.02 + s * (bw - 0.04), sy + 0.35, k * bd / 4, 0.016, rh - 0.1, 0.016, railC);
        if (railK === 2) for (let k = 0; k < b.w; k++) if ((k + 0.5) * S_T > bx0 + 0.6 && (k + 0.5) * S_T < bx1 - 0.6 && h(k + row * 9 + 400) < 0.45) B.box((k + 0.5) * S_T, sy + 0.34, bd - 0.05, S_T - 0.16, 0.42, 0.012, ['#d8c8a0', '#8aa89a', '#c88a6a'][Math.floor(h(55) * 3)]); }
      }
      // what's on it: plants, washing, a chair, a folded parasol
      for (let i = 0; i < b.w; i++) { if (inBay(i)) continue; const q = h(i + row * 17 + 410), cx = (i + 0.5) * S_T;
        if (q < 0.34) { const px = cx + (h(i + 91) - 0.5) * 0.9; B.cyl(px, sy + 0.17, bd - 0.16, 0.1, 0.2, '#b8623a', 0, 0, 0, 1.25); B.leaf(px, sy + 0.42, bd - 0.16, 0.17, ['#3f7a34', '#4f8a3a', '#35683a'][i % 3], h(i + 412) * 6); if (q < 0.2) for (let k = 0; k < 5; k++) B.ball(px + Math.cos(k * 1.4) * 0.15, sy + 0.46 + (k % 2) * 0.1, bd - 0.16 + Math.sin(k * 1.4) * 0.12, 0.035, FLOWER[Math.floor(q * 60 + k * (k % 2)) % FLOWER.length]); }
        else if (q < 0.46) { M.box(cx, sy + rh + 0.13, bd - 0.02, 1.1, 0.012, 0.012, '#d8dce2'); const cs = ['#f4f2ec', '#3a7ad8', '#e0605a', '#f2c84a', '#8ad0b0']; for (let k = 0; k < 4; k++) B.box(cx - 0.4 + k * 0.27, sy + rh - 0.08 - (k % 2) * 0.05, bd - 0.015, 0.2, 0.42 + (k % 2) * 0.1, 0.012, cs[Math.floor(h(k + i + 420) * 5)], 0.05 * (k % 2), 0, 0.02); }
        else if (q < 0.53) { B.box(cx, sy + 0.28, 0.2, 0.3, 0.03, 0.3, '#e8e6e0'); B.box(cx, sy + 0.45, 0.07, 0.3, 0.34, 0.03, '#e8e6e0'); for (const [a, c] of [[-0.13, 0.08], [0.13, 0.08], [-0.13, 0.32], [0.13, 0.32]]) B.box(cx + a, sy + 0.17, c, 0.025, 0.22, 0.025, '#e8e6e0'); }
      }
      if (h(row + 95) < 0.45) { const A = h(52) < 0.5 ? ['#3e7a5a', '#efe8d6'] : ['#cf7238', '#f2e8d2'], ay = Y(row, 0.9); for (const [bx0, bx1] of spans()) { const bw = bx1 - bx0, n = Math.max(2, Math.round(bw / 0.24)); for (let k = 0; k < n; k++) { const ax = bx0 + (k + 0.5) * bw / n, cc = A[k % 2]; B.box(ax, ay - 0.13, 0.36, bw / n, 0.02, 0.76, cc, 0.36); B.box(ax, ay - 0.34, 0.715, bw / n, 0.15, 0.015, shade(cc, 0.94)); } M.cyl((bx0 + bx1) / 2, ay + 0.02, 0.05, 0.035, bw, '#d8dce2', 0, 0, Math.PI / 2); for (const s of [bx0 + 0.12, bx1 - 0.12]) M.box(s, ay - 0.24, 0.38, 0.02, 0.02, 0.72, '#b8bcc4', 0.36); } }
    }
    for (let i = 0; i < b.w; i++) if ((apt || shop) && !signRow && h(i * 3 + row + 430) < 0.13) { const ax = (i + 1) * S_T, onB = apt || shop, ay = onB ? Y(row, 13.9) + 0.32 : Y(row, 5); if (ax > w - 0.4 || inBay(i) || inBay(i + 1)) continue; B.box(ax, ay, 0.17, 0.66, 0.44, 0.27, '#eceff1'); M.put(tpl('fan', () => new THREE.CircleGeometry(1, 18)), ax + 0.1, ay, 0.31, 0.16, 0.16, 1, '#33363c'); for (let k = 0; k < 3; k++) M.put(tpl('fr', () => new THREE.TorusGeometry(1, 0.05, 4, 18)), ax + 0.1, ay, 0.312, 0.05 + k * 0.05, 0.05 + k * 0.05, 1, '#c8ccd2'); M.box(ax, ay - 0.25, 0.14, 0.7, 0.03, 0.26, '#8a8e96'); M.cyl(ax - 0.36, ay - 0.6, 0.03, 0.013, 0.8, '#d8d8d4'); }
  }
  // ground floor
  const gy = f - 1;
  B.box(w / 2, 0.14 + 0.11, 0.035, w + 0.05, 0.28, 0.09, '#cfc9bc'); B.box(w / 2, 0.41, 0.04, w + 0.07, 0.045, 0.12, '#e4dfd3');
  const dx = (dt * T + 8) * u;
  const lamp = (x, y) => { M.box(x, y + 0.1, 0.06, 0.05, 0.05, 0.12, '#2a2d33'); W.ball(x, y, 0.13, 0.075, '#ffe8b8'); };
  if (shop) {
    for (let i = 0; i < b.w; i++) { if (i === dt || inBay(i)) continue; const cx = (i * T + 8) * u; if (!b.shutterable) G.quad(cx, Y(gy, 8.3), 0.05, 14 * u, 11 * u * VS, '#ffffff'); }
    for (let i = 0; i <= b.w; i++) if (!b.shutterable) B.box(Math.min(w - 0.06, Math.max(0.06, i * S_T)), Y(gy, 8), 0.06, 0.12, 13.6 * u * VS, 0.12, '#3a302a');
    B.box(w / 2, 0.36, 0.08, w - 0.02, 0.16, 0.16, '#4a4038');
    if (!b.shutterable) { for (const s of [-1, 1]) B.box(dx + s * 0.6, Y(gy, 9), 0.09, 0.07, 14 * u * VS, 0.14, '#1e2228'); M.cyl(dx + 0.38, Y(gy, 9), 0.13, 0.022, 0.55, '#e0e4e8'); }
    // the awning: curved cloth in stripes, scalloped edge, metal arms
    const [a1, a2] = b.awning || ['#c83a3a', '#f4eee0'], n = Math.round(w / 0.375), sw = w / n, pr = [[0, 0.02], [0.05, 0.3], [-0.06, 0.62], [-0.3, 0.95]], ay = Y(gy, -3.4);
    for (let k = 0; k < n; k++) { const cc = k % 2 ? a2 : a1, ax = (k + 0.5) * sw; if (bays.some(i => Math.abs(ax - (i + 0.5) * S_T) < BW / 2)) continue; for (let q = 0; q < 3; q++) { const [ya, za] = pr[q], [yb, zb] = pr[q + 1], L = Math.hypot(yb - ya, zb - za); B.box(ax, ay + (ya + yb) / 2, (za + zb) / 2, sw + 0.002, 0.018, L + 0.01, cc, Math.atan2(ya - yb, zb - za)); } B.box(ax, ay - 0.36, 0.955, sw + 0.002, 0.13, 0.015, shade(cc, 0.95)); B.put(tpl('scal', () => { const g = new THREE.CircleGeometry(1, 10, Math.PI, Math.PI); return g; }), ax, ay - 0.42, 0.963, sw / 2, 0.09, 1, shade(cc, 0.95)); }
    for (const s of spans(0.1).flat()) { M.box(s, ay - 0.3, 0.46, 0.025, 0.025, 0.94, '#c8ccd2', 0.02); }
    if (b.sign !== undefined) { const sy = Y(gy, -8.9), sh = 9 * u * VS, X = 2 * u, sw2 = w - 4 * u; for (const s of [-1, 1]) { B.box(w / 2, sy + s * sh / 2, 0.08, sw2 + 0.1, 0.07, 0.17, shade(b.signBg || '#202838', 0.8)); B.box(w / 2 + s * sw2 / 2, sy, 0.08, 0.07, sh, 0.17, shade(b.signBg || '#202838', 0.8)); } const nl = Math.max(2, Math.floor(w / 1.8)); for (let k = 0; k < nl; k++) { const lx = X + (k + 0.5) * sw2 / nl; if (bays.some(i => Math.abs(lx - (i + 0.5) * S_T) < BW / 2)) continue; M.cyl(lx, sy + sh / 2 + 0.14, 0.2, 0.014, 0.42, '#2a2d33', 1.1); M.put(tpl('cn', () => new THREE.CylinderGeometry(0.4, 1, 1, 12, 1, true)), lx, sy + sh / 2 + 0.2, 0.42, 0.085, 0.11, 0.085, '#2a2d33', 0.5); W.ball(lx, sy + sh / 2 + 0.165, 0.43, 0.04, '#ffe8b8'); } }
  } else {
    for (let i = 0; i < b.w; i++) { if (i === dt || inBay(i) || inArt(i)) continue; const cx = (i * T + 8) * u;
      if (school) window_(cx, Y(gy, 2.6), 8.6 * u * VS, false, true, 1.0);
      else if (apt && h(i + 120) < 0.25) { const gw = 14 * u, gh = 12.8 * u * VS, cy = Y(gy, 8); for (let k = 0; k < 15; k++) M.put(tpl('slat', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true, -Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(0); return g; }), cx, cy - gh / 2 + (k + 0.5) * gh / 15, 0.03, gw, gh / 30, 0.03, k % 2 ? '#a8adb4' : '#b8bdc4', Math.PI / 2 * 0); for (const s of [-1, 1]) B.box(cx + s * (gw / 2 + 0.03), cy, 0.05, 0.07, gh, 0.12, '#8a8e96'); B.box(cx, cy + gh / 2 + 0.06, 0.09, gw + 0.16, 0.16, 0.2, '#9a9ea6'); }
      else window_(cx, Y(gy, 2.9), 8.2 * u * VS, false, true); }
    // the way in: frame, step, handle, a lamp and (flats) a little canopy with the bells
    const dw = house ? 10 : 14, dh = 15 * u * VS, dc = Y(gy, 8.3), fc = house ? '#4a2a14' : '#b4bac2';
    for (const s of [-1, 1]) B.box(dx + s * (dw * u / 2 + 0.02), dc, 0.07, 0.09, dh, 0.14, house ? fc : trim); B.box(dx, Y(gy, 0.7), 0.07, dw * u + 0.16, 0.1, 0.16, house ? fc : trim);
    B.box(dx, 0.075 + 0.11, 0.2, dw * u + 0.3, 0.1, 0.4, '#dcd7cb');
    if (house) { for (const [ox, oy, hh] of [[-0.19, 0.42, 0.62], [0.19, 0.42, 0.62], [-0.19, -0.36, 0.76], [0.19, -0.36, 0.76]]) B.box(dx + ox, dc + oy, 0.03, 0.28, hh, 0.05, '#7a4a28'); M.ball(dx + 0.38, dc - 0.05, 0.09, 0.04, '#e8c04a'); }
    else { M.cyl(dx + 0.07, dc, 0.09, 0.02, 0.62, '#e8eaee'); M.box(dx + dw * u / 2 + 0.24, dc + 0.12, 0.03, 0.16, 0.34, 0.04, '#c8ccd2'); for (let k = 0; k < 6; k++) M.box(dx + dw * u / 2 + 0.21 + (k % 2) * 0.06, dc + 0.23 - Math.floor(k / 2) * 0.08, 0.055, 0.03, 0.03, 0.01, '#4a4e56'); if (!school) { B.box(dx, Y(gy, -0.6), 0.34, dw * u + 0.5, 0.07, 0.68, '#d8d2c6'); } }
    lamp(dx - dw * u / 2 - 0.22, dc + 0.55);
  }
  if (h(23) < 0.75) { M.cyl(0.11, H / 2, 0.09, 0.05, H - 0.2, '#a8a298'); for (let k = 1; k < f * 2; k++) M.cyl(0.11, k * FL / 2, 0.09, 0.062, 0.05, '#8a857c'); }
  if (h(24) < 0.55) M.cyl(w - 0.11, H / 2, 0.09, 0.05, H - 0.2, '#a8a298');
  // ---------------- sides ----------------
  for (const s of [-1, 1]) {
    if (s < 0) face(x0, z0, -Math.PI / 2); else face(x1, z1, Math.PI / 2);
    B.box(d / 2, 0.25, 0.03, d + 0.03, 0.28, 0.08, '#cfc9bc');
    for (let j = 0; j < b.h; j++) { const my = s < 0 ? b.y + j : b.y + b.h - 1 - j; if (solidB(s < 0 ? b.x - 1 : b.x + b.w, my)) continue; const col = b.w > 2 ? 1 : 0;
      for (let row = 0; row < f - 1; row++) { if (shop && b.sign !== undefined && row === f - 2) continue; if (school && b.sign && row === f - 2) continue; if (hash(b.x + s * 3 + j, b.y + row, 441) < 0.35) { B.box((j + 0.5) * S_T, Y(row, 7.4), 0.02, 0.98, 1.6, 0.045, shade(wall, 0.97)); continue; } window_((j * T + 8) * u, Y(row, 2.9), 9 * u * VS, h(col * 5 + row + 70) < 0.25, false); } }
    for (let row = 1; row < f; row++) B.box(d / 2, Y(row, 0.2), 0.02, d, 0.1, 0.06, trim);
  }
  // ---------------- top ----------------
  face(0, 0, 0);
  if (house) {
    // real clay tiles in overlapping rows, a ridge, verges and a gutter
    const cw = 0.262, rl = 0.4, nx = Math.round((w + 0.1) / cw), nz = Math.round((d + 0.24) / rl), sx = (w + 0.1) / nx, sz = (d + 0.24) / nz, pal = ['#c4633f', '#b85636', '#cf7450', '#a94c30', '#d08058', '#bd5f40'], mid = Math.floor(nz / 2);
    B.box(x0 + w / 2, H - 0.02, z0 + d / 2 + 0.05, w + 0.1, 0.05, d + 0.24, '#6e3520');
    for (let j = 0; j < nz; j++) { const north = j < mid; for (let i = 0; i < nx; i++) { const v = hash(b.x * 50 + i, b.y * 50 + j, 7), cc = v > 0.97 ? '#8a7a5a' : pal[Math.floor(v * 60) % 6]; B.put(barrel(), x0 - 0.05 + (i + 0.5) * sx, H + 0.012, z0 - 0.07 + (j + 0.5) * sz, sx * 0.53, 0.095, sz * 1.14, shade(cc, 0.86 + hash(i, j, 9) * 0.28), north ? -0.1 : 0.1, north ? Math.PI : 0, 0); } }
    const rz = z0 - 0.07 + mid * sz; for (let i = 0; i < Math.round(w / 0.42); i++) B.put(barrel(), x0 + 0.21 + i * 0.42, H + 0.05, rz, 0.14, 0.11, 0.46, i % 2 ? '#a94c30' : '#b85636', 0, Math.PI / 2, 0);
    for (const s of [x0 + 0.02, x1 - 0.02]) for (let j = 0; j < nz; j++) B.put(barrel(), s, H + 0.03, z0 - 0.07 + (j + 0.5) * sz, 0.12, 0.1, sz * 1.1, j % 2 ? '#a94c30' : '#b85636', 0, 0, 0);
    M.put(tpl('gut', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(Math.PI); return g; }), x0 + w / 2, H - 0.03, z1 + 0.2, w + 0.1, 0.08, 0.08, '#9a958a', Math.PI / 2);
    for (let k = 0; k < b.w * 2; k++) B.box(x0 + (k + 0.5) * w / (b.w * 2), H - 0.1, z1 + 0.09, 0.07, 0.08, 0.2, '#7a4a28');
  } else {
    // parapet with a coping stone, cornice under it
    const ph = 0.3, th = 0.16, pc = shade(wall, 1.0);
    B.box(x0 + w / 2, H - 0.05, z1 + 0.05, w + 0.2, 0.13, 0.14, trim); for (const s of [-1, 1]) B.box(s < 0 ? x0 - 0.04 : x1 + 0.04, H - 0.05, z0 + d / 2, 0.12, 0.13, d + 0.1, trim);
    for (const z of [z0 + th / 2, z1 - th / 2]) { B.box(x0 + w / 2, H + ph / 2, z, w, ph, th, pc); B.box(x0 + w / 2, H + ph + 0.02, z, w + 0.06, 0.05, th + 0.07, '#e6e0d3'); }
    for (const x of [x0 + th / 2, x1 - th / 2]) { B.box(x, H + ph / 2, z0 + d / 2, th, ph, d, pc); B.box(x, H + ph + 0.02, z0 + d / 2, th + 0.07, 0.05, d + 0.06, '#e6e0d3'); }
    M.cyl(x1 - 0.35, H + 0.05, z1 - 0.35, 0.07, 0.03, '#5a5e66');
  }
  // what stands on it
  for (const o of roofItems(def)) {
    if (o.b !== b) continue; const cx = (o.x + (o.w || 1) / 2) * S_T, cz = (o.y + 0.5) * S_T, s = o.s;
    if (o.t === 'solar') { for (const z of [-0.35, 0.45]) for (const x of [-0.45, 0.45]) M.box(cx + x, H + (z < 0 ? 0.45 : 0.1), cz + z, 0.035, z < 0 ? 0.9 : 0.2, 0.035, '#8a9098'); B.box(cx, H + 0.48, cz + 0.08, 1.12, 0.06, 1.1, '#c8ccd2', 0.72); G.quad(cx, H + 0.52, cz + 0.115, 1.04, 1.0, '#2a4a86', -Math.PI / 2 + 0.72); for (let k = 1; k < 6; k++) M.box(cx - 0.52 + k * 0.173, H + 0.525, cz + 0.12, 0.012, 0.012, 1.0, '#7a94c0', 0.72); B.cyl(cx, H + 0.98, cz - 0.42, 0.2, 1.05, '#f0f1f2', 0, 0, Math.PI / 2); for (const x of [-0.5, 0.5]) B.ball(cx + x, H + 0.98, cz - 0.42, 0.2, '#dfe2e5', [0.35, 1, 1]); M.cyl(cx + 0.3, H + 0.4, cz - 0.42, 0.02, 0.8, '#b87333'); }
    else if (o.t === 'hut') { const hw = (o.w || 1) * S_T - 0.3, hh = 1.7; B.box(cx, H + hh / 2, cz, hw, hh, 1.2, shade(wall, 0.98)); B.box(cx, H + hh + 0.05, cz, hw + 0.24, 0.1, 1.44, trim); B.box(cx + hw * 0.22, H + 0.64, cz + 0.61, 0.62, 1.28, 0.06, '#5a4634'); B.box(cx + hw * 0.22, H + 0.64, cz + 0.64, 0.52, 1.18, 0.03, '#7a6048'); M.ball(cx + hw * 0.22 + 0.2, H + 0.6, cz + 0.68, 0.03, '#e0c060'); B.box(cx - hw * 0.25, H + 1.0, cz + 0.61, 0.5, 0.4, 0.06, trim); G.quad(cx - hw * 0.25, H + 1.0, cz + 0.645, 0.4, 0.3, '#ffffff'); M.cyl(cx - hw / 2 + 0.2, H + hh + 0.8, cz - 0.3, 0.018, 1.5, '#5a5e66'); for (let k = 0; k < 6; k++) M.box(cx - hw / 2 + 0.2, H + hh + 0.85 + k * 0.12, cz - 0.3, 0.7 - k * 0.08, 0.014, 0.014, '#8a9098'); }
    else if (o.t === 'ac') { for (const q of [-0.32, 0.36]) { B.box(cx + q, H + 0.32, cz + q * 0.4, 0.6, 0.5, 0.34, '#e6e9eb'); M.put(tpl('fan', () => new THREE.CircleGeometry(1, 18)), cx + q + 0.06, H + 0.33, cz + q * 0.4 + 0.172, 0.19, 0.19, 1, '#30333a'); for (let k = 1; k < 4; k++) M.put(tpl('fr', () => new THREE.TorusGeometry(1, 0.05, 4, 18)), cx + q + 0.06, H + 0.33, cz + q * 0.4 + 0.176, k * 0.06, k * 0.06, 1, '#c0c5cb'); M.box(cx + q, H + 0.04, cz + q * 0.4, 0.62, 0.05, 0.3, '#6a6e76'); } }
    else if (o.t === 'tank') { B.cyl(cx, H + 0.55, cz, 0.45, 0.9, '#2c3138'); for (let k = 0; k < 4; k++) B.cyl(cx, H + 0.2 + k * 0.22, cz, 0.47, 0.05, '#353b43'); B.cyl(cx, H + 1.05, cz, 0.45, 0.12, '#2c3138', 0, 0, 0, 0.4); B.cyl(cx, H + 1.13, cz, 0.16, 0.08, '#1c2026'); B.box(cx, H + 0.06, cz, 1.0, 0.1, 1.0, '#8a8478'); M.cyl(cx + 0.45, H + 0.2, cz + 0.3, 0.025, 0.6, '#3a7ad8', Math.PI / 2); }
    else if (o.t === 'chimney') { B.box(cx, H + 0.55, cz, 0.62, 1.2, 0.5, '#b8a48c'); for (let k = 0; k < 5; k++) B.box(cx, H + 0.12 + k * 0.22, cz, 0.635, 0.02, 0.515, '#94826c'); B.box(cx, H + 1.2, cz, 0.78, 0.09, 0.66, '#d0c4b0'); for (const q of [-0.16, 0.16]) { B.cyl(cx + q, H + 1.36, cz, 0.1, 0.26, '#b85636', 0, 0, 0, 0.85); B.cyl(cx + q, H + 1.5, cz, 0.075, 0.02, '#1a1410'); } }
    else if (o.t === 'laundry') { const L = (o.w || 2) * S_T; for (const q of [-1, 1]) { M.cyl(cx + q * (L / 2 - 0.25), H + 0.75, cz, 0.03, 1.5, '#8a9098'); M.box(cx + q * (L / 2 - 0.25), H + 1.45, cz, 0.03, 0.03, 0.7, '#8a9098'); } for (const z of [-0.3, 0, 0.3]) M.box(cx, H + 1.46, cz + z, L - 0.5, 0.01, 0.01, '#e0e4e8'); const cs = ['#f6f4ee', '#3a7ad8', '#e0605a', '#f2c84a', '#8ad0b0', '#d88ac0', '#f6f4ee']; let q = -L / 2 + 0.45, k = 0; while (q < L / 2 - 0.5) { const ww = 0.28 + hash(k, s, 5) * 0.45, hh = 0.45 + hash(k, s, 6) * 0.45; B.box(cx + q + ww / 2, H + 1.46 - hh / 2, cz - 0.3 + (k % 3) * 0.3, ww, hh, 0.012, cs[Math.floor(hash(k, s, 8) * 7)], (hash(k, s, 9) - 0.5) * 0.24); q += ww + 0.08; k++; } }
    else if (o.t === 'lounge') { B.cyl(cx + 0.4, H + 0.05, cz - 0.2, 0.2, 0.08, '#d8d4ca'); M.cyl(cx + 0.4, H + 1.0, cz - 0.2, 0.022, 1.9, '#e8e8e4'); for (let k = 0; k < 8; k++) B.put(tpl('pz', () => { const g = new THREE.ConeGeometry(1, 1, 1, 1, true, 0, Math.PI / 4); return g; }), cx + 0.4, H + 1.85, cz - 0.2, 0.95, 0.34, 0.95, k % 2 ? '#f4efe2' : ['#d8443a', '#2a7ab0', '#e0a02a'][s % 3], 0, k * Math.PI / 4, 0); for (const q of [0]) { B.box(cx - 0.3, H + 0.22, cz + 0.22, 0.42, 0.05, 0.8, '#f2eee2'); B.box(cx - 0.3, H + 0.42, cz - 0.3, 0.42, 0.05, 0.5, '#f2eee2', 0.85); for (const [a, c] of [[-0.18, -0.1], [0.18, -0.1], [-0.18, 0.55], [0.18, 0.55]]) M.cyl(cx - 0.3 + a, H + 0.1, cz + c, 0.018, 0.2, '#b8bcc4'); } }
    else if (o.t === 'plants') { for (let k = 0; k < 4; k++) { const px = cx - 0.45 + (k % 2) * 0.85, pz = cz - 0.35 + Math.floor(k / 2) * 0.7, r = 0.2 + hash(k, s, 3) * 0.1; B.cyl(px, H + 0.17, pz, 0.16, 0.3, k % 2 ? '#b8623a' : '#d8d0c0', 0, 0, 0, 1.25); B.leaf(px, H + 0.34 + r, pz, r, ['#3f7a34', '#4f8a3a', '#5a8a30', '#35683a'][k], k + s); if (k % 2) for (let q = 0; q < 5; q++) B.ball(px + Math.cos(q * 1.3) * r, H + 0.4 + r, pz + Math.sin(q * 1.3) * r, 0.035, FLOWER[(s + k) % 6]); } }
    else if (o.t === 'dish') { M.cyl(cx, H + 0.35, cz, 0.03, 0.7, '#6a6e76'); B.put(tpl('dsh', () => { const g = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, 0.95); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0.7); const q = g.toNonIndexed(); const back = q.clone(); const p = back.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const t = p[i + j]; p[i + j] = p[i + 6 + j]; p[i + 6 + j] = t; } back.computeVertexNormals(); const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute([...q.attributes.position.array, ...p], 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute([...q.attributes.normal.array, ...back.attributes.normal.array], 3)); return m; }), cx, H + 0.72, cz, 0.42, 0.42, 0.42, '#e8eaec', -0.6, 0.4); M.box(cx + 0.12, H + 0.9, cz + 0.3, 0.05, 0.05, 0.08, '#4a4e56'); }
  }
  const out = [], mk = (q, m, cast = true) => { if (!q.p.length) return; const e = new THREE.Mesh(q.geo(), m); e.castShadow = cast; e.receiveShadow = true; out.push(e); };
  const mats = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), new THREE.MeshPhysicalMaterial({ vertexColors: true, color: '#9fb8cc', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.6, envMapIntensity: 3, depthWrite: false }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45 }), new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffd890, emissiveIntensity: 0.3 })];
  mk(B, mats[0]); mk(G, mats[1], false); mk(M, mats[2]); mk(W, mats[3], false);
  return { meshes: out, mats: [mats[0], mats[2]], glass: mats[1], lampMat: mats[3] };
}
