// UI: Port Mercy street-sign style. Flat ink panels with one cut corner, road-sign lettering, a sunrise-orange
// highlight, almost no frames. Dialogue, choice menus, toasts, objective, location.
// Everything here is recorded as commands and drawn afterwards at full screen resolution,
// so corners, bars and text stay sharp at any scale.
import { voice } from './voice';
import { sfx } from './sfx';
import { LW, LH, NARROW, setWide, input } from './core';
import { keyed } from './keys';
import { frame, ink, glide, since, now, sign, cap, tag } from './kit';

type G = CanvasRenderingContext2D;
const FALL = ', "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
export const FONT = '"PM Text"' + FALL, SIGN = '"PM Sign"' + FALL;
/** 800 and up is sign lettering (condensed), 900 is the slanted headline cut, everything lighter is reading text */
export const fontOf = (weight: number, px: number) => weight >= 900 ? `italic 800 ${(px * 1.14).toFixed(2)}px ${SIGN}` : weight >= 800 ? `700 ${(px * 1.14).toFixed(2)}px ${SIGN}` : `${weight} ${px.toFixed(2)}px ${FONT}`;

/** Colour theme */
export const UI_C = {
  panel: 'rgba(12,14,17,0.88)', panelHi: 'rgba(17,20,24,0.96)', border: 'rgba(243,238,226,0.16)',
  text: '#f3eee2', dim: 'rgba(243,238,226,0.6)', accent: '#ff7a1f', accentDk: '#180a02',
  cyan: '#64b9c6', pink: '#e8699e', red: '#ea4335', green: '#a9d25c', gold: '#f2bd4a', bg: '#0c0f13',
};
/** how far the corner of a panel is cut */
const CUT = 4;

type Size = 'xs' | 's' | 'd' | 'n' | 'm' | 'b' | 't' | 'h';
const SIZE: Record<Size, number> = { xs: 4.2, s: 5, d: 5.4, n: 6.2, m: 8, b: 11, t: 20, h: 40 };
interface TextCmd { k: 't'; x: number; y: number; text: string; color: string; size: Size; align: 'left' | 'right' | 'center'; shadow?: string; maxW?: number; weight: number; spacing: number }
interface VecCmd { k: 'v'; f: (g: G) => void }

const measureCtx = (() => { try { return document.createElement('canvas').getContext('2d')!; } catch { return null; } })();

export class Hi {
  cmds: (TextCmd | VecCmd)[] = []; private ox = 0;
  /** screens laid out for a picture 240 wide (the menus): drawn in the middle of a wider one */
  narrow(f: () => void, dx = 0) { const w = LW, o = Math.max(0, (w - NARROW) / 2) + dx; if (o === 0) { f(); return; } this.ox += o; setWide(NARROW); try { f(); } finally { setWide(w); this.ox -= o; } }
  text(x: number, y: number, text: string, color = UI_C.text, size: Size = 'n', align: TextCmd['align'] = 'left', shadow?: string, maxW?: number, weight = 600, spacing = 0) {
    text = keyed(text); this.cmds.push({ k: 't', x: x + this.ox, y, text, color, size, align, shadow, maxW, weight, spacing });
  }
  /** Label in small caps style: bold, upper case, letter-spaced */
  label(x: number, y: number, text: string, color = UI_C.accent, align: TextCmd['align'] = 'left', size: Size = 'xs') {
    this.text(x, y, text.toUpperCase(), color, size, align, undefined, undefined, 800, 0.08);
  }
  /** Vector drawing in logical coordinates, run at full resolution */
  vec(f: (g: G) => void) { const o = this.ox; this.cmds.push({ k: 'v', f: o ? g => { const w = LW; g.translate(o, 0); setWide(NARROW); try { f(g); } finally { setWide(w); } } : f }); }
  static px(size: Size, s: number) { return SIZE[size] * s; }
  /** Width of text in logical px */
  static width(text: string, size: Size = 'n', weight = 600, spacing = 0) {
    if (!measureCtx) return text.length * SIZE[size] * 0.55;
    measureCtx.font = fontOf(weight, SIZE[size] * 10);
    return measureCtx.measureText(text).width / 10 + spacing * SIZE[size] * text.length;
  }
  flush(g: G, s: number) {
    g.save();
    for (const c of this.cmds) {
      if (c.k === 'v') { g.save(); g.setTransform(s, 0, 0, s, 0, 0); c.f(g); g.restore(); continue; }
      let fp = SIZE[c.size] * s;
      if (c.maxW) { const w = Hi.width(c.text, c.size, c.weight, c.spacing); if (w > c.maxW) fp *= c.maxW / w; }
      g.font = fontOf(c.weight, Math.max(6, fp));
      (g as any).letterSpacing = c.spacing ? `${(c.spacing * fp).toFixed(1)}px` : '0px';
      g.textAlign = c.align; g.textBaseline = 'top';
      const x = c.x * s, y = c.y * s;
      if (c.shadow) { g.fillStyle = c.shadow; g.fillText(c.text, x + Math.max(1, fp / 12), y + Math.max(1, fp / 12)); }
      g.fillStyle = c.color; g.fillText(c.text, x, y);
    }
    (g as any).letterSpacing = '0px';
    g.restore();
    this.cmds = [];
  }
}

