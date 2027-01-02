// @ts-nocheck
// The skateboard under his feet (board.ts) and the Neptune Baths, where there's no water any more (skate.ts): the floor of the hall with the pool in it, the lifeguard's chair, the grille in the wall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { add, cyl, sph, std, memo, hash, glowSprite, live } from './wild';
import { relief } from '../relief';
import { shared } from './shared';
import { trail, shineOff } from './glow';
const S_T = 1.5;
// ------------------------------------------------------------------ the board
const UP = 0.125;   // how far his feet are off the ground
function deckGeo() {
  const g = new THREE.BoxGeometry(0.3, 0.035, 1.12, 4, 1, 22), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), a = Math.abs(z), k = Math.max(0, (a - 0.37) / 0.19), e = Math.max(0, (a - 0.4) / 0.16); p.setY(i, p.getY(i) + 0.085 * k * k + 0.012 * (p.getX(i) / 0.15) ** 2); p.setX(i, p.getX(i) * Math.sqrt(Math.max(0.04, 1 - e * e * 0.97))); }
  g.computeVertexNormals(); return g;
}
const DECK = ['#ff7a1f', '#2ad0c8', '#e83a8a', '#8a5aff', '#ff3ae0'];   // the last one glows (party.ts)
/** one board: black grip on top, a colour and a duck below, four wheels */
function makeBoard(v = 0) {
  const g = new THREE.Group(), q = new THREE.Group(); g.add(q); const under = memo('deckU' + v, () => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = DECK[v % 5]; x.fillRect(0, 0, 64, 256); x.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 3; i++) x.fillRect(0, 20 + i * 12, 64, 5); x.fillStyle = '#ffd83a'; x.beginPath(); x.ellipse(32, 140, 20, 15, 0, 0, 7); x.arc(42, 118, 11, 0, 7); x.fill(); x.fillStyle = '#e8501f'; x.fillRect(50, 116, 11, 6); x.fillStyle = '#1a1a1a'; x.fillRect(43, 113, 4, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, emissive: DECK[v % 5], emissiveIntensity: v === 4 ? 1.1 : 0.12 }); });
  const grip = std('#26262c', { r: 0.95 }), edge = v === 4 ? std('#ff8af0', { e: '#ff3ae0', ei: 2.4 }) : std('#d8a868', { r: 0.7 }), deck = new THREE.Mesh(memo('deckG', deckGeo), [edge, edge, grip, under, edge, edge]); deck.position.y = UP - 0.018; deck.castShadow = true; q.add(deck);
  const wh = memo('deckW', () => mergeGeometries([-1, 1].flatMap(z => [-1, 1].map(x => new THREE.CylinderGeometry(0.048, 0.048, 0.055, 12).rotateZ(Math.PI / 2).translate(x * 0.125, 0.048, z * 0.34))))), tr = memo('deckT', () => mergeGeometries([-1, 1].map(z => new THREE.BoxGeometry(0.2, 0.03, 0.06).translate(0, 0.06, z * 0.34)))); const w = new THREE.Mesh(wh, v === 4 ? std('#a8f4ff', { e: '#2ad8ff', ei: 2.2 }) : std('#f4ead0', { r: 0.5 })); w.castShadow = true; q.add(w, new THREE.Mesh(tr, std('#9aa0aa', { r: 0.35, m: 0.8 }))); g.userData.q = q; g.userData.v = v; return g;
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = u => u * u * (3 - 2 * u);
/** how he stands on it: sideways, and round to the front for as long as he's pushing. Called before he's placed */
export function stance(it, e, yaw, dt) {
  const on = !!e.skate; if (!on && !it.skK) return yaw; it.skK = on ? 1 : 0; if (it.st === undefined) it.st = 0; const want = !on ? 0 : e.pushT > 0.06 && !(e.jumpT > 0) ? -0.3 : -1.36; it.st += (want - it.st) * Math.min(1, dt * 11); return yaw + it.st;
}
/** after he's placed: the board where his feet are, the way it goes; his tricks; and the slope under both */
export function ride(it, e, yaw, dt, scene, el) {
  if (!e.skate) { rideOff(it, scene); it.A.push = 0; return; } const k = it.k.root;
  if (it.board && it.board.userData.v !== (e.deck || 0)) { scene.remove(it.board); it.board = null; }
  if (!it.board) { it.board = makeBoard(e.deck || 0); scene.add(it.board); it.by = yaw; } const b = it.board, q = b.userData.q, air = e.jumpT > 0; b.visible = k.visible;
  const d = wrap(yaw - it.by); it.by += d * Math.min(1, dt * 14); it.lean = (it.lean || 0) + (Math.max(-0.38, Math.min(0.38, air ? 0 : d * 1.5)) - (it.lean || 0)) * Math.min(1, dt * 7);
  // the slope: a little before him, a little behind him
  let pitch = 0; { const fx = -Math.sin(it.by), fz = -Math.cos(it.by), h = 0.42; if (!air) pitch = Math.atan2(el(it.x + fx * h, it.z + fz * h) - el(it.x - fx * h, it.z - fz * h), 2 * h); } it.pit = (it.pit || 0) + (pitch - (it.pit || 0)) * Math.min(1, dt * 13);
  let spin = 0, rollA = 0, pop = 0; if (e.flipT > 0) { const u = 1 - e.flipT / (e.flipD || 0.4); if (e.flipK === 2) spin = ease(u) * 6.2832; else { rollA = ease(Math.min(1, u * 1.08)) * 6.2832; pop = Math.sin(Math.min(1, u) * Math.PI) * 0.16; } }
  const nose = air ? 0.5 * Math.sin(Math.max(0, 1 - (1 - e.jumpT / (e.jumpDur || 0.5)) * 2.2) * Math.PI) : 0;   // he pops the tail: the nose comes up first
  b.position.copy(k.position); b.position.y -= pop; b.rotation.set(it.pit + nose, it.by + spin, 0, 'YXZ'); q.rotation.z = rollA - it.lean * 0.6; q.position.y = rollA ? UP * (1 - Math.cos(rollA)) : 0;
  k.position.y += UP + pop * 0.5; k.rotation.order = 'YXZ'; k.rotation.y = it.yaw + spin; { const s = it.st || 0; k.rotation.x = Math.cos(s) * (it.pit + nose * 0.2) * 0.55 + Math.sin(s) * it.lean * -0.5; k.rotation.z = Math.sin(s) * (it.pit + nose * 0.2) * -0.55 + Math.cos(s) * -it.lean * 0.5; }
  if (e.deck === 4 && b.visible) trail(it, scene, b.position.x, b.position.y, b.position.z, it.by, dt); else if (it.trail) shineOff({ trail: it.trail }, scene), it.trail = null;
  it.A.push = e.pushT > 0 && !air ? 1 - e.pushT / 0.5 : 0; it.A.stand = -(it.st || 0); it.A.trick = e.flipT > 0 ? Math.sin((1 - e.flipT / (e.flipD || 0.4)) * Math.PI) : 0;
}
/** he's off it: nothing of it stays on his bones */
export const boardSample = () => { const g = new THREE.Group(); g.add(makeBoard(0), makeBoard(4)); return g; };
export function rideOff(it, scene) { if (it.trail) { shineOff({ trail: it.trail }, scene); it.trail = null; } if (it.board) { scene.remove(it.board); it.board = null; } if (it.skK || it.lean) { it.skK = 0; it.st = it.lean = it.pit = 0; it.k.root.rotation.x = it.k.root.rotation.z = 0; } }

