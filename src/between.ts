// The days between the chapters. The next chapter never starts right away: something small has to happen first
// (a bus ride, a rooftop, a man who isn't there...), then a quiet stretch, and then the phone rings the next morning.
import { T } from './core';
import { SCRIPTS, HOOKS, Script } from './story';
import { LOOKS, ITEMS } from './data';
import { PEOPLE } from './people';
import { RANKS, rank } from './respect';
import { add, bench } from './schedule';
import { makeEnt, Ent } from './world';
import { playChapterFilm } from './intro';
import { respect } from './story3';
import { RM } from './widen';
import { sfx } from './sfx';
import { LUNCH } from './dressing';
import type { Game } from './game';
import type { Look } from './sprites';

const ME = 'MARS';
const f = (g: Game, k: string) => g.flag(k) as any;
const pick = <Q>(a: Q[]) => a[Math.floor(Math.random() * a.length)];
const sms = (g: Game, who: string, text: string) => g.say(`"${text}"`, `${who} (SMS)`);
const buzz = (g: Game) => g.say('*BZZZT*');
/** online the group counts: anybody's respect, and what everybody who is here carries together */
const glassN = (g: Game) => [g.save.bag, ...(g.coop?.pockets().map(q => q.bag) || [])].reduce((n, b) => n + (b.moonglass || 0) + (b.dreamglass || 0), 0);
const standing = (g: Game) => Math.max(g.save.respect || 0, ...(g.coop ? Object.values(g.coop.s.camp.players).map(p => p.respect || 0) : []));
const onRoof = (g: Game) => (g.player.z || 0) > 2.5 && !g.player.moving && !g.world.def.indoor;

/** nothing going on: no chase, no police, no trip, no car, nobody talking */
const calm = (g: Game) => g.scene === 'world' && !g.drive && !g.watch && !g.chase && g.wanted < 1 && !f(g, 'trip') && !f(g, 'glassTrip') && !g.hiding && g.drugT.lsd <= 0 && !(g.world.def as any).dream;

// ------------------------------------------------------------------ the phone rings in the morning
const CALLS: Record<string, [film: number, script: string]> = { ch2: [1, 'ch2Intro'], ch3: [2, 'ch3Intro'], ch4: [3, 'ch4Intro'], ch5: [4, 'ch5Intro'], ch6: [5, 'ch6Intro'], ch7: [6, 'ch7Intro'] };
const QUIET = ['Quiet day. Sleep, or do what you like: the phone will ring in the morning.', 'Nothing to do until morning. Sleep, or enjoy it while it lasts.', 'A quiet stretch. Jobs, dealers, rooftops, sleep. Somebody will call in the morning.'];
/** the chapter is over: nothing more happens until the next morning */
function rest(g: Game, id: string, justSlept = false) {
  const day = Math.floor(g.save.time / 1440), h = g.hour;
  g.set('call', id); g.set('callAt', justSlept && h >= 6 && h < 13 ? g.save.time : (h < 6 ? day : day + 1) * 1440 + 9 * 60 + 5);
  if (!justSlept) g.objective(QUIET[Math.max(0, Object.keys(CALLS).indexOf(id)) % QUIET.length]);
}
HOOKS.restWake = async (g: Game) => {
  const slept = (g as any).slept as number;
  if (f(g, 'o1Ray') && f(g, 'tookBus') && !f(g, 'o1Done') && !f(g, 'ch2Start')) {
    if (slept === 0) { await g.say('(Two hours. That was a nap, not a night. You can still see Ray\'s face.)'); return; }
    g.set('o1Done'); await g.say('(You dreamed. A stupid dream, about a bus that was also your teacher. You have never been so glad to have a stupid dream.)'); rest(g, 'ch2', true); return;
  }
  if (f(g, 'call') && slept === 1) g.set('callAt', Math.min(f(g, 'callAt') || 0, g.save.time));
};

