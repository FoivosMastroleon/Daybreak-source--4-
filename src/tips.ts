// First-time tips: the first time you're near something, or something happens to you, a small card says what it's for.
// One at a time, never during a talk or a film, once each. Seen ones can be read again: Menu > Controls > Tips.
// And the card with the controller, the first time you stand up from the couch.
import { armOf } from './punch';
import { LW, LH, T, input } from './core';
import { Hi, UI_C, cutRect, wrapW } from './ui';
import type { Game } from './game';
import { HOOKS } from './story';
import { GEAR, statOf, skillPoints } from './data';
import { objSize } from './gfx';
import { PauseView } from './pause';
import { sfx } from './sfx';

export interface Tip { id: string; title: string; text: string; when: (g: Game, p: any) => boolean; where?: 'foot' | 'drive' | 'fight' }
const f = (g: Game, k: string) => g.flag(k), bag = (g: Game, k: string) => g.save.bag[k] || 0;
/** is one of these things within so many tiles? */
const near = (g: Game, p: any, ts: string[], d = 3) => g.world.def.objs.some(o => { if (!ts.includes(o.t) || (o as any).gone) return false; const z = objSize(o); return Math.abs(p.px + 8 - (o.x + z.w / 2) * T) < (d + z.w / 2) * T && Math.abs(p.py + 8 - (o.y + z.h / 2) * T) < (d + z.h / 2) * T; });
const ent = (g: Game, p: any, ok: (e: any) => boolean, d = 5) => (g.world.ents as any[]).some(e => !e.hidden && Math.hypot(e.px - p.px, e.py - p.py) < d * T && ok(e));
const out = (g: Game) => !g.world.def.indoor && !(g.world.def as any).dream;
/** seconds spent free on your feet outside, since the page was opened */
let walked = 0, fights = 0;

