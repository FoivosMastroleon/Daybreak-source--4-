// What is pressed on a controller, whatever order it reports its buttons in. The rest of the game only knows the Xbox names.
type Src = { b: number } | { a: number; hat: true } | { a: number; rest: number; dir: number };
export type PadMap = Record<string, Src>;
export const DIRS4 = ['up', 'down', 'left', 'right'];
const order = (l: string[]): PadMap => Object.fromEntries(l.flatMap((k, i) => (k ? [[k, { b: i }]] : [])));
const STANDARD = order(['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'LS', 'RS', 'up', 'down', 'left', 'right']);
const DINPUT = order(['X', 'A', 'B', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'LS', 'RS']);    // "DirectInput" and older PlayStation-style controllers: the arrows are one axis
const XRAW = order(['A', 'B', 'X', 'Y', 'LB', 'RB', 'SELECT', 'START', 'LS', 'RS']);                // an Xbox controller the browser didn't recognize
const KEY = 'xaravgi-pads'; let own: Record<string, PadMap> = {}; try { own = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* none yet */ }

export const kindOf = (p: Gamepad) => own[p.id] ? 'own' : p.mapping === 'standard' ? 'standard' : /xbox|xinput|045e/i.test(p.id) ? 'xraw' : p.mapping === undefined ? 'standard' : 'dinput';
export function keepMap(id: string, m: PadMap | null) { if (m) own[id] = m; else delete own[id]; try { localStorage.setItem(KEY, JSON.stringify(own)); } catch { /* until the game is closed, then */ } }
/** the arrows as one axis: eight steps from -1 (up) clockwise to 1 (up-left); anything else = not pressed */
function hat(v: number | undefined, out: Set<string>) {
  if (v === undefined) return; const s = (v + 1) * 3.5, i = Math.round(s); if (i < 0 || i > 7 || Math.abs(s - i) > 0.12) return;
  if (i === 7 || i <= 1) out.add('up'); if (i >= 1 && i <= 3) out.add('right'); if (i >= 3 && i <= 5) out.add('down'); if (i >= 5) out.add('left');
}
export function readPad(p: Gamepad): Set<string> {
  const k = kindOf(p), m = k === 'own' ? own[p.id] : k === 'standard' ? STANDARD : k === 'xraw' ? XRAW : DINPUT, out = new Set<string>();
  for (const [n, s] of Object.entries(m)) { if ('b' in s) { if (p.buttons[s.b]?.pressed) out.add(n); } else if ('hat' in s) hat(p.axes[s.a], out); else if (((p.axes[s.a] ?? s.rest) - s.rest) * s.dir > 0.5) out.add(n); }
  if (k === 'xraw' || k === 'dinput') {
    if (p.axes.length >= 10) hat(p.axes[9], out); else if (p.axes.length === 8) { if (p.axes[6] < -0.5) out.add('left'); if (p.axes[6] > 0.5) out.add('right'); if (p.axes[7] < -0.5) out.add('up'); if (p.axes[7] > 0.5) out.add('down'); }
    if (p.buttons.length >= 16) [12, 13, 14, 15].forEach((i, q) => { if (p.buttons[i]?.pressed && p.axes.length < 10) out.add(DIRS4[q]); });
  }
  return out;
}

/** the right stick: standard order 2/3; DirectInput pads put it on 2 and 5 (Z, Rz); an Xbox pad the browser didn't recognise on 3/4 */
export function rstickOf(p: Gamepad) {
  const k = kindOf(p), [ix, iy] = k === 'dinput' ? [2, 5] : k === 'xraw' ? [3, 4] : [2, 3], x = p.axes[ix] || 0, y = p.axes[iy] || 0;
  return Math.hypot(x, y) > 0.5 && Math.abs(x) <= 1.01 && Math.abs(y) <= 1.01 ? { x, y } : null;
}
// ---------------- teaching the game a controller: it asks for each button, and remembers
const STEPS: [string, string][] = [['A', 'the bottom one of the four'], ['B', 'the right one of the four'], ['X', 'the left one of the four'], ['Y', 'the top one of the four'], ['LB', 'front left, the upper one'], ['RB', 'front right, the upper one'], ['RT', 'front right, the lower one'], ['LT', 'front left, the lower one'], ['SELECT', 'the small one on the left (Back, Share)'], ['START', 'the small one on the right (Menu, Options)'], ['up', 'arrow up on the D-pad'], ['down', 'arrow down'], ['left', 'arrow left'], ['right', 'arrow right'], ['LS', 'push the left stick in'], ['RS', 'push the right stick in']];
export class PadSetup {
  i = 0; t = 0; pad: number | null = null; id = ''; map: PadMap = {}; over = ''; closed = false; private rest = new Map<number, number[]>(); private calm = false;
  get step() { return STEPS[this.i]; } get count() { return STEPS.length; }
  skip() { this.i++; this.t = 0; this.calm = false; if (this.i >= STEPS.length) this.end(); }
  stop() { this.over = 'Nothing changed.'; this.calm = false; }
  private end() { if (['A', 'B', 'X', 'Y'].every(k => this.map[k])) { keepMap(this.id, this.map); this.over = 'Saved. The game knows this controller now.'; } else this.over = 'Not all four main buttons were pressed. Nothing changed.'; }
  update(list: Gamepad[], dt: number) {
    if (this.over) { const d = list.some(p => p.buttons.some(b => b.pressed)); if (!d) this.calm = true; else if (this.calm) this.closed = true; return; } this.t += dt; if (this.t > 9) { if (this.pad === null) this.stop(); else this.skip(); return; }
    const P = list.filter(p => this.pad === null || p.index === this.pad), down = P.some(p => p.buttons.some(b => b.pressed));
    if (!this.calm) { if (!down && this.t > 0.25 && P.every(p => { const r = this.rest.get(p.index); return !r || p.axes.every((v, i) => Math.abs(v - r[i]) < 0.35); })) { this.calm = true; for (const p of P) this.rest.set(p.index, [...p.axes]); } return; }
    for (const p of P) {
      const b = p.buttons.findIndex((q, i) => q.pressed && !Object.values(this.map).some(s => 'b' in s && s.b === i)); let s: Src | null = b >= 0 ? { b } : null;
      if (!s && this.i > 5) { const r = this.rest.get(p.index)!, a = p.axes.findIndex((v, i) => (i > 1 || !DIRS4.includes(this.step[0])) && Math.abs(v - (r[i] ?? 0)) > 0.6); if (a >= 0) s = Math.abs(r[a]) > 1.05 ? { a, hat: true } : { a, rest: r[a], dir: Math.sign(p.axes[a] - r[a]) }; }
      if (!s) continue; if (this.pad === null) { this.pad = p.index; this.id = p.id; } this.map[this.step[0]] = s; this.skip(); return;
    }
  }
}