// ------------------------------------------------------------------ the empties: people Glass has been taken from
const EL: Record<string, Look> = {
  ray: { skin: '#cbb8a8', hair: '#5a4a3a', style: 'short', shirt: '#7a8a92', jacket: '#5a646c', pants: '#4a4e58', shoes: '#3a3a3a', beard: true } as any,
  wilson: { skin: '#cdbcb0', hair: '#b8b8b8', style: 'short', shirt: '#8a8a84', jacket: '#6a665e', pants: '#4a4844', shoes: '#2e2a26', glasses: true } as any,
  mrswilson: { skin: '#d2c0b6', hair: '#d0ccc8', style: 'curly', shirt: '#8e868c', pants: '#565058', shoes: '#3a343a' } as any,
  inspector: { skin: '#cab6a6', hair: '#4a4038', style: 'side', shirt: '#c8ccd0', jacket: '#5c6470', pants: '#444a54', shoes: '#26262a', glasses: true } as any,
  hatman: { skin: '#b8a8d0', hair: '#e8e4f4', style: 'cap', cap: '#3a2466', tophat: true, shirt: '#f0e4c8', jacket: '#5a3a9a', pants: '#2a2040', shoes: '#14101e', mustache: true } as any,
};
Object.assign(LOOKS, EL);
const BLANK = ['...', 'It\'s nice here. I think. It\'s here.', 'Somebody asked me something. Was it you?', 'I had a list. The list is fine. I just don\'t want anything on it.', '(They look at you the way you look at a wall.)', 'Do you know what I used to like?'];
const awake = (g: Game) => f(g, 'endingSmash') || f(g, 'endingGive');
function empty(id: string, name: string, b: [string, number], showIf: string, back: string[], why: string, extra?: (g: Game) => Promise<boolean>) {
  SCRIPTS['em_' + id] = async g => {
    if (extra && await extra(g)) return;
    await g.say(awake(g) ? pick(back) : pick(BLANK), name);
  };
  add({ id, plan: [[0, bench(b[0], b[1], why)]], def: { id, x: 0, y: 0, dir: 'down', look: id, name, script: 'em_' + id, showIf } as any });
}
empty('ray', 'Ray', ['panorama', 1], 'o1Start', ['I bought a boat! ...I bought a photo of a boat. It\'s a start.', 'I had a sandwich today. And then I wanted ANOTHER one. You have no idea.', 'Tank cried. Don\'t tell him I told you.'], 'sitting. Just sitting', async g => {
  if (!f(g, 'o1Start') || f(g, 'o1Ray') || f(g, 'ch2Start')) return false;
  await g.say('Hello.', 'Ray');
  await g.say('You\'re Ray? Tank\'s cousin?', ME);
  await g.say('I think so. It\'s on my license.', 'Ray');
  await g.say('What happened to you, man?', ME);
  await g.say('Nothing happened. It keeps happening.', 'Ray');
  await g.say('I used to want a boat. I remember the boat very well. I just can\'t find the part where I wanted it.', 'Ray');
  await g.say('(There\'s a napkin on his knee. "THE SMOKEHOUSE". In the folds: a few grains of something that glitters. It\'s warm. It\'s been outside in December for hours, and it\'s warm.)');
  g.set('o1Ray'); sfx.play('success');
  await sms(g, 'TANK', 'And??');
  await g.say('He says he\'s not hungry.', ME);
  await sms(g, 'TANK', 'Bro. Ray once ate a birthday cake with the candles in it. What do you mean he\'s NOT HUNGRY');
  if (f(g, 'tookBus')) g.objective('Go home and sleep. A whole night, in your bed. While you still can.');
  else g.objective('Your feet have done enough. Take the bus home (it stops right outside the park), then sleep a whole night.');
  return true;
});
empty('wilson', 'Mr Wilson', ['xaravgi', 3], 'ch2Start', ['Thirty years I argued with that woman and I want thirty more!', 'She says I\'m wrong. Isn\'t it WONDERFUL?'], 'on the bench, looking at nothing');
empty('mrswilson', 'Mrs Wilson', ['xaravgi', 3], 'ch2Start', ['He is wrong about everything. I missed it so much.', 'I\'m making a stew. I WANT to make a stew!'], 'on the bench, next to her husband');
empty('inspector', 'Health Inspector', ['xaravgi', 6], 'ch3Start', ['Do you know how many violations there are on this square? FORTY-ONE! Ha! HA!', 'My notebook! You read my notebook? It has a point system, you know.'], 'inspecting nothing');

// ------------------------------------------------------------------ after chapter 1: the bus, Ray, a whole night's sleep
async function o1(g: Game) {
  g.set('o1Start'); g.refreshNpcs();
  await buzz(g);
  await sms(g, 'TANK', 'Bro, favor. My cousin Ray woke up this morning and didn\'t want breakfast. Then he didn\'t want anything. He walked to Skyline Park and sat down. That was six hours ago.');
  await sms(g, 'TANK', 'He won\'t pick up. I\'m stuck at work. Can you go look at him?');
  await g.say('Skyline Park is on the other side of town.', ME);
  await sms(g, 'TANK', 'There\'s a thing called a BUS, bro. It costs a dollar. It smells like 1994.');
  g.objective('Check on Tank\'s cousin Ray: take the bus to Skyline Park (stop on Everett St, $1) and find him on a bench.');
}

