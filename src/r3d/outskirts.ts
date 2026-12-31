// @ts-nocheck
// The city beyond the map: when you stand on a roof or fly there's a neighbourhood out there, not a black hole.
// Three stock blocks of flats, instanced around the map in streets, with the map's own roads carrying on between them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { S_T } from './props';

const rnd = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let WTEX: any = null;
/** one bay of a facade: window with shutters and a balcony slab */
function winTex() {
  if (WTEX) return WTEX; const mk = (lit: boolean) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64, y = j * 64, on = rnd(i * 7 + j * 13 + 3) > 0.55;
      if (lit) { if (on) { g.fillStyle = rnd(i + j * 5) > 0.5 ? '#ffd9a0' : '#ffe9c8'; g.fillRect(x + 20, y + 14, 24, 32); } }
      else { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 14, y + 11, 38, 40); g.fillStyle = '#5c6a78'; g.fillRect(x + 20, y + 14, 24, 32); g.fillStyle = '#8ea0b0'; g.fillRect(x + 20, y + 14, 24, 9); g.fillStyle = on ? '#8a6a4c' : '#6e8272'; g.fillRect(x + 13, y + 13, 7, 34); g.fillRect(x + 44, y + 13, 7, 34); g.fillStyle = '#d8d2c8'; g.fillRect(x + 8, y + 50, 48, 4); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + 8, y + 54, 48, 4); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  return WTEX = { map: mk(false), lit: mk(true) };
}
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
/** walls (textured) and tops (plain) of one stock building, footprint W×D */
function stock(W: number, D: number, H: number) {
  const w = box(W, H, D, 0, 0.12, 0), uv = w.attributes.uv, nn = w.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const wide = Math.abs(nn.getZ(i)) > 0.5 ? W : D; uv.setXY(i, uv.getX(i) * Math.round(wide / 1.5) / 4, uv.getY(i) * Math.round(H / 2.25) / 4); }
  w.setIndex([...w.index.array].filter((_, i) => { const f = Math.floor(i / 6); return f !== 2 && f !== 3; }));   // no top or bottom
  const t = 0.16, y = H + 0.12, tops = [box(W, 0.02, D, 0, y, 0), box(W, 0.4, t, 0, y, D / 2 - t / 2), box(W, 0.4, t, 0, y, -D / 2 + t / 2), box(t, 0.4, D, W / 2 - t / 2, y, 0), box(t, 0.4, D, -W / 2 + t / 2, y, 0), box(1.9, 1.5, 1.6, W * 0.22, y, -D * 0.2), box(0.7, 0.55, 0.5, -W * 0.3, y, D * 0.18), box(0.7, 0.55, 0.5, -W * 0.3, y, -D * 0.1)];
  return { walls: w, tops: mergeGeometries(tops) };
}
/** north = no houses further up than this (the hills begin there) */
export function outskirts(def, Wm: number, Hm: number, winMats: any[], north = -1e9) {
  const G = new THREE.Group(), tx = winTex(), W = def.ground[0].length, H = def.ground.length, seed = def.ground.length * 31 + W;
  const mw = new THREE.MeshStandardMaterial({ map: tx.map, roughness: 0.9, emissiveMap: tx.lit, emissive: '#ffffff', emissiveIntensity: 0 }), mt = new THREE.MeshStandardMaterial({ roughness: 0.95 }), pm = new THREE.MeshStandardMaterial({ color: '#a8a49c', roughness: 0.95 }); winMats.push(mw);
  // roads that leave the map keep going
  const ways: number[][] = [], far = 70, edge = (n: number, at: (i: number) => string, push: (a: number, b: number) => void) => { let s = -1; for (let i = 0; i <= n; i++) { const r = i < n && at(i) === 'r'; if (r && s < 0) s = i; if (!r && s >= 0) { if (i - s < n * 0.6) push(s * S_T, i * S_T); s = -1; } } };
  edge(W, i => def.ground[0][i], (a, b) => ways.push([a, -far, b, 0])); edge(W, i => def.ground[H - 1][i], (a, b) => ways.push([a, Hm, b, Hm + far]));
  edge(H, i => def.ground[i][0], (a, b) => ways.push([-far, a, 0, b])); edge(H, i => def.ground[i][W - 1], (a, b) => ways.push([Wm, a, Wm + far, b]));
  const dash: any[] = []; for (const q of ways) { const v = q[3] - q[1] > q[2] - q[0], cx = (q[0] + q[2]) / 2, cz = (q[1] + q[3]) / 2, L = v ? q[3] - q[1] : q[2] - q[0]; for (let s = -L / 2 + 1; s < L / 2; s += 3) { const p = new THREE.PlaneGeometry(v ? 0.14 : 1.4, v ? 1.4 : 0.14); p.rotateX(-Math.PI / 2); p.translate(v ? cx : cx + s, 0.0, v ? cz + s : cz); dash.push(p); } }
  if (dash.length) G.add(new THREE.Mesh(mergeGeometries(dash), new THREE.MeshStandardMaterial({ color: '#cfcac0', roughness: 0.9 })));
  const kinds = [[7.5, 6, 4.5], [9, 6, 6.75], [6, 6, 6.75], [7.5, 6, 2.25]], put: any[][] = [[], [], [], []], pads: any[] = [];
  if (north > -1e9) for (let i = ways.length - 1; i >= 0; i--) if (ways[i][1] < -1) ways.splice(i, 1);
  const hit = (x0, z0, x1, z1) => z0 < north || (x1 > -1 && x0 < Wm + 1 && z1 > -1 && z0 < Hm + 4.5) || ways.some(q => x1 > q[0] - 0.9 && x0 < q[2] + 0.9 && z1 > q[1] - 0.9 && z0 < q[3] + 0.9);
  const wall = ['#e8dfd0', '#d9cbb4', '#e6d3c0', '#cfd4d2', '#e2c9a8', '#d8b8a0', '#efe9de', '#c8b8a4'], roof = ['#b8ab98', '#c4b7a4', '#a89c8c', '#bcae9e'];
  let n = 0; const lane = (z: number) => {   // one row of houses, shoulder to shoulder, a side street now and then
    for (let x = -60; x < Wm + 60;) { n++; const r = rnd(n + seed), south = z > Hm, k = south ? (r > 0.5 ? 3 : 0) : r < 0.35 ? 0 : r < 0.62 ? 1 : r < 0.85 ? 2 : 3, [w, d] = kinds[k];
      if (hit(x, z, x + w, z + d)) { x += 1.5; continue; } put[k].push([x + w / 2, z + d / 2, n]); pads.push([x + w / 2, z + d / 2, w + 1.6, d + 2.2]); x += w + (rnd(n * 3 + seed) > 0.72 ? 4.8 : 0.05); } };
  for (let z = -7.6; z > -62; z -= 10.4) lane(z); for (let z = 1; z < Hm - 4; z += 10.4) lane(z); for (let z = Hm + 5; z < Hm + 40; z += 10.4) lane(z);
  const M = new THREE.Matrix4(), c = new THREE.Color();
  // in patches, so that only what's near the picture is worked on
  const patch = (l: any[][]) => { const by = new Map(); for (const q of l) { const k = Math.floor(q[0] / 48) + ',' + Math.floor(q[1] / 48); (by.get(k) || by.set(k, []).get(k)).push(q); } return [...by.values()]; };
  kinds.forEach(([w, d, h], k) => { if (!put[k].length) return; const st = stock(w, d, h); for (const L of patch(put[k])) { const a = new THREE.InstancedMesh(st.walls, mw, L.length), b = new THREE.InstancedMesh(st.tops, mt, L.length);
    L.forEach(([x, z, q], i) => { M.makeTranslation(x, 0, z); a.setMatrixAt(i, M); b.setMatrixAt(i, M); a.setColorAt(i, c.set(wall[Math.floor(rnd(q * 5) * wall.length)])); b.setColorAt(i, c.set(roof[Math.floor(rnd(q * 9) * roof.length)])); });
    a.castShadow = b.castShadow = true; a.receiveShadow = b.receiveShadow = true; G.add(a, b); } });
  // a street that runs along the edge of the map gets a pavement on its far side (not an endless field of asphalt)
  const rim = (n: number, at: (i: number) => string, put: (a: number, b: number) => void) => { let s = -1; for (let i = 0; i <= n; i++) { const r = i < n && at(i) === 'r'; if (r && s < 0) s = i; if (!r && s >= 0) { if (i - s >= n * 0.6) put(s * S_T - 3, i * S_T + 3); s = -1; } } }, R = 60;
  if (north <= -1e9) rim(W, i => def.ground[0][i], (a, b) => pads.push([(a + b) / 2, -R / 2 - 0.05, b - a + 120, R])); rim(W, i => def.ground[H - 1][i], (a, b) => pads.push([(a + b) / 2, Hm + R / 2 + 0.05, b - a + 120, R]));
  rim(H, i => def.ground[i][0], (a, b) => pads.push([-R / 2 - 0.05, (a + b) / 2, R, b - a + 120])); rim(H, i => def.ground[i][W - 1], (a, b) => pads.push([Wm + R / 2 + 0.05, (a + b) / 2, R, b - a + 120]));
  if (pads.length) { const p = new THREE.InstancedMesh(box(1, 0.12, 1, 0, 0, 0), pm, pads.length); pads.forEach(([x, z, w, d], i) => { M.makeScale(w, 1, d); M.setPosition(x, 0, z); p.setMatrixAt(i, M); }); p.receiveShadow = true; G.add(p); }
  G.traverse(o => { if (o.isInstancedMesh) { o.computeBoundingSphere(); o.userData.keep = true; } });
  return G;
}
