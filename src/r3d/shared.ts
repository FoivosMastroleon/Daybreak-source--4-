// Things built once and used by many (cached geometries and materials): freeing one map or one character must leave them alone.
// (A set, not a mark on the object: a clone would copy the mark.)
import { GFX } from '../core';
export const SHARED = new WeakSet<object>();
export function shared<T>(o: T): T { const q = o as any; if (q && typeof q === 'object') { if (q.isBufferGeometry || q.isMaterial || q.isTexture) SHARED.add(q); else if (Array.isArray(q)) for (const x of q) shared(x); else if (q.isObject3D) q.traverse((c: any) => { if (c.geometry) SHARED.add(c.geometry); for (const m of [].concat(c.material || [])) if (m) SHARED.add(m); }); } return o; }

/** nothing outdoors is one flat colour: paint fades, dust settles. Two sizes of soft noise in the object's own space (so it travels with it) */
export function aged<T>(mat: T, k = 1): T {
  const m = mat as any; if (GFX === 'cur' || m.transparent || (m.emissive && m.emissive.getHex && m.emissive.getHex() && m.emissiveIntensity > 0.05)) return mat;
  m.onBeforeCompile = (sh: any) => {
    sh.vertexShader = 'varying vec3 vAge;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAge = position;');
    sh.fragmentShader = `varying vec3 vAge;
      float agH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float agN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(agH(i), agH(i + vec3(1,0,0)), f.x), mix(agH(i + vec3(0,1,0)), agH(i + vec3(1,1,0)), f.x), f.y), mix(mix(agH(i + vec3(0,0,1)), agH(i + vec3(1,0,1)), f.x), mix(agH(i + vec3(0,1,1)), agH(i + vec3(1,1,1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n float ag = agN(vAge * 2.3) * 0.6 + agN(vAge * 9.0 + 3.0) * 0.4, agf = agN(vAge * vec3(46.0, 38.0, 46.0)); diffuseColor.rgb *= mix(1.0, mix(0.8, 1.09, ag) * mix(0.96, 1.04, agf), ${k.toFixed(2)}); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.86, 0.8, 0.7), smoothstep(0.52, 0.3, ag) * 0.4 * ${k.toFixed(2)});`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + (0.5 - ag) * 0.28, 0.04, 1.0);');
  };
  m.customProgramCacheKey = () => 'xgAged' + k.toFixed(2); return mat;
}
