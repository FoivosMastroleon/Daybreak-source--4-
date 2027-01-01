// @ts-nocheck
// The light of the city, hour by hour, in one table: where the sun (or the moon) stands, its colour, the light of the sky, the light
// that comes back from the pavement, the haze in the air. index.ts asks for it every frame. Also the two surroundings things mirror
// (a street under an open sky, a room) and the light that catches people along their edges.
import * as THREE from 'three';

/** hour | from where (degrees: 0 = from the camera, minus = from the left), how high | sun colour, strength | sky, ground, strength | mirrored surroundings | haze colour, amount | exposure | how much night | low-sun glow */
const DAY = [
  [0.0, -34, 52, '#a8baf0', 1.5, '#6478c4', '#443c58', 1.15, 0.10, '#1c2450', 0.26, 1.22, 1, 0],
  [5.2, -34, 52, '#a8baf0', 1.4, '#6478c4', '#443c58', 1.15, 0.10, '#1c2450', 0.26, 1.22, 0.96, 0],
  [5.75, -62, 30, '#d89aa0', 0.25, '#8088c4', '#4c4254', 0.95, 0.14, '#7a6a90', 0.28, 1.2, 0.6, 0.2],
  [6.7, -64, 30, '#ffb27c', 2.3, '#a2b2e4', '#7a6458', 0.84, 0.26, '#f2bfa2', 0.26, 1.14, 0.14, 0.9],
  [8.2, -60, 36, '#ffe4c0', 3.6, '#b6c8ea', '#94806a', 0.84, 0.34, '#d4dcea', 0.18, 1.2, 0, 0.3],
  [11.0, -50, 46, '#fff5e8', 4.1, '#b9cbea', '#a8906e', 0.86, 0.36, '#cfe0f4', 0.15, 1.24, 0, 0],
  [14.0, -46, 47, '#fff5e6', 4.1, '#b9cbea', '#a8906e', 0.86, 0.36, '#cfe0f4', 0.15, 1.24, 0, 0],
  [16.8, -54, 40, '#ffe8c6', 3.8, '#b6c4e6', '#a08468', 0.84, 0.34, '#dcd8dc', 0.18, 1.2, 0, 0.25],
  [18.4, -62, 31, '#ffb468', 3.1, '#a8a8dc', '#8c6850', 0.82, 0.28, '#f2b48a', 0.26, 1.12, 0.06, 1],
  [19.4, -66, 30, '#ff8a52', 1.8, '#8c84c8', '#664a52', 0.92, 0.2, '#b87c8c', 0.28, 1.16, 0.36, 0.8],
  [20.2, -64, 32, '#c0707c', 0.3, '#6a70bc', '#443850', 1.0, 0.13, '#4a4476', 0.28, 1.2, 0.7, 0.25],
  [21.0, -34, 52, '#a8baf0', 1.5, '#6478c4', '#443c58', 1.15, 0.10, '#1c2450', 0.26, 1.22, 1, 0],
  [24.0, -34, 52, '#a8baf0', 1.5, '#6478c4', '#443c58', 1.15, 0.10, '#1c2450', 0.26, 1.22, 1, 0],
].map(r => ({ h: r[0], az: r[1], el: r[2], sun: new THREE.Color(r[3]), si: r[4], sky: new THREE.Color(r[5]), gnd: new THREE.Color(r[6]), hi: r[7], env: r[8], haze: new THREE.Color(r[9]), hz: r[10], ex: r[11], night: r[12], glow: r[13] }));
export interface Light { dir: THREE.Vector3; sun: THREE.Color; si: number; sky: THREE.Color; gnd: THREE.Color; hi: number; env: number; haze: THREE.Color; hz: number; ex: number; night: number; glow: number; side: number; cloud: number }
const L: Light = { dir: new THREE.Vector3(), sun: new THREE.Color(), si: 1, sky: new THREE.Color(), gnd: new THREE.Color(), hi: 1, env: 0.3, haze: new THREE.Color(), hz: 0, ex: 1, night: 0, glow: 0, side: 0, cloud: 0 };
const aim = (az: number, el: number) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return L.dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); };
/** outdoors at this hour */
export function daylight(h: number): Light {
  let i = 0; while (i < DAY.length - 2 && h > DAY[i + 1].h) i++; const a = DAY[i], b = DAY[i + 1], k = Math.max(0, Math.min(1, (h - a.h) / (b.h - a.h))), m = (x, y) => x + (y - x) * k;
  aim(m(a.az, b.az), m(a.el, b.el)); L.sun.copy(a.sun).lerp(b.sun, k); L.sky.copy(a.sky).lerp(b.sky, k); L.gnd.copy(a.gnd).lerp(b.gnd, k); L.haze.copy(a.haze).lerp(b.haze, k);
  L.si = m(a.si, b.si); L.hi = m(a.hi, b.hi); L.env = m(a.env, b.env); L.hz = m(a.hz, b.hz); L.ex = m(a.ex, b.ex); L.night = m(a.night, b.night); L.glow = m(a.glow, b.glow); L.side = Math.sign(m(a.az, b.az)); L.cloud = Math.max(0, 1 - L.night * 3) * 0.1; return L;
}
/** a room: a warm lamp overhead, a cooler light from the windows by day, the floor giving some of it back */
export function roomlight(h: number, big: boolean, cave = -1): Light {
  const day = Math.max(0, Math.min(1, 1 - Math.abs(h - 13) / 7.5)); aim(-46, 47); L.sun.set('#ffe2b8').lerp(C('#fff2e2'), day * 0.7); L.si = 3.1; L.sky.set('#e8d4c4').lerp(C('#d6e2f6'), day * 0.75); L.gnd.set('#9a6c48'); L.hi = 0.8; L.env = 0.3; L.haze.set('#000000'); L.hz = 0; L.ex = 1.0; L.night = 0; L.glow = 0; L.side = 0; L.cloud = 0;
  if (big) { L.sun.set('#cfe0a4'); L.si = 0.95; L.sky.set('#7e966c'); L.gnd.set('#38382a'); L.hi = 0.62; L.env = 0.14; L.night = 0.8; L.haze.set('#2c3a24'); L.hz = 0.3; L.ex = 1.15; }   // the sewers
  if (cave >= 0) { const k = 1 - (cave % 1); aim(-30, 62); L.sun.setHSL((0.78 + cave * 0.0156) % 1, 0.6, 0.72); L.si = 0.7 + 0.5 * k * k; L.sky.setHSL(0.69 + 0.05 * Math.sin(cave * 0.05), 0.32, 0.55); L.gnd.setHSL((0.45 + cave * 0.0156) % 1, 0.4, 0.24); L.hi = 1.0; L.env = 0.16; L.night = 1; L.haze.setHSL((0.76 + cave * 0.0156) % 1, 0.6, 0.12); L.hz = 0.24; L.ex = 1.12; }   // inside the mountain: the lights live on the beat
  return L;
}
/** the back garden: the light of the mountain, only cooler, with a moon somewhere. red = the police are at the door */
export function partylight(h: number, beat: number, red: boolean): Light { roomlight(h, false, beat); const k = 1 - (beat % 1), t = performance.now() / 1000; aim(-38, 54); L.sky.setHSL(0.6 + 0.06 * Math.sin(beat * 0.05), 0.5, 0.56); L.gnd.setHSL((0.9 + beat * 0.0156) % 1, 0.5, 0.22); L.hi = 0.6; L.env = 0.09; L.si = 0.45 + 0.75 * k * k; L.haze.set('#1a1438'); L.hz = 0.2; if (red) { const b = Math.floor(t * 3) % 2; L.sun.set(b ? '#ff3a3a' : '#4a7aff'); L.si = 1.1; L.hi = 0.4; L.sky.set('#8a90c8'); } return L; }
const _c = new Map(); export const C = (x: string) => { let q = _c.get(x); if (!q) _c.set(x, q = new THREE.Color(x)); return q; };

