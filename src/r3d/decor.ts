// @ts-nocheck
// Set dressing: things that make the streets feel lived in, scattered deterministically per map.
// Purely visual (no collisions), drawn with instanced meshes so hundreds of items stay cheap.
// Against building fronts: potted plants, wheelie bins, rubbish bags, crates. On the pavement: bollards by the kerb,
// litter, cigarette butts, fallen leaves. On buildings: AC units, drainpipes, roof parapets and TV aerials. Indoors: plants, bins.
import * as THREE from 'three';
import { T, GFX } from '../core';
import { facadeRows, doorTile, objSize, OBJ } from '../gfx';
import { S_T, S_P } from './props';
import { VS } from './world3d';
import { bagGeo } from './street';
import { groundInfo } from './surfaces';
import { canvasTex } from './props';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const H = (x: number, y: number, s: number) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

let EL = (x: number, z: number) => 0;
class Batch {
  items: { m: THREE.Matrix4; c?: THREE.Color }[] = [];
  constructor(public geo: THREE.BufferGeometry, public mat: THREE.Material | THREE.Material[], public shadow = true, public ground = true) {}
  add(x: number, y: number, z: number, o: { ry?: number; rx?: number; rz?: number; s?: number | [number, number, number]; c?: string } = {}) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0));
    const s = Array.isArray(o.s) ? new THREE.Vector3(...o.s) : new THREE.Vector3(o.s ?? 1, o.s ?? 1, o.s ?? 1);
    this.items.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y + (this.ground ? EL(x, z) : 0), z), q, s), c: o.c ? new THREE.Color(o.c) : undefined });
  }
  build(g: THREE.Group) {
    if (!this.items.length) return;
    // in blocks, so streets off the screen are skipped
    const by = new Map<string, any[]>(), all = this.items, tinted = all.some(i => i.c), P = new THREE.Vector3(); for (const it of all) { P.setFromMatrixPosition(it.m); const k = all.length < 60 ? '' : Math.floor(P.x / 18) + ',' + Math.floor(P.z / 18); (by.get(k) || by.set(k, []).get(k)!).push(it); }
    for (const items of by.values()) {
    const im = new THREE.InstancedMesh(this.geo, this.mat, items.length);
    items.forEach((it, i) => { im.setMatrixAt(i, it.m); if (tinted) im.setColorAt(i, it.c || new THREE.Color(1, 1, 1)); });
    im.castShadow = this.shadow; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.matrixAutoUpdate = false;
    g.add(im); }
  }
}
const M = (c: string, o: any = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.7, metalness: o.m ?? 0 });

