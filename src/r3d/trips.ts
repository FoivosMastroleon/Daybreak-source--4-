// @ts-nocheck
// WHAT THE STUFF DOES TO YOUR EYES. One pass over the finished street (index.ts puts it between the depth blur and the look). Every drug has its own picture,
// after what people who took it describe; none of it flashes, and the middle of the screen always stays clear enough to walk, drive and fight.
//   zo  Cali Zoap, a stogie   the last hour before sunset: gold light, violet shadow, smoke that lies low, lids that weigh a little
//   co / cr  cocaine, comedown   everything too clear, the edges rush past, a fast heart, cold lines from every lamp. After it: grey, flat and heavy
//   ls / lp  LSD and its patterns   the colours of a soap bubble slide over the street; the ground breathes and is carved into a kaleidoscope, lit from the side
//   pe  peyote   jewels in low sun, flowers of light that open from your feet, a line of light round everything that stands
//   am  amanita   things grow and shrink, the reds are redder, white spots float by
//   mh  mad honey   the street lies at the bottom of a jar of honey and the sun shines in
//   ps  King Cap   threads grow under the street, branch, and send light along themselves; spores
//   al  ale, dizzy   you see two of everything, and the floor is a boat
//   md  MDMA   rose gold: kind lamps, and warmth that rolls out from your own chest
//   xt  ecstasy   the same night in a club: one pink lamp, one blue lamp sweep over the street, every light is a star, the floor feels the kick
// Three rules (9.1.1): no milk (the dark stays dark), no scribbles (a pattern is carved into what's there, it isn't drawn on top), and one idea each.
//   bt  bad trip · dm / dp / ds  DMT
// Patterns are counted from the street itself (depth -> where is this dot in the city?), so they lie still when you walk on. Two small pictures, half the size, are kept from frame to
// frame: the street now, and the street as it was a moment ago, moved along with the camera. The difference between the two is whatever moves: that's where the trails come from.
import * as THREE from 'three';
import { stepBend, noBend } from './bend';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { S_T, S_P } from './props';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const WHERE = `uniform sampler2D tDepth; uniform mat4 iVP; uniform float hasZ;
  vec3 wpos(vec2 uv){
    float d = hasZ > 0.5 ? min(textureLod(tDepth, uv, 0.0).r, 0.99999) : 1.0; vec4 f = iVP * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec3 B = f.xyz / f.w; if (hasZ > 0.5) return B;
    vec4 n = iVP * vec4(uv * 2.0 - 1.0, -1.0, 1.0); vec3 A = n.xyz / n.w; return mix(A, B, clamp(A.y / max(0.001, A.y - B.y), 0.0, 1.0));   // (no depth on the lightest setting: where the look meets the ground)
  }
  vec2 onto(mat4 m, vec3 p){ vec4 c = m * vec4(p, 1.0); return c.xy / c.w * 0.5 + 0.5; }`;
const COPY = 'varying vec2 vUv; uniform sampler2D tDiffuse; void main(){ gl_FragColor = vec4(min(texture2D(tDiffuse, vUv).rgb, 4.0), 1.0); }';
const TRAIL = `varying vec2 vUv; uniform sampler2D tNow, tWas; uniform mat4 pVP; uniform vec3 keep; ${WHERE}
  void main(){ vec3 n = texture2D(tNow, vUv).rgb; vec2 q = onto(pVP, wpos(vUv)); vec3 w = texture2D(tWas, q).rgb; float in_ = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0); gl_FragColor = vec4(mix(n, w, keep * in_), 1.0); }`;
