// CHANGING SHAPE. Juniper teaches two of four animals (hawk, wolf, bear, cat); the dwarfs' forge teaches four more for
// runestones (frog, mole, fox, stone golem). T changes you, C is what the animal does, and being something else is tiring.
// The rest of the game only looks at g.form (the current shape, or null) and g.digging.
import { T, input } from './core';
import { HOOKS } from './story';
import { sfx } from './sfx';
import { WEAPONS } from './data';
import { facing, turn, glide, inside, FULL, SHAPE, roofFits } from './walk';
import { hitPerson, scatter, knockSoft } from './punch';
import { bodyDims } from './vehicles';
import { PEDS, streetCrime } from './law';
import { UI_C, pill, Hi } from './ui';
import { keyed } from './keys';
import type { Game } from './game';
import type { Brawl } from './brawl';

export interface Form { id: string; name: string; verb: string; how: string; desc: string; color: string; from: 'juniper' | 'forge'; speed: number; cd: number; fight: { dmg: number; kb: number; taken: number; haste: number; reach: number; hit: number; spd: number } }
export const FORMS: Record<string, Form> = {
  hawk: { id: 'hawk', name: 'HAWK', verb: 'FLY / SCREECH', how: '{jump} or {hit}: take off. Up there: steer with {move}, {run} is faster, {hit} screeches, {use} lands (roofs too)', desc: 'Flies over everything, lands on any roof and sees every stash and ladder.', color: '#d8a05a', from: 'juniper', speed: 0.8, cd: 3, fight: { dmg: 1.25, kb: 0.9, taken: 0.95, haste: 0.7, reach: 20, hit: 9, spd: 1.3 } },
  wolf: { id: 'wolf', name: 'WOLF', verb: 'LUNGE', how: '{hit}: lunge and bite. Hold {run}: nobody in this city is faster', desc: 'The fastest thing on foot. Long jumps, and a lunge that takes anybody down.', color: '#9aa4b8', from: 'juniper', speed: 1.62, cd: 0.9, fight: { dmg: 1.45, kb: 1.1, taken: 0.9, haste: 0.72, reach: 20, hit: 11, spd: 1.35 } },
  bear: { id: 'bear', name: 'BEAR', verb: 'CHARGE', how: '{hit}: charge through people, tables and cars', desc: 'Slow, enormous, takes half the damage. The charge goes through everything.', color: '#b07a4a', from: 'juniper', speed: 0.92, cd: 1.6, fight: { dmg: 2.1, kb: 2.3, taken: 0.5, haste: 1.25, reach: 24, hit: 14, spd: 0.9 } },
  cat: { id: 'cat', name: 'CAT', verb: 'LEAP UP', how: '{hit}: leap onto the roof in front of you. No fall hurts you', desc: 'The police never notice a cat. Leaps from the street onto a roof, always lands on its feet.', color: '#f0a050', from: 'juniper', speed: 1.2, cd: 0.6, fight: { dmg: 1.15, kb: 0.7, taken: 0.85, haste: 0.6, reach: 18, hit: 9, spd: 1.35 } },
  frog: { id: 'frog', name: 'FROG', verb: 'TONGUE', how: '{jump}: a giant leap, over walls and onto low roofs. {hit}: the tongue', desc: 'Leaps half a block, over anything. The tongue hits from far away and cracks a crystal in one go.', color: '#7ad84a', from: 'forge', speed: 0.95, cd: 0.7, fight: { dmg: 1.2, kb: 1.2, taken: 0.9, haste: 0.9, reach: 30, hit: 10, spd: 1.1 } },
  mole: { id: 'mole', name: 'MOLE', verb: 'DIG', how: '{hit}: go under, {hit} again: come up. Dig through grass and earth to find things', desc: 'Goes underground: nobody sees you, cars pass over you, and the earth is full of lost things.', color: '#9a86b0', from: 'forge', speed: 0.85, cd: 0.5, fight: { dmg: 1.35, kb: 1.3, taken: 0.75, haste: 0.9, reach: 18, hit: 11, spd: 0.95 } },
  fox: { id: 'fox', name: 'FOX', verb: 'STEAL', how: '{hit} behind somebody: their wallet. In front of them: a scene', desc: 'Fast and quiet. Empties the pockets of anybody who isn\'t looking.', color: '#f0803a', from: 'forge', speed: 1.42, cd: 0.7, fight: { dmg: 1.25, kb: 0.8, taken: 0.9, haste: 0.6, reach: 18, hit: 10, spd: 1.4 } },
  golem: { id: 'golem', name: 'STONE GOLEM', verb: 'STOMP', how: '{hit}: stomp. Everybody near falls over, cars stop dead, crystals break', desc: 'Cars bounce off you. Takes a quarter of the damage, and one stomp breaks every crystal around.', color: '#6ae0f0', from: 'forge', speed: 0.7, cd: 1.8, fight: { dmg: 1.8, kb: 2.0, taken: 0.25, haste: 1.35, reach: 24, hit: 13, spd: 0.75 } },
};
export const JUNIPER_FORMS = ['wolf', 'hawk', 'cat', 'bear'], FORGE_FORMS = ['frog', 'mole', 'fox', 'golem'];
const S = { id: '', e: 60, cd: 0, save: null as any, dig: 0, seekT: 0, tired: false, w0: null as any, sp0: 0, hint: 0 };
/** animals stay out of houses. The sewers aren't a house */
const closed = (g: Game) => !!g.world.def.indoor && !g.world.def.sewer;
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
export const known = (g: Game): string[] => (g.flag('forms') as string[]) || [];
export const maxE = (g: Game) => 60 + 20 * (g.flag('formPlus') || 0);
export const formNow = () => S.id;
export function learn(g: Game, id: string) { const k = known(g); if (!k.includes(id)) g.set('forms', [...k, id]); S.e = maxE(g); }
export function forget(g: Game, id: string) { g.set('forms', known(g).filter(q => q !== id)); if (S.id === id) formOff(g); if (g.flag('formLast') === id) g.set('formLast', null); }
export function refill(g: Game) { S.e = maxE(g); S.tired = false; }