// ------------------------------------------------------------------ the hall: one floor, tiles and all, pushed down where the pool is
/** what it looks like from above: the deck, the blue tiles, the lanes, the numbers on the rim, and what people have painted there since 1998 */
function floorTex(def) {
  const K = 56, W = def.w * K, H = def.h * K, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), b = def.relief.bowl, R = (a, q = 0) => hash(a, q, 7); g.fillStyle = '#8f8676'; g.fillRect(0, 0, W, H);
  const t = K / 2; for (let y = 0; y < def.h * 2; y++) for (let x = 0; x < def.w * 2; x++) { const k = R(x, y); g.fillStyle = k > 0.985 ? '#a08a6a' : `hsl(${34 + k * 8}, ${16 + k * 6}%, ${62 + k * 9}%)`; g.fillRect(x * t + 1, y * t + 1, t - 2, t - 2); }
  const rr = (m, col, s = 0) => { g.beginPath(); g.roundRect((b.x - m) * K, (b.y - m) * K, (b.w + 2 * m) * K, (b.h + 2 * m) * K, (b.r + m) * K); if (s) { g.strokeStyle = col; g.lineWidth = s; g.stroke(); } else { g.fillStyle = col; g.fill(); } };
  rr(0.62, '#e8dfc8'); rr(0.55, '#2f6f9a', 5); rr(0, '#3a7f9c'); g.save(); g.beginPath(); g.roundRect(b.x * K, b.y * K, b.w * K, b.h * K, b.r * K); g.clip();
  const s = K / 4; for (let y = Math.floor(b.y * 4); y < (b.y + b.h) * 4; y++) for (let x = Math.floor(b.x * 4); x < (b.x + b.w) * 4; x++) { const k = R(x * 3, y * 5), deep = Math.max(0, Math.min(1, (x / 4 - b.x) / b.w)); g.fillStyle = `hsl(${192 + deep * 10 + k * 6}, ${44 + k * 10}%, ${66 - deep * 13 + k * 8}%)`; g.fillRect(x * s + 0.8, y * s + 0.8, s - 1.6, s - 1.6); }
  // the lanes, still there
  for (let i = 1; i < 4; i++) { const y = (b.y + b.h * i / 4) * K; g.fillStyle = 'rgba(24,52,92,0.78)'; g.fillRect((b.x + 2.4) * K, y - K * 0.13, (b.w - 4.8) * K, K * 0.26); for (const x of [b.x + 2.4, b.x + b.w - 2.4]) g.fillRect(x * K - K * 0.13, y - K * 0.5, K * 0.26, K); }
  // twenty-eight years of wheels
  g.lineCap = 'round'; for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(20,18,22,${0.05 + R(i, 1) * 0.14})`; g.lineWidth = 2 + R(i, 2) * 4; const x = (b.x + R(i, 3) * b.w) * K, y = (b.y + R(i, 4) * b.h) * K, a = R(i, 5) * 6.28, l = K * (1 + R(i, 6) * 3); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.9) * l * 1.6, y + Math.sin(a + 0.9) * l * 1.6); g.stroke(); }
  const word = (txt, x, y, size, rot, col, rim) => { g.save(); g.translate(x * K, y * K); g.rotate(rot); g.font = `900 ${size * K}px InterV, Inter, Arial Black, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = rim; g.lineWidth = size * K * 0.2; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); };
  word('THE DEEP END', b.x + b.w * 0.62, b.y + b.h * 0.37, 1.25, -0.07, '#ffd83a', '#1c1430'); word('DRY SINCE 98', b.x + b.w * 0.3, b.y + b.h * 0.64, 0.72, 0.06, '#ff5aa8', '#1c1430');
  // the duck
  { g.save(); g.translate((b.x + b.w * 0.78) * K, (b.y + b.h * 0.66) * K); const u = K * 0.95; g.fillStyle = '#1c1430'; g.beginPath(); g.ellipse(0, 0, u * 1.48, u * 1.0, 0, 0, 7); g.fill(); g.beginPath(); g.arc(u * 0.8, -u * 0.95, u * 0.82, 0, 7); g.fill(); g.fillStyle = '#ffd83a'; g.beginPath(); g.ellipse(0, 0, u * 1.34, u * 0.86, 0, 0, 7); g.fill(); g.beginPath(); g.arc(u * 0.8, -u * 0.95, u * 0.68, 0, 7); g.fill(); g.fillStyle = '#ff7a1f'; g.beginPath(); g.ellipse(u * 1.56, -u * 0.86, u * 0.4, u * 0.2, 0, 0, 7); g.fill(); g.fillStyle = '#1c1430'; g.fillRect(u * 0.62, -u * 1.24, u * 0.66, u * 0.24); g.fillStyle = '#f2b81f'; g.beginPath(); g.ellipse(-u * 0.25, u * 0.05, u * 0.62, u * 0.36, -0.2, 0, 7); g.fill(); g.restore(); }
  // the drain, and the brown ring round it
  { const x = (b.x + b.w * 0.55) * K, y = (b.y + b.h * 0.55) * K, q = g.createRadialGradient(x, y, 4, x, y, K * 1.3); q.addColorStop(0, 'rgba(70,46,24,0.6)'); q.addColorStop(1, 'rgba(70,46,24,0)'); g.fillStyle = q; g.fillRect(x - K * 2, y - K * 2, K * 4, K * 4); g.fillStyle = '#2a2c30'; g.beginPath(); g.arc(x, y, K * 0.3, 0, 7); g.fill(); g.strokeStyle = '#9aa0a8'; g.lineWidth = 3; g.stroke(); for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(x - K * 0.2, y + i * K * 0.09); g.lineTo(x + K * 0.2, y + i * K * 0.09); g.stroke(); } }
  g.restore();
  // the depth on the rim, in feet
  const num = (txt, x, y) => { g.fillStyle = '#f4f0e4'; g.fillRect((x - 0.5) * K, (y - 0.2) * K, K, K * 0.4); g.fillStyle = '#1f3f6a'; g.font = `800 ${K * 0.32}px InterV, Inter, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x * K, (y + 0.02) * K); }; for (const y of [b.y - 0.32, b.y + b.h + 0.32]) { num('4 FT', b.x + b.w * 0.2, y); num('7 FT', b.x + b.w * 0.5, y); num('9 FT', b.x + b.w * 0.82, y); }
  word('NO DIVING', b.x + b.w * 0.5, b.y + b.h + 1.25, 0.5, 0, '#c83a32', '#e8dfc8'); for (const r of def.relief.ramps || []) { g.fillStyle = '#b8824a'; g.fillRect(r.x * K, r.y * K, r.w * K, r.h * K); for (let i = 0; i < r.h * 3; i++) { g.fillStyle = `rgba(70,40,16,${0.12 + R(i, 9) * 0.2})`; g.fillRect(r.x * K, (r.y + i / 3) * K, r.w * K, 2); } g.fillStyle = '#ffd83a'; const e = r.dir === 'right' ? r.x + r.w - 0.14 : r.x; g.fillRect(e * K, r.y * K, K * 0.14, r.h * K); }
  const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q;
}
export function* poolFloor(def, out) {
  const st = 0.25, nx = Math.round(def.w * S_T / st) + 1, nz = Math.round(def.h * S_T / st) + 1, P = new Float32Array(nx * nz * 3), U = new Float32Array(nx * nz * 2), C = new Float32Array(nx * nz * 3), I = [];
  for (let j = 0; j < nz; j++) { if (j % 24 === 23) yield; for (let i = 0; i < nx; i++) { const k = j * nx + i, x = i * st, z = j * st, y = relief(def, x / S_T, z / S_T), l = y < 0 ? 1 + y * 0.13 : 1; P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; U[k * 2] = x / (def.w * S_T); U[k * 2 + 1] = 1 - z / (def.h * S_T); C[k * 3] = C[k * 3 + 1] = C[k * 3 + 2] = l; if (i && j) I.push(k - nx - 1, k - 1, k - nx, k - nx, k - 1, k); } }
  yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); yield;
  // the slopes read from above: lit from one side, darker on the other
  { const n = g.attributes.normal, L = new THREE.Vector3(-0.5, 0.7, 0.5).normalize(), v = new THREE.Vector3(), c = g.attributes.color; for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); if (v.y > 0.995) continue; const k = c.getX(i) * (0.66 + 0.48 * Math.max(0, v.dot(L))); c.setXYZ(i, k, k, k * 1.02); } }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: floorTex(def), vertexColors: true, roughness: 0.55, metalness: 0.02 })); m.receiveShadow = true; return m;
}
export function skateProp(o, g, out) {
  switch (o.t) {
    case 'lifechair': { const w = std('#f2efe6', { r: 0.6 }), r = std('#d8402a', { r: 0.6 }); for (const [x, z] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]]) add(g, cyl(0.04, 0.05, 1.75, 8), w, x, 0.87, z); add(g, memo('lcs', () => new THREE.BoxGeometry(1.0, 0.08, 0.86)), r, 0, 1.75, 0); add(g, memo('lcb', () => new THREE.BoxGeometry(1.0, 0.8, 0.07)), r, 0, 2.2, -0.4); for (let i = 0; i < 4; i++) add(g, memo('lcr', () => new THREE.BoxGeometry(0.84, 0.05, 0.05)), w, 0, 0.3 + i * 0.36, 0.38); const t = add(g, memo('lct', () => new THREE.TorusGeometry(0.27, 0.08, 10, 26)), std('#ff6a2a', { r: 0.5 }), 0.52, 1.25, 0.1, { r: [0, Math.PI / 2, 0] }); void t; return true; }
    case 'skvent': { const m = std('#8a9098', { r: 0.5, m: 0.5 }), d = std('#0c0d10', { r: 1 }); add(g, memo('svb', () => new THREE.BoxGeometry(1.25, 1.05, 0.14)), m, 0, 0.56, -0.64); add(g, memo('svh', () => new THREE.BoxGeometry(1.02, 0.84, 0.04)), d, 0, 0.55, -0.56); for (let i = 0; i < 5; i++) add(g, memo('svs', () => new THREE.BoxGeometry(1.04, 0.06, 0.05)), m, 0, 0.22 + i * 0.165, -0.53, { r: [0.5, 0, 0] }); duck(g, 0.42, 0.98, -0.5, 0.75); return true; }
    case 'duckbox': { const c = std(['#6f8a78', '#7a7f8a', '#8a7a5a'][(o.v || 0) % 3], { r: 0.6, m: 0.3 }); add(g, memo('dbb', () => new THREE.BoxGeometry(0.86, 1.15, 0.5)), c, 0, 0.6, 0); add(g, memo('dbt', () => new THREE.BoxGeometry(0.94, 0.07, 0.58)), std('#4a4e54', { r: 0.6 }), 0, 1.2, 0); add(g, memo('dbl', () => new THREE.BoxGeometry(0.02, 1.0, 0.01)), std('#2a2c30'), 0, 0.6, 0.255); duck(g, 0.02, 0.72, 0.27, 1); return true; }
  }
  return false;
}
/** the sticker */
function duck(g, x, y, z, k) {
  const m = memo('duckS', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#ffffff'; q.beginPath(); q.ellipse(56, 78, 50, 38, 0, 0, 7); q.arc(78, 42, 34, 0, 7); q.fill(); q.beginPath(); q.ellipse(110, 46, 18, 13, 0, 0, 7); q.fill(); q.fillStyle = '#ffd21f'; q.beginPath(); q.ellipse(56, 78, 43, 31, 0, 0, 7); q.fill(); q.beginPath(); q.arc(78, 42, 27, 0, 7); q.fill(); q.fillStyle = '#ff7a1f'; q.beginPath(); q.ellipse(109, 46, 14, 8, 0, 0, 7); q.fill(); q.fillStyle = '#14141c'; q.fillRect(72, 30, 30, 9); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, roughness: 0.5, emissive: 0xffc81f, emissiveMap: t, emissiveIntensity: 0.35 }); });
  add(g, memo('duckP', () => new THREE.PlaneGeometry(0.62, 0.62)), m, x, y, z, { s: [k, k, 1] });
}
