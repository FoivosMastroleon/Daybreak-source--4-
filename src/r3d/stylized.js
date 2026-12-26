// Stylized-realistic 3D characters, built procedurally in three.js.
// Target look: modern animated-film style: long faces and necks, big noses and ears, heavy droopy lids,
// physically based skin (sheen, freckles) and cloth (fabric normal map), lit by a real environment.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function tex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// ---------- shared textures ----------
const fabricNormal = tex(256, 256, (g, w, h) => {
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, weave = Math.sin(x * 1.6) * Math.sin(y * 1.6) * 18 + (rnd() - 0.5) * 26; img.data[i] = 128 + weave; img.data[i + 1] = 128 + Math.sin((x + y) * 0.8) * 10 + (rnd() - 0.5) * 20; img.data[i + 2] = 255; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
}, false); fabricNormal.repeat.set(6, 6);
const _memo = new Map(); const memo = (k, f) => _memo.has(k) ? _memo.get(k) : (_memo.set(k, f()), _memo.get(k));
function skinTex(base, freckles) {
  return memo('skin' + base + freckles, () => tex(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '120,60,40' : '255,230,210'},${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    if (freckles) for (let i = 0; i < 260; i++) { const x = w * 0.75 + (rnd() - 0.5) * w * 0.22, y = h * 0.45 + (rnd() - 0.5) * h * 0.25; g.fillStyle = `rgba(150,80,50,${0.12 + rnd() * 0.22})`; g.beginPath(); g.arc(x, y, 0.4 + rnd() * 0.7, 0, 7); g.fill(); }
    // warm blush around the cheeks and nose area (front of the head = u 0.75)
    const gr = g.createRadialGradient(w * 0.75, h * 0.52, 0, w * 0.75, h * 0.52, w * 0.12); gr.addColorStop(0, 'rgba(230,110,95,0.28)'); gr.addColorStop(1, 'rgba(230,110,95,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }));
}
const skinMat = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: skinTex(c, o.freckles), roughness: 0.52, sheen: 0.5, sheenRoughness: 0.55, sheenColor: new THREE.Color('#ff8f7a'), clearcoat: 0.06, clearcoatRoughness: 0.7 });
const tint = (c, k) => new THREE.Color(c).multiplyScalar(k);
const cloth = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: o.r ?? 0.9, sheen: 0.6, sheenRoughness: 0.8, sheenColor: tint(c, 1.6), normalMap: fabricNormal, normalScale: new THREE.Vector2(0.35, 0.35), map: o.map || null });
const plastic = (c, r = 0.45) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.3, clearcoatRoughness: 0.5 });
const hairMat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, sheen: 1, sheenRoughness: 0.35, sheenColor: tint(c, 2.6), normalMap: fabricNormal, normalScale: new THREE.Vector2(0.9, 0.9) });
function eyeTex(iris) {
  return memo('eye' + iris, () => tex(512, 256, (g, w, h) => {
    g.fillStyle = '#f4efe8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(200,70,70,${0.08 + rnd() * 0.12})`; g.lineWidth = 1; g.beginPath(); const y = h * 0.5 + (rnd() - 0.5) * h * 0.7; g.moveTo(w * 0.75 + (rnd() < 0.5 ? -1 : 1) * w * 0.25, y); g.quadraticCurveTo(w * 0.75 + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 40, w * 0.75 + (rnd() - 0.5) * 40, h * 0.5 + (rnd() - 0.5) * 40); g.stroke(); }
    const cx = w * 0.75, cy = h * 0.5, r = w * 0.068;
    const gr = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r); gr.addColorStop(0, tint(iris, 1.5).getStyle()); gr.addColorStop(0.7, iris); gr.addColorStop(1, tint(iris, 0.45).getStyle());
    g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, r, r * 2, 0, 0, 7); g.fill();
    for (let i = 0; i < 50; i++) { const a = rnd() * 7; g.strokeStyle = `rgba(255,255,255,${rnd() * 0.25})`; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.35, cy + Math.sin(a) * r * 0.7); g.lineTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 1.9); g.stroke(); }
    g.fillStyle = '#0c0a0c'; g.beginPath(); g.ellipse(cx, cy, r * 0.42, r * 0.84, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,15,20,0.8)'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, r, r * 2, 0, 0, 7); g.stroke();
  }));
}

