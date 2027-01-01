// WEARABLES: what clothes can do while you walk about, the try-on picture in shops and the inventory, and the people who sell them.
import { LW } from './core';
import { Hi, UI_C, panel } from './ui';
import { mannequin, wornWith, setLine } from './wearview';
import { sfx } from './sfx';
import { SCRIPTS, HOOKS } from './story';
import { GEAR, EFFECTS, SETS, setCount, gearStats, statOf, Fighter } from './data';
import { PLACES } from './worldmap';
import { powerOf } from './enchant';
import type { Game } from './game';

const pick = <A,>(l: A[]) => l[Math.floor(Math.random() * l.length)];
const total = (f: Fighter) => { const q = gearStats(f); return { ATK: statOf(f, 'atk') + q.atk, DEF: statOf(f, 'def') + q.def, SPD: statOf(f, 'spd') + q.spd }; };

const ov = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => {
  ov?.(g, hi); const ids = (g as any).tryOn as string[] | null, c = (g.ui as any).choice; if (!ids || !c) return; const id = ids[c.idx], x = LW - 92, w = 86;
  mannequin(g, hi, x, 26, w, 84, wornWith(g, id || null)); if (!id) return; const d = GEAR[id], f = g.save.party[0], a = total(f), b = total({ ...f, gear: wornWith(g, id) as any });
  const y = 113, fx = d.effect ? EFFECTS[d.effect] : null; panel(hi, x, y, w, 57, { r: 6 }); hi.text(x + 6, y + 4, d.name, UI_C.text, 's', 'left', undefined, w - 12, 800);
  (['ATK', 'DEF', 'SPD'] as const).forEach((k, i) => { const n = b[k] - a[k], X = x + 6 + i * 26; hi.text(X, y + 13, k, UI_C.dim, 'xs', 'left', undefined, undefined, 800); hi.text(X, y + 18.5, String(b[k]), UI_C.text, 'xs', 'left', undefined, undefined, 800); if (n) hi.text(X + 10, y + 18.5, (n > 0 ? '+' : '') + n, n > 0 ? UI_C.green : '#ff6a5a', 'xs', 'left', undefined, undefined, 800); });
  if (fx) { hi.text(x + 6, y + 27, fx[0], UI_C.accent, 'xs', 'left', undefined, undefined, 800); hi.text(x + 6, y + 32.5, fx[1], UI_C.dim, 'xs', 'left', undefined, w - 12, 600); }
  const s = setLine(g, id); if (s) hi.text(x + 6, y + 48, 'SET: ' + s, 'rgba(243,238,226,0.5)', 'xs', 'left', undefined, w - 12, 700);
};

// ------------------------------------------------------------------ what it does
const tick = HOOKS.tick; let healF = 0, healT = 0, sig = '', sets = new Set<string>(), who: any = null;
function refresh(g: Game) {
  const f = g.save.party[0], a = g as any; if (!f) return; const k = JSON.stringify([f.gear || {}, (f as any).ench || 0]); if (g.world) g.world.traffic.seen = !!a.fxSeen; if (k === sig && who === g.save) return;
  const first = who !== g.save, e = gearStats(f).effects; sig = k; who = g.save; const pw = powerOf(f); a.fxRun = (e.has('runner') ? 1.14 : 1) * pw.pace; a.fxJump = e.has('jump') || pw.jump; a.fxHeal = pw.regen; a.fxSeen = e.has('seen'); a.fxRegen = e.has('regen'); if (g.world) g.world.traffic.seen = a.fxSeen;
  const on = new Set(SETS.filter(s => setCount(f, s) >= s.need).map(s => s.id));
  if (!first) for (const s of SETS) if (on.has(s.id) && !sets.has(s.id)) { g.ui.toast(`SET COMPLETE: ${s.name}`); g.ui.toast([s.atk && `ATK +${s.atk}`, s.def && `DEF +${s.def}`, s.spd && `SPD +${s.spd}`, s.effect && EFFECTS[s.effect][0]].filter(Boolean).join(' · ')); sfx.play('success'); }
  sets = on;
}
const wearTick = (g: Game, dt: number) => { refresh(g); if ((g as any).fxHeal > 0) { const f = g.save.party[0], m = statOf(f, 'hp'); healF += m * (g as any).fxHeal * 0.5 * dt; if (healF >= 1) { const n = Math.floor(healF); healF -= n; if (f.hp > 0 && f.hp < m) f.hp = Math.min(m, f.hp + n); } } if ((g as any).fxRegen) { healT += dt; const f = g.save.party[0], m = statOf(f, 'hp'); if (healT > 3) { healT = 0; if (f.hp < m) f.hp = Math.min(m, f.hp + Math.max(1, Math.round(m * 0.01))); } } };
HOOKS.tick = (g: Game, dt = 1 / 60) => { wearTick(g, dt); return tick?.(g, dt); };
(HOOKS.own = HOOKS.own || []).push(wearTick);   // things that only concern the player at this PC: they run for co-op guests too
const bt = HOOKS.brawlTick; let bT = 0;
HOOKS.brawlTick = (g: Game, b: any, dt: number) => { bt?.(g, b, dt); bT += dt; if (bT < 2) return; bT = 0; for (const q of b.bodies) if (q.side === 'ally' && q.effects.has('regen') && q.f.hp > 0 && q.state !== 'down' && q.f.hp < q.max) q.f.hp = Math.min(q.max, q.f.hp + Math.max(1, Math.round(q.max * 0.012))); };

