// THE CONTROLLER IN YOUR HANDS: a knock when you hit somebody, a harder one when somebody hits you, kerbs, grass and crashes in a car, and the beat of a song close by.
// Nobody has to call it: it looks at what happens (a fight, a car, the picture shaking) and turns that into the two motors of the pad. `thump(s, w, t)` is there for things only a script knows about.
// Off in Settings > Controls. It keeps quiet as long as you play with the keyboard. Every player feels only what happens to himself.
import { pads, T } from './core';
import { psy } from './psy';
import type { Game } from './game';

const KEY = 'daybreak-rumble'; let on_ = true; try { on_ = localStorage.getItem(KEY) !== '0'; } catch { /* private window */ }
export const rumbleOn = () => on_;
export function setRumble(v: boolean) { on_ = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* */ } if (v) { pads.last = true; thump(0.7, 0.5, 0.25); } else quiet(); }
/** the heavy motor and the light one, 0 to 1, and how fast each dies away */
const M = { s: 0, w: 0, ds: 4, dw: 4, sent: 0, live: false, n: 0 };
export function thump(strong: number, weak = strong, sec = 0.14) { if (strong > M.s) { M.s = Math.min(1, strong); M.ds = M.s / Math.max(0.05, sec); } if (weak > M.w) { M.w = Math.min(1, weak); M.dw = M.w / Math.max(0.05, sec); } M.sent = 0; }
const pad = (): any => { const l = navigator.getGamepads ? navigator.getGamepads() : []; return pads.p1 === null ? null : l[pads.p1] || null; };
function quiet() { M.s = M.w = 0; if (!M.live) return; M.live = false; const a = pad()?.vibrationActuator; try { a?.reset?.()?.catch?.(() => {}); } catch { /* not this one */ } }
function send(s: number, w: number) { const a = pad()?.vibrationActuator; if (!a?.playEffect) return; M.live = true; M.n++; try { a.playEffect('dual-rumble', { startDelay: 0, duration: 130, strongMagnitude: Math.min(1, s), weakMagnitude: Math.min(1, w) })?.catch?.(() => {}); } catch { /* not this one */ } }

const was = { shake: 0, hp: -1, br: null as any, bs: 0, drive: null as any, v: 0, beat: 0, hurt: 0, tile: '' };
/** once a frame, whatever is going on (game.ts) */
export function rumble(g: Game, dt: number) {
  if (!on_ || !pads.last || pads.p1 === null || document.hidden || g.pause || g.scene === 'title') { quiet(); was.hp = -1; was.shake = g.shakeT; was.beat = Math.floor(psy.beat); return; }
  const b = g.brawl as any, me = b?.bodies?.find((q: any) => q.ctl === 'p1'), d = g.drive as any, p = g.player as any, hp = me ? me.f.hp : g.save.party[0]?.hp ?? 0;
  // ---- what hurts
  if (was.hp >= 0 && was.br === b && hp < was.hp - 0.5) { const k = Math.min(1, (was.hp - hp) / Math.max(20, me ? me.max : 60) * 5); thump(0.45 + 0.55 * k, 0.35 + 0.4 * k, 0.16 + 0.2 * k); } was.hp = hp;
  // ---- what you hit: the fight shakes the picture for it, a little or a lot
  if (b) { const s = b.shake || 0; if (was.br === b && s > was.bs + 0.02) thump(s > 0.15 ? 0.55 : 0.16, s > 0.15 ? 0.5 : 0.34, s > 0.15 ? 0.2 : 0.09); was.bs = s; } else was.bs = 0;
  was.br = b;
  if (g.shakeT > was.shake + 0.03) { const k = Math.min(1, g.shakeT / 0.45); thump(0.3 + 0.6 * k, 0.25 + 0.4 * k, 0.1 + 0.3 * k); } was.shake = g.shakeT;
  // ---- at the wheel: kerbs, grass and sand, hard brakes, and the engine at full speed
  let hs = 0, hw = 0; if (d && g.scene === 'world') {
    const v = Math.abs(d.speed), t = g.world.tile(Math.floor(d.x / T), Math.floor(d.y / T)) || '', road = (c: string) => c === 'r'; if (was.drive === d) { if (v > 25 && road(t) !== road(was.tile)) thump(0.22 + v / 500, 0.3, 0.09); if (was.v - v > 45) thump(0.5, 0.4, 0.2); }
    if (v > 12 && '.,"dn'.includes(t)) { hs = 0.05 + v / 900; hw = 0.1 + v / 500; } else if (v > 70) hw = (v - 70) / 900; was.v = v; was.tile = t;
  } was.drive = d;
  if (p.jumpT <= 0 && was.hurt > 0 && !b) thump(0.1, 0.22, 0.07); was.hurt = p.jumpT || 0;   // back on the ground
  // ---- the song: in the room you have it in your hands, through a door it's a knock far away
  const bt = Math.floor(psy.beat); if (psy.on && bt !== was.beat && !g.ui.active) { const k = psy.near; if (k > 0.05) thump(0.06 + 0.3 * k, 0.02 + 0.06 * k, 0.1); } was.beat = bt;
  M.s = Math.max(0, M.s - M.ds * dt); M.w = Math.max(0, M.w - M.dw * dt); const s = Math.max(M.s, hs), w = Math.max(M.w, hw);
  if (s + w < 0.02) { if (M.live) quiet(); return; } if ((M.sent -= dt) <= 0) { M.sent = 0.055; send(s, w); }
}
(window as any).__rumble = { M, thump, get on() { return on_; } };
