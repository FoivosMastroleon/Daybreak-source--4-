// Dev commands. Press / (or `) and type one, then Enter: "fly", "moon", "level 40", "go harbor", "help". The short ones also
// work typed straight in the street, without opening anything. With a controller: Menu > Settings > Dev commands.
// (Only main.ts may import this file, last of all: it pulls in the later story files, and their scripts have to attach in order.)
import type { Game } from './game';
import { music } from './audio';
import { input, T } from './core';
import { ARCH, GEAR, ITEMS, MAX_LEVEL, statOf, xpFor } from './data';
import { FORMS, change, formOff, learn } from './forms';
import { enter, leave, morph } from './otherside';
import { newVehicle } from './vehicles';
import { inside } from './walk';
import { playIntro } from './intro';
import { HOOKS } from './story';
import { sfx } from './sfx';
import { wield, at as whereIs } from './rasta';
import { keyed } from './keys';

type Run = (g: Game, a: string[]) => string | void;
interface Cmd { k: string; also?: string[]; how: string; group: string; run: Run }
const num = (s: string | undefined, d: number) => { const n = parseFloat(s || ''); return Number.isFinite(n) ? n : d; };
const later = (g: Game, f: () => Promise<any>) => { void g.runScript(async () => { await f(); }); };
const free = (g: Game) => g.scene === 'world' && !g.busy && !g.ui.active && !g.cine && !(g as any).riding;
const world = (kind: 'moon' | 'dream' | 'dwarfs'): Run => g => { if (g.drive) g.exitVehicle(); if (g.flag('trip')) { later(g, () => leave(g)); return 'BACK TO THE CITY'; } later(g, () => enter(g, kind)); };
/** a clear bit of floor: at the bus stop if there is one, otherwise as near the middle as it gets */
function spot(g: Game, id: string): [number, number] { const m = g.maps[id] as any; if (m.bus) return [m.bus.ax, m.bus.ay]; let b: [number, number] = [2, 2], d0 = 1e9; for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { if ('WXr'.includes(m.ground[y][x]) || m.blds.some((q: any) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h) || m.objs.some((o: any) => Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2) || m.npcs.some((n: any) => n.x === x && n.y === y)) continue; const d = Math.hypot(x - m.w / 2, y - m.h / 2); if (d < d0) { d0 = d; b = [x, y]; } } return b; }
const drug = (k: 'coke' | 'lsd' | 'pey' | 'dmt' | 'mdma' | 'xtc'): Run => g => { g.drugT[k] = g.drugT[k] > 0 ? 0 : g.drugMax[k]; if (k === 'coke') g.drugT.crash = 0; };
const ride = (o: any): Run => g => { if (g.world.def.indoor) return 'NOT IN HERE'; if (g.drive) return 'YOU HAVE WHEELS ALREADY'; const p = g.player, v = newVehicle({ x: p.px + 8, y: p.py + 8, ang: 0, ...o }); let ok = false; for (let r = 24; r < 150 && !ok; r += 10) for (let a = 0; a < 16 && !ok; a++) { const x = p.px + 8 + Math.cos(a * 0.393) * r, y = p.py + 8 + Math.sin(a * 0.393) * r; if (x < 24 || y < 24 || x > g.world.w * T - 24 || y > g.world.h * T - 24 || g.vehHits(v, x, y, 0)) continue; if ((g as any).vehPen(v, x, y, 0).total > 0) continue; v.x = x; v.y = y; ok = true; } if (!ok) return 'NO ROOM HERE'; v.stolen = true; g.world.vehicles.push(v); g.enterVehicle(v); };
const shape = (id: string): Run => g => { if ((g as any).form?.id === id) { formOff(g); return 'YOURSELF AGAIN'; } learn(g, id); change(g, id); };