// ------------------------------------------------------------------ changing
function burst(g: Game) { const a = g as any; a.morphFx = { t: 0, c: S.id ? FORMS[S.id].color : '#ffffff' }; sfx.play('whisper'); sfx.play(S.id ? 'jump' : 'land'); g.flash = 0.35; g.wait(0.08).then(() => { g.flash = 0; }); }
/** why he can't change right now (or null) */
function blocked(g: Game): string | null {
  const a = g as any, p = g.player as any;
  if (g.drive) return 'NOT WHILE DRIVING. PAWS AND CLUTCHES DON\'T MIX';
  if (closed(g)) return 'NOT INDOORS. JUNIPER SAID SO. TWICE';
  if (a.hiding || g.climb || a.watch || g.chase || p.hidden) return 'NOT NOW';
  if (a.flyH > 0) return 'LAND FIRST';
  return null;
}
export function change(g: Game, id: string, quiet = false): boolean {
  if (!FORMS[id] || !known(g).includes(id)) return false; const why = blocked(g); if (why) { g.ui.toast(why); sfx.play('bump'); return false; }
  if (S.e < 6) { g.ui.toast('TOO TIRED TO BE ANYTHING ELSE. WAIT A MOMENT'); sfx.play('bump'); return false; }
  HOOKS.seatOff?.(g); S.id = id; S.dig = 0; S.tired = false; (g as any).digging = false; (g as any).form = FORMS[id]; g.set('formLast', id); burst(g);
  if (id === 'wolf' || id === 'bear') sfx.play('growl'); if (id === 'hawk') sfx.play('shriek');
  if (!quiet) { const k = 'formTip_' + id; if (!g.flag(k)) { g.set(k); g.ui.toast(keyed(FORMS[id].how).toUpperCase()); } else g.ui.toast(`${FORMS[id].name}  ·  {hit}: ${FORMS[id].verb}`); }
  return true;
}
export function formOff(g: Game, why?: string) {
  if (!S.id) return; if (S.dig) surface(g, true); S.id = ''; S.tired = false; (g as any).form = null; (g as any).digging = false; burst(g); if (why) g.ui.toast(why);
}
/** T: back to normal, or into something. Only this player's business: it doesn't wait for a friend's scene, and no friend waits for it. With more than one shape there's a list, the last one first */
async function chooseForm(g: Game) {
  const k = known(g), last = g.flag('formLast') as string, L = [...k].sort((a, b) => (a === last ? -1 : b === last ? 1 : 0)); if (L.length === 1) { change(g, L[0]); return; }
  const i = await g.ui.choose([...L.map(q => `${FORMS[q].name}  ·  ${FORMS[q].verb}`), 'STAY HUMAN'], { cancel: L.length, title: `CHANGE SHAPE  ·  ${Math.ceil(S.e)}s OF SPIRIT` }); if (i >= 0 && i < L.length) change(g, L[i]);
}
export const canPick = (g: Game) => known(g).length > 0;
/** a quest that's done promised him a shape and he hasn't picked it yet (mountain.ts): what to run, or null */
const owed = (g: Game): (() => Promise<void>) | null => (HOOKS.owedForm as any)?.(g) || null;
/** whose spirit this is. Online the save object is replaced now and then (another host, a fresh copy): that doesn't make anybody human again */
const whose = (g: Game): any => g.coop ? g.coop.s.camp.id + '|' + g.me : g.save;

