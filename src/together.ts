// EVERYBODY JOINS IN: the things you DO in a mission (hold a pose, dance, tune a mast), done by everybody who is online.
//
// How it works. A mission registers what there is to do with `activity({...})` and calls `together(g, id)` where it used to play it.
// Alone that just plays it. Online the friends are asked to come, everybody plays his own copy at the same time, and the step of the
// story is only taken when everybody who is connected has done his (`finish`, decided by whoever runs the game). What somebody has done is a
// flag of his own (`did_...`, campaign.ts), so nobody can do it for somebody else and nobody has to do it twice. Whoever leaves, or hasn't touched a button for
// two minutes, isn't waited for. Whoever comes later can still do his. What each of us is doing travels with his position (`ac` in coop.ts),
// so there are no messages that can get lost.
//
// `later(g, fn)` = a scene of my own (a choice only I can make), as soon as I have my hands free.
import { T, input, LW } from './core';
import { HOOKS } from './story';
import { Hi, UI_C, panel } from './ui';
import { sfx } from './sfx';
import { glog } from './log';
import type { Game } from './game';

export interface Activity {
  id: string;
  /** what the others read: 'hold THE TREE on the sunrise stone', and how it's done */
  what: string; how: string;
  /** 'Ann is waiting for you at ...' */
  where: string;
  map: string; at: (g: Game) => { x: number; y: number };
  /** whoever starts it stays where he is (it's a mast, he can't stand in it) */
  stay?: boolean;
  /** where the others stand, seen from there */
  room?: [number, number][];
  /** one of a row: who was in on the last one isn't asked again */
  row?: string;
  /** his own copy. false = he stopped */
  play: (g: Game) => Promise<boolean>;
  /** he's done it: something only he sees */
  own?: (g: Game) => Promise<void>;
  /** he's leaving the spot, whatever happened */
  end?: (g: Game) => void;
  /** has the story taken this step? / take it. / it has just been taken: everybody hears about it */
  done: (g: Game) => boolean; finish: (g: Game) => void; after?: (g: Game) => void;
  /** nobody is called: everybody does it when he gets there, and only those in the same area count */
  loose?: boolean;
}
const ACTS: Record<string, Activity> = {};
export function activity(...l: Activity[]) { for (const a of l) ACTS[a.id] = a; }

type St = 'call' | 'ready' | 'play' | 'done' | 'no';
let mine: { id: string; st: St; k: number } | null = null, still = 0, spot = '', setT = 0, camp: any = null, row = { id: '', t: -99 }, no = { key: '', t: -99 }, clock = 0;
const seen = new Map<string, boolean>(), queue: { f: () => Promise<void>; t: number }[] = [], AWAY = 120, GATHER = 25, PATIENCE = 60;
/** how far I am, 0 to 1 (the others see it) */
export const progress = (k: number) => { if (mine) mine.k = Math.max(0, Math.min(1, k)); };
/** what the others should know about me */
export const mySign = (): [string, St, number] | null => mine ? [mine.id, mine.st, Math.round(mine.k * 100) / 100] : no.key && clock - no.t < 40 ? [no.key.split('|')[1], 'no', 0] : null;
export const amAway = () => still > AWAY;

/** the others who are here and awake */
const pals = (g: Game): string[] => { const C = g.coop; return C ? C.s.online().filter(id => id !== C.s.me && !C.others.get(id)?.aw) : []; };
const flags = (g: Game, who: string) => g.coop?.s.camp.players[who]?.flags || {};
/** have I done my part of it? */
export const did = (g: Game, id: string) => !!g.flag('did_' + id);
/** who still has to (not me) */
const missing = (g: Game, a: Activity) => pals(g).filter(p => !flags(g, p)['did_' + a.id] && (!a.loose || g.coop!.others.get(p)?.map === a.map));
const names = (g: Game, l: string[]) => l.map(p => g.coop!.nameOf(p)).join(' and ');
/** 'Bob', or '' when nobody is left to do it */
export const waitingFor = (g: Game, id: string) => ACTS[id] && g.coop && !ACTS[id].done(g) ? names(g, missing(g, ACTS[id])) : '';
/** is there something left for ME to do here? */
export const mineToDo = (g: Game, id: string) => !!ACTS[id] && !ACTS[id].done(g) && !did(g, id);
const sign = (g: Game, p: string) => { const o = g.coop?.others.get(p); return o && o.ac && !o.aw ? o.ac : null; };

