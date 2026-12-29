// @ts-nocheck
// Everything between the 3D scene and the screen, in one pipeline (index.ts puts these into its EffectComposer):
//   ScenePass  the scene once, smooth edges, with its depth kept. From that depth: ambient occlusion and contact shadows at half
//              size, cleaned up along the edges, then haze and slow cloud shadows. (No second drawing of the scene for any of it.)
//   LookPass   light to colour: exposure, a tone curve that keeps cartoon colours true, grading, vignette, a grain too fine to see.
// softShadows() swaps three's shadow filter for one whose edges are crisp where a thing stands and soften with distance.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const IGN = 'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';

// ------------------------------------------------------------------ shadows
let patched = false;
/** taps: [looking for what is in the way, softening]. Call before any material is compiled */
export function softShadows(find: number, taps: number) {
  if (patched) return; patched = true; const C = THREE.ShaderChunk as any, src = C.shadowmap_pars_fragment as string, a = src.indexOf('float getShadow( sampler2D shadowMap'), b = src.indexOf('vec2 cubeToUV(', a), end = b > 0 ? src.lastIndexOf('// ', b) : -1;
  // everything from getShadow() up to the point-light part is replaced
  const tail = src.indexOf('// cubeToUV() maps', a), stop = tail > 0 ? tail : end > a ? end : b; if (a < 0 || stop < 0) { console.warn('shadow filter: shader changed, using three\'s own'); return; }
  C.shadowmap_pars_fragment = src.slice(0, a) + `
  float shIgn(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  vec2 shDisk(int i, float n, float r){ float k = sqrt((float(i) + 0.5) / n), t = float(i) * 2.39996323 + r; return vec2(cos(t), sin(t)) * k; }
  /* shadowRadius carries how fast an edge softens: width of the penumbra per unit of depth, both as shares of the map */
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    vec3 c = shadowCoord.xyz / shadowCoord.w; vec3 dx = dFdx(c), dy = dFdy(c);
    if (c.x <= 0.002 || c.x >= 0.998 || c.y <= 0.002 || c.y >= 0.998 || c.z > 1.0) return 1.0;
    // how the surface itself leans, so that a wide filter doesn't shade the very ground it lies on
    float det = dx.x * dy.y - dx.y * dy.x; vec2 lean = abs(det) > 1e-12 ? vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det : vec2(0.0); float ml = max(abs(lean.x), abs(lean.y)); lean *= min(1.0, 1.6 / max(ml, 1e-5));
    float z = c.z + shadowBias, tx = 1.0 / shadowMapSize.x, rot = shIgn(gl_FragCoord.xy) * 6.2831853, wide = clamp(shadowRadius * 0.055, tx * 3.0, 0.03), sum = 0.0, n = 0.0;
    for (int i = 0; i < ${find}; i++) { vec2 o = shDisk(i, ${find}.0, rot); o *= wide * (0.12 + 0.88 * dot(o, o)); float d = unpackRGBAToDepth(texture2D(shadowMap, c.xy + o)); if (d < z + dot(o, lean) - tx * 0.4) { sum += d; n += 1.0; } }
    if (n < 0.5) return 1.0;
    float pen = clamp((z - sum / n) * shadowRadius, tx * 1.6, wide), lit = 0.0;
    for (int i = 0; i < ${taps}; i++) { vec2 o = shDisk(i, ${taps}.0, rot + 1.7) * pen; lit += smoothstep(-tx * 0.5, tx * 0.1, unpackRGBAToDepth(texture2D(shadowMap, c.xy + o)) - z - dot(o, lean)); }
    lit /= ${taps}.0;
    // neighbours in a 2 x 2 block looked at different spots: share what they saw
    vec2 q = mod(floor(gl_FragCoord.xy), 2.0) * 2.0 - 1.0; lit = clamp(lit - dFdx(lit) * q.x * 0.25 - dFdy(lit) * q.y * 0.25, 0.0, 1.0);
    return mix(1.0, lit, shadowIntensity);
  }
  ` + src.slice(stop);
  // the include may sit inside the USE_SHADOWMAP block: balanced, because only whole functions were swapped
}

// ------------------------------------------------------------------ the scene, once
const DEPTH = `uniform sampler2D tDepth; uniform mat4 iProj; uniform vec2 nf;
  float vz(float d){ float z = d * 2.0 - 1.0; return -2.0 * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }   // how deep, as a negative distance
  vec3 vp(vec2 uv, float z){ vec4 p = iProj * vec4(uv * 2.0 - 1.0, 0.0, 1.0); vec3 r = p.xyz / p.w; return r * (z / r.z); }`;