// ------------------------------------------------------------------ what each one does (C)
const pt = (g: Game) => { const p = g.player as any, a = facing(p); return { p, a, c: Math.cos(a), s: Math.sin(a), cx: p.px + 8, cy: p.py + 8.5 }; };
const isPed = (e: any) => e.def?.ped !== undefined;
/** a blow no passer-by gets up from straight away */
function heavy(g: Game, e: any, a: number) { if (isPed(e) && !((e.downT || 0) > 0)) { (g.player as any).punchC = 3; e.hits = Math.max(2, e.hits || 0); e.dmg = Math.max(2.5, e.dmg || 0); if (e.busy && !(e.panic > 0)) e.busy = false; } hitPerson(g, e, a); }
function nearest(g: Game, range: number, arc: number, want = (_e: any) => true) { const { cx, cy, c, s } = pt(g); let b: any = null, bd = 1e9; for (const e of g.world.ents as any[]) { if (e.hidden || (e.z || 0) > 2.5 || e.downT > 0 || !want(e)) continue; const dx = e.px + 8 - cx, dy = e.py + 8.5 - cy, d = Math.hypot(dx, dy); if (d > range || (d > 9 && (dx * c + dy * s) / d < arc)) continue; if (d < bd) { bd = d; b = e; } } return b; }
const nodesNear = (g: Game, r: number, arc = -2) => { const { cx, cy, c, s } = pt(g); return (g.world.def.objs as any[]).filter(o => { if (o.t !== 'glassnode' || o.gone) return false; const dx = o.x * T + 8 - cx, dy = o.y * T + 8 - cy, d = Math.hypot(dx, dy); return d < r && (d < 9 || (dx * c + dy * s) / d >= arc); }); };
const shatter = (g: Game, o: any) => { if (HOOKS.breakNode) HOOKS.breakNode(g, o); };
/** straight ahead: how far there's room. over = things lower than this don't stop him */
function room(g: Game, a: number, max: number, soft = false) { const { cx, cy } = pt(g), w = g.world; let d = 0; for (let k = 2; k <= max; k += 2) { const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k; if (soft) { const kk = Math.floor(y / T) * w.w + Math.floor(x / T); if (w.soft[kk] && !w.knocked.has(kk)) { d = k; continue; } } if (inside(g, x, y) & (FULL | SHAPE)) break; const v = carAt(g, x, y, 1); if (v) return { d, car: v }; d = k; } return { d, car: null as any }; }
function carAt(g: Game, x: number, y: number, r: number) { for (const v of g.world.vehicles) { const { l, w } = bodyDims(v), C = Math.cos(v.ang), Z = Math.sin(v.ang), dx = x - v.x, dy = y - v.y; if (Math.abs(dx * C + dy * Z) < l + 3 + r && Math.abs(-dx * Z + dy * C) < w + 3 + r) return v as any; } for (const c of g.world.activeCars()) if (x > c.x - 3 - r && x < c.x + c.w + 3 + r && y > c.y - 3 - r && y < c.y + c.h + 3 + r) return c as any; return null; }
function shove(g: Game, v: any) { v.shakeT = 1; v.speed = 0; if ('v' in v) v.v = 0; v.stun = 2.2; v.dents = (v.dents || 0) + 3; sfx.play('hit'); sfx.play('bump'); g.shakeT = 0.4; if (!g.flag('beastCar')) { g.set('beastCar'); g.ui.bark('Driver', 'THAT\'S A... I have insurance for hail. I have insurance for FLOODS.'); } }
/** everybody in a circle falls over (the people of the story just get out of the way) */
function quake(g: Game, x: number, y: number, r: number, slow = 0) { for (const e of g.world.ents as any[]) if (!e.hidden && isPed(e) && !(e.downT > 0) && Math.hypot(e.px + 8 - x, e.py + 8.5 - y) < r) { HOOKS.standUp?.(g, e); e.walk = null; e.panic = 0; e.callT = 0; e.hits = 0; e.moving = false; e.px = e.x * T; e.py = e.y * T; e.hurtT = 0; e.downT = 5 + slow; e.busy = true; } scatter(g, x, y, r * 2); const w = g.world, n = Math.ceil(r / T); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const X = Math.floor(x / T) + i, Y = Math.floor(y / T) + j; if (Math.hypot(i, j) * T < r) knockSoft(w, X, Y, Math.atan2(j, i)); } (g as any).quakeFx = { x, y, r, t: 0 }; g.shakeT = 0.5; }
const swing = (p: any, dur: number, c = 1) => { p.punchT = p.punchD = dur; p.punchC = c; p.punchHit = true; p.gait = ''; };