// ------------------------------------------------------------------ after chapter 2: the shop that moves, and a jar on a roof
const roofSpot = (g: Game) => {   // the inspector's jar: on the lowest roof of the square with a stash
  const m = g.maps.xaravgi as any, L = (m.loot || []) as any[]; const l = L.find(q => q.id === 'xaravgi:5') || L[0]; if (!l) return null;
  const b = m.blds.findIndex((q: any) => l.x >= q.x && l.x < q.x + q.w && l.y >= q.y && l.y < q.y + q.h), lad = (m.ladders || []).find((q: any) => q.bld === b);
  return { l: l.id === 'xaravgi:5' ? { ...l, ...LUNCH } : l, lad };
};
async function o2(g: Game) {
  g.set('o2Start');
  await buzz(g);
  await sms(g, 'HONEY BOB', 'HONEY. THE INSPECTOR LEFT HIS NOTEBOOK ON MY COUNTER BEFORE HE... BEFORE. COME AND GET IT BEFORE THE POLICE LEARN TO READ.');
  g.objective('Get the health inspector\'s notebook from Honey Bob at the kiosk.');
}
const o2Text = 'Two pages, two leads: ask what\'s in the back room of the shop by the market, and find the inspector\'s sample on a rooftop of the square.';
async function o2Check(g: Game) {
  if (!f(g, 'o2Shop') || !f(g, 'o2Roof')) { g.objective(f(g, 'o2Shop') ? 'Find the inspector\'s sample on a rooftop of the square (climb the ladder the arrow shows you).' : 'Ask what\'s in the back room of the shop by the market, when it\'s open.'); return; }
  await g.say('So the sauce has Glass in it. The Glass comes at night, out of a shop with a forest in it. And the one man who wrote it all down is now basically furniture.', ME);
  await g.say('...I should have stayed on the couch.', ME);
  g.set('o2Done'); respect(g, 2); rest(g, 'ch3');
}
const over = (name: string, fn: (g: Game, e: Ent) => Promise<boolean>) => { const o = SCRIPTS[name] as Script; SCRIPTS[name] = async (g, e) => { if (await fn(g, e)) return; if (o) await o(g, e); }; };
over('kiosk', async g => {
  if (!f(g, 'o2Start') || f(g, 'o2Book') || f(g, 'ch3Start')) return false;
  await g.say('Here. Take it. It\'s been looking at me.', 'Honey Bob');
  await g.say('(A small black notebook. Very neat handwriting. The last two pages are not neat at all.)');
  await g.say('("SAUCE, SAMPLE A: supplier unknown. Comes at NIGHT, from the shop by the market. Shop has no back door. I checked. Things come out of the back door.")');
  await g.say('("SAMPLE B: hidden. First rule of inspection: nobody ever looks UP.")');
  g.set('o2Book'); g.objective(o2Text); return true;
});
over('shopOwner', async g => {
  if (!f(g, 'o2Book') || f(g, 'o2Shop') || f(g, 'ch3Start')) return false;
  await g.say('The back room? I don\'t go in there.', 'Owner');
  await g.say('It\'s your shop.', ME);
  await g.say('The first night I went in to get the mop. There was wind. In a closet. And then I looked for the wall, and there were trees.', 'Owner');
  await g.say('You rented a shop with a FOREST in it?', ME);
  await g.say('The ad said "spacious"! ...And in the morning I came to open up and the street outside was a different street. I walked home for an hour. I live upstairs.', 'Owner');
  await g.say('(He lowers his voice.) Every night, somebody comes through with sacks. I hear them clink. I put the radio on. Please buy something.', 'Owner');
  g.set('o2Shop'); await o2Check(g); return true;
});
async function o2Jar(g: Game) {
  sfx.play('success');
  { const p = g.player as any; p.faceA = Math.atan2(LUNCH.y * T - p.py - 8, LUNCH.x * T - p.px - 8); }
  await g.say('(Behind a chimney: a lunchbox with a bicycle lock on it. The key is taped to the lock. He was an inspector, not a criminal.)');
  await g.say('(Inside, a jar of the Smokehouse sauce. It has separated. On top, the sauce. On the bottom, two fingers of glitter, moving very slowly, like something asleep. The label says: "SAMPLE B. NOT FOOD.")');
  g.set('o2Roof'); g.ui.toast('GOT: SAMPLE B');
  await o2Check(g);
}

