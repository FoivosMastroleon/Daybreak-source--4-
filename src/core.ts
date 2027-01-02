// Core constants, helpers and input handling.
export const T = 16;              // tile size in pixels (GBA style)
export const VW = 15, VH = 11;    // viewport in tiles
export let LW = VW * T;          // the picture: 240 wide at least, wider when the screen is (setWide), and always 176 high
export const LH = VH * T, NARROW = VW * T;
export const setWide = (w: number) => { LW = w; };
/** Detail factor: every logical pixel is painted as DxD real pixels, so art can be finer than the 16px grid. */
/** graphics: 'cine' (default: smooth edges, fine textures, sharp shadows, ambient occlusion, colour grade), 'sharp' (smooth edges only), 'cur' (classic, lightest) */
export const GFX: string = (() => { try { return localStorage.getItem('xaravgi-gfx') || 'cine'; } catch { return 'cine'; } })();
export const D = GFX === 'hd' || GFX === 'cine' ? 5 : 3;

import { PadSetup, readPad, rstickOf } from './padread';
export type Dir = 'up' | 'down' | 'left' | 'right';
export const DX: Record<Dir, number> = { up: 0, down: 0, left: -1, right: 1 };
export const DY: Record<Dir, number> = { up: -1, down: 1, left: 0, right: 0 };
export const OPP: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
export const DIRS: Dir[] = ['up', 'down', 'left', 'right'];

/** Deterministic hash -> [0,1). Used so procedural art is stable between frames. */
export function hash(x: number, y: number, s = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}
export const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = <X>(a: X[]): X => a[Math.floor(Math.random() * a.length)];
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// ---------------- Input ----------------
// Keys: arrows/WASD move · Z/Space = A (talk, attack) · X = B (back, dodge, hold to run)
//       C = special · V = eat a snack (in a fight too; if you're fine it calls your crew) · 1, 2 = the tricks of a special weapon · Enter = menu
// Controllers follow the Xbox layout (see PAD below). The keyboard has its own keys; Y and B work there too.
const KEYMAP: Record<string, string> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Space: 'a', KeyJ: 'a',
  KeyX: 'b', Escape: 'b', Backspace: 'b', KeyK: 'b',
  KeyC: 'x', KeyL: 'x', KeyV: 'y', Semicolon: 'y', KeyY: 'a', KeyB: 'b',
  Enter: 'start', KeyN: 'map', KeyI: 'inv', KeyG: 'emote', KeyO: 'obj', KeyQ: 'tabl', KeyE: 'tabr',
  ShiftLeft: 'run', ShiftRight: 'run', KeyF: 'jump', KeyT: 'form', KeyR: 'lock', KeyH: 'board', Digit1: 'art1', Digit2: 'art2', Numpad1: 'art1', Numpad2: 'art2',
};

export class Input {
  private src = new Map<string, Set<string>>();
  pressed = new Set<string>();
  dirOrder: Dir[] = [];
  down(k: string, from = 'kb') {
    let s = this.src.get(k);
    if (!s) { s = new Set(); this.src.set(k, s); }
    if (s.size === 0) {
      this.pressed.add(k);
      if (k === 'up' || k === 'down' || k === 'left' || k === 'right') { this.dirOrder = this.dirOrder.filter(d => d !== k); this.dirOrder.push(k as Dir); }
    }
    s.add(from);
  }
  up(k: string, from = 'kb') {
    const s = this.src.get(k); if (!s) return;
    s.delete(from);
    if (s.size === 0) this.dirOrder = this.dirOrder.filter(d => d !== k);
  }
  hit(k: string) { return this.pressed.has(k); }
  isHeld(k: string) { return (this.src.get(k)?.size || 0) > 0; }
  /** Most recently pressed direction that is still held */
  dir(): Dir | null { return this.dirOrder.length ? this.dirOrder[this.dirOrder.length - 1] : null; }
  /** Analog-style movement vector from held directions */
  vec() { if (this.stick) return this.stick; return { x: (this.isHeld('right') ? 1 : 0) - (this.isHeld('left') ? 1 : 0), y: (this.isHeld('down') ? 1 : 0) - (this.isHeld('up') ? 1 : 0) }; }
  /** the left stick, when it's being used (any angle, not just eight) */
  stick: { x: number; y: number } | null = null;
  /** the right stick, when it's pushed (lock-on targets, the emote wheel) */
  rstick: { x: number; y: number } | null = null;
  endFrame() { this.pressed.clear(); }
  clear() { this.src.clear(); this.dirOrder = []; this.stick = null; this.rstick = null; }
}
export const input = new Input();   // player 1: keyboard + any controller that isn't player 2's
export const input2 = new Input();  // player 2: the controller that pressed SELECT/BACK

