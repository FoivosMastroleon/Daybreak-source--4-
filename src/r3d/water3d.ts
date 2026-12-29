// @ts-nocheck
// Clean water for pools and fountains: tiles at the bottom that swim, light nets running over them, a bright skin on top.
import * as THREE from 'three';
export const WATER_T = { value: 0 };
const M = new Map();
/** size = tiles per unit; deep = how blue it gets away from the edge (local xz) */
export function clearWater(k, c = '#36b6dc', tiles = 3.2, half = [2.5, 1.02]) {
  if (M.has(k)) return M.get(k); const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 });
  m.onBeforeCompile = s => { s.uniforms.wt = WATER_T; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vL; uniform float wt;
      float net(vec2 p){ float t = wt * 0.55; p = mod(p, 6.2831853) - 250.0; vec2 i = p; float c = 1.0; for (int n = 0; n < 4; n++) { float q = t * (1.0 - 3.2 / float(n + 1)); i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + q) / 0.006), p.y / (cos(i.y + q) / 0.006))); } c = 1.17 - pow(c / 4.0, 1.4); return clamp(pow(abs(c), 8.0), 0.0, 1.0); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 sw = vec2(sin(vL.y * 5.0 + wt * 1.3), cos(vL.x * 4.0 - wt * 1.1)) * 0.028; vec2 tq = abs(fract((vL + sw) * ${tiles.toFixed(2)}) - 0.5); float line = smoothstep(0.44, 0.49, max(tq.x, tq.y));
      vec2 ed = 1.0 - abs(vL) / vec2(${half[0].toFixed(2)}, ${half[1].toFixed(2)}); float deep = smoothstep(0.0, 0.5, min(ed.x, ed.y));
      vec3 bed = mix(diffuseColor.rgb * 1.5 + vec3(0.05), diffuseColor.rgb * 0.82, deep); bed *= 1.0 - line * 0.2; diffuseColor.rgb = bed + vec3(0.85, 1.0, 1.0) * net(vL * 2.6 + 7.0) * 0.5;`)
      .replace('#include <normal_fragment_maps>', `vec3 wn = normalize(vec3(sin(vL.x * 9.0 + wt * 1.7 + sin(vL.y * 6.0)) * 0.05, 1.0, cos(vL.y * 10.0 - wt * 1.4 + sin(vL.x * 5.0)) * 0.05)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`); };
  m.customProgramCacheKey = () => 'xgWater' + tiles + half; M.set(k, m); return m;
}
