// @ts-nocheck
// Turns a World (tile map) into a 3D scene: painted ground, buildings that reuse the game's own facade and roof art,
// interior walls with a cut-away front, props, lamps and lit windows.
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { T, D as DETAIL, GFX } from '../core';
import { buildGrass } from './flora';
import { groundMaterial, groundInfoSteps, splatChar, surface } from './surfaces';
import { outskirts } from './outskirts';
import { water } from './city3d';
import { shoreline, bankMesh } from './bank';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { nearer, lively, voidBelow, islandSkirt, islandTop, forestRim } from './wild';
import { mergeSteps, mergeModel } from './merge';
import { mark, markPlant, footOf } from './bend';
import { buildingParts, frontPiece, weather, wallNormal } from './buildings';
import { FLAT, mkCanvas, drawBuilding, drawShutter, facadeRows, objSize, OBJ } from '../gfx';
import { grottoWalls, grottoFloor, grottoDress } from './grotto';
import { wallPaint, dressRoom } from './rooms';
import { poolFloor } from './skate3d';
import { relief } from '../relief';
import { makeProp, S_T, S_P, std, canvasTex, softTex, lootModel } from './props';
import { buildDecor } from './decor';
import { buildSignals } from './signals';
import { graffitiTex } from './graffiti';

export const VS = 1.5;   // facades are stretched this much vertically (2D facades are squashed)

export interface Block { g: THREE.Group; rect: { x0: number; x1: number; z0: number; z1: number }; h: number; mats: THREE.Material[]; fade: number; want: number; }
export interface W3 {
  group: THREE.Group; blocks: Block[]; lamps: THREE.Vector3[]; glow: THREE.Material[]; winMats: THREE.Material[];
  shop?: { b: any; mat: THREE.MeshStandardMaterial; key: string; draw: (open: boolean, name: string) => void };
  dayMats?: [any, number][]; indoor: boolean; w: number; h: number; pools: THREE.Mesh[];
  soft: Map<number, THREE.Object3D>; knocked: Set<number>;
  /** ground height at a world position (raised pavements) */
  el: (x: number, z: number) => number; trees: THREE.Object3D[]; anims: ((t: number) => void)[]; loot: { id: string; g: THREE.Object3D; def: any; cur: string | null; setItem: (item: string | null) => void }[];
}
export const KERB = 0.11;
(globalThis as any).__makeProp = (o, ctx) => makeProp(o, ctx);

function texFrom(c: HTMLCanvasElement) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
/** the card has it: the canvas isn't needed any more (`again` paints it once more, should the card ever lose everything) */
export function letGo(t) { if (t.source.dataReady) t.image.width = t.image.height = 1; }
/** The parts of the ground picture with something painted on it (roads, kerbs, odd tiles), 8 x 4 tiles each. The rest is empty: the ground shader does that. This picture is
 *  far too big to send to the graphics card in one go, so it goes in these pieces (index.ts, `ground`) */
const PW = 8, PH = 4;
function painted(def, W, H) {
  const on = (x, y) => { const c = def.ground[y]?.[x]; return c !== undefined && (c === 'r' || c === 'W' || !splatChar(c)); }, m = def.mat, out = [];
  for (let y = 0; y < H; y += PH) for (let x = 0; x < W; x += PW) { let any = !!m && m.x >= x - 2 && m.x < x + PW + 2 && m.y >= y - 2 && m.y < y + PH + 2; for (let j = -1; j <= PH && !any; j++) for (let i = -1; i <= PW && !any; i++) any = on(x + i, y + j); if (any) out.push([x, y, Math.min(PW, W - x), Math.min(PH, H - y)]); }
  return out;
}
/** crop part of a canvas (logical px) into a new canvas */
function crop(src: HTMLCanvasElement, x: number, y: number, w: number, h: number, D: number) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * D)); c.height = Math.max(1, Math.round(h * D)); c.getContext('2d').drawImage(src, Math.round(x * D), Math.round(y * D), c.width, c.height, 0, 0, c.width, c.height); return c; }

