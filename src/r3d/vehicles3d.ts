// @ts-nocheck
import { shared } from './shared';
// Cars, police cars, taxis, vans, motorbikes and scooters: smooth lofted bodies in the same rounded, toy-like but
// detailed style as the characters and trees. Models face +x (so rotation.y = -heading).
// One car = 2 tiles long and just under 1 tile wide, exactly the box the traffic and collisions use.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeModel } from './merge';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _m = new Map(); const memo = (k, f) => _m.has(k) ? _m.get(k) : (_m.set(k, shared(f())), _m.get(k));
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.4, metalness: o.m ?? 0.3, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 1, side: o.ds ? THREE.DoubleSide : THREE.FrontSide });
const smat = (k, c, o) => memo('m' + k, () => mat(c, o));
export interface Veh3 { g: THREE.Group; wheels: THREE.Mesh[]; head: THREE.MeshStandardMaterial; tail: THREE.MeshStandardMaterial; blue?: THREE.MeshStandardMaterial; red?: THREE.MeshStandardMaterial; beam?: THREE.Mesh; rider?: THREE.Group; top?: number }
const beamTex = () => memo('beamTex', () => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(255,240,200,0.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 26); g.lineTo(128, 0); g.lineTo(128, 64); g.lineTo(0, 38); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });

const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** piecewise smooth curve through [x, y] points */
const curve = pts => x => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + (q - p) * ss(a, b, x); } return pts[pts.length - 1][1]; };
/** grid of points -> smooth geometry; tag(i, j) sorts the quads into groups */
function gridGeo(P, ni, nj, tag, closeJ = true, groups = 1) {
  const pos = [], idx = Array.from({ length: groups }, () => []);
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) pos.push(...P(i, j));
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < (closeJ ? nj : nj - 1); j++) { const a = i * nj + j, b = i * nj + (j + 1) % nj, c = a + nj, d = b + nj; idx[tag ? tag(i, j) : 0].push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx.flat()); g.computeVertexNormals(); let o = 0; if (groups > 1) idx.forEach((q, k) => { g.addGroup(o, q.length, k); o += q.length; });
  return g;
}

