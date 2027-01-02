// @ts-nocheck
import { shared, aged } from './shared';
// 3D models for every map object type. World units: 1 tile = S_T units, objects placed at their tile footprint.
import * as THREE from 'three';
import { mergeModel } from './merge';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { OBJ, objSize, mkCanvas, VEND_C } from '../gfx';
import { clearWater } from './water3d';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const mergeGeos = (parts) => { const g = mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)); parts.forEach(p => p.dispose()); return g; };
import { T, GFX } from '../core';
import { streetProp } from './street';
import { wildProp } from './wild';
import { treeOf, fir, firTrunk, cypress, bush, hedge, foliage, needles, bark } from './flora';

export const S_T = 1.5;          // units per tile
/** the seats of the swings in the streets drawn so far */
export const SWINGS: { pv: THREE.Group; x: number; y: number; side: number }[] = [];
export const S_P = S_T / T;      // units per pixel
/** how far from hanging straight a swing with somebody on it is (radians; the chains are SW_L px long). Works for you and for friends: it's read off where they sit */
export const SW_L = 18.7;
const swinger = (e: any) => { const o = (window as any).game?.world?.def.objs.find((o: any) => o.t === 'swings' && e.px + 8 > o.x * T && e.px + 8 < (o.x + objSize(o).w) * T && Math.abs(e.py - restY(o)) < SW_L); return o; };
const restY = (o: any) => (o.y + (objSize(o).h - 1) / 2) * T - 1.5;
export const swingOf = (e: any): number | undefined => { const o = swinger(e); return o ? Math.asin(Math.max(-0.8, Math.min(0.8, (e.py - restY(o)) / SW_L))) : undefined; };
export const swingAt = (x: number, y: number, side: number): number | null => { const g = (window as any).game; if (!g?.player) return null; for (const e of [g.player, g.follower, ...(g.coop?.bodies() || [])]) if (e && e.sitK > 0.3 && !e.hidden && Math.abs(e.py - y * T) < 34 && Math.abs(e.px - x * T) < 60) { const o = swinger(e); if (o && o.x === x && o.y === y && (e.px + 8 < (o.x + objSize(o).w / 2) * T ? 0 : 1) === side) return swingOf(e)!; } return null; };
const _m = new Map();
const memo = (k, f) => _m.has(k) ? _m.get(k) : (_m.set(k, shared(f())), _m.get(k));
export const std = (c, o = {}) => memo('std' + c + JSON.stringify(o), () => aged(new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.75, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.op, opacity: o.op ?? 1 })));
export function canvasTex(w, h, draw, repeat?) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; }
const leafTex = memo('leafTex', () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.25})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); g.fill(); } }, [2, 2]));
const leaf = c => memo('leaf' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, map: leafTex }));

function mesh(geo, mat, x, y, z, p, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s); m.castShadow = o.cast !== false; m.receiveShadow = true; p.add(m); return m; }
const box = (w, h, d, mat, x, y, z, p, o = {}) => mesh(memo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), mat, x, y + h / 2, z, p, o);
const rbox = (w, h, d, r, mat, x, y, z, p, o = {}) => mesh(memo(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, r < 0.03 ? 1 : 2, r)), mat, x, y + h / 2, z, p, o);
const cyl = (r0, r1, h, mat, x, y, z, p, seg = 12, o = {}) => mesh(memo(`c${r0},${r1},${h},${seg}`, () => new THREE.CylinderGeometry(r0, r1, h, seg)), mat, x, y + h / 2, z, p, o);
const ball = (r, mat, x, y, z, p, o = {}) => mesh(memo(`s${r}`, () => new THREE.IcosahedronGeometry(r, 2)), mat, x, y, z, p, o);