export const CMDS: Cmd[] = [
  { k: 'fly', how: 'fly, no drugs needed. Again: land', group: 'POWERS', run: g => { const a = g as any; a.devFly = !a.devFly; if (a.devFly) { if (g.world.def.indoor) { a.devFly = false; return 'THE CEILING SAYS NO. GO OUTSIDE'; } HOOKS.flyNow?.(); } } },
  { k: 'god', how: 'nothing can hurt you. Again: off', group: 'POWERS', run: g => { const a = g as any; a.devGod = !a.devGod; return a.devGod ? 'NOTHING CAN HURT YOU' : 'YOU CAN GET HURT AGAIN'; } },
  { k: 'fast', also: ['speed'], how: 'run fast for ten minutes. Again: off', group: 'POWERS', run: g => { g.speedT = g.speedT > 30 ? 0 : 600; } },
  { k: 'heal', how: 'full health, everybody', group: 'POWERS', run: g => { for (const f of g.save.party) f.hp = statOf(f, 'hp'); return 'FULL HEALTH'; } },
  { k: 'level', how: 'level 40: that level, 1 to 100', group: 'POWERS', run: (g, a) => { const n = Math.max(1, Math.min(MAX_LEVEL, Math.round(num(a[0], g.save.party[0].level + 5)))); g.save.party.forEach((f, i) => { f.level = Math.max(1, n - (i ? 1 : 0)); f.xp = xpFor(f.level); f.hp = statOf(f, 'hp'); }); return `LEVEL ${n}`; } },
  { k: 'win', how: 'win the fight you are in', group: 'POWERS', run: g => { const b = g.brawl; if (!b) return 'NO FIGHT'; for (const q of b.bodies) if (q.side === 'foe' && !q.gone) { q.f.hp = 0; q.state = 'down'; q.t = 0; } } },
  ...Object.keys(FORMS).map(id => ({ k: id, how: `turn into a ${FORMS[id].name.toLowerCase()}. Again: yourself`, group: 'SHAPES', run: shape(id) })),
  { k: 'moon', how: 'to the moon. Again: back', group: 'WORLDS', run: world('moon') },
  { k: 'dream', how: 'to the Dreamwood. Again: back', group: 'WORLDS', run: world('dream') },
  { k: 'dwarfs', also: ['dwarf'], how: 'to the dwarf island. Again: back', group: 'WORLDS', run: world('dwarfs') },
  { k: 'float', how: 'gravity leaves the city for a minute', group: 'WORLDS', run: g => { Object.assign(morph, { kind: 'moon', t: 60, max: 60, seed: morph.seed + 1, map: g.save.map }); } },
  { k: 'grow', how: 'the city turns into a forest for a minute', group: 'WORLDS', run: g => { Object.assign(morph, { kind: 'dream', t: 60, max: 60, seed: morph.seed + 1, map: g.save.map }); } },
  { k: 'go', how: 'go harbor: to any place. "go" alone lists them', group: 'WORLDS', run: (g, a) => { const q = a.join('').toLowerCase().replace(/[^a-z0-9]/g, ''), L = Object.entries(g.maps).filter(([, m]: any) => !m.dream), n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, ''); if (!q) return L.filter(([, m]: any) => !m.indoor).map(([, m]: any) => m.name).join(', '); const e = L.find(([id, m]: any) => n(id) === q || n(m.name) === q) || L.find(([id, m]: any) => n(m.name).includes(q) || n(id).includes(q)); if (!e) return `NO PLACE CALLED "${a.join(' ')}"`; if (g.drive) g.exitVehicle(); const [x, y] = spot(g, e[0]); later(g, () => g.warp(e[0], x, y, 'down')); } },
  { k: 'money', how: 'money 5000: that much more', group: 'STUFF', run: (g, a) => { g.addMoney(Math.round(num(a[0], 1000))); } },
  { k: 'crystals', how: '50 star iron, moonglass and dreamglass', group: 'STUFF', run: g => { for (const k of ['stariron', 'moonglass', 'dreamglass']) g.save.bag[k] = (g.save.bag[k] || 0) + 50; return '+50 OF EACH'; } },
  { k: 'enchant', how: 'the enchanting menu, right here', group: 'STUFF', run: g => { later(g, () => (HOOKS as any).enchant(g, 'Gladys Scrap')); } },
  { k: 'rift', how: 'a rift opens next to you', group: 'TROUBLE', run: g => { if (g.world.def.indoor) return 'NOT IN HERE'; later(g, () => (window as any).__rift.here(g)); } },
  { k: 'gear', how: 'one of everything to wear and swing', group: 'STUFF', run: g => { const b = g.save.gearBag || (g.save.gearBag = {}); for (const k in GEAR) b[k] = Math.max(1, b[k] || 0); return 'EVERYTHING. LOOK IN CREW > CHANGE GEAR'; } },
  { k: 'bag', how: 'three of every item', group: 'STUFF', run: g => { for (const k in ITEMS) g.save.bag[k] = Math.max(3, g.save.bag[k] || 0); return 'A FULL BAG'; } },
  { k: 'blunt', how: 'the Giant Blunt, in your hand', group: 'STUFF', run: g => { const b = g.save.gearBag || (g.save.gearBag = {}); b.bigblunt = Math.max(1, b.bigblunt || 0); wield(g, 'bigblunt'); return 'IN A FIGHT: ' + keyed('{art1} LEAVES, {art2} SMOKE'); } },
  { k: 'star', also: ['starcaller'], how: 'the Starcaller, in your hand', group: 'STUFF', run: g => { const b = g.save.gearBag || (g.save.gearBag = {}); b.starcaller = Math.max(1, b.starcaller || 0); wield(g, 'starcaller'); return 'IN A FIGHT: ' + keyed('{art1} COMET, {art2} FALLING STARS'); } },
  { k: 'sceptre', also: ['scepter'], how: 'Hoffman\'s Sceptre, in your hand', group: 'STUFF', run: g => { const b = g.save.gearBag || (g.save.gearBag = {}); b.sceptre = Math.max(1, b.sceptre || 0); wield(g, 'sceptre'); return 'IN A FIGHT: ' + keyed('{art1} BLOTTERS, {art2} KALEIDOSCOPE'); } },
  { k: 'rasta', how: 'to Rastaman\'s beach', group: 'WORLDS', run: g => { if (g.drive) g.exitVehicle(); g.set('ch2Start'); const q = whereIs(g, 'harbor', 'rastaman')!; later(g, () => g.warp('harbor', q.x, q.y + 2, 'up')); } },
  { k: 'hippy', how: 'to the Mad Hippy\'s campfire', group: 'WORLDS', run: g => { if (g.drive) g.exitVehicle(); g.set('ch2Start'); later(g, () => g.warp('mountain', 40, 43, 'up')); } },
  { k: 'cave', also: ['trance'], how: 'straight into the Echo Cave', group: 'WORLDS', run: g => { if (g.drive) g.exitVehicle(); g.set('ch2Start'); if (!g.flag('job_trance')) g.set('job_trance', 'active'); g.set('trPass'); g.set('trIn'); later(g, () => g.warp('cave', 13, 18, 'up')); } },
  { k: 'car', how: 'a car, and you in it', group: 'STUFF', run: ride({ kind: 'car', color: '#c8302a' }) },
  { k: 'sport', how: 'a fast one', group: 'STUFF', run: ride({ kind: 'car', color: '#f2c230', sport: true }) },
  { k: 'bike', how: 'a motorbike', group: 'STUFF', run: ride({ kind: 'bike', color: '#1a1a22', sport: true }) },
  { k: 'surprise', how: 'surprise thief: something happens (thief, dog, tourist, drunk, drivers, groom)', group: 'TROUBLE', run: (g, a) => { const S = (window as any).__surprise, k = a[0] && S.KINDS.find((q: any) => q.id.startsWith(a[0]))?.id; if (a[0] && !k) return S.KINDS.map((q: any) => q.id).join('  '); void g; return S.begin(k) ? 'LOOK AROUND' : 'NOT HERE. TRY ANOTHER STREET'; } },
  { k: 'party', how: 'tonight there\'s a party, and it\'s ten o\'clock. Again: in front of the door', group: 'WORLDS', run: g => { const P = (window as any).__party; if (!g.flag('ch1Done')) g.set('ch1Done'); if (P.on(g)) { const s = P.spotOf(P.nightOf(g)); later(g, async () => { await g.fadeTo(1); g.loadMap(s.map, s.x, s.y + 1, 'up'); await g.fadeTo(0); }); return 'KNOCK'; } const d = Math.floor(g.save.time / 1440) + (g.hour >= 21 ? 1 : 0); g.save.time = d * 1440 + 22 * 60; g.set('ptForce', P.nightOf(g)); return 'LISTEN'; } },
  { k: 'radio', how: 'radio losing: on the air (gaia, nature, losing, electro, green, off). Alone: to the ladder', group: 'CITY', run: (g, a) => { const R = (window as any).__radio, s = a[0] && R.SHOWS.find((q: any) => q.id.startsWith(a[0])); if (a[0]) { for (const k of ['rdAir', 'rdDone']) g.set(k); R.put(g, s ? s.id : '', 0); return s ? s.does : 'OFF THE AIR'; } later(g, async () => { await g.fadeTo(1); g.loadMap('avenue', 39, 9, 'up'); await g.fadeTo(0); }); } },
  { k: 'stars', also: ['wanted'], how: 'stars 3: that many. 0 or "clean": none', group: 'TROUBLE', run: (g, a) => { const n = Math.max(0, Math.min(5, Math.round(num(a[0], 3)))); g.addWanted(-9); if (n) { g.save.wanted = n + 0.5; g.law.alarm(g); } return n ? `${n} STAR${n > 1 ? 'S' : ''}` : 'CLEAN'; } },
  { k: 'clean', how: 'the police forget you', group: 'TROUBLE', run: g => { g.addWanted(-9); return 'WHO? NEVER HEARD OF HIM'; } },
  { k: 'fight', how: 'fight 3: that many thugs', group: 'TROUBLE', run: (g, a) => { const n = Math.max(1, Math.min(5, Math.round(num(a[0], 2)))), L = g.save.party[0].level; later(g, () => g.startBattle(Array.from({ length: n }, () => ['thug', L] as [string, number]), undefined, 0, [], { street: true })); } },
  { k: 'boss', how: 'boss gioni: fight anybody in the game', group: 'TROUBLE', run: (g, a) => { const q = (a.join('') || 'chelo').toLowerCase(), k = Object.keys(ARCH).find(k => k.toLowerCase() === q || ARCH[k].name.toLowerCase().replace(/[^a-z]/g, '') === q) || Object.keys(ARCH).find(k => ARCH[k].name.toLowerCase().includes(q)); if (!k) return `NOBODY CALLED "${q}"`; later(g, () => g.startBattle([[k, g.save.party[0].level]], undefined, 0, [], { street: true })); } },
  { k: 'zoap', how: 'the superpowers, 90 seconds', group: 'TRIPS', run: g => { g.zoapT = g.zoapT > 0 ? 0 : g.zoapMax; } },
  { k: 'coke', how: 'long jumps', group: 'TRIPS', run: drug('coke') }, { k: 'lsd', how: 'the pavement breathes', group: 'TRIPS', run: drug('lsd') }, { k: 'peyote', how: 'spirit sight', group: 'TRIPS', run: drug('pey') }, { k: 'dmt', how: 'the Committee', group: 'TRIPS', run: drug('dmt') }, { k: 'mdma', also: ['molly'], how: 'everybody is your friend', group: 'TRIPS', run: drug('mdma') }, { k: 'ecstasy', also: ['xtc'], how: 'happy feet', group: 'TRIPS', run: drug('xtc') },
  { k: 'badtrip', also: ['boo'], how: 'you asked for it', group: 'TRIPS', run: g => { HOOKS.badTrip?.(g, 40); } },
  { k: 'sober', how: 'all of it stops', group: 'TRIPS', run: g => { g.zoapT = 0; Object.assign(g.drugT, { coke: 0, crash: 0, lsd: 0, pey: 0, dmt: 0, mdma: 0, xtc: 0 }); (g as any).aleT = 0; morph.t = Math.min(morph.t, 0.1); return 'CLEAR HEAD. HOW IS IT?'; } },
  { k: 'time', how: 'time 22: that hour', group: 'CITY', run: (g, a) => { const h = ((num(a[0], (g.hour + 6) % 24) % 24) + 24) % 24, day = Math.floor(g.save.time / 1440) * 1440; let t = day + h * 60; if (t < g.save.time) t += 1440; g.save.time = t; return `${Math.floor(h)}:00`; } },
  { k: 'night', how: '22:00', group: 'CITY', run: g => cmd('time')!.run(g, ['22']) }, { k: 'day', how: '12:00', group: 'CITY', run: g => cmd('time')!.run(g, ['12']) },
  { k: 'intro', how: 'watch the opening film', group: 'CITY', run: g => { if (g.coop) return 'ONLY WHEN YOU PLAY ALONE'; if (g.drive) g.exitVehicle(); const k = { m: g.save.map, x: g.player.x, y: g.player.y, d: g.player.dir }; later(g, async () => { await playIntro(g); g.loadMap(k.m, k.x, k.y, k.d); await g.fadeTo(0); }); } },
  { k: 'film', how: 'film 1 to 6: the film after that chapter', group: 'CITY', run: (g, a) => { if (g.coop) return 'ONLY WHEN YOU PLAY ALONE'; const n = Math.max(1, Math.min(6, Math.round(num(a[0], 1)))); later(g, () => HOOKS.film(g, n)); } },
];
const cmd = (w: string) => CMDS.find(c => c.k === w || c.also?.includes(w));
const INDOORS_OK = new Set(['win']);
export function run(g: Game, line: string): string {
  const [w, ...a] = line.trim().toLowerCase().split(/\s+/); if (!w) return ''; if (w === 'help') return CMDS.map(c => c.k).join('  '); const c = cmd(w); if (!c) return `NO COMMAND "${w}". TYPE help`;
  if (!free(g) && !(INDOORS_OK.has(w) && g.brawl)) return 'NOT RIGHT NOW. FINISH THIS FIRST'; const r = c.run(g, a); sfx.play('success'); return r || '';
}
const say = (g: Game, t: string) => { if (t) g.ui.toast(t.length > 60 ? t.slice(0, 58) + '…' : t.toUpperCase()); };
/** the same list for a controller */
export async function devMenu(g: Game): Promise<string | void> {
  const G = [...new Set(CMDS.map(c => c.group))]; const i = await g.ui.choose([...G, 'BACK'], { cancel: G.length, title: 'DEV COMMANDS', center: true }); if (i === G.length) return;
  const L = CMDS.filter(c => c.group === G[i] && c.k !== 'go' && c.k !== 'win'), k = await g.ui.choose([...L.map(c => `${c.k.toUpperCase()}   ${c.how.replace(/^\w+ [\w ]+: /, '')}`.slice(0, 52)), 'BACK'], { cancel: L.length, title: G[i], center: true }); if (k === L.length) return devMenu(g);
  setTimeout(() => { const go = (n: number) => { if (free(g)) say(g, run(g, L[k].k)); else if (n < 40) setTimeout(() => go(n + 1), 100); }; go(0); }, 60); return 'close';
}

