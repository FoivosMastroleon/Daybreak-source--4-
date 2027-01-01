// WHAT THE CITY SOUNDS LIKE WHEN NOBODY DOES ANYTHING: birds in the morning where there are trees, crickets at night where there's grass, waves and gulls by the water, wind on the mountain
// and up on the roofs. All of it made on the spot, like the engines in motor.ts: three loops whose loudness follows where you stand, and a bird now and then. It costs next to nothing: twice
// a second it looks at the tiles around you, and the rest is the sound card's work. Part of the sound effects (Settings > Audio).
import { T } from './core';
import { sfx } from './sfx';
import { near } from './near';
import type { Game } from './game';

type Bed = { src: AudioBufferSourceNode; lp: BiquadFilterNode; g: GainNode; pan: StereoPannerNode };
const A = { c: null as AudioContext | null, wind: null as Bed | null, sea: null as Bed | null, cric: null as Bed | null, t: 0, green: 0, water: 0, side: 0, sky: 0, wild: 0, bird: 2, gull: 6, owl: 20, sung: { bird: 0, gull: 0, owl: 0 }, lv: { wind: 0, sea: 0, cric: 0 } };
/** two seconds and more of hiss, soft at the seam so that the loop can't be heard */
function hiss(c: AudioContext) { const n = Math.floor(c.sampleRate * 3.7), k = Math.floor(c.sampleRate * 0.4), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), w = new Float32Array(n + k); let q = 0; for (let i = 0; i < w.length; i++) { q = 0.94 * q + 0.06 * (Math.random() * 2 - 1); w[i] = q * 3.2; } for (let i = 0; i < n; i++) d[i] = i < k ? w[i] * Math.sqrt(i / k) + w[n + i] * Math.sqrt(1 - i / k) : w[i]; return b; }
/** a field of crickets: a few of them, each with his own note and his own idea of time */
function field(c: AudioContext) { const R = c.sampleRate, n = Math.floor(R * 6), b = c.createBuffer(1, n, R), d = b.getChannelData(0); for (const [f, per, off, v] of [[4150, 0.75, 0, 0.5], [4420, 1, 0.31, 0.34], [3880, 1.5, 0.62, 0.3], [4700, 0.6, 0.1, 0.16]]) for (let t0 = off; t0 < 6; t0 += per) for (let p = 0; p < 3; p++) { const s = Math.floor((t0 + p * 0.042) * R), l = Math.floor(0.03 * R); for (let i = 0; i < l; i++) { const u = i / l; d[(s + i) % n] += Math.sin(6.2832 * f * (s + i) / R) * Math.sin(u * 3.1416) ** 1.4 * v; } } return b; }
const bed = (c: AudioContext, out: AudioNode, buf: AudioBuffer, f: number, type: BiquadFilterType = 'lowpass'): Bed => { const src = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain(), pan = c.createStereoPanner(); src.buffer = buf; src.loop = true; lp.type = type; lp.frequency.value = f; g.gain.value = 0; src.connect(lp); lp.connect(g); g.connect(pan); pan.connect(out); src.start(); return { src, lp, g, pan }; };
const stop = (b: Bed | null) => { if (b) try { b.src.stop(); b.pan.disconnect(); } catch { /* gone */ } };
function silence() { stop(A.wind); stop(A.sea); stop(A.cric); A.wind = A.sea = A.cric = null; A.c = null; A.lv.wind = A.lv.sea = A.lv.cric = 0; }

