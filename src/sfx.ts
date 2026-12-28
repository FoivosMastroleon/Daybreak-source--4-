// Small interface sounds, synthesized on the fly (no audio files): menu cursor, confirm, back,
// opening the menu, dialogue, money, job complete, punches. Shares the music's AudioContext.
import { music } from './audio';

export type Sfx = 'jump' | 'land' | 'move' | 'select' | 'back' | 'open' | 'close' | 'talk' | 'tick' | 'coin' | 'pay' | 'success' | 'start' | 'bump' | 'hit' | 'map' | 'growl' | 'heart' | 'whisper' | 'shriek' | 'drone' | 'step' | 'grass' | 'swing' | 'heavy' | 'thud' | 'horn' | 'door' | 'siren' | 'crash' | 'dent' | 'beep';
const PREF = 'xaravgi-sfx';

class Sounds {
  enabled = true; vol = 0.8;
  private out: GainNode | null = null; private last: Record<string, number> = {}; private noise: AudioBuffer | null = null;
  constructor() { try { const p = JSON.parse(localStorage.getItem(PREF) || '{}'); this.enabled = p.enabled ?? true; this.vol = p.vol ?? 0.8; } catch { /* private mode */ } }
  private save() { try { localStorage.setItem(PREF, JSON.stringify({ enabled: this.enabled, vol: this.vol })); } catch { /* ignore */ } }
  toggle() { this.enabled = !this.enabled; this.save(); if (this.enabled) this.play('select'); return this.enabled; }
  setVol(v: number) { this.vol = v; this.save(); }
  cycleVolume() { const v = [0.8, 0.5, 0.25, 1], i = v.indexOf(this.vol); this.vol = v[(i + 1) % v.length]; this.save(); this.play('select'); return this.vol; }

