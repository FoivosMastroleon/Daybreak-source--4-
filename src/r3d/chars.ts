// @ts-nocheck
import { shared } from './shared';
// Stylized-realistic 3D characters (long faces, droopy lids, big noses), built procedurally.
// Rigged for animation: body > pelvis (legs: hip > knee > ankle) and spine (arms: shoulder > elbow > wrist, neck > head).
// Every 2D `Look` in the game maps onto these through lookToCast().
import * as THREE from 'three';
import { rimmed } from './daylight';
import { makeBeast, BEAST } from './beasts';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fuse } from './fuse';
import { mirrorMat, stickMat } from './glow';
import { hangCloak, mantle, emberArmor, rogueHood } from './cloak';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const _memo = new Map(); const memo = (k, f) => _memo.has(k) ? _memo.get(k) : (_memo.set(k, shared(f())), _memo.get(k));
function tex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
/** a plain weave that tiles: threads over and under. One size on every garment (uv1 is in metres: see weave()) */
const fabricNormal = tex(256, 256, (g, w, h) => {
  const N = 40, H = (x, y) => { const a = x / w * N, b = y / h * N, u = Math.abs(Math.sin(Math.PI * a)), v = Math.abs(Math.sin(Math.PI * b)), over = (Math.floor(a) + Math.floor(b)) & 1; return over ? u * (0.6 + 0.4 * v) : v * (0.6 + 0.4 * u); }, img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, dx = H((x + 1) % w, y) - H((x + w - 1) % w, y), dy = H(x, (y + 1) % h) - H(x, (y + h - 1) % h), l = Math.hypot(dx, dy, 1); img.data[i] = 128 - dx / l * 100; img.data[i + 1] = 128 + dy / l * 100; img.data[i + 2] = 128 + 127 / l; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
}, false); fabricNormal.repeat.set(7, 7); fabricNormal.channel = 1; fabricNormal.anisotropy = 8;
/** what lies on top of the skin colour (pores, freckles, a warm nose and cheeks): painted once, laid over every tone */
const _over = {}; const skinOver = freckles => _over[freckles] || (_over[freckles] = (() => {
  const c = document.createElement('canvas'), w = c.width = 512, h = c.height = 256, g = c.getContext('2d');
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '120,60,40' : '255,232,214'},${rnd() * 0.028})`; g.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); }
  if (freckles) for (let i = 0; i < 140; i++) { const x = w * 0.75 + (rnd() - 0.5) * w * 0.22, y = h * 0.45 + (rnd() - 0.5) * h * 0.25; g.fillStyle = `rgba(150,80,50,${0.1 + rnd() * 0.17})`; g.beginPath(); g.arc(x, y, 0.7 + rnd() * 0.9, 0, 7); g.fill(); }
  const glow = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(230,110,95,${a})`); q.addColorStop(0.5, `rgba(230,110,95,${a * 0.45})`); q.addColorStop(1, 'rgba(230,110,95,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); };
  glow(w * 0.75, h * 0.52, w * 0.12, 0.22); for (const q of [-1, 1]) glow(w * (0.75 + q * 0.085), h * 0.58, w * 0.06, 0.13); return c;
})());
const skinTex = (base, freckles) => memo('skin' + base + freckles, () => tex(512, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.drawImage(skinOver(!!freckles), 0, 0); }));
const tint = (c, k) => new THREE.Color(c).multiplyScalar(k);
/** skin: soft, never wet, and warm in the shade instead of grey */
const skinMat = (c, o = {}) => { const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: skinTex(c, !!o.freckles), roughness: 0.6, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ff9a84') }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float lit = dot(reflectedLight.directDiffuse, vec3(0.4)); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.13, 0.035, 0.015) * exp(-lit * 7.0); }'); }; m.userData = { skin: 1, base: '#' + new THREE.Color(c).getHexString(), skinShader: m.onBeforeCompile }; return m; };
const cloth = (c, o = {}) => fabric(new THREE.MeshPhysicalMaterial({ color: c, roughness: o.r ?? 0.9, sheen: 0.45, sheenRoughness: 0.75, sheenColor: tint(c, 1.35), normalMap: fabricNormal, normalScale: new THREE.Vector2(0.3, 0.3), map: o.map || null })), fabric = m => { m.userData.cloth = 1; return m; };
const plastic = (c, r = 0.45) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
/** hair: locks of fine strands running from the crown, soft light and dark, the same all the way round */
const hairTex = () => memo('hairStrands', () => tex(512, 128, (g, w, h) => {
  let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ring = (n) => { const a = Array.from({ length: n }, r); return u => { const x = u * n, i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return a[i % n] * (1 - k) + a[(i + 1) % n] * k; }; };
  const lock = ring(22), mid = ring(70), fine = ring(230), wav = ring(9), img = g.createImageData(w, h);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { const v = y / h, u = ((x / w + 0.006 * Math.sin(v * 6.28 + wav(x / w) * 6)) % 1 + 1) % 1, L = Math.min(1, 0.65 + 0.13 * lock(u) + 0.12 * mid(u) + 0.16 * fine(u)) * 255, i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = L; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
}));
const hairMatT = (c) => new THREE.MeshPhysicalMaterial({ color: c, map: hairTex(), bumpMap: hairTex(), bumpScale: 0.7, roughness: 0.58, sheen: 0.6, sheenRoughness: 0.4, sheenColor: tint(c, 1.5) });
const eyeTex = iris => memo('eye2' + iris, () => tex(256, 128, (g, w, h) => {
  g.fillStyle = '#efe7dc'; g.fillRect(0, 0, w, h);
  const cx = w * 0.75, cy = h * 0.5, r = w * 0.092;
  const gr = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r); gr.addColorStop(0, tint(iris, 1.5).getStyle()); gr.addColorStop(0.7, iris); gr.addColorStop(1, tint(iris, 0.45).getStyle());
  g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, r, r * 2, 0, 0, 7); g.fill();
  g.fillStyle = '#0c0a0c'; g.beginPath(); g.ellipse(cx, cy, r * 0.42, r * 0.84, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(20,15,20,0.8)'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, r, r * 2, 0, 0, 7); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(cx - r * 0.35, cy - r * 0.6, r * 0.22, r * 0.4, 0, 0, 7); g.fill();
}));

// ---------- named cast (the 2.5D look the player chose) ----------
export const CAST3D = {
  marmito: { skin: '#f0c3a0', freckles: true, hair: '#6a3a1a', hairStyle: 'short', iris: '#3d8a4a', lids: 0.46, brows: -0.12, jaw: 0.5, narrow: 0.42, brow: 0.05, chin: 0.06, nose: 1.0, ears: 1.05,
    top: { kind: 'hoodie', color: '#1e1e24', hood: '#1e1e24', hoodUp: true }, pants: '#16161b', shoe: '#e84a3a', sole: '#f4f4f4', mouth: 'pout' },
  petar: { skin: '#dfae8a', hair: '#2a1e16', hairStyle: 'short', iris: '#6a4a2a', lids: 0.5, brows: 0.05, jaw: 0.72, narrow: 0.5, brow: 0.04, chin: 0.1, nose: 1.25, ears: 1.2, goatee: true, mustache: true,
    top: { kind: 'hoodie', color: '#8f86b8', hood: '#8f86b8', hoodUp: true }, pants: '#3e3e48', shoe: '#2a2a30', sole: '#f4f4f4', mouth: 'smirk', height: 1.06, thin: 0.88 },
  gioni: { skin: '#e2b088', hair: null, hairStyle: 'bald', beard: '#2e2018', iris: '#3a2410', lids: 0.38, brows: -0.22, jaw: 0.42, narrow: 0.2, brow: 0.09, chin: 0.04, nose: 1.15, ears: 0.95,
    top: { kind: 'jacket', color: '#5a3420', inner: '#16161a', chain: true }, pants: '#1e1e22', shoe: '#14141a', sole: '#2a2a30', mouth: 'flat', bulk: 1.28 },
  cop: { skin: '#eac29a', hair: '#3a2a1a', hairStyle: 'short', iris: '#3a5a8a', lids: 0.36, brows: -0.05, jaw: 0.55, narrow: 0.35, brow: 0.06, chin: 0.08, nose: 1.1, ears: 1, mustache: true,
    cap: { color: '#1d2a5a', police: true }, police: true, tie: '#141a30', top: { kind: 'jacket', color: '#2a3f8a', inner: '#c8d4f0' }, pants: '#1d2a4a', shoe: '#141414', sole: '#222', mouth: 'flat' },
  agapoulas: { skin: '#e8bc94', hair: '#c8c8c8', hairStyle: 'side', iris: '#5a4a2a', lids: 0.4, brows: 0.12, jaw: 0.45, narrow: 0.25, brow: 0.05, chin: 0.05, nose: 1.45, ears: 1.25, mustache: true,
    top: { kind: 'tee', color: '#f2efe6' }, pants: '#4a4a52', shoe: '#5a3a24', sole: '#3a2418', mouth: 'smile', height: 0.94, bulk: 1.15 },
};

/** the skins you can buy: everything he has on */
const SKINS3D = {
  sk_beach: { top: { kind: 'tee', color: '#ffffff', pattern: 'tiedye' }, pants: '#e8c878', shoe: '#ff7a3a', sole: '#ffd8b0', cap: { color: '#e8d8a0', bucket: true }, glasses: '#1a1a22' },
  sk_jail: { top: { kind: 'zip', color: '#f07a1a', trim: '#d8640a', zip: '#8a3a00', back: ['PORT MERCY', 'COUNTY'], ink: '#2a1a10' }, pants: '#f07a1a', shoe: '#f4f4f4', sole: '#d8d8d8' },
  sk_chef: { top: { kind: 'tee', color: '#f6f4ee', trim: '#c8302a' }, apron: '#c8302a', pants: '#2a2a32', shoe: '#1a1a1e', sole: '#3a3a42', cap: { color: '#ffffff', beanie: true } },
  sk_captain: { top: { kind: 'jacket', color: '#1c2a52', inner: '#f4f4f0', chain: true }, pants: '#f0ece0', shoe: '#f4f4f4', sole: '#c8b890', cap: { color: '#f4f4f4', sailor: true } },
  sk_night: { top: { kind: 'zip', color: '#0e0f13', trim: '#3affd8', zip: '#3affd8', shine: 0.4 }, pants: '#0e0f13', stripes: true, legStripes: true, shoe: '#14161c', sole: '#3affd8', glow: true, hi: '#0e0f13' },
  sk_racer: { top: { kind: 'zip', style: 'biker', color: '#b81e22', trim: '#f4f4f4', zip: '#f4f4f4', shine: 0.5, back: ['REDLINE', '43'], ink: '#ffffff' }, pants: '#8a1418', shoe: '#1a1a1e', sole: '#b81e22', helmet: '#c8282a', gloves: '#1a1a1e' },
  sk_shadow: { top: { kind: 'hoodie', color: '#101014', hood: '#101014', hoodUp: true, sash: '#b81e22' }, pants: '#101014', shoe: '#101014', sole: '#1e1e24', mask: '#101014', belt: false },
  sk_white: { top: { kind: 'jacket', color: '#f4f2ec', inner: '#1a1a1e', hanky: '#e8c060', chain: true }, tie: '#e8c060', pants: '#f4f2ec', shoe: '#f8f8f4', sole: '#c8b890' },
  sk_space: { top: { kind: 'zip', style: 'puffer', color: '#eef0f4', trim: '#f07a1a', zip: '#f07a1a', shine: 0.35, back: ['MOON', 'CREW'], ink: '#2a4a9a' }, pants: '#e4e8ee', shoe: '#cfd4dc', sole: '#8a94a4', boots: 'work', helmet: '#f4f6fa', backpack: true, gloves: '#cfd4dc' },
  sk_gold: { top: { kind: 'jacket', color: '#d8a62a', inner: '#1a1408', chain: true, hanky: '#ffffff', shine: 0.7 }, pants: '#c8961e', shoe: '#f2c94c', sole: '#8a6414', watch: true },
  sk_ember: { top: { kind: 'tee', color: '#1f1b1c', trim: '#2c2422', under: '#1b1819', hoodUp: true, rogue: true }, pants: '#1d1a1b', shoe: '#1c1a1b', sole: '#121011', gloves: '#1a1716', ember: true, cloak: true },
  sk_mirror: { top: { kind: 'jacket', color: '#c8ccd8', inner: '#17121f', mirror: true, hanky: '#ff5ad0' }, pants: '#c8ccd8', mirror: true, shoe: '#e8ecf6', sole: '#ff5ad0', glow: true },
  sk_king: { top: { kind: 'jacket', color: '#a81a28', inner: '#f4ecd8', long: true, sash: '#e8c060', chain: true }, pants: '#5a1420', shoe: '#e8c060', sole: '#8a6414', crown: true },
};
// ---------- 2D Look -> 3D cast ----------
function hstr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
/** the people you can be in a co-op campaign: the same clothes on somebody else (0 = Mars) */
export const FACES = [{},
  { skin: '#8a5636', freckles: false, hair: '#14100e', hairStyle: 'buzz', iris: '#3a2410', lids: 0.42, brows: -0.02, jaw: 0.72, narrow: 0.3, brow: 0.07, nose: 1.15, beard: '#14100e', bulk: 1.22, height: 1.04, mouth: 'flat' },
  { skin: '#e9b892', freckles: false, hair: '#c8882e', hairStyle: 'long', iris: '#3a6ab0', female: true, bulk: 0.92, jaw: 0.36, lids: 0.38, brows: 0.04, nose: 0.9, ears: 0.9, height: 0.97, mouth: 'smirk' },
  { skin: '#d8a27a', freckles: false, hair: '#2a1e16', hairStyle: 'side', iris: '#5a3a1e', mustache: true, goatee: true, thin: 0.88, height: 1.07, jaw: 0.6, nose: 1.35, brows: 0.08, mouth: 'smirk' },
  { skin: '#6e4228', freckles: false, hair: '#1a1210', hairStyle: 'curly', iris: '#2e1a0e', female: true, bulk: 0.96, jaw: 0.4, lids: 0.36, brows: 0, nose: 1, height: 0.96, mouth: 'smile' },
  { skin: '#f3cdb0', freckles: true, hair: '#b8431e', hairStyle: 'curly', iris: '#4a8a5a', bulk: 1.45, belly: true, jaw: 0.8, narrow: 0.1, brows: 0.1, nose: 1.05, beard: '#b8431e', mouth: 'smile' }];
const NAMED = { player: 'marmito', petar: 'petar', gioni: 'gioni', cop: 'cop', kiosk: 'agapoulas' };
/** pants and shorts. c = colour, k = [thigh, knee, ankle] how wide, cut = shorts: how far down the thigh, hem = colour of the edge, the rest is what's on them */
const LEGS = {
  jeans: { c: '#46648f', k: [1.1, 1.2, 1.32], hem: '#a9bfdc', turn: true, seam: '#d09a4a' }, ripped: { c: '#2b2d35', k: [1, 0.98, 0.94], hem: '#4a4d58', rips: true, seam: '#4a4d58' },
  cargos: { c: '#76754a', k: [1.1, 1.16, 1.14], hem: '#5c5b38', pockets: true }, joggers: { c: '#3b3f49', k: [1.1, 1.12, 0.96], hem: '#23262d', cuff: true, stripe: '#f2f2f2' },
  plaids: { c: '#b8382e', k: [1.06, 1.08, 1.06], hem: '#8a241c', print: 'plaid' }, chaps: { c: '#1d1b20', k: [1.03, 1, 1], hem: '#2c2a30', shine: 0.34, pads: true },
  hoops: { c: '#d8542a', k: [1.2, 1.46], cut: 0.385, hem: '#f6f2ea', stripe: '#f6f2ea', band: true, sock: true }, cutoffs: { c: '#6d92bf', k: [1.08, 1.22], cut: 0.27, hem: '#d6e4f4', fray: true, seam: '#d09a4a' },
  boardies: { c: '#1f97a6', k: [1.12, 1.32], cut: 0.35, hem: '#146a76', print: 'flowers' }, utility: { c: '#b39c6c', k: [1.12, 1.3], cut: 0.36, hem: '#8f7a50', pockets: true, sock: true } };