/** one note of a throat: from f0 over f1 to f2 */
function note(c: AudioContext, out: AudioNode, t: number, f0: number, f1: number, f2: number, dur: number, vol: number, pan: number, type: OscillatorType = 'sine') { const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.4); o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); p.pan.value = pan; o.connect(g); g.connect(p); p.connect(out); o.start(t); o.stop(t + dur + 0.03); o.onended = () => p.disconnect(); }
const R = (a: number, b: number) => a + Math.random() * (b - a);
/** four kinds of birds */
function bird(c: AudioContext, out: AudioNode, vol: number) {
  const t = c.currentTime + 0.02, pan = R(-0.8, 0.8), v = vol * R(0.4, 1), f = R(0.85, 1.2), k = Math.floor(Math.random() * 4);
  if (k === 0) for (let i = 0, n = 2 + Math.floor(R(0, 3)); i < n; i++) note(c, out, t + i * 0.16, 2900 * f, 4300 * f, 3300 * f, 0.1, 0.05 * v, pan);                      // tseep tseep
  else if (k === 1) { note(c, out, t, 3900 * f, 3900 * f, 3700 * f, 0.26, 0.045 * v, pan); note(c, out, t + 0.34, 3100 * f, 3150 * f, 2950 * f, 0.34, 0.045 * v, pan); }   // two long notes
  else if (k === 2) for (let i = 0; i < 9; i++) note(c, out, t + i * 0.058, (3400 + (i % 2) * 700) * f, (3900 + (i % 2) * 500) * f, 3300 * f, 0.05, 0.035 * v, pan);      // a trill
  else for (let i = 0; i < 4; i++) { const q = [2300, 2900, 2500, 3500][Math.floor(Math.random() * 4)] * f; note(c, out, t + i * R(0.15, 0.2), q, q * 1.16, q * 0.9, 0.13, 0.045 * v, pan); }   // a blackbird making it up
}
const gull = (c: AudioContext, out: AudioNode, vol: number) => { const t = c.currentTime + 0.02, pan = R(-0.7, 0.7), n = 2 + Math.floor(R(0, 3)), f = R(0.9, 1.1); for (let i = 0; i < n; i++) { note(c, out, t + i * 0.34, 1050 * f, 1650 * f, 1000 * f, 0.28, 0.03 * vol, pan, 'triangle'); note(c, out, t + i * 0.34, 2100 * f, 3300 * f, 2000 * f, 0.26, 0.009 * vol, pan, 'sawtooth'); } };
const owl = (c: AudioContext, out: AudioNode, vol: number) => { const t = c.currentTime + 0.02, pan = R(-0.7, 0.7); for (const [d, l] of [[0, 0.3], [0.7, 0.16], [0.95, 0.5]]) note(c, out, t + d, 370, 395, 350, l, 0.06 * vol, pan); };

/** what's around you: how green it is, and how far the water (0 to 1, and on which side) */
function look(g: Game) {
  const d = g.drive as any, b = g.brawl?.bodies.find((q: any) => q.ctl === 'p1') as any, px = d ? d.x : b ? b.x : g.player.px + 8, py = d ? d.y : b ? b.y : g.player.py + 8; let green = 0, n = 0, best = 99, side = 0;
  const areas: any[] = [{ w: g.world, dx: 0, dy: 0 }, ...near(g).filter(q => q.d < 14)];
  for (const a of areas) { const x = px / T - a.dx, y = py / T - a.dy, G = a.w.def.ground, W = a.w.w, H = a.w.h, wet = !!a.w.def.water; for (let j = -14; j <= 14; j += 1) { const Y = Math.floor(y + j), r = G[Y]; if (!r) continue; for (let i = -14; i <= 14; i++) { const X = Math.floor(x + i); if (X < 0 || X >= W || Y >= H) continue; const c = r[X]; if (wet && c === 'X') { const q = Math.hypot(i, j); if (q < best) { best = q; side = i; } } if (Math.abs(i) < 9 && Math.abs(j) < 9) { n++; if ('.,"'.includes(c)) green++; } } }
    for (const o of a.w.def.objs as any[]) if ((o.t === 'tree' || o.t === 'pine' || o.t === 'palm' || o.t === 'orange' || o.t === 'cypress') && Math.abs(o.x - x) < 10 && Math.abs(o.y - y) < 10) green += 6; }
  A.green = Math.min(1, green / Math.max(60, n) * 1.5); A.water = best > 14 ? 0 : (1 - best / 15) ** 1.4; A.side = best > 14 ? 0 : Math.max(-0.7, Math.min(0.7, side / 12));
  const m = g.save.map; A.wild = m === 'mountain' ? 0.8 : m === 'flats' ? 0.7 : m === 'forest' || m === 'lake' ? 0.45 : m === 'overlook' || m === 'panorama' ? 0.35 : m === 'harbor' ? 0.3 : 0.1;
}

