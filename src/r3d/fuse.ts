// @ts-nocheck
// A finished character, sixty little pieces, becomes a handful of skinned meshes: everything that is the same stuff (skin, cloth, plain
// colour...) is one mesh, whatever bone it hangs from, and one more mesh, never seen, does nothing but cast the shadow. Joints, eyelids and
// lips stay the groups they were, so the animation code doesn't know. Colour and roughness of each piece travel in its corners.
import * as THREE from 'three';
import { rimmed } from './daylight';
import { shared } from './shared';

/** drawn only while the shadow map is made (ScenePass turns the layer on) */
export const SHADOW_LAYER = 3;
// one depth material per kind of mesh: three's own is shared by all of them and looks up its program again at every change
export const DEPTH_SKIN = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), DEPTH_INST = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), DEPTH_INSTC = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
const CASTER = shared(new THREE.MeshBasicMaterial()); shared([DEPTH_SKIN, DEPTH_INST, DEPTH_INSTC]);
export function shadowKind(o) { if (!o.castShadow || o.customDepthMaterial || Array.isArray(o.material) || o.material.alphaTest > 0) return; if (o.isInstancedMesh) o.customDepthMaterial = o.instanceColor ? DEPTH_INSTC : DEPTH_INST; else if (o.isSkinnedMesh) o.customDepthMaterial = DEPTH_SKIN; }
/** renderer.shadowMap draws the shadow-only meshes, nobody else does */
export function shadowLayer(renderer) { const sm = renderer.shadowMap, f = sm.render.bind(sm); sm.render = (l, s, c) => { c.layers.enable(SHADOW_LAYER); f(l, s, c); c.layers.disable(SHADOW_LAYER); }; }