// ------------------------------------------------------------------ after chapter 3: a tab, and somebody who only exists while it lasts
async function o3(g: Game) {
  g.set('o3Start'); g.ui.chapter('END OF CHAPTER 3', 'SKYLINE'); await g.wait(3);
  await g.say('Bro. When you were on the ground in the park, you kept asking who the man in the hat was.', 'Pete');
  await g.say('...There WAS a man in a hat. He waved.', ME);
  await g.say('So go back and ask him! But not through the truck entrance. Through the small door.', 'Pete');
  await g.say('(He peels something off the back of his phone. A tab, with a little smiling sun on it.)');
  g.giveAll({ lsd: 1 }); g.ui.toast('+1 LSD TAB');
  await g.say('One. Outside, somewhere nice. I\'ll be right here. Unless I see a snack.', 'Pete');
  g.objective('Take the LSD tab (open your items with {items}, then USE) and talk to the man in the hat before it wears off.'); g.set('noStoryGuide');
}
let hat: Ent | null = null, hatMap = '', hatWait = 0;
function hatman(g: Game, dt: number): (() => Promise<void>) | null {
  const on = f(g, 'o3Start') && !f(g, 'o3Talk') && !f(g, 'ch4Start');
  (window as any).__badtrip = on ? false : (window as any).__badtrip === false ? undefined : (window as any).__badtrip;   // this one is a good one
  if (hat && (g.drugT.lsd <= 0 || g.save.map !== hatMap || !on)) { const w = g.worlds[hatMap], i = w ? w.ents.indexOf(hat) : -1; if (i >= 0) w!.ents.splice(i, 1); hat = null; g.set('noStoryGuide'); }
  if (!on) return null;
  if (g.drugT.lsd > 0) {
    if (!hat && g.drugT.lsd < g.drugMax.lsd - 6 && !g.drive) {
      const p = g.player, w = g.world; let best: [number, number] | null = null, bd = 99;
      for (let y = p.y - 5; y <= p.y + 5; y++) for (let x = p.x - 6; x <= p.x + 6; x++) { const d = Math.hypot(x - p.x, y - p.y); if (d < 2.5 || d > 6 || w.blocked(x, y, p) || w.warpTiles.has(x + ',' + y) || w.tile(x, y) === 'r' || (p.z || 0) > 2.5) continue; const s = Math.abs(d - 3) + (y < p.y ? 0 : 1); if (s < bd && g.pathStep(p.x, p.y, x, y, p)) { bd = s; best = [x, y]; } }
      if (best) { hat = makeEnt('hatman', best[0], best[1], 'down', LOOKS.hatman, { id: 'hatman', x: best[0], y: best[1], dir: 'down', look: 'hatman', name: 'The Man in the Hat', script: 'hatman' } as any); (hat as any).local = true; hatMap = g.save.map; hat.bubble = '!'; hat.bubbleT = 2; w.ents.push(hat); g.set('noStoryGuide', false); sfx.play('whisper'); g.ui.toast('SOMEBODY IS WAVING AT YOU'); }
    }
  } else if ((g.save.bag.lsd || 0) <= 0 && calm(g) && (hatWait += dt) > 5) {
    hatWait = 0; return async () => { await g.say('(Pete appears out of nowhere, chewing.) You missed him? You MISSED him? Okay. Last one. This one\'s from my grandma.', 'Pete'); g.save.bag.lsd = 1; g.ui.toast('+1 LSD TAB'); };
  }
  return null;
}
SCRIPTS.hatman = async g => {
  const H = 'The Man in the Hat';
  await g.say('Ah. You can see me. Most people look at the wall.', H);
  await g.say('Are you real?', ME);
  await g.say('From four to six, mostly. I was the first tenant, you know. The shop by the market. 1931. Hats. I opened the back door to take out the trash, and I never did find the bins.', H);
  await g.say('What IS that place?', ME);
  await g.say('Where do you think it all goes, kid? Every night this whole city dreams, and every dream leaves something behind over there. It grows. Like salt. Like little lights.', H);
  await g.say('Crystals.', ME);
  await g.say('And somebody digs them up and grinds them down. The people whose dreams they were... well. They wake up, and there\'s nobody in.', H);
  await g.say('So why not me? I had a whole bag of it in my face.', ME);
  await g.say('Kid. You\'ve been half over there your whole life. You can\'t rob a house where nobody ever locked the door.', H);
  await g.say('Who\'s digging?', ME);
  await g.say('I only do hats. But there\'s a bird over there who sees everything, and an old man with bees who knows the way to him. You\'ll know it\'s time when somebody calls you about his knee.', H);
  await g.say('His KNEE?', ME);
  await g.say('(He lifts his hat. There\'s a very small street under it, with the lights on. Then there\'s only a wall.)');
  g.set('o3Talk'); g.set('o3Done'); respect(g, 2); sfx.play('success'); rest(g, 'ch4');
};

