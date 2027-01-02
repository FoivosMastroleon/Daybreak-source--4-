// The songs of the game: which one belongs to which place, when it comes in, how loud, and what happens when two things want the music at once.
// They are part of the page (music/*.webm, put in by build.mjs) and only unpacked when somebody is about to hear them. The player's own list is
// audio.ts; it steps back while a song from here plays, and goes on where it was. All songs were made by Data Structures and are used with his permission.
import { music, Mood } from './audio';
import type { Game } from './game';

/** seconds in the file: where the loop goes back to, where it goes back from (what comes after that is the last echo, it rings on over the new start) */
interface Song { title: string; bpm: number; from: number; seam: number; len: number; /** which beat of the bar the file starts on */ b0: number }
export const SONGS: Record<string, Song> = {
  green: { title: 'Green Light / Red Light', bpm: 140, from: 0, seam: 164.5716, len: 177.694, b0: 0 },
  losing: { title: 'Losing Control (feat. Keeva)', bpm: 140, from: 160.2857, seam: 338.5691, len: 347.097, b0: 10 },
  electro: { title: 'Electro Ball', bpm: 128, from: 0, seam: 30, len: 30.5, b0: 0 },
  nature: { title: 'Hello Nature', bpm: 160, from: 0, seam: 186, len: 186.049, b0: 0 },
  gaia: { title: 'Blessing of Gaia', bpm: 128, from: 0, seam: 187.5, len: 198.473, b0: 0 },
  mainwalk: { title: 'Main Walk', bpm: 100, from: 0, seam: 38.4, len: 41.033, b0: 0 },
  upopsifio: { title: 'Upopsifio', bpm: 120, from: 0, seam: 40, len: 41.333, b0: 0 },
};
/** the song of the game: it plays wherever nothing else does. A few areas have another one there */
const MAIN = 'mainwalk', GROUND: Record<string, string> = { rustworks: 'upopsifio' };
const BED: Record<Mood, number> = { intro: 0.5, dialogue: 0.15, menu: 0.24, fight: 0.44, game: 0.36 };
const IDS = Object.keys(SONGS), ARTIST = 'Data Structures';
export type Choice = 'both' | 'game' | 'mine';
export const CHOICES: Choice[] = ['both', 'game', 'mine'];
export const choice = (): Choice => { try { const v = localStorage.getItem('daybreak-songs') as Choice; return CHOICES.includes(v) ? v : 'game'; } catch { return 'game'; } };
let picked: Choice = choice();
export const choose = (c: Choice) => { picked = c; try { localStorage.setItem('daybreak-songs', c); } catch { /* private window */ } };
/** somebody has just added songs of his own: then he wants to hear them */
export const mineToo = () => { if (picked === 'game' && music.tracks.length) choose('both'); };

/** what the place asks for */
interface Cue { id: string; /** once from the beginning to the end, instead of round and round */ whole?: boolean; vol: number; /** muffled: only what's below this many hertz */ lp?: number; start?: number; fade?: number; talk?: number }
interface Part { src: AudioBufferSourceNode; }
class Voice {   // one song that's playing (or on its way out)
  t0 = 0; beats = 0; parts: Part[] = []; out: GainNode; lp: BiquadFilterNode; over = false; next = Infinity;
  constructor(public c: AudioContext, public id: string, public whole: boolean, public buf: AudioBuffer, pos: number) {
    this.out = c.createGain(); this.out.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 0.3; this.lp.frequency.value = 18000; this.lp.connect(this.out); this.out.connect(music.bus()!); this.add(c.currentTime + 0.03, pos);
  }
  private add(at: number, pos: number) {
    const s = SONGS[this.id], src = this.c.createBufferSource(), p: Part = { src }; src.buffer = this.buf; src.connect(this.lp); src.start(at, pos); this.parts.push(p); src.onended = () => { src.disconnect(); this.parts = this.parts.filter(q => q !== p); if (!this.parts.length) this.over = true; };
    this.t0 = at - pos; this.next = this.whole ? Infinity : this.t0 + s.seam;
  }
  /** the next time round is put in place ahead of time, to the sample */
  tick() { const s = SONGS[this.id]; if (this.c.currentTime > this.next - 0.6) { const at = this.next; this.before = { t0: this.t0, beats: this.beats, until: at }; this.beats += (s.seam - s.from) * s.bpm / 60; this.add(at, s.from); } }
  private before: { t0: number; beats: number; until: number } | null = null;
  /** what you hear right now (what leaves the computer is a little behind what the program has written) */
  pos(): [number, number] { const t = this.c.currentTime - Math.min(0.25, (this.c as any).outputLatency || this.c.baseLatency || 0), b = this.before; return b && t < b.until ? [t - b.t0, b.beats] : [t - this.t0, this.beats]; }
  beat() { const s = SONGS[this.id], [p, n] = this.pos(); return n + s.b0 + p * s.bpm / 60; }
  stop(sec: number) { const t = this.c.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, sec / 4); for (const p of this.parts) try { p.src.stop(t + sec * 1.6); } catch { /* it never began */ } this.next = Infinity; }
}

