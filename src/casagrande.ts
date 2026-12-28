// Paliatzi 43: the street where Casa Grande 43, one of the best rap crews in the region, lives.
// DrLove (the wild one: "STEEEEEEL!"), Soroupis (always exactly seven minutes away) and Nitsiokan, "the Pharaoh".
// Three side jobs: Seven Minutes, Steeeeeel! (rap battles around town) and The Pharaoh's Chain.
import type { MapDef, Warp, NpcDef } from './maps';
import { room } from './maps';
import type { Obj, Bld } from './gfx';
import { SCRIPTS, HOOKS } from './story';
import type { Script } from './story';
import type { Game } from './game';
import type { Ent } from './world';
import { JOBS, jobState, startJob, finishJob, Tg, respect, sms, L } from './story3';
import { sfx } from './sfx';

const f = (g: Game, k: string) => g.flag(k);
const DRLOVE = 'DrLove', SOROUPIS = 'Syrup', NITS = 'Nile';
/** wrap a script that exists right now (story3 has already registered its own) */
const wrapNow = (name: string, fn: (g: Game, e: Ent, orig: Script) => Promise<void>) => { const o = SCRIPTS[name] || (async () => {}); SCRIPTS[name] = (g, e) => fn(g, e, o); };

// ---------------- the street and the house ----------------
export function addPaliatzi(maps: Record<string, MapDef>) {
  const W = 30, H = 18;
  const gr = Array.from({ length: H }, () => new Array(W).fill('s'));
  const fill = (x: number, y: number, w: number, h: number, c: string) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (gr[j] && i >= 0 && i < W) gr[j][i] = c; };
  const roads: MapDef['roads'] = [{ x: 0, y: 7, w: W, h: 2, dir: 'h' }];
  fill(0, 7, W, 2, 'r');
  fill(10, 11, 10, 7, '.');     // the little park across the street where the crew freestyles
  fill(14, 11, 2, 7, 'p');
  const blds: Bld[] = [
    { x: 0, y: 0, w: 8, h: 6, kind: 'apt', door: 4 },
    { id: 'casagrande', x: 10, y: 0, w: 9, h: 6, kind: 'house', door: 4, wall: '#e8a46a', facade: 2 },
    { id: 'minimarket', x: 21, y: 0, w: 9, h: 6, kind: 'shop', door: 4, sign: 'MINI MARKET 24/7', signBg: '#1a6a3a', signFg: '#f4f4f0', awning: ['#1a6a3a', '#f4eee0'] },
    { x: 0, y: 11, w: 9, h: 7, kind: 'apt', door: 4, facade: 2 },
    { x: 21, y: 11, w: 9, h: 7, kind: 'apt', door: 4, wall: '#d8c8e8' },
  ];
  const objs: Obj[] = [
    { t: 'lamp', x: 9, y: 6 }, { t: 'lamp', x: 20, y: 6 }, { t: 'lamp', x: 9, y: 10 }, { t: 'lamp', x: 20, y: 10 },
    { t: 'bench', x: 11, y: 12 }, { t: 'bench', x: 17, y: 12 }, { t: 'tree', x: 10, y: 15 }, { t: 'tree', x: 18, y: 15 }, { t: 'bush', x: 12, y: 16 }, { t: 'bush', x: 17, y: 16 },
    { t: 'bin', x: 7, y: 6 }, { t: 'car', x: 3, y: 8, v: 3, c: '#3a3a42' }, { t: 'scooter', x: 26, y: 9 },
    { t: 'streetsign', x: 9, y: 9, text: 'PALISADE 43' }, { t: 'streetsign', x: 1, y: 9, text: '\u2190 MILL ST', v: 1 },
  ];
  const warps: Warp[] = [{ x: 14, y: 6, dir: 'up', to: 'casagrande', tx: 6, ty: 8, face: 'up' }];
  for (let y = 6; y <= 9; y++) warps.push({ x: 0, y, dir: 'left', to: 'petarSt', tx: 20, ty: y, face: 'left' });
  const npcs: NpcDef[] = [
    { id: 'drlove', x: 19, y: 6, dir: 'down', look: 'drlove', script: 'drlove', name: 'DrLove', wander: 1 },
    { id: 'palGran', x: 12, y: 13, dir: 'up', look: 'mom', script: 'palGran', name: 'Mrs. Alvarez' },
    { id: 'marketGuy', x: 24, y: 6, dir: 'down', look: 'shopowner', script: 'marketGuy', name: 'Mini market' },
  ];
  maps.paliatzi = { id: 'paliatzi', name: 'PALISADE 43', w: W, h: H, ground: gr, objs, blds, warps, npcs, roads, crossings: [],
    carLanes: [{ dir: 'right', at: 7, color: '#3a7ad8', start: 2, speed: 46 }],
    locked: { '4,5': 'Somebody is practising the same eight bars on a keyboard. Over and over. And over.', '25,5': 'The mini market. The door is open but the guy is outside, on the sidewalk.', '4,17': 'A sticker on the door: "BIG HOUSE 43 FAN CLUB, MEMBERS: 1 (MOM)".', '25,17': 'Locked. Through the window: a cat on a keyboard.' } } as any;
  // Petar's street runs on east into Paliatzi 43
  const ps = maps.petarSt;
  for (let y = 6; y <= 9; y++) ps.warps.push({ x: ps.w - 1, y, dir: 'right', to: 'paliatzi', tx: 1, ty: y, face: 'right' });
  ps.objs.push({ t: 'streetsign', x: 20, y: 9, text: 'PALISADE 43 \u2192', v: 1 });

  // Casa Grande House: half home, half recording studio
  const h = room('casagrande', 'BIG HOUSE', 12, 9, 'w', '#2a2a32', 6, { x: 14, y: 5 }, 'paliatzi');
  h.wallpaper = 'studio'; h.haze = true;
  h.objs.push(
    { t: 'speaker', x: 3, y: 2 }, { t: 'decks', x: 4, y: 2 }, { t: 'speaker', x: 6, y: 2 }, { t: 'pc', x: 9, y: 2 }, { t: 'mic', x: 10, y: 4 },
    { t: 'shelf', x: 0, y: 2, w: 2, c: '#e0282a,#ffd23a,#3ad0c0,#1a1a1a' }, { t: 'lavalamp', x: 11, y: 2 },
    { t: 'rug', x: 3, y: 5 }, { t: 'ctable', x: 3, y: 5 }, { t: 'sofa', x: 3, y: 6, c: '#5a1a2a', v: 1 }, { t: 'bong', x: 2, y: 6 }, { t: 'beanbag', x: 6, y: 6 },
    { t: 'weed', x: 11, y: 7 }, { t: 'pizza', x: 0, y: 7 },
    { t: 'cgposter', x: 2, y: 2 }, { t: 'pharaohposter', x: 8, y: 2 }, { t: 'tapestry', x: 4, y: 2 },
  );
  h.npcs.push(
    { id: 'nitsiokan', x: 7, y: 5, dir: 'down', look: 'nitsiokan', script: 'nitsiokan', name: 'Nile' },
    { id: 'soroupisH', x: 5, y: 5, dir: 'down', look: 'soroupis', script: 'soroupis', name: 'Syrup', showIf: 'cg7Back' },
  );
  maps.casagrande = h;

  // Soroupis, "seven minutes away", asleep on the hill in Panorama
  maps.panorama.npcs.push({ id: 'soroupisP', x: 19, y: 12, dir: 'down', look: 'soroupis', script: 'soroupis', name: 'Syrup', showIf: 'cg7Pan', hideIf: 'cg7Back' });
  // three wack MCs who said Casa Grande fell off
  const mc = (id: string, name: string, look: string, team: [string, number][], flag: string, intro: string, lose: string, after: string): NpcDef =>
    ({ id, x: 0, y: 0, dir: 'down', look, name, showIf: 'job_cgbattle', hideIf: 'cgBattleDone', trainer: { name: name.toUpperCase(), range: 2, team, flag, money: 40, intro, lose, after } } as NpcDef);
  maps.xaravgi.npcs.push({ ...mc('mc1', 'MC Meatball', 'graffiti', [['graffiti', 8], ['junkie', 8]], 'beatMC1',
    'Big House? Ha! My rhymes are fresher than the pretzel at Honey Bob\'s. Yesterday\'s pretzel. ...That came out wrong. FIGHT!',
    'Okay, okay! Big House is still on top. Tell DrLove I said... nothing. Tell him nothing.', 'I\'m writing a diss track about you. It\'s going to be very sad.'), x: 24, y: 21 });
  maps.panorama.npcs.push({ ...mc('mc2', 'Lil Latte', 'student', [['graffiti', 9], ['hooligan', 9]], 'beatMC2',
    'Lil Latte in the park! Shaken, not stirred! Big House are old, bro. Like, thirty!',
    'My flow... it\'s gone flat. Like an iced coffee left in the sun.', 'I\'m going back to SoundCloud. Nobody hits you on SoundCloud.'), x: 23, y: 21 });
  maps.avenue.npcs.push({ ...mc('mc3', 'MC Diesel', 'hooligan', [['hooligan', 10], ['thug', 10], ['dealer', 10]], 'beatMC3',
    'MC Diesel! Grand Avenue! Two hundred horsepower in every bar! Big House is a bicycle!',
    'Engine failure. ENGINE FAILURE. Respect to the bicycle.', 'Tell DrLove the avenue bows. Quietly.'), x: 34, y: 15 });
}

