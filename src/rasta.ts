// RASTAMAN (his name is Desmond Clarke, a retired botanist; everybody stopped using it in 1994), one beach, one plant called
// Auntie, and THE LONG ROLL: three golden leaves to bring back from a vape company, one night of rolling, and the Giant Blunt.
import { HOOKS, SCRIPTS } from './story';
import { JOBS, jobState, startJob, finishJob, L } from './story3';
import { LOOKS, ARCH, GEAR, WEAPONS } from './data';
import { later } from './together';
import { PEOPLE } from './people';
import { OBJ } from './gfx';
import { FOOT } from './shapes';
import { sfx } from './sfx';
import type { Game } from './game';
import type { MapDef } from './maps';

export const RA = 'Rastaman', ME = 'MARS', f = (g: Game, k: string) => g.flag(k), pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
export const reg = (t: string, w: number, h: number, solid: boolean, c: string, foot?: (o: any, W: number, H: number) => [number, number, number, number][]) => { (OBJ as any)[t] = { w, h, solid, draw: (g: any, x: number, y: number) => { g.fillStyle = c; g.fillRect(x + 2, y + 3, w * 16 - 4, h * 16 - 5); } }; if (foot) (FOOT as any)[t] = foot; };
reg('auntie', 1, 1, true, '#3a8a34', () => [[2.4, 2.4, 13.6, 13.6]]); reg('goldleaf', 1, 1, false, '#f0b428');
/** nearest free tile to (x, y): solid ground, nothing standing on it or right next to it, nobody there */
export function clear(m: MapDef, x: number, y: number, room = 1): { x: number; y: number } {
  const ok = (a: number, b: number) => { if (a < 1 || b < 1 || a >= m.w - 1 || b >= m.h - 1 || !'.,"dspn'.includes(m.ground[b][a])) return false; if (m.blds.some(q => a >= q.x - 1 && a <= q.x + q.w && b >= q.y - 1 && b <= q.y + q.h) || m.npcs.some(n => Math.abs(n.x - a) < 2 && Math.abs(n.y - b) < 2) || m.warps.some(w => Math.abs(w.x - a) < 3 && Math.abs(w.y - b) < 3)) return false; return !m.objs.some(o => { const z = (OBJ as any)[o.t] || { w: 1, h: 1 }, w = (o as any).w || z.w, h = (o as any).h || z.h; return a >= o.x - room && a < o.x + w + room && b >= o.y - room && b < o.y + h + room; }); };
  for (let r = 0; r < 16; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && ok(x + i, y + j)) return { x: x + i, y: y + j }; return { x, y };
}
/** where something with this id stands now (streets were widened after it was put there) */
export const at = (g: Game, map: string, id: string) => { const m = g.maps[map] as any, q = m?.objs.find((o: any) => o.id === id) || m?.npcs.find((n: any) => n.id === id); return q ? { map, x: q.x, y: q.y } : null; };
/** put a weapon in his hand; what he had goes back in the bag */
export function wield(g: Game, id: string) { const q = g.save.party[0] as any, b = (g.save.gearBag || (g.save.gearBag = {})) as Record<string, number>; if (!(b[id] > 0)) return; q.gear = q.gear || {}; const old = q.gear.weapon; if (old && GEAR[old]) b[old] = (b[old] || 0) + 1; b[id]--; q.gear.weapon = id; }

HOOKS.handed = (g: Game, id: string) => { if (WEAPONS[id]?.arts) later(g, async () => { if (!((g.save.gearBag?.[id] || 0) > 0)) return; if (await g.ask(`${GEAR[id].name}. This one's yours, everybody got one. In your hand, or in the bag?`, ['HOLD IT', 'IN THE BAG'], undefined, 1) === 0) { wield(g, id); sfx.play('start'); } }); };