export class ScenePass extends Pass {
  ao = true; soft = true; rt: THREE.WebGLRenderTarget; a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget; q: any; mAO: any; mBlur: any; mOut: any; w = 1; h = 1; frame = 0;
  constructor(public scene: THREE.Scene, public camera: THREE.PerspectiveCamera, w: number, h: number, samples: number, public lite = false) {
    super(); this.needsSwap = true;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); if (!lite) { this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.rt.depthTexture.minFilter = this.rt.depthTexture.magFilter = THREE.NearestFilter; }
    const half = () => new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.a = half(); this.b = half(); this.q = new FullScreenQuad(null);
    const mk = (u, f, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...o }), U = v => ({ value: v });
    // r = how much sky each spot sees, g = whether something close by stands between it and the sun, ba = depth (for the clean-up)
    this.mAO = mk({ tDepth: U(this.rt.depthTexture), iProj: U(new THREE.Matrix4()), proj: U(new THREE.Matrix4()), nf: U(new THREE.Vector2()), px: U(new THREE.Vector2()), sun: U(new THREE.Vector3()), sunK: U(0), rad: U(0.85) }, `
      varying vec2 vUv; uniform vec2 px; uniform mat4 proj; uniform vec3 sun; uniform float sunK, rad; ${DEPTH} ${IGN}
      vec3 at(vec2 uv){ return vp(uv, vz(texture2D(tDepth, uv).r)); }
      vec2 pk(float v){ v = clamp(v, 0.0, 0.99999) * 255.0; return vec2(floor(v) / 255.0, fract(v)); }
      void main(){
        float d = texture2D(tDepth, vUv).r; if (d >= 1.0) { gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0); return; }
        vec3 P = vp(vUv, vz(d)), r1 = at(vUv + vec2(px.x, 0.0)) - P, r2 = P - at(vUv - vec2(px.x, 0.0)), u1 = at(vUv + vec2(0.0, px.y)) - P, u2 = P - at(vUv - vec2(0.0, px.y));
        vec3 N = normalize(cross(abs(r1.z) < abs(r2.z) ? r1 : r2, abs(u1.z) < abs(u2.z) ? u1 : u2)); float ro = ign(gl_FragCoord.xy), sc = proj[1][1] / -P.z * 0.5, occ = 0.0;
        P += N * 0.012;
        for (int i = 0; i < 12; i++) { float k = (float(i) + 0.35 + ro * 0.65) / 12.0, a = float(i) * 2.39996 + ro * 6.2831853, r = rad * k * k + 0.03; vec2 o = vec2(cos(a), sin(a)) * r * sc; o.x *= px.x / px.y; vec2 q = vUv + o; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) continue; vec3 v = at(q) - P; float l = length(v), c = dot(v, N) / max(l, 1e-4); occ += max(0.0, c - 0.16) * (1.0 - smoothstep(rad * 0.35, rad * 1.25, l)); }
        float ao = clamp(1.0 - occ / 12.0 * 2.35, 0.0, 1.0), con = 1.0;
        if (sunK > 0.01) { float nl = dot(N, sun); if (nl > 0.02) { float hit = 0.0; for (int i = 0; i < 9; i++) { float t = (float(i) + 0.2 + ro * 0.8) / 9.0; t = 0.02 + t * t * 0.42; vec3 q = P + sun * t; vec4 c = proj * vec4(q, 1.0); vec2 s = c.xy / c.w * 0.5 + 0.5; float dz = vz(texture2D(tDepth, s).r) - q.z; if (dz > 0.012 + t * 0.05 && dz < 0.3) hit = max(hit, 1.0 - t / 0.46); } con = 1.0 - hit * smoothstep(0.02, 0.2, nl); } }
        gl_FragColor = vec4(ao, con, pk(-P.z / 260.0)); }`);
    this.mBlur = mk({ t: U(null), dir: U(new THREE.Vector2()) }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 dir; float dz(vec4 c){ return (c.b + c.a / 255.0) * 260.0; }
      void main(){ vec4 c = texture2D(t, vUv); float z = dz(c), w = 1.0; vec2 s = c.rg; for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec4 q = texture2D(t, vUv + dir * float(i)); float k = exp(-float(i * i) * 0.09) * max(0.0, 1.0 - abs(dz(q) - z) * 3.6); s += q.rg * vec2(k); w += k; } gl_FragColor = vec4(s / w, c.ba); }`);
    this.mOut = mk({ tCol: U(this.rt.texture), tDepth: U(this.rt.depthTexture), tAO: U(this.a.texture), iProj: this.mAO.uniforms.iProj, iView: U(new THREE.Matrix4()), nf: this.mAO.uniforms.nf, hp: U(new THREE.Vector2()), aoK: U(1), haze: U(new THREE.Color()), hz: U(new THREE.Vector4(26, 0.02, 0.3, 0)), cloud: U(0), time: U(0) }, `
      varying vec2 vUv; uniform sampler2D tCol, tAO; uniform mat4 iView; uniform vec2 hp; uniform float aoK, cloud, time; uniform vec3 haze; uniform vec4 hz; ${DEPTH}
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec3 c = texture2D(tCol, vUv).rgb; float d = texture2D(tDepth, vUv).r, z = -vz(d), lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        if (d < 1.0) {
          if (aoK > 0.0) {   // the half-size sheet, taken from the neighbours that lie as deep as this spot does
            vec2 b = vUv / hp - 0.5, f = fract(b); vec2 o = (floor(b) + 0.5) * hp; vec2 s = vec2(0.0); float w = 0.0;
            for (int i = 0; i < 4; i++) { vec2 k = vec2(i == 1 || i == 3 ? 1.0 : 0.0, i > 1 ? 1.0 : 0.0); vec4 q = texture2D(tAO, o + k * hp); float g = (k.x > 0.5 ? f.x : 1.0 - f.x) * (k.y > 0.5 ? f.y : 1.0 - f.y) / (0.04 + abs((q.b + q.a / 255.0) * 260.0 - z)) + 1e-4; s += q.rg * g; w += g; } s /= w;
            float lit = smoothstep(0.12, 0.85, lum), ao = mix(1.0, s.r, aoK * mix(1.0, 0.72, lit)); vec3 al = clamp(c * 1.1, 0.0, 0.85);
            c *= max(vec3(ao), ((ao * (2.0404 * al - 0.3324) + (-4.7951 * al + 0.6417)) * ao + (2.7552 * al + 0.6903)) * ao);   // light that bounces in a corner takes on the colour of the corner: never a grey smudge
            c *= mix(vec3(1.0), vec3(0.56, 0.6, 0.7), (1.0 - s.g) * aoK * mix(0.35, 1.0, lit)); }
          if (cloud > 0.0) { vec3 w = (iView * vec4(vp(vUv, -z), 1.0)).xyz; float n = ns(w.xz * 0.045 + vec2(time * 0.016, time * 0.009)) * 0.65 + ns(w.xz * 0.11 - vec2(time * 0.012, 0.0)) * 0.35; c *= 1.0 - cloud * smoothstep(0.46, 0.68, n) * smoothstep(0.05, 0.5, lum); }
          if (hz.z > 0.0) c = mix(c, haze * (0.55 + 0.45 * min(1.5, lum + 0.55)), (1.0 - exp(-max(0.0, z - hz.x) * hz.y)) * hz.z);
        }
        gl_FragColor = vec4(max(c, 0.0), 1.0); }`);
  }
  setSize(w: number, h: number) { this.w = w; this.h = h; if (this.lite) return; this.rt.setSize(w, h); this.a.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.b.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
  dispose() { this.rt.dispose(); this.a.dispose(); this.b.dispose(); }
  /** plain = only the picture: for close-ups in a studio of their own, where the street's depth means nothing */
  plain = false; sunDir = new THREE.Vector3();
  render(r: any, writeBuffer: any) {
    if (this.lite) { const q = r.autoClear; r.autoClear = true; r.shadowMap.needsUpdate = !this.plain; r.setRenderTarget(writeBuffer); r.clear(); r.render(this.scene, this.camera); r.autoClear = q; return; }   // the light setting: the picture as it is, nothing worked out from its depth
    const cam = this.camera, u = this.mAO.uniforms, o = this.mOut.uniforms, was = r.autoClear; r.autoClear = true;
    r.shadowMap.needsUpdate = !this.plain; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, cam); r.autoClear = false;
    u.iProj.value.copy(cam.projectionMatrixInverse); u.proj.value.copy(cam.projectionMatrix); u.nf.value.set(cam.near, cam.far); o.iView.value.copy(cam.matrixWorld);
    const ao = this.ao && !this.plain; if (ao) {
      u.px.value.set(1 / this.w, 1 / this.h); u.sun.value.copy(this.sunDir).transformDirection(cam.matrixWorldInverse); const hx = 1 / this.a.width, hy = 1 / this.a.height; o.hp.value.set(hx, hy);
      this.q.material = this.mAO; r.setRenderTarget(this.a); this.q.render(r); this.q.material = this.mBlur;
      this.mBlur.uniforms.t.value = this.a.texture; this.mBlur.uniforms.dir.value.set(hx, 0); r.setRenderTarget(this.b); this.q.render(r); this.mBlur.uniforms.t.value = this.b.texture; this.mBlur.uniforms.dir.value.set(0, hy); r.setRenderTarget(this.a); this.q.render(r); }
    const k = o.aoK.value, z = o.hz.value.z, c = o.cloud.value; if (!ao) o.aoK.value = 0; if (this.plain) { o.hz.value.z = 0; o.cloud.value = 0; }
    this.q.material = this.mOut; r.setRenderTarget(writeBuffer); this.q.render(r); o.aoK.value = k; o.hz.value.z = z; o.cloud.value = c; r.autoClear = was;
  }
}

// ------------------------------------------------------------------ light to colour
/** the look, once for the graphics card and once for portraits (which are read back as pixels): keep the two the same */
const LOOK = `
  vec3 look(vec3 c, float ex, float night){
    c *= ex; float x = min(c.r, min(c.g, c.b)), of = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= of * 0.7;                              // a little toe: blacks sit down without going dead
    float pk = max(c.r, max(c.g, c.b)); if (pk > 0.66) { float d = 0.34, np = 1.0 - d * d / (pk + d - 0.66); c *= np / pk; float g = 1.0 - 1.0 / (0.17 * (pk - np) + 1.0); c = mix(c, vec3(np), g); }   // a soft shoulder that keeps the hue
    c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
    float l = dot(c, vec3(0.299, 0.587, 0.114)), mx = max(c.r, max(c.g, c.b)), sat = mx - min(c.r, min(c.g, c.b));
    c = mix(vec3(l), c, 1.0 + 0.15 * (1.0 - smoothstep(0.15, 0.75, sat)));                                                               // quiet colours get more, loud ones are left alone
    float gr = max(0.0, c.g - max(c.r, c.b)); c.r += gr * 0.07; c.b += gr * 0.02; c.g += gr * 0.03;                                 // greens lean to the sun, not to neon
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.24);                                                                                        // contrast
    c *= mix(vec3(0.975, 0.99, 1.035), vec3(1.024, 1.004, 0.962), smoothstep(0.12, 0.72, l)); c += night * vec3(0.012, 0.016, 0.034) * (1.0 - smoothstep(0.0, 0.4, l));   // cool shade, warm light
    return c; }`;
export const lookPass = () => ({ uniforms: { tDiffuse: { value: null }, ex: { value: 1 }, night: { value: 0 }, glow: { value: new THREE.Vector4(0, 0, 0, 0) }, vig: { value: 1 } }, vertexShader: VERT,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float ex, night, vig; uniform vec4 glow; ${IGN} ${LOOK}
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; c += glow.rgb * pow(clamp(1.0 - distance(vUv, vec2(glow.w, 0.12)) * 0.78, 0.0, 1.0), 2.2) * (0.25 + 0.75 * min(1.0, dot(c, vec3(0.4))));   // low sun: warm air on its side of the street
      c = look(c, ex, night); vec2 d = vUv - 0.5; c *= 1.0 - vig * 0.3 * smoothstep(0.12, 0.62, dot(d, d) * 1.25); gl_FragColor = vec4(clamp(c + (ign(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0), 1.0); }` });