const ACT: Record<string, (g: Game) => void> = {
  wolf(g) {
    const { p, a, cx, cy } = pt(g), e = nearest(g, 62, 0.5, q => !(q as any).seat), aim = e ? Math.atan2(e.py + 8.5 - cy, e.px + 8 - cx) : a, far = e ? Math.max(0, Math.hypot(e.px + 8 - cx, e.py + 8.5 - cy) - 11) : 46; turn(p, aim); sfx.play('growl');
    const { d } = room(g, aim, Math.min(58, far)); swing(p, 0.42, 1); const bite = () => { const q = nearest(g, 24, 0.2); if (q) heavy(g, q, facing(p)); else for (const o of nodesNear(g, 22, 0.1).slice(0, 1)) shatter(g, o); }; if (d < 4) { bite(); return; } glide(g, p.px + Math.cos(aim) * d, p.py + Math.sin(aim) * d, 0, 0.2 + d * 0.003, 0.35, () => { bite(); g.onStep(); });
  },
  bear(g) {
    const { p, a } = pt(g), { d, car } = room(g, a, 66, true), x0 = p.px + 8, y0 = p.py + 8.5; sfx.play('growl'); swing(p, 0.5, 3); g.shakeT = 0.12; const done = () => {
      const x1 = p.px + 8, y1 = p.py + 8.5, L = Math.hypot(x1 - x0, y1 - y0) || 1; for (let k = 0; k <= d + 14; k += 5) knockSoft(g.world, Math.floor((x0 + Math.cos(a) * k) / T), Math.floor((y0 + Math.sin(a) * k) / T), a);
      if (car) shove(g, car); let n = 0; for (const e of [...g.world.ents] as any[]) { if (e.hidden || e.downT > 0 || (e.z || 0) > 2.5) continue; const ex = e.px + 8 - x0, ey = e.py + 8.5 - y0, al = ex * Math.cos(a) + ey * Math.sin(a), sd = Math.abs(-ex * Math.sin(a) + ey * Math.cos(a)); if (al < -4 || al > L + 20 || sd > 14) continue; if (isPed(e) || (e.def?.trainer && !n)) { heavy(g, e, a); n++; } }
      for (const o of nodesNear(g, 28)) shatter(g, o); scatter(g, x1, y1, 90); g.onStep(); };
    if (d < 4) { done(); return; } glide(g, p.px + Math.cos(a) * d, p.py + Math.sin(a) * d, 0, 0.16 + d * 0.0055, 0, done);
  },
  cat(g) {
    const { p, a } = pt(g), w = g.world, z = p.z || 0, v = input.vec(), A = v.x || v.y ? Math.atan2(v.y, v.x) : a, tries = [A, -Math.PI / 2]; if (z <= 2.5) for (const q of tries) for (let d = 3; d <= 40; d++) { const x = p.px + 8 + Math.cos(q) * d, y = p.py + 8.5 + Math.sin(q) * d, k = Math.floor(y / T) * w.w + Math.floor(x / T), h = w.perch[k]; if (!(h > 2.5)) continue; if (h > 12) break; if (!roofFits(w, x, y, h)) continue; turn(p, q); sfx.play('jump'); p.climbing = false; glide(g, x - 8, y - 8.5, h, 0.42 + h * 0.07, 0.8 + h * 0.12, () => { sfx.play('land'); g.onStep(); }); return; }
    g.jump();
  },
  hawk(g) { (g as any).hawkGo = true; },
  frog(g) {
    const { p, a } = pt(g); swing(p, 0.36, 9); sfx.play('whisper'); g.wait(0.13).then(() => { if (S.id !== 'frog') return; const e = nearest(g, 66, 0.86); if (e) { sfx.play('bump'); heavy(g, e, a); return; } const o = nodesNear(g, 66, 0.8).sort((q, r) => Math.hypot(q.x * T - p.px, q.y * T - p.py) - Math.hypot(r.x * T - p.px, r.y * T - p.py))[0]; if (o) shatter(g, o); });
  },
  mole(g) { if (S.dig) surface(g); else { const { cx, cy } = pt(g), ch = g.world.tile(Math.floor(cx / T), Math.floor(cy / T)); if ((g.player.z || 0) > 0 || ch === 'w' || ch === 'k') { g.ui.toast('NOT THROUGH THIS'); return; } S.dig = 1; (g as any).digging = true; S.seekT = 0; sfx.play('bump'); g.shakeT = 0.15; } },
  fox(g) {
    const { p, a } = pt(g), e = nearest(g, 26, 0.3, q => isPed(q)); swing(p, 0.24, 2); if (!e) { sfx.play('whisper'); return; } const d: any = e.def, t = PEDS[d.ped], name = d.name || 'Passer-by'; if (e.robbedDay === g.day) { g.ui.toast('NOTHING LEFT IN THERE'); return; }
    const ea = facing(e), dot = Math.cos(ea) * Math.cos(a) + Math.sin(ea) * Math.sin(a); e.robbedDay = g.day; if (dot > -0.3 || Math.random() < 0.25) { const n = Math.max(3, Math.round(t.cash[0] + Math.random() * (t.cash[1] - t.cash[0]))); g.addMoney(n); sfx.play('coin'); g.ui.toast(`+$${n}. ${name.toUpperCase()} DIDN'T NOTICE`); if (Math.random() < 0.2) { const it = pick(['choco', 'chips', 'energy', 'koulouri']); g.save.bag[it] = (g.save.bag[it] || 0) + 1; g.ui.toast('AND A SNACK'); } }
    else { streetCrime(g, 0.5); g.ui.bark(name, pick(['A FOX! A fox has my WALLET!', 'Hey! HEY! That fox knows what it\'s doing!', 'Animal control?! It went for my POCKET!'])); e.panic = 5; e.busy = true; scatter(g, e.px, e.py, 60); }
  },
  golem(g) { const { p, cx, cy } = pt(g); swing(p, 0.7, 9); g.wait(0.3).then(() => { if (S.id !== 'golem') return; sfx.play('hit'); sfx.play('growl'); quake(g, cx, cy, 58); streetCrime(g, g.world.ents.some(e => (e as any).downT > 4) ? 0.5 : 0); for (const o of nodesNear(g, 60)) shatter(g, o); for (let k = 0; k < 12; k++) { const v = carAt(g, cx + Math.cos(k / 12 * 6.283) * 34, cy + Math.sin(k / 12 * 6.283) * 34, 4); if (v && !(v.stun > 0)) shove(g, v); } }); },
};
function surface(g: Game, quiet = false) { const { p, a, cx, cy } = pt(g); if (!quiet && (inside(g, cx, cy) & ~8 || carAt(g, cx, cy, 0))) { g.ui.toast('SOMETHING HEAVY IS ON TOP OF YOU'); return; } S.dig = 0; (g as any).digging = false; sfx.play('bump'); if (quiet) return; g.shakeT = 0.2; p.jumpT = p.jumpDur = 0.4; p.jumpH = 0.8; const e = nearest(g, 17, -2, isPed); if (e) heavy(g, e, a); }
/** C, in the street. true = the animal did something (or is still catching its breath) */
HOOKS.formAct = (g: Game) => { if (!S.id) return false; const p = g.player as any; if (S.cd > 0 || p.punchT > 0 || p.moving) return true; if ((p.z || 0) > 2.5 && !['cat', 'hawk'].includes(S.id)) return true; S.cd = FORMS[S.id].cd; ACT[S.id](g); return true; };
HOOKS.screech = (g: Game) => { if (S.cd > 0) return; S.cd = 3; sfx.play('shriek'); const p = g.player as any; scatter(g, p.px + 8, p.py + 8, 130); const n = (g.world.def.loot || []).filter(l => g.lootNow(l)).length; g.ui.toast(n ? `${n} STASH${n > 1 ? 'ES' : ''} DOWN THERE` : 'NO STASHES HERE. ONLY PIGEONS, LEAVING'); };
HOOKS.formOff = (g: Game, why?: string) => formOff(g, why);