// ------------------------------------------------------------------ who's who
Object.assign(LOOKS, {
  rastaman: { skin: '#6e4629', hair: '#2a1d15', style: 'long', shirt: '#f0e2c0', jacket: '#4f6a3c', pants: '#a08a5c', shoes: '#7a5230', beard: true, x3: { hairStyle: 'locs', hair: '#2e211a', beard: '#4a3c32', longBeard: false, cap: { color: '#2c8a42', tam: true }, height: 1.06, bulk: 1.0, lids: 0.42, brows: 0.02, mouth: 'smile', nose: 1.2, iris: '#3a2412', top: { kind: 'jacket', color: '#4f6a3c', inner: '#f0e2c0' } } },
  vaper: { skin: '#eec4a0', hair: '#c8a050', style: 'cap', cap: '#dfe8f4', shirt: '#8ad8f4', pants: '#3a4660', shoes: '#ffffff', x3: { top: { kind: 'zip', color: '#8ad8f4', trim: '#ffffff', zip: '#ffffff', back: ['CLOUD', 'NINE'], ink: '#ffffff' }, glasses: '#ffffff' } },
  nimbus: { skin: '#f0c8a8', hair: '#e8d8a0', style: 'short', shirt: '#ffffff', jacket: '#dff0fa', pants: '#dff0fa', shoes: '#ffffff', x3: { mouth: 'smile', jaw: 0.8, height: 1.08, bulk: 1.15, glasses: '#8ad8f4', top: { kind: 'jacket', color: '#dff0fa', inner: '#8ad8f4' } } },
} as any);
ARCH.rastaman = { name: 'RASTAMAN', type: 'STREET', base: { hp: 74, atk: 62, def: 64, spd: 52 }, xp: 60, learn: [[1, 'punch']], look: LOOKS.rastaman, recruit: 0, weapon: 'club', ai: 'melee' } as any;
ARCH.vaper = { name: 'BRAND AMBASSADOR', type: 'BRAINS', base: { hp: 46, atk: 50, def: 44, spd: 62 }, xp: 46, learn: [[1, 'spray']], look: LOOKS.vaper, recruit: 0, weapon: 'spray', ai: 'throw' } as any;
ARCH.nimbus = { name: 'BRAD NIMBUS', type: 'BRAINS', base: { hp: 68, atk: 66, def: 58, spd: 66 }, xp: 150, learn: [[1, 'punch']], look: LOOKS.nimbus, recruit: 0, weapon: 'taser', ai: 'melee', boss: 2.4 } as any;
PEOPLE.push({ key: 'rastaman', name: 'RASTAMAN', look: 'rastaman', role: 'Botanist, retired. Mercy Harbor beach.', color: '#2c8a42', names: ['RASTAMAN'], traits: [
  'Desmond Clarke, sixty-three. Thirty years in the university greenhouse. The city calls him Rastaman, and he has decided that\'s a promotion.',
  'Has one plant. Her name is Auntie, she\'s eleven, and she has opinions about bass.',
  'Never hurries. He once missed a boat by two days and says the boat was early.',
  'Reads weather, soil, and people, in that order of difficulty.'] },
{ key: 'nimbus', name: 'BRAD NIMBUS', look: 'nimbus', role: 'Founder, CloudNine Vapes. Disruptor of air.', color: '#8ad8f4', names: ['BRAD NIMBUS'], had: g => !!g.flag('raMet9'), traits: [
  'Sells steam with a subscription.', 'Has patented a smell, two colors, and the word "ahh".', 'Smiles with all his teeth and none of his eyes.'] });