// body styles: L length, W width, wheel radius and positions, hood/belt line, cabin (front/rear at belt and roof), roof height
const KIND = {
  hatch: { L: 2.86, W: 1.36, R: 0.27, fw: 0.9, rw: -0.9, deck: [[-1.43, 0.56], [-1.36, 0.76], [-1.1, 0.83], [0.45, 0.8], [0.95, 0.73], [1.3, 0.62], [1.43, 0.48]], cab: [0.72, -1.32, 0.14, -1.08], top: 1.33 },
  sedan: { L: 2.96, W: 1.36, R: 0.27, fw: 0.93, rw: -0.92, deck: [[-1.48, 0.52], [-1.4, 0.72], [-1.0, 0.8], [0.45, 0.79], [0.95, 0.73], [1.33, 0.62], [1.48, 0.47]], cab: [0.68, -0.98, 0.16, -0.62], top: 1.28 },
  sport: { L: 3.0, W: 1.4, R: 0.29, fw: 0.96, rw: -0.9, deck: [[-1.5, 0.5], [-1.4, 0.7], [-1.0, 0.76], [0.35, 0.7], [0.95, 0.62], [1.36, 0.5], [1.5, 0.38]], cab: [0.56, -1.06, -0.02, -0.52], top: 1.1 },
  van: { L: 2.98, W: 1.4, R: 0.27, fw: 0.98, rw: -0.92, deck: [[-1.49, 0.6], [-1.44, 0.86], [-1.2, 0.9], [0.9, 0.88], [1.2, 0.76], [1.4, 0.62], [1.49, 0.46]], cab: [1.12, -1.44, 0.68, -1.38], top: 1.6 },
};
function bodyGeo(kind) {
  return memo('body' + kind, () => {
    const K = KIND[kind], h = K.L / 2, hw = K.W / 2, deck = curve(K.deck), NI = 84, sec = 22, ar = K.R + 0.055, yw = K.R;
    const xs = []; for (let i = 0; i < NI; i++) { const t = i / (NI - 1); xs.push(-h + K.L * t); }
    // the underside lifts over the wheels: that's the arches
    const under = x => { let y = 0.17 + 0.09 * ss(h - 0.3, h, Math.abs(x)); for (const w of [K.fw, K.rw]) { const d = Math.abs(x - w); if (d < ar) y = Math.max(y, yw + Math.sqrt(ar * ar - d * d)); } return y; };
    const wid = x => { const u = Math.abs(x) / h; return hw * (1 - 0.2 * Math.pow(u, 9) - 0.05 * u * u); };
    const P = (i, j) => {
      const x0 = xs[i], end = i === 0 || i === NI - 1; const x = x0, yb = under(x), yt = Math.max(yb + 0.03, deck(x)), w = wid(x) * (end ? 0.9 : 1);
      if (end) { const mid = (yb + yt) / 2; const a = j / sec * Math.PI * 2; return [x, mid + Math.sin(a) * (yt - yb) * 0.36, Math.cos(a) * w * 0.86]; }
      // section: a squircle with a soft shoulder line two thirds up and a slight tuck-in at the sill
      const a = j / sec * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), pw = 0.42, sc = Math.sign(c) * Math.pow(Math.abs(c), pw), sn = Math.sign(s) * Math.pow(Math.abs(s), 0.62);
      const v = (sn + 1) / 2, y = yb + (yt - yb) * v, tuck = 1 - 0.07 * ss(0.35, 0, v) - 0.1 * ss(0.62, 1, v) + 0.018 * Math.exp(-Math.pow((v - 0.62) / 0.07, 2));
      return [x, y, sc * w * tuck];
    };
    return gridGeo(P, NI, sec);
  });
}
/** the glasshouse: rings from the belt line to the roof; pillars and roof are paint, the rest glass */
function cabinGeo(kind) {
  return memo('cab' + kind, () => {
    const K = KIND[kind], [f0, r0, f1, r1] = K.cab, hw = K.W / 2 * 0.9, y0 = 0.7, NI = 15, F = 8, C = 5, S = 22, nj = 2 * (F + C * 2 + S);
    const van = kind === 'van';
    const ring = []; // j -> [u along x (0 rear..1 front), z (-1..1)], with rounded corners
    const rc = 0.17, push = (x, z, tag) => ring.push([x, z, tag]);
    for (let k = 0; k < F; k++) push(1, -1 + rc + (2 - 2 * rc) * (k / F), 'f');
    for (let k = 0; k < C; k++) { const a = k / C * Math.PI / 2; push(1 - rc * 0.55 + Math.cos(a) * rc * 0.55, 1 - rc + Math.sin(a) * rc, 'pa'); }
    for (let k = 0; k < S; k++) push(1 - rc * 0.55 - (1 - rc * 1.1) * (k / S), 1, 's' + k);
    for (let k = 0; k < C; k++) { const a = Math.PI / 2 + k / C * Math.PI / 2; push(rc * 0.55 + Math.cos(a) * rc * 0.55, 1 - rc + Math.sin(a) * rc, 'pc'); }
    for (let k = 0; k < F; k++) push(0, 1 - rc - (2 - 2 * rc) * (k / F), 'r');
    for (let k = 0; k < C; k++) { const a = Math.PI + k / C * Math.PI / 2; push(rc * 0.55 + Math.cos(a) * rc * 0.55, -1 + rc + Math.sin(a) * rc, 'pc'); }
    for (let k = 0; k < S; k++) push(rc * 0.55 + (1 - rc * 1.1) * (k / S), -1, 's' + (S - 1 - k));
    for (let k = 0; k < C; k++) { const a = Math.PI * 1.5 + k / C * Math.PI / 2; push(1 - rc * 0.55 + Math.cos(a) * rc * 0.55, -1 + rc + Math.sin(a) * rc, 'pa'); }
    const n = ring.length, T = [0, 0.1, 0.16, 0.3, 0.45, 0.6, 0.72, 0.82, 0.87, 0.93, 0.98, 1, 1, 1, 1];
    const P = (i, j) => { const t = T[i], cap = i > 10 ? 1 - (i - 10) / 4 * 0.999 : 1, xf = f0 + (f1 - f0) * Math.pow(t, 0.92), xr = r0 + (r1 - r0) * Math.pow(t, van ? 3 : 1.1), mx = (xf + xr) / 2, u = ring[j][0], z = ring[j][1], x = xr + (xf - xr) * u;
      const w = hw * (1 - (van ? 0.1 : 0.2) * t - 0.03 * t * t) * (t > 0.93 ? 1 - (t - 0.93) * 0.55 : 1), bul = 1 + 0.03 * Math.sin(Math.PI * u), yy = y0 + (K.top - y0) * t + (i > 10 ? (1 - cap * cap) * 0.012 : 0) - (i <= 10 && t > 0.9 ? 0 : 0);
      return [mx + (x - mx) * cap * (t > 0.93 ? 1 - (t - 0.93) * 0.35 : 1), yy, z * w * bul * cap]; };
    const seen = van ? k => k < 8 : () => true;
    const tag = (i, j) => { const tg = ring[j][2], t = T[i]; if (i >= 8 || i < 2) return 0; if (tg === 'pc') return 0; if (tg === 'pa') return 0; if (tg[0] === 's') { const k = +tg.slice(1); if (!seen(k)) return 0; if (k < 1 || (!van && k > S - 3) || (k >= 10 && k <= 11 && !van) || (kind === 'sport' && k > 14)) return 0; return 1; } return 1; };
    return gridGeo(P, NI, n, tag, true, 2);
  });
}
const tyreG = R => memo('tyre' + R, () => { const pr = [[R * 0.62, -0.095], [R * 0.93, -0.1], [R, -0.075], [R * 1.005, -0.03], [R * 0.985, -0.025], [R * 0.985, 0.025], [R * 1.005, 0.03], [R, 0.075], [R * 0.93, 0.1], [R * 0.62, 0.095]].map(([a, b]) => new THREE.Vector2(a, b)); const g = new THREE.LatheGeometry(pr, 30); g.rotateX(Math.PI / 2); return g; });
const rimG = (R, sp) => memo('rim' + R + sp, () => {
  const parts = []; const d = new THREE.CylinderGeometry(R * 0.64, R * 0.64, 0.12, 26); d.rotateX(Math.PI / 2); parts.push(d);
  const lip = new THREE.TorusGeometry(R * 0.62, 0.018, 6, 28); for (const z of [-0.085, 0.085]) { const l = lip.clone(); l.translate(0, 0, z); parts.push(l); }
  const n = sp ? 5 : 7; for (let k = 0; k < n; k++) for (const z of [-0.075, 0.075]) { const b = new THREE.BoxGeometry(R * 0.52, sp ? 0.055 : 0.032, 0.03); b.translate(R * 0.34, 0, 0); b.rotateZ(k / n * Math.PI * 2); b.translate(0, 0, z); parts.push(b); }
  for (const z of [-0.09, 0.09]) { const c = new THREE.SphereGeometry(R * 0.16, 10, 6); c.scale(1, 1, 0.4); c.translate(0, 0, z); parts.push(c); }
  return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p));
});
function wheel(g, R, x, z, sp, list) { const w = new THREE.Group(); w.position.set(x, R, z); g.add(w); const spin = new THREE.Group(); w.add(spin); spin.add(new THREE.Mesh(tyreG(R), smat('tyre', '#17171a', { r: 0.9, m: 0 }))); spin.add(new THREE.Mesh(rimG(R, sp), sp ? smat('rimS', '#3a3d44', { r: 0.25, m: 0.9 }) : smat('rim', '#c2c7ce', { r: 0.28, m: 0.85 }))); list.push(w); }
const plateTex = memo('plate', () => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#1c3fa0'; g.fillRect(0, 0, 14, 32); g.fillStyle = '#16181c'; g.font = '800 24px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('XAP 4343', 70, 25); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });

const POP = { '#e8e8e8': '#e9e6de', '#ffffff': '#efece4' };
export function makeCar3D(color: string, o: { police?: boolean; sport?: boolean; taxi?: boolean; seed?: number } = {}): Veh3 {
  const g = new THREE.Group(), sd = o.seed ?? 0;
  const kind = o.police ? 'sedan' : o.taxi ? 'sedan' : o.sport ? 'sport' : ['hatch', 'sedan', 'hatch', 'van', 'hatch'][sd % 5], K = KIND[kind], h = K.L / 2, hw = K.W / 2, deck = curve(K.deck);
  const c = o.police ? '#f2f2ee' : o.taxi ? '#f0b81e' : POP[color] || color;
  const paint = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.34, metalness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const glass = memo('glassP', () => new THREE.MeshPhysicalMaterial({ color: '#4a6478', roughness: 0.12, metalness: 0.75, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 3 }));
  const black = smat('blk', '#17181b', { r: 0.75, m: 0.05 }), trim = smat('trim', '#25272c', { r: 0.55, m: 0.2 }), chrome = smat('chr', '#d3d7dc', { r: 0.16, m: 1 }), seam = smat('seam', '#0d0e10', { r: 1, m: 0 });
  const add = (geo, m, x = 0, y = 0, z = 0, r?, s?) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); if (r) q.rotation.set(...r); if (s) q.scale.set(...s); g.add(q); return q; };
  const rb = (w, hh, d, r) => memo(['rb', w, hh, d, r].join(), () => new RoundedBoxGeometry(w, hh, d, 3, r)), bx = (w, hh, d) => memo(['bx', w, hh, d].join(), () => new THREE.BoxGeometry(w, hh, d));
  add(bodyGeo(kind), paint); add(cabinGeo(kind), [paint, glass]);
  add(bx(K.L * 0.86, 0.34, K.W * 0.74), black, 0, 0.32, 0);                          // floor and wheel wells
  const lipG = memo('lip' + K.R, () => new THREE.TorusGeometry(K.R + 0.06, 0.026, 6, 22, Math.PI));
  for (const x of [K.fw, K.rw]) for (const z of [-1, 1]) add(lipG, kind === 'sport' ? paint : trim, x, K.R, z * (hw * 0.965));   // arch lips
  // bumpers, sills, grille, badge, plates
  for (const s of [-1, 1]) { add(rb(0.16, 0.17, K.W * 0.86, 0.07), o.sport ? paint : trim, s * (h - 0.05), 0.33, 0); add(rb(K.rw * -1 + K.fw - K.R * 2 - 0.14, 0.09, 0.07, 0.03), trim, (K.fw + K.rw) / 2, 0.22, s * hw * 0.955); }
  add(rb(0.05, 0.1, K.W * 0.42, 0.03), black, h - 0.015, 0.47, 0); add(bx(0.02, 0.014, K.W * 0.4), chrome, h + 0.014, 0.47, 0); add(memo('bdg', () => { const q = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14); q.rotateZ(Math.PI / 2); return q; }), chrome, h - 0.02, 0.57, 0);
  const plM = memo('plM', () => new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.5 })), pg = memo('plg', () => new THREE.PlaneGeometry(0.36, 0.095));
  add(pg, plM, h + 0.036, 0.33, 0, [0, Math.PI / 2, 0]); add(pg, plM, -h - 0.036, 0.45, 0, [0, -Math.PI / 2, 0]);
  // door seams, handles, mirrors, wipers, hood lines, fuel cap, exhaust, aerial
  const y0 = 0.27, dy = deck(0) - 0.03, cab = K.cab;
  for (const s of [-1, 1]) {
    for (const x of kind === 'sport' ? [0.42, -0.42] : [0.5, -0.12, kind === 'hatch' || kind === 'van' ? -0.6 : -0.62]) add(bx(0.012, dy - y0 - 0.06, 0.012), seam, x, (y0 + dy) / 2, s * hw * 0.985);
    for (const x of kind === 'sport' ? [-0.28] : [0.02, -0.5]) add(rb(0.13, 0.03, 0.035, 0.012), kind === 'sport' ? paint : chrome, x, dy - 0.12, s * hw * 0.985);
    add(rb(0.1, 0.1, 0.15, 0.04), paint, cab[0] - 0.17, deck(cab[0]) + 0.13, s * (hw + 0.03)); add(bx(0.01, 0.07, 0.11), chrome, cab[0] - 0.225, deck(cab[0]) + 0.13, s * (hw + 0.03));
    add(bx(Math.max(0.1, h - cab[0] - 0.42), 0.008, 0.012), seam, (h + cab[0]) / 2 - 0.02, deck((h + cab[0]) / 2) - 0.012, s * hw * 0.62, [0, s * 0.03, -0.12]);
  }
  add(memo('exh', () => { const q = new THREE.CylinderGeometry(0.032, 0.032, 0.12, 10); q.rotateZ(Math.PI / 2); return q; }), chrome, -h - 0.02, 0.21, hw * 0.55);
  if (!o.police) add(memo('ant', () => new THREE.CylinderGeometry(0.006, 0.01, 0.28, 5)), black, cab[3] + 0.12, K.top + 0.13, -hw * 0.4, [0, 0, 0.5]);
  const wheels = []; for (const x of [K.rw, K.fw]) for (const z of [-1, 1]) wheel(g, K.R, x, z * (hw - 0.1), !!o.sport, wheels);
  // lights: rounded lenses set into the corners
  const head = mat('#ffffff', { e: 0xfff0c0, ei: 0.2, r: 0.15 }), tail = mat('#7a0508', { e: 0xff2020, ei: 0.6, r: 0.2 }), ind = smat('ind', '#f08a1a', { r: 0.3 });
  const lens = memo('lens', () => { const q = new THREE.SphereGeometry(1, 18, 12); return q; });
  for (const z of [-1, 1]) {
    add(lens, chrome, h - 0.16, 0.575 - (o.sport ? 0.07 : 0), z * hw * 0.68, undefined, [0.1, 0.085, 0.15]); add(lens, head, h - 0.13, 0.575 - (o.sport ? 0.07 : 0), z * hw * 0.68, undefined, [0.085, 0.068, 0.125]);
    add(lens, ind, h - 0.2, 0.55 - (o.sport ? 0.07 : 0), z * hw * 0.87, undefined, [0.08, 0.04, 0.05]);
    add(lens, tail, -h + 0.1, 0.63, z * hw * 0.72, undefined, kind === 'van' ? [0.06, 0.13, 0.06] : [0.06, 0.06, 0.14]);
  }
  const out: Veh3 = { g, wheels, head, tail, top: K.top };
  if (kind === 'van') { for (const z of [-0.45, 0.45]) add(rb(1.7, 0.03, 0.03, 0.012), chrome, -0.35, K.top + 0.09, z); for (const x of [-1, -0.35, 0.3]) add(bx(0.03, 0.03, 0.9), chrome, x, K.top + 0.075, 0); if (sd % 2) { add(rb(0.6, 0.18, 0.7, 0.05), smat('crt', '#a8743a', { r: 0.9, m: 0 }), -0.6, K.top + 0.19, 0, [0, 0.1, 0]); add(rb(0.5, 0.14, 0.4, 0.06), smat('trp', '#3a6a8a', { r: 0.9, m: 0 }), 0.05, K.top + 0.17, 0.12, [0, -0.2, 0]); } }
  if (kind === 'hatch' && sd % 3 === 0) { add(rb(0.16, 0.035, K.W * 0.62, 0.015), paint, cab[3] - 0.07, K.top - 0.02, 0, [0, 0, 0.12]); }
  if (o.sport) { add(rb(0.24, 0.035, K.W * 0.86, 0.015), paint, -h + 0.16, 0.95, 0, [0, 0, 0.1]); for (const z of [-0.4, 0.4]) add(bx(0.1, 0.22, 0.03), black, -h + 0.18, 0.84, z); const str = smat('str', '#f4f4f0', { r: 0.4 }); void str; }
  if (o.taxi) {
    const st = memo('taxiT', () => { const cc = document.createElement('canvas'); cc.width = 128; cc.height = 40; const q = cc.getContext('2d'); q.fillStyle = '#fff6d8'; q.fillRect(0, 0, 128, 40); q.fillStyle = '#1a1a1a'; q.font = '900 30px Arial, sans-serif'; q.textAlign = 'center'; q.fillText('TAXI', 64, 31); const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; return t; });
    const tm = new THREE.MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.5 }), y = smat('txb', '#fff2c8', { r: 0.4, m: 0 });
    add(bx(0.17, 0.15, 0.46), [tm, tm, y, y, y, y], cab[2] - 0.35, K.top + 0.1, 0);
    for (const z of [-1, 1]) for (let k = 0; k < 12; k++) add(bx(0.085, 0.045, 0.006), k % 2 ? black : smat('wh', '#f4f4f0', { r: 0.5, m: 0 }), -0.52 + k * 0.085, 0.5, z * (hw * 0.996));   // checker band
  }
  if (o.police) {
    const bl = smat('polb', '#1b3f9c', { r: 0.4, m: 0.1 });
    for (const z of [-1, 1]) { add(rb(1.24, 0.17, 0.012, 0.005), bl, -0.02, 0.55, z * hw * 0.985); const t = memo('polT', () => { const cc = document.createElement('canvas'); cc.width = 256; cc.height = 40; const q = cc.getContext('2d'); q.fillStyle = '#1b3f9c'; q.fillRect(0, 0, 256, 40); q.fillStyle = '#ffffff'; q.font = '900 32px Arial, sans-serif'; q.textAlign = 'center'; q.fillText('POLICE', 128, 31); const tt = new THREE.CanvasTexture(cc); tt.colorSpace = THREE.SRGBColorSpace; return tt; }); add(memo('polP', () => new THREE.PlaneGeometry(0.84, 0.13)), memo('polM', () => new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 })), -0.02, 0.55, z * (hw * 0.985 + 0.009), [0, z > 0 ? 0 : Math.PI, 0]); }
    const blue = mat('#1030ff', { e: 0x3060ff, ei: 0.3, r: 0.15 }), red = mat('#ff1010', { e: 0xff2020, ei: 0.3, r: 0.15 }), x = cab[2] - 0.36;
    add(rb(0.2, 0.045, 1.0, 0.02), black, x, K.top + 0.05, 0); add(rb(0.2, 0.12, 0.42, 0.05), blue, x, K.top + 0.12, -0.27); add(rb(0.2, 0.12, 0.42, 0.05), red, x, K.top + 0.12, 0.27);
    out.blue = blue; out.red = red;
  }
  const beam = new THREE.Mesh(memo('beamG', () => new THREE.PlaneGeometry(6.4, 3)), new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  beam.rotation.x = -Math.PI / 2; beam.position.set(h + 3.1, 0.05, 0); beam.renderOrder = 2; g.add(beam); out.beam = beam;
  g.traverse(c => { if (c.isMesh && c !== beam) { c.castShadow = true; c.receiveShadow = true; } });
  mergeModel(g, [beam, ...wheels]); for (const w of wheels) w.traverse(q => { if (q.isMesh) q.castShadow = false; });
  return out;
}

