// Small effects for things that happen to a body: a flash and sparks where a punch lands, dust under a jump, a landing, a
// roll or a run. The renderer watches the bodies themselves, so a friend's jumps and punches online get them too.
import * as THREE from 'three';
import { sfx } from '../sfx';
import { S_P } from './props';
import { leafPath } from '../arts';

const tex = (n: number, f: (g: CanvasRenderingContext2D, n: number) => void) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d')!, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
let starT: THREE.Texture | null = null, dotT: THREE.Texture | null = null, dustT: THREE.Texture | null = null, ringG: THREE.BufferGeometry | null = null;
const star = () => starT ??= tex(128, (g, n) => { g.translate(n / 2, n / 2); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + (i % 2) * 0.12, l = n * (i % 3 === 0 ? 0.48 : i % 3 === 1 ? 0.32 : 0.4), w = 0.13; const gr = g.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(Math.cos(a - 1.57) * n * w * 0.42, Math.sin(a - 1.57) * n * w * 0.42); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + 1.57) * n * w * 0.42, Math.sin(a + 1.57) * n * w * 0.42); g.fill(); } const r = g.createRadialGradient(0, 0, 0, 0, 0, n * 0.2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, n * 0.2, 0, 7); g.fill(); });
const dot = () => dotT ??= tex(32, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); });
const dust = () => dustT ??= tex(96, (g, n) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, d = n * 0.16 * Math.sqrt(i / 3), x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, r = n * (0.2 + 0.05 * (i % 3)), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); } });
const ring = () => ringG ??= (() => { const q = new THREE.RingGeometry(0.78, 1, 44); q.rotateX(-Math.PI / 2); return q; })();

