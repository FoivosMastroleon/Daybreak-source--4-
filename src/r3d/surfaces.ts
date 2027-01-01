// @ts-nocheck
// Ground and wall surfaces: procedural, seamless, with real relief (normals, roughness, cavities).
// The ground is blended in the shader from the tile map: grass creeps over soil with ragged edges instead of tile
// steps, big soft variations hide the repeat, and road paint / kerbs / mats come from a transparent overlay canvas.
import * as THREE from 'three';

const N = 512, TILES = 4;           // one texture covers 4x4 map tiles
const NN = N * N;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const h2 = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const rnd = s => { let a = (s * 2654435761) >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };
const _f = new Map();
/** seamless value noise with p cells across the texture (py cells down: for stretched grain) */
function fld(p, seed, py = p) {
  const k = p + ',' + py + ',' + seed; if (_f.has(k)) return _f.get(k);
  const o = new Float32Array(NN), sx = new Float32Array(N), ix = new Int32Array(N);
  for (let x = 0; x < N; x++) { const f = x * p / N; ix[x] = Math.floor(f); const t = f - ix[x]; sx[x] = t * t * (3 - 2 * t); }
  for (let y = 0; y < N; y++) {
    const f = y * py / N, iy = Math.floor(f), t = f - iy, sy = t * t * (3 - 2 * t), y1 = (iy + 1) % py;
    const A = new Float32Array(p + 1), B = new Float32Array(p + 1); for (let i = 0; i <= p; i++) { A[i] = h2(i % p, iy, seed); B[i] = h2(i % p, y1, seed); }
    for (let x = 0; x < N; x++) { const i = ix[x], a = A[i] + (A[i + 1] - A[i]) * sx[x], b = B[i] + (B[i + 1] - B[i]) * sx[x]; o[y * N + x] = a + (b - a) * sy; }
  }
  _f.set(k, o); return o;
}
const fbm = (ps, seed) => { const fs = ps.map((p, i) => fld(p, seed + i)), o = new Float32Array(NN); let w = 1, tot = 0; fs.forEach(f => { for (let i = 0; i < NN; i++) o[i] += f[i] * w; tot += w; w *= 0.55; }); for (let i = 0; i < NN; i++) o[i] /= tot; return o; };
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** a warped value noise for the whole map (processor side) */
const vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = h2(i, j, s), q = h2(i + 1, j, s), r = h2(i, j + 1, s), t = h2(i + 1, j + 1, s); return (p + (q - p) * a) * (1 - b) + (r + (t - r) * a) * b; };
const ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
class Layer {
  c = new Uint8ClampedArray(NN * 4); h = new Float32Array(NN); r = new Float32Array(NN).fill(0.92); str = 3;
  set(i, col, k = 1) { this.c[i * 4] = col[0] * k; this.c[i * 4 + 1] = col[1] * k; this.c[i * 4 + 2] = col[2] * k; }
  mul(i, k) { this.c[i * 4] *= k; this.c[i * 4 + 1] *= k; this.c[i * 4 + 2] *= k; }
  mixc(i, col, t) { for (let q = 0; q < 3; q++) this.c[i * 4 + q] += (col[q] - this.c[i * 4 + q]) * t; }
  /** run fn(i, u, v, d) over a round patch (wrapping), d = 0 centre .. 1 rim */
  stamp(cx, cy, rx, ry, fn, rot = 0) {
    const R = Math.ceil(Math.max(rx, ry)) + 1, co = Math.cos(rot), si = Math.sin(rot);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const u = (x * co + y * si) / rx, v = (-x * si + y * co) / ry, d = Math.hypot(u, v); if (d <= 1) fn(((Math.floor(cy) + y + N) % N) * N + ((Math.floor(cx) + x + N) % N), u, v, d); }
  }
  crack(x, y, len, seed, dark, w = 1) { const r = rnd(seed); const a0 = r() * 6.28; let a = a0; for (let s = 0; s < len; s++) { a += (r() - 0.5) * 0.45 - (a - a0) * 0.06; x += Math.cos(a) * 1.3; y += Math.sin(a) * 1.3; const ww = w * (1 - s / len * 0.7); this.stamp(x, y, ww + 0.6, ww + 0.6, (i, u, v, d) => { const k = 1 - d * 0.6; this.mul(i, 1 - (1 - dark) * k); this.h[i] -= 0.35 * k; }); } }
}
const cv = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };

