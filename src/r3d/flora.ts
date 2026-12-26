// @ts-nocheck
import { shared } from './shared';
// Plants for the cinematic look: lumpy leafy canopies covered in leaf cards (trees, pines, cypresses, bushes, hedges)
// and real grass: thousands of little tufts on the lawns and weedy patches, swaying in the wind (one instanced draw).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _m = new Map();
const memo = (k, f) => _m.has(k) ? _m.get(k) : (_m.set(k, shared(f())), _m.get(k));
const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** a cluster of small leaves on a transparent card (white-ish, tinted by the material colour) */
const leafCard = (kind) => memo('leafCard' + kind, () => tex(128, 128, (g, w, h) => {
  let sd = kind === 'needle' ? 3 : 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (kind === 'needle' ? 90 : 46); i++) {
    const x = 18 + r() * 92, y = 18 + r() * 92, a = r() * Math.PI, l = kind === 'needle' ? 14 + r() * 10 : 9 + r() * 8, wd = kind === 'needle' ? 1.4 : 4 + r() * 3;
    const v = Math.floor(150 + r() * 105);
    g.fillStyle = `rgb(${v - 30},${v},${v - 50})`;
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, wd, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(40,60,30,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore();
  }
}));
const coreTex = memo('coreTex', () => { const t = tex(128, 128, (g, w, h) => { g.fillStyle = '#c8d8b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 120 + Math.random() * 120; g.fillStyle = `rgba(${v - 40},${v},${v - 60},0.55)`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 1 + Math.random() * 2, Math.random() * 3, 0, 7); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });

export const foliageCore = (c) => memo('fcore' + c, () => new THREE.MeshStandardMaterial({ color: c, map: coreTex, roughness: 0.92, vertexColors: true }));
export const foliageCards = (c, kind = 'leaf') => memo('fcards' + c + kind, () => new THREE.MeshStandardMaterial({ color: c, map: leafCard(kind), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }));

/** a lumpy sphere (noise-displaced), shaded darker underneath, plus leaf cards scattered over its surface */
function blob(r, seed, sx = 1, sy = 1, sz = 1, cards = 26, kind = 'leaf') {
  const core = new THREE.IcosahedronGeometry(r, 3), p = core.attributes.position, v = new THREE.Vector3(), cols = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const d = 1 + 0.16 * Math.sin(n.x * 5.1 + seed) * Math.sin(n.y * 4.3 + seed * 1.7) + 0.1 * Math.sin(n.z * 7.7 + seed * 2.3) + 0.06 * hash(i, seed);
    v.copy(n).multiplyScalar(r * d); v.x *= sx; v.y *= sy; v.z *= sz; p.setXYZ(i, v.x, v.y, v.z);
    const sh = 0.55 + 0.45 * Math.max(0, Math.min(1, (n.y + 0.6) / 1.4));   // darker underside
    cols.push(sh, sh, sh);
  }
  core.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); core.computeVertexNormals();
  const parts = [];
  for (let i = 0; i < cards; i++) {
    const u = hash(i, seed, 1) * 2 - 1, th = hash(i, seed, 2) * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const n = new THREE.Vector3(s * Math.cos(th), u * 0.9 + 0.1, s * Math.sin(th)).normalize();
    const q = new THREE.PlaneGeometry(r * 0.75, r * 0.75);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), n, new THREE.Vector3(0, 1, 0));
    q.rotateZ(hash(i, seed, 3) * 3); q.applyMatrix4(m);
    q.translate(n.x * r * 0.95 * sx, n.y * r * 0.95 * sy, n.z * r * 0.95 * sz);
    parts.push(ni(q));
  }
  return { core, cards: parts.length ? mergeGeometries(parts) : null };
}
const place = (geo, x, y, z) => { const g = geo.clone(); g.translate(x, y, z); return g; };
const ni = (g) => g.index ? g.toNonIndexed() : g;