const legTex = k => memo('legs' + k, () => { const t = tex(256, 256, (g, w, h) => {
  if (k === 'plaid') { g.fillStyle = '#b8382e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (const [o, b, c] of [[4, 24, 'rgba(28,46,84,0.5)'], [44, 6, 'rgba(250,212,80,0.75)'], [54, 3, 'rgba(255,255,255,0.6)']]) { g.fillStyle = c; g.fillRect(i * 64 + o, 0, b, h); g.fillRect(0, i * 64 + o, w, b); } return; }
  g.fillStyle = '#1f97a6'; g.fillRect(0, 0, w, h); let n = 5; const R = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 15; i++) { const x = (i % 4) * 64 + 18 + R() * 26 + (i >> 2 & 1) * 30, y = (i >> 2) * 64 + 18 + R() * 26, q = 13 + R() * 9, a0 = R() * 6; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.fillStyle = '#0f6470'; for (const a of [a0 + 0.6, a0 + 3.4]) { g.beginPath(); g.ellipse(x + dx + Math.cos(a) * q * 1.3, y + dy + Math.sin(a) * q * 1.3, q * 0.85, q * 0.32, a, 0, 7); g.fill(); } g.fillStyle = ['#ff7a5a', '#fff2e0', '#ffc83a'][i % 3]; for (let p = 0; p < 5; p++) { const a = a0 + p * 1.2566; g.beginPath(); g.ellipse(x + dx + Math.cos(a) * q * 0.55, y + dy + Math.sin(a) * q * 0.55, q * 0.55, q * 0.38, a, 0, 7); g.fill(); } g.fillStyle = '#d8342a'; g.beginPath(); g.arc(x + dx, y + dy, q * 0.2, 0, 7); g.fill(); } }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; });
export function lookToCast(look, key = '') {
  if (look.cast) {
    if (look.face && !FACES[look.face]) look = { ...look, face: 0 };
    // Marmito dressed in whatever he has on
    const L = { ...CAST3D[look.cast], ...(FACES[look.face || 0] || {}), top: { ...CAST3D[look.cast].top } };
    switch (look.outfit) {
      case 'tracksuit': L.top = { kind: 'zip', color: '#2446b0', trim: '#f4f4f4', zip: '#f4f4f4' }; L.pants = '#2446b0'; L.stripes = L.legStripes = true; break;
      case 'leather': L.top = { kind: 'zip', style: 'biker', color: '#1b1a1f', trim: '#26252b', zip: '#c8ccd4', shine: 0.42 }; L.pants = '#22242c'; break;
      case 'puffer': L.top = { kind: 'zip', style: 'puffer', color: '#e8622a', trim: '#2a2a32', zip: '#2a2a32', shine: 0.5 }; break;
      case 'bomber': L.top = { kind: 'zip', color: '#1f4f40', trim: '#e0a030', zip: '#e8c060', shine: 0.45, back: ['PORT', 'MERCY'], ink: '#f2c84a' }; break;
      case 'varsity': L.top = { kind: 'zip', color: '#7a1a2a', sleeve: '#efe6d2', trim: '#efe6d2', zip: '#efe6d2', letter: 'P', ink: '#efe6d2', back: ['HOME', 'RUN'] }; break;
      case 'jersey': L.top = { kind: 'tee', color: '#f4f2ea', trim: '#1a5a3a', front: ['POSSUMS'], back: ['43'], ink: '#1a5a3a', pins: true }; break;
      case 'hivis': L.vest = true; break;
      case 'raincoat': L.top = { kind: 'hoodie', color: '#f2b81a', hood: '#f2b81a', hoodUp: true, shine: 0.3, long: true }; break;
      case 'suit': L.top = { kind: 'jacket', color: '#262a34', inner: '#f6f4ee', hanky: '#c8323a' }; L.tie = '#a8222e'; L.pants = '#262a34'; L.shoe = '#17151a'; L.sole = '#2a2a30'; break;
      case 'robe': L.top = { kind: 'jacket', color: '#8fb0c8', inner: '#f3eee2', long: true, sash: '#6a8aa4' }; L.pants = '#c9d8e4'; L.pj = true; break;
      case 'mail': L.top = { kind: 'tee', color: '#aab2be', trim: '#6a4a2a', mail: true, long: true, under: '#4a3524' }; L.pants = '#3a2c22'; L.strap = true; break;
      case 'apronArmor': L.top = { kind: 'tee', color: '#2c2c34' }; L.apron = '#e9e2d0'; break;
      case 'tiedye': L.top = { kind: 'hoodie', color: '#ffffff', hood: '#ffffff', hoodUp: true, pattern: 'tiedye' }; break;
      case 'crewhood': L.top = { kind: 'hoodie', color: '#8a1a1a', hood: '#8a1a1a', hoodUp: true, back: ['REDLINE', 'CREW'], front: ['RL'], ink: '#f4e9d0' }; break;
      case 'cghood': L.top = { kind: 'hoodie', color: '#5a1a2a', hood: '#5a1a2a', hoodUp: true, back: ['CG43', 'BIG HOUSE'], front: ['43'], ink: '#f2c230' }; break;
    }
    const SK = SKINS3D[look.skinId]; if (look.outfit === 'kevlar') { L.top = { kind: 'zip', style: 'puffer', color: '#23262c', trim: '#15171b', zip: '#5a5e66', back: ['NOT A', 'COP'], ink: '#e8e8e8' }; }
    if (look.outfit === 'velvet') { L.top = { kind: 'zip', color: '#6a2a8a', trim: '#e8c060', zip: '#e8c060', shine: 0.5 }; L.pants = '#6a2a8a'; L.stripes = L.legStripes = true; }
    if (LEGS[look.legs]) { L.legs = LEGS[look.legs]; L.pants = L.legs.c; L.pj = L.legStripes = false; }   // his own choice of trousers beats the ones that came with the outfit
    if (look.gshoes === 'sneakers') { L.shoe = '#f4f4f4'; L.sole = '#ffffff'; L.hi = '#d8262e'; }
    if (look.gshoes === 'boots') { L.shoe = '#a8682e'; L.sole = '#2a1a10'; L.boots = 'work'; }
    if (look.gshoes === 'cowboy') { L.shoe = '#7a3a1c'; L.sole = '#2a1610'; L.boots = 'cowboy'; }
    if (look.gshoes === 'volts') { L.shoe = '#c6ff2e'; L.sole = '#3affd8'; L.glow = true; L.hi = '#1a1c22'; }
    if (look.gshoes === 'slippers') { L.shoe = '#ff9ec4'; L.sole = '#f4d0de'; L.bunny = true; }
    if (look.gshoes === 'steel') { L.shoe = '#4a4e56'; L.sole = '#1a1a1e'; L.boots = 'work'; }
    if (look.gshoes === 'moons') { L.shoe = '#d8dee8'; L.sole = '#7ad8ff'; L.glow = true; L.hi = '#8a94a4'; }
    if (look.gshoes === 'waders') L.waders = '#5a6a3a';
    const bare = () => { L.top = { ...L.top, hoodUp: false }; };
    for (const a of [look.acc, look.headwear, look.back, look.eyes, look.fitem]) {   // the accessory, the hat, the back, the glasses, the face
    if (a === 'helmet') { L.helmet = '#c8282a'; bare(); }   // only the head: whatever he wears stays on, the hood goes down
    if (a === 'cap43') { L.cap = { color: '#1a5a3a', back: true }; bare(); }
    if (a === 'bucket') { L.cap = { color: '#c9b88e', bucket: true }; bare(); }
    if (a === 'crown') { L.crown = true; bare(); }
    if (a === 'phones') { L.phones = true; bare(); }
    if (a === 'backpack') L.backpack = true;
    if (a === 'bandana') L.bandana = '#c4222c';
    if (a === 'watch') L.watch = true;
    if (a === 'duckchain') { L.duck = true; L.top = { ...L.top, chain: true }; }
    if (a === 'gloves') L.gloves = '#2a1c16';
    if (a === 'belt') L.belt = true; if (a === 'glowsticks') L.sticks = true;
    if (a === 'frankshades') L.glasses = '#ff5aa8';
    if (a === 'sailorhat') { L.cap = { color: '#f4f4f4', sailor: true }; L.top = { ...L.top, hoodUp: false }; }
    if (a === 'dolphin') L.gadget = true;
    if (a === 'pharaoh') L.cartouche = true;
    if (a === 'balaclava') L.mask = '#141418';
    if (a === 'gasmask') L.gasmask = true;
    if (a === 'nightvis') L.glasses = '#3aff7a'; if (a === 'signet') L.gloves = '#2a1c16'; if (a === 'wallet') L.belt = true;
    if (a === 'rave') L.glasses = '#20c0ff'; if (a === 'aviators') L.glasses = '#d0a040'; if (a === 'surgical') L.bandana = '#9cc8e4';
    if (a === 'goldchain' || a === 'pharaoh') L.top.chain = true;
    }
    // a skin goes over all of it; the glasses and what covers the face stay on
    if (SK) { const keep = { glasses: L.glasses, mask: L.mask, gasmask: L.gasmask, bandana: L.bandana }; Object.assign(L, { legs: null, vest: false, apron: null, tie: null, stripes: false, legStripes: false, pj: false, waders: null, strap: false, boots: null, bunny: false, hi: null, glow: false, helmet: null, cap: null, crown: false, backpack: false, belt: false, ember: false, mirror: false, watch: false, gloves: null, duck: false, gadget: false, cartouche: false }, JSON.parse(JSON.stringify(SK))); for (const k in keep) if (keep[k]) L[k] = keep[k]; }
    if (look.cloak === 'nightcloak') L.cloak = true; if (L.cloak) L.backpack = false;   // both don't fit on one back
    return L;
  }
  for (const k in NAMED) if (LOOKREF[k] === look) return CAST3D[NAMED[k]];
  if (look.beast) return { beast: look.beast, ...BEAST[look.beast] };
  if (look.kind === 'dog') return { dog: true, fur: look.hair, fur2: look.shirt, coat: look.jacket, chi: !!look.chi };
  const r = hstr(key + look.skin + look.shirt + look.hair + look.style);
  let lk = ''; for (const k in LOOKREF) if (LOOKREF[k] === look) { lk = k; break; }
  const kid = lk.startsWith('kid'), female = !!look.female || ['grandma', 'party', 'gymgirl', 'nurse', 'katina', 'zoe', 'eleni', 'amara', 'woman', 'mom', 'petarMom', 'cashier', 'yiayia', 'kid2'].includes(lk);
  const span = (a, b) => a + r() * (b - a);
  // shared crowd looks get their own colours per person (seeded by id), so two passers-by never match
  const vr = hstr('v' + key), pick = (a) => a[Math.floor(vr() * a.length)];
  const mode = VARY[lk];
  let shirt = look.shirt, jacket = look.jacket, hood = look.hood, pants = look.pants, hair = look.hair, skin = look.skin, shoes = look.shoes;
  if (mode && key) {
    if (mode !== 'uniform') {
      const P = mode === 'dark' ? DARKS : BRIGHTS;
      shirt = pick(mode === 'dark' ? [...DARKS, '#e8e8e8', '#8a1a1a'] : [...BRIGHTS, '#f2f2ee', '#2a2a2e']);
      if (jacket) jacket = pick(mode === 'dark' ? DARKS : JACKETS);
      if (hood) hood = vr() < 0.5 ? shirt : pick(P);
      pants = pick(mode === 'dark' ? ['#141418', '#1e1e24', '#2a2a30', '#23283a'] : PANTS);
      shoes = pick(SHOES);
    }
    if (look.hair !== '#e8e8e8' && look.hair !== '#d8d8d8' && look.hair !== '#c8c8c8' && !lk.startsWith('old')) hair = pick(HAIRS);
    skin = pick(SKINS);
  }
  const top = jacket ? { kind: 'jacket', color: jacket, inner: shirt } : hood ? { kind: 'hoodie', color: shirt, hood } : { kind: 'tee', color: shirt };
  if (look.chain) top.chain = true;
  const L = {
    skin, hair, hairStyle: mode && key && vr() < 0.3 && !kid ? pick(['short', 'curly', 'buzz', 'long', 'side']) : look.style, iris: ['#5a3a22', '#3a5a8a', '#3d8a4a', '#2a1a10'][Math.floor(r() * 4)],
    lids: span(0.28, 0.4), brows: span(-0.2, 0.12), jaw: span(0.38, 0.75), narrow: span(0.2, 0.5), brow: span(0.03, 0.09), chin: span(0.03, 0.1),
    nose: span(0.9, 1.4), ears: span(0.9, 1.2), mouth: ['flat', 'smile', 'smirk', 'pout'][Math.floor(r() * 4)],
    beard: look.beard ? look.hair : null, mustache: !!look.mustache && !look.beard, goatee: false,
    top, pants, shoe: shoes, sole: '#f0f0f0', apron: look.apron, glasses: look.glasses ? (look.shades || 'clear') : (look.shades ? look.shades : null),
    height: span(0.94, 1.06), bulk: span(0.95, 1.18), freckles: r() < 0.15,
  };
  if (female) { L.female = true; L.bulk = Math.min(L.bulk, 0.95); L.jaw = Math.min(L.jaw, 0.42); L.narrow = Math.max(L.narrow, 0.42); L.beard = null; L.mustache = false; L.brow = 0.03; L.chin = 0.04; L.lids = Math.min(L.lids, 0.34); }
  L.tie = { suit: '#8a2a2a', nezoski: '#5a1a6a', curator: '#7a3a2a' }[lk] || null;
  if (look.female) L.female = true;
  if (look.fat) { L.bulk = 1.72; L.belly = true; L.jaw = 0.85; L.height = Math.max(L.height, 1.0); }
  if (kid) { L.height = 0.68; L.bulk = 0.86; L.beard = null; L.mustache = false; L.jaw = 0.3; L.nose = 0.85; }
  if (look.dwarf) { L.height = 0.62; L.bulk = 1.42; L.nose = 1.7; L.jaw = 0.8; L.longBeard = true; L.gnome = look.gnome || '#c8302a'; if (look.female) { L.beard = null; L.bulk = 1.25; } }
  if (look.troll) { L.scale = 1.5; L.bulk = 1.6; L.belly = true; L.nose = 2.1; L.jaw = 0.95; L.ears = 1.7; L.brow = 0.12; L.tusks = true; L.lids = 0.42; }
  if (look.scale) L.scale = look.scale;
  if (look.style === 'cap') L.cap = { color: look.cap || '#2a2a2a', back: r() < 0.35, beanie: !!look.beanie, top: !!look.tophat };
  if (look.beanie && look.style !== 'cap') L.cap = { color: look.cap || '#2a2a2a', beanie: true };
  if (look.x3) Object.assign(L, look.x3);
  return L;
}
const BRIGHTS = ['#3a7ad8', '#d8483a', '#40a060', '#e8a030', '#8a4ac8', '#2aa8b0', '#e070a0', '#c8c040', '#5a6a8a', '#a0603a', '#6aa8e0', '#b03a5a'];
const JACKETS = ['#3a4a6a', '#5a3a2a', '#2a5a4a', '#6a6a72', '#7a2a2a', '#3a3a42', '#8a6a3a', '#2a3a5a'];
const DARKS = ['#141418', '#24242a', '#2a2e3a', '#3a2a24', '#2a3a2e', '#33303a'];
const PANTS = ['#2c3d73', '#3a3a42', '#1e1e24', '#5a5040', '#4a5a7a', '#6a6a60', '#2a4a3a', '#7a6a50'];
const SHOES = ['#f4f4f4', '#1a1a1a', '#e84a3a', '#3a7ad8', '#8a6a4a', '#f2c230', '#5a5a5a'];
const HAIRS = ['#1a1410', '#2e2018', '#4a3020', '#6a4a2a', '#8a6a3a', '#c8a050', '#7a2a1a', '#3a2a1a', '#a8a8a8'];
const SKINS = ['#f2c49a', '#e8bc94', '#e0b088', '#d09a70', '#c08060', '#f4d0b0', '#a87050', '#eac29a'];
/** crowd looks: 'bright' = any casual colours, 'dark' = gang/heavy colours, 'uniform' = only face and hair change */
const VARY = { tourist: 'bright', suit: 'dark', student: 'bright', hooligan: 'bright', oldman: 'bright', woman: 'bright', guy: 'bright', mom: 'bright', kid1: 'bright', kid2: 'bright',
  junkie: 'bright', drunk: 'bright', pickpocket: 'bright', graffiti: 'bright', nerd: 'bright', shopowner: 'bright', stoner: 'bright', gambler: 'bright',
  goon: 'dark', biker: 'dark', biker2: 'dark', dealer: 'dark', bodyguard: 'dark', prospect: 'dark', waiter: 'uniform', cook: 'uniform', barista: 'uniform', cashier: 'uniform', courier: 'uniform' };
let LOOKREF = {};
/** swirly rainbow tie-dye */
const tieDyeTex = () => memo('tiedye', () => tex(256, 256, (g, w, h) => {
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - w * 0.5, dy = y - h * 0.45, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const t = r * 0.045 + Math.sin(a * 3 + r * 0.05) * 0.9, c = new THREE.Color().setHSL(((t / 6) % 1 + 1) % 1, 0.85, 0.58 + 0.08 * Math.sin(t * 3));
    const i = (y * w + x) * 4; img.data[i] = c.r * 255; img.data[i + 1] = c.g * 255; img.data[i + 2] = c.b * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}));
/** a crew name sprayed across the back */
const printTex = (txt, col) => memo('print' + txt + col, () => { const t = tex(512, 256, (g, w, h) => {
  g.fillStyle = col; g.fillRect(0, 0, w, h);
  // the lathe's seam (u = 0 / 1) is at the back, so draw it across both edges
  for (const cx of [0, w]) { g.save(); g.translate(cx, h * 0.42); g.rotate(-0.06); g.font = '900 50px Impact, Arial Black, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 8; g.strokeStyle = '#1a1a1a'; g.strokeText(txt, 0, 0); g.fillStyle = '#f2c230'; g.fillText(txt, 0, 0); g.restore(); }
}); t.repeat.set(-1, 1); t.offset.set(1, 0); return t; });
/** lettering for clothes: see-through, so the cloth stays the cloth */
const inkTex = (lines, col) => memo('ink' + lines.join('|') + col, () => { const t = tex(512, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; const big = lines.length === 1;
  lines.forEach((s, i) => { let px = big ? (s.length < 4 ? 210 : 118) : i === 0 ? 122 : 72; const y = big ? h * 0.52 : i === 0 ? h * 0.34 : h * 0.76; g.font = `900 ${px}px Impact, "Arial Black", sans-serif`; const wd = g.measureText(s).width; if (wd > w * 0.9) { px *= w * 0.9 / wd; g.font = `900 ${px}px Impact, "Arial Black", sans-serif`; } g.lineWidth = px * 0.09; g.lineJoin = 'round'; g.strokeStyle = 'rgba(12,10,14,0.85)'; g.strokeText(s, w / 2, y); g.fillStyle = col; g.fillText(s, w / 2, y); });
}); t.wrapS = THREE.RepeatWrapping; t.repeat.set(-1, 1); t.offset.set(1, 0); return t; });
const mailTex = () => memo('mailTex', () => { const t = tex(256, 256, (g, w, h) => { g.fillStyle = '#5a6068'; g.fillRect(0, 0, w, h); for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) { const X = (x + (y % 2) * 0.5) * 16, Y = y * 16; g.strokeStyle = '#2c3036'; g.lineWidth = 5; g.beginPath(); g.arc(X, Y, 8, 0, 7); g.stroke(); g.strokeStyle = '#e2e8f0'; g.lineWidth = 2.6; g.beginPath(); g.arc(X - 0.6, Y - 0.8, 8, 0, 7); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 3); return t; });
export function setLookRefs(LOOKS) { LOOKREF = LOOKS; }

// ---------- shape helpers ----------
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** a smooth line through [x, y] pairs: no steps where they meet, never past them */
const curve = (p, x) => { const n = p.length - 1; if (x <= p[0][0]) return p[0][1]; if (x >= p[n][0]) return p[n][1]; let i = 0; while (x > p[i + 1][0]) i++; const S = j => (p[j + 1][1] - p[j][1]) / (p[j + 1][0] - p[j][0]), T = j => j === 0 ? S(0) : j === n ? S(n - 1) : S(j - 1) * S(j) <= 0 ? 0 : 2 * S(j - 1) * S(j) / (S(j - 1) + S(j)), h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * T(i) + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * T(i + 1); };
/** the same curve, worked out once */
const table = p => { const a = p[0][0], b = p[p.length - 1][0], N = 512, T = new Float32Array(N + 2); for (let i = 0; i <= N; i++) T[i] = curve(p, a + (b - a) * i / N); T[N + 1] = T[N]; return x => { const f = Math.max(0, Math.min(1, (x - a) / (b - a))) * N, i = f | 0; return T[i] + (T[i + 1] - T[i]) * (f - i); }; };
/** a skin over a grid of points: fn(u, v) for u, v in 0..1 (or your own v stops); `loop` closes it round u without a seam */
function grid(nu, vs, fn, loop = false, flip = false) {
  const V = Array.isArray(vs) ? vs : Array.from({ length: vs + 1 }, (_, i) => i / vs), P = [], U = [], I = [], w = nu + 1;
  for (const v of V) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, v); P.push(p.x, p.y, p.z); U.push(i / nu, v); }
  for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; if (flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return loop ? weld(g) : g;
}
/** points that lie on top of each other share one normal: no seam down the side of a head, no star at the top of it */
function weld(g) {
  const p = g.attributes.position, n = g.attributes.normal, M = new Map(), K = [];
  for (let i = 0; i < p.count; i++) { const k = ((Math.round(p.getX(i) * 5e3) + 16384) * 32768 + Math.round(p.getY(i) * 5e3) + 16384) * 32768 + Math.round(p.getZ(i) * 5e3) + 16384; K.push(k); const q = M.get(k); if (q) { q.x += n.getX(i); q.y += n.getY(i); q.z += n.getZ(i); } else M.set(k, V3(n.getX(i), n.getY(i), n.getZ(i))); }
  for (const q of M.values()) q.normalize(); for (let i = 0; i < p.count; i++) { const q = M.get(K[i]); n.setXYZ(i, q.x, q.y, q.z); } return g;
}
/** a second set of texture coordinates, in metres, so that the weave has one size on a sleeve, a hat and a pocket */
function weave(g, k = 1) {
  if (g.attributes.uv1 || !g.attributes.uv) return; const p = g.attributes.position, t = g.attributes.uv, I = g.index, n = I ? I.count : p.count, a = V3(), b = V3(), c = V3(), T = V3(); let su = 0, sv = 0, A = 0;
  for (let i = 0; i < n; i += 3) { const [x, y, z] = I ? [I.getX(i), I.getX(i + 1), I.getX(i + 2)] : [i, i + 1, i + 2]; a.fromBufferAttribute(p, x); b.fromBufferAttribute(p, y).sub(a); c.fromBufferAttribute(p, z).sub(a); const u1 = t.getX(y) - t.getX(x), v1 = t.getY(y) - t.getY(x), u2 = t.getX(z) - t.getX(x), v2 = t.getY(z) - t.getY(x), d = u1 * v2 - u2 * v1; if (Math.abs(d) < 1e-9) continue; const ar = T.crossVectors(b, c).length(); su += T.copy(b).multiplyScalar(v2).addScaledVector(c, -v1).length() / Math.abs(d) * ar; sv += T.copy(c).multiplyScalar(u1).addScaledVector(b, -u2).length() / Math.abs(d) * ar; A += ar; }
  const q = new Float32Array(p.count * 2); if (A > 0) for (let i = 0; i < p.count; i++) { q[i * 2] = t.getX(i) * su / A * k; q[i * 2 + 1] = t.getY(i) * sv / A * k; } g.setAttribute('uv1', new THREE.BufferAttribute(q, 2));
}
/** a limb: a rounded tube hanging from its joint (y = 0) to the next one (y = -len); round ends sit exactly on the joints, so bending never opens a gap */
const limb = (r0, r1, len, seg = 18, mid = 0) => memo(['limb', r0, r1, len, seg, mid].map(v => +(+v).toFixed(4)).join(), () => { const p = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(0, Math.cos(a)) * r1, -len + Math.sin(a) * r1)); } for (let i = 1; i < 6; i++) { const k = i / 6; p.push(new THREE.Vector2(lerp(r1, r0, k) + mid * Math.sin(Math.PI * k), -len + len * k)); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(0, Math.cos(a)) * r0, Math.sin(a) * r0)); } return new THREE.LatheGeometry(p, seg); });
/** a whole arm or leg in one piece: joint at 0, elbow or knee at -l0, end at -l0 - l1. It bends over three bones (upper, halfway, lower; numbers from b0), so a bent elbow is a bent sleeve and not two sausages */
const tube = (r0, rm, r1, l0, l1, b0, o = {}) => memo(['tube', r0, rm, r1, l0, l1, b0, o.k || 0].map(v => +(+v).toFixed(4)).join(), () => {
  const p = [], L = l0 + l1, w = rm * 1.5, Y = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a)) * r1, -L + Math.sin(a) * r1)); }
  for (const k of [0.25, 0.5, 0.75]) Y.push(-L + (l1 - w) * k); for (let i = 0; i <= 8; i++) Y.push(-l0 - w + 2 * w * i / 8); for (const k of [0.3, 0.6, 0.85]) Y.push(-l0 + w + (l0 - w) * k);
  for (const y of Y) { const low = y < -l0, k = low ? (-l0 - y) / l1 : -y / l0; p.push(new THREE.Vector2(low ? lerp(rm, r1, o.k === 1 ? k * k : k) : lerp(r0, rm, k) * (o.k === 2 ? lerp(0.84, 1, sm(0, 0.34, k)) : 1), y)); }
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a)) * r0 * (o.k === 2 ? 0.84 : 1), Math.sin(a) * r0 * (o.k === 2 ? 0.84 : 1))); }
  const g = new THREE.LatheGeometry(p, 20), q = g.attributes.position, SI = new Uint16Array(q.count * 4), SW = new Float32Array(q.count * 4);
  for (let i = 0; i < q.count; i++) { const d = (-l0 - q.getY(i)) / w, m = Math.max(0, 1 - Math.abs(d)), k = m * m * (3 - 2 * m); SI[i * 4] = b0 + (d > 0 ? 2 : 0); SI[i * 4 + 1] = b0 + 1; SW[i * 4] = 1 - k; SW[i * 4 + 1] = k; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); return g;
});
/** the leg of a pair of shorts: the upper part of `tube`, wider, with a hem you can look into. It goes with the thigh only, so the hem and the pockets stay on it when the knee bends */
const shortLeg = (r0, r1, cut, b0) => memo(['short', r0, r1, cut, b0].map(v => +(+v).toFixed(4)).join(), () => {
  const p = [[r1 * 0.8, -cut + 0.07], [r1 * 0.93, -cut + 0.012], [r1 * 0.965, -cut], [r1, -cut + 0.004], [r1 * 1.0, -cut + 0.02]].map(q => new THREE.Vector2(...q)); for (let i = 1; i <= 9; i++) { const k = i / 9, y = lerp(-cut + 0.02, 0, k); p.push(new THREE.Vector2(lerp(r1, r0, Math.pow(k, 0.8)) * lerp(1, 0.76, sm(0.6, 1, k)), y)); }
  for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a)) * r0 * 0.76, Math.sin(a) * r0 * 0.7)); }
  const g = new THREE.LatheGeometry(p, 24), q = g.attributes.position, SI = new Uint16Array(q.count * 4), SW = new Float32Array(q.count * 4);
  for (let i = 0; i < q.count; i++) { SI[i * 4] = b0; SW[i * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); return g;
});
/** clothes over the hips go with the legs: the front lifts when a leg comes forward, the back when it goes back, an apron lies on the lap */
function drape(g, D) {
  if (g.attributes.skinIndex) return; const p = g.attributes.position, n = p.count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const y = p.getY(i) / D.H, w = 0.95 * sm(0.15, -0.045, y), r = sm(-0.075, 0.075, p.getX(i) / D.B), f = sm(0.1, -0.02, p.getZ(i)), deep = f * sm(-0.1, -0.22, y), W = [[12, 1 - w], [13, w * (1 - r) * f * (1 - deep)], [14, w * r * f * (1 - deep)], [15, w * (1 - r) * (1 - f)], [16, w * r * (1 - f)], [17, w * (1 - r) * f * deep], [18, w * r * f * deep]].sort((a, b) => b[1] - a[1]).slice(0, 4), t = W.reduce((a, q) => a + q[1], 0); W.forEach((q, k) => { SI[i * 4 + k] = q[0]; SW[i * 4 + k] = q[1] / t; }); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
}
/** a tapered stroke through points: brows, mustaches, mouths, strings. rad(t) = thickness, flat squashes it against the face (z) */
function stroke(pts, rad, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V3(...p)), !!o.closed), n = o.n || 18, m = o.m || 10, P = [], I = [], U = [], up = V3(0, 0, 1), q = V3(), t = V3(), a = V3(), b = V3();
  for (let i = 0; i <= n; i++) { const u = i / n; c.getPoint(u, q); c.getTangent(u, t); a.crossVectors(up, t); if (a.lengthSq() < 1e-6) a.set(1, 0, 0); a.normalize(); b.crossVectors(t, a).normalize(); const r = o.closed ? rad(u) : rad(u) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), o.cap || 7))); for (let j = 0; j <= m; j++) { const h = j / m * Math.PI * 2, x = Math.cos(h) * r, y = Math.sin(h) * r * (o.flat || 1); U.push(j / m * 0.5, u); P.push(q.x + a.x * x + b.x * y, q.y + a.y * x + b.y * y, q.z + a.z * x + b.z * y); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = i * (m + 1) + j, B = A + 1, C = A + m + 1, D = C + 1; I.push(A, B, C, B, D, C); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return weld(g);
}