const nx = (g: any) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; };
/** two-wheeled bin: tapered body with ribs, wheels and a handle (centre at the middle of the body) */
const wheelie = () => { const b = new THREE.BoxGeometry(0.56, 0.9, 0.6, 1, 4, 1), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.2 * (p.getY(i) / 0.9 + 0.5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } b.computeVertexNormals(); const a = [b]; for (const s of [-1, 1]) { const w = new THREE.CylinderGeometry(0.1, 0.1, 0.06, 14); w.rotateZ(Math.PI / 2); w.translate(s * 0.25, -0.4, -0.24); a.push(w as any); } const h = new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8); h.rotateZ(Math.PI / 2); h.translate(0, 0.4, -0.36); a.push(h as any); const r = new THREE.BoxGeometry(0.62, 0.05, 0.66); r.translate(0, 0.44, 0); a.push(r as any); return mergeGeometries(a.map(nx)); };
/** a leafy pot plant: many small folded leaves around a ball */
const leafy = (r: number) => { const a: any[] = [nx(new THREE.IcosahedronGeometry(r * 0.72, 1))]; for (let k = 0; k < 46; k++) { const u = H(k, 1, 7) * 1.7 - 0.7, th = k * 2.399, s = Math.sqrt(Math.max(0, 1 - u * u)), q = new THREE.PlaneGeometry(r * 0.62, r * 0.3, 2, 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (r * 0.31); p.setY(i, p.getY(i) * (1 - x * x * 0.85)); p.setZ(i, -Math.abs(p.getY(i)) * 0.5 - x * x * r * 0.08); } q.computeVertexNormals(); q.rotateY(Math.PI / 2 * 0); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(s * Math.cos(th), u + 0.35, s * Math.sin(th)).normalize())); q.translate(s * Math.cos(th) * r * 0.92, u * r * 0.92, s * Math.sin(th) * r * 0.92); a.push(nx(q)); } return mergeGeometries(a); };
/** a fallen leaf: pointed, folded along the middle, the tip curling up */
const fallen = () => { const P = [], N = [], I = [], pr = [[-1, 0, 0.25], [-0.35, 0.52, 0.1], [0.3, 0.44, 0], [1, 0, 0.35]]; for (const [x, w, y] of pr) { P.push(x * 0.06, y * 0.022, 0); N.push(0, 1, 0); if (w) for (const s of [-1, 1]) { P.push(x * 0.06, y * 0.022 + 0.016, s * w * 0.06); N.push(0, 0.92, -s * 0.35); } } I.push(0, 1, 2, 0, 3, 1, 1, 5, 2, 1, 4, 5, 1, 6, 4, 1, 3, 6, 4, 7, 5, 4, 6, 7); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
/** a stone: a few flat faces, sitting in the ground */
const stone = (v: number, det = 1) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, n = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i); const d = 0.86 + 0.2 * Math.sin(n.x * 2.6 + v * 2.1) * Math.cos(n.z * 2.2 + v) + 0.1 * Math.sin(n.y * 4 + v); p.setXYZ(i, n.x * d * 1.15, Math.max(-0.3, n.y * d * 0.72), n.z * d * 0.9); } const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
/** a broken twig with a side shoot */
const twig = () => { const a: any[] = []; for (const [x0, z0, x1, z1, r] of [[-0.16, 0, 0.0, 0.015, 0.0085], [0, 0.015, 0.15, -0.012, 0.006], [-0.02, 0.012, 0.07, 0.07, 0.0045]]) { const L = Math.hypot(x1 - x0, z1 - z0), c = new THREE.CylinderGeometry(r, r * 1.2, L, 5, 1); c.rotateZ(Math.PI / 2); c.rotateY(-Math.atan2(z1 - z0, x1 - x0)); c.translate((x0 + x1) / 2, r, (z0 + z1) / 2); a.push(nx(c)); } return mergeGeometries(a); };
/** an arching leaf for the bigger pots */
const blade = () => { const q = new THREE.PlaneGeometry(0.13, 0.95, 2, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 0.95 + 0.5; p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.82)) * 1.2); p.setZ(i, t * t * 0.28 - Math.abs(p.getX(i)) * 0.35); } q.computeVertexNormals(); return nx(q); };
const potG = (k: number) => new THREE.LatheGeometry([[0, -0.18], [0.14, -0.18], [0.185, 0.1], [0.21, 0.1], [0.215, 0.18], [0.18, 0.18], [0.17, 0.12], [0, 0.12]].map(([a, b]) => new THREE.Vector2(a * k, b * k)), 20);