  /** for sounds that go on (engines): the context and where to plug in, or null when there's no sound */
  bus() { const c = this.enabled ? this.ctx() : null; return c && c.state === 'running' ? { c, out: this.out! } : null; }
  private ctx() {
    const c = music.ctx; if (!c || c.state === 'closed') return null;
    if (!this.out) { this.out = c.createGain(); this.out.connect(c.destination); }
    this.out.gain.value = this.vol * 0.9;
    return c;
  }
  /** one enveloped oscillator note */
  private tone(c: AudioContext, t: number, f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'triangle') {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * this.k), t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out!); o.start(t); o.stop(t + dur + 0.02);
  }
  private burst(c: AudioContext, t: number, dur: number, vol: number, freq: number, q = 1, type: BiquadFilterType = 'lowpass') {
    if (!this.noise) { const n = c.sampleRate * 0.4; this.noise = c.createBuffer(1, n, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(Math.max(0.0002, vol * this.k), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out!); s.start(t, Math.random() * 0.2); s.stop(t + dur + 0.02);
  }

  private k = 1;
  /** vol: 1 = as it is, less for something further away or somebody else's */
  play(name: Sfx, vol = 1) {
    if (!this.enabled) return;
    const c = this.ctx(); if (!c) return;
    const now = c.currentTime;
    if (now - (this.last[name] ?? -1) < 0.035) return; // don't stack the same sound
    this.last[name] = now; this.k = vol;
    const t = now + 0.005, T = (f0: number, f1: number, d: number, v: number, dt = 0, ty?: OscillatorType) => this.tone(c, t + dt, f0, f1, d, v, ty);
    switch (name) {
      case 'move': T(1250, 1180, 0.035, 0.045); break;
      case 'select': T(880, 880, 0.05, 0.05, 0, 'square'); T(1320, 1320, 0.08, 0.045, 0.045, 'square'); break;
      case 'back': T(700, 700, 0.045, 0.045, 0, 'square'); T(470, 470, 0.07, 0.04, 0.04, 'square'); break;
      case 'open': T(420, 880, 0.09, 0.05); T(660, 1320, 0.12, 0.03, 0.03); break;
      case 'close': T(880, 420, 0.09, 0.045); break;
      case 'growl': T(78, 46, 0.55, 0.28, 0, 'sawtooth'); T(58, 38, 0.6, 0.18, 0.05, 'square'); this.burst(c, now, 0.5, 0.25, 180, 0.7); break;
      case 'talk': T(520, 780, 0.05, 0.05, 0, 'sine'); T(780, 780, 0.05, 0.02, 0.04, 'sine'); break;
      case 'tick': T(1050, 1000, 0.025, 0.03, 0, 'sine'); break;
      case 'coin': T(988, 988, 0.06, 0.045, 0, 'square'); T(1318, 1318, 0.16, 0.04, 0.06, 'square'); break;
      case 'pay': T(523, 523, 0.06, 0.04, 0, 'square'); T(392, 392, 0.12, 0.035, 0.06, 'square'); break;
      case 'success': [523, 659, 784, 1047].forEach((f, i) => T(f, f, i === 3 ? 0.3 : 0.1, 0.05, i * 0.075)); break;
      case 'start': [392, 523, 659, 784, 1047].forEach((f, i) => T(f, f, i === 4 ? 0.45 : 0.09, 0.05, i * 0.06)); T(2093, 2093, 0.35, 0.012, 0.3, 'sine'); break;
      case 'bump': T(160, 120, 0.06, 0.05, 0, 'sine'); break;
      case 'jump': this.burst(c, t, 0.13, 0.07, 700 + Math.random() * 200, 0.8, 'bandpass'); T(240, 420, 0.11, 0.03, 0, 'sine'); break;
      case 'land': this.burst(c, t, 0.08, 0.14, 420); T(120, 62, 0.09, 0.1, 0, 'sine'); break;
      case 'hit': { const r = 0.88 + Math.random() * 0.26; this.burst(c, t, 0.06, 0.34, 1000 * r); this.burst(c, t, 0.025, 0.16, 3200 * r, 1, 'bandpass'); T(170 * r, 66, 0.1, 0.13, 0, 'sine'); break; }
      case 'heavy': this.burst(c, t, 0.13, 0.3, 520); T(110, 38, 0.2, 0.24, 0, 'sine'); break;
      case 'thud': this.burst(c, t, 0.12, 0.2, 260); T(84, 40, 0.16, 0.18, 0, 'sine'); break;
      case 'swing': { const r = 0.85 + Math.random() * 0.3; this.burst(c, t, 0.11, 0.12, 1100 * r, 1.1, 'bandpass'); this.burst(c, t + 0.03, 0.08, 0.05, 1900 * r, 1.4, 'bandpass'); break; }
      case 'step': { const r = 0.85 + Math.random() * 0.3; this.burst(c, t, 0.035, 0.1, 900 * r, 0.8); T(120 * r, 80, 0.03, 0.03, 0, 'sine'); break; }
      case 'grass': this.burst(c, t, 0.06, 0.06, 2600 + Math.random() * 900, 0.7, 'bandpass'); break;
      case 'beep': T(415, 415, 0.32, 0.055, 0, 'square'); T(523, 523, 0.32, 0.045, 0, 'square'); break;
      case 'horn': { const r = 0.9 + Math.random() * 0.25; T(392 * r, 392 * r, 0.24, 0.05, 0, 'square'); T(494 * r, 494 * r, 0.24, 0.04, 0, 'square'); break; }
      case 'door': this.burst(c, t, 0.05, 0.2, 700); this.burst(c, t + 0.07, 0.09, 0.22, 240); T(95, 60, 0.1, 0.12, 0.07, 'sine'); break;
      case 'crash': this.burst(c, t, 0.05, 0.4, 2600, 0.7); this.burst(c, t + 0.015, 0.24, 0.34, 480); T(150, 44, 0.22, 0.26, 0, 'sine'); for (let i = 0; i < 6; i++) this.burst(c, t + 0.07 + Math.random() * 0.3, 0.05, 0.05 + Math.random() * 0.05, 4200 + Math.random() * 2600, 6, 'bandpass'); break;
      case 'dent': this.burst(c, t, 0.06, 0.22, 900); T(230, 150, 0.11, 0.1, 0, 'triangle'); T(96, 60, 0.12, 0.14, 0, 'sine'); break;
      case 'siren': T(620, 930, 0.34, 0.03, 0, 'triangle'); T(930, 620, 0.34, 0.03, 0.34, 'triangle'); break;
      case 'heart': T(62, 40, 0.16, 0.32, 0, 'sine'); T(58, 38, 0.2, 0.26, 0.2, 'sine'); break;
      case 'whisper': for (let i = 0; i < 7; i++) this.burst(c, t + i * 0.09 + Math.random() * 0.05, 0.12 + Math.random() * 0.1, 0.05 + Math.random() * 0.04, 2600 + Math.random() * 2600, 3.5, 'bandpass'); break;
      case 'shriek': T(1900, 300, 0.9, 0.07, 0, 'sawtooth'); T(1960, 280, 0.9, 0.06, 0.02, 'sawtooth'); this.burst(c, t, 0.7, 0.18, 2200, 1.2, 'bandpass'); T(70, 40, 1.0, 0.25, 0, 'sine'); break;
      case 'drone': T(55, 52, 3.2, 0.13, 0, 'sawtooth'); T(58.3, 55, 3.2, 0.1, 0.1, 'sawtooth'); T(82, 80, 3.0, 0.05, 0.3, 'triangle'); break;
      case 'map': this.burst(c, t, 0.14, 0.12, 2400, 0.8, 'bandpass'); this.burst(c, t + 0.09, 0.12, 0.08, 3200, 0.8, 'bandpass'); break;
    }
  }
}
export const sfx = new Sounds();
(window as any).__sfx = sfx;