// ------------------------------------------------------------------ where to get it
const TS = 'Second-Hand Tess', SO = 'Mr. Sole', FA = 'Fan shop guy';
SCRIPTS.ct_tess = async g => { await g.say(pick(['Everything here belonged to somebody. Nobody asks for it back. Mostly.', 'That hoodie\'s been wearing YOU, honey.', 'Try it on. If you look in the mirror and nod, it\'s yours.']), TS); const i = await g.ui.choose(['CLOTHES', 'PANTS AND SHORTS', 'SKINS (JUST THE LOOK)', 'BYE'], { cancel: 3, title: `YOU HAVE $${g.save.money}` }); if (i === 0) await g.shopGear(['puffer', 'bomber', 'suit', 'velvet', 'cowboy', 'bucket', 'phones', 'watch', 'goldchain', 'wallet', 'aviators', 'surgical'], TS); else if (i === 1) await g.shopGear(['jeans', 'ripped', 'cargos', 'joggers', 'plaids', 'chaps', 'hoops', 'cutoffs', 'boardies', 'utility'], TS); else if (i === 2) { if (!g.flag('skinHint')) { g.set('skinHint'); await g.say('A skin goes over whatever you\'re wearing. Your clothes still do their job underneath, they\'re just not in charge of how you look.', TS); } await g.shopGear(Object.keys(GEAR).filter(k => GEAR[k].slot === 'skin'), TS); } };
SCRIPTS.ct_soles = async g => { await g.say(pick(['Show me your shoes and I\'ll tell you your future. ...Oh. Oh no.', 'Fast, loud, soft or pointy. There are only four kinds of men.', 'The bunnies are not a joke. The bunnies are my best work.']), SO); await g.shopGear(['sneakers', 'volts', 'boots', 'cowboy', 'slippers', 'steel', 'moons'], SO); };
SCRIPTS.ct_merch = async g => { await g.say(pick(['Number 43. We only have number 43. He signed a contract, not the shirts.', 'Buy the cap. If they ever win, it\'ll be worth the same.']), FA); await g.shopGear(['jersey', 'hoops', 'joggers', 'cap43', 'sneakers', 'bucket'], FA); };
/** somebody who already has something to say also sells clothes */
const also = (id: string, name: string, line: string, opt: string, ids: string[]) => { const base = SCRIPTS[id]; SCRIPTS[id] = async (g, e) => { const i = await g.ask(line, ['TALK', opt, 'BYE'], name, 2); if (i === 0 && base) await base(g, e); else if (i === 1) await g.shopGear(ids, name); }; };
also('ct_captain', 'Captain Lou', 'You\'re not dressed for water. Nobody in this town is dressed for water.', 'RAIN GEAR', ['raincoat', 'boardies', 'boots', 'backpack']);
also('ct_foreman2', 'Foreman', 'You can\'t walk around here like that. Insurance. We don\'t have any, but still.', 'WORK CLOTHES', ['hivis', 'cargos', 'boots', 'backpack']);
also('ct_darlene', 'Darlene', 'Office is open. So\'s the lost and found.', 'LOST AND FOUND', ['robe', 'cutoffs', 'slippers', 'cap43']);
const hilda = SCRIPTS.hilda, HI = 'Hilda';
SCRIPTS.hilda = async (g, e) => {
  const has = (g.save.gearBag?.mail || 0) > 0 || g.save.party.some(f => f.gear?.outfit === 'mail'); if (!g.flag('dwarfDone') || has) return hilda(g, e);
  const i = await g.ask('Before you ask for anything small: I could make you a shirt. Four thousand rings. Eight star iron. You won\'t float, but you won\'t bleed.', ['DWARF MAIL (8 STAR IRON)', 'SOMETHING ELSE', 'BYE'], HI, 2); if (i === 1) return hilda(g, e); if (i !== 0) return;
  if ((g.save.bag.stariron || 0) < 8) { await g.say(`Eight. You have ${g.save.bag.stariron || 0}. I can count in the dark, you know.`, HI); return; }
  g.save.bag.stariron -= 8; for (let k = 0; k < 3; k++) { sfx.play('hit'); g.shakeT = 0.1; await g.wait(0.45); } const b = g.save.gearBag || (g.save.gearBag = {}); b.mail = 1; sfx.play('success'); g.ui.toast('GOT: DWARF MAIL'); await g.say('Wear it over nothing. It\'s not shy. (INVENTORY > GEAR.)', HI);
};
for (const [map, x, y, label, sub] of [['canal', 8, 7, 'Second-Hand Tess', 'Clothes. Puffers, bombers, one suit with a history.'], ['lantern', 24, 13, 'Mr. Sole', 'Shoes. Fast, loud, soft or pointy.'], ['stadium', 41, 4, 'Possum Fan Shop', 'Jerseys and caps. Only number 43.']] as [string, number, number, string, string][]) PLACES.push({ map, x, y, label, sub, cat: 'shop' } as any);
// test cheat: type W-A-R-D-R-O-B-E for one of everything
let typed = ''; addEventListener('keydown', ev => { if (ev.repeat || !/^Key[A-Z]$/.test(ev.code)) return; typed = (typed + ev.code.slice(3)).slice(-8); const g = (window as any).game as Game | undefined; if (typed !== 'WARDROBE' || !g || g.scene !== 'world' || g.busy || g.ui.active) return; typed = ''; const b = g.save.gearBag || (g.save.gearBag = {}); for (const id of Object.keys(GEAR)) if (!b[id]) b[id] = 1; g.ui.toast('ONE OF EVERYTHING. INVENTORY > GEAR'); sfx.play('success'); });