/** turf: earth and thatch at the bottom, then blades in clumps that lean the same way, clover between them */
function grassLayer(seed, dark, mid, light, blades, len, clover = 0) {
  const L = new Layer(), c = cv(), g = c.getContext('2d', { willReadFrequently: true }), r = rnd(seed), big = fbm([4, 8, 16, 32], seed + 5), lean = fbm([8, 16], seed + 11), thatch = [96, 82, 48];
  const im = g.createImageData(N, N); for (let i = 0; i < NN; i++) { const q = mix3(mix3(dark, mid, cl(big[i] * 1.3 - 0.2) * 0.7), thatch, cl((0.42 - big[i]) * 5) * 0.55); im.data.set([q[0] * 0.8, q[1] * 0.8, q[2] * 0.8, 255], i * 4); } g.putImageData(im, 0, 0);
  g.lineCap = 'round';
  for (let k = 0; k < blades; k++) {
    const x = r() * N, y = r() * N, z = k / blades, i = (y | 0) * N + (x | 0), b = big[i], a = -Math.PI / 2 + (lean[i] - 0.5) * 3.4 + (r() - 0.5) * 1.5, l = len * (0.6 + r() * 0.8), bend = (r() - 0.5) * 5;
    const col = mix3(mix3(dark, mid, cl(z * 1.25)), light, cl(z * 0.5 - 0.1 + (b - 0.5) * 0.7 + (r() - 0.5) * 0.45));
    g.strokeStyle = `rgb(${col.map(Math.round)})`; g.lineWidth = 1.1 + r() * 1.3;
    for (const ox of x < 20 ? [0, N] : x > N - 20 ? [0, -N] : [0]) for (const oy of y < 20 ? [0, N] : y > N - 20 ? [0, -N] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + bend, y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(a) * l + bend * 1.6, y + oy + Math.sin(a) * l); g.stroke(); }
  }
  for (let k = 0; k < clover; k++) { const bx = r() * N, by = r() * N, n = 3 + (r() * 5 | 0); for (let q = 0; q < n; q++) { const x = bx + (r() - 0.5) * 26, y = by + (r() - 0.5) * 20, z = 2 + r() * 1.5, t = 0.85 + r() * 0.35; for (let j = 0; j < 3; j++) { const a = j * 2.09 + r(); g.fillStyle = `rgb(${Math.round(86 * t)},${Math.round(132 * t)},${Math.round(66 * t)})`; for (const ox of [0, x < 12 ? N : x > N - 12 ? -N : 0]) for (const oy of [0, y < 12 ? N : y > N - 12 ? -N : 0]) { g.beginPath(); g.arc(x + ox + Math.cos(a) * z, y + oy + Math.sin(a) * z, z, 0, 7); g.fill(); } } } }
  const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < NN; i++) { L.c[i * 4] = d[i * 4]; L.c[i * 4 + 1] = d[i * 4 + 1]; L.c[i * 4 + 2] = d[i * 4 + 2]; L.h[i] = d[i * 4 + 1] / 255 * 1.4; }
  L.str = 3.4; return L;
}
/** slabs or bricks: joints, a slight tilt and tone per piece, chipped edges, stains in the pores */
function slabs(L, bw, bh, off, tones, joint, jw, seed, o = {}) {
  const grain = fbm([64, 128, 256], seed), big = fbm([4, 8, 16], seed + 9), warp = fld(64, seed + 3), rx = o.round ?? 1.5;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, w = (warp[i] - 0.5) * (o.rag ?? 1.6), row = Math.floor(y / bh), sx = (x + (row % 2 ? off : 0)) % N, col = Math.floor(sx / bw);
    const fx = sx - col * bw, fy = y - row * bh, dx = Math.min(fx, bw - fx), dy = Math.min(fy, bh - fy);
    let e = Math.min(dx, dy); if (dx < rx * 3 && dy < rx * 3) e = Math.min(e, rx * 3 - Math.hypot(rx * 3 - dx, rx * 3 - dy) ); e += w;
    const v = h2(col, row, seed), v2 = h2(col, row, seed + 1), q = mix3(tones[0], tones[1], v), k = 0.94 + grain[i] * 0.16 - (big[i] - 0.5) * 0.14;
    const inn = cl((e - jw) / 1.4), bev = cl((e - jw) / (o.bevel ?? 4));
    const col2 = [q[0] * k, q[1] * k, q[2] * k], j = mix3(joint, joint, 0);
    const jk = 0.8 + grain[i] * 0.4; L.set(i, mix3([j[0] * jk, j[1] * jk, j[2] * jk], col2, inn));
    if (inn > 0.5) L.mul(i, 0.9 + 0.1 * bev);
    L.h[i] = inn * (0.55 + 0.45 * bev) + (grain[i] - 0.5) * (o.gr ?? 0.22) + inn * ((v - 0.5) * (fx / bw - 0.5) + (v2 - 0.5) * (fy / bh - 0.5)) * 0.8;
    L.r[i] = inn > 0.5 ? (o.rough ?? 0.78) + (big[i] - 0.5) * 0.25 : 0.98;
  }
}
/** corners and edges knocked off here and there */
function chips(L, r, bw, bh, off, n, col) { for (let k = 0; k < n; k++) { const row = Math.floor(r() * N / bh), c = Math.floor(r() * N / bw), side = r() < 0.5, x = c * bw - (row % 2 ? off : 0) + (side ? r() * bw : 0), y = row * bh + (side ? 0 : r() * bh), z = 1.5 + r() * r() * 5; L.stamp(x + N, y, z, z * (0.6 + r() * 0.5), (i, u, v, d) => { const t = 1 - d * d; L.mixc(i, col, t * 0.6); L.h[i] -= 0.45 * t; L.r[i] = 0.95; }, r() * 3); } }
const MAKE = {
  grass: () => grassLayer(11, rgb('#3d5a2a'), rgb('#587e3a'), rgb('#8fae58'), 17000, 8, 70),
  weeds: () => grassLayer(23, rgb('#34502a'), rgb('#4d7336'), rgb('#93a850'), 12000, 14, 110),
  slab: () => { const L = new Layer(); slabs(L, 64, 64, 0, [rgb('#b3aca0'), rgb('#cfc8bb')], rgb('#6f685d'), 1.3, 31, { bevel: 7, gr: 0.42, rag: 2.2 }); const r = rnd(5);
    for (let k = 0; k < 1500; k++) { const q = r(), t = q < 0.5 ? 0.8 : 1.1; L.stamp(r() * N, r() * N, 1 + r() * 1.2, 1 + r(), i => { L.mul(i, t); }); }
    for (let k = 0; k < 3; k++) L.crack(r() * N, r() * N, 20 + r() * 40, 100 + k, 0.6, 0.8);
    chips(L, r, 64, 64, 0, 90, rgb('#8a8276'));
    for (let k = 0; k < 12; k++) { const rr = 8 + r() * 22; L.stamp(r() * N, r() * N, rr, rr * 0.7, (i, u, v, d) => L.mul(i, 1 - 0.13 * (1 - d))); }
    L.str = 1.5; return L; },
  asphalt: () => { const L = new Layer(), a = fbm([4, 8, 16], 41), g = fbm([128, 256], 44), base = rgb('#6f6e6d'), r = rnd(17);
    for (let i = 0; i < NN; i++) { const k = 0.84 + (a[i] - 0.5) * 0.28 + (g[i] - 0.5) * 0.2; L.set(i, base, k); L.h[i] = g[i] * 0.4; L.r[i] = 0.86 + (a[i] - 0.5) * 0.3; }
    const st = [rgb('#98968f'), rgb('#7b7468'), rgb('#aaa598'), rgb('#5c5c60'), rgb('#84848a'), rgb('#b9b1a0')];
    for (let k = 0; k < 21000; k++) { const c = st[(r() * st.length) | 0], z = 0.6 + r() * 1.5, t = 0.12 + r() * 0.3; L.stamp(r() * N, r() * N, z, z * (0.7 + r() * 0.3), (i, u, v, d) => { L.mixc(i, c, t * (1 - d * 0.5)); L.h[i] = Math.max(L.h[i], 0.35 + 0.55 * (1 - d * d)); }); }
    L.str = 1.5; return L; },
  brick: () => { const L = new Layer(); slabs(L, 64, 32, 32, [rgb('#b8a37c'), rgb('#d6c5a0')], rgb('#6e6148'), 1.6, 51, { bevel: 7, round: 3.2, gr: 0.42, rag: 2.6 }); const r = rnd(9), m = fbm([8, 16, 64], 55), moss = rgb('#66753f'); chips(L, r, 64, 32, 32, 150, rgb('#94825e'));
    for (let i = 0; i < NN; i++) if (L.h[i] < 0.25) L.mixc(i, moss, cl((m[i] - 0.52) * 5) * 0.8);
    for (let k = 0; k < 900; k++) { const t = r() < 0.6 ? 0.85 : 1.08; L.stamp(r() * N, r() * N, 0.8 + r() * 1.4, 0.8 + r(), i => L.mul(i, t)); }
    L.str = 2; return L; },
  rubber: () => { const L = new Layer(), a = fbm([4, 8], 61), r = rnd(21), cs = [rgb('#c0563a'), rgb('#a94430'), rgb('#d06a4a'), rgb('#8e3626'), rgb('#d8866a')];
    for (let i = 0; i < NN; i++) { L.set(i, rgb('#a84a34'), 0.8 + a[i] * 0.25); L.h[i] = 0.3; }
    for (let k = 0; k < 26000; k++) { const c = cs[(r() * cs.length) | 0], z = 1 + r() * 1.3; L.stamp(r() * N, r() * N, z, z, (i, u, v, d) => { L.mixc(i, c, 0.42); L.h[i] = 0.4 + 0.5 * (1 - d * d); }); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = Math.min(x % 128, 128 - x % 128, y % 128, 128 - y % 128); if (e < 1.6) { const i = y * N + x; L.mul(i, 0.55); L.h[i] = 0; } }
    for (let i = 0; i < NN; i++) L.mul(i, 0.92 + (a[i] - 0.5) * 0.3); L.str = 1.3; return L; },
  sand: () => { const L = new Layer(), a = fbm([4, 8, 16], 71), g = fld(256, 73), w = fbm([4, 8], 75), r = rnd(31), A = rgb('#c9ad72'), B = rgb('#ecdcae');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, rip = 0.5 + 0.5 * Math.sin((y / N * 26 + w[i] * 5) * Math.PI * 2 * 0.5); L.h[i] = rip * 0.7 + a[i] * 0.8 + g[i] * 0.15; L.set(i, mix3(A, B, cl(0.25 + rip * 0.3 + (a[i] - 0.5) * 0.9)), 0.94 + g[i] * 0.12); }
    for (let k = 0; k < 2600; k++) { const t = r() < 0.5 ? 0.78 : 1.12; L.stamp(r() * N, r() * N, 0.7 + r() * 0.8, 0.7 + r() * 0.6, i => L.mul(i, t)); }
    for (let k = 0; k < 16; k++) L.stamp(r() * N, r() * N, 5 + r() * 6, 8 + r() * 6, (i, u, v, d) => { L.h[i] -= 0.6 * (1 - d * d); L.mul(i, 0.93 + 0.07 * d); }, r() * 6);
    L.str = 3; return L; },
  soil: () => { const L = new Layer(), a = fbm([4, 8, 16, 32], 81), b = fbm([16, 32, 64, 128], 85), g = fld(256, 89), r = rnd(41), dk = rgb('#5e4830'), md = rgb('#856a48'), lt = rgb('#a98d62');
    for (let i = 0; i < NN; i++) { const k = cl((a[i] - 0.5) * 1.5 + 0.45 + (b[i] - 0.5) * 0.8); L.set(i, k < 0.5 ? mix3(dk, md, k * 2) : mix3(md, lt, k * 2 - 1), 0.9 + g[i] * 0.2); L.h[i] = b[i] * 1.5 + a[i] * 0.7 + g[i] * 0.22; L.r[i] = 0.97 - (0.5 - a[i]) * 0.15; }
    // crumbs and clods
    for (let k = 0; k < 2600; k++) { const z = 1.2 + r() * r() * 5, t = 0.86 + r() * 0.26; L.stamp(r() * N, r() * N, z, z * (0.65 + r() * 0.3), (i, u, v, d) => { L.h[i] += 0.5 * (1 - d * d) * Math.min(1, z / 3); L.mul(i, 1 + (t - 1) * (1 - d * 0.5) + (-u - v) * 0.05); }, r() * 6); }
    // pebbles, half buried, with a shadow under them
    const pc = [rgb('#94866f'), rgb('#7d7464'), rgb('#a89a80'), rgb('#6c5f4f'), rgb('#9e8c72')];
    for (let k = 0; k < 420; k++) { const z = 1.2 + r() * r() * r() * 7, x = r() * N, y = r() * N, ro = r() * 6, q = 0.65 + r() * 0.3, c = pc[(r() * pc.length) | 0]; L.stamp(x - 1, y + 1.4, z * 1.25, z * q * 1.25, (i, u, v, d) => L.mul(i, 0.62 + 0.38 * d), ro); L.stamp(x, y, z, z * q, (i, u, v, d) => { const k2 = 0.8 + 0.3 * (1 - d) + g[i] * 0.1; L.set(i, c, k2); L.h[i] = 1.9 + 1.3 * Math.sqrt(1 - d * d); L.r[i] = 0.7; }, ro); }
    // twigs, straw, a few dead leaves
    for (let k = 0; k < 90; k++) { const x = r() * N, y = r() * N, an = r() * 6.28, l = 6 + r() * 14, c = r() < 0.5 ? rgb('#4a3420') : rgb('#cbb27c'); for (let s = 0; s < l; s++) L.stamp(x + Math.cos(an) * s + Math.sin(s * 0.3), y + Math.sin(an) * s, 0.9, 0.9, i => { L.set(i, c); L.h[i] += 0.3; }); }
    for (let k = 0; k < 26; k++) { const c = [rgb('#8a5a28'), rgb('#a8742e'), rgb('#6e4a24')][(r() * 3) | 0]; L.stamp(r() * N, r() * N, 5 + r() * 3, 2.4 + r() * 1.4, (i, u, v, d) => { L.set(i, c, Math.abs(v) < 0.12 ? 0.75 : 0.95 + v * 0.15); L.h[i] += 0.5; }, r() * 6); }
    for (let k = 0; k < 7; k++) L.crack(r() * N, r() * N, 40 + r() * 60, 500 + k, 0.7, 0.9);
    L.str = 3.2; return L; },
  wood: () => { const L = new Layer(), g = fld(8, 91, 256), g2 = fld(16, 92, 128), a = fbm([16, 64], 94);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, row = Math.floor(y / 32), st = Math.floor(h2(row, 0, 7) * 512), sx = (x + st) % N, pl = Math.floor(sx / 171), fx = sx - pl * 171, fy = y % 32, v = h2(row, pl, 5), e = Math.min(fx, Math.min(171, N - pl * 171) - fx, fy, 32 - fy);
      const gi = ((y + ((v * 200) | 0)) % N) * N + x, gr = g[gi] * 0.65 + g2[gi] * 0.35, k = 0.82 + gr * 0.34; L.set(i, mix3(rgb('#8a5630'), rgb('#c08a52'), v * 0.75 + a[i] * 0.2), k); const inn = cl((e - 0.4) / 1.4); L.mul(i, 0.45 + 0.55 * inn); L.h[i] = inn + gr * 0.18; L.r[i] = 0.5 + gr * 0.2; }
    L.str = 1.8; return L; },
  checker: () => { const L = new Layer(), v = fbm([8, 16, 32], 101), d = fbm([8, 16, 64], 104);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, cx = Math.floor(x / 64), cy = Math.floor(y / 64), li = (cx + cy) % 2 === 0, e = Math.min(x % 64, 63 - x % 64, y % 64, 63 - y % 64), vein = Math.pow(1 - Math.abs(v[i] - 0.5) * 2, 14); L.set(i, li ? rgb('#efe9dc') : rgb('#b9ad97'), 0.95 + (d[i] - 0.5) * 0.14 + (h2(cx, cy, 3) - 0.5) * 0.06 - vein * (li ? 0.14 : -0.1)); const inn = cl((e - 0.2) / 1.2); L.mul(i, 0.6 + 0.4 * inn); L.h[i] = inn; L.r[i] = 0.22 + d[i] * 0.2 + (1 - inn) * 0.5; }
    L.str = 1.2; return L; },
  carpet: () => { const L = new Layer(), a = fbm([8, 16], 111), g = fld(256, 113), g2 = fld(256, 114);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dm = (Math.abs((x % 64) - 32) + Math.abs((y % 64) - 32)), w = ((x >> 1) + (y >> 1)) % 2; L.set(i, dm < 9 ? rgb('#8a6c4c') : dm < 12 ? rgb('#22253a') : rgb('#383c56'), 0.8 + g[i] * 0.3 + (a[i] - 0.5) * 0.2 + w * 0.07); L.h[i] = g2[i] + w * 0.4; L.r[i] = 1; }
    L.str = 1.5; return L; },
  // the other worlds: glowing moss in teal and violet, and moon dust
  trip: () => { const L = new Layer(), a = fbm([4, 8, 16], 141), b = fbm([16, 32, 64, 128], 145), g = fld(256, 149), r = rnd(71), A = rgb('#1f8f7c'), B = rgb('#6a3aa8'), C = rgb('#2fc79a');
    for (let i = 0; i < NN; i++) { const k = cl((a[i] - 0.5) * 2.2 + 0.5), x = i % N, y = (i / N) | 0, sw = 0.5 + 0.5 * Math.sin((a[i] * 9 + b[i] * 2) * 3.1); L.set(i, mix3(mix3(A, B, k), C, sw * sw * 0.35), 0.72 + b[i] * 0.4 + g[i] * 0.12); L.h[i] = b[i] * 1.6 + sw * 0.8 + g[i] * 0.4; L.r[i] = 0.85; void x; void y; }
    const pc = [rgb('#ff9ae8'), rgb('#ffe27a'), rgb('#9affea'), rgb('#ffffff')]; for (let k = 0; k < 420; k++) { const z = 0.9 + r() * r() * 2.6, c = pc[(r() * 4) | 0]; L.stamp(r() * N, r() * N, z, z, (i, u, v, d) => { L.set(i, c, 1.05 - d * 0.3); L.h[i] += 0.6 * (1 - d); }); }
    L.str = 2.6; return L; },
  moon: () => { const L = new Layer(), a = fbm([4, 8, 16, 32], 151), b = fbm([32, 64, 128], 155), g = fld(256, 159), r = rnd(83), D = rgb('#77777f'), M = rgb('#a9a9b0'), W = rgb('#c9c8cc');
    for (let i = 0; i < NN; i++) { const k = cl((a[i] - 0.5) * 1.8 + 0.5); L.set(i, k < 0.5 ? mix3(D, M, k * 2) : mix3(M, W, k * 2 - 1), 0.88 + b[i] * 0.16 + g[i] * 0.08); L.h[i] = a[i] * 1.6 + b[i] * 0.8 + g[i] * 0.25; L.r[i] = 0.98; }
    for (let k = 0; k < 46; k++) { const z = 3 + r() * r() * 30; L.stamp(r() * N, r() * N, z, z * 0.95, (i, u, v, d) => { const rim = Math.exp(-((d - 0.8) ** 2) * 60), pit = d < 0.8 ? 1 - d / 0.8 : 0; L.h[i] += rim * z * 0.055 - pit * z * 0.05; L.mul(i, 1 + rim * 0.12 - pit * 0.2); }); }
    for (let k = 0; k < 900; k++) { const z = 0.8 + r() * 1.8, t = 0.75 + r() * 0.5; L.stamp(r() * N, r() * N, z, z, (i, u, v, d) => { L.h[i] += 0.5 * (1 - d); L.mul(i, t); }); }
    L.str = 2.8; return L; },
  // ---- not ground: walls and roofs ----
  plaster: () => { const L = new Layer(), a = fbm([4, 8, 16], 121), g = fbm([64, 128, 256], 125), r = rnd(51);
    for (let i = 0; i < NN; i++) { L.set(i, [255, 255, 255], 0.93 + (a[i] - 0.5) * 0.12 + (g[i] - 0.5) * 0.08); L.h[i] = g[i] * 0.9 + a[i] * 0.6; }
    for (let k = 0; k < 3; k++) L.crack(r() * N, r() * N, 60, 700 + k, 0.82, 0.5); L.str = 1.5; return L; },
  roofing: () => { const L = new Layer(); slabs(L, 85.34, 85.34, 0, [rgb('#a79f90'), rgb('#c3baa9')], rgb('#857d6f'), 1.2, 131, { bevel: 4, gr: 0.35, rough: 0.9 }); const a = fbm([4, 8, 16], 135), r = rnd(61);
    for (let i = 0; i < NN; i++) L.mul(i, 0.82 + a[i] * 0.34);
    for (let k = 0; k < 9; k++) { const z = 18 + r() * 34; L.stamp(r() * N, r() * N, z, z * 0.7, (i, u, v, d) => L.mul(i, 1 - 0.2 * (1 - d) * (d > 0.85 ? 1.6 : 1))); }
    for (let k = 0; k < 5; k++) L.crack(r() * N, r() * N, 70, 800 + k, 0.55, 0.9); L.str = 2.4; return L; },
};
const LAYERS = ['grass', 'weeds', 'slab', 'asphalt', 'brick', 'rubber', 'sand', 'soil', 'wood', 'checker', 'carpet', 'trip', 'moon'];
const IDX = { '.': 0, ',': 0, '"': 1, s: 2, r: 3, p: 4, u: 5, n: 6, d: 7, w: 8, c: 9, k: 10, T: 11, M: 12 };
/** which tiles the shader paints (the 2D painter then leaves them transparent) */
export const splatChar = (ch: string) => ch in IDX;

