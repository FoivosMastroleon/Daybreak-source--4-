// @ts-nocheck
// The street isn't made of stone when you aren't made of reason. Houses, trees, benches, lamps, bins, fences: each of them knows where its foot stands and how tall it is (`aBend`, baked in by
// merge.ts and world3d.ts), and the graphics card moves everything above the foot. The foot itself never moves: what you walk into stays where you see it, doors too.
//   LSD    whirls: turns on its foot like a corkscrew and back, and waves run up it
//   MDMA   leans over to you, soft and round, with your heartbeat (a bad trip does it too, and then it isn't nice)
//   DMT    comes apart in slices, and every slice turns the other way
//   peyote grows and opens at the top like a flower, in rings that start at your feet
//   party  dances: everything in the garden, and the whole city on ecstasy
// No new things to load and nothing to work out when you're sober: one `if` for every corner. People, cars and what has parts that move by themselves stay as they are.
import * as THREE from 'three';
const A = { x: 0, y: 0, z: 0, w: 0 }, B = { x: 0, y: 0, z: 0, w: 0 }, C = { x: 0, y: 0, z: 0, w: 0 };   // (plain objects on purpose: three copies vectors for every material, these it passes on)
export const BEND = { A, B, C };
const DECL = `attribute vec4 aBend; uniform vec4 uBendA, uBendB, uBendC;
#if !defined(USE_SKINNING) && !defined(USE_INSTANCING)
vec3 xgBend(vec3 w){
  vec2 c = (modelMatrix * vec4(aBend.x / 128.0, 0.0, aBend.y / 128.0, 1.0)).xz; float H = aBend.z / 128.0, q = floor(aBend.w / 64.0), r = max(0.25, (aBend.w - q * 64.0) / 4.0), y = max(0.0, w.y - modelMatrix[3].y + q / 8.0), v = min(1.3, y / H), t = uBendB.x, k = uBendB.w;
  float p = fract(dot(c + uBendC.zw, vec2(0.137, 0.291))) * 6.2832, T = min(1.3, 2.3 / (r + 0.7)), wide = min(1.0, 1.5 / r), up = smoothstep(0.0, 0.3, v), th = 0.0, sc = 1.0, sy = 1.0; vec2 sh = vec2(0.0), me = uBendB.yz - c; float d = length(me), lean = r > 2.2 ? (me.y < 0.0 ? 0.12 : 0.55) : 1.0;   /* (a house south of you doesn't bend over your head: you'd be gone) */
  // LSD
  th += uBendA.x * T * (r > 2.2 ? 0.55 : 1.0) * v * (1.1 * sin(t * 0.5 + p) + 0.45 * sin(v * 4.5 - t * 1.3 + p)); sh += uBendA.x * lean * min(H, 5.0) * 0.15 * v * v * vec2(sin(t * 0.47 + p + v * 2.6), cos(t * 0.39 + p * 1.7 + v * 2.2)); sc += uBendA.x * 0.17 * up * wide * sin(v * 7.0 - t * 1.6 + p);
  // MDMA
  sh += uBendA.y * lean * min(H, 5.0) * 0.4 * v * v * (me / max(d, 0.8)) * (0.3 + 0.7 * exp(-d * 0.09)) * (0.9 + 0.1 * k) * min(1.0, d * 0.4); sc += uBendA.y * wide * sin(3.1416 * min(v, 1.0)) * (0.22 + 0.1 * k); sy += uBendA.y * 0.04 * (k - 0.5);
  // DMT
  { float s = v * 4.5, i = floor(s), f = smoothstep(0.15, 0.85, s - i), a = mix(sin(i * 2.6 + t * 0.7 + p), sin(i * 2.6 + 2.6 + t * 0.7 + p), f), b = mix(sin(i * 3.14 + t * 0.9), sin(i * 3.14 + 3.14 + t * 0.9), f); th += uBendA.z * T * (r > 2.2 ? wide * 1.15 : 1.05) * up * a; sc += uBendA.z * up * 0.2 * wide * b; }
  // peyote
  { float o = 0.5 + 0.5 * sin(t * 0.85 - d * 0.42); sc += uBendA.w * (0.62 * v * v * o * wide - 0.16 * wide * sin(3.1416 * min(v, 1.0))); sy += uBendA.w * 0.24 * o; th += uBendA.w * T * 0.3 * v * sin(t * 0.33 + p); }
  // the party
  { float b = uBendC.x * 3.1416; sh += uBendC.y * min(H, 4.0) * 0.12 * v * v * vec2(sin(b + p), 0.5 * cos(b * 0.5 + p)); sc += uBendC.y * wide * 0.1 * k * sin(3.1416 * min(v, 1.0)); sy += uBendC.y * 0.05 * (k - 0.4); th += uBendC.y * T * 0.22 * v * sin(b * 0.5 + p); }
  w.xz -= c; float s = sin(th), o = cos(th); w.xz = mat2(o, s, -s, o) * w.xz * sc + c + sh; w.y += y * (sy - 1.0); return w;
}
#endif
`, DO = `#include <project_vertex>
#if !defined(USE_SKINNING) && !defined(USE_INSTANCING)
 vec4 bendW = vec4(0.0); if (aBend.z > 0.0 && uBendA.x + uBendA.y + uBendA.z + uBendA.w + uBendC.y > 0.0) { bendW = vec4(xgBend((modelMatrix * vec4(transformed, 1.0)).xyz), 1.0); mvPosition = viewMatrix * bendW; gl_Position = projectionMatrix * mvPosition; }
#endif`, WP = `#include <worldpos_vertex>
#if !defined(USE_SKINNING) && !defined(USE_INSTANCING) && ( defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0 )
 if (bendW.w > 0.0) worldPosition = bendW;
#endif`;
for (const k of ['basic', 'lambert', 'standard', 'physical', 'depth', 'distanceRGBA']) { const s = THREE.ShaderLib[k]; if (!s || s.vertexShader.includes('aBend')) continue; s.vertexShader = DECL + s.vertexShader.replace('#include <project_vertex>', DO).replace('#include <worldpos_vertex>', WP); Object.assign(s.uniforms, { uBendA: { value: A }, uBendB: { value: B }, uBendC: { value: C } }); }

