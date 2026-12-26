// A controller in an HTML window (the online lobby): the stick or the arrows move between the buttons, A presses, B goes back.
// A box to type in opens a keyboard on the screen. While it runs, the game itself doesn't see the controller.
import { readPad } from '../padread';
import { pads } from '../core';

const DIRS = ['up', 'down', 'left', 'right'];
const visible = (e: HTMLElement) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);

export class PadNav {
  private raf = 0; private prev = new Set<string>(); private held = new Map<string, number>(); private last = 0;
  osk: Osk | null = null; used = false;
  constructor(private root: HTMLElement, private onBack: () => void) {}
  get on() { return !!this.raf; }
  start() { if (this.raf) return; pads.blocked = true; this.prev = this.now(); this.last = performance.now(); const f = () => { this.raf = requestAnimationFrame(f); this.poll(); }; this.raf = requestAnimationFrame(f); }
  stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; pads.blocked = false; this.osk?.close(); this.osk = null; }
  /** everything held on every controller, the left stick counting as arrows */
  private now() {
    const s = new Set<string>();
    for (const p of navigator.getGamepads ? navigator.getGamepads() : []) {
      if (!p || p.connected === false) continue; for (const k of readPad(p)) s.add(k);
      const x = p.axes[0] || 0, y = p.axes[1] || 0; if (Math.hypot(x, y) > 0.55) { if (Math.abs(x) > Math.abs(y)) s.add(x < 0 ? 'left' : 'right'); else s.add(y < 0 ? 'up' : 'down'); }
    }
    return s;
  }
  private poll() {
    const t = performance.now(), dt = Math.min(0.1, (t - this.last) / 1000), cur = this.now(); this.last = t;   // (a slow frame is not a long hold)
    for (const k of cur) {
      if (!this.prev.has(k)) { this.held.set(k, 0); this.press(k); continue; }
      if (!DIRS.includes(k)) continue; const h = (this.held.get(k) || 0) + dt; this.held.set(k, h); if (h > 0.42) { this.held.set(k, 0.42 - 0.11); this.press(k); }   // holding an arrow repeats it
    }
    this.prev = cur;
  }
  private press(k: string) {
    this.used = true; this.root.classList.add('padded');
    if (this.osk) { if (!this.osk.target.isConnected) this.osk.retarget(this.root); this.osk.press(k); if (this.osk.done) this.osk = null; return; }
    if (DIRS.includes(k)) this.move(k); else if (k === 'A') this.activate(); else if (k === 'B') this.onBack();
  }
  items(): HTMLElement[] { return [...this.root.querySelectorAll('button, input, textarea')].filter(e => !(e as HTMLButtonElement).disabled && visible(e as HTMLElement)) as HTMLElement[]; }
  private focus(e: HTMLElement) { for (const q of this.root.querySelectorAll('.padfocus')) q.classList.remove('padfocus'); e.classList.add('padfocus'); e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); }
  private current() { const a = document.activeElement as HTMLElement | null, L = this.items(); return a && L.includes(a) ? a : null; }
  /** to the nearest thing that way */
  move(dir: string) {
    const L = this.items(), c = this.current(); if (!L.length) return; if (!c) { this.focus(L.find(e => e.classList.contains('main')) || L[0]); return; }
    const r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, vert = dir === 'up' || dir === 'down';
    const C: { e: HTMLElement; main: number; side: number }[] = [];
    for (const e of L) {
      if (e === c) continue; const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
      const main = dir === 'up' ? -dy : dir === 'down' ? dy : dir === 'left' ? -dx : dx, side = vert ? Math.abs(dx) : Math.abs(dy);
      if (main >= 4) C.push({ e, main, side });
    }
    if (!C.length) return;
    // up and down go to the next row first, then the closest thing on it; left and right stay on the same row if they can
    let pool = C; if (vert) { const m0 = Math.min(...C.map(o => o.main)); pool = C.filter(o => o.main <= m0 + 14); } else { const row = C.filter(o => o.side < Math.max(14, r.height / 2)); if (row.length) pool = row; }
    let best = pool[0]; for (const o of pool) if ((vert ? o.side + o.main * 0.2 : o.main + o.side * 2.2) < (vert ? best.side + best.main * 0.2 : best.main + best.side * 2.2)) best = o;
    this.focus(best.e);
  }
  private activate() {
    const c = this.current(); if (!c) { this.move('down'); return; }
    if ((c.tagName === 'INPUT' || c.tagName === 'TEXTAREA') && !(c as HTMLInputElement).readOnly) { this.osk = new Osk(c as HTMLInputElement); return; }
    c.click();
  }
  /** the window was drawn again: keep the controller on the same spot */
  mark() { const c = this.current(); return c ? this.items().indexOf(c) : -1; }
  restore(i: number) { if (!this.used || !this.raf) return; const L = this.items(); if (!L.length) return; this.focus(L[Math.max(0, Math.min(L.length - 1, i < 0 ? 0 : i))]); }
}