// ------------------------------------------------------------------ after chapter 4 (the forest): home, and a night's sleep
async function o4(g: Game) { g.set('o4End'); g.ui.chapter('END OF CHAPTER 4', 'THE OTHER SIDE'); await g.wait(3); rest(g, 'ch5'); g.objective('Go home and sleep. They come when you wake up. It\'s always when you wake up.'); }

// ------------------------------------------------------------------ after chapter 5: a name on the street, and ten whole crystals
const NEED = 10;
const needRank = (g: Game) => RANKS.find(r => r.at === (f(g, 'o5Need') || 25)) || RANKS[2];
async function o5(g: Game) {
  g.set('o5Start'); g.set('o5Need', standing(g) < 32 ? 25 : 50);
  await buzz(g);
  await sms(g, 'HONEY BOB', 'HONEY. THE SHOP PEOPLE KNOW SOMETHING. ABOUT WHO TAKES THE RENT. BUT THEY\'RE AFRAID, AND THEY DON\'T TALK TO JUST ANYBODY. BECOME SOMEBODY.');
  await g.say('(A bee lands on your sleeve. There\'s a very small note tied to its leg. The handwriting is enormous.)');
  await g.say('("BRING ME TEN. WHOLE, NOT GROUND. FROM OVER THERE. WHERE YOU ARE GOING, YOU WILL NEED THEM. BRING THE BEE BACK TOO. H.")');
  if (standing(g) >= f(g, 'o5Need')) { await g.say('(You already are somebody. Somewhere between the rent and the sandbox, people started to know your name. Nobody told you.)'); g.objective(`Bring Old Hank ${NEED} crystals from the other worlds: eat an Amanita or Mad honey (open your items with {items}; dealers sell them), and break the crystals over there with {use}.`); }
  else g.objective(`Become a ${needRank(g).name} (${f(g, 'o5Need')} Respect), and bring Old Hank ${NEED} crystals from the other worlds: eat an Amanita or Mad honey (your items, or a dealer), and break the crystals over there with {use}.`);
  if (!(g.save.bag.amanita || g.save.bag.madhoney)) { g.save.bag.amanita = 1; g.ui.toast('+1 AMANITA'); await g.say('(And under the note, wrapped in a leaf: one red cap. Prepared. The bee carried that too. The bee would like you to know that.)'); }
  if (glassN(g) < NEED) g.set('noStoryGuide');
}
over('thymios', async g => {
  if (!f(g, 'o5Start') || f(g, 'o5String') || f(g, 'ch6Start')) return false;
  const O = 'Old Hank', b = g.save.bag, n = glassN(g);
  if (n < NEED) {
    if (!f(g, 'o5Bee')) { g.set('o5Bee'); await g.say('(The bee gets off your sleeve and goes to work without saying goodbye.)'); }
    await g.say(n ? `${n}. I said ten. The string doesn't close with ${n}.` : 'Your pockets don\'t hum. Ten crystals, boy. Whole ones.', O);
    if (!(b.amanita || b.madhoney || b.rawcap || b.rawcomb)) { b.amanita = 1; g.ui.toast('+1 AMANITA'); await g.say('Here. One. Go and come back. In that order.', O); }
    return true;
  }
  let k = NEED; for (const id of ['dreamglass', 'moonglass']) { const t = Math.min(k, b[id] || 0); b[id] = (b[id] || 0) - t; k -= t; }
  for (const q of g.coop?.pockets() || []) for (const id of ['dreamglass', 'moonglass']) { const t = Math.min(k, q.bag[id] || 0); if (t > 0) { k -= t; g.coop!.gift({ items: { [id]: -t } }, [q.id]); } }
  await g.say('(He lays the ten crystals on a cloth. He doesn\'t drill them. He just talks to each one, very quietly, until it lets the string through.)');
  await g.say('My father wore one. Ten nights that nobody stole, tied in a circle. Put this on and you stay who you are, wherever you are.', O);
  await g.say('And if I don\'t wear it?', ME);
  await g.say('Then somebody will put you on a bench. It will be a nice bench.', O);
  g.set('o5String'); sfx.play('success'); g.ui.toast('GOT: HANK\'S STRING'); respect(g, 2);
  if (standing(g) < f(g, 'o5Need')) { g.objective(`Become a ${needRank(g).name} (${f(g, 'o5Need')} Respect): win fights, do jobs and favors.`); g.set('noStoryGuide'); }
  return true;
});