export function bindKeyboard() {
  window.addEventListener('keydown', e => {
    if (pads.setup) { e.preventDefault(); if (e.repeat) return; if (pads.setup.over) pads.setup = null; else if (e.code === 'Escape') pads.setup.stop(); else if (e.code === 'Space') pads.setup.skip(); return; } pads.kbAt = performance.now() / 1000;
    if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) { padButton('SELECT', true, 'kb'); pads.last = false; } return; }   // tap: map, hold: emotes, the same as SELECT on a controller
    const k = e.code === 'Escape' && ['foot', 'drive'].includes(pads.ctx()) ? 'start' : KEYMAP[e.code];   // Esc: the menu on the street, back everywhere else
    if (k) { e.preventDefault(); if (!e.repeat) { input.down(k); pads.last = false; } }
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'Tab') { e.preventDefault(); padButton('SELECT', false, 'kb'); return; }
    const k = KEYMAP[e.code]; if (e.code === 'Escape') input.up('start');
    if (k) { e.preventDefault(); input.up(k); }
  });
  window.addEventListener('blur', () => { input.clear(); input2.clear(); held.delete('kb'); sel.clear(); });
}

// ---------------- Controllers ----------------
//            on foot            in a car        in a fight       menus and talking
//   A        jump               -               jump             OK / next
//   B        run (tap: dodge)   brake           run (tap: dodge) back
//   X        punch              -               punch / special  tab / sort
//   Y        talk, take, get in get out         eat              OK / next
//   SELECT: tap for the map, hold for emotes · right stick click: show the objective · LB/RB in the menu: previous/next section
//   LT on foot and in a fight: the trick of a special weapon (hold it for the second one) · left stick click on foot: eat a snack, hold it: on the skateboard and off it
//   START menu · LB items · RB run · RT change shape · both sticks in = player 2 joins or leaves
export type PadCtx = 'foot' | 'drive' | 'fight' | 'ui';
const PAD: Record<PadCtx, Record<string, string>> = {
  foot: { A: 'jump', B: 'b', X: 'x', Y: 'a', START: 'start', SELECT: 'map', LB: 'inv', RB: 'run', LT: 'art', RT: 'form', LS: 'y', RS: 'obj' },
  drive: { B: 'b', X: 'x', Y: 'a', START: 'start', SELECT: 'map', LB: 'inv', RB: 'run', RT: 'form', RS: 'obj' },
  fight: { A: 'jump', B: 'b', X: 'x', Y: 'y', START: 'start', SELECT: 'map', LB: 'inv', RB: 'grab', LT: 'art', RT: 'form', RS: 'lock' },
  ui: { A: 'a', B: 'b', X: 'x', Y: 'a', START: 'start', SELECT: 'map', LB: 'left', RB: 'right' },
};
const held = new Map<string, Map<string, string>>();   // what each button meant when it went down, so letting go always releases the same thing
export const pads = { p2: null as number | null, p1: null as number | null, tabs: false, wheel: () => false, events: [] as string[], ctx: (() => 'ui') as () => PadCtx, last: true, names: 'auto' as 'auto' | 'xbox' | 'keyboard', get used() { return this.names === 'auto' ? this.last : this.names === 'xbox'; }, setup: null as PadSetup | null, kbAt: -999, blocked: false };
/** a button of the Xbox layout goes down or up (controllers and the buttons on a phone's screen) */
export function padButton(k: string, on: boolean, src: string, target: Input = input) {
  if (on && src === 'touch') pads.last = true;
  if (k === 'SELECT' && !on && sel.has(src)) { const q = sel.get(src)!; sel.delete(src); if (q.fired) q.target.up('emote', src); else { q.target.down('map', src); q.target.up('map', src); } return; }
  if (k === 'SELECT' && on) { const c = pads.ctx(); if (c === 'foot' || c === 'drive') { if (!sel.has(src)) sel.set(src, { t: 0, fired: false, target }); return; } }
  let m = held.get(src); if (!m) held.set(src, m = new Map());
  if (on) { if (m.has(k)) return; const v = k === 'up' || k === 'down' || k === 'left' || k === 'right' ? k : (pads.tabs || pads.wheel()) && (k === 'LB' || k === 'RB') ? (k === 'LB' ? 'tabl' : 'tabr') : PAD[pads.ctx()][k]; if (!v) return; m.set(k, v); target.down(v, src + k); }
  else { const v = m.get(k); if (v) { m.delete(k); target.up(v, src + k); } }
}
/** SELECT does two things: a tap opens the map when you let go, holding it for a moment opens the emotes */
const sel = new Map<string, { t: number; fired: boolean; target: Input }>();
const padPrev = new Map<number, Set<string>>();

