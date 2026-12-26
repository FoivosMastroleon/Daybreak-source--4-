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
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const H = (x: number, y: number, s: number) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

let EL = (x: number, z: number) => 0;
class Batch {
  items: { m: THREE.Matrix4; c?: THREE.Color }[] = [];
  constructor(public geo: THREE.BufferGeometry, public mat: THREE.Material, public shadow = true, public ground = true) {}
  add(x: number, y: number, z: number, o: { ry?: number; rx?: number; rz?: number; s?: number | [number, number, number]; c?: string } = {}) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0));
    const s = Array.isArray(o.s) ? new THREE.Vector3(...o.s) : new THREE.Vector3(o.s ?? 1, o.s ?? 1, o.s ?? 1);
    this.items.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y + (this.ground ? EL(x, z) : 0), z), q, s), c: o.c ? new THREE.Color(o.c) : undefined });
  }
  build(g: THREE.Group) {
    if (!this.items.length) return;
    const im = new THREE.InstancedMesh(this.geo, this.mat, this.items.length);
    this.items.forEach((it, i) => { im.setMatrixAt(i, it.m); if (it.c) im.setColorAt(i, it.c); });
    if (this.items.some(i => i.c)) { for (let i = 0; i < this.items.length; i++) if (!this.items[i].c) im.setColorAt(i, new THREE.Color(1, 1, 1)); }
    im.castShadow = this.shadow; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    g.add(im);
  }
}
const M = (c: string, o: any = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.7, metalness: o.m ?? 0 });

const nx = (g: any) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; };
/** two-wheeled bin: tapered body with ribs, wheels and a handle (centre at the middle of the body) */
const wheelie = () => { const b = new THREE.BoxGeometry(0.56, 0.9, 0.6, 1, 4, 1), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.2 * (p.getY(i) / 0.9 + 0.5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } b.computeVertexNormals(); const a = [b]; for (const s of [-1, 1]) { const w = new THREE.CylinderGeometry(0.1, 0.1, 0.06, 14); w.rotateZ(Math.PI / 2); w.translate(s * 0.25, -0.4, -0.24); a.push(w as any); } const h = new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8); h.rotateZ(Math.PI / 2); h.translate(0, 0.4, -0.36); a.push(h as any); const r = new THREE.BoxGeometry(0.62, 0.05, 0.66); r.translate(0, 0.44, 0); a.push(r as any); return mergeGeometries(a.map(nx)); };
/** a leafy pot plant: many small folded leaves around a ball */
const leafy = (r: number) => { const a: any[] = [nx(new THREE.IcosahedronGeometry(r * 0.72, 1))]; for (let k = 0; k < 46; k++) { const u = H(k, 1, 7) * 1.7 - 0.7, th = k * 2.399, s = Math.sqrt(Math.max(0, 1 - u * u)), q = new THREE.PlaneGeometry(r * 0.62, r * 0.3, 2, 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (r * 0.31); p.setY(i, p.getY(i) * (1 - x * x * 0.85)); p.setZ(i, -Math.abs(p.getY(i)) * 0.5 - x * x * r * 0.08); } q.computeVertexNormals(); q.rotateY(Math.PI / 2 * 0); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(s * Math.cos(th), u + 0.35, s * Math.sin(th)).normalize())); q.translate(s * Math.cos(th) * r * 0.92, u * r * 0.92, s * Math.sin(th) * r * 0.92); a.push(nx(q)); } return mergeGeometries(a); };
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
    bollard: new Batch(new THREE.CylinderGeometry(0.055, 0.065, 0.62, 8), M('#5a5e66', { r: 0.4, m: 0.5 })),
    bollardTop: new Batch(new THREE.SphereGeometry(0.065, 8, 6), M('#5a5e66', { r: 0.4, m: 0.5 }), false),
    can: new Batch(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), M('#ffffff', { r: 0.3, m: 0.7 }), false),
    paper: new Batch(new THREE.IcosahedronGeometry(0.07, 0), M('#f2f0ea', { r: 0.95 }), false),
    butt: new Batch(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 4), M('#f0e0c8'), false),
    leaf: new Batch(new THREE.PlaneGeometry(0.09, 0.06), new THREE.MeshStandardMaterial({ color: '#b07a3a', roughness: 0.9, side: THREE.DoubleSide }), false),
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
    // ---- kerbside bollards, litter, stains, leaves ----
    const trees = def.objs.filter((o: any) => o.t === 'tree' || o.t === 'orange');
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
      const t = gch(x, y);
      if ((t === 's' || t === 'p') && free(x, y) && !npcAt.has(x + ',' + y)) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (gch(x + dx, y + dy) !== 'r' || cross.has((x + dx) + ',' + (y + dy))) continue;
          if ((x + y) % 2 || H(x, y, 30 + dx * 3 + dy) > 0.5) continue;
          const bx = (x + 0.5 + dx * 0.42) * S_T, bz = (y + 0.5 + dy * 0.42) * S_T;
          reg(bx, bz, 0.7); B.bollard.add(bx, 0.31, bz); B.bollardTop.add(bx, 0.62, bz);
        }
      }
      if ('sprd.,'.includes(t) && !world.solid[y * Wt + x]) {
        const r = H(x, y, 40);
        if (r < 0.1) { const n = 1 + Math.floor(H(x, y, 41) * 3); for (let k = 0; k < n; k++) { const lx = (x + H(x, y, 42 + k)) * S_T, lz = (y + H(x, y, 50 + k)) * S_T, w = H(x, y, 60 + k);
          if (w < 0.35) B.can.add(lx, 0.035, lz, { rz: Math.PI / 2, ry: w * 20, c: ['#d82020', '#2a6ad8', '#e8e8e8', '#2a9a4a', '#f2c230'][Math.floor(w * 100) % 5] });
          else if (w < 0.7) B.paper.add(lx, 0.05, lz, { s: [1, 0.6, 1.2], ry: w * 9 });
          else for (let q = 0; q < 3; q++) B.butt.add(lx + q * 0.07, 0.008, lz + (q % 2) * 0.05, { rz: Math.PI / 2, ry: q + w * 7 }); } }
        else if (r < 0.14 && t !== '.' && t !== ',') B.stain.add((x + 0.5) * S_T, 0.015, (y + 0.5) * S_T, { rx: -Math.PI / 2, s: 0.6 + H(x, y, 43) });
      }
    }
    for (const tr of trees) for (let k = 0; k < 26; k++) { const a = H(tr.x, tr.y, 70 + k) * Math.PI * 2, d = 0.6 + H(tr.x, tr.y, 100 + k) * 1.8, lx = (tr.x + 1) * S_T + Math.cos(a) * d, lz = (tr.y + 1) * S_T + Math.sin(a) * d; const tx = Math.floor(lx / S_T), tz = Math.floor(lz / S_T); if (gch(tx, tz) === 'r') continue; B.leaf.add(lx, 0.012, lz, { rx: -Math.PI / 2, rz: a * 3, c: ['#b07a3a', '#c8963a', '#8a6a2a', '#7a8a3a'][k % 4] }); }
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