export function buildWorld3D(world: any, extra: { statue?: () => THREE.Object3D } = {}): W3 { const it = raiseWorld3D(world, extra); for (;;) { const q = it.next(); if (q.done) return q.value; } }
/** the same, a little at a time: the street you're walking towards goes up while you walk (index.ts, `syncNear`) */
/** the ground past the edge of an area: a big sheet, and the edge tiles stretched outwards over it */
export function onward(Wt: number, Ht: number) { const g = new THREE.PlaneGeometry(Wt * S_T + 400, Ht * S_T + 400), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const X = P.getX(i) + Wt * S_T / 2, Z = -P.getY(i) + Ht * S_T / 2; U.setXY(i, X / (Wt * S_T), 1 - Z / (Ht * S_T)); } return g; }
export function* raiseWorld3D(world: any, extra: { statue?: () => THREE.Object3D } = {}): Generator<void, W3> {
  const def = world.def, Wt = world.w, Ht = world.h, D = DETAIL;   // must match the canvases' detail factor (5 in Cinematic)
  const group = new THREE.Group();
  const out: W3 = { group, blocks: [], lamps: [], glow: [], winMats: [], indoor: !!def.indoor, w: Wt * S_T, h: Ht * S_T, pools: [], soft: new Map(), knocked: new Set(), el: () => 0, trees: [], anims: [], loot: [] };
  // ---- ground: the painted tiles ----
  if (GFX !== 'cur') { yield* groundInfoSteps(def); yield; }
  const gt = texFrom(world.paint()); if (def.past && GFX !== 'cur') { gt.userData.parts = painted(def, Wt, Ht); gt.userData.w = Wt; gt.userData.again = () => world.paint(); gt.onUpdate = letGo; group.userData.gt = gt; } yield; gt.generateMipmaps = true; gt.minFilter = THREE.LinearMipmapLinearFilter;
  const splat = GFX !== 'cur', gm = splat ? groundMaterial(def, Wt, Ht, gt) : null; if (gm && def.sewer) gm.color.set('#8c8a6c');
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(Wt * S_T, Ht * S_T), gm || new THREE.MeshStandardMaterial({ map: gt, roughness: 0.92 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(Wt * S_T / 2, 0, Ht * S_T / 2); ground.receiveShadow = true; const rock = (x, y) => 'dp'.includes(def.ground[y]?.[x] || 'X'); if (def.mood === 'cave') group.add(grottoFloor(rock, Wt, Ht, out)); else if (def.relief) { const pf = yield* poolFloor(def, out); group.add(pf); } else if (!def.dream) group.add(ground);
  // past the edge of the map the ground simply carries on: the same surfaces, the edge tiles stretched outwards (no black hole)
  const past = def.past as undefined | ((x: number, y: number) => string);   // part of the city: past the edge comes the next area, and round all of them rim.ts
  const cont = !past && !!gm && !def.indoor && !def.dream && def.mood !== 'forest' && !def.sewer, og = cont ? onward(Wt, Ht) : new THREE.PlaneGeometry(Wt * S_T + 400, Ht * S_T + 400);
  if (past) out.gm = gm;
  const outer = new THREE.Mesh(og, cont ? gm! : std(def.indoor ? '#0a0a0e' : splat ? '#3c3c42' : '#26242a', { r: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.set(Wt * S_T / 2, def.relief ? -4 : -0.03, Ht * S_T / 2); outer.receiveShadow = true; if (!past && !def.dream && def.mood !== 'forest') group.add(outer);
  out.mood = def.mood; const holes = new Set(def.dream ? def.objs.filter(o => o.t === 'crack').map(o => o.x + ',' + o.y) : []);
  if (def.dream) group.add(voidBelow(def.mood, Wt * S_T, Ht * S_T, out));
  else if (!past && def.mood === 'forest') group.add(forestRim(Wt * S_T, Ht * S_T, (def.roads[0].y + def.roads[0].h / 2) * S_T, def.high || 0));
  
  yield; if (def.water || def.sewer) { const wet = []; for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) if (def.ground[y][x] === (def.sewer ? 'r' : 'X')) wet.push([x, y]); const bank = def.wild && splat ? shoreline(def, Wt, Ht) : null; if (wet.length) group.add(water(wet, out, Wt, Ht, !!def.sewer, bank)); if (bank) group.add(bankMesh(def, Wt, Ht, bank, KERB)); }
  if (!past && splat && !def.indoor && !def.wild) group.add(outskirts(def, Wt * S_T, Ht * S_T, out.winMats));
  const gch = (x, y) => x < 0 || y < 0 || x >= Wt || y >= Ht ? 'X' : def.ground[y][x];
  const isWall = (x, y) => gch(x, y) === 'W';
  // ---- raised pavements with real kerbs (outdoors): everything but the road sits a little higher ----
  const raised = (x, y) => !def.indoor && x >= 0 && y >= 0 && x < Wt && y < Ht && def.ground[y][x] !== 'r' && def.ground[y][x] !== 'X' && !(holes.size && holes.has(x + ',' + y));
  const lowAt = (x, y) => x >= 0 && y >= 0 && x < Wt && y < Ht ? !raised(x, y) : !!past && 'rX'.includes(past(x, y) || '-');   // lower than the pavement, on this side of the border or the other
  yield;
  if (def.dream) group.add(islandSkirt(raised, Wt, Ht, def.mood));
  const hills = (def.hills || []).map(h => ({ x: h.x * S_T, z: h.y * S_T, r: h.r * S_T, h: h.h, f: h.flat || 0 }));
  /** height of the hills at a point (smooth bump with a little unevenness) */
  const hillAt = (xu, zu) => { let y = 0; for (const h of hills) { let d = Math.hypot(xu - h.x, zu - h.z) / h.r; if (h.f) d = Math.max(0, (d - h.f) / (1 - h.f)); if (d < 1) { const k = 0.5 + 0.5 * Math.cos(Math.PI * d); y = Math.max(y, h.h * k * k * (1 + (h.f ? 0.02 : 0.06) * Math.sin(xu * 1.7) * Math.cos(zu * 1.3))); } } return y; };
  out.el = (xu, zu) => (raised(Math.floor(xu / S_T), Math.floor(zu / S_T)) ? KERB : 0) + (hills.length ? hillAt(xu, zu) : 0);
  if (def.relief) out.el = (xu, zu) => relief(def, xu / S_T, zu / S_T);
  if (!def.indoor) {
    const pos = [], uv = [], idx = [], spos = [], sidx = [];
    const quad = (P, I, a, b, c, d2, uvs?) => { const n = P.length / 3; P.push(...a, ...b, ...c, ...d2); if (uvs) uv.push(...uvs); I.push(n, n + 2, n + 1, n, n + 3, n + 2); };
    const U = x => x / (Wt * S_T), V = z => 1 - z / (Ht * S_T);
    for (let y = 0; y < Ht; y++) { let x0 = -1; for (let x = 0; x <= Wt; x++) { const r = x < Wt && raised(x, y); if (r && x0 < 0) x0 = x; if (!r && x0 >= 0) { const ax = x0 * S_T, bx = x * S_T, az = y * S_T, bz = (y + 1) * S_T; quad(pos, idx, [ax, KERB, az], [bx, KERB, az], [bx, KERB, bz], [ax, KERB, bz], [U(ax), V(az), U(bx), V(az), U(bx), V(bz), U(ax), V(bz)]); x0 = -1; } } }
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
      if (!raised(x, y)) continue;
      const X0 = x * S_T, X1 = (x + 1) * S_T, Z0 = y * S_T, Z1 = (y + 1) * S_T;
      if (lowAt(x, y + 1)) quad(spos, sidx, [X0, KERB, Z1], [X1, KERB, Z1], [X1, 0, Z1], [X0, 0, Z1]);
      if (lowAt(x, y - 1)) quad(spos, sidx, [X1, KERB, Z0], [X0, KERB, Z0], [X0, 0, Z0], [X1, 0, Z0]);
      if (lowAt(x + 1, y)) quad(spos, sidx, [X1, KERB, Z1], [X1, KERB, Z0], [X1, 0, Z0], [X1, 0, Z1]);
      if (lowAt(x - 1, y)) quad(spos, sidx, [X0, KERB, Z0], [X0, KERB, Z1], [X0, 0, Z1], [X0, 0, Z0]);
    }
    const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); top.setIndex(idx); top.computeVertexNormals();
    out.gm = gm; const tm = new THREE.Mesh(def.dream ? islandTop(raised, Wt, Ht) : top, gm || new THREE.MeshStandardMaterial({ map: gt, roughness: 0.9 })); tm.receiveShadow = true; group.add(tm);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(spos, 3)); sg.setIndex(sidx); sg.computeVertexNormals();
    const kerbM = new THREE.MeshStandardMaterial({ color: def.wild && past ? '#6a5a40' : '#c9c4ba', roughness: 0.85, side: THREE.DoubleSide }); const km = new THREE.Mesh(sg, kerbM); km.receiveShadow = true; if (!def.dream) group.add(km);
    // ---- kerb stones: one by one, bevelled, no two the same grey. Lower where people cross
    if (splat && !def.dream) {
      const zeb = new Set(); for (const c of def.crossings || []) for (let j = -1; j <= c.h; j++) for (let i = -1; i <= c.w; i++) zeb.add((c.x + i) + ',' + (c.y + j));
      const K = new Map(), hk = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }, put = (x, z, ry, low, sx = 1) => { const key = Math.floor(x / 18) + ',' + Math.floor(z / 18); (K.get(key) || K.set(key, []).get(key)).push([x, z, ry, low, sx]); };
      for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) { if (!raised(x, y) || (def.wild && !'spu'.includes(def.ground[y][x]))) continue; const X = (x + 0.5) * S_T, Z = (y + 0.5) * S_T, low = zeb.has(x + ',' + y) && 'sp'.includes(def.ground[y][x]), R = (i, j) => lowAt(x + i, y + j);
        for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (R(i, j)) for (const s of [-1, 1]) put(X + i * (S_T / 2 - 0.075) + (j ? s * S_T / 4 : 0), Z + j * (S_T / 2 - 0.075) + (i ? s * S_T / 4 : 0), i ? Math.PI / 2 : 0, low);
        for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (!R(i, 0) && !R(0, j) && R(i, j)) put(X + i * (S_T / 2 - 0.075), Z + j * (S_T / 2 - 0.075), 0, low, 0.27); }
      const kg = new RoundedBoxGeometry(0.735, 0.2, 0.2, 2, 0.028), kt = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#d8d3c8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const v = Math.random(); g.fillStyle = v < 0.5 ? `rgba(70,62,50,${0.05 + v * 0.3})` : `rgba(255,252,240,${v * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 1.5); } }), mat = new THREE.MeshStandardMaterial({ map: kt, roughness: 0.82 }), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
      for (const l of K.values()) { const im = new THREE.InstancedMesh(kg, mat, l.length); l.forEach(([x, z, ry, low, sx], i) => { const a = hk(x, z, 1), b = hk(x, z, 2); q.setFromEuler(e.set((a - 0.5) * 0.03, ry + (b - 0.5) * 0.02, (b - 0.5) * 0.025)); M.compose(new THREE.Vector3(x, KERB - 0.082 + (a - 0.5) * 0.012 - (low ? 0.045 : 0), z), q, new THREE.Vector3(sx, 1, 1)); im.setMatrixAt(i, M); im.setColorAt(i, c.setRGB(0.78 + a * 0.2, 0.77 + a * 0.19 + b * 0.01, 0.74 + a * 0.18 + b * 0.03)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.matrixAutoUpdate = false; group.add(im); }
    }
    yield;
    // ---- hills: a finely tessellated patch of the painted ground, pushed up ----
    for (const h of hills) {
      const step = h.r > 15 ? 0.42 : 0.22, n = Math.ceil(h.r * 2 / step) + 1, x0 = h.x - h.r, z0 = h.z - h.r, P = [], UVs = [], I = [];
      for (let j = 0; j < n; j++) { if (j % 12 === 11) yield; for (let i = 0; i < n; i++) { const x = x0 + i * step, z = z0 + j * step; P.push(x, KERB + hillAt(x, z) + 0.004, z); UVs.push(U(x), V(z)); } }
      yield;
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
        const a = j * n + i, b = a + 1, c = a + n, d2 = c + 1;
        if (Math.hypot(x0 + (i + 0.5) * step - h.x, z0 + (j + 0.5) * step - h.z) > h.r + step) continue;
        I.push(a, c, b, b, c, d2);
      }
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2)); hg.setIndex(I); hg.computeVertexNormals();
      // shade the slopes a little so the shape reads from the high camera
      { const nn = hg.attributes.normal, cols = [], L = new THREE.Vector3(-0.45, 0.75, 0.5).normalize(), v = new THREE.Vector3();
        for (let i = 0; i < nn.count; i++) { v.fromBufferAttribute(nn, i); const k = 0.72 + 0.4 * Math.max(0, v.dot(L)) + 0.1 * (P[i * 3 + 1] - KERB) / h.h; cols.push(k, k, k * 0.97); }
        hg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); }
      const hm = new THREE.Mesh(hg, splat ? groundMaterial(def, Wt, Ht, gt, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 }) : new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 })); hm.receiveShadow = true; hm.castShadow = true; group.add(hm); yield;
    }
  }
  // ---- walls ('W' tiles): back walls full height, front walls cut away low so you can see in ----
  {
    const wallC = def.wall || '#e8dcc0';
    const wallTex = wallPaint(wallC, def.id === 'gyros' || def.id === 'market' || !!def.relief);
    const wm = new THREE.MeshStandardMaterial({ map: def.wallpaper === 'stoner' ? stonerPaper() : def.wallpaper === 'studio' ? studioFoam() : wallTex, roughness: 0.85 }), topM = std('#3a3430', { r: 0.9 });
    if (def.wallpaper === 'stoner' || def.wallpaper === 'studio') {
      // an LED strip along the top of the back wall
      const led = def.wallpaper === 'studio' ? std('#ff3a4a', { e: 0xff2a3a, ei: 2.2 }) : std('#c84aff', { e: 0xb03aff, ei: 2.2 }); out.glow.push(led);
      let y0 = -1; for (let y = 0; y < Ht && y0 < 0; y++) if (!isWall(0, y)) y0 = y;
      if (y0 > 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(Wt * S_T, 0.04, 0.04), led); m.position.set(Wt * S_T / 2, 3.05, y0 * S_T + 0.03); group.add(m); }
    }
    if (def.indoor && def.mood !== 'cave') dressRoom(def, group, out);
    const wallG = new Map(), geoCache = new Map(); if (def.mood === 'cave') group.add(grottoWalls(rock, Wt, Ht, out), grottoDress(def, Wt, Ht, out));
    for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
      if (!isWall(x, y) || def.mood === 'cave') continue;
      const floorAbove = !isWall(x, y - 1) && gch(x, y - 1) !== 'X' && y > 0;
      const h = def.indoor ? (floorAbove ? 0.35 : 3.2) : 1.4;
      const key = h; let geo = geoCache.get(key); if (!geo) { geo = new THREE.BoxGeometry(S_T, h, S_T); geoCache.set(key, geo); }
      { const X = (x + 0.5) * S_T, Z = (y + 0.5) * S_T, q = geo.clone().translate(X, h / 2 + out.el(X, Z), Z), sd = q.clone(), tp = q; const ix = q.index.array; sd.setIndex([...ix.slice(0, 12), ...ix.slice(24, 36)]); tp.setIndex([...ix.slice(12, 24)]); sd.clearGroups(); tp.clearGroups(); const k = Math.floor(x / 14) + ',' + Math.floor(y / 14); if (!wallG.has(k)) wallG.set(k, [[], []]); wallG.get(k)[0].push(sd); wallG.get(k)[1].push(tp); }
    }
    for (const [sides, tops] of wallG.values()) [[sides, wm], [tops, topM]].forEach(([l, mt]) => { const m = new THREE.Mesh(mergeGeometries(l), mt); m.castShadow = !def.indoor; m.receiveShadow = true; group.add(m); for (const g of l) g.dispose(); });
  }
  // ---- rooftop stashes, with a glow so you can spot them (what's there changes day by day: setItem) ----
  const GLOW = { coke: 0xffffff, lsd: 0xffc030, peyote: 0x9aff6a, kalizoap: 0xb04aff, mdma: 0xffc890, ecstasy: 0xff5aa8, tiedye: 0xff4ad0, crewhood: 0xff3a3a, balaclava: 0x60c0ff, gasmask: 0x8aff8a, rave: 0x20c0ff, cola: 0xff6a6a, freddo: 0xffc080 };
  for (const l of def.loot || []) {
    const g = new THREE.Group(); g.position.set((l.x + 0.5) * S_T, l.h, (l.y + 0.5) * S_T); g.visible = false; group.add(g);
    const halo = new THREE.Sprite(nearer(new THREE.SpriteMaterial({ map: softTex, color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }))); halo.position.y = 0.35; halo.scale.set(1.3, 1.3, 1); g.add(halo);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 3.2, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.position.y = 1.6; g.add(beam);
    const ent = { id: l.id, def: l, g, cur: null as string | null, model: null as THREE.Object3D | null,
      setItem(item: string | null) {
        if (item === ent.cur) return; ent.cur = item;
        if (ent.model) g.remove(ent.model); ent.model = null; g.visible = !!item; if (!item) return;
        ent.model = lootModel(item); g.add(ent.model); const c = GLOW[item] || 0xffffff; halo.material.color.setHex(c); beam.material.color.setHex(c);
      } };
    out.loot.push(ent);
    const ph = l.x * 1.7 + l.y;
    out.anims.push(t => { const it = ent.model; if (!it) return; it.position.y = 0.08 + 0.06 * Math.sin(t * 2 + ph); it.rotation.y = t * 0.8 + ph; halo.material.opacity = 0.45 + 0.25 * Math.sin(t * 3 + ph); });
  }
  // ---- smoky haze drifting under the ceiling (Marmito's flat) ----
  if (def.haze) {
    const ht = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const hz = [];
    for (let i = 0; i < 9; i++) { const m = new THREE.SpriteMaterial({ map: ht, color: i % 2 ? 0xd8c8ff : 0xc8ffe0, transparent: true, opacity: 0.07, depthWrite: false }); const s = new THREE.Sprite(m); s.scale.set(3.2, 1.6, 1); s.position.set(Math.random() * Wt * S_T, 1.6 + Math.random() * 1.2, (2 + Math.random() * (Ht - 2)) * S_T); s.renderOrder = 4; group.add(s); hz.push([s, s.position.x, s.position.z, Math.random() * 10]); }
    out.anims.push(t => { for (const [s, x, z, ph] of hz) { s.position.x = x + Math.sin(t * 0.13 + ph) * 1.2; s.position.z = z + Math.cos(t * 0.1 + ph) * 0.6; s.material.opacity = 0.05 + 0.03 * Math.sin(t * 0.3 + ph); } });
  }
  // ---- buildings: box with the 2D facade on the front and the 2D roof on top ----
  yield;
  const feet = new Map();
  for (const b of def.blds) {
    const X = b.x * T, Y = b.y * T, Wp = b.w * T, Hp = b.h * T, f = facadeRows(b), Y2 = Y + (b.h - f) * T;
    const ox = X - 8, oy = Y - 16, cw = Wp + 16, ch = Hp + 24;
    const signs = [], wins = [];
    const art = mkCanvas(cw, ch); art.g.translate(-ox, -oy); FLAT.wall = splat; drawBuilding(art.g, b, signs, wins); FLAT.wall = false;
    const facadeC = crop(art.c, X - ox, Y2 - oy, Wp, Hp - (Y2 - Y), D);
    const roofC = crop(art.c, X - ox, Y - oy, Wp, Y2 - Y, D);
    // bake sign text into the facade (the 2D game draws it as crisp overlay text)
    const bake = (c: HTMLCanvasElement, list, nameFor?) => { const g = c.getContext('2d'); for (const s of list) { const text = nameFor ? nameFor(s) : s.text; if (!text) continue; const fs = s.h * D * 0.86; g.font = `800 ${fs}px InterV, Inter, Arial, sans-serif`; g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, (s.x - X + s.w / 2) * D, (s.y - Y2 + s.h / 2 + 0.3) * D, s.w * D); } };
    const winLayer = (c: HTMLCanvasElement) => { const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; const g = e.getContext('2d'); for (const w of wins) { const gr = g.createLinearGradient(0, (w.y - Y2) * D, 0, (w.y - Y2 + w.h) * D); gr.addColorStop(0, '#ffcf8a'); gr.addColorStop(1, '#ff9a4a'); g.fillStyle = gr; g.fillRect((w.x - X) * D, (w.y - Y2) * D, w.w * D, w.h * D); } for (const s of signs) { const q = [(s.x - X) * D, (s.y - Y2) * D, s.w * D, s.h * D]; if (q[0] < 0 || q[1] < 0) continue; g.globalAlpha = 0.8; g.drawImage(c, ...q, ...q); g.globalAlpha = 1; } return e; };
    const facadeArt = document.createElement('canvas'); facadeArt.width = facadeC.width; facadeArt.height = facadeC.height; facadeArt.getContext('2d').drawImage(facadeC, 0, 0);
    bake(facadeC, signs);
    if (splat) weather(facadeC, b.x * 31 + b.y);
    const H = f * T * S_P * VS, wall = b.wall || '#e4dccf';
    const front = new THREE.MeshStandardMaterial({ map: texFrom(facadeC), emissiveMap: texFrom(winLayer(facadeC)), emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.85 });
    out.winMats.push(front);
    const colC = crop(facadeArt, b.w > 2 ? T : 0, 0, T, Hp - (Y2 - Y), D), sideT = texFrom(colC); sideT.wrapS = THREE.RepeatWrapping; sideT.repeat.set(b.h, 1);
    const side = new THREE.MeshStandardMaterial({ map: sideT, color: 0xdddddd, roughness: 0.9 });
    const top = new THREE.MeshStandardMaterial({ map: texFrom(roofC), roughness: 0.95 });
    if (splat) {
      wallNormal(front, Wp * S_P, H); wallNormal(side, Hp * S_P, H);
      const sf = surface('roofing'), rm = sf.map.clone(), rn = sf.normal.clone(); for (const q of [rm, rn]) { q.repeat.set(b.w / 4, b.h / 4); q.offset.set((b.x * 0.37) % 1, (b.y * 0.61) % 1); q.needsUpdate = true; }
      top.map = rm; top.normalMap = rn; top.color.set(['#ffffff', '#e8dccb', '#d8dcdc', '#f0e2cc'][(b.x * 3 + b.y) % 4]); if (b.kind === 'house') top.color.set('#8a4a34');
    }
    const mats = [side, side, top, side, front, side];
    const bg = new THREE.Group();
    const foot = { x: (X + Wp / 2) * S_P, z: (Y + Hp / 2) * S_P, h: H, r: Math.max(Wp, Hp) * S_P / 2, base: 0 }; feet.set(b, foot);
    const mesh = new THREE.Mesh(mark(new THREE.BoxGeometry(Wp * S_P, H, Hp * S_P, 1, 20, 1), { ...foot, x: 0, z: 0, base: H / 2 }), mats);
    mesh.position.set((X + Wp / 2) * S_P, H / 2, (Y + Hp / 2) * S_P); mesh.castShadow = true; mesh.receiveShadow = true; bg.add(mesh);
    // shop awning juts out a little for depth
    const parts = splat ? buildingParts(b, def, world) : null;
    if (parts) { for (const q of parts.meshes) { mark(q.geometry, foot); bg.add(q); } out.glow.push(parts.lampMat); }
    if (!splat && b.kind === 'shop') {
      const gy = (f - 1) * T, aw = crop(facadeArt, 0, gy - 3.4, Wp, 6.6, D);
      const am = new THREE.MeshStandardMaterial({ map: texFrom(aw), roughness: 0.8, side: THREE.DoubleSide });
      const a = new THREE.Mesh(new THREE.PlaneGeometry(Wp * S_P, 0.9), am); a.position.set((X + Wp / 2) * S_P, H - (gy - 0.2) * S_P * VS, (Y + Hp) * S_P + 0.4); a.rotation.x = -0.75; a.castShadow = true; bg.add(a);
    }
    group.add(bg);
    out.blocks.push({ g: bg, rect: { x0: X * S_P, x1: (X + Wp) * S_P, z0: Y * S_P, z1: (Y + Hp) * S_P }, h: H, mats: [side, top, front, ...(parts ? parts.mats : [])], fade: 1, want: 1 });
    yield;
    if (b.id === 'shopC' || b.shutterable) {
      out.shop = { b, mat: front, key: '', draw: (open, name) => {
        const c = document.createElement('canvas'); c.width = facadeArt.width; c.height = facadeArt.height; const g = c.getContext('2d'); g.drawImage(facadeArt, 0, 0);
        if (open) bake(c, signs, s => s.id === 'shopC' ? name : s.text);
        else { const s2 = mkCanvas(Wp, Hp - (Y2 - Y)); s2.g.translate(-X, -Y2); drawShutter(s2.g, b, 0); g.drawImage(s2.c, 0, 0); bake(c, signs.filter(s => s.id !== 'shopC')); }
        front.map.dispose(); front.map = texFrom(c); front.emissiveMap?.dispose(); front.emissiveMap = texFrom(winLayer(c)); front.needsUpdate = true;
      } };
    }
  }
  // ---- wildstyle graffiti with the crews' names on side walls and garden walls ----
  if (!def.indoor) {
    const names = def.id === 'paliatzi' ? ['BIG HOUSE', 'CG43', 'DRLOVE', 'PHARAOH', 'SYRUP', 'BIG HOUSE'] : def.id === 'panorama' ? ['REDLINE', 'REDLINE', 'REDLINE', 'RUST SAINTS', 'DAYBREAK'] : def.id === 'kormazSt' ? ['RUST SAINTS', 'RUST SAINTS', 'REDLINE'] : ['REDLINE', 'RUST SAINTS', 'JOHNNY', 'DAYBREAK', 'REDLINE', 'RUST SAINTS', 'MARS', 'TANK'];
    const hh = (a: number, b: number, c: number) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const open = (x: number, y: number) => { const t = gch(x, y); return t !== 'X' && t !== 'W' && !world.solid[y * Wt + x]; };
    let count = 0;
    const piece = (name: string, seed: number, w: number, cx: number, cy: number, cz: number, ry: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.41, 1, 8), new THREE.MeshStandardMaterial({ map: graffitiTex(name, seed), transparent: true, alphaTest: 0.04, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(cx, cy + KERB, cz); m.rotation.y = ry; m.renderOrder = 1; group.add(m); count++; { const bd = def.blds.find(q => cx > q.x * S_T - 0.3 && cx < (q.x + q.w) * S_T + 0.3 && cz > q.y * S_T - 0.3 && cz < (q.y + q.h) * S_T + 0.3), ft = bd && feet.get(bd); if (ft) { m.updateMatrix(); m.geometry.applyMatrix4(m.matrix); mark(m.geometry, ft); m.position.set(0, 0, 0); m.rotation.y = 0; } }
      { const bl = out.blocks.find(q => cx > q.rect.x0 - 0.3 && cx < q.rect.x1 + 0.3 && cz > q.rect.z0 - 0.3 && cz < q.rect.z1 + 0.3); if (bl) (bl.extra = bl.extra || []).push({ m: m.material, keep: true }); }   // paint fades with its wall
      return m;
    };
    for (const b of def.clean ? [] : def.blds) {
      if (b.h < 3) continue;
      const Hb = facadeRows(b) * T * S_P * VS, depth = b.h * S_T, w = Math.min(depth - 0.8, 5.5), y0 = 0.3 + w * 0.205;
      if (w < 2.2) continue;
      const zc = (b.y + b.h) * S_T - w / 2 - 0.4;
      const rowMid = b.y + b.h - 1;
      if (hh(b.x, b.y, 7) < 0.5 && open(b.x - 1, rowMid)) piece(names[Math.floor(hh(b.x, b.y, 8) * names.length)], Math.floor(hh(b.x, b.y, 9) * 6), w, b.x * S_T - 0.02, Math.min(y0, Hb - 0.5), zc, -Math.PI / 2);
      if (hh(b.x, b.y, 10) < 0.5 && open(b.x + b.w, rowMid)) piece(names[Math.floor(hh(b.x, b.y, 11) * names.length)], Math.floor(hh(b.x, b.y, 12) * 6), w, (b.x + b.w) * S_T + 0.02, Math.min(y0, Hb - 0.5), zc, Math.PI / 2);
      // now and then on the front, low down on apartment blocks (the ground-floor wall between door and corner)
      const fp = splat ? frontPiece(b, def) : null;   // on the blank stretch of wall kept free for it (buildings.ts), never across windows, doors or ladders
      if (fp) { const wv = Math.min((fp.to - fp.from) * S_T - 0.35, 3.9); piece(names[Math.floor(hh(b.x, b.y, 14) * names.length)], Math.floor(hh(b.x, b.y, 15) * 6) + 7, wv, (b.x + (fp.from + fp.to) / 2) * S_T, 0.36 + wv * 0.205, (b.y + b.h) * S_T + 0.045, 0); }
      else if (!splat && (b.kind === 'apt' || b.kind === 'house' || b.kind === 'school' || (b.kind === 'shop' && !b.sign)) && b.w >= 4 && hh(b.x, b.y, 13) < 0.55) {
        // the ground-floor wall on the wider side of the door (where the garage roller and the barred windows are)
        const d = b.door ?? Math.floor(b.w / 2), left = d, right = b.w - d - 1, span = Math.max(left, right), wv = Math.min(span * S_T - 0.3, 4.4);
        if (wv >= 2.2) { const cx = left >= right ? (b.x + left / 2) * S_T : (b.x + d + 1 + right / 2) * S_T; piece(names[Math.floor(hh(b.x, b.y, 14) * names.length)], Math.floor(hh(b.x, b.y, 15) * 6) + 7, wv, cx, 0.12 + wv * 0.205, (b.y + b.h) * S_T + 0.03, 0); }
      }
    }
    // garden walls: horizontal runs of 'W' at least 3 long
    for (let y = 0; y < Ht; y++) { let run = 0; for (let x = 0; x <= Wt; x++) { if (x < Wt && isWall(x, y) && open(x, y + 1)) { run++; continue; } if (run >= 3 && hh(x, y, 20) < 0.6) { const w = Math.min(run * S_T - 0.3, 4.2); piece(names[Math.floor(hh(x, y, 21) * names.length)], Math.floor(hh(x, y, 22) * 6), w, (x - run / 2) * S_T, Math.min(0.7, 0.1 + w * 0.205), (y + 1) * S_T + 0.02, 0); } run = 0; } }
    void count;
  }
  // ---- props ----
  const hedgeAt = new Set(def.objs.filter(o => o.t === 'hedge').map(o => o.x + ',' + o.y));
  const fences = new Set(def.objs.filter(o => o.t === 'fence' && !o.e).map(o => o.x + ',' + o.y));
  const ctx = {
    wallNorth: (x, y) => isWall(x, y - 1) || isWall(x, y),
    fenceDir: o => { const h = fences.has((o.x - 1) + ',' + o.y) || fences.has((o.x + 1) + ',' + o.y), v = fences.has(o.x + ',' + (o.y - 1)) || fences.has(o.x + ',' + (o.y + 1)); return { h: h || !v, v, l: fences.has((o.x - 1) + ',' + o.y), r: fences.has((o.x + 1) + ',' + o.y), u: fences.has(o.x + ',' + (o.y - 1)), d: fences.has(o.x + ',' + (o.y + 1)) }; },
    statue: extra.statue,
    hedges: o => { const h = (x, y) => hedgeAt.has(x + ',' + y); return (h(o.x, o.y - 1) ? 1 : 0) | (h(o.x + 1, o.y) ? 2 : 0) | (h(o.x, o.y + 1) ? 4 : 0) | (h(o.x - 1, o.y) ? 8 : 0); },
    underAwning: o => def.blds.some(b => b.kind === 'shop' && o.y === b.y + b.h && o.x >= b.x && o.x < b.x + b.w),
  };
  yield; let nth = 0;
  const stills = [];
  for (const o of def.objs) {
    if (nth++) yield;
    if (o.t === 'car' || o.t === 'bike' || o.t === 'scooter') continue;
    if (!OBJ[o.t]) continue;
    const p = makeProp(o, ctx); if (!p) continue;
    p.obj.position.y += o.up || out.el(p.obj.position.x, p.obj.position.z); if (p.sway) out.trees.push(p.sway); if (p.anim) out.anims.push(lively(p.obj, p.anim));
    group.add(p.obj); let still = splat && !p.anim && !p.sway;
    if (world.soft) { const sz = objSize(o); for (let j = 0; j < sz.h; j++) for (let i = 0; i < sz.w; i++) { const k = (o.y + j) * Wt + o.x + i; if (world.soft[k]) { out.soft.set(k, p.obj); still = false; } } }
    if (o.t === 'ladder' && splat) {   // the ladder fades with the building it's bolted to
      const li = (def.ladders || []).find(l => l.x === o.x && l.y === o.y), bd = li && def.blds[li.bld], bl = bd && out.blocks.find(q => Math.abs(q.rect.x0 - bd.x * S_T) < 0.1 && Math.abs(q.rect.z1 - (bd.y + bd.h) * S_T) < 0.1);
      if (bl) { let mm = null; p.obj.traverse(q => { if (q.isMesh) q.material = mm = mm || q.material.clone(); }); (bl.extra = bl.extra || []).push({ m: mm }); { const ft = feet.get(bd), q = p.obj.position; mergeModel(p.obj, [], ft && !p.obj.rotation.y ? { ...ft, x: ft.x - q.x, z: ft.z - q.z } : null); } still = false; group.add(p.obj); continue; }
    }
    { let cn = null; p.obj.traverse(q => { cn = cn || q.userData.canopy; }); if (cn) { const q = p.obj.position; out.blocks.push({ g: p.obj, rect: { x0: q.x - cn.w / 2, x1: q.x + cn.w / 2, z0: q.z - cn.d / 2, z1: q.z + cn.d / 2 }, h: q.y + cn.h, mats: cn.mats, fade: 1, want: 1 }); if (splat) mergeModel(p.obj, [], p.anim || p.sway ? null : footOf(p.obj, true)); continue; } }
    if (p.sway) markPlant(p.obj);
    if (still && o.up) { const bd = def.blds.find(q => o.x >= q.x && o.x < q.x + q.w && o.y >= q.y && o.y < q.y + q.h); p.obj.userData.foot = bd && feet.get(bd); }   // what stands on a roof goes where the house goes
    if (still) stills.push(p.obj); else if (splat && !p.anim && !p.sway) mergeModel(p.obj);
    if (p.lamp) out.lamps.push(p.lamp); if (p.lamps4) out.lamps.push(...p.lamps4);
    if (p.glow) out.glow.push(...p.glow);
  }
  yield; if (stills.length) yield* mergeSteps(stills, group, 21, true); yield;
  if (def.mood === 'cave') { if (world.decor) world.decor.length = 0; } else try { group.add(buildDecor(world, out.el)); } catch (e) { console.warn('decor', e); }
  yield;
  // the pole of a street sign is as solid as any other
  for (const o of def.objs) if (o.t === 'streetsign') { const z = objSize(o); (world.decor ||= []).push({ x: (o.x + z.w / 2) * T, y: (o.y + z.h / 2) * T + (ctx.underAwning(o) ? 0.52 / S_P : 0), r: 1.1 }); }
  try { const sg = buildSignals(world, out.el); if (sg) { group.add(sg.g); out.anims.push(() => sg.upd()); } } catch (e) { console.warn('signals', e); }
  yield;
  // real grass on the lawns and weedy patches (cinematic and sharp graphics)
  if (GFX !== 'cur' && !def.indoor) try {
    const taken = new Set<string>();
    const over = new Set(['tree', 'orange', 'pine', 'cypress', 'lamp', 'bin', 'streetsign', 'fern', 'toadstool', 'bench']);   // grass grows under these
    for (const o of def.objs) if (!over.has(o.t)) { const z = objSize(o); for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) taken.add((o.x + i) + ',' + (o.y + j)); }
    const gr = yield* buildGrass(def, Wt, Ht, S_T, out.el, (x, y) => taken.has(x + ',' + y));
    if (gr) { group.add(gr.mesh); out.anims.push((t) => gr.update(t)); }
  } catch (e) { console.warn('grass', e); }
  yield;
  // street-lamp light pools (additive decals, brightened at night)
  const poolTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,120,0.9)'); gr.addColorStop(0.45, 'rgba(255,170,90,0.3)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const poolOf = l => { if (!l.hex) return poolMat; const m = poolMat.clone(); m.map = poolW ||= canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); m.color.set(l.hex).multiplyScalar(Math.min(1, 0.6 * l.k)); return m; }; let poolW;
  for (const l of out.lamps) { const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), poolOf(l)); p.rotation.x = -Math.PI / 2; p.position.set(l.x, 0.03 + out.el(l.x, l.z), l.z); p.renderOrder = 2; group.add(p); out.pools.push(p); }
  return out;
}

