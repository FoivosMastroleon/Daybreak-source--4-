// @ts-nocheck
// The Nightwatch cloak and the Emberguard armor: our own design. A deep navy cloak with a sunrise stitched in silver, bronze at the hem; dark plates
// with embers glowing in the gaps, and a rogue's hood. Only the players can wear them (chars.ts, lookToCast).
//
// The cloak is real cloth: a small net of points that hang from the shoulders, fall, trail behind in the wind of walking and slide off the body and the
// legs (Verlet integration, in world space). What you see is a smooth skin over that net. Only people who wear one pay for it.
import * as THREE from 'three';
import { shared } from './shared';
import { rimmed } from './daylight';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const _m = new Map(), memo = (k, f) => _m.has(k) ? _m.get(k) : (_m.set(k, shared(f())), _m.get(k));
export const NAVY = '#13203c', NAVY_D = '#0c1528', SILVER = '#c9d6ea', BRONZE = '#a87440';

// ------------------------------------------------------------------ the picture on the back
const stitched = () => memo('cloakTex', () => {
  const W = 640, H = 960, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#182848'); b.addColorStop(0.45, NAVY); b.addColorStop(1, '#0a1122'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5200; i++) { g.fillStyle = R() < 0.5 ? `rgba(150,180,240,${R() * 0.035})` : `rgba(0,0,10,${R() * 0.07})`; g.fillRect(R() * W, R() * H, 1, 4 + R() * 14); }
  // thread: every line is drawn as a dark bed with short bright stitches on it
  const thread = (path, w, col = SILVER) => { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); path(); g.lineWidth = w + 3; g.strokeStyle = 'rgba(4,8,20,0.55)'; g.stroke(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); g.setLineDash([1.6, 3.4]); g.lineCap = 'butt'; g.lineWidth = w * 0.8; g.strokeStyle = 'rgba(255,255,255,0.5)'; g.stroke(); g.setLineDash([]); g.restore(); };
  const cx = W / 2, cy = 392, r = 74;
  // the sun coming up
  thread(() => g.arc(cx, cy, r, Math.PI, 0), 6); thread(() => g.arc(cx, cy, r - 17, Math.PI, 0), 2.4);
  for (let i = 0; i < 11; i++) { const a = Math.PI + (i + 0.5) / 11 * Math.PI, l = i % 2 ? 58 : 104, r0 = r + 15, r1 = r0 + l * (0.72 + 0.28 * Math.sin(a - Math.PI)), w = 0.05; g.save(); g.beginPath(); g.moveTo(cx + Math.cos(a - w) * r0, cy + Math.sin(a - w) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a + w) * r0, cy + Math.sin(a + w) * r0); g.closePath(); g.lineWidth = 3; g.strokeStyle = 'rgba(4,8,20,0.55)'; g.stroke(); g.fillStyle = SILVER; g.fill(); g.restore(); }
  // over three mountains
  thread(() => { g.moveTo(86, cy + 92); g.lineTo(176, cy + 20); g.lineTo(214, cy + 48); g.lineTo(cx, cy - 34); g.lineTo(W - 214, cy + 48); g.lineTo(W - 176, cy + 20); g.lineTo(W - 86, cy + 92); }, 6.5);
  thread(() => { g.moveTo(cx - 34, cy + 2); g.lineTo(cx - 12, cy + 20); g.lineTo(cx, cy + 4); g.lineTo(cx + 16, cy + 24); g.lineTo(cx + 36, cy + 4); }, 2.6);
  const star = (x, y, k) => { g.save(); g.translate(x, y); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? k * 0.28 : k; g.lineTo(Math.sin(a) * d, -Math.cos(a) * d); } g.closePath(); g.fillStyle = SILVER; g.fill(); g.restore(); };
  // below them the night: a wayfinder's star, a ring around it, and small stars
  const sy = cy + 236; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, k = i % 2 ? 40 : i % 4 ? 62 : 104, w = i % 2 ? 0.16 : 0.2, r0 = i % 2 ? 20 : 17; g.beginPath(); g.moveTo(cx, sy); g.lineTo(cx + Math.sin(a - w * 2) * r0, sy - Math.cos(a - w * 2) * r0); g.lineTo(cx + Math.sin(a) * k, sy - Math.cos(a) * k); g.closePath(); g.fillStyle = '#e4ecf8'; g.fill(); g.beginPath(); g.moveTo(cx, sy); g.lineTo(cx + Math.sin(a + w * 2) * r0, sy - Math.cos(a + w * 2) * r0); g.lineTo(cx + Math.sin(a) * k, sy - Math.cos(a) * k); g.closePath(); g.fillStyle = '#7f93b8'; g.fill(); }
  for (let i = 0; i < 4; i++) for (const o of [0]) thread(() => g.arc(cx, sy, 78, i * Math.PI / 2 + 0.2 + o, (i + 1) * Math.PI / 2 - 0.2 + o), 3);
  for (const [x, y, k] of [[128, 548, 12], [92, 640, 8], [150, 704, 10], [216, 752, 7], [84, 762, 7], [196, 560, 5]]) { star(x, y, k); star(W - x, y, k); }
  // borders: silver down the sides, bronze along the hem
  for (const x of [22, W - 22]) thread(() => { g.moveTo(x, 0); g.lineTo(x, H - 92); }, 3);
  for (const y of [H - 88, H - 30]) thread(() => { g.moveTo(0, y); g.lineTo(W, y); }, 5, BRONZE);
  for (let i = 0; i < 20; i++) { const x = (i + 0.5) * W / 20; g.beginPath(); g.moveTo(x - 11, H - 40); g.lineTo(x, H - 78); g.lineTo(x + 11, H - 40); g.closePath(); g.fillStyle = i % 2 ? '#8a5626' : '#cf9450'; g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});