// ---------------- drawing helpers (logical coordinates, used inside Hi.vec) ----------------
export function rrect(g: G, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
/** a rectangle with its bottom right corner cut off */
export function cutRect(g: G, x: number, y: number, w: number, h: number, c = CUT) {
  c = Math.max(0, Math.min(c, w / 3, h / 2.2));
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - c); g.lineTo(x + w - c, y + h); g.lineTo(x, y + h); g.closePath();
}
/** a leaning strip, the shape of everything small: tags, selected rows, badges */
export function slant(g: G, x: number, y: number, w: number, h: number, k = 0.3) {
  const d = Math.min(h * k, w * 0.3); g.beginPath(); g.moveTo(x + d, y); g.lineTo(x + w, y); g.lineTo(x + w - d, y + h); g.lineTo(x, y + h); g.closePath();
}
/** Ink panel with one cut corner: a touch lighter at the top, one hairline of light along the edge, a soft shadow under it */
export function panel(hi: Hi, x: number, y: number, w: number, h: number, o: { r?: number; fill?: string; border?: string; glow?: string; shadow?: boolean } = {}) {
  hi.vec(g => {
    const s = g.getTransform().a, c = o.r === 0 ? 0 : CUT; if (o.shadow !== false && !o.fill) { g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 5 * s; g.shadowOffsetY = 1.2 * s; cutRect(g, x, y, w, h, c); g.fillStyle = UI_C.panel; g.fill(); g.restore(); }
    else { cutRect(g, x, y, w, h, c); g.fillStyle = o.fill || UI_C.panel; g.fill(); }
    const gr = g.createLinearGradient(0, y, 0, y + Math.min(h, 40)); gr.addColorStop(0, 'rgba(243,238,226,0.055)'); gr.addColorStop(1, 'rgba(243,238,226,0)'); cutRect(g, x, y, w, h, c); g.fillStyle = gr; g.fill();
    g.fillStyle = o.border || UI_C.border; g.fillRect(x, y, w, Math.max(0.35, 1 / s));
    if (o.glow) { g.fillStyle = o.glow; g.fillRect(x, y, 1.2, h); }
  });
}
export function pill(hi: Hi, x: number, y: number, w: number, h: number, fill: string) {
  hi.vec(g => { slant(g, x, y, w, h); g.fillStyle = fill; g.fill(); });
}
/** Progress bar: a strip with a lit edge; what was just lost stays pale for a moment (key = whose bar it is) */
export function bar(hi: Hi, x: number, y: number, w: number, h: number, pct: number, col: string, bg = 'rgba(243,238,226,0.16)', key = '') {
  pct = Math.max(0, Math.min(1, pct || 0)); const k = key ? glide('bar' + key, pct, pct < (GLB[key] ?? pct) ? 5 : 14) : pct; if (key) GLB[key] = pct;
  hi.vec(g => { g.fillStyle = bg; g.fillRect(x, y, w, h); if (key && k > pct + 0.004) { g.fillStyle = 'rgba(255,244,230,0.75)'; g.fillRect(x, y, w * k, h); } const fw = Math.min(k, pct) * w; if (fw > 0.2) { g.fillStyle = col; g.fillRect(x, y, fw, h); if (h > 1.4) { g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, y, fw, h * 0.32); } } });
}
const GLB: Record<string, number> = {};
export function starShape(g: G, cx: number, cy: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
  g.closePath();
}
/** Word wrap to a width in logical px */
export function wrapW(text: string, maxW: number, size: Size = 'n', weight = 600): string[] {
  const out: string[] = []; text = keyed(text);
  for (const para of text.split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (!line || Hi.width(t, size, weight) <= maxW) line = t;
      else { out.push(line); line = w; }
    }
    out.push(line);
  }
  return out;
}