/** what turns up in the ground: things people lost, and on the island what the dwarfs dropped */
function dig(g: Game, dt: number) {
  const p = g.player as any; if (!p.gait) return; S.seekT += dt * (p.gait === 'run' ? 1.5 : 1); if (S.seekT < 1.5) return; S.seekT = 0; const ch = g.world.tile(Math.floor((p.px + 8) / T), Math.floor((p.py + 8.5) / T)); if (!'."dTMDn'.includes(ch)) return;
  const n = g.flag('digDay') === g.day ? g.flag('digN') || 0 : 0; if (n >= 16) { if (n === 16) { g.set('digN', 17); g.ui.toast('NOTHING LEFT DOWN HERE TODAY'); } return; } if (Math.random() < 0.42) return; g.set('digDay', g.day); g.set('digN', n + 1); sfx.play('coin');
  const give = (id: string, name: string) => { g.save.bag[id] = (g.save.bag[id] || 0) + 1; g.ui.toast('DUG UP: ' + name); }, r = Math.random(), m = g.save.map; if (m === 'dwarfs') { give(r < 0.7 ? 'stariron' : 'runestone', r < 0.7 ? 'STAR IRON' : 'A RUNESTONE'); return; }
  if (r < 0.08) give('runestone', 'A RUNESTONE. HOW DID IT GET HERE?'); else if (r < 0.2) give(pick(['dreamglass', 'moonglass']), 'A CRYSTAL'); else if (r < 0.32) give(pick(['beer', 'cola', 'choco']), 'SOMEBODY\'S LUNCH, STILL WRAPPED'); else { const c = 3 + Math.floor(Math.random() * 14); g.addMoney(c); g.ui.toast(`DUG UP: $${c} IN A SOCK`); }
}