// ---------------------------------------------------------------- the line you type on
let box: HTMLDivElement | null = null, text = '', open = false, hist: string[] = [], hi = 0, out = '';
const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
function draw() {
  if (!box) { box = document.createElement('div'); box.id = 'dev'; box.style.cssText = 'position:fixed;left:50%;bottom:7%;transform:translateX(-50%);width:min(680px,90vw);background:rgba(10,12,15,.94);border-left:4px solid #ff7a1f;color:#f3eee2;font:600 17px/1.45 ui-monospace,Menlo,Consolas,monospace;padding:12px 16px;z-index:60;box-sizing:border-box'; document.body.appendChild(box); }
  box.hidden = !open; box.style.display = open ? 'block' : 'none'; if (!open) return; const w = text.trim().split(/\s+/)[0] || '', L = CMDS.filter(c => !w || c.k.startsWith(w) || c.also?.some(q => q.startsWith(w))).slice(0, w ? 5 : 60);
  box.innerHTML = `<div style="color:#ff9a52">/ <span style="color:#fff">${esc(text)}</span><span style="opacity:.7">_</span></div>` + (out ? `<div style="font-size:14px;color:#8ee0a0;margin-top:4px">${esc(out)}</div>` : '') + `<div style="font-size:14px;font-weight:500;opacity:.75;margin-top:6px">${w ? L.map(c => `<b>${c.k}</b>: ${esc(c.how)}`).join('<br>') || 'No such command. Type help' : L.map(c => c.k).join(' &nbsp;')}</div><div style="font-size:12px;opacity:.5;margin-top:6px">Enter: do it &nbsp; Tab: complete &nbsp; Up: the last one &nbsp; Esc: close</div>`;
}
const letter = (e: KeyboardEvent) => /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : /^(Digit|Numpad)\d$/.test(e.code) ? e.code.slice(-1) : e.code === 'Space' ? ' ' : '';   // by the key, not by what it writes: a Greek keyboard works too
/** typed straight in the street. Only words nobody types by walking and fighting */
const DIRECT = new Set(['fly', 'moon', 'money', 'heal', 'dream', 'float', 'night', 'peyote', 'zoap', 'lsd']); let buf = '', at = 0;
addEventListener('keydown', e => {
  const g = (window as any).game as Game | undefined; if (!g || (e.target as HTMLElement)?.closest?.('input,textarea,#coop')) return;
  if (open) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.code === 'Escape' || e.code === 'Slash' || e.code === 'Backquote') { open = false; draw(); return; }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') { const t = text.trim(); if (!t) { open = false; draw(); return; } hist.push(t); hi = hist.length; const r = run(g, t); text = ''; if (/^(help|go$)/.test(t) || /^NO /.test(r) || /^NOT /.test(r)) { out = r; draw(); } else { open = false; out = ''; draw(); say(g, r); } return; }
    if (e.code === 'Backspace') text = text.slice(0, -1); else if (e.code === 'Tab') { const c = CMDS.find(c => c.k.startsWith(text.trim())); if (c) text = c.k + ' '; } else if (e.code === 'ArrowUp') { hi = Math.max(0, hi - 1); text = hist[hi] || text; } else if (e.code === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); text = hist[hi] || ''; } else if (e.code === 'Minus') text += '-'; else text = (text + letter(e)).slice(0, 60);
    out = ''; draw(); return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.code === 'Slash' || e.code === 'Backquote') && !e.repeat && (g.scene === 'world' || g.scene === 'brawl') && !g.cine && !g.pause) { e.preventDefault(); e.stopImmediatePropagation(); open = true; text = out = ''; input.clear(); draw(); return; }
  const c = letter(e); if (e.repeat || !c || c === ' ' || g.scene !== 'world') return; const now = performance.now(); buf = (now - at > 900 ? '' : buf) + c; at = now;
  for (const w of DIRECT) if (buf.endsWith(w)) { buf = ''; e.preventDefault(); e.stopImmediatePropagation(); input.clear(); input.endFrame(); setTimeout(() => { const go = (n: number) => { if (free(g) && !g.pause) say(g, run(g, w)); else if (n < 25) setTimeout(() => go(n + 1), 60); }; go(0); }, 40); return; }
}, true);
/** half a word already ("moo"): the keys that open something wait for the rest of it */
export const typing = () => performance.now() - at < 420 && [...DIRECT].some(w => { for (let n = 1; n < w.length; n++) if (buf.endsWith(w.slice(0, n)) && n > 0) return true; return false; });
HOOKS.typing = typing; HOOKS.devMenu = devMenu;
const prev = HOOKS.tick; HOOKS.tick = (g: Game, dt = 1 / 60) => { if ((g as any).devGod) for (const f of g.save.party) f.hp = statOf(f, 'hp'); return prev ? prev(g, dt) : undefined; };
const prevB = HOOKS.brawlTick; HOOKS.brawlTick = (g: Game, b: any, dt: number) => { prevB?.(g, b, dt); if ((g as any).devGod) for (const q of b.bodies) if (q.ctl === 'p1') { q.f.hp = q.max; if (q.state === 'down') { q.state = 'idle'; q.t = 0; } } };
(window as any).__dev = { run, CMDS, typing }; void music;