/** canopy for a broad-leaved tree: 5-7 lumps around a big top lump. Returns { core, cards } geometries (memoised variants) */
export function canopy(variant) {
  return memo('canopy' + variant, () => {
    const cores = [], cards = [], n = 5 + (variant % 3);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + variant, rr = 0.75 + hash(i, variant, 9) * 0.35, b = blob(rr, variant * 10 + i, 1, 0.85, 1, 22);
      const x = Math.cos(a) * 0.78, y = 0.85 + hash(i, variant, 4) * 0.6, z = Math.sin(a) * 0.78;
      cores.push(ni(place(b.core, x, y, z))); if (b.cards) cards.push(place(b.cards, x, y, z));
    }
    const top = blob(1.15, variant * 10 + 9, 1, 0.9, 1, 34); cores.push(ni(place(top.core, 0, 1.75, 0))); if (top.cards) cards.push(place(top.cards, 0, 1.75, 0));
    return { core: mergeGeometries(cores), cards: mergeGeometries(cards) };
  });
}
/** pine: stacked, ragged tiers of needles */
export function pineTiers(variant) {
  return memo('pine' + variant, () => {
    const cores = [], cards = [], n = 6;
    for (let i = 0; i < n; i++) {
      const r = 1.32 * Math.pow(1 - i / (n + 0.4), 0.85) + 0.12, h = 1.05 - i * 0.05, y0 = i * 0.62, seg = 44, c = new THREE.ConeGeometry(r, h, seg, 4, true), p = c.attributes.position, v = new THREE.Vector3(), cols = [], lobes = 11 - i;
      for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); const a = Math.atan2(v.z, v.x), u = Math.min(1, Math.hypot(v.x, v.z) / r), lob = Math.abs(Math.sin(a * lobes / 2 + i * 1.3 + variant)), jag = 1 - 0.13 * (1 - lob) * u; p.setXYZ(k, v.x * jag, v.y - u * u * 0.16 * lob + 0.03 * Math.sin(a * 5 + i), v.z * jag); const sh = 0.5 + 0.5 * (1 - u) * 0.6 + 0.22 * lob * u + i * 0.03; cols.push(sh, sh, sh); }
      c.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); c.computeVertexNormals();
      cores.push(ni(place(c, 0, y0, 0)));
      const rows = 3; for (let q = 0; q < rows; q++) { const u = 1 - q * 0.27, m = Math.round((20 - i * 2) * u); for (let k = 0; k < m; k++) { const a = (k + hash(k, i * 7 + q, variant) * 0.8) / m * Math.PI * 2, s = 0.5 + hash(k, i, variant + 5) * 0.22, g = new THREE.PlaneGeometry(s * 0.85, s); g.rotateX(-1.02 + (hash(k, q, 3) - 0.5) * 0.4); g.rotateY(-a + Math.PI / 2); g.translate(Math.cos(a) * r * u * 0.93, y0 + h / 2 - h * u - 0.02, Math.sin(a) * r * u * 0.93); cards.push(g.index ? g.toNonIndexed() : g); } }
    }
    return { core: mergeGeometries(cores), cards: mergeGeometries(cards) };
  });
}
/** cypress: one tall lumpy flame */
export function cypressShape(variant) {
  return memo('cyp' + variant, () => { const b = blob(0.62, 40 + variant, 1, 3.2, 1, 40, 'needle'); return { core: ni(b.core), cards: b.cards }; });
}
/** bush: three or four lumps */
export function bushShape(variant) {
  return memo('bush' + variant, () => {
    const cores = [], cards = [];
    for (let i = 0; i < 4; i++) { const b = blob(0.36 + (i % 2) * 0.1, 70 + variant * 5 + i, 1, 0.85, 1, 12); const x = (i % 2 - 0.5) * 0.5, y = 0.38 + (i > 1 ? 0.18 : 0), z = i > 1 ? -0.18 : 0.18; cores.push(ni(place(b.core, x, y, z))); cards.push(place(b.cards, x, y, z)); }
    return { core: mergeGeometries(cores), cards: mergeGeometries(cards) };
  });
}
/** a leafy skin of cards over a hedge box (w x 1 x d), so it isn't a smooth green brick */
export function hedgeCards(w, d) {
  return memo('hedge' + w + ',' + d, () => {
    const parts = [];
    const nx = Math.max(2, Math.round(w * 3)), nz = Math.max(2, Math.round(d * 3));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = new THREE.PlaneGeometry(0.45, 0.45); q.rotateX(-Math.PI / 2 + (hash(i, j) - 0.5) * 0.8); q.rotateY(hash(j, i) * 3); q.translate(-w / 2 + (i + 0.5) * w / nx, 1.0 + hash(i, j, 5) * 0.06, -d / 2 + (j + 0.5) * d / nz); parts.push(ni(q)); }
    for (const sd of [-1, 1]) for (let i = 0; i < nx; i++) for (let k = 0; k < 3; k++) { const q = new THREE.PlaneGeometry(0.42, 0.42); q.rotateY(sd > 0 ? 0 : Math.PI); q.rotateZ(hash(i, k, sd) * 3); q.translate(-w / 2 + (i + 0.5) * w / nx, 0.2 + k * 0.32, sd * (d / 2 + 0.02)); parts.push(ni(q)); }
    return mergeGeometries(parts);
  });
}

