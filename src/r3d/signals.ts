// @ts-nocheck
// Traffic lights: a post with an arm on the near right corner of every way in, and a stop line that glows in the
// colour of the light, so you can read it from any side of the street.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const S_P = 1.5 / 16, T = 16;
const COL = { r: new THREE.Color('#ff2a22'), y: new THREE.Color('#ffb41a'), g: new THREE.Color('#2dff7a') }, DIM = { r: new THREE.Color('#3a0f0e'), y: new THREE.Color('#38280c'), g: new THREE.Color('#0c2e18') }, ORDER = ['r', 'y', 'g'];
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const cyl = (r0, r1, h, x, y, z, turn = false) => { const g = new THREE.CylinderGeometry(r0, r1, h, 14); if (turn) g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
const ARM = 2.15, HY = 3.35, HEADS = [ARM, 0];   // one head over the lane, one on the post
/** local space: the post stands at 0,0; the arm reaches along -z (over the lane); drivers come from -x */
function poleGeo() {
  const p = [cyl(0.16, 0.2, 0.34, 0, 0.17, 0), cyl(0.055, 0.085, 3.7, 0, 1.95, 0), cyl(0.05, 0.05, ARM + 0.1, 0, 3.72, -ARM / 2, true), box(0.2, 0.32, 0.16, 0.02, 1.15, 0.1)];
  return mergeGeometries(p.map(g => g.index ? g.toNonIndexed() : g));
}
function headGeo() {
  const p = [];
  for (const z of HEADS) { const y0 = z ? HY : 2.55; p.push(box(0.24, 0.98, 0.36, 0, y0, -z)); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) p.push(box(0.16, 0.03, 0.27, s * 0.19, y0 + 0.31 - i * 0.3 + 0.125, -z)); }
  return mergeGeometries(p.map(g => g.index ? g.toNonIndexed() : g));
}
function backGeo() { const p = []; for (const z of HEADS) { const y0 = z ? HY : 2.55; p.push(box(0.03, 1.12, 0.5, 0, y0, -z)); } return mergeGeometries(p.map(g => g.toNonIndexed())); }
export function buildSignals(world, el) {
  const tr = world.traffic; if (!tr || world.def.indoor) return null; if (!tr.started) tr.build();
  const arms = [];
  for (const j of tr.junctions) {
    if (!j.lit) continue; const r = j.rect, road = (x, y) => world.tile(Math.floor(x / T), Math.floor(y / T)) === 'r', inside = (x, y) => x > 2 && y > 2 && x < world.w * T - 2 && y < world.h * T - 2, mx = r.x + r.w / 2, my = r.y + r.h / 2;
    // px,py: post; rot: which way the arm turns; lx,ly,lw,lh: the stop line
    const A = [
      { ax: 'h', q: [r.x - 9, my], p: [r.x - 5, r.y + r.h + 4], rot: 0, l: [r.x - 5, my + 1, 3, r.h / 2 - 2] },
      { ax: 'h', q: [r.x + r.w + 9, my], p: [r.x + r.w + 5, r.y - 4], rot: Math.PI, l: [r.x + r.w + 2, r.y + 1, 3, r.h / 2 - 2] },
      { ax: 'v', q: [mx, r.y - 9], p: [r.x - 4, r.y - 5], rot: -Math.PI / 2, l: [r.x + 1, r.y - 5, r.w / 2 - 2, 3] },
      { ax: 'v', q: [mx, r.y + r.h + 9], p: [r.x + r.w + 4, r.y + r.h + 5], rot: Math.PI / 2, l: [mx + 1, r.y + r.h + 2, r.w / 2 - 2, 3] },
    ];
    for (const a of A) if (inside(...a.q) && road(...a.q)) { const tx = Math.floor(a.p[0] / T), ty = Math.floor(a.p[1] / T), ok = inside(...a.p) && !world.full?.[ty * world.w + tx] && world.tile(tx, ty) !== 'r' && !world.warpTiles.has(tx + ',' + ty); arms.push({ ...a, j, ok }); }
  }
  if (!arms.length) return null;
  const g = new THREE.Group(), posts = arms.filter(a => a.ok), steel = new THREE.MeshStandardMaterial({ color: '#4a5058', metalness: 0.55, roughness: 0.45 }), black = new THREE.MeshStandardMaterial({ color: '#14161a', metalness: 0.2, roughness: 0.55 }), edge = new THREE.MeshStandardMaterial({ color: '#e0b92a', metalness: 0.1, roughness: 0.6 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const mk = (geo, mat, n, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; g.add(m); return m; };
  const bulbs = mk(new THREE.SphereGeometry(0.105, 14, 10), new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, posts.length * 12), false);
  const lines = mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false }), arms.length, false);
  const glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), k = x.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(255,255,255,.75)'); k.addColorStop(0.5, 'rgba(255,255,255,.22)'); k.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = k; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const glow = mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), arms.length, false);
  lines.renderOrder = 1; glow.renderOrder = 2;
  const P = posts.length ? [mk(poleGeo(), steel, posts.length), mk(headGeo(), black, posts.length), mk(backGeo(), edge, posts.length)] : [];
  posts.forEach((a, i) => {
    const x = a.p[0] * S_P, z = a.p[1] * S_P, y = el(x, z); Q.setFromAxisAngle(UP, a.rot); M.compose(V.set(x, y, z), Q, ONE); for (const m of P) m.setMatrixAt(i, M);
    let n = i * 12; for (const hz of HEADS) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const v = new THREE.Vector3(s * 0.125, (hz ? HY : 2.55) + 0.31 - k * 0.3, -hz).applyQuaternion(Q); bulbs.setMatrixAt(n++, new THREE.Matrix4().makeTranslation(x + v.x, y + v.y, z + v.z)); }
    (world.decor ||= []).push({ x: a.p[0], y: a.p[1], r: 1 });
  });
  if (!posts.length) bulbs.count = 0;
  arms.forEach((a, i) => { const [x, y, w, h] = a.l, cx = (x + w / 2) * S_P, cz = (y + h / 2) * S_P, e = el(cx, cz); lines.setMatrixAt(i, new THREE.Matrix4().makeScale(w * S_P, 1, h * S_P).setPosition(cx, e + 0.028, cz)); glow.setMatrixAt(i, new THREE.Matrix4().makeScale(w * S_P + 1.5, 1, h * S_P + 1.5).setPosition(cx, e + 0.034, cz)); });
  const upd = () => {
    let ch = false;
    arms.forEach((a, i) => {
      const s = tr.light(a.j, a.ax); if (a.s === s) return; a.s = s; ch = true; lines.setColorAt(i, COL[s]); glow.setColorAt(i, COL[s]);
      const pi = posts.indexOf(a); if (pi < 0) return; let n = pi * 12; for (let h = 0; h < 2; h++) for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) bulbs.setColorAt(n++, (ORDER[k] === s ? COL : DIM)[ORDER[k]]);
    });
    if (ch) for (const m of [lines, glow, bulbs]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
  upd(); return { g, upd };
}
/** indicators, brake and reversing lights for a car in traffic */
const LG = new THREE.BoxGeometry(0.07, 0.1, 0.16), AMB = new THREE.MeshBasicMaterial({ color: '#ffa21a', toneMapped: false }), RED = new THREE.MeshBasicMaterial({ color: '#ff2a1c', toneMapped: false }), WHI = new THREE.MeshBasicMaterial({ color: '#f4f6ff', toneMapped: false });
export function carLights(v, c, now) {
  if (!v.cl) {
    const mk = (m, list) => { const g = new THREE.Group(); for (const [x, y, z, s] of list) { const q = new THREE.Mesh(LG, m); q.position.set(x, y, z); if (s) q.scale.set(1, s, 1.2); g.add(q); } g.visible = false; v.g.add(g); return g; };
    v.cl = { L: mk(AMB, [[1.36, 0.56, -0.58], [-1.43, 0.66, -0.62]]), R: mk(AMB, [[1.36, 0.56, 0.58], [-1.43, 0.66, 0.62]]), B: mk(RED, [[-1.45, 0.64, -0.46, 1.2], [-1.45, 0.64, 0.46, 1.2]]), W: mk(WHI, [[-1.46, 0.5, -0.36], [-1.46, 0.5, 0.36]]) };
  }
  const on = Math.floor(now / 330) % 2 === 0, haz = (c.stun || 0) > 0;
  v.cl.L.visible = on && (haz || c.sig === -1); v.cl.R.visible = on && (haz || c.sig === 1); v.cl.B.visible = !c.backing && ((c.a || 0) < -8 || (c.v || 0) < 1.5); v.cl.W.visible = !!c.backing;
}