// ------------------------------------------------------------------ the cloth
const NX = 9, NY = 13, N = NX * NY, MX = 28, MY = 38, STEP = 1 / 60;
/** which points hold on to which, and how long that thread is (per unit of body size) */
const net = (B, H) => memo('net' + B.toFixed(3) + H.toFixed(3), () => {
  const len = 1.13 * H, w = v => lerp(0.4, 0.86, Math.pow(v, 0.8)) * lerp(1, B, 0.8), P = [], C = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const v = j / (NY - 1), u = i / (NX - 1) - 0.5; P.push(u * w(v), -v * len); }
  const tie = (a, b, k) => C.push(a, b, Math.hypot(P[a * 2] - P[b * 2], P[a * 2 + 1] - P[b * 2 + 1]), k); const id = (i, j) => j * NX + i;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { if (j < NY - 1) tie(id(i, j), id(i, j + 1), 1); if (i < NX - 1 && j) tie(id(i, j), id(i + 1, j), 0.9); if (i < NX - 1 && j < NY - 1) { tie(id(i, j), id(i + 1, j + 1), 0.35); tie(id(i + 1, j), id(i, j + 1), 0.35); } if (j < NY - 2) tie(id(i, j), id(i, j + 2), 0.12); if (i < NX - 2 && j) tie(id(i, j), id(i + 2, j), 0.1); }
  const o = { C: new Float32Array(C), len, seg: len / (NY - 1) }; o.dispose = () => {}; return o;
});
/** the skin's corners as mixtures of the net's points: worked out once */
const SKIN = (() => { const cr = t => [(-t + 2 * t * t - t * t * t) / 2, (2 - 5 * t * t + 3 * t * t * t) / 2, (t + 4 * t * t - 3 * t * t * t) / 2, (-t * t + t * t * t) / 2], ax = (n, m) => Array.from({ length: m + 1 }, (_, k) => { const f = k / m * (n - 1), i = Math.min(n - 2, Math.floor(f)); return [i, cr(f - i)]; }); return { x: ax(NX, MX), y: ax(NY, MY) }; })();