class Score {
  cur: Voice | null = null; private bufs = new Map<string, AudioBuffer>(); private busy = new Map<string, Promise<AudioBuffer | null>>(); private bad = new Set<string>(); private told = new Set<string>(); private kept: Record<string, { pos: number; at: number }> = {};
  /** a song that belongs to a moment, not to a place: the whole of it, once, for as long as you stay in that area */
  private event: { id: string; map: string; pos: number; lp: number } | null = null; cue: Cue | null = null; private near = false; private want = '';
  has(id: string) { return !this.bad.has(id) && !!document.getElementById('song-' + id); }
  /** the song as a file, for the player's own list */
  async file(id: string): Promise<Blob | null> { const b = await this.bytes(id); return b ? new Blob([b], { type: 'audio/webm' }) : null; }
  title(id: string) { return `${ARTIST} - ${SONGS[id].title}`; }
  private async bytes(id: string): Promise<ArrayBuffer | null> {
    const t = document.getElementById('song-' + id)?.textContent?.trim(); if (!t) return null; const n = t.length, pad = t.endsWith('==') ? 2 : t.endsWith('=') ? 1 : 0, out = new Uint8Array(n / 4 * 3 - pad), K = 1 << 18;
    for (let i = 0, o = 0; i < n; i += K) { const s = atob(t.slice(i, i + K)); for (let j = 0; j < s.length; j++) out[o++] = s.charCodeAt(j); await new Promise(r => setTimeout(r, 0)); } return out.buffer;   // (in small bites: the picture mustn't stop for it)
  }
  /** get it ready. At most three are kept: a song is sixty megabytes once it's unpacked (the two of the street are ten, they stay) */
  load(id: string): Promise<AudioBuffer | null> {
    const have = this.bufs.get(id); if (have) { this.bufs.delete(id); this.bufs.set(id, have); return Promise.resolve(have); } let p = this.busy.get(id); if (p || !this.has(id)) return p || Promise.resolve(null);
    p = (async () => { try { const b = await this.bytes(id); if (!b) throw 0; const O = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext, buf: AudioBuffer = await new O(2, 1, 32000).decodeAudioData(b); this.bufs.set(id, buf); for (const k of [...this.bufs.keys()]) if (this.bufs.size > 5 && k !== id && k !== 'electro' && k !== MAIN && k !== 'upopsifio' && k !== this.cur?.id) this.bufs.delete(k); return buf; } catch { this.bad.add(id); return null; } finally { this.busy.delete(id); } })();
    this.busy.set(id, p); return p;
  }
  /** the beat of this song as you hear it, or null when it isn't playing */
  beat(id: string) { return this.cur && this.cur.id === id && this.cur.c.state === 'running' ? this.cur.beat() : null; }
  /** play all of it, once, now */
  moment(id: string, map: string, lp = 18000, pos = 0) { if (this.event?.id === id) { this.event.lp = lp; return; } this.event = { id, map, pos, lp }; }
  open(lp = 18000) { if (this.event) this.event.lp = lp; }
  /** for friends in the same place: what I hear and where it is */
  tell(): [number, number] | null { const v = this.cur; return v && !v.over ? [IDS.indexOf(v.id) * 2 + (v.whole ? 1 : 0), Math.round(v.pos()[0] * 100) / 100] : null; }