/** everybody who's here has done it: the story moves on. Only one PC decides that, or two who finish at the same moment would both wait for each other */
function settle(g: Game) { for (const id in ACTS) { const a = ACTS[id]; if (a.done(g)) continue; const C = g.coop!, on = [C.s.me, ...pals(g)].filter(p => !a.loose || (p === C.s.me ? C.mapId() : C.others.get(p)?.map) === a.map); if (on.length && on.every(p => flags(g, p)['did_' + id])) { a.finish(g); C.persist(); glog(`together: ${id} is done by ${names(g, on)}`); } } }
/** I've done mine */
export function mark(g: Game, id: string) { const a = ACTS[id]; g.set('did_' + id); if (!g.coop) { if (!a.done(g)) { a.finish(g); a.after?.(g); } return; }
  setT = 0; g.coop.persist();   // (a scene is saved as a whole when it's over, but this counts from now on, and the others have to hear it)
}

/** to my place: a step, or through black if it's far */
async function go(g: Game, a: Activity, i: number) {
  if (g.drive) g.exitVehicle(); HOOKS.seatOff?.(g); (HOOKS as any).flightOff?.(g); HOOKS.formOff?.(g); let p = g.player as any; const o = a.at(g), near = g.save.map === a.map && Math.hypot(p.x - o.x, p.y - o.y) < 2.5; if (near && (i ? !!a.row && row.id === a.row : a.stay)) return;
  if (!near) await g.fadeTo(1); if (g.save.map !== a.map) { g.loadMap(a.map, o.x, o.y, 'down'); g.ui.location(g.world.def.name); } p = g.player as any; const w = g.world; let x = o.x, y = o.y;
  if (i > 0) { const l = (a.room || [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -1]]).filter(([u, v]) => !w.blocked(o.x + u, o.y + v, p)), q = l[(i - 1) % Math.max(1, l.length)]; if (q) { x += q[0]; y += q[1]; } }
  p.x = p.fx = x; p.y = p.fy = y; p.px = x * T; p.py = y * T; p.dir = 'down'; p.faceA = undefined; p.moving = false; if (!near) await g.fadeTo(0);
}
const back = () => (['b', 'start', 'run'] as const).some(k => input.hit(k as any));