export function ambient(g: Game, dt: number) {
  const bus = sfx.bus(), def = g.world?.def as any, out = !!def && g.scene !== 'title' && !def.indoor && !def.dream && !g.cine && g.save.map !== 'cave';
  if (!bus) { if (A.c) silence(); return; } if (A.c && A.c !== bus.c) silence(); if (!A.c && !out) return; const c = bus.c as AudioContext; if (!A.c) { A.c = c; A.t = 0; }
  if (out && (A.t -= dt) <= 0) { A.t = 0.5; look(g); }
  const h = g.hour, fl = (g as any).flyH > 0 ? 1 : 0, up = (g.player.z || 0) > 2.5 || fl ? 1 : 0; A.sky += (up - A.sky) * Math.min(1, dt * 1.5);
  const night = h >= 21 || h < 5 ? 1 : h >= 20 ? h - 20 : h < 6 ? 6 - h : 0, day = h >= 6 && h < 19 ? 1 : h >= 5 && h < 6 ? h - 5 : h >= 19 && h < 20 ? 20 - h : 0, dawn = h >= 5 && h < 9 ? 1.8 : 1, K = !out ? 0 : (g.pause ? 0.35 : 1) * (1 - Math.min(1, g.fade)) * (g.drive ? 0.45 : 1) * (g.ui.say ? 0.7 : 1), t = c.currentTime;
  const gust = 0.72 + 0.28 * Math.sin(g.clock * 0.43) * Math.sin(g.clock * 0.171 + 1), swell = 0.5 + 0.5 * Math.sin(g.clock * 0.78 + 0.6 * Math.sin(g.clock * 0.21)), L = A.lv;
  L.wind = K * Math.min(1, A.wild + 0.4 * A.sky + 0.35 * fl) * gust; L.sea = K * A.water * (0.35 + 0.65 * swell * swell); L.cric = K * night * (0.12 + 0.88 * A.green) * (1 - 0.6 * A.sky);
  const on = (b: Bed | null, k: number, mk: () => Bed) => b || (k > 0.01 ? mk() : null);
  A.wind = on(A.wind, L.wind, () => bed(c, bus.out, hiss(c), 420)); A.sea = on(A.sea, L.sea, () => bed(c, bus.out, hiss(c), 760)); A.cric = on(A.cric, L.cric, () => bed(c, bus.out, field(c), 3000, 'highpass'));
  if (A.wind) { A.wind.g.gain.setTargetAtTime(0.085 * L.wind, t, 0.4); A.wind.lp.frequency.setTargetAtTime(300 + 420 * gust * (0.5 + A.sky), t, 0.5); }
  if (A.sea) { A.sea.g.gain.setTargetAtTime(0.16 * L.sea, t, 0.25); A.sea.lp.frequency.setTargetAtTime(420 + 900 * swell * swell, t, 0.3); A.sea.pan.pan.setTargetAtTime(A.side, t, 0.4); }
  if (A.cric) A.cric.g.gain.setTargetAtTime(0.03 * L.cric, t, 0.6);
  if (K < 0.05) return;
  if (day > 0 && (A.bird -= dt * (0.15 + A.green) * day * dawn) <= 0) { A.bird = R(0.8, 3.6); bird(c, bus.out, K * (0.35 + 0.65 * A.green)); A.sung.bird++; }
  if (day > 0 && A.water > 0.1 && g.save.map !== 'lake' && (A.gull -= dt) <= 0) { A.gull = R(7, 18); gull(c, bus.out, K * (0.4 + 0.6 * A.water)); A.sung.gull++; }
  if (night > 0.5 && A.green > 0.5 && (A.owl -= dt) <= 0) { A.owl = R(22, 50); owl(c, bus.out, K); A.sung.owl++; }
}
(window as any).__ambient = A;