const MAIN = `varying vec2 vUv; uniform sampler2D tDiffuse, tNow, tWas; uniform mat4 VP; uniform vec2 px, off; uniform vec3 me;
  uniform float zo, co, cr, ls, lp, pe, am, mh, ps, al, md, xt, bt, dm, dp, ds, time, trail; ${WHERE}
  const vec2 AS = vec2(1.36, 1.0); const vec3 LU = vec3(0.299, 0.587, 0.114);
  float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ return ns(p) * 0.55 + ns(p * 2.07 + 7.1) * 0.29 + ns(p * 4.3 + 3.7) * 0.16; }
  vec3 soft(vec2 uv, float r){ vec3 s = vec3(0.0); float lod = max(0.0, log2(r * 0.34 / px.y)); for (int i = 0; i < 12; i++) { float k = sqrt((float(i) + 0.5) / 12.0), a = float(i) * 2.39996; s += textureLod(tNow, uv + vec2(cos(a), sin(a)) * k * r / AS, lod).rgb; } return s / 12.0; }
  vec3 pal(float t){ return vec3(0.56, 0.46, 0.62) + vec3(0.44, 0.36, 0.38) * cos(6.2831 * (t + vec3(0.0, 0.36, 0.58))); }   // coral, violet, sea, gold: never the whole rainbow at once
  // a kaleidoscope, laid side by side without a seam: slow silk, folded into a wedge and mirrored twelve times. g = which way it slopes
  vec2 fold(vec2 p){ const vec2 h = vec2(1.0, 1.7320508); vec2 a = mod(p, h) - h * 0.5, b = mod(p - h * 0.5, h) - h * 0.5, g = abs(dot(a, a) < dot(b, b) ? a : b); g -= 2.0 * max(0.0, dot(g, vec2(-0.5, 0.8660254))) * vec2(-0.5, 0.8660254); return vec2(g.x, abs(g.y)); }
  float silk(vec2 p, float t){ vec2 g = fold(p), q = g * 6.4; q += 0.95 * vec2(sin(q.y * 1.3 + t * 0.33), cos(q.x * 1.1 - t * 0.27)); q += 0.50 * vec2(sin(q.y * 2.3 - t * 0.24), cos(q.x * 2.0 + t * 0.30)); return 0.42 * (sin(q.x * 1.25 + t * 0.19) + cos(q.y * 1.55 - t * 0.15)) + 1.3 * length(g); }
  float bloom6(vec2 p, float t, out vec2 g){ const float e = 0.012; float s = silk(p, t); g = vec2(silk(p + vec2(e, 0.0), t) - s, silk(p + vec2(0.0, e), t) - s) / (e * 6.0); return s; }
  // light at the bottom of a pool
  float pool5(vec2 p, float t){ vec2 i = p; float c = 1.0; for (int n = 0; n < 4; n++) { float tt = t * (1.0 - 0.28 / float(n + 1)); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / 0.005), p.y / (cos(i.y + tt) / 0.005))); } return pow(abs(1.17 - pow(c / 4.0, 1.4)), 8.0); }
  // threads that branch: the walls between cells. x = how far from the thread, y = which cell
  vec2 cell(vec2 q){ vec2 n = floor(q), f = fract(q), mg = vec2(0.0), mr = vec2(0.0); float md_ = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + 0.12 + 0.76 * vec2(h2(n + g), h2(n + g + 31.7)) - f; float d = dot(r, r); if (d < md_) { md_ = d; mr = r; mg = g; } } float e = 8.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + 0.12 + 0.76 * vec2(h2(n + g), h2(n + g + 31.7)) - f; if (dot(mr - r, mr - r) > 0.0001) e = min(e, dot(0.5 * (mr + r), normalize(r - mr))); } return vec2(e, h2(n + mg + 5.0)); }
  void main(){
    vec2 uv = vUv, d0 = vUv - 0.5; float r0 = length(d0 * AS);
    vec3 P = wpos(vUv), W = P + vec3(off.x, 0.0, off.y), dx = dFdx(P), dy = dFdy(P), N = normalize(cross(dx, dy) + vec3(0.0, 1e-7, 0.0)); float low = step(min(P.y, P.y - me.y), 0.5), flat_ = max(smoothstep(0.55, 0.8, abs(N.y)), low), sky = hasZ > 0.5 ? 1.0 - step(0.9999, textureLod(tDepth, vUv, 0.0).r) : 1.0;
    vec2 S = W.xz + W.y * vec2(0.6, -0.8);   // a sheet laid over whatever is here, ground or wall, without a seam
    float mine = smoothstep(0.35, 1.5, length(P - me - vec3(0.0, 0.8, 0.0)));   // (you yourself stay who you are)
    // ---------------- where you think things are
    if (ls + ps + bt > 0.0) { vec3 b = vec3(sin(W.z * 0.9 + time * 0.62) + 0.6 * sin(W.x * 1.7 - time * 0.45 + W.y), 0.7 * sin(W.x * 0.8 + W.z * 0.6 + time * 0.8), cos(W.x * 0.8 - time * 0.55) + 0.6 * sin(W.z * 1.5 + time * 0.5 + W.y)); uv += (onto(VP, P + b * (ls * 0.085 + ps * 0.06 + bt * 0.03) * mine) - onto(VP, P)) * sky; }   // it breathes, and it's the street that does it
    if (zo > 0.0) { float a = zo * 0.011 * sin(time * 0.31); vec2 d = (uv - 0.5) * AS; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; uv = 0.5 + d / AS * (1.0 - zo * (0.010 + 0.010 * sin(time * 0.43))); uv += zo * 0.0020 * vec2(sin(uv.y * 7.0 + time * 0.7), cos(uv.x * 6.0 + time * 0.6)) * smoothstep(0.1, 0.5, r0); }
    if (co > 0.0) { float b = pow(abs(sin(time * 3.3)), 12.0); uv = 0.5 + (uv - 0.5) * (1.0 - co * 0.007 * b); uv += co * 0.0007 * vec2(ns(vec2(time * 13.0, 1.0)) - 0.5, ns(vec2(time * 12.0, 5.0)) - 0.5); }
    if (cr > 0.0) uv.y += cr * 0.010 * (0.6 + 0.4 * sin(time * 0.5)) * (1.0 - uv.y) * smoothstep(0.0, 0.5, abs(uv.x - 0.5) + 0.2);
    if (pe > 0.0) uv.x += pe * 0.0016 * sin(W.z * 5.0 + time * 4.0) * smoothstep(0.35, 1.0, vUv.y);   // hot air, further off
    vec2 fg = vec2(0.0); float fa = 0.0, fz = 0.0; if (lp > 0.0) { fa = bloom6((S + 0.16 * vec2(sin(S.y * 0.7 + time * 0.2), cos(S.x * 0.7 - time * 0.17))) * 0.33, time, fg); fz = lp * mine * sky * (1.0 - bt) * (0.45 + 0.55 * smoothstep(-0.5, 0.8, sin(length(P.xz - me.xz) * 0.42 - time * 0.42 + sin(W.x * 0.3) * 0.8))); uv += fg * vec2(1.0, -1.0) * cos(6.2831 * (fa * 0.95 - time * 0.05)) * 0.0035 * fz; }   // LSD: the ground itself is the ornament, and it bends what lies on it
    if (am > 0.0) {   // three lenses that wander: what's under one of them is a giant, or a toy
      for (int i = 0; i < 3; i++) { float fi = float(i); vec2 c = vec2(0.5 + 0.34 * sin(time * (0.11 + fi * 0.03) + fi * 2.4), 0.5 + 0.30 * cos(time * (0.09 + fi * 0.04) + fi * 1.7)); if (i == 0) c = vec2(0.5); vec2 q = (uv - c) * AS; float s = 0.2 + 0.05 * fi, k = (i == 0 ? 0.16 : 0.42) * sin(time * (0.29 + fi * 0.07) + fi * 2.0); uv = c + (uv - c) * (1.0 - am * k * exp(-dot(q, q) / (s * s))); }
      uv = 0.5 + (uv - 0.5) * (1.0 - am * 0.03 * (1.0 + sin(time * 0.37))); uv += am * 0.0030 * vec2(sin(uv.y * 11.0 + time * 1.1), cos(uv.x * 9.0 - time * 0.9)); }
    if (mh > 0.0) { float a = mh * (0.030 * sin(time * 0.52) + 0.10 * r0 * sin(time * 0.34 + 1.0)); vec2 d = (uv - 0.5) * AS; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; uv = 0.5 + d / AS * (1.0 - mh * 0.022); uv += mh * 0.0055 * vec2(ns(uv * 4.0 + vec2(0.0, time * 0.22)) - 0.5, 0.6 * ns(uv * 3.0 + vec2(8.0, time * 0.3)) - 0.3); }
    if (al > 0.0) { float a = al * (0.017 * sin(time * 0.83) + 0.008 * sin(time * 1.37)); vec2 d = (uv - 0.5) * AS; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; uv = 0.5 + d / AS * (1.0 - al * 0.016) + al * vec2(0.004 * sin(time * 0.61), 0.003 * sin(time * 0.97)); }
    float wig = 0.0; if (md + xt > 0.0) { float e = md + xt; wig = smoothstep(0.35, 0.95, 0.6 * sin(time * 0.9) + 0.4 * sin(time * 2.3 + 1.0)) * min(1.0, md * 0.7 + xt); uv = 0.5 + (uv - 0.5) * (1.0 - min(1.0, e) * (0.008 + 0.006 * sin(time * 0.8))); uv += (md * 0.0012 + xt * 0.0018) * vec2(sin(uv.y * 6.0 + time * 0.9), cos(uv.x * 7.0 - time * 0.8)); }
    if (dm > 0.0) { vec2 b = uv - 0.5; float q = length(b); uv = 0.5 + b * (1.0 - dm * 0.014 * sin(time * 0.7 - q * 8.0)); }   // DMT: the street breathes, slowly
    uv += bt * 0.0045 * vec2(sin(uv.y * 9.0 + time * 3.1), cos(uv.x * 7.0 - time * 2.3));   // bad trip: the world shivers
    vec2 d = uv - 0.5; float r = length(d);
    // ---------------- what you see there
    vec2 o = d * (ls * 0.0045 + pe * 0.002 + co * 0.002 + am * 0.004);
    vec3 c = vec3(texture2D(tDiffuse, uv + o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - o).b);
    if (al * 0.9 + mh * 0.25 > 0.0) {   // two of everything, and they don't agree where it is
      float w = al * 0.9 + mh * 0.25; vec2 e = vec2(0.0085 * (0.35 + 0.65 * abs(sin(time * 0.47))), 0.0026 * sin(time * 0.71)) * min(1.2, w); c = mix(c, 0.5 * (textureLod(tDiffuse, uv + e, 0.0).rgb + textureLod(tDiffuse, uv - e, 0.0).rgb), min(0.85, w)); }
    if (wig > 0.01) { vec2 e = vec2(0.0030 * sin(time * 21.0), 0.0) + vec2(0.0022, 0.0); c = mix(c, (c + textureLod(tDiffuse, uv + e * wig, 0.0).rgb + textureLod(tDiffuse, uv - e * wig, 0.0).rgb) / 3.0, min(1.0, wig * 1.3)); }   // the eyes tremble, sideways, for a second or two: a smear and not a shake
    // whatever moved a moment ago is still a little bit there
    if (trail > 0.0) { vec3 g = texture2D(tWas, uv).rgb - texture2D(tNow, uv).rgb; float m = smoothstep(0.02, 0.10, dot(abs(g), vec3(0.34))); vec3 tint = mix(vec3(1.0), 0.35 + 1.25 * pal(r0 * 1.2 + time * 0.10), min(1.0, ls * 0.9 + pe * 0.4 + xt * 0.5)); c = max(c + g * m * tint * trail, 0.0); }
    float l = dot(c, LU);

    if (zo > 0.0) {   // the last hour before sunset, and it lasts
      float e = smoothstep(0.20, 0.66, r0); vec3 s = soft(uv, 0.018), g = soft(uv, 0.055); c = mix(c, s, zo * 0.30 * e); c += (s * s * 0.34 + max(g - 0.30, 0.0) * 0.55) * zo * vec3(1.0, 0.72, 0.38);   // light runs over its edges
      l = dot(c, LU); c = mix(vec3(l), c, 1.0 + 0.22 * zo); c *= mix(vec3(1.0), mix(vec3(0.94, 0.78, 1.34), vec3(1.24, 1.04, 0.70), smoothstep(0.02, 0.30, l)), zo);
      vec2 q = S * 0.34 + vec2(time * 0.10, -time * 0.06); float f = fbm(q + 1.5 * vec2(fbm(q * 0.8 + time * 0.05), fbm(q * 0.8 + 5.2 - time * 0.04))), sm = smoothstep(0.44, 0.80, f); c += mix(vec3(0.72, 0.52, 1.0), vec3(1.0, 0.78, 0.50), smoothstep(0.02, 0.30, dot(g, LU))) * sm * (0.055 + 0.42 * dot(g, LU)) * zo * (0.35 + 0.65 * smoothstep(0.08, 0.4, r0));   // smoke that lies low in the street and takes the colour of the lamps
      float lid = 0.02 + 0.02 * sin(time * 0.5) + 0.10 * pow(0.5 + 0.5 * sin(time * 0.37), 14.0); c *= mix(1.0, smoothstep(-0.10, 0.15, (1.0 - vUv.y) - lid * (1.0 - 1.5 * d0.x * d0.x)) * smoothstep(-0.10, 0.13, vUv.y - lid * 0.5), zo * 0.75); c *= 1.0 - zo * e * e * 0.28;
    }
    if (co > 0.0) {   // everything is a little too clear, and it's all about you
      float e = smoothstep(0.20, 0.72, r0), be = pow(abs(sin(time * 3.3)), 12.0); vec3 s = soft(uv, 0.005), g = soft(uv, 0.040); if (e > 0.01) { vec3 z = vec3(0.0); for (int i = 1; i <= 7; i++) z += textureLod(tDiffuse, 0.5 + (uv - 0.5) * (1.0 - float(i) * 0.0095 * (1.0 + 0.5 * be)), 0.0).rgb; c = mix(c, z / 7.0, co * e * 0.85); }   // the edges rush past
      c = max(c + (c - s) * co * 0.55 * (1.0 - e), 0.0); l = dot(c, LU); c = mix(vec3(l), c, 1.0 + co * (0.22 - 0.55 * e)); c *= 1.0 + co * 0.16; c = mix(c, c * c * 1.5 + c * 0.45, co * 0.42); c *= mix(vec3(1.0), mix(vec3(0.74, 0.92, 1.28), vec3(1.05, 1.02, 0.98), smoothstep(0.02, 0.30, l)), co * 0.85);
      c += max(g - 0.34, 0.0) * co * vec3(0.55, 0.78, 1.0) * (0.75 + 0.35 * be); c *= 1.0 - co * e * (0.42 + 0.10 * be);
      vec3 st = vec3(0.0); for (int i = 1; i <= 8; i++) { float k = float(i) * 0.0065, f = 1.0 - float(i) / 9.0; st += (max(textureLod(tNow, uv + vec2(k, 0.0), 1.0).rgb - 0.85, 0.0) + max(textureLod(tNow, uv - vec2(k, 0.0), 1.0).rgb - 0.85, 0.0)) * f * f; } c += min(st, 2.0) * vec3(0.45, 0.72, 1.0) * co * 0.22;   // every lamp draws a cold line
    }
    if (cr > 0.0) { float e = smoothstep(0.14, 0.70, r0); vec3 s = soft(uv, 0.007 + 0.006 * e); c = mix(c, s, cr * (0.16 + 0.34 * e)); l = dot(c, LU); c = mix(c, vec3(l), cr * 0.58); c *= mix(vec3(1.0), mix(vec3(0.84, 0.94, 1.10), vec3(1.0, 0.97, 0.90), smoothstep(0.02, 0.35, l)), cr); c = mix(c, c * 0.74, cr); c *= 1.0 - cr * e * (0.42 + 0.08 * sin(time * 0.9)); }

    if (ls > 0.0) {   // the colours of a soap bubble slide over everything, slowly
      vec3 g = soft(uv, 0.045); l = dot(c, LU); c = mix(vec3(l), c, 1.0 + 0.28 * ls); vec3 b = pal(W.x * 0.055 + W.z * 0.075 + W.y * 0.13 + 0.30 * sin(W.x * 0.17 + time * 0.16) + 0.22 * sin(W.z * 0.23 - time * 0.12) + time * 0.025);
      c = mix(c, c * (0.42 + 1.20 * b), ls * 0.55); c += max(g - 0.36, 0.0) * ls * 0.75 * (0.35 + 0.9 * pal(r0 * 1.6 - time * 0.04));
    }
    if (lp > 0.0) {   // a kaleidoscope, carved into the street and lit from the side; they open, and change into the next one
      float ph = fa * 0.95 - time * 0.05, sl = cos(6.2831 * ph), re = clamp(dot(fg, vec2(-0.70, -0.72)) * sl * 1.1, -1.0, 1.0), h = 0.5 + 0.5 * sin(6.2831 * ph), aw = fwidth(ph) + 0.0005, ln = smoothstep(0.045 + aw, 0.010, abs(fract(ph + 0.25) - 0.5)) * smoothstep(0.30, 0.08, aw), l2_ = smoothstep(0.03 + aw * 2.0, 0.005, abs(fract(ph * 3.0) - 0.5) / 3.0) * smoothstep(0.12, 0.04, aw); l = dot(c, LU);
      vec3 t1 = pal(ph * 0.5 + S.x * 0.03 + time * 0.02), t2 = pal(ph * 0.5 + 0.42 + S.x * 0.03 + time * 0.02), tn = mix(t2, t1, smoothstep(0.2, 0.8, h)), in_ = mix(c, vec3(l), 0.45) * (0.16 + 1.75 * tn) * (1.0 + 0.50 * re) + tn * 0.014;
      c = mix(c, in_, fz * 0.88); c += (0.03 + 0.45 * sqrt(max(0.0, l))) * fz * (ln * 0.42 * (0.35 + tn.brg) + l2_ * 0.10 * t1 + 0.22 * max(0.0, re) * max(0.0, re) * vec3(1.0, 0.92, 0.80));
    }
    if (pe > 0.0) {   // jewels in low sun, and a flower of light that opens from your feet, again and again
      l = dot(c, LU); c = max(mix(vec3(l), c, 1.0 + 0.42 * pe), 0.0); c *= mix(vec3(1.0), mix(vec3(0.84, 0.78, 1.16), vec3(1.16, 1.02, 0.82), smoothstep(0.03, 0.32, l)), pe * 0.9); c += c * c * pe * 0.25;
      vec2 v = P.xz - me.xz; float R = length(v), an = atan(v.y, v.x), on = pe * sky * smoothstep(0.4, 1.5, R) * (1.0 - smoothstep(6.5, 12.5, R)), li = 0.04 + 0.70 * sqrt(max(0.0, l)), turn = 0.06 * time; vec3 gl = vec3(0.0), mu = vec3(1.0);
      for (int i = 0; i < 3; i++) { float fi = float(i), n = 5.0 + fi, pt = pow(abs(cos(an * n + (mod(fi, 2.0) < 0.5 ? turn : -turn) * n)), 0.65), R1 = fract(time * 0.055 + fi / 3.0) * 9.5, life = smoothstep(0.0, 1.6, R1) * smoothstep(9.5, 5.5, R1), d1 = R - R1 * (0.74 + 0.30 * pt), in_ = smoothstep(0.10, -0.06, d1) * smoothstep(-2.6, -0.1, d1); vec3 col = mix(vec3(0.72, 0.05, 0.30), mix(vec3(1.0, 0.34, 0.10), mix(vec3(1.0, 0.74, 0.20), vec3(0.14, 0.80, 0.74), smoothstep(-0.34, -0.02, d1)), smoothstep(-1.1, -0.35, d1)), smoothstep(-2.4, -1.0, d1)); float vein_ = 0.72 + 0.28 * pow(pt, 6.0);
        mu *= mix(vec3(1.0), 0.45 + 1.35 * col, in_ * life * on * 0.72); gl += col * (in_ * in_ * 0.34 * vein_ + exp(-abs(d1) * 9.0) * 0.16) * life; }
      c = c * mu + gl * li * on;   // three flowers inside each other, and the next one is always on its way
      if (hasZ > 0.5) { float e = 0.0; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + 0.4; vec3 Q = wpos(vUv + vec2(cos(a), sin(a)) * px * 1.8); e = max(e, abs(dot(Q - P, N))); } e = smoothstep(0.22, 0.7, e); c += mix(vec3(1.0, 0.62, 0.20), vec3(0.20, 0.90, 0.80), 0.5 + 0.5 * sin(W.y * 1.4 + W.x * 0.35 - time * 0.7)) * e * pe * sky * (0.10 + 0.30 * sqrt(max(0.0, l))); }   // everything that stands has a line of light round it
      c *= mix(vec3(1.0), vec3(0.90, 0.48, 0.36), pe * smoothstep(0.36, 0.90, r0) * 0.75);
    }
    if (ps > 0.0) {   // under the street something grows, branches, and sends light along itself
      vec2 wq = S * 0.62 + 0.55 * vec2(ns(S * 0.9 + time * 0.03) - 0.5, ns(S * 0.9 + 9.0 - time * 0.03) - 0.5), w2 = S * 1.75 + 0.5 * vec2(ns(S * 1.9) - 0.5, ns(S * 1.9 + 4.0) - 0.5); vec2 a = cell(wq), b = cell(w2 + 17.0); float R = length(P.xz - me.xz), th = 0.35 + 0.65 * smoothstep(0.30, 0.62, ns(S * 0.55 + 3.0)), pu = pow(0.5 + 0.5 * sin(R * 1.15 - time * 1.25 + 2.0 * ns(S * 0.5)), 3.0), pz = fwidth(wq.x) + fwidth(wq.y);
      float k1 = smoothstep(0.030 * th + pz * 0.5, 0.004, a.x), g1 = exp(-a.x * 11.0), k2 = smoothstep(0.045 * th + pz * 1.2, 0.006, b.x) * smoothstep(0.42, 0.02, a.x) * smoothstep(0.45, 0.60, ns(S * 0.8 + 11.0)); l = dot(c, LU); vec3 tc = mix(vec3(0.16, 0.90, 0.72), mix(vec3(0.58, 0.28, 1.0), vec3(1.0, 0.72, 0.26), smoothstep(0.55, 0.75, ns(S * 0.22 + 7.0))), smoothstep(0.35, 0.60, ns(S * 0.20)));
      c = mix(vec3(l), c, 1.0 + 0.15 * ps) * mix(vec3(1.0), mix(vec3(0.68, 0.74, 1.14), vec3(1.02, 0.98, 0.92), smoothstep(0.04, 0.55, l)), ps * 0.9); c *= 1.0 - 0.24 * ps; float li = 0.14 + 0.55 * sqrt(max(0.0, l));
      c += tc * li * ps * mine * sky * (k1 * (0.30 + 1.05 * pu) + k2 * (0.16 + 0.60 * pu) + g1 * (0.07 + 0.42 * pu));
      for (int i = 0; i < 2; i++) { float fi = float(i); vec2 q = S * (0.9 + fi * 0.7) + vec2(0.10, -0.16) * time * (1.0 + fi) + fi * 13.0, id = floor(q), pf = fract(q) - 0.5 - 0.3 * vec2(sin(time * 0.6 + h2(id) * 20.0), cos(time * 0.5 + h2(id + 4.0) * 20.0)); float di = dot(pf, pf); c += tc.zxy * (exp(-di * 520.0) * 0.8 + exp(-di * 50.0) * 0.10) * step(0.66, h2(id + 9.0)) * (0.5 + 0.5 * sin(time * 1.1 + h2(id) * 30.0)) * ps * sky * 0.8; }   // spores, glowing
    }
    if (am > 0.0) {   // a picture book: the reds are redder, the lights are soft, and white spots float by, big and small
      float e = smoothstep(0.22, 0.74, r0); vec3 s = soft(uv, 0.014), g = soft(uv, 0.05); c = mix(c, s, am * 0.22 * e); c += s * s * am * 0.30 + max(g - 0.34, 0.0) * am * vec3(0.8, 0.55, 0.6); l = dot(c, LU); float red = clamp((c.r - max(c.g, c.b)) * 5.0, 0.0, 1.0); c = mix(vec3(l), c, 1.0 + am * (0.16 + 0.30 * red)); c *= mix(vec3(1.0), mix(vec3(0.98, 0.84, 1.16), vec3(1.10, 1.0, 0.94), smoothstep(0.03, 0.35, l)), am * 0.9);
      for (int i = 0; i < 3; i++) { float fi = float(i); vec2 q = vUv * AS * (2.6 + fi * 1.9) + vec2(0.05 * sin(time * 0.2 + fi), -time * (0.045 + 0.02 * fi)) + fi * 7.3, id = floor(q), f = fract(q) - 0.5 - 0.22 * (vec2(h2(id + 2.0), h2(id + 6.0)) - 0.5); float ra = 0.10 + 0.16 * h2(id + 8.0), di = length(f), on = step(0.60, h2(id + 1.0)) * (0.55 + 0.45 * sin(time * 0.5 + h2(id) * 30.0)), disc = smoothstep(ra, ra - 0.025, di) * (0.55 + 0.45 * smoothstep(ra * 0.4, ra, di)); c += vec3(1.0, 0.93, 0.88) * disc * on * am * (0.035 + 0.16 * dot(g, LU)) * smoothstep(0.10, 0.45, r0); }
      c *= mix(vec3(1.0), vec3(0.62, 0.26, 0.40), am * smoothstep(0.38, 0.92, r0 + 0.03 * sin(atan(d0.y, d0.x) * 5.0 + time * 0.4)) * 0.85);
    }
    if (mh > 0.0) {   // the street lies at the bottom of a jar of honey, and the sun shines in
      float e = smoothstep(0.18, 0.66, r0), beat = 0.5 + 0.5 * sin(time * 2.1); vec3 s = soft(uv, 0.008 + 0.010 * e), g = soft(uv, 0.05); c = mix(c, s, mh * (0.08 + 0.34 * e)); l = dot(c, LU); float ca = min(1.6, pool5(mod(S * 1.15, 6.2831) - 250.0, time * 0.34));
      c = mix(c, mix(vec3(l) * vec3(1.45, 0.94, 0.34), c * vec3(1.28, 0.98, 0.58), 0.62), mh * 0.85); c *= 1.0 - 0.14 * mh; c *= 1.0 + mh * ca * 0.75 * sky; c += vec3(1.0, 0.66, 0.20) * ca * (0.015 + 0.10 * sqrt(max(0.0, l))) * mh * sky; c += max(g - 0.30, 0.0) * mh * vec3(0.9, 0.56, 0.16) * 0.8;
      c *= mix(vec3(1.0), vec3(0.46, 0.22, 0.07), mh * smoothstep(0.32 + 0.02 * beat, 0.90, r0) * 0.85);
    }
    if (al > 0.0) { float e = smoothstep(0.20, 0.70, r0); vec3 s = soft(uv, 0.005 + 0.010 * e), g = soft(uv, 0.045); c = mix(c, s, al * (0.08 + 0.38 * e)); c += max(g - 0.32, 0.0) * al * vec3(1.0, 0.68, 0.32) * 0.8; l = dot(c, LU); c *= mix(vec3(1.0), mix(vec3(1.0, 0.90, 0.84), vec3(1.14, 1.02, 0.82), smoothstep(0.03, 0.30, l)), al * 0.85); c *= 1.0 - al * e * 0.26; }
    if (md > 0.0) {   // rose gold: skin feels warm, lamps are kind, and the warmth rolls out from your own chest
      float e = smoothstep(0.20, 0.72, r0), R = length(P.xz - me.xz), w = fract(time * 0.15 - R * 0.095), wave = smoothstep(0.0, 0.5, w) * smoothstep(1.0, 0.5, w), near_ = exp(-R * 0.34); vec3 s = soft(uv, 0.013), g = soft(uv, 0.06); c = mix(c, s, md * 0.26 * e); l = dot(c, LU);
      c = mix(vec3(l), c, 1.0 + 0.16 * md); c *= mix(vec3(1.0), mix(vec3(0.94, 0.74, 1.16), vec3(1.16, 0.98, 0.94), smoothstep(0.02, 0.32, l)), md * 0.95); c *= 1.0 - 0.08 * md; c += s * s * md * vec3(0.46, 0.27, 0.28); c += max(g - 0.26, 0.0) * md * vec3(1.0, 0.50, 0.48) * 1.05;
      c *= 1.0 + md * sky * vec3(1.0, 0.46, 0.42) * (wave * (0.16 + 0.50 * near_) + 0.45 * near_); c += vec3(1.0, 0.40, 0.42) * md * sky * (0.012 + 0.10 * sqrt(max(0.0, l))) * (wave * 0.5 + near_);
      c *= mix(vec3(1.0), vec3(0.92, 0.58, 0.74), md * smoothstep(0.34, 0.92, r0) * 0.70);
    }
    if (xt > 0.0) {   // the same love, in a club: one lamp pink, one lamp blue, and the whole street is the floor
      float e = smoothstep(0.20, 0.72, r0), R = length(P.xz - me.xz), a1 = 0.5 + 0.35 * sin(time * 0.17), a2 = -0.7 + 0.35 * sin(time * 0.13 + 2.0), b1 = smoothstep(-0.55, 0.95, sin(dot(W.xz + W.y * 0.5, vec2(cos(a1), sin(a1))) * 0.55 - time * 0.62)), b2 = smoothstep(-0.55, 0.95, sin(dot(W.xz - W.y * 0.5, vec2(cos(a2), sin(a2))) * 0.47 + time * 0.50)); vec3 s = soft(uv, 0.012), g = soft(uv, 0.05); l = dot(c, LU);
      vec3 pk = vec3(1.0, 0.16, 0.62), bl = vec3(0.10, 0.62, 1.0), lamp = pk * b1 + bl * b2; float li = 0.03 + 0.42 * sqrt(max(0.0, l)) * (1.0 - 0.45 * smoothstep(0.3, 1.0, l)); c = mix(vec3(l), c, 1.0 + 0.15 * xt); c *= mix(vec3(1.0), vec3(0.66, 0.60, 0.84), xt * 0.85); c = c * (1.0 + xt * sky * lamp * 0.95) + lamp * li * xt * sky * 0.42;
      float fa_ = abs(N.y); c += mix(pk, bl, smoothstep(-0.35, 0.35, N.x * sign(N.z + 0.0001))) * (1.0 - smoothstep(0.35, 0.75, fa_)) * li * xt * sky * mine * 0.30;   // what stands up is lit from both sides
      c += s * s * xt * vec3(0.30, 0.20, 0.38) + max(g - 0.30, 0.0) * xt * vec3(0.85, 0.50, 1.0) * 0.9;
      vec3 st = vec3(0.0); for (int i = 1; i <= 8; i++) { float k = (float(i) - 0.5 + 0.8 * (h2(vUv * 917.0) - 0.5)) * 0.0075, f = 1.0 - float(i) / 9.0; vec2 a = vec2(k * 0.72, k * 0.98), b = vec2(k * 0.72, -k * 0.98); st += (min(max(textureLod(tNow, uv + a, 1.4).rgb - 0.80, 0.0) + max(textureLod(tNow, uv - a, 1.4).rgb - 0.80, 0.0) + max(textureLod(tNow, uv + b, 1.4).rgb - 0.80, 0.0) + max(textureLod(tNow, uv - b, 1.4).rgb - 0.80, 0.0), 1.5)) * f * f; } c += st * 0.16 * xt;   // every lamp is a star
      float be = fract(time * 0.95), rg = exp(-pow((R - be * 8.5) * 1.1, 2.0)) * (1.0 - be) * (1.0 - be) * smoothstep(0.4, 1.4, R); c += mix(pk, bl, be) * (0.04 + 0.5 * sqrt(max(0.0, l))) * rg * xt * sky * 0.75;   // and the floor feels the kick
      c *= 1.0 - xt * e * 0.30;
    }
    // DMT, after what people tell about it: a curtain opens, and behind it there are three rooms that melt into each other: a mandala that never stops
    // opening, a dark hall of lattice with points of gold, and a garden of silk. Everything moves slowly and nothing flashes; the middle stays clear enough to walk
    if (dm > 0.0) {
      vec2 p = (vUv - 0.5) * vec2(1.36, 1.0); float rr = length(p), an = atan(p.y, p.x), rim = smoothstep(0.12, 0.42, rr), u = clamp((dp - 0.06) / 0.84, 0.0, 1.0) * 3.0;
      float a = 1.0 - smoothstep(0.75, 1.2, u), z = smoothstep(1.8, 2.25, u), m = max(0.0, 1.0 - a - z), k = mod(ds, 3.0); vec3 W = k < 0.5 ? vec3(a, m, z) : k < 1.5 ? vec3(z, a, m) : vec3(m, z, a); float turn = ds < 2.5 ? 1.0 : -1.0;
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
    // BAD TRIP: the colors drain into blood red, the screen beats like a heart, black tendrils crawl in from the edges, veins and grain
    if (bt > 0.0) {
      float l2 = dot(c, vec3(0.299, 0.587, 0.114)), beat = pow(abs(sin(time * 2.7)), 14.0) + 0.6 * pow(abs(sin(time * 2.7 + 0.5)), 14.0);
      vec3 nm = vec3(l2 * 1.3 + 0.03, l2 * 0.3, l2 * 0.32) * (0.85 + 0.3 * beat);
      c = mix(c, nm, bt * 0.9);
      vec2 dd = (vUv - 0.5) * vec2(1.36, 1.0); float rr = length(dd), an = atan(dd.y, dd.x);
      float tend = 0.06 * sin(an * 7.0 + time * 0.9) + 0.04 * sin(an * 17.0 - time * 1.7) + 0.025 * sin(an * 31.0 + time * 3.1) + 0.02 * sin(an * 53.0 - time * 0.6);
      float edge = smoothstep(0.66 - 0.2 * bt - 0.03 * beat, 0.8, rr + tend * bt);
      c += vec3(0.55, 0.0, 0.03) * smoothstep(0.0, 0.45, edge) * (1.0 - smoothstep(0.45, 1.0, edge)) * bt * 0.22;
      c = mix(c, vec3(0.015, 0.0, 0.0), edge * bt);
      vec2 vq = cell(S * 0.75 + 0.6 * vec2(ns(S * 1.1 + time * 0.06) - 0.5, ns(S * 1.1 + 9.0 - time * 0.06) - 0.5) + 40.0); float v = smoothstep(0.06 + 0.03 * beat, 0.006, vq.x) * (0.45 + 0.55 * ns(S * 0.7));   // veins, in the ground and up the walls
      c = mix(c, c * vec3(0.55, 0.03, 0.04) + vec3(0.05, 0.0, 0.002) * beat, v * bt * 0.72 * mine);
      float gr = fract(sin(dot(vUv * vec2(1013.0, 787.0) + fract(time * 7.0), vec2(12.9898, 78.233))) * 43758.5453);
      c += (gr - 0.5) * 0.04 * bt;
    }
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }`;

