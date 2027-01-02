// @ts-nocheck
// Fewer, bigger pieces: everything that never moves is baked together by material, so detailed streets stay cheap to draw.
import * as THREE from 'three';
import { four, footOf } from './bend';
const v3 = new THREE.Vector3(), nm = new THREE.Matrix3();
/** bake a list of meshes (same material) into one geometry, in the space given by `inv`. foot: where each of them stands (bend.ts) */
function bake(list, inv, foot = null) {
  let n = 0; const uvs = list.some(m => m.geometry.attributes.uv), cols = list.some(m => m.geometry.attributes.color); for (const m of list) n += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = uvs ? new Float32Array(n * 2) : null, C = cols ? new Float32Array(n * 3).fill(1) : null, M = new THREE.Matrix4(), F = foot ? new Int16Array(n * 4) : null; let o = 0;
  for (const m of list) {
    const g = m.geometry, p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, ix = g.index; M.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(M); const flip = M.determinant() < 0, cnt = ix ? ix.count : p.count; if (F) { const q = four(foot.get(m)); if (q[2]) for (let i = o * 4, e = i + cnt * 4; i < e; i += 4) { F[i] = q[0]; F[i + 1] = q[1]; F[i + 2] = q[2]; F[i + 3] = q[3]; } }
    for (let i = 0; i < cnt; i++) { const s = flip ? i - i % 3 + (2 - i % 3) : i, k = ix ? ix.getX(s) : s; v3.fromBufferAttribute(p, k).applyMatrix4(M); P[o * 3] = v3.x; P[o * 3 + 1] = v3.y; P[o * 3 + 2] = v3.z; if (q) { v3.fromBufferAttribute(q, k).applyMatrix3(nm).normalize(); N[o * 3] = v3.x; N[o * 3 + 1] = v3.y; N[o * 3 + 2] = v3.z; } if (U && u) { U[o * 2] = u.getX(k); U[o * 2 + 1] = u.getY(k); } if (C && c) { C[o * 3] = c.getX(k); C[o * 3 + 1] = c.getY(k); C[o * 3 + 2] = c.getZ(k); } o++; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (F) g.setAttribute('aBend', new THREE.BufferAttribute(F, 4)); return g;
}
const plain = m => m.isMesh && !m.userData.moves && !m.isInstancedMesh && !Array.isArray(m.material) && m.visible;
/** merge the still parts of one model (a car body, say); `keep` = subtrees that move on their own */
export function mergeModel(root, keep = [], foot = null) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = new Map(), kept = new Set(keep);
  const walk = o => { if (kept.has(o)) return; if (o !== root && plain(o)) { const k = o.material.uuid + o.castShadow + o.renderOrder; (by.get(k) || by.set(k, []).get(k)).push(o); } for (const c of o.children) walk(c); }; walk(root);
  for (const l of by.values()) { if ((l.length < 2 && !foot) || l.some(m => m.children.length)) continue; const m = new THREE.Mesh(bake(l, inv, foot ? new Map(l.map(q => [q, foot])) : null), l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = true; m.renderOrder = l[0].renderOrder; for (const q of l) q.parent.remove(q); root.add(m); }
}
/** merge many still objects of a map into chunks (so whole streets off screen are skipped) */
export function mergeStatic(objs, into, size = 21) { for (const _ of mergeSteps(objs, into, size)); }
/** the same, a piece at a time */
export function* mergeSteps(objs, into, size = 21, feet = false) {
  const by = new Map(), id = new THREE.Matrix4(), foot = feet ? new Map() : null;
  let n = 0; for (const r of objs) { if (++n % (feet ? 15 : 40) === 0) yield; r.updateMatrixWorld(true); const cx = Math.floor(r.position.x / size), cz = Math.floor(r.position.z / size), ft = feet ? r.userData.foot || footOf(r) : null; r.traverse(m => { if (!plain(m)) return; if (foot) foot.set(m, ft); const k = [cx, cz, m.material.uuid, m.castShadow, m.renderOrder].join(); (by.get(k) || by.set(k, []).get(k)).push(m); }); }
  for (const l of by.values()) { const m = new THREE.Mesh(bake(l, id, foot), l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; m.renderOrder = l[0].renderOrder; m.matrixAutoUpdate = false; into.add(m); yield; }
  for (const r of objs) { if (++n % 80 === 0) yield; const dead = []; r.traverse(m => { if (plain(m)) dead.push(m); }); for (const m of dead) m.parent.remove(m); if (r.children.length === 0 && r.parent) r.parent.remove(r); }
}
