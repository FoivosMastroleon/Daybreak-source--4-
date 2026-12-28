// Everybody mumbles: no words, just the melody of the line, made on the spot (no audio files). Each name has its own voice.
// The mouths in the films follow the same syllables, so they move when there's something to hear and rest when there isn't.
import { music } from './audio';
import { sfx } from './sfx';

interface Syl { t: number; d: number; v: number; f: number; vow: string }
const FEMALE = /\b(mrs|mom|mother|grandma|aunt|lady|girl|queen|nurse|runner|vicky|tess|juniper|melissa|dolly|wanda|barista|waitress|rosa|sofia|maria)\b/i, KID = /\b(kid|teen|boy|student)\b/i;
const FORM: Record<string, [number, number]> = { a: [720, 1180], e: [480, 1750], i: [320, 2100], o: [460, 860], u: [330, 760] };
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
const secs = () => performance.now() / 1000;
/** not a voice: thoughts and stage directions in brackets, text messages, signs */
const silent = (text: string, who?: string) => !who || /^\s*[(*]/.test(text) || /sms|phone|text|sign|note|radio/i.test(who);

class Voices {
  on = true; who = ''; private syl: Syl[] = []; private t0 = 0; private end = 0; private master: GainNode | null = null; private osc: OscillatorNode | null = null;
  constructor() { try { this.on = localStorage.getItem('xaravgi-voice') !== '0'; } catch { /* private mode */ } }
  toggle() { this.on = !this.on; try { localStorage.setItem('xaravgi-voice', this.on ? '1' : '0'); } catch { /* ignore */ } if (!this.on) this.hush(); return this.on; }
  /** the syllables of a line: one for every group of vowels, with a breath at the commas and a longer one at the full stops */
  private split(text: string, max: number, speed: number): Syl[] {
    const out: Syl[] = []; let t = 0; const words = text.replace(/\([^)]*\)|\*[^*]*\*/g, ' ').split(/\s+/).filter(Boolean), n = Math.max(1, words.length);
    words.forEach((w, i) => {
      const loud = w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w) ? 1.25 : 1, ask = /\?/.test(w), g = w.toLowerCase().match(/[aeiouy]+/g) || (/[a-z0-9]/i.test(w) ? ['e'] : []);
      g.slice(0, 4).forEach((v, k) => { if (t > max) return; const d = (0.115 + 0.035 * Math.min(2, v.length) + 0.035 * Math.random()) / speed; out.push({ t, d, v: (0.65 + 0.35 * Math.random()) * loud * (k === 0 ? 1 : 0.82), f: (1.06 - 0.16 * (i / n)) * (k === 0 ? 1.05 : 0.97) * (0.95 + Math.random() * 0.1) * (ask && k === g.length - 1 ? 1.28 : 1), vow: v[0] === 'y' ? 'i' : v[0] }); t += d + 0.008; });
      t += /[.!?…]/.test(w) ? 0.24 : /[,;:]/.test(w) ? 0.14 : 0.035;
    });
    return out;
  }
  speak(who: string | undefined, text: string, o: { vol?: number; max?: number } = {}) {
    this.hush(); if (silent(text, who)) return; const name = who!.replace(/\(.*?\)/g, '').trim().toUpperCase(), h = hash(name), gus = /BIG GUS|GOLEM|BEAR/.test(name), kid = KID.test(name), fem = FEMALE.test(name);
    const speed = (0.92 + 0.24 * hash(name + 's')) * (kid ? 1.12 : gus ? 0.72 : 1), S = this.split(text, o.max ?? 2.6, speed); if (!S.length) return;
    this.who = name; this.syl = S; this.t0 = secs() + 0.03; const L = S[S.length - 1]; this.end = this.t0 + L.t + L.d;
    const c = music.ctx; if (!this.on || !sfx.enabled || !c || c.state !== 'running') return;   // (without sound the mouths still know what to do)
    // A soft mumble, like somebody talking in the next room: a rounded voice (few high notes, no buzz), three gentle vowel resonances that glide
    // into each other, lips that never quite open between the syllables of a word, a little breath, and a small wobble so it isn't a machine
    const base = kid ? 225 + 40 * h : fem ? 172 + 38 * h : gus ? 62 : 94 + 40 * h, T = c.currentTime + 0.03, vol = 0.2 * (o.vol ?? 1) * sfx.vol, k = fem ? 1.12 : kid ? 1.22 : gus ? 0.86 : 0.96 + 0.08 * h;
    const osc = c.createOscillator(), env = c.createGain(), m = c.createGain(), lp = c.createBiquadFilter(), hum = c.createGain(), wob = c.createOscillator(), wobG = c.createGain(), end = L.t + L.d + 0.3; osc.setPeriodicWave(this.wave(c)); env.gain.value = 0; m.gain.value = vol; lp.type = 'lowpass'; lp.frequency.value = 1250 + 350 * h; lp.Q.value = 0.3;
    const F = [0, 1, 2].map(n => { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = [2.2, 3.6, 5][n]; g.gain.value = [1, 0.42, 0.1][n]; osc.connect(f); f.connect(g); g.connect(env); return f; }); F[2].frequency.value = 2500 * k;
    hum.gain.value = 0.16; osc.connect(hum); hum.connect(env); wob.frequency.value = 4.3 + 1.6 * h; wobG.gain.value = base * 0.012; wob.connect(wobG); wobG.connect(osc.frequency);
    const br = c.createBufferSource(), bf = c.createBiquadFilter(), bg = c.createGain(); br.buffer = this.air(c); br.loop = true; bf.type = 'bandpass'; bf.frequency.value = 1700 * k; bf.Q.value = 0.7; bg.gain.value = 0.02; br.connect(bf); bf.connect(bg); bg.connect(env);
    env.connect(lp); lp.connect(m); m.connect(c.destination); osc.frequency.setValueAtTime(base, T);
    S.forEach((s, n) => {
      const t = T + s.t, V = FORM[s.vow] || FORM.e, next = S[n + 1], gap = next ? next.t - s.t - s.d : 1, held = gap < 0.02 ? 0.42 : gap < 0.06 ? 0.2 : 0;   // inside a word the voice only dips
      osc.frequency.setTargetAtTime(base * s.f, t, 0.045); osc.frequency.setTargetAtTime(base * s.f * 0.95, t + s.d * 0.55, 0.06);
      F[0].frequency.setTargetAtTime(280 * k, t - 0.02, 0.012); F[0].frequency.setTargetAtTime((V[0] * 0.82 + 60) * k, t + 0.012, 0.03); F[1].frequency.setTargetAtTime(V[1] * k, t, 0.04);
      env.gain.setTargetAtTime(s.v, t, 0.024); env.gain.setTargetAtTime(s.v * held, t + s.d * 0.66, held ? 0.03 : 0.045);
    });
    for (const q of [osc, wob, br]) { q.start(T); q.stop(T + end); } osc.onended = () => { try { m.disconnect(); } catch { /* gone */ } }; this.osc = osc; this.master = m;
  }
  private waves = new WeakMap<any, PeriodicWave>(); private airs = new WeakMap<any, AudioBuffer>();
  /** a rounded throat: every overtone much weaker than the one before, so nothing buzzes */
  private wave(c: BaseAudioContext) { let w = this.waves.get(c); if (!w) { const n = 26, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = 1 / Math.pow(i, 1.35) * (i % 2 ? 1 : 0.86); w = c.createPeriodicWave(re, im); this.waves.set(c, w); } return w; }
  private air(c: BaseAudioContext) { let b = this.airs.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.airs.set(c, b); } return b; }
  /** cut off (the line was skipped): a very short fade, no click */
  hush() { const c = music.ctx; if (this.master && c) { const m = this.master, o = this.osc; try { m.gain.setTargetAtTime(0, c.currentTime, 0.018); o?.stop(c.currentTime + 0.09); } catch { /* already over */ } } this.master = this.osc = null; this.syl = []; this.end = 0; }
  get talking() { return secs() < this.end; }
  /** how far open the mouth is right now, 0..1 */
  open(): number { const t = secs() - this.t0; if (t < 0 || secs() > this.end) return 0; for (const s of this.syl) { if (t < s.t) return 0; if (t < s.t + s.d) { const u = (t - s.t) / s.d; return Math.sin(Math.PI * Math.min(1, u * 1.15)) * Math.min(1, s.v) * (s.vow === 'a' || s.vow === 'o' ? 1 : 0.62); } } return 0; }
  is(name?: string) { return !!name && this.talking && name.toUpperCase() === this.who; }
}
export const voice = new Voices();
(window as any).__voice = voice;
(window as any).__voice_m = music;
