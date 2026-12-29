// @ts-nocheck
// Keeps the game at sixty pictures a second. It asks the graphics card how long a picture really took it (not how long we waited for the
// screen), gives up a little sharpness when that gets close to a sixtieth of a second, and takes it back when there is room again.
import { glog } from '../log';

/** from the best picture down: size of the shadow map, resolution, contact shadows, depth blur */
const STEPS = [[3072, 1, 1, 1], [2048, 1, 1, 1], [2048, 0.9, 1, 1], [2048, 0.8, 1, 1], [1536, 0.8, 0, 1], [1536, 0.7, 0, 0]];
export class Pace {
  gl; ext = null; q = []; free = []; open = null; gpu = 0; cpu = 0; dt = 1 / 60; worst = 0; step = 0; bad = 0; good = 0; wait = 8; since = 0; box = null; tick = 0; n = 0; sum = 0; slow = 0; map = ''; calls = 0;
  constructor(public r3d, renderer, top) { this.gl = renderer.getContext(); try { this.ext = this.gl.getExtension('EXT_disjoint_timer_query_webgl2'); } catch { /* */ } this.top = top; this.show(this.on); }
  top = 3072; get on() { try { return localStorage.getItem('daybreak-speed') === '1'; } catch { return false; } }
  show(v) {
    try { localStorage.setItem('daybreak-speed', v ? '1' : '0'); } catch { /* */ }
    if (v && !this.box) { const b = this.box = document.createElement('div'); b.style.cssText = 'position:absolute;left:50%;top:2px;transform:translateX(-50%);font:600 12px/1.5 ui-monospace,Consolas,monospace;color:#9dff7a;background:rgba(0,0,0,.6);padding:1px 8px;border-radius:4px;pointer-events:none;z-index:9;white-space:pre'; document.getElementById('stage')?.appendChild(b); } else if (!v && this.box) { this.box.remove(); this.box = null; }
  }
  begin() {
    const g = this.gl, e = this.ext; if (!e || this.open || this.q.length > 3 || g.isContextLost()) return;
    const q = this.free.pop() || g.createQuery(); g.beginQuery(e.TIME_ELAPSED_EXT, q); this.open = q;
  }
  end() {
    const g = this.gl, e = this.ext; if (this.open) { g.endQuery(e.TIME_ELAPSED_EXT); this.q.push(this.open); this.open = null; }
    if (!e || !this.q.length || !g.getQueryParameter(this.q[0], g.QUERY_RESULT_AVAILABLE)) return; const q = this.q.shift(), ms = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; this.free.push(q); if (!g.getParameter(e.GPU_DISJOINT_EXT) && ms > 0 && ms < 500) this.gpu = this.gpu ? this.gpu + (ms - this.gpu) * 0.06 : ms;
  }
  /** once a picture; dt = seconds since the last one */
  update(dt, map) {
    if (dt <= 0 || document.hidden) return; this.dt += (dt - this.dt) * 0.05; this.worst = Math.max(this.worst * (1 - dt * 0.6), dt); this.n++; this.sum += dt; if (dt > 1 / 45) this.slow++; if (map !== this.map) { if (this.n > 300) this.note(); this.map = map; this.n = this.sum = this.slow = 0; }
    if (this.box && (this.tick += dt) > 0.4) { this.tick = 0; const c = this.r3d.canvas; this.box.textContent = `${Math.round(1 / this.dt)} FPS   slowest ${(this.worst * 1000).toFixed(0)} ms   processor ${this.cpu.toFixed(1)} ms   graphics card ${this.gpu ? this.gpu.toFixed(1) + ' ms' : '?'}   ${c.width}x${c.height}   ${this.r3d.calls || 0} draws${this.step ? '   eased ' + this.step : ''}`; }
    if (window.__noAdapt) return; this.since += dt;
    const room = this.gpu ? this.gpu < 9.5 : this.dt < 1 / 57, tight = this.gpu ? this.gpu > 15 : this.dt > 1 / 50 && this.cpu < this.dt * 700;   // when the processor is what's slow, a smaller picture won't help
    this.bad = tight ? this.bad + dt : Math.max(0, this.bad - dt * 0.5); this.good = room ? this.good + dt : 0;
    if (this.bad > 2 && this.step < STEPS.length - 1) { if (this.since < 12 && this.up) this.wait = Math.min(240, this.wait * 3); this.set(this.step + 1); this.up = false; }
    else if (this.good > (this.gpu ? this.wait : this.wait * 3) && this.step > 0) { this.set(this.step - 1); this.up = true; }
  }
  up = false;
  /** what one turn of the game took the processor */
  spent(ms) { this.cpu += (ms - this.cpu) * 0.05; }
  set(k) {
    this.step = k; this.bad = this.good = this.since = 0; const r = this.r3d, [sh, res, ao, blur] = STEPS[k], s = Math.min(sh, this.top), S = r.sun.shadow; if (S.mapSize.x !== s) { S.mapSize.set(s, s); S.map?.dispose(); S.map = null; }
    r.quality = res; r.rp.ao = r.aoOn && !!ao; r.blurOk = !!blur; glog(`picture quality step ${k} of ${STEPS.length - 1} (graphics card ${this.gpu.toFixed(1)} ms, ${Math.round(1 / this.dt)} fps)`);
  }
  note() { glog(`speed in ${this.map}: ${(this.n / this.sum).toFixed(0)} fps, ${(this.slow / this.n * 100).toFixed(1)}% slow pictures, processor ${this.cpu.toFixed(1)} ms, graphics card ${this.gpu ? this.gpu.toFixed(1) : '?'} ms, ${this.r3d.canvas.width}x${this.r3d.canvas.height}, step ${this.step}`); }
}