/** hangs a cloak on a finished character. o: { B, H, spine, pelvis, hips, knees, ankles, shoulders, off } */
export function hangCloak(root, o, coat) {
  const { B, H } = o, K = net(B, H), nv = (MX + 1) * (MY + 1), gs = [0, 1].map(k => {
    const g = new THREE.BufferGeometry(), U = new Float32Array(nv * 2), I = []; for (let j = 0; j <= MY; j++) for (let i = 0; i <= MX; i++) { U[(j * (MX + 1) + i) * 2] = i / MX; U[(j * (MX + 1) + i) * 2 + 1] = 1 - j / MY; }
    for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) { const a = j * (MX + 1) + i, b = a + 1, c = a + MX + 1, d = c + 1; if (k) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(V(0, 0.8, 0.3), 2.2); return g; });
  const out = rimmed(new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: stitched(), roughness: 0.78, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color('#34486e') })), inn = rimmed(new THREE.MeshPhysicalMaterial({ color: '#3a1712', roughness: 0.6, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color('#7a3420') }));
  const A = new THREE.Mesh(gs[0], out), Z = new THREE.Mesh(gs[1], inn); for (const m of [A, Z]) { m.frustumCulled = false; m.receiveShadow = true; root.add(m); } A.castShadow = true; out.shadowSide = THREE.DoubleSide; coat.push(out, inn);
  const p = new Float32Array(N * 3), q = new Float32Array(N * 3), top = new Float32Array(NX * 3), was = new Float32Array(NX * 3), S = new Float32Array(nv * 3), T = new Float32Array(nv * 3), inv = new THREE.Matrix4(), a = V(), b = V(), c = V(), bk = V(); let fresh = true, left = 0, clock = 0;
  const caps = Array.from({ length: 9 }, () => ({ a: V(), b: V(), r: 0.1 })), W = (g, x, y, z, t) => t.set(x, y, z).applyMatrix4(g.matrixWorld);
  const anchors = () => { for (let i = 0; i < NX; i++) { const u = i / (NX - 1) * 2 - 1, th = Math.PI - u * 1.3; const e = o.at(th, 0.475 + 0.02 * (1 - u * u), 0.058 + (o.off || 0) + (o.armored ? 0.008 : 0)); W(o.spine, e.x, e.y, e.z, a); top[i * 3] = a.x; top[i * 3 + 1] = a.y; top[i * 3 + 2] = a.z; } };
  const body = () => {
    const s = root.matrixWorld.getMaxScaleOnAxis(), pad = 0.022 + (o.off || 0) * 0.6, set = (k, r) => { caps[k].r = (r + pad) * s; }; let n = 0;
    for (const x of [-1, 1]) { W(o.spine, x * 0.075 * B, -0.03 * H, 0, caps[n].a); W(o.spine, x * 0.085 * B, 0.4 * H, 0, caps[n].b); set(n++, 0.148 * lerp(1, B, 0.9) + (o.armored ? 0.034 : 0)); }
    for (let k = 0; k < 2; k++) { W(o.hips[k], 0, 0, 0, caps[n].a); W(o.knees[k], 0, 0, 0, caps[n].b); set(n++, 0.1 * Math.min(B, 1.4)); W(o.knees[k], 0, 0, 0, caps[n].a); W(o.ankles[k], 0, 0, 0.02, caps[n].b); set(n++, 0.09 * Math.min(B, 1.4)); W(o.shoulders[k], 0, 0, 0, caps[n].a); W(o.shoulders[k], 0, -0.16 * H, 0, caps[n].b); set(n++, o.armored ? 0.11 : 0.076); }
    caps[8].r = 0; };
  const step = (f, gust, short) => {
    const s = f.s, C = K.C, dd = STEP * STEP;
    for (let i = NX; i < N; i++) { const k = i * 3, vx = (p[k] - q[k]) / STEP, vy = (p[k + 1] - q[k + 1]) / STEP, vz = (p[k + 2] - q[k + 2]) / STEP, v = Math.hypot(vx, vy, vz), dr = Math.min(20, 1.7 + 0.05 * v), j = Math.floor(i / NX), w = gust * j / NY; q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2];
      p[k] += (vx * Math.exp(-dr * STEP) ) * STEP + w * Math.sin(clock * 1.3 + i * 0.35) * dd; p[k + 1] += (vy * Math.exp(-dr * STEP) ) * STEP - 10.5 * dd; p[k + 2] += (vz * Math.exp(-dr * STEP) ) * STEP + w * Math.cos(clock * 0.9 + i * 0.22) * dd; }
    for (let it = 0; it < 6; it++) {
      for (let e = 0; e < C.length; e += 4) { const i = C[e] * 3, j = C[e + 1] * 3, l = C[e + 2] * s * (Math.abs(C[e] - C[e + 1]) >= NX - 1 ? short : 1), dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1e-6, fi = C[e] < NX ? 0 : 1, fj = C[e + 1] < NX ? 0 : 1; if (!(fi + fj)) continue; const g = (d - l) / d / (fi + fj) * C[e + 3]; if (fi) { p[i] += dx * g; p[i + 1] += dy * g; p[i + 2] += dz * g; } if (fj) { p[j] -= dx * g; p[j + 1] -= dy * g; p[j + 2] -= dz * g; } }
      if (it % 2) hold(f);
    }
    // never longer than it is, however hard it's pulled
    for (let j = 1; j < NY; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3, t = i * 3, dx = p[k] - top[t], dy = p[k + 1] - top[t + 1], dz = p[k + 2] - top[t + 2], d = Math.hypot(dx, dy, dz), m = K.seg * j * s * short * 1.12 + 0.02; if (d > m) { const g = m / d; p[k] = top[t] + dx * g; p[k + 1] = top[t + 1] + dy * g; p[k + 2] = top[t + 2] + dz * g; } }
    hold(f);
  };
  /** off the body, off the legs, never round to the front, never into the ground */
  const hold = f => {
    for (let i = NX; i < N; i++) {
      const k = i * 3; let x = p[k], y = p[k + 1], z = p[k + 2];
      if (f.up) { const d = (x - f.x) * bk.x + (z - f.z) * bk.z, m = 0.05 * f.s; if (d < m) { x += bk.x * (m - d); z += bk.z * (m - d); } }
      for (let n = 0; n < 8; n++) { const c = caps[n], ax = c.b.x - c.a.x, ay = c.b.y - c.a.y, az = c.b.z - c.a.z, l = ax * ax + ay * ay + az * az || 1e-6, t = Math.max(0, Math.min(1, ((x - c.a.x) * ax + (y - c.a.y) * ay + (z - c.a.z) * az) / l)); let dx = x - c.a.x - ax * t, dy = y - c.a.y - ay * t, dz = z - c.a.z - az * t; const d2 = dx * dx + dy * dy + dz * dz; if (d2 >= c.r * c.r) continue; const d = Math.sqrt(d2) || 1e-5; if (f.up) { dx += bk.x * d * 0.6; dz += bk.z * d * 0.6; } const e = Math.hypot(dx, dy, dz) || 1e-5, g = (c.r - d) / e; x += dx * g; y += dy * g; z += dz * g; }
      if (y < f.floor) { y = f.floor; q[k] += (x - q[k]) * 0.4; q[k + 2] += (z - q[k + 2]) * 0.4; } p[k] = x; p[k + 1] = y; p[k + 2] = z;
    }
  };
  /** the smooth skin over the net, in the character's own space, with folds that open towards the hem */
  const dress = () => {
    inv.copy(root.matrixWorld).invert(); const m = inv.elements, L = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const x = i < NX ? top[i * 3] : p[i * 3], y = i < NX ? top[i * 3 + 1] : p[i * 3 + 1], z = i < NX ? top[i * 3 + 2] : p[i * 3 + 2]; L[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; L[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; L[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
    const at = (i, j, d) => { const ii = Math.max(0, Math.min(NX - 1, i)), jj = Math.max(0, Math.min(NY - 1, j)); let v = L[(jj * NX + ii) * 3 + d]; if (i !== ii) v += (v - L[(jj * NX + (i < 0 ? 1 : NX - 2)) * 3 + d]) * 1; if (j !== jj) v += (v - L[((j < 0 ? 1 : NY - 2) * NX + ii) * 3 + d]) * 1; return v; };
    const row = new Float32Array((NY + 2) * (MX + 1) * 3); for (let j = -1; j <= NY; j++) for (let x = 0; x <= MX; x++) { const [i, w] = SKIN.x[x], r = ((j + 1) * (MX + 1) + x) * 3; for (let d = 0; d < 3; d++) row[r + d] = w[0] * at(i - 1, j, d) + w[1] * at(i, j, d) + w[2] * at(i + 1, j, d) + w[3] * at(i + 2, j, d); }
    for (let y = 0; y <= MY; y++) { const [j, w] = SKIN.y[y]; for (let x = 0; x <= MX; x++) { const o = (y * (MX + 1) + x) * 3; for (let d = 0; d < 3; d++) S[o + d] = w[0] * row[(j * (MX + 1) + x) * 3 + d] + w[1] * row[((j + 1) * (MX + 1) + x) * 3 + d] + w[2] * row[((j + 2) * (MX + 1) + x) * 3 + d] + w[3] * row[((j + 3) * (MX + 1) + x) * 3 + d]; } }
    const nrm = (P, O) => { for (let y = 0; y <= MY; y++) for (let x = 0; x <= MX; x++) { const i = y * (MX + 1) + x, l = (x ? i - 1 : i) * 3, r = (x < MX ? i + 1 : i) * 3, u = (y ? i - MX - 1 : i) * 3, d = (y < MY ? i + MX + 1 : i) * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[d] - P[u], by = P[d + 1] - P[u + 1], bz = P[d + 2] - P[u + 2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const n = Math.hypot(nx, ny, nz) || 1; O[i * 3] = nx / n; O[i * 3 + 1] = ny / n; O[i * 3 + 2] = nz / n; } };
    nrm(S, T); const PA = gs[0].attributes.position.array, PZ = gs[1].attributes.position.array, NA = gs[0].attributes.normal.array, NZ = gs[1].attributes.normal.array;
    for (let y = 0; y <= MY; y++) for (let x = 0; x <= MX; x++) { const i = (y * (MX + 1) + x) * 3, u = x / MX, v = y / MY, f = 0.006 + (0.5 + 0.5 * Math.cos((u - 0.5) * Math.PI * 9)) * 0.034 * sm(0.02, 0.9, v) * (0.8 + 0.2 * Math.sin(u * 17)); for (let d = 0; d < 3; d++) S[i + d] += T[i + d] * f; }
    nrm(S, T); for (let y = 0; y <= MY; y++) for (let x = 0; x <= MX; x++) { const i = (y * (MX + 1) + x) * 3, e = x === 0 || x === MX || y === MY ? 0 : 0.006; for (let d = 0; d < 3; d++) { PA[i + d] = S[i + d] + T[i + d] * e; PZ[i + d] = S[i + d] - T[i + d] * e; NA[i + d] = T[i + d]; NZ[i + d] = -T[i + d]; } }
    for (const g of gs) { g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; }
  };
  const start = () => { for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const k = (j * NX + i) * 3, u = i / (NX - 1) - 0.5, v = j / (NY - 1); a.set(u * lerp(0.4, 0.86, v) * lerp(1, B, 0.8), lerp(1.33, 0.2, v) * H, 0.2 * lerp(1, B, 0.7) + (o.off || 0) + 0.05 * v).applyMatrix4(root.matrixWorld); p[k] = q[k] = a.x; p[k + 1] = q[k + 1] = a.y; p[k + 2] = q[k + 2] = a.z; } };
  /** once a frame, after the bones are where they belong. e: { floor (the ground under him, or the seat), sit 0..1, wind } */
  const tick = (dt, e = {}) => {
    root.updateWorldMatrix(true, false); root.updateMatrixWorld(true); anchors(); body(); a.setFromMatrixPosition(root.matrixWorld); bk.set(0, 0, 1).transformDirection(root.matrixWorld); bk.y = 0; bk.normalize(); c.set(0, 1, 0).transformDirection(o.spine.matrixWorld);
    const f = { x: a.x, z: a.z, s: root.matrixWorld.getMaxScaleOnAxis(), floor: (e.floor ?? a.y) + 0.03, up: c.y > 0.72 }, short = 1 - 0.5 * (e.sit || 0);
    if (fresh) { fresh = false; start(); was.set(top); left = 0; for (let i = 0; i < 70; i++) step(f, 0, short); }
    else { const jx = top[12] - was[12], jy = top[13] - was[13], jz = top[14] - was[14]; if (Math.hypot(jx, jy, jz) > 1.6) { for (let i = 0; i < N; i++) { p[i * 3] += jx; p[i * 3 + 1] += jy; p[i * 3 + 2] += jz; q[i * 3] += jx; q[i * 3 + 1] += jy; q[i * 3 + 2] += jz; } was.set(top); } }
    // he takes more than half of every move with him, so the cloth trails and settles instead of whipping about when he starts, stops or turns
    left = Math.min(0.1, left + dt); const n = Math.floor(left / STEP); left -= n * STEP; const now = new Float32Array(top); const cx = (now[12] - was[12]) / (n || 1) * 0.58, cy = (now[13] - was[13]) / (n || 1) * 0.62, cz = (now[14] - was[14]) / (n || 1) * 0.58; for (let k = 1; k <= n; k++) { clock += STEP; for (let i = NX * 3; i < N * 3; i += 3) { p[i] += cx; q[i] += cx; p[i + 1] += cy; q[i + 1] += cy; p[i + 2] += cz; q[i + 2] += cz; } for (let i = 0; i < NX * 3; i++) p[i] = q[i] = top[i] = lerp(was[i], now[i], k / n); step(f, (e.wind ?? 1) * 1.5, short); } top.set(now); if (n) was.set(now); dress();
  };
  const shift = (X, Z) => { for (const a of [p, q, top, was]) for (let i = 0; i < a.length; i += 3) { a[i] -= X; a[i + 2] -= Z; } };   // the street is counted from another corner now (index.ts, cross)
  return { tick, shift, reset: () => { fresh = true; }, still: e => { fresh = true; tick(0, e); }, points: p, count: N };
}

// ------------------------------------------------------------------ what's round the neck, and the armor. c: the workbench of makeChar
export function mantle(c, off = 0) {
  const { add, patch, stroke, at, D, M, spine, cloth } = c, navy = M(cloth(NAVY)), dk = M(cloth(NAVY_D)), br = c.bronze(), st = c.steel(), o = 0.05 + off, k = off.toFixed(3); navy.side = dk.side = THREE.DoubleSide;
  for (const s of [0, 1]) add(spine, patch(D, 'mnt' + s + k, y => s ? 2 * Math.PI - 1.8 : 0.62 + 0.5 * sm(0.47, 0.36, y), y => s ? 2 * Math.PI - 0.62 - 0.5 * sm(0.47, 0.36, y) : 1.8, 0.375, 0.505, y => o + 0.016 * sm(0.42, 0.37, y), { nu: 22, nv: 10 }), navy);
  add(spine, patch(D, 'mntb' + k, 1.8, 2 * Math.PI - 1.8, 0.452, 0.505, o, { nu: 24, nv: 5 }), navy);
  for (const s of [0, 1]) add(spine, patch(D, 'mnb' + s + k, s ? 2 * Math.PI - 1.75 : 0.98, s ? 2 * Math.PI - 0.98 : 1.75, 0.368, 0.386, o + 0.02, { nu: 16, nv: 3 }), br);
  add(spine, patch(D, 'mnc' + k, 0.66, 2 * Math.PI - 0.66, 0.49, 0.57, y => o - 0.006 + 0.024 * sm(0.5, 0.57, y), { nu: 44, nv: 8 }), dk);
  // two clasps with a chain between them, and a small sun at the nape
  const C = [-1, 1].map(s => at(s * 0.74, 0.462, o + 0.012)); C.forEach((p, i) => { add(spine, c.memo('clasp', () => new THREE.CylinderGeometry(0.034, 0.038, 0.018, 8)), st, p.x, p.y, p.z, { r: [Math.PI / 2, 0, (i ? -1 : 1) * 0.55] }); add(spine, c.memo('clasp2', () => new THREE.OctahedronGeometry(0.018)), c.ember(), p.x + (i ? 0.004 : -0.004), p.y, p.z - 0.012); });
  add(spine, c.memo('clchain' + k + D.key, () => stroke([C[0], at(-0.3, 0.41, o - 0.004), at(0, 0.392, o - 0.006), at(0.3, 0.41, o - 0.004), C[1]], u => 0.0082 + 0.0022 * Math.sin(u * Math.PI * 2 * 22), { n: 120, m: 6 })), br);
  const n = at(Math.PI, 0.452, o + 0.022); add(spine, c.memo('nape', () => new THREE.CylinderGeometry(0.04, 0.04, 0.014, 24).rotateX(Math.PI / 2)), br, n.x, n.y, n.z); add(spine, c.memo('nape2', () => new THREE.CylinderGeometry(0.024, 0.024, 0.02, 20).rotateX(Math.PI / 2)), c.ember(), n.x, n.y, n.z + 0.001);
  add(spine, c.memo('napeR', () => { const g = []; for (let i = 0; i < 12; i++) { const q = new THREE.ConeGeometry(0.0085, i % 2 ? 0.022 : 0.036, 5); q.translate(0, 0.052 + (i % 2 ? 0 : 0.006), 0); q.rotateZ(i * Math.PI / 6); g.push(q); } return c.merge(g); }), br, n.x, n.y, n.z);
}
export function emberArmor(c) {
  const { add, patch, stroke, at, D, M, spine, pelvis, hips, knees, ankles, shoulders, elbows, wrists, H, B, rT, rK, rA, r0, r1, r2 } = c, st = c.steel(), br = c.bronze(), em = c.ember(), lea = c.leather(), key = D.key, TT = THREE;
  const lame = (n, y0, y1, o, h) => add(spine, patch(D, 'lame' + n, -Math.PI, Math.PI, y0, y1, y => o + h * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, (y - y0) / (y1 - y0) * 1.25)))), { loop: true, nu: 44, nv: 9 }), st), seam = (n, y, o = 0.013) => add(spine, patch(D, 'seam' + n, -Math.PI, Math.PI, y - 0.007, y + 0.007, o, { loop: true, nu: 40, nv: 2 }), em);
  lame(0, 0.005, 0.088, 0.012, 0.018); lame(1, 0.078, 0.166, 0.013, 0.019); lame(2, 0.156, 0.246, 0.014, 0.02); seam(0, 0.083, 0.021); seam(1, 0.161, 0.022); seam(2, 0.226, 0.042);
  // the breastplate: two halves that meet in a ridge, a bright line along each edge, an ember where they meet
  for (const s of [-1, 1]) {
    const lo = y => s > 0 ? 0.03 : -1.5 + 0.35 * sm(0.38, 0.47, y), hi = y => s > 0 ? 1.5 - 0.35 * sm(0.38, 0.47, y) : -0.03; add(spine, patch(D, 'brst' + s, lo, hi, 0.236, 0.468, y => 0.034 + 0.02 * Math.exp(-(((y - 0.35) / 0.07) ** 2)), { nu: 22, nv: 16 }), st);
    add(spine, c.memo('brl' + s + key, () => stroke([at(s * 1.18, 0.455, 0.044), at(s * 0.82, 0.4, 0.05), at(s * 0.42, 0.335, 0.056), at(s * 0.1, 0.262, 0.04)], u => 0.0075 * (1 - 0.35 * u), { n: 26, m: 6 })), em); add(spine, c.memo('brm' + s + key, () => stroke([at(s * 1.3, 0.4, 0.048), at(s * 0.95, 0.34, 0.056), at(s * 0.6, 0.285, 0.048)], u => 0.005, { n: 18, m: 6 })), br);
    add(spine, c.memo('bre' + s + key, () => stroke([at(s * 0.05, 0.462, 0.04), at(s * 0.4, 0.468, 0.042), at(s * 0.85, 0.468, 0.042), at(s * 1.2, 0.462, 0.042)], () => 0.0085, { n: 20, m: 6 })), br);
  }
  add(spine, patch(D, 'bplt', Math.PI - 1.62, Math.PI + 1.62, 0.236, 0.468, 0.036, { nu: 26, nv: 12 }), st);
  { const p = at(0, 0.335, 0.054); add(spine, c.memo('gem0', () => new TT.TorusGeometry(0.03, 0.008, 8, 22)), br, p.x, p.y, p.z); add(spine, c.memo('gem1', () => new TT.OctahedronGeometry(0.026, 1)), em, p.x, p.y, p.z, { s: [1, 1, 0.6] }); }
  // belt, a sun for a buckle, a sash of the cloak's cloth, pouches
  add(spine, patch(D, 'ebelt', -Math.PI, Math.PI, -0.052, 0.012, 0.03, { loop: true, nu: 44, nv: 4 }), lea); for (const y of [-0.05, 0.008]) add(spine, patch(D, 'ebl' + y, -Math.PI, Math.PI, y - 0.004, y + 0.004, 0.034, { loop: true, nu: 40, nv: 2 }), br);
  { const p = at(0, -0.02, 0.044); add(spine, c.memo('ebk', () => new TT.CylinderGeometry(0.043, 0.043, 0.02, 24).rotateX(Math.PI / 2)), br, p.x, p.y, p.z); add(spine, c.memo('ebk2', () => new TT.TorusGeometry(0.026, 0.006, 6, 20)), em, p.x, p.y, p.z - 0.011); for (const [t, w] of [[1.05, 0.07], [-1.25, 0.085], [-1.75, 0.06]]) { const e = at(t, -0.03, 0.05); add(spine, c.memo('epch' + w, () => new c.Round(w, 0.075, 0.045, 3, 0.014)), lea, e.x, e.y, e.z, { r: [0, -t, 0] }); add(spine, c.memo('epcb', () => new TT.SphereGeometry(0.008, 8, 6)), br, e.x * 1.12, e.y + 0.01, e.z * 1.12 - (Math.abs(t) < 1.6 ? 0.012 : 0)); } }
  // plates on the outside of the thighs, knees, shins, boots
  const shellOf = (n, ra, rb, y0, y1, half, bulge = 0) => c.memo('shl' + n + [ra, rb, y0, y1].map(v => v.toFixed(3)).join(), () => c.grid(16, [0, 0.001, 0.12, 0.3, 0.5, 0.7, 0.88, 0.999, 1], (u, v) => { const e = v === 0 || v === 1 || u === 0 || u === 1 ? 0.86 : 1, a = lerp(-half, half, u) * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, v * 1.4))), r = (lerp(ra, rb, v) + bulge * Math.sin(Math.PI * v)) * e; return V(Math.sin(a) * r, lerp(y0, y1, v), -Math.cos(a) * r); }, false, true));
  st.side = TT.DoubleSide;
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, hip = hips[i], kn = knees[i], an = ankles[i];
    for (const [n, y0, y1, k] of [[0, 0.03, -0.115, 1.36], [1, -0.085, -0.225, 1.24]]) { add(hip, shellOf('tas' + n, rT * k, rT * (k + 0.05), y0 * H, y1 * H, 1.0, 0.006), st, 0, 0, 0, { r: [0, -s * 1.25, 0] }); add(hip, c.memo('tasr' + n + rT.toFixed(3) + H, () => { const r = rT * (k + 0.06), p = []; for (let q = -3; q <= 3; q++) { const a = q / 3 * 0.78; p.push(V(Math.sin(a) * r, y1 * H, -Math.cos(a) * r)); } return stroke(p, () => 0.0065, { n: 16, m: 6 }); }), n ? br : em, 0, 0, 0, { r: [0, -s * 1.25, 0] }); }
    if (s > 0) { add(hip, c.memo('thst' + rT.toFixed(3), () => new TT.TorusGeometry(rT * 0.98, 0.012, 6, 26).rotateX(Math.PI / 2)), lea, 0, -0.27 * H, 0, { s: [1, 1.6, 1] }); add(hip, c.memo('thpo', () => new c.Round(0.05, 0.07, 0.036, 3, 0.012)), lea, rT * 1.05, -0.28 * H, -0.01); }
    add(kn, c.memo('poly' + rK.toFixed(3), () => { const g = new TT.SphereGeometry(1, 22, 14); g.scale(rK * 1.12, rK * 1.15, rK * 0.72); return g; }), st, 0, 0.004, -rK * 0.62); add(kn, c.memo('polr' + rK.toFixed(3), () => stroke([V(-rK * 0.72, -0.03, -rK * 1.02), V(0, 0.022, -rK * 1.36), V(rK * 0.72, -0.03, -rK * 1.02)], () => 0.0065, { n: 14, m: 6 })), em);
    add(kn, shellOf('grv', rK * 1.2, rA * 1.3, -0.075 * H, -0.345 * H, 2.4, 0.004), st); for (const [y, r, m] of [[-0.078, rK * 1.2, br], [-0.342, rA * 1.32, br]]) add(kn, c.memo('grr' + y + r.toFixed(3), () => new TT.TorusGeometry(r, 0.0075, 6, 26).rotateX(Math.PI / 2)), m, 0, y * H, 0);
    add(kn, c.memo('grl' + rA.toFixed(3) + H, () => stroke([V(0, -0.1 * H, -rK * 1.26), V(0, -0.21 * H, -(rK + rA) * 0.655), V(0, -0.325 * H, -rA * 1.38)], u => 0.009 * (1 - 0.4 * u), { n: 16, m: 6 })), em);
    for (const [z, y, w] of [[-0.075, 0.012, 1], [-0.128, -0.006, 0.97], [-0.175, -0.018, 0.86]]) add(an.children[0], c.memo('sab' + z, () => { const g = new TT.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, 1.5); g.scale(0.09 * w, 0.075 * w, 0.045); return g; }), st, 0, y - 0.03, z);
  }
  // shoulders: three plates over each other; forearms, elbows, the back of the hand
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, sh = shoulders[i], el = elbows[i], wr = wrists[i], R = r0 * 1.95;
    [[0.03, 1.12, 0.1], [-0.03, 1.02, 0.24], [-0.085, 0.92, 0.36]].forEach(([y, k, t], n) => { add(sh, c.memo('pld' + n + R.toFixed(3), () => { const g = new TT.SphereGeometry(R * k, 26, 12, 0, Math.PI * 2, 0, 1.32); g.scale(1, 0.72, 1); return g; }), st, s * 0.012, y * H - 0.028, 0, { r: [0, 0, -s * t] }); const q = Math.sin(1.32) * R * k, yy = Math.cos(1.32) * R * k * 0.72; const g = c.memo('plr' + n + R.toFixed(3), () => new TT.TorusGeometry(q * 1.005, 0.0078, 6, 34).rotateX(Math.PI / 2).translate(0, yy, 0)); add(sh, g, n === 1 ? em : br, s * 0.012, y * H - 0.028, 0, { r: [0, 0, -s * t] }); });
    add(el, shellOf('vam', r1 * 1.36, r2 * 1.42, -0.055 * H, -0.245 * H, 2.7, 0.004), st, 0, 0, 0, { r: [0, s * 1.2, 0] }); for (const [y, r, m] of [[-0.057, r1 * 1.38, br], [-0.15, (r1 + r2) * 0.73, em], [-0.243, r2 * 1.45, br]]) add(el, c.memo('vmr' + y + r.toFixed(3), () => new TT.TorusGeometry(r, 0.0065, 6, 24).rotateX(Math.PI / 2)), m, 0, y * H, 0);
    add(el, c.memo('elb' + r1.toFixed(3), () => { const g = new TT.SphereGeometry(1, 18, 12); g.scale(r1 * 1.15, r1 * 1.1, r1 * 0.8); return g; }), st, 0, 0, r1 * 0.5);
    add(wr, c.memo('hpl', () => { const g = new TT.SphereGeometry(1, 16, 10); g.scale(0.022, 0.036, 0.044); return g; }), st, s * 0.026, -0.028, -0.004);
  }
}
/** a rogue's hood: deep, with a beak that hangs over the brow, open at the throat, its edge caught in bronze */
export function rogueHood(c) {
  const { add, hg, M, cloth } = c, m = M(cloth(NAVY)), dk = M(cloth('#0a1022')); m.side = THREE.DoubleSide;
  const at = (u, th, r) => { const a = u * Math.PI * 2 + Math.PI / 2, s = Math.sin(th), up = Math.sin(a), sd = Math.cos(a), f = sm(1.35, 0.8, th), pk = f * Math.pow(Math.max(0, up), 5), fz = sm(2.0, 0.85, th), beak = fz * sm(0.1, 1, up), pz = fz * Math.pow(Math.max(0, up), 4), rdg = Math.pow(Math.max(0, up), 9) * s, tip = sm(1.7, 2.7, th) * sm(-0.35, 0.35, up * s) * sm(0.95, 0.3, up * s) * 0.3, y = up * s * (up > 0 ? 1.17 : 1.16) * r + 0.03; return V(sd * s * 1.12 * r * (1 - 0.07 * f), y + tip * 0.1 + rdg * 0.1 - pk * 0.24 - f * sm(-0.2, -1, up) * 0.1, -Math.cos(th) * (th > Math.PI / 2 ? 1.22 : 1.1) * r + 0.03 + tip * 0.75 - beak * 0.07 - pz * 0.2 - f * 0.05); };
  const T0 = 0.93; add(hg, c.memo('rhood', () => c.grid(60, 30, (u, v) => { if (v < 0.24) { const a = lerp(-0.35 * Math.PI, 1.05 * Math.PI, v / 0.24); return at(u, T0 - 0.05 * Math.sin(a), 1.06 - 0.055 * Math.cos(a)); } return at(u, lerp(T0, Math.PI, Math.pow((v - 0.24) / 0.76, 0.9)), 1.075 + 0.05 * (1 - (v - 0.24) / 0.76)); }, true, false)), m); add(hg, c.memo('rhood2', () => c.grid(48, 16, (u, v) => at(u, lerp(T0 - 0.03, Math.PI, v), 1.01), true, true)), dk);
  add(hg, c.memo('rhoodE', () => { const p = []; for (let i = 0; i < 48; i++) p.push(at(i / 48, T0 - 0.062, 1.075)); return c.stroke(p, () => 0.026, { closed: true, n: 140, m: 7 }); }), c.bronze());
  // the cloth that runs down from it into the collar
  add(c.spine, c.memo('rhcowl' + c.D.key, () => c.grid(44, 12, (u, v) => { const th = (u - 0.5) * 2 * Math.PI, a = lerp(-0.5 * Math.PI, 1.2 * Math.PI, v), r = 0.036, q = c.at(th, 0.53, 0.024), o = V(q.x, 0, q.z).normalize(); q.addScaledVector(o, Math.cos(a) * r); q.y += Math.sin(a) * r * 1.5 + 0.02 * c.H; return q; }, true, true)), m);
}