// ---------- the head: a big soft egg ----------
function sculpt(x, y, z, P) {
  if (y >= 0) return V3(x * 0.99, y * 0.97, z * 0.95);
  const t = -y, w = 1 + P.jaw * 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.05)) - P.narrow * 0.3 * t * t, d = 1 + 0.06 * Math.sin(Math.PI * t);
  return V3(x * 0.99 * w, y * (0.93 + P.chin * 0.7), z * 0.95 * d * (z < 0 ? 1 + P.chin * 0.5 * t * t : 1 - 0.1 * t));
}
const on = (P, x, y, z) => { const n = V3(x, y, z).normalize(); return sculpt(n.x, n.y, n.z, P); };
const PK = P => [P.jaw, P.narrow, P.chin].join('_');
const headGeo = P => memo('head' + PK(P), () => { const g = new THREE.SphereGeometry(1, 56, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = sculpt(p.getX(i), p.getY(i), p.getZ(i), P); p.setXYZ(i, s.x, s.y, s.z); } g.computeVertexNormals(); return weld(g); });
/** something worn on (or growing out of) the head. h(az, el, n) > 0 where it covers; outside that it dives under the skin, so its edge is a clean line with no gap.
 *  az = 0 at the face, PI at the back; el = -1 chin .. 1 crown */
const shell = (P, key, h, thick, o = {}) => memo('sh' + PK(P) + key, () => {
  const ws = Math.max(o.ws || 0, 96), hs = Math.max(o.hs || 0, 62), g = new THREE.SphereGeometry(1, ws, hs), p = g.attributes.position, n = V3(), a = V3(), b = V3(), q = V3(), e = 0.012, cell = Math.PI / hs * 0.62, edge = o.edge ?? 0.11, F = v => h(Math.abs(Math.atan2(v.x, -v.z)), v.y, v), at = (t, k) => F(q.copy(n).addScaledVector(t, k).normalize());
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i); a.set(0, 1, 0); if (Math.abs(n.y) > 0.99) a.set(1, 0, 0); a.cross(n).normalize(); b.crossVectors(n, a);
    // how far (as an angle) this point is from the edge of the hair; the nearest ones move right onto it, so the edge is a line and not a staircase
    const h0 = F(n), gx = (at(a, e) - at(a, -e)) / (2 * e), gy = (at(b, e) - at(b, -e)) / (2 * e), l = Math.max(0.2, Math.hypot(gx, gy)); let d = h0 / l;
    if (Math.abs(d) < cell && Math.abs(n.y) < 0.985) { n.addScaledVector(a, -d * gx / l).addScaledVector(b, -d * gy / l).normalize(); d = 0; }
    const s = sculpt(n.x, n.y, n.z, P), r = d <= 0 ? lerp(0.985, 0.9, Math.min(1, -d / 0.06)) : 1 + thick(Math.abs(Math.atan2(n.x, -n.z)), n.y, n) * Math.sqrt(1 - (1 - Math.min(1, d / edge)) ** 2); s.multiplyScalar(r); if (o.fall && d > 0) o.fall(n, s, d); p.setXYZ(i, s.x, s.y, s.z);
  }
  g.computeVertexNormals(); return weld(g);
});
/** the same for things with one lower edge (caps, hair that isn't long): every row of points ends exactly on that edge */
const capShell = (P, key, h, thick, o = {}) => memo('cs' + PK(P) + key, () => {
  const ws = o.ws || 96, hs = 34, n = V3(), a = V3(), b = V3(), q = V3(), e = 0.012, edge = o.edge ?? 0.11, F = v => h(Math.abs(Math.atan2(v.x, -v.z)), v.y, v), dir = (th, f, v) => v.set(Math.sin(th) * Math.sin(f), Math.cos(f), -Math.cos(th) * Math.sin(f)), at = (t, k) => F(q.copy(n).addScaledVector(t, k).normalize()), end = [];
  for (let i = 0; i <= ws; i++) { const th = (i % ws) / ws * Math.PI * 2; let lo = 0.02, hi = Math.PI - 0.05; if (F(dir(th, lo, n)) <= 0) hi = lo; else for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; if (F(dir(th, m, n)) > 0) lo = m; else hi = m; } end.push(lo); }
  const V = [...Array.from({ length: hs + 1 }, (_, i) => Math.pow(i / hs, 0.8)), 1.02, 1.1], g = grid(ws, V, (u, v) => { const i = Math.round(u * ws), th = (i % ws) / ws * Math.PI * 2, f = v <= 1 ? end[i] * v : end[i] + (v - 1) * 0.7; dir(th, f, n); const s = sculpt(n.x, n.y, n.z, P); if (v > 1) return s.multiplyScalar(v > 1.05 ? 0.88 : 0.975); a.set(0, 1, 0); if (Math.abs(n.y) > 0.99) a.set(1, 0, 0); a.cross(n).normalize(); b.crossVectors(n, a); const gx = (at(a, e) - at(a, -e)) / (2 * e), gy = (at(b, e) - at(b, -e)) / (2 * e), d = Math.max(0, F(n)) / Math.max(0.2, Math.hypot(gx, gy)); return s.multiplyScalar(1.004 + thick(Math.abs(Math.atan2(n.x, -n.z)), n.y, n) * Math.sqrt(1 - (1 - Math.min(1, d / edge)) ** 2)); }, true, false);
  { const p = g.attributes.position, m = g.attributes.normal, k = ws * 8; if (p.getX(k) * m.getX(k) + p.getY(k) * m.getY(k) + p.getZ(k) * m.getZ(k) < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.computeVertexNormals(); weld(g); } } return g;
});
const HAIRLINE = table([[0, 0.56], [0.55, 0.5], [0.95, 0.4], [1.22, 0.1], [1.38, -0.12], [1.5, 0.05], [1.68, 0.24], [1.9, -0.02], [2.2, -0.3], [Math.PI, -0.5]]);

// ---------- the body: one smooth surface that every piece of clothing is cut from ----------
/** a point on the torso: th = 0 at the front, y in units of the body height; off = how far outside it */
const WIDE = table([[-0.06, 0.192], [0.1, 0.194], [0.28, 0.212], [0.37, 0.222], [0.43, 0.224], [0.475, 0.198], [0.515, 0.132], [0.56, 0.08]]), DEEP = table([[-0.06, 0.142], [0.1, 0.148], [0.28, 0.156], [0.37, 0.15], [0.43, 0.138], [0.475, 0.118], [0.515, 0.098], [0.56, 0.08]]);
function bodyAt(D, th, y, off = 0) {
  const { B, H, T, belly, female } = D, yy = Math.max(y, -0.06);
  let a = WIDE(yy) * B * lerp(1, T, 0.8), b = DEEP(yy) * B * lerp(1, T, 0.6);
  if (female) { a *= 1 - 0.13 * Math.exp(-(((yy - 0.17) / 0.09) ** 2)) - 0.05 * sm(0.3, 0.4, yy); }
  if (y < -0.06) { a += (-0.06 - y) * 0.12 * B; b += (-0.06 - y) * 0.16 * B; }
  const s = Math.sin(th), c = -Math.cos(th), k = 0.82, X = Math.sign(s) * Math.pow(Math.abs(s), k) * a, Z = Math.sign(c) * Math.pow(Math.abs(c), k) * b, p = V3(X, y * H, Z);
  if (belly) { const f = Math.max(0, -c), e = Math.exp(-(((yy - 0.13) / 0.16) ** 2)); p.z -= f * e * 0.085 * B; p.x *= 1 + 0.08 * e; }
  if (female) p.z -= Math.max(0, -c) ** 2 * 0.022 * Math.exp(-(((yy - 0.31) / 0.07) ** 2));
  if (off) { const n = V3(X / (a * a), 0, Z / (b * b)).normalize(); p.addScaledVector(n, off); }
  return p;
}
/** a piece of cloth lying on the body between two angles (numbers or functions of y) and two heights, with real edges */
const patch = (D, key, t0, t1, y0, y1, off, o = {}) => memo(['pt', key, D.key].join(), () => {
  const f = v => typeof v === 'function' ? v : () => v, a = f(t0), b = f(t1), d = f(off), nv = o.nv || 10, V = [0, 0.0001, ...Array.from({ length: nv - 1 }, (_, i) => (i + 1) / nv), 0.9999, 1], loop = !!o.loop, nu = o.nu || 24;
  return grid(loop ? nu : nu + 2, V, (u, v) => { let q = u, e = 1; if (!loop) { const i = Math.round(u * (nu + 2)); q = i === 0 ? 0 : i === nu + 2 ? 1 : (i - 1) / nu; if (i === 0 || i === nu + 2) e = -0.25; } if (v === 0 || v === 1) e = -0.25; const y = lerp(y0, y1, v); return bodyAt(D, lerp(a(y), b(y), q), y, d(y) * e); }, loop, true);
});

