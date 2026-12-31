// @ts-nocheck
// The 2.5D renderer: draws the game world in 3D under the 2D UI canvas.
// Fixed, street-aligned camera (never rotates), stylized 3D cast, day/night lighting, bloom + tilt-shift.
import { inAir } from '../streetarts';
import * as THREE from 'three';
import { carLights } from './signals';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { ScenePass, lookPass, lookPixels, softShadows } from './post';
import { daylight, roomlight, skyScene, RIM, C } from './daylight';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LW, LH, T, GFX } from '../core';
import { LOOKS, WEAPONS, gearStats } from '../data';
import { Morph, focus } from './wild';
import { windTick } from './flora';
import { makeChar, lookToCast, setLookRefs, CAST3D } from './chars';
import { animate, newAnim, FILM } from './anim';
import { YOGA_E, finger } from './emo';
import { raiseRim } from './rim';
import { Committee } from './outback3d';
import { raiseWorld3D, buildWorld3D, letGo, W3 } from './world3d';
import { Fx, GLOW, haloTex } from './fx';
import { powerOf } from '../enchant';
import { ARMS } from './arms';
import { FilmSky } from './filmsky';
import { voice } from '../voice';
import { SHARED } from './shared';
/** what you can buy and swing: parts as [geometry, x, y, z, turn, color, roughness, metalness], pointing away from the hand (-z) */
const cyl_ = (a: number, b: number, h: number) => new THREE.CylinderGeometry(a, b, h, 10), H_ = Math.PI / 2;
const WEAPON_PARTS: Record<string, () => [any, number, number, number, number, string, number, number][]> = {
  bat: () => [[cyl_(0.026, 0.055, 0.86), 0, 0, -0.38, H_, '#c89a5a', 0.45, 0], [cyl_(0.029, 0.029, 0.22), 0, 0, -0.02, H_, '#1e1e24', 0.9, 0], [cyl_(0.04, 0.04, 0.02), 0, 0, 0.09, H_, '#c89a5a', 0.5, 0]],
  pan: () => [[cyl_(0.022, 0.026, 0.34), 0, 0, -0.14, H_, '#2a2a2e', 0.6, 0.3], [cyl_(0.17, 0.14, 0.05), 0, 0, -0.47, 0, '#26262a', 0.55, 0.7], [cyl_(0.145, 0.145, 0.012), 0, 0.024, -0.47, 0, '#3c3c42', 0.35, 0.8]],
  golf: () => [[cyl_(0.012, 0.014, 1.02), 0, 0, -0.45, H_, '#cfd4dc', 0.25, 1], [cyl_(0.022, 0.018, 0.24), 0, 0, 0, H_, '#1a1a1e', 0.9, 0], [new THREE.BoxGeometry(0.03, 0.13, 0.06), 0, -0.05, -0.96, 0.3, '#aab0ba', 0.2, 1]],
  hammer: () => [[cyl_(0.026, 0.03, 0.86), 0, 0, -0.36, H_, '#a8743a', 0.7, 0], [new THREE.BoxGeometry(0.14, 0.36, 0.15), 0, 0, -0.8, 0, '#4a4e56', 0.4, 0.8], [new THREE.BoxGeometry(0.15, 0.05, 0.16), 0, 0.17, -0.8, 0, '#8a9098', 0.3, 0.9]],
  machete: () => [[new THREE.BoxGeometry(0.014, 0.085, 0.5), 0, 0.01, -0.36, 0, '#d4dae2', 0.22, 1], [new THREE.BoxGeometry(0.03, 0.05, 0.17), 0, 0, -0.03, 0, '#3a2418', 0.8, 0]],
  nunchaku: () => [[cyl_(0.024, 0.024, 0.32), 0, 0, -0.1, H_, '#8a1a1a', 0.4, 0], [cyl_(0.006, 0.006, 0.14), 0, 0, -0.32, H_, '#c8ccd4', 0.3, 1], [cyl_(0.024, 0.024, 0.32), 0, -0.05, -0.53, H_ - 0.3, '#8a1a1a', 0.4, 0]],
  taser: () => [[new THREE.BoxGeometry(0.12, 0.09, 0.12), 0, 0, -0.03, 0, '#1a1c22', 0.7, 0.1], [cyl_(0.008, 0.008, 0.07), 0.03, 0, -0.11, H_, '#7ad8ff', 0.2, 0.6], [cyl_(0.008, 0.008, 0.07), -0.03, 0, -0.11, H_, '#7ad8ff', 0.2, 0.6]],
};
const TEX_KEYS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap', 'bumpMap', 'lightMap', 'specularMap', 'displacementMap'];
/** a character that won't be drawn again: his buffers go back. The shaders stay, the next one needs the same */
export function freeModel(g: any) { g.userData?.skeleton?.dispose(); g.traverse((o: any) => { if (o.geometry && !SHARED.has(o.geometry)) o.geometry.dispose(); }); }
/** everything a map built goes back: buffers, textures, shader programs */
export function freeGroup(g: any) {
  const geos = new Set<any>(), mats = new Set<any>(), texs = new Set<any>();
  g.userData?.skeleton?.dispose(); g.traverse((o: any) => { if (o.geometry) geos.add(o.geometry); if (o.isInstancedMesh && o.dispose) { try { o.dispose(); } catch { /* */ } } for (const m of [].concat(o.material || [])) { if (!m) continue; mats.add(m); for (const k of TEX_KEYS) if ((m as any)[k]) texs.add((m as any)[k]); } });
  const own = (x: any) => !SHARED.has(x); for (const x of geos) if (own(x)) x.dispose(); for (const x of texs) if (own(x)) x.dispose(); for (const x of mats) if (own(x)) x.dispose();
}
import { shadowKind, shadowLayer } from './fuse';
import { Pace } from './pace';
import { WATER_T, WATER_SKY, WATER_DAY } from './water3d';
import { makeCar3D, makeBike3D } from './vehicles3d';
import { holdProp, blanket, ground } from './stage3d';
import { armMode } from '../punch';
import { S_P, S_T, softTex, swingOf, swingAt, SWINGS } from './props';
import { drawLoose, chairMesh } from './loose3d';
import { drawDrops } from './drops3d';

setLookRefs(LOOKS);
// soft contact shadow under everyone (grounds them even where the shadow map is blurry)
const BLOB_GEO = (() => { const g = new THREE.PlaneGeometry(0.95, 0.95); g.rotateX(-Math.PI / 2); return g; })();
const BLOB_MAT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); })();
const DIRYAW = { down: Math.PI, up: 0, left: Math.PI / 2, right: -Math.PI / 2 };
const wrapA = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

interface Inst { el?: number; blob?: THREE.Mesh; k: any; A: any; look: any; x: number; z: number; yaw: number; seen: number; key: string; weapon?: string; wmesh?: THREE.Object3D; sway?: number; slung?: any; fadeMats?: boolean }

