// @ts-nocheck
// WHAT THE STUFF DOES TO YOUR EYES. One pass over the finished street (index.ts puts it between the depth blur and the look). Every drug has its own picture,
// after what people who took it describe; none of it flashes, and the middle of the screen always stays clear enough to walk, drive and fight.
//   zo  Cali Zoap, a stogie   heavy lids, smoke in the air, gold light with a violet shadow, soft edges, time that drags a little behind
//   co / cr  cocaine, comedown   wide pupils: glare, hard edges, a narrow cold view, a fast heart, snow lights. After it: grey, flat and heavy
//   ls / lp  LSD and its patterns   surfaces breathe and drift, lace that lies on the street and the walls, a spectrum round the lights, trails behind whatever moves
//   pe  peyote   colours like jewels, woven rings of beads round you on the ground, an outline of light on every shape, desert air
//   am  amanita   things grow and shrink, the picture repeats itself, a dream that doesn't hold still
//   mh  mad honey   the slow heart, the street turning, light that comes and goes at the edges, everything thick and golden
//   ps  King Cap   roots and threads grow through the ground and up the walls and glow
//   al  ale, dizzy   you see two of everything, and the floor is a boat
//   md  MDMA   wide pupils and a warm haze: every light has a soft ring, colours like peaches, waves of warmth that roll out from you over the street, eyes that tremble now and then
//   xt  ecstasy   the same night, louder: lights pull into stars, pools of colour dance over the ground, rings go out from your feet on a slow beat, trails behind whoever moves
//   bt  bad trip · dm / dp / ds  DMT
// Patterns are counted from the street itself (depth -> where is this dot in the city?), so they lie still when you walk on. Two small pictures, half the size, are kept from frame to
// frame: the street now, and the street as it was a moment ago, moved along with the camera. The difference between the two is whatever moves: that's where the trails come from.
import * as THREE from 'three';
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
  vec3 hue(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
  vec3 rain(float t){ return 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + t)); }
  float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ return ns(p) * 0.55 + ns(p * 2.07 + 7.1) * 0.29 + ns(p * 4.3 + 3.7) * 0.16; }
  vec3 soft(vec2 uv, float r){ vec3 s = vec3(0.0); float lod = max(0.0, log2(r * 0.34 / px.y)); for (int i = 0; i < 12; i++) { float k = sqrt((float(i) + 0.5) / 12.0), a = float(i) * 2.39996; s += textureLod(tNow, uv + vec2(cos(a), sin(a)) * k * r / AS, lod).rgb; } return s / 12.0; }
  // a lace of seven waves that cross: never the same twice, and never a grid
  float lace(vec2 q, float t, out float fine){ float s = 0.0; fine = 0.0; for (int i = 0; i < 7; i++) { float a = float(i) * 0.44879, w = dot(q, vec2(cos(a), sin(a))); s += cos(w + t * (0.5 + 0.13 * float(i))); fine += cos(w * 2.618 - t * 0.4 + float(i)); } return s / 7.0; }
  // the same little piece, mirrored twelve times and laid side by side: carpet, tiles, lace
  float tile(vec2 q, float t){ const vec2 h = vec2(1.0, 1.7320508); vec2 a = mod(q, h) - h * 0.5, b = mod(q - h * 0.5, h) - h * 0.5, g = dot(a, a) < dot(b, b) ? a : b; float R = length(g), an = abs(mod(atan(g.y, g.x), 1.0471976) - 0.5235988); vec2 p = vec2(cos(an), sin(an)) * R; float u = 0.17 + 0.06 * sin(t * 0.7), v = 0.30 + 0.07 * sin(t * 0.5 + 1.0);
    return min(min(abs(length(p - vec2(u, 0.0)) - 0.13 - 0.03 * sin(t)), abs(length(p - vec2(v, 0.10)) - 0.10)), min(abs(p.y - 0.10 - 0.05 * sin(R * 14.0 - t)), abs(R - 0.46))); }
  // threads: where two slow noises cross the same height
  float root(vec2 q, float t){ vec2 w = vec2(ns(q * 0.7 + t * 0.03), ns(q * 0.7 + 9.0 - t * 0.02)) * 1.9; float a = abs(fbm(q + w) - 0.5), b = abs(fbm(q * 2.3 + w * 1.7 + 4.0) - 0.5); return max(smoothstep(0.045, 0.0, a), 0.7 * smoothstep(0.035, 0.0, b)); }
  void main(){
    vec2 uv = vUv, d0 = vUv - 0.5; float r0 = length(d0 * AS);
    vec3 P = wpos(vUv), W = P + vec3(off.x, 0.0, off.y), dx = dFdx(P), dy = dFdy(P), N = normalize(cross(dx, dy) + vec3(0.0, 1e-7, 0.0)); float low = step(min(P.y, P.y - me.y), 0.5), flat_ = max(smoothstep(0.55, 0.8, abs(N.y)), low), sky = hasZ > 0.5 ? 1.0 - step(0.9999, textureLod(tDepth, vUv, 0.0).r) : 1.0;
    vec2 S = mix(vec2(abs(N.x) > abs(N.z) ? W.z : W.x, W.y * 1.0), W.xz, max(low, step(0.67, abs(N.y))));   // a flat sheet laid over whatever is here: the ground, or the wall
    float mine = smoothstep(0.35, 1.5, length(P - me - vec3(0.0, 0.8, 0.0)));   // (you yourself stay who you are)
    // ---------------- where you think things are
    if (ls + ps + bt > 0.0) { vec3 b = vec3(sin(W.z * 0.9 + time * 0.62) + 0.6 * sin(W.x * 1.7 - time * 0.45 + W.y), 0.7 * sin(W.x * 0.8 + W.z * 0.6 + time * 0.8), cos(W.x * 0.8 - time * 0.55) + 0.6 * sin(W.z * 1.5 + time * 0.5 + W.y)); uv += (onto(VP, P + b * (ls * 0.085 + ps * 0.11) * mine) - onto(VP, P)) * sky; }   // it breathes, and it's the street that does it
    if (zo > 0.0) { float a = zo * 0.011 * sin(time * 0.31); vec2 d = (uv - 0.5) * AS; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; uv = 0.5 + d / AS * (1.0 - zo * (0.010 + 0.010 * sin(time * 0.43))); uv += zo * 0.0020 * vec2(sin(uv.y * 7.0 + time * 0.7), cos(uv.x * 6.0 + time * 0.6)) * smoothstep(0.1, 0.5, r0); }
    if (co > 0.0) { float b = pow(abs(sin(time * 3.3)), 12.0); uv = 0.5 + (uv - 0.5) * (1.0 - co * 0.007 * b); uv += co * 0.0007 * vec2(ns(vec2(time * 13.0, 1.0)) - 0.5, ns(vec2(time * 12.0, 5.0)) - 0.5); }
    if (cr > 0.0) uv.y += cr * 0.010 * (0.6 + 0.4 * sin(time * 0.5)) * (1.0 - uv.y) * smoothstep(0.0, 0.5, abs(uv.x - 0.5) + 0.2);
    if (pe > 0.0) uv.x += pe * 0.0016 * sin(W.z * 5.0 + time * 4.0) * smoothstep(0.35, 1.0, vUv.y);   // hot air, further off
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
    vec2 o = d * (ls * 0.009 + pe * 0.004 + co * 0.003 + am * 0.005);
    vec3 c = vec3(texture2D(tDiffuse, uv + o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - o).b);
    if (al + mh * 0.6 + am * 0.35 + cr * 0.3 > 0.0) {   // two of everything, and they don't agree where it is
      float w = al + mh * 0.6 + am * 0.35 + cr * 0.3; vec2 e = vec2(0.0085 * (0.35 + 0.65 * abs(sin(time * 0.47))), 0.0026 * sin(time * 0.71)) * min(1.2, w); c = mix(c, 0.5 * (textureLod(tDiffuse, uv + e, 0.0).rgb + textureLod(tDiffuse, uv - e, 0.0).rgb), min(0.85, w)); }
    if (wig > 0.01) { vec2 e = vec2(0.0030 * sin(time * 21.0), 0.0) + vec2(0.0022, 0.0); c = mix(c, (c + textureLod(tDiffuse, uv + e * wig, 0.0).rgb + textureLod(tDiffuse, uv - e * wig, 0.0).rgb) / 3.0, min(1.0, wig * 1.3)); }   // the eyes tremble, sideways, for a second or two: a smear and not a shake
    // whatever moved a moment ago is still a little bit there
    if (trail > 0.0) { vec3 g = texture2D(tWas, uv).rgb - texture2D(tNow, uv).rgb; float m = smoothstep(0.02, 0.10, dot(abs(g), vec3(0.34))); vec3 tint = mix(vec3(1.0), 0.45 + 1.1 * rain(dot(g, vec3(1.4)) + time * 0.07), min(1.0, ls + pe * 0.5 + xt * 0.9)); c = max(c + g * m * tint * trail, 0.0); }
    float l = dot(c, LU);

    if (zo > 0.0) {
      float e = smoothstep(0.16, 0.62, r0); vec3 s = soft(uv, 0.011 + 0.014 * e); c = mix(c, s, zo * (0.10 + 0.72 * e)); c += max(s - 0.28, 0.0) * zo * vec3(0.62, 0.50, 0.34);   // light runs over its edges
      l = dot(c, LU); c = mix(vec3(l), c, 1.0 + 0.42 * zo); c *= mix(vec3(1.0), mix(vec3(1.10, 0.90, 1.30), vec3(1.16, 1.05, 0.80), smoothstep(0.02, 0.42, l)), zo * 0.85);
      c = mix(c, c * (0.55 + 0.9 * rain(W.x * 0.045 + W.z * 0.03 + l * 0.9 + time * 0.035)), zo * 0.30);   // the grape candy in it
      vec2 q = vUv * AS * 2.1 + vec2(time * 0.035, -time * 0.05); float f = fbm(q + 1.3 * vec2(fbm(q + time * 0.03), fbm(q + 5.2 - time * 0.02))); float k = smoothstep(0.42, 0.78, f) * (0.16 + 0.84 * e); c = mix(c, vec3(0.50, 0.46, 0.54) * (0.45 + 0.9 * dot(s, LU)) + 0.03, zo * k * 0.50);   // somebody has been smoking in here
      float lid = 0.05 + 0.03 * sin(time * 0.5) + 0.16 * pow(0.5 + 0.5 * sin(time * 0.37), 14.0), top = smoothstep(0.0, 0.16, (1.0 - vUv.y) - lid * (1.0 - 1.5 * d0.x * d0.x)), bot = smoothstep(0.0, 0.14, vUv.y - lid * 0.45 * (1.0 - 1.5 * d0.x * d0.x)); c *= mix(1.0, top * bot, zo * 0.86);   // and your eyelids weigh a pound each
    }
    if (co > 0.0) {
      vec3 s = soft(uv, 0.006), g = soft(uv, 0.034); float e = smoothstep(0.24, 0.72, r0); c = max(c + (c - s) * co * 0.75, 0.0); c *= 1.0 + 0.24 * co; c += max(g - 0.26, 0.0) * co * vec3(0.62, 0.74, 0.95) * 0.9;   // pupils like plates: too much light, and every edge a knife
      l = dot(c, LU); c = mix(vec3(l), c, 1.0 - co * (0.10 + 0.40 * e)); c *= mix(vec3(1.0), vec3(0.90, 0.99, 1.14), co * 0.8); c = mix(c, c * c * 1.9 + c * 0.25, co * 0.28); c *= 1.0 - co * e * 0.62;
      for (int i = 0; i < 2; i++) { float fi = float(i); vec2 q = vUv * AS * (9.0 + fi * 6.0) + vec2(time * 0.10, -time * 0.16) * (fi * 2.0 - 1.0) + fi * 17.0, id = floor(q), f = fract(q) - 0.5; float a = h2(id + 3.0), t = time * (0.45 + 0.3 * a) + a * 40.0, on = smoothstep(0.55, 1.0, sin(t)) * step(0.72, h2(id + 11.0)); vec2 p = f - 0.3 * (vec2(h2(id + 5.0), h2(id + 7.0)) - 0.5); float di = length(p); c += vec3(0.80, 0.92, 1.0) * (exp(-di * di * 420.0) + 0.10 * exp(-di * 13.0)) * on * co * smoothstep(0.22, 0.5, r0) * 0.75; }   // snow lights, only from the corner of your eye
    }
    if (cr > 0.0) { float e = smoothstep(0.10, 0.66, r0); vec3 s = soft(uv, 0.008 + 0.010 * e); c = mix(c, s, cr * (0.28 + 0.45 * e)); c += max(s - 0.45, 0.0) * cr * 0.35; l = dot(c, LU); c = mix(c, vec3(l) * vec3(0.98, 0.97, 0.94), cr * 0.74); c = mix(c, c * 0.70 + 0.016, cr); c *= 1.0 - cr * e * 0.60; }

    if (ls > 0.0) {
      vec3 s = soft(uv, 0.030); vec2 hd = d0 * 0.055; vec3 sp = vec3(dot(textureLod(tNow, uv + hd * 1.5, 0.0).rgb, LU), dot(textureLod(tNow, uv + hd, 0.0).rgb, LU), dot(textureLod(tNow, uv + hd * 0.5, 0.0).rgb, LU)); c += (max(s - 0.34, 0.0) * 0.55 + max(sp - 0.50, 0.0) * 0.55) * ls * mix(vec3(1.0), rain(r0 * 2.0), 0.35);   // every light carries its own small rainbow
      l = dot(c, LU); c = mix(vec3(l), c, 1.0 + 0.55 * ls); c = mix(c, c * (0.50 + 1.05 * rain(l * 1.3 + W.x * 0.05 - W.z * 0.06 + W.y * 0.10 + time * 0.05)), ls * 0.34);   // oil on water: the colours slide, the light stays
    }
    if (lp > 0.0) {
      float w1 = 0.5 + 0.5 * sin(time * 0.33 + W.x * 0.16 + sin(W.z * 0.21 + time * 0.11) * 1.6), zone = 0.38 + 0.62 * w1, t = time * 0.55, f1, f2; vec2 q = S * 4.3 + 0.35 * vec2(sin(S.y * 1.3 + t * 0.6), cos(S.x * 1.2 - t * 0.5));
float a = lace(q, t, f1), aw = fwidth(a) + 0.012, k = abs(fract(a * 1.5 + time * 0.03) - 0.5) * 2.0, ln = smoothstep(1.0 - min(0.9, aw * 3.0 + 0.10), 1.0, k), fi = smoothstep(0.55, 1.0, f1 / 3.2);
      vec2 tq = S * 0.62 + 0.10 * vec2(sin(S.y * 0.9 + t * 0.5), cos(S.x * 0.8 - t * 0.4)); float g = tile(tq, t), gw = length(fwidth(tq)) * 0.9 + 0.006, tl = smoothstep(gw + 0.012, 0.004, g), g2 = tile(tq * 2.0 + 0.5, t * 0.8 + 2.0), tl2 = smoothstep(gw * 2.0 + 0.016, 0.006, g2), ring = 0.5 + 0.5 * sin(g * 70.0 - time * 0.9);
      vec3 col = rain(a * 0.5 + g * 2.2 + S.x * 0.03 + S.y * 0.04 + time * 0.05); float am_ = lp * zone * mine * sky * (1.0 - 0.9 * bt), li = 0.16 + 0.95 * sqrt(max(0.0, dot(c, LU))), pat = max(tl, 0.55 * tl2);
      c = c * (1.0 - am_ * 0.36 * (1.0 - pat)) + col * li * am_ * (tl * 0.38 + tl2 * 0.15 + ln * 0.14 + fi * 0.10 + ring * 0.10 * (1.0 - tl));   // carpets and lace, laid on the street like frost on a window
    }
    if (pe > 0.0) {
      l = dot(c, LU); c = max(mix(vec3(l), c, 1.0 + 0.85 * pe), 0.0); c += c * c * pe * 0.55; c *= mix(vec3(1.0), vec3(1.14, 1.0, 0.84), pe * 0.7);
      vec2 v = P.xz - me.xz; float R = length(v), an = atan(v.y, v.x), pet = abs(fract(an / 6.2831 * 16.0) - 0.5) * 2.0, q = R * 2.3 - time * 0.22 + 0.55 * pet * smoothstep(0.6, 2.0, R), id = floor(q), f = fract(q), n = max(8.0, floor(R * 2.3 + 0.5) * 9.0), be = length(vec2((fract(an / 6.2831 * n) - 0.5) * 6.2831 * R / n * 2.3, f - 0.5)), bead = smoothstep(0.44, 0.30, be), shine = smoothstep(0.20, 0.0, length(vec2((fract(an / 6.2831 * n) - 0.5) * 6.2831 * R / n * 2.3 + 0.12, f - 0.66)));
      float k = mod(id, 6.0); vec3 col = k < 0.5 ? vec3(0.86, 0.10, 0.05) : k < 1.5 ? vec3(1.0, 0.40, 0.03) : k < 2.5 ? vec3(1.0, 0.76, 0.12) : k < 3.5 ? vec3(0.04, 0.58, 0.52) : k < 4.5 ? vec3(0.10, 0.20, 0.78) : vec3(0.72, 0.08, 0.46);
      float wave = 0.5 + 0.5 * sin(R * 0.75 - time * 0.6), on = pe * flat_ * sky * smoothstep(0.7, 1.5, R) * (1.0 - smoothstep(6.5, 12.0, R)) * (0.25 + 0.75 * wave), li = 0.20 + 1.0 * sqrt(max(0.0, l)); c = mix(c, col * li * (0.30 + 0.70 * bead) + shine * bead * 0.22 * li, on * 0.48);   // rings of beads, one colour a row, and you in the middle
      if (flat_ < 0.9) { vec2 b = S * 1.9; float g = min(abs(fract(b.x + b.y) - 0.5), abs(fract(b.x - b.y) - 0.5)); c += rain(floor(b.x + b.y) * 0.17 + 0.05) * smoothstep(0.07, 0.0, g) * (1.0 - flat_) * pe * mine * sky * li * 0.20; }
      if (hasZ > 0.5) { float z0 = length(P - me), e = 0.0; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + 0.4; vec3 Q = wpos(vUv + vec2(cos(a), sin(a)) * px * 3.2); e = max(e, abs(dot(Q - P, N))); } e = smoothstep(0.16, 0.6, e); c += rain(P.y * 0.25 + time * 0.10 + W.x * 0.06) * vec3(1.0, 0.9, 0.7) * e * pe * sky * 0.34; }   // and everything that stands has a line of light round it
      c = mix(c, c * vec3(1.05, 0.52, 0.26), pe * smoothstep(0.34, 0.86, r0) * 0.72);
    }
    if (ps > 0.0) {
      float grow = smoothstep(-0.2, 0.9, sin(length(W.xz - me.xz - off) * 0.55 - time * 0.5)), v = root(S * 0.95, time), v2 = root(S * 2.4 + 20.0, time * 1.4) * 0.6, k = max(v, v2 * grow), li = 0.10 + 0.8 * sqrt(max(0.0, dot(c, LU))); vec3 g = mix(vec3(0.50, 0.16, 0.95), vec3(1.0, 0.70, 0.20), smoothstep(0.25, 0.8, fbm(S * 0.5 + time * 0.04)));
      l = dot(c, LU); c = mix(vec3(l), c, 1.0 + 0.35 * ps) * mix(vec3(1.0), mix(vec3(0.94, 0.84, 1.26), vec3(1.10, 1.03, 0.84), smoothstep(0.05, 0.5, l)), ps * 0.8); c *= 1.0 - ps * mine * sky * 0.20 * smoothstep(0.35, 0.7, fbm(S * 1.7)); c += g * k * li * (0.40 + 0.60 * grow) * ps * mine * sky * 1.15; }
    if (am > 0.0) {
      float e = smoothstep(0.14, 0.6, r0); vec3 s = soft(uv, 0.016), z1 = textureLod(tWas, 0.5 + (uv - 0.5) * (0.90 - 0.03 * sin(time * 0.3)), 0.0).rgb, z2 = textureLod(tWas, 0.5 + (uv - 0.5) * (0.78 - 0.05 * sin(time * 0.23)), 0.0).rgb; c = mix(c, c * 0.55 + z1 * 0.34 + z2 * 0.22, am * (0.12 + 0.66 * e));   // it happened before, a little smaller
      c = mix(c, 1.0 - (1.0 - min(c, 1.0)) * (1.0 - min(s * 0.45, 1.0)), am * 0.55); l = dot(c, LU); float red = clamp((c.r - max(c.g, c.b)) * 5.0, 0.0, 1.0); c = mix(vec3(l), c, 1.0 + am * (0.12 + 0.9 * red)); c *= mix(vec3(1.0), vec3(1.13, 0.97, 0.93), am * 0.7); c = mix(c, vec3(0.90, 0.80, 0.76) * (0.30 + 0.5 * dot(s, LU)), am * smoothstep(0.34, 0.80, r0 + 0.05 * sin(atan(d0.y, d0.x) * 5.0 + time * 0.4)) * 0.62);
    }
    if (mh > 0.0) {
      float e = smoothstep(0.12, 0.58, r0), beat = 0.5 + 0.5 * sin(time * 4.2), slow = 0.5 + 0.5 * sin(time * 0.62); vec3 s = soft(uv, 0.010 + 0.022 * e); c = mix(c, s, mh * (0.16 + 0.66 * e)); c += max(s - 0.24, 0.0) * mh * vec3(0.72, 0.48, 0.14); l = dot(c, LU); c = mix(c, mix(vec3(l) * vec3(1.42, 0.92, 0.34), c * vec3(1.20, 0.98, 0.62), 0.55), mh * 0.72); c *= 1.0 - mh * (0.05 * beat + 0.07 * slow);
      float an = atan(d0.y, d0.x), sw = 0.5 + 0.5 * sin(an * 3.0 + log(r0 + 0.03) * 5.0 + time * 0.55), th = fbm(vec2(cos(an), sin(an)) * 2.4 + vec2(r0 * 2.0 - time * 0.07, 3.0)); vec3 light = vec3(1.0, 0.72, 0.26), dark = vec3(0.10, 0.045, 0.008); c = mix(c, mix(dark, light, smoothstep(0.25, 0.85, sw * 0.6 + th * 0.5) * (0.28 + 0.52 * slow)), mh * smoothstep(0.34 + 0.05 * beat, 0.80, r0 + (th - 0.5) * 0.22) * 0.80);   // light, dark, light: at the edge of a golden well
    }
    if (al > 0.0) { float e = smoothstep(0.16, 0.66, r0); vec3 s = soft(uv, 0.006 + 0.022 * e); c = mix(c, s, al * (0.14 + 0.70 * e)); c += max(s - 0.34, 0.0) * al * vec3(0.60, 0.44, 0.24); c *= mix(vec3(1.0), vec3(1.12, 1.0, 0.84), al * 0.7); c *= 1.0 - al * e * 0.42; }
    if (md + xt > 0.0) {
      float e = smoothstep(0.14, 0.62, r0), m = min(1.0, md + xt * 0.6), R = length(P.xz - me.xz), li; vec3 s = soft(uv, 0.014 + 0.014 * e), g = soft(uv, 0.052); c = mix(c, s, m * (0.08 + 0.50 * e)); float room = 1.0 - 0.82 * smoothstep(0.12, 0.85, dot(g, LU)); c += max(g - 0.20, 0.0) * (md * vec3(0.95, 0.60, 0.46) + xt * vec3(0.55, 0.34, 0.62)) * room;   // everything has soft edges, and every light is a little too kind
      vec3 ring = vec3(0.0); for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854 + 0.2; vec2 q = vec2(cos(a), sin(a)) / AS; ring += vec3(dot(textureLod(tNow, uv + q * 0.046, 2.0).rgb, LU), dot(textureLod(tNow, uv + q * 0.039, 2.0).rgb, LU), dot(textureLod(tNow, uv + q * 0.032, 2.0).rgb, LU)); } c += max(ring / 8.0 - 0.34, 0.0) * 0.7 * m * room;   // the ring round a lamp when your pupils are plates
      l = dot(c, LU); c = mix(vec3(l), c, 1.0 + 0.30 * md + 0.55 * xt); c *= mix(vec3(1.0), mix(vec3(1.16, 0.90, 1.10), vec3(1.13, 1.01, 0.88), smoothstep(0.03, 0.45, l)), md * 0.9); c = mix(c, c * (0.94 - 0.12 * (1.0 - room)) + vec3(0.016, 0.007, 0.010), md * 0.8);
      li = (0.10 + 0.75 * sqrt(max(0.0, l))) * (0.30 + 0.70 * room);
      if (md > 0.0) { float w = fract(time * 0.16 - R * 0.085), wave = smoothstep(0.0, 0.35, w) * smoothstep(1.0, 0.45, w), near_ = exp(-R * 0.30), vel = 0.75 + 0.5 * fbm(S * 2.2 + time * 0.10); c += vec3(1.0, 0.50, 0.34) * li * vel * (wave * (0.16 + 0.34 * near_) + 0.16 * near_) * md * sky; c = mix(c, vec3(1.0, 0.62, 0.52) * (0.22 + 0.62 * dot(s, LU)), md * smoothstep(0.36, 0.88, r0 + 0.03 * sin(time * 0.8)) * 0.44); }   // it comes in waves, from your own chest outwards
      if (xt > 0.0) {
        vec3 st = vec3(0.0); for (int i = 1; i <= 9; i++) { float k = (float(i) - 0.5 + 0.9 * (h2(vUv * 917.0) - 0.5)) * 0.0085, f = 1.0 - float(i) / 10.0; vec2 a = vec2(k, 0.0), b = vec2(k * 0.5, k * 0.866 * 1.36), n = vec2(k * 0.5, -k * 0.866 * 1.36); vec3 q = max(textureLod(tNow, uv + a, 1.6).rgb - 0.62, 0.0) + max(textureLod(tNow, uv - a, 1.6).rgb - 0.62, 0.0) + max(textureLod(tNow, uv + b, 1.6).rgb - 0.62, 0.0) + max(textureLod(tNow, uv - b, 1.6).rgb - 0.62, 0.0) + max(textureLod(tNow, uv + n, 1.6).rgb - 0.62, 0.0) + max(textureLod(tNow, uv - n, 1.6).rgb - 0.62, 0.0); st += min(q, 1.5) * f * mix(vec3(1.0), rain(float(i) * 0.09 + time * 0.05), 0.55); } c += st * 0.10 * xt * room;   // every lamp is a star
        vec3 pool = vec3(0.0); for (int i = 0; i < 5; i++) { float fi = float(i), a = fi * 1.2566 + time * (0.34 + 0.06 * fi) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0); vec2 q = P.xz - me.xz - vec2(cos(a) * (4.2 + 1.6 * sin(time * 0.5 + fi)), sin(a * 1.1 + fi) * 3.4); float di = length(q); pool += rain(fi * 0.21 + 0.84 + 0.05 * sin(time * 0.3)) * (smoothstep(2.1, 1.1, di) * 0.55 + exp(-di * di * 0.16) * 0.35); }   // somebody hung a disco over the street
        float be = fract(time * 0.95), rg = exp(-pow((R - be * 8.0) * 1.5, 2.0)) * (1.0 - be) * smoothstep(0.5, 1.4, R); c = c * (1.0 - xt * 0.16 * sky) + pool * li * xt * sky * 0.62 * (0.35 + 0.65 * flat_) + rain(R * 0.07 + time * 0.08) * li * rg * xt * sky * flat_ * 0.95;
        c = mix(c, c * mix(vec3(1.25, 0.62, 1.15), vec3(0.58, 1.10, 1.28), smoothstep(-0.35, 0.35, d0.x + 0.18 * sin(time * 0.4))), xt * e * 0.55); }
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
      float v = root(S * 1.25 + 40.0, time * 2.0);   // veins, in the ground and up the walls
      c = mix(c, c * vec3(0.55, 0.03, 0.04) + vec3(0.05, 0.0, 0.002) * beat, v * bt * 0.72 * mine);
      float gr = fract(sin(dot(vUv * vec2(1013.0, 787.0) + fract(time * 7.0), vec2(12.9898, 78.233))) * 43758.5453);
      c += (gr - 0.5) * 0.09 * bt;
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
    const on = any > 0.002 && show; if (on && !this.enabled) this.fresh = true; this.enabled = on; if (!on) return; if (!game.pause) this.t += dt; u.time.value = this.t;
    const at = game.world?.def?.cityAt, X = at ? at[0] * S_T : 0, Z = at ? at[1] * S_T : 0; if (X !== u.off.value.x || Z !== u.off.value.y) { this.fresh = true; u.off.value.set(X, Z); } u.me.value.copy(me);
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
