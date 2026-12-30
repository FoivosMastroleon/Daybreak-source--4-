// The workbench for enchanted things, and THE RIFT: after the story, a tear in the street opens every day somewhere in Port Mercy.
// What comes out has to be put back, wave after wave, and what's left on the floor is star iron, moonglass and dreamglass.
import { LW, T } from './core';
import { Hi, UI_C, panel } from './ui';
import type { Game } from './game';
import { SCRIPTS, HOOKS } from './story';
import { sfx } from './sfx';
import { ITEMS, SLOTS, Fighter } from './data';
import { El, EL, Ench, ROMAN, PRICE, CASH, enchOf, enchName, itemOf, itemName, lines, powerOf } from './enchant';
const NAMES = (g: Game, m: string) => (g.maps[m]?.name || m).toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase());

const f = (g: Game, k: string) => g.flag(k), pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const MATS: El[] = ['star', 'moon', 'dream'], bag = (g: Game, id: string) => g.save.bag[id] || 0;
const top = (g: Game) => f(g, 'gameDone') ? 10 : 5;
/** what it takes to bring this element to level n */
function cost(k: El, n: number) { const c = PRICE[n - 1], $ = CASH[n - 1], m: Record<string, number> = {}; if (k === 'dawn') for (const q of MATS) m[EL[q].mat] = Math.ceil(c / 2); else m[EL[k].mat] = c; return { $, m }; }
const can = (g: Game, c: { $: number; m: Record<string, number> }) => g.save.money >= c.$ && Object.entries(c.m).every(([k, n]) => bag(g, k) >= n);
const words = (k: El, n: number) => k === 'dawn' ? `${Math.ceil(PRICE[n - 1] / 2)} OF EACH` : `${PRICE[n - 1]} ${EL[k].what.toUpperCase()}`;