const coatOf = (m, sheen) => {   // the shader side: corner colour is stored as its root (dark tones need the steps), corner alpha is the roughness
  m.vertexColors = true; const f = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile');
  m.onBeforeCompile = (sh, r) => {
    if (own) f.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'vec3 coat = vColor.rgb * vColor.rgb * 4.0; diffuseColor.rgb *= coat;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vColor.a;');
    if (sheen) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n material.sheenColor = coat * ${sheen.toFixed(4)};`);
  };
  delete m.userData.rim; return m;
};
const near = (a, b) => Math.abs(a - b) < 0.012;
const kindOf = m => {   // [family, key]
  if (m.transparent || m.wireframe || m.alphaTest > 0 || m.vertexColors) return null; const e = m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0;
  if (m.userData.skin) return ['skin', 'skin' + m.side];
  if (m.isMeshPhysicalMaterial && m.userData.cloth && !m.map && !e && near(m.sheen, 0.45) && near(m.sheenColor.r, m.color.r * 1.35) && near(m.sheenColor.g, m.color.g * 1.35) && near(m.sheenColor.b, m.color.b * 1.35)) return ['cloth', 'cloth' + m.side + m.normalScale.x];
  if (m.type === 'MeshStandardMaterial' && !m.map && !m.normalMap && !m.bumpMap && !m.roughnessMap && !e && !m.metalness) return ['plain', 'plain' + m.side];
  return ['own', m.uuid];
};

/**
 * `keep`: groups that move by themselves (joints, lids); null = any group may move. `hide`: groups that are switched off and on with .visible.
 * `bones`/`inv`: the skeleton that the already bending pieces use.
 */
export function fuse(root, mats, o) {
  root.updateMatrixWorld(true);
  const bones = o.bones.map(b => b), inv = o.inv.slice(), idx = new Map(), keep = o.keep && new Set(o.keep), sets = new Map(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), N2 = new THREE.Matrix3(), v = new THREE.Vector3(), lin = new THREE.Color();
  const boneOf = p => { while (keep && p !== root && !keep.has(p) && !Object.prototype.hasOwnProperty.call(p, 'updateMatrixWorld')) p = p.parent; let i = idx.get(p); if (i === undefined) { i = bones.length; idx.set(p, i); bones.push(p); inv.push(new THREE.Matrix4()); } return i; };
  const all = []; root.traverse(m => { if (m.isMesh) all.push(m); });
  const casters = [], gone = [];
  for (const m of all) {
    if (m.children.length || Array.isArray(m.material) || m.renderOrder || m.morphTargetInfluences?.length) continue; const k = kindOf(m.material); if (!k) continue;
    if (k[0] === 'cloth' && !m.geometry.attributes.uv1) continue;
    const at = k[1] + (m.geometry.attributes.uv ? '' : '-') ; let q = sets.get(at); if (!q) sets.set(at, q = { fam: k[0], mat: m.material, l: [] }); q.l.push(m); gone.push(m); if (m.castShadow) casters.push(m);
  }
  if (!gone.length) return null;
  const place = m => { if (m.isSkinnedMesh) return -1; const b = boneOf(m.parent); M.copy(bones[b].matrixWorld).invert(); N.setFromMatrix4(M).multiply(N2.getNormalMatrix(m.matrixWorld)); M.multiply(m.matrixWorld); return b; };   // the shader turns a normal with the bone itself, so what a squeezed bone would do to it is taken out here
  const bake = (l, fam, base, thin) => {
    let n = 0, t = 0; for (const m of l) { const g = m.geometry; n += g.attributes.position.count; t += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(n * 3), Nn = thin ? null : new Int8Array(n * 4), U = !thin && fam !== 'plain' && l[0].geometry.attributes.uv ? new Float32Array(n * 2) : null, U1 = !thin && l[0].material.normalMap && l.every(m => m.geometry.attributes.uv1) ? new Float32Array(n * 2) : null, C = !thin && fam !== 'own' ? new Uint8Array(n * 4) : null, SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(t) : new Uint16Array(t); let a = 0, i0 = 0;
    for (const m of l) {
      const g = m.geometry, p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, u1 = g.attributes.uv1, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index, b = place(m), rigid = b >= 0, flip = rigid && M.determinant() < 0;
      let cr = 255, cg = 255, cb = 255, ca = 255;
      if (C) { const mm = m.material; if (fam === 'skin') { lin.set(mm.userData.base); const r = c => Math.min(255, Math.round(Math.sqrt(c / 4) * 255)); lin.r /= Math.max(1e-4, base.r); lin.g /= Math.max(1e-4, base.g); lin.b /= Math.max(1e-4, base.b); cr = r(lin.r); cg = r(lin.g); cb = r(lin.b); } else { cr = Math.min(255, Math.round(Math.sqrt(mm.color.r / 4) * 255)); cg = Math.min(255, Math.round(Math.sqrt(mm.color.g / 4) * 255)); cb = Math.min(255, Math.round(Math.sqrt(mm.color.b / 4) * 255)); } ca = Math.round(Math.min(1, mm.roughness) * 255); }
      // plain arrays all the way: this runs for forty thousand corners every time somebody new turns the corner
      const n0 = p.count, pa = p.array, na = q.array, e = M.elements, w = N.elements, fast = !p.isInterleavedBufferAttribute && !q.isInterleavedBufferAttribute && !p.normalized && !q.normalized;
      if (!fast) throw new Error('fuse: unusual geometry');
      if (rigid) for (let i = 0, o3 = a * 3; i < n0; i++, o3 += 3) { const x = pa[i * 3], y = pa[i * 3 + 1], z = pa[i * 3 + 2]; P[o3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      else P.set(n0 * 3 === pa.length ? pa : pa.subarray(0, n0 * 3), a * 3);
      if (Nn) for (let i = 0, o4 = a * 4; i < n0; i++, o4 += 4) { let x = na[i * 3], y = na[i * 3 + 1], z = na[i * 3 + 2]; if (rigid) { const X = w[0] * x + w[3] * y + w[6] * z, Y = w[1] * x + w[4] * y + w[7] * z; z = w[2] * x + w[5] * y + w[8] * z; x = X; y = Y; } const l = 127 / (Math.sqrt(x * x + y * y + z * z) || 1); Nn[o4] = Math.round(x * l); Nn[o4 + 1] = Math.round(y * l); Nn[o4 + 2] = Math.round(z * l); }
      if (U && u) U.set(u.array.length === n0 * 2 ? u.array : u.array.subarray(0, n0 * 2), a * 2); if (U1) U1.set(u1.array.length === n0 * 2 ? u1.array : u1.array.subarray(0, n0 * 2), a * 2);
      if (C) { const q4 = cr | cg << 8 | cb << 16 | ca << 24; new Int32Array(C.buffer).fill(q4, a, a + n0); }
      if (rigid) { new Int32Array(SI.buffer).fill(b, a, a + n0); new Int32Array(SW.buffer).fill(255, a, a + n0); }
      else for (let i = 0; i < n0; i++) { const j = a + i; let left = 255, big = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = Math.round(sw.array[i * 4 + k] * 255); SI[j * 4 + k] = si.array[i * 4 + k]; SW[j * 4 + k] = w; left -= w; if (w > bw) { bw = w; big = k; } } SW[j * 4 + big] += left; }
      const c = ix ? ix.count : p.count; const xa = ix && ix.array; if (flip) for (let i = 0; i < c; i += 3) { I[i0 + i] = a + (xa ? xa[i + 2] : i + 2); I[i0 + i + 1] = a + (xa ? xa[i + 1] : i + 1); I[i0 + i + 2] = a + (xa ? xa[i] : i); } else for (let i = 0; i < c; i++) I[i0 + i] = a + (xa ? xa[i] : i); a += p.count; i0 += c;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (Nn) g.setAttribute('normal', new THREE.BufferAttribute(Nn, 4, true)); if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (U1) g.setAttribute('uv1', new THREE.BufferAttribute(U1, 2)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  };
  const made = [], used = new Set(), put = (g, mat) => { const m = new THREE.SkinnedMesh(g, mat); g.boundingSphere = m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9 * (o.tall || 1), 0), 2.1 * (o.tall || 1)); m.boundingBox = new THREE.Box3(new THREE.Vector3(-2, -1, -2), new THREE.Vector3(2, 3, 2)); m.castShadow = false; made.push(m); return m; };
  for (const q of sets.values()) {
    let mat = q.mat; const base = q.fam === 'skin' ? new THREE.Color(q.mat.userData.base) : null;
    if (q.fam !== 'own') { mat = q.mat.clone(); mat.userData = { ...q.mat.userData }; mat.onBeforeCompile = q.fam === 'skin' ? q.mat.userData.skinShader : NOOP; if (q.fam !== 'skin') mat.color.set(0xffffff); coatOf(mat, q.fam === 'cloth' ? 1.35 * 0.45 : 0); rimmed(mat); mat.customProgramCacheKey = () => 'xgCoat' + q.fam; }
    put(bake(q.l, q.fam, base, false), mat).receiveShadow = true; used.add(mat);
  }
  if (casters.length) { const m = put(bake(casters, 'own', null, true), CASTER); m.castShadow = true; m.layers.set(SHADOW_LAYER); m.customDepthMaterial = DEPTH_SKIN; m.userData.caster = 1; }
  // hands keep something at the front of their list: the pointing finger (emo.ts) squeezes the mitten through it
  for (const m of gone) m.parent.remove(m);
  const S = new THREE.Skeleton(bones, inv); for (const m of made) { m.bind(S, new THREE.Matrix4()); root.add(m); }
  for (const g of o.hide || []) { const f = THREE.Object3D.prototype.updateMatrixWorld, z = new THREE.Vector3(0, 0, 0); g.updateMatrixWorld = function (force) { f.call(this, force); if (!this.visible) this.matrixWorld.scale(z); }; }
  const left = new Set(); root.traverse(m => { if (m.isMesh && !m.userData.caster) left.add(m.material); shadowKind(m); if (m.isMesh && !m.material.transparent) m.receiveShadow = true; });
  return { skeleton: S, mats: mats.filter(m => left.has(m)).concat([...used].filter(m => !mats.includes(m))) };
}
const NOOP = () => { };
