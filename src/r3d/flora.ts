// @ts-nocheck
import { shared } from './shared';
// Plants. Trees are a trunk with roots and limbs (limb()), and a crown of leaf clumps: a dark lumpy inside, and sprigs of leaves on
// cards all over it. The colours are baked into the points (light and warm on top, deep and cool below), so every broad-leaved
// plant in the game shares ONE material and still no two species look alike. Firs are whorls of drooping branches. Hedges join up.
// Grass: short turf, tall tufts, clover and flowers, instanced in chunks, bending in the wind and around whoever walks through.
import * as THREE from 'three';
import { GFX } from '../core';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { groundInfo } from './surfaces';

const _m = new Map();
const memo = (k, f) => _m.has(k) ? _m.get(k) : (_m.set(k, shared(f())), _m.get(k));
const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, V3 = THREE.Vector3;
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const rng = s => { let a = s; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
/** the wind: one clock for everything that grows */
export const WIND = { uTime: { value: 0 }, uMe: { value: new THREE.Vector2(-99, -99) } };

// ------------------------------------------------------------------ leaves
/** one pointed leaf with a midrib and a lit half */
function leaf(g, x, y, a, l, w, v, warm = 0) {
  g.save(); g.translate(x, y); g.rotate(a); const c = k => `rgb(${Math.round((v - 22 + warm) * k)},${Math.round(v * k)},${Math.round((v - 58) * k)})`;
  g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.2, -w * 1.5, l, 0); g.quadraticCurveTo(-l * 0.2, w * 1.5, -l, 0); g.fillStyle = c(0.82); g.fill();
  g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.2, -w * 1.5, l, 0); g.closePath(); g.fillStyle = c(1.06); g.fill();
  g.strokeStyle = 'rgba(240,250,200,0.45)'; g.lineWidth = Math.max(0.7, l * 0.05); g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * 0.85, 0); g.stroke(); g.restore();
}
/** the sheet for all broad leaves: 0..1/3 a solid mass of leaves, 1/3..2/3 a loose sprig, 2/3..1 blossom */
const LEAF = memo('leafSheet', () => tex(1536, 512, (g, W, H) => {
  const S = 512, r = rng(11); g.fillStyle = '#5a6e48'; g.fillRect(0, 0, S, S); g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip();
  for (let i = 0; i < 620; i++) leaf(g, r() * S, r() * S, r() * 6.28, 17 + r() * 13, 7 + r() * 4, 120 + i / 620 * 105 + r() * 25, r() * 14); g.restore();
  // the sprig: twigs from the middle outwards, leaves along them, the lightest ones last
  const sprig = (ox, seed, dense) => { const q = rng(seed), cx = ox + S / 2, cy = S / 2; g.strokeStyle = '#6a5a3a'; g.lineCap = 'round'; const L = [];
    for (let t = 0; t < 11; t++) { const a = t / 11 * 6.28 + q() * 0.5, n = 150 + q() * 68; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * n * 0.9, cy + Math.sin(a) * n * 0.9); g.stroke(); for (let k = 0; k < dense; k++) { const u = 0.12 + (k + q() * 0.6) / dense * 0.9, s = k % 2 ? 1 : -1, b = a + s * (0.95 - u * 0.5), l = 20 + q() * 12; L.push([cx + Math.cos(a) * n * u + Math.cos(b) * l * 0.8, cy + Math.sin(a) * n * u + Math.sin(b) * l * 0.8, b, l, 8.5 + q() * 4, 150 + u * 70 + q() * 34, q() * 18]); } }
    L.sort((a, b) => a[5] - b[5]).forEach(q2 => leaf(g, ...q2)); };
  sprig(S, 7, 13); sprig(S * 2, 23, 6);
  { const q = rng(5); for (let i = 0; i < 60; i++) { const a = q() * 6.28, d = Math.sqrt(q()) * 200, x = S * 2.5 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, z = 13 + q() * 9; for (let p = 0; p < 5; p++) { const b = p * 1.257 + q(), v = 228 + q() * 27; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x + Math.cos(b) * z * 0.62, y + Math.sin(b) * z * 0.62, z * 0.62, z * 0.44, b, 0, 7); g.fill(); } g.fillStyle = '#c8a040'; g.beginPath(); g.arc(x, y, z * 0.26, 0, 7); g.fill(); } }
}));
/** the sheet for firs: 0..1/2 needles seen from above, 1/2..1 one branch, stem at the bottom, tip at the top */
const FIR = memo('firSheet', () => tex(1024, 512, (g, W, H) => {
  const S = 512, r = rng(3); g.fillStyle = '#4a5c42'; g.fillRect(0, 0, S, S); g.lineCap = 'round'; g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip(); for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * S, a = r() * 6.28, l = 14 + r() * 18, v = 90 + i / 2600 * 105 + r() * 25; g.strokeStyle = `rgb(${v - 26 | 0},${v | 0},${v - 40 | 0})`; g.lineWidth = 2 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.restore();
  const cx = S * 1.5, twig = (x0, y0, a, len, wd, base) => { const n = Math.round(len / 3.1); g.strokeStyle = '#5a4630'; g.lineWidth = wd; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len); g.stroke(); for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const u = k / n, x = x0 + Math.cos(a) * len * u, y = y0 + Math.sin(a) * len * u, b = a + s * (0.95 - u * 0.35) + (r() - 0.5) * 0.2, l = (14 + r() * 6) * (1 - u * 0.35), v = base + u * 60 + r() * 28; g.strokeStyle = `rgb(${v - 30 | 0},${v | 0},${v - 36 | 0})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); } };
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const u = (k + (s > 0 ? 0.45 : 0)) / 9.4, y = S - 26 - u * 400; twig(cx, y, -Math.PI / 2 + s * (0.92 - u * 0.34), (225 * Math.pow(1 - u, 0.8) + 22) * (0.7 + r() * 0.36), 3, 128); } twig(cx, S - 4, -Math.PI / 2, 470, 6, 130);
}));
/** soft light through a crown: points keep the normal of the whole plant (also seen from behind), and flutter a little */
function plantMat(map, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82, alphaToCoverage: GFX !== 'cur', ...o });   // leaf edges as smooth as every other edge
  m.onBeforeCompile = sh => { sh.uniforms.uTime = WIND.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wq = modelMatrix * vec4(position, 1.0); float fl = sin(uTime * 2.3 + wq.x * 3.1 + wq.y * 2.0 + wq.z * 2.7) * 0.012 + sin(uTime * 1.1 + wq.x * 0.6 + wq.z * 0.5) * 0.014; transformed += vec3(fl, fl * 0.35, fl * 0.7) * clamp(wq.y * 0.6, 0.0, 1.0);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); nonPerturbedNormal = normal;'); };
  m.userData.noAO = true; m.customProgramCacheKey = () => 'xgPlant'; return m;
}
export const foliage = () => memo('plantLeaf', () => plantMat(LEAF)), needles = () => memo('plantFir', () => plantMat(FIR));
const barkTex = memo('barkTex', () => { const t = tex(256, 256, (g, w, h) => { g.fillStyle = '#b9ab98'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, l = 18 + r() * 60, d = r() < 0.6; g.strokeStyle = d ? `rgba(48,34,22,${0.18 + r() * 0.4})` : `rgba(255,244,222,${0.12 + r() * 0.22})`; g.lineWidth = 1 + r() * 3.4; for (const o of [0, -h, h]) for (const p of [0, -w, w]) { g.beginPath(); g.moveTo(x + p, y + o); g.bezierCurveTo(x + p + (r() - 0.5) * 9, y + o + l * 0.3, x + p + (r() - 0.5) * 9, y + o + l * 0.6, x + p + (r() - 0.5) * 6, y + o + l); g.stroke(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
export const bark = () => memo('barkMat', () => new THREE.MeshStandardMaterial({ map: barkTex, bumpMap: barkTex, bumpScale: 2.2, vertexColors: true, roughness: 0.95 }));

// ------------------------------------------------------------------ building blocks
const col = c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; };
/** a tapering, bending limb. pts: [x, y, z, radius]; shade = colour at the start and at the end */
function limb(out, pts, seg, rad, c0, c1 = c0, wob = 0.1, seed = 1) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], p[2]))), P = [], N = [], U = [], C = [], I = [], a = new V3(), b = new V3(), t = new V3(), up = new V3(0.31, 0.1, 0.94), n1 = new V3(), n2 = new V3(); let len = 0; const prev = new V3();
  for (let i = 0; i <= seg; i++) { const u = i / seg, k = u * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), R = pts[j][3] + (pts[j + 1][3] - pts[j][3]) * (k - j); cv.getPoint(u, a); cv.getTangent(u, t); if (i) len += a.distanceTo(prev); prev.copy(a); n1.crossVectors(up, t).normalize(); n2.crossVectors(t, n1);
    for (let q = 0; q <= rad; q++) { const an = q / rad * 6.28319, w = 1 + wob * Math.sin(an * 3 + seed + u * 2) + wob * 0.6 * Math.sin(an * 5 + seed * 2), x = Math.cos(an), y = Math.sin(an); b.copy(n1).multiplyScalar(x).addScaledVector(n2, y); P.push(a.x + b.x * R * w, a.y + b.y * R * w, a.z + b.z * R * w); N.push(b.x, b.y, b.z); U.push(q / rad * 2, len * 0.9); for (let z = 0; z < 3; z++) C.push(c0[z] + (c1[z] - c0[z]) * u); } }
  for (let i = 0; i < seg; i++) for (let q = 0; q < rad; q++) { const k = i * (rad + 1) + q; I.push(k, k + 1, k + rad + 1, k + 1, k + rad + 2, k + rad + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); out.push(g);
}
/** the leaves of one plant, collected as plain triangles */
class Leaves {
  P = []; N = []; U = []; C = [];
  /** tint = light colour; the shade is worked out from where the leaf is. ctr/size: the whole crown */
  constructor(public ctr: any, public size: any, public tint: number[], public lift = 0.3) {}
  shade(x, y, z, k = 1) { const s = this.size, c = this.ctr, h = cl((y - c.y) / s.y * 0.5 + 0.5), o = cl(Math.hypot((x - c.x) / s.x, (y - c.y) / s.y, (z - c.z) / s.z)), v = cl(0.1 + 0.62 * h * h + 0.34 * o * o * (0.35 + 0.65 * h)) * k, t = this.tint; return [t[0] * (0.27 + v * 0.96), t[1] * (0.35 + v * 0.82), t[2] * (0.42 + v * 0.56)]; }
  norm(x, y, z, n, k = 0.5) { const s = this.size, c = this.ctr, q = new V3((x - c.x) / s.x, (y - c.y) / s.y, (z - c.z) / s.z).normalize().multiplyScalar(1 - k).addScaledVector(n, k); q.y += this.lift; return q.normalize(); }
  /** a lumpy dark ball: the inside of a clump */
  core(cx, cy, cz, r, sy, seed, u0 = 0.01, u1 = 0.323, det = 1, dark = 0.62) {
    const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = new V3(), n = new V3(); for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i).normalize(); const d = 1 + 0.13 * Math.sin(n.x * 4.1 + seed) * Math.sin(n.y * 3.7 + seed * 1.7) + 0.09 * Math.sin(n.z * 5.3 + seed * 2.3); v.copy(n).multiplyScalar(r * d); v.y *= sy; v.x += cx; v.y += cy; v.z += cz; this.P.push(v.x, v.y, v.z); const q = this.norm(v.x, v.y, v.z, n, 0.6); this.N.push(q.x, q.y, q.z); this.C.push(...this.shade(v.x, v.y, v.z, dark)); const t = i % 3; this.U.push(u0 + (u1 - u0) * [0.05, 0.95, 0.5][t], [0.05, 0.05, 0.9][t]); }
  }
  /** a flat piece with a picture on it; n = the way it faces, roll = turned in its plane */
  card(x, y, z, n, w, h, roll, u0, u1, k = 1, tint?) {
    const a = new V3().crossVectors(Math.abs(n.y) > 0.95 ? new V3(1, 0, 0) : new V3(0, 1, 0), n).normalize(), b = new V3().crossVectors(n, a), c = Math.cos(roll), s = Math.sin(roll), A = a.clone().multiplyScalar(c).addScaledVector(b, s).multiplyScalar(w / 2), B = b.multiplyScalar(c).addScaledVector(a, -s).multiplyScalar(h / 2);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const X = x + A.x * i + B.x * j - n.x * w * 0.07 * (i * i + j * j), Y = y + A.y * i + B.y * j - w * 0.05, Z = z + A.z * i + B.z * j - n.z * w * 0.07 * (i * i + j * j); this.P.push(X, Y, Z); const q = this.norm(X, Y, Z, n, 0.4); this.N.push(q.x, q.y, q.z); this.U.push(i < 0 ? u0 : u1, j < 0 ? 0 : 1); if (tint) { const e = this.shade(X, Y, Z, 1), l = 0.45 + 0.55 * cl(e[1] / (this.tint[1] * 1.1)); this.C.push(tint[0] * l, tint[1] * l, tint[2] * l); } else this.C.push(...this.shade(X, Y, Z, k)); }
  }
  /** a clump: the core and sprigs of leaves all over it. bloom = share of sprigs that are in flower */
  clump(cx, cy, cz, r, sy, n, seed, bloom = 0, bt?) {
    this.core(cx, cy, cz, r * 0.86, sy, seed); for (let i = 0; i < n; i++) { const u = 1 - (i + 0.5) / n * 1.82, th = i * 2.39996 + seed, s = Math.sqrt(Math.max(0, 1 - u * u)), d = new V3(s * Math.cos(th), u, s * Math.sin(th)), f = d.clone(); f.x += (hash(i, seed, 1) - 0.5) * 1.1; f.y += (hash(i, seed, 2) - 0.35) * 1.0; f.z += (hash(i, seed, 3) - 0.5) * 1.1; f.normalize(); const w = r * (0.92 + hash(i, seed, 4) * 0.42), q = r * (0.9 + hash(i, seed, 5) * 0.16);
      this.card(cx + d.x * q, cy + d.y * q * sy, cz + d.z * q, f, w, w, hash(i, seed, 6) * 6.28, 0.334, 0.666, 0.84 + hash(i, seed, 7) * 0.36); if (bloom && d.y > -0.25 && hash(i, seed, 8) < bloom) this.card(cx + d.x * (q + 0.05), cy + d.y * (q + 0.05) * sy, cz + d.z * (q + 0.05), f, w * 0.8, w * 0.8, i, 0.668, 0.998, 1, bt); }
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); return g; }
}

// ------------------------------------------------------------------ trees
/** the greens of the city: plane, oak, lime, olive... and here and there one that has turned */
const GREENS = ['#7fae4e', '#6d9c48', '#93b455', '#62904a', '#86a352', '#a9b652'], TURNED = ['#d9a03c', '#cf7a34', '#d8b84a'];
/** shapes: [how many clumps low, high], how wide, how low the crown starts, how high it reaches */
const SHAPES = [{ a: 6, b: 3, w: 1.0, y0: 0.25, y1: 1.65, r: 0.78 }, { a: 5, b: 4, w: 0.78, y0: 0.2, y1: 2.15, r: 0.76 }, { a: 7, b: 3, w: 1.18, y0: 0.5, y1: 1.35, r: 0.74 }, { a: 6, b: 4, w: 0.94, y0: 0.05, y1: 1.85, r: 0.8 }];
/** the crown of a broad-leaved tree; its foot (where it turns in the wind) is at 0 */
export function crown(shape: number, tint: string, v = 0) {
  return memo('crown' + shape + tint + v, () => { const s = SHAPES[shape % 4], h = s.y1 - s.y0 + s.r * 2, L = new Leaves(new V3(0, s.y0 + h * 0.42, 0), new V3(s.w + s.r, h * 0.56, s.w + s.r), col(tint));
    for (let i = 0; i < s.a; i++) { const a = i / s.a * 6.283 + v * 1.7, r = s.r * (0.86 + hash(i, v, 1) * 0.3), d = s.w * (0.82 + hash(i, v, 2) * 0.24); L.clump(Math.cos(a) * d, s.y0 + 0.42 + hash(i, v, 3) * 0.42, Math.sin(a) * d, r, 0.86, 27, i * 3 + v * 7 + 1); }
    for (let i = 0; i < s.b; i++) { const a = i / s.b * 6.283 + v + 0.6, d = s.w * 0.44; L.clump(Math.cos(a) * d, s.y1 - 0.12 + hash(i, v, 5) * 0.3, Math.sin(a) * d, s.r * (0.88 + hash(i, v, 4) * 0.22), 0.9, 29, i * 5 + v * 11 + 40); }
    L.clump(0, s.y1 + 0.42, 0, s.r * 0.92, 0.9, 30, v + 77); return L.build(); });
}
/** trunk, roots and the limbs that carry the crown (which starts at the height h) */
export function trunk(shape: number, h: number, c: string, v = 0, thick = 1) {
  return memo('trunk' + shape + h + c + v + thick, () => { const s = SHAPES[shape % 4], O = [], k0 = col(c), dk = k0.map(q => q * 0.55), md = k0.map(q => q * 0.42), b = (hash(v, 3) - 0.5) * 0.22, T = 0.2 * thick;
    limb(O, [[0, -0.05, 0, T * 1.45], [0, 0.14, 0, T * 1.12], [b * 0.5, h * 0.35, 0.03, T * 0.92], [b, h * 0.75, -0.02, T * 0.78], [b * 0.6, h + 0.45, 0, T * 0.55], [0, h + s.y1, 0, 0.04]], 12, 11, k0, md, 0.09, v);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + v + hash(i, v) * 0.5, l = 0.3 + hash(i, v, 2) * 0.22; limb(O, [[Math.cos(a) * T * 0.5, 0.24, Math.sin(a) * T * 0.5, T * 0.5], [Math.cos(a) * T * 1.35, 0.09, Math.sin(a) * T * 1.35, T * 0.36], [Math.cos(a) * (T + l), -0.03, Math.sin(a) * (T + l), T * 0.12]], 4, 6, k0, dk, 0.06, i); }
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + v * 1.7 + 0.3, d = s.w * (0.8 + hash(i, v, 6) * 0.3), y = h * (0.72 + hash(i, v, 7) * 0.2); limb(O, [[b * 0.9, y, 0, T * 0.5], [Math.cos(a) * d * 0.4, y + 0.42, Math.sin(a) * d * 0.4, T * 0.36], [Math.cos(a) * d, h + s.y0 + 0.6, Math.sin(a) * d, T * 0.14]], 5, 6, k0.map(q => q * 0.8), md, 0.05, i); }
    return mergeGeometries(O); });
}
/** which tree stands here: the same one every time, but not the same as its neighbour */
export function treeOf(o) {
  const r = k => hash(o.x, o.y, k), sh = Math.floor(r(1) * 4), v = Math.floor(r(2) * 2), turned = o.t !== 'orange' && r(3) < 0.13, tint = o.t === 'orange' ? '#6d9a48' : turned ? TURNED[Math.floor(r(4) * 3)] : GREENS[Math.floor(r(5) * 6)], h = [2.05, 2.3, 2.15, 1.95][sh], bc = ['#8a7258', '#7d6a56', '#9a8468'][Math.floor(r(6) * 3)];
  return { trunk: trunk(sh, h, bc, v, 1), crown: crown(sh, tint, v), h, sh, turn: r(7) * 6.283, s: 0.93 + r(8) * 0.17, sy: 0.94 + r(9) * 0.2 };
}
/** a fir: rings of drooping branches round a dark heart, the lowest just over the ground */
export function fir(v: number, tint: string) {
  return memo('fir' + v + tint, () => { const L = new Leaves(new V3(0, 1.7, 0), new V3(1.5, 2.3, 1.5), col(tint), 0.35), H = 3.75, n = 13;
    for (let i = 0; i < 5; i++) { const r = 1.02 * Math.pow(1 - i / 5.4, 0.9), g = new THREE.ConeGeometry(r, 1.25, 11, 1, true), q = g.toNonIndexed(), p = q.attributes.position, w = new V3(), m = new V3(); for (let k = 0; k < p.count; k++) { w.fromBufferAttribute(p, k); w.y += 0.35 + i * 0.68; m.set(w.x, 0.3, w.z).normalize(); L.P.push(w.x, w.y, w.z); L.N.push(m.x, m.y, m.z); L.U.push(0.02 + 0.46 * (k % 3) / 2, w.y % 1); L.C.push(...L.shade(w.x, w.y, w.z, 0.4)); } }
    for (let i = 0; i < n; i++) { const t = i / n, y = -0.2 + H * t, R = 1.42 * Math.pow(1 - t, 0.82) + 0.17, m = Math.round(15 - t * 8.5);
      for (let k = 0; k < m; k++) { const a = (k + (i % 2) * 0.5 + (hash(k, i, v) - 0.5) * 0.45) / m * 6.283, l = R * (0.88 + hash(k, i, v + 3) * 0.26), w = 0.26 + l * 0.33, ca = Math.cos(a), sa = Math.sin(a), dr = 0.3 + (1 - t) * 0.2, up = 0.12 * hash(k, i, 9), bow = u => [ca * l * u, y + 0.34 - dr * l * u * (0.45 + u * 0.62) + (u > 0.75 ? (u - 0.75) * 0.5 * l : 0) + up, sa * l * u];
        for (let s = 0; s < 3; s++) { const u0 = s / 3, u1 = (s + 1) / 3, A = bow(u0), B = bow(u1), q = (p, e, u) => { const roof = Math.abs(e) * -0.09; L.P.push(p[0] - sa * w * e, p[1] + roof, p[2] + ca * w * e); const nn = L.norm(p[0], p[1], p[2], new V3(ca * 0.55, 0.8, sa * 0.55), 0.6); L.N.push(nn.x, nn.y, nn.z); L.U.push(0.75 + e * 0.496, u); const c = L.shade(p[0], p[1], p[2], (0.55 + 0.95 * u) * (0.88 + hash(k, i, 5) * 0.26)); L.C.push(...c); };
          q(A, -0.5, u0); q(A, 0.5, u0); q(B, 0.5, u1); q(A, -0.5, u0); q(B, 0.5, u1); q(B, -0.5, u1); } } }
    for (let k = 0; k < 3; k++) L.card(0, H + 0.12, 0, new V3(Math.cos(k * 1.05), 0, Math.sin(k * 1.05)), 0.42, 0.95, 0, 0.504, 0.996, 1.15); return L.build(); });
}
export const firTrunk = v => memo('firT' + v, () => { const O = [], k = col('#7a5c44'), d = k.map(q => q * 0.4); limb(O, [[0, -0.05, 0, 0.25], [0, 0.2, 0, 0.18], [0.02, 1.2, 0, 0.15], [0, 3.6, 0, 0.05]], 8, 9, k, d, 0.08, v); for (let i = 0; i < 4; i++) { const a = i * 1.571 + v; limb(O, [[0, 0.2, 0, 0.09], [Math.cos(a) * 0.24, 0.07, Math.sin(a) * 0.24, 0.07], [Math.cos(a) * 0.5, -0.03, Math.sin(a) * 0.5, 0.02]], 4, 6, k, d, 0.05, i); } return mergeGeometries(O); });
/** a cypress: one tall flame */
export const cypress = v => memo('cyp' + v, () => { const L = new Leaves(new V3(0, 2.4, 0), new V3(0.72, 2.3, 0.72), col('#5f8a50'), 0.12), H = 4.5, prof = t => 0.6 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + t * 0.87)), 0.75) * (1 - t * 0.35);
  for (let i = 0; i < 6; i++) { const t = (i + 0.4) / 6; L.core(0, 0.3 + H * t, 0, Math.max(0.14, prof(t) * 0.92), 0.75 / Math.max(0.3, prof(t)), i + v, 0.01, 0.49, 1, 0.5); }
  for (let i = 0; i < 116; i++) { const t = i / 116, y = 0.2 + H * t, a = i * 2.39996 + v, r = prof(t) * 0.95, n = new V3(Math.cos(a), 0.12 + (hash(i, v) - 0.5) * 0.3, Math.sin(a)).normalize(), z = 0.62 + hash(i, v, 2) * 0.24; L.card(Math.cos(a) * r, y + 0.12, Math.sin(a) * r, n, z * 0.62, z * 1.25, (hash(i, v, 3) - 0.5) * 0.5, 0.504, 0.996, 0.85 + hash(i, v, 4) * 0.35); } return L.build(); });
/** a palm frond: a spine and two rows of narrow leaflets, stem at the bottom */
const FROND = memo('frond', () => tex(256, 1024, (g, w, h) => { const r = rng(17), cx = w / 2; g.lineCap = 'round'; for (let k = 0; k < 44; k++) for (const s of [-1, 1]) { const u = k / 44, y = h - 60 - u * (h - 90), l = 122 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.8)), 0.7), a = 0.55 + u * 0.5 + (r() - 0.5) * 0.12, v = 128 + u * 62 + r() * 30, ex = cx + s * Math.cos(a) * l, ey = y - Math.sin(a) * l * 0.75; g.fillStyle = `rgb(${v - 28 | 0},${v | 0},${v - 62 | 0})`; g.beginPath(); g.moveTo(cx, y + 5); g.quadraticCurveTo(cx + s * l * 0.5, y - l * 0.12 + 9, ex, ey); g.quadraticCurveTo(cx + s * l * 0.42, y - l * 0.24 - 3, cx, y - 5); g.fill(); } g.strokeStyle = '#a9a45e'; g.lineWidth = 9; g.beginPath(); g.moveTo(cx, h); g.lineTo(cx, 30); g.stroke(); }));
export const fronds = () => memo('plantPalm', () => plantMat(FROND));
export const palm = v => memo('palm' + v, () => { const O = [], k = col('#a08a6c'), d = k.map(q => q * 0.62), P = [[0, -0.05, 0, 0.27], [0.02, 0.3, 0, 0.19], [0.08, 1.2, 0, 0.155], [0.22, 2.4, 0.05, 0.135], [0.42, 3.62, 0.1, 0.12]]; limb(O, P, 26, 10, k, d, 0.03, v); const cv = new THREE.CatmullRomCurve3(P.map(p => new V3(p[0], p[1], p[2]))); for (let i = 1; i < 19; i++) { const c = cv.getPoint(i / 19), g = new THREE.CylinderGeometry(0.175 - i * 0.0022, 0.15 - i * 0.0022, 0.07, 9, 1, true); g.rotateY(i * 0.7); g.translate(c.x, c.y, c.z); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(0).map((_, q) => (q % 3 === 0 ? k[0] : q % 3 === 1 ? k[1] : k[2]) * (0.62 + (i % 2) * 0.22)), 3)); O.push(g); }
  const L = new Leaves(new V3(0, -0.2, 0), new V3(1.9, 1.3, 1.9), col('#8fb455'), 0.35); for (let i = 0; i < 17; i++) { const in2 = i > 10, a = i * 2.39996 + v, l = in2 ? 1.35 : 1.9 + hash(i, v) * 0.25, ca = Math.cos(a), sa = Math.sin(a), w = 0.56, rise = in2 ? 1.25 : 0.72 + hash(i, v, 2) * 0.25, fall = in2 ? 0.75 : 1.65, at = u => [ca * l * u, rise * u - fall * u * u * u * 0.95 - 0.12 * u, sa * l * u]; for (let s = 0; s < 6; s++) { const A = at(s / 6), B = at((s + 1) / 6), q = (p, e, u) => { L.P.push(p[0] - sa * w * e, p[1] - Math.abs(e) * 0.3 * (0.4 + u), p[2] + ca * w * e); const n = L.norm(p[0], p[1], p[2], new V3(-sa * e * 0.7, 1, ca * e * 0.7).normalize(), 0.75); L.N.push(n.x, n.y, n.z); L.U.push(0.5 + e, u); L.C.push(...L.shade(p[0], p[1] + 0.35, p[2], (0.72 + 0.5 * u) * (0.9 + hash(i, v, 3) * 0.22))); }; for (const e of [-1, 1]) { const x = e * 0.5; q(A, 0, s / 6); q(A, x, s / 6); q(B, x, (s + 1) / 6); q(A, 0, s / 6); q(B, x, (s + 1) / 6); q(B, 0, (s + 1) / 6); } } }
  return { trunk: shared(mergeGeometries(O.map(q => q.index ? q.toNonIndexed() : q))), crown: shared(L.build()) }; });
/** bushes: laurel, a flowering one in white, rose or lilac, a golden one */
export function bush(o) {
  const r = k => hash(o.x, o.y, k + 20), v = Math.floor(r(1) * 3), kind = Math.floor(r(2) * 6), tint = ['#74a24a', '#86ad4c', '#659046', '#7da850', '#9db04c', '#6f9c52'][kind], fl = kind === 0 ? '#ffffff' : kind === 3 ? '#f7a0c4' : kind === 5 ? '#c9a2ee' : '';
  return memo('bush2' + v + kind, () => { const L = new Leaves(new V3(0, 0.42, 0), new V3(0.82, 0.6, 0.72), col(tint), 0.35), C = [[-0.32, 0.36, 0.16, 0.42], [0.34, 0.34, 0.14, 0.4], [0, 0.4, -0.24, 0.42], [0.02, 0.62, 0.02, 0.4], [-0.02, 0.26, 0.36, 0.32]]; C.forEach(([x, y, z, q], i) => L.clump(x + (hash(i, v, 1) - 0.5) * 0.12, y, z, q * (0.92 + hash(i, v, 2) * 0.2), 0.88, 17, i * 3 + v * 9, fl ? 0.34 : 0, fl ? col(fl) : undefined)); return L.build(); });
}
/** one piece of hedge, S x S on the ground. m = which sides carry on (1 north, 2 east, 4 south, 8 west): those stay open, the others are clipped faces with round shoulders */
export function hedge(m: number, v: number, W: number, D: number) {
  return memo('hedge2' + [m, v, W, D], () => { const L = new Leaves(new V3(0, 0.45, 0), new V3(1.2, 0.72, 1.2), col('#6f9d48'), 0.25), H = 1.0, x0 = -W / 2 + (m & 8 ? 0 : 0.09), x1 = W / 2 - (m & 2 ? 0 : 0.09), z0 = -D / 2 + (m & 1 ? 0 : 0.09), z1 = D / 2 - (m & 4 ? 0 : 0.09), cu = 0.12, sh = (x, y, z, k) => { const t = L.tint, q = cl(0.06 + 0.94 * Math.pow(cl(y / H), 1.5)) * k; return [t[0] * (0.2 + q * 0.85), t[1] * (0.27 + q * 0.78), t[2] * (0.34 + q * 0.6)]; };
    // inside: a dark block, a hand smaller than the leaves
    const g = new THREE.BoxGeometry(x1 - x0 - (m & 2 ? 0 : cu / 2) - (m & 8 ? 0 : cu / 2), H - 0.1, z1 - z0 - (m & 1 ? 0 : cu / 2) - (m & 4 ? 0 : cu / 2)).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, cx = ((x0 + (m & 8 ? 0 : cu / 2)) + (x1 - (m & 2 ? 0 : cu / 2))) / 2, cz = ((z0 + (m & 1 ? 0 : cu / 2)) + (z1 - (m & 4 ? 0 : cu / 2))) / 2;
    for (let i = 0; i < p.count; i += 3) { const nx = n.getX(i), nz = n.getZ(i), ny = n.getY(i); if (ny < -0.5 || (nx > 0.5 && m & 2) || (nx < -0.5 && m & 8) || (nz > 0.5 && m & 4) || (nz < -0.5 && m & 1)) continue; for (let k = i; k < i + 3; k++) { const X = p.getX(k) + cx, Y = p.getY(k) + (H - 0.1) / 2, Z = p.getZ(k) + cz; L.P.push(X, Y, Z); L.N.push(nx, ny + 0.2, nz); L.C.push(...sh(X, Y, Z, 0.55)); const a = Math.abs(nx) > 0.5 ? Z : X, b = Math.abs(ny) > 0.5 ? Z : Y; L.U.push(0.01 + 0.31 * cl(a / W + 0.5), cl(b / D + (Math.abs(ny) > 0.5 ? 0.5 : 0))); } }
    const put = (x, y, z, nn, w, i, k) => { const s = L.P.length / 3; L.card(x, y, z, nn, w, w, hash(i, v, 6) * 6.28, 0.334, 0.666, 1); for (let q = s; q < s + 6; q++) { const c = sh(L.P[q * 3], L.P[q * 3 + 1], L.P[q * 3 + 2], k); L.C[q * 3] = c[0]; L.C[q * 3 + 1] = c[1]; L.C[q * 3 + 2] = c[2]; const N2 = nn.clone(); N2.y += 0.35; N2.normalize(); L.N[q * 3] = N2.x; L.N[q * 3 + 1] = N2.y; L.N[q * 3 + 2] = N2.z; } };
    let i = 0; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { i++; const X = x0 + (x1 - x0) * (a + 0.5 + (hash(i, v, 1) - 0.5) * 0.7) / 5, Z = z0 + (z1 - z0) * (b + 0.5 + (hash(i, v, 2) - 0.5) * 0.7) / 5; put(X, H - 0.03 + hash(i, v, 3) * 0.07, Z, new V3((hash(i, v, 4) - 0.5) * 0.9, 1, (hash(i, v, 5) - 0.5) * 0.9 + 0.15).normalize(), 0.52, i, 0.86 + hash(i, v, 7) * 0.34); }
    for (const [bit, nx, nz] of [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]]) if (!(m & bit)) for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { i++; const t = (a + 0.5 + (hash(i, v, 1) - 0.5) * 0.6) / 5, X = nx ? (nx > 0 ? x1 : x0) - nx * 0.05 : x0 + (x1 - x0) * t, Z = nz ? (nz > 0 ? z1 : z0) - nz * 0.05 : z0 + (z1 - z0) * t, Y = 0.18 + b * 0.32 + hash(i, v, 2) * 0.06; put(X, Y, Z, new V3(nx + (hash(i, v, 4) - 0.5) * 0.7, 0.25 + (hash(i, v, 5) - 0.5) * 0.7 + b * 0.18, nz + (hash(i, v, 3) - 0.5) * 0.7).normalize(), 0.48, i, 0.84 + hash(i, v, 7) * 0.34); }
    return L.build(); });
}

// ------------------------------------------------------------------ grass
/** blades from the middle outwards: [how many, short, tall, half width, lean] */
const tuft = (k, n, h0, h1, w, lean, spread) => memo('tuft' + k, () => {
  const P = [], C = [], I = [], N = []; for (let b = 0; b < n; b++) { const a = b / n * 6.283 + hash(b, k) * 0.9, l = lean * (0.6 + hash(b, k, 2) * 0.8), h = h0 + hash(b, k, 3) * (h1 - h0), sp = spread * Math.sqrt(hash(b, k, 4)), bx = Math.cos(a * 1.7) * sp, bz = Math.sin(a * 1.7) * sp, i = P.length / 3, ca = Math.cos(a), sa = Math.sin(a), tn = 0.86 + hash(b, k, 5) * 0.28;
    for (const [u, ww, c] of [[0, 1, 0.4], [0.55, 0.78, 0.8]]) { const x = bx + ca * l * u * u, z = bz + sa * l * u * u; P.push(x - sa * w * ww * -1, h * u, z - ca * w * ww, x + sa * w * ww * -1, h * u, z + ca * w * ww); for (let q = 0; q < 2; q++) { C.push(c * tn, c * tn, c * tn * 0.94); N.push(ca * 0.25, 0.95, sa * 0.25); } } P.push(bx + ca * l, h * (1 - l * 0.35), bz + sa * l); C.push(1.16 * tn, 1.12 * tn, 0.92 * tn); N.push(ca * 0.3, 0.93, sa * 0.3); I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; });
/** clover and plantain: round leaves on short stalks */
const clover = () => memo('clover', () => { const P = [], C = [], N = [], I = []; for (let b = 0; b < 5; b++) { const a = b * 2.4, d = 0.05 + hash(b, 1) * 0.1, h = 0.05 + hash(b, 2) * 0.06, x = Math.cos(a) * d, z = Math.sin(a) * d; for (let k = 0; k < 3; k++) { const e = a + k * 2.094, i = P.length / 3, r = 0.045; P.push(x, h, z); C.push(0.75, 0.82, 0.7); for (let q = -1; q <= 1; q++) { P.push(x + Math.cos(e + q * 0.62) * r * (q ? 1 : 1.12), h + 0.012, z + Math.sin(e + q * 0.62) * r * (q ? 1 : 1.12)); C.push(1.05, 1.1, 0.95); } for (let q = 0; q < 4; q++) N.push(0, 1, 0); I.push(i, i + 2, i + 1, i, i + 3, i + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; });
/** a daisy or a dandelion: stalk, petals (in the instance's colour), a yellow heart */
const flower = () => memo('flower2', () => { const P = [], C = [], N = [], I = [], h = 0.2; const v = (x, y, z, c) => { P.push(x, y, z); C.push(...c); N.push(0, 1, 0); return P.length / 3 - 1; }, gr = [0.16, 0.3, 0.08]; let a = v(-0.007, 0, 0, gr), b = v(0.007, 0, 0, gr), c = v(0.015, h, 0.02, gr); I.push(a, b, c); const m = v(0.015, h + 0.004, 0.02, [1, 1, 1]); for (let k = 0; k < 8; k++) { const e = k * 0.785, p = v(0.015 + Math.cos(e - 0.3) * 0.052, h + 0.008, 0.02 + Math.sin(e - 0.3) * 0.052, [1, 1, 1]), q = v(0.015 + Math.cos(e + 0.3) * 0.052, h + 0.008, 0.02 + Math.sin(e + 0.3) * 0.052, [1, 1, 1]); I.push(m, q, p); } const y = [1.3, 0.72, 0.06], o = v(0.015, h + 0.022, 0.02, y); let f = -1, l = -1; for (let k = 0; k <= 6; k++) { const e = k * 1.047, p = v(0.015 + Math.cos(e) * 0.02, h + 0.013, 0.02 + Math.sin(e) * 0.02, y); if (l >= 0) I.push(o, p, l); l = p; f = p; } void f; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; });
const grassMat = () => memo('grassMat', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
  m.onBeforeCompile = sh => { sh.uniforms.uTime = WIND.uTime; sh.uniforms.uMe = WIND.uMe;
    sh.vertexShader = 'uniform float uTime; uniform vec2 uMe;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec4 wq = modelMatrix * wp; float hy = position.y * position.y * 9.0;
      float gust = sin(uTime * 0.7 + wp.x * 0.21 + wp.z * 0.16) * 0.5 + 0.5, sway = (sin(uTime * 1.7 + wp.x * 0.8 + wp.z * 0.55) * 0.05 + sin(uTime * 3.3 + wp.x * 2.3) * 0.018) * (0.5 + gust);
      vec2 away = wq.xz - uMe; float dd = length(away), push = smoothstep(0.72, 0.12, dd) * 0.26;`)
      .replace('#include <project_vertex>', `vec4 gw = modelMatrix * instanceMatrix * vec4(transformed, 1.0); gw.xz += (vec2(sway, sway * 0.6) + away / max(dd, 0.05) * push) * hy; gw.y -= push * hy * 0.55; vec4 mvPosition = viewMatrix * gw; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); nonPerturbedNormal = normal;'); };
  m.userData.noAO = true; m.customProgramCacheKey = () => 'xgGrass'; return m; });
const LUSH = new THREE.Color('#6f9c46'), DRY = new THREE.Color('#a5a356'), DEEP = new THREE.Color('#4f7d3c');
/** grass on every lawn ('.' ',') and weedy ('"') tile with nothing on it, on the turf that creeps over bare soil, and hanging over the edges of the paving.
 *  Returns { group, update(t) } */
export function* buildGrass(def, w, h, S_T, el, blocked) {
  const inf = groundInfo(def), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 'X' : def.ground[y][x], green = c => c === '.' || c === '"' || c === ',', G = [tuft(0, 9, 0.1, 0.2, 0.017, 0.1, 0.11), tuft(1, 11, 0.16, 0.4, 0.015, 0.17, 0.13), clover(), flower()], S: any[] = [new Map(), new Map(), new Map(), new Map()], CH = 12;
  let lawn = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (green(at(x, y))) lawn++; const den = Math.min(1, 2300 / Math.max(1, lawn)), put = (k, x, y, sc, c) => { const key = Math.floor(x / CH) + ',' + Math.floor(y / CH); let l = S[k].get(key); if (!l) S[k].set(key, l = []); l.push([x, y, sc, c]); }, c = new THREE.Color(), FL = ['#ffffff', '#ffffff', '#f6d23a', '#f4b6d6', '#ffffff', '#c8b0f4'];
  const tone = (x, y, t, tall) => { const r = inf.at(x, y, 0), a = inf.at(x, y, 3), q = c.copy(DEEP).lerp(LUSH, 0.35 + t * 0.75).lerp(DRY, cl(r * 0.55 + (tall ? t * 0.1 : 0))).multiplyScalar((0.9 + t * 0.24) * (1 - a * 0.28)); return q.getHex(); };
  yield; for (let y = 0; y < h; y++) { if (y % 3 === 2) yield; for (let x = 0; x < w; x++) {
    const g = at(x, y); if (blocked(x, y)) continue; const H = k => hash(x * 1.31 + k * 0.717, y * 1.77 + k * 0.391, k % 7);
    if (green(g)) { const weed = g === '"', n = Math.round((weed ? 15 : 17) * den) + 1;
      for (let k = 0; k < n; k++) { const X = x + H(k), Y = y + H(k + 50), t = H(k + 90), tall = weed ? t > 0.25 : t > 0.86 && H(k + 7) < 0.4 + inf.at(X, Y, 0); put(tall ? 1 : 0, X, Y, tall ? (weed ? 0.85 + t * 0.55 : 0.7 + t * 0.3) : 0.8 + t * 0.55, tone(X, Y, H(k + 130), tall)); }
      if (H(201) < 0.55 * den + 0.12) for (let k = 0; k < 3; k++) put(2, x + H(210 + k), y + H(220 + k), 0.8 + H(230 + k) * 0.7, tone(x, y, 0.35, false)); const fx = hash(Math.floor(x / 2.6), Math.floor(y / 2.6), 31); if (fx < 0.34 && H(240) < 0.75) { const n2 = 1 + Math.floor(H(241) * 4); for (let k = 0; k < n2; k++) put(3, x + H(250 + k), y + H(260 + k), 0.75 + H(270 + k) * 0.6, new THREE.Color(FL[Math.floor(fx * 17.6) % 6]).getHex()); }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = at(x + dx, y + dy); if (!'psund'.includes(q)) continue; for (let k = 0; k < (q === 'd' ? 3 : 6); k++) { const a = H(300 + k + dx * 9 + dy * 23), o = 0.5 + (H(330 + k + dx * 5 + dy * 13) * 0.17 - 0.09), X = x + 0.5 + dx * o + (dy ? a - 0.5 : 0), Y = y + 0.5 + dy * o + (dx ? a - 0.5 : 0); put(H(360 + k) < 0.24 ? 1 : 0, X, Y, 0.75 + a * 0.5, tone(x + 0.5, y + 0.5, a, false)); } }
    } else if (g === 'd') { for (let k = 0; k < 15; k++) { const X = x + H(k), Y = y + H(k + 50), r = inf.at(X, Y, 0); if (r > 0.52) put(H(k + 70) < 0.3 ? 1 : 0, X, Y, 0.75 + H(k + 90) * 0.5, tone(X, Y, 0.2 + H(k + 130) * 0.5, false) ); else if (H(k + 70) < 0.045) put(1, X, Y, 0.5 + H(k + 90) * 0.5, c.copy(DRY).multiplyScalar(0.7 + H(k + 3) * 0.3).getHex()); } }
    else if (g === 's' || g === 'p') { const m = inf.at(x + 0.5, y + 0.5, 0); for (let k = 0; k < 4; k++) if (H(k + 400) < 0.02 + m * 0.13) { const sl = g === 'p' ? 0.25 : 0.5, X = x + H(k + 410), Y = y + Math.round(H(k + 420) / sl) * sl; put(0, X, Y, 0.35 + H(k + 430) * 0.4, tone(X, Y, 0.6, false)); } }   // weeds in the joints
  } }
  const out = new THREE.Group(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(), p = new V3(), Y = new V3(0, 1, 0), mat = grassMat();
  for (let k = 0; k < S.length; k++) { for (const l of S[k].values()) { yield; const m = new THREE.InstancedMesh(G[k], mat, l.length); l.forEach(([x, y, sc, hex], i) => { const X = x * S_T, Z = y * S_T; p.set(X, el(X, Z) - 0.005, Z); q.setFromAxisAngle(Y, hash(X, Z) * 6.283); s.set(sc * 1.25, sc * (0.85 + hash(Z, X) * 0.35), sc * 1.25); M.compose(p, q, s); m.setMatrixAt(i, M); m.setColorAt(i, c.setHex(hex)); }); m.receiveShadow = true; m.castShadow = false; m.computeBoundingSphere(); m.matrixAutoUpdate = false; out.add(m); } }
  if (!out.children.length) return null;
  return { mesh: out, update: () => {} };
}
/** once per frame, whatever the map */
export function windTick(t: number, x: number, z: number) { WIND.uTime.value = t; WIND.uMe.value.set(x, z); }
