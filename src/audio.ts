// Background music: the player's own songs (the ones that come with the game are in songs.ts), kept in this browser as a playlist,
// and mixed automatically: loud for the intro, low under dialogue, medium while playing.
// Play modes: all songs in order, shuffled, or one chosen song on repeat.
export type Mood = 'intro' | 'dialogue' | 'menu' | 'fight' | 'game';
export type PlayMode = 'all' | 'shuffle' | 'one';
// (your own files are as loud as records are, the game's songs were brought to -16 LUFS: with these numbers both arrive at about the same)
const LEVEL: Record<Mood, number> = { intro: 0.55, dialogue: 0.12, menu: 0.2, fight: 0.32, game: 0.27 };
const PREF = 'xaravgi-music';

function idb(): Promise<IDBDatabase | null> {
  return new Promise(res => {
    try { const r = indexedDB.open('xaravgi', 1); r.onupgradeneeded = () => r.result.createObjectStore('music'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }
    catch { res(null); }
  });
}
async function idbGet(key: string): Promise<any> {
  const db = await idb(); if (!db) return null;
  return new Promise(res => { try { const q = db.transaction('music').objectStore('music').get(key); q.onsuccess = () => res(q.result ?? null); q.onerror = () => res(null); } catch { res(null); } });
}
async function idbPut(key: string, v: any) {
  const db = await idb(); if (!db) return;
  try { db.transaction('music', 'readwrite').objectStore('music').put(v, key); } catch { /* storage full or blocked: music still plays this session */ }
}

export interface Track { name: string; blob: Blob }
const nameOf = (f: File) => f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim();

export class Music {
  el: HTMLAudioElement | null = null; ctx: AudioContext | null = null; gain: GainNode | null = null;
  /** one of the game's own songs is playing (songs.ts): 0 = make room for it */
  duck = 1; private held = false; url = ''; name = ''; level = 0; enabled = true; master = 1; unlocked = false;
  tracks: Track[] = []; cur = -1; mode: PlayMode = 'all'; order: number[] = [];
  constructor() {
    let want = '';
    try { const p = JSON.parse(localStorage.getItem(PREF) || '{}'); this.enabled = p.enabled ?? true; this.master = p.master ?? 1; this.mode = p.mode || 'all'; want = p.name || ''; } catch { /* private mode */ }
    (async () => {
      const list = await idbGet('playlist') as Track[] | null;
      if (list && list.length) this.tracks = list;
      else { const old = await idbGet('song') as Blob | null; if (old) this.tracks = [{ name: want || 'My song', blob: old }]; }
      if (this.tracks.length) { this.reorder(); const i = Math.max(0, this.tracks.findIndex(t => t.name === want)); this.play(i); }
    })();
  }
  private end: AudioNode | null = null;
  /** everything goes out through here: music, steps, punches, voices. A limiter, so that a lot at once gets fuller and not broken */
  bus(): AudioNode | null {
    const c = this.ctx; if (!c) return null; if (this.end) return this.end; const k = c.createDynamicsCompressor(), g = c.createGain(); k.threshold.value = -5; k.knee.value = 4; k.ratio.value = 14; k.attack.value = 0.003; k.release.value = 0.16; g.gain.value = 0.72;   // (the compressor adds that much by itself)
    k.connect(g); g.connect(c.destination); return this.end = k;
  }
  get loaded() { return !!this.el && this.cur >= 0; }
  private savePrefs() { try { localStorage.setItem(PREF, JSON.stringify({ enabled: this.enabled, master: this.master, name: this.name, mode: this.mode })); } catch { /* ignore */ } }
  private saveList() { idbPut('playlist', this.tracks); }
  /** Call from any key press / tap: browsers only allow audio after the player has interacted */
  unlock() {
    if (!this.unlocked) {
      this.unlocked = true;
      try {
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (AC) { this.ctx = new AC(); this.gain = this.ctx!.createGain(); this.gain.gain.value = 0; this.gain.connect(this.bus()!); if (this.el) this.route(); }
      } catch { this.ctx = null; }
    }
    this.ctx?.resume?.().catch(() => {});
    if (this.el && this.enabled && this.el.paused) this.el.play().catch(() => {});
  }
  private route() { try { if (this.ctx && this.gain && this.el && !(this.el as any).__routed) { this.ctx.createMediaElementSource(this.el).connect(this.gain); (this.el as any).__routed = true; } } catch { /* fall back to element volume */ } }
  private reorder() {
    this.order = this.tracks.map((_, i) => i);
    if (this.mode === 'shuffle') for (let i = this.order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.order[i], this.order[j]] = [this.order[j], this.order[i]]; }
  }
  /** start track i (index into tracks) */
  play(i: number) {
    const t = this.tracks[i]; if (!t) return;
    this.cur = i; this.name = t.name; this.savePrefs();
    // one audio element for the whole session: swapping its source keeps the WebAudio routing
    if (!this.el) { const el = new Audio(); el.preload = 'auto'; el.volume = 0; el.addEventListener('ended', () => this.next()); this.el = el; if (this.ctx) this.route(); }
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = URL.createObjectURL(t.blob);
    this.el.loop = this.mode === 'one' || this.tracks.length === 1;
    this.el.src = this.url;
    if (this.unlocked && this.enabled) this.el.play().catch(() => {});
  }
  next() {
    if (!this.tracks.length) return;
    if (this.mode === 'one') { this.play(this.cur); return; }
    const k = this.order.indexOf(this.cur), n = this.order[(k + 1) % this.order.length];
    if ((k + 1) % this.order.length === 0 && this.mode === 'shuffle') { this.reorder(); }
    this.play(n ?? 0);
  }
  prev() { if (!this.tracks.length) return; const k = this.order.indexOf(this.cur); this.play(this.order[(k - 1 + this.order.length) % this.order.length]); }
  setMode(m: PlayMode, start?: number) {
    this.mode = m; this.reorder(); this.savePrefs();
    if (m === 'shuffle') this.play(this.order[0]);
    else if (start !== undefined) this.play(start);
    else if (this.el) this.el.loop = m === 'one' || this.tracks.length === 1;
  }
  /** songs the player picked from their device: added to the playlist (same name = replaced) */
  addFiles(files: File[]) {
    const audio = files.filter(f => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|ogg|oga|wav|flac|opus|webm)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name));
    if (!audio.length) return 0;
    const first = this.tracks.length;
    for (const f of audio) { const name = nameOf(f), i = this.tracks.findIndex(t => t.name === name); if (i >= 0) this.tracks[i] = { name, blob: f }; else this.tracks.push({ name, blob: f }); }
    this.saveList(); this.reorder(); this.unlock();
    if (!this.el || this.cur < 0) this.play(Math.min(first, this.tracks.length - 1));
    else if (this.el) this.el.loop = this.mode === 'one' || this.tracks.length === 1;
    return audio.length;
  }
  /** old single-song entry point (drag and drop) */
  setFile(f: File) { this.addFiles([f]); const i = this.tracks.findIndex(t => t.name === nameOf(f)); if (i >= 0) this.play(i); }
  remove(i: number) {
    this.tracks.splice(i, 1); this.saveList(); this.reorder();
    if (!this.tracks.length) { this.el?.pause(); this.cur = -1; this.name = ''; return; }
    if (i === this.cur) this.play(Math.min(i, this.tracks.length - 1)); else if (i < this.cur) this.cur--;
  }
  clear() { this.tracks = []; this.saveList(); idbPut('song', null); this.el?.pause(); if (this.el) this.el.removeAttribute('src'); this.cur = -1; this.name = ''; }
  toggle() { this.enabled = !this.enabled; this.savePrefs(); if (this.enabled) this.unlock(); return this.enabled; }
  setVol(v: number) { this.master = v; this.savePrefs(); }
  cycleVolume() { const v = [1, 0.75, 0.5, 0.25], i = v.indexOf(this.master); this.master = v[(i + 1) % v.length]; this.savePrefs(); return this.master; }
  update(dt: number, mood: Mood) {
    if (!this.el || this.cur < 0) return;
    const target = this.enabled ? LEVEL[mood] * this.master * this.duck : 0;
    this.level += (target - this.level) * Math.min(1, dt * (target > this.level ? 1.6 : 3)); // dip fast, swell slowly
    const v = Math.max(0, Math.min(1, this.level));
    if (this.gain && (this.el as any).__routed) { this.gain.gain.value = v; this.el.volume = 1; } else this.el.volume = v;
    if ((!this.enabled || this.duck < 0.02) && this.level < 0.01) { if (!this.el.paused) { this.el.pause(); this.held = true; } }   // it waits where it is
    else if (this.held && this.enabled && this.duck > 0.02 && this.unlocked) { this.held = false; this.el.play().catch(() => {}); }
  }
}
export const music = new Music();