export interface Say { text: string; who?: string; page: number; chars: number; resolve: () => void; auto?: number }
export interface Choice { opts: string[]; idx: number; resolve: (i: number) => void; cancel: number; x?: number; y?: number; title?: string; center?: boolean; rich?: any; t?: number; big?: boolean }

const BOX_H = 31, LINES = 3, LINE_H = 7.6, FACE_W = 30, BOX_W = NARROW - 56;
/** a portrait on a leaning slab; the head sticks out over the top */
function drawFace(hi: Hi, img: CanvasImageSource, x: number, y: number, w: number, h: number, pop = 5) {
  hi.vec(g => {
    const d = 3; g.beginPath(); g.moveTo(x + d, y); g.lineTo(x + w, y); g.lineTo(x + w - d, y + h); g.lineTo(x, y + h); g.closePath();
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#414a55'); gr.addColorStop(1, '#171b20'); g.fillStyle = gr; g.fill(); const sg = g.createRadialGradient(x + w / 2, y + h, 1, x + w / 2, y + h, h); sg.addColorStop(0, 'rgba(255,122,31,0.28)'); sg.addColorStop(1, 'rgba(255,122,31,0)'); g.fillStyle = sg; g.fill();
    g.save(); g.beginPath(); g.moveTo(x - 2, y - pop); g.lineTo(x + w + 2, y - pop); g.lineTo(x + w + 0.2, y); g.lineTo(x + w - d, y + h); g.lineTo(x, y + h); g.lineTo(x + d - 0.2, y); g.closePath(); g.clip();
    const s = Math.max(w, h + pop) * 1.12; g.drawImage(img, x + w / 2 - s / 2, y + h - s * 0.97, s, s); g.restore();
    g.fillStyle = UI_C.accent; g.beginPath(); g.moveTo(x + 0.2, y + h - 1.1); g.lineTo(x + w - d + 0.33, y + h - 1.1); g.lineTo(x + w - d, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
  });
}

/** the sign and colour of a piece of news */
const TOAST = (t: string): [string, string] => /RESPECT|RANK/.test(t) ? ['crown', t.includes('-') && /-\d/.test(t) ? UI_C.red : UI_C.gold] : /\$|MONEY/.test(t) ? ['cash', UI_C.green] : /WANTED|STAR|POLICE|ARREST/.test(t) ? ['star', UI_C.red] : /CONTACT|JOIN|CREW/.test(t) ? ['person', UI_C.cyan] : /SAVED|DONE|FULL|UNLOCK/.test(t) ? ['check', UI_C.green] : /^\+|GOT|FOUND|YOU HAVE|TOOK/.test(t) ? ['bag', UI_C.accent] : /^(NO|NOT|CAN'T|TOO|NOBODY)\b/.test(t) ? ['alert', UI_C.gold] : ['goal', UI_C.accent];
/** seconds the objective stays up when it changes, and when you ask for it */
export const OBJ_T = 10;
export class UI {
  say: Say | null = null;
  choice: Choice | null = null;
  toasts: { text: string; t: number }[] = [];
  loc: { text: string; t: number } | null = null;
  banner: { title: string; sub: string; t: number } | null = null;
  obj: { text: string; t: number; who?: string } | null = null;
  scale = 3; t = 0; hideObj = false; objLine = '';
  private pageCache: { text: string; pages: string[][]; narrow: boolean } | null = null;

  get active() { return !!(this.say || this.choice); }
  /** online: the conversation a friend is in the middle of, word for word. It's only shown (it takes no buttons), and steps back for anything of my own */
  mirror: { say: Say | null; choice: Choice | null; by: string } | null = null;
  pages(text: string, narrow = false) {
    if (this.pageCache && this.pageCache.text === text && this.pageCache.narrow === narrow) return this.pageCache.pages;
    const lines = wrapW(text, BOX_W - 17 - (narrow ? FACE_W : 0), 'd', 500);
    const p: string[][] = [];
    for (let i = 0; i < lines.length; i += LINES) p.push(lines.slice(i, i + LINES));
    this.pageCache = { text, pages: p, narrow };
    return p;
  }
  showText(text: string, who?: string, auto?: number): Promise<void> {
    text = keyed(text);
    if (auto === undefined && !this.say) { if (who && /big gus/i.test(who)) sfx.play('growl'); else if (!who) sfx.play('talk', 0.6); }
    voice.speak(who, this.pages(text, !!(who && this.face(who)))[0].join(' '));
    if (who) { this.lastWho = who; this.lastWhoT = 30; }
    return new Promise(res => { this.say = { text, who, page: 0, chars: 0, resolve: res, auto }; });
  }
  choose(opts: string[], o: { cancel?: number; x?: number; y?: number; title?: string; center?: boolean; rich?: any; big?: boolean } = {}): Promise<number> {
    opts = opts.map(keyed); if (o.title) o.title = keyed(o.title);
    return new Promise(res => { this.choice = { opts, idx: 0, resolve: res, cancel: o.cancel ?? -1, x: o.x, y: o.y, title: o.title, center: o.center, rich: o.rich, t: 0, big: o.big }; });
  }
  async ask(text: string, opts: string[], who?: string, cancel = -1): Promise<number> {
    text = keyed(text); opts = opts.map(keyed);
    this.say = { text, who, page: 0, chars: 9999, resolve: () => {}, auto: -1 }; voice.speak(who, text, { max: 2.4 });
    const i = await this.choose(opts, { cancel }); voice.hush();
    this.say = null;
    return i;
  }
  toast(text: string) { text = keyed(text); this.toasts.push({ text, t: 2.6 }); }
  bark(who: string, text: string) { if (!this.say) voice.speak(who, text, { vol: 0.65, max: 1.7 }); this.barkMsg = { who, text, t: 4 }; }
  barkMsg: { who: string; text: string; t: number } | null = null;
  location(text: string) { this.loc = { text, t: 2.8 }; }
  chapter(title: string, sub: string) { this.banner = { title, sub, t: 4 }; sfx.play('success'); }
  /** who said the last line (for the objective card's face) */
  lastWho: string | undefined; lastWhoT = 0;
  /** set by the game: the face picture for a speaker name, or null */
  face: (who: string) => CanvasImageSource | null = () => null;
  objective(text: string) { this.obj = { text, t: OBJ_T, who: this.lastWhoT > 0 ? this.lastWho : undefined }; this.objT = OBJ_T; this.objNew = true; this.objSeen = ''; }
  /** how long the objective box stays up, whether it's news, and what it said last time (a new line brings it back) */
  objT = 0; objK = 0; objNew = false; objSeen = ''; objCount = ''; objPin = (() => { try { return localStorage.getItem('xaravgi-obj') === 'on'; } catch { return false; } })();
  /** the button: show it again, or put it away */
  toggleObj() { if (this.objPin) return; if (this.objT > 0.4) this.objT = 0.3; else { this.objT = OBJ_T; this.objNew = false; if (!this.objLine) this.toast('NO OBJECTIVE RIGHT NOW'); } sfx.play('tick'); }
  private objTick(dt: number) {
    const bare = this.objLine.replace(/\[.*?\]|\d+/g, '').trim(), cnt = (this.objLine.match(/\d+ ?\/ ?\d+/) || [''])[0];
    if (bare !== this.objSeen) { if (bare) { this.objNew = !!this.objSeen || this.objNew; this.objT = Math.max(this.objT, OBJ_T); } this.objSeen = bare; this.objCount = cnt; }
    else if (cnt !== this.objCount) { this.objCount = cnt; this.objT = Math.max(this.objT, 4); }
    if (!this.hideObj && !this.say && !this.choice && this.objT > 0) this.objT -= dt;
    if (this.objT <= 0) { this.obj = null; this.objNew = false; }
    const want = (this.objT > 0 || this.objPin) && !!(this.objLine || this.obj); this.objK += ((want ? 1 : 0) - this.objK) * Math.min(1, dt * (want ? 9 : 4));
  }

  update(dt: number) {
    this.t += dt;
    for (const t of this.toasts) t.t -= dt;
    this.toasts = this.toasts.filter(t => t.t > 0);
    if (this.loc) { this.loc.t -= dt; if (this.loc.t <= 0) this.loc = null; }
    if (this.barkMsg) { this.barkMsg.t -= dt; if (this.barkMsg.t <= 0) this.barkMsg = null; }
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    this.lastWhoT -= dt; if (this.mirror?.say) this.mirror.say.chars += dt * 60; if (this.mirror?.choice) this.mirror.choice.t = (this.mirror.choice.t || 0) + dt;
    this.objTick(dt);
    if (this.choice) {
      const c = this.choice;
      if (input.hit('up')) { c.idx = (c.idx + c.opts.length - 1) % c.opts.length; sfx.play('move'); }
      if (input.hit('down')) { c.idx = (c.idx + 1) % c.opts.length; sfx.play('move'); }
      if (input.hit('a')) { this.choice = null; sfx.play(c.idx === c.cancel ? 'back' : 'select'); c.resolve(c.idx); }
      else if (input.hit('b') && c.cancel >= 0) { this.choice = null; sfx.play('back'); c.resolve(c.cancel); }
      return;
    }
    if (this.say) {
      const s = this.say;
      const pages = this.pages(s.text, !!(s.who && this.face(s.who)));
      const page = pages[Math.min(s.page, pages.length - 1)];
      const total = page.join('').length + 1;
      const fast = input.isHeld('a') || input.isHeld('b');
      s.chars += dt * (fast ? 160 : 60);
      if (s.auto === -1) return; // held question text while a choice is open
      if (s.auto !== undefined) {
        if (s.chars >= total) { s.auto -= dt; if (s.auto <= 0) this.nextPage(pages.length); }
        return;
      }
      if (input.hit('a') || input.hit('b')) {
        if (s.chars < total) s.chars = total;
        else { sfx.play('tick'); this.nextPage(pages.length); }
      }
    }
  }
  private nextPage(n: number) {
    const s = this.say!;
    if (s.page + 1 < n) { s.page++; s.chars = 0; voice.speak(s.who, this.pages(s.text, !!(s.who && this.face(s.who)))[s.page].join(' ')); }
    else { voice.hush(); this.say = null; s.resolve(); }
  }

  render(g: G, hi: Hi) {
    const m = this.mirror; if (!m || this.active || !(m.say || m.choice)) { this.draw(g, hi); return; }
    this.say = m.say; this.choice = m.choice; try { this.draw(g, hi); } finally { this.say = this.choice = null; }
    const t = `${m.by} ${m.choice ? 'is choosing' : 'is talking'}`, X = (LW - BOX_W) / 2, w = Hi.width(t, 'xs', 800) + 9, x = X + (m.say?.who && this.face(m.say.who) ? FACE_W + 4 : 4), y = LH - BOX_H - 11.4;
    hi.vec(c => { c.fillStyle = UI_C.accent; c.beginPath(); c.moveTo(x + 1.6, y); c.lineTo(x + w, y); c.lineTo(x + w - 1.6, y + 6.2); c.lineTo(x, y + 6.2); c.closePath(); c.fill(); }); hi.text(x + 4.5, y + 1.1, t, UI_C.accentDk, 'xs', 'left', undefined, undefined, 800);
  }
  private draw(_g: G, hi: Hi) { frame();
    const hud = !!(this as any).hudOn;
    // where you are: slanted lettering bottom right, no box
    if (this.loc && !this.say && !this.choice && !(this as any).inFight && !(this as any).wheelOn) {
      const k = Math.max(0, Math.min(1, (2.8 - this.loc.t) * 4, this.loc.t * 3)), e = 1 - Math.pow(1 - k, 3), y = LH - 24 - ((this as any).speedOn ? 14 : 0) - (this.objK > 0.05 && !this.hideObj && LW < 330 ? 24 : 0), sh = `rgba(0,0,0,${0.75 * k})`;
      hi.text(LW - 6 + (1 - e) * 14, y, this.loc.text, `rgba(243,238,226,${k})`, 'b', 'right', sh, LW * 0.62, 900);
      hi.vec(g => { const w = Math.min(LW * 0.62, Hi.width(this.loc?.text || '', 'b', 900)) * e; g.globalAlpha = k; g.fillStyle = UI_C.accent; g.fillRect(LW - 6 - w, y + 14.2, w, 0.9); });
    }
    if (this.banner) {
      const b = this.banner, a = Math.max(0, Math.min(1, (4 - b.t) * 3, b.t * 3)), e = 1 - Math.pow(1 - a, 3);
      hi.vec(g => { g.fillStyle = `rgba(12,14,17,${0.9 * a})`; g.beginPath(); g.moveTo(0, 58); g.lineTo(LW, 50); g.lineTo(LW, 100); g.lineTo(0, 108); g.closePath(); g.fill(); g.fillStyle = UI_C.accent; g.globalAlpha = a; g.beginPath(); g.moveTo(0, 108); g.lineTo(LW * e, 108 - 8 * e); g.lineTo(LW * e, 109.4 - 8 * e); g.lineTo(0, 109.4); g.closePath(); g.fill(); });
      if (a > 0.3) { hi.label(LW / 2, 62, b.title, UI_C.accent, 'center', 's'); { const w = Hi.width(b.title.toUpperCase(), 's', 800, 0.08) / 2 + 5; hi.vec(g => { g.globalAlpha = a; g.fillStyle = UI_C.accent; for (const q of [-1, 1]) g.fillRect(LW / 2 + (q > 0 ? w : -w - 16 * e), 64.4, 16 * e, 0.6); }); } hi.text(LW / 2, 71, b.sub, UI_C.text, 't', 'center', undefined, LW - 24, 900); }
    }
    // the objective: small, bottom centre, there for ten seconds
    if (this.objK > 0.02 && !this.say && !this.choice && !this.hideObj && !(this as any).wheelOn && (this.objLine || this.obj)) {
      const raw = keyed(this.objLine || this.obj?.text || '').replace(/^>\s*/, ''), job = /^JOB: /.test(raw), text = raw.replace(/^JOB: /, ''), k = this.objK, e = 1 - Math.pow(1 - Math.min(1, k * 1.05), 3);
      let lines = wrapW(text, 96, 's', 600); if (lines.length > 3) lines = [lines[0], lines[1], lines[2].replace(/\s*\S*$/, '') + '…'];
      const head = this.objNew ? (job ? 'New job step' : 'New objective') : job ? 'Job' : 'Objective';
      const cnt = text.match(/(\d+) ?\/ ?(\d+)/), part = cnt ? Math.min(1, +cnt[1] / Math.max(1, +cnt[2])) : -1;
      const w = Math.max(50, Math.min(112, Math.max(Hi.width(head.toUpperCase(), 'xs', 800, 0.08) + 20, ...lines.map(l => Hi.width(l, 's', 600))) + 15)), h = 10 + lines.length * 6.2 + (part >= 0 ? 3 : 0), x = (hud ? LW / 2 + 1 : LW / 2) - w / 2, y = LH - 4 - h + (1 - e) * 6;
      const A = Math.min(1, k * 1.1), fresh = this.objNew ? 0.5 + 0.5 * Math.sin(this.t * 5) : 0;
      hi.vec(g => { g.globalAlpha = A; const s = g.getTransform().a; g.save(); g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 4 * s; cutRect(g, x, y, w, h, 3.4); g.fillStyle = 'rgba(12,15,19,0.84)'; g.fill(); g.restore(); g.fillStyle = 'rgba(243,238,226,0.14)'; g.fillRect(x, y, w, 0.35); g.fillStyle = UI_C.accent; g.fillRect(x, y, 1.1, h); sign(g, 'goal', x + 6.4, y + 4.9, 2.1 + fresh * 0.5, UI_C.accent);
        if (part >= 0) { g.fillStyle = 'rgba(243,238,226,0.16)'; g.fillRect(x + 11.5, y + h - 3.6, w - 17, 1.2); g.fillStyle = UI_C.green; g.fillRect(x + 11.5, y + h - 3.6, (w - 17) * part, 1.2); }
        if (this.objT > 0 && !this.objPin) { g.fillStyle = 'rgba(255,122,31,0.5)'; g.fillRect(x + 1.1, y + h - 0.5, (w - 4.6) * Math.min(1, this.objT / OBJ_T), 0.5); } });
      hi.text(x + 11.5, y + 2.4, head.toUpperCase(), `rgba(255,146,66,${A})`, 'xs', 'left', undefined, undefined, 800, 0.08);
      lines.forEach((l, i) => hi.text(x + 11.5, y + 8 + i * 6.2, l, `rgba(243,238,226,${A})`, 's', 'left', undefined, undefined, 600));
    }
    if (this.barkMsg && !this.say && !this.choice) {
      const b = this.barkMsg, a = Math.min(1, (4 - b.t) * 6, b.t * 3), up = this.objK > 0.05 && !this.hideObj ? 30 : (this as any).inFight ? 14 : 0;
      const ls = wrapW(b.text, 150, 's', 600).slice(0, 2), y = LH - 14 - ls.length * 6.2 - up + (1 - a) * 4; const sh = `rgba(0,0,0,${0.85 * a})`;
      // like a subtitle: the name, then the line, straight on the picture
      hi.text(LW / 2, y - 5.6, b.who.toUpperCase(), `rgba(255,154,82,${a})`, 'xs', 'center', sh, undefined, 800, 0.08);
      ls.forEach((l, i) => { hi.vec(g => { const w = Hi.width(l, 's', 600) + 6; g.globalAlpha = a; g.fillStyle = 'rgba(12,14,17,0.5)'; g.fillRect(LW / 2 - w / 2, y + i * 6.2 - 0.2, w, 6.3); }); hi.text(LW / 2, y + 0.2 + i * 6.2, l, `rgba(243,238,226,${a})`, 's', 'center', sh, undefined, 600); });
    }
    let ty = (this as any).toastY ?? 22;
    for (const t of this.toasts) {
      const [sg, sc] = TOAST(t.text), w = Math.min(LW - 60, Hi.width(t.text, 's', 800) + 17), k = Math.max(0, Math.min(1, (2.6 - t.t) * 6, t.t * 4)), e = 1 - Math.pow(1 - k, 3), x = LW - w * e, y0 = ty;
      hi.vec(g => { g.globalAlpha = k; g.fillStyle = 'rgba(12,15,19,0.86)'; g.beginPath(); g.moveTo(x + 2.6, y0); g.lineTo(LW, y0); g.lineTo(LW, y0 + 9); g.lineTo(x, y0 + 9); g.closePath(); g.fill(); g.fillStyle = 'rgba(243,238,226,0.14)'; g.fillRect(x + 2.6, y0, w, 0.35); g.fillStyle = sc; g.beginPath(); g.moveTo(x + 2.6, y0); g.lineTo(x + 3.9, y0); g.lineTo(x + 1.3, y0 + 9); g.lineTo(x, y0 + 9); g.closePath(); g.fill(); sign(g, sg, x + 8.6, y0 + 4.5, 2.2, sc); });
      hi.text(x + 13.4, ty + 1.8, t.text, `rgba(243,238,226,${k})`, 's', 'left', undefined, w - 15, 800);
      ty += 10.4;
    }
    if (this.say) {
      const s = this.say;
      const face = s.who ? this.face(s.who) : null, fx = face ? FACE_W : 0;
      const pages = this.pages(s.text, !!face);
      const page = pages[Math.min(s.page, pages.length - 1)];
      const pop = since('say' + (s.who || ''), 0.2), y = LH - BOX_H - 5 + (1 - pop) * 7, X = (LW - BOX_W) / 2;
      panel(hi, X, y, BOX_W, BOX_H, { shadow: true });
      if (face) drawFace(hi, face, X - 3, y - 2, FACE_W + 1, BOX_H + 2, 7);
      if (s.who) hi.text(X + 7 + fx, y + 2.4, s.who.toUpperCase(), UI_C.accent, 's', 'left', undefined, BOX_W - fx - 14, 800, 0.05);
      let left = Math.floor(s.chars);
      page.forEach((ln, i) => {
        const shown = [...ln].slice(0, Math.max(0, left)).join('');
        left -= [...ln].length + 1;
        hi.text(X + 7 + fx, y + (s.who ? 8.6 : 5) + i * (s.who ? 7 : LINE_H), shown, UI_C.text, 'd', 'left', undefined, undefined, 500);
      });
      const total = page.join('').length + 1;
      if (s.chars >= total && s.auto === undefined) {
        const bob = Math.sin(this.t * 6) * 0.5; cap(hi, X + BOX_W - 13, y + BOX_H - 9.6 + bob, keyed('{ok}'), { a: 0.95 });
      }
    }
    if (this.choice) {
      const c = this.choice; if (c.rich && RICH.draw) { RICH.draw(hi, c.rich, c.idx, c.opts, this.t, c.x, c.y); return; }
      const rowH = 9.4;
      const longest = Math.max(...c.opts.map(o => Hi.width(o, 'd', 700)), c.title ? Hi.width(c.title.toUpperCase(), 'xs', 800, 0.08) : 0);
      // long lists (a playlist) scroll: show a window of rows around the cursor
      const maxRows = Math.max(3, Math.floor((LH - 14 - (c.title ? 9 : 0)) / rowH)), n = c.opts.length, rows = Math.min(n, maxRows);
      const first = n > rows ? Math.max(0, Math.min(n - rows, c.idx - Math.floor(rows / 2))) : 0;
      const w = Math.min(LW - 8, Math.max(44, Math.ceil(longest) + 17)), h = rows * rowH + 5 + (c.title ? 9 : 0);
      const x = c.center ? (LW - w) / 2 : c.x ?? (LW + BOX_W) / 2 - w, y = c.y ?? Math.max(4, LH - BOX_H - 8 - h);
      if (c.big) {   // the title screen: big lettering straight on the picture
        const H = 14.5, gy = glide('big', c.idx * H, 22), long = Math.max(...c.opts.map(o => Hi.width(o, 'm', 900))); selRow(hi, 0, y + gy, Math.max(96, x + long + 22), H - 1.6);
        c.opts.forEach((o, i) => { const sel = i === c.idx, k = since('big' + i, 0.25 + i * 0.09); hi.text(x + 6 + (sel ? 2.5 : 0) - (1 - k) * 16, y + i * H + 2.5, o, sel ? UI_C.accentDk : ink(0.86 * k), 'm', 'left', sel ? undefined : `rgba(0,0,0,${0.5 * k})`, undefined, 900); }); return;
      }
      const pop = since('ch' + (c.title || '') + c.opts.length + c.opts[0], 0.16), gy = glide('chs' + c.opts.length + c.opts[0], (c.idx - first) * rowH, 26);
      panel(hi, x, y + (1 - pop) * 4, w, h, { shadow: true, border: 'rgba(255,146,66,0.55)' }); hi.vec(g => { cutRect(g, x, y + (1 - pop) * 4, w, h); g.fillStyle = 'rgba(12,15,19,0.6)'; g.fill(); });
      let yy = y + 2.6 + (1 - pop) * 4;
      if (c.title) { hi.label(x + 7, yy + 1.4, c.title); yy += 9; }
      if (first > 0) hi.text(x + w - 5, yy - 1, '\u25B2', UI_C.dim, 'xs', 'right');
      if (first + rows < n) hi.text(x + w - 5, yy + rows * rowH - 6, '\u25BC', UI_C.dim, 'xs', 'right');
      selRow(hi, x, yy + gy, w - 2, rowH);
      c.opts.forEach((o, i) => {
        if (i < first || i >= first + rows) return;
        const sel = i === c.idx, ry = yy + (i - first) * rowH;
        if (c.center) hi.text(x + w / 2, ry + 1.7, o, sel ? UI_C.accentDk : UI_C.text, 'd', 'center', undefined, w - 14, sel ? 700 : 500);
        else hi.text(x + 7, ry + 1.7, o, sel ? UI_C.accentDk : UI_C.text, 'd', 'left', undefined, w - 13, sel ? 700 : 500);
      });
    }
  }
}
/** draws the lists with pictures (shopview.ts puts it here) */
export const RICH: { draw: null | ((hi: Hi, r: any, idx: number, opts: string[], t: number, x?: number, y?: number) => void) } = { draw: null };
/** the selected row of any list: an orange strip that leans on the right, a little light running along it */
export function selRow(hi: Hi, x: number, y: number, w: number, h: number, col = UI_C.accent) {
  hi.vec(g => {
    const path = () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - h * 0.3, y + h); g.lineTo(x, y + h); g.closePath(); }; path(); if (col === UI_C.accent) { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#ff9142'); gr.addColorStop(0.55, '#ff7a1f'); gr.addColorStop(1, '#f2660c'); g.fillStyle = gr; } else g.fillStyle = col; g.fill();
    g.save(); path(); g.clip(); const t = (now() * 0.32) % 1.9, sx = x - 24 + (w + 48) * t, sg = g.createLinearGradient(sx - 12, 0, sx + 12, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.2)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(sx - 12, y, 24, h); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x, y, w, 0.35); g.restore();
  });
}