const tube = (k, pts, r, seg = 20) => memo('tb' + k, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8));
export function makeBike3D(color: string, kind: 'bike' | 'scooter', sport = false, deliv = false): Veh3 {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }), black = smat('blk', '#17181b', { r: 0.75, m: 0.05 }), seatM = smat('seat', '#26201e', { r: 0.85, m: 0 }), chrome = smat('chr', '#d3d7dc', { r: 0.16, m: 1 }), metal = smat('mtl', '#8a9098', { r: 0.35, m: 0.8 });
  const add = (geo, m, x = 0, y = 0, z = 0, r?, s?) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); if (r) q.rotation.set(...r); if (s) q.scale.set(...s); g.add(q); return q; };
  const rb = (w, hh, d, r) => memo(['rb', w, hh, d, r].join(), () => new RoundedBoxGeometry(w, hh, d, 3, r)), sph = memo('lens', () => new THREE.SphereGeometry(1, 18, 12));
  const sc = kind === 'scooter', R = sc ? 0.22 : 0.3, xw = sc ? 0.56 : 0.6, wheels = [];
  for (const x of [-xw, xw]) {
    const w = new THREE.Group(); w.position.set(x, R, 0); g.add(w);
    const t = new THREE.Mesh(memo('bt' + R, () => new THREE.TorusGeometry(R - 0.06, 0.062, 10, 28)), black); w.add(t);
    w.add(new THREE.Mesh(memo('br' + R + sc, () => { const p = []; const l = new THREE.TorusGeometry(R - 0.115, 0.014, 6, 26); p.push(l); const hub = new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12); hub.rotateX(Math.PI / 2); p.push(hub); const n = sc ? 5 : 12; for (let k = 0; k < n; k++) { const s = new THREE.BoxGeometry(R - 0.12, sc ? 0.035 : 0.01, sc ? 0.03 : 0.01); s.translate((R - 0.12) / 2, 0, 0); s.rotateZ(k / n * Math.PI * 2); p.push(s); } if (!sc) { const d = new THREE.TorusGeometry(0.1, 0.012, 4, 20); d.translate(0, 0, 0.06); p.push(d); } return mergeGeometries(p.map(q => q.index ? q.toNonIndexed() : q)); }), chrome));
    wheels.push(w);
    add(memo('fen' + R, () => new THREE.TorusGeometry(R + 0.035, 0.05, 8, 18, Math.PI * 0.75)), sc || !sport ? paint : black, x, R, 0, [0, 0, x > 0 ? 0.25 : 0.55], [1, 1, 1.35]);
  }
  if (sc) {
    // Vespa-like: rounded tail, flat floor, curved leg shield, stitched seat
    add(sph, paint, -0.36, 0.5, 0, [0, 0, 0.1], [0.42, 0.24, 0.23]); for (const z of [-1, 1]) add(sph, paint, -0.42, 0.42, z * 0.15, undefined, [0.27, 0.17, 0.12]);
    add(rb(0.52, 0.06, 0.36, 0.03), paint, 0.12, 0.28, 0); add(rb(0.4, 0.02, 0.28, 0.01), black, 0.12, 0.32, 0);
    add(memo('shield', () => { const q = new THREE.CylinderGeometry(0.34, 0.3, 0.66, 18, 1, true, -0.75, 1.5); q.rotateY(Math.PI / 2 - 0); return q; }), memo('pd' + color, () => { const m = paint.clone(); m.side = THREE.DoubleSide; return m; }), 0.12, 0.62, 0, [0, 0, 0.18]);
    add(tube('scst', [[0.56, 0.24, 0], [0.47, 0.6, 0], [0.38, 1.0, 0]], 0.035), paint);
    add(rb(0.62, 0.1, 0.3, 0.05), seatM, -0.34, 0.76, 0); add(sph, paint, 0.42, 1.0, 0, undefined, [0.13, 0.1, 0.13]);
    add(rb(0.12, 0.16, 0.28, 0.04), chrome, -0.82, 0.55, 0, [0, 0, 0.2]);
  } else {
    // engine with cooling fins, frame tubes, teardrop tank, twin exhausts
    for (let k = 0; k < 5; k++) add(rb(0.26 - (k % 2) * 0.03, 0.03, 0.26, 0.01), metal, 0.04, 0.4 + k * 0.045, 0, [0, 0, 0.25]); add(memo('crk', () => { const q = new THREE.CylinderGeometry(0.15, 0.15, 0.3, 18); q.rotateX(Math.PI / 2); return q; }), metal, -0.04, 0.36, 0);
    for (const z of [-0.09, 0.09]) add(tube('fr' + z, [[0.44, 0.88, 0], [0.25, 0.45, z], [0.1, 0.24, z], [-0.25, 0.27, z], [-0.35, 0.55, z], [-0.62, 0.72, z]], 0.022), black);
    add(sph, paint, 0.13, 0.8, 0, [0, 0, -0.12], [0.33, 0.17, 0.17]); add(sph, chrome, 0.2, 0.965, 0, undefined, [0.045, 0.02, 0.045]);
    add(rb(0.58, 0.1, 0.25, 0.05), seatM, -0.36, 0.8, 0, [0, 0, -0.06]); add(sph, paint, -0.62, 0.76, 0, [0, 0, 0.35], [0.24, 0.08, 0.11]);
    for (const z of [-1, 1]) { add(tube('ex' + z, [[0.14, 0.5, z * 0.13], [0.2, 0.26, z * 0.17], [-0.1, 0.2, z * 0.18], [-0.5, 0.24, z * 0.19]], 0.03), chrome); add(memo('muf', () => { const q = new THREE.CylinderGeometry(0.055, 0.045, 0.36, 12); q.rotateZ(Math.PI / 2 - 0.1); return q; }), chrome, -0.6, 0.27, z * 0.19); add(tube('fk' + z, [[xw, R, z * 0.09], [0.5, 0.65, z * 0.09], [0.42, 0.98, z * 0.09]], 0.024), chrome); add(tube('sw' + z, [[-0.2, 0.34, z * 0.1], [-xw, R, z * 0.1]], 0.026, 4), metal); add(tube('shk' + z, [[-0.32, 0.68, z * 0.12], [-0.5, 0.36, z * 0.12]], 0.035, 4), smat('spr', '#d8a020', { r: 0.4 })); }
    if (sport) { add(sph, paint, 0.42, 0.82, 0, [0, 0, -0.5], [0.33, 0.22, 0.2]); add(sph, paint, 0.1, 0.46, 0, [0, 0, 0.1], [0.36, 0.17, 0.17]); add(sph, memo('glassP2', () => new THREE.MeshPhysicalMaterial({ color: '#1b2733', roughness: 0.05, transparent: true, opacity: 0.7 })), 0.42, 1.0, 0, [0, 0, -0.7], [0.16, 0.12, 0.13]); }
  }
  // handlebar with grips, mirrors
  const hx = sc ? 0.38 : 0.36, hy = sc ? 1.06 : 1.04; add(tube('hb' + sc, [[hx - 0.08, hy + 0.02, -0.34], [hx, hy, -0.16], [hx, hy, 0.16], [hx - 0.08, hy + 0.02, 0.34]], 0.017), chrome);
  for (const z of [-1, 1]) { add(memo('grip', () => { const q = new THREE.CylinderGeometry(0.028, 0.028, 0.13, 10); q.rotateX(Math.PI / 2); return q; }), black, hx - 0.075, hy + 0.02, z * 0.31); add(tube('mr' + sc + z, [[hx - 0.02, hy, z * 0.2], [hx, hy + 0.12, z * 0.27]], 0.008, 4), chrome); add(sph, chrome, hx, hy + 0.15, z * 0.28, undefined, [0.018, 0.04, 0.055]); }
  if (deliv) {
    add(rb(0.46, 0.03, 0.4, 0.01), black, -0.66, 0.84, 0);
    add(rb(0.52, 0.46, 0.5, 0.06), smat('dbx', '#d8232a', { r: 0.5, m: 0 }), -0.68, 1.09, 0); add(rb(0.56, 0.07, 0.54, 0.03), smat('dbl', '#f4f4f4', { r: 0.4, m: 0 }), -0.68, 1.34, 0); add(rb(0.525, 0.06, 0.505, 0.01), smat('dbs', '#e8e8e8', { r: 0.2, m: 0, e: 0x606060, ei: 0.3 }), -0.68, 1.04, 0);
  }
  const head = mat('#ffffff', { e: 0xfff0c0, ei: 0.2, r: 0.15 }), tail = mat('#7a0508', { e: 0xff2020, ei: 0.6, r: 0.2 });
  add(sph, chrome, hx + 0.12, hy - 0.08, 0, undefined, [0.08, 0.09, 0.09]); add(sph, head, hx + 0.165, hy - 0.08, 0, undefined, [0.05, 0.07, 0.07]); add(sph, tail, sc ? -0.78 : -0.84, sc ? 0.5 : 0.8, 0, undefined, [0.04, 0.035, 0.06]);
  g.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  const rider = new THREE.Group(); rider.position.set(-0.28, kind === 'scooter' ? 0.42 : 0.5, 0); rider.rotation.y = -Math.PI / 2; mergeModel(g, wheels); g.add(rider);
  return { g, wheels, head, tail, rider };
}