export const TIPS: Tip[] = [
  { id: 'map', title: 'Finding your way', text: 'The orange arrow shows where the story goes on. {map} opens the map: pick any pin on it and the arrow leads you there instead.', when: g => out(g) && walked > 4 },
  { id: 'move', title: 'Moving', text: 'Hold {run} to run, tap it to dodge. {jump} jumps, also onto benches, cars and low walls.', when: g => out(g) && walked > 22 },
  { id: 'goal', title: 'What was I doing?', text: '{goal} shows your objective again. Everything you\'ve taken on is in the menu, under Jobs.', when: g => out(g) && walked > 70 && !!f(g, 'obj') },
  { id: 'save', title: 'Saving', text: 'The game doesn\'t save by itself. {menu} opens the menu, and Save game is right there.', when: g => !g.coop && (f(g, 'playSecs') || 0) > 420 },
  { id: 'emotes', title: 'Emotes', text: '{EMOTE} for the wheel: wave, dance, sit, and worse. People answer.', when: (g, p) => out(g) && walked > 130 && ent(g, p, e => !!e.def, 5) },
  { id: 'bus', title: 'The bus', text: 'Walk up to the stop and press {use}. For a dollar and forty minutes it takes you to any part of the city.', when: (g, p) => !f(g, 'tookBus') && near(g, p, ['busstop'], 3) },
  { id: 'car', title: 'Cars', text: 'Press {use} next to a parked car or bike to get in. Cars with a driver work too. He won\'t like it.', when: (g, p) => !f(g, 'driveTut') && f(g, 'metGiorgio') && (g.world.vehicles as any[]).some(v => !v.ai && Math.hypot(v.x - p.px - 8, v.y - p.py - 8) < 34) },
  { id: 'bench', title: 'A seat', text: 'Press {use} to sit down. As long as you sit, your HP comes back. It works on couches too.', when: (g, p) => g.save.party[0].hp < statOf(g.save.party[0], 'hp') * 0.9 && near(g, p, ['bench', 'sofa', 'beanbag'], 2.2) },
  { id: 'hurt', title: 'You\'re hurt', text: '{eat}: you eat something from your bag, right where you stand. In a fight it\'s {crew}. Your bed at home heals the whole crew for free.', when: g => g.save.party[0].hp < statOf(g.save.party[0], 'hp') * 0.45 },
  { id: 'arts', title: 'Not only for fights', text: 'What you\'re holding works on the street too. {art1} for the small trick, {art2} for the big one. People will have opinions.', when: g => !!armOf(g)?.w.arts && !g.world.def.indoor && walked > 5 },
  { id: 'bed', title: 'Your bed', text: 'Sleeping heals everybody, calms the police and moves the clock. Handy when a shop is still closed.', when: (g, p) => g.save.map === 'home' && !!f(g, 'metGiorgio') && near(g, p, ['bed'], 2.5) },
  { id: 'vending', title: 'Vending machines', text: 'Cheap food and drinks, open all night. Use them on the spot or keep them for a fight.', when: (g, p) => near(g, p, ['vending'], 2.5) },
  { id: 'ladder', title: 'Up on the roofs', text: 'Walk into a ladder and keep pushing to climb. Let go and you hang on, push down to go back. There are stashes up there, new ones every day, and nobody looks up.', when: (g, p) => !f(g, 'ladderHint') && !(p.z > 2) && near(g, p, ['ladder'], 2.2) },
  { id: 'chair', title: 'Anything is a weapon', text: 'Press {use} to pick up a chair, {hit} to swing it. It lasts about three heads.', when: (g, p) => !f(g, 'chairTip') && f(g, 'metGiorgio') && (((g.world as any).loose || []) as any[]).some(c => !c.gone && !c.held && Math.hypot(c.x - p.px - 8, c.y - p.py - 8) < 26) },
  { id: 'jobs', title: 'Somebody needs a hand', text: 'A blue marker over somebody\'s head means work. Talk to them. Side jobs pay money, gear and respect.', when: (g, p) => { const L: string[] = HOOKS.giverIds ? HOOKS.giverIds(g) : []; return L.length > 0 && ent(g, p, e => L.includes(e.id), 6); } },
  { id: 'seller', title: 'Gear', text: 'The Seller has weapons and clothes. They change how hard you hit and how much you can take, so look at the numbers.', when: (g, p) => ent(g, p, e => e.def?.script === 'seller', 4) },
  { id: 'gear', title: 'Something new to wear', text: 'You\'re carrying gear you haven\'t put on. {items}, then the second list, then choose it.', when: g => { const on = new Set(g.save.party.flatMap(q => Object.values(q.gear || {}))); return Object.keys(g.save.bag).some(k => bag(g, k) > 0 && GEAR[k] && !on.has(k)); } },
  { id: 'skill', title: 'A skill point', text: 'Spend it in the menu, under Crew, then Skills. You get another one every five levels.', when: g => skillPoints(g.save.party[0]) > 0 },
  { id: 'crew', title: 'Your crew', text: 'They stay out of a fight until you call them with {crew} (when you\'re hurt it feeds you first); hold it to choose who comes or who goes home. In the menu, under Crew, you decide who walks with you.', when: g => g.save.party.length > 1 && !g.busy },
  { id: 'witness', title: 'Somebody is calling the police', text: 'The one with the ! over his head. Stop him before the call goes through, or be somewhere else when they come.', when: (g, p) => ent(g, p, e => e.callT > 0 && e.def?.ped !== undefined, 10) },
  { id: 'wanted', title: 'The police want a word', text: 'They search inside the circle on the small map. Leave it and stay out of sight, or hide in a dumpster, until the stars go out. If they catch you, you can pay.', when: g => g.wanted >= 1 && out(g) },
  { id: 'crystal', title: 'Star iron, moonglass, dreamglass', text: 'Don\'t sell it. Gladys Scrap at the Rustworks hammers it into your weapons and clothes, and they learn new tricks.', when: g => !f(g, 'enchTip') && bag(g, 'stariron') + bag(g, 'moonglass') + bag(g, 'dreamglass') > 0 && !(g.world.def as any).dream },
  { id: 'respect', title: 'Respect', text: 'People remember what you do. The menu, under Respect, shows what each rank opens up.', when: g => (g.save.respect || 0) >= 8 && walked > 40 },
  { id: 'exit', title: 'Driving between areas', text: 'Roads with a green gate lead to the next part of the city. Just keep driving.', where: 'drive', when: g => out(g) && (g as any).driveSecs > 12 },
  { id: 'friends', title: 'Playing together', text: 'You don\'t have to stay in the same area. {drop} in the bag puts one thing on the ground, so a friend can pick it up.', when: g => !!g.coop && walked > 45 },
  { id: 'special', title: 'The bar is full', text: 'Your next {hit} is your special. It hits everybody around you.', where: 'fight', when: g => { const b = (g.brawl as any)?.bodies?.find((q: any) => q.ctl === 'p1'); return !!b && b.meter >= 100 && b.f.hp > 0; } },
  { id: 'grab', title: 'Grab and throw', text: '{grab} grabs somebody close to you. {hit} for a knee, {grab} again to throw him at his friends.', where: 'fight', when: () => fights >= 3 },
  { id: 'guard', title: 'He has his hands up', text: 'Punches do nothing to a raised guard. Keep at it until it breaks, hit him from behind, {grab} him, or jump and kick.', where: 'fight', when: g => !!(g.brawl as any)?.bodies?.some((q: any) => q.side === 'foe' && q.state === 'guard') },
  { id: 'boss', title: 'Big ones hit back', text: 'Wait for the swing, dodge it, then hit: after a miss he is wide open. When a ring appears around him, get away.', where: 'fight', when: g => !!(g.brawl as any)?.bodies?.some((q: any) => q.side === 'foe' && (g.brawl as any).heavy?.(q)) },
  { id: 'lock', title: 'Lock on', text: '{lock} keeps you facing one of them, wherever you step. Good against the big ones.', where: 'fight', when: () => fights >= 5 },
];