/** the Xbox Y button with a word next to it */
export function yBubble(hi: Hi, x: number, y: number, w: number, text: string, k = 1) {
  hi.vec(q => {
    q.save(); q.globalAlpha = Math.min(1, k); q.shadowColor = 'rgba(0,0,0,0.45)'; q.shadowBlur = 3; if (text) { q.fillStyle = 'rgba(12,14,17,0.84)'; q.beginPath(); q.moveTo(x + 5, y + 1); q.lineTo(x + w, y + 1); q.lineTo(x + w - 2.6, y + 10); q.lineTo(x + 5, y + 10); q.closePath(); q.fill(); } q.shadowBlur = 0;
    const cx = x + 5.5, cy = y + 5.5, g = q.createRadialGradient(cx - 1.2, cy - 1.6, 0.4, cx, cy, 4.6); g.addColorStop(0, '#ffe27a'); g.addColorStop(0.55, '#ffc21f'); g.addColorStop(1, '#d98f00'); q.fillStyle = g; q.beginPath(); q.arc(cx, cy, 4.3, 0, 7); q.fill();
    q.strokeStyle = '#2a1c00'; q.lineWidth = 1.15; q.lineCap = 'round'; q.lineJoin = 'round'; q.beginPath(); q.moveTo(cx - 1.55, cy - 2); q.lineTo(cx, cy + 0.1); q.lineTo(cx + 1.55, cy - 2); q.moveTo(cx, cy + 0.1); q.lineTo(cx, cy + 2.1); q.stroke(); q.restore();
  });
  if (text) hi.text(x + 11.5, y + 3.1, text, `rgba(255,255,255,${Math.min(1, k)})`, 'xs', 'left', undefined, undefined, 800);
}

void tag; void ink;
