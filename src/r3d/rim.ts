// @ts-nocheck
// What lies round the whole city (near.ts joins the areas into one): blocks of flats in the south, west and east, wooded hills all along the north.
// Built once, in the city's own coordinates; index.ts moves it when you go from one area to the next.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { outskirts } from './outskirts';
import { surface } from './surfaces';
import { hash, S_T } from './wild';
import { GFX } from '../core';

/** areas = where every map lies (city().l), W, H = the sheet in tiles; wild = is this one a piece of country? */
export function* raiseRim(areas, W, H, maps) {
  const g = new THREE.Group(), winMats = [], U = S_T, Wm = W * U, Hm = H * U, A = [...areas.values()], land = A.filter(a => maps[a.id].wild || maps[a.id].mood === 'forest'), south = Math.max(...land.map(a => a.y + a.h)) * U, M4 = new THREE.Matrix4();
  // ---- the ground, a hair lower than the streets
  { const m = new THREE.MeshStandardMaterial({ color: GFX === 'cur' ? '#3c3c42' : '#8a8a92', roughness: 0.95 }); if (GFX !== 'cur') { const s = surface('asphalt'), a = s.map.clone(), b = s.normal.clone(); for (const t of [a, b]) { t.repeat.set((Wm + 400) / 6, (Hm + 200 - south) / 6); t.needsUpdate = true; } m.map = a; m.normalMap = b; } const p = new THREE.Mesh(new THREE.PlaneGeometry(Wm + 400, Hm + 200 - south), m); p.rotation.x = -Math.PI / 2; p.position.set(Wm / 2, -0.06, (south + Hm + 200) / 2); p.receiveShadow = true; g.add(p); }
  yield;
  // ---- hills
  const out = (x, z) => { let d = 1e9; for (const a of A) d = Math.min(d, Math.hypot(Math.max(a.x * U - x, 0, x - (a.x + a.w) * U), Math.max(a.y * U - z, 0, z - (a.y + a.h) * U))); return d; };
  const gates = []; for (const a of land) { const m = maps[a.id], at = (x, y) => m.ground[y]?.[x] === 'r'; if (a.x === 0) for (let y = 0; y < a.h; y++) if (at(0, y)) gates.push([-1, (a.y + y + 0.5) * U]); if (a.x + a.w === W) for (let y = 0; y < a.h; y++) if (at(a.w - 1, y)) gates.push([1, (a.y + y + 0.5) * U]); }
  const fl = areas.get('flats'), sand = x => fl ? Math.max(0, Math.min(1, (x - fl.x * U + 14) / 26)) : 0;   // green in the west, red rock in the east
  const mt = areas.get('mountain'), mx = mt ? (mt.x + mt.w / 2) * U : Wm / 2, pad = 64, B = [];
  const hgt = (x, z) => { const d = out(x, z); if (d <= 0) return -0.5; const k = Math.min(1, d / 26), s = Math.max(0, Math.min(1, (south - 3 - z) / 16)); let road = 1; for (const [side, gz] of gates) if (side < 0 ? x < 0 : x > Wm) road = Math.min(road, Math.max(0, Math.min(1, (Math.abs(z - gz) - 3.2) / 9)));
    const high = 26 * Math.max(0, 1 - Math.abs(x - mx) / 75) * Math.max(0, Math.min(1, (6 - z) / 14)); return 0.1 - 0.16 * (1 - road) - (z > south - 3 ? 0.1 : 0) + (k * k * (3 - 2 * k) * (13 + high * (0.75 + 0.5 * Math.sin(x * 0.17 + 1) * Math.sin(z * 0.13))) * (0.7 + 0.3 * Math.sin(x * 0.09) * Math.cos(z * 0.11))) * road * road * s * s * (3 - 2 * s); };
  { const cell = 3, c1 = new THREE.Color('#5a5a34'), c2 = new THREE.Color('#3c5230'), s1 = new THREE.Color('#c89a60'), s2 = new THREE.Color('#a8683e'), rock = new THREE.Color('#7e7c78'), snow = new THREE.Color('#f2f6fc'), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), memo = new Map(), h = (i, j) => { const k = i * 4096 + j; let v = memo.get(k); if (v === undefined) memo.set(k, v = hgt(-pad + i * cell, -pad + j * cell)); return v; };
    const nx = Math.ceil((Wm + pad * 2) / cell), nz = Math.ceil((south + pad) / cell), S = 22;
    for (let J = 0; J < nz; J += S) for (let I = 0; I < nx; I += S) { const P = [], C = [], T = [], w = Math.min(S, nx - I), d = Math.min(S, nz - J); let any = false;
      for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) { const y = h(I + i, J + j), x = -pad + (I + i) * cell, z = -pad + (J + j) * cell; P.push(x, y, z); const dry = sand(x), c = c1.clone().lerp(c2, hash(I + i, J + j)); if (dry > 0) c.lerp(s1.clone().lerp(s2, 0.5 + 0.5 * Math.sin(y * 1.9 + hash(I + i, J + j))), dry); if (y > 9 && dry < 0.5) c.lerp(rock, Math.min(1, (y - 9) / 6)).lerp(snow, Math.max(0, Math.min(1, (y - 17 - hash(I + i, J + j, 2) * 4) / 3))); C.push(c.r, c.g, c.b); }
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const x = -pad + (I + i + 0.5) * cell, z = -pad + (J + j + 0.5) * cell; if (out(x, z) <= 0 && [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => h(I + i + a, J + j + b) < -0.3)) continue; any = true; const q = j * (w + 1) + i; T.push(q, q + w + 1, q + 1, q + 1, q + w + 1, q + w + 2); }
      if (!any) continue; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(T); q.computeVertexNormals(); const t = new THREE.Mesh(q, mat); t.receiveShadow = true; g.add(t); yield; } }
  // the streets that leave the city go on for a bit
  for (const s of [-1, 1]) { const l = gates.filter(q => q[0] === s && q[1] < south - 7).map(q => q[1]); if (!l.length) continue; const a = Math.min(...l) - U / 2, b = Math.min(Math.max(...l) + U / 2, a + 5 * U), r = new THREE.Mesh(new THREE.PlaneGeometry(pad, b - a), new THREE.MeshStandardMaterial({ color: '#4c4e56', roughness: 0.95 })); r.rotation.x = -Math.PI / 2; r.position.set(s < 0 ? -pad / 2 : Wm + pad / 2, 0.0, (a + b) / 2); r.receiveShadow = true; g.add(r); }
  // the woods on them, in patches
  { const tree = mergeGeometries([0, 1, 2, 3].map(i => { const c = new THREE.ConeGeometry(1.35 - i * 0.28, 1.7 - i * 0.12, 9, 1); c.translate(0, 1.6 + i * 0.85, 0); const n = c.attributes.position, col = []; for (let k = 0; k < n.count; k++) { const v = 0.62 + 0.4 * ((n.getY(k) - 0.8) / 4); col.push(v, v, v); } c.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return c.toNonIndexed(); })), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), by = new Map(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 5200; i++) { const x = -44 + hash(i, 1) * (Wm + 88), z = -44 + hash(i, 2) * (south + 44); if (out(x, z) < 1.7) continue; const y = hgt(x, z); if (y > 15 || z > south - 4) continue; if (hash(i, 5) < sand(x)) continue; if (gates.some(([s, gz]) => (s < 0 ? x < 0 : x > Wm) && Math.abs(z - gz) < 3.8)) continue; const k = Math.floor((x + 60) / 40) + ',' + Math.floor((z + 60) / 40); (by.get(k) || by.set(k, []).get(k)).push([x, y, z, i]); }
    for (const l of by.values()) { const im = new THREE.InstancedMesh(tree, mat, l.length); l.forEach(([x, y, z, i], n) => { const s = 0.85 + hash(i, 7) * 0.6; M4.compose(new THREE.Vector3(x, y - 0.4, z), new THREE.Quaternion().setFromAxisAngle(up, i), new THREE.Vector3(s, s * (0.9 + hash(i, 8) * 0.35), s)); im.setMatrixAt(n, M4); im.setColorAt(n, col.setHSL(0.32 + hash(i, 9) * 0.07, 0.3, 0.2 + hash(i, 10) * 0.07)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.userData.keep = true; g.add(im); } }
  yield;
  // ---- the blocks of flats: the same ones as ever, round the whole sheet (none up in the hills)
  if (GFX !== 'cur') { const G = Array.from({ length: H }, () => Array(W).fill('.')); for (const a of A) { const m = maps[a.id]; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) if (a.y + y >= 0 && a.y + y < H) G[a.y + y][a.x + x] = m.ground[y][x]; } yield; g.add(outskirts({ ground: G }, Wm, Hm, winMats, south - 1)); }
  return { group: g, winMats };
}