const KEYS = ['zo', 'co', 'cr', 'ls', 'lp', 'pe', 'am', 'mh', 'ps', 'al', 'md', 'xt', 'bt', 'dm'];
export class TripPass extends Pass {
  now = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); was = this.half(); next = this.half(); q = new FullScreenQuad(null); u: any; mCopy: any; mTrail: any; main: any; fresh = true; on: Record<string, number> = {}; VP = new THREE.Matrix4(); pVP = new THREE.Matrix4(); t = 0;
  private half() { return new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); }
  constructor(private depth: () => THREE.Texture | null) {
    super(); this.enabled = false; this.needsSwap = true; const U = v => ({ value: v }), z = U(null), iVP = U(new THREE.Matrix4()), hasZ = U(0), mk = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
    this.u = { tDiffuse: U(null), tNow: U(null), tWas: U(null), tDepth: z, iVP, hasZ, VP: U(this.VP), px: U(new THREE.Vector2()), off: U(new THREE.Vector2()), me: U(new THREE.Vector3()), dp: U(0), ds: U(0), time: U(0), trail: U(0) }; for (const k of KEYS) this.u[k] = U(0);
    this.main = mk(this.u, MAIN); this.mCopy = mk({ tDiffuse: U(null) }, COPY); this.mTrail = mk({ tNow: U(null), tWas: U(null), tDepth: z, iVP, hasZ, pVP: U(this.pVP), keep: U(new THREE.Vector3()) }, TRAIL);
  }
  setSize(w: number, h: number) { for (const t of [this.now, this.was, this.next]) t.setSize(Math.max(4, w >> 1), Math.max(4, h >> 1)); this.u.px.value.set(1 / w, 1 / h); this.fresh = true; }
  /** asked for while nobody's high yet: made on the first puff it would hold up the picture */
  warm(r: any, rt: any) { const m = new THREE.Scene(), g = new THREE.PlaneGeometry(2, 2), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), was = r.getRenderTarget(); for (const q of [this.main, this.mCopy, this.mTrail]) m.add(new THREE.Mesh(g, q)); r.setRenderTarget(rt); r.compile(m, c); r.setRenderTarget(was); }
  /** once a frame. want = how strong each of them is (game.tripAmts) */
  step(want: Record<string, number>, game: any, cam: THREE.Camera, me: THREE.Vector3, dt: number, show: boolean) {
    const u = this.u, k = Math.min(1, dt * 3); let any = 0; for (const key of KEYS) { const w = want[key] || 0, v = u[key].value + (w - u[key].value) * k; u[key].value = v < 0.005 && w === 0 ? 0 : v; any += u[key].value; }
    if (game.drugT?.dmt > 0) { u.dp.value = 1 - game.drugT.dmt / game.drugMax.dmt; u.ds.value = game.dmtSeed || 0; }
    const on = any > 0.002 && show; if (on && !this.enabled) this.fresh = true; this.enabled = on; if (!on) { noBend(); return; } if (!game.pause) this.t += dt; u.time.value = this.t;
    const at = game.world?.def?.cityAt, X = at ? at[0] * S_T : 0, Z = at ? at[1] * S_T : 0; if (X !== u.off.value.x || Z !== u.off.value.y) { this.fresh = true; u.off.value.set(X, Z); } u.me.value.copy(me); stepBend(u, game, me, this.t, u.off.value, dt);
    cam.updateMatrixWorld(); this.VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.iVP.value.copy(this.VP).invert();
  }
  render(r: any, writeBuffer: any, readBuffer: any, dt: number) {
    const u = this.u, z = this.depth(), v = k => u[k].value, draw = (m, rt) => { this.q.material = m; r.setRenderTarget(rt); this.q.render(r); }, auto = r.autoClear; r.autoClear = false; u.tDepth.value = z; u.hasZ.value = z ? 1 : 0;
    this.mCopy.uniforms.tDiffuse.value = readBuffer.texture; draw(this.mCopy, this.now);
    // how long a thing stays after it's gone: the same at 30 pictures a second as at 144
    const s = z ? Math.min(0.24, 0.20 * v('ls') + 0.10 * v('pe') + 0.15 * v('am') + 0.07 * v('zo') + 0.10 * v('ps') + 0.06 * v('al') + 0.06 * v('mh') + 0.09 * v('md') + 0.19 * v('xt')) : 0, f = q => s > 0.004 && !this.fresh ? Math.exp(-Math.min(0.1, dt || 0.016) / (s * q)) : 0; u.trail.value = s > 0.004 ? Math.min(0.8, s * 5) : 0;
    if (s > 0.004 || v('am') > 0) { const m = this.mTrail.uniforms; m.tNow.value = this.now.texture; m.tWas.value = this.was.texture; m.keep.value.set(f(1.15), f(1), f(0.85)); draw(this.mTrail, this.next); [this.was, this.next] = [this.next, this.was]; this.fresh = false; }
    this.pVP.copy(this.VP); u.tDiffuse.value = readBuffer.texture; u.tNow.value = this.now.texture; u.tWas.value = this.was.texture; draw(this.main, this.renderToScreen ? null : writeBuffer); r.autoClear = auto;
  }
  dispose() { for (const t of [this.now, this.was, this.next]) t.dispose(); this.q.dispose(); }
}
