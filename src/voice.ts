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
      g.slice(0, 4).forEach((v, k) => { if (t > max) return; const d = (0.1 + 0.035 * Math.min(2, v.length) + 0.02 * Math.random()) / speed; out.push({ t, d, v: (0.65 + 0.35 * Math.random()) * loud * (k === 0 ? 1 : 0.82), f: (1.06 - 0.16 * (i / n)) * (k === 0 ? 1.05 : 0.97) * (0.95 + Math.random() * 0.1) * (ask && k === g.length - 1 ? 1.28 : 1), vow: v[0] === 'y' ? 'i' : v[0] }); t += d + 0.012; });
      t += /[.!?…]/.test(w) ? 0.2 : /[,;:]/.test(w) ? 0.12 : 0.028;
    });
    return out;
  }
  speak(who: string | undefined, text: string, o: { vol?: number; max?: number } = {}) {
    this.hush(); if (silent(text, who)) return; const name = who!.replace(/\(.*?\)/g, '').trim().toUpperCase(), h = hash(name), gus = /BIG GUS|GOLEM|BEAR/.test(name), kid = KID.test(name), fem = FEMALE.test(name);
    const speed = (0.92 + 0.24 * hash(name + 's')) * (kid ? 1.12 : gus ? 0.72 : 1), S = this.split(text, o.max ?? 3.2, speed); if (!S.length) return;
    this.who = name; this.syl = S; this.t0 = secs() + 0.03; const L = S[S.length - 1]; this.end = this.t0 + L.t + L.d;
    const c = music.ctx; if (!this.on || !sfx.enabled || !c || c.state !== 'running') return;   // (without sound the mouths still know what to do)
    const base = kid ? 235 + 50 * h : fem ? 175 + 45 * h : gus ? 58 : 92 + 48 * h, T = c.currentTime + 0.03, vol = 0.16 * (o.vol ?? 1) * sfx.vol, osc = c.createOscillator(), env = c.createGain(), m = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), lp = c.createBiquadFilter(), g2 = c.createGain();
    osc.type = h > 0.5 ? 'sawtooth' : 'square'; f1.type = f2.type = 'bandpass'; f1.Q.value = 4; f2.Q.value = 7; g2.gain.value = 0.45; lp.type = 'lowpass'; lp.frequency.value = 1500 + 500 * h; env.gain.value = 0; m.gain.value = vol;
    osc.connect(f1); osc.connect(f2); f1.connect(env); f2.connect(g2); g2.connect(env); env.connect(lp); lp.connect(m); m.connect(c.destination); const k = fem || kid ? 1.14 : 1;
    osc.frequency.setValueAtTime(base, T);
    for (const s of S) { const t = T + s.t, F = FORM[s.vow] || FORM.e; osc.frequency.setTargetAtTime(base * s.f, t, 0.02); osc.frequency.setTargetAtTime(base * s.f * 0.94, t + s.d * 0.5, 0.03); f1.frequency.setTargetAtTime(F[0] * k, t, 0.018); f2.frequency.setTargetAtTime(F[1] * k, t, 0.018); env.gain.setTargetAtTime(s.v, t, 0.014); env.gain.setTargetAtTime(0, t + s.d * 0.62, 0.02); }
    osc.start(T); osc.stop(T + L.t + L.d + 0.25); osc.onended = () => { try { m.disconnect(); } catch { /* gone */ } }; this.osc = osc; this.master = m;
  }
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