// ---------- the head: a dense sphere sculpted with smooth deformations ----------
function sculpt(x, y, z, P) {
  let X = x * 0.8, Y = y * 1.15, Z = z * 0.92;
  // long lower face: stretch down, narrow towards the chin, push the jaw forward (ref: long droopy face)
  if (y < 0.15) { const t = (0.15 - y) / 1.15; Y -= t * P.jaw; X *= 1 - t * P.narrow; if (z < 0) Z -= t * t * 0.32 * (-z); }
  if (z > 0 && y > -0.3) Z *= 1.1;                          // round back of the skull
  const front = Math.max(0, -z);
  for (const s of [-1, 1]) {                                 // eye sockets
    const dx = x - s * 0.34, dy = y - 0.22, d2 = dx * dx + dy * dy * 1.6;
    Z += 0.09 * Math.exp(-d2 / 0.028) * front;
    const cx = x - s * 0.42, cy = y + 0.06; Z -= 0.05 * Math.exp(-(cx * cx + cy * cy) / 0.03) * front;   // cheekbones
  }
  Z -= P.brow * Math.exp(-((y - 0.42) ** 2) / 0.008) * Math.exp(-(x * x) / 0.35) * front;              // brow ridge
  Z -= P.chin * Math.exp(-((y + 0.92) ** 2) / 0.03) * Math.exp(-(x * x) / 0.06) * front;              // chin
  return new THREE.Vector3(X, Y, Z);
}
function headGeo(P) { return memo('head' + JSON.stringify(P), () => headGeo0(P)); }
function headGeo0(P) {
  const g = new THREE.SphereGeometry(1, 96, 72), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = sculpt(v.x, v.y, v.z, P); p.setXYZ(i, s.x, s.y, s.z); }
  g.computeVertexNormals(); return g;
}
const on = (P, x, y, z) => { const n = new THREE.Vector3(x, y, z).normalize(); return sculpt(n.x, n.y, n.z, P); };
const tube = (pts, r, mat, closed = false) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 24, r, 10, closed), mat);

// ---------- cast ----------
export const CAST3D = {
  marmito: { skin: '#f0c3a0', freckles: true, hair: '#6a3a1a', iris: '#3d8a4a', lids: 0.5, brows: -0.12, jaw: 0.5, narrow: 0.42, brow: 0.05, chin: 0.06, nose: 1.0, ears: 1.05,
    cap: { color: '#2f8a4a', back: true }, top: { kind: 'hoodie', color: '#2fa257', hood: '#e2c33a', zip: true }, pants: '#2c3d73', shoe: '#e84a3a', sole: '#f4f4f4', mouth: 'pout' },
  petar: { skin: '#dfae8a', hair: '#2a1e16', iris: '#6a4a2a', lids: 0.58, brows: 0.05, jaw: 0.72, narrow: 0.5, brow: 0.04, chin: 0.1, nose: 1.25, ears: 1.2, goatee: true, mustache: true,
    top: { kind: 'hoodie', color: '#8f86b8', hood: '#8f86b8', hoodUp: true }, pants: '#3e3e48', shoe: '#2a2a30', sole: '#f4f4f4', mouth: 'smirk', height: 1.06, thin: 0.88 },
  gioni: { skin: '#e2b088', hair: null, beard: '#2e2018', iris: '#3a2410', lids: 0.52, brows: -0.22, jaw: 0.42, narrow: 0.2, brow: 0.09, chin: 0.04, nose: 1.15, ears: 0.95,
    top: { kind: 'jacket', color: '#5a3420', inner: '#16161a', chain: true }, pants: '#1e1e22', shoe: '#14141a', sole: '#2a2a30', mouth: 'flat', bulk: 1.28, bald: true },
  cop: { skin: '#eac29a', hair: '#3a2a1a', iris: '#3a5a8a', lids: 0.5, brows: -0.05, jaw: 0.55, narrow: 0.35, brow: 0.06, chin: 0.08, nose: 1.1, ears: 1, mustache: true,
    cap: { color: '#1d2a5a', police: true }, top: { kind: 'jacket', color: '#2a3f8a', inner: '#9ab0e0' }, pants: '#1d2a4a', shoe: '#141414', sole: '#222', mouth: 'flat' },
  agapoulas: { skin: '#e8bc94', hair: '#c8c8c8', iris: '#5a4a2a', lids: 0.56, brows: 0.12, jaw: 0.45, narrow: 0.25, brow: 0.05, chin: 0.05, nose: 1.45, ears: 1.25, mustache: true, sideHair: true,
    top: { kind: 'tee', color: '#f2efe6' }, pants: '#4a4a52', shoe: '#5a3a24', sole: '#3a2418', mouth: 'smile', height: 0.94, bulk: 1.15, bald: true },
};