/** the same for pixels in memory (sRGB in, sRGB out) */
export function lookPixels(d: Uint8ClampedArray, ex = 1.0) {
  const lin = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; lin[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const enc = v => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055, ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] === 0) continue; let r = lin[d[i]] * ex, g = lin[d[i + 1]] * ex, b = lin[d[i + 2]] * ex; const x = Math.min(r, g, b), of = (x < 0.08 ? x - 6.25 * x * x : 0.04) * 0.7; r -= of; g -= of; b -= of; const pk = Math.max(r, g, b);
    if (pk > 0.66) { const np = 1 - 0.1156 / (pk + 0.34 - 0.66), k = np / pk, q = 1 - 1 / (0.17 * (pk - np) + 1); r = r * k + (np - r * k) * q; g = g * k + (np - g * k) * q; b = b * k + (np - b * k) * q; }
    r = enc(r); g = enc(g); b = enc(b); const l = 0.299 * r + 0.587 * g + 0.114 * b, sat = Math.max(r, g, b) - Math.min(r, g, b), v = 1 + 0.15 * (1 - ss(0.15, 0.75, sat)); r = l + (r - l) * v; g = l + (g - l) * v; b = l + (b - l) * v; const gr = Math.max(0, g - Math.max(r, b)); r += gr * 0.07; b += gr * 0.02; g += gr * 0.03;
    const cv = q => { q = Math.max(0, Math.min(1, q)); return q + (q * q * (3 - 2 * q) - q) * 0.24; }, w = ss(0.12, 0.72, l); d[i] = Math.max(0, Math.min(255, cv(r) * (0.975 + 0.049 * w) * 255)); d[i + 1] = Math.max(0, Math.min(255, cv(g) * (0.99 + 0.014 * w) * 255)); d[i + 2] = Math.max(0, Math.min(255, cv(b) * (1.035 - 0.073 * w) * 255)); }
}