// ------------------------------------------------------------------ where it waits: an old wooden post in a clearing (mount.ts)
/** the cloak on its post with the hood on top, the breastplate and the shoulder plates at its foot. Everything in one group, so it can be gone */
export function relic(add, group) {
  const lin = (o) => shared(new THREE.MeshStandardMaterial(o)), st = memo('rlSt', () => lin({ color: '#3a3431', metalness: 0.62, roughness: 0.44, side: THREE.DoubleSide })), br = memo('rlBr', () => lin({ color: '#8f6236', metalness: 0.8, roughness: 0.36 })), em = memo('rlEm', () => lin({ color: '#ff5a18', emissive: 0xff3c08, emissiveIntensity: 2.4 })), nv = memo('rlNv', () => lin({ color: NAVY, roughness: 0.85, side: THREE.DoubleSide })), pic = memo('rlPic', () => shared(new THREE.MeshStandardMaterial({ map: stitched(), roughness: 0.8 }))), inn = memo('rlIn', () => lin({ color: '#3a1712', roughness: 0.7, side: THREE.BackSide }));
  const sheet = memo('rlCloth', () => { const X = 40, Y = 30, P = [], U = [], I = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { const u = i / X, v = j / Y, a = (u - 0.5) * lerp(2.5, 2.2, v), w = lerp(0.3, 0.52, Math.pow(v, 0.8)), f = Math.cos((u - 0.5) * Math.PI * 9) * 0.03 * v; P.push(Math.sin(a) * (w + f), lerp(1.42, 0.2, v) + (v > 0.97 ? 0.012 * Math.sin(u * 40) : 0), Math.cos(a) * (lerp(0.16, 0.3, v) + f)); U.push(u, 1 - v); } for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i, c = a + X + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; });
  const c = new THREE.Group(); group.add(c); add(c, sheet, pic, 0, 0, 0); add(c, sheet, inn, 0, 0, 0, { cast: false });
  add(c, memo('rlSh', () => { const g = new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, 1.45); g.scale(0.32, 0.13, 0.18); return g; }), nv, 0, 1.4, 0); add(c, memo('rlHd', () => { const g = new THREE.SphereGeometry(0.19, 26, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), k = sm(0.02, 0.19, y); p.setY(i, y * 1.05); p.setX(i, p.getX(i) * (1 - 0.25 * k)); p.setZ(i, z * 0.85 + k * 0.06); } g.computeVertexNormals(); return g; }), nv, 0, 1.62, 0); add(c, memo('rlNa', () => new THREE.CylinderGeometry(0.05, 0.05, 0.02, 22).rotateX(Math.PI / 2)), br, 0, 1.4, 0.19); add(c, memo('rlNb', () => new THREE.CylinderGeometry(0.03, 0.03, 0.02, 18).rotateX(Math.PI / 2)), em, 0, 1.4, 0.198);
  // the armor, set down in front of it a little to the side
  const a = new THREE.Group(); a.position.set(0.56, 0.12, 0.36); a.rotation.set(-0.28, 0.22, 0); group.add(a); add(a, memo('rlBp', () => { const g = new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0.35, 2.2), p = g.attributes.position; g.scale(0.24, 0.3, 0.15); void p; return g; }), st, 0, 0.26, 0); for (const y of [0.07, 0.14, 0.21]) add(a, memo('rlLn' + y, () => { const r = Math.sqrt(Math.max(0, 1 - ((y - 0.26) / 0.3) ** 2)); return new THREE.TorusGeometry(1, 0.03, 6, 36).rotateX(Math.PI / 2).scale(0.243 * r, 0.24, 0.155 * r); }), em, 0, y, 0, { cast: false }); add(a, memo('rlGm', () => new THREE.OctahedronGeometry(0.034, 1)), em, 0, 0.36, 0.142, { cast: false }); add(a, memo('rlGr', () => new THREE.TorusGeometry(0.04, 0.01, 8, 20)), br, 0, 0.36, 0.14, { cast: false });
  for (const q of [-1, 1]) { add(a, memo('rlPd', () => new THREE.SphereGeometry(0.12, 20, 10, 0, Math.PI * 2, 0, 1.35).scale(1, 0.75, 1)), st, q * 0.24, 0.42, 0, { r: [0, 0, -q * 0.5] }); add(a, memo('rlPr', () => new THREE.TorusGeometry(0.117, 0.008, 6, 26).rotateX(Math.PI / 2)), q > 0 ? em : br, q * 0.252, 0.44, 0, { r: [0, 0, -q * 0.5], cast: false }); }
  return em;
}
