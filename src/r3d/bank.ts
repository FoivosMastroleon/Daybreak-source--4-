// @ts-nocheck
// A lake doesn't have corners. Tiles do. This lays a strip of the same ground over the steps of a natural shore, along one soft line, and gives the water that line to foam at.
import * as THREE from 'three';
import { groundMaterial } from './surfaces';
import { S_T } from './wild';

const Q = 4, TH = 0.36, bare = () => { const c = document.createElement('canvas'); c.width = c.height = 2; return new THREE.CanvasTexture(c); };   // (the picture of the markings is black where there's water)
export function shoreline(def, W, H) {
  const w = W * Q + 1, h = H * Q + 1, land = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !'Xw'.includes(def.ground[y][x]), A = new Float32Array(w * h), B = new Float32Array(w * h), R = 6, G = Array.from({ length: R * 2 }, (_, i) => Math.exp(-(((i - R + 0.5) / 3.1) ** 2))), sum = G.reduce((a, b) => a + b, 0);
  const cell = new Uint8Array((w - 1) * (h - 1)); for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) cell[y * (w - 1) + x] = land(Math.floor(x / Q), Math.floor(y / Q)) ? 1 : 0; const c = (x, y) => cell[Math.max(0, Math.min(h - 2, y)) * (w - 1) + Math.max(0, Math.min(w - 2, x))];
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = 0; i < R * 2; i++) s += c(x + i - R, y) * G[i]; A[y * w + x] = s / sum; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = 0; i < R * 2; i++) s += A[Math.max(0, Math.min(h - 2, y + i - R)) * w + x] * G[i]; B[y * w + x] = s / sum + 0.05 * Math.sin(x * 0.37 + y * 0.21) * Math.sin(y * 0.43 - x * 0.17); }
  return { F: B, w, h, TH, Q };
}
export function bankMesh(def, W, H, s, KERB) {
  const { F, w } = s, U = S_T / Q, P = [], UV = [], I = [], SP = [], SI = [], y1 = KERB + 0.003, wet = (x, y) => def.ground[y][x] === 'X', add = (x, z) => { P.push(x * U, y1, z * U); UV.push(x / Q / W, 1 - z / Q / H); return P.length / 3 - 1; };
  for (let j = 0; j < H * Q; j++) for (let i = 0; i < W * Q; i++) { if (!wet(Math.floor(i / Q), Math.floor(j / Q))) continue; const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], f = C.map(([x, y]) => F[y * w + x] - TH); if (f.every(v => v <= 0)) continue; const poly = [], cut = [];
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4, a = f[k], b = f[n]; if (a > 0) poly.push(C[k]); if ((a > 0) !== (b > 0)) { const t = a / (a - b), q = [C[k][0] + (C[n][0] - C[k][0]) * t, C[k][1] + (C[n][1] - C[k][1]) * t]; poly.push(q); cut.push(q); } }
    const id = poly.map(q => add(q[0], q[1])); for (let k = 1; k < id.length - 1; k++) I.push(id[0], id[k + 1], id[k]);
    if (cut.length === 2) { const [a, b] = cut, gx = f[1] + f[2] - f[0] - f[3], gz = f[2] + f[3] - f[0] - f[1], l = Math.hypot(gx, gz) || 1, ox = -gx / l * 0.09, oz = -gz / l * 0.09, n = SP.length / 3; for (const q of [a, b]) { SP.push(q[0] * U, y1, q[1] * U, q[0] * U + ox, -0.3, q[1] * U + oz); } SI.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } }
  // the ground knows what it is by its tile: next to the shore the water tiles count as the land they lean on
  const G2 = def.ground.map(r => [...r]); for (let k = 0; k < 2; k++) { const was = G2.map(r => [...r]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (was[y][x] === 'X') for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const q = was[y + b]?.[x + a]; if (q && q !== 'X' && q !== 'w') { G2[y][x] = q; break; } } }
  const g = new THREE.Group(); if (!I.length) return g; const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); top.setIndex(I); top.computeVertexNormals(); const N = top.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); const m = new THREE.Mesh(top, groundMaterial({ ...def, ground: G2 }, W, H, bare(), { side: THREE.DoubleSide })); m.receiveShadow = true; g.add(m);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); sg.setIndex(SI); sg.computeVertexNormals(); const sk = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#5c4a30', roughness: 1, side: THREE.DoubleSide })); sk.receiveShadow = true; g.add(sk); return g;
}