// ------------------------------------------------------------------ after chapter 6: one night on a roof
async function o6(g: Game) {
  g.set('o6Start'); await buzz(g);
  await sms(g, 'TANK', 'Bro do NOT just walk into the Smokehouse. Have you never seen a movie? You watch the place first. One night. On a roof. With snacks.');
  await sms(g, 'TANK', 'I\'ll bring the blanket. You bring everything else.');
  g.objective('Watch the Smokehouse for one night: be on any rooftop of the square after 22:00 (ladders on the building fronts). Your bed can wake you at 22:00.');
}
let roofT = 0;
async function stakeout(g: Game) {
  const i = await g.ask('(The Smokehouse is right there, across the square. The neon buzzes. It\'s cold, and the roof is dry.)', ['SETTLE IN FOR THE NIGHT', 'NOT YET'], undefined, 1);
  if (i !== 0) { roofT = -25; return; }
  await g.say('(Tank unfolds a blanket with a tiger on it. You share a bag of chips. Nobody says anything for an hour, and it\'s the best hour of the month.)');
  await playChapterFilm(g, 60);
  const day = Math.floor(g.save.time / 1440); g.save.time = (g.hour < 6 ? day : day + 1) * 1440 + 5.3 * 60;
  await g.say('So. Food goes out. Crates come in. And Vincent carries the door in his pocket.', ME);
  await g.say('Bro, you know what the weird part is? In the movie, this is where one of us says he\'s going to retire.', 'Tank');
  await g.say('...I\'ve never had a job.', ME);
  await g.say('Then we\'re safe.', 'Tank');
  g.set('o6Done'); respect(g, 3); rest(g, 'ch7');
}

// ------------------------------------------------------------------ what starts what
let wait = 0;
function beats(g: Game): (() => Promise<void>) | null {
  if (f(g, 'gameDone') || !calm(g)) return null;
  const out = !g.world.def.indoor;
  // the call
  const c = f(g, 'call') as string;
  if (c && CALLS[c]) {
    if (f(g, c + 'Start')) { g.set('call', null); return null; }
    if (g.save.time >= (f(g, 'callAt') || 0)) return async () => { g.set('call', null); await playChapterFilm(g, CALLS[c][0]); await SCRIPTS[CALLS[c][1]](g, null as any); };
    return null;
  }
  if (f(g, 'ch1Done') && !f(g, 'ch2Start')) {
    if (!f(g, 'o1Start')) return out ? () => o1(g) : null;
    if (f(g, 'o1Ray') && f(g, 'tookBus') && !f(g, 'o1Bus')) { g.set('o1Bus'); g.objective('Go home and sleep. A whole night, in your bed. While you still can.'); }
    if (f(g, 'o1Done')) rest(g, 'ch2');
  } else if (f(g, 'ch2Done') && !f(g, 'ch3Start')) {
    if (!f(g, 'o2Start')) return () => o2(g);
    if (f(g, 'o2Done')) rest(g, 'ch3');
    else if (f(g, 'o2Book') && !f(g, 'o2Roof') && g.save.map === 'xaravgi' && onRoof(g)) { const s = roofSpot(g); if (s && Math.hypot(g.player.px / T - s.l.x, g.player.py / T - s.l.y) < 1.7) return () => o2Jar(g); }
  } else if (f(g, 'ch3Done') && f(g, 'momCarDone') && !f(g, 'ch4Start') && !f(g, 'ch4Deal')) {
    if (!f(g, 'o3Start')) return () => o3(g);
    if (f(g, 'o3Done')) rest(g, 'ch4');
  } else if (f(g, 'ch4Done') && f(g, 'forestDone') && !f(g, 'ch5Start')) {
    if (!f(g, 'o4End')) return () => o4(g);
    rest(g, 'ch5');
  } else if (f(g, 'ch5Done') && !f(g, 'ch6Start')) {
    if (!f(g, 'o5Start')) return () => o5(g);
    if (f(g, 'o5String') && standing(g) >= f(g, 'o5Need') && !f(g, 'o5Done')) return async () => {
      g.set('o5Done'); await g.say('(Two old ladies cross the street. Not away from you. TOWARDS you. One of them says good evening.)'); await g.say(`(${RANKS[rank(g)].name}. People have started saying your name like it belongs to somebody.)`); rest(g, 'ch6');
    };
    if (!f(g, 'o5String') && glassN(g) >= NEED && f(g, 'noStoryGuide')) { g.set('noStoryGuide', false); g.ui.toast('TEN CRYSTALS. TAKE THEM TO OLD HANK'); }
    if (f(g, 'o5Done')) rest(g, 'ch6');
  } else if (f(g, 'beatMorello') && !f(g, 'ch7Start')) {
    if (!f(g, 'o6Start')) return () => o6(g);
    if (f(g, 'o6Done')) rest(g, 'ch7');
    else if (g.save.map === 'xaravgi' && onRoof(g)) {
      if (g.hour >= 21.8 || g.hour < 3) { roofT += 1 / 60; if (roofT > 0.8) { roofT = 0; return () => stakeout(g); } }
      else if (roofT >= 0) { roofT = -40; g.ui.toast('TOO EARLY: COME BACK AFTER 22:00'); }
    }
    if (roofT < 0) roofT = Math.min(0, roofT + 1 / 60);
  }
  return null;
}
/** after the ending: what you chose keeps happening */
let dayK = -1;
function after(g: Game) {
  if (!f(g, 'gameDone') || g.day === dayK) return; const first = dayK < 0; dayK = g.day; if (first || g.scene !== 'world') return;
  if (f(g, 'endingTrade')) { g.reward(150); g.ui.bark('Smiley', pick(['Your share, boss. The benches are full.', 'Your share, boss. Nobody complained. Nobody complains anymore.'])); }
  else if (f(g, 'endingGive')) g.ui.bark('Honey Bob', pick(['HONEY! THE SHOP IS STILL OPEN! I CHECKED!', 'Three more came home last night, honey. One of them is SINGING.']));
}
/** the Glass has worn off. Online, whoever breathed it in wakes up; if he's gone, the host does after a while */
let glassMe = false, glassT = 0;
function glassOver(g: Game) {
  if (!f(g, 'glassTrip') || !f(g, 'runnerCaught') || g.scene !== 'world') { glassMe = false; glassT = 0; return false; } if (g.drugT.lsd > 0.05) { glassMe = true; return false; }
  return !g.coop || glassMe || (g.coop.host && (glassT += 1 / 60) > 60);
}
const tickPrev = HOOKS.tick;
HOOKS.tick = (g: Game, dt = 1 / 60) => {
  if (glassOver(g)) return () => SCRIPTS.afterGlass(g, null as any);
  const h = hatman(g, dt); if (h) return h;
  after(g);
  const r = tickPrev ? tickPrev(g, dt) : undefined; if (r) return r;
  if ((wait -= dt) > 0 && !(g.save.map === 'xaravgi' && onRoof(g))) return undefined; wait = 0.5;
  return beats(g) || undefined;
};