/** build a character, feet at y = 0, facing -z. Returns handles for posing */
export function makeChar(L) {
  const root = new THREE.Group(), H = L.height || 1, B = L.bulk || 1, T = L.thin || 1;
  const skin = skinMat(L.skin, { freckles: L.freckles });
  const add = (parent, geo, mat, x, y, z, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  // ---- legs, jeans, sneakers ----
  const jeans = cloth(L.pants, { r: 0.95 }), legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.1 * B, 0.86 * H, 0); root.add(hip);
    add(hip, new THREE.CapsuleGeometry(0.075 * B * T, 0.62 * H, 8, 20), jeans, 0, -0.38 * H, 0, { s: [1, 1, 0.92] });
    const foot = new THREE.Group(); foot.position.set(0, -0.8 * H, -0.03); hip.add(foot);
    add(foot, new RoundedBoxGeometry(0.13, 0.1, 0.3, 4, 0.045), plastic(L.shoe, 0.6), 0, 0.03, -0.03);
    add(foot, new RoundedBoxGeometry(0.15, 0.045, 0.33, 4, 0.02), plastic(L.sole, 0.7), 0, -0.035, -0.035);
    add(foot, new THREE.SphereGeometry(0.06, 20, 14), plastic(L.sole, 0.6), 0, 0.0, -0.15, { s: [1.05, 0.6, 0.8] });
    legs.push(hip);
  }
  // ---- torso ----
  const top = L.top, topMat = cloth(top.color, { map: top.zip || top.inner ? tex(1024, 512, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    if (top.inner) { g.fillStyle = new THREE.Color(top.inner).getStyle(); g.beginPath(); g.moveTo(w * 0.5 - 70, 0); g.lineTo(w * 0.5 + 70, 0); g.lineTo(w * 0.5 + 24, h); g.lineTo(w * 0.5 - 24, h); g.fill(); }
    if (top.zip) { g.fillStyle = '#d8d8d8'; g.fillRect(w * 0.5 - 6, 40, 12, h - 60); g.fillStyle = '#909090'; for (let y = 44; y < h - 24; y += 8) g.fillRect(w * 0.5 - 6, y, 12, 3); }
  }) : null });
  if (topMat.map) { topMat.map.wrapS = topMat.map.wrapT = THREE.ClampToEdgeWrapping; topMat.color.set(top.color); }
  const prof = [[0.0, 0.0], [0.19, 0.0], [0.215, 0.05], [0.225, 0.2], [0.225, 0.36], [0.222, 0.46], [0.205, 0.52], [0.15, 0.565], [0.07, 0.59], [0.0, 0.595]].map(([r, y]) => new THREE.Vector2(r * B, y * H));
  add(root, new THREE.LatheGeometry(prof, 48), topMat, 0, 0.8 * H, 0, { s: [1, 1, 0.68] });
  if (top.kind === 'hoodie' && !top.hoodUp) add(root, new THREE.TorusGeometry(0.12 * B, 0.055, 16, 40), cloth(top.hood), 0, 1.36 * H, 0.03, { r: [Math.PI / 2 - 0.3, 0, 0], s: [1, 1.15, 1] });
  if (top.kind === 'hoodie') for (const s of [-1, 1]) add(root, new THREE.CylinderGeometry(0.006, 0.006, 0.18, 8), cloth('#f0f0f0'), s * 0.05, 1.22 * H, -0.165 * B, { r: [0.12, 0, 0] });
  if (top.chain) add(root, new THREE.TorusGeometry(0.11 * B, 0.012, 10, 48), new THREE.MeshPhysicalMaterial({ color: 0xf0c040, metalness: 1, roughness: 0.25 }), 0, 1.25 * H, -0.09 * B, { r: [1.2, 0, 0] });
  // ---- arms + hands ----
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.215 * B, 1.29 * H, 0); root.add(sh);
    add(sh, new THREE.CapsuleGeometry(0.058 * B * T, 0.46 * H, 8, 18), top.kind === 'tee' ? skin : topMat, 0, -0.27 * H, 0);
    if (top.kind === 'tee') add(sh, new THREE.CylinderGeometry(0.075 * B, 0.07 * B, 0.16, 20), topMat, 0, -0.06, 0);
    else add(sh, new THREE.CylinderGeometry(0.066 * B, 0.066 * B, 0.06, 20), cloth(tint(top.color, 0.75)), 0, -0.5 * H, 0);
    const hand = new THREE.Group(); hand.position.set(0, -0.6 * H, 0); sh.add(hand);
    add(hand, new THREE.SphereGeometry(0.05, 20, 16), skin, 0, 0, 0, { s: [0.75, 1.15, 0.95] });
    add(hand, new THREE.CapsuleGeometry(0.028, 0.05, 6, 12), skin, 0, -0.055, -0.012, { r: [0.35, 0, Math.PI / 2], s: [1, 1, 0.9] });
    add(hand, new THREE.CapsuleGeometry(0.014, 0.035, 4, 8), skin, -s * 0.03, -0.02, -0.028, { r: [0.5, 0, s * 0.5] });
    sh.rotation.z = s * 0.07; arms.push(sh);
  }
  // ---- long neck ----
  add(root, new THREE.CylinderGeometry(0.052, 0.068, 0.3, 24), skin, 0, 1.47 * H, 0.01);
  // ---- head ----
  const head = new THREE.Group(); head.position.set(0, 1.8 * H, 0); head.scale.setScalar(1.3); root.add(head);
  const P = { jaw: L.jaw, narrow: L.narrow, brow: L.brow, chin: L.chin }, R = 0.165;
  const hg = new THREE.Group(); hg.scale.setScalar(R); head.add(hg);
  add(hg, headGeo(P), skin, 0, 0, 0);
  // eyes + lids
  const eyeM = new THREE.MeshPhysicalMaterial({ map: eyeTex(L.iris), roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
  for (const s of [-1, 1]) {
    const c = on(P, s * 0.34, 0.22, -0.9); const er = 0.2;
    const eye = new THREE.Group(); eye.position.set(c.x, c.y, c.z + er * 0.12); hg.add(eye);
    add(eye, new THREE.SphereGeometry(er, 32, 24), eyeM, 0, 0, 0, { r: [0, -s * 0.12, 0] });
    const lid = L.lids;
    add(eye, new THREE.SphereGeometry(er * 1.1, 40, 24, 0, Math.PI * 2, 0, Math.PI * lid), skin, 0, 0, 0, { r: [-0.2, 0, s * 0.15] });
    add(eye, new THREE.SphereGeometry(er * 1.06, 32, 12, 0, Math.PI * 2, Math.PI * 0.8, Math.PI * 0.2), skin, 0, 0, 0, { r: [0.25, 0, 0] });
    // the lid's edge: a soft dark lash line
    const ly = er * 1.09 * Math.cos(Math.PI * lid), lr = er * 1.09 * Math.sin(Math.PI * lid);
    const edge = add(eye, new THREE.TorusGeometry(lr, 0.012, 8, 40, Math.PI), new THREE.MeshStandardMaterial({ color: 0x3a2a24, roughness: 0.8 }), 0, ly, 0, { r: [Math.PI / 2, 0, 0] }); edge.rotation.z = s * 0.18; edge.rotateX(-0.15); edge.rotation.y = 0; edge.scale.set(1, 1, 1);
    // brows: a soft hairy strip
    if (L.hair || L.beard) {
      const bc = hairMat(L.hair || L.beard), b0 = on(P, s * 0.14, 0.56 - L.brows * 0.5, -0.95), b1 = on(P, s * 0.52, 0.56 + L.brows * 0.3, -0.85);
      hg.add(tube([[b0.x, b0.y, b0.z - 0.09], [(b0.x + b1.x) / 2, (b0.y + b1.y) / 2 + 0.05, (b0.z + b1.z) / 2 - 0.1], [b1.x, b1.y, b1.z - 0.06]], 0.05, bc));
    }
  }
  // the big nose
  const nb = on(P, 0, -0.02, -1), nm = skinMat('#eea08a');
  add(hg, new THREE.SphereGeometry(0.21 * L.nose, 32, 24), nm, 0, nb.y - 0.1, nb.z - 0.1 * L.nose, { s: [0.92, 0.88, 1.0] });
  add(hg, new THREE.SphereGeometry(0.12 * L.nose, 24, 16), skin, 0, nb.y + 0.06, nb.z + 0.02, { s: [0.8, 1.4, 0.9] });
  // ears
  for (const s of [-1, 1]) { const e = on(P, s, 0.05, 0.05); add(hg, new THREE.SphereGeometry(0.24 * L.ears, 28, 20), skinMat('#ee9e88'), e.x + s * 0.06, e.y - 0.06, e.z + 0.02, { s: [0.36, 1, 0.72], r: [0, s * 0.45, s * 0.15] }); }
  // mouth: a soft seam and a lower lip
  const m = on(P, 0, -0.38, -1), lipM = skinMat('#d98a7a');
  const w = L.mouth === 'smile' ? 0.22 : 0.2, curve = L.mouth === 'smile' ? -0.06 : L.mouth === 'smirk' ? 0.03 : 0.02;
  hg.add(tube([[-w, m.y + curve, m.z + 0.05], [0, m.y, m.z - 0.012], [w, m.y + (L.mouth === 'smirk' ? -0.07 : curve), m.z + 0.05]], 0.018, new THREE.MeshStandardMaterial({ color: 0x5a2a28, roughness: 0.7 })));
  if (L.mouth === 'pout' || L.mouth === 'flat' || L.mouth === 'smirk') add(hg, new THREE.CapsuleGeometry(0.045, 0.16, 6, 12), lipM, 0, m.y - 0.06, m.z + 0.0, { r: [0, 0, Math.PI / 2], s: [1, 1, 0.8] });
  // facial hair
  const hm = hairMat(L.beard || L.hair || '#3a2a1e');
  if (L.mustache) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) hg.add(tube([[s * 0.02, m.y + 0.09, m.z - 0.03], [s * (0.12 + i * 0.012), m.y + 0.05 - i * 0.01, m.z - 0.02], [s * (0.24 + i * 0.02), m.y - 0.04 - i * 0.02, m.z + 0.06]], 0.012, L.hair === '#c8c8c8' ? hairMat('#e0e0e0') : hm));
  if (L.goatee) { const c = on(P, 0, -0.85, -1); add(hg, new THREE.SphereGeometry(0.16, 20, 14), hm, 0, c.y + 0.02, c.z + 0.02, { s: [0.85, 0.75, 0.5] }); }
  if (L.beard) add(hg, headGeo(P), hairMat(L.beard), 0, 0, 0, { s: [1.035, 1.03, 1.04] }).geometry = (() => { const g2 = new THREE.SphereGeometry(1, 96, 64, 0, Math.PI * 2, Math.PI * 0.64, Math.PI * 0.36), p = g2.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s2 = sculpt(v.x, v.y, v.z, P); p.setXYZ(i, s2.x, s2.y, s2.z); } g2.computeVertexNormals(); return g2; })();
  // hair
  const hmat = L.hair ? hairMat(L.hair) : null;
  if (L.hair && !L.bald && !(L.top.hoodUp)) {
    for (let i = 0; i < 16; i++) {   // locks of hair framing the face, falling out from under the cap
      const s = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 8, a = on(P, s * (0.6 + k * 0.3), 0.55 - k * 0.2, -0.3 + k * 0.6), b = on(P, s * (0.82 + k * 0.1), 0.15 - k * 0.25, -0.2 + k * 0.6);
      hg.add(tube([[a.x, a.y, a.z], [(a.x + b.x) / 2 + s * 0.08, (a.y + b.y) / 2, (a.z + b.z) / 2], [b.x + s * 0.03, b.y, b.z]], 0.07 - k * 0.03, hmat));
    }
    const top2 = on(P, 0, 1, 0); if (!L.cap) add(hg, new THREE.SphereGeometry(0.82, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), hmat, 0, top2.y - 0.75, 0.04, { s: [1, 1.1, 1.08] });
  }
  if (L.sideHair) for (const s of [-1, 1]) { const e = on(P, s, 0.2, 0.25); add(hg, new THREE.SphereGeometry(0.2, 20, 14), hairMat('#d8d8d8'), e.x, e.y, e.z, { s: [0.5, 1, 1.1] }); }
  // cap
  if (L.cap) {
    const cm = cloth(L.cap.color, { r: 0.85 }), topY = on(P, 0, 1, 0).y;
    const capGeo = (() => { const g2 = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.4), p = g2.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s2 = sculpt(v.x, v.y, v.z, P); p.setXYZ(i, s2.x * 1.07, s2.y * 1.06 + 0.02, s2.z * 1.07); } g2.computeVertexNormals(); return g2; })();
    const capM = add(hg, capGeo, cm, 0, 0, 0); capM.material.side = THREE.DoubleSide;
    if (L.cap.police) add(hg, new THREE.CylinderGeometry(0.88, 0.86, 0.22, 40), cloth(tint(L.cap.color, 0.7)), 0, topY - 0.55, 0.03, { s: [1, 1, 1.1] });
    const brim = new THREE.Shape(); brim.absellipse(0, 0, 0.62, 0.5, 0, Math.PI, false);
    const bg = new THREE.ExtrudeGeometry(brim, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 32 });
    const bm = add(hg, bg, plastic(tint(L.cap.color, L.cap.back ? 0.55 : 0.85), 0.7), 0, topY - 0.38, L.cap.back ? 0.62 : -0.62, { r: [L.cap.back ? Math.PI / 2 + 0.75 : -Math.PI / 2 + 0.2, 0, L.cap.back ? Math.PI : 0] });
    void bm;
    if (L.cap.back) { const f0 = on(P, 0, 0.62, -1); add(hg, new THREE.TorusGeometry(0.26, 0.05, 10, 28, Math.PI), cm, 0, f0.y - 0.02, f0.z - 0.06, { r: [0.25, 0, 0] }); add(hg, new THREE.SphereGeometry(0.22, 20, 14), hairMat(L.hair), 0, f0.y + 0.08, f0.z - 0.02, { s: [1, 0.6, 0.5] }); }
  }
  // hood up
  if (L.top.hoodUp) { const hm2 = cloth(L.top.hood); hm2.side = THREE.DoubleSide; add(hg, new THREE.SphereGeometry(1.08, 40, 28, Math.PI * 1.5 + 0.75, Math.PI * 2 - 1.5, 0, Math.PI * 0.78), hm2, 0, 0.05, 0.08, { s: [0.95, 1.18, 1.02] }); }
  head.rotation.x = 0.04;
  return { root, legs, arms, head };
}
export function posePeople(k, t, mode = 'idle') {
  const s = mode === 'walk' ? Math.sin(t) * 0.5 : 0;
  k.legs[0].rotation.x = s; k.legs[1].rotation.x = -s;
  k.arms[0].rotation.x = -s * 0.7; k.arms[1].rotation.x = mode === 'punch' ? 1.5 : s * 0.7;
}