// ---------------- the side jobs ----------------
const CG = 'Nile, inside the Big House on Palisade 43 (east of Pete\'s block)';
const HOUSE = Tg('casagrande', 7, 6);
JOBS.push(
  { id: 'cg7', title: 'Seven Minutes', giver: 'nitsiokan', where: CG, avail: g => !!f(g, 'ch1Done'),
    line: g => { const s = g.flag('cg7Step') || 0; return s === 0 ? 'Syrup is "seven minutes away". Ask Honey Bob at the square kiosk where he went.' : s === 1 ? 'Find Syrup in Skyline Park (Honey Bob says: the hill).' : 'Go back to the Big House.'; },
    target: g => { const s = g.flag('cg7Step') || 0; return s === 0 ? Tg('xaravgi', 15, 17) : s === 1 ? Tg('panorama', 19, 12) : HOUSE; } },
  { id: 'cgbattle', title: 'Steeeeeel!', giver: 'drlove', where: 'DrLove, on the sidewalk of Palisade 43', avail: g => !!f(g, 'ch1Done'),
    line: g => { const left = [['beatMC1', 'MC Meatball on the square'], ['beatMC2', 'Lil Latte in Skyline Park'], ['beatMC3', 'MC Diesel on Grand Avenue']].filter(([k]) => !f(g, k)); return left.length ? `Battle the wack MCs: ${left.map(l => l[1]).join(', ')}.` : 'Go back to DrLove on Palisade 43.'; },
    target: g => !f(g, 'beatMC1') ? Tg('xaravgi', 24, 21) : !f(g, 'beatMC2') ? Tg('panorama', 23, 21) : !f(g, 'beatMC3') ? Tg('avenue', 34, 15) : Tg('paliatzi', 19, 6) },
  { id: 'cgchain', title: 'The Pharaoh\'s Chain', giver: 'nitsiokan', where: CG, avail: g => jobState(g, 'cg7') === 'done',
    line: g => f(g, 'cgChainGot') ? 'Bring the chain back to Nile at the Big House.' : 'Nile\'s gold cartouche chain was sold to Duke Auto on Grand Avenue. Get it back.',
    target: g => f(g, 'cgChainGot') ? HOUSE : Tg('avenue', 24, 18) },
);

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
Object.assign(SCRIPTS, {
  async drlove(g: Game) {
    const s = jobState(g, 'cgbattle');
    if (!f(g, 'cgMetDr')) {
      g.set('cgMetDr');
      await g.say('STEEEEEEEEEL!', DRLOVE);
      await g.say('(A man in a red tracksuit jacket and a gold chain spins around twice and points at you like you owe him a verse.)');
      await g.say('You! Hood up, eyes red, walks like a bassline. You are on Palisade 43, my friend. Home of BIG HOUSE FORTY-THREE!', DRLOVE);
      await g.say('I am DrLove. Love is the medicine. I am the doctor. No appointment necessary. STEEEEL!', DRLOVE);
      await g.say('......Why do you shout "steel"?', 'Mars');
      await g.say('Nobody knows, brother. That is the beauty.', DRLOVE);
    }
    if (!s) {
      await g.say('Listen. Three wack MCs are telling the whole city that Big House fell off. FELL OFF! We never fell. We sat down. Big difference.', DRLOVE);
      const i = await g.ask('One on the square, one in Skyline Park, one on Grand Avenue. Go battle them. Rap, fight, whatever comes out first.', ['LET\'S GO', 'LATER'], DRLOVE, 1);
      if (i === 0) { startJob(g, 'cgbattle'); await g.say('STEEEEEEEL! Go, doctor\'s orders!', DRLOVE); }
      return;
    }
    if (s === 'active') {
      if (f(g, 'beatMC1') && f(g, 'beatMC2') && f(g, 'beatMC3')) {
        await g.say('All three?! The square, the park AND the avenue? Brother. BROTHER.', DRLOVE);
        await g.say('STEEEEEEEEEEEEEEEEEEEEEEEEEEL!!!', DRLOVE);
        await g.say('(Three windows open on Palisade 43. Somebody shouts "STEEL!" back. A dog joins in.)');
        await g.say('Take this. Official Big House 43 hoodie. I signed the sleeve. With love. And a marker.', DRLOVE);
        g.set('cgBattleDone'); respect(g, 3);
        await finishJob(g, 'cgbattle', 120, 'cghood');
        await g.say('(Wear it: INVENTORY > GEAR.)');
      } else await g.say(pick(['Still wack MCs walking around free? The city is sick, brother, and I am out of medicine.', 'Square, park, avenue. Find them. Bring me their silence. STEEL!', 'You know the difference between a rapper and a pizza? A pizza can feed a family. STEEEEL!']), DRLOVE);
      return;
    }
    await g.say(pick([
      'STEEEEEEEL! ...Sorry. It just comes out. Like love.',
      'I freestyled to a vending machine this morning. It gave me two colas. RESPECT.',
      'Syrup said he\'s coming in seven minutes. That was last week.',
      'The Pharaoh is upstairs making beats. Don\'t knock. Never knock. Just feel.',
      'Big House forty-three. Forty-two was taken. Forty-four was too much.',
    ]), DRLOVE);
  },
  async nitsiokan(g: Game) {
    const s7 = jobState(g, 'cg7'), sc = jobState(g, 'cgchain'), step = g.flag('cg7Step') || 0;
    if (!f(g, 'cgMetNits')) {
      g.set('cgMetNits');
      await g.say('(Behind the decks, a calm guy in a white shirt and a gold chain nods to a beat only he can hear.)');
      await g.say('Welcome to Big House. Shoes on, voices low, blunts... wherever you like. I\'m Nile.', NITS);
      await g.say('People call me the Pharaoh. My grandfather came from Alexandria. I came from the room next door.', NITS);
    }
    if (!s7) {
      await g.say('Session tonight. The hook is Syrup\'s. And Syrup is... "seven minutes away". He texted that three hours ago.', NITS);
      const i = await g.ask('Can you find him? He always ends up somewhere around the square.', ['I\'LL FIND HIM', 'NOT NOW'], NITS, 1);
      if (i === 0) { startJob(g, 'cg7'); g.set('cg7Step', 0); await g.say('Start with Honey Bob at the kiosk. Syrup buys his papers there. Honey Bob knows everything that happens with papers.', NITS); }
      return;
    }
    if (s7 === 'active' && step < 2) { await g.say(step === 0 ? 'Honey Bob, at the kiosk on the square. Then follow the smell.' : 'Skyline Park. If he\'s lying down, he\'s writing. If he\'s snoring, he\'s also writing.', NITS); return; }
    if (s7 === 'active' && step >= 2) { await finish7(g); return; }
    if (!sc) {
      await g.say('One more thing, man. It\'s... personal.', NITS);
      await g.say('My grandfather\'s chain. Gold, a cartouche with our name in hieroglyphs. Somebody took it at our last party. Off the bathroom shelf.', NITS);
      await g.say('This morning Syrup saw it in the window at Duke Auto. Duke. A CAR place. Selling my grandfather.', NITS);
      const i = await g.ask('Go to Grand Avenue and get it back?', ['I\'M ON IT', 'LATER'], NITS, 1);
      if (i === 0) startJob(g, 'cgchain');
      return;
    }
    if (sc === 'active') {
      if (!f(g, 'cgChainGot')) { await g.say('Duke Auto, on Grand Avenue. Be nice. Then, if needed, be less nice.', NITS); return; }
      await g.say('(You hold out the chain. Nile doesn\'t say anything for a long moment. He puts it on.)');
      await g.say('My grandfather wore this on the boat from Alexandria to Ellis Island. Now it\'s been to a chop shop. It\'s had a fuller life than me.', NITS);
      await g.say('I had a copy made, last year, in case. I want you to have it. Pharaoh to... whatever you are.', NITS);
      await g.say('A stoner.', 'Mars');
      await g.say('Pharaoh to stoner, then. Respect.', NITS);
      respect(g, 3); await finishJob(g, 'cgchain', 100, 'pharaoh');
      return;
    }
    await g.say(pick([
      'This beat has no drums. The drums are in your heart. ...And on the next track.',
      'Syrup says he\'ll be down in seven minutes. He\'s in the room next door.',
      'DrLove shouted "steel" in his sleep last night. Four times. I wrote a song about it.',
      'Big House means "big house". The house is not big. The heart is big.',
    ]), NITS);
  },
  async soroupis(g: Game, e: Ent) {
    const step = g.flag('cg7Step') || 0, s7 = jobState(g, 'cg7');
    if (s7 === 'active' && step === 1 && g.save.map === 'panorama') {
      await g.say('(Syrup is lying on the grass on top of the hill, hood over his face, a pen in one hand and a rolling paper with lyrics on it in the other.)');
      await g.say('...zzz... the hook... the hook is... zzz...', SOROUPIS);
      await g.say('SYRUP! The session! Nile is waiting! Since three hours ago!', 'Mars');
      await g.say('Bro. Bro. Relax. I\'m on my way. I\'ll be there in exactly seven minutes.', SOROUPIS);
      await g.say('You\'re lying down.', 'Mars');
      await g.say('Seven minutes. Exactly. You go first, warm up the room. I\'ll be there before you. Trust.', SOROUPIS);
      g.set('cg7Step', 2); g.set('cg7Back'); g.refreshNpcs();
      return;
    }
    if (s7 === 'active' && step >= 2 && g.save.map === 'casagrande') { await finish7(g); return; }
    await g.say(pick([
      'Seven minutes, bro. Exactly seven.',
      'I\'m not late. Everybody else is early.',
      'I wrote a hook about time. It\'s about seven minutes long. I haven\'t finished it.',
      'You want a lighter? I\'ll bring you one. In seven minutes.',
    ]), SOROUPIS);
    void e;
  },
  async palGran(g: Game) { await g.say(pick(['Those boys play music until five in the morning. ...It\'s very good music. Don\'t tell them.', 'The one who shouts "steel" carries my shopping up the stairs. Shouting "steel".', 'The Egyptian boy is very polite. The sleepy one owes me a pot.']), 'Mrs. Alvarez'); },
  async marketGuy(g: Game) {
    const i = await g.ask('Mini market. Water, rolling papers, iced coffees, more rolling papers. What do you want?', ['ICED COFFEE ($4)', 'WATER ($1)', 'NOTHING'], 'Mini market', 2);
    if (i === 2) return;
    const [id, p] = i === 0 ? ['frappe', 4] : ['water', 1];
    if (g.save.money < (p as number)) { await g.say('Money first, my friend. Even for water.', 'Mini market'); return; }
    g.addMoney(-(p as number)); g.save.bag[id as string] = (g.save.bag[id as string] || 0) + 1; g.ui.toast('+1 ' + (id === 'frappe' ? 'ICED COFFEE' : 'WATER'));
  },
});