/** the one on the screen */
let on: { tip: Tip; t: number; dur: number } | null = null, rest = 3, look = 0, inFight = false;
const line = (t: string) => wrapW(t, 104, 's', 600);
function show(g: Game, t: Tip) { g.set('tip_' + t.id); on = { tip: t, t: 0, dur: 4 + line(t.text).join(' ').length * 0.052 }; sfx.play('tick'); }
HOOKS.tips = (g: Game, dt: number) => {
  if (g.scene === 'title') { on = null; walked = 0; fights = 0; rest = 3; return; } const p = g.player as any, fight = g.scene === 'brawl', drive = !!g.drive;
  if (fight && !inFight) { fights = Math.max(fights + 1, (f(g, 'fights') || 0)); } inFight = fight; (g as any).driveSecs = drive ? ((g as any).driveSecs || 0) + dt : 0;
  if (g.pause || g.cine || g.ui.active || (g as any).loading || (g as any).card || g.ui.banner) return;   // it waits, it doesn't run out while you read something else
  if (on) { on.t += dt; if (on.t > on.dur) { on = null; rest = 7; } return; }
  const free = !g.busy && g.fade < 0.05 && !p.hidden && !g.hiding;
  if (g.coop && !g.coop.host && !g.flag('tip_card') && free && !fight && !drive && !(window as any).__noTips) { g.set('tip_card'); g.busy = true; void controlsCard(g).finally(() => { g.busy = false; }); return; }   // online: the host saw it in the first scene, a friend gets his own when he comes in
  if (free && !fight && !drive && out(g)) walked += dt; rest -= dt; if (rest > 0 || !(free || fight) || g.ui.toasts.length > 1 || (window as any).__noTips) return;
  look -= dt; if (look > 0) return; look = 0.35; const where = fight ? 'fight' : drive ? 'drive' : 'foot'; if (fight && ((g.brawl as any).banner > 0 || (g.brawl as any).endT >= 0)) return;
  for (const t of TIPS) if ((t.where || 'foot') === where && !g.flag('tip_' + t.id)) { let y = false; try { y = t.when(g, p); } catch { /* not now */ } if (y) { show(g, t); return; } }
};
export const seenTips = (g: Game) => TIPS.filter(t => g.flag('tip_' + t.id));

// ------------------------------------------------------------------ the controls, once, at the start
interface Card { pv: PauseView; t: number; kb: boolean }
export async function controlsCard(g: Game) {
  g.set('tip_card');
  const pv = new PauseView(g, 'controls'); const c: Card = { pv, t: 0, kb: false }; (g as any).card = c; pv.page = 0;
  await g.play(dt => { c.t += dt; if (c.t < 0.4) return undefined; if (input.hit('x')) { c.kb = !c.kb; sfx.play('move'); } return input.hit('a') || input.hit('start') || input.hit('jump') ? true : undefined; }); sfx.play('select'); (g as any).card = null;
}
HOOKS.controlsCard = controlsCard; HOOKS.seenTips = seenTips;

const ovP = HOOKS.overlay;
HOOKS.overlay = (g: Game, hi: Hi) => {
  ovP?.(g, hi); const c = (g as any).card as Card | null;
  if (c) { hi.cmds.length = 0; hi.vec(q => { q.fillStyle = `rgba(10,12,14,${0.96 * Math.min(1, c.t * 5)})`; q.fillRect(0, 0, LW, LH); }); hi.narrow(() => c.pv.card(hi, c.kb)); return; }
  if (!on || g.pause || g.cine || g.ui.active || (g as any).loading || g.fade > 0.3 || g.scene === 'title') return;
  const L = line(on.tip.text), k = Math.max(0, Math.min(1, on.t * 4, (on.dur - on.t) * 4)), e = 1 - Math.pow(1 - k, 3), w = 116, h = 13.5 + L.length * 6.3, x = 6 - (1 - e) * (w + 8), y = g.scene === 'brawl' ? 40 : 46;
  hi.vec(q => { q.globalAlpha = Math.min(1, k * 1.2); cutRect(q, x, y, w, h, 4); const gr = q.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(24,29,35,0.94)'); gr.addColorStop(1, 'rgba(11,13,16,0.94)'); q.fillStyle = gr; q.fill(); q.fillStyle = 'rgba(243,238,226,0.16)'; q.fillRect(x, y, w - 4, 0.35); q.fillStyle = '#64b9c6'; q.fillRect(x, y, 1.5, h); });
  hi.text(x + 6.5, y + 3, on.tip.title, UI_C.cyan, 'n', 'left', undefined, w - 12, 800); L.forEach((t, i) => hi.text(x + 6.5, y + 11 + i * 6.3, t, UI_C.text, 's', 'left', undefined, undefined, 600));
};
(window as any).__tips = { TIPS, seenTips, get on() { return on; }, reset: () => { on = null; rest = 0; look = 0; }, set walked(v: number) { walked = v; }, set fights(v: number) { fights = v; }, controlsCard };
