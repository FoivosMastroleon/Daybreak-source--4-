// Engines, tyres and wind, all made on the spot. Your own car has a proper motor (it idles, pulls, changes gear, and lets go when
// you do); the three nearest other cars hum past, louder when close, on the side of the street they're on.
import type { Game } from './game';
import { sfx } from './sfx';
import { maxSpeed } from './vehicles';

type Kind = 'car' | 'sport' | 'bike' | 'scooter';
const SPEC: Record<Kind, { idle: number; top: number; gears: number; dark: number; raw: number; vol: number }> = {
  car: { idle: 31, top: 96, gears: 4, dark: 300, raw: 0.5, vol: 0.15 }, sport: { idle: 36, top: 128, gears: 5, dark: 420, raw: 0.7, vol: 0.16 },
  bike: { idle: 42, top: 150, gears: 5, dark: 460, raw: 0.85, vol: 0.13 }, scooter: { idle: 58, top: 168, gears: 1, dark: 620, raw: 0.75, vol: 0.085 } };
const waves = new WeakMap<any, Map<string, PeriodicWave>>(), noiseB = new WeakMap<any, AudioBuffer>();
/** cylinders firing: strong low notes, uneven overtones (raw = how much of them) */
function wave(c: AudioContext, raw: number) { let m = waves.get(c); if (!m) waves.set(c, m = new Map()); const k = raw.toFixed(2); let w = m.get(k); if (!w) { const n = 20, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) { const a = [1, 0.8, 0.42, 0.62, 0.26, 0.34][(i - 1) % 6] / Math.pow(i, 1.55 - 0.6 * raw); re[i] = a * Math.cos(i * 1.7); im[i] = a * Math.sin(i * 1.7); } w = c.createPeriodicWave(re, im); m.set(k, w); } return w; }
function noise(c: AudioContext) { let b = noiseB.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = b.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; q = 0.86 * q + 0.14 * w; d[i] = q * 1.6 + w * 0.25; } noiseB.set(c, b); } return b; }