// ------------------------------------------------------------------ the places
const HB = 'harbor', RACK: { id: string; map: string; x: number; y: number; guard?: { id: string; flag: string; team: [string, number][]; intro: string; lose: string; after: string } }[] = [
  { id: 'gl1', map: 'panorama', x: 34, y: 22, guard: { id: 'raG1', flag: 'beatRa1', team: [['vaper', 7], ['vaper', 7]], intro: 'Hi! Welcome to the CloudNine Leaf Experience! This leaf is now a registered shape. Would you like to subscribe to it?', lose: 'I\'m on COMMISSION!', after: 'I used to be a lifeguard. I SAVED people.' } },
  { id: 'gl2', map: 'hollow', x: 30, y: 9, guard: { id: 'raG2', flag: 'beatRa2', team: [['vaper', 8], ['vaper', 8], ['thug', 8]], intro: 'Stop right there! Do you have a wristband? It\'s a leaf, sir, but it\'s a LEAF WITH A WRISTBAND.', lose: 'You\'ll get such a bad review!', after: 'Between us? They pay me in flavors.' } },
  { id: 'gl3', map: 'mountain', x: 14, y: 43 },
];
const cPrev = HOOKS.cityMaps;
HOOKS.cityMaps = (maps: Record<string, MapDef>) => {
  cPrev?.(maps); const H = maps[HB]; if (!H) return;
const p = clear(H, 5, 12, 0); H.npcs.push({ id: 'rastaman', x: p.x, y: p.y, dir: 'down', look: 'rastaman', name: RA, script: 'rastaman' } as any); const a = clear(H, p.x - 2, p.y, 0); H.objs.push({ t: 'auntie', x: a.x, y: a.y, id: 'auntie' } as any); const s = clear(H, a.x - 1, a.y + 1, 0); H.objs.push({ t: 'speaker', x: s.x, y: s.y } as any);
  [['raB0', 'nimbus', 'Brad Nimbus', 3, 1], ['raB1', 'vaper', 'Brand ambassador', 4, 0], ['raB2', 'vaper', 'Brand ambassador', 4, 2]].forEach(([id, look, name, dx, dy]) => H.npcs.push({ id, x: p.x + (dx as number), y: p.y + (dy as number), dir: 'left', look, name, script: 'raNimbus', showIf: 'raBoss', hideIf: 'raDone' } as any));
  for (const r of RACK) { const m = maps[r.map]; if (!m) continue; const q = clear(m, r.x, r.y, 1); m.objs.push({ t: 'goldleaf', x: q.x, y: q.y, id: r.id, gone: true } as any); if (r.guard) { const e = clear(m, q.x + 2, q.y, 0); m.npcs.push({ id: r.guard.id, x: e.x, y: e.y, dir: 'left', look: 'vaper', name: 'Brand ambassador', showIf: 'raGo', hideIf: 'raDone', trainer: { name: 'CLOUDNINE VAPES', range: 3, team: r.guard.team, flag: r.guard.flag, money: 60, intro: r.guard.intro, lose: r.guard.lose, after: r.guard.after } } as any); } }
};

// ------------------------------------------------------------------ the job
const got = (g: Game) => RACK.filter(r => f(g, 'ra_' + r.id)).length;
JOBS.push({ id: 'bigroll', title: 'The Long Roll', giver: 'rastaman', where: 'Rastaman, on the beach at Mercy Harbor, next to a very large plant', avail: (g: Game) => !!f(g, 'ch2Start'),
  line: (g: Game) => got(g) < 3 ? `Bring back Auntie's golden leaves (${got(g)}/3): ${RACK.filter(r => !f(g, 'ra_' + r.id)).map(r => ({ gl1: 'Skyline Park', gl2: 'Hollow Pines', gl3: 'Mount Mercy' } as any)[r.id]).join(', ')}.` : f(g, 'raBoss') ? 'Deal with Brad Nimbus on the beach at Mercy Harbor.' : 'Take the three leaves back to Rastaman at Mercy Harbor.',
  target: (g: Game) => { const l = RACK.filter(r => !f(g, 'ra_' + r.id)), r = l.find(q => q.map === g.save.map) || l[0]; return r ? at(g, r.map, r.id) : at(g, HB, 'rastaman'); } } as any);
HOOKS.jobsTotal = JOBS.length;