  /** the name of what's playing, for the settings */
  get now() { const v = this.cur || this.base; return v && !v.over ? this.title(v.id) : ''; }
  // ---------------------------------------------------------------- who gets the music
  private pick(g: Game): Cue | null {
    const m = g.save.map, b = g.brawl as any, dream = !!(g.world?.def as any)?.dream; if (g.scene === 'title' || !g.world) { this.event = null; return null; }
    if (this.event && this.event.map !== m) this.event = null;
    const only = picked === 'mine', psy = (window as any).__psy;
    if (m === 'cave' || m === 'garden') return { id: 'losing', vol: 0.68, talk: 0.45, fade: 0.9 };   // the dance goes by this one, so it plays whatever you've chosen
    const far = psy?.on && psy.held && !this.event && !g.brawl; if (far) return { id: 'losing', vol: 0.06 + 0.6 * psy.near, lp: 95 + 1000 * psy.near * psy.near, fade: 1.2 };   // the party, through its door: that's how you find it, so it plays whatever you've chosen
    if (only && !(this.event && g.busy)) return null;   // (the stone still sings while the Mad Hippy talks about it)
    if (m === 'moon') return { id: 'green', vol: 0.46, fade: 1.6 };
    if (m === 'dream') return { id: 'gaia', vol: 0.42, fade: 1.6 };
    if (b && b.free_ && !dream && b.endT < 1.2 && !(b.endT >= 0 && !this.cur)) return { id: 'electro', vol: 0.44, start: 11.25, fade: 0.12 };   // in the street. The first time in two bars before the drop, after that all of it
    if (this.event) { const e = this.event; return { id: e.id, whole: true, vol: 0.55, lp: e.lp, start: e.pos, fade: 1, talk: 0.62 }; }
    if (m === 'mountain' && psy?.on) return { id: 'losing', vol: 0.1 + 0.55 * psy.near, lp: 140 + 1100 * psy.near * psy.near, fade: 1.2 };   // through the rock: only the bass
    if (m === 'harbor' && !g.cine) {
      const r = g.world.ents.find(e => e.id === 'rastaman' && !e.hidden), p = g.wheels || null, x = p ? p.x : g.player.px + 8, y = p ? p.y : g.player.py + 8, d = r ? Math.hypot(r.px + 8 - x, r.py + 8 - y) / 16 : 99; this.near = d < (this.near ? 13 : 10.5);
      if (this.near) { const k = Math.max(0, Math.min(1, 1 - (d - 3.5) / 9)); return { id: 'nature', vol: 0.42 * k * k * (3 - 2 * k), fade: 0.9 }; }
    } else this.near = false;
    return g.cine ? null : (window as any).__radio?.onAir(g) || null;   // what the city has on, out of every window (radio.ts)
  }
  /** what might be needed soon, so that it's there when it is */
  private ready(g: Game) { const m = g.save.map, dream = !!(g.world?.def as any)?.dream; if (g.scene === 'title') return; const w = (window as any).__psy?.held || m === 'mountain' || m === 'cave' || m === 'treehouse' ? 'losing' : m === 'harbor' ? 'nature' : m === 'dream' ? 'gaia' : m === 'moon' ? 'green' : (window as any).__radio?.onAir(g)?.id || ''; if (w && w !== this.want) void this.load(w); this.want = w; if (!dream && !g.world?.def.indoor && !this.bufs.has('electro')) void this.load('electro'); }
  private readyT = 0;
  // ---------------------------------------------------------------- the song of the street
  private base: Voice | null = null; private quietT = 0;
  /** what plays when no place, fight or moment asks for something: the game's own, unless you want your list there */
  private ground(g: Game): string { if (picked === 'mine') return ''; const own = g.scene === 'title' ? '' : GROUND[g.save.map]; if (own && this.has(own)) return own; return picked === 'both' && music.tracks.length || !this.has(MAIN) ? '' : MAIN; }
  private bed(dt: number, g: Game, mood: Mood, id: string, room: number) {
    const c = music.ctx!; if (this.base?.over) this.base = null; if (this.base && this.base.id !== id) { this.keep(this.base); this.base.stop(1.8); this.base = null; }
    const to = id && music.enabled && room > 0.02 ? BED[mood] * room * music.master : 0;
    if (!this.base) { if (!to) return; const buf = this.bufs.get(id); if (!buf) { void this.load(id); return; } const old = this.kept[id]; this.base = new Voice(c, id, false, buf, old && c.currentTime - old.at < 240 ? old.pos : 0); if (!this.told.has(id) && g.scene !== 'title') { this.told.add(id); g.ui.toast(`\u266B ${ARTIST}: ${SONGS[id].title}`.toUpperCase()); } }
    const v = this.base; v.tick(); v.out.gain.setTargetAtTime(to, c.currentTime, to < v.out.gain.value ? 0.3 : 0.7); this.quietT = to ? 0 : this.quietT + dt; if (this.quietT > 2) { this.keep(v); v.stop(0.2); this.base = null; this.quietT = 0; }   // it waits where it is
  }