/** one controller can show up twice (as itself and as an "Xbox" one): both change at the same moment. The second one is left out */
const twin = new Set<number>(), edges = new Map<number, { n: number; at: number }>(), pairs = new Map<string, number>(), sticksIn = new Map<number, number>(), aims = new Map<number, Input>();   // aims: who a controller plays right now
function twins(list: Gamepad[], i: number, now: number) {
  const e = edges.get(i) || { n: 0, at: -1 }; e.n++; e.at = now; edges.set(i, e);
  for (const p of list) { const f = edges.get(p.index); if (p.index === i || !f || now - f.at > 0.06) continue; const k = [i, p.index].sort().join(), m = (pairs.get(k) || 0) + 1; pairs.set(k, m); if (m >= 3 && m >= 0.8 * Math.min(e.n, f.n)) mirror(list, i, p.index); }
}
function mirror(list: Gamepad[], a: number, b: number) { const q = (i: number) => (list.find(p => p.index === i)?.mapping === 'standard' ? 0 : 100) + i, out = q(a) > q(b) ? a : b; twin.add(out); drop(out); }
/** let go of everything this controller holds */
function drop(i: number) { const t = aims.get(i) || input; for (const k of [...(held.get('pad' + i)?.keys() || [])]) padButton(k, false, 'pad' + i, t); sel.delete('pad' + i); if ((t as any).stickBy === i) { t.stick = null; (t as any).stickBy = undefined; } if (pads.p1 === i) pads.p1 = null; if (pads.p2 === i) { pads.p2 = null; pads.events.push('p2leave'); } }