/** a keyboard on the screen, for a controller */
const ROWS = [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'], ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', '-'], ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '_', '.', '@'], ['abc', 'SPACE', 'DELETE', 'DONE']];
export class Osk {
  el: HTMLElement; private r = 1; private c = 0; private low = false; done = false;
  constructor(public target: HTMLInputElement) {
    this.el = document.createElement('div'); this.el.id = 'osk'; document.body.appendChild(this.el); target.focus(); this.draw();
  }
  retarget(root: HTMLElement) { const t = root.querySelector('input, textarea:not([readonly])') as HTMLInputElement | null; if (t) { this.target = t; t.focus(); } else this.close(); }
  private draw() {
    const e = this.el; e.textContent = ''; const v = document.createElement('div'); v.className = 'val'; v.textContent = (this.target.value || '') + '_'; e.append(v);
    ROWS.forEach((row, i) => { const d = document.createElement('div'); d.className = 'r' + (i === 4 ? ' wide' : ''); row.forEach((k, j) => { const b = document.createElement('span'); b.textContent = k === 'abc' ? (this.low ? 'ABC' : 'abc') : this.low && k.length === 1 ? k.toLowerCase() : k; if (i === this.r && j === this.c) b.className = 'on'; d.append(b); }); e.append(d); });
    const h = document.createElement('div'); h.className = 'help'; h.textContent = 'A: type  ·  X: delete  ·  Y: space  ·  Start: done  ·  B: close'; e.append(h);
  }
  private put(v: string) { const t = this.target, max = t.maxLength > 0 ? t.maxLength : 999; t.value = v.slice(0, max); t.dispatchEvent(new Event('input', { bubbles: true })); if (!t.isConnected) { this.close(); return; } this.draw(); }
  press(k: string) {
    const row = ROWS[this.r];
    if (k === 'up' || k === 'down') { const was = this.r; this.r = Math.max(0, Math.min(ROWS.length - 1, this.r + (k === 'down' ? 1 : -1))); this.c = Math.round(this.c * (ROWS[this.r].length - 1) / Math.max(1, ROWS[was].length - 1)); }
    else if (k === 'left' || k === 'right') this.c = (this.c + (k === 'right' ? 1 : -1) + row.length) % row.length;
    else if (k === 'X') { this.put(this.target.value.slice(0, -1)); return; }
    else if (k === 'Y') { this.put(this.target.value + ' '); return; }
    else if (k === 'START' || k === 'B') { this.close(); return; }
    else if (k === 'A') {
      const key = row[this.c]; if (key === 'DONE') { this.close(); return; } if (key === 'DELETE') { this.put(this.target.value.slice(0, -1)); return; } if (key === 'SPACE') { this.put(this.target.value + ' '); return; }
      if (key === 'abc') { this.low = !this.low; this.draw(); return; } this.put(this.target.value + (this.low ? key.toLowerCase() : key)); return;
    }
    this.draw();
  }
  close() { this.done = true; this.el.remove(); }
}