/** play it, count it, and see it through with the others. true = the story has taken the step */
async function part(g: Game, a: Activity): Promise<boolean> {
  if (!did(g, a.id) || a.done(g)) { mine!.st = 'play'; mine!.k = 0; if (!await a.play(g)) { row.id = ''; return false; } mark(g, a.id); mine!.st = 'done'; mine!.k = 1; sfx.play('success'); await a.own?.(g); }
  mine!.st = 'done'; mine!.k = 1; row = { id: a.row || '', t: clock }; let t = 0;
  const r = await g.play(dt => { t += dt; if (a.done(g)) return true; if (back()) return false; const l = missing(g, a).map(p => { const q = sign(g, p); return q && q[0] === a.id ? q[1] : ''; }); return !l.some(q => q && q !== 'no') && t > (l.length && l.every(q => q === 'no') ? 4 : PATIENCE) ? false : undefined; });   // (they said no, or they don't come: it isn't worth standing here)
  row.t = clock; if (!r) { const l = missing(g, a); if (l.length) g.ui.toast(`YOURS COUNTS. STILL TO DO IT: ${names(g, l).toUpperCase()}`); } return r;
}
/** the one who starts it. true = done by everybody, false = he stopped, or somebody still has to */
export async function together(g: Game, id: string): Promise<boolean> {
  const a = ACTS[id]; if (!g.coop) { await go(g, a, 0); if (!await a.play(g)) { a.end?.(g); return false; } mark(g, id); await a.own?.(g); a.end?.(g); return true; }
  mine = { id, st: a.done(g) ? 'play' : 'call', k: 0 };
  try {
    await go(g, a, 0);
    if (!a.done(g) && missing(g, a).length) {
      let t = 0, calm = 0; const r = await g.play(dt => {
        t += dt; if (t > 0.3 && back()) return 'left'; const l = missing(g, a), st = l.map(p => { const q = sign(g, p); return q && q[0] === id ? q[1] : ''; }); if (!l.length) return 'go';
        calm = st.every(s => s === 'ready' || s === 'play' || s === 'done') ? calm + dt : 0; return calm > 0.7 || (t > 1 && st.every(s => !!s && s !== 'call')) || (t > 0.6 && input.hit('a')) || t > GATHER || (did(g, id) && t > 0.5) ? 'go' : undefined;
      }); if (r === 'left') return false;
    }
    return await part(g, a);
  } finally { mine = null; a.end?.(g); }
}
/** the ones who come along */
async function join(g: Game, a: Activity, from: string) {
  mine = { id: a.id, st: 'ready', k: 0 }; const l = [from, ...[g.coop!.s.me, ...pals(g)].filter(p => p !== from).sort()];
  try { await go(g, a, l.indexOf(g.coop!.s.me)); let t = 0; const r = await g.play(dt => { t += dt; if (t > 0.3 && back()) return 'left'; const q = sign(g, from); return !q || q[0] !== a.id || q[1] !== 'call' || t > GATHER + 5 ? 'go' : undefined; }); if (r === 'left') { row.id = ''; return; } await part(g, a); } finally { mine = null; a.end?.(g); }
}

const free = (g: Game) => { const a = g as any; return !g.busy && g.scene === 'world' && !g.cine && g.fade === 0 && !g.pause && !g.ui.active && !g.riding && !g.hiding && !g.chase && !g.watch && !(a.flyH > 0) && !a.digging && !(g.drive && Math.abs(g.drive.speed) > 4) && !(g.player.jumpT! > 0) && !g.coop?.leaving; };
/** who's calling me, and to what */
function call(g: Game): { a: Activity; from: string; key: string } | null {
  for (const p of pals(g)) { const q = sign(g, p); if (!q || q[1] === 'no' || q[1] === 'ready') continue; const a = ACTS[q[0]]; if (!a || a.loose || a.done(g) || did(g, a.id)) continue; const t = g.flag('trip'); if (t && g.save.map !== a.map) continue; return { a, from: p, key: p + '|' + a.id }; } return null;
}
/** he wants to talk to somebody who's taken, right next to where he's being waited for: that's a yes */
export function rejoin(g: Game) { const c = call(g); if (!c || g.save.map !== c.a.map) return false; const o = c.a.at(g); if (Math.hypot(g.player.x - o.x, g.player.y - o.y) > 9) return false; no = { key: '', t: -99 }; return true; }
/** a scene of my own, once I have my hands free (and the others have finished talking) */
export function later(g: Game, f: () => Promise<void>) { if (g.coop) queue.push({ f, t: clock }); }