// online: what depends on where a guest stands or what he took
(HOOKS.own = HOOKS.own || []).push((g: Game, dt: number) => {
  if (glassOver(g)) return () => SCRIPTS.afterGlass(g, null as any);
  const h = hatman(g, dt); if (h) return h; if ((wait -= dt) > 0 || g.save.map !== 'xaravgi' || !onRoof(g) || f(g, 'call')) return undefined; wait = 0.02;
  return (f(g, 'o2Book') && !f(g, 'o2Roof')) || (f(g, 'o6Start') && !f(g, 'o6Done')) ? beats(g) || undefined : undefined;
});

// ------------------------------------------------------------------ arrows and the line under the objective
const mtPrev = HOOKS.mainTarget;
const bus = (g: Game) => { const b = (g.world.def as any).bus; return b ? { map: g.save.map, x: b.x, y: b.y } : { map: 'xaravgi', x: RM.x('xaravgi', 22), y: RM.y('xaravgi', 4) }; };
HOOKS.mainTarget = (g: Game) => {
  const m = g.save.map, T0 = (map: string, x: number, y: number) => ({ map, x: RM.x(map, x), y: RM.y(map, y) });
  if (f(g, 'trip') || f(g, 'gameDone')) return mtPrev ? mtPrev(g) : null;
  if (f(g, 'o1Start') && !f(g, 'ch2Start') && !f(g, 'o1Done')) {
    if (!f(g, 'o1Ray')) { if (m !== 'panorama') return bus(g); const e = g.world.ents.find(q => q.id === 'ray'); return { map: m, x: e?.x ?? 16, y: e?.y ?? 20 }; }
    if (!f(g, 'tookBus') && m !== 'home') return bus(g);
  }
  if (f(g, 'o2Start') && !f(g, 'ch3Start') && !f(g, 'o2Done')) {
    if (!f(g, 'o2Book')) return T0('xaravgi', 15, 17);
    const s = roofSpot(g);
    if (!f(g, 'o2Shop') && g.shopC().open && (m === 'shopC' || f(g, 'o2Roof') || !s)) return T0('shopC', 4, 2);
    if (!f(g, 'o2Roof') && s) return m === 'xaravgi' && (g.player.z || 0) > 2.5 || !s.lad ? { map: 'xaravgi', x: s.l.x, y: s.l.y } : { map: 'xaravgi', x: s.lad.x, y: s.lad.y };
  }
  if (hat && m === hatMap) return { map: m, x: hat.x, y: hat.y };
  if (f(g, 'o5Start') && !f(g, 'o5String') && !f(g, 'ch6Start')) { if (m !== 'forest') return bus(g); const th = g.world.ents.find(e => e.id === 'thymios'); return { map: m, x: th?.x ?? 23, y: th?.y ?? 18 }; }
  if (f(g, 'o6Start') && !f(g, 'o6Done') && !f(g, 'ch7Start') && !(m === 'xaravgi' && (g.player.z || 0) > 2.5)) { const lad = ((g.maps.xaravgi as any).ladders || []).find((l: any) => l.x === 38) || (g.maps.xaravgi as any).ladders?.[0]; if (lad) return { map: 'xaravgi', x: lad.x, y: lad.y }; }
  if (m === 'forest' && !(f(g, 'forestStart') && !f(g, 'forestDone'))) return bus(g);   // nothing left to do up here: the way home
  return mtPrev ? mtPrev(g) : null;
};
/** a second, live line for objectives that count something */
const noteBefore = HOOKS.objNote; HOOKS.objNote = (g: Game): string => {
  if (f(g, 'gameDone')) return '';
  const wantShop = (f(g, 'laptopDelivered') && !f(g, 'hasCloner')) || (f(g, 'o2Book') && !f(g, 'o2Shop') && !f(g, 'ch3Start'));
  const parts: string[] = []; { const q = noteBefore?.(g); if (q) parts.push(q); }
  if (wantShop) { const t = g.save.time % 4320, s = g.shopC(); parts.push(s.open ? 'SHOP: OPEN NOW' : `SHOP: OPENS IN ${Math.ceil(((t < 2040 ? 2040 : 2040 + 4320) - t) / 60)}h`); }
  if (f(g, 'o2Book') && !f(g, 'o2Done') && !f(g, 'ch3Start')) parts.push('ROOF: ' + (f(g, 'o2Roof') ? 'DONE' : 'TO DO'));
  if (f(g, 'o5Start') && !f(g, 'o5Done') && !f(g, 'ch6Start')) { parts.push(`RESPECT ${Math.min(standing(g), f(g, 'o5Need'))}/${f(g, 'o5Need')}`); parts.push(f(g, 'o5String') ? 'STRING: DONE' : `CRYSTALS ${Math.min(NEED, glassN(g))}/${NEED}`); }
  return parts.join('  ·  ');
};