/** what the panel beside the menu is about */
let V: { f: Fighter; slot: string; id: string; opt: (Ench | null)[] } | null = null, list: { f: Fighter; ids: [string, string][] } | null = null;
export async function enchantMenu(g: Game, who: string) {
  if (!f(g, 'enchTip')) { g.set('enchTip'); await g.say('Star iron burns. Moonglass bites cold. Dreamglass makes them forget where they are. Pick a thing, pick a stone, and don\'t lick either.', who); }
  try {
    for (;;) {
      const P = g.save.party; let F: any = P[0]; if (P.length > 1) { const i = await g.ui.choose([...P.map(q => q.name), 'DONE'], { cancel: P.length, title: 'WHOSE THINGS?', x: 2, y: 2 }); if (i < 0 || i >= P.length) return; F = P[i]; }
      for (;;) {
        const L = SLOTS.filter(s => s[0] !== 'skin' && s[0] !== 'cloak').map(([s]) => [s, itemOf(F, s)] as [string, string]).filter(q => q[1]); list = { f: F, ids: L }; V = null;
        const i = await g.ui.choose([...L.map(([, id]) => { const e = enchOf(F, id); return itemName(id).toUpperCase() + (e ? `  ${ROMAN[e.n]}` : ''); }), 'DONE'], { cancel: L.length, title: `ENCHANT ${F.name}'S...`, x: 2, y: 2 }); list = null; if (i < 0 || i >= L.length) break; const [slot, id] = L[i];
        for (;;) {
          const e = enchOf(F, id), M = top(g), opt: (Ench | null)[] = [], txt: string[] = [];
          if (e && e.n < M) { opt.push({ k: e.k, n: e.n + 1 }); txt.push(`${EL[e.k].name} ${ROMAN[e.n + 1]}`); } if (e && e.k !== 'dawn' && e.n >= 5 && f(g, 'gameDone')) { opt.push({ k: 'dawn', n: e.n }); txt.push('TURN IT INTO DAYBREAK'); }
          for (const k of MATS) if (e?.k !== k) { opt.push({ k, n: 1 }); txt.push(e ? `CHANGE TO ${EL[k].name}` : EL[k].name); } opt.push(null); txt.push('BACK'); V = { f: F, slot, id, opt };
          const j = await g.ui.choose(txt, { cancel: txt.length - 1, title: itemName(id).toUpperCase() + (e ? ` · ${enchName(e)}` : ''), x: 2, y: 2 }), o = opt[j]; if (!o) break;
          const c = cost(o.k, o.n); if (!can(g, c)) { sfx.play('bump'); await g.say(g.save.money < c.$ ? `That's $${c.$}. The fire isn't free.` : `Bring me ${words(o.k, o.n).toLowerCase()}. You're short.`, who); continue; }
          if (e && o.k !== e.k && o.k !== 'dawn' && await g.ask(`(The ${EL[e.k].name.toLowerCase()} goes out for good, and you start again at I.)`, ['DO IT', 'KEEP IT'], undefined, 1) !== 0) continue;
          for (const m in c.m) g.save.bag[m] -= c.m[m]; g.save.money -= c.$; V = null; for (let q = 0; q < 3; q++) { sfx.play('hit'); g.shakeT = 0.1; await g.wait(0.28); } (F.ench = F.ench || {})[id] = { k: o.k, n: o.n }; sfx.play(o.n >= 5 ? 'start' : 'success'); (g as any).morphFx = { t: 0, c: EL[o.k].color }; g.flash = 0.25; g.wait(0.08).then(() => { g.flash = 0; });
          g.ui.toast(`${itemName(id).toUpperCase()}: ${EL[o.k].name} ${ROMAN[o.n]}`); if (o.n === 3 || o.n === 5) g.ui.toast(o.n === 5 ? 'IT GLOWS LIKE IT KNOWS YOUR NAME' : 'IT LEARNED SOMETHING NEW'); await g.wait(0.4);
        }
        V = null;
      }
      if (P.length < 2) return;
    }
  } finally { V = null; list = null; }
}
const gem = (c: any, x: number, y: number, s: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.7, y - s * 0.1); c.lineTo(x, y + s); c.lineTo(x - s * 0.7, y - s * 0.1); c.closePath(); c.fill(); c.fillStyle = 'rgba(243,238,226,0.5)'; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x - s * 0.7, y - s * 0.1); c.lineTo(x - s * 0.1, y - s * 0.1); c.closePath(); c.fill(); };
const ovP = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => {
  ovP?.(g, hi); const ch = (g.ui as any).choice; if (!ch || (!V && !list)) return; const w = 108, x = Math.min(LW - w - 6, 80); let y = 24;
  const Y = y; panel(hi, x, y, w, 15, { r: 6 }); MATS.forEach((k, i) => { const X = x + 9 + i * 35; hi.vec(c => gem(c, X, Y + 7.4, 4, EL[k].color)); hi.text(X + 5.5, y + 4.6, String(bag(g, EL[k].mat)), UI_C.text, 's', 'left', undefined, undefined, 800); }); y += 18;
  if (list) { const q = list.ids[ch.idx]; if (!q) return; const e = enchOf(list.f, q[1]), L = e ? lines(q[0], e.k, e.n) : ['Nothing on it yet.', 'Star iron, moonglass or', 'dreamglass will change that.']; panel(hi, x, y, w, 20 + L.length * 7.5, { r: 6 }); hi.text(x + 7, y + 4, itemName(q[1]), UI_C.text, 's', 'left', undefined, w - 14, 800); if (e) hi.text(x + 7, y + 11.5, enchName(e), EL[e.k].color, 'xs', 'left', undefined, undefined, 800); L.forEach((t, i) => hi.text(x + 7, y + (e ? 19 : 13) + i * 7, t, UI_C.dim, 'xs', 'left', undefined, w - 14, 600)); return; }
  const v = V!, o = v.opt[ch.idx]; if (!o) return; const now = enchOf(v.f, v.id), A = now ? lines(v.slot, now.k, now.n) : [], B = lines(v.slot, o.k, o.n), c = cost(o.k, o.n), ok = can(g, c), hgt = 42 + B.length * 7 + (A.length ? 9 + A.length * 6.5 : 0);
  panel(hi, x, y, w, hgt, { r: 6 }); hi.vec(q => { q.fillStyle = EL[o.k].color; q.fillRect(x, y + 5, 1.6, hgt - 10); }); hi.text(x + 7, y + 4, `${EL[o.k].name} ${ROMAN[o.n]}`, EL[o.k].color, 'm', 'left', undefined, undefined, 900);
  B.forEach((t, i) => hi.text(x + 7, y + 16 + i * 7, t, UI_C.text, 'xs', 'left', undefined, w - 14, 700)); let q = y + 19 + B.length * 7;
  if (A.length) { hi.text(x + 7, q, 'NOW', 'rgba(243,238,226,0.42)', 'xs', 'left', undefined, undefined, 800); A.forEach((t, i) => hi.text(x + 7, q + 7 + i * 6.5, t, 'rgba(243,238,226,0.5)', 'xs', 'left', undefined, w - 14, 600)); q += 9 + A.length * 6.5; }
  const Q = q; let X = x + 9; for (const k of MATS) { const n = c.m[EL[k].mat]; if (!n) continue; const X0 = X; hi.vec(s => gem(s, X0, Q + 4.6, 3.4, EL[k].color)); hi.text(X + 5, q + 2, String(n), bag(g, EL[k].mat) >= n ? UI_C.text : '#ff6a5a', 's', 'left', undefined, undefined, 800); X += 21; } hi.text(x + w - 7, q + 2, `$${c.$}`, g.save.money >= c.$ ? UI_C.green : '#ff6a5a', 's', 'right', undefined, undefined, 800);
  hi.text(x + 7, q + 12, ok ? 'You have what it takes.' : 'Not enough yet.', ok ? UI_C.green : 'rgba(243,238,226,0.45)', 'xs', 'left', undefined, undefined, 700);
};
(window as any).__ench = { powerOf, lines, enchantMenu, cost };

