// @ts-nocheck
// What you win at the secret party (party.ts): the cloth of the mirror-ball suit and the little lights it throws on the ground, glow sticks, and the trail of the glowing skateboard.
// No real lamps in here: a lamp more or less means new shaders for the whole city. It's all pictures that are added on top, a few draws for each player who wears it.
import * as THREE from 'three';
import { memo, hash } from './wild';
/** how dark it is where you are (index.ts, every frame) */
export const DARK = { v: 0 };
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false };

// ------------------------------------------------------------------ the suit
const N = 32, TW = [];
/** small mirrors, every one tilted its own way: one picture for what they look like, and one for which of them catch the light just now. That one jumps, so they twinkle */
function tiles(lit) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), s = 512 / N; x.fillStyle = lit ? '#000' : '#15161c'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = hash(i, j, 3), h = hash(i, j, 9); if (lit) { if (k < 0.8) continue; x.fillStyle = h < 0.5 ? '#ffffff' : `hsl(${h * 720},100%,70%)`; } else { const v = Math.round(88 + 165 * k * k); x.fillStyle = h > 0.86 ? `hsl(${h * 2600},55%,${40 + k * 35}%)` : `rgb(${v},${v},${Math.min(255, v + 16)})`; } x.fillRect(i * s + 1, j * s + 1, s - 2, s - 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
/** u, v: how much of the picture fits round this piece, so that the mirrors are about the same size everywhere */
export function mirrorMat(u, v) {
  const [a, b] = memo('mir' + u + ',' + v, () => { const t = [memo('mirA', () => tiles(false)).clone(), memo('mirB', () => tiles(true)).clone()]; t.forEach(q => q.repeat.set(u, v)); TW.push(t[1]); return t; });
  return new THREE.MeshStandardMaterial({ map: a, emissiveMap: b, emissive: 0xffffff, emissiveIntensity: 1.15, metalness: 0.55, roughness: 0.28 });
}
export const stickMat = c => new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 1.9, roughness: 0.4 });
/** the lights on the ground: two rings of them, turning against each other */
function specks(k) {
  return memo('spk' + k, () => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), C = ['#ffffff', '#ff7ad8', '#7ae8ff', '#ffe07a', '#a88aff', '#ffffff'];
    for (let r = 0; r < 6; r++) { const R = 44 + r * 36, n = 6 + r * 4; for (let i = 0; i < n; i++) { if (hash(r, i, k) < 0.34) continue; const a = (i + hash(i, r, k + 1) * 0.6) / n * 6.2832, s = 4.2 + r * 0.95, f = 1 - Math.max(0, r - 3) * 0.28; x.save(); x.translate(256 + Math.cos(a) * R, 256 + Math.sin(a) * R); x.rotate(a); const g = x.createRadialGradient(0, 0, 0, 0, 0, s * 1.3); g.addColorStop(0, C[Math.floor(hash(i, r, k + 2) * 6)]); g.addColorStop(0.72, C[Math.floor(hash(i, r, k + 2) * 6)]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = f; x.fillStyle = g; x.fillRect(-s * (1 + r * 0.14), -s, s * (2 + r * 0.28), s * 2); x.restore(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
}
const flat = () => memo('spkG', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), lay = (tx, o = {}) => { const m = new THREE.Mesh(flat(), new THREE.MeshBasicMaterial({ ...ADD, map: tx, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, ...o })); m.renderOrder = 4; return m; };
function makeSpecks() { const g = new THREE.Group(); for (const k of [1, 2]) { const m = lay(specks(k)); m.scale.setScalar(k === 1 ? 8.4 : 6.2); g.add(m); } return g; }
let twAt = 0;
/** every frame, for everybody on the screen: y = the ground under him */
export function shine(it, scene, y, t) {
  if (!it.k.mirror) return; if (t - twAt > 0.11 || t < twAt) { twAt = t; const i = Math.floor(t / 0.11); for (const q of TW) q.offset.set(Math.floor(hash(i, 1) * N) / N, Math.floor(hash(i, 2) * N) / N); }
  const g = it.specks || (scene.add(it.specks = makeSpecks()), it.specks), vis = it.k.root.visible, [a, b] = g.children; g.visible = vis && DARK.v > 0.06; if (!g.visible) return; g.position.set(it.x, y + 0.13, it.z); a.rotation.y = t * 0.42; b.rotation.y = -t * 0.55; a.material.opacity = (0.62 + 0.2 * Math.sin(t * 5.1)) * DARK.v; b.material.opacity = (0.55 + 0.2 * Math.sin(t * 4.3 + 2)) * DARK.v;
}
export function shineOff(it, scene) { for (const k of ['specks', 'trail']) if (it[k]) { const g = it[k].mesh || it[k]; scene.remove(g); g.traverse(o => { o.material?.dispose(); if (k === 'trail') o.geometry?.dispose(); }); it[k] = null; } }

// ------------------------------------------------------------------ the trail of the board
const LEN = 44, LIFE = 0.95;
/** a ribbon on the ground, pink where he is and blue where he was. Points are kept as seen from the ribbon itself: over a border (index.ts, cross) everything in the picture is moved, and it goes along */
export function trail(it, scene, x, y, z, yaw, dt) {
  const T = it.trail || (it.trail = (() => { const g = new THREE.BufferGeometry(), P = new Float32Array(LEN * 6), C = new Float32Array(LEN * 6), I = []; for (let i = 0; i < LEN - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ ...ADD, vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); const h = lay(memo('haloT', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), r = q.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.4, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })); h.scale.set(1.9, 1, 2.5); m.add(h); return { mesh: m, h, l: [] }; })());
  const M = T.mesh, L = T.l, lx = x - M.position.x, lz = z - M.position.z, rx = Math.cos(yaw) * 0.12, rz = -Math.sin(yaw) * 0.12; for (const q of L) q.t += dt; while (L.length && L[L.length - 1].t > LIFE) L.pop();
  const f = L[0]; if (f && Math.hypot(f.x - lx, f.z - lz) > 4) L.length = 0;   // he was put somewhere else
  if (!L[1] || Math.hypot(L[1].x - lx, L[1].z - lz) > 0.16) { L.unshift({ x: lx, y, z: lz, rx, rz, t: 0 }); if (L.length > LEN) L.pop(); } else if (f) { f.x = lx; f.y = y; f.z = lz; f.rx = rx; f.rz = rz; f.t = 0; }
  const P = M.geometry.attributes.position, C = M.geometry.attributes.color, k = 0.4 + 0.6 * DARK.v; for (let i = 0; i < LEN; i++) { const q = L[Math.min(i, L.length - 1)], u = Math.min(1, q.t / LIFE), w = i < L.length ? 1 - u * 0.55 : 0, a = i < L.length - 1 ? (1 - u) ** 1.5 * k * 0.8 : 0; P.setXYZ(i * 2, q.x - q.rx * w, q.y + 0.035, q.z - q.rz * w); P.setXYZ(i * 2 + 1, q.x + q.rx * w, q.y + 0.035, q.z + q.rz * w); const r = a * (1 - u * 0.95), g = a * (0.16 + 0.75 * u), b = a; C.setXYZ(i * 2, r, g, b); C.setXYZ(i * 2 + 1, r, g, b); } P.needsUpdate = C.needsUpdate = true;
  const h = T.h; h.position.set(lx, y + 0.03, lz); h.rotation.y = yaw; h.material.color.setHSL((performance.now() / 6000) % 1, 0.9, 0.6); h.material.opacity = 0.25 + 0.6 * DARK.v;
}
/** one of everything, so that its shaders are there before the first time (index.ts, rehearse) */
export function glowSample(scene) { const it = {}; trail(it, scene, 0, 0, 0, 0, 0); const g = new THREE.Group(); scene.remove(it.trail.mesh); g.add(it.trail.mesh, makeSpecks()); return g; }