/** foot, height and half its width. x and z in the space the corners are in; base: how far the corners' zero lies above the foot */
export type Foot = { x: number; z: number; h: number; r: number; base: number };
const box = new THREE.Box3(), i16 = v => Math.max(-32767, Math.min(32767, Math.round(v)));
export const four = (f: Foot | null) => f && f.h > 0.3 ? [i16(f.x * 128), i16(f.z * 128), i16(f.h * 128), i16(Math.round(Math.max(-60, Math.min(60, f.base)) * 8) * 64 + Math.max(1, Math.min(63, Math.round(f.r * 4))))] : [0, 0, 0, 0];
/** of a whole thing that stands on its own position. local = its corners will be written in its own space */
export function footOf(o: THREE.Object3D, local = false): Foot { o.updateMatrixWorld(true); box.setFromObject(o); const p = o.position; return { x: local ? 0 : p.x, z: local ? 0 : p.z, h: box.max.y - p.y, r: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2, base: local ? 0 : -p.y }; }
export function mark(g: THREE.BufferGeometry, f: Foot | null) { const q = four(f), n = g.attributes.position.count, a = new Int16Array(n * 4); if (q[2]) for (let i = 0; i < n * 4; i += 4) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; a[i + 3] = q[3]; } g.setAttribute('aBend', new THREE.BufferAttribute(a, 4)); return g; }
/** trees and bushes share their shapes: the foot is right under each piece, and only how high the piece hangs is written down */
export function markPlant(o: THREE.Object3D) { const f = footOf(o, true); o.traverse((m: any) => { if (!m.isMesh || m.geometry.attributes.aBend) return; const e = m.matrixWorld.elements; if (Math.abs(e[12] - o.position.x) > 0.02 || Math.abs(e[14] - o.position.z) > 0.02) return; mark(m.geometry, { ...f, base: e[13] - o.position.y }); }); }

let calm = 0;
/** once a frame (trips.ts). u = how strong each trip is right now, eased */
export function stepBend(u: any, game: any, me: THREE.Vector3, t: number, off: { x: number; y: number }, dt: number) {
  const v = k => u[k].value, psy = (window as any).__psy, b = psy?.on ? psy.beat : t * 2.2, f = b - Math.floor(b), party = game.world?.def?.mood === 'party' ? 1 : 0, p = game.player || {};
  const roof = game.scene === 'world' && !game.drive && !p.flying && (p.z || 0) > 1.6 ? 1 : 0; calm += (roof - calm) * Math.min(1, dt * 4); const k = 1 - 0.94 * calm;   // you're standing on one of them: that one had better keep still
  A.x = v('ls') * k; A.y = Math.min(1, v('md') + 0.75 * v('bt')) * k; A.z = v('dm') * k; A.w = Math.min(1, v('pe') + 0.6 * v('am')) * k; B.x = t; B.y = me.x; B.z = me.z; B.w = (1 - f) * (1 - f); C.x = b % 256; C.y = Math.max(party, 0.8 * v('xt')) * k; C.z = off.x; C.w = off.y;
}
export const noBend = () => { A.x = A.y = A.z = A.w = C.y = 0; };