const NOTHING = () => { };
const gradePortrait = (d: Uint8ClampedArray) => lookPixels(d, 1.0);   // portraits get what the world gets on screen (post.ts)
const V4 = new THREE.Vector3();
export class R3D {
  ok = false; canvas!: HTMLCanvasElement; renderer!: THREE.WebGLRenderer; scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(26, LW / LH, 0.5, 500);
  comp: any; rp!: ScenePass; envRoom: any; envSky: any; tiltOn = (() => { try { return localStorage.getItem('daybreak-blur') !== '0'; } catch { return true; } })(); tx: any; ty: any; bloom: any;
  grade: any = null;
  sun = new THREE.DirectionalLight(0xffffff, 2.5); hemi = new THREE.HemisphereLight(0xc8d4ff, 0x5a4a40, 0.9);
  lampLights: THREE.PointLight[] = [];
  worlds = new Map<any, W3>(); w3: W3 | null = null; curWorld: any = null;
  insts = new Map<any, Inst>(); pool = new Map<string, Inst[]>(); vinsts = new Map<any, any>();
  frameNo = 0; target = new THREE.Vector3(); dist = 22; night = 0; last = performance.now();
  constructor(host: HTMLCanvasElement) {
    try {
      const stage = document.createElement('div'); stage.id = 'stage'; stage.style.cssText = 'position:relative;line-height:0';
      host.parentElement!.insertBefore(stage, host); stage.appendChild(host);
      this.canvas = document.createElement('canvas'); this.canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;border-radius:2px;box-shadow:none;pointer-events:none';
      this.canvas.addEventListener('webglcontextrestored', () => { for (const q of this.prep) q.big = null; for (const w of this.worlds.values()) { const t = w.group.userData.gt; if (!t?.userData.again) continue; t.image = t.userData.again(); t.source.dataReady = true; t.needsUpdate = true; } });   // the driver started again: paint the roads once more
      stage.insertBefore(this.canvas, host); host.style.position = 'relative';
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, preserveDrawingBuffer: !!(window as any).__keepPicture, powerPreference: 'high-performance' });
      softShadows(GFX === 'cine' ? 8 : GFX === 'hd' ? 5 : 4, GFX === 'cine' ? 16 : GFX === 'hd' ? 11 : 6);
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.shadowMap.autoUpdate = false; shadowLayer(this.renderer);   // once a frame, when the street is drawn (ScenePass), not again for every portrait
      this.renderer.toneMapping = THREE.NoToneMapping; this.renderer.outputColorSpace = THREE.SRGBColorSpace;   // LookPass turns light into colour
    } catch (e) { console.warn('3D unavailable, using 2D', e); this.ok = false; return; }
    const s = this.scene;
    s.add(this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true; { const n = GFX === 'cine' ? 3072 : 2048; this.sun.shadow.mapSize.set(n, n); } this.sun.shadow.bias = -0.0002; this.sun.shadow.normalBias = 0.022; this.sun.shadow.camera.near = 1;
    for (let i = 0; i < 8; i++) { const l = new THREE.PointLight(0xffc880, 0, 14, 1.5); s.add(l); this.lampLights.push(l); }   // the 8 lamps nearest the camera light the street at night
    { const pm = new THREE.PMREMGenerator(this.renderer); this.envRoom = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.envSky = pm.fromScene(skyScene(), 0.015).texture; pm.dispose(); s.environment = this.envRoom; s.environmentIntensity = 0.3; }
    s.fog = new THREE.Fog(0x1a1824, 60, 140);
    // one chain (post.ts): the scene with its shading, bloom at half size, the soft top and bottom of the picture, trips, the look
    this.comp = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(LW * 3, LH * 3, { type: THREE.HalfFloatType, depthBuffer: GFX === 'cur' }));
    this.rp = new ScenePass(s, this.cam, LW * 3, LH * 3, GFX === 'cur' ? 0 : 4, GFX === 'cur'); this.rp.ao = this.aoOn = GFX !== 'cur'; this.comp.addPass(this.rp);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(LW * 2, LH * 2), 0.2, 0.55, 1.15); { const b = this.bloom, f = b.setSize.bind(b); b.setSize = (w: number, h: number) => f(Math.max(2, w >> 1), Math.max(2, h >> 1)); } this.comp.addPass(this.bloom);
    const tilt = (dir: THREE.Vector2) => new ShaderPass({ uniforms: { tDiffuse: { value: null }, dir: { value: dir }, focus: { value: 0.5 }, band: { value: 0.3 }, amt: { value: 0.002 }, soft: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 dir; uniform float focus, band, amt, soft; varying vec2 vUv; void main(){ float k = smoothstep(band, band + 0.3, abs(vUv.y - focus)); if (vUv.y < focus) k *= soft; if (k < 0.01) { gl_FragColor = texture2D(tDiffuse, vUv); return; } vec4 c = vec4(0.0); float tw = 0.0; for (int i = -5; i <= 5; i++) { float w = exp(-float(i*i) / 12.0); c += texture2D(tDiffuse, vUv + dir * float(i) * amt * k * 2.0) * w; tw += w; } gl_FragColor = c / tw; }` });
    this.tx = tilt(new THREE.Vector2(1, 0)); this.ty = tilt(new THREE.Vector2(0, 1)); this.comp.addPass(this.tx); this.comp.addPass(this.ty);
    // Kali Zoap: wobble, colour fringes, a rolling hue shift and a rainbow edge
    // trips: Kali Zoap (hue roll, rainbow edges), LSD (swirl, breathing, heavy colour), peyote (warm desert haze), cocaine (cold, sharp, heartbeat)
    this.trip = new ShaderPass({ uniforms: { tDiffuse: { value: null }, zo: { value: 0 }, ls: { value: 0 }, pe: { value: 0 }, co: { value: 0 }, bt: { value: 0 }, dm: { value: 0 }, dp: { value: 0 }, ds: { value: 0 }, time: { value: 0 }, faces: { value: null }, fready: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse, faces; uniform float zo, ls, pe, co, bt, dm, dp, ds, time, fready; varying vec2 vUv;
        vec3 hue(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
        void main(){
          vec2 uv = vUv;
          uv = 0.5 + (uv - 0.5) * (1.0 - co * 0.014 * pow(abs(sin(time * 4.2)), 10.0));
          if (ls > 0.0) { vec2 d = uv - 0.5; float r = length(d), a = atan(d.y, d.x); a += ls * 0.07 * sin(time * 0.35 + r * 5.0); r *= 1.0 + ls * 0.012 * sin(time * 1.1 + r * 12.0); uv = 0.5 + r * vec2(cos(a), sin(a)); }
          uv += (zo * 0.0055 + ls * 0.0028) * vec2(sin(uv.y * 17.0 + time * 2.1), cos(uv.x * 13.0 + time * 1.7));
          uv.x += pe * 0.0028 * sin(uv.y * 60.0 + time * 6.0);
          uv += bt * 0.0045 * vec2(sin(uv.y * 9.0 + time * 3.1), cos(uv.x * 7.0 - time * 2.3));   // bad trip: the world shivers
          if (dm > 0.0) { vec2 b = uv - 0.5; float q = length(b); uv = 0.5 + b * (1.0 - dm * 0.014 * sin(time * 0.7 - q * 8.0)); }   // DMT: the street breathes, slowly
          vec2 d = uv - 0.5; float r = length(d);
          vec2 o = d * (zo * 0.012 + ls * 0.012 + co * 0.007) * (0.6 + 0.4 * sin(time * 1.3));
          vec3 c = vec3(texture2D(tDiffuse, uv + o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - o).b);
          c = mix(c, hue(c, time * 0.9 + r * 3.0), zo * 0.75);
          c = mix(c, hue(c, time * 2.0 + r * 8.0 + sin(time) * 2.0), ls * 0.85);
          float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.0 + 0.9 * zo + 1.3 * ls + 0.35 * pe - 0.35 * co);
          vec3 rb = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + time * 0.12 + r * 1.8));
          float e = smoothstep(0.32, 0.78, r);
          c = mix(c, c * 0.55 + rb * 0.55, e * (zo * 0.85 + ls * 0.6));
          vec3 wave = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + uv.x * 1.4 + uv.y * 0.9 - time * 0.25));
          c = mix(c, c * (0.7 + 0.6 * wave), zo * 0.45 + ls * 0.6);
          // LSD: faint spirals drifting around the screen (additive and see-through, never hiding the street)
          if (ls > 0.0) {
            for (int i = 0; i < 4; i++) {
              float fi = float(i);
              vec2 sc = vec2(0.5 + 0.38 * sin(time * (0.07 + fi * 0.013) + fi * 2.1), 0.5 + 0.34 * cos(time * (0.06 + fi * 0.011) + fi * 1.3));
              vec2 dv = (vUv - sc) * vec2(1.36, 1.0); float rr = length(dv), R = 0.11 + 0.04 * sin(time * 0.5 + fi);
              if (rr < R) {
                float an = atan(dv.y, dv.x), arm = sin(an * 3.0 + log(rr + 0.002) * 9.0 - time * (2.0 + fi * 0.4) * (mod(fi, 2.0) * 2.0 - 1.0));
                float fade = smoothstep(R, R * 0.45, rr) * smoothstep(0.0, R * 0.18, rr) * (0.55 + 0.45 * sin(time * 0.35 + fi * 1.7));
                vec3 sp = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + rr * 4.0 - time * 0.3 + fi * 0.25));
                c += sp * smoothstep(0.35, 1.0, arm) * fade * 0.08 * ls;
              }
            }
            // faces of the people you know drift past, ghostly and rainbow-tinted, one or two at a time
            if (fready > 0.5) for (int i = 0; i < 4; i++) {
              float fi = float(i), vis = smoothstep(0.2, 0.75, sin(time * 0.13 + fi * 1.57));
              if (vis <= 0.0) continue;
              vec2 sc = vec2(0.5 + 0.34 * sin(time * (0.05 + fi * 0.017) + fi * 2.7 + 1.0), 0.52 + 0.28 * cos(time * (0.045 + fi * 0.013) + fi * 0.9));
              float S = 0.12 + 0.025 * sin(time * 0.4 + fi), an = 0.25 * sin(time * 0.3 + fi);
              vec2 q = (vUv - sc) * vec2(1.36, 1.0) / S; q = mat2(cos(an), -sin(an), sin(an), cos(an)) * q; q = q * 0.5 + 0.5;
              if (q.x > 0.02 && q.x < 0.98 && q.y > 0.02 && q.y < 0.98) {
                vec4 f = texture2D(faces, vec2(mod(fi, 2.0) * 0.5, 0.5 - floor(fi / 2.0) * 0.5) + q * 0.5);
                vec3 fc = hue(f.rgb, time * 1.2 + fi * 1.5);
                c = mix(c, c * 0.8 + fc * 0.6, f.a * vis * 0.2 * ls);
              }
            }
            // circles, squares and triangles: thin rainbow outlines turning slowly
            for (int i = 0; i < 6; i++) {
              float fi = float(i), vis = smoothstep(0.0, 0.6, sin(time * 0.17 + fi * 2.3 + 0.7));
              if (vis <= 0.0) continue;
              vec2 sc = vec2(0.5 + 0.42 * sin(time * (0.06 + fi * 0.009) + fi * 3.3), 0.5 + 0.38 * cos(time * (0.05 + fi * 0.012) + fi * 2.2));
              float an = time * (0.3 + fi * 0.05) * (mod(fi, 2.0) * 2.0 - 1.0);
              vec2 q = (vUv - sc) * vec2(1.36, 1.0); q = mat2(cos(an), -sin(an), sin(an), cos(an)) * q;
              float R = 0.055 + 0.025 * sin(time * 0.7 + fi), k = mod(fi, 3.0), d = 1.0;
              if (k < 0.5) d = abs(length(q) - R);
              else if (k < 1.5) { vec2 a = abs(q) - vec2(R * 0.82); d = abs(length(max(a, 0.0)) + min(max(a.x, a.y), 0.0)); }
              else { vec2 p = q; float k3 = 1.7320508; p.x = abs(p.x) - R; p.y = p.y + R / k3; if (p.x + k3 * p.y > 0.0) p = vec2(p.x - k3 * p.y, -k3 * p.x - p.y) / 2.0; p.x -= clamp(p.x, -2.0 * R, 0.0); d = abs(length(p)); }
              float ln = smoothstep(0.007, 0.0, d - 0.0035);
              vec3 col = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + time * 0.4 + fi * 0.3));
              c += col * ln * vis * 0.13 * ls;
            }
          }
          // DMT, after what people tell about it: a curtain opens, and behind it there are three rooms that melt into each other: a mandala that never stops
          // opening, a dark hall of lattice with points of gold, and a garden of silk. Everything moves slowly and nothing flashes; the middle stays clear enough to walk
          if (dm > 0.0) {
            vec2 p = (vUv - 0.5) * vec2(1.36, 1.0); float rr = length(p), an = atan(p.y, p.x), rim = smoothstep(0.12, 0.42, rr), u = clamp((dp - 0.06) / 0.84, 0.0, 1.0) * 3.0;
            float a = 1.0 - smoothstep(0.75, 1.2, u), z = smoothstep(1.8, 2.25, u), m = max(0.0, 1.0 - a - z), k = mod(ds, 3.0); vec3 W = k < 0.5 ? vec3(a, m, z) : k < 1.5 ? vec3(z, a, m) : vec3(m, z, a); float turn = ds < 2.5 ? 1.0 : -1.0;
            // the edge of the picture is a kaleidoscope of the street itself
            float seg = 6.2831 / 8.0, af = abs(mod(an + turn * time * 0.05, seg) - seg * 0.5); vec2 kp = vec2(cos(af + 0.3), sin(af + 0.3)) * rr * 0.68; vec3 ks = texture2D(tDiffuse, 0.5 + kp / vec2(1.36, 1.0)).rgb;
            c = mix(c, hue(ks, 0.9 * sin(time * 0.17) + rr * 2.0), smoothstep(0.34, 0.68, rr) * dm * 0.6);
            c *= mix(vec3(1.0), vec3(0.5, 0.44, 0.6), rim * dm * (W.x + W.z * 0.7));   // the street goes back a little, so the colours are colours and not milk
            vec3 gl = vec3(0.0);
            if (W.x > 0.01) for (int i = 0; i < 9; i++) {   // the mandala: rings of petals, each one grows, opens and lets the next one in
              float fi = float(i), ph = fract(time * 0.03 + fi / 9.0), n = 6.0 + 2.0 * mod(fi, 3.0), R = 0.1 + ph * 0.8, pt = abs(cos(an * n * 0.5 + turn * (time * 0.07 + fi * 0.5))), w = R * (0.8 + 0.26 * pow(pt, 0.7)), e = rr - w;
              vec3 col = 0.55 + 0.45 * cos(6.2831 * (vec3(0.02, 0.2, 0.45) + ph * 0.45 + fi * 0.09 + time * 0.012)); float in_ = smoothstep(0.0, -0.13, e) * smoothstep(-0.2, -0.05, e);
              float ve = smoothstep(0.75, 1.0, abs(cos(an * n * 1.5 + turn * (time * 0.07 + fi * 0.5) * 3.0))); gl += (col * (exp(-abs(e) * 110.0) * 0.8 + exp(-abs(e) * 24.0) * 0.2 + in_ * (0.3 + 0.3 * ve)) + vec3(1.0, 0.8, 0.42) * exp(-abs(e + 0.035) * 150.0) * 0.4) * sin(3.1416 * ph) * W.x;
            }
            if (W.y > 0.01) {   // the hall: it runs away from you into the dark, and where the lines meet there's gold
              float dep = log(rr + 0.03) * 2.6 - time * 0.13, side = an / 6.2831 * 12.0 + turn * time * 0.05, g1 = abs(fract(dep + side) - 0.5), g2 = abs(fract(dep - side) - 0.5), l1 = smoothstep(0.455, 0.5, g1), l2 = smoothstep(0.455, 0.5, g2), h1 = smoothstep(0.3, 0.5, g1) * smoothstep(0.3, 0.5, g2);
              vec3 col = 0.5 + 0.5 * cos(6.2831 * (vec3(0.52, 0.68, 0.86) + dep * 0.06 + 0.08 * sin(an * 2.0 + time * 0.1)));
              c = mix(c, c * vec3(0.16, 0.14, 0.34), rim * dm * 0.86 * W.y); gl += (col * ((l1 + l2) * 0.75 + (smoothstep(0.2, 0.5, g1) + smoothstep(0.2, 0.5, g2)) * 0.12 + smoothstep(0.42, 0.5, abs(fract(side * 2.0) - 0.5)) * 0.16) + vec3(1.0, 0.76, 0.34) * pow(h1, 3.0) * (0.8 + 0.2 * sin(time * 0.6 + floor(dep) * 2.0))) * W.y;
            }
            if (W.z > 0.01) {   // the garden: folds of silk, and stems that curl through them
              vec2 q = p * 3.2 + vec2(ds, 0.0); q += 0.55 * vec2(sin(q.y * 1.3 + time * 0.16), cos(q.x * 1.1 - time * 0.13)); q += 0.3 * vec2(sin(q.y * 2.6 - time * 0.11), cos(q.x * 2.3 + time * 0.14)); float f = q.x * 0.8 + q.y * 0.5 + sin(q.x * 1.2 + q.y * 1.7), fo = 0.5 + 0.5 * sin(f * 5.4);
              vec3 col = 0.55 + 0.45 * cos(6.2831 * (vec3(0.92, 0.4, 0.55) + f * 0.2 + time * 0.015)); float st = sin(an * 4.0 + turn * log(rr + 0.04) * 5.0 + time * 0.1);
              gl += (col * (fo * fo * 0.5 + smoothstep(0.93, 1.0, fo) * 0.4) + vec3(0.5, 1.0, 0.66) * smoothstep(0.9, 1.0, st) * 0.42) * W.z;
            }
            c = 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * (1.0 - clamp(gl * rim * dm * 0.85, 0.0, 0.88));   // laid over the street like light, so it can't burn out
            float cu = dp * 7.5; if (cu < 1.0) { float e = abs(rr - cu * 0.85); c += vec3(1.0, 0.84, 0.55) * exp(-e * 26.0) * 0.4 * (1.0 - cu); }   // the curtain, once
            float l0 = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l0), c, 1.0 + 0.3 * dm);
          }
          c = mix(c, c * vec3(1.18, 0.98, 0.72) + vec3(0.04, 0.015, 0.0), pe * 0.75);
          c = mix(c, c * vec3(0.55, 0.32, 0.18), pe * smoothstep(0.35, 0.8, r) * 0.8);
          c = mix(c, (c - 0.5) * 1.25 + 0.5, co * 0.7); c = mix(c, c * vec3(0.92, 0.98, 1.1), co * 0.6);
          c *= 1.0 + 0.06 * zo * sin(time * 3.3) + 0.08 * co * pow(abs(sin(time * 4.2)), 10.0);
          // BAD TRIP: the colors drain into blood red, the screen beats like a heart, black tendrils crawl in from the edges, veins and grain
          if (bt > 0.0) {
            float l2 = dot(c, vec3(0.299, 0.587, 0.114)), beat = pow(abs(sin(time * 2.7)), 14.0) + 0.6 * pow(abs(sin(time * 2.7 + 0.5)), 14.0);
            vec3 nm = vec3(l2 * 1.3 + 0.03, l2 * 0.3, l2 * 0.32) * (0.85 + 0.3 * beat);
            c = mix(c, nm, bt * 0.9);
            vec2 dd = (vUv - 0.5) * vec2(1.36, 1.0); float rr = length(dd), an = atan(dd.y, dd.x);
            float tend = 0.06 * sin(an * 7.0 + time * 0.9) + 0.04 * sin(an * 17.0 - time * 1.7) + 0.025 * sin(an * 31.0 + time * 3.1) + 0.02 * sin(an * 53.0 - time * 0.6);
            float edge = smoothstep(0.66 - 0.2 * bt - 0.03 * beat, 0.8, rr + tend * bt);
            c += vec3(0.55, 0.0, 0.03) * smoothstep(0.0, 0.45, edge) * (1.0 - smoothstep(0.45, 1.0, edge)) * bt * 0.7;
            c = mix(c, vec3(0.015, 0.0, 0.0), edge * bt);
            float v = abs(sin(vUv.x * 31.0 + sin(vUv.y * 13.0 + time * 0.2) * 3.0) * sin(vUv.y * 27.0 + cos(vUv.x * 11.0 - time * 0.15) * 3.0));
            c = mix(c, c * vec3(0.45, 0.04, 0.05), smoothstep(0.07, 0.0, v) * bt * 0.55 * smoothstep(0.2, 0.55, rr));
            float gr = fract(sin(dot(vUv * vec2(1013.0, 787.0) + fract(time * 7.0), vec2(12.9898, 78.233))) * 43758.5453);
            c += (gr - 0.5) * 0.09 * bt;
          }
          gl_FragColor = vec4(max(c, 0.0), 1.0);
        }` });
    this.trip.enabled = false; this.comp.addPass(this.trip);
    this.comp.addPass(this.grade = new ShaderPass(lookPass()));
    addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat) { this.tiltOn = !this.tiltOn; (window as any).game?.ui?.toast(this.tiltOn ? 'DEPTH BLUR ON' : 'DEPTH BLUR OFF'); } });
    this.pace = new Pace(this, this.renderer, this.sun.shadow.mapSize.x); this.ok = true;
  }

  // ---------------- size ----------------
  quality = 1; aoOn = true; blurOk = true; calls = 0; pace!: Pace; private lastR = 0;
  size(w: number, h: number) {
    const s = Math.min(1, (GFX === 'cur' ? 1700 : 2600) / w) * this.quality; const W = Math.round(w * s), H = Math.round(h * s);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.renderer.setPixelRatio(1); this.renderer.setSize(W, H, false); this.comp.setSize(W, H); this.tx.uniforms.amt.value = 2.4 / W; this.ty.uniforms.amt.value = 2.4 / H; }
  }

  // ---------------- world ----------------
  setWorld(world: any) {
    if (world === this.curWorld) return; for (const q of this.nb) this.scene.remove(q.w3.group);
    if (this.w3) this.scene.remove(this.w3.group);
    this.w3 = this.raised(world); this.curWorld = world; this.place(this.w3, 0, 0);
    for (const v of this.vinsts.values()) { this.scene.remove(v.g); freeGroup(v.g); } this.vinsts.clear(); this.nb.length = 0; this.area = null;
  }
  // ---------------- one city: the areas around this one stand next to it (near.ts) ----------------
  /** the areas next door that are standing: ox, oz = where their corner is, seen from the corner of this one */
  nb: { n: any; w3: W3; ox: number; oz: number; X: number; Y: number }[] = []; rim: any = null; private rimIt: Generator<void, any> | null = null;
  /** areas that are half built: whichever is nearest goes on, and none of them loses what it had */
  private sites = new Map<any, Generator<void, W3>>();
  /** finished areas whose shaders and pictures are still on their way to the graphics card: they're shown when that's done */
  private prep: { g: any; objs: any[]; tex: any[]; progs: Set<any>; big: any }[] = [];
  /** the area under a spot of this street, if it isn't this one */
  private area: any = null;
  /** ready to be seen: built now if it isn't yet, and never thrown away while it's in use */
  private raised(world: any): W3 {
    let w3 = this.worlds.get(world); if (w3) { this.worlds.delete(world); this.worlds.set(world, w3); return w3; }
    const it = this.sites.get(world) || this.raise(world); this.sites.delete(world); for (;;) { const q = it.next(); if (q.done) { w3 = q.value; break; } }
    this.keep(world, w3!); this.warm(w3!.group, true); return w3!;
  }
  private raise(world: any) { return raiseWorld3D(world, { statue: (pose?: number, mat?: any) => this.statue(pose, mat) }); }
  /** Ask for every shader and picture of something before anybody sees it. A shader takes the graphics card's driver a tenth of a second or more: done in the
   *  background nobody notices, done when it's first drawn the game stands still. now = it's about to be seen (behind the black): ask for everything at once */
  private warm(g: any, now = false) {
    const objs: any[] = [], had = new Set<string>(), tex = new Set<any>();
    g.traverse((o: any) => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; for (const m of [].concat(o.material || []) as any[]) { for (const k of TEX_KEYS) { const t = m[k]; if (t && t.isTexture && t.image) tex.add(t); }
      const k = m.uuid + '|' + Object.keys(o.geometry?.attributes || {}).join() + (o.isInstancedMesh ? '*' : '') + (o.instanceColor ? 'c' : '') + (o.isSkinnedMesh ? 's' : '') + (o.receiveShadow ? 'r' : ''); if (!had.has(k)) { had.add(k); objs.push(o); break; } } });
    const big = now ? null : [...tex].find(t => t.userData.parts) || null; if (big) tex.delete(big); const q = { g, objs, tex: [...tex], progs: new Set<any>(), big }; if (big) big.source.dataReady = false; g.userData.cold = !now; this.prep.push(q); if (now) { while (q.objs.length) this.shaders(q, 1e9); this.prep.pop(); }
  }
  /** the ground picture of an area, some of its pieces at a time. In one go it holds up the graphics card for a fifth of a second. True = all there */
  private ground(q: { big: any }, left: () => number, px: number): number {
    const r = this.renderer as any, gl = r.getContext() as WebGL2RenderingContext, t = q.big, P = t.userData.parts as number[][], c = t.image as HTMLCanvasElement, U = c.width / t.userData.w, n0 = px;
    if (!t.source.dataReady && !t.userData.room) { t.userData.room = true; r.initTexture(t); if (left() < 2) return n0 - px; }   // (first only the room for it)
    const id = r.properties.get(t).__webglTexture; if (!id) { t.source.dataReady = true; t.needsUpdate = true; q.big = null; return 0; }
    const on = () => { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, id); }; on();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    while (P.length && px > 0 && left() > 0.4) { const [x, y, w, h] = P.pop()!, X = Math.round(x * U), Y = Math.round(y * U), W = Math.min(c.width - X, Math.round(w * U)), H = Math.min(c.height - Y, Math.round(h * U)); const s = this.scrap ||= document.createElement('canvas'), k = s.getContext('2d', { willReadFrequently: true })!; if (s.width !== W || s.height !== H) { s.width = W; s.height = H; } k.globalCompositeOperation = 'copy'; k.drawImage(c, X, Y, W, H, 0, 0, W, H); gl.texSubImage2D(gl.TEXTURE_2D, 0, X, c.height - Y - H, gl.RGBA, gl.UNSIGNED_BYTE, s); px -= W * H; }
    if (!P.length) { gl.generateMipmap(gl.TEXTURE_2D); t.source.dataReady = true; q.big = null; letGo(t); } return n0 - px;
  }
  private faced = false; private scrap: HTMLCanvasElement | null = null;
  /** it's right in front of you and not all there yet: the rest now */
  private hurry(g: any) { const q = this.prep.find(p => p.g === g); if (!q) return; while (q.big) this.ground(q, () => 9, 1e9); while (q.objs.length) this.shaders(q, 1e9); this.prep.splice(this.prep.indexOf(q), 1); g.userData.cold = false; }
  /** people and cars share a handful of shaders: one of each kind is made once, asked for, and thrown away again, before you meet the first real one. People also in the
   *  see-through version they get when they fade away */
  private cast: (() => void)[] | null = null;
  private rehearse() {
    const man = (k: string) => () => { const l = (LOOKS as any)[k]; if (!l) return; const c = makeChar(lookToCast(l, k)); this.warm(c.root, true); if (k === 'player') { const g = new THREE.Group(), b = new THREE.SphereGeometry(0.1, 6, 4); for (const m of c.mats) g.add(new THREE.Mesh(b, m)); this.warm(g, true); } /* (the same stuff on a loose piece, a hand say) */ for (const m of c.mats) if (!m.transparent) m.transparent = true; this.warm(c.root, true); freeModel(c.root); }, car = (mk: () => any) => () => { const v = mk(); this.warm(v.g, true); freeGroup(v.g); };
    return [() => this.faceCanvas((LOOKS as any).player, 'warm'), car(() => makeCar3D('#c83030', { seed: 1 })), car(() => makeCar3D('#f4f4f2', { police: true, seed: 2 })), car(() => makeCar3D('#d0282a', { sport: true, seed: 3 })), car(() => makeCar3D('#f2c230', { taxi: true, seed: 4 })), car(() => makeBike3D('#1e1e1e', 'bike', true)), car(() => makeBike3D('#d83a3a', 'scooter', false, true)),
      ...['player', 'cop', 'thug', 'student', 'paris', 'grandma', 'badluck', 'mtnfox', 'gator', 'madhippy'].map(man)].reverse();
  }
  /** the shaders of a few of its things; it asks the driver and doesn't wait */
  private stage: any = null;
  private shaders(q: { objs: any[]; progs: Set<any> }, ms: number) {
    const r = this.renderer as any, S = this.scene, t0 = performance.now(), was = r.getRenderTarget(), P = r.info.programs as any[], lights = S.children.filter((o: any) => o.isLight && o.visible) as any[];
    const st = this.stage ||= new THREE.Scene(); st.fog = S.fog; st.environment = S.environment; st.traverseVisible = (f: any) => { for (const l of lights) f(l); };   // (the lights and the air of the real one, without walking through everything in it)
    r.setRenderTarget(this.comp.renderTarget1); try { do { const o = q.objs.pop(); if (!o) break; const n = P.length, kids = o.children; o.children = []; try { r.compile(o, this.cam, st); } finally { o.children = kids; } for (let i = n; i < P.length; i++) q.progs.add(P[i]); } while (performance.now() - t0 < ms); } catch (e) { q.objs.length = 0; console.error(e); } r.setRenderTarget(was); this.hold();
  }
  /** a shader once made stays: thrown away with its area it would have to be made again when you come back */
  private held = new WeakSet<any>(); private hold() { for (const p of this.renderer.info.programs as any[]) if (!this.held.has(p)) { this.held.add(p); p.usedTimes++; } }
  private keep(world: any, w3: W3) {
    const g = w3.group; g.traverse((o: any) => { o.updateMatrix(); o.matrixAutoUpdate = false; if (o.isMesh) shadowKind(o); }); g.userData.frozen = true; this.worlds.set(world, w3);
    const q = w3 as any; q.el0 = w3.el; w3.el = (x: number, z: number) => { if (!this.nb.length || (x >= 0 && z >= 0 && x < w3.w && z < w3.h) || w3 !== this.w3) return q.el0(x, z); for (const n of this.nb) { const X = x - n.ox, Z = z - n.oz; if (X >= 0 && Z >= 0 && X < n.w3.w && Z < n.w3.h) return (n.w3 as any).el0(X, Z); } return q.el0(x, z); };
    // whatever hasn't been needed for longest gives its memory on the graphics card back (anything it shares with the others is simply sent up again when it's next drawn)
    const game = (window as any).game, use = new Set([world, game?.world, ...((game as any)?.near || []).map((n: any) => n.w), ...((game as any)?.soon || []).map((n: any) => n.w)]);
    for (const [old, ow] of this.worlds) { if (this.worlds.size <= 6) break; if (use.has(old) || old === this.curWorld) continue; this.worlds.delete(old); this.prep = this.prep.filter(q => q.g !== ow.group); this.scene.remove(ow.group); freeGroup(ow.group); }
  }
  /** put a finished area where it belongs. Everything in it stands still, so this is all there is to do */
  private place(w3: W3, ox: number, oz: number) { const g = w3.group; if (g.parent !== this.scene) this.scene.add(g); if (g.position.x === ox && g.position.z === oz && g.userData.put) return; g.userData.put = true; g.position.set(ox, 0, oz); g.updateMatrix(); g.updateMatrixWorld(true); for (const c of w3.trees) { c.userData.px = undefined; c.userData.fw = undefined; } (w3 as any).lampsAt = null; }
  /** the areas around you: what's near enough is shown, what's coming up is built a few milliseconds at a time */
  syncNear(game: any) {
    const L = (game.near || []) as any[], P = (game.soon || []) as any[], cur = this.w3!, dark = game.fade >= 0.9 || this.frameNo < 3 || game.scene === 'title', city = !!(game.world.beyond) && !cur.indoor;
    const t0 = performance.now(), B = this.pace.cpu > 9 ? 3.2 : 6, left = () => B - (performance.now() - t0);   // (a fast processor gets more of it done, so nothing has to be finished in a hurry)
    this.cast ||= this.rehearse(); if (this.cast.length) this.cast.pop()!();   // (in the first moments: the title, the first black)
    if (!city) { for (const q of this.nb) this.scene.remove(q.w3.group); this.nb.length = 0; if (this.rim) this.rim.group.visible = false; return; }
    // the hills and houses round the city
    if (!this.rim) { const C = (window as any).__near.city(game.maps); const it = this.rimIt ||= raiseRim(C.l, C.W, C.H, game.maps); for (;;) { const q = it.next(); if (q.done) { this.rim = q.value; this.rim.group.traverse((o: any) => { o.updateMatrix(); o.matrixAutoUpdate = false; if (o.isMesh) shadowKind(o); }); this.warm(this.rim.group, dark); this.scene.add(this.rim.group); this.rimIt = null; break; } if (!dark && left() < 0) break; } }
    if (this.rim) { const C = (window as any).__near.city(game.maps), me = C.l.get(game.save.map), g = this.rim.group; g.visible = !!me && !g.userData.cold; if (me && (g.position.x !== -me.x * S_T || g.position.z !== -me.y * S_T || !g.userData.put)) { g.userData.put = true; g.position.set(-me.x * S_T, 0, -me.y * S_T); g.updateMatrix(); g.updateMatrixWorld(true); } }
    // its pictures go up to the graphics card before anybody sees it. What stands goes first: otherwise the next site takes all the time and this has to be done in one go when you're there
    let px = 4e5; for (const q of [...this.prep]) {   // (no more than this many dots a frame: the card has to take them in as well)
      if (q.objs.length && left() > 0.3) this.shaders(q, Math.max(0.3, left()));
      while (q.tex.length && px > 0 && left() > 0.6) { const t = q.tex.pop(), im = t.image; if ((this.renderer as any).properties.get(t).__version === t.version) continue; px -= (im.width || 1) * (im.height || 1) * (im.depth || 1); try { this.renderer.initTexture(t); } catch { /* it goes up when it's drawn */ } }
      if (q.big && !q.tex.length && px > 0 && left() > 0.6) px -= this.ground(q, left, px);
      if (!q.objs.length && !q.tex.length && !q.big && [...q.progs].every((p: any) => p.isReady())) { q.g.userData.cold = false; this.prep.splice(this.prep.indexOf(q), 1); } }
    // the next site: the nearest one that isn't standing
    if (this.rim) { const all = [...L, ...P], miss = all.filter(n => !this.worlds.has(n.w)).sort((a, b) => a.d - b.d);
      for (const w of this.sites.keys()) if (!miss.some(n => n.w === w)) this.sites.delete(w);
      for (const n of miss) { const need = dark ? L.includes(n) : n.d < 11; if (need) { this.raised(n.w); continue; } if (left() < 0.4 || (dark && !L.includes(n))) break; const it = this.sites.get(n.w) || this.raise(n.w); this.sites.set(n.w, it);
        for (;;) { const q = it.next(); if (q.done) { this.sites.delete(n.w); this.keep(n.w, q.value); this.warm(q.value.group); break; } if (left() < 0) break; } } }
    const was = this.nb.slice(); this.nb.length = 0; for (const n of L) { const w3 = this.worlds.get(n.w); if (!w3) continue; if (w3.group.userData.cold) { if (n.d > 11 && !dark) continue; this.hurry(w3.group); } const o = was.find(q => q.w3 === w3) || { n, w3, ox: 0, oz: 0, X: 0, Y: 0 }; o.n = n; o.ox = n.dx * S_T; o.oz = n.dy * S_T; o.X = n.dx * 16; o.Y = n.dy * 16; this.place(w3, o.ox, o.oz); this.nb.push(o); }
    for (const q of was) if (!this.nb.some(o => o.w3 === q.w3) && q.w3 !== cur) this.scene.remove(q.w3.group);
  }
  /** over the border: every number is counted from another corner now. Nothing on the screen moves */
  cross(old: any, world: any, dx: number, dy: number) {
    if (!this.ok || this.curWorld !== old) return; const w3 = this.raised(world), X = dx * S_T, Z = dy * S_T, sh = (o: any) => { if (!o) return; o.position.x -= X; o.position.z -= Z; };
    const keep = new Set<any>([this.sun, this.sun.target, this.hemi, this.rim?.group, ...[...this.worlds.values()].map(w => w.group)]); for (const o of this.scene.children) if (!keep.has(o)) { sh(o); if (!o.matrixAutoUpdate) o.updateMatrix(); }
    for (const it of this.insts.values()) { it.x -= X; it.z -= Z; const q = it as any; if (q.ox !== undefined) { q.ox -= X; q.oz -= Z; } it.k.cloak?.shift?.(X, Z); }
    this.target.x -= X; this.target.z -= Z; this.talkP.x -= X; this.talkP.z -= Z; const m = (window as any).__morph; if (m && m.t > 0 && m.map === old.def.id) m.map = world.def.id;
    this.w3 = w3; this.curWorld = world; this.nb.length = 0; this.place(w3, 0, 0); (this as any).looseWorld = world; this.syncNear((window as any).game);
  }
  /** everything that stands, and where: this area first */
  private views(): { w3: W3; ox: number; oz: number }[] { return [{ w3: this.w3!, ox: 0, oz: 0 }, ...this.nb]; }
  statue(pose = -1, mat?: any) { const k = makeChar({ ...CAST3D.marmito, raw: 1, cap: null, hairStyle: 'curly', hair: '#ece8df', skin: '#ece8df', top: { kind: 'tee', color: '#ece8df' }, pants: '#ece8df', shoe: '#ece8df', sole: '#ece8df', beard: '#ece8df', freckles: false, iris: '#d8d4cc' }); const sm = mat || new THREE.MeshStandardMaterial({ color: 0xece8df, roughness: 0.35 }); k.root.traverse((o: any) => { if (o.isMesh) o.material = sm; });
    if (pose === 1) { k.shoulders[1].rotation.x = -1.2; k.shoulders[0].rotation.x = 1.3; k.elbows[0].rotation.x = 0.8; k.hips[0].rotation.x = 0.9; k.knees[0].rotation.x = -1.0; k.hips[1].rotation.x = -0.4; k.spine.rotation.x = 0.15; }
    else if (pose === 2) { k.shoulders[1].rotation.x = 1.9; k.elbows[1].rotation.x = 2.4; k.shoulders[1].rotation.z = 0.35; k.neck.rotation.x = 0.35; k.spine.rotation.x = 0.25; k.shoulders[0].rotation.x = 0.5; k.elbows[0].rotation.x = 1.2; }
    else { k.shoulders[1].rotation.x = 2.6; k.shoulders[0].rotation.z = -0.3; }
    k.root.rotation.y = pose >= 0 ? -Math.PI / 2 : Math.PI; return k.root; }

  // ---------------- characters ----------------
  charFor(owner: any, look: any, id: string): Inst {
    let it = this.insts.get(owner);
    if (it && it.look !== look) { this.release(owner, it); it = undefined; }
    if (!it) {
      const key = id + '|' + (look.skin + look.shirt + look.hair + look.style + (look.jacket || '') + (look.kind || '') + (look.beast || '') + (look.gearKey || ''));
      const free = this.pool.get(key);
      if (free && free.length) this.spare--;
      it = free && free.length ? free.pop()! : { k: makeChar(lookToCast(look, id)), A: newAnim(), look, x: NaN, z: NaN, yaw: 0, seen: 0, key };
      it.look = look; it.x = NaN; this.scene.add(it.k.root); this.insts.set(owner, it);
      if (!it.blob) it.blob = new THREE.Mesh(BLOB_GEO, BLOB_MAT); it.blob.renderOrder = 1; this.scene.add(it.blob);
    }
    it.seen = this.frameNo; it.k.root.visible = true;
    return it;
  }
  release(owner: any, it: Inst) { { const q = it as any; if (q.halo) { this.scene.remove(q.halo); q.halo.material.dispose(); q.halo = undefined; } if (it.weapon && it.weapon !== 'fist0') this.weapon(it, 'fist'); if (q.slung) { q.slung.g.parent?.remove(q.slung.g); q.slung = null; } if (q.sway) { q.sway = 0; it.k.root.rotation.z = it.k.root.rotation.x = 0; } } it.k.root.parent?.remove(it.k.root); if (it.blob) this.scene.remove(it.blob); this.insts.delete(owner); this.setFade(it, 1); this.setFlash(it, 0);
    const l = this.pool.get(it.key) || []; this.pool.delete(it.key); this.pool.set(it.key, l); if (l.length < 4) { l.push(it); this.spare++; } else freeModel(it.k.root);
    while (this.spare > 56) { const [k, q] = this.pool.entries().next().value!; const o = q.shift(); if (o) { freeModel(o.k.root); this.spare--; } if (!q.length) this.pool.delete(k); }   // whoever hasn't been seen for longest gives his memory back
  }
  spare = 0;
  setFlash(it: Inst, f: number) { for (const m of it.k.mats) if (m.emissive) { const u = m.userData; if (!u.glow0) u.glow0 = [m.emissive.clone(), m.emissiveIntensity]; if (f > 0) { m.emissive.copy(u.glow0[0]).multiplyScalar(u.glow0[1]).addScalar(f); m.emissiveIntensity = 1; } else { m.emissive.copy(u.glow0[0]); m.emissiveIntensity = u.glow0[1]; } } }   // eyes and gold keep their own shine after a hit
  setFade(it: Inst, a: number) { const tr = a < 0.99; if (!tr && !it.fadeMats) return; for (const m of it.k.mats) { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = a; } it.fadeMats = tr; }
  /** place + animate one person. pos in game pixels (feet), yaw target, mode */
  drive(it: Inst, px: number, py: number, yaw: number, dt: number, mode?: string, jump = -1, jumpH = 0, base = 0) {
    const x = px * S_P, z = py * S_P;
    if (isNaN(it.x)) { it.x = x; it.z = z; it.yaw = yaw; }
    const d = Math.hypot(x - it.x, z - it.z), sp = dt > 0 ? d / dt : 0;
    if (jump >= 0 && !mode) mode = 'idle';
    const A = it.A;
    if (!mode) mode = sp > 8 ? 'run' : sp > 0.4 ? 'walk' : 'idle';
    if (A.mode !== mode) { A.mode = mode; A.t = 0; }
    A.phase += d / (mode === 'run' ? 1.5 : 1.05) * Math.PI;
    A.jump = jump;
    it.x = x; it.z = z;
    it.yaw += wrapA(yaw - it.yaw) * Math.min(1, dt * 14);
    const g0 = this.w3 ? this.w3.el(x, z) : 0; it.el = it.el === undefined ? g0 : it.el + (g0 - it.el) * Math.min(1, dt * 18);
    (it as any).zb = base; base += it.el;
    const jy = (jump >= 0 ? 4 * jumpH * jump * (1 - jump) : 0) + base;
    it.k.root.position.set(x, jy, z);
    if (it.blob) { it.blob.position.set(x, 0.03 + base, z); const k = 1 / (1 + jy * 0.6); it.blob.scale.set(k * ((it.k as any).bs || (it.k.kind === 'dog' ? 0.6 : 1)), 1, k * ((it.k as any).bs ? (it.k as any).bs * 1.15 : it.k.kind === 'dog' ? 0.8 : 1)); it.blob.visible = A.mode !== 'down'; (it.blob.material as any).opacity = 1; }
    it.k.root.rotation.y = it.yaw;
    animate(it.k, A, dt);
  }

  ring: THREE.Mesh | null = null;
  fx!: Fx; sky: FilmSky | null = null;
  /** the colour of what he kicks up: dust, wet asphalt, grass */
  private kick(world: any, x: number, y: number) { const t = world.def.indoor ? '' : world.tile(Math.floor(x / 16), Math.floor(y / 16)); return t === 'r' ? 0xb4b6be : t === '.' || t === '"' ? 0x8f9a62 : t === 'd' ? 0xa88a62 : 0x9c907e; }
  private seen(it: any, dt: number) { const vx = it.x - (it.ox ?? it.x), vz = it.z - (it.oz ?? it.z), l = Math.hypot(vx, vz); it.ox = it.x; it.oz = it.z; it.sp = (it.sp || 0) + ((l / Math.max(dt, 0.004)) - (it.sp || 0)) * Math.min(1, dt * 14); return { vx: l ? vx / l : 0, vz: l ? vz / l : 0, speed: Math.min(12, it.sp) }; }
  elves: any = null;
  morph: any = new Morph(); morphK = 0;
  trip!: ShaderPass; tripT = 0;
  // ---------------- changing shape, digging, stomping, carrying fire ----------------
  digK = 0; mound: THREE.Mesh | null = null;
  shapeFx(game: any, it: Inst, dt: number, z: number) {
    const y0 = (it.el || 0) + z, R = Math.random, V = (x: number, y: number, q: number) => new THREE.Vector3(x, y, q), m = game.morphFx, q = game.quakeFx;
    this.digK += ((game.digging ? 1 : 0) - this.digK) * Math.min(1, dt * 9); if (this.digK > 0.01 && (it.k as any).beast === 'mole') { it.k.root.position.y -= this.digK * 0.2; if (!this.mound) { this.mound = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 14), new THREE.MeshStandardMaterial({ color: '#6e5035', roughness: 1 })); this.mound.receiveShadow = true; this.scene.add(this.mound); } this.mound.visible = true; this.mound.position.set(it.x, y0 + 0.02, it.z); this.mound.scale.set(0.6 * this.digK, 0.17 * this.digK, 0.6 * this.digK); this.mound.rotation.y = it.x + it.z; it.k.root.position.y += this.digK * 0.05 * Math.sin(performance.now() / 60); if (it.blob) it.blob.visible = this.digK < 0.5; if (game.player.gait && R() < dt * 34) this.puff(V(it.x + (R() - 0.5) * 0.9, y0 + 0.12, it.z + (R() - 0.5) * 0.8), [0x6a4a2e, 0x8a6a44, 0x55391f][Math.floor(R() * 3)], 0.16 + R() * 0.24, 0.7 + R() * 0.5, V((R() - 0.5) * 1.6, 1.2 + R(), (R() - 0.5) * 1.6), false, 0.85); } else { if (it.blob) it.blob.visible = true; if (this.mound) this.mound.visible = false; }
    if (m && m.t === 0) { m.t = 1; const c = new THREE.Color(m.c).getHex(); for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, r = 0.25 + R() * 0.5; this.puff(V(it.x + Math.cos(a) * r, y0 + 0.2 + R() * 1.3, it.z + Math.sin(a) * r), i % 3 ? c : 0xffffff, 0.16 + R() * 0.3, 0.5 + R() * 0.6, V(Math.cos(a) * (1 + R() * 1.6), 0.5 + R() * 1.4, Math.sin(a) * (1 + R() * 1.6)), i % 2 === 0, i % 2 ? 0.55 : 0.9); } }
    if (q && q.t === 0) { q.t = 1; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, s = q.r * S_P * (1.7 + R() * 0.5); this.puff(V(q.x * S_P + Math.cos(a) * 0.5, y0 + 0.15, q.y * S_P + Math.sin(a) * 0.5), 0xb8a888, 0.3 + R() * 0.35, 0.6 + R() * 0.3, V(Math.cos(a) * s, 0.4 + R() * 0.5, Math.sin(a) * s), false, 0.6); } }
    if (game.flameT > 0 && R() < dt * 40) this.puff(V(it.x + (R() - 0.5) * 0.2 + 0.25, y0 + 1.5 + R() * 0.2, it.z + (R() - 0.5) * 0.2), [0xff7a1a, 0xffc040, 0xff4a10][Math.floor(R() * 3)], 0.2 + R() * 0.2, 0.45, V((R() - 0.5) * 0.4, 1.5, (R() - 0.5) * 0.4), true, 0.95);
  }
  // ---------------- smoke puffs and sparkles ----------------
  puffs: { s: THREE.Sprite; t: number; life: number; v: THREE.Vector3; grow: number; op: number }[] = [];
  puff(pos: THREE.Vector3, color: number, size: number, life: number, v: THREE.Vector3, add = false, op = 0.5) {
    const m = new THREE.SpriteMaterial({ map: softTex, color, transparent: true, depthWrite: false, opacity: op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const s = new THREE.Sprite(m); s.position.copy(pos); s.scale.setScalar(size); s.renderOrder = 5; this.scene.add(s);
    this.puffs.push({ s, t: 0, life, v, grow: add ? 0.2 : 0.9, op });
  }
  stepPuffs(dt: number) {
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i]; p.t += dt; const u = p.t / p.life;
      if (u >= 1) { this.scene.remove(p.s); p.s.material.dispose(); this.puffs.splice(i, 1); continue; }
      p.s.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt * 0.8);
      p.s.scale.multiplyScalar(1 + p.grow * dt); p.s.material.opacity = p.op * (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85);
    }
  }
  /** Marmito smoking (arm to mouth or leaning over the bong, then an exhale) and the sparkles while the Kali Zoap lasts */
  smokeFx(game: any, dt: number) {
    this.smokeOne(game, game.player, dt); if (game.scene === 'world') for (const w of [game.world, ...this.nb.map(n => n.n.w)]) for (const e of [...w.ents, ...(w === game.world ? [...(w.mates || []), ...(game.follower ? [game.follower] : [])] : [])]) if (!e.hidden && ((e.smokeT || 0) > 0 || e.act === 'smoke' || this.insts.get(e)?.A.smoke > 0)) this.smokeOne(game, e, dt);
  }
  smokeOne(game: any, p: any, dt: number) {
    const it = this.insts.get(p);
    if (!it) return;
    const st = p.smokeT || 0;
    it.A.smoke = st > 0 ? Math.min(1, (2.6 - st) / 0.35, Math.max(0, (st - 0.5) / 0.4)) : 0;
    it.A.smokeBong = !!p.smokeBong;
    it.A.climb = !!p.climbing;
    const weed = !p.smokeKind || p.smokeKind === 'zoap';
    if (!it.joint) { it.joint = new THREE.Group(); const j = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.017, 0.13, 8), new THREE.MeshStandardMaterial({ color: '#f4f0e6', roughness: 0.9 })); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), new THREE.MeshStandardMaterial({ color: '#ff6a2a', emissive: 0xff4a10, emissiveIntensity: 2.5 })); tip.position.y = -0.068; it.joint.add(j, tip); it.joint.rotation.x = Math.PI / 2; it.joint.position.set(0, -0.06, -0.04); }
    const wrist = it.k.wrists && it.k.wrists[1];
    if (wrist) { if (st > 0 && !p.smokeBong && weed) { if (it.joint.parent !== wrist) wrist.add(it.joint); } else if (it.joint.parent) it.joint.parent.remove(it.joint); }
    const head = new THREE.Vector3(); it.k.head.getWorldPosition(head);
    const high = p === game.player && game.zoapT > 0;
    if (weed && st > 0 && st < 0.75 && Math.random() < dt * 12) {
      const fwd = new THREE.Vector3(-Math.sin(it.yaw), 0, -Math.cos(it.yaw));
      const c = high ? new THREE.Color().setHSL(Math.random(), 0.7, 0.7).getHex() : 0xdcdcdc;
      this.puff(head.clone().addScaledVector(fwd, 0.12).add(new THREE.Vector3(0, -0.05, 0)), c, 0.14, 2.0, fwd.clone().multiplyScalar(0.6 + Math.random() * 0.3).add(new THREE.Vector3((Math.random() - 0.5) * 0.2, 0.35, (Math.random() - 0.5) * 0.2)), false, high ? 0.5 : 0.3);
    }
    if (weed && st > 0 && !p.smokeBong && Math.random() < dt * 3) { const tp = new THREE.Vector3(); it.joint.getWorldPosition(tp); this.puff(tp, 0xcfcfcf, 0.06, 1.6, new THREE.Vector3(0, 0.3, 0), false, 0.35); }
    if (high && game.scene === 'world' && !p.hidden && Math.random() < dt * 14) {
      const a = Math.random() * Math.PI * 2, r = 0.3 + Math.random() * 0.5;
      this.puff(new THREE.Vector3(it.x + Math.cos(a) * r, 0.2 + Math.random() * 1.6, it.z + Math.sin(a) * r), new THREE.Color().setHSL(Math.random(), 1, 0.6).getHex(), 0.09 + Math.random() * 0.08, 1.1, new THREE.Vector3(0, 0.5, 0), true, 0.9);
    }
    if (high && p.moving && Math.random() < dt * 10) this.puff(new THREE.Vector3(it.x, 0.08, it.z), new THREE.Color().setHSL((performance.now() / 1500) % 1, 1, 0.55).getHex(), 0.35, 1.4, new THREE.Vector3(0, 0.05, 0), true, 0.55);
  }

  // ---------------- per frame ----------------
  render(game: any, cx: number, cy: number) {
    if (!this.ok) return; const P = this.pace, t = performance.now(), I = this.renderer.info; if (P.box) { I.autoReset = false; I.reset(); } P.begin();
    try { this.draw(game, cx, cy); } finally { P.end(); if (P.box) { this.calls = I.render.calls; I.autoReset = true; } }
    if (this.frameNo > 30 && this.lastR) P.update((t - this.lastR) / 1000, game.save?.map || ''); this.lastR = t;
  }
  private draw(game: any, cx: number, cy: number) {
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    FILM.on = !!game.cine; this.frameNo++; this.shotTick();
    const world = game.world; this.setWorld(world); this.syncNear(game);
    const w3 = this.w3!, NB = game.cine && !(game.cine as any).street ? [] : this.nb, O = new Map<any, any>();
    this.size(game.cv.width, game.cv.height);
    const shot = game.cine?.shot3d;
    if (shot && shot.kind === 'portrait') { this.portrait(shot, game.cine, dt); return; }
    // --- people ---
    const extras = (game.follower && game.scene === 'world' && !game.drive ? [game.follower] : []).concat(game.coop ? game.coop.bodies() : []);
    const showPlayer = game.scene === 'world' && !game.player.hidden;
    const people = world.ents.filter((e: any) => !e.hidden).concat(extras.filter((e: any) => !e.hidden));
    if (showPlayer) people.push(game.player);
    for (const n of NB) for (const e of n.n.w.ents) if (!e.hidden) { people.push(e); O.set(e, n); }
    // nobody is drawn (or moved, bone by bone) who is well out of the picture; and when a street fills up, the ones you can't see yet wait their turn
    const ext = this.extents(this.dist), all = !!game.cine || !!shot; let fresh = 0;
    for (const e of people) {
      const nb = O.get(e), Ex = nb ? nb.X : 0, Ey = nb ? nb.Y : 0;
      if (e !== game.player && !all) {
        const have = this.insts.has(e), m = have ? 8 : 5, dx = Math.abs((e.px + Ex) * S_P - this.target.x), dz = (e.py + Ey) * S_P - this.target.z; if (dx > ext.halfW * 1.2 + m || dz < -ext.north - m - 2 || dz > ext.south + m) continue;
        if (!have && this.frameNo > 3 && (dx > ext.halfW * 1.15 + 1 || dz < -ext.north - 1 || dz > ext.south + 1) && ++fresh > 1) continue;
      }
      const it = this.charFor(e, e.look, e.id), ln2 = { x: 0, y: 0 };
      const j = e.jumpT > 0 ? 1 - e.jumpT / e.jumpDur : -1;
      const busyTalk = false; void busyTalk;
      if (shot && shot.kind === 'cam' && !String(e.id).startsWith('cine') && !(shot.pts || []).some((q: number[]) => Math.hypot(q[0] - e.px / 16 - 0.5, q[1] - e.py / 16 - 0.55) < 0.7) && Math.hypot(e.px * S_P - this.cam.position.x, e.py * S_P - this.cam.position.z) < 5.6) it.k.root.visible = false;   // nobody walks through the picture right in front of the lens
      const says = voice.talking && (voice.is(e.def?.name) || (e === game.player && (voice.is('MARS') || voice.is(game.coop?.myName))) || voice.is(e.voiceName));
      it.A.talk = !!(shot && shot.kind === 'face' && shot.ent === e && shot.talk) || says || (!!e.chatting && !e.moving); it.A.say = says || (shot && shot.ent === e && shot.talk) ? voice.open() : undefined;
      const zb = e.z || e.zFrom ? (e.moving ? (e.zFrom || 0) + ((e.z || 0) - (e.zFrom || 0)) * (e.fall ? Math.min(1, e.t) ** 2 : Math.min(1, e.t)) : (e.z || 0)) : 0;
      it.A.carry = e.heldChair ? 1 + (e.punchT > 0 ? Math.sin(Math.min(1, 1 - e.punchT / (e.punchD || 0.4)) * Math.PI) : 0) : 0;
      it.A.climb = !!e.climbing; it.A.climbZ = zb; it.A.swing = e.sitK > 0.3 ? swingOf(e) : undefined; it.A.sitK = e.sitK || 0; it.A.sitPose = e.sitPose || 0; it.A.sitUp = !!e.sitUp; it.A.fall = !!e.fall; it.A.crumple = e.crumple || 0;
      const roll = e.rollT > 0;
      let box: any = null; if (e.act === 'box' && !e.moving && !e.busy && !e.walk) { const u = (now / 1000 + (e.x % 7)) % 2.4; box = u < 1.08 ? { m: 'attack', t: u % 0.36, c: 1 + Math.floor(u / 0.36) } : { m: 'guard', t: u, c: 1 }; }   // shadow boxing
      if (roll) { it.A.t = e.rollDur - e.rollT; it.A.dur = e.rollDur; }
      const ln = e === game.player && game.leanCur ? game.leanCur : { x: 0, y: 0 };
      if (!w3.indoor && !(e.z > 0) && !e.sitK) { const nd = (nb ? nb.n.w : world).nudge(e.px + 8, e.py + 8.5), q = e as any; q.ndx = (q.ndx || 0) + (nd.x - (q.ndx || 0)) * Math.min(1, dt * 10); q.ndy = (q.ndy || 0) + (nd.y - (q.ndy || 0)) * Math.min(1, dt * 10); if (nd.x || nd.y || Math.abs(q.ndx) + Math.abs(q.ndy) > 0.05) { ln2.x = ln.x + q.ndx; ln2.y = ln.y + q.ndy; } else { ln2.x = ln.x; ln2.y = ln.y; } } else { ln2.x = ln.x; ln2.y = ln.y; }
      const fa = e.faceA !== undefined && e.faceDir === e.dir && !e.sitK ? e.faceA : null, dg = e.diag && e.moving ? e.diag : null, yawE = fa !== null ? Math.atan2(-Math.cos(fa), -Math.sin(fa)) : dg ? Math.atan2(-dg.dx, -dg.dy) : DIRYAW[e.dir];
      const trick = e.castT > 0 ? WEAPONS[e.arm]?.arts?.[e.castI] : '', big = trick === 'smoke' || trick === 'bloom' || trick === 'meteor';   // the tricks of a special weapon
      this.drive(it, e.px + Ex + 8 + ln2.x, e.py + Ey + 9 + ln2.y, yawE, dt, (e.yoga || (e.act === 'yoga' && !e.moving && !e.busy && !e.walk)) && !(e.hurtT > 0) ? 'yoga' : roll ? 'dodge' : e.emote && !e.moving && !(e.hurtT > 0) && !(e.punchT > 0) && !(e.sitK > 0) ? (YOGA_E[e.emote.id] ? 'yoga' : 'emote') : e.downT > 0 || e.lie ? 'down' : e.hurtT > 0 ? 'hurt' : e.kickT > 0 ? 'jkick' : e.castT > 0 ? (big ? 'emote' : 'throw') : e.punchT > 0 && !e.heldChair ? (e.armT > 0 && e.arm ? armMode(WEAPONS[e.arm]) : 'attack') : box ? box.m : e.gait === 'run' && !(e.jumpT > 0) && Math.hypot((e.px + Ex + 8 + ln2.x) * S_P - it.x, (e.py + Ey + 9 + ln2.y) * S_P - it.z) > dt * 2 ? 'run' : undefined, j, e.jumpH || 1.0, zb);
      if (e.kickT > 0) { it.A.t = e.kickD - e.kickT; it.A.dur = e.kickD; } else if (e.castT > 0) { it.A.t = e.castD - e.castT + (big && trick !== 'smoke' ? 0.35 : 0); it.A.dur = e.castD; it.A.combo = e.castI + 1; (it.A as any).emo = trick === 'smoke' ? 'blow' : 'cheer'; } else if (e.punchT > 0) { it.A.t = e.punchD - e.punchT; it.A.dur = e.punchD; it.A.combo = e.punchC || 1; } else if (e.hurtT > 0) { it.A.t = 0.35 - e.hurtT; it.A.dur = 0.35; }
      if (e.yoga || e.act === 'yoga') { it.A.combo = e.yoga || 1 + Math.floor((now / 9000 + (e.x % 3)) % 3); (it.A as any).wob = e.yoga ? e.wob || 0 : 0; }
      if (e.emote && !e.moving) { it.A.t = e.emote.t; it.A.dur = e.emote.dur; if (YOGA_E[e.emote.id]) { it.A.combo = YOGA_E[e.emote.id]; (it.A as any).wob = 0; } else (it.A as any).emo = e.emote.id; }
      if (it.k.wrists) finger(it.k, !!(e.emote && !e.moving && e.emote.id === 'finger'));
      if (box) { it.A.t = box.t; it.A.dur = 0.36; it.A.combo = box.c; }
      if (roll) { it.A.t = e.rollDur - e.rollT; }
      if (e === game.player) this.sling(it, !game.form && !game.cine && !(game.flyH > 0) && !(e.armT > 0) ? WEAPONS[gearStats(game.save.party[0]).weapon] : null, now / 1000, dt); else if (e.sling || (it as any).slung) this.sling(it, e.sling && !e.flying && !(e.armT > 0) ? WEAPONS[e.sling] : null, now / 1000, dt);
      if (e.lie) it.A.t = 1; holdProp(it, e.prop?.k); if (e.blanket || (it as any).blan) { blanket(it, e.blanket); const b = (it as any).bee; if (b && e.blanket === 'bee') { b.position.z = -0.3 - 0.012 * Math.abs(Math.sin(now / 90)); b.position.x = 0.06 + 0.05 * Math.sin(now / 900); } }
      if (e.shakeT > 0) { const k = e.shakeT; it.k.root.position.x += Math.sin(now * 0.08) * 0.07 * k; it.k.root.position.z += Math.cos(now * 0.097) * 0.05 * k; }
      if (e === game.player && game.flyH > 0) {   // flying: up in the air, arms out, a shadow far below
        const ground = it.el || 0, fy = game.flyH; it.k.root.position.y = fy + ground; it.A.fly = game.flyPose || 0; it.A.flyMove = !!e.moving || !!game.flyMove; it.A.flyFast = !!game.flyFast; it.A.flyDown = game.flyDown || 0; { const tr = wrapA(yawE - it.yaw); it.A.bank = Math.max(-0.7, Math.min(0.7, tr * 1.6)); }
        if (it.blob) { it.blob.position.y = 0.03 + ground + (e.z || 0) * 0; const k = 1 / (1 + fy * 0.25); it.blob.scale.set(k, 1, k); }
        if (!game.form && Math.random() < dt * 9) { const an = Math.random() * Math.PI * 2, r = 0.5 + Math.random() * 0.5; this.puff(new THREE.Vector3(it.x + Math.cos(an) * r, fy + ground + 0.3 + Math.random() * 1.6, it.z + Math.sin(an) * r), new THREE.Color().setHSL(Math.random(), 0.9, 0.7).getHex(), 0.12 + Math.random() * 0.1, 0.9, new THREE.Vector3(0, 0.4, 0), true, 0.8); }   // sparkles around him so you can spot him from up high
        if (game.flyTrail && Math.random() < dt * 22) this.puff(new THREE.Vector3(it.x + (Math.random() - 0.5) * 0.4, fy + ground + 0.6 + Math.random() * 0.8, it.z + (Math.random() - 0.5) * 0.4), new THREE.Color().setHSL((performance.now() / 1200 + Math.random() * 0.2) % 1, 1, 0.6).getHex(), 0.3 + Math.random() * 0.25, 1.3, new THREE.Vector3(0, -0.3, 0), true, 0.6);
        this.playerZ = fy; this.playerEl = ground;
      } else if (e.flyN) { const f = e.flyN; it.A.fly = f[0]; it.A.flyMove = !!f[1]; it.A.flyFast = !!f[2]; it.A.flyDown = f[3]; it.A.bank = Math.max(-0.7, Math.min(0.7, wrapA(yawE - it.yaw) * 1.6)); if (it.blob) { const k = 1 / (1 + zb * 0.25); it.blob.scale.set(k, 1, k); } it.airN = 1; }   // a friend up there
      else if (it.airN) { it.airN = 0; it.A.fly = 0; it.A.flyMove = it.A.flyFast = false; it.A.flyDown = 0; it.A.bank = 0; if (it.blob) it.blob.scale.set(1, 1, 1); }
      else if (e === game.player) { it.A.fly = 0; this.playerZ = (window as any).__seat?.swing !== undefined ? 0.2 : zb; this.playerEl = it.el || 0; this.shapeFx(game, it, dt, zb); }
    }
    // --- the ring where a jump from the roof would land: green on a roof, red where it'll hurt ---
    { const L = game.scene === 'world' && !game.cine && !game.busy && (game.player.z || 0) > 2.5 && !game.player.moving ? game.landing : null; let r = this.ring;
      if (!r) { r = this.ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.4, 40), new THREE.MeshBasicMaterial({ color: 0x5aff8a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.renderOrder = 4; r.position.y = -50; this.scene.add(r); }
      const m = r.material as THREE.MeshBasicMaterial; m.opacity += ((L ? 0.85 : 0) - m.opacity) * Math.min(1, dt * 12); r.visible = m.opacity > 0.03;
      if (L) { m.color.set(L.hurt ? 0xff5a4a : 0x5aff8a); const y = L.z > 0 ? L.z + 0.06 : w3.el(L.x * S_P, L.y * S_P) + 0.05, k = Math.min(1, dt * 18), far = Math.abs(r.position.y - y) > 1; r.position.x += (L.x * S_P - r.position.x) * (far ? 1 : k); r.position.z += (L.y * S_P - r.position.z) * (far ? 1 : k); r.position.y = y; r.scale.setScalar(1 + 0.08 * Math.sin(now / 160)); } }
    if (!this.fx) this.fx = new Fx(this.scene);
    for (const e of people) { const it = this.insts.get(e); if (!it) continue; const G = e === game.player && !game.form && !game.cine ? this.glowOf(game.save.party[0]) : e === game.follower ? this.glowOf(game.walker()) : (e as any).glow || null; const aw = (e as any).armT > 0 && (e as any).arm && !(e as any).heldChair && !game.cine ? WEAPONS[(e as any).arm] : null, ak = aw ? aw.mesh || aw.kind : 'fist';   // out of the bag for as long as he's hitting things
      if (G || (it as any).halo) this.shine(it, G, dt); if (G || aw || (it.weapon && it.weapon !== 'fist0')) { this.weapon(it, ak, G?.w && !e.heldChair ? G.w : null, G?.wn || 0); it.wmesh?.userData.tick?.(now / 1000, dt, this.fx); } }
    for (const e of world.ents as any[]) if (e.litT > 0 && !e.hidden) { const it = this.insts.get(e); if (it) this.fx.aura(it.x, (it.el || 0), it.z, e.lit, 26, dt); }
    game.dressTick(); ground([...((window as any).__stage?.S.ground || []), ...game.dressing()], this.scene, w3.el); if (game.dust && Math.random() < dt * 60) { const d = game.dust, x = d.x * S_P, z = d.y * S_P; this.puff(new THREE.Vector3(x + (Math.random() - 0.5) * 0.7, w3.el(x, z) + 1 + Math.random() * 0.8, z + (Math.random() - 0.5) * 0.7), [0xbfeaff, 0xffffff, 0xd8c8ff][Math.floor(Math.random() * 3)], 0.05 + Math.random() * 0.1, 1.3, new THREE.Vector3((Math.random() - 0.5) * 0.6, -0.15, (Math.random() - 0.5) * 0.6), true, 0.9); }
    this.rift(game.rift, w3, dt);
    const AIR = game.scene === 'world' ? inAir(game) : [];
    if (this.fx) this.fx.flyers(game.brawl ? game.brawl.proj : AIR.flatMap(a => a.proj), (x, y) => ({ x: x * S_P, y: w3.el(x * S_P, y * S_P), z: y * S_P }), now / 1000);
    for (const B of game.brawl ? [game.brawl] : AIR) this.fx.rings(B.floaters, (x, y) => ({ x: x * S_P, y: w3.el(x * S_P, y * S_P), z: y * S_P }));
    { if (!this.fx) this.fx = new Fx(this.scene); if (this.frameNo > 5 && !game.pause && dt > 0) for (const e of people) { const it: any = this.insts.get(e); if (!it || it.k.kind === 'dog' || e.climbing || e.sitK > 0 || e.flying) continue; const me = e === game.player, v = this.seen(it, dt), z0 = e.z || 0; this.fx.person(e, { x: it.x, y: (it.el || 0) + z0, z: it.z, jump: e.jumpT > 0 && e.jumpH > 0 ? 1 - e.jumpT / e.jumpDur : -1, h: e.jumpH || 0, phase: it.A.phase, color: this.kick(O.get(e)?.n.w || world, e.px + 8, e.py + 9), indoor: !!w3.indoor, me: me && !game.cine, from: me ? null : { x: (game.player.px + 8) * S_P, z: (game.player.py + 9) * S_P }, ...v }); } }
    for (const s of SWINGS) { const a = swingAt(s.x, s.y, s.side); if (a === null && Math.abs(s.pv.rotation.x) < 0.004) continue; s.pv.rotation.x += ((a === null ? 0 : -a) - s.pv.rotation.x) * Math.min(1, dt * (a !== null ? 40 : 2)); s.pv.updateMatrix(); s.pv.updateMatrixWorld(true); }
    // --- brawl fighters ---
    if (game.brawl) for (const b of game.brawl.bodies) {
      if (b.gone) continue;
      const it = this.charFor(b, b.look, 'brawl' + b.id);
      const wk = b.weapon?.kind || 'fist';
      let mode = 'guard', t = b.t, dur = b.dur || 0.3;
      switch (b.state) {
        case 'walk': case 'enter': mode = 'walk'; break;
        case 'attack': mode = wk === 'fist' || wk === 'knuckles' ? 'attack' : wk === 'throw' ? 'throw' : wk === 'gun' ? 'aim' : 'swing'; break;   // (a chair is swung too)
        case 'hurt': mode = 'hurt'; break; case 'down': mode = 'down'; break; case 'dodge': mode = 'dodge'; break;
        case 'special': mode = 'special'; break; case 'windup': mode = 'windup'; break; case 'aim': mode = 'aim'; break;
        case 'cast': { const id = b.weapon?.arts?.[(b.combo || 1) - 1]; mode = id === 'smoke' || id === 'bloom' || id === 'meteor' ? 'emote' : 'throw'; (it.A as any).emo = id === 'smoke' ? 'blow' : 'cheer'; if (id === 'bloom' || id === 'meteor') t += 0.35; break; }
        case 'jkick': mode = 'jkick'; break; case 'held': mode = 'held'; break; case 'thrown': mode = 'thrown'; break; case 'floor': mode = 'floor'; break;
        case 'grab': mode = (b as any).held ? ((b as any).kneeT > 0.12 ? 'knee' : 'grab') : (b as any).threw && b.t < 0.32 ? 'throw' : 'grab'; break;
      }
      if ((b as any).tripT > 0 && (b as any).alone && b.state === 'idle') { mode = 'emote'; (it.A as any).emo = 'twostep'; t = b.anim; }
      const A = it.A; if (A.mode !== mode) { A.mode = mode; A.t = 0; }
      A.t = t; A.dur = dur; A.combo = b.combo || 1; (A as any).block = b.state === 'guard';
      const pos = { x: b.x + ((b as any).ox || 0), y: b.y - 4 + ((b as any).oy || 0) };
      const fa = (b as any).ang, lay = (b as any).lay, yaw = b.state === 'down' && lay !== undefined ? Math.atan2(-Math.cos(lay), -Math.sin(lay)) : fa !== undefined && Math.cos(fa) * ({ left: -1, right: 1 }[b.dir] || 0) + Math.sin(fa) * ({ up: -1, down: 1 }[b.dir] || 0) > 0.45 ? Math.atan2(-Math.cos(fa), -Math.sin(fa)) : DIRYAW[b.dir]; if (b.state === 'walk' && (b as any).fast) mode = 'run';
      this.drive(it, pos.x, pos.y, yaw, dt, mode, b.jumpT > 0 ? 1 - b.jumpT / 0.5 : -1, b.state === 'thrown' ? 0.8 : 1.1, b.state === 'held' ? 0.22 : 0);
      it.A.t = t; it.A.dur = dur;
      { const q: any = b, sick = q.hazeT > 0 && !['down', 'floor', 'thrown'].includes(b.state) ? 1 : 0; it.sway = (it.sway || 0) + (sick - (it.sway || 0)) * Math.min(1, dt * 5); if (it.sway > 0.01) { it.k.root.rotation.z = it.sway * 0.17 * Math.sin(now / 260 + b.id); it.k.root.rotation.x = it.sway * 0.1 * Math.sin(now / 340 + b.id * 2); } else if (it.sway) { it.sway = 0; it.k.root.rotation.z = it.k.root.rotation.x = 0; } if (q.tripT > 0 && this.fx) this.fx.aura(it.x, it.el || 0, it.z, 'trip', 20, dt); }
      this.setFlash(it, b.flash > 0.05 ? 0.42 : 0);
      this.setFade(it, b.state === 'down' && b.side === 'foe' ? Math.max(0, 1 - Math.max(0, b.t - 0.6) / 0.5) : 1);
      { const pg = (b as any).pw?.glow; this.weapon(it, b.weapon?.mesh || wk, wk === 'chair' ? null : pg?.w, pg?.wn || 0); it.wmesh?.userData.tick?.(now / 1000, dt, this.fx); if (!b.gone && pg) this.shine(it, b.state === 'down' && b.side === 'foe' ? null : pg, dt); if ((b as any).litT > 0) this.fx.aura(it.x, (it as any).el || 0, it.z, (b as any).lit, 26, dt); if ((b as any).stopT > 0 && (b as any).stopK === 'moon') this.setFlash(it, 0.5); }
      if (!game.pause) { const q: any = it; this.fx.body(b, { x: it.x, y: q.el || 0, z: it.z, jump: b.jumpT > 0 ? 1 - b.jumpT / 0.5 : -1, mode, color: this.kick(world, b.x, b.y), me: b.ctl === 'p1', phase: it.A.phase, ...this.seen(it, dt) }); }
    }
    drawLoose(this, game, dt); drawDrops(this, game, dt);
    // --- vehicles ---
    const vseen = new Set();
    const night = this.night;
    const sync = (key: any, mk: () => any, x: number, y: number, ang: number, speed: number, police: boolean, siren: boolean, shake = 0) => {
      let v = this.vinsts.get(key); if (!v) { v = mk(); this.vinsts.set(key, v); this.scene.add(v.g); }
      vseen.add(key);
      const ge = this.w3!.el(x * S_P, y * S_P); v.el = v.el === undefined ? ge : v.el + (ge - v.el) * Math.min(1, dt * 12);
      const fl = this.morph.kind === 'moon' ? this.morphK : 0, ph = x * 0.01 + y * 0.013; v.g.position.set(x * S_P, v.el + fl * (0.5 + 0.22 * Math.sin(now / 900 + ph)), y * S_P); v.g.rotation.set(fl * 0.07 * Math.sin(now / 1300 + ph), -ang, fl * 0.07 * Math.cos(now / 1100 + ph));   // no gravity: the cars hover
      if (shake > 0) { v.g.position.x += Math.sin(now * 0.075) * 0.055 * shake; v.g.position.z += Math.cos(now * 0.091) * 0.045 * shake; v.g.position.y += Math.abs(Math.sin(now * 0.06)) * 0.03 * shake; }
      if (!v.blob) { v.blob = new THREE.Mesh(BLOB_GEO, BLOB_MAT); v.blob.scale.set(v.wheels.length > 2 ? 3.4 : 1.6, 1, v.wheels.length > 2 ? 1.75 : 0.8); v.blob.position.y = 0.02; v.blob.renderOrder = 1; v.g.add(v.blob); }
      for (const w of v.wheels) { const c: any = w.children[0]; if (c && c.isGroup) c.rotation.z -= speed * S_P * dt / 0.36; else w.children.forEach((q: any) => { q.rotation.z -= speed * S_P * dt * 3; }); }
      v.head.emissiveIntensity = 0.2 + night * 2.8; v.tail.emissiveIntensity = 0.6 + night * 1.6;
      if (v.beam) v.beam.material.opacity = night * 0.55;
      if (v.blue) { const on = siren && Math.floor(now / 160) % 2 === 0; v.blue.emissiveIntensity = siren ? (on ? 5 : 0.4) : 0.3; v.red.emissiveIntensity = siren ? (on ? 0.4 : 5) : 0.3; }
      return v;
    };
    const AR = [{ w: world, X: 0, Y: 0 }, ...NB.map((n: any) => ({ w: n.n.w, X: n.X, Y: n.Y }))], seeV = (x: number, y: number) => all || (Math.abs(x * S_P - this.target.x) < ext.halfW * 1.3 + 10 && y * S_P - this.target.z > -ext.north - 14 && y * S_P - this.target.z < ext.south + 10);
    for (const A of AR) for (const v of A.w.vehicles) {
      if (A.w !== world && (v === game.drive || !seeV(v.x + A.X, v.y + A.Y))) continue; const vv = sync(v, () => v.kind === 'car' ? makeCar3D(v.color, { police: v.police, sport: v.sport, taxi: v.tag === 'taxi' || v.color === '#f2c230', seed: v.seed ?? (v.tag ? 0 : v.id) }) : makeBike3D(v.color, v.kind, v.sport, v.tag === 'arman'), v.x + A.X, v.y + A.Y, v.ang, v.speed, !!v.police, !!(v.police && (v.stolen || v.pursuit)), v.shakeT);
      if (v.kind !== 'car') {
        if (v.rider) { const it = this.charFor(v, v.rider, 'rider' + v.id); if (it.k.root.parent !== vv.rider) { vv.rider.add(it.k.root); } it.k.root.position.set(0, 0, 0); it.k.root.rotation.set(0, 0, 0); it.A.mode = 'ride'; animate(it.k, it.A, dt); if (it.blob) it.blob.visible = false; }
      }
    }
    for (const A of AR) for (const c of A.w.activeCars()) {
      if (A.w !== world && !seeV(c.x + A.X, c.y + A.Y)) continue; const vv = sync(c, () => makeCar3D(c.police ? '#f4f4f2' : c.color, { police: c.police, taxi: c.color === '#f2c230', seed: c.id }), c.x + c.w / 2 + A.X, c.y + c.h / 2 + A.Y, c.ang ?? 0, c.v ?? c.speed, !!c.police, !!c.police, c.shakeT);
      // the body leans back on the gas, dips when braking and rolls out of the corner
      const g3 = vv.g, ka = Math.max(-1, Math.min(1, (c.a || 0) / 120)), da = c.turn ? Math.sign(c.turn.p1.x - c.turn.p0.x || c.turn.p1.y - c.turn.p0.y) : 0; void da;
      vv.pit = (vv.pit || 0) + (ka * 0.022 - (vv.pit || 0)) * Math.min(1, dt * 6); g3.rotation.order = 'YXZ'; g3.rotation.z = vv.pit;
      const rate = vv.pa === undefined || dt <= 0 ? 0 : wrapA((c.ang ?? 0) - vv.pa) / dt; vv.pa = c.ang ?? 0; vv.rol = (vv.rol || 0) + (Math.max(-0.05, Math.min(0.05, rate * 0.018)) - (vv.rol || 0)) * Math.min(1, dt * 6); g3.rotation.x = -vv.rol; carLights(vv, c, now);
    }
    for (const [k, v] of this.vinsts) if (!vseen.has(k)) { this.scene.remove(v.g); freeGroup(v.g); this.vinsts.delete(k); }
    for (const [owner, it] of this.insts) if (it.seen !== this.frameNo) this.release(owner, it);
    // cloaks move last, when every bone is where it belongs this frame
    for (const it of this.insts.values()) if (it.k.cloak && it.k.root.visible) { const sit = it.A.mode === 'ride' ? 0.55 : it.A.sitK || 0; it.k.cloak.tick(game.pause || (it as any).paused ? 0 : Math.min(dt, 0.1), { floor: sit > 0.3 ? it.k.pelvis.getWorldPosition(this.tmpV).y - 0.16 : (it.el || 0) + ((it as any).zb || 0), sit, wind: w3.indoor ? 0.12 : 1 }); }
    // riders that were released from the pool stay attached to bikes: fix parenting
    for (const [owner, it] of this.insts) if (owner && owner.kind && owner.kind !== 'car' && it.k.root.parent && it.k.root.parent.parent !== this.vinsts.get(owner)?.g) { /* handled by sync */ }
    // --- street furniture knocked over by cars ---
    for (const [wd, w3] of [[world, this.w3!], ...NB.map((n: any) => [n.n.w, n.w3])] as [any, W3][]) for (const [k, ang] of wd.knocked) {
      if (w3.knocked.has(k)) continue; w3.knocked.add(k);
      const o = w3.soft.get(k); if (!o) continue;
      const fx = Math.cos(ang), fz = Math.sin(ang);
      o.position.x += fx * 0.9; o.position.z += fz * 0.9;
      o.rotation.set(fz * 1.45, Math.random() * 0.6, -fx * 1.45); o.position.y = 0.15;
      o.updateMatrix(); o.updateMatrixWorld(true);
    }
    // --- rooftop stashes: hide the ones already picked up ---
    const VW = this.views(); for (const { w3 } of VW) for (const l of w3.loot) { const now = game.lootNow ? game.lootNow(l.def) : null; l.setItem(now ? now.item : null); }
    // --- animated props (lava lamp, haze) and smoke ---
    { const tt = now / 1000; for (const q of VW.slice().reverse()) { focus.x = this.target.x - q.ox; focus.z = this.target.z - q.oz; (focus as any).px = game.player.px * S_P - q.ox; (focus as any).pz = game.player.py * S_P - q.oz; for (const f of q.w3.anims) f(tt); } this.morphK = this.morph.update(this.scene, world, w3, (window as any).__morph, dt, tt); }
    windTick(now / 1000, (focus as any).px + 8 * S_P, (focus as any).pz + 9 * S_P);
    { const m = this.insts.get(game.player), k = game.scene === 'world' && !game.cine && !game.player.hidden && game.drugT?.dmt > 0 ? Math.min(1, game.drugT.dmt / 4) : 0; if (k > 0 || this.elves) { this.elves = this.elves || new Committee(this.scene); this.elves.update(k, m ? m.x : this.target.x, (m ? (m.el || 0) : 0) + this.playerZ, m ? m.z : this.target.z, now / 1000, dt); } }
    this.smokeFx(game, dt); this.stepPuffs(dt); this.fx?.step(game.pause ? 0 : dt);
    // --- wind in the trees ---
    // --- under a tree: its crown turns glassy so you can see where you're going ---
    if (game.scene !== 'title' && !game.cine) { const b = game.brawl && game.brawl.bodies.find((q: any) => q.ctl === 'p1'), hx = (b ? b.x : game.player.px + 8) * S_P, hz = (b ? b.y - 4 : game.player.py + 9) * S_P, low = !(game.flyH > 3) && !((game.player.z || 0) > 2.5);
      for (const { w3 } of VW) for (const c of w3.trees) { const u: any = c.userData; if (!u.px) { const v = c.getWorldPosition(new THREE.Vector3()); u.px = v.x; u.pz = v.z; u.k = 1; } const dx = Math.abs(hx - u.px), dz = hz - u.pz, want = low && dx < (u.fade?.[0] ?? 1.9) && dz > (u.fade?.[1] ?? -4.2) && dz < (u.fade?.[2] ?? 1.7) ? 0.24 : 1; if (Math.abs(u.k - want) < 0.01) continue; u.k += (want - u.k) * Math.min(1, dt * 7);
        c.traverse((m: any) => { if (!m.isMesh) return; if (!m.userData.own) { m.userData.solid = m.material; m.material = m.userData.own = m.material.clone(); m.material.alphaToCoverage = false; m.userData.test = m.material.alphaTest; } const f = u.k > 0.985; m.material = f ? m.userData.solid : m.userData.own; if (!f) { m.material.transparent = true; m.material.opacity = u.k; m.material.alphaTest = m.userData.test * u.k; m.material.depthWrite = false; } m.castShadow = m.userData.cast ??= m.castShadow; }); } }
    { const tt = now / 1000; for (const { w3 } of VW) for (let i = 0; i < w3.trees.length; i++) { const c = w3.trees[i]; if (c.userData.px !== undefined && (Math.abs(c.userData.px - this.target.x) > ext.halfW + 14 || Math.abs(c.userData.pz - this.target.z) > ext.north + 14)) continue; c.rotation.z = Math.sin(tt * 0.9 + i * 1.7) * 0.025; c.rotation.x = Math.cos(tt * 0.7 + i * 2.3) * 0.018; c.updateMatrix(); c.updateMatrixWorld(true); } }
    // --- light, camera, fades ---
    this.lights(game, w3);
    this.camera(game, cx, cy, dt);
    const face = shot && shot.kind === 'face' ? this.insts.get(shot.ent) : null;
    if (face) this.faceCam(face, shot, game.cine); else if (shot && shot.kind === 'cam') this.filmCam(shot, game.cine, now / 1000, dt); else { this.cineKey.intensity = 0; if (this.cam.near !== 0.5) { this.cam.near = 0.5; this.cam.fov = 26; this.cam.updateProjectionMatrix(); } }
    { const film = !!shot && !w3.indoor; if (film && !this.sky) this.sky = new FilmSky(this.scene); this.sky?.show(film, this.cam.position, Math.min(1, this.night * 1.25)); if (film) { const f = this.scene.fog as THREE.Fog; f.near = 16; f.far = 92; } }
    this.fades(dt);
    // --- shop shutter / sign ---
    for (const { w3 } of VW) if (w3.shop) { const sh = game.shopC(), key = (sh.open ? 'o' : 'c') + sh.name; if (key !== w3.shop.key) { w3.shop.key = key; w3.shop.draw(sh.open, sh.name); } }
    this.rp.camera = this.cam;
    this.rp.scene = this.scene;
    this.tx.enabled = this.ty.enabled = this.tiltOn && this.blurOk && !shot; { const wet = (game.world.def.water || game.world.def.sewer) && !shot ? 0.4 : 1, k = this.tx.uniforms.soft; k.value = this.ty.uniforms.soft.value = wet; }   // where there's water it lies at the bottom of the picture: that has to stay sharp
    { const T0 = game.tripAmts ? game.tripAmts() : { zo: 0, ls: 0, pe: 0, co: 0 }, u = this.trip.uniforms, k = Math.min(1, dt * 3); let any = 0;
      for (const key of ['zo', 'ls', 'pe', 'co', 'bt', 'dm']) { if (T0[key] === undefined) T0[key] = 0; const v = u[key].value + (T0[key] - u[key].value) * k; u[key].value = v < 0.005 && T0[key] === 0 ? 0 : v; any += u[key].value; } if (game.drugT?.dmt > 0) { u.dp.value = 1 - game.drugT.dmt / game.drugMax.dmt; u.ds.value = game.dmtSeed || 0; }
      this.trip.enabled = any > 0.002 && !face; u.time.value = now / 1000;
      u.fready.value = 0; }   // faces in the trip: switched off (too much)
    const away = this.hideAway(); this.comp.render(dt); for (const g of away) { g.visible = true; delete (g as any).updateMatrixWorld; }
  }
  private fr = new THREE.Frustum(); private fm = new THREE.Matrix4(); private fs = new THREE.Sphere(); away: THREE.Object3D[] = [];
  /** people and cars that neither show nor throw a shadow into the picture sit this frame out: no drawing, no shadow, no bones to work out */
  hideAway(): THREE.Object3D[] {
    const out = this.away; out.length = 0; this.cam.updateMatrixWorld(); this.fr.setFromProjectionMatrix(this.fm.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse)); const d = this.sunDir;
    const test = (g: THREE.Object3D, r: number, tall: number) => { if (!g.visible || g.parent !== this.scene) return; const L = Math.min(9, (tall + Math.max(0, g.position.y)) / Math.max(0.25, d.y)); this.fs.radius = r * Math.max(1, g.scale.x, g.scale.y); for (let i = 0; i <= 3; i++) { this.fs.center.copy(g.position).addScaledVector(d, -L * i / 3); this.fs.center.y += tall / 2; if (this.fr.intersectsSphere(this.fs)) return; } g.visible = false; (g as any).updateMatrixWorld = NOTHING; out.push(g); };
    for (const it of this.insts.values()) test(it.k.root, 2, 1.8); for (const v of this.vinsts.values()) test((v as any).g, 3.4, 1.5); return out;
  }

  // ---------------- cutscene close-ups ----------------
  /** a camera on rails: from one place to another, looking from one point to another, with a hand's worth of sway. It never quite stops */
  filmCam(shot: any, c: any, t: number, dt: number) {
    const u = c.t / Math.max(0.1, c.dur), s = clamp(u, 0, 1), e = 0.45 * u + 0.55 * s * s * (3 - 2 * s), a = shot.a, b = shot.b || a, un = shot.follow ? 1 : S_P * 16, L = (i: number) => (a[i] + (b[i] - a[i]) * e) * (i === 0 || i === 2 || i === 3 || i === 5 ? un : 1); let ox = 0, oz = 0;
    if (shot.follow) { const it = this.insts.get(shot.follow), q = shot.follow; ox = it ? it.x : (q.px + 8) * S_P; oz = it ? it.z : (q.py + 9) * S_P; if (!shot.o || Math.hypot(shot.o.x - ox, shot.o.z - oz) > 4) shot.o = { x: ox, z: oz }; const k = Math.min(1, dt * 5); shot.o.x += (ox - shot.o.x) * k; shot.o.z += (oz - shot.o.z) * k; ox = shot.o.x; oz = shot.o.z; }
    const h = shot.hand ?? 0.5, n = (k: number) => (Math.sin(t * 0.83 + k) + 0.5 * Math.sin(t * 1.9 + k * 2.3)) * 0.011 * h, el = this.w3!.indoor ? 0 : this.w3!.el(L(3) + ox, L(5) + oz);
    this.cam.near = 0.1; this.cam.fov = L(6); this.cam.position.set(L(0) + ox + n(1), L(1) + el + n(2), L(2) + oz + n(3)); this.cam.lookAt(L(3) + ox + n(4) * 1.6, L(4) + el + n(5) * 1.6, L(5) + oz); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    if (!this.cineKey.parent) this.scene.add(this.cineKey); this.cineKey.intensity = shot.key ?? 0; if (shot.key) this.cineKey.position.set(L(3) + ox + 1.3, L(4) + el + 1.0, L(5) + oz + 1.6);
  }
  cineKey = new THREE.PointLight(0xfff0e0, 0, 6, 1.4);
  faceCam(it: Inst, shot: any, c: any) {
    if (!this.cineKey.parent) this.scene.add(this.cineKey);
    const head = new THREE.Vector3(); it.k.head.getWorldPosition(head);
    const fwd = new THREE.Vector3(-Math.sin(it.yaw), 0, -Math.cos(it.yaw)), side = new THREE.Vector3(fwd.z, 0, -fwd.x);
    const u = Math.min(1, c.t / Math.max(0.1, c.dur)), e = u * u * (3 - 2 * u);
    const d = 2.0 - 0.4 * (0.4 * c.t / Math.max(0.1, c.dur) + 0.6 * e), sd = (shot.side ?? 0.35) * (1 - 0.25 * e), sw = performance.now() / 1000, hx = 0.008 * Math.sin(sw * 0.9), hy = 0.006 * Math.sin(sw * 1.3 + 1);
    this.cam.near = 0.1; this.cam.fov = 30;
    this.cam.position.copy(head).addScaledVector(fwd, d).addScaledVector(side, sd * d).add(new THREE.Vector3(hx, 0.02 + hy, 0));
    this.cam.lookAt(head.x + side.x * 0.08, head.y - 0.04, head.z + side.z * 0.08);
    this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    this.cineKey.position.copy(head).addScaledVector(fwd, 1.2).addScaledVector(side, 0.8).add(new THREE.Vector3(0, 0.6, 0)); this.cineKey.intensity = 3.2;
  }
  // ---------------- face portraits for dialogue boxes ----------------
  faces = new Map<string, HTMLCanvasElement>(); faceRT: THREE.WebGLRenderTarget | null = null; fscene: THREE.Scene | null = null; fcam = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  /** test picture of one character, head to toe or just the face */
  still(look: any, id: string, kind: string, yaw = -0.35, pose: any = null, raw = false, big = 1): any {
    this.faceCanvas(look, id + 'x'); const s = this.fscene!, k = makeChar(lookToCast(look, id)), A = newAnim(2); s.add(k.root); k.root.rotation.y = yaw; if (pose) Object.assign(A, pose); for (let i = 0; i < (pose ? 30 : 4); i++) { if (pose?.t !== undefined) A.t = pose.t; animate(k, A, 1 / 30); } k.cloak?.still(); if (!pose) for (const l of k.lids || []) l.rotation.x = 0; k.root.updateMatrixWorld(true);
    const h = new THREE.Vector3(); k.head.getWorldPosition(h); const cam = new THREE.PerspectiveCamera(24, kind === 'face' ? 1 : 0.56, 0.05, 30); if (kind === 'face') { cam.position.set(h.x, h.y + 0.05, h.z - 1.75); cam.lookAt(h.x, h.y - 0.05, h.z); } else { cam.position.set(0, 1.2, -4.6); cam.lookAt(0, 0.84, 0); }
    const r = this.renderer, W = (kind === 'face' ? 380 : 300) * big, H = (kind === 'face' ? 380 : 536) * big, rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace; const pc = new THREE.Color(); r.getClearColor(pc); const pa = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(raw ? 0x000000 : 0x4a5060, raw ? 0 : 1); r.clear(); r.render(s, cam); const b = new Uint8Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, b); r.setRenderTarget(null); r.setClearColor(pc, pa); s.remove(k.root); rt.dispose();
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, im = g.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(b.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); gradePortrait(im.data); g.putImageData(im, 0, 0); return raw ? c : c.toDataURL('image/jpeg', 0.92);
  }
  /** a 160px head-and-shoulders render of a character (transparent background), cached */
  faceAtlas: THREE.CanvasTexture | null = null;
  /** four faces for the LSD visions: Giorgio, Gioni, Morello, Giorgaras */
  buildFaceAtlas() {
    const L = (window as any).LOOKS || {}, c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d')!;
    ['giorgio', 'gioni', 'morello', 'giorgaras'].forEach((id, i) => { const f = this.faceCanvas(L[id], 'lsd_' + id, 256, 1.1); if (f) g.drawImage(f, (i % 2) * 256, Math.floor(i / 2) * 256, 256, 256); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.faceAtlas = t;
  }
  /** bring a small render back as pixels. The card copies it when it gets there and we look again next frame: waiting for it would hold up the whole game */
  private back: { pbo: WebGLBuffer; sync: WebGLSync; w: number; h: number; done: (b: Uint8Array) => void; n: number }[] = [];
  private fetch(rt: THREE.WebGLRenderTarget, w: number, h: number, done: (b: Uint8Array) => void) {
    const r = this.renderer, gl = r.getContext() as WebGL2RenderingContext, was = r.getRenderTarget(), pbo = gl.createBuffer()!; r.setRenderTarget(rt); r.setRenderTarget(null);   // leaving a target settles its smooth edges
    const fb = (r.properties.get(rt) as any).__webglFramebuffer; r.state.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!; gl.flush(); r.state.bindFramebuffer(gl.FRAMEBUFFER, null); r.setRenderTarget(was); this.back.push({ pbo, sync, w, h, done, n: 0 });
  }
  private fetched() {
    const q = this.back[0]; if (!q) return; const gl = this.renderer.getContext() as WebGL2RenderingContext, s = gl.clientWaitSync(q.sync, 0, 0); if (s === gl.TIMEOUT_EXPIRED && ++q.n < 600) return;
    this.back.shift(); gl.deleteSync(q.sync); const b = new Uint8Array(q.w * q.h * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, q.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, b); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(q.pbo); q.done(b);
  }

  // ---------------- small pictures of one character in many poses (the live avatar, the emote wheel): one per frame, so nothing stutters ----------------
  shotQ: any[] = []; shotC = new Map<string, HTMLCanvasElement[]>(); shotRT: THREE.WebGLRenderTarget | null = null;
  lookKey(look: any) { return (look.skin || '') + look.shirt + look.hair + look.style + (look.kind || '') + (look.beast || '') + (look.gearKey || ''); }
  shots(key: string, look: any, n: number, W: number, H: number, pose: (i: number, k: any, A: any, cam: THREE.PerspectiveCamera, head: THREE.Vector3) => void): HTMLCanvasElement[] {
    const hit = this.shotC.get(key); if (hit) return hit;
    if (this.shotC.size > 14) for (const k of [...this.shotC.keys()].slice(0, 7)) { this.shotC.delete(k); this.shotQ = this.shotQ.filter(j => j.key !== k); }
    const out: HTMLCanvasElement[] = []; this.shotC.set(key, out); this.shotQ.push({ key, look, n, W, H, pose, out, i: 0 }); return out;
  }
  shotTick() {
    if (!this.ok) return; this.fetched(); const j = this.shotQ[0]; if (!j || this.back.length > 2) return;
    if (!this.fscene) this.faceCanvas(j.look, 'warm');
    const s = this.fscene!, r = this.renderer, W = j.W, H = j.H;
    if (!j.k) { j.k = makeChar(lookToCast(j.look, 'player')); j.A = newAnim(2); j.cam = new THREE.PerspectiveCamera(24, W / H, 0.05, 30); return; }
    if (!this.shotRT || this.shotRT.width !== W || this.shotRT.height !== H) { this.shotRT?.dispose(); this.shotRT = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); this.shotRT.texture.colorSpace = THREE.SRGBColorSpace; }
    if (j.need && !j.need.every((p: any) => p.isReady())) return;
    const k = j.k, look0 = j.i === j.n - 1 ? k.root : null, head = new THREE.Vector3(); s.add(k.root); j.pose(j.i, k, j.A, j.cam, head); j.cam.updateProjectionMatrix();
    const pt = r.getRenderTarget(), pc = new THREE.Color(); r.getClearColor(pc); const pa = r.getClearAlpha(), tm = r.toneMapping;
    r.setRenderTarget(this.shotRT);
    { const P = r.info.programs as any[], n = P.length; r.compile(s, j.cam); if (P.length > n) { j.need = P.slice(n); this.hold(); r.setRenderTarget(pt); s.remove(k.root); return; } }   // (new stuff on him: its shaders first, and nobody waits for them)
    r.setClearColor(0x000000, 0); r.clear(); r.render(s, j.cam); const last = ++j.i >= j.n; if (last) { this.shotQ.shift(); j.k = null; }
    this.fetch(this.shotRT, W, H, b => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, im = g.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(b.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    gradePortrait(im.data); g.putImageData(im, 0, 0); j.out.push(c); if (last && look0) freeModel(look0); });
    r.setRenderTarget(pt); r.setClearColor(pc, pa); r.toneMapping = tm; s.remove(k.root);
  }
  emoteShots(look: any, ids: string[]) {
    return this.shots('emo|' + this.lookKey(look), look, ids.length, 200, 200, (i, k, A, cam) => {
      const id = ids[i], low = id === 'pushup' || id === 'sit' || id === 'lotus', up = ['wave', 'finger', 'point', 'laugh', 'clap', 'shrug', 'facepalm', 'salute'].includes(id); if (YOGA_E[id]) { A.mode = 'yoga'; A.combo = YOGA_E[id]; } else { A.mode = 'emote'; A.emo = id; }
      A.t = id === 'pushup' ? 0.7 : id === 'bow' ? 0.95 : id === 'wave' ? 0.52 : 1; for (let q = 0; q < 40; q++) animate(k, A, 1 / 20); A.time = 2; if (k.wrists) finger(k, id === 'finger'); if (k.lids && id !== 'facepalm') for (const l of k.lids) l.rotation.x = 0;
      k.root.rotation.y = id === 'pushup' ? 1.2 : id === 'warrior' ? 1.35 : id === 'point' ? 0.35 : -0.25; k.root.updateMatrixWorld(true);
      const y = up ? 1.32 : low ? 0.55 : id === 'tree' || id === 'cheer' ? 1.02 : 0.85, d = up ? 2.7 : low ? 3.6 : id === 'tree' || id === 'cheer' ? 5.4 : 4.6; const X = id === 'pushup' ? -0.42 : id === 'warrior' ? -0.1 : 0; cam.position.set(X, y + 0.15, -d); cam.lookAt(X, y, 0);
    });
  }
  /** the picture on the HUD, alive: he breathes, looks around and blinks, in whatever he has on */
  avatar(look: any, t: number): { a: HTMLCanvasElement | null; b: HTMLCanvasElement | null; k: number; blink: HTMLCanvasElement | null } | null {
    const j0: any = {}, N = 96, c = this.shots('av96|' + this.lookKey(look), look, N + 1, 224, 224, (i, k, A, cam, head) => {
      const f = (i % N) / N * Math.PI * 2; A.time = 2 + f / 2.1; animate(k, A, 0);
      k.root.rotation.y = -0.24 + 0.13 * Math.sin(f); if (k.neck) { k.neck.rotation.y = 0.2 * Math.sin(f + 0.7); k.neck.rotation.x = 0.045 * Math.sin(f * 2); }
      if (k.lids) for (const l of k.lids) l.rotation.x = i === N ? (k.blinkA || 1) : 0;
      k.root.updateMatrixWorld(true); if (i === 0 || !j0.v) { k.head.getWorldPosition(head); j0.v = head.clone(); } const h = j0.v, dog = k.kind === 'dog', br = 0.006 * Math.sin(f * 2);
      cam.position.set(h.x - 0.18, h.y + (dog ? 0.15 : 0.05), h.z - (dog ? 1.0 * (k.fs || 1) : 1.62)); cam.lookAt(h.x + 0.02, h.y - (dog ? 0.04 : 0.14) - br, h.z);
    });
    if (c.length < N) return c.length ? { a: c[0], b: null, k: 0, blink: null } : null;
    const p = (t * 0.15 % 1) * N, i = Math.floor(p); return { a: c[i % N], b: c[(i + 1) % N], k: p - i, blink: t % 3.7 < 0.13 && i % N < 3 ? c[N] || null : null };
  }
  faceCanvas(look: any, id: string, N = 160, wide = 1, yaw = -0.3, drop = 0): HTMLCanvasElement | null {
    if (!this.ok || !look) return null;
    const OUT = GFX === 'cur' ? N : Math.max(N, 288), SS = GFX === 'cur' ? 1 : 2; N = OUT * SS;   // cinematic: bigger, rendered at 2x and scaled down
    const key = N + ':' + wide + ':' + yaw + ':' + drop + ':' + id + '|' + (look.skin + look.shirt + look.hair + look.style + (look.kind || '') + (look.beast || '') + (look.gearKey || ''));
    const hit = this.faces.get(key); if (hit) return hit;
    if (!this.faceRT || this.faceRT.width !== N) { this.faceRT?.dispose(); this.faceRT = new THREE.WebGLRenderTarget(N, N, { samples: 4 }); this.faceRT.texture.colorSpace = THREE.SRGBColorSpace; }
    if (!this.fscene) {
      const s = this.fscene = new THREE.Scene();
      const key = new THREE.DirectionalLight(0xfff0e0, 3.2); key.position.set(1.2, 2, -3); s.add(key);
      const rim = new THREE.DirectionalLight(0xbfd4ff, 2.4); rim.position.set(-2, 1.5, 2); s.add(rim);
      s.add(new THREE.HemisphereLight(0xdde4ff, 0x4a3a40, 1.1));
      s.environment = this.envRoom; s.environmentIntensity = 0.45;
    }
    const s = this.fscene;
    const k = makeChar(lookToCast(look, id)), A = newAnim(2);
    s.add(k.root); k.root.rotation.y = yaw;
    for (let i = 0; i < 4; i++) animate(k, A, 1 / 30); k.cloak?.still();
    if (k.lids) for (const l of k.lids) l.rotation.x = 0;
    k.root.updateMatrixWorld(true);
    const head = new THREE.Vector3(); k.head.getWorldPosition(head);
    const dog = k.kind === 'dog'; if (look.x3?.cap?.tam) { wide *= 1.2; drop -= 0.07; }   // room for the hat
    this.fcam.position.set(head.x - 0.18, head.y + (dog ? 0.15 : 0.05) - drop, head.z - (dog ? 1.0 * (k.fs || 1) : 1.55) * wide); this.fcam.lookAt(head.x + 0.02, head.y - (dog ? 0.04 : 0.13) - drop, head.z);
    this.fcam.updateProjectionMatrix();
    const r = this.renderer, prevT = r.getRenderTarget(), prevC = new THREE.Color(); r.getClearColor(prevC); const prevA = r.getClearAlpha(), prevTM = r.toneMapping;
    r.setRenderTarget(this.faceRT); if (!this.faced) { this.faced = true; r.compile(this.fscene!, this.fcam || this.cam); this.hold(); } /* (the eyelids too, before the first blink) */ r.setClearColor(0x000000, 0); r.clear(); { const q = RIM.value.clone(); RIM.value.set(0.3, 0.34, 0.42); r.render(s, this.fcam); RIM.value.copy(q); }
    const paint = (buf: Uint8Array) => {
    if (this.faces.has(key)) return this.faces.get(key)!; const big = document.createElement('canvas'); big.width = big.height = N; const g = big.getContext('2d')!, img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) img.data.set(buf.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4);
    gradePortrait(img.data);
    g.putImageData(img, 0, 0);
    let c = big;
    if (SS > 1) { c = document.createElement('canvas'); c.width = c.height = OUT; const g2 = c.getContext('2d')!; g2.imageSmoothingEnabled = true; (g2 as any).imageSmoothingQuality = 'high'; g2.drawImage(big, 0, 0, OUT, OUT); }
    this.faces.set(key, c);
    return c;
    };
    const buf = new Uint8Array(N * N * 4); r.readRenderTargetPixels(this.faceRT, 0, 0, N, N, buf); const made = paint(buf);
    r.setRenderTarget(prevT); r.setClearColor(prevC, prevA); r.toneMapping = prevTM; s.remove(k.root); freeModel(k.root);
    return made;
  }
  pscene: THREE.Scene | null = null; pcam = new THREE.PerspectiveCamera(28, LW / LH, 0.1, 50); pchars = new Map<string, any>(); pbg = new Map<string, THREE.Texture>();
  portrait(shot: any, c: any, dt: number) {
    if (!this.pscene) {
      const s = this.pscene = new THREE.Scene();
      const key = new THREE.DirectionalLight(0xfff0e0, 2.8); key.position.set(1.5, 2.5, -3); s.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 2.2); rim.position.set(-2, 2, 2); rim.name = 'rim'; s.add(rim);
      s.add(new THREE.HemisphereLight(0xc8d0ff, 0x3a3040, 0.6));
      s.environment = this.envRoom; s.environmentIntensity = 0.3;
    }
    const s = this.pscene, tint = shot.tint || '#d84a3a';
    let bg = this.pbg.get(tint);
    if (!bg) { const cv = document.createElement('canvas'); cv.width = 480; cv.height = 352; const g = cv.getContext('2d')!; const gr = g.createRadialGradient(300, 150, 20, 240, 176, 330); gr.addColorStop(0, tint); gr.addColorStop(1, '#0c0a12'); g.fillStyle = gr; g.fillRect(0, 0, 480, 352); g.globalAlpha = 0.08; g.fillStyle = '#ffffff'; for (let i = -400; i < 480; i += 14) { g.beginPath(); g.moveTo(i, 352); g.lineTo(i + 352, 0); g.lineTo(i + 358, 0); g.lineTo(i + 6, 352); g.fill(); } bg = new THREE.CanvasTexture(cv); bg.colorSpace = THREE.SRGBColorSpace; this.pbg.set(tint, bg); }
    s.background = bg; (s.getObjectByName('rim') as THREE.DirectionalLight).color.set(tint);
    let pc = this.pchars.get(shot.id);
    if (!pc) { pc = { k: makeChar(lookToCast(shot.look, shot.id)), A: newAnim(3) }; this.pchars.set(shot.id, pc); }
    for (const [id, o] of this.pchars) o.k.root.visible = id === shot.id;
    if (pc.k.root.parent !== s) s.add(pc.k.root);
    const u = Math.min(1, c.t / Math.max(0.1, c.dur));
    pc.k.root.rotation.y = Math.PI * 0.12 * (1 - u) - 0.25;
    pc.A.mode = 'idle'; animate(pc.k, pc.A, dt); pc.k.cloak?.tick(dt, { wind: 0.4 });
    pc.k.root.updateMatrixWorld(true);
    const head = new THREE.Vector3(); pc.k.head.getWorldPosition(head);
    const dog = pc.k.kind === 'dog', d = dog ? (1.4 - 0.2 * u) * (pc.k.fs || 1) : 2.1 - 0.35 * u;
    this.pcam.position.set(head.x - 0.35, head.y + (dog ? 0.25 : 0.02), head.z - d); this.pcam.lookAt(head.x + 0.25, head.y - (dog ? 0.05 : 0.14), head.z);
    this.pcam.aspect = LW / LH; this.pcam.updateProjectionMatrix();
    this.rp.scene = s; this.rp.camera = this.pcam; this.tx.enabled = this.ty.enabled = false;
    { const u = this.grade.uniforms; u.glow.value.set(0, 0, 0, 0); u.ex.value = 1; u.night.value = 0; RIM.value.set(0.3, 0.34, 0.42); this.rp.plain = true; this.comp.render(dt); this.rp.plain = false; }   // a studio of its own: no street haze, no hour of the day
    this.rp.scene = this.scene; this.rp.camera = this.cam;
  }

  /** what somebody's enchanted things look like: a glowing weapon or fist, and light round the body */
  shine(it: Inst, G: { w: string | null; wn: number; b: string | null; bn: number } | null, dt: number, busy = false) {
    const q = it as any, on = !!G && (!!G.b || !!G.w); if (!on && !q.halo) return; const k = G?.b || G?.w || 'star';
    if (!q.halo) { const m = new THREE.SpriteMaterial({ map: haloTex(), transparent: true, depthWrite: false, opacity: 0 }); q.halo = new THREE.Sprite(m); q.halo.renderOrder = 3; this.scene.add(q.halo); }
    const m = q.halo.material as THREE.SpriteMaterial, n = G ? (G.b ? G.bn : G.wn * 0.4) : 0, vis = on && it.k.root.visible; m.color.setHex(GLOW[k]); m.opacity += ((vis ? 0.1 + 0.022 * n + 0.03 * Math.sin(performance.now() / 420) : 0) - m.opacity) * Math.min(1, dt * 6); q.halo.visible = m.opacity > 0.01; const s = 2.1 + 0.09 * n; q.halo.scale.set(s, s * 1.25, 1); q.halo.position.set(it.x, (it.el || 0) + it.k.root.position.y - (it.el || 0) + 1.1, it.z - 0.6);
    if (vis && G!.b && !busy) this.fx.aura(it.x, it.k.root.position.y, it.z, G!.b, 1.5 + G!.bn * 1.3, dt); if (vis && G!.w && it.k.hand) { it.k.hand.getWorldPosition(this.tmpV); this.fx.aura(this.tmpV.x, this.tmpV.y, this.tmpV.z, G!.w, 3 + G!.wn * 1.6, dt, -0.12, 0.12, 0.1); }
  }
  /** the tear in the street: a slit of light with rings turning round it */
  private tear: THREE.Group | null = null;
  rift(r: any, w3: W3, dt: number) {
    if (!r) { if (this.tear) this.tear.visible = false; return; } const now = performance.now() / 1000;
    if (!this.tear) { const G = this.tear = new THREE.Group(); [['#ff5ad6', 1.02], ['#ffffff', 0.62], ['#1a0826', 0.4]].forEach(([c, k], i) => { const q = new THREE.Shape(), K = k as number; q.moveTo(0, 1.5); q.quadraticCurveTo(0.42 * K, 0.3, 0.1 * K, 0); q.quadraticCurveTo(0.34 * K, -0.5, 0, -1.4); q.quadraticCurveTo(-0.4 * K, -0.3, -0.08 * K, 0.1); q.quadraticCurveTo(-0.36 * K, 0.6, 0, 1.5); const m = new THREE.Mesh(new THREE.ShapeGeometry(q, 14), new THREE.MeshBasicMaterial({ color: c as string, side: THREE.DoubleSide, transparent: true, opacity: i ? 1 : 0.75 })); m.position.z = i * 0.02; m.scale.y = 0.86 + 0.14 * K; G.add(m); }); for (const [i, c] of [0xff7a1a, 0x5abcff, 0xff5ad6].entries()) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.05 + i * 0.2, 0.025, 8, 60), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 })); G.add(m); } const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xff8ae8, transparent: true, opacity: 0.24, depthWrite: false })); h.scale.set(3.6, 4.4, 1); h.position.z = -0.2; G.add(h); this.scene.add(G); }
    const G = this.tear; G.visible = true; const x = (r.x * 16 + 8) * S_P, z = (r.y * 16 + 8) * S_P, y = w3.el(x, z); G.position.set(x, y + 1.75 + 0.08 * Math.sin(now * 1.6), z); G.children.forEach((m, i) => { if (i < 3) m.scale.x = 1 + 0.18 * Math.sin(now * 5 + i); else if (i < 6) m.rotation.set(1.1 + 0.4 * Math.sin(now * 0.7 + i), now * (0.9 + i * 0.3), i); }); for (const k of ['star', 'moon', 'dream']) this.fx.aura(x, y, z, k, 9, dt, 0.2, 3, 1);
  }
  private tmpV = new THREE.Vector3(); private gc = new WeakMap<object, { s: string; g: any }>();
  private glowOf(f: any) { if (!f?.ench) return null; const s = JSON.stringify([f.gear, f.ench]), c = this.gc.get(f); if (c && c.s === s) return c.g; const p = powerOf(f).glow, g = p.w || p.b ? p : null; this.gc.set(f, { s, g }); return g; }
  weapon(it: Inst, kind0: string, el: string | null = null, n = 0) {
    const kind = kind0, key = kind0 + (el || '') + n; if (it.weapon === key) return;
    if (it.wmesh) it.wmesh.parent?.remove(it.wmesh); it.wmesh = undefined; it.weapon = key;
    const m = (c: string, o: any = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
    let g: THREE.Object3D | null = null;
    if (kind === 'club') { g = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.8, 8), m('#8a5a32', { r: 0.7 })); g.position.set(0, -0.08, -0.38); g.rotation.x = Math.PI / 2; }
    else if ((ARMS as any)[kind]) g = (ARMS as any)[kind]();
    else if (WEAPON_PARTS[kind]) { g = new THREE.Group(); for (const [geo, x, y, z, rx, c, r, mt] of WEAPON_PARTS[kind]()) { const q = new THREE.Mesh(geo, m(c, { r, m: mt })); q.position.set(x, y, z); q.rotation.x = rx; g.add(q); } g.position.set(0, -0.08, 0); }
    else if (kind === 'chain') { g = new THREE.Mesh(new THREE.TorusKnotGeometry(0.08, 0.015, 40, 6, 2, 9), m('#9aa0a8', { m: 1, r: 0.3 })); g.position.set(0, -0.15, -0.1); g.scale.set(1, 3, 1); }
    else if (kind === 'knife') { g = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.25), m('#dfe6ee', { m: 1, r: 0.2 })); g.position.set(0, -0.07, -0.16); }
    else if (kind === 'bottle') { g = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.3, 10), new THREE.MeshPhysicalMaterial({ color: '#3a8a4a', roughness: 0.1, transmission: 0.5 })); g.position.set(0, -0.12, -0.12); g.rotation.x = Math.PI / 2; }
    else if (kind === 'gun') { g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.22), m('#1a1a1a', { m: 0.6 })); b.position.z = -0.12; const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), m('#1a1a1a')); h.position.set(0, -0.05, -0.02); g.add(b, h); g.position.set(0, -0.07, 0); }
    else if (kind === 'chair') { g = chairMesh('#8a5a32', false, 0.75); g.position.set(0, -0.12, -0.12); g.rotation.set(-Math.PI / 2, 0, Math.PI); }
    else if (kind === 'knuckles') { g = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12), m('#f2c94c', { m: 1, r: 0.3 })); g.position.set(0, -0.07, -0.03); }
    if (el) {   // enchanted: the metal itself glows, and there's light round it
      const c = GLOW[el], G0 = new THREE.Group(); if (g) { G0.userData.tick = g.userData.tick; g.traverse((q: any) => { if (q.isMesh && !g!.userData.tick) { q.material = q.material.clone(); if (q.material.emissive) { q.material.emissive.setHex(c); q.material.emissiveIntensity = 0.35 + 0.13 * n; } } }); G0.add(g); }
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: c, transparent: true, depthWrite: false, opacity: 0.34 + 0.045 * Math.min(8, n) })), long = ['club', 'chain', 'bat', 'golf', 'hammer', 'machete', 'nunchaku', 'knife', 'pan', 'blunt', 'sceptre', 'starcaller'].includes(kind); h.position.set(0, -0.08, long ? -0.34 : -0.02); h.scale.setScalar((long ? 0.95 : 0.5) + 0.035 * n); h.renderOrder = 5; G0.add(h); g = G0;
    }
    if (g && it.k.hand) { it.k.hand.add(g); it.wmesh = g; }
  }

  /** the two special weapons are too big for a pocket: in the street they hang across his back */
  private sling(it: any, w: any, t: number, dt: number) {
    const kind = w?.arts && (ARMS as any)[w.mesh] ? w.mesh : null; if ((it.slung?.kind || null) !== kind) { it.slung?.g.parent?.remove(it.slung.g); it.slung = null; if (kind && it.k.spine) { const g = (ARMS as any)[kind](); g.scale.setScalar(1.12); g.position.set(0, -0.4, 0); g.rotation.set(Math.PI / 2, 0, 0); const h = new THREE.Group(); h.add(g); h.rotation.z = -0.55; h.position.set(0, 0.2, (kind === 'blunt' ? 0.27 : 0.3) + (it.k.cloak ? 0.07 : 0)); it.k.spine.add(h); it.slung = { kind, g: h, w: g }; } }
    if (it.slung) it.slung.w.userData.tick(t, dt, this.scene && this.fx);
  }
  /** the light of this place at this hour (daylight.ts), handed to the lamps, the haze and the look */
  lights(game: any, w3: W3) {
    const h = game.hour, indoor = w3.indoor, t = this.target, L = indoor ? roomlight(h, w3.w > 60 && (w3 as any).mood !== 'cave', (w3 as any).mood === 'cave' ? (window as any).__psy?.beat || 0 : -1) : daylight(h), fog = this.scene.fog as THREE.Fog, o = this.rp.mOut.uniforms, g = this.grade.uniforms, md0 = (w3 as any).mood;
    WATER_SKY.value.copy(L.haze).lerp(L.sky, 0.55); WATER_DAY.value = 1 - L.night; this.sun.color.copy(L.sun); this.sun.intensity = L.si; this.hemi.color.copy(L.sky); this.hemi.groundColor.copy(L.gnd); this.hemi.intensity = L.hi; this.scene.environment = indoor || md0 === 'moon' || md0 === 'dream' ? this.envRoom : this.envSky; this.scene.environmentIntensity = L.env; this.night = L.night; const dir = this.sunDir.copy(L.dir);
    fog.color.copy(L.haze); if (indoor) fog.color.set('#0a0a0e'); let hz = L.hz, cloud = md0 && md0 !== 'forest' ? 0 : L.cloud, ex = L.ex, glow = L.glow; o.haze.value.copy(L.haze);
    // the other worlds (and a city that's busy turning into one) have their own light
    { const md = (w3 as any).mood, mk = md === 'dream' || md === 'moon' || md === 'dwarfs' ? 1 : md === 'forest' || !this.morphK ? 0 : this.morphK * 0.92, moon = mk > 0 && (md === 'moon' || (md !== 'dream' && this.morph.kind === 'moon')), c = (x: string) => new THREE.Color(x), fog = this.scene.fog as THREE.Fog, mx = (v: number, to: number) => v + (to - v) * mk;
      if (mk > 0) { const pu = 0.5 + 0.5 * Math.sin(performance.now() / 2600); this.sun.color.lerp(c(moon ? '#ffffff' : '#ffc4a4'), mk); this.sun.intensity = mx(this.sun.intensity, moon ? 3.6 : 1.9); this.hemi.color.lerp(c(moon ? '#5a6694' : '#d88cff').lerp(c(moon ? '#5a6694' : '#7ab8ff'), pu), mk); this.hemi.groundColor.lerp(c(moon ? '#2a2c3a' : '#2a8a8a'), mk); this.hemi.intensity = mx(this.hemi.intensity, moon ? 0.6 : 1.3); this.scene.environmentIntensity = mx(this.scene.environmentIntensity, 0.16); this.night = mx(this.night, moon ? 0.12 : 0.4); fog.color.lerp(c(moon ? '#05060a' : '#4a1a6a'), mk); o.haze.value.lerp(c(moon ? '#0a0c14' : '#5a2a8a'), mk); hz = mx(hz, moon ? 0 : 0.34); cloud *= 1 - mk; glow *= 1 - mk; ex = mx(ex, moon ? 1.0 : 1.12); if (md === 'moon') dir.set(-0.72, 0.58, 0.39).normalize(); if (md === 'dwarfs') { this.sun.color.set('#ffc890'); this.sun.intensity = 2.1; this.hemi.color.set('#7a90d8'); this.hemi.groundColor.set('#7a4a30'); this.hemi.intensity = 0.95; this.scene.environmentIntensity = 0.12; this.night = 0.75; fog.color.set('#0c0e18'); o.haze.value.set('#2a2c50'); hz = 0.3; ex = 1.12; dir.set(-0.54, 0.65, 0.49).normalize(); } }
      this.woodK += ((md === 'forest' ? 1 : 0) - this.woodK) * (this.woodW === w3.group || this.nb.length ? 0.02 : 1); this.woodW = w3.group; const wk = this.woodK; if (mk <= 0 && wk > 0.01) { this.hemi.color.lerp(c('#cfe8b8'), 0.4 * wk); this.hemi.groundColor.lerp(c('#4a4a2a'), 0.5 * wk); this.sun.color.lerp(c('#ffe8b0'), 0.35 * wk); } }
    const n = this.night; this.fitSun(game, w3); this.rp.sunDir.copy(dir); this.rp.mAO.uniforms.sunK.value = this.sun.intensity > 0.4 ? 1 : 0;
    RIM.value.copy(this.hemi.color).multiplyScalar(indoor ? 0.34 : 0.62 - n * 0.22);
    { const film = !!game.cine?.shot3d, far = this.cam.position.y / Math.max(0.3, -this.cam.getWorldDirection(V4).y);   // haze begins behind what you look at, however high you fly
      if (!film) { fog.near = Math.max(60, far * 1.5); fog.far = fog.near + 80; } o.hz.value.set(far + 1, film ? 0.028 : 0.075, Math.min(0.75, hz * (film ? 2.2 : Math.min(1, 26 / far) ** 2)), 0); } if (game.cine?.shot3d) o.hz.value.x = 8; o.cloud.value = game.cine?.shot3d ? 0 : cloud; o.time.value = performance.now() / 1000;
    g.ex.value = ex * (GFX === 'cur' && !indoor ? 0.84 : 1); g.night.value = n; g.glow.value.set(0.16, 0.075, 0.025, L.side > 0 ? 1 : 0); g.glow.value.x *= glow; g.glow.value.y *= glow; g.glow.value.z *= glow;
    const VW = this.views(); if (this.rim) for (const m of this.rim.winMats) m.emissiveIntensity = n * 1.25; for (const { w3 } of VW) { for (const m of w3.winMats) (m as any).emissiveIntensity = n * 1.25; if (w3.dayMats) for (const [m, k] of w3.dayMats) if (m.isMeshBasicMaterial) m.opacity = k * (1 - n) ** 2; else m.emissiveIntensity = k * (0.06 + 0.94 * (1 - n)); WATER_T.value = performance.now() / 1000 % 3600;
    for (const m of w3.glow) if ((m as any).emissive) (m as any).emissiveIntensity = Math.max((m as any).userData?.base ?? 0.4, 0.35 + n * 1.7);
    for (const p of w3.pools) (p.material as any).opacity = n * 0.5; }
    // nearest street lamps become real lights at night
    const near = VW.flatMap(q => q.ox || q.oz ? (q.w3 as any).lampsAt ||= q.w3.lamps.map((l: any) => { const c = l.clone(); c.x += q.ox; c.z += q.oz; c.hex = l.hex; c.k = l.k; c.pulse = l.pulse; return c; }) : q.w3.lamps).sort((p, q) => (p.x - t.x) ** 2 + (p.z - t.z) ** 2 - ((q.x - t.x) ** 2 + (q.z - t.z) ** 2)), edge = near[8] && (near[8] as any).hex ? Math.hypot(near[8].x - t.x, near[8].z - t.z) : 0, bt = 1 - ((window as any).__psy?.beat || 0) % 1;
    this.lampLights.forEach((l, i) => { const p = near[i]; if (p && n > 0.05) { l.position.copy(p); const q = p as any; l.color.set(q.hex || 0xffc880); l.intensity = n * 15 * (q.k ?? 1) * (1 + (q.pulse || 0) * (bt * bt - 0.35)) * (edge ? clamp((edge - Math.hypot(p.x - t.x, p.z - t.z)) / 3, 0, 1) : 1); } else l.intensity = 0; });
    this.bloom.strength = 0.14 + n * 0.3;
  }
  private woodK = 0; private woodW: any = null;
  sunDir = new THREE.Vector3(0, 1, 0); sunBox = 0; private sv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion()] as any[];
  /** the shadow map covers what the camera sees and no more: sharper shadows, and nobody three streets away is drawn into it.
   *  It moves in steps of whole dots, so that edges stand still while you walk */
  fitSun(game: any, w3: W3) {
    const [f, r, u, p] = this.sv, d = this.sunDir, sc = this.sun.shadow.camera as THREE.OrthographicCamera, t = this.target, film = !!game.cine?.shot3d, e = this.extents(this.dist), top = w3.indoor ? 3.2 : Math.min(e.camH * 0.6, 8 + this.camY);
    f.copy(d).negate(); r.crossVectors(f, V4.set(0, 1, 0)).normalize(); u.crossVectors(r, f);
    let R0 = 1e9, R1 = -1e9, U0 = 1e9, U1 = -1e9; const w = film ? 17 : e.halfW * 1.16 + 0.8, nn = film ? 24 : e.north + 1.2, ss = film ? 16 : Math.max(e.south, 4) + 0.8, y0 = film ? 0 : Math.max(0, this.camY - 7);
    for (const x of [-w, w]) for (const z of [-nn, ss]) for (const y of [y0, top]) { const q = film ? 1 : 1 - (y - this.camY) / e.camH; p.set(t.x + x * q, y, t.z + (film ? z : e.back + (z - e.back) * q));   // higher up the camera sees a smaller piece
      const a = p.dot(r), b = p.dot(u); R0 = Math.min(R0, a); R1 = Math.max(R1, a); U0 = Math.min(U0, b); U1 = Math.max(U1, b); }
    const want = Math.max(R1 - R0, U1 - U0), box = Math.min(120, Math.ceil(want / 3) * 3); if (box > this.sunBox || box < this.sunBox - 3.5 || !this.sunBox) this.sunBox = box;
    const S = this.sunBox, dot = S / this.sun.shadow.mapSize.x, a = Math.round((R0 + R1) / 2 / dot) * dot, b = Math.round((U0 + U1) / 2 / dot) * dot, far = 96;
    p.set(0, 0, 0).addScaledVector(r, a).addScaledVector(u, b); { const k = (0 - p.y) / f.y; p.addScaledVector(f, k); }   // the point on the ground in the middle of it
    this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(d, 58); this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld();
    if (sc.right !== S / 2 || sc.far !== far) { sc.left = sc.bottom = -S / 2; sc.right = sc.top = S / 2; sc.near = 1; sc.far = far; sc.updateProjectionMatrix(); }
    this.sun.shadow.radius = (w3.indoor ? 0.1 : this.night > 0.6 ? 0.07 : 0.05) * (far - 1) / S;   // how wide an edge gets per unit of distance to what throws it
  }

  /** visible ground around the look-at point for a camera distance d: half width, north and south extents */
  extents(d: number) {
    const pitch = 0.95, vH = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)), aspect = LW / LH;
    const a0 = pitch - Math.atan(vH), a1 = pitch + Math.atan(vH), camH = d * Math.sin(pitch), back = d * Math.cos(pitch);
    return { halfW: d * vH * aspect, north: camH / Math.tan(a0) - back, south: back - camH / Math.tan(Math.min(1.5, a1)), camH, back };
  }
  playerZ = 0; playerEl = 0; camY = 0; viewUp = 0;
  talkK = 0; talkS = 0; talkT = 0; talkW = 2; talkP = new THREE.Vector3(); talkO: any = null; talkHold = 0;
  camera(game: any, cx: number, cy: number, dt: number) {
    const w3 = this.w3!;
    let want = 22;
    if (game.scene === 'brawl' && game.brawl?.free_) want = 21;
    else if (game.scene === 'brawl' && game.brawl) { const br = game.brawl, aw = (br.bx1 - br.bx0) * S_P, ah = (br.by1 - br.by0) * S_P; for (let d = 16; d < 40; d += 0.5) { const e = this.extents(d); want = d; if (e.halfW * 2 >= aw + 1.5 && e.north >= ah / 2 + 1.2 && e.south >= ah / 2 + 0.6) break; } }
    else if (game.wheels) want = 25 + Math.min(1, Math.abs(game.wheels.speed) / 140) * 15;
    else if (w3.indoor && w3.w > 60) want = 23; else if (w3.indoor) { want = 19; for (let d = 17; d < 32; d += 0.5) { const e = this.extents(d); want = d; if (e.halfW * 2 >= w3.w + 1 && e.north + e.south >= w3.h + 2.5) break; } }
    else if (game.scene === 'title') want = 27;
    else if (game.flyK > 0) want = 22 + game.flyK * 25;   // flying: pull back to show the whole neighbourhood
    // some places want to be looked at: the camera steps back and up as you come close
    let vk = 0, vs = 0; if (game.scene === 'world' && !game.drive && !game.cine && !(game.flyK > 0.2)) for (const q of game.world?.def?.views || []) { const e = Math.hypot(game.player.px / 16 - q.x, game.player.py / 16 - q.y), k = clamp((q.r - e) / (q.r * 0.5), 0, 1); if (k > vk) { vk = k; vs = q.up; want += (q.d - want) * k * k * (3 - 2 * k); } }
    this.viewUp += (vk * vs - this.viewUp) * Math.min(1, dt * 1.8);
    if ((window as any).__dist) want = this.dist = (window as any).__dist;
    this.dist += (want - this.dist) * Math.min(1, dt * 1.6);
    { const fg = this.scene.fog as THREE.Fog, fk = game.scene === 'world' ? (game.flyK || 0) : 0; fg.near = 60 + fk * 45; fg.far = 140 + fk * 70; }
    if (game.scene === 'title' || Math.abs(want - this.dist) > 12) this.dist = want;
    const d = this.dist, aspect = LW / LH;
    let tx = (cx + LW / 2) * S_P, tz = (cy + LH / 2 - 6) * S_P - this.viewUp;
    const { halfW, north, south, camH, back } = this.extents(d);
    const mw = w3.w, mh = w3.h, m = w3.indoor ? 0.5 : -1.0;
    const CT = game.world.beyond && !w3.indoor ? (window as any).__near.city(game.maps) : null, me0 = CT?.l.get(game.save.map);   // the city ends somewhere; an area doesn't
    if (me0) { const x0 = -me0.x * S_T, z0 = -me0.y * S_T; tx = clamp(tx, x0 + halfW - m - 1.5, x0 + CT.W * S_T - halfW + m + 1.5); tz = clamp(tz, z0 + north - m - 2, z0 + CT.H * S_T - south + m + 1); } else tx = mw <= halfW * 2 - m * 2 ? mw / 2 : clamp(tx, halfW - m - 1.5, mw - halfW + m + 1.5);
    if (!me0) tz = mh <= north + south - m * 2 ? (mh / 2 + (north - south) / 2) : clamp(tz, north - m - 2, mh - south + m + 1);
    // up high near the edge of the map the clamp above would leave him out of the picture: he always stays in it
    if (game.scene === 'world' && !w3.indoor && !game.drive && !game.cine && this.playerZ > 0.5) { const p = game.player, x = (p.px + 8) * S_P, z = (p.py + 9) * S_P; tz = clamp(tz, z - south * 0.6, z + north * 0.28); tx = clamp(tx, x - halfW * 0.7, x + halfW * 0.7); }
    if (!this.target.lengthSq() || game.scene === 'title' || Math.hypot(tx - this.target.x, tz - this.target.z) > 30) this.target.set(tx, 0, tz);
    else { this.target.x += (tx - this.target.x) * Math.min(1, dt * 12); this.target.z += (tz - this.target.z) * Math.min(1, dt * 12); }
    // up on a roof: the camera rises with Marmito
    const me = game.scene === 'brawl' && game.brawl ? game.brawl.bodies.find((q: any) => q.ctl === 'p1') : null, up = w3.indoor || game.cine ? 0 : me ? w3.el(me.x * S_P, (me.y - 4) * S_P) : game.drive ? w3.el(game.drive.x * S_P, game.drive.y * S_P) : -1;
    const wantY = up >= 0 ? up * 0.85 : game.scene === 'world' && !w3.indoor ? this.playerZ + this.playerEl * 0.85 : 0;   // and up the hill with you
    this.camY += (wantY - this.camY) * Math.min(1, dt * 5);
    this.cam.position.set(this.target.x, camH + this.camY, this.target.z + back);
    const L = new THREE.Vector3(this.target.x, this.camY, this.target.z);
    // while people talk the camera comes down to them, close enough to see hands and what they hold; the box with the words is below
    { const st = (window as any).__stage?.S, a = game.player; let o = st?.focus && !st.focus.hidden && Math.hypot(st.focus.px - a.px, st.focus.py - a.py) < 90 ? st.focus : st?.last && st.last !== a ? st.last : st?.prev;
      const near = (q: any) => !!q && !q.hidden && Math.hypot(q.px - a.px, q.py - a.py) < 90, can = game.scene === 'world' && !game.cine && !game.drive && !game.pause && !a.hidden && !(a.z > 2.5); let on = can && game.ui.active && near(o);
     
      // between two phrases nobody is speaking for a moment. The talk isn't over: the camera stays where it is, as long as the scene is still running
      if (on) { this.talkO = o; this.talkHold = 0; } else if (can && this.talkK > 0.02 && near(this.talkO) && game.fade < 0.9) { this.talkHold += dt; if (game.ui.active || (game.busy ? this.talkHold < 4 : this.talkHold < 0.45 && !a.moving)) { o = this.talkO; on = true; } }
      if (!on) this.talkO = null; if (game.fade >= 0.9) this.talkK = this.talkT = 0;
      this.talkT = on ? this.talkT + dt : 0; const to = on && (this.talkT > 0.25 || this.talkK > 0.02) ? 1 : 0; this.talkK += (to - this.talkK) * Math.min(1, dt * (to ? 2.6 : 4)); if (this.talkK < 0.004) this.talkK = 0;
      if (on) { const x = ((a.px + o.px) / 2 + 8) * S_P, z = ((a.py + o.py) / 2 + 9) * S_P, w = Math.hypot(a.px - o.px, a.py - o.py) * S_P, y = w3.indoor ? 0 : w3.el(x, z), k = this.talkK < 0.02 ? 1 : Math.min(1, dt * 3); this.talkP.lerp(V4.set(x, y, z), k); this.talkW += (w - this.talkW) * k; const vert = w > 0.2 ? Math.abs(a.py - o.py) / Math.hypot(a.px - o.px, a.py - o.py) : 0; this.talkS += (vert * 3.1 - this.talkS) * k; }
      if (this.talkK > 0) { const e = this.talkK * this.talkK * (3 - 2 * this.talkK), p = this.talkP, D = 1 + Math.min(1.2, this.talkW * 0.12); this.cam.position.lerp(V4.set(p.x + this.talkS * D, p.y + 4.7 * D, p.z + 6.9 * D), e); L.lerp(V4.set(p.x, p.y + 0.5, p.z + 0.1), e); } }
    this.cam.lookAt(L);
    this.cam.aspect = aspect; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
  }

  fades(dt: number) {
    const w3 = this.w3!, c = this.cam.position, t = this.target;
    const gm = (window as any).game, p = gm?.player, px = p ? (p.px + 8) * S_P : t.x, pz = p ? (p.py + 9) * S_P : t.z;
    const VW = this.views(); for (const { w3 } of VW) for (const b of w3.blocks) b.want = 1;
    const g0 = (window as any).game, still = !g0 || g0.scene === 'title' || !!g0.cine;   // title/films: no see-through flicker
    const who: number[][] = [[px, pz, 1 + this.playerZ + this.playerEl]]; if (g0?.brawl) for (const b of g0.brawl.bodies) if (!b.gone && b.ctl !== 'p1' && Math.abs(b.x * S_P - px) < 9 && Math.abs(b.y * S_P - pz) < 9) who.push([b.x * S_P, (b.y - 4) * S_P, 1 + w3.el(b.x * S_P, (b.y - 4) * S_P)]);   // and whoever you're fighting
    if (!w3.indoor && !still) for (const [px, pz, y0] of who) {
      const dx = c.x - px, dy = c.y - y0, dz = c.z - pz, n = Math.hypot(dx, dy, dz), ux = dx / n, uy = dy / n, uz = dz / n;
      for (const side of [-1.2, 0, 1.2]) for (let s = 0.5; s < 40; s += 0.6) {
        const x = px + ux * s + side, y = y0 + uy * s, z = pz + uz * s; if (y > 13 + y0) break;
        for (const q of VW) { const X = x - q.ox, Z = z - q.oz; if (X < -1 || Z < -1 || X > q.w3.w + 1 || Z > q.w3.h + 1) continue; for (const b of q.w3.blocks) if (y < b.h && X > b.rect.x0 && X < b.rect.x1 && Z > b.rect.z0 && Z < b.rect.z1) b.want = 0.22; }
      }
    }
    if ((this as any).filmTr?.length && !(g0?.cine?.shot3d)) { for (const q of (this as any).filmTr) q.visible = true; (this as any).filmTr = []; }
    // films: whatever stands between the camera and what it's filming is taken out for the whole shot (no fading in and out)
    if ((this as any).filmOff?.length && !g0?.cine?.shot3d) { for (const b of (this as any).filmOff) b.g.visible = true; (this as any).filmOff = []; }
    const s3 = g0?.cine?.shot3d, cn = g0 && g0.cine && (!s3 || s3.kind === 'cam') ? g0.cine : null;
    if (cn && !w3.indoor) {
      const F = this as any; if (F.filmT === undefined || cn.t < F.filmT || F.filmW !== w3) { F.filmHid = new Set(); for (const q of F.filmTr || []) q.visible = true; F.filmTr = []; for (const b of F.filmOff || []) b.g.visible = true; F.filmOff = []; } F.filmT = cn.t; F.filmW = w3;
      const cast = g0.world.ents.filter((e: any) => e.id.startsWith('cine')).map((e: any) => [(e.px + 8) * S_P, (e.py + 9) * S_P]), pts = s3?.pts ? s3.pts.map((q: number[]) => [q[0] * S_P * 16, q[1] * S_P * 16]) : cast.length && !s3?.open ? cast : [[t.x, t.z]];
      for (const [qx, qz] of pts) { const dx = c.x - qx, dy = c.y - 0.6, dz = c.z - qz, n = Math.hypot(dx, dy, dz) || 1;
        for (const side of [-0.7, 0, 0.7]) for (let q = 0.4; q < n - 0.5; q += 0.5) { const x = qx + dx / n * q + side, y = 0.6 + dy / n * q, z = qz + dz / n * q; if (y > 14) break; for (const b of w3.blocks) if (y < b.h && x > b.rect.x0 && x < b.rect.x1 && z > b.rect.z0 && z < b.rect.z1 && qz > b.rect.z0 - 40 && !(qx > b.rect.x0 && qx < b.rect.x1 && qz > b.rect.z0 && qz < b.rect.z1 + 0.6)) F.filmHid.add(b); } }
      if (s3) for (const b of w3.blocks) if (c.y < b.h + 0.3 && c.x > b.rect.x0 - 0.4 && c.x < b.rect.x1 + 0.4 && c.z > b.rect.z0 - 0.4 && c.z < b.rect.z1 + 0.4) F.filmHid.add(b);
      if (s3) for (const q of w3.trees) { const v = q.userData.fw ??= q.getWorldPosition(new THREE.Vector3()); let near = Math.hypot(v.x - c.x, v.z - c.z) < 1.9; for (const [qx, qz] of pts) { const dx = qx - c.x, dz = qz - c.z, l2 = dx * dx + dz * dz || 1, k = clamp(((v.x - c.x) * dx + (v.z - c.z) * dz) / l2, 0, 0.92); if (Math.hypot(c.x + dx * k - v.x, c.z + dz * k - v.z) < 1.5) near = true; } if (near && q.visible) { q.visible = false; (F.filmTr = F.filmTr || []).push(q); } }
      if (s3) for (const b of F.filmHid) if (b.g.visible) { b.g.visible = false; (F.filmOff = F.filmOff || []).push(b); }   // gone altogether: a camera inside a glass house sees a haze
      for (const b of w3.blocks) { b.want = F.filmHid.has(b) ? 0.03 : 1; if (b.want < 1 && b.fade > 0.1) b.fade = 0.1; }
    }
    for (const { w3 } of VW) for (const b of w3.blocks) {
      if (Math.abs(b.fade - b.want) < 0.005) continue;
      b.fade += (b.want - b.fade) * Math.min(1, dt * 8);
      const tr = b.fade < 0.98;
      for (const m of b.mats) { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = b.fade; m.depthWrite = !tr; }
      for (const { m, keep } of (b as any).extra || []) { if (!keep && m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = b.fade; if (!keep) m.depthWrite = !tr; }
      b.g.traverse((o: any) => { if (o.isMesh) o.castShadow = !tr || b.fade > 0.6; });
    }
  }

  /** game pixel position (+ height in px above the ground) -> logical screen position */
  proj(px: number, py: number, h = 0) {
    const v = new THREE.Vector3(px * S_P, h * S_P + (this.w3 && !this.w3.indoor ? this.w3.el(px * S_P, py * S_P) : 0), py * S_P).project(this.cam);
    return { x: (v.x + 1) / 2 * LW, y: (1 - v.y) / 2 * LH, z: v.z };
  }
}
export { S_P, S_T };