// ---------------- grass ----------------
/** one tuft: 7 thin curved blades fanned out, base colour dark, tips light (vertex colours) */
const tuftGeo = memo('tuft', () => {
  const pos = [], col = [], idx = [];
  for (let b = 0; b < 7; b++) {
    const a = b / 7 * Math.PI * 2 + hash(b) * 0.8, lean = 0.12 + hash(b, 2) * 0.16, h = 0.22 + hash(b, 3) * 0.2, w = 0.025;
    const bx = Math.cos(a) * 0.05, bz = Math.sin(a) * 0.05, base = pos.length / 3;
    for (let s = 0; s <= 3; s++) {
      const t = s / 3, x = bx + Math.cos(a) * lean * t * t, z = bz + Math.sin(a) * lean * t * t, y = h * t, ww = w * (1 - t * 0.9);
      const px = -Math.sin(a) * ww, pz = Math.cos(a) * ww;
      pos.push(x - px, y, z - pz, x + px, y, z + pz);
      const c = 0.45 + 0.55 * t; col.push(c, c, c, c, c, c);
    }
    for (let s = 0; s < 3; s++) { const i = base + s * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
});

/** grass tufts on every lawn ('.') and weedy ('"') tile that has nothing standing on it; returns { mesh, update(t) } */
export function buildGrass(def, w, h, S_T, el, blocked) {
  const spots = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const g = def.ground[y][x]; if (g !== '.' && g !== '"') continue;
    if (blocked(x, y)) continue;
    const n = g === '"' ? 10 : 8;
    for (let k = 0; k < n; k++) spots.push([x + hash(x, y, k), y + hash(y, x, k + 7), g === '"' ? 1.5 + hash(x, k) * 0.7 : 0.8 + hash(k, y) * 0.5, hash(x * 3, y, k) * 6.28, hash(y, k, x)]);
  }
  if (!spots.length) return null;
  const mat = new THREE.MeshStandardMaterial({ color: '#7fb04e', vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 });
  const uni = { uTime: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uni.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float sway = sin(uTime * 1.6 + wp.x * 0.7 + wp.z * 0.5) * 0.06 + sin(uTime * 3.1 + wp.x * 2.3) * 0.02;
      transformed.x += sway * position.y * 3.0; transformed.z += sway * 0.6 * position.y * 3.0;`);
  };
  const m = new THREE.InstancedMesh(tuftGeo, mat, spots.length);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  spots.forEach(([x, y, sc, rot, tint], i) => {
    const wx = x * S_T, wz = y * S_T;
    p.set(wx, el(wx, wz), wz); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot); s.set(sc, sc * (0.8 + tint * 0.5), sc);
    M.compose(p, q, s); m.setMatrixAt(i, M);
    c.setHSL(0.24 + tint * 0.06, 0.45 + tint * 0.15, 0.36 + tint * 0.12); m.setColorAt(i, c);
  });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false;
  return { mesh: m, update: (t) => { uni.uTime.value = t; } };
}