/** one motor: two oscillators an octave apart through a lowpass that opens with the gas, tyres/wind as noise, and a pan */
class Motor {
  private o1: OscillatorNode; private o2: OscillatorNode; private lp: BiquadFilterNode; private g: GainNode; private road: GainNode; private rf: BiquadFilterNode; private skid: GainNode; private sf: BiquadFilterNode; private pan: StereoPannerNode; private n: AudioBufferSourceNode; private lfo: OscillatorNode;
  kind: Kind; gear = 1; rpm = 0; key: any = null; private load = 0;
  constructor(private c: AudioContext, out: AudioNode, kind: Kind) {
    this.kind = kind; const S = SPEC[kind]; this.pan = c.createStereoPanner(); this.pan.connect(out); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = S.dark; this.lp.Q.value = 0.8; this.g = c.createGain(); this.g.gain.value = 0; this.lp.connect(this.g); this.g.connect(this.pan);
    this.o1 = c.createOscillator(); this.o1.setPeriodicWave(wave(c, S.raw)); this.o2 = c.createOscillator(); this.o2.setPeriodicWave(wave(c, S.raw * 0.6)); this.o2.detune.value = 9; const a = c.createGain(), b = c.createGain(); a.gain.value = 0.62; b.gain.value = 0.5; this.o1.connect(a); this.o2.connect(b); a.connect(this.lp); b.connect(this.lp);
    this.lfo = c.createOscillator(); this.lfo.frequency.value = 11; const lg = c.createGain(); lg.gain.value = 1.1; this.lfo.connect(lg); lg.connect(this.o1.frequency);   // it never runs perfectly even
    this.n = c.createBufferSource(); this.n.buffer = noise(c); this.n.loop = true; this.rf = c.createBiquadFilter(); this.rf.type = 'bandpass'; this.rf.frequency.value = 420; this.rf.Q.value = 0.5; this.road = c.createGain(); this.road.gain.value = 0; this.n.connect(this.rf); this.rf.connect(this.road); this.road.connect(this.pan);
    this.sf = c.createBiquadFilter(); this.sf.type = 'bandpass'; this.sf.frequency.value = 1350; this.sf.Q.value = 7; this.skid = c.createGain(); this.skid.gain.value = 0; this.n.connect(this.sf); this.sf.connect(this.skid); this.skid.connect(this.pan);
    this.o1.frequency.value = this.o2.frequency.value = S.idle; for (const q of [this.o1, this.o2, this.lfo]) q.start(); this.n.start(0, Math.random());
  }
  /** u = speed 0..1 of what it can do, gas 0..1, skid 0..1, vol 0..1 */
  set(u: number, gas: number, skid: number, vol: number, pan: number, dt: number) {
    const S = SPEC[this.kind], t = this.c.currentTime, n = S.gears, lo = (k: number) => (k - 1) / n * 0.82, hi = (k: number) => k / n; if (this.gear < n && u > hi(this.gear) * 0.97) this.gear++; else if (this.gear > 1 && u < lo(this.gear) * 0.9) this.gear--;
    const base = this.gear === 1 ? 0 : 0.34, r = Math.min(1, Math.max(0, base + (1 - base) * (u - (this.gear === 1 ? 0 : lo(this.gear))) / Math.max(0.05, hi(this.gear) - (this.gear === 1 ? 0 : lo(this.gear)))));
    this.rpm += (Math.max(r, gas * 0.22 * (1 - u)) - this.rpm) * Math.min(1, dt * 9); this.load += (gas - this.load) * Math.min(1, dt * 7);
    const f = S.idle + (S.top - S.idle) * this.rpm; this.o1.frequency.setTargetAtTime(f, t, 0.03); this.o2.frequency.setTargetAtTime(f / 2, t, 0.03);
    this.lp.frequency.setTargetAtTime(S.dark * (0.8 + 1.5 * this.rpm + 1.3 * this.load), t, 0.05); this.g.gain.setTargetAtTime(S.vol * vol * (0.5 + 0.25 * this.rpm + 0.4 * this.load), t, 0.05);
    this.rf.frequency.setTargetAtTime(320 + 560 * u, t, 0.08); this.road.gain.setTargetAtTime(0.1 * u * u * vol, t, 0.08); this.skid.gain.setTargetAtTime(0.5 * skid * vol, t, skid > 0.05 ? 0.03 : 0.07); this.sf.frequency.setTargetAtTime(1150 + 420 * skid, t, 0.05); this.pan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, pan)), t, 0.08);
  }
  quiet() { const t = this.c.currentTime; for (const q of [this.g, this.road, this.skid]) q.gain.setTargetAtTime(0, t, 0.06); }
  end() { this.quiet(); const t = this.c.currentTime + 0.4; for (const q of [this.o1, this.o2, this.lfo, this.n]) try { q.stop(t); } catch { /* already */ } setTimeout(() => { try { this.pan.disconnect(); } catch { /* gone */ } }, 700); }
}
let mine: Motor | null = null, others: Motor[] = [], ctx: AudioContext | null = null, wasV = 0, wasA = 0, still = 0;
const kindOf = (v: any): Kind => v.kind === 'bike' ? 'bike' : v.kind === 'scooter' ? 'scooter' : v.sport || v.police ? 'sport' : 'car';
export function motors(g: Game, dt: number) {
  const bus = sfx.bus(); if (!bus || bus.c !== ctx) { if (mine || others.length) { mine?.end(); for (const o of others) o.end(); } mine = null; others = []; ctx = bus ? bus.c : null; if (!bus) return; }
  const c = bus!.c, out = bus!.out, on = g.scene === 'world' && !g.pause && !g.cine && !g.world.def.indoor && g.fade < 0.6, d: any = g.drive; dt = Math.max(0.001, Math.min(0.1, dt));
  // ---- yours
  if (on && d) {
    if (mine && (mine.key !== d || mine.kind !== kindOf(d))) { mine.end(); mine = null; } if (!mine) { mine = new Motor(c, out, kindOf(d)); mine.key = d; wasV = d.speed; wasA = d.ang; }
    const v = Math.abs(d.speed), acc = (v - wasV) / dt, turn = Math.abs(Math.atan2(Math.sin(d.ang - wasA), Math.cos(d.ang - wasA))) / dt; wasV = v; wasA = d.ang; const u = Math.min(1, v / maxSpeed(d)), slide = Math.max(0, turn * v - 175) / 120, brake = acc < -230 && v > 34 ? Math.min(1, v / 90) : 0;
    mine.set(u, acc > 4 ? 1 : acc > -25 && v > 8 ? 0.35 : 0, Math.min(1, Math.max(slide, brake)) * (d.kind === 'scooter' ? 0.5 : 1), 1, 0, dt);
  } else if (mine) { mine.end(); mine = null; }
  // ---- the others: the three you would hear best
  const p: any = g.player, X = d ? d.x : p.px + 8, Y = d ? d.y : p.py + 8, l: { k: any; r: number; x: number; v: number; kind: Kind; max: number }[] = [];
  if (on) {
    for (const q of g.world.activeCars() as any[]) { const x = q.x + q.w / 2, y = q.y + q.h / 2, r = Math.hypot(x - X, y - Y); if (r < 170) l.push({ k: q, r, x, v: Math.abs(q.v || 0), kind: q.police ? 'sport' : 'car', max: 110 }); }
    for (const v of g.world.vehicles as any[]) { if (v === d || !(v.pursuit || v.ai || v.by || v.rider) || Math.abs(v.speed) < 2 && !v.by && !v.pursuit) continue; const r = Math.hypot(v.x - X, v.y - Y); if (r < 200) l.push({ k: v, r: r * (v.pursuit ? 0.7 : 1), x: v.x, v: Math.abs(v.speed), kind: kindOf(v), max: maxSpeed(v) }); }
    l.sort((a, b) => a.r - b.r); l.length = Math.min(3, l.length);
  }
  if (!l.length) { still += dt; if (still > 4 && others.length) { for (const o of others) o.end(); others = []; } } else still = 0;
  for (const o of others) if (!l.some(q => q.k === o.key)) { o.key = null; o.quiet(); }
  for (const q of l) { let o = others.find(m => m.key === q.k); if (!o) { o = others.find(m => !m.key && m.kind === q.kind); if (!o) { if (others.length >= 5) { const i = others.findIndex(m => !m.key); if (i < 0) continue; others[i].end(); others.splice(i, 1); } o = new Motor(c, out, q.kind); others.push(o); } o.key = q.k; o.gear = 1; } const near = Math.pow(Math.max(0, 1 - q.r / 170), 1.6); o.set(Math.min(1, q.v / q.max), q.v > 6 ? 0.25 : 0, 0, near * (d ? 0.35 : 0.62), (q.x - X) / 150, dt); }
}
(window as any).__motor = { Motor, get mine() { return mine; }, get others() { return others; } };