export function buildDecor(world: any, el?: (x: number, z: number) => number): THREE.Group {
  EL = el || (() => 0);
  const reg = (x: number, z: number, r: number) => { (world.decor ||= []).push({ x: x / S_P, y: z / S_P, r }); }; if (world.decor) world.decor.length = 0;   // so people don't stand in them
  const def = world.def, Wt = world.w, Ht = world.h, g = new THREE.Group();
  const gch = (x: number, y: number) => x < 0 || y < 0 || x >= Wt || y >= Ht ? 'X' : def.ground[y][x];
  const objAt = new Set<string>();
  for (const o of def.objs) { const s = objSize(o); for (let j = -0; j < s.h; j++) for (let i = 0; i < s.w; i++) objAt.add((o.x + i) + ',' + (o.y + j)); }
  for (const v of world.vehicles) objAt.add(Math.floor(v.x / T) + ',' + Math.floor(v.y / T));
  const warp = new Set(def.warps.map((w: any) => w.x + ',' + w.y));
  const npcAt = new Set(def.npcs.map((n: any) => n.x + ',' + n.y));
  const cross = new Set<string>(); for (const c of def.crossings) for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) cross.add((c.x + i) + ',' + (c.y + j));
  const free = (x: number, y: number) => !world.solid[y * Wt + x] && !objAt.has(x + ',' + y) && !warp.has(x + ',' + y);
  // ---- batches ----
  const B = {
    pot: new Batch(potG(1), M('#c46a3c', { r: 0.8 })),
    potBig: new Batch(potG(1.4), M('#d8d2c4', { r: 0.6 })),
    leaves: new Batch(leafy(0.25), new THREE.MeshStandardMaterial({ color: '#4f8a3e', roughness: 0.85, side: THREE.DoubleSide })),
    palm: new Batch(blade(), new THREE.MeshStandardMaterial({ color: '#4a8a3a', roughness: 0.75, side: THREE.DoubleSide })),
    flower: new Batch(new THREE.IcosahedronGeometry(0.06, 0), M('#ffffff', { r: 0.6 }), false),
    bin: new Batch(wheelie(), M('#ffffff', { r: 0.5 })),
    binLid: new Batch(new THREE.BoxGeometry(0.62, 0.07, 0.68), M('#ffffff', { r: 0.5 })),
    bag: new Batch(bagGeo(), new THREE.MeshPhysicalMaterial({ color: '#23242a', roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 })),
    crate: new Batch(new THREE.BoxGeometry(0.45, 0.32, 0.38), M('#b8925a', { r: 0.85 })),
    box: new Batch(new THREE.BoxGeometry(0.5, 0.4, 0.45), M('#c8a878', { r: 0.95 })),
    can: new Batch(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), M('#ffffff', { r: 0.3, m: 0.7 }), false),
    paper: new Batch((() => { const g = new THREE.IcosahedronGeometry(0.055, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 60, y = p.getY(i) * 60, z = p.getZ(i) * 60, k = 0.74 + 0.3 * Math.abs(Math.sin(x * 1.7 + z) * Math.cos(y * 2.1 - x)) + 0.12 * Math.sin(z * 3.1 + y); p.setXYZ(i, p.getX(i) * k * 1.15, p.getY(i) * k * 0.75, p.getZ(i) * k); } g.computeVertexNormals(); return g; })(), M('#ffffff', { r: 0.98, flatShading: true }), false),   // crumpled, creased, walked on
    butt: new Batch(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 4), M('#f0e0c8'), false),
    leaf: new Batch(fallen(), new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide }), false),
    stoneA: new Batch(stone(0), M('#ffffff', { r: 0.9 })), stoneB: new Batch(stone(1.7), M('#ffffff', { r: 0.9 })), stoneC: new Batch(stone(3.9), M('#ffffff', { r: 0.9 })), peb: new Batch(stone(0.6, 0), M('#ffffff', { r: 0.9 }), false),
    twig: new Batch(twig(), M('#6b5138', { r: 0.95 }), false), cone: new Batch((() => { const q = new THREE.SphereGeometry(0.05, 8, 7), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * ((i + Math.floor(i / 9)) % 2); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 1.45, p.getZ(i) * k); } q.computeVertexNormals(); return q; })(), M('#7a5434', { r: 0.95 }), false),
    grate: new Batch(new THREE.BoxGeometry(0.62, 0.03, 0.26), [0, 1, 2, 3, 4, 5].map(i => i === 2 ? new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.6, map: canvasTex(128, 56, (c, w, h) => { c.fillStyle = '#6d6f72'; c.fillRect(0, 0, w, h); c.fillStyle = '#0b0b0d'; for (let k = 0; k < 9; k++) { c.beginPath(); c.roundRect(9 + k * 12.6, 8, 7, h - 16, 3); c.fill(); } c.strokeStyle = '#8f9194'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); }) }) : M('#55575a', { r: 0.5, m: 0.6 })) as any, false),
    plate: new Batch(new THREE.BoxGeometry(0.5, 0.02, 0.5), [0, 1, 2, 3, 4, 5].map(i => i === 2 ? new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.55, map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#7d8084'; c.fillRect(0, 0, w, h); for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { c.save(); c.translate(13 + x * 11.4, 13 + y * 11.4); c.rotate((x + y) % 2 ? 0.8 : -0.8); c.fillStyle = '#a3a6aa'; c.fillRect(-4, -1.2, 8, 2.4); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-4, 1.2, 8, 1); c.restore(); } c.strokeStyle = '#3c3e42'; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = '#26282c'; for (const [a, b] of [[20, 64], [108, 64]]) { c.beginPath(); c.roundRect(a - 7, b - 3, 14, 6, 3); c.fill(); } }) }) : M('#4a4c50', { r: 0.5, m: 0.6 })) as any, false),
    stain: new Batch(new THREE.CircleGeometry(0.35, 14), new THREE.MeshStandardMaterial({ color: '#000000', transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.2 }), false),
    ac: new Batch(new THREE.BoxGeometry(0.75, 0.5, 0.28), M('#eceff2', { r: 0.4 }), true, false),
    acFan: new Batch(new THREE.CircleGeometry(0.17, 14), M('#3a3d44', { r: 0.6 }), false, false),
    pipe: new Batch(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), M('#8a8e96', { r: 0.5, m: 0.4 }), true, false),
    rim: new Batch(new THREE.BoxGeometry(1, 1, 1), M('#d8d0c0', { r: 0.8 }), true, false),
    aerial: new Batch(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), M('#3e434c', { r: 0.4, m: 0.6 }), true, false),
    dish: new Batch(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 3), M('#e8eaee', { r: 0.4 }), true, false),
  };
  // 3D balcony slabs and railings over the painted ones (apartment blocks and shops), and soft contact shading where walls meet the pavement
  const barsTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d')!; x.fillStyle = '#2c3037'; x.fillRect(0, 0, 128, 3); for (let i = 2; i < 128; i += 8) x.fillRect(i, 0, 2, 32); x.fillRect(0, 29, 128, 3); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); return t; })();
  const aoTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d')!; const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c); })();
  const B2 = {
    slab: new Batch(new THREE.BoxGeometry(1, 1, 1), M('#e6e0d4', { r: 0.8 }), true, false),
    rail: new Batch(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: barsTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }), true, false),
    ao: new Batch(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }), false, true),
  };
  Object.assign(B, B2);
  const BIN_C = ['#2f6a46', '#2f6a46', '#3a5aa8', '#6a6e76', '#c89a2a'], FLOWERS = ['#e0405a', '#f2c230', '#ffffff', '#c86ad8', '#f08a40'];
  const plant = (x: number, z: number, r: number) => { reg(x, z, r < 0.5 ? 2.2 : 3);
    if (r < 0.5) { B.pot.add(x, 0.18, z); B.leaves.add(x, 0.5, z, { s: 0.9 + r * 0.4 }); if (r < 0.25) for (let k = 0; k < 4; k++) B.flower.add(x + Math.cos(k * 1.7) * 0.18, 0.55 + (k % 2) * 0.1, z + Math.sin(k * 1.7) * 0.15, { c: FLOWERS[Math.floor(r * 40 + k) % FLOWERS.length] }); }
    else { B.potBig.add(x, 0.25, z); for (let k = 0; k < 5; k++) B.palm.add(x, 0.85, z, { rz: Math.cos(k * 1.26) * 0.5, rx: Math.sin(k * 1.26) * 0.5 }); }
  };
  const bags = (x: number, z: number, r: number) => { const n = 2 + Math.floor(r * 3); reg(x, z, 3.6); for (let k = 0; k < n; k++) { const a = k * 2.1 + r * 6; B.bag.add(x + Math.cos(a) * 0.22, 0.2 + (k > 2 ? 0.25 : 0), z + Math.sin(a) * 0.12, { s: [1, 0.85 + r * 0.3, 0.9], ry: a }); } };
  const bin = (x: number, z: number, r: number) => { reg(x, z, 3.2); const c = BIN_C[Math.floor(r * 50) % BIN_C.length]; B.bin.add(x, 0.5, z, { c, ry: (r - 0.5) * 0.3 }); B.binLid.add(x, 1.0, z, { c, ry: (r - 0.5) * 0.3, rx: r < 0.2 ? -0.5 : 0 }); if (r < 0.4) bags(x + 0.55, z + 0.05, r * 2); };
  if (!def.indoor) {
    // ---- along building fronts ----
    for (const b of def.blds) {
      const fy = b.y + b.h, face = fy * S_T, d = doorTile(b);
      for (let x = b.x; x < b.x + b.w; x++) {
        if (x === d.x || Math.abs(x - d.x) === 0) continue;
        if (!'sp'.includes(gch(x, fy)) || !free(x, fy) || npcAt.has(x + ',' + fy)) continue;
        const r = H(x, fy, 3); if (r > 0.42) continue;
        const px = (x + 0.25 + H(x, fy, 4) * 0.5) * S_T, pz = face + 0.32;
        const k = H(x, fy, 5);
        if (k < 0.38) plant(px, pz, H(x, fy, 6)); else if (k < 0.6) bin(px, pz + 0.02, H(x, fy, 7)); else if (k < 0.82) bags(px, pz, H(x, fy, 8));
        else { reg(px + 0.2, pz, 3.6); B.crate.add(px, 0.16, pz); B.crate.add(px + 0.05, 0.48, pz, { ry: 0.3 }); if (H(x, fy, 9) < 0.5) B.box.add(px + 0.5, 0.2, pz, { ry: -0.2 }); }
      }
      const f = facadeRows(b), Hb = f * T * S_P * VS, floorH = T * S_P * VS, x0 = b.x * S_T, x1 = (b.x + b.w) * S_T, z0 = b.y * S_T;
      B2.ao.add((x0 + x1) / 2, 0.012, face + 0.45, { rx: -Math.PI / 2, s: [x1 - x0, 0.9, 1] });
      B2.ao.add(x0 - 0.3, 0.012, (z0 + face) / 2, { rx: -Math.PI / 2, rz: -Math.PI / 2, s: [face - z0, 0.6, 1] });
      B2.ao.add(x1 + 0.3, 0.012, (z0 + face) / 2, { rx: -Math.PI / 2, rz: Math.PI / 2, s: [face - z0, 0.6, 1] });
      if (GFX !== 'cur') continue;   // the detailed buildings bring their own (buildings.ts)
      // facade: AC units, drainpipes; roof: parapet rim, aerials
      for (let row = 0; row < f - 1; row++) for (let i = 0; i < b.w; i++) {
        if (H(b.x + i, row, 21) > 0.22) continue;
        const ax = (b.x + i + (H(i, row, 22) < 0.5 ? 0.18 : 0.82)) * S_T, ay = Hb - (row + 0.82) * floorH;
        B.ac.add(ax, ay, face + 0.15); B.acFan.add(ax + 0.12, ay, face + 0.295);
      }
      if (b.kind === 'apt' || b.kind === 'shop') for (let row = 0; row < f - 1; row++) {
        const sy = Hb - (row * T + 13.4) * S_P * VS, ry = Hb - (row * T + 9.4) * S_P * VS, wdt = x1 - x0 - 0.1;
        B2.slab.add((x0 + x1) / 2, sy, face + 0.28, { s: [wdt, 0.12, 0.56] });
        B2.rail.add((x0 + x1) / 2, (sy + 0.06 + ry) / 2, face + 0.54, { s: [wdt, ry - sy - 0.06, 1] });
      }
      if (H(b.x, b.y, 23) < 0.7) B.pipe.add(x0 + 0.12, Hb / 2, face + 0.06, { s: [1, Hb, 1] });
      if (H(b.x, b.y, 24) < 0.5) B.pipe.add(x1 - 0.12, Hb / 2, face + 0.06, { s: [1, Hb, 1] });
      if (b.kind !== 'house') {
        const w = x1 - x0, dpt = (b.h) * S_T, rh = 0.3, th = 0.18;
        B.rim.add(x0 + w / 2, Hb + rh / 2, z0 + th / 2, { s: [w, rh, th] }); B.rim.add(x0 + w / 2, Hb + rh / 2, face - th / 2, { s: [w, rh, th] });
        B.rim.add(x0 + th / 2, Hb + rh / 2, z0 + dpt / 2, { s: [th, rh, dpt] }); B.rim.add(x1 - th / 2, Hb + rh / 2, z0 + dpt / 2, { s: [th, rh, dpt] });
        if (b.kind === 'apt' && H(b.x, b.y, 25) < 0.6) { const axx = x1 - 0.8, azz = z0 + 0.8; B.aerial.add(axx, Hb + 1.0, azz, { s: [1, 2, 1] }); B.aerial.add(axx, Hb + 1.6, azz, { rz: Math.PI / 2, s: [1, 1.1, 1] }); B.aerial.add(axx, Hb + 1.3, azz, { rz: Math.PI / 2, s: [1, 0.8, 1] }); }
        if (H(b.x, b.y, 26) < 0.45) B.dish.add(x0 + 0.9, Hb + 0.35, z0 + (b.h - f) * 0.4 * S_T + 0.6, { rx: -1.0 });
      }
    }
    // ---- litter, stains, leaves ----
    const trees = def.objs.filter((o: any) => o.t === 'tree' || o.t === 'orange' || o.t === 'pine'), inf = groundInfo(def), wild = !!def.wild || def.mood === 'forest', GREY = ['#7f7768', '#6f685c', '#8d8375', '#625c52', '#948974', '#777063'], LEAVES = ['#b5762f', '#c99a3c', '#8d5f28', '#a8872f', '#9c4f26', '#7f8a3c'];
    const fallenAt = (lx: number, lz: number, k: number) => B.leaf.add(lx, 0.012, lz, { ry: k * 6.28, rx: (H(k * 999, 1, 5) - 0.5) * 0.5, s: 0.75 + H(k * 777, 2, 5) * 0.65, c: LEAVES[Math.floor(H(k * 555, 3, 5) * 6)] });
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
      const t = gch(x, y);
      if ('sprd.,'.includes(t) && !world.solid[y * Wt + x]) {
        const r = H(x, y, 40);
        if (r < (wild ? 0.012 : 0.055)) { const n = 1 + Math.floor(H(x, y, 41) * 3); for (let k = 0; k < n; k++) { const lx = (x + H(x, y, 42 + k)) * S_T, lz = (y + H(x, y, 50 + k)) * S_T, w = H(x, y, 60 + k);
          if (w < 0.35) B.can.add(lx, 0.035, lz, { rz: Math.PI / 2, ry: w * 20, c: ['#b8443c', '#4a74b0', '#d8d8d4', '#4a8a5c', '#d0a848'][Math.floor(w * 100) % 5] });
          else if (w < 0.55) B.paper.add(lx, 0.028, lz, { s: [1, 0.8, 1.2], ry: w * 90, c: ['#b9b2a2', '#c9c3b6', '#a89f8c', '#c2ae90'][Math.floor(w * 100) % 4] });
          else for (let q = 0; q < 3; q++) B.butt.add(lx + q * 0.07, 0.008, lz + (q % 2) * 0.05, { rz: Math.PI / 2, ry: q + w * 7 }); } }
        else if (r < 0.14 && t !== '.' && t !== ',' && t !== 'd' && t !== 'r') B.stain.add((x + 0.5) * S_T, 0.015, (y + 0.5) * S_T, { rx: -Math.PI / 2, s: 0.6 + H(x, y, 43) });
      }
    }
    // stones, sticks and leaves: thick where the ground says there's litter, along kerbs and walls, thin in the open
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
      const t = gch(x, y); if (!'d.,"spr'.includes(t)) continue; const h = (k: number) => H(x, y, k), at = (k: number) => [x + h(k), y + h(k + 100)] as [number, number], put = (b: Batch, X: number, Y: number, s: number, k: number, c: string) => b.add(X * S_T, s * 0.1, Y * S_T, { ry: h(k) * 6.28, s: [s, s * (0.75 + h(k + 1) * 0.4), s], c });
      if (t === 'd') { const cl = H(Math.floor(x / 2), Math.floor(y / 2), 200), n = Math.floor(h(201) * 5) + (cl < 0.22 ? 6 : 1); for (let k = 0; k < n; k++) { const [X, Y] = at(210 + k); if (inf.at(X, Y, 0) > 0.6) continue; const z = h(330 + k), s = z > 0.93 ? 0.13 + h(340) * 0.05 : 0.022 + z * z * 0.06; put(s < 0.055 ? B.peb : [B.stoneA, B.stoneB, B.stoneC][k % 3], X, Y, s, 350 + k, GREY[Math.floor(h(370 + k) * 6)]); } if (h(390) < 0.13) { const [X, Y] = at(391); B.twig.add(X * S_T, 0.004, Y * S_T, { ry: h(392) * 6.28, s: 0.8 + h(393) * 0.9 }); }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if ('sp'.includes(gch(x + dx, y + dy))) for (let k = 0; k < 7; k++) { const a = h(400 + k + dx * 7 + dy * 13), o = 0.44 + h(420 + k + dx * 3 + dy * 5) * 0.13; put(B.peb, x + 0.5 + dx * o + (dy ? a - 0.5 : 0), y + 0.5 + dy * o + (dx ? a - 0.5 : 0), 0.018 + a * a * 0.045, 440 + k, GREY[Math.floor(a * 6)]); } }
      else if (wild && '.,"'.includes(t) && h(450) < 0.2) { const [X, Y] = at(451), s = 0.08 + h(452) * 0.1; put(B.stoneB, X, Y, s, 453, GREY[Math.floor(h(454) * 6)]); put(B.stoneA, X + 0.1, Y + 0.05, s * 0.5, 455, GREY[Math.floor(h(456) * 6)]); }
      if (t === 'r' || t === 's' || t === 'p') { for (let k = 0; k < 3; k++) { const [X, Y] = at(470 + k), g2 = inf.at(X, Y, 2); if (h(480 + k) < g2 * 0.5) { for (let q = 0; q < 2; q++) fallenAt((X + (h(484 + k + q * 3) - 0.5) * 0.2) * S_T, (Y + (h(490 + k + q * 3) - 0.5) * 0.2) * S_T, h(500 + k * 2 + q)); } } }
      if (t === 'r' && !cross.has(x + ',' + y)) for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) if ('sp'.includes(gch(x + dx, y + dy)) && H(x + dx * 3, y + dy * 3, 520) < 0.075) { B.grate.add((x + 0.5 + dx * 0.385) * S_T, 0.004, (y + 0.5 + dy * 0.385) * S_T, { ry: dx ? Math.PI / 2 : 0 }); break; }
      if (t === 's' && h(530) < 0.03 && free(x, y)) B.plate.add((x + 0.5) * S_T, 0.0, (y + 0.5) * S_T);
    }
    for (const tr of trees) { const pine = tr.t === 'pine', n = pine ? 22 : 46; for (let k = 0; k < n; k++) { const a = H(tr.x, tr.y, 70 + k) * Math.PI * 2, d = 0.35 + Math.sqrt(H(tr.x, tr.y, 130 + k)) * 2.3, lx = (tr.x + 1) * S_T + Math.cos(a) * d, lz = (tr.y + 1) * S_T + Math.sin(a) * d, u = gch(Math.floor(lx / S_T), Math.floor(lz / S_T)); if (u === 'X' || u === 'W' || world.solid[Math.floor(lz / S_T) * Wt + Math.floor(lx / S_T)] && d > 1) continue; if (!pine) fallenAt(lx, lz, H(tr.x, tr.y, 190 + k)); else if (k < 6) B.cone.add(lx, 0.035, lz, { rz: 1.4, ry: a * 3, s: 0.8 + (k % 3) * 0.2 }); else if (k < 10) B.twig.add(lx, 0.004, lz, { ry: a * 5 }); } }
    for (const o of def.objs) if (o.t === 'bin' || o.t === 'dumpster') { const s = objSize(o); const bx = (o.x + s.w) * S_T + 0.25, bz = (o.y + 0.5) * S_T; const tx = o.x + s.w; if (free(tx, o.y) && gch(tx, o.y) !== 'r') bags(bx, bz, H(o.x, o.y, 80)); }
  } else {
    // ---- interiors: plants in free corners against the back wall, a bin by counters ----
    for (let y = 1; y < Ht - 1; y++) for (let x = 1; x < Wt - 1; x++) {
      if (gch(x, y) === 'W' || gch(x, y) === 'X' || !free(x, y) || npcAt.has(x + ',' + y)) continue;
      const wallN = gch(x, y - 1) === 'W', wallW = gch(x - 1, y) === 'W', wallE = gch(x + 1, y) === 'W';
      if (wallN && (wallW || wallE)) plant((x + (wallW ? 0.28 : 0.72)) * S_T, y * S_T + 0.3, H(x, y, 90) * 0.5);
    }
    for (const o of def.objs) if (o.t === 'counter' && H(o.x, o.y, 91) < 0.3) { const tx = o.x + (o.w || 1); if (tx < Wt && free(tx, o.y)) { B.bin.add(tx * S_T + 0.35, 0.3, (o.y + 0.5) * S_T, { s: [0.6, 0.6, 0.6], c: '#5a5e66' }); } }
  }
  for (const k in B) B[k].build(g);
  return g;
}
