// Buruxi: sit on any bench, roll one and smoke it. Always available, no item needed.
// A rolling screen (like the bus "BAKING" screen) shows the joint being rolled; then Marmito sits and smokes.
// HP goes straight to full, but he's dizzy for 15 seconds and slow for 40, and the street respects him a little more (once per in-game hour).
import { LW, LH } from './core';
import { HOOKS, SCRIPTS } from './story';
import type { Game } from './game';
import { Hi } from './ui';
import { sfx } from './sfx';
import { respect } from './story3';
import { sitOn } from './seat';

const DUR = 15, SLOW = 40;
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const LINES = ['Grinding it with a bus ticket.', 'Tobacco? Never. Pure Stogie.', 'Lick. Twist. Pray.', 'A crutch from the cigarette pack. Classic.', 'The pigeons are watching. They respect the craft.', 'Rolled on a bench in Daybreak. Like the founding fathers.'];
let roll: { t: number; a: number; out?: boolean; last?: number; line: string } | null = null;

function drawRolling(hi: Hi) {
  const R = roll; if (!R) return;
  const now = performance.now(), dt = Math.min(0.1, (now - (R.last || now)) / 1000); R.last = now;
  R.t += dt; R.a = Math.max(0, Math.min(1, R.a + (R.out ? -1 : 1) * dt / 0.35));
  const t = R.t, a = R.a;
  // phases: 0-1.3 buds onto the paper, 1.3-2.9 roll, 2.9-3.5 lick, 3.5+ light it
  const fill = Math.min(1, t / 1.3), rollK = Math.max(0, Math.min(1, (t - 1.3) / 1.6)), lick = Math.max(0, Math.min(1, (t - 2.9) / 0.6)), lit = Math.max(0, (t - 3.5) / 0.5);
  hi.vec(g => {
    g.save(); g.globalAlpha = a;
    const bg = g.createRadialGradient(LW / 2, LH / 2, 10, LW / 2, LH / 2, LW * 0.75); bg.addColorStop(0, '#1c2a18'); bg.addColorStop(1, '#060a05'); g.fillStyle = bg; g.fillRect(0, 0, LW, LH);
    const cx = LW / 2, cy = LH / 2 + 8, pw = 74;
    // the paper: a flat sheet that rolls up into the same tapered cone as the bus-screen blunt, tilting as it goes
    const k = rollK, ang = -0.32 * k, wob = Math.sin(t * 9) * 1.2 * (k > 0 && k < 1 ? 1 : 0);
    const hl = 11 * (1 - k) + 3.2 * k, hr = 11 * (1 - k) + 6 * k;          // half-heights at the crutch end and the far end
    const mixC = (a: number[], b: number[]) => `rgb(${a.map((v, q) => Math.round(v + (b[q] - v) * k)).join(',')})`;
    g.save(); g.translate(cx, cy + wob * 0.3); g.rotate(ang);
    const wrap = g.createLinearGradient(0, -hr, 0, hr);
    wrap.addColorStop(0, mixC([251, 248, 239], [138, 90, 50])); wrap.addColorStop(0.45, mixC([244, 238, 224], [106, 66, 36])); wrap.addColorStop(1, mixC([228, 220, 200], [58, 36, 20]));
    g.fillStyle = wrap; g.beginPath(); g.moveTo(-pw / 2, -hl); g.lineTo(pw / 2, -hr); g.lineTo(pw / 2, hr); g.lineTo(-pw / 2, hl); g.closePath(); g.fill();
    if (k < 0.95) { g.strokeStyle = 'rgba(160,150,130,0.4)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-pw / 2 + 2, hl - 2); g.lineTo(pw / 2 - 2, hr - 2); g.stroke(); }   // glue strip
    if (k > 0.5) { g.strokeStyle = `rgba(30,16,8,${0.5 * (k - 0.5) * 2})`; g.lineWidth = 0.5; for (let q = 0; q < 9; q++) { const x = -pw / 2 + 6 + q * 8; g.beginPath(); g.moveTo(x, -hl - (hr - hl) * (x + pw / 2) / pw); g.lineTo(x + 5, hl + (hr - hl) * (x + 5 + pw / 2) / pw); g.stroke(); } }   // the spiral of the wrap
    // the green stuff: falls in, then disappears inside the roll
    const n = Math.floor(fill * 60);
    for (let q = 0; q < n && k < 0.7; q++) {
      const hx = Math.abs(Math.sin(q * 12.9898) * 43758.5453 % 1), hy = Math.abs(Math.sin(q * 78.233) * 12543.31 % 1);
      const x = -pw / 2 + 6 + hx * (pw - 12), drop = Math.max(0, 1 - (fill * 60 - q) / 6), y = -2 + (hy - 0.5) * 6 * (1 - k) - drop * 30;
      g.fillStyle = ['#5a9a38', '#7ab84a', '#3a6a28', '#a8c870', '#8a5ac0'][q % 5]; g.globalAlpha = a * (1 - k / 0.7);
      g.beginPath(); g.arc(x, y, 1 + (q % 3) * 0.5, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = a;
    if (k >= 1) {
      g.fillStyle = '#e8dcc0'; g.fillRect(-pw / 2 - 6, -3.2, 7, 6.4);                                        // the filter tip, like the bus one
      if (lit <= 0) { g.fillStyle = '#5a3a20'; g.beginPath(); g.moveTo(pw / 2, -6); g.lineTo(pw / 2 + 5, 0); g.lineTo(pw / 2, 6); g.fill(); }   // the twist
      else { g.fillStyle = '#9a9890'; g.fillRect(pw / 2, -6, 3 * Math.min(1, lit), 12); }                     // ash once it's lit
    }
    // lick: a wet shine along the seam
    if (lick > 0 && lick < 1) { const lx = -pw / 2 + pw * lick; const sh = g.createLinearGradient(lx - 14, 0, lx, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,240,220,0.7)'); g.fillStyle = sh; g.fillRect(lx - 14, -1.2, 14, 2.4); }
    g.restore();
    const ph = 2 * hr;
    // two thumbs rolling it back and forth
    if (rollK < 1) for (const s of [-1, 1]) {
      const tx = cx + s * 18 + Math.sin(t * 9 + (s > 0 ? 1 : 0)) * 4 * (rollK > 0 ? 1 : 0.3), ty = cy + ph / 2 + 6 - rollK * 4;
      g.fillStyle = '#d8a47c'; g.beginPath(); g.ellipse(tx, ty, 7, 4.2, s * 0.25, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#efc9a6'; g.beginPath(); g.ellipse(tx + s * 2.5, ty - 1.2, 2.6, 1.8, 0, 0, Math.PI * 2); g.fill();   // nail
    }
    // light it: a lighter flame, then the ember and smoke
    if (lit > 0) {
      const ex = cx + Math.cos(-0.32) * (pw / 2 + 5), ey = cy + Math.sin(-0.32) * (pw / 2 + 5);
      if (lit < 1) { const fl = 6 + Math.sin(t * 30) * 1.2; const f = g.createRadialGradient(ex + 3, ey + 2, 0, ex + 3, ey + 2, fl); f.addColorStop(0, 'rgba(255,250,220,1)'); f.addColorStop(0.4, 'rgba(255,170,40,0.9)'); f.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = f; g.beginPath(); g.ellipse(ex + 3, ey - 1, fl * 0.5, fl, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#c8303a'; g.beginPath(); g.roundRect(ex - 1, ey + 5, 8, 14, 1.5); g.fill(); }
      const fl = (0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 7.3)) * Math.min(1, lit), er = 12 * fl;
      const em = g.createRadialGradient(ex, ey, 0, ex, ey, er); em.addColorStop(0, 'rgba(255,240,180,1)'); em.addColorStop(0.25, 'rgba(255,140,40,0.95)'); em.addColorStop(0.6, 'rgba(220,40,10,0.45)'); em.addColorStop(1, 'rgba(120,10,0,0)'); g.fillStyle = em; g.beginPath(); g.arc(ex, ey, er, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 18; i++) {
        const p = ((t - 3.5) * 0.35 + i / 18) % 1; if (p < 0 || t - 3.5 < i / 18 / 0.35) continue;
        const x = ex + Math.sin(p * 6 + i) * (3 + p * 12) + p * 6, y = ey - p * 60, r = 2 + p * 11;
        const sm = g.createRadialGradient(x, y, 0, x, y, r); sm.addColorStop(0, `rgba(215,225,210,${0.24 * (1 - p)})`); sm.addColorStop(1, 'rgba(215,225,210,0)'); g.fillStyle = sm; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }
    g.restore();
  });
  const step = t < 1.3 ? 'GRINDING' : t < 2.9 ? 'ROLLING' : t < 3.5 ? 'LICKING' : 'LIGHTING';
  hi.text(LW / 2, 22, step + '.'.repeat(1 + Math.floor(t * 2.5) % 3), `rgba(200,240,170,${a})`, 't', 'center', 'rgba(0,0,0,0.5)', undefined, 900, 0.06);
  hi.text(LW / 2, 47, 'STOGIE', `rgba(140,200,110,${0.8 * a})`, 's', 'center', undefined, undefined, 800, 0.2);
  hi.text(LW / 2, LH - 34, R.line, `rgba(215,230,205,${0.75 * a})`, 's', 'center', undefined, LW - 30, 600);
}

async function smokeOnBench(g: Game) {
  if (g.drive) return;
  const p = g.player as any;
  roll = { t: 0, a: 0, line: pick(LINES) }; sfx.play('open');
  await g.wait(4.6); sfx.play('jump');
  roll.out = true; while (roll && roll.a > 0) await g.wait(0.02); roll = null;
  // three slow pulls
  for (let i = 0; i < 3; i++) { p.smokeT = 2.6; p.smokeBong = false; p.smokeKind = 'zoap'; await g.wait(i === 0 ? 1.4 : 2.7); if (i === 0) await g.say(pick(['(Stogie. It tastes like pine needles and somebody\'s grandmother\'s balcony.)', '(The first pull. The bench gets softer. The city gets slower.)', '(You exhale. A pigeon lands next to you, sits down and waits for its turn.)'])); }
  g.save.time += 20;
  g.dizzyT = Math.max(g.dizzyT, DUR); (g as any).buruxiT = SLOW; g.heal(); g.ui.toast(`STOGIE: FULL HP, BUT SLOW FOR ${SLOW}s`); sfx.play('success');
  const last = g.flag('buruxiAt');
  if (last === undefined || last === null || g.save.time - last >= 60) { g.set('buruxiAt', g.save.time); respect(g, 1); g.set('buruxiCount', (g.flag('buruxiCount') || 0) + 1); }
}

const benchPrev = SCRIPTS.obj_bench;
SCRIPTS.obj_bench = async (g: Game, e: any) => {
  const bench = g.lastObj;
  const i = await g.ask(pick(['A bench. The pigeons were here first.', 'A green bench. Warm from the sun, sticky from the iced coffee.', 'A bench with a view of everybody\'s business.']), ['ROLL A STOGIE', 'JUST SIT A MINUTE', 'LEAVE'], undefined, 2);
  if (i === 0 && bench) { sitOn(g, bench, true); return; }
  if (i === 1 && bench) { sitOn(g, bench); g.save.time += 5; return; }
  if (i < 0 && benchPrev) return benchPrev(g, e);
};

const tickPrev = HOOKS.tick;
HOOKS.tick = (g: Game, dt = 1 / 60) => { const b = (g as any).buruxiT || 0; if (b > 0) (g as any).buruxiT = Math.max(0, b - dt); return tickPrev ? tickPrev(g, dt) : undefined; };
(HOOKS.own = HOOKS.own || []).push((g: Game, dt: number) => { const b = (g as any).buruxiT || 0; if (b > 0) (g as any).buruxiT = Math.max(0, b - dt); });
const overlayPrev = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => { if (overlayPrev) overlayPrev(g, hi); if (roll) drawRolling(hi); };
(HOOKS as any).smoke = smokeOnBench;
