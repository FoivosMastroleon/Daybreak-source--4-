// The beat inside the mountain. The song is "Losing Control" (songs.ts), and this counts along with it, to the hundredth of a second. If the song
// can't be played, a small sequencer (WebAudio) does it live: a kick, a rolling bass, a hat, an arpeggio and a squelch, in E, at the same speed. Everything that moves in there (lights, dancers, arrows) reads `psy.beat`.
import { music } from './audio';
import { score } from './songs';

export const BPM = 140, BEAT = 60 / BPM;
const ROOT = [0, 0, 0, 1, 0, 0, -2, 1], ARP = [0, 12, 7, 13, 0, 15, 12, 8, 0, 12, 19, 13, 7, 15, 12, 20], hz = (n: number) => 41.2 * Math.pow(2, n / 12);
class Psy {
  on = false; /** 0 = only the kick .. 4 = everything */ layers = 0; /** 1 = in the cave, 0 = through a mountain */ near = 1; quiet = 0;
  private t0 = 0; private n = 0; private src = ''; private out: GainNode | null = null; private lp: BiquadFilterNode | null = null; private timer = 0; private noise: AudioBuffer | null = null; private c0: AudioContext | null = null;
  private live() { const c = music.ctx; return c && c.state === 'running' ? c : null; }
  private clock() { const c = this.live(), s = c ? 'a' : 'p', t = c ? c.currentTime : performance.now() / 1000; if (s !== this.src) { const b = this.src ? this.last : 0; this.src = s; this.t0 = t - b * BEAT; this.n = Math.ceil(b * 4); } return t; }
  private last = 0;
  private off = 0; /** the sequencer is standing in for the song */ synth = false;
  get beat() { if (!this.on) return this.last; const s = score.beat('losing'); if (s !== null) { if (this.src !== 's') { this.src = 's'; this.off = Math.ceil((this.last - s) / 4 - 0.01) * 4; } const b = s + this.off; if (b < this.last - 1) this.off += Math.ceil((this.last - b) / 4) * 4; return this.last = Math.max(this.last - 0.05, s + this.off); } this.last = Math.max(0, (this.clock() - this.t0) / BEAT); return this.last; }
  start(layers: number, near = 1) { this.layers = layers; this.near = near; if (this.on) return; this.on = true; this.src = ''; this.last = 0; this.clock(); this.timer = window.setInterval(() => this.tick(), 50); }
  stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); const c = this.live(); if (c && this.out) this.out.gain.setTargetAtTime(0, c.currentTime, 0.15); this.synth = false; }
  private tick() {
    const b = this.beat, own = !score.has('losing'); this.synth = own; if (!own) { if (this.out && this.c0) this.out.gain.setTargetAtTime(0, this.c0.currentTime, 0.12); return; }
    const c = this.live(), vol = music.enabled && !document.hidden ? music.master * (0.16 + 0.34 * this.near) * (1 - 0.6 * this.quiet) : 0; if (!c) return;
    if (!this.out || this.c0 !== c) { this.c0 = c; this.out = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.out.gain.value = 0; const k = c.createDynamicsCompressor(); this.out.connect(this.lp); this.lp.connect(k); k.connect(music.bus()!); this.noise = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    this.out.gain.setTargetAtTime(vol, c.currentTime, 0.12); this.lp!.frequency.setTargetAtTime(this.near > 0.9 ? 16000 : 120 + 900 * this.near * this.near, c.currentTime, 0.12);
    if (this.n < b * 4 - 1) this.n = Math.ceil(b * 4); while (this.t0 + this.n * BEAT / 4 < c.currentTime + 0.17) { this.step(c, this.t0 + this.n * BEAT / 4, this.n); this.n++; }
  }
  private note(c: AudioContext, t: number, f: number, dur: number, vol: number, type: OscillatorType, cut: number, q: number, f1 = f) {
    const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + dur); l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(60, cut * 0.25), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(l); l.connect(g); g.connect(this.out!); o.start(t); o.stop(t + dur + 0.02);
  }
  private hiss(c: AudioContext, t: number, dur: number, vol: number, f: number, type: BiquadFilterType) { const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; l.type = type; l.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(l); l.connect(g); g.connect(this.out!); s.start(t, Math.random() * 0.1, dur + 0.02); }
  private step(c: AudioContext, t: number, n: number) {
    const s = n % 16, bar = Math.floor(n / 16), r = ROOT[bar % 8], L = this.layers, fill = bar % 8 === 7 && s >= 12;
    if (s % 4 === 0 && !(fill && L > 1)) this.note(c, t, 165, 0.17, 0.95, 'sine', 4000, 0.5, 42);
    if (L >= 1 && s % 4 !== 0) this.note(c, t, hz(r), 0.075, 0.5, 'sawtooth', 520 + 160 * Math.sin(bar * 0.8 + s * 0.2), 3);
    if (L >= 1 && s % 4 === 2) this.hiss(c, t, 0.045, 0.16, 8000, 'highpass');
    if (L >= 2 && !fill) this.note(c, t, hz(r + 24 + ARP[(s + bar * 5) % 16]), 0.1, 0.1, 'sawtooth', 900 + 1500 * (0.5 + 0.5 * Math.sin(n * 0.035)), 9);
    if (L >= 2 && s % 8 === 4) this.hiss(c, t, 0.11, 0.2, 1700, 'bandpass');
    if (L >= 3 && (s === 6 || s === 14)) { const f = hz(r + 36 + [0, 3, 7, 12][(bar + s) % 4]); this.note(c, t, f, 0.26, 0.12, 'square', 2600, 14, f * (bar % 2 ? 2 : 0.5)); }
    if (L >= 4 && s === 0 && bar % 2 === 0) for (const k of [0, 7, 12, 15]) this.note(c, t, hz(r + 36 + k), BEAT * 6, 0.035, 'sawtooth', 1400, 1);
  }
}
export const psy = new Psy();
(window as any).__psy = psy;