async function finish7(g: Game) {
  await g.say('(You open the door of the Big House. Syrup is already on the sofa, rolling, as if he\'s been there all day.)');
  await g.say('Told you. Seven minutes.', SOROUPIS);
  await g.say('It\'s been forty minutes. You were lying on a hill.', 'Mars');
  await g.say('Seven minutes. Somewhere in the world it was seven minutes.', SOROUPIS);
  await g.say('That\'s the hook. That\'s literally the hook. Somebody write that down.', NITS);
  await g.say('STEEEEEEEEL!', DRLOVE);
  await g.say('(You stay for the session. It\'s honestly very good. They pay you in cash and in something greener.)');
  g.save.bag.kalizoap = (g.save.bag.kalizoap || 0) + 2; g.ui.toast('+2 CALI ZOAP'); sfx.play('coin');
  g.set('cg7Done'); respect(g, 2);
  await finishJob(g, 'cg7', 60);
}

// Agapoulas knows where Soroupis went
wrapNow('kiosk', async (g, e, orig) => {
  if (jobState(g, 'cg7') === 'active' && (g.flag('cg7Step') || 0) === 0) {
    await g.say('Syrup? The sleepy one? He was here, honey. Bought papers, a pen and an iced coffee. Said he\'d be back in seven minutes.', 'Honey Bob');
    await g.say('That was yesterday. Then this morning again. Same thing. Seven minutes. He went to Skyline Park. Up the hill. To "find the hook".', 'Honey Bob');
    g.set('cg7Step', 1); g.set('cg7Pan'); g.refreshNpcs(); g.ui.toast('SYRUP IS IN SKYLINE PARK');
    return;
  }
  return orig(g, e);
});
// Stavros bought the Pharaoh's chain
wrapNow('stavros', async (g, e, orig) => {
  if (jobState(g, 'cgchain') === 'active' && !f(g, 'cgChainGot')) {
    await g.say('A gold chain with little birds and eyes on it? Mm. A junkie from Skyline Park sold it to me. Forty dollars. I put it in the window for two hundred.', 'Duke');
    const i = await g.ask('It\'s for my friend\'s grandfather. ...Who\'s dead. Give it back?', ['PAY $80', 'TAKE IT (FIGHT)', 'LEAVE'], 'Duke', 2);
    if (i === 2) return;
    if (i === 0) {
      if (g.save.money < 80) { await g.say('You don\'t have eighty. You have a smell. I don\'t accept smells.', 'Duke'); return; }
      g.addMoney(-80); await g.say('Eighty, because I like the Egyptian kid. He fixed my phone once. With a spoon.', 'Duke');
    } else {
      await g.say('Oh, a hero again. BOYS!', 'Duke');
      const r = await g.startBattle([['thug', L(g)], ['thug', L(g) + 1]], 'DUKE AUTO', 40);
      if (r !== 'win') return;
      await g.say('Fine! Take the birds! Every time you come here I lose money and teeth.', 'Duke');
    }
    g.set('cgChainGot'); g.ui.toast('GOT: THE PHARAOH\'S CHAIN');
    return;
  }
  return orig(g, e);
});