  update(dt: number, g: Game, mood: Mood) {
    const c = music.ctx, run = c && c.state === 'running'; let cue = this.pick(g); if (cue && !this.has(cue.id)) cue = null; this.cue = cue;
    // the other list: it stands still while a song from here has the place, and goes on from there
    const room = cue ? (cue.id === 'nature' ? Math.max(0, 1 - cue.vol * 9) : cue.id === 'losing' && (cue.lp || 9999) < 1100 && (window as any).__psy?.held ? Math.max(0, 1 - 2.2 * (window as any).__psy.near) : 0) : (window as any).__psy?.synth ? 0.05 : 1, under = this.ground(g); music.duck = picked === 'game' || under ? 0 : room; if (run) this.bed(dt, g, mood, under, room);
    if (!run || !music.enabled) { if (this.cur) { this.keep(this.cur); this.cur.stop(0.3); this.cur = null; } return; }
    if ((this.readyT -= dt) <= 0) { this.readyT = 1; this.ready(g); }
    if (this.cur?.over) { if (this.cur.whole) this.event = null; this.cur = null; return; }
    if (this.cur && (!cue || cue.id !== this.cur.id || !!cue.whole !== this.cur.whole)) { this.keep(this.cur); this.cur.stop(cue ? (cue.id === 'electro' ? 0.7 : 1.4) : this.cur.id === 'electro' ? 1.8 : 2.2); this.cur = null; }
    if (!cue) return;
    if (!this.cur) {
      const buf = this.bufs.get(cue.id); if (!buf) { void this.load(cue.id); return; } const s = SONGS[cue.id], old = this.kept[cue.id + (cue.whole ? '!' : '')];
      let pos = cue.start ?? s.from; if (old && (cue.whole || cue.id === 'nature') && c!.currentTime - old.at < 240) pos = old.pos; const mate = g.coop?.hears?.(IDS.indexOf(cue.id) * 2 + (cue.whole ? 1 : 0)); if (mate !== null && mate !== undefined) pos = mate;   // a friend is already listening: from where he is
      if (!cue.whole && pos >= s.seam) pos = s.from + (pos - s.seam) % (s.seam - s.from); if (pos >= buf.duration - 0.5) { this.event = null; return; }
      this.cur = new Voice(c!, cue.id, !!cue.whole, buf, Math.max(0, pos)); this.cur.lp.frequency.value = cue.lp || 18000; this.rise = 0; this.syncT = 1.5; if (!this.told.has(cue.id) && (cue.lp || 18000) > 2000) { this.told.add(cue.id); g.ui.toast(`\u266B ${ARTIST}: ${s.title}`.toUpperCase()); }
    }
    // two who arrive together start a breath apart: the one who isn't the host moves over to the other's bar (never in the middle of a dance)
    if (g.coop && (this.syncT -= dt) <= 0 && !(window as any).__trance?.D.on) {
      this.syncT = 1.2; const v = this.cur, s = SONGS[v.id], L = s.seam - s.from, at = g.coop.hears(IDS.indexOf(v.id) * 2 + (v.whole ? 1 : 0), true); if (at !== null && at < v.buf.duration - 3) { let d = at - v.pos()[0]; if (!v.whole) d -= Math.round(d / L) * L; if (Math.abs(d) > 0.12) { let to = v.pos()[0] + d; if (!v.whole) { if (to >= s.seam) to -= L; if (to < s.from && at >= s.from) to += L; } const n = new Voice(c!, v.id, v.whole, v.buf, Math.max(0, to)); n.lp.frequency.value = v.lp.frequency.value; v.stop(0.25); this.cur = n; this.rise = Math.min(this.rise, 0.6); this.syncT = 3; } }
    }
    const v = this.cur; v.tick(); this.rise = Math.min(1, this.rise + dt / (cue.fade || 1)); const F = mood === 'dialogue' ? cue.talk || 0.42 : mood === 'menu' ? 0.6 : 1, to = cue.vol * F * music.master * this.rise;
    v.out.gain.setTargetAtTime(to, c!.currentTime, this.rise < 1 ? 0.05 : to < v.out.gain.value ? 0.14 : 0.45); v.lp.frequency.setTargetAtTime(cue.lp || 18000, c!.currentTime, 0.5);
  }
  private rise = 0; private syncT = 1.5;
  private keep(v: Voice) { if (!v.over) this.kept[v.id + (v.whole ? '!' : '')] = { pos: v.pos()[0], at: v.c.currentTime }; }
  /** a new game or another save: every song from its beginning */
  reset() { const b = this.kept[MAIN]; this.kept = b ? { [MAIN]: b } : {}; this.event = null; }
}
export const score = new Score();
(window as any).__score = score;
(window as any).__songs = { choose, choice, SONGS };