// ---- who does it
(HOOKS as any).enchant = enchantMenu;
const gladys = SCRIPTS.ct_gladys;
SCRIPTS.ct_gladys = async (g, e) => { const i = await g.ask(pick(['Four heaps, one welder. Me. What do you need?', 'I can weld a boat. I welded my own door shut once. Show me.']), ['ENCHANT MY THINGS', 'TALK', 'BYE'], 'Gladys Scrap', 2); if (i === 0) await enchantMenu(g, 'Gladys Scrap'); else if (i === 1) await gladys(g, e); };
ITEMS.stariron.desc = 'Metal that fell into the Dwarf Island from above. Hammered into a weapon it burns whoever you hit; in clothes it takes the punches for you.';
ITEMS.moonglass.desc = 'A crystal from the Moon. In a weapon it slows and freezes; in clothes it makes you quick. Smashed in a fight ({items}) it breaks anybody\'s guard.';
ITEMS.dreamglass.desc = 'A crystal from the Dreamwood. In a weapon it leaves them dizzy and feeds you; in clothes it heals. Smashed in a fight ({items}) it breaks anybody\'s guard.';

// ------------------------------------------------------------------ THE RIFT
const WHERE = ['xaravgi', 'panorama', 'avenue', 'kormazSt', 'petarSt', 'kritisSt', 'paliatzi', 'lantern', 'overlook', 'stadium', 'rustworks', 'canal', 'harbor'];
const hash = (n: number) => { let h = Math.imul(n + 77, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return h >>> 0; };
const memo = new Map<string, { map: string; x: number; y: number } | null>();
/** where today's is. Everybody works it out for himself, and gets the same answer */
let forced: { map: string; x: number; y: number } | null = null;
export function riftOf(g: Game): { map: string; x: number; y: number; lv: number } | null {
  if (forced && f(g, 'riftDay') !== g.day) return { ...forced, lv: (f(g, 'riftLv') || 0) + 1 };
  if (!f(g, 'gameDone') || f(g, 'riftDay') === g.day) return null; const L = WHERE.filter(m => g.maps[m]), day = g.day, key = day + '';
  if (!memo.has(key)) { let r: any = null; for (let k = 0; k < 400 && !r; k++) { const id = L[hash(day * 7 + (k >> 6)) % L.length], d = g.maps[id], x = 3 + hash(day * 1000 + k * 2) % (d.w - 6), y = 3 + hash(day * 1000 + k * 2 + 1) % (d.h - 6); let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1 && ok; i++) if (!'sp.,'.includes(d.ground[y + j][x + i])) ok = false; if (!ok) continue; const S = (window as any).objSize; if (d.blds.some(b => x > b.x - 2 && x < b.x + b.w + 1 && y > b.y - 2 && y < b.y + b.h + 2) || d.objs.some(o => { const z = S(o); return x > o.x - 2 && x < o.x + z.w + 1 && y > o.y - 2 && y < o.y + z.h + 1; }) || d.warps.some(w => Math.abs(w.x - x) + Math.abs(w.y - y) < 4)) continue; r = { map: id, x, y }; } memo.set(key, r); }
  const q = memo.get(key); return q ? { ...q, lv: (f(g, 'riftLv') || 0) + 1 } : null;
}
let seenDay = -1;
function riftTick(g: Game) {
  const r = g.scene === 'title' ? null : riftOf(g), a = g as any; a.rift = r && r.map === g.save.map ? r : null; if (!r || g.busy || g.scene !== 'world' || seenDay === g.day) return;
  if (g.world.def.indoor) return; seenDay = g.day; const line = `A rift is open ${/^(the|big)/i.test(NAMES(g, r.map)) ? 'at' : 'in'} ${NAMES(g, r.map)}. (Level ${r.lv})`; if (!g.coop?.guest) g.objective(line); g.ui.toast('A RIFT OPENED: ' + NAMES(g, r.map).toUpperCase()); sfx.play('whisper');
  if (!f(g, 'riftTip')) { g.set('riftTip'); g.ui.bark('MARS', 'The sky over there has a crack in it. Of course it does. Rent\'s paid, story\'s over, and the SKY breaks.'); }
}
const tickP = HOOKS.tick; HOOKS.tick = (g: Game, dt = 1 / 60) => { riftTick(g); return tickP ? tickP(g, dt) : undefined; }; (HOOKS.own = HOOKS.own || []).push((g: Game) => { riftTick(g); });
const mtP = HOOKS.mainTarget; HOOKS.mainTarget = (g: Game) => { const r = f(g, 'gameDone') && !f(g, 'trip') ? riftOf(g) : null; return r ? { map: r.map, x: r.x, y: r.y } : mtP ? mtP(g) : null; };
/** the Y in front of it */
(HOOKS as any).riftAct = (g: Game, x: number, y: number) => { const r = (g as any).rift; if (!r || Math.hypot(r.x * T + 8 - x, r.y * T + 8 - y) > 20) return null; return { x: r.x * T + 8, y: r.y * T + 8, h: 34, verb: 'Step in', run: () => { void g.runScript(() => enter(g), 'story'); } }; };
const CREW = [['hooligan', 'thug', 'graffiti'], ['goon', 'panaz', 'dealer'], ['kormaz', 'goon', 'nerd', 'gambler'], ['goon', 'kormaz', 'panaz', 'cop']], BOSS = ['chelo', 'morello', 'nezoski', 'viking', 'gioni'];
async function enter(g: Game) {
  const r = riftOf(g); if (!r) return; let lv = r.lv; const L = () => g.save.party[0].level;
  if (await g.ask(`(The air is torn, like a poster. On the other side somebody who looks a lot like everybody you ever hit is rolling up his sleeves. Level ${lv}: three waves.)`, ['STEP IN', 'NOT YET'], undefined, 1) !== 0) return;
  const got: Record<string, number> = {}; let cash = 0, won = 0;
  for (;;) {
    let ok = true;
    for (let w = 1; w <= 3 && ok; w++) {
      const boss = w === 3, set = CREW[Math.min(CREW.length - 1, Math.floor((lv - 1) / 2))], n = Math.min(5, 1 + w + Math.floor(lv / 4)), team: [string, number][] = boss ? [[BOSS[(lv - 1) % BOSS.length], L()], ...(lv > 3 ? [[pick(set), L()] as [string, number]] : [])] : Array.from({ length: n }, () => [pick(set), L()] as [string, number]);
      g.ui.toast(boss ? 'LAST WAVE' : `WAVE ${w} OF 3`); (g as any).rift = null;
      ok = await g.startBattle(team, boss ? `RIFT ${lv}` : undefined, 0, [], { foe: (q: any, i: number) => { q.level = Math.min(100, q.level + Math.floor(lv / 2)); if (lv > 1 && (i === 0 || Math.random() < lv * 0.08)) { const k = pick(MATS); q.ench = { fists: { k, n: Math.min(8, 1 + Math.floor(lv / 2)) }, x: { k, n: Math.min(8, 1 + Math.floor(lv / 2)) } }; q.gear = { outfit: 'x' }; q.name = `${EL[k].name} ${q.name}`; } else q.name = `ECHO OF ${q.name}`; } } as any) === 'win';
      if (ok && w < 3) { g.ui.bark('MARS', pick(['Next.', 'Is there a line? There\'s a LINE.', 'I hit you in chapter two!'])); await g.wait(0.8); }
    }
    if (!ok) { if (won) await g.say('(The tear spits you out. What you\'d picked up is still in your pockets.)'); break; }
    won++; const k = pick(MATS), k2 = pick(MATS), n1 = Math.min(30, 5 + lv * 2), n2 = Math.min(16, 2 + lv), m = 80 + lv * 45; for (const [q, n] of [[k, n1], [k2, n2]] as [El, number][]) { const id = EL[q].mat; got[id] = (got[id] || 0) + n; g.save.bag[id] = bag(g, id) + n; g.ui.toast(`+${n} ${EL[q].what.toUpperCase()}`); g.coop?.gift({ items: { [id]: n } }); } g.addMoney(m); g.coop?.gift({ money: m }); cash += m; sfx.play('success'); g.set('riftLv', lv); g.save.respect += 1;
    lv++; if (await g.ask(`(It holds its breath. Behind it there's another one. It's louder. Level ${lv}.)`, ['GO DEEPER', 'CLOSE IT'], undefined, 1) !== 0) break;
  }
  if (!won) return; g.set('riftDay', g.day); forced = null; (g as any).rift = null; sfx.play('drone'); g.shakeT = 0.4; if (!g.coop?.guest) g.objective('The rift is closed. Tomorrow there\'ll be another one.');
  await g.say(`(You pull the edges together, like a coat. $${cash}${Object.keys(got).map(k => `, ${got[k]} ${ITEMS[k].name.toLowerCase()}`).join('')}. ${pick(['Somewhere a pigeon applauds.', 'The streetlight above it comes back on.', 'It leaves a scar in the pavement shaped like Ohio.'])})`);
}
// dev and tests
(window as any).__rift = { riftOf, enter, here: async (g: Game) => { const p = g.player, W = g.world, s = [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-2, 1], [1, 2], [-1, 2]].find(([a, b]) => !W.blocked(p.x + a, p.y + b)) || [0, 1]; forced = { map: g.save.map, x: p.x + s[0], y: p.y + s[1] }; if (f(g, 'riftDay') === g.day) g.set('riftDay', -1); } };