/** once a frame, online (coop.ts) */
export function togetherTick(g: Game, dt: number) {
  const C = g.coop!; clock += dt; if (camp !== C.s.camp.id) { camp = C.s.camp.id; seen.clear(); queue.length = 0; mine = null; no = { key: '', t: -99 }; }
  const p = g.player, k = p.px + ',' + p.py + ',' + (g.drive ? g.drive.x : ''); if (k !== spot || (['a', 'b', 'x', 'y', 'up', 'down', 'left', 'right', 'start', 'run', 'jump'] as any[]).some(q => input.isHeld(q))) { spot = k; still = 0; } else still += dt;
  if (C.host && (setT -= dt) <= 0) { setT = 0.2; settle(g); }
  for (const id in ACTS) { const a = ACTS[id], n = a.done(g), was = seen.get(id); seen.set(id, n); if (n && was === false) a.after?.(g); }
  if (!free(g)) return; if (queue.length && (!C.hearing || clock - queue[0].t > 25)) { const q = queue.shift()!; void g.runScript(q.f); return; }
  const c = call(g); if (!c || (no.key === c.key && clock - no.t < 40)) return; const { a, from } = c; if (a.row && row.id === a.row && clock - row.t < 90 && g.save.map === a.map) { void g.runScript(() => join(g, a, from)); return; }
  void g.runScript(async () => { sfx.play('talk'); const n = C.nameOf(from); if (await g.ask(`${n} needs you: ${a.what}. It only counts when everybody has done it. ${a.how}`, ['I\'M COMING', 'NOT NOW'], undefined, 1) !== 0) { no = { key: c.key, t: clock }; return; } no = { key: '', t: -99 }; await join(g, a, from); });
}

const ovPrev = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => {
  ovPrev?.(g, hi); if (!g.coop || g.pause || g.cine) return; const c = mine ? null : call(g);
  if (c && !g.ui.active) { const t = `${g.coop.nameOf(c.from)} is waiting for you at ${c.a.where}`, w = Hi.width(t, 's', 800) + 16; panel(hi, LW / 2 - w / 2, 38, w, 11, { fill: 'rgba(12,14,17,0.86)', glow: UI_C.accent }); hi.text(LW / 2, 40.6, t, UI_C.text, 's', 'center', undefined, undefined, 800); return; }
  if (!mine || g.ui.active) return; const a = ACTS[mine.id], l = pals(g).filter(p => { const q = sign(g, p); return !flags(g, p)['did_' + a.id] || (q && q[0] === a.id); }); if (!l.length || (a.done(g) && mine.st !== 'done')) return;
  const WORD: Record<string, string> = { ready: 'Ready', no: 'Not now', done: 'Done', call: 'Here' }, wait = mine.st !== 'play', head = mine.st === 'call' ? 'Waiting for everybody' : mine.st === 'ready' ? 'Here we go' : mine.st === 'done' ? 'You did it. Waiting for the others' : '', foot = mine.st === 'call' ? '{ok}: start now     {back}: stop' : wait ? '{back}: go' : '', w = 112, h = (head ? 11 : 4) + l.length * 8 + (foot ? 9 : 1), x = wait ? LW / 2 - w / 2 : 5, y = 38; let Y = y + 3;
  panel(hi, x, y, w, h, { r: 5, fill: 'rgba(12,14,17,0.86)' }); if (head) { hi.text(LW / 2, Y, head, UI_C.text, 's', 'center', undefined, undefined, 800); Y += 8; }
  for (const p of l) {
    const q = sign(g, p), s = q && q[0] === a.id ? q[1] : flags(g, p)['did_' + a.id] ? 'done' : '', o = g.coop.others.get(p)!; hi.text(x + 6, Y, g.coop.nameOf(p), UI_C.text, 's', 'left', undefined, 44, 700);
    if (s === 'play') { const k = q![2], X = x + 54, W = w - 60, at = Y + 1.8; hi.vec(v => { v.fillStyle = 'rgba(243,238,226,0.16)'; v.fillRect(X, at, W, 2.6); v.fillStyle = UI_C.green; v.fillRect(X, at, W * k, 2.6); }); } else hi.text(x + w - 6, Y, WORD[s] || (o.busy === 'fight' ? 'In a fight' : o.busy === 'drive' ? 'Driving' : 'Asked'), s === 'done' || s === 'ready' ? UI_C.green : UI_C.dim, 's', 'right', undefined, undefined, 700); Y += 8;
  }
  if (foot) hi.text(LW / 2, Y + 0.6, foot, UI_C.dim, 'xs', 'center', undefined, undefined, 700);
};
(window as any).__together = { ACTS, get mine() { return mine; }, get still() { return still; }, set still(v: number) { still = v; }, did, missing: (g: Game, id: string) => missing(g, ACTS[id]) };
