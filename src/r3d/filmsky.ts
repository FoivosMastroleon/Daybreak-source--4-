// The film camera looks along the street instead of down on it: it needs a sky and a city on the horizon.
import * as THREE from 'three';
const canvas = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
export class FilmSky {
  g = new THREE.Group(); private dome: THREE.ShaderMaterial; private lit: THREE.MeshBasicMaterial; private dark: THREE.MeshBasicMaterial;
  constructor(scene: THREE.Scene) {
    this.dome = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { n: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform float n; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5); }
        void main(){ float y = clamp(d.y, 0., 1.); vec3 night = mix(vec3(.115,.085,.15), vec3(.012,.016,.045), pow(y,.45)), day = mix(vec3(.62,.70,.80), vec3(.16,.34,.66), pow(y,.6)); vec3 c = mix(day, night, n);
        c += n * vec3(.30,.13,.05) * exp(-y*13.);
        vec2 q = vec2(atan(d.z,d.x)*46., d.y*62.); vec2 i = floor(q); float s = h(i); if (s > .985 && y > .1) { vec2 f = fract(q)-.5; c += n * smoothstep(.16, .0, length(f)) * (.3+.7*h(i+3.)) * smoothstep(.1,.3,y); }
        vec3 m = normalize(vec3(.42,.36,-.83)); float k = dot(d, m); c += n * (smoothstep(.9992,.9995,k)*vec3(.95,.92,.82) + vec3(.16,.15,.2)*pow(max(k,0.),260.)); gl_FragColor = vec4(c, 1.); }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(230, 40, 20), this.dome); dome.renderOrder = -10; this.g.add(dome);
    let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, B: number[][] = []; for (let x = 0; x < 4096;) { const w = 34 + R() * 92, h = 40 + Math.pow(R(), 2.2) * 190; B.push([x, w, h]); x += w - 4; }
    const dark = canvas(4096, 256, g => { for (const [x, w, h] of B) { g.fillStyle = '#ffffff'; g.fillRect(x, 256 - h, w, h); if (w > 60 && h > 120) { g.fillRect(x + w * 0.4, 256 - h - 14, w * 0.2, 14); g.fillRect(x + w * 0.49, 256 - h - 34, 2, 34); } } });
    const lit = canvas(4096, 256, g => { for (const [x, w, h] of B) for (let yy = 256 - h + 7; yy < 250; yy += 9) for (let xx = x + 5; xx < x + w - 6; xx += 8) if (R() < 0.2) { g.fillStyle = R() < 0.7 ? '#ffcf86' : '#cfe0ff'; g.globalAlpha = 0.35 + R() * 0.65; g.fillRect(xx, yy, 3.4, 4.6); } });
    const cy = new THREE.CylinderGeometry(118, 118, 26, 64, 1, true);
    this.dark = new THREE.MeshBasicMaterial({ map: dark, alphaTest: 0.5, transparent: true, side: THREE.BackSide, fog: false, color: '#15131f' }); this.lit = new THREE.MeshBasicMaterial({ map: lit, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false, blending: THREE.AdditiveBlending });
    const a = new THREE.Mesh(cy, this.dark), b = new THREE.Mesh(cy, this.lit); a.position.y = b.position.y = 10; b.scale.setScalar(0.997); a.renderOrder = -9; b.renderOrder = -8; this.g.add(a, b); this.g.visible = false; scene.add(this.g);
  }
  show(on: boolean, cam: THREE.Vector3, night: number) { this.g.visible = on; if (!on) return; this.g.position.set(cam.x, 0, cam.z); this.dome.uniforms.n.value = night; this.dark.color.set('#7f8aa0').lerp(new THREE.Color('#15131f'), night); this.lit.opacity = night; }
}