// ------------------------------------------------------------------ once a frame
const tickPrev = HOOKS.tick;
const formTick = (g: Game, dt: number): any => {
  if (S.save !== whose(g)) { S.save = whose(g); S.id = ''; S.dig = 0; S.e = maxE(g); (g as any).form = null; (g as any).digging = false; }
  const a = g as any, p = g.player as any; S.cd = Math.max(0, S.cd - dt); const due = S.id ? null : owed(g); if (input.hit('form') && due && !g.drive && !g.busy) void g.runScript(due); else if (input.hit('form') && known(g).length && !g.drive && !g.busy) { if (S.id) { if (a.flyH > 0) { S.tired = true; a.hawkTired = true; } else formOff(g); } else if (!blocked(g)) void g.runScript(() => chooseForm(g)); else { g.ui.toast(blocked(g)!); sfx.play('bump'); } }
  if (S.id) {
    if (closed(g)) formOff(g, 'NO ANIMALS INSIDE'); else if (g.drive || a.hiding || p.sitK > 0 || g.climb) formOff(g);
    else { S.e -= dt; if (S.dig) dig(g, dt); if (S.id === 'golem' && p.gait && Math.floor(g.clock * 2.4) !== Math.floor((g.clock - dt) * 2.4)) g.shakeT = Math.max(g.shakeT, 0.05); if (S.id === 'wolf' && p.gait === 'run' && Math.random() < dt * 2) scatter(g, p.px + 8, p.py + 8, 40); if (S.e <= 8 && S.e + dt > 8) { g.ui.toast('YOU\'RE STARTING TO REMEMBER YOUR NAME'); sfx.play('heart'); } if (S.e <= 0) { S.e = 0; if (a.flyH > 0) { S.tired = true; a.hawkTired = true; } else if (!p.moving) formOff(g, 'BACK TO TWO LEGS'); } }
    if (S.id && S.tired && !(a.flyH > 0) && !p.moving) formOff(g, S.e <= 0 ? 'BACK TO TWO LEGS' : undefined);
  } else { S.e = Math.min(maxE(g), S.e + dt * maxE(g) / 45); a.hawkTired = false; }
};
HOOKS.tick = (g: Game, dt = 1 / 60) => formTick(g, dt) || (tickPrev ? tickPrev(g, dt) : undefined);
(HOOKS.own = HOOKS.own || []).push(formTick);
/** in a fight: the animal's teeth instead of whatever he was holding, and T works there too */
HOOKS.brawlTick = (g: Game, b: Brawl, dt: number) => {
  const me = (b.bodies as any[]).find(q => q.ctl === 'p1'); if (!me) return; const ks = known(g); if (input.hit('form') && ks.length) { if (S.id) { S.id = ''; (g as any).form = null; burst(g); } else if (S.e >= 6 && !closed(g)) { S.id = ks.includes(g.flag('formLast')) ? g.flag('formLast') : ks[0]; (g as any).form = FORMS[S.id]; burst(g); } else sfx.play('bump'); }
  if ((g as any).digging) { (g as any).digging = false; S.dig = 0; } if (S.id) { S.e -= dt * 0.8; if (S.e <= 0) { S.e = 0; S.id = ''; (g as any).form = null; burst(g); g.ui.toast('BACK TO TWO LEGS'); } } else S.e = Math.min(maxE(g), S.e + dt * maxE(g) / 60);
  if (me.formId === S.id) return; beast(me, S.id); me.look = g.playerLook(); (b as any).onForm?.(S.id);
};
/** a fighter gets an animal's teeth and legs, or his own weapon back */
function beast(me: any, id: string) { if (me.formId === undefined) { me.w0 = me.weapon; me.spd0 = me.spd; } me.formId = id; const f = FORMS[id]; me.weapon = f ? { ...WEAPONS.fists, name: f.name, dmg: f.fight.hit, reach: f.fight.reach, dur: 0.26, kb: 1.2 } : me.w0; me.spd = me.spd0 * (f ? f.fight.spd : 1); }
/** online: the fight runs on one PC, and a friend in it has changed */
HOOKS.beast = beast;
HOOKS.formMods = () => S.id ? FORMS[S.id].fight : null;