/** normal.xy + roughness + cavity from a height field */
function relief(L) {
  const o = new Uint8Array(NN * 4), h = L.h, s = L.str;
  for (let y = 0; y < N; y++) { const ym = ((y + N - 1) % N) * N, yp = ((y + 1) % N) * N, y2m = ((y + N - 4) % N) * N, y2p = ((y + 4) % N) * N, yy = y * N;
    for (let x = 0; x < N; x++) { const xm = (x + N - 1) % N, xp = (x + 1) % N, i = yy + x; let nx = (h[yy + xm] - h[yy + xp]) * s * 0.5, ny = (h[ym + x] - h[yp + x]) * s * 0.5; const l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const cav = h[i] - (h[yy + (x + N - 4) % N] + h[yy + (x + 4) % N] + h[y2m + x] + h[y2p + x]) * 0.25;
      o[i * 4] = (nx * l * 0.5 + 0.5) * 255; o[i * 4 + 1] = (ny * l * 0.5 + 0.5) * 255; o[i * 4 + 2] = cl(L.r[i]) * 255; o[i * 4 + 3] = cl(0.82 + cav * 0.7, 0.35, 1) * 255; } }
  return o;
}
let arrays = null;
function groundArrays() {
  if (arrays) return arrays;
  const n = LAYERS.length, A = new Uint8Array(NN * 4 * n), R = new Uint8Array(NN * 4 * n);
  LAYERS.forEach((k, q) => { const L = MAKE[k](), off = q * NN * 4; let lo = 1e9, hi = -1e9; for (let i = 0; i < NN; i += 7) { lo = Math.min(lo, L.h[i]); hi = Math.max(hi, L.h[i]); } for (let i = 0; i < NN; i++) L.c[i * 4 + 3] = cl((L.h[i] - lo) / (hi - lo || 1)) * 255; A.set(L.c, off); R.set(relief(L), off); });
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, N, N, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  _f.clear(); return arrays = { alb: mk(A, true), rel: mk(R, false) };
}
/** a single surface as ordinary textures (walls, roofs): albedo and normal map */
const _s = new Map();
export function surface(name: string) {
  if (_s.has(name)) return _s.get(name);
  const L = MAKE[name](), c = cv(), g = c.getContext('2d'); for (let i = 0; i < NN; i++) L.c[i * 4 + 3] = 255; g.putImageData(new ImageData(L.c, N, N), 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const R = relief(L), nd = new Uint8Array(NN * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, k = ((N - 1 - y) * N + x) * 4, nx = R[i] / 127.5 - 1, ny = R[i + 1] / 127.5 - 1; nd[k] = R[i]; nd[k + 1] = 255 - R[i + 1]; nd[k + 2] = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 127.5 + 127.5; nd[k + 3] = 255; }
  const normal = new THREE.DataTexture(nd, N, N); normal.generateMipmaps = true; normal.minFilter = THREE.LinearMipmapLinearFilter; normal.magFilter = THREE.LinearFilter; normal.needsUpdate = true;
  for (const t of [map, normal]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } _f.clear();
  const o = { map, normal }; _s.set(name, o); return o;
}

/** a map-sized sheet (6 dots per tile) that says what happened to the ground: r = dry patches in lawns, turf on bare soil, moss on paving;
 *  g = wear (tyre tracks, the middle of a path); b = grime (gutters, along walls); a = shade and litter under trees */
let _nt = null; const noiseTex = () => { if (_nt) return _nt; const d = new Uint8Array(256 * 256 * 4), r = rnd(77); for (let i = 0; i < 65536; i++) { const v = Math.floor(r() * 256); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } _nt = new THREE.DataTexture(d, 256, 256); _nt.wrapS = _nt.wrapT = THREE.RepeatWrapping; _nt.minFilter = _nt.magFilter = THREE.LinearFilter; _nt.needsUpdate = true; return _nt; };
const INFO = 6, _info = new WeakMap();
export function groundInfo(def) { const it = groundInfoSteps(def); for (;;) { const q = it.next(); if (q.done) return q.value; } }
/** the same, a few rows at a time (world3d.ts) */
export function* groundInfoSteps(def) {
  if (_info.has(def)) return _info.get(def);
  const H = def.ground.length, W = def.ground[0].length, w = W * INFO, h = H * INFO, d = new Uint8Array(w * h * 4), ch = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 'X' : def.ground[y][x];
  const trees = (def.objs || []).filter(o => o.t === 'tree' || o.t === 'orange' || o.t === 'pine' || o.t === 'cypress').map(o => [o.x + (o.t === 'cypress' ? 0.5 : 1), o.y + (o.t === 'cypress' ? 0.5 : 1)]);
  const near = Array.from({ length: W * H }, () => []); for (const q of trees) for (let j = Math.max(0, Math.floor(q[1] - 2.4)); j <= Math.min(H - 1, Math.floor(q[1] + 2.4)); j++) for (let i = Math.max(0, Math.floor(q[0] - 2.4)); i <= Math.min(W - 1, Math.floor(q[0] + 2.4)); i++) near[j * W + i].push(q);   // which trees each tile is near: a wood has hundreds
  const wall = new Uint8Array(W * H); for (const b of def.blds || []) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (b.y + j < H && b.x + i < W) wall[(b.y + j) * W + b.x + i] = 1;
  const green = c => c === '.' || c === ',' || c === '"', sd = W * 7 + H;
  for (let y = 0; y < h; y++) { if (y % 6 === 5) yield; for (let x = 0; x < w; x++) {
    const X = (x + 0.5) / INFO, Y = (y + 0.5) / INFO, tx = Math.floor(X), ty = Math.floor(Y), c = ch(tx, ty), k = (y * w + x) * 4; let nl = 9, nw = 9, nr = 9, ns = 9;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = ch(tx + i, ty + j), dx = Math.max(tx + i - X, X - tx - i - 1, 0), dy = Math.max(ty + j - Y, Y - ty - j - 1, 0), e = Math.hypot(dx, dy); if (green(q)) nl = Math.min(nl, e); if (q !== 'r' && q !== 'X') ns = Math.min(ns, e); if (q === 'r') nr = Math.min(nr, e); if (wall[(ty + j) * W + tx + i] || q === 'W') nw = Math.min(nw, e); }
    const n1 = vn(X * 0.42, Y * 0.42, sd) * 0.6 + vn(X * 1.15, Y * 1.15, sd + 1) * 0.28 + vn(X * 3.1, Y * 3.1, sd + 2) * 0.12, n2 = vn(X * 0.6 + 9, Y * 0.6, sd + 3) * 0.6 + vn(X * 2.3, Y * 2.3, sd + 4) * 0.4;
    let r = 0, g = 0, b = 0, a = 0; for (const [ax, ay] of near[ty * W + tx]) { const e = Math.hypot(ax - X, ay - Y); if (e < 2.4) a = Math.max(a, 1 - ss(0.5, 1.1, e / 2.4)); } a *= 0.55 + 0.45 * n2;
    if (green(c)) r = ss(0.5, 0.74, n1);
    else if (c === 'd') r = def.mood === 'desert' ? 0 : ss(0.56, 0.68, n1 + (nl < 1.3 ? (1.3 - nl) * 0.12 : 0) - a * 0.12);
    else if (c === 'p' || c === 's') { r = ss(0.42, 0.7, n2 + (nl < 0.8 ? (0.8 - nl) * 0.35 : 0) + (nw < 0.6 ? (0.6 - nw) * 0.3 : 0)) * (nl < 0.8 || nw < 0.6 ? 1 : 0.45); g = c === 'p' ? ss(0.2, 1.1, Math.min(nl, nw)) : ss(0.3, 0.9, Math.min(nl, nw, nr)); }
    if (c === 'r') { for (const q of def.roads || []) if (tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h) { const s = (q.dir === 'v' ? X : Y) % 1; g = Math.max(g, Math.exp(-(((Math.abs(s - 0.5) - 0.27) / 0.1) ** 2))); } b = Math.exp(-ns * 4.2) * (0.6 + 0.5 * n2); g *= 0.65 + 0.5 * n1; }
    else if (c !== 'X') b = Math.max(Math.exp(-nw * 4) * (0.5 + 0.6 * n2), c === 's' || c === 'p' ? Math.exp(-nr * 7) * 0.5 * n2 : 0);
    d[k] = cl(r) * 255; d[k + 1] = cl(g) * 255; d[k + 2] = cl(b) * 255; d[k + 3] = cl(a) * 255;
  } }
  const o = { d, w, h, at: (X, Y, q) => { const x = Math.max(0, Math.min(w - 1, Math.floor(X * INFO))), y = Math.max(0, Math.min(h - 1, Math.floor(Y * INFO))); return d[(y * w + x) * 4 + q] / 255; } }; _info.set(def, o); return o;
}
const HEAD = `
precision highp sampler2DArray;
uniform sampler2DArray gAlb, gRel; uniform sampler2D gTile, gInfo, gNoise; uniform vec2 gSize, gOff;   // gOff: where this area lies in the city. The pattern doesn't start again at a border
float gH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return textureLod(gNoise, (i + f + 0.5) / 256.0, 0.0).r; }   // soft noise from a sheet of random dots: one look-up instead of four sums
float gT(vec2 c){ c -= gOff; return floor(texelFetch(gTile, ivec2(clamp(c, vec2(0.0), gSize - 1.0)), 0).r * 255.0 + 0.5); }
bool gSoft(float t){ return t < 1.5 || (t > 5.5 && t < 7.5) || t > 10.5; }
vec4 gA, gR, gI; vec3 gTint; float gSpec;
void gPick(vec2 P){
  gTint = vec3(1.0); gSpec = 0.0; gI = texture2D(gInfo, (P - gOff) / gSize);
  vec2 dx = dFdx(P) / ${TILES}.0, dy = dFdy(P) / ${TILES}.0, U = P / ${TILES}.0;
  float t0 = gT(floor(P)); if (t0 > 100.0) { gA = vec4(0.005, 0.005, 0.008, 0.0); gR = vec4(0.5, 0.5, 1.0, 1.0); return; }
  float t00 = t0; vec2 stTilt = vec2(0.0);
  if (t0 == 2.0 || t0 == 4.0) {   // paving: every stone is its own stone. It takes its face from another place in the texture, and has its own tone and tilt
    float ro = floor(P.y / (t0 == 4.0 ? 0.25 : 0.5)), co = floor((P.x + (t0 == 4.0 ? mod(ro, 2.0) * 0.25 : 0.0)) * 2.0); vec2 id = mod(vec2(co, ro), 971.0);
    float a = gH(id + 0.31), b = gH(id * 1.7 + 4.7), c = gH(id * 0.6 + 19.3); U += vec2(floor(a * 8.0) * 0.5, floor(b * 7.0) * (t0 == 4.0 ? 0.5 : 0.5)) / ${TILES}.0;
    gTint = vec3(mix(0.86, 1.1, a)) * mix(vec3(1.045, 1.0, 0.93), vec3(0.955, 0.995, 1.04), b); if (c > 0.93) gTint *= 0.8; else if (c < 0.07) gTint *= t0 == 4.0 ? vec3(1.06, 0.88, 0.76) : vec3(1.07, 1.05, 1.0);
    stTilt = (vec2(gH(id + 7.7), gH(id + 3.3)) - 0.5) * 0.17;
  }
  gA = textureGrad(gAlb, vec3(U, t0), dx, dy); gR = textureGrad(gRel, vec3(U, t0), dx, dy); gR.xy += stTilt * gA.a;
  // natural surfaces are mixed with a second, turned and larger copy so the pattern never lines up
  if (gSoft(t0) || t0 == 3.0) { vec2 V = vec2(U.y, -U.x) * 0.73 + 0.37; vec2 vx = vec2(dx.y, -dx.x) * 0.73, vy = vec2(dy.y, -dy.x) * 0.73; float m = smoothstep(0.42, 0.58, gN(P * 0.55 + 7.0)); if (m > 0.0) { vec4 a = textureGrad(gAlb, vec3(V, t0), vx, vy), r = textureGrad(gRel, vec3(V, t0), vx, vy); r.xy = vec2(1.0 - r.y, r.x); gA = mix(gA, a, m); gR = mix(gR, r, m); } }
  // fine grain: the same material again, much smaller, so the ground stays crisp when the camera comes close
  if (t0 != 5.0 && t0 < 8.0) { float dl = t0 == 2.0 || t0 == 4.0 ? 3.0 : t0, ds = t0 < 1.5 ? 2.3 : 3.7; vec4 dt = textureGrad(gRel, vec3(U * ds + 0.17, dl), dx * ds, dy * ds); gR.xy += (dt.xy - 0.5) * (t0 < 1.5 ? 0.35 : 0.6); gA.rgb *= mix(0.9, 1.08, smoothstep(0.55, 1.0, dt.a)); }
  if (t0 < 1.5) { gTint = mix(vec3(0.97, 1.0, 0.97), vec3(1.24, 1.08, 0.74), gI.r * 0.62); }                                   // lush and dry patches
  else if (t0 == 7.0) {   // bare soil: turf creeping in, darker and richer under the trees
    vec4 a = textureGrad(gAlb, vec3(U * 1.13, 1.0), dx * 1.13, dy * 1.13); float k = smoothstep(0.42, 0.58, gI.r + (a.a - 0.5) * 0.5 + (gN(P * 9.0) - 0.5) * 0.35); if (k > 0.0) { vec4 r = textureGrad(gRel, vec3(U * 1.13, 1.0), dx * 1.13, dy * 1.13); gA = mix(gA, a, k); gR = mix(gR, r, k); }
    gTint = mix(vec3(1.0), vec3(0.72, 0.68, 0.64), gI.a * 0.75 * (1.0 - k)) * mix(vec3(1.0), vec3(1.12, 1.06, 0.98), smoothstep(0.5, 0.9, gN(P * 0.31 + 5.0)) * (1.0 - k)); }
  else if (t0 == 3.0) {   // asphalt: polished where the tyres run, dust in the gutters, squares that were dug up and filled again
    vec2 cc = P / vec2(5.0, 4.0), ci = floor(cc), cf = (cc - ci) * vec2(5.0, 4.0); float z = gH(ci + 2.2); if (z > 0.62) { vec2 o = vec2(gH(ci + 5.1) * 2.4, gH(ci + 8.4) * 1.8) + 0.25, s = vec2(0.7 + gH(ci + 1.4) * 1.7, 0.6 + gH(ci + 6.6) * 1.1), e = min(cf - o, o + s - cf); float dd = min(e.x, e.y) + (gN(P * 11.0) - 0.5) * 0.025, inn = smoothstep(-0.008, 0.008, dd), tar = smoothstep(0.036, 0.014, abs(dd)); gTint *= mix(1.0, z > 0.82 ? 0.8 : 1.1, inn) * mix(1.0, 0.58, tar); gR.b = mix(gR.b, 0.55, tar); }
    // cracks: where the ground gave way, never twice the same
    float cm = smoothstep(0.6, 0.74, gN(P * 0.29 + 17.0)); if (cm > 0.0) { vec2 q = P * 1.15 + (vec2(gN(P * 2.6), gN(P * 2.6 + 9.0)) - 0.5) * 0.9; float cr = min(abs(gN(q) - 0.5), abs(gN(q * 1.7 + 31.0) - 0.5) * 0.75 + 0.012) + (gN(P * 21.0) - 0.5) * 0.007, ln = smoothstep(0.013, 0.004, cr) * cm; gTint *= 1.0 - 0.52 * ln; gR.b += 0.1 * ln; gR.xy += vec2(dFdx(cr), dFdy(cr)) * 6.0 * ln; }
    gTint *= 1.05 + 0.13 * gI.g; gR.b -= 0.1 * gI.g; gA.rgb = mix(gA.rgb, vec3(0.32, 0.285, 0.235) * (0.7 + gA.a * 0.6), clamp(gI.b, 0.0, 1.0) * 0.55); float oil = smoothstep(0.78, 0.86, gN(P * 1.35 + 40.0)) * smoothstep(0.5, 0.75, gN(P * 0.33 + 3.0)); gTint *= 1.0 - 0.3 * oil; gR.b -= 0.25 * oil; }
  else if (t0 == 2.0 || t0 == 4.0) {   // moss and dirt sit in the joints first, feet keep the middle clean
    float jn = 1.0 - smoothstep(0.35, 0.62, gA.a); gA.rgb = mix(gA.rgb, vec3(0.105, 0.135, 0.045), clamp(gI.r * (jn * 1.1 + 0.16 * gN(P * 6.0)), 0.0, 0.85)); gTint *= mix(0.9, 1.05, gI.g) * (1.0 - 0.32 * gI.b * (0.4 + 0.6 * gN(P * 2.7))); }
  // edges between materials: weights from the four nearest tile centres, pushed about by noise and by what sticks up
  vec2 q = P - 0.5, c = floor(q), f = fract(q); f = f*f*(3.0-2.0*f);
  float ts[4]; ts[0] = gT(c); ts[1] = gT(c + vec2(1,0)); ts[2] = gT(c + vec2(0,1)); ts[3] = gT(c + vec2(1,1));
  if (ts[0] == t0 && ts[1] == t0 && ts[2] == t0 && ts[3] == t0) return;
  float ws[4]; ws[0] = (1.0-f.x)*(1.0-f.y); ws[1] = f.x*(1.0-f.y); ws[2] = (1.0-f.x)*f.y; ws[3] = f.x*f.y;
  float shade = 1.0; float n = (gN(P * 3.1) - 0.5) * 0.5 + (gN(P * 9.0 + 3.0) - 0.5) * 0.36 + (gN(P * 27.0) - 0.5) * 0.18; bool s0 = gSoft(t0);
  for (int i = 0; i < 4; i++) {
    float t = ts[i]; if (t == t0 || t > 100.0 || !gSoft(t)) continue;           // built surfaces keep their straight edges
    bool dup = false; float w = 0.0; for (int j = 0; j < 4; j++) { if (ts[j] == t) { w += ws[j]; if (j < i) dup = true; } } if (dup) continue;
    float own = 0.0; for (int j = 0; j < 4; j++) if (ts[j] == t0) own += ws[j];
    vec4 a = textureGrad(gAlb, vec3(U, t), dx, dy);
    float bias = s0 ? (t < t0 ? 0.06 : -0.06) : (t < 1.5 ? (t00 == 4.0 ? -0.04 : -0.12) : (t00 == 4.0 ? -0.12 : -0.26));          // grass creeps over soil and a little over the kerb stones
    float k = smoothstep(-0.05, 0.05, w - own + bias + n * (s0 ? 1.0 : 0.62) + (a.a - gA.a) * (s0 ? 0.22 : 0.34));
    if (!s0) shade = min(shade, mix(0.68, 1.0, smoothstep(0.0, 0.16, abs(w - own + bias + n * 0.62 + (a.a - gA.a) * 0.34 + 0.03))));   // earth along the edge of the stones
    if (k <= 0.0) continue; vec3 gt = t < 1.5 ? mix(vec3(0.97, 1.0, 0.97), vec3(1.24, 1.08, 0.74), gI.r * 0.4) : vec3(1.0); gTint = mix(gTint, gt, k);
    vec4 r = textureGrad(gRel, vec3(U, t), dx, dy); r.a *= 1.0 - 0.35 * k * (1.0 - k) * 4.0; gA = mix(gA, a, k); gR = mix(gR, r, k); t0 = k > 0.5 ? t : t0;
  }
  gTint *= shade;
}`;
/** the ground material for one map. paint = transparent canvas with road markings, kerbs, mats... */
export function groundMaterial(def, W, H, paint, o = {}) {
  const ar = groundArrays(), td = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = def.ground[y][x]; td[(y * W + x) * 4] = ch in IDX ? IDX[ch] : ch === 'W' ? (def.indoor ? 8 : 2) : def.mood === 'party' ? IDX['.'] : def.mood === 'dream' ? 11 : def.mood === 'moon' ? 12 : def.mood === 'dwarfs' ? 7 : 255; td[(y * W + x) * 4 + 3] = 255; }
  const tt = new THREE.DataTexture(td, W, H); tt.minFilter = tt.magFilter = THREE.NearestFilter; tt.needsUpdate = true;
  const inf = groundInfo(def), it = inf.tex ||= (() => { const t = new THREE.DataTexture(inf.d, inf.w, inf.h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const m = new THREE.MeshStandardMaterial({ map: paint, roughness: 1, ...o }), dry = def.mood === 'desert';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { gAlb: { value: ar.alb }, gRel: { value: ar.rel }, gTile: { value: tt }, gSize: { value: new THREE.Vector2(W, H) }, gInfo: { value: it }, gNoise: { value: noiseTex() }, gDry: { value: dry ? 1 : 0 }, gOff: { value: new THREE.Vector2(...(def.cityAt || [0, 0])) } });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gDry;\n' + HEAD)
      .replace('#include <map_fragment>', `
        vec2 gP = vec2(vMapUv.x, 1.0 - vMapUv.y) * gSize + gOff; gPick(gP);
        float gM = gN(gP * 0.23) * 0.6 + gN(gP * 0.61 + 11.0) * 0.4;
        vec3 gC = gA.rgb * gTint * mix(0.86, 1.12, gM) * mix(vec3(1.0, 0.97, 0.9), vec3(0.97, 1.0, 1.02), gN(gP * 0.17 + 31.0)) * gR.a;
        vec4 pt = texture2D(map, vMapUv); float worn = smoothstep(0.1, 0.62, gN(gP * 7.0) * 0.45 + gN(gP * 19.0) * 0.3 + gA.a * 0.5); float pa = pt.a * mix(1.0, worn, 0.55) * step(0.0, vMapUv.x) * step(vMapUv.x, 1.0) * step(0.0, vMapUv.y) * step(vMapUv.y, 1.0);
        gC = mix(gC, pt.rgb * mix(0.86, 1.06, gA.a), pa);
        if (gDry > 0.5) { float gt0 = gT(floor(gP)); if (gt0 > 5.5 && gt0 < 7.5) gC *= vec3(1.0, 0.84, 0.68); }   // red earth
        diffuseColor.rgb *= gC;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR.b * mix(0.86, 1.08, gM), 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', 'vec2 gD = (gR.xy * 2.0 - 1.0) * 1.0; normal = normalize(normal + (viewMatrix * vec4(gD.x, 0.0, gD.y, 0.0)).xyz * mix(1.0, 0.5, pa));');
  };
  m.addEventListener('dispose', () => { tt.dispose(); it.dispose(); });   // its sheets go with it when the area is put away
  m.customProgramCacheKey = () => 'xgGround' + (o.vertexColors ? 'v' : '');
  return m;
}
