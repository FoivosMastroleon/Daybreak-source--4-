// @ts-nocheck
// Clean water for pools and fountains: tiles at the bottom that swim, light nets running over them, a bright skin on top.
import * as THREE from 'three';
export const WATER_T = { value: 0 };
const M = new Map();
/** size = tiles per unit; deep = how blue it gets away from the edge (local xz) */
export function clearWater(k, c = '#36b6dc', tiles = 3.2, half = [2.5, 1.02]) {
  if (M.has(k)) return M.get(k); const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 });
  m.onBeforeCompile = s => { s.uniforms.wt = WATER_T; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vL; uniform float wt;
      float net(vec2 p){ float t = wt * 0.55; p = mod(p, 6.2831853) - 250.0; vec2 i = p; float c = 1.0; for (int n = 0; n < 4; n++) { float q = t * (1.0 - 3.2 / float(n + 1)); i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + q) / 0.006), p.y / (cos(i.y + q) / 0.006))); } c = 1.17 - pow(c / 4.0, 1.4); return clamp(pow(abs(c), 8.0), 0.0, 1.0); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 sw = vec2(sin(vL.y * 5.0 + wt * 1.3), cos(vL.x * 4.0 - wt * 1.1)) * 0.028; vec2 tq = abs(fract((vL + sw) * ${tiles.toFixed(2)}) - 0.5); float line = smoothstep(0.44, 0.49, max(tq.x, tq.y));
      vec2 ed = 1.0 - abs(vL) / vec2(${half[0].toFixed(2)}, ${half[1].toFixed(2)}); float deep = smoothstep(0.0, 0.5, min(ed.x, ed.y));
      vec3 bed = mix(diffuseColor.rgb * 1.5 + vec3(0.05), diffuseColor.rgb * 0.82, deep); bed *= 1.0 - line * 0.2; diffuseColor.rgb = bed + vec3(0.85, 1.0, 1.0) * net(vL * 2.6 + 7.0) * 0.5;`)
      .replace('#include <normal_fragment_maps>', `vec3 wn = normalize(vec3(sin(vL.x * 9.0 + wt * 1.7 + sin(vL.y * 6.0)) * 0.05, 1.0, cos(vL.y * 10.0 - wt * 1.4 + sin(vL.x * 5.0)) * 0.05)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`); };
  m.customProgramCacheKey = () => 'xgWater' + tiles + half; M.set(k, m); return m;
}

// ------------------------------------------------------------------ open water: the harbor, the canal, and what runs under the city
/** the sky it mirrors and how much day there is (index.ts, with the light) */
export const WATER_SKY = { value: new THREE.Color('#b9cbea') }, WATER_DAY = { value: 1 };
let WV: any = null;
/** ripples, once: a square of water that repeats without a seam. Slope in r and g, height in b, and in a the fine bright net that light and foam make.
 *  A real picture with mipmaps, so it is as sharp as the screen near you and calm, not flickering, far away */
function waves() {
  if (WV) return WV; const N = 512, SIN = new Float32Array(N); for (let i = 0; i < N; i++) SIN[i] = Math.sin(i / N * Math.PI * 2); let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const sum = (n, lo, hi, pw) => { const F = new Float32Array(N * N); for (let w = 0; w < n; w++) { const k = lo + (hi - lo) * Math.pow(R(), 1.5), a = R() * 6.2832, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), ph = Math.floor(R() * N), A = Math.pow(Math.max(1, Math.hypot(kx, ky)), -pw); for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) F[i] += A * SIN[((kx * x + ky * y + ph) % N + N) % N]; } let m = 0; for (const v of F) m = Math.max(m, Math.abs(v)); for (let i = 0; i < F.length; i++) F[i] /= m; return F; };
  const H = sum(46, 2, 30, 1.15), K = sum(22, 5, 13, 0.6), D = new Uint8Array(N * N * 4), b = v => Math.max(0, Math.min(255, Math.round(v * 255))), at = (x, y) => H[((y + N) % N) * N + (x + N) % N];
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { D[i * 4] = b(0.5 + (at(x + 1, y) - at(x - 1, y)) * 5.5); D[i * 4 + 1] = b(0.5 + (at(x, y + 1) - at(x, y - 1)) * 5.5); D[i * 4 + 2] = b(0.5 + H[i] * 0.5); D[i * 4 + 3] = b(Math.pow(1 - Math.min(1, Math.abs(K[i]) * 2.6), 2.2)); }
  WV = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); WV.wrapS = WV.wrapT = THREE.RepeatWrapping; WV.magFilter = THREE.LinearFilter; WV.minFilter = THREE.LinearMipmapLinearFilter; WV.generateMipmaps = true; WV.anisotropy = 8; WV.needsUpdate = true; return WV;
}
/** how far from the shore, in quarters of a tile, as a small smooth picture of the whole map */
function shore(cells, W, H, bank = null) {
  if (bank) { const w = W * 4, h = H * 4, D = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const f = (bank.F[j * bank.w + i] + bank.F[j * bank.w + i + 1] + bank.F[(j + 1) * bank.w + i] + bank.F[(j + 1) * bank.w + i + 1]) / 4; D[j * w + i] = Math.max(0, Math.min(255, (bank.TH - f) * 1.15 * 255)); } const t = new THREE.DataTexture(D, w, h, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }   // a lake with a soft shore (bank.ts)
  const Q = 4, w = W * Q, h = H * Q, wet = new Uint8Array(W * H), D = new Uint8Array(w * h), R = 3; for (const [x, y] of cells) wet[y * W + x] = 1; const land = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !wet[y * W + x];   // (over the edge of the map it goes on)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const px = (i + 0.5) / Q, py = (j + 0.5) / Q, tx = Math.floor(px), ty = Math.floor(py); if (!wet[ty * W + tx]) continue; let d = R; for (let y = ty - R; y <= ty + R; y++) for (let x = tx - R; x <= tx + R; x++) if (land(x, y)) d = Math.min(d, Math.hypot(Math.max(x - px, 0, px - x - 1), Math.max(y - py, 0, py - y - 1))); D[j * w + i] = Math.round(d / R * 255); }
  const t = new THREE.DataTexture(D, w, h, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** size = the map in tiles, unit = how big a tile is. sludge = the sewers: thick, dark, with scum and bubbles */
export function openWater(cells, W, H, unit, sludge, bank = null) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: sludge ? 0.3 : 0.14, metalness: 0 }), u = { wv: { value: waves() }, sh: { value: shore(cells, W, H, bank) }, time: WATER_T, sky: WATER_SKY, day: WATER_DAY, map1: { value: new THREE.Vector3(1 / (W * unit), 1 / (H * unit), 1 / unit) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { wv: u.wv, wsh: u.sh, wtime: u.time, wsky: u.sky, wday: u.day, wmap: u.map1 });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz; vM = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec2 vM; uniform sampler2D wv, wsh; uniform float wtime, wday; uniform vec3 wsky, wmap; float wRough; vec2 wSlope;
      vec2 turn(vec2 p){ return vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8); }`)
      .replace('#include <color_fragment>', sludge ? `#include <color_fragment>
      vec2 p = vM * wmap.z, q = turn(p); float t = wtime; float sd = texture2D(wsh, vM * wmap.xy).r * 3.0;
      vec4 a = texture2D(wv, p * 0.11 + vec2(t * 0.0045, t * 0.002)), b = texture2D(wv, q * 0.23 + vec2(-t * 0.004, t * 0.005)), c = texture2D(wv, p * 0.62 + vec2(t * 0.012, -t * 0.007));
      wSlope = (a.xy - 0.5) * 0.9 + (b.xy - 0.5) * 0.7 + (c.xy - 0.5) * 0.3; float h = a.z * 0.55 + b.z * 0.45;
      vec3 col = mix(vec3(0.012, 0.022, 0.006), vec3(0.052, 0.078, 0.016), smoothstep(0.25, 0.75, h)); col *= mix(0.45, 1.0, smoothstep(0.0, 0.5, sd));
      // scum: islands of it, thicker along the walls, with a lighter rim
      vec4 s1 = texture2D(wv, q * 0.075 + vec2(t * 0.0032, -t * 0.0012)); float sc = s1.z * 0.62 + c.z * 0.2 + b.z * 0.18 + 0.12 * (1.0 - smoothstep(0.0, 0.7, sd)), scum = smoothstep(0.585, 0.61, sc), rim = scum * (1.0 - smoothstep(0.61, 0.645, sc));
      float gr = texture2D(wv, q * 1.9 + s1.xy * 0.3).z, ve = texture2D(wv, p * 0.8).a; vec3 sk = mix(vec3(0.055, 0.062, 0.016), vec3(0.16, 0.155, 0.055), smoothstep(0.25, 0.8, c.z * 0.55 + gr * 0.45)) * (1.0 - 0.35 * ve) + vec3(0.10, 0.11, 0.04) * rim; col = mix(col, sk, scum * 0.85);
      // a film of oil on the open bits
      float oil = smoothstep(0.52, 0.6, a.z) * (1.0 - scum) * smoothstep(0.35, 0.5, b.z); vec3 bow = 0.5 + 0.5 * cos(6.2832 * (h * 3.0 + vec3(0.0, 0.33, 0.67))); col += bow * oil * 0.02;
      // bubbles that come up, stand for a moment and go
      vec2 bc = p * 1.7, bi = floor(bc), bf = fract(bc) - 0.5; float r1 = fract(sin(dot(bi, vec2(127.1, 311.7))) * 43758.5), r2 = fract(r1 * 57.3), r3 = fract(r1 * 131.7), life = fract(t * (0.10 + 0.12 * r2) + r3), br = 0.17 * smoothstep(0.0, 0.7, life) * (0.45 + r2 * 0.55) * step(r1, 0.16), bd = length(bf - (vec2(r2, r3) - 0.5) * 0.5), aa = fwidth(bd) + 0.004;
      float ring = (1.0 - smoothstep(br, br + aa, bd)) * smoothstep(br - 0.05 - aa, br - 0.02, bd) * step(life, 0.95); col = mix(col, vec3(0.19, 0.21, 0.08), ring * 0.8 * step(0.01, br)); col += vec3(0.25, 0.28, 0.14) * (1.0 - smoothstep(0.02, 0.02 + aa, length(bf - (vec2(r2, r3) - 0.5) * 0.5 - vec2(-0.35, -0.35) * br))) * step(0.03, br) * step(life, 0.95);
      wSlope *= mix(1.0, 0.45, scum); wRough = mix(0.24, 0.78, scum); diffuseColor.rgb = col;` : `#include <color_fragment>
      vec2 p = vM * wmap.z, q = turn(p); float t = wtime; float sd = texture2D(wsh, vM * wmap.xy).r * 3.0;
      vec4 a = texture2D(wv, p * 0.085 + vec2(t * 0.0085, t * 0.005)), b = texture2D(wv, q * 0.21 + vec2(-t * 0.013, t * 0.010)), c = texture2D(wv, p.yx * 0.55 + vec2(t * 0.024, -t * 0.019));
      wSlope = (a.xy - 0.5) * 1.0 + (b.xy - 0.5) * 0.95 + (c.xy - 0.5) * 0.7; float h = a.z * 0.5 + b.z * 0.3 + c.z * 0.2;
      // deep in the middle, clearer over the ledge along the quay
      float dp = smoothstep(0.05, 1.5, sd + (h - 0.5) * 0.5); vec3 col = mix(vec3(0.050, 0.205, 0.215), vec3(0.010, 0.070, 0.105), dp); col *= 0.78 + 0.5 * smoothstep(0.3, 0.72, h); col *= 1.0 + clamp(dot(wSlope, vec2(-0.75, -0.6)) * 1.5, -0.4, 0.6);   // each ripple has a bright side and a dark one
      // the net of light on the ledge, by day
      float net = texture2D(wv, p * 0.33 + (b.xy - 0.5) * 0.06 + vec2(t * 0.008, 0.0)).a * texture2D(wv, q * 0.29 - vec2(0.0, t * 0.010)).a; col += vec3(0.30, 0.50, 0.46) * smoothstep(0.03, 0.55, net) * (1.0 - dp) * wday * 0.55;
      // the sky in it: more towards the back, where you look along the surface
      vec3 v = normalize(cameraPosition - vW), n0 = normalize(vec3(-wSlope.x * 1.2, 1.0, -wSlope.y * 1.2)); float fr = pow(1.0 - max(0.0, dot(n0, v)), 2.6); vec3 sk = mix(wsky, vec3(dot(wsky, vec3(0.3, 0.55, 0.15))) * vec3(0.72, 0.95, 1.12), 0.65); col = mix(col, sk * (0.45 + 0.4 * smoothstep(0.45, 0.8, h)), clamp(0.03 + fr * 0.8, 0.0, 0.5));
      // foam where it laps against the stone: a thin line that breathes, and a bit of lace
      float lap = 0.07 + 0.05 * sin(t * 0.9 + a.z * 9.0) , fo = (1.0 - smoothstep(lap, lap + 0.05, sd)) * 0.75 + (1.0 - smoothstep(0.1, 0.42, sd)) * smoothstep(0.32, 0.5, c.a * 0.75 + b.a * 0.45); col *= mix(0.55, 1.0, smoothstep(0.0, 0.3, sd)); col = mix(col, vec3(0.62, 0.72, 0.72), clamp(fo, 0.0, 1.0) * 0.4);
      wRough = 0.13 + 0.45 * clamp(fo, 0.0, 1.0); diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = wRough;')
      .replace('#include <normal_fragment_maps>', `normal = normalize((viewMatrix * vec4(normalize(vec3(-wSlope.x * ${sludge ? '0.55' : '1.15'}, 1.0, -wSlope.y * ${sludge ? '0.55' : '1.15'})), 0.0)).xyz);`); };
  m.customProgramCacheKey = () => 'xgOpen' + !!sludge; return m;
}