// ---------- build ----------
/** feet at y = 0, facing -z. Returns rig handles for the animator. */
export function makeChar(L) {
  if (L.beast) return makeBeast(L);
  if (L.dog) return makeDog(L);
  const root = new THREE.Group(), H = L.height || 1, B = L.bulk || 1, T = L.thin || 1;
  const mats = [];
  const M = m => (mats.push(rimmed(m)), m);
  const skin = M(skinMat(L.skin, { freckles: L.freckles }));
  const bones = [], skel = [], bend = (parent, geo, mat, c, r) => { const m = new THREE.SkinnedMesh(geo, mat); m.boundingSphere = new THREE.Sphere(c, r); m.boundingBox = new THREE.Box3(); if (mat.normalMap === fabricNormal) weave(geo); parent.add(m); skel.push(m); return m; };
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, o = {}) => {
    if (parent === spine && !x && !y && !z && !o.s && !o.r) { if (!geo.boundingBox) geo.computeBoundingBox(); if (geo.boundingBox.min.y < 0.13 * H) { drape(geo, D); return bend(spine, geo, mat, V3(0, 0.1, 0), 0.75 * Math.max(1, B)); } }
    if (mat.normalMap === fabricNormal) weave(geo, parent === hg ? 0.24 : 1); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r); m.castShadow = true; parent.add(m); return m; };
  /** halfway between two bones; a bent joint keeps its thickness */
  const half = (parent, y, low) => { const m = new THREE.Group(); m.position.y = y; m.updateMatrixWorld = function (f) { this.quaternion.identity().slerp(low.quaternion, 0.5); const c = Math.min(1, Math.abs(low.rotation.x) / 2.6); this.scale.set(1, 1, 1 + 0.42 * c * c); THREE.Group.prototype.updateMatrixWorld.call(this, f); }; parent.add(m); return m; };
  /** where cloth over the hips turns: q = 1 the front, follows a leg forward only; -1 the back */
  const flap = (hip, x, q) => { const m = new THREE.Group(); m.position.set(x, 0.1 * H, -q * 0.1 * B); m.updateMatrixWorld = function (f) { const a = hip.rotation.x; this.rotation.set(0.72 * (q > 0 ? Math.max(0, a) : Math.min(0, a)), 0, hip.rotation.z * 0.5); THREE.Group.prototype.updateMatrixWorld.call(this, f); }; pelvis.add(m); return m; };
  let hg;
  const mixC = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const D = { B, H, T, belly: !!L.belly, female: !!L.female, key: [B.toFixed(3), H.toFixed(3), T.toFixed(2), !!L.belly, !!L.female].join('_') };
  const at = (th, y, off = 0) => bodyAt(D, th, y, off);
  const ball = (r) => memo('ball' + r, () => new THREE.SphereGeometry(r, 18, 14));
  const gold = () => L._gold = L._goldFor === mats && L._gold || (L._goldFor = mats, M(new THREE.MeshStandardMaterial({ color: 0xf2c24a, metalness: 0.8, roughness: 0.3, emissive: 0x6a4200, emissiveIntensity: 0.35 })));
  const body = new THREE.Group(); root.add(body);
  const hipY = 0.86 * H;
  const pelvis = new THREE.Group(); pelvis.position.y = hipY; body.add(pelvis);
  const spine = new THREE.Group(); spine.position.y = hipY; body.add(spine); bones[12] = [spine, 0, 0, 0];

  // ---- legs: thigh > knee > shin > ankle > foot; the round joints overlap, the trouser hem sits over the shoe ----
  if (L.waders) { L = { ...L, legs: null, pants: L.waders, shoe: '#3c4a28', sole: '#22281a', hi: null, boots: false, bunny: false }; }
  const rubber = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const LG = L.legs || null, jeans = M(L.mirror ? mirrorMat(0.6, 0.5) : L.waders ? rubber(L.pants) : LG?.shine ? new THREE.MeshPhysicalMaterial({ color: L.pants, roughness: LG.shine, clearcoat: 0.4, clearcoatRoughness: 0.4 }) : LG?.print ? cloth('#ffffff', { r: 0.95, map: legTex(LG.print) }) : cloth(L.pants, { r: 0.95 })), hemM = M(cloth(LG ? LG.hem : tint(L.pants, 0.8), { r: 0.95 })), shoeM = M(L.bunny ? cloth(L.shoe, { r: 1 }) : L.boots === 'cowboy' ? rubber(L.shoe) : plastic(L.shoe, 0.55)), soleM = M(L.glow ? new THREE.MeshStandardMaterial({ color: L.sole, emissive: new THREE.Color(L.sole), emissiveIntensity: 0.9, roughness: 0.4 }) : plastic(L.sole, 0.7)), hiM = L.hi ? M(plastic(L.hi, 0.6)) : null, laceM = M(plastic(new THREE.Color(L.shoe).getHSL({}).l > 0.6 ? '#c4c4ca' : L.boots || new THREE.Color(L.sole).getHSL({}).l > 0.5 ? '#f2f2f2' : tint(L.shoe, 2.2), 0.8));
  const hips = [], knees = [], ankles = [], fat = Math.min(B, 1.4) * T, bareL = !!LG?.cut, kk = !LG || bareL ? [1, 1, 1] : LG.k, rA = 0.077 * fat, rT = 0.092 * fat * kk[0], rK = 0.08 * fat * kk[1], rH = rA * (L.boots ? Math.min(1, kk[2]) : kk[2]), fs = 0.72 + 0.28 * H;   // rH = the end of the trouser leg: into the boots it goes in narrow
  add(pelvis, memo('seat' + D.key, () => new THREE.SphereGeometry(1, 26, 18)), jeans, 0, -0.025 * H, 0, { s: [0.182 * B * lerp(1, T, 0.8), 0.115 * H, 0.13 * B * lerp(1, T, 0.6)] });
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.098 * B, 0, 0); pelvis.add(hip);
    const knee = new THREE.Group(); knee.position.y = -0.41 * H; hip.add(knee);
    { const b = s > 0 ? 9 : 6; bones[b] = [hip, 0, 0, 0]; bones[b + 1] = [half(hip, -0.41 * H, knee), 0, 0.41 * H, 0]; bones[b + 2] = [knee, 0, 0.41 * H, 0]; bend(hip, bareL ? tube(rT * 0.88, rK * 0.86, rA * 0.74, 0.41 * H, 0.36 * H, b, { k: 2 }) : tube(rT, rK, rH, 0.41 * H, 0.36 * H, b, { k: 2 }), bareL ? skin : jeans, V3(), 0.95 * H); if (bareL) bend(hip, shortLeg(rT * LG.k[0], rK * LG.k[1], LG.cut * H, b), jeans, V3(), 0.95 * H); for (const [q, k] of [[1, 13], [-1, 15]]) bones[k + (s > 0 ? 1 : 0)] = [flap(hip, s * 0.098 * B, q), -s * 0.098 * B, -0.1 * H, q * 0.1 * B]; bones[s > 0 ? 18 : 17] = [hip, -s * 0.098 * B, 0, 0]; }
    if (!L.boots && !bareL) add(knee, memo('hem' + rH.toFixed(3), () => new THREE.LatheGeometry([[0.001, -0.026], [rH * 1.0, -0.026], [rH * 1.12, -0.02], [rH * 1.13, 0.018], [rH * 1.02, 0.028], [rH * 0.9, 0.03]].map(p => new THREE.Vector2(...p)), 22)), hemM, 0, (LG?.turn ? -0.335 : -0.375) * H, 0, { s: LG?.turn ? [1.02, 1.9, 1.02] : LG?.cuff ? [0.96, 1.7, 0.96] : [1, 1, 1] });
    if (LG) {   // what's on them: a side s, the outside is s * x, the front is -z
      const F = bareL ? [rT * LG.k[0], rK * LG.k[1]] : [rT, rK], wide = y => lerp(F[0], F[1], Math.min(1, -y / (bareL ? LG.cut : 0.41))), line = (key, col, q, r) => { const m = M(cloth(col, { r: 0.9 })), y1 = bareL ? LG.cut - 0.01 : 0.4, o = r * 0.35; add(hip, memo(['lgl', key, q, H, F.map(v => v.toFixed(3)), y1].join(), () => stroke([-0.05, -0.05 - (y1 - 0.05) * 0.5, -y1].map(y => V3(wide(y) * (bareL ? lerp(0.98, 1, -y / y1) : 1) + o, y * H, 0)), () => r, { n: 12, m: 6 })), m, 0, 0, 0, { r: [0, (s > 0 ? 0 : Math.PI) + q, 0] }); if (!bareL) add(knee, memo(['lgk', key, q, H, rK.toFixed(3), rH.toFixed(3)].join(), () => stroke([V3(rK + o, 0, 0), V3(lerp(rK, rH, 0.5) + o, -0.17 * H, 0), V3(rH + o, -0.335 * H, 0)], () => r, { n: 10, m: 6 })), m, 0, 0, 0, { r: [0, (s > 0 ? 0 : Math.PI) + q, 0] }); };
      if (LG.stripe) for (const q of [-0.16, 0.16]) line('st', LG.stripe, q, 0.0095); if (LG.seam) line('se', LG.seam, 0, 0.0042);
      if (LG.band) add(hip, memo('lgb' + F[1].toFixed(3), () => new THREE.LatheGeometry([[1.0, -0.004], [1.03, 0], [1.03, 0.03], [1.0, 0.034]].map(p => new THREE.Vector2(p[0] * F[1], p[1])), 26)), hemM, 0, -LG.cut * H, 0);
      if (LG.fray) add(hip, memo('lgf' + F[1].toFixed(3), () => { const l = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, n = 0.018 + 0.02 * Math.abs(Math.sin(i * 5.1)), g = new THREE.CylinderGeometry(0.0035, 0.002, n, 5); g.rotateX(0.3 * Math.sin(i * 3.7)); g.translate(Math.cos(a) * F[1] * 0.99, -n / 2 + 0.006, Math.sin(a) * F[1] * 0.99); l.push(g); } return mergeGeometries(l); }), hemM, 0, -LG.cut * H, 0);
      if (LG.pockets) { const y = bareL ? -0.235 : -0.29, x = wide(y); add(hip, memo('lgp1', () => new RoundedBoxGeometry(0.045, 0.115, 0.115, 3, 0.017)), jeans, s * (x + 0.004), y * H, 0.004); add(hip, memo('lgp2', () => new RoundedBoxGeometry(0.05, 0.036, 0.124, 3, 0.012)), hemM, s * (x + 0.007), (y + 0.052) * H, 0.004); add(hip, memo('lgp3', () => new THREE.SphereGeometry(0.0085, 8, 6)), M(plastic('#2a2620', 0.5)), s * (x + 0.034), (y + 0.046) * H, 0.004); }
      if (LG.pads) for (const [g, y, h] of [[hip, -0.375, 0.05], [knee, -0.025, 0.055], [knee, -0.09, 0.045]]) add(g, memo('lgd' + h, () => new RoundedBoxGeometry(0.105, h, 0.04, 3, 0.016)), hemM, 0, y * H, -rK * 0.92);
      if (LG.rips) for (const [g, y, a, w] of [[knee, -0.02, 0.05 * s, 0.62], [knee, -0.055, -0.12, 0.5], [hip, -0.24, 0.2 * s, 0.5], [hip, -0.275, 0.1 * s, 0.36]]) { const R = (g === hip ? wide(y) : lerp(rK, rH, -y / 0.36)) * 1.0, arc = (k, q) => stroke([-1, -0.5, 0, 0.5, 1].map(u => V3(Math.sin(a + u * w * k) * R, y * H + q, -Math.cos(a + u * w * k) * R)), u => 0.0115 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, u))) + 0.001, { n: 14, m: 6 }); add(g, memo(['lgr', y, a, w, R.toFixed(3), H].join(), () => arc(1, 0)), skin); add(g, memo(['lgt', y, a, w, R.toFixed(3), H].join(), () => { const q = arc(0.8, 0.012); return q; }), M(cloth('#8d92a0')), 0, 0, 0, { s: [1.004, 1, 1.004] }); }
    }
    if (LG?.sock && !L.boots) add(knee, memo('sock' + rA.toFixed(3), () => new THREE.LatheGeometry([[rA * 0.7, -0.09], [rA * 0.84, -0.08], [rA * 0.84, 0.0], [rA * 0.9, 0.006], [rA * 0.9, 0.028], [rA * 0.78, 0.034]].map(p => new THREE.Vector2(...p)), 20)), M(cloth('#f4f4f0')), 0, -0.325 * H, 0);
    const ankle = new THREE.Group(); ankle.position.y = -0.39 * H; knee.add(ankle);
    const foot = new THREE.Group(); foot.scale.setScalar(fs); ankle.add(foot);
    // a chunky trainer: rounded upper, thick sole following its outline, a toe cap and two laces
    add(foot, memo('ft1', () => { const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), toe = sm(0.2, -0.9, z); p.setXYZ(i, x * (0.074 + 0.012 * toe), y < 0 ? y * 0.03 : y * lerp(0.1, 0.066, toe), z * 0.158 - 0.052); } g.computeVertexNormals(); return weld(g); }), shoeM, 0, -0.03, 0);
    add(foot, memo('ft2', () => { const g = new THREE.LatheGeometry([[0, -0.021], [0.99, -0.021], [1.03, -0.014], [1.035, 0.004], [1.0, 0.018], [0.93, 0.022], [0, 0.022]].map(p => new THREE.Vector2(...p)), 36), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), toe = sm(0.2, -0.9, z); p.setX(i, x * (0.079 + 0.013 * toe)); p.setZ(i, z * 0.167 - 0.052); } g.computeVertexNormals(); return g; }), soleM, 0, -0.045, 0);
    add(foot, memo('ft3', () => { const g = new THREE.SphereGeometry(1, 20, 12); g.scale(0.07, 0.042, 0.06); return g; }), soleM, 0, -0.026, -0.158);
    if (!L.bunny && !L.waders && L.boots !== 'cowboy') for (const z of [-0.062, -0.098]) add(foot, memo('lace' + z, () => { const uz = (z + 0.052) / 0.158, toe = sm(0.2, -0.9, uz), q = Math.sqrt(1 - uz * uz) * 1.02; return stroke([-0.85, -0.45, 0, 0.45, 0.85].map(a => V3(Math.sin(a) * q * (0.074 + 0.012 * toe), Math.cos(a) * q * lerp(0.1, 0.066, toe) - 0.03, z - 0.004 * Math.cos(a * 3))), () => 0.0082, { n: 14, m: 7 }); }), laceM);
    if (L.boots) add(ankle, limb(rA * 1.14, rA * 1.1, (L.boots === 'cowboy' ? 0.19 : 0.13) * H), shoeM, 0, (L.boots === 'cowboy' ? 0.21 : 0.15) * H, 0);
    if (L.boots === 'work') {   // a padded collar, hooks and laces up the front, a proper lug sole
      const pad = M(plastic('#4a2e18', 0.7)); add(ankle, memo('bpad' + rA.toFixed(3), () => new THREE.TorusGeometry(rA * 1.12, 0.017, 8, 24).rotateX(Math.PI / 2)), pad, 0, 0.155 * H, 0);
      for (let k = 0; k < 4; k++) add(ankle, memo('blace', () => new THREE.CapsuleGeometry(0.0075, 0.06, 4, 8)), laceM, 0, (0.03 + k * 0.033) * H, -rA * 1.13, { r: [0, 0, Math.PI / 2 + (k % 2 ? 0.25 : -0.25)] });
      add(foot, memo('bheel', () => new RoundedBoxGeometry(0.135, 0.05, 0.1, 2, 0.012)), soleM, 0, -0.045, 0.06);
    } else if (L.boots === 'cowboy') {   // pointed toe, a real heel, a stitched band and a pull tab
      const st = M(cloth('#e6c98a')); add(foot, memo('ctoe', () => { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(0.052, 0.045, 0.1); return g; }), shoeM, 0, -0.012, -0.19); add(foot, memo('cheel', () => new THREE.CylinderGeometry(0.05, 0.04, 0.06, 16)), soleM, 0, -0.055, 0.055);
      for (const y of [0.09, 0.205]) add(ankle, memo('cst' + rA.toFixed(3), () => new THREE.TorusGeometry(rA * 1.13, 0.008, 6, 26).rotateX(Math.PI / 2)), st, 0, y * H, 0);
      for (const q of [-1, 1]) add(ankle, memo('cvee' + q + rA.toFixed(3), () => stroke([[0, 0.1, -rA * 1.16], [q * rA * 0.6, 0.155, -rA * 0.99], [q * rA * 1.13, 0.2, -rA * 0.25]], () => 0.007, { n: 12, m: 6 })), st);
    }
    if (hiM) {   // a high collar, a heel tab and a stripe along the side
      add(ankle, limb(rA * 1.14, rA * 1.1, 0.045 * H), shoeM, 0, 0.04 * H, 0); add(ankle, memo('hiring' + rA.toFixed(3), () => new THREE.TorusGeometry(rA * 1.1, 0.016, 8, 24).rotateX(Math.PI / 2)), hiM, 0, 0.045 * H, 0);
      add(foot, memo('hitab', () => new RoundedBoxGeometry(0.05, 0.085, 0.022, 2, 0.008)), hiM, 0, 0.02, 0.105); for (const q of [-1, 1]) add(foot, memo('hist' + q, () => stroke([[q * 0.07, -0.005, 0.07], [q * 0.085, 0.012, -0.0], [q * 0.081, 0.03, -0.085]], u => 0.013 * (1.2 - u * 0.7), { n: 12, m: 6 })), hiM);
    }
    if (L.bunny) {   // ears, eyes and a nose. On both feet
      const pk = M(plastic('#ff5a94', 0.6)), wh = M(cloth('#fff4f8')), bk = M(plastic('#1a1418', 0.2)); add(foot, memo('bnf', () => new THREE.SphereGeometry(0.082, 18, 14)), shoeM, 0, 0.0, -0.13, { s: [1.05, 0.85, 1] });
      for (const q of [-1, 1]) { add(foot, memo('bne', () => new THREE.CapsuleGeometry(0.022, 0.085, 5, 10)), shoeM, q * 0.036, 0.105, -0.1, { r: [0.5, 0, -q * 0.22] }); add(foot, memo('bni', () => new THREE.CapsuleGeometry(0.011, 0.07, 4, 8)), wh, q * 0.037, 0.108, -0.117, { r: [0.5, 0, -q * 0.22] }); add(foot, memo('bny', () => new THREE.SphereGeometry(0.011, 8, 8)), bk, q * 0.032, 0.032, -0.196); }
      add(foot, memo('bnn', () => new THREE.SphereGeometry(0.013, 8, 8)), pk, 0, 0.008, -0.213);
    }
    if (L.legStripes) for (const q of [-0.2, 0.2]) { add(hip, memo('lgs' + H + rT.toFixed(3), () => stroke([[0, -0.03, rT * 1.0], [0, -0.2 * H, rT * 0.95], [0, -0.4 * H, rK * 1.02]].map(p => V3(p[2], p[1], 0)), () => 0.009, { n: 10, m: 6 })), M(plastic('#f4f4f4', 0.8)), 0, 0, 0, { r: [0, (s > 0 ? 0 : Math.PI) + q, 0] }); add(knee, memo('lgs2' + H + rK.toFixed(3), () => stroke([V3(rK * 1.02, 0, 0), V3(rA * 1.05, -0.34 * H, 0)], () => 0.009, { n: 8, m: 6 })), M(plastic('#f4f4f4', 0.8)), 0, 0, 0, { r: [0, (s > 0 ? 0 : Math.PI) + q, 0] }); }
    hips.push(hip); knees.push(knee); ankles.push(ankle);
  }

  // ---- torso and clothes, all cut from the same body surface ----
  const top = L.top, tie = top.pattern === 'tiedye', jacket = top.kind === 'jacket', zip = top.kind === 'zip', shiny = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: top.shine, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.4, normalMap: fabricNormal, normalScale: new THREE.Vector2(0.18, 0.18) });
  const topMat = top.mirror ? M(mirrorMat(1, 0.62)) : top.shine ? M(shiny(top.color)) : top.mail ? M(new THREE.MeshStandardMaterial({ color: '#ffffff', map: mailTex(), metalness: 0.75, roughness: 0.38 })) : M(cloth(top.print ? '#ffffff' : top.color, { map: tie ? tieDyeTex() : top.print ? printTex(top.print, top.color) : null })), dk = M(top.trim ? cloth(top.trim) : top.shine ? shiny(tint(top.color, 0.82)) : cloth(tie ? '#c84ad8' : tint(top.color, 0.78)));
  const innerM = jacket ? M(cloth(top.inner || '#e8e8e8')) : topMat, sleeveM = top.mirror ? M(mirrorMat(0.5, 0.4)) : top.sleeve ? M(cloth(top.sleeve, { r: 0.6 })) : top.print ? M(cloth(top.color)) : topMat;
  add(spine, memo('body' + D.key, () => grid(40, [-0.2, 0, ...Array.from({ length: 22 }, (_, i) => (i + 1) / 22), 1.1], (u, v) => { if (v < 0) return V3(0, -0.062 * H, 0); if (v > 1) return V3(0, 0.56 * H, 0); return at((u - 0.5) * 2 * Math.PI, lerp(-0.06, 0.56, v)); }, true, true)), innerM);
  const neckM = skin;
  if (top.kind === 'tee') {
    add(spine, patch(D, 'teec', -Math.PI, Math.PI, 0.5, 0.532, 0.012, { loop: true, nu: 40, nv: 3 }), dk);
    add(spine, patch(D, 'teeh', -Math.PI, Math.PI, -0.075, -0.045, 0.009, { loop: true, nu: 40, nv: 2 }), dk);
  }
  const hoodie = top.kind === 'hoodie', hoodC = tie ? '#ffffff' : (top.hood || top.color), hoodM = hoodie ? M(top.shine ? shiny(hoodC) : cloth(hoodC, tie ? { map: tieDyeTex() } : {})) : null, hoodD = hoodie ? M(cloth(tie ? '#c84ad8' : tint(hoodC, 0.8))) : null;
  if (hoodie) {
    add(spine, patch(D, 'hband', -Math.PI, Math.PI, -0.085, -0.02, 0.012, { loop: true, nu: 40, nv: 4 }), dk);
    add(spine, patch(D, 'hpock', y => -0.98 + 0.5 * sm(0.08, 0.2, y), y => 0.98 - 0.5 * sm(0.08, 0.2, y), 0.015, 0.2, 0.014, { nv: 10 }), dk);
    // the collar the hood grows out of: a soft roll round the neck, piled up behind when the hood is down
    const down = top.hoodUp ? 0 : 1;
    add(spine, memo('cowl' + down + D.key, () => grid(40, 14, (u, v) => { const th = (u - 0.5) * 2 * Math.PI, back = 0.5 - 0.5 * Math.cos(th), a = lerp(-0.5 * Math.PI, 1.25 * Math.PI, v), bk = back ** 3, r = 0.03 + down * (0.03 * bk - 0.006), c = at(th, 0.51 + down * (0.013 - 0.07 * bk), 0.01 + r * 0.42 + down * (0.03 * bk - 0.006)), out = V3(c.x, 0, c.z).normalize(); c.addScaledVector(out, Math.cos(a) * r * (1 - down * bk * 0.1)); c.y += Math.sin(a) * r * 1.35 + 0.018 * H; return c; }, true, true)), hoodM);
    if (down) add(spine, memo('hoodin' + D.key, () => new THREE.SphereGeometry(1, 20, 12)), hoodD, 0, 0.5 * H, 0.055 * B, { s: [0.085 * Math.min(B, 1.3), 0.045, 0.09 * Math.min(B, 1.3)] });
    for (const s of [-1, 1]) { const y0 = 0.485, y1 = 0.3; add(spine, memo('str' + s + D.key, () => stroke([0, 0.3, 0.65, 1].map(k => at(s * (0.2 + 0.05 * k), lerp(y0, y1, k), 0.03 - 0.014 * k)), () => 0.0085, { n: 12, m: 7 })), M(cloth('#ececec'))); const e = at(s * 0.25, y1 - 0.01, 0.017); add(spine, memo('agl', () => new THREE.CapsuleGeometry(0.011, 0.018, 4, 8)), M(plastic('#c8c8c8', 0.3)), e.x, e.y, e.z); }
  }
  // lettering on the chest and across the back
  const inkM = (l) => { const m = M(new THREE.MeshStandardMaterial({ map: inkTex(l, top.ink || '#f4f4f4'), transparent: true, alphaTest: 0.35, roughness: 0.85 })); return m; }, lift = zip ? (top.style === 'puffer' ? 0.05 : 0.014) : hoodie ? 0.008 : 0.008;
  if (top.back) add(spine, patch(D, 'inkb' + lift, Math.PI - 0.78, Math.PI + 0.78, 0.2, 0.41, lift, { nu: 26, nv: 14 }), inkM(top.back));
  if (top.front) { const big = top.front[0].length > 3; add(spine, big ? patch(D, 'inkf1', -0.62, 0.62, 0.24, 0.42, lift, { nu: 22, nv: 12 }) : patch(D, 'inkf2', 0.3, 0.86, 0.3, 0.42, lift, { nu: 12, nv: 8 }), inkM(top.front)); }
  if (top.letter) add(spine, patch(D, 'inkl', 0.14, 0.94, 0.25, 0.43, lift, { nu: 12, nv: 10 }), inkM([top.letter]));
  if (top.pins) for (const q of [-1, 1]) add(spine, patch(D, 'pin' + q, q * 1.32 - 0.035, q * 1.32 + 0.035, -0.05, 0.4, 0.007, { nu: 3, nv: 12 }), dk);
  if (top.long) {   // it goes on below the hips
    const sk = M(topMat.clone()); sk.side = THREE.DoubleSide; add(spine, patch(D, 'long' + (jacket ? 1 : 0), jacket ? 0.26 : -Math.PI, jacket ? 2 * Math.PI - 0.26 : Math.PI, jacket ? -0.27 : -0.2, -0.05, y => (jacket ? 0.03 : 0.018) + 0.05 * sm(-0.05, -0.24, y), { loop: !jacket, nu: 40, nv: 8 }), sk);
  }
  if (top.sash) { const sm3 = M(cloth(top.sash)); add(spine, patch(D, 'sash', -Math.PI, Math.PI, 0.05, 0.1, 0.036, { loop: true, nu: 40, nv: 3 }), sm3); const c = at(0.12, 0.075, 0.05); add(spine, ball(0.026), sm3, c.x, c.y, c.z, { s: [1.2, 0.9, 0.7] }); for (const q of [0.05, 0.24]) add(spine, memo('sashe' + q + D.key, () => stroke([at(q * 0.9, 0.07, 0.05), at(q * 1.6, -0.03, 0.06), at(q * 1.9, -0.13, 0.075)], () => 0.014, { n: 12, m: 7, flat: 0.5 })), sm3); }
  if (top.hanky) { const c = at(0.62, 0.335, 0.045); add(spine, memo('hanky', () => new THREE.ConeGeometry(0.026, 0.04, 4)), M(cloth(top.hanky)), c.x, c.y, c.z, { r: [0, 0.6, 0], s: [1, 1, 0.35] }); }
  if (L.strap) { const lt = M(plastic('#4a2c16', 0.6)); add(spine, patch(D, 'mbelt', -Math.PI, Math.PI, -0.045, 0.01, 0.016, { loop: true, nu: 40, nv: 3 }), lt); const c = at(0, -0.018, 0.024); add(spine, memo('mbuck', () => new THREE.TorusGeometry(0.036, 0.009, 8, 18)), gold(), c.x, c.y, c.z); add(spine, memo('mstr' + D.key, () => stroke([at(-1.0, 0.5, 0.02), at(-0.6, 0.36, 0.02), at(0.1, 0.18, 0.018), at(0.9, 0.02, 0.018)], () => 0.017, { n: 22, m: 7 })), lt); }
  if (zip) {
    const zm = M(new THREE.MeshStandardMaterial({ color: top.zip, metalness: 0.6, roughness: 0.35 })), puff = top.style === 'puffer', bik = top.style === 'biker', slant = y => bik ? 0.28 * sm(0.05, 0.45, y) - 0.05 : 0;
    if (puff) for (let i = 0; i < 6; i++) { const y0 = -0.1 + i * 0.1, y1 = y0 + 0.104; add(spine, patch(D, 'puf' + i, -Math.PI, Math.PI, y0, y1, y => 0.008 + 0.042 * Math.sqrt(Math.max(0, Math.sin(Math.PI * (y - y0) / (y1 - y0)))), { loop: true, nu: 44, nv: 9 }), topMat); }
    else add(spine, patch(D, 'zhem', -Math.PI, Math.PI, -0.085, -0.02, 0.014, { loop: true, nu: 40, nv: 4 }), dk);
    add(spine, patch(D, 'zcol' + puff, -Math.PI + 0, Math.PI, 0.482, 0.575, y => (puff ? 0.034 : 0.024) + 0.012 * sm(0.5, 0.55, y), { loop: true, nu: 48, nv: 10 }), dk);
    add(spine, patch(D, 'zip' + (top.style || ''), y => slant(y) - 0.022, y => slant(y) + 0.022, -0.08, bik ? 0.44 : 0.55, puff ? 0.052 : 0.02, { nu: 3, nv: 18 }), zm);
    const pc = at(slant(0.42), 0.4, puff ? 0.062 : 0.03); add(spine, memo('zpull', () => new THREE.CapsuleGeometry(0.008, 0.03, 4, 8)), zm, pc.x, pc.y, pc.z);
    if (!puff) for (const q of [-1, 1]) add(spine, patch(D, 'zpk' + q + bik, y => q * (0.62 + (y - 0.06) * 1.6) - 0.03, y => q * (0.62 + (y - 0.06) * 1.6) + 0.03, 0.02, 0.15, 0.017, { nu: 3, nv: 6 }), bik ? zm : dk);
    if (bik) {
      for (const q of [-1, 1]) { const lp = patch(D, 'blap' + q, y => slant(y) + (q > 0 ? 0.02 : -0.02 - 0.5 * sm(0.24, 0.46, y)), y => slant(y) + (q > 0 ? 0.02 + 0.42 * sm(0.24, 0.46, y) : -0.02), 0.25, 0.49, 0.026, { nu: 8, nv: 12 }); add(spine, lp, dk); }
      add(spine, patch(D, 'bbelt', -Math.PI, Math.PI, -0.055, -0.015, 0.024, { loop: true, nu: 40, nv: 3 }), dk); const bc = at(0.05, -0.035, 0.034); add(spine, memo('bbuck', () => new RoundedBoxGeometry(0.075, 0.055, 0.014, 2, 0.008)), zm, bc.x, bc.y, bc.z);
      for (const q of [-1, 1]) for (const [t, y] of [[0.75, 0.455], [0.98, 0.462], [1.2, 0.465], [1.42, 0.465], [0.86, 0.425], [1.1, 0.43], [1.34, 0.432]]) { const c = at(q * t, y, 0.012); add(spine, memo('stud', () => new THREE.ConeGeometry(0.012, 0.018, 6)), zm, c.x, c.y, c.z, { r: [-Math.PI / 2 * Math.cos(t), 0, -q * Math.PI / 2 * Math.sin(t)] }); }
      const wing = M(cloth('#d8d2c4')); for (const q of [-1, 1]) for (let k = 0; k < 3; k++) add(spine, memo('wing' + q + k + D.key, () => stroke([at(Math.PI + q * 0.1, 0.3 - k * 0.035, 0.014), at(Math.PI + q * 0.42, 0.36 - k * 0.045, 0.014), at(Math.PI + q * (0.82 - k * 0.12), 0.35 - k * 0.06, 0.014)], u => 0.014 * (1 - u * 0.6), { n: 14, m: 6, flat: 0.6 })), wing);
    }
  }
  if (L.vest) {   // hi-vis: lime front and back, open at the sides, silver bands
    const lime = M(new THREE.MeshStandardMaterial({ color: '#d4f22a', emissive: 0x9ac800, emissiveIntensity: 0.28, roughness: 0.75 })), silv = M(new THREE.MeshStandardMaterial({ color: '#eef2f6', metalness: 0.35, roughness: 0.25, emissive: 0x9aa4b0, emissiveIntensity: 0.25 })); lime.side = THREE.DoubleSide; const o = 0.022;
    for (const c of [0, Math.PI]) { add(spine, patch(D, 'vst' + c, y => c - 1.18 + 0.35 * sm(0.36, 0.5, y), y => c + 1.18 - 0.35 * sm(0.36, 0.5, y), -0.07, 0.49, o, { nu: 26, nv: 14 }), lime); for (const y of [0.04, 0.17]) add(spine, patch(D, 'vsb' + c + y, c - 1.18, c + 1.18, y, y + 0.045, o + 0.005, { nu: 26, nv: 3 }), silv); for (const q of [-1, 1]) add(spine, patch(D, 'vsv' + c + q, c + q * 0.62 - 0.09, c + q * 0.62 + 0.09, 0.21, 0.475, o + 0.004, { nu: 5, nv: 8 }), silv); }
    add(spine, patch(D, 'vzip', -0.018, 0.018, -0.07, 0.47, o + 0.007, { nu: 3, nv: 10 }), M(plastic('#3a3a40', 0.5)));
  }
  if (L.waders) {   // the bib and the braces
    const o = 0.026; add(spine, patch(D, 'wbib', y => -0.75 - 0.7 * sm(0.12, 0.0, y), y => 0.75 + 0.7 * sm(0.12, 0.0, y), -0.1, 0.27, o, { nu: 40, nv: 22 }), jeans); add(spine, patch(D, 'wpk', -0.35, 0.35, 0.12, 0.21, o + 0.008, { nu: 10, nv: 4 }), hemM);
    for (const q of [-1, 1]) { add(spine, memo('wbr' + q + D.key, () => stroke([at(q * 0.62, 0.25, o + 0.006), at(q * 0.72, 0.38, o), at(q * 1.1, 0.49, 0.024), at(q * 2.1, 0.5, 0.024), at(q * 2.7, 0.3, 0.022), at(q * 3.05, 0.05, 0.026)], () => 0.0145, { n: 30, m: 7, flat: 0.6 })), M(cloth('#a83028'))); const c = at(q * 0.62, 0.245, o + 0.014); add(spine, memo('wclip', () => new RoundedBoxGeometry(0.034, 0.034, 0.012, 2, 0.005)), gold(), c.x, c.y, c.z); }
  }
  if (jacket) {
    // a real open jacket: the shirt is the body itself, the jacket wraps round it and stops either side of the opening
    const g = y => 0.2 + 0.38 * sm(0.2, 0.47, y), lap = M(cloth(tint(top.color, 1.22)));
    add(spine, patch(D, 'jack', g, y => 2 * Math.PI - g(y), -0.1, 0.5, 0.024, { nu: 48, nv: 26 }), topMat);
    add(spine, patch(D, 'jhem', y => g(-0.06) - 0.01, y => 2 * Math.PI - g(-0.06) + 0.01, -0.105, -0.05, 0.032, { nu: 44, nv: 3 }), dk);
    add(spine, patch(D, 'jcol', 0.6, 2 * Math.PI - 0.6, 0.468, 0.545, y => 0.034 + 0.02 * sm(0.49, 0.535, y), { nu: 48, nv: 10 }), lap);
    for (const s of [-1, 1]) {
      add(spine, patch(D, 'jlap' + s, y => s * (g(y) - 0.02), y => s * (g(y) + 0.3 * sm(0.24, 0.42, y) * (1 - 0.35 * sm(0.42, 0.5, y)) + 0.005), 0.24, 0.5, 0.036, { nu: 14, nv: 26, flip: s < 0 }), lap); if (s < 0) spine.children[spine.children.length - 1].material.side = THREE.DoubleSide;
      add(spine, patch(D, 'jpk' + s, s > 0 ? 0.75 : -1.2, s > 0 ? 1.2 : -0.75, 0.085, 0.115, 0.034, { nu: 8, nv: 3 }), dk);
    }
    if (!L.tie) for (const y of [0.06, 0.16, 0.26, 0.36]) { const c = at(0, y, 0.004); add(spine, ball(0.011), M(plastic(new THREE.Color(top.inner || '#fff').getHSL({}).l > 0.5 ? '#8a8a90' : '#4a4a52', 0.4)), c.x, c.y, c.z, { s: [1, 1, 0.5] }); }
    add(spine, patch(D, 'shc', y => -0.0 - 0.02, y => 2 * Math.PI, 0.5, 0.535, 0.011, { nu: 40, nv: 3 }), innerM);
  }
  if (L.tie) { const tm = M(cloth(L.tie)); add(spine, patch(D, 'tie', y => -0.05 - 0.09 * sm(0.42, 0.14, y) * sm(0.05, 0.12, y), y => 0.05 + 0.09 * sm(0.42, 0.14, y) * sm(0.05, 0.12, y), 0.07, 0.46, 0.013, { nu: 6, nv: 12 }), tm); const c = at(0, 0.475, 0.016); add(spine, ball(0.026), tm, c.x, c.y, c.z, { s: [1, 0.85, 0.6] }); }
  if (L.police) { const c = at(0.72, 0.33, 0.034); add(spine, memo('badge', () => new THREE.CylinderGeometry(0.03, 0.02, 0.012, 6)), gold(), c.x, c.y, c.z, { r: [Math.PI / 2, 0, 0] }); }
  if (top.chain) {
    const pts = []; for (let i = 0; i < 16; i++) { const th = (i / 16 - 0.5) * 2 * Math.PI, f = 0.5 + 0.5 * Math.cos(th); const up = jacket ? 0.056 : hoodie ? 0.042 : zip ? 0.04 : 0.02; pts.push(at(th * (1 - 0.35 * f * f), (hoodie ? 0.492 : 0.512) - (hoodie ? 0.142 : 0.162) * Math.pow(f, 3.1), lerp(up, (jacket ? 0.03 : 0.018) + 0.01, sm(0.3, 0.85, f)) + 0.004)); }
    add(spine, memo('chain5' + top.kind + D.key, () => stroke(pts, u => 0.0112 + 0.0013 * Math.sin(u * Math.PI * 2 * 44), { closed: true, n: 264, m: 7 })), gold());
    const c = at(0, 0.332, (jacket ? 0.03 : 0.018) + 0.014); add(spine, memo('pend2', () => new THREE.CylinderGeometry(0.034, 0.034, 0.014, 20)), gold(), c.x, c.y, c.z, { r: [Math.PI / 2, 0, 0] });
  }
  if (L.apron) {
    const ap = M(cloth(L.apron, { r: 0.95 })), as = M(cloth(tint(L.apron, 0.72))); ap.side = THREE.DoubleSide; const o0 = jacket ? 0.044 : 0.02;
    add(spine, patch(D, 'apron' + jacket, y => -0.55 - 0.55 * sm(0.2, 0.1, y), y => 0.55 + 0.55 * sm(0.2, 0.1, y), -0.3, 0.36, y => o0 + 0.035 * sm(0.02, -0.2, y), { nu: 26, nv: 20 }), ap);
    add(spine, patch(D, 'apband' + jacket, -Math.PI, Math.PI, 0.085, 0.115, o0 + 0.007, { loop: true, nu: 40, nv: 3 }), as); add(spine, patch(D, 'appock' + jacket, -0.42, 0.42, -0.06, 0.05, o0 + 0.014, { nu: 12, nv: 5 }), as);
    for (const s of [-1, 1]) add(spine, memo('aps' + s + jacket + D.key, () => stroke([at(s * 0.5, 0.345, o0 + 0.004), at(s * 0.62, 0.42, o0 + 0.012), at(s * 1.1, 0.5, o0 + 0.014), at(s * 2.2, 0.53, o0 + 0.008), at(s * 3.1, 0.52, o0 + 0.004)], () => 0.013, { n: 18, m: 7 })), as);
  }
  if (L.belt) {
    add(spine, patch(D, 'belt', -Math.PI, Math.PI, -0.07, 0.01, 0.024, { loop: true, nu: 40, nv: 4 }), M(plastic('#1a1412', 0.6))); const c = at(0, -0.03, 0.03);
    add(spine, memo('beltPlate', () => new RoundedBoxGeometry(0.17, 0.12, 0.03, 2, 0.015)), gold(), c.x, c.y, c.z); for (const sd of [-1, 1]) { const q = at(sd * 0.95, -0.03, 0.028); add(spine, memo('beltSide', () => new RoundedBoxGeometry(0.06, 0.07, 0.02, 2, 0.01)), gold(), q.x, q.y, q.z, { r: [0, -sd * 0.8, 0] }); }
  }
  if (L.gadget) {
    // the Dolphin Zero on a lanyard: a little orange gadget on the chest
    const om = M(plastic('#ff8a2a', 0.45)), sm2 = M(new THREE.MeshStandardMaterial({ color: 0x0a1a10, emissive: 0x3aff7a, emissiveIntensity: 0.6, roughness: 0.3 })), c = at(0, 0.27, 0.028);
    add(spine, memo('lany' + D.key, () => stroke([at(-2.4, 0.53, 0.02), at(-1.2, 0.5, 0.03), at(-0.5, 0.42, 0.028), at(-0.05, 0.3, 0.024), at(0.05, 0.3, 0.024), at(0.5, 0.42, 0.028), at(1.2, 0.5, 0.03), at(2.4, 0.53, 0.02)], () => 0.0075, { n: 40, m: 6 })), M(cloth('#ff8a2a')));
    add(spine, memo('dolph', () => new RoundedBoxGeometry(0.1, 0.06, 0.024, 2, 0.012)), om, c.x, c.y, c.z); add(spine, memo('dolphScr', () => new THREE.PlaneGeometry(0.042, 0.026)), sm2, c.x - 0.012, c.y + 0.004, c.z - 0.0135, { r: [0, Math.PI, 0] });
  }
  if (L.duck) { const c = at(0, 0.285, 0.05), y = M(plastic('#ffd21f', 0.22)), o = M(plastic('#ff7a1a', 0.3)), k = M(plastic('#141216', 0.2)), d = new THREE.Group(); d.position.set(c.x, c.y, c.z - 0.012); spine.add(d); add(d, ball(0.05), y, 0, 0, 0, { s: [1.05, 0.8, 0.85] }); add(d, ball(0.034), y, 0, 0.05, -0.014); add(d, ball(0.017), o, 0, 0.044, -0.048, { s: [1.3, 0.55, 1.1] }); for (const q of [-1, 1]) { add(d, ball(0.006), k, q * 0.017, 0.06, -0.043); add(d, ball(0.026), y, q * 0.047, 0.004, 0.004, { s: [0.5, 0.75, 1] }); } }
  if (L.backpack) {
    const bg = M(cloth('#2f4a6a')), bd = M(cloth('#1e2f44')), or = M(plastic('#ff8a2a', 0.5)), c = at(Math.PI, 0.22, zip && top.style === 'puffer' ? 0.05 : 0.02); add(spine, memo('bpk1', () => new RoundedBoxGeometry(0.3, 0.38, 0.15, 5, 0.055)), bg, 0, c.y, c.z + 0.075); add(spine, memo('bpk2', () => new RoundedBoxGeometry(0.23, 0.16, 0.06, 4, 0.025)), bd, 0, c.y - 0.075, c.z + 0.155); add(spine, memo('bpk3', () => new THREE.TorusGeometry(0.035, 0.009, 8, 16)), bd, 0, c.y + 0.2, c.z + 0.05); add(spine, memo('bpk4', () => new THREE.CapsuleGeometry(0.007, 0.15, 4, 8)), or, 0, c.y - 0.005, c.z + 0.185, { r: [0, 0, Math.PI / 2] }); add(spine, memo('bpk5', () => new RoundedBoxGeometry(0.1, 0.03, 0.01, 2, 0.004)), or, 0, c.y + 0.09, c.z + 0.151);
    for (const q of [-1, 1]) add(spine, memo('bps' + q + D.key + zip, () => stroke([at(q * 2.65, 0.4, 0.03), at(q * 1.9, 0.5, 0.032), at(q * 1.05, 0.5, 0.034), at(q * 0.78, 0.36, 0.034), at(q * 1.0, 0.2, 0.03), at(q * 1.7, 0.1, 0.028), at(q * 2.6, 0.08, 0.03)], () => 0.019, { n: 36, m: 8, flat: 0.55 })), bd);
  }
  if (L.sticks) { const up = jacket ? 0.058 : hoodie ? 0.044 : zip ? 0.046 : 0.02, p = [], n = 20; for (let i = 0; i < n; i++) { const th = (i / n - 0.5) * 2 * Math.PI, f = 0.5 + 0.5 * Math.cos(th); p.push(at(th * (1 - 0.3 * f * f), 0.512 - 0.075 * f ** 2, up)); } const q = p.slice(6, 15), r = [...p.slice(14), ...p.slice(0, 7)]; add(spine, memo('gsn1' + up + D.key, () => stroke(q, () => 0.0135, { n: 40, m: 8 })), M(stickMat('#ff3ad8'))); add(spine, memo('gsn2' + up + D.key, () => stroke(r, () => 0.0135, { n: 48, m: 8 })), M(stickMat('#3aff8a'))); }
  if (L.cartouche) { const c = at(0, 0.27, 0.036); add(spine, memo('cart', () => new RoundedBoxGeometry(0.04, 0.085, 0.014, 2, 0.013)), gold(), c.x, c.y, c.z); }

  // ---- arms: shoulder > upper > elbow > fore > wrist > hand ----
  const shoulders = [], elbows = [], wrists = [], tee = top.kind === 'tee', aB = Math.min(B, 1.35) * T, r0 = (tee ? 0.054 : 0.07) * aB, r1 = (tee ? 0.049 : 0.063) * aB, r2 = (tee ? 0.043 : 0.057) * aB;
  const handM = L.gloves ? M(cloth(L.gloves, { r: 0.6 })) : skin, armM = tee ? (top.under ? M(cloth(top.under)) : skin) : sleeveM, cuffM = tee ? null : dk;
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.215 * B, 0.43 * H, 0); spine.add(sh);
    if (tee) { add(sh, limb(0.074 * aB, 0.076 * aB, 0.1 * H, 20), topMat); add(sh, memo('slv' + aB.toFixed(3), () => new THREE.LatheGeometry([[0.001, -0.03], [0.07 * aB, -0.03], [0.083 * aB, -0.024], [0.083 * aB, 0.004], [0.075 * aB, 0.012]].map(p => new THREE.Vector2(...p)), 22)), dk, 0, -0.15 * H, 0); }
    if (L.stripes) for (const q of [-0.35, 0, 0.35]) add(sh, memo('stripe' + H, () => new THREE.CapsuleGeometry(0.006, 0.2 * H, 3, 6)), M(plastic('#f4f4f4', 0.8)), s * Math.cos(q) * r0 * 0.95, -0.14 * H, Math.sin(q) * r0 * 0.95);
    if (top.style === 'puffer') for (let i = 0; i < 3; i++) add(sh, memo('pfa' + r0.toFixed(3), () => { const g = new THREE.SphereGeometry(1, 20, 12); g.scale(r0 * 1.36, 0.062, r0 * 1.36); return g; }), topMat, 0, (-0.02 - i * 0.095) * H, 0);
    if (L.vest) for (const y of [-0.12]) add(sh, limb(r0 * 1.07, r1 * 1.1, 0.045 * H), M(new THREE.MeshStandardMaterial({ color: '#d4f22a', emissive: 0x9ac800, emissiveIntensity: 0.2 })), 0, y * H, 0);
    const el = new THREE.Group(); el.position.y = -0.28 * H; sh.add(el);
    if (top.style === 'puffer') for (let i = 0; i < 2; i++) add(el, memo('pfb' + r1.toFixed(3), () => { const g = new THREE.SphereGeometry(1, 20, 12); g.scale(r1 * 1.36, 0.062, r1 * 1.36); return g; }), topMat, 0, (-0.05 - i * 0.095) * H, 0);
    { const b = s > 0 ? 3 : 0; bones[b] = [sh, 0, 0, 0]; bones[b + 1] = [half(sh, -0.28 * H, el), 0, 0.28 * H, 0]; bones[b + 2] = [el, 0, 0.28 * H, 0]; bend(sh, tube(r0, r1, tee ? r2 * 0.86 : r2, 0.28 * H, (tee ? 0.275 : 0.26) * H, b, { k: tee ? 1 : 0 }), armM, V3(), 0.75 * H); }
    // the shoulder: fills the valley between the sleeve and the chest
    { const o = jacket ? 0.02 : top.style === 'puffer' ? 0.03 : 0; add(spine, memo('yoke', () => new THREE.SphereGeometry(1, 20, 16)), topMat, s * 0.158 * B, 0.427 * H, 0, { s: [0.1 * B, 0.067 * aB + o * 0.4, 0.062 * aB + o * 0.7], r: [0, 0, -s * 0.12] }); }
    if (cuffM) add(el, memo('cuff3' + aB.toFixed(3), () => new THREE.LatheGeometry([[0.001, -0.024], [r2 * 0.95, -0.024], [r2 * 1.13, -0.018], [r2 * 1.15, 0.018], [r2 * 1.03, 0.026], [r2 * 0.9, 0.028]].map(p => new THREE.Vector2(...p)), 20)), cuffM, 0, -0.262 * H, 0);
    const wr = new THREE.Group(); wr.position.y = -0.29 * H; el.add(wr);
    if (L.sticks) for (const [i, y] of [[0, -0.2], [1, -0.165]]) add(el, memo('gsw' + r2.toFixed(3), () => new THREE.TorusGeometry(r2 * 1.16, 0.013, 8, 26).rotateX(Math.PI / 2)), M(stickMat(s < 0 ? ['#3aff8a', '#ff3ad8'][i] : ['#2ad8ff', '#ffd83a'][i])), 0, y * H, 0);
    if (L.watch && s < 0) { const y = -0.225 * H; add(el, memo('wtb' + r2.toFixed(3), () => new THREE.TorusGeometry(r2 * 1.12, 0.017, 8, 26).rotateX(Math.PI / 2)), gold(), 0, y, 0); const q = 1.02 * r2, a = 0.7; for (const [k, h, m] of [[0.042, 0.02, gold()], [0.032, 0.026, M(plastic('#f6f2e4', 0.2))]]) add(el, memo('wtf' + k, () => new THREE.CylinderGeometry(k, k, h, 22).rotateX(Math.PI / 2)), m, -Math.sin(a) * q * 1.15, y, -Math.cos(a) * q * 1.15, { r: [0, a, 0] }); }
    // a mitten-shaped cartoon hand: one soft paddle, two finger creases, a thumb
    add(wr, memo('mitt', () => { const g = new THREE.SphereGeometry(1, 30, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), top = sm(0.35, 0.95, y), cr = (Math.exp(-(((z - 0.3) / 0.1) ** 2)) + Math.exp(-(((z + 0.3) / 0.1) ** 2))) * sm(0.05, -0.5, y); p.setXYZ(i, x * 0.04 * (1 - 0.24 * cr) * (1 + 0.1 * top), y * 0.068 - 0.045 + 0.006 * cr * sm(-0.6, -0.95, y), z * (0.05 + 0.006 * y) * (1 - 0.1 * top) - 0.004); } g.computeVertexNormals(); return weld(g); }), handM, 0, 0.004, 0);
    add(wr, memo('thumb2', () => new THREE.CapsuleGeometry(0.0175, 0.034, 5, 10)), handM, -s * 0.016, -0.034, -0.047, { r: [0.55, 0, -s * 0.25] });
    sh.rotation.z = s * 0.07; shoulders.push(sh); elbows.push(el); wrists.push(wr);
  }

  // ---- the cloak's collar and the armor (cloak.ts) ----
  const metal = {}, mk = (k, f) => metal[k] || (metal[k] = M(f())), puffed = top.style === 'puffer' ? 0.03 : jacket ? 0.02 : hoodie ? 0.012 : L.ember ? 0.012 : 0.004;
  function bench() { return { add, patch, stroke, at, D, M, memo, grid, spine, pelvis, hips, knees, ankles, shoulders, elbows, wrists, hg, H, B, rT, rK, rA, r0, r1, r2, cloth, Round: RoundedBoxGeometry, merge: mergeGeometries, steel: () => mk('steel', () => new THREE.MeshStandardMaterial({ color: '#3a3431', metalness: 0.62, roughness: 0.44 })), bronze: () => mk('bronze', () => new THREE.MeshStandardMaterial({ color: '#8f6236', metalness: 0.8, roughness: 0.36 })), ember: () => mk('ember', () => new THREE.MeshStandardMaterial({ color: '#ff5a18', emissive: 0xff3c08, emissiveIntensity: 2.4, roughness: 0.5 })), leather: () => mk('leather', () => cloth('#2a1e18', { r: 0.6 })) }; }
  if (L.ember) emberArmor(bench()); if (L.cloak) mantle(bench(), puffed);

  // ---- neck + head ----
  add(spine, memo('neck5' + D.key, () => new THREE.CylinderGeometry(0.07, 0.078 * Math.min(B, 1.25), 0.2, 20)), neckM, 0, 0.575 * H, 0.004);
  const neck = new THREE.Group(); neck.position.set(0, 0.63 * H, 0.01); spine.add(neck);
  const R = 0.184, head = new THREE.Group(); head.position.set(0, Math.max(0.17 * H, 0.165), -0.012); head.scale.setScalar(1.3); neck.add(head);
  add(neck, ball(0.072), neckM, 0, 0, -0.006, { s: [1, 1.1, 1] });
  const P = { jaw: +L.jaw.toFixed(1), narrow: +L.narrow.toFixed(1), chin: Math.round(L.chin * 50) / 50 };
  hg = new THREE.Group(); hg.scale.setScalar(R); head.add(hg);
  add(hg, headGeo(P), skin);
  const hairC = L.hair || L.beard || '#2a2a2a', skinD = M(skinMat(mixC(L.skin, '#8a4a3a', 0.16))), dark = M(plastic('#2a1614', 0.7)), old = new THREE.Color(L.beard || L.hair || '#000').getHSL({}).l > 0.6 && !L.freckles && new THREE.Color(L.beard || L.hair || '#000').getHSL({}).s < 0.2 && H > 0.8;

  // eyes: big, white, close together, small pupils; heavy lids for the sleepy ones
  const white = M(new THREE.MeshPhysicalMaterial({ color: '#fbfaf4', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, emissive: 0x3a3a38, emissiveIntensity: 0.35 })), irisM = M(plastic(tint(L.iris, 1.25), 0.4)), pup = M(plastic('#0c0a0c', 0.25)), glint = M(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: 0xffffff, emissiveIntensity: 0.6 }));
  const lids = [], EX = 0.255, EY = 0.12, cover = lerp(0.07, 0.4, Math.max(0, Math.min(1, (L.lids - 0.28) / 0.22))), tilt = Math.asin(1 - 2 * cover), er = L.female ? 1.04 : 1;
  for (const s of [-1, 1]) {
    const c = on(P, s * 0.27, EY, -0.95), eye = new THREE.Group(); eye.position.set(s * EX, c.y, c.z + 0.035); eye.rotation.set(0.06, -s * 0.2, 0); eye.scale.set(0.262 * er, 0.3 * er, 0.165); hg.add(eye);
    add(eye, memo('eyeW', () => new THREE.SphereGeometry(1, 30, 22)), white);
    const look = V3(-s * 0.2, -0.1, -1).normalize(); for (const [r, mm, k] of [[0.34, irisM, 0.985], [0.19, pup, 1.03]]) add(eye, memo('disc' + r, () => { const g = new THREE.SphereGeometry(r, 20, 12); g.scale(1.1, 0.98, 0.22); return g; }), mm, look.x * k, look.y * k, look.z * k, { r: [-0.1, s * 0.2, 0] });
    add(eye, memo('glint2', () => new THREE.SphereGeometry(0.075, 10, 8)), glint, look.x + 0.1, look.y + 0.13, -1.06, { s: [1, 1, 0.4] });
    const lidG = new THREE.Group(); eye.add(lidG); lids.push(lidG); const zr = s * Math.max(-0.12, Math.min(0.3, -L.brows * 1.1)), lidM = skinD;
    const lg = new THREE.Group(); lg.rotation.set(tilt, 0, zr); lidG.add(lg);
    add(lg, memo('lidH', () => new THREE.SphereGeometry(1.075, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2)), lidM); add(lg, memo('lidE', () => { const g = new THREE.TorusGeometry(1.07, 0.034, 8, 40); g.rotateX(Math.PI / 2); return g; }), dark);
    if (L.female) for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + s * (0.55 + k * 0.32), x = -Math.cos(a) * -1.07 * s * s, q = V3(Math.sin(s * (0.5 + k * 0.32)) * 1.08, 0, -Math.cos(0.5 + k * 0.32) * 1.08); add(lg, memo('lash' + s + k, () => stroke([[q.x, 0, q.z], [q.x * 1.14, 0.1, q.z * 1.25], [q.x * 1.28, 0.3, q.z * 1.35]], u => 0.045 * (1 - u * 0.75), { n: 8, m: 6 })), dark); void x; }
    if (L.lids > 0.42) add(eye, memo('lowL', () => { const g = new THREE.SphereGeometry(1.05, 26, 8, 0, Math.PI * 2, Math.PI * 0.78, Math.PI * 0.22); return g; }), skinD, 0, 0, 0, { r: [-0.32, 0, 0] });
    if (old || L.lids > 0.44) { const b = [[0.08, -0.215], [0.27, -0.27], [0.45, -0.2]].map(([x, y]) => { const q = on(P, s * x, y, -0.95); return V3(q.x, q.y, q.z - 0.002); }); add(hg, memo('bag' + s + PK(P), () => stroke(b, u => 0.022 * Math.sin(Math.PI * (0.12 + 0.76 * u)), { n: 14, m: 8, flat: 0.55 })), M(skinMat(mixC(L.skin, '#7a3f38', 0.3)))); }
    // brows: one thick stroke each, set just above the eye
    const bc = M(cloth(tint(L.hair && L.hairStyle !== 'bald' ? L.hair : (L.beard || L.hair || '#3a2a1e'), old ? 0.95 : 0.8))), bl = L.brows, bd = L.cap && !top.hoodUp ? 0.062 : 0, pt = (x, y, z) => { const q = on(P, s * x, y - bd, -0.9); return V3(q.x, q.y, q.z - z); };
    if (!(L.cap && L.cap.bucket && !top.hoodUp && !L.helmet)) add(hg, memo(['brow', s, bl.toFixed(2), !!L.female, old, bd, PK(P)].join(), () => stroke([pt(0.07, 0.5 + bl * 0.42, 0.075), pt(0.28, 0.575 + bl * 0.1, 0.085), pt(0.5, 0.52 - bl * 0.3, 0.045)], u => (L.female ? 0.032 : old ? 0.06 : 0.052) * (1 - 0.35 * u), { n: 14, m: 8, flat: 0.7 })), bc);
  }
  // nose: a button (bigger for the big-nosed), ears, mouth
  const NS = L.nose * (L.female ? 0.8 : 1), nb = on(P, 0, -0.2, -1), nm = M(skinMat(mixC(L.skin, '#d0605a', 0.13)));
  if (!L.gasmask && !L.mask) add(hg, memo('nose3', () => new THREE.SphereGeometry(1, 22, 16)), nm, 0, nb.y, nb.z - 0.035 * NS, { s: [0.115 * NS, 0.098 * NS, 0.125 * NS] });
  if (NS > 1.2 && !L.gasmask && !L.mask) add(hg, memo('nose4', () => new THREE.SphereGeometry(1, 18, 12)), nm, 0, nb.y + 0.1, nb.z - 0.0, { s: [0.075 * NS, 0.14 * NS, 0.08 * NS] });
  if (!(L.hair && L.hairStyle === 'long' && !top.hoodUp && !L.helmet && !L.mask)) for (const s of [-1, 1]) { const e = on(P, s, 0.0, 0.06), eg = new THREE.Group(); eg.position.set(e.x + s * 0.02, e.y, e.z); eg.rotation.set(0, s * 0.35, s * 0.1); hg.add(eg); const q = 0.19 * L.ears; add(eg, memo('ear3', () => new THREE.SphereGeometry(1, 20, 14)), skin, 0, 0, 0, { s: [q * 0.42, q * 1.08, q * 0.72] }); add(eg, memo('ear4', () => new THREE.SphereGeometry(1, 16, 10)), skinD, s * q * 0.27, 0.01, -q * 0.12, { s: [q * 0.24, q * 0.68, q * 0.4] }); }
  const mp = (x, y, z = 0.012) => { const q = on(P, x, y, -Math.sqrt(Math.max(0.05, 1 - x * x - y * y))); return V3(q.x, q.y, q.z - z); }, MY = -0.52, w = L.mouth === 'smile' ? 0.27 : L.mouth === 'pout' ? (L.female ? 0.125 : 0.17) : 0.23, cv = { smile: 0.1, smirk: 0.02, pout: -0.045, flat: 0 }[L.mouth] ?? 0, cr = L.mouth === 'smirk' ? 0.11 : cv;
  const line = new THREE.Group(), open = new THREE.Group(), mc = mp(0, MY, 0); hg.add(line); hg.add(open); open.position.copy(mc); open.visible = false;
  if (L.female) { const lm = M(skinMat(mixC(L.skin, '#c0303e', 0.62))); for (const [y, r] of [[MY + 0.035, 0.036], [MY - 0.045, 0.045]]) add(line, memo(['flip', y, L.mouth, PK(P)].join(), () => stroke([mp(-0.15, MY + 0.02), mp(-0.06, y), mp(0.06, y), mp(0.15, MY + 0.02)], u => r * Math.sin(Math.PI * (0.12 + 0.76 * u)), { n: 14, m: 8, flat: 0.7 })), lm); }
  add(line, memo(['mline', L.mouth, !!L.female, PK(P)].join(), () => stroke([mp(-w, MY + cv, 0.02), mp(-w * 0.5, MY + cv * 0.25, 0.02), mp(0, MY, 0.02), mp(w * 0.5, MY + cr * 0.25, 0.02), mp(w, MY + cr, 0.02)], () => (L.female ? 0.015 : 0.024), { n: 20, m: 8, flat: 0.8 })), dark);
  add(open, memo('mo1', () => new THREE.SphereGeometry(1, 24, 16)), M(plastic('#4a0f14', 0.8)), 0, 0, 0.02, { s: [0.19, 0.13, 0.07] }); add(open, memo('mo2', () => new THREE.SphereGeometry(1, 18, 12)), M(plastic('#e0606a', 0.6)), 0, -0.065, -0.015, { s: [0.11, 0.05, 0.05] }); add(open, memo('mo3', () => new RoundedBoxGeometry(0.2, 0.045, 0.03, 2, 0.012)), M(plastic('#ffffff', 0.4)), 0, 0.075, -0.03);
  if (old) for (const y of [0.69, 0.76]) add(hg, memo('wr' + y + PK(P), () => stroke([mp(-0.2, y - 0.01, 0.0), mp(0, y + 0.012, 0.0), mp(0.2, y - 0.01, 0.0)], () => 0.014, { n: 10, m: 6 })), skinD);

  // ---- beards and mustaches ----
  const bald = L.hairStyle === 'bald', strand = c => M(hairMatT(c, 'strand')), long = L.longBeard || (old && L.beard);
  if (L.beard || L.goatee) {
    const bm = strand(L.beard || hairC), go = L.goatee && !L.beard, TOPS = table([[0, -0.33], [0.4, -0.33], [0.75, -0.42], [1.1, -0.28], [1.38, 0.06], [1.5, 0.12]]);
    const cut = (az, el) => Math.min(TOPS(az) - el, (1.52 - az) * 0.6, (Math.hypot(az / (L.mustache || L.beard ? 0.36 : 0.4), (el - MY) / 0.115) - 1) * 0.16);
    add(hg, go ? shell(P, 'goat', (az, el) => Math.min((0.36 - az) * 0.6, -0.62 - el), (az, el) => 0.09 + 0.12 * sm(-0.6, -0.95, el), { ws: 104, hs: 72, edge: 0.08 }) : shell(P, 'beard' + !!long, cut, (az, el, n) => 0.075 * lerp(0.45, 1, sm(1.5, 1.05, az)) + (long ? 0.42 : 0.1) * sm(-0.45, -1, el) * sm(1.4, 0.2, az) + 0.018 * Math.sin(n.x * 17) * Math.sin(el * 13 + n.x * 5), { ws: 104, hs: 72, edge: 0.13 }), bm);
  }
  if (L.mustache || L.beard) {
    const mm = strand(L.beard || hairC), big = (L.bulk || 1) > 1.3 || L.mustacheBig || (L.mustache && NS > 1.3), r = big ? 0.095 : L.beard ? 0.07 : 0.062, W = big ? 0.4 : 0.3;
    for (const s of [-1, 1]) add(hg, memo(['must', s, r, W, PK(P)].join(), () => stroke([mp(s * 0.01, -0.36, 0.05), mp(s * W * 0.45, -0.37, 0.05), mp(s * W * 0.85, -0.44 - (big ? 0.02 : 0), 0.035), mp(s * W * 1.08, -0.53 + (big ? 0.05 : 0), 0.015)], u => r * (1 - 0.62 * u * u), { n: 16, m: 10, flat: 0.72 })), mm);
  }

  // ---- hair ----
  const style = L.hairStyle, hmat = L.hair ? strand(L.hair) : null, under = !!L.helmet && !L.mask && L.hairStyle === 'long', covered = (!!L.helmet && !under) || !!L.mask, capOn = under || !!L.cap && !top.hoodUp && !L.helmet, clump = (az, el, n) => 0.022 * Math.sin(n.x * 12 + el * 7) * Math.sin(n.z * 11 - el * 5);
  if (hmat && !covered) {
    const hl0 = (az, el) => el - HAIRLINE(az) - 0.022 * Math.sin(az * 13), hl = capOn ? (az, el) => Math.min(hl0(az, el), (az - 0.86) * 0.8) : hl0;   // under a cap there is no fringe to poke out in front
    // long hair is one piece: below the widest part of the head it leaves the head and hangs straight down, then turns in under itself
    const fall = (n, s, d) => { if (n.y > 0.12) return; if (n.y < -0.62) s.multiplyScalar(lerp(1, 0.84, sm(-0.62, -0.8, n.y))); const c = Math.hypot(n.x, n.z) || 1, dx = n.x / c, dz = n.z / c, th = Math.atan2(n.x, n.z), u = (0.12 - n.y) / 1.12, e = sm(0, 0.34, d), R0 = (capOn ? 1.05 : 1.12), low = lerp(-0.98, -1.27, sm(1.15, 1.75, Math.abs(Math.atan2(n.x, -n.z)))) - 0.05 * Math.cos(th * 9), k = Math.min(1, u / 0.8), q = Math.max(0, (u - 0.8) / 0.2), rr = (R0 * (1 - 0.07 * k * k) + 0.013 * Math.sin(th * 15) * sm(0, 0.3, u)) * (1 - 0.1 * sm(0, 0.15, q)) * (1 - sm(0.15, 1, q)), y = q > 0 ? lerp(low, -0.55, sm(0, 1, q)) : lerp(0.13, low, k); const e2 = e * sm(0.12, -0.14, n.y); s.x = lerp(s.x, dx * rr * 0.99, e2); s.z = lerp(s.z, dz * rr * 0.97 + 0.02 * sm(0, 0.4, u), e2); s.y = lerp(s.y, y, e); };
    if (top.hoodUp) { if (!bald) add(hg, capShell(P, 'hood', (az, el) => hl(az, el) + 0.02, (az, el, n) => 0.055 + 0.04 * Math.max(0, Math.sin(n.x * 9 + 1)) * sm(1, 0.2, az), {}), hmat); }
    else if (style === 'side' || (bald && H < 0.97)) add(hg, shell(P, 'side', (az, el) => Math.min(hl(az, el), 0.42 - el, (az - 1.12) * 0.7), (az, el, n) => 0.12 + clump(az, el, n), { edge: 0.2 }), hmat);
    else if (style === 'buzz') add(hg, capShell(P, 'buzz' + capOn, hl, () => 0.03, { edge: 0.05 }), hmat);
    else if (style === 'curly' && !capOn) {
      add(hg, capShell(P, 'curlb', hl, () => 0.08), hmat);
      add(hg, memo('curls' + PK(P), () => { const l = []; for (let i = 0; i < 120; i++) { const y = 1 - (i + 0.5) / 120 * 1.5, a = i * 2.39996, r = Math.sqrt(1 - y * y), n = V3(Math.cos(a) * r, y, Math.sin(a) * r), az = Math.abs(Math.atan2(n.x, -n.z)); if (hl(az, y) < 0.06) continue; const q = sculpt(n.x, n.y, n.z, P), g = new THREE.SphereGeometry(0.17 + 0.05 * Math.abs(Math.sin(i * 7.3)), 14, 10); g.rotateX(i * 1.7); g.rotateZ(i * 2.3); g.translate(q.x * 1.08, q.y * 1.08, q.z * 1.08); l.push(g); } return mergeGeometries(l); }), hmat);
    } else if (style === 'locs') {   // locs: ropes of hair from every part of the head but the face, longest at the back
      add(hg, capShell(P, 'locb' + capOn, hl, () => 0.05), hmat);
      add(hg, memo('locs' + capOn + PK(P), () => { const l = [], N = 54; for (let i = 0; i < N; i++) { const row = i % 3, th = lerp(0.74 + row * 0.05, 6.283 - 0.74 - row * 0.05, i / (N - 1)), sx = Math.sin(th), sz = -Math.cos(th), back = 0.5 - 0.5 * Math.cos(th), el = [0.34, 0.12, -0.1][row], ce = Math.sqrt(1 - el * el), j = Math.sin(i * 12.9) * 0.5 + 0.5, k = Math.sin(i * 7.7), a = on(P, sx * ce, el, sz * ce), low = lerp(-0.92, -1.72, sm(0.25, 1, back)) - 0.18 * j, R = 1.14 + 0.09 * (2 - row) + 0.03 * k; l.push(stroke([[a.x * 0.98, a.y, a.z * 0.98], [sx * R, a.y - 0.12, sz * R + 0.02], [sx * R * 1.02 + 0.03 * k, lerp(a.y, low, 0.5), sz * R * 1.03], [sx * R * 0.97, low, sz * R * 0.99 + 0.02 * k]], u => 0.078 * (1 + 0.1 * Math.sin(u * 40 + i)) * (1 - 0.3 * u * u), { n: 22, m: 8 })); } return mergeGeometries(l); }), hmat);
    } else if (style === 'long') {
      add(hg, shell(P, 'long' + capOn, (az, el) => az < 0.95 ? el - lerp(0.52, 0.42, az / 0.95) - 0.025 * Math.sin(az * 14) : el + lerp(-0.42, 1.3, sm(0.95, 1.2, az)), (az, el, n) => (capOn ? 0.06 : 0.13) + clump(az, el, n), { ws: 120, hs: 96, fall }), hmat);
    } else if (!bald) {
      add(hg, capShell(P, 'short' + capOn, hl, (az, el, n) => (capOn ? 0.05 : 0.1 + 0.07 * sm(0.4, 0.8, el) * sm(0.35, -0.75, n.z)) + clump(az, el, n) * (capOn ? 0.5 : 1.3)), hmat);
      if (!capOn) add(hg, memo('fringe' + PK(P), () => { const l = []; for (let i = 0; i < 7; i++) { const x = -0.5 + i * 0.16, a = on(P, x * 0.7, 0.86, -0.55), b = on(P, x * 0.9 + 0.03, 0.74, -0.75), c = on(P, x + 0.08, 0.56 - 0.05 * Math.sin(i * 2.1), -0.85); l.push(stroke([[a.x * 1.1, a.y * 1.1, a.z * 1.1], [b.x * 1.16, b.y * 1.15, b.z * 1.15], [c.x * 1.07, c.y * 1.05, c.z * 1.07]], u => 0.118 * (1 - 0.72 * u * u), { n: 14, m: 12, flat: 0.8 })); } return mergeGeometries(l); }), hmat);
    }
  }
  // ---- glasses ----
  if (L.glasses) {
    const dk2 = L.glasses !== 'clear', lens = M(new THREE.MeshPhysicalMaterial({ color: dk2 ? L.glasses : '#ffffff', roughness: 0.08, metalness: dk2 ? 0.2 : 0, transparent: !dk2, opacity: dk2 ? 1 : 0.16, clearcoat: 1, depthWrite: dk2 })), frame = M(plastic(dk2 ? '#141414' : '#2a2a2a', 0.35)), c = on(P, 0.27, EY, -0.95), gz = c.z - 0.165;
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 0.285, c.y - 0.005, gz + 0.01); g.rotation.y = -s * 0.16; hg.add(g);
      add(g, memo('lens3', () => new THREE.CylinderGeometry(0.29, 0.29, 0.02, 30)), lens, 0, 0, 0, { r: [Math.PI / 2, 0, 0], s: [0.98, 1, 1.02] }); add(g, memo('rim3', () => new THREE.TorusGeometry(0.292, 0.03, 10, 34)), frame, 0, 0, -0.004, { s: [0.98, 1.02, 1] });
      add(hg, memo('temp3' + s + PK(P), () => { const e = on(P, s, 0.1, 0.05); return stroke([[s * 0.565, c.y + 0.05, gz + 0.05], [s * 0.86, c.y + 0.06, gz + 0.34], [e.x + s * 0.045, e.y + 0.03, -0.28], [e.x + s * 0.045, e.y - 0.0, 0.1]], () => 0.026, { n: 14, m: 7 }); }), frame);
    }
    add(hg, memo('bridge3', () => new THREE.TorusGeometry(0.055, 0.024, 8, 14, Math.PI)), frame, 0, c.y + 0.02, gz - 0.02);
  }
  // ---- caps ----
  if (capOn && L.cap && !L.helmet) {
    const cm = M(cloth(L.cap.color, { r: 0.85 })), cd = M(cloth(tint(L.cap.color, 0.72))), topY = on(P, 0, 1, 0).y, dir = L.cap.back ? 1 : -1;
    const peak = (key, mat, len, y0, drop) => add(hg, memo(['peak', key, dir, len, y0, PK(P)].join(), () => grid(26, 16, (u, v) => { const a = lerp(-1.12, 1.12, u), up = v < 0.5, t = up ? v * 2 : (1 - v) * 2, el = y0, e = on(P, Math.sin(a) * Math.sqrt(1 - el * el), el, dir * Math.cos(a) * Math.sqrt(1 - el * el)), o = len * Math.pow(Math.max(0, Math.cos(a * 1.38)), 0.55) * t, y = e.y - drop * t * t - 0.09 * a * a * t + (up ? 0.022 : -0.022) * (t > 0.99 ? 0.2 : 1); return V3(e.x * 1.05 + Math.sin(a) * o * 0.35, y, e.z * 1.05 + dir * o); }, false, dir < 0)), mat);
    if (L.cap.top) {   // a top hat: brim, band, tall crown a little wider at the top
      add(hg, memo('tophat', () => new THREE.LatheGeometry([[0.9, 0.5], [1.55, 0.54], [1.6, 0.6], [1.5, 0.63], [1.0, 0.62], [0.97, 1.1], [1.06, 1.92], [1.02, 1.98], [0, 1.99]].map(p => new THREE.Vector2(...p)), 48)), cm, 0, -0.02, 0, { r: [-0.07, 0, 0.05] });
      add(hg, memo('topband', () => new THREE.CylinderGeometry(1.03, 1.05, 0.26, 48, 1, true)), M(cloth('#e0b040')), -0.038, 0.74, -0.053, { r: [-0.07, 0, 0.05] });
    } else if (L.cap.bucket) {
      add(hg, memo('bucket', () => new THREE.LatheGeometry([[0.98, 0.3], [1.5, 0.16], [1.53, 0.2], [1.12, 0.44], [1.08, 0.5], [0.98, 1.0], [0.86, 1.13], [0, 1.17]].map(p => new THREE.Vector2(...p)), 44)), cm, 0, 0.02, 0.0, { r: [-0.06, 0, 0] }); cm.side = THREE.DoubleSide; for (const [r, y] of [[1.3, 0.285], [1.42, 0.24]]) add(hg, memo('bkst' + r, () => new THREE.TorusGeometry(r, 0.012, 6, 44).rotateX(Math.PI / 2)), cd, 0, y + 0.02, -0.06 * y, { r: [-0.06, 0, 0] }); add(hg, memo('bkbd', () => new THREE.CylinderGeometry(1.085, 1.115, 0.12, 44, 1, true)), M(cloth('#3a5a3a')), 0, 0.55, -0.033, { r: [-0.06, 0, 0] });
    } else if (L.cap.tam) {   // a big knitted tam, every row another colour
      for (const [k, c] of [['#1c1a18', 0], ['#c8352a', 1], ['#f0c030', 2], ['#2c8a42', 3], ['#1c1a18', 4]].map(([c, k]) => [k, c])) { const R = [[1.03, 0.3], [1.2, 0.42], [1.36, 0.62], [1.36, 0.86], [1.14, 1.12], [0, 1.3]]; add(hg, memo('tam' + k, () => { const a = R[k], b = R[k + 1], P2 = []; for (let i = 0; i <= 6; i++) { const u = i / 6; P2.push(new THREE.Vector2(k === 4 ? 1.14 * Math.cos(u * 1.5708) : lerp(a[0], b[0], u) + 0.025 * Math.sin(u * 3.14), k === 4 ? 1.12 + 0.2 * Math.sin(u * 1.5708) : lerp(a[1], b[1], u))); } return new THREE.LatheGeometry(P2, 48); }), M(cloth(c, { r: 0.95 })), 0, -0.02, 0.12, { r: [0.2, 0, 0] }); }
    } else if (L.cap.beanie) {
      const h = (az, el, n) => el - (0.34 - 0.2 * n.z); add(hg, capShell(P, 'beanie', h, (az, el, n) => 0.12 + 0.03 * sm(0.7, 1, el) + 0.05 * sm(0.28, 0.22, h(az, el, n)) + 0.007 * Math.sin(Math.atan2(n.x, -n.z) * 42) * (el < 0.93 ? 1 : 0), { ws: 120, soft: 0.03 }), cm); add(hg, memo('pom2', () => new THREE.IcosahedronGeometry(0.19, 2)), cd, 0, topY * 1.15 + 0.1, 0.02);
    } else if (L.cap.police) {
      add(hg, memo('pcap', () => new THREE.LatheGeometry([[0.86, 0.42], [1.0, 0.44], [1.02, 0.66], [1.12, 0.8], [1.2, 0.92], [1.15, 1.02], [0.75, 1.13], [0, 1.16]].map(p => new THREE.Vector2(...p)), 44)), cm, 0, 0, -0.0, { s: [1, 1, 0.99], r: [-0.06, 0, 0] }); add(hg, memo('pband', () => new THREE.CylinderGeometry(1.034, 1.022, 0.2, 56, 1, true)), M(plastic('#14161e', 0.5)), 0, 0.55, -0.033, { r: [-0.06, 0, 0] }); peak('pol', M(plastic('#0e1016', 0.2)), 0.42, 0.55, 0.16); add(hg, memo('pbad', () => new THREE.CylinderGeometry(0.13, 0.09, 0.05, 6)), gold(), 0, 0.8, -1.1, { r: [Math.PI / 2 - 0.25, 0, 0] });
    } else if (L.cap.sailor) {
      add(hg, capShell(P, 'sailor', (az, el) => el - 0.42, () => 0.12), cm); add(hg, memo('sband', () => new THREE.LatheGeometry([[0.98, 0.36], [1.09, 0.36], [1.16, 0.72], [1.11, 0.74], [1.02, 0.5]].map(p => new THREE.Vector2(...p)), 44)), cm); add(hg, memo('sband2', () => new THREE.CylinderGeometry(1.128, 1.112, 0.07, 44, 1, true)), M(cloth('#1a2a5a')), 0, 0.44, 0); add(hg, ball(0.1), gold(), 0, 0.58, -1.14, { s: [1.2, 1.2, 0.4] });
    } else {
      cd.side = THREE.DoubleSide; const h = (az, el, n) => el - (0.415 - 0.18 * n.z); add(hg, capShell(P, 'cap' + dir, h, (az, el, n) => 0.1 + 0.016 * sm(0.2, 0.06, h(az, el, n)) - 0.01 * Math.exp(-((Math.sin(Math.atan2(n.x, -n.z) * 3) / 0.07) ** 2)) * sm(1, 0.9, el), { ws: 144, hs: 96, edge: 0.05 }), cm); add(hg, ball(0.06), cd, 0, topY * 1.1, 0, { s: [1, 0.5, 1] }); peak('cap', cd, 0.55, dir < 0 ? 0.6 : 0.26, 0.12);
    }
  }
  if (L.crown) {   // cut out of cardboard, painted by somebody in a hurry
    const cg = memo('crown', () => { const N = 60, P = [], I = [], U = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, z = 0.42 + 0.3 * Math.abs(((i / N * 9) % 1) * 2 - 1); for (const [y, r] of [[0, 1.0], [z, 1.07]]) { P.push(Math.sin(a) * r, y, -Math.cos(a) * r); U.push(i / N, y); } if (i < N) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; });
    const cm = M(new THREE.MeshStandardMaterial({ color: '#f6c22e', roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide })); add(hg, cg, cm, 0, 0.55, 0.04, { r: [-0.1, 0, 0.07] }); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.42; add(hg, ball(0.075), M(plastic(['#e0303a', '#3a8ae0', '#3ac06a'][i % 3], 0.2)), Math.sin(a) * 1.05, 0.77 + Math.sin(a) * -0.07, -Math.cos(a) * 1.05 + 0.02, { s: [1, 1, 0.6] }); }
  }
  if (L.phones) {
    const ph = M(plastic('#1c1e26', 0.35)), pd = M(cloth('#3a3e4a')), ac = M(new THREE.MeshStandardMaterial({ color: '#ff3a5a', emissive: 0xff2040, emissiveIntensity: 0.5 })); add(hg, memo('phb', () => new THREE.TorusGeometry(1.2, 0.075, 10, 40, Math.PI)), ph, 0, 0.12, 0.08); add(hg, memo('phb2', () => new THREE.TorusGeometry(1.13, 0.07, 10, 30, Math.PI * 0.5).rotateZ(Math.PI * 0.25)), pd, 0, 0.12, 0.08);
    for (const q of [-1, 1]) { add(hg, memo('phc', () => new THREE.CylinderGeometry(0.34, 0.36, 0.2, 28).rotateZ(Math.PI / 2)), ph, q * 1.18, 0.05, 0.08); add(hg, memo('phd', () => new THREE.TorusGeometry(0.27, 0.095, 10, 26).rotateY(Math.PI / 2)), pd, q * 1.06, 0.05, 0.08); add(hg, memo('phe', () => new THREE.TorusGeometry(0.2, 0.028, 8, 26).rotateY(Math.PI / 2)), ac, q * 1.285, 0.05, 0.08); }
  }
  if (L.bandana && !L.gasmask) {
    const bm = M(cloth(L.bandana)), wd = M(cloth('#f4ece0')); add(hg, shell(P, 'bandana', (az, el) => Math.min(-0.03 + 0.1 * Math.min(1, az / 1.6) - el, 1), (az, el) => 0.1 + 0.05 * sm(0.5, 0, az) * sm(-0.2, -0.7, el) + 0.012 * Math.sin(az * 9 + el * 5), { ws: 80 }), bm);
    for (let i = 0; i < 9; i++) for (const e of [-0.2, -0.42]) { if ((i === 4 && e > -0.3) || Math.abs(i - 4) > (top.hoodUp ? 2 : 3)) continue; const a = (i - 4) * 0.3 + (e < -0.3 ? 0.15 : 0), c = Math.sqrt(1 - e * e), q = on(P, Math.sin(a) * c, e, -Math.cos(a) * c); add(hg, ball(0.035), wd, q.x * 1.115, q.y * 1.115, q.z * (1.115 + 0.03 * sm(0.5, 0, Math.abs(a))), { s: [1, 1, 0.5] }); }
    if (!top.hoodUp) { const q = on(P, 0, 0.05, 1); for (const s of [-1, 1]) add(hg, memo('bdk' + s, () => new THREE.ConeGeometry(0.14, 0.42, 8)), bm, q.x + s * 0.14, q.y - 0.12, q.z + 0.12, { r: [0.35, 0, s * 0.6 + Math.PI], s: [1, 1, 0.4] }); }
  }
  if (L.helmet) {
    // racing helmet: a glossy shell with an opening, a soft edge round it, and a smoked visor you can see his face through
    const shellM = M(new THREE.MeshPhysicalMaterial({ color: L.helmet, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide })), rimM = M(plastic('#15171c', 0.6)), glass = M(new THREE.MeshPhysicalMaterial({ color: '#1c2a3a', roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.3, clearcoat: 1, depthWrite: false })), white = M(plastic('#f4f4f4', 0.3));
    const hp = (th, el, k) => { const c = Math.sqrt(Math.max(0, 1 - el * el)); return V3(Math.sin(th) * c * 1.24 * k, el * 1.24 * k + 0.02, -Math.cos(th) * c * 1.27 * k); }, W = 1.12, ez = a => 1 - 0.32 * Math.pow(Math.min(1, Math.abs(a) / W), 4), hi = a => 0.1 + 0.36 * ez(a), lo = a => 0.02 - 0.44 * ez(a);
    add(hg, memo('hma', () => grid(44, 30, (u, v) => hp(lerp(W, 2 * Math.PI - W, u), lerp(-0.92, 1, v), 1), false, true)), shellM);
    add(hg, memo('hmb', () => grid(30, 14, (u, v) => { const a = lerp(-W, W, u); return hp(a, lerp(hi(a), 1, v), 1); }, false, true)), shellM); add(hg, memo('hmc', () => grid(30, 10, (u, v) => { const a = lerp(-W, W, u); return hp(a, lerp(-0.92, lo(a), v), 1); }, false, true)), shellM);
    add(hg, memo('hmr', () => { const p = []; for (let i = 0; i <= 24; i++) { const a = lerp(-W, W, i / 24); p.push(hp(a, hi(a), 1.0)); } for (let i = 24; i >= 0; i--) { const a = lerp(-W, W, i / 24); p.push(hp(a, lo(a), 1.0)); } p.push(p[0].clone()); return stroke(p, () => 0.034, { n: 110, m: 7 }); }), rimM);
    add(hg, memo('hmv', () => grid(30, 8, (u, v) => { const a = lerp(-W, W, u); return hp(a, lerp(lo(a), hi(a), v), 1.012); }, false, true)), glass);
    add(hg, memo('hms', () => grid(26, [0, 0.01, 0.5, 0.99, 1], (u, v) => { const a = lerp(0.62, Math.PI + 0.9, u), r = v === 0 || v === 1 ? 0.98 : 1.012; return V3((v - 0.5) * 0.34, Math.sin(a) * 1.24 * r + 0.02, -Math.cos(a) * 1.27 * r); }, false, true)), white).material.side = THREE.DoubleSide;
    for (const q of [-1, 1]) add(hg, memo('hmk', () => new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20)), rimM, q * 1.17, 0.1, -0.44, { r: [0, q * 1.2 + (q < 0 ? Math.PI : 0), Math.PI / 2] }); add(hg, memo('hm4', () => new RoundedBoxGeometry(0.34, 0.08, 0.06, 2, 0.02)), rimM, 0, -0.74, -0.86, { r: [0.62, 0, 0] });
  }
  if (L.gasmask) {
    const rub = M(plastic('#1a1a1f', 0.75)), lensM = M(new THREE.MeshPhysicalMaterial({ color: '#3a6a70', roughness: 0.05, metalness: 0.3, clearcoat: 1 })), ring = M(plastic('#4a4a52', 0.35)), ey = on(P, 0.27, EY, -0.95);
    add(hg, shell(P, 'gmask', (az, el) => 1 - Math.hypot(az / 1.05, (el + 0.12) / 0.66), (az, el) => 0.09 + 0.1 * sm(0.7, 0, az) * sm(0.1, -0.4, el) * sm(-0.95, -0.5, el), { ws: 80 }), rub);
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.31, ey.y, ey.z - 0.14); g.rotation.y = -s * 0.22; hg.add(g); add(g, memo('gl1', () => new THREE.CylinderGeometry(0.25, 0.27, 0.14, 28)), lensM, 0, 0, 0, { r: [-Math.PI / 2, 0, 0] }); add(g, memo('gl2', () => new THREE.TorusGeometry(0.262, 0.045, 10, 30)), ring, 0, 0, -0.06); add(hg, memo('gfil' + s, () => new THREE.CylinderGeometry(0.21, 0.23, 0.24, 24)), ring, s * 0.42, -0.6, -0.88, { r: [Math.PI / 2 - 0.35, 0, s * 0.55] }); }
    add(hg, memo('gsn', () => new THREE.CylinderGeometry(0.15, 0.19, 0.16, 22)), ring, 0, -0.45, -1.16, { r: [Math.PI / 2, 0, 0] }); for (const y of [0.22, -0.2]) add(hg, memo('gstr' + y + PK(P), () => { const p = []; for (let i = 0; i <= 16; i++) { const a = lerp(0.95, 2 * Math.PI - 0.95, i / 16), q = on(P, Math.sin(a), y, -Math.cos(a)); p.push(V3(q.x * (bald || L.hairStyle === 'buzz' ? 1.03 : 1.09), q.y * 1.05 + (y > 0 ? 0.16 : 0) * Math.sin(Math.PI * i / 16), q.z * 1.12)); } return stroke(p, () => 0.04, { n: 40, m: 7 }); }), rub);
  }
  if (L.mask) { const mm = M(cloth(L.mask, { r: 0.95 })); add(hg, shell(P, 'balac', (az, el) => (Math.hypot(az / 0.78, (el - 0.14) / 0.36) - 1) * 0.4, (az, el) => 0.075 + 0.05 * Math.max(0, 1 - Math.abs(Math.hypot(az / 0.78, (el - 0.14) / 0.36) - 1.16) * 7), { ws: 96, hs: 72, soft: 0.03 }), mm); }
  if (top.hoodUp && top.rogue) rogueHood(bench()); else if (top.hoodUp) {
    // the hood: one piece from the rolled edge round the face to the point at the back; it runs down into the collar, so there is nothing to see through
    const hoodAt = (u, th, r) => { const a = u * Math.PI * 2 + Math.PI / 2, s = Math.sin(th), up = Math.sin(a), tip = sm(1.7, 2.6, th) * sm(-0.35, 0.85, up * s) * 0.17; return V3(Math.cos(a) * s * 1.1 * r, up * s * (up > 0 ? 1.13 : 1.12) * r + 0.03 + tip, -Math.cos(th) * (th > Math.PI / 2 ? 1.2 : 1.08) * r + 0.05 + tip * 0.6); };
    const T0 = 0.86, geo = memo('hood5', () => grid(56, 30, (u, v) => { if (v < 0.3) { const a = lerp(-0.35 * Math.PI, 1.05 * Math.PI, v / 0.3), q = hoodAt(u, T0 + 0.07, 1.05); const q2 = hoodAt(u, T0 + 0.07 - 0.075 * Math.sin(a), 1.05 - 0.07 * Math.cos(a) * -1 * -1); void q; return q2; } return hoodAt(u, lerp(T0 + 0.07, Math.PI, Math.pow((v - 0.3) / 0.7, 0.9)), 1.055 + 0.055 * (1 - (v - 0.3) / 0.7)); }, true, false)), inner = memo('hood6', () => grid(48, 16, (u, v) => hoodAt(u, lerp(T0 + 0.03, Math.PI, v), 1.0), true, true));
    hoodM.side = THREE.DoubleSide; add(hg, geo, hoodM); add(hg, inner, M(cloth(tint(tie ? '#7a5a8a' : hoodC, 0.5))));
  }
  if (L.gnome) { const gm = M(cloth(L.gnome)); add(hg, memo('gnomeHat', () => { const g = new THREE.LatheGeometry([[1.16, 0.32], [1.2, 0.4], [1.14, 0.5], [1.0, 0.8], [0.72, 1.35], [0.42, 1.95], [0.18, 2.4], [0, 2.52]].map(p => new THREE.Vector2(...p)), 36), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.max(0, p.getY(i) - 1) / 1.5; p.setZ(i, p.getZ(i) + k * k * 0.62); p.setY(i, p.getY(i) - k * k * 0.28); } g.computeVertexNormals(); return g; }), gm, 0, 0.02, 0.05, { r: [-0.12, 0, 0] }); add(hg, memo('gnomeBand', () => new THREE.TorusGeometry(1.185, 0.07, 12, 56).rotateX(Math.PI / 2)), M(plastic('#3a2616', 0.6)), 0, 0.43, 0.05, { r: [-0.12, 0, 0] }); }
  if (L.tusks) for (const s of [-1, 1]) add(hg, memo('tusk', () => { const g = new THREE.ConeGeometry(0.085, 0.42, 12); return g; }), M(plastic('#f4ead0', 0.4)), s * 0.3, -0.46, -0.98, { r: [-0.22, 0, -s * 0.16] });
  root.scale.setScalar(0.9 * (L.scale || 1));
  const B0 = bones.map(b => b[0]), inv = bones.map(b => new THREE.Matrix4().makeTranslation(b[1], b[2], b[3])); { const S = new THREE.Skeleton(B0, inv); for (const m of skel) m.bind(S, new THREE.Matrix4()); root.userData.skeleton = S; }
  // only the big shapes cast shadows (eyes, lids, brows and fingers would just cost draw calls)
  root.updateMatrixWorld(true);
  const tmp = new THREE.Vector3();
  root.traverse(o => { if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.getWorldScale(tmp); o.castShadow = o.isSkinnedMesh && o.parent !== spine ? true : o.geometry.boundingSphere.radius * Math.max(tmp.x, tmp.y, tmp.z) > 0.07; } });
  let coat = mats;
  if (!L.raw) {   // sixty pieces become a handful (fuse.ts). The mittens get a group of their own: pointing squeezes them
    for (const w of wrists) { const c = w.children[0]; if (!c?.isMesh) continue; const g = new THREE.Group(), m = c.material; w.remove(c); g.add(c); g.material = m; w.add(g); w.children.unshift(w.children.pop()); lids.push(g); }
    const mitts = lids.splice(2), f = fuse(root, mats, { bones: B0, inv, keep: [body, pelvis, spine, neck, head, ...hips, ...knees, ...ankles, ...shoulders, ...elbows, ...wrists, ...lids, ...mitts, open, line], hide: [open, line], tall: H * (L.scale || 1) });
    if (f) { root.userData.skeleton.dispose(); root.userData.skeleton = f.skeleton; coat = f.mats; if (!coat.includes(skin)) coat.push(skin); }
  }
  const cloak = L.cloak && !L.raw ? hangCloak(root, { B, H, at, spine, pelvis, hips, knees, ankles, shoulders, off: puffed, armored: !!L.ember }, coat) : null;
  return { cloak, mirror: !!L.mirror, root, body, pelvis, spine, hips, knees, ankles, shoulders, elbows, wrists, neck, head, lids, blinkA: tilt + 1.05, mats: coat, H, kind: 'human', hand: wrists[1], talk: { open, line } };
}