/** the object's own 2D art as a texture (for rugs, posters, frames, banners and fallbacks) */
export function artTex(o, w, h) {
  const m = mkCanvas(w * T, h * T);
  OBJ[o.t].draw(m.g, 0, 0, { ...o, x: 0, y: 0 });
  const t = new THREE.CanvasTexture(m.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export interface PropOut { obj: THREE.Object3D; lamp?: THREE.Vector3; glow?: THREE.Material[]; sway?: THREE.Object3D; anim?: (t: number) => void; }

// ---------- rooftop stashes ----------
export function lootModel(item) {
  const g = new THREE.Group();
  switch (item) {
    case 'coke': box(0.32, 0.12, 0.22, std('#b8432a', { r: 0.8 }), 0, 0, 0, g); box(0.18, 0.02, 0.14, std('#f8f8f8', { r: 0.4 }), 0, 0.12, 0, g, { r: [0, 0.4, 0] }); box(0.04, 0.025, 0.14, std('#d82a2a'), -0.07, 0.125, 0, g, { r: [0, 0.4, 0] }); break;
    case 'lsd': cyl(0.17, 0.17, 0.12, std('#3a6ad8', { r: 0.3, m: 0.6 }), 0, 0, 0, g, 20); cyl(0.175, 0.175, 0.03, std('#f2c230', { r: 0.3, m: 0.6 }), 0, 0.12, 0, g, 20); box(0.1, 0.005, 0.1, std('#f08a2a', { e: 0xf08a2a, ei: 0.4 }), 0, 0.155, 0, g); break;
    case 'peyote': box(0.5, 0.01, 0.34, std('#e04a6a', { r: 0.95 }), 0, 0, 0, g); mesh(memo('pey', () => new THREE.SphereGeometry(0.11, 16, 10)), std('#7aa860', { r: 0.8 }), 0, 0.06, 0, g, { s: [1, 0.55, 1] }); ball(0.02, std('#f4a0c0'), 0, 0.11, 0, g); break;
    case 'mdma': box(0.42, 0.008, 0.42, std('#f2ece0', { r: 0.95 }), 0, 0, 0, g, { r: [0, 0.6, 0] }); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.025 + i * 0.013; box(0.05 + (i % 3) * 0.018, 0.045 + (i % 2) * 0.03, 0.05, std(i % 2 ? '#f6dcb8' : '#e0b488', { r: 0.18, e: 0xffc890, ei: 0.25 }), Math.cos(a) * r, 0.008, Math.sin(a) * r, g, { r: [0.3 * (i % 3), a, 0.35 * (i % 2)] }); } break;
    case 'ecstasy': box(0.3, 0.07, 0.2, std('#3ad0c0', { r: 0.45 }), 0, 0, 0, g); box(0.26, 0.01, 0.16, std('#1e7a78', { r: 0.6 }), 0, 0.066, 0, g); for (const [x, z] of [[-0.075, -0.035], [0.005, 0.03], [0.08, -0.025]]) { cyl(0.038, 0.038, 0.024, std('#ff7ab8', { r: 0.55, e: 0xff4a98, ei: 0.3 }), x, 0.076, z, g, 18); cyl(0.022, 0.022, 0.004, std('#c84a88', { r: 0.6 }), x, 0.1, z, g, 12); } break;
    case 'kalizoap': mesh(memo('jar', () => new THREE.CylinderGeometry(0.15, 0.15, 0.3, 20, 1, true)), glass('#e8f6ff', 0.3), 0, 0.15, 0, g, { cast: false }); cyl(0.16, 0.16, 0.05, std('#1a1a1e', { r: 0.4 }), 0, 0.3, 0, g, 20); for (let i = 0; i < 4; i++) ball(0.055, budM, Math.cos(i * 2.2) * 0.06, 0.07 + (i % 2) * 0.06, Math.sin(i * 2.2) * 0.06, g); break;
    default: {
      // folded clothes
      const c = { tiedye: '#d84ac8', crewhood: '#8a1a1a', balaclava: '#141418', gasmask: '#2a2a30', rave: '#20c0ff', cola: '#d0282c', freddo: '#4a2c18' }[item] || '#555';
      rbox(0.42, 0.1, 0.34, 0.04, std(c, { r: 0.95 }), 0, 0, 0, g); rbox(0.36, 0.06, 0.28, 0.03, std(item === 'tiedye' ? '#3ad0c0' : c, { r: 0.95 }), 0, 0.1, 0, g);
    }
  }
  return g;
}
// ---------- stoner kit ----------
/** a cannabis fan leaf (7 serrated fingers) with alpha */
const potLeafTex = memo('potLeaf', () => canvasTex(128, 128, (g, w, h) => {
  g.translate(w / 2, h * 0.92);
  const fingers = [[0, 1], [0.42, 0.86], [-0.42, 0.86], [0.85, 0.62], [-0.85, 0.62], [1.25, 0.34], [-1.25, 0.34]];
  for (const [a, L] of fingers) {
    g.save(); g.rotate(a); const len = h * 0.82 * L, wd = len * 0.13;
    g.beginPath(); g.moveTo(0, 0);
    for (let i = 0; i <= 12; i++) { const t = i / 12, y = -len * t, x = wd * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (i % 2 ? 1.15 : 0.85); g.lineTo(x, y); }
    for (let i = 12; i >= 0; i--) { const t = i / 12, y = -len * t, x = -wd * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (i % 2 ? 1.15 : 0.85); g.lineTo(x, y); }
    const gr = g.createLinearGradient(0, 0, 0, -len); gr.addColorStop(0, '#2f6a28'); gr.addColorStop(1, '#5cae46'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(200,240,160,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len * 0.95); g.stroke(); g.restore();
  }
}));
const potLeaf = memo('potLeafM', () => new THREE.MeshStandardMaterial({ map: potLeafTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75 }));
const budTex = memo('budTex', () => canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#7ab84a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = ['#5a9a38', '#a8d870', '#8a5ac0', '#f08a3a', '#f4f0e0', '#6a3a9a'][i % 6]; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }));
const budM = memo('budM', () => new THREE.MeshStandardMaterial({ map: budTex, roughness: 0.6 }));
const glass = (c = '#a8f0dc', op = 0.32) => memo('glass' + c + op, () => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: op, roughness: 0.04, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }));
const water = memo('bongWater', () => new THREE.MeshStandardMaterial({ color: '#3aa870', transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false }));
const softTex = memo('softTex', () => canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
export { softTex };
/** glass bong: beaker base, neck, mouthpiece, downstem and bowl. ~0.95 tall at scale 1 */
function bong(p, s, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
  const prof = [[0, 0], [0.2, 0], [0.21, 0.03], [0.2, 0.2], [0.07, 0.36], [0.06, 0.8], [0.075, 0.9], [0.08, 0.95]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(memo('bongLathe', () => new THREE.LatheGeometry(prof, 28)), glass(), 0, 0, 0, g, { cast: false });
  mesh(memo('bongWaterG', () => new THREE.CylinderGeometry(0.17, 0.19, 0.13, 24)), water, 0, 0.075, 0, g, { cast: false });
  cyl(0.085, 0.085, 0.02, std('#2a9a6a', { r: 0.3 }), 0, 0.93, 0, g, 20);
  mesh(memo('stem', () => new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8)), glass('#d8f8f0', 0.5), 0.12, 0.2, 0, g, { r: [0, 0, 0.75], cast: false });
  mesh(memo('bowl', () => new THREE.CylinderGeometry(0.045, 0.02, 0.06, 12)), std('#2a9a6a', { r: 0.3 }), 0.24, 0.33, 0, g, { r: [0, 0, 0.75] });
  ball(0.03, budM, 0.245, 0.36, 0, g);
  for (const yy of [0.5, 0.56]) cyl(0.062, 0.062, 0.012, std('#d8f4ff', { r: 0.1 }), 0, yy, 0, g, 16);
  return g;
}
/** a joint with a glowing tip */
function joint(p, x, y, z, ry = 0) { const j = new THREE.Group(); j.position.set(x, y, z); j.rotation.set(0, ry, Math.PI / 2); p.add(j); mesh(memo('jnt', () => new THREE.CylinderGeometry(0.012, 0.018, 0.14, 8)), std('#f4f0e6', { r: 0.9 }), 0, 0, 0, j); mesh(memo('jtip', () => new THREE.SphereGeometry(0.016, 8, 6)), std('#ff6a2a', { e: 0xff4a10, ei: 2.2 }), 0, -0.072, 0, j); return j; }
function potPlant(g, x, z, seed, out) {
  const pl = new THREE.Group(); pl.position.set(x, 0, z); g.add(pl);
  cyl(0.24, 0.2, 0.36, std('#1c1c22', { r: 0.95 }), 0, 0, 0, pl, 14); cyl(0.22, 0.22, 0.02, std('#3a2a1e', { r: 1 }), 0, 0.35, 0, pl, 14);
  cyl(0.02, 0.028, 0.95, std('#4a7a2a', { r: 0.8 }), 0, 0.36, 0, pl, 6);
  let r = seed * 9.3;
  const rnd = () => (r = (r * 16807 + 11) % 2147483647, (r % 1000) / 1000);
  for (let tier = 0; tier < 5; tier++) {
    const y = 0.55 + tier * 0.16, n = 5 - Math.floor(tier / 2), len = 0.42 - tier * 0.05;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + tier * 0.7 + rnd() * 0.4;
      const holder = new THREE.Group(); holder.position.set(0, y, 0); holder.rotation.y = a; pl.add(holder);
      const lf = mesh(memo('leafPl', () => new THREE.PlaneGeometry(1, 1)), potLeaf, 0, 0, len * 0.5, holder, { cast: true, r: [-Math.PI / 2 + 0.55 + rnd() * 0.25, 0, 0] });
      lf.scale.set(len, len, 1);
    }
    ball(0.035 + tier * 0.004, budM, Math.cos(tier) * 0.06, y + 0.05, Math.sin(tier) * 0.06, pl);
  }
  // the cola on top: purple-green Kali Zoap
  mesh(memo('cola', () => new THREE.CapsuleGeometry(0.06, 0.16, 6, 10)), budM, 0, 1.4, 0, pl);
  for (let i = 0; i < 3; i++) mesh(memo('cola2', () => new THREE.CapsuleGeometry(0.04, 0.08, 4, 8)), budM, Math.cos(i * 2.1) * 0.14, 1.12, Math.sin(i * 2.1) * 0.14, pl);
  out.sway = pl;
}
function wallArt(kind, w, h) {
  return canvasTex(kind === 'tapestry' ? 512 : 160, kind === 'tapestry' ? 256 : 200, (g, W, H) => {
    if (kind === 'tapestry') {
      g.fillStyle = '#1e1238'; g.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2;
      for (let k = 0; k < 40; k++) { g.fillStyle = `hsla(${(k * 37) % 360},80%,60%,0.5)`; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 0, Math.PI * 2); g.fill(); }
      for (let ring = 9; ring >= 1; ring--) {
        const R = ring * 13, n = 6 + ring * 3, col = `hsl(${(ring * 47 + 280) % 360},85%,${45 + (ring % 2) * 15}%)`;
        g.fillStyle = col; g.beginPath();
        for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? R : R * 0.86; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        g.fill();
      }
      g.fillStyle = '#f2c230'; g.beginPath(); g.arc(cx, cy, 10, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1e1238'; g.beginPath(); g.ellipse(cx, cy, 6, 4, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3ad0c0'; g.beginPath(); g.arc(cx, cy, 2.6, 0, Math.PI * 2); g.fill();
      for (const sx of [70, W - 70]) for (let i = 0; i < 5; i++) { g.fillStyle = `hsl(${i * 60 + 20},80%,60%)`; g.beginPath(); g.arc(sx, 40 + i * 44, 12 - i, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = '#f2c230'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12);
      g.fillStyle = '#f2c230'; for (let x = 10; x < W; x += 14) g.fillRect(x, H - 6, 4, 6);
    } else if (kind === 'cgposter') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1a0a14'); gr.addColorStop(1, '#3a0a1a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffd23a'; g.font = '900 30px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.fillText('CASA', W / 2, 50); g.fillText('GRANDE', W / 2, 84);
      g.fillStyle = '#e0282a'; g.font = '900 72px Impact, Arial Black, sans-serif'; g.fillText('43', W / 2, 160);
      g.strokeStyle = '#ffd23a'; g.lineWidth = 3; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#f4ecd8'; g.font = 'bold 11px Arial'; g.fillText('PALISADE 43 · LIVE', W / 2, H - 16);
    } else if (kind === 'pharaohposter') {
      g.fillStyle = '#0e1a3a'; g.fillRect(0, 0, W, H);
      const cx = W / 2; g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(cx - 48, 60); g.lineTo(cx + 48, 60); g.lineTo(cx + 38, 150); g.lineTo(cx - 38, 150); g.closePath(); g.fill();
      g.fillStyle = '#2a5ab8'; for (let i = 0; i < 7; i++) g.fillRect(cx - 46 + i * 2, 66 + i * 12, 92 - i * 4, 5);
      g.fillStyle = '#c89a5a'; g.beginPath(); g.ellipse(cx, 92, 26, 32, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f2c230'; g.fillRect(cx - 30, 44, 60, 18); g.fillStyle = '#1a1a1a'; g.fillRect(cx - 14, 86, 8, 4); g.fillRect(cx + 6, 86, 8, 4); g.fillRect(cx - 4, 124, 8, 22);
      g.fillStyle = '#f2c230'; g.font = '900 20px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.fillText('THE PHARAOH', cx, 28); g.font = 'bold 12px Arial'; g.fillText('NILE', cx, H - 14);
    } else {
      g.fillStyle = '#121216'; g.fillRect(0, 0, W, H);
      g.drawImage(potLeafTex.image, W * 0.12, H * 0.2, W * 0.76, W * 0.76);
      g.fillStyle = '#8ad04a'; g.font = 'bold 24px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.fillText('CALI ZOAP', W / 2, 30);
      g.fillStyle = '#c88af0'; g.font = 'bold 30px Impact, Arial Black, sans-serif'; g.fillText('420', W / 2, H - 12);
      g.strokeStyle = '#f4f4f4'; g.lineWidth = 4; g.strokeRect(2, 2, W - 4, H - 4);
    }
  });
}

/** Build a 3D prop. `wallFace(x, y)` returns true if a wall tile is directly north of the prop (for wall decals). */
export function makeProp(o, ctx): PropOut | null {
  const sz = objSize(o), W = sz.w * S_T, D = sz.h * S_T, W0 = W;
  const g = new THREE.Group();
  g.position.set((o.x + sz.w / 2) * S_T, 0, (o.y + sz.h / 2) * S_T);
  if (o.t === 'streetsign' && ctx.underAwning?.(o)) g.position.z += 0.52;   // at the kerb, not poking up through the shop's awning
  const out: PropOut = { obj: g, glow: [] };
  const wood = std('#8a5a32', { r: 0.7 }), dark = std('#2a2d33', { r: 0.5, m: 0.4 }), metal = std('#9aa0a8', { r: 0.35, m: 0.8 });
  if (GFX !== 'cur' && streetProp(o, ctx, g, out, W, D)) return out;
  if (wildProp(o, g, out)) return out;
  switch (o.t) {
    case 'tree': case 'orange': case 'pine': {
      const r = (k) => ((Math.sin(o.x * 12.9898 + o.y * 78.233 + k * 37.7) * 43758.5453) % 1 + 1) % 1, cg = new THREE.Group(); g.add(cg); out.sway = cg;   // the crown turns in the wind, its foot is at the top of the trunk
      if (o.t === 'pine') {
        const v = Math.floor(r(1) * 3), k = 0.9 + r(2) * 0.24, tr = new THREE.Group(); tr.scale.set(k, k * (0.95 + r(3) * 0.18), k); tr.rotation.y = r(4) * 6.283; g.add(tr); mesh(firTrunk(v), bark(), 0, 0, 0, tr);
        cg.position.y = 0.55; const q = new THREE.Group(); q.scale.copy(tr.scale); q.rotation.y = tr.rotation.y; cg.add(q); mesh(fir(v, ['#93ac66', '#7f9f66', '#a0b468'][Math.floor(r(5) * 3)]), needles(), 0, 0, 0, q); break;
      }
      const T = treeOf(o), tr = new THREE.Group(); tr.scale.set(T.s, T.s * T.sy, T.s); tr.rotation.y = T.turn; g.add(tr); mesh(T.trunk, bark(), 0, 0, 0, tr);
      cg.position.y = T.h * T.s * T.sy; const q = new THREE.Group(); q.scale.copy(tr.scale); q.rotation.y = T.turn; cg.add(q); mesh(T.crown, foliage(), 0, 0, 0, q);
      if (o.t === 'orange') for (let i = 0; i < 16; i++) { const a = r(i + 20) * 6.28, h = 0.5 + r(i + 30) * 1.7; ball(0.1, std('#f08a20', { r: 0.45 }), Math.cos(a) * 1.5 * (1 - Math.abs(h - 1.2) * 0.22), h, Math.sin(a) * 1.5 * (1 - Math.abs(h - 1.2) * 0.22), cg); }
      if (o.t === 'orange') mergeModel(cg, [q]);   // sixteen oranges, one thing to draw
      break;
    }
    case 'cypress': { const v = Math.abs(o.x + o.y * 3) % 3; mesh(cypress(v), needles(), 0, 0, 0, g).rotation.y = o.x * 1.7 + o.y; mesh(firTrunk(v), bark(), 0, 0, 0, g).scale.set(0.8, 0.5, 0.8); break; }
    case 'bush': { const m = mesh(bush(o), foliage(), 0, 0, 0, g); m.rotation.y = o.x * 2.3 + o.y * 1.1; break; }
    case 'hedge': mesh(hedge(ctx.hedges?.(o) || 0, Math.abs(o.x * 3 + o.y * 5) % 4, W, D), foliage(), 0, 0, 0, g); break;
    case 'bench': {
      const seat = std('#9a6a3a', { r: 0.7 });
      for (let i = 0; i < 3; i++) box(W - 0.4, 0.06, 0.12, seat, 0, 0.48, -0.1 + i * 0.15, g);
      for (let i = 0; i < 2; i++) box(W - 0.4, 0.12, 0.05, seat, 0, 0.7 + i * 0.2, -0.28, g, { r: [-0.15, 0, 0] });
      for (const s of [-1, 1]) { box(0.06, 0.5, 0.5, dark, s * (W / 2 - 0.35), 0, 0, g); box(0.06, 0.5, 0.06, dark, s * (W / 2 - 0.35), 0.5, -0.28, g); }
      break;
    }
    case 'lamp': {
      cyl(0.07, 0.1, 4.6, dark, 0, 0, 0.2, g, 10);
      box(0.06, 0.06, 0.9, dark, 0, 4.5, -0.2, g);
      const head = std('#fff2c8', { e: 0xffd890, ei: 0 });
      mesh(memo('lamph', () => new THREE.CylinderGeometry(0.12, 0.28, 0.22, 12)), dark, 0, 4.45, -0.6, g);
      mesh(memo('lampb', () => new THREE.SphereGeometry(0.16, 12, 8)), head, 0, 4.32, -0.6, g); out.glow.push(head);
      // the arm reaches over the road: v 1 = south, 2 = east, 3 = west (default north)
      const ry = o.v === 1 ? Math.PI : o.v === 2 ? -Math.PI / 2 : o.v === 3 ? Math.PI / 2 : 0; g.rotation.y = ry;
      out.lamp = new THREE.Vector3(g.position.x - Math.sin(ry) * 0.6, 4.3, g.position.z - Math.cos(ry) * 0.6);
      break;
    }
    case 'bin': cyl(0.3, 0.26, 0.85, std('#3a6a4a', { r: 0.5 }), 0, 0, 0, g, 14); cyl(0.32, 0.32, 0.06, std('#2a4a36'), 0, 0.85, 0, g, 14); break;
    case 'dumpster': {
      const c = std(o.c || '#2f5a46', { r: 0.6, m: 0.3 });
      rbox(W - 0.2, 1.25, D - 0.25, 0.05, c, 0, 0.12, 0, g); box(W - 0.15, 0.08, D - 0.15, std('#1e3a2e', { r: 0.5 }), 0, 1.37, 0, g, { r: [0.08, 0, 0] });
      for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(0.08, 0.08, 0.12, dark, s * (W / 2 - 0.3), 0, t * (D / 2 - 0.25), g, 8);
      break;
    }
    case 'kiosk': {
      const body = std('#2a5a8a', { r: 0.55 }), white = std('#eeeae0');
      box(W - 0.3, 2.3, D - 0.4, body, 0, 0, -0.1, g);
      box(W, 0.2, D, white, 0, 2.3, 0, g);
      const rack = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#2a2420'; c.fillRect(0, 0, w, h); const cols = ['#e04040', '#f2c230', '#40b060', '#ffffff', '#3a7ad8', '#e070c0', '#f08a20']; for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) { c.fillStyle = cols[(x * 3 + y * 5) % cols.length]; c.fillRect(6 + x * 27, 6 + y * 40, 22, 34); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(6 + x * 27, 30 + y * 40, 22, 4); } });
      mesh(new THREE.PlaneGeometry(W - 0.5, 1.4), new THREE.MeshStandardMaterial({ map: rack, roughness: 0.6 }), 0, 1.15, D / 2 - 0.29, g);
      box(W - 0.3, 0.08, 0.5, std('#c8b090'), 0, 0.95, D / 2 - 0.1, g);
      const aw = canvasTex(128, 32, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f4eee0' : '#d03a3a'; c.fillRect(i * 16, 0, 16, h); } });
      mesh(new THREE.PlaneGeometry(W, 0.7), new THREE.MeshStandardMaterial({ map: aw, side: THREE.DoubleSide }), 0, 2.05, D / 2 + 0.15, g, { r: [-0.6, 0, 0] });
      break;
    }
    case 'vending': {
      const c = VEND_C[o.v ?? 0] || VEND_C[0];
      rbox(1.05, 1.95, 0.8, 0.05, std(c, { r: 0.4 }), 0, 0, -0.15, g);
      const front = canvasTex(128, 240, (x, w, h) => { x.fillStyle = '#10141a'; x.fillRect(0, 0, w, h); for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) { x.fillStyle = ['#e02828', '#f2c230', '#2a7ad8', '#40b060', '#f4f4f4'][(r + k) % 5]; x.fillRect(12 + k * 22, 14 + r * 30, 14, 22); } x.fillStyle = '#d8d8d8'; x.fillRect(104, 40, 14, 60); x.fillStyle = '#202020'; x.fillRect(10, 184, 84, 30); });
      const fm = new THREE.MeshStandardMaterial({ map: front, emissive: 0xffffff, emissiveMap: front, emissiveIntensity: 0.35, roughness: 0.2 });
      mesh(new THREE.PlaneGeometry(0.85, 1.6), fm, 0, 1.05, 0.26, g); out.glow.push(fm);
      break;
    }
    case 'slide': {
      const red = std('#d84a3a', { r: 0.5 }), yel = std('#f2c230', { r: 0.5 });
      for (const s of [-1, 1]) cyl(0.05, 0.05, 1.8, metal, s * 0.35, 0, -D / 2 + 0.5, g, 8);
      box(0.8, 0.08, 0.8, yel, 0, 1.6, -D / 2 + 0.5, g);
      const z0 = -D / 2 + 0.85, z1 = D / 2 - 0.35, y0 = 1.63, y1 = 0.16, L = Math.hypot(z1 - z0, y0 - y1), a = Math.atan2(y0 - y1, z1 - z0);   // the chute runs from the platform down to the ground
      box(0.6, 0.06, L, red, 0, (y0 + y1) / 2 - 0.03, (z0 + z1) / 2, g, { r: [a, 0, 0] }); for (const s of [-1, 1]) { box(0.05, 0.2, L, red, s * 0.32, (y0 + y1) / 2 - 0.03, (z0 + z1) / 2, g, { r: [a, 0, 0] }); cyl(0.03, 0.03, 0.7, metal, s * 0.35, 1.65, -D / 2 + 0.2, g, 6); cyl(0.03, 0.03, 0.75, metal, s * 0.3, 0, 0.2, g, 6); }
      for (let i = 0; i < 5; i++) box(0.66, 0.05, 0.07, metal, 0, 0.25 + i * 0.3, -D / 2 + 0.06, g);
      break;
    }
    case 'swings': {
      for (const s of [-1, 1]) { cyl(0.05, 0.05, 2.4, metal, s * (W / 2 - 0.2), 0, -0.4, g, 8, { r: [0.2, 0, 0] }); cyl(0.05, 0.05, 2.4, metal, s * (W / 2 - 0.2), 0, 0.4, g, 8, { r: [-0.2, 0, 0] }); }
      box(W - 0.3, 0.08, 0.08, metal, 0, 2.3, 0, g);
      for (const s of [-1, 1]) {   // each seat hangs from the bar and swings when somebody's on it
        const pv = new THREE.Group(); pv.position.set(s * 0.9, 2.3, 0); g.add(pv); box(0.02, 1.6, 0.02, dark, -0.2, -1.6, 0, pv); box(0.02, 1.6, 0.02, dark, 0.2, -1.6, 0, pv); box(0.5, 0.05, 0.22, std('#d84a3a'), 0, -1.65, 0, pv); pv.traverse((m: any) => { m.userData.moves = true; });
        SWINGS.push({ pv, x: o.x, y: o.y, side: s < 0 ? 0 : 1 }); if (SWINGS.length > 24) SWINGS.shift();
      }
      break;
    }
    case 'seesaw': box(W - 0.2, 0.08, 0.25, std('#3a7ad8'), 0, 0.5, 0, g, { r: [0, 0, 0.15] }); cyl(0.12, 0.2, 0.5, std('#f2c230'), 0, 0, 0, g); break;
    case 'rider': cyl(0.04, 0.04, 0.5, metal, 0, 0, 0, g, 6); mesh(memo('riderB', () => new THREE.CapsuleGeometry(0.22, 0.4, 4, 10)), std('#40b060', { r: 0.5 }), 0, 0.7, 0, g, { r: [Math.PI / 2, 0, 0] }); break;
    case 'sandbox': for (const [x, z, w, d] of [[0, -D / 2 + 0.1, W, 0.2], [0, D / 2 - 0.1, W, 0.2], [-W / 2 + 0.1, 0, 0.2, D], [W / 2 - 0.1, 0, 0.2, D]]) box(w, 0.25, d, wood, x, 0, z, g); break;
    case 'fence': {
      const h = ctx.fenceDir(o);
      const pm = std('#d8d4ca', { r: 0.6 });
      if (o.e) { const k = S_T / 2 - 0.08; for (const q of o.e) { const v = q === 'w' || q === 'e', d = q === 'n' || q === 'w' ? -k : k; for (const y of [0.45, 0.95]) box(v ? 0.07 : S_T, 0.07, v ? S_T : 0.07, pm, v ? d : 0, y, v ? 0 : d, g); cyl(0.05, 0.05, 1.15, pm, v ? d : -k, 0, v ? -k : d, g, 6); } break; }
      if (h.h) { box(S_T, 0.07, 0.07, pm, 0, 0.45, 0, g); box(S_T, 0.07, 0.07, pm, 0, 0.95, 0, g); }
      if (h.v) { box(0.07, 0.07, S_T, pm, 0, 0.45, 0, g); box(0.07, 0.07, S_T, pm, 0, 0.95, 0, g); }
      cyl(0.05, 0.05, 1.15, pm, 0, 0, 0, g, 6);
      break;
    }
    case 'table': box(W - 0.3, 0.08, D - 0.3, wood, 0, 0.78, 0, g); for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.08, 0.78, 0.08, wood, s * (W / 2 - 0.3), 0, t * (D / 2 - 0.3), g); break;
    case 'cafetable': case 'terrace': {
      cyl(0.42, 0.42, 0.05, std('#f2f0ea', { r: 0.4 }), 0, 0.74, 0, g, 18); cyl(0.04, 0.04, 0.74, metal, 0, 0, 0, g, 6);
      const ch = std(o.t === 'terrace' ? '#3a6a9a' : '#8a5a32', { r: 0.6 });
      void ch;   // (the chairs are loose things now: src/loose.ts)
      break;
    }
    case 'counter': box(W, 1.05, D - 0.1, std('#6a4a30', { r: 0.6 }), 0, 0, 0, g); box(W + 0.05, 0.06, D, std('#e8e2d8', { r: 0.25 }), 0, 1.05, 0, g); break;
    case 'shelf': {
      box(W - 0.1, 2.0, 0.6, std('#7a5a3a', { r: 0.7 }), 0, 0, -D / 2 + 0.4, g);
      const cols = ['#e04040', '#f2c230', '#40b060', '#3a7ad8', '#f4f4f4', '#e070c0'];
      for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) box(0.22, 0.28, 0.3, std(cols[(r * 3 + i + o.x) % cols.length], { r: 0.5 }), -0.48 + i * 0.32, 0.12 + r * 0.48, -D / 2 + 0.75, g);
      break;
    }
    case 'pc': box(W - 0.2, 0.06, D - 0.5, wood, 0, 0.74, 0, g); for (const s of [-1, 1]) box(0.06, 0.74, D - 0.6, wood, s * (W / 2 - 0.15), 0, 0, g); box(0.7, 0.45, 0.05, dark, 0, 0.82, -0.2, g); { const sc = std('#5aa8e0', { e: 0x3a88d0, ei: 0.8 }); mesh(new THREE.PlaneGeometry(0.62, 0.37), sc, 0, 1.045, -0.17, g); out.glow.push(sc); } break;
    case 'laptop': box(W - 0.2, 0.06, D - 0.4, wood, 0, 0.74, 0, g); box(0.06, 0.74, 0.06, wood, 0, 0, 0, g); box(0.45, 0.03, 0.32, dark, 0, 0.8, 0.05, g); box(0.45, 0.3, 0.02, dark, 0, 0.8, -0.12, g, { r: [-0.25, 0, 0] }); break;
    case 'bed': rbox(W - 0.2, 0.5, D - 0.2, 0.08, std('#6a4a30'), 0, 0, 0, g); rbox(W - 0.3, 0.2, D - 0.4, 0.08, std('#e8e4f0', { r: 0.9 }), 0, 0.5, 0.05, g); rbox(W - 0.5, 0.15, 0.4, 0.07, std('#ffffff', { r: 0.9 }), 0, 0.68, -D / 2 + 0.45, g); rbox(W - 0.28, 0.06, D * 0.55, 0.03, std('#3a6ab8', { r: 0.95 }), 0, 0.7, D * 0.18, g); break;
    case 'tv': box(1.2, 0.5, 0.45, wood, 0, 0, -0.2, g); box(1.1, 0.65, 0.06, dark, 0, 0.52, -0.25, g); { const sc = std('#3a5a8a', { e: 0x6a8ac0, ei: 0.7 }); mesh(new THREE.PlaneGeometry(1.0, 0.56), sc, 0, 0.845, -0.215, g); out.glow.push(sc); } break;
    case 'minifountain': {
      // a little stone fountain: octagonal basin, a fluted column, a bowl, and water arcing down
      const stone = std('#cfc6b6', { r: 0.6 }), waterM = clearWater('font', '#3aa8d8', 5, [0.56, 0.56]);
      cyl(0.62, 0.66, 0.38, stone, 0, 0, 0, g, 8); mesh(memo('rimG', () => new THREE.TorusGeometry(0.6, 0.06, 8, 8)), stone, 0, 0.4, 0, g, { r: [Math.PI / 2, 0, Math.PI / 8] }); cyl(0.56, 0.56, 0.01, waterM, 0, 0.385, 0, g, 24);
      cyl(0.09, 0.12, 0.85, stone, 0, 0.38, 0, g, 10); cyl(0.26, 0.1, 0.12, stone, 0, 1.18, 0, g, 16); cyl(0.235, 0.235, 0.01, waterM, 0, 1.301, 0, g, 16);
      const dropM = new THREE.MeshStandardMaterial({ color: '#c8f0ff', emissive: 0x6ac8f0, emissiveIntensity: 0.5, transparent: true, opacity: 0.85, roughness: 0.05 });
      const jet = mesh(memo('jetG', () => new THREE.CylinderGeometry(0.025, 0.04, 0.32, 8)), dropM, 0, 1.3, 0, g, { cast: false });
      const drops = []; for (let i = 0; i < 28; i++) drops.push(mesh(memo('dropG', () => new THREE.SphereGeometry(0.04, 6, 4)), dropM, 0, 1.3, 0, g, { cast: false }));
      const rip = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 24), new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.5, depthWrite: false })); rip.rotation.x = -Math.PI / 2; rip.position.y = 0.4; g.add(rip);
      const ph = o.x * 0.7 + o.y;
      out.anim = t => {
        jet.scale.y = 1 + 0.15 * Math.sin(t * 9 + ph);
        drops.forEach((d, i) => { const u = ((t * 0.9 + i / drops.length) % 1), a = i * 2.39 + ph, r = 0.05 + u * 0.42; d.position.set(Math.cos(a) * r, 1.55 + 0.25 * u * 4 * (1 - u) * 1.2 - u * u * 1.2, Math.sin(a) * r); });
        const k = (t * 0.7 + ph) % 1; rip.scale.setScalar(1 + k * 3.2); rip.material.opacity = 0.5 * (1 - k);
      };
      break;
    }
    case 'railing': {
      // wrought-iron park railing with spear tips, along the edge that faces the pavement
      const iron = std('#1c1e22', { r: 0.45, m: 0.6 });
      for (const side of (o.c || 'n').split('')) {
      const alongX = side === 'n' || side === 's';
      const off = side === 'n' ? -D / 2 + 0.1 : side === 's' ? D / 2 - 0.1 : side === 'w' ? -W / 2 + 0.1 : W / 2 - 0.1;
      const rg = memo('railG' + (alongX ? 'x' : 'z'), () => {
        const parts = []; const L = S_T;
        const bar = (x, y, z, w, h, d) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); parts.push(b); };
        for (const y of [0.12, 1.05]) alongX ? bar(0, y, 0, L, 0.04, 0.04) : bar(0, y, 0, 0.04, 0.04, L);
        for (let i = 0; i < 6; i++) { const p = -L / 2 + (i + 0.5) * L / 6; alongX ? bar(p, 0.62, 0, 0.022, 1.24, 0.022) : bar(0, 0.62, p, 0.022, 1.24, 0.022); const c = new THREE.ConeGeometry(0.035, 0.1, 4); c.translate(alongX ? p : 0, 1.29, alongX ? 0 : p); parts.push(c); }
        return mergeGeos(parts);
      });
      const m = new THREE.Mesh(rg, iron); m.castShadow = true; m.position.set(alongX ? 0 : off, 0, alongX ? off : 0); g.add(m);
      }
      break;
    }
    case 'gate': {
      // two stone pillars and a pair of iron gates swung open
      const iron = std('#1c1e22', { r: 0.45, m: 0.6 }), stone = std('#d8d0c2', { r: 0.6 }), side = o.c || 'n', alongX = side === 'n' || side === 's';
      const span = alongX ? W : D, off = side === 'n' ? -D / 2 + 0.1 : side === 's' ? D / 2 - 0.1 : side === 'w' ? -W / 2 + 0.1 : W / 2 - 0.1;
      const inward = side === 'n' || side === 'w' ? 1 : -1;
      for (const s of [-1, 1]) {
        const px = alongX ? s * span / 2 : off, pz = alongX ? off : s * span / 2;
        box(0.34, 1.7, 0.34, stone, px, 0, pz, g); box(0.42, 0.1, 0.42, stone, px, 1.7, pz, g); ball(0.12, stone, px, 1.88, pz, g);
        // the gate leaf, hinged at the pillar and swung into the park
        const leaf = new THREE.Group(); leaf.position.set(px, 0, pz); g.add(leaf);
        const L = span / 2 - 0.2;
        const lg = memo('leaf' + L.toFixed(2), () => { const parts = []; const bar = (x, y, z, w, h, d) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); parts.push(b); };
          for (const y of [0.15, 0.8, 1.4]) bar(L / 2, y, 0, L, 0.05, 0.04);
          for (let i = 0; i <= 5; i++) { const x = 0.05 + i * (L - 0.1) / 5; bar(x, 0.78, 0, 0.025, 1.45, 0.025); const c = new THREE.ConeGeometry(0.035, 0.1, 4); c.translate(x, 1.55, 0); parts.push(c); }
          const ring = new THREE.TorusGeometry(0.16, 0.018, 6, 18); ring.translate(L / 2, 1.1, 0); parts.push(ring); return mergeGeos(parts); });
        const lm = new THREE.Mesh(lg, iron); lm.castShadow = true; leaf.add(lm);
        const open = 1.25;
        leaf.rotation.y = alongX ? (s < 0 ? 0 : Math.PI) + (s < 0 ? -1 : 1) * open * inward : (s < 0 ? -Math.PI / 2 : Math.PI / 2) + (s < 0 ? 1 : -1) * open * inward;
      }
      break;
    }
    case 'parkstatue': {
      const bronze = o.v === 1, mat = bronze ? std('#4f7a6a', { r: 0.4, m: 0.6 }) : std('#ece8df', { r: 0.35 });
      box(0.95, 0.25, 0.95, std('#b8b0a2', { r: 0.6 }), 0, 0, 0, g); box(0.75, 1.1, 0.75, std('#d4ccbe', { r: 0.55 }), 0, 0.25, 0, g); box(0.9, 0.12, 0.9, std('#b8b0a2', { r: 0.6 }), 0, 1.35, 0, g);
      if (ctx.statue) { const s = ctx.statue(o.v || 0, mat); s.position.y = 1.47; s.scale.setScalar(0.85); g.add(s); }
      { const pl = canvasTex(128, 48, (c, w, h) => { c.fillStyle = '#b89a4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2a10'; c.font = 'bold 17px Georgia, serif'; c.textAlign = 'center'; c.fillText(['THE ORATOR', 'THE RUNNER', 'THE THINKER'][o.v || 0], w / 2, 30); });
        mesh(new THREE.PlaneGeometry(0.5, 0.19), new THREE.MeshStandardMaterial({ map: pl, roughness: 0.4, metalness: 0.6 }), 0.38, 0.85, 0, g, { cast: false, r: [0, Math.PI / 2, 0] }); }
      g.rotation.y = 0;
      break;
    }
    case 'ladder': {
      // fire-escape ladder up the front wall, curling over onto the roof
      const h = (o.v || 450) / 100, rail = std('#d8a830', { r: 0.35, m: 0.7 }), z0 = -D / 2 + (o.c === 'shop' ? 0.3 : 0.16);
      for (const s of [-1, 1]) { cyl(0.03, 0.03, h + 0.95, rail, s * 0.26, 0, z0, g, 8); box(0.06, 0.06, 0.75, rail, s * 0.26, h + 0.9, z0 - 0.36, g); for (let y = 0.7; y < h; y += 1.5) box(0.03, 0.05, z0 + D / 2, rail, s * 0.26, y, (z0 - D / 2) / 2, g); }   // brackets into the wall
      for (let y = 0.3; y < h + 0.8; y += 0.32) mesh(memo('rung', () => new THREE.CylinderGeometry(0.022, 0.022, 0.52, 6)), rail, 0, y, z0, g, { r: [0, 0, Math.PI / 2] });
      for (let y = 2.0; y < h + 0.6; y += 0.7) mesh(memo('hoop', () => new THREE.TorusGeometry(0.36, 0.02, 6, 16, Math.PI)), rail, 0, y, z0, g, { r: [Math.PI / 2, 0, Math.PI] });
      break;
    }
    case 'weed': {
      potPlant(g, 0, 0, o.x * 7 + o.y * 3 + 1, out);
      if (o.v === 1) {
        // the grow light: a pink LED panel on chains, lighting the plants below
        const lm = std('#e040c0', { e: 0xd02ab0, ei: 1.1 }); out.glow.push(lm);
        // seen from above: a slim frame of LED bars with pink light spilling down
        const fr = std('#1e1e24', { r: 0.5, m: 0.3 }), lx = -0.2, lz = 0.1, ly = 2.2;
        for (let i = 0; i < 4; i++) { box(0.07, 0.035, 0.9, fr, lx - 0.45 + i * 0.3, ly, lz, g); box(0.05, 0.012, 0.85, lm, lx - 0.45 + i * 0.3, ly + 0.035, lz, g, { cast: false }); box(0.05, 0.012, 0.85, lm, lx - 0.45 + i * 0.3, ly - 0.012, lz, g, { cast: false }); }
        box(1.0, 0.03, 0.05, fr, lx, ly, lz - 0.45, g); box(1.0, 0.03, 0.05, fr, lx, ly, lz + 0.45, g);
        for (const s of [-1, 1]) cyl(0.006, 0.006, 1.3, metal, lx + s * 0.45, ly, lz, g, 4);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0xff4ad0, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(2.4, 2.4, 1); halo.position.set(lx, 0.7, lz); halo.material.opacity = 0.22; g.add(halo);
        const L = new THREE.PointLight(0xff4ad0, 3.2, 5, 2); L.position.set(lx, 2.05, lz); g.add(L);
      }
      break;
    }
    case 'bong': bong(g, 1.05, 0, 0); break;
    case 'ctable': {
      const tw = std('#3a2418', { r: 0.55 });
      rbox(W - 0.5, 0.07, D - 0.55, 0.03, tw, 0, 0.4, 0, g); for (const s of [-1, 1]) for (const t of [-1, 1]) box(0.07, 0.4, 0.07, tw, s * (W / 2 - 0.35), 0, t * (D / 2 - 0.35), g);
      box(W - 0.7, 0.03, D - 0.75, tw, 0, 0.12, 0, g);
      bong(g, 0.5, -0.15, -0.05);
      cyl(0.11, 0.09, 0.04, std('#2a2a30', { r: 0.3, m: 0.5 }), 0.55, 0.47, 0.05, g, 16); joint(g, 0.55, 0.53, 0.05, 0.4);
      cyl(0.07, 0.07, 0.08, std('#7a3ac8', { r: 0.25, m: 0.8 }), -0.65, 0.47, 0.12, g, 14);
      box(0.12, 0.02, 0.07, std('#f08a2a'), -0.35, 0.47, 0.2, g); box(0.03, 0.08, 0.05, std('#d82a2a', { r: 0.3 }), 0.25, 0.47, 0.22, g);
      cyl(0.04, 0.04, 0.13, std('#36c46a', { r: 0.3, m: 0.6 }), 0.95, 0.47, -0.05, g, 12);
      for (let i = 0; i < 3; i++) box(0.16, 0.025, 0.05, std('#1a1a1e'), -0.95 + i * 0.05, 0.47 + i * 0.025, -0.15, g, { r: [0, i * 0.5, 0] });
      break;
    }
    case 'stash': {
      rbox(0.8, 0.6, 0.6, 0.04, std('#5a3a24', { r: 0.6 }), 0, 0, -0.1, g); box(0.02, 0.06, 0.2, metal, 0, 0.35, 0.2, g, { r: [0, Math.PI / 2, 0] });
      mesh(memo('jar', () => new THREE.CylinderGeometry(0.15, 0.15, 0.3, 20, 1, true)), glass('#e8f6ff', 0.3), 0, 0.75, -0.1, g, { cast: false });
      cyl(0.16, 0.16, 0.05, std('#1a1a1e', { r: 0.4 }), 0, 0.9, -0.1, g, 20);
      for (let i = 0; i < 6; i++) ball(0.055, budM, Math.cos(i * 2.2) * 0.07, 0.65 + (i % 3) * 0.04, -0.1 + Math.sin(i * 2.2) * 0.07, g);
      { const lab = canvasTex(64, 32, (c, w, h) => { c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a2ad8'; c.font = 'bold 13px Arial'; c.textAlign = 'center'; c.fillText('CALI', w / 2, 14); c.fillText('ZOAP', w / 2, 28); }); mesh(new THREE.PlaneGeometry(0.18, 0.09), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.8 }), 0, 0.72, 0.052, g, { cast: false }); }
      break;
    }
    case 'lavalamp': {
      rbox(0.55, 0.55, 0.55, 0.05, std('#2a2a30', { r: 0.5 }), 0, 0, -0.1, g);
      cyl(0.09, 0.13, 0.12, std('#c0c4cc', { r: 0.2, m: 0.9 }), 0, 0.55, -0.1, g, 16);
      const lava = std('#ff5a2a', { e: 0xff3a10, ei: 1.1 }); out.glow.push(lava);
      const capsule = new THREE.MeshStandardMaterial({ color: '#ff9a50', emissive: 0xff5a20, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false });
      mesh(memo('lavaG', () => new THREE.LatheGeometry([[0, 0], [0.09, 0], [0.06, 0.38], [0.04, 0.42], [0, 0.42]].map(([a, b]) => new THREE.Vector2(a, b)), 20)), capsule, 0, 0.67, -0.1, g, { cast: false });
      cyl(0.045, 0.06, 0.08, std('#c0c4cc', { r: 0.2, m: 0.9 }), 0, 1.09, -0.1, g, 16);
      const blobs = [0, 1, 2].map(i => ball(0.035 + i * 0.008, std('#ffd23a', { e: 0xffb020, ei: 1.6 }), 0, 0.8, -0.1, g, { cast: false }));
      const L = new THREE.PointLight(0xff7a30, 2.2, 3.2, 2); L.position.set(0, 0.95, 0.05); g.add(L);
      out.anim = t => { blobs.forEach((b, i) => { b.position.y = 0.72 + 0.15 * (0.5 + 0.5 * Math.sin(t * (0.45 + i * 0.17) + i * 2)); b.position.x = 0.015 * Math.sin(t * 0.7 + i); b.scale.y = 1 + 0.4 * Math.sin(t * 0.9 + i); }); };
      break;
    }
    case 'beanbag': {
      const bm = std('#6a2a9a', { r: 0.85 });
      const geo = memo('beanG', () => { const s = new THREE.SphereGeometry(0.55, 28, 18); const p = s.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); y = y < 0 ? y * 0.45 : y * 0.75; const dent = Math.max(0, 1 - Math.hypot(x, z + 0.1) / 0.32) * (y > 0 ? 0.22 : 0); y -= dent; p.setXYZ(i, x * (1 + 0.06 * Math.sin(z * 9)), y, z); } s.computeVertexNormals(); return s; });
      mesh(geo, bm, 0, 0.26, 0, g);
      break;
    }
    case 'pizza': for (let i = 0; i < 5; i++) { box(0.62, 0.06, 0.62, std(i % 2 ? '#e8dcc0' : '#d8c4a0', { r: 0.9 }), (i % 2) * 0.05 - 0.05, i * 0.062, (i % 3) * 0.03, g, { r: [0, i * 0.25, 0] }); } box(0.2, 0.005, 0.2, std('#c82a2a'), 0, 0.31, 0, g); break;
    case 'decks': {
      // DJ table: two turntables and a mixer
      const tw = std('#1a1a1e', { r: 0.4, m: 0.3 });
      box(W - 0.3, 0.82, D - 0.5, tw, 0, 0, -0.1, g);
      for (const s of [-1, 1]) { box(0.6, 0.08, 0.5, std('#2a2a30', { r: 0.3, m: 0.6 }), s * 0.62, 0.82, -0.1, g); const plat = cyl(0.21, 0.21, 0.02, std('#0a0a0c', { r: 0.2 }), s * 0.62, 0.9, -0.1, g, 24); cyl(0.07, 0.07, 0.021, std(s < 0 ? '#e0282a' : '#ffd23a'), s * 0.62, 0.905, -0.1, g, 16); out.anim = ((prev) => t => { prev && prev(t); plat.rotation.y = t * 3.5; })(out.anim); }
      box(0.36, 0.1, 0.42, std('#3a3a42', { r: 0.4, m: 0.5 }), 0, 0.82, -0.1, g); for (let i = 0; i < 4; i++) box(0.03, 0.02, 0.1, std('#ff3ad0', { e: 0xff3ad0, ei: 1.2 }), -0.12 + i * 0.08, 0.93, -0.1, g);
      break;
    }
    case 'speaker': {
      rbox(0.62, 1.5, 0.55, 0.04, std('#141418', { r: 0.6 }), 0, 0, -0.1, g);
      for (const [y, r] of [[1.12, 0.17], [0.55, 0.24]]) { cyl(r, r, 0.03, std('#2a2a30', { r: 0.4 }), 0, y, 0.18, g, 20, { r: [Math.PI / 2, 0, 0] }); cyl(r * 0.35, r * 0.35, 0.04, std('#4a4a52', { r: 0.3, m: 0.5 }), 0, y, 0.19, g, 16, { r: [Math.PI / 2, 0, 0] }); }
      const led = std('#3ad0ff', { e: 0x3ad0ff, ei: 1.6 }); out.glow.push(led); box(0.04, 0.04, 0.02, led, 0.22, 1.38, 0.18, g);
      break;
    }
    case 'mic': {
      const m2 = std('#2a2a30', { r: 0.3, m: 0.7 });
      for (let i = 0; i < 3; i++) box(0.5, 0.03, 0.04, m2, 0, 0, 0, g, { r: [0, i * Math.PI / 3, 0] });
      cyl(0.015, 0.015, 1.55, m2, 0, 0, 0, g, 6); box(0.025, 0.025, 0.5, m2, 0, 1.52, -0.22, g);
      mesh(memo('micHead', () => new THREE.CapsuleGeometry(0.06, 0.12, 4, 10)), std('#b8bcc4', { r: 0.25, m: 0.8 }), 0, 1.5, -0.48, g);
      mesh(memo('popF', () => new THREE.TorusGeometry(0.11, 0.012, 6, 18)), m2, 0, 1.52, -0.62, g); mesh(memo('popF2', () => new THREE.CircleGeometry(0.105, 18)), new THREE.MeshStandardMaterial({ color: '#141418', transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 0, 1.52, -0.62, g, { cast: false });
      break;
    }
    case 'cgposter': case 'pharaohposter':
    case 'tapestry': case 'leafposter': {
      const tex = memo('wallart' + o.t, () => wallArt(o.t, W, D)), mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
      const pw = o.t === 'tapestry' ? W - 0.2 : 0.95, ph = o.t === 'tapestry' ? (W - 0.2) / 2 : 1.2;   // posters: 0.95 x 1.2
      mesh(new THREE.PlaneGeometry(pw, ph), mat, 0, o.t === 'tapestry' ? 1.85 : 1.75, -D / 2 + 0.03, g, { cast: false });
      break;
    }
    case 'sofa': { if (o.v === 1) g.rotation.y = Math.PI; const c = std(o.c || '#7a3a3a', { r: 0.95 }); rbox(W - 0.2, 0.45, 0.9, 0.12, c, 0, 0, 0, g); rbox(W - 0.2, 0.6, 0.25, 0.1, c, 0, 0.4, -0.35, g); for (const s of [-1, 1]) rbox(0.22, 0.6, 0.9, 0.1, c, s * (W / 2 - 0.2), 0.1, 0, g); break; }
    case 'plant': cyl(0.22, 0.17, 0.4, std('#c86a3a', { r: 0.7 }), 0, 0, 0, g, 12); for (let i = 0; i < 5; i++) ball(0.22, leaf('#3f7d3a'), Math.cos(i * 1.3) * 0.15, 0.6 + (i % 3) * 0.15, Math.sin(i * 1.3) * 0.15, g); break;
    case 'fridge': rbox(0.9, 1.9, 0.75, 0.05, std('#f0f0f0', { r: 0.3 }), 0, 0, -0.2, g); box(0.04, 0.5, 0.04, metal, 0.32, 1.2, 0.2, g); break;
    case 'drinks': { rbox(0.95, 2.0, 0.75, 0.04, std('#c82828', { r: 0.4 }), 0, 0, -0.2, g); const f = canvasTex(64, 128, (x, w, h) => { x.fillStyle = '#e8f4ff'; x.fillRect(0, 0, w, h); for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) { x.fillStyle = ['#e02828', '#2a7ad8', '#40b060', '#f2c230'][(r + k) % 4]; x.fillRect(5 + k * 11, 8 + r * 24, 7, 16); } }); const fm = new THREE.MeshStandardMaterial({ map: f, emissive: 0xffffff, emissiveMap: f, emissiveIntensity: 0.4 }); mesh(new THREE.PlaneGeometry(0.8, 1.7), fm, 0, 1.0, 0.18, g); out.glow.push(fm); break; }
    case 'stove': box(0.95, 0.9, 0.75, std('#d8d8d8', { r: 0.3, m: 0.4 }), 0, 0, -0.1, g); for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(0.13, 0.13, 0.02, dark, s * 0.22, 0.9, -0.1 + t * 0.18, g, 14); break;
    case 'spit': {
      box(0.9, 1.0, 0.7, std('#b8bcc2', { r: 0.3, m: 0.6 }), 0, 0, -0.1, g);
      const grill = std('#ff6a20', { e: 0xff4a10, ei: 1.2 }); box(0.7, 0.9, 0.05, grill, 0, 1.0, -0.35, g); out.glow.push(grill);
      mesh(memo('gyro', () => new THREE.CylinderGeometry(0.2, 0.12, 0.85, 14)), std('#a85a2a', { r: 0.8 }), 0, 1.45, -0.05, g);
      cyl(0.015, 0.015, 1.2, metal, 0, 1.0, -0.05, g, 6);
      break;
    }
    case 'poster': case 'frame': case 'banner': case 'backdoor': {
      // on the wall face just north of this tile (or flat on the ground if there's no wall)
      const tex = artTex(o, 1, 1), mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, alphaTest: 0.05 });
      if (ctx.wallNorth(o.x, o.y)) { const p = mesh(new THREE.PlaneGeometry(S_T, S_T), mat, 0, o.t === 'backdoor' ? 0.85 : 1.9, -D / 2 + 0.03, g, { cast: false }); p.scale.set(1, o.t === 'backdoor' ? 1.15 : 1, 1); if (o.t === 'backdoor') p.scale.y = 1.15; }
      else { const p = mesh(new THREE.PlaneGeometry(S_T, S_T), mat, 0, o.t === 'backdoor' ? 0.85 : 1.6, 0, g, { cast: false }); }
      break;
    }
    case 'rug': { const tex = artTex(o, sz.w, sz.h); const p = mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, alphaTest: 0.05 }), 0, 0.02, 0, g, { r: [-Math.PI / 2, 0, 0], cast: false }); void p; break; }
    case 'busstop': {
      if (o.v === 1) g.rotation.y = Math.PI; else if (o.v === 2) g.rotation.y = Math.PI / 2; else if (o.v === 3) g.rotation.y = -Math.PI / 2;
      const W = o.v >= 2 ? D : W0;
      const glass = std('#a8d0e8', { r: 0.1, op: 0.35 });
      for (const s of [-1, 1]) cyl(0.04, 0.04, 2.3, metal, s * (W / 2 - 0.15), 0, -0.3, g, 8);
      box(W, 0.08, 1.0, std('#d8d8d8', { r: 0.4 }), 0, 2.3, 0, g); box(W - 0.3, 1.6, 0.04, glass, 0, 0.5, -0.4, g, { cast: false });
      box(W - 0.6, 0.06, 0.35, wood, 0, 0.45, -0.2, g);
      break;
    }
    case 'shelter': {
      // a wooden shelter on the hilltop: four posts, a pitched shingle roof, a long bench and a little table
      const post = std('#6a4426', { r: 0.8 }), plank = std('#a87444', { r: 0.75 }), roofM = std('#7a4a2a', { r: 0.85 }).clone(), ridge = post.clone(); g.userData.canopy = { w: W + 0.3, d: D * 1.2, h: 2.95, mats: [roofM, ridge] };   // it turns see-through when somebody's under it
      const hw = W / 2 - 0.25, hd = D / 2 - 0.3;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.08, 0.09, 2.3, post, sx * hw, 0, sz * hd, g, 8);
      for (const sz of [-1, 1]) box(W - 0.3, 0.12, 0.12, post, 0, 2.26, sz * hd, g);
      for (const s2 of [-1, 1]) { const r = box(W + 0.3, 0.08, D * 0.62, roofM, 0, 2.45, s2 * D * 0.24, g); r.rotation.x = s2 * 0.42; r.position.y += 0.18; }
      box(W + 0.34, 0.1, 0.12, ridge, 0, 2.78, 0, g);
      box(W - 0.6, 0.08, 0.42, plank, 0, 0.44, -hd + 0.28, g); box(W - 0.6, 0.42, 0.06, plank, 0, 0.5, -hd + 0.05, g);
      for (const sx of [-1, 1]) box(0.08, 0.44, 0.4, post, sx * (W / 2 - 0.5), 0, -hd + 0.28, g);
      box(0.9, 0.06, 0.55, plank, 0, 0.72, 0.25, g); cyl(0.06, 0.06, 0.72, post, 0, 0, 0.25, g, 8);
      break;
    }
    case 'barrier': {
      // construction barrier: a red/white striped board on two white A-frame legs; amber blinker on the marked ones
      if (o.c === 'v') g.rotation.y = Math.PI / 2;
      const stripes = memo('barrierTex', () => canvasTex(256, 48, (c, w, h) => { c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8232a'; for (let x = -h; x < w + h; x += 40) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 20, h); c.lineTo(x + 20 + h, 0); c.lineTo(x + h, 0); c.closePath(); c.fill(); } }));
      const bm = memo('barrierM', () => new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.5 }));
      const legM = std('#e6e6e6', { r: 0.5 });
      for (const sx of [-0.62, 0.62]) for (const sz of [-1, 1]) { const l = box(0.06, 1.0, 0.06, legM, sx, 0, sz * 0.14, g); l.rotation.x = sz * 0.28; }
      box(1.5, 0.26, 0.07, bm, 0, 0.66, 0, g); box(1.5, 0.18, 0.07, bm, 0, 0.3, 0, g);
      if (o.v === 1) {
        cyl(0.03, 0.03, 0.14, dark, 0, 0.92, 0, g, 6);
        const lm = new THREE.MeshStandardMaterial({ color: '#ffb020', emissive: 0xff9a10, emissiveIntensity: 1.5, roughness: 0.3 });
        const lamp = mesh(memo('blink', () => new THREE.SphereGeometry(0.09, 12, 8)), lm, 0, 1.1, 0, g, { cast: false });
        const ph = (o.x * 0.7 + o.y * 0.3) % 1;
        out.anim = ((prev) => t => { prev && prev(t); lm.emissiveIntensity = (Math.sin((t + ph) * 5) > 0) ? 2.4 : 0.15; })(out.anim); void lamp;
      }
      break;
    }
    case 'pump': rbox(0.7, 1.6, 0.5, 0.05, std('#2a8a4a', { r: 0.4 }), 0, 0, 0, g); box(0.5, 0.35, 0.02, std('#101820', { e: 0x40ff90, ei: 0.4 }), 0, 1.05, 0.26, g); box(0.08, 0.5, 0.08, dark, 0.38, 0.6, 0.1, g); break;
    case 'statue': {
      const marble = std('#ece8df', { r: 0.35 });
      box(0.9, 0.9, 0.9, std('#c9c2b4', { r: 0.5 }), 0, 0, 0, g);
      if (ctx.statue) { const s = ctx.statue(); s.position.y = 0.9; s.scale.setScalar(o.v === 1 ? 0.85 : 0.7); g.add(s); }
      else cyl(0.2, 0.25, 1.3, marble, 0, 0.9, 0, g);
      break;
    }
    case 'amphora': mesh(memo('amph', () => new THREE.LatheGeometry([[0, 0], [0.16, 0.02], [0.3, 0.35], [0.26, 0.7], [0.12, 0.88], [0.14, 1.0], [0, 1.0]].map(([x, y]) => new THREE.Vector2(x, y)), 18)), std('#c86a3a', { r: 0.6 }), 0, 0, 0, g); break;
    case 'streetsign': {
      // a proper Athens street plate: blue (street names) or green (where the road goes), white rim, sized to its text
      const txt = o.text || '', exit = o.v === 1, pw = Math.max(1.5, Math.min(3.7, 0.6 + txt.length * 0.16)), ph = exit ? 0.58 : 0.5;
      cyl(0.05, 0.055, 3.0, std('#3a3e46', { r: 0.4, m: 0.6 }), 0, 0, 0, g, 10);
      cyl(0.075, 0.075, 0.06, std('#3a3e46', { r: 0.4, m: 0.6 }), 0, 3.0, 0, g, 10);
      cyl(0.09, 0.11, 0.12, std('#2a2d33', { r: 0.6 }), 0, 0, 0, g, 10);
      if (txt) {
        const cw = Math.round(pw * 220), chh = Math.round(ph * 220);
        const tx = canvasTex(cw, chh, (c, w, h) => {
          const bg = exit ? '#1d6b3a' : '#1f4fa8'; c.fillStyle = bg; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.beginPath(); c.roundRect(7, 7, w - 14, h - 14, 10); c.stroke();
          c.fillStyle = '#ffffff'; c.font = `800 ${Math.round(h * 0.5)}px InterV, Inter, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(txt, w / 2, h / 2 + 3, w - 34);
        });
        const m = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.45 });
        const y = exit ? 2.3 : 2.4;
        box(pw + 0.04, ph + 0.04, 0.05, std('#d8dce2', { r: 0.35, m: 0.6 }), 0, y - 0.02, 0, g);
        mesh(new THREE.PlaneGeometry(pw, ph), m, 0, y + ph / 2, 0.03, g, { cast: false });
        mesh(new THREE.PlaneGeometry(pw, ph), m, 0, y + ph / 2, -0.03, g, { cast: false, r: [0, Math.PI, 0] });
      }
      break;
    }
    case 'pool': box(W - 0.2, 0.75, D - 0.2, std('#5a3418', { r: 0.6 }), 0, 0, 0, g); box(W - 0.4, 0.04, D - 0.4, std('#2a8a50', { r: 0.95 }), 0, 0.75, 0, g); for (let i = 0; i < 5; i++) ball(0.06, std(['#f6f6f6', '#e02828', '#f2c230', '#1a1a1a', '#3a7ad8'][i], { r: 0.2 }), -0.5 + i * 0.25, 0.85, (i % 2 - 0.5) * 0.3, g); break;
    default: {
      // unknown: stand the 2D art up as a card
      if (!OBJ[o.t]) return null;
      const tex = artTex(o, sz.w, sz.h); mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide }), 0, D / 2, 0, g);
    }
  }
  return out;
}