SCRIPTS.obj_auntie = async g => { await g.say(f(g, 'raDone') ? '(Auntie. She\'s already growing the leaf back. It\'s going to be bigger, out of spite.)' : pick(['(A plant taller than you, in a barrel. There\'s a sign: "AUNTIE. BORN 2015. PLEASE SPEAK TO HER NORMALLY.")', '(The leaves turn a little when you walk past. It\'s the wind. You look for the wind.)'])); };
SCRIPTS.obj_goldleaf = async g => {
  const o = g.lastObj as any; if (o.gone || !f(g, 'raGo')) return; const r = RACK.find(q => q.id === o.id)!;
  if (r.guard && !f(g, r.guard.flag)) { const e = g.world.ents.find(q => q.id === r.guard!.id && !q.hidden); if (e) { await g.trainerEncounter(e); if (!f(g, r.guard.flag)) return; } }
  if (r.id === 'gl3') { await g.say('(A fox is sitting under the leaf. It looks like it has been explaining something to it.)'); await g.say('(It lets you take it. It wants you to know that it LETS you.)'); }
  o.gone = true; g.set('ra_' + r.id); sfx.play('success'); g.ui.toast(`GOLDEN LEAF ${got(g)}/3`); if (got(g) >= 3) await g.say('(All three. They\'re warm, like something that\'s been in a pocket for eleven years.)');
};
const TALK = ['People ask me the meaning of life. I tell them: drainage.', 'My mother wanted a doctor. I have a doctorate. She said, "In LEAVES, Desmond."', 'You know what a hurry is? It\'s being late for your own life.', 'The sea comes in, the sea goes out. Forty years I\'ve been watching. I still don\'t know what it forgot here.', 'Big Gus came by once and asked if I was selling. I gave him a chair and a mango. He cried for an hour. Nice man, underneath.'];
SCRIPTS.rastaman = async g => {
  const st = jobState(g, 'bigroll');
  if (f(g, 'raDone')) {
    const i = await g.ask(pick(['Mars. Sit. The tide\'s doing the good part.', 'How is she swinging? Don\'t grip so tight. Nobody\'s going to take her from you.', 'Auntie says hello. She doesn\'t say it to everybody.']), ['BREATHE WITH ME (HEAL)', 'HOW DOES IT WORK AGAIN?', 'JUST TALK', 'BYE'], RA, 3);
    if (i === 0) { await g.say('In. Hold it. Now give it back to the sea. She\'ll know what to do with it.', RA); g.heal(); sfx.play('success'); g.ui.toast('CREW HEALED'); }
    else if (i === 1) { await g.say('She swings like a bat. {art1}: the leaves. They cut a little and they stick, so nobody runs very fast afterwards.', RA); await g.say('{art2}: you breathe out. Whoever stands in the cloud gets tired, dizzy, and very honest with himself. It goes on after they step out.', RA); if ((g.save.gearBag?.bigblunt || 0) > 0 && await g.ask('She\'s in your bag. That\'s no place for a lady.', ['TAKE HER OUT', 'LATER'], RA, 1) === 0) { wield(g, 'bigblunt'); g.ui.toast('YOU\'RE HOLDING THE GIANT BLUNT'); } }
    else if (i === 2) await g.say(pick(TALK), RA); return;
  }
  if (!f(g, 'ch2Start')) { await g.say(pick(['Good morning. Or good evening. I took the clock off the wall and things improved.', 'You\'re standing in Auntie\'s light. Half a step. There. Now everybody\'s happy.']), RA); return; }
  if (!st) {
    await g.say('(A man in a tall knitted hat is reading a newspaper to a plant. It\'s last week\'s. The plant doesn\'t seem to mind.)'); await g.say('...and rain on Thursday. You\'ll like that. Ah. We have a visitor.', RA); await g.say('Do you always read to it?', ME);
    await g.say('To HER. Auntie. Eleven years old. And they call me Rastaman. My name is Desmond Clarke, I have a doctorate in botany. I stopped correcting people in 1994. You get so much time back.', RA);
    await g.say('Once, in her whole life, a plant like this makes three golden leaves. I\'ve been waiting for them since she was as tall as a cup. I hung them up to dry in three quiet places. High, sunny, no traffic.', RA); await g.say('And?', ME);
    await g.say('And a company found them. CloudNine. They sell steam to children in the shape of adults. They put a man with a lanyard next to each leaf and called it an EXPERIENCE.', RA); await g.say('What\'s so special about three leaves?', ME);
    await g.say('Nothing. That\'s what I like about them. But rolled together, in the right hands, on the right night... Bring them back and I\'ll show you. It isn\'t for smoking, you understand. It\'s for MEANING it.', RA);
    if (await g.ask('Skyline Park, Hollow Pines, and up on Mount Mercy. Will you go?', ['I\'LL GET THEM', 'NOT TODAY'], RA, 1) !== 0) { await g.say('No hurry. I\'ve done eleven years. I can do a Thursday.', RA); return; }
    startJob(g, 'bigroll'); g.set('raGo'); g.refreshNpcs(); await g.say('Walk, don\'t run. Well, run if they run. And talk to them nicely. The leaves. Not the lanyards.', RA); return;
  }
  if (got(g) < 3) { await g.say(`${got(g)} of three. ${pick(['The one on the mountain is with a friend of mine. Small, red, thinks he owns it.', 'If somebody offers you a subscription, that\'s the enemy.', 'Auntie\'s worried. She doesn\'t show it. Look at that stem.'])}`, RA); return; }
  if (!f(g, 'raBoss')) {
    await g.say('You found them. Put them here, on the paper. Gently, they\'ve had a week.', RA); await g.say('(He looks at the three leaves for a long time. Then he takes off his hat, which takes a while.)'); await g.say('I need a big sheet. The sail from the boat I came on. I kept it. I didn\'t know why. Now I know why.', RA);
    await g.fadeTo(1); sfx.play('whisper'); await g.wait(1.2); await g.say('(He rolls all night. He doesn\'t say a word, except to Auntie. The tide comes in to look, and goes out again.)'); g.save.time = Math.floor(g.save.time / 1440) * 1440 + 1440 + 6.6 * 60; g.set('raBoss'); g.refreshNpcs(); await g.fadeTo(0); await g.wait(0.5);
    await g.say('(In the morning it\'s lying on the sand. It\'s as long as a guitar. A seagull is saluting it.)');
  }
  await fightNimbus(g);
};
SCRIPTS.raNimbus = async g => { await fightNimbus(g); };
async function fightNimbus(g: Game) {
  const e = (id: string) => g.world.ents.find(q => q.id === id && !q.hidden) as any; g.set('raMet9');
  if (!f(g, 'raMet8')) {
    g.set('raMet8'); await g.say('Wow. WOW. Is that artisanal? I\'m getting artisanal.', 'Brad Nimbus'); await g.say('And you are?', RA); await g.say('Brad. Nimbus. CloudNine. I\'m not here to TAKE it, I\'m here to SCALE it. Picture that, but forty thousand of them. Small. Plastic. Blueberry.', 'Brad Nimbus');
    await g.say('It took eleven years.', RA); await g.say('And we LOVE that story. We\'ll put it on the box. Smaller box, so, shorter story.', 'Brad Nimbus'); await g.say('Mars. I\'m a man of peace. I\'ve been a man of peace for sixty-three years.', RA); await g.say('...But?', ME); await g.say('But he said blueberry.', RA);
  } else await g.say('Still here! Great energy. Let\'s circle back to me taking it.', 'Brad Nimbus');
  const r = await g.startBattle([['nimbus', L(g) + 1], ['vaper', L(g)], ['vaper', L(g)]], 'BRAD NIMBUS', 200, [e('raB0'), e('raB1'), e('raB2')].filter(Boolean), { allies: [['rastaman', L(g) + 1]] }); if (r !== 'win') return;
  g.set('raDone'); g.refreshNpcs(); await g.say('You can\'t beat a cloud! I\'ll just... condense somewhere else!', 'Brad Nimbus'); await g.say('(He leaves in his company car. It\'s a scooter. It smells of mango, legally.)'); await g.say('I haven\'t hit anybody since the faculty meeting of 1988. I\'d forgotten how it clears the sinuses.', RA);
  await g.say('Here. She\'s yours. I\'m too old to carry a thing like this, and Auntie likes you.', RA); (HOOKS as any).give?.(g, g.npc('rastaman'), g.player, 'smoke'); await g.wait(0.8); await finishJob(g, 'bigroll', 0, 'bigblunt', 6);
  await g.say('She hits like a fence post. In a fight, {art1} throws the leaves, {art2} blows the smoke. Whoever breathes it gets dizzy and loses heart, slowly. Slowly is the best way to lose anything.', RA);
  if (await g.ask('Hold her?', ['TAKE HER IN HAND', 'IN THE BAG FOR NOW'], RA, 1) === 0) { wield(g, 'bigblunt'); sfx.play('start'); g.ui.toast('YOU\'RE HOLDING THE GIANT BLUNT'); } await g.say('And don\'t light the other end. People always want to light the other end.', RA);
}

// the leaves are only there while somebody is looking for them
const tick = (g: Game) => { if (!RACK.some(r => r.map === g.save.map)) return; for (const o of g.world.def.objs as any[]) if (o.t === 'goldleaf') o.gone = !f(g, 'raGo') || !!f(g, 'ra_' + o.id); };
const tkPrev = HOOKS.tick; HOOKS.tick = (g: Game, dt = 1 / 60) => { tick(g); return tkPrev ? tkPrev(g, dt) : undefined; };
(HOOKS.own = HOOKS.own || []).push(tick);
(window as any).__rasta = { RACK, at, clear };