export function pollPads(dt = 1 / 60) {
  for (const [src, q] of sel) if (!q.fired && (q.t += dt) > 0.28) { q.fired = true; if (pads.ctx() === 'foot') q.target.down('emote', src); }
  const list = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((p): p is Gamepad => !!p && p.connected !== false), time = performance.now() / 1000;
  // one that was switched off or changed its mode comes back as another one: it must not count as a second controller
  for (const i of [...padPrev.keys()]) if (!list.some(p => p.index === i)) { drop(i); padPrev.delete(i); twin.delete(i); edges.delete(i); sticksIn.delete(i); for (const k of [...pairs.keys()]) if (k.split(',').includes(String(i))) pairs.delete(k); }
  if (pads.blocked) { for (const p of list) { drop(p.index); padPrev.set(p.index, readPad(p)); } return; }   // an HTML window has the controller (net/padnav.ts)
  if (pads.setup) { for (const p of list) { drop(p.index); padPrev.set(p.index, readPad(p)); } pads.setup.update(list, dt); if (pads.setup.closed) pads.setup = null; return; }
  for (const pad of list) {
    const now = readPad(pad); let ax = pad.axes[0] || 0, ay = pad.axes[1] || 0; const mag = Math.hypot(ax, ay), on = mag > 0.35;
    if (on) { if (Math.abs(ax) < Math.abs(ay) * 0.3) ax = 0; if (Math.abs(ay) < Math.abs(ax) * 0.3) ay = 0; if (Math.abs(ax) > mag * 0.38) now.add(ax < 0 ? 'left' : 'right'); if (Math.abs(ay) > mag * 0.38) now.add(ay < 0 ? 'up' : 'down'); }
    let prev = padPrev.get(pad.index) || new Set<string>(); const src = 'pad' + pad.index, fresh = [...now].some(k => !prev.has(k)); if (fresh) { pads.last = true; if (!twin.has(pad.index)) twins(list, pad.index, time); }
    if (twin.has(pad.index)) { padPrev.set(pad.index, now); continue; }
    if (fresh && pads.p1 === null && pads.p2 !== pad.index) pads.p1 = pad.index;
    // a second player: both sticks held in for a moment, or START on a second controller
    const t0 = sticksIn.get(pad.index) || 0, t1 = now.has('LS') && now.has('RS') ? t0 + dt : 0; sticksIn.set(pad.index, t1); const both = t0 < 0.5 && t1 >= 0.5, alone = !list.some(p => p.index !== pad.index && !twin.has(p.index));
    const second = now.has('START') && !prev.has('START') && pads.p2 === null && pads.p1 !== null && pads.p1 !== pad.index;
    if (second && time - (edges.get(pads.p1!)?.at ?? -9) < 0.1) { mirror(list, pad.index, pads.p1!); padPrev.set(pad.index, now); continue; }
    if (both && alone && pads.p2 === null && time - pads.kbAt > 120) { pads.events.push('p2need'); padPrev.set(pad.index, now); continue; }   // the only controller, and nobody is at the keyboard: don't take it away
    if (both || second) {
      const from = aims.get(pad.index) || input; aims.delete(pad.index); for (const k of prev) padButton(k, false, src, from); from.stick = null;
      if (pads.p2 === null) { pads.p2 = pad.index; if (pads.p1 === pad.index) pads.p1 = null; pads.events.push(alone ? 'p2lone' : 'p2join'); }
      else if (pads.p2 === pad.index) { pads.p2 = null; pads.events.push('p2leave'); }
      padPrev.set(pad.index, now); continue;
    }
    // player 2 fights as Tank. The only controller there is still walks and drives for whoever holds it
    const target = pads.p2 === pad.index && (!alone || pads.ctx() === 'fight') ? input2 : input, was = aims.get(pad.index) || target; aims.set(pad.index, target);
    if (was !== target) { for (const k of [...(held.get(src)?.keys() || [])]) padButton(k, false, src, was); was.stick = null; prev = new Set(); }
    for (const k of now) if (!prev.has(k)) padButton(k, true, src, target);
    for (const k of prev) if (!now.has(k)) padButton(k, false, src, target);
    if (on) { const l = Math.hypot(ax, ay) || 1; target.stick = { x: ax / l, y: ay / l }; (target as any).stickBy = pad.index; } else if ((target as any).stickBy === pad.index) { target.stick = null; (target as any).stickBy = undefined; }
    { const r = rstickOf(pad); if (r) { const l = Math.hypot(r.x, r.y) || 1; target.rstick = { x: r.x / l, y: r.y / l }; (target as any).rBy = pad.index; } else if ((target as any).rBy === pad.index) { target.rstick = null; (target as any).rBy = undefined; } }
    padPrev.set(pad.index, now);
  }
}
try { const n = localStorage.getItem('daybreak-names'); if (n === 'xbox' || n === 'keyboard') pads.names = n; } catch { /* private window */ }