/** psychedelic wallpaper for Marmito's flat: deep purple damask with teal and gold paisley, a dark skirting board */
function stonerPaper() {
  return canvasTex(192, 410, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3e2a66'); gr.addColorStop(1, '#2a1c48'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 24) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x, 0, 12, h); }
    const motif = (cx, cy, s, hue) => {
      g.save(); g.translate(cx, cy); g.scale(s, s);
      for (const [rot, col] of [[0, `hsl(${hue},70%,55%)`], [Math.PI, `hsl(${(hue + 50) % 360},75%,58%)`]]) {
        g.save(); g.rotate(rot); g.fillStyle = col; g.beginPath(); g.moveTo(0, -2); g.bezierCurveTo(18, -30, 34, -8, 14, 6); g.bezierCurveTo(6, 12, 0, 6, 0, -2); g.fill();
        g.fillStyle = 'rgba(20,10,40,0.55)'; g.beginPath(); g.arc(15, -9, 4.5, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(15, -9, 2, 0, Math.PI * 2); g.fill(); g.restore();
      }
      g.strokeStyle = 'rgba(242,194,48,0.7)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 24, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.fillStyle = '#f2c230'; g.beginPath(); g.arc(Math.cos(a) * 30, Math.sin(a) * 30, 1.6, 0, Math.PI * 2); g.fill(); }
      g.restore();
    };
    for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) motif(48 + c * 96 + (r % 2) * 48 - (r % 2 && c ? 192 : 0), 40 + r * 76, 0.9, [175, 300, 40][(r + c) % 3]);
    for (let r = 0; r < 5; r++) motif((r % 2) ? 0 : 192, 40 + r * 76, 0.9, 175);
    g.fillStyle = '#1a1020'; g.fillRect(0, h - 22, w, 22); g.fillStyle = 'rgba(200,120,255,0.35)'; g.fillRect(0, h - 23, w, 1.5);
  });
}

/** recording-studio walls: dark acoustic foam panels in a checkerboard */
function studioFoam() {
  return canvasTex(192, 410, (g, w, h) => {
    g.fillStyle = '#1c1c22'; g.fillRect(0, 0, w, h);
    const s = 32;
    for (let y = 0; y < h - 24; y += s) for (let x = 0; x < w; x += s) {
      const vert = ((x + y) / s) % 2 === 0;
      for (let k = 0; k < 4; k++) { const t = k / 4; g.fillStyle = `rgba(255,255,255,${0.03 + 0.05 * (k % 2)})`; if (vert) g.fillRect(x + t * s, y + 1, s / 4 - 1, s - 2); else g.fillRect(x + 1, y + t * s, s - 2, s / 4 - 1); }
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    }
    g.fillStyle = '#101014'; g.fillRect(0, h - 22, w, 22); g.fillStyle = 'rgba(255,60,80,0.35)'; g.fillRect(0, h - 23, w, 1.5);
  });
}