export const GLOW: Record<string, number> = { star: 0xff7a1a, moon: 0x5abcff, dream: 0xff5ad6, dawn: 0xffc81a, haze: 0xb8e08a };
const TRIP = () => new THREE.Color().setHSL(Math.random(), 1, 0.62).getHex();
let leafT: THREE.Texture | null = null, blotT: THREE.Texture | null = null;
const leaf = () => leafT ??= tex(128, (g, n) => { g.translate(n / 2, n * 0.47); g.scale(n * 0.44, n * 0.44); g.beginPath(); leafPath(g, 1, 0.32); g.fillStyle = '#2f7a26'; g.fill(); g.lineWidth = 0.05; g.strokeStyle = '#a4e070'; g.stroke(); g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(0, -0.8, 0, 0.8); q.addColorStop(0, 'rgba(180,240,110,0.55)'); q.addColorStop(1, 'rgba(20,70,20,0.2)'); g.fillStyle = q; g.fillRect(-1.2, -1.2, 2.4, 2.4); });
/** a square of paper with a sun on it, perforated */
const blot = () => blotT ??= tex(96, (g, n) => { const m = n * 0.1, w = n - 2 * m; for (let i = 0; i < 6; i++) { g.fillStyle = ['#ff5a8a', '#ffb03a', '#f8f060', '#5ad86a', '#4ab8ff', '#b06aff'][i]; g.beginPath(); g.moveTo(n / 2, n / 2); g.arc(n / 2, n / 2, w, i * 1.0472, (i + 1) * 1.0472 + 0.01); g.fill(); } g.globalCompositeOperation = 'destination-in'; g.fillRect(m, m, w, w); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i <= 7; i++) for (const [x, y] of [[m + i * w / 7, m], [m + i * w / 7, n - m], [m, m + i * w / 7], [n - m, m + i * w / 7]]) { g.beginPath(); g.arc(x, y, w * 0.035, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff6d8'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * 0.2618, r = n * (i % 2 ? 0.2 : 0.3); g.lineTo(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#2a1030'; for (const s of [-1, 1]) { g.beginPath(); g.arc(n / 2 + s * n * 0.065, n * 0.47, n * 0.024, 0, 7); g.fill(); } g.lineWidth = n * 0.025; g.strokeStyle = '#2a1030'; g.beginPath(); g.arc(n / 2, n * 0.5, n * 0.085, 0.3, Math.PI - 0.3); g.stroke(); });
export const haloTex = () => dot();
interface P { o: THREE.Object3D; m: any; t: number; life: number; v: THREE.Vector3; g: number; s0: number; s1: number; op: number; floor: number; drag: number }
export class Fx {
  private l: P[] = [];
  constructor(private scene: THREE.Scene) {}
  get count() { return this.l.length; }
  private push(o: THREE.Object3D, m: any, x: number, y: number, z: number, p: Partial<P>) {
    if (this.l.length > 170) this.kill(0); o.position.set(x, y, z); o.renderOrder = 6; const q: P = { o, m, t: 0, life: 0.3, v: new THREE.Vector3(), g: 0, s0: 0.2, s1: 0.3, op: 1, floor: -99, drag: 2.5, ...p }; o.scale.setScalar(q.s0); m.opacity = q.op; this.scene.add(o); this.l.push(q);
  }
  private kill(i: number) { const q = this.l[i]; this.scene.remove(q.o); q.m.dispose(); this.l.splice(i, 1); }
  private sprite(map: THREE.Texture, color: any, add: boolean) { const m = new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }); return { o: new THREE.Sprite(m), m }; }
  clear() { while (this.l.length) this.kill(0); }
  /** where a blow lands. p: 0.5 a slap .. 2 a sledgehammer. dx, dz: which way it goes */
  hit(x: number, y: number, z: number, p: number, dx: number, dz: number, warm = true) {
    const R = Math.random, a0 = R() * 6.28, hx = x - dx * 0.2, hz = z - dz * 0.2 + 0.35;
    for (const [col, k, dz2] of [[warm ? 0xff7a14 : 0xe02a1a, 1.45, 0], [warm ? 0xffd23a : 0xff9a4a, 1.0, 0.05], [0xffffff, 0.58, 0.1]] as [number, number, number][]) { const q = this.sprite(star(), col, false); q.m.depthTest = false; q.m.rotation = a0 + k; this.push(q.o, q.m, hx, y, hz + dz2, { life: 0.15 + 0.05 * p, s0: 0.5 * p * k, s1: 1.1 * p * k, op: 1 }); }   // drawn like in a comic: it has to show on a white pavement too
    for (let i = 0, n = Math.round(4 + 6 * p); i < n; i++) { const a = Math.atan2(dz, dx) + (R() - 0.5) * 1.9, s = (1.8 + R() * 3.4) * (0.7 + 0.4 * p), q = this.sprite(dot(), i % 3 ? 0xff9a20 : 0xfff0c0, false); this.push(q.o, q.m, hx, y + (R() - 0.5) * 0.2, hz, { life: 0.22 + R() * 0.22, v: new THREE.Vector3(Math.cos(a) * s, 0.8 + R() * 2.4, Math.sin(a) * s), g: -9, s0: 0.1 + R() * 0.07, s1: 0.03, floor: y - 1.1, drag: 1.2 }); }
    if (p > 1.15) this.wave(x, Math.max(0.05, y - 0.95), z, 1.1 * p, 0.28, 0xffffff, 0.35);
  }
  wave(x: number, y: number, z: number, r: number, life: number, color: number, op: number) { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }), o = new THREE.Mesh(ring(), m); this.push(o, m, x, y + 0.03, z, { life, s0: r * 0.25, s1: r, op }); }
  /** a puff of dust along the ground, all round (or behind him, when he's running) */
  dust(x: number, y: number, z: number, n: number, p: number, color: number, dir?: { x: number; z: number }) {
    const R = Math.random; for (let i = 0; i < n; i++) { const a = dir ? Math.atan2(-dir.z, -dir.x) + (R() - 0.5) * 1.3 : i / n * 6.283 + R() * 0.5, s = (0.7 + R() * 0.8) * p, q = this.sprite(dust(), color, false); q.m.rotation = R() * 6.28; this.push(q.o, q.m, x + Math.cos(a) * 0.14, y + 0.09, z + Math.sin(a) * 0.14, { life: 0.34 + R() * 0.24 * p, v: new THREE.Vector3(Math.cos(a) * s, 0.25 + R() * 0.35, Math.sin(a) * s * 0.8), s0: 0.16 + 0.1 * p, s1: 0.5 + 0.45 * p, op: 0.78, drag: 4 }); }
  }
  // ------------------------------------------------------------- enchanted things
  private seenR = new WeakSet<object>();
  /** rings sent by the fight (brawl.ring) */
  rings(l: any[], at: (x: number, y: number) => { x: number; y: number; z: number }) { for (const f of l) { if (f.text[0] !== '\u200b' || this.seenR.has(f)) continue; this.seenR.add(f); const m = /^\u200b([a-z]+)(\d+)$/.exec(f.text); if (!m) continue; const p = at(f.x, f.y); if (this.art(m[1], p, +m[2] * S_P)) continue; const c = GLOW[m[1]] ?? 0xffffff, r = +m[2] * S_P * 1.05; this.wave(p.x, p.y + 0.05, p.z, r, 0.5, c, 0.9); this.wave(p.x, p.y + 0.3, p.z, r * 0.8, 0.4, 0xffffff, 0.5); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, q = this.sprite(dot(), i % 3 ? c : 0xffffff, false), s = r * 2.6; this.push(q.o, q.m, p.x, p.y + 0.4, p.z, { life: 0.5, v: new THREE.Vector3(Math.cos(a) * s, 1.4 + Math.random(), Math.sin(a) * s), g: -4, s0: 0.24, s1: 0.05, drag: 3 }); } } }
  // ------------------------------------------------------------- the special weapons (arts.ts)
  /** what a trick looks like. true = it was one of these */
  private art(k: string, p: { x: number; y: number; z: number }, r: number) {
    const R = Math.random, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    if (k === 'smoke') {   // rolls out along the ground, hangs there, and thins out from the edge
      for (let i = 0; i < 42; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r * 0.85, c = new THREE.Color().setHSL(0.25 + R() * 0.07, 0.24 + R() * 0.16, 0.52 + R() * 0.22).getHex(), q = this.sprite(dust(), c, false); q.m.rotation = R() * 6.28; const life = 2.3 + R() * 1.4; this.push(q.o, q.m, p.x + Math.cos(a) * d * 0.25, p.y + 0.35 + R() * 1.0, p.z + Math.sin(a) * d * 0.25, { life, v: V(Math.cos(a) * d * 1.9, 0.16 + R() * 0.14, Math.sin(a) * d * 1.9), drag: 1.9, s0: 0.55, s1: 2.1 + R() * 0.9, op: 0.78 }); }
      this.wave(p.x, p.y + 0.05, p.z, r, 0.6, 0xc4e0a8, 0.4); return true;
    }
    if (k === 'mark') { this.wave(p.x, p.y + 0.05, p.z, r, 0.5, 0x8ac8ff, 0.75); const q = this.sprite(star(), 0xbfe0ff, true); this.push(q.o, q.m, p.x - 3.4, p.y + 11, p.z - 1.6, { life: 0.56, v: V(6.1, -19.6, 2.9), s0: 0.9, s1: 1.7, drag: 0 }); for (let i = 0; i < 9; i++) { const e = this.sprite(dot(), i % 2 ? 0xffb060 : 0xffffff, true); this.push(e.o, e.m, p.x - 3.4 - i * 0.28, p.y + 11 + i * 0.9, p.z - 1.6 - i * 0.13, { life: 0.56, v: V(6.1, -19.6, 2.9), s0: 0.42 - i * 0.03, s1: 0.2, drag: 0, op: 0.9 - i * 0.07 }); } return true; }
    if (k === 'strike') { this.wave(p.x, p.y + 0.06, p.z, r * 1.25, 0.42, 0xffb060, 0.9); this.wave(p.x, p.y + 0.09, p.z, r * 0.7, 0.3, 0xffffff, 0.9); this.hit(p.x, p.y + 0.5, p.z, 1.9, 0, 0.2); this.dust(p.x, p.y, p.z, 12, 1.7, 0x9a8a78); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + R(), s = 2 + R() * 3.6, q = this.sprite(dot(), i % 3 ? 0xff8a2a : 0xcfe8ff, true); this.push(q.o, q.m, p.x, p.y + 0.2, p.z, { life: 0.5 + R() * 0.4, v: V(Math.cos(a) * s, 2 + R() * 4, Math.sin(a) * s), g: -11, s0: 0.17, s1: 0.04, floor: p.y + 0.05, drag: 1.2 }); } return true; }
    if (k === 'spark') { this.wave(p.x, p.y + 0.9, p.z, 1, 0.25, 0xffb060, 0.8); for (let i = 0; i < 10; i++) { const a = R() * 6.283, q = this.sprite(dot(), i % 2 ? 0xffa040 : 0xffffff, true); this.push(q.o, q.m, p.x, p.y + 1.1, p.z + 0.2, { life: 0.35 + R() * 0.2, v: V(Math.cos(a) * 3, R() * 3, Math.sin(a) * 3), g: -8, s0: 0.15, s1: 0.03, drag: 2 }); } return true; }
    if (k === 'haze') { for (let i = 0; i < 2; i++) { const q = this.sprite(dust(), 0xcfe4b4, false); q.m.rotation = R() * 6.28; this.push(q.o, q.m, p.x + (R() - 0.5) * 0.5, p.y + 0.9 + R() * 0.7, p.z + 0.2, { life: 0.8, v: V((R() - 0.5) * 0.4, 0.5, 0), s0: 0.3, s1: 0.9, op: 0.42, drag: 1 }); } return true; }
    if (k === 'leaf' || k === 'blot') { for (let i = 0; i < 5; i++) { const q = this.sprite(k === 'leaf' ? leaf() : blot(), 0xffffff, false), a = R() * 6.283; q.m.rotation = a; this.push(q.o, q.m, p.x, p.y + 1.25, p.z + 0.2, { life: 0.55 + R() * 0.3, v: V(Math.cos(a) * 1.7, 1.2 + R() * 1.6, Math.sin(a) * 1.4), g: -5, s0: 0.24, s1: 0.12, drag: 1.6 }); } return true; }
    if (k === 'bloom') {   // rings of every colour, one inside the other, and petals flying off them
      for (let i = 0; i < 6; i++) { const c = new THREE.Color().setHSL(i / 6, 1, 0.6).getHex(); this.wave(p.x, p.y + 0.06 + i * 0.03, p.z, r * (1.05 - i * 0.13), 0.42 + i * 0.09, c, 0.85); this.wave(p.x, p.y + 0.5 + i * 0.22, p.z, r * (0.75 - i * 0.09), 0.36 + i * 0.08, c, 0.5); }
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, q = this.sprite(i % 4 ? dot() : blot(), i % 4 ? new THREE.Color().setHSL((i / 40 * 3) % 1, 1, 0.65).getHex() : 0xffffff, false), s = r * (1.8 + R() * 1.4); q.m.rotation = a; this.push(q.o, q.m, p.x, p.y + 0.9, p.z, { life: 0.6 + R() * 0.35, v: V(Math.cos(a) * s, 1 + R() * 2.4, Math.sin(a) * s), g: -4, s0: i % 4 ? 0.22 : 0.3, s1: 0.07, drag: 2.4 }); } return true;
    }
    return false;
  }
  /** smoke off a burning tip */
  wisp(x: number, y: number, z: number) { const q = this.sprite(dust(), 0xe4e6e0, false); q.m.rotation = Math.random() * 6.28; this.push(q.o, q.m, x, y, z, { life: 0.9 + Math.random() * 0.5, v: new THREE.Vector3((Math.random() - 0.5) * 0.22, 0.75 + Math.random() * 0.25, (Math.random() - 0.5) * 0.2), s0: 0.09, s1: 0.46, op: 0.4, drag: 0.5 }); }
  /** off a star on a chain, when it swings */
  ember(x: number, y: number, z: number) { const q = this.sprite(dot(), Math.random() < 0.3 ? 0xffffff : 0xff8a2a, true); this.push(q.o, q.m, x + (Math.random() - 0.5) * 0.1, y + (Math.random() - 0.5) * 0.1, z, { life: 0.28 + Math.random() * 0.2, v: new THREE.Vector3((Math.random() - 0.5) * 0.6, -0.4, (Math.random() - 0.5) * 0.6), s0: 0.13, s1: 0.02, op: 0.9, drag: 1.5 }); }
  /** the sceptre becomes something else */
  pop(x: number, y: number, z: number) { for (let i = 0; i < 12; i++) { const a = i * 0.5236, q = this.sprite(dot(), TRIP(), false); this.push(q.o, q.m, x, y, z + 0.1, { life: 0.35 + Math.random() * 0.2, v: new THREE.Vector3(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0.4), s0: 0.1, s1: 0.02, drag: 3 }); } }
  /** leaves and blotters on their way. Online the list is a new one twenty times a second, so the sprites are kept by number */
  private fl: { o: THREE.Sprite; m: any }[] = [];
  flyers(l: any[], at: (x: number, y: number) => { x: number; y: number; z: number }, t: number) {
    let n = 0; for (const p of l) { if (p.kind === 'comet') { const s = at(p.x, p.y + 4); for (let i = 0; i < 3; i++) this.ember(s.x + (Math.random() - 0.5) * 0.25, s.y + 1.05 + (Math.random() - 0.5) * 0.25, s.z); } if (p.kind !== 'leaf' && p.kind !== 'blot' && p.kind !== 'comet') continue; let q = this.fl[n]; if (!q) { q = this.sprite(leaf(), 0xffffff, false) as any; q.o.renderOrder = 6; this.fl.push(q); } if (!q.o.parent) this.scene.add(q.o); const s = at(p.x, p.y + 4), map = p.kind === 'leaf' ? leaf() : p.kind === 'comet' ? star() : blot(); q.m.color.setHex(p.kind === 'comet' ? 0xffc080 : 0xffffff); if (q.m.map !== map) { q.m.map = map; } q.o.visible = true; q.o.position.set(s.x, s.y + 1.05 + 0.1 * Math.sin(t * 9 + n), s.z); q.m.rotation = t * (n % 2 ? 13 : -11) + n; q.o.scale.setScalar(p.kind === 'leaf' ? 0.5 : 0.36); n++; }
    for (; n < this.fl.length; n++) this.fl[n].o.visible = false;
  }
  /** sparks drifting off somebody's enchanted clothes, hand, or off whoever is burning, frozen or dizzy */
  aura(x: number, y: number, z: number, k: string, rate: number, dt: number, h0 = 0.2, h1 = 1.9, wide = 0.42) { if (Math.random() > rate * dt) return; const a = Math.random() * 6.283, q = this.sprite(dot(), k === 'trip' ? TRIP() : Math.random() < 0.25 ? 0xffffff : GLOW[k] ?? 0xffffff, false), up = k === 'moon' ? -0.35 : 0.75; this.push(q.o, q.m, x + Math.cos(a) * wide, y + h0 + Math.random() * (h1 - h0), z + Math.sin(a) * wide + 0.12, { life: 0.7 + Math.random() * 0.6, v: new THREE.Vector3((Math.random() - 0.5) * 0.3, up, (Math.random() - 0.5) * 0.3), s0: 0.13, s1: 0.02, op: 0.95, drag: 0.4 }); }
  step(dt: number) {
    for (let i = this.l.length - 1; i >= 0; i--) { const p = this.l[i]; p.t += dt; const u = p.t / p.life; if (u >= 1) { this.kill(i); continue; } p.v.y += p.g * dt; p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt)); p.o.position.addScaledVector(p.v, dt); if (p.o.position.y < p.floor) { p.o.position.y = p.floor; p.v.y *= -0.4; } const e = 1 - (1 - u) * (1 - u); p.o.scale.setScalar(p.s0 + (p.s1 - p.s0) * e); p.m.opacity = p.op * (1 - u * u); }
  }

  // ------------------------------------------------------------- watching the bodies
  private was = new WeakMap<any, any>();
  /** one person in the street, every frame. me = the player at this screen (he hears his own feet) */
  person(e: any, s: { x: number; y: number; z: number; jump: number; h: number; speed: number; phase: number; color: number; indoor: boolean; me: boolean; from?: { x: number; z: number } | null; vx: number; vz: number }) {
    const w = this.was.get(e); const n = { j: s.jump, hurt: e.hurtT || 0, down: e.downT || 0, roll: e.rollT || 0, f: Math.floor(s.phase / Math.PI), x: s.x, z: s.z, fall: !!e.fall }; this.was.set(e, n); if (!w || Math.hypot(w.x - s.x, w.z - s.z) > 2) return;
    if (w.j < 0 && s.jump >= 0) this.dust(s.x, s.y, s.z, 6, 0.8, s.color);
    if (w.j >= 0 && s.jump < 0) { const p = w.fall ? 2 : Math.min(1.6, 0.75 + s.h * 0.35); this.dust(s.x, s.y, s.z, Math.round(6 + 5 * p), p, s.color); this.wave(s.x, s.y, s.z, 0.75 * p, 0.3, s.color, 0.3); }
    if (n.roll > w.roll + 0.1) this.dust(s.x, s.y, s.z, 7, 1.1, s.color);
    if (n.hurt > w.hurt + 0.1) { const d = s.from ? { x: s.x - s.from.x, z: s.z - s.from.z } : { x: 0, z: 1 }, l = Math.hypot(d.x, d.z) || 1; this.hit(s.x, s.y + 1.3, s.z, 0.9, d.x / l, d.z / l); }
    if (n.down > w.down + 0.3) { this.dust(s.x, s.y, s.z, 10, 1.4, s.color); this.hit(s.x, s.y + 0.8, s.z, 1.3, s.vx, s.vz); if (s.me) sfx.play('thud'); }
    if (s.jump < 0 && n.f !== w.f && s.speed > 1) { const run = s.speed > 4.4; if (run) this.dust(s.x, s.y, s.z, 2, 0.45, s.color, { x: s.vx, z: s.vz }); if (s.me) sfx.play(s.color === 0x8f9a62 ? 'grass' : 'step', run ? 1 : 0.55); }
  }
  /** one body in a fight */
  body(b: any, s: { x: number; y: number; z: number; jump: number; mode: string; color: number; me: boolean; phase: number; speed: number; vx: number; vz: number }) {
    const w = this.was.get(b); const n = { j: s.jump, hp: b.f.hp, m: s.mode, t: b.t, f: Math.floor(s.phase / Math.PI), fl: b.flash }; this.was.set(b, n); if (!w) return; const l = Math.hypot(b.vx || 0, b.vy || 0) || 1;
    if (b.f.hp < w.hp - 0.5) { const big = ['down', 'floor', 'thrown'].includes(s.mode), p = Math.max(0.6, Math.min(1.9, (w.hp - b.f.hp) / Math.max(1, b.max || 100) * 7)) + (big ? 0.35 : 0); this.hit(s.x, s.y + 1.3, s.z, Math.min(2, p), (b.vx || 0) / l, (b.vy || 0) / l, b.side === 'foe'); if (p > 1.3) sfx.play('heavy'); }
    if (s.mode !== w.m) { if (['attack', 'swing', 'jkick', 'special', 'knee', 'throw'].includes(s.mode)) sfx.play('swing', s.me ? 1 : 0.5); if (s.mode === 'dodge') this.dust(s.x, s.y, s.z, 7, 1.1, s.color); if (['down', 'floor'].includes(s.mode)) { this.dust(s.x, s.y, s.z, 10, 1.4, s.color); sfx.play('thud', s.me ? 1 : 0.7); } if (s.mode === 'special') this.wave(s.x, s.y, s.z, 2.4, 0.45, 0xffd23a, 0.55); }
    else if (s.mode === 'attack' && b.t < w.t - 0.02) sfx.play('swing', s.me ? 1 : 0.5);
    if (w.j < 0 && s.jump >= 0) this.dust(s.x, s.y, s.z, 6, 0.8, s.color); if (w.j >= 0 && s.jump < 0) { this.dust(s.x, s.y, s.z, 9, 1.1, s.color); this.wave(s.x, s.y, s.z, 0.8, 0.3, s.color, 0.3); if (s.me) sfx.play('land'); }
    if (s.jump < 0 && n.f !== w.f && s.speed > 1) { if (s.speed > 4.4) this.dust(s.x, s.y, s.z, 2, 0.45, s.color, { x: s.vx, z: s.vz }); if (s.me) sfx.play('step', 0.8); }
  }
}