/** what shiny things see outdoors: blue above, a bright horizon, houses round about, warm paving below, and the sun */
export function skyScene(): THREE.Scene {
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; float h(float x){ return fract(sin(x * 91.7) * 4375.5); } void main(){ vec3 n = normalize(d); float y = n.y; vec3 c = y > 0.0 ? mix(vec3(0.95, 0.98, 1.02), vec3(0.36, 0.5, 0.78), pow(min(1.0, y * 1.25), 0.62)) : mix(vec3(0.5, 0.45, 0.38), vec3(0.3, 0.26, 0.21), min(1.0, -y * 2.0));
      float a = atan(n.z, n.x) * 5.0, t = 0.1 + 0.2 * h(floor(a * 1.3)); if (y > -0.02 && y < t) c = mix(vec3(0.62, 0.56, 0.48), vec3(0.44, 0.4, 0.38), h(floor(a * 1.3) + 7.0)) * (fract(a * 6.0) > 0.45 && fract(y * 34.0) > 0.4 ? 0.55 : 1.0);
      float k = max(0.0, dot(n, normalize(vec3(-0.4, 0.75, 0.55)))); c += vec3(1.0, 0.88, 0.7) * (pow(k, 180.0) * 26.0 + pow(k, 12.0) * 0.35); gl_FragColor = vec4(c, 1.0); }` });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), m)); return s;
}

/** the light along people's edges: a thin line of sky that lifts them off the ground they stand on */
export const RIM = { value: new THREE.Color(0, 0, 0) };
export function rimmed<T>(mat: T): T {
  const m = mat as any; if (m.transparent || m.userData.rim) return mat; m.userData.rim = 1; const f = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { f?.call(m, sh, r); sh.uniforms.uRim = RIM; sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{ float rf = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), up = (vec4(normal, 0.0) * viewMatrix).y; outgoingLight += uRim * rf * rf * rf * (0.3 + 0.7 * clamp(up + 0.35, 0.0, 1.0)) * (0.3 + diffuseColor.rgb); }\n#include <opaque_fragment>`);
    // people stand in the shade of houses, trees and awnings, but nobody's own collar throws a shadow on his neck: what is nearer than a metre doesn't count
    sh.vertexShader = sh.vertexShader.replace('#include <shadowmap_vertex>', '#include <shadowmap_vertex>\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n vDirectionalShadowCoord[0].z -= ' + (1.15 / 95).toFixed(6) + ';\n#endif'); };
  m.customProgramCacheKey = () => 'xgRim'; return mat;
}