// DrLove's battle cry carries down the street; after each battle he texts you
const tickPrev = HOOKS.tick;
let cryT = 6;
HOOKS.tick = (g: Game, dt = 1 / 60) => {
  if (g.save.map === 'paliatzi' || g.save.map === 'casagrande') {
    cryT -= dt;
    if (cryT <= 0) { cryT = 25 + Math.random() * 35; g.ui.bark(DRLOVE, pick(['STEEEEEEEEL!', 'STEEEEL!', 'Love is the medicine! STEEL!', 'BIG HOUSE FORTY-THREEEE!'])); }
  }
  for (const n of [1, 2, 3]) if (f(g, 'beatMC' + n) && !f(g, 'cgSms' + n) && jobState(g, 'cgbattle') === 'active') {
    g.set('cgSms' + n);
    const left = [1, 2, 3].filter(k => !f(g, 'beatMC' + k)).length;
    return async () => { await sms(g, 'DRLOVE', left ? `STEEEEL!! ${3 - left} down, ${left} to go. The city is healing.` : 'ALL THREE?! COME HOME. STEEEEEEEEEEEL!'); };
  }
  return tickPrev ? tickPrev(g, dt) : undefined;
};
const extPrev = HOOKS.extendMaps;
HOOKS.extendMaps = (maps: Record<string, MapDef>) => { if (extPrev) extPrev(maps); addPaliatzi(maps); };