// ---------- dogs (Paris the chihuahua, street dogs) ----------
function makeDog(L) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mats = [], M = m => (mats.push(rimmed(m)), m);
  const pelt = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.82, sheen: 0.7, sheenRoughness: 0.55, sheenColor: tint(c, 1.4) }), fur = M(pelt(L.fur)), fur2 = M(pelt(L.fur2 || L.fur)), blk = M(new THREE.MeshPhysicalMaterial({ color: 0x120e10, roughness: 0.12, clearcoat: 1 }));
  const add = (p, geo, mat, x = 0, y = 0, z = 0, o = {}) => { if (mat.normalMap === fabricNormal) weave(geo); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r); m.castShadow = true; p.add(m); return m; };
  const s = L.chi ? 0.75 : 1.2, dm = (k, f) => memo('dog' + k, f), S3 = [s, s, s], ball = () => dm('ball', () => new THREE.SphereGeometry(1, 24, 18));
  // the trunk: deep chest, tucked belly, round rump. k = 1 the dog, 2 what he wears
  const trunk = (z0, z1, off) => grid(32, 24, (u, v) => { const q = lerp(z0, z1, v), t = (q + 0.235) / 0.48, a = u * Math.PI * 2, c = Math.cos(a), R = curve([[0, 0.02], [0.05, 0.066], [0.2, 0.116], [0.42, 0.112], [0.68, 0.098], [0.88, 0.1], [0.96, 0.07], [1, 0.02]], t) + off - (off && (v < 0.001 || v > 0.999) ? 0.02 : 0); return V3(Math.sin(a) * R * 0.95, c * R * (c < 0 ? 1 + 0.2 * (1 - t) : 1), q); }, true, false);
  const face = g => { const p = g.attributes.position, n = g.attributes.normal, k = 33 * 12 + 4; if (p.getX(k) * n.getX(k) + p.getY(k) * n.getY(k) < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.computeVertexNormals(); weld(g); } return g; };
  const spine = new THREE.Group(); spine.position.y = 0.32 * s; body.add(spine);
  add(spine, dm('trunk', () => face(trunk(-0.235, 0.245, 0))), fur, 0, 0, 0, { s: S3 });
  add(spine, ball(), fur2, 0, -0.052 * s, -0.05 * s, { s: [0.07 * s, 0.08 * s, 0.15 * s] });
  if (L.coat) { const c = M(cloth(L.coat)), cd = M(cloth(tint(L.coat, 0.75))); c.side = THREE.DoubleSide; add(spine, dm('coat', () => face(trunk(-0.11, 0.185, 0.013))), c, 0, 0, 0, { s: S3 }); for (const z of [-0.11, 0.185]) add(spine, dm('hem' + z, () => face(trunk(z - 0.011, z + 0.011, 0.018))), cd, 0, 0, 0, { s: S3 }); }
  const neck = new THREE.Group(); neck.position.set(0, 0.08 * s, -0.2 * s); spine.add(neck);
  const head = new THREE.Group(); neck.add(head);
  add(neck, dm('neck', () => limb(0.074, 0.092, 0.13)), fur, 0, 0.045 * s, -0.022 * s, { s: S3, r: [-0.55, 0, 0] });
  add(head, ball(), fur, 0, 0.06 * s, -0.04 * s, { s: [0.11 * s, 0.1045 * s, 0.11 * s] });
  add(head, dm('muz', () => { const g = new THREE.SphereGeometry(1, 24, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), w = lerp(1.15, 0.86, sm(0.6, -0.9, z)); p.setXYZ(i, p.getX(i) * 0.0495 * w, p.getY(i) * 0.0415 * w, z * 0.0745); } g.computeVertexNormals(); return weld(g); }), fur2, 0, 0.03 * s, -0.137 * s, { s: S3 });
  add(head, ball(), blk, 0, 0.052 * s, -0.203 * s, { s: [0.024 * s, 0.019 * s, 0.018 * s] });
  add(head, dm('grin', () => stroke([[-0.034, 0.024, -0.17], [-0.016, 0.012, -0.197], [0, 0.02, -0.207], [0.016, 0.012, -0.197], [0.034, 0.024, -0.17]], () => 0.0035, { n: 20, m: 6 })), blk, 0, 0, 0, { s: S3 });
  const wh = M(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: 0xffffff, emissiveIntensity: 0.6 }));
  for (const k of [-1, 1]) {
    add(head, ball(), blk, k * 0.05 * s, 0.09 * s, -0.12 * s, { s: [0.022 * s, 0.024 * s, 0.022 * s] }); add(head, ball(), wh, (k * 0.05 - 0.007) * s, 0.098 * s, -0.14 * s, { s: [0.006 * s, 0.006 * s, 0.004 * s] });
    const w = L.chi ? 0.06 : 0.042, h = L.chi ? 0.15 : 0.1, ear = q => dm('ear' + w + q, () => new THREE.LatheGeometry([[0.001, 0], [w * 0.95 * q, 0.0], [w * q, h * 0.12], [w * 0.8 * q, h * 0.45], [w * 0.4 * q, h * 0.8 * (0.5 + q / 2)], [w * 0.14 * q, h * 0.97 * (0.5 + q / 2)], [0.0005, h * (0.5 + q / 2)]].map(p => new THREE.Vector2(...p)), 20)), e = new THREE.Group(); e.position.set(k * 0.066 * s, 0.105 * s, -0.022 * s); e.rotation.set(0.1, 0, -k * (L.chi ? 0.5 : 0.28)); e.scale.setScalar(s); head.add(e);
    add(e, ear(1), fur, 0, 0, 0, { s: [1, 1, 0.55] }); add(e, ear(0.68), fur2, 0, 0.012, -w * 0.26, { s: [1, 1, 0.4] });
  }
  const legs = [];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const hip = new THREE.Group(); hip.position.set(x * 0.066 * s, 0.3 * s, z * 0.13 * s); body.add(hip); add(hip, dm('leg' + z, () => limb(z > 0 ? 0.058 : 0.047, 0.026, 0.245)), fur, 0, 0, 0, { s: S3 }); add(hip, ball(), fur, 0, -0.266 * s, -0.012 * s, { s: [0.034 * s, 0.026 * s, 0.045 * s] }); legs.push(hip); }
  const tail = new THREE.Group(); tail.position.set(0, 0.37 * s, 0.215 * s); body.add(tail);
  add(tail, dm('tail', () => stroke([[0, 0, -0.03], [0, 0.05, 0.03], [0, 0.12, 0.055], [0, 0.18, 0.04]], u => 0.025 * (1 - 0.45 * u), { n: 18, m: 12 })), fur, 0, 0, 0, { s: S3 });
  if (!L.raw) { const f = fuse(root, mats, { bones: [], inv: [], keep: null, tall: 0.5 * s }); if (f) { root.userData.skeleton = f.skeleton; mats.splice(0, mats.length, ...f.mats); } }
  return { root, body, spine, neck, head, legs, tail, mats, kind: 'dog', H: s };
}