// ------------------------------------------------------------------ the last fight, on the Moon
HOOKS.moonFight = {
  async go(g: Game) {
    (g as any).warpKind = ''; (g as any).warpK = 1; sfx.play('whisper'); await g.wait(0.9); await g.fadeTo(1);
    g.loadMap('moon', 22, 17, 'up'); for (const o of g.world.def.objs as any[]) if (o.t === 'wisp' || o.t === 'glassnode') { o.gone = true; o.x = o.y = -9; }
    (g as any).warpK = 0; await g.wait(0.4);
  },
  spawn(g: Game) { const e = makeEnt('kingjohnny', 22, 14, 'down', LOOKS.gioni, { id: 'kingjohnny', x: 22, y: 14, dir: 'down', look: 'gioni', name: 'Johnny' } as any); g.world.ents.push(e); void g.fadeTo(0); return e; },
  async home(g: Game, x: number, y: number) { (g as any).warpKind = ''; (g as any).warpK = 1; await g.wait(0.6); await g.fadeTo(1); g.loadMap('backroom', x, y, 'up'); (g as any).warpK = 0; await g.wait(0.3); await g.fadeTo(0); },
};

PEOPLE.push(
  { key: 'ray', name: 'RAY', look: 'ray', role: 'Tank\'s cousin. Sitting down.', color: '#7a8a92', names: ['RAY'], traits: ['Once ate a birthday cake with the candles in it.', 'Always wanted a boat. Remembers the boat.', 'Woke up one morning with nobody in.'] } as any,
  { key: 'hatman', name: 'THE MAN IN THE HAT', look: 'hatman', role: 'Only exists while you\'re tripping.', color: '#8a4ac8', names: ['THE MAN IN THE HAT'], traits: ['First tenant of the shop by the market. 1931. Hats.', 'Went to take out the trash and never found the bins.', 'Real from four to six, mostly.'] } as any);
void ITEMS;