// ------------------------------------------------------------------ what you see
const hudPrev = HOOKS.hud;
HOOKS.hud = (g: Game, hi: Hi) => {
  hudPrev?.(g, hi); const due = !S.id && !!owed(g); if ((!known(g).length && !due) || g.cine || g.scene === 'title' || closed(g) || g.drive) return; const m = maxE(g); if (!S.id && !due && S.e >= m - 0.5 && g.scene !== 'brawl') return;
  const f = S.id ? FORMS[S.id] : null, y = LHB(g), w = 66, t = f ? `${f.name} ${Math.ceil(S.e)}s` : due && g.scene !== 'brawl' ? '{shape}: PICK A SHAPE' : S.e >= m - 0.5 ? `{shape}: ${FORMS[g.flag('formLast') || known(g)[0]]?.name || 'SHAPE'}` : `SPIRIT ${Math.round(S.e / m * 100)}%`;
  hi.vec(c => { const k = Math.max(0, Math.min(1, S.e / m)), P = (a: number) => { c.beginPath(); c.moveTo(7.6, y); c.lineTo(6 + (w + 1.6) * a, y); c.lineTo(6 + (w + 1.6) * a - 1.6, y + 8); c.lineTo(6, y + 8); c.closePath(); c.fill(); }; c.fillStyle = 'rgba(12,14,17,0.82)'; P(1); c.fillStyle = f ? f.color : '#8f98a4'; P(Math.max(0.06, k)); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(7.6, y + 0.5, Math.max(1, (w - 2) * k), 0.5); }); hi.text(6 + w / 2, y + 1.4, t, S.e / m > 0.45 ? '#12100c' : UI_C.text, 'xs', 'center', undefined, w - 4, 800);
};
let hudY = 39; const LHB = (g: Game) => { void g; return hudY; };
/** the main HUD tells us where the next free line under the health is */
HOOKS.formHudY = (y: number) => { hudY = y; };

let typed = '';
addEventListener('keydown', ev => { if (ev.repeat || !/^Key[A-Z]$/.test(ev.code)) return; typed = (typed + ev.code.slice(3)).slice(-4); const g = (window as any).game as Game | undefined; if (typed !== 'BEAR' || !g || g.scene !== 'world' || g.busy || g.ui.active) return; typed = ''; for (const k of Object.keys(FORMS)) learn(g, k); g.ui.toast('ALL EIGHT SHAPES. PRESS T'); sfx.play('success'); });
(window as any).__forms = { S, FORMS, change, formOff, learn, known, ACT };
