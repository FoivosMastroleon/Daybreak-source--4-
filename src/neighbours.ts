// More people in the neighbourhood: each with their own day (schedule.ts), their own business with you, and a card in PEOPLE.
import { SCRIPTS, HOOKS } from './story';
import { LOOKS, ITEMS, statOf } from './data';
import { PEOPLE } from './people';
import { respect } from './story3';
import { sfx } from './sfx';
import { add, spot, bench, Plan } from './schedule';
import type { Game } from './game';
import type { Look } from './sprites';
import type { TrainerDef } from './maps';

const X = 'xaravgi', P = 'panorama', A = 'avenue';
const pick = <Q>(a: Q[]) => a[Math.floor(Math.random() * a.length)];
const today = (g: Game, k: string) => g.flag(k) === g.day;
const cL = { grandma: { skin: '#eec8a8', hair: '#c8c4c0', style: 'curly', shirt: '#5a3a5a', jacket: '#3a4a5a', pants: '#2e2a34', shoes: '#2a2a2a', glasses: true },
  party: { skin: '#ecc09a', hair: '#d8488a', style: 'long', shirt: '#2a2a34', jacket: '#c8a83a', pants: '#1a1a22', shoes: '#e8e8f0', chain: true },
  gymgirl: { skin: '#c8906a', hair: '#1c1412', style: 'long', shirt: '#2ac8a0', pants: '#1e2430', shoes: '#ff6a3a' },
  nurse: { skin: '#e8b890', hair: '#5a2a1a', style: 'long', shirt: '#7ac8d8', pants: '#7ac8d8', shoes: '#f4f4f4' },
  delivery: { skin: '#a8744e', hair: '#141010', style: 'cap', cap: '#f07a2a', shirt: '#f07a2a', pants: '#2a2a32', shoes: '#2a2a2a' },
  teen: { skin: '#f0c8a4', hair: '#3a2416', style: 'curly', shirt: '#e8e4d8', hood: '#4a5ac8', pants: '#5a5a66', shoes: '#f4f4f4' },
  nightowl: { skin: '#dcb090', hair: '#8a8a90', style: 'short', shirt: '#3a3a4a', jacket: '#4a4034', pants: '#2c2c36', shoes: '#3a2a20', beard: true },
  angelos: { skin: '#e2b48e', hair: '#d8d8d8', style: 'cap', cap: '#5a5248', shirt: '#e8e0cc', jacket: '#6a5a44', pants: '#4a443c', shoes: '#2a201a', mustache: true },
  katina: { skin: '#ecc4a0', hair: '#b0402a', style: 'curly', shirt: '#f2c230', jacket: '#2a8a5a', pants: '#3a3a42', shoes: '#c8302a', glasses: true },
  thanasis: { skin: '#cf9a70', hair: '#1a1412', style: 'buzz', shirt: '#c8302a', pants: '#1c1c24', shoes: '#f4f4f4', beard: true },
  zoe: { skin: '#e8bc96', hair: '#3ac8c0', style: 'long', shirt: '#1e1e26', jacket: '#8a4ac8', pants: '#4a5a7a', shoes: '#f2c230' },
  eleni: { skin: '#eac09c', hair: '#2a1a12', style: 'long', shirt: '#f4f6f8', jacket: '#4a9ac8', pants: '#4a9ac8', shoes: '#f4f4f4', glasses: true },
  papadakis: { skin: '#e8bc98', hair: '#4a4038', style: 'bald', shirt: '#e8e8e8', jacket: '#7a6a54', pants: '#5a5044', shoes: '#2a201a', glasses: true, mustache: true },
  amara: { skin: '#6e4630', hair: '#120c0a', style: 'curly', shirt: '#f0f0f0', jacket: '#e07a20', pants: '#e07a20', shoes: '#f4f4f4' },
  bitcoin: { skin: '#eec6a2', hair: '#6a4a2a', style: 'short', shirt: '#1e2a3a', jacket: '#f2a020', pants: '#26262e', shoes: '#f4f4f4', shades: '#141414', chain: true },
  lazarou: { skin: '#e8c4a4', hair: '#e8e6e0', style: 'long', shirt: '#c8b890', jacket: '#4a5a3a', pants: '#6a5a44', shoes: '#4a3424', glasses: true, beard: true },
  rosa: { skin: '#d8a47c', hair: '#1e1410', style: 'long', shirt: '#d83a5a', pants: '#3a5a3a', shoes: '#5a3a2a', apron: '#4a8a4a' },
  vangelis: { skin: '#dcae88', hair: '#9a9a9a', style: 'cap', cap: '#26304a', shirt: '#8a9ab0', jacket: '#26304a', pants: '#26304a', shoes: '#1a1a1a', mustache: true },
  spyros: { skin: '#e6bc96', hair: '#8a8a8a', style: 'short', shirt: '#6a8ab0', pants: '#4a443a', shoes: '#3a2a20', glasses: true },
  voula: { skin: '#eec6a4', hair: '#e0b050', style: 'curly', shirt: '#c04a8a', pants: '#3a2a3a', shoes: '#8a2a4a' },
  dimitra: { skin: '#dca880', hair: '#f0f0f4', style: 'buzz', shirt: '#141418', jacket: '#2a2a38', pants: '#141418', shoes: '#c8ff3a', shades: '#c8ff3a', chain: true },
  pantelis: { skin: '#d49a6c', hair: '#c8a040', style: 'short', shirt: '#f2f230', pants: '#3a3a44', shoes: '#e04040' },
  stamatia: { skin: '#eac6a8', hair: '#eeeeee', style: 'curly', shirt: '#1e1e22', pants: '#1e1e22', shoes: '#1a1a1a', apron: '#5a5a62' },
  takis: { skin: '#e0b088', hair: '#2a1c14', style: 'cap', cap: '#c83030', shirt: '#d8c8a0', pants: '#5a4a3a', shoes: '#f4f4f4' },
  vasso: { skin: '#eac09a', hair: '#141014', style: 'long', shirt: '#6a2a8a', pants: '#2a2a2a', shoes: '#2a2a2a' },
  grigoris: { skin: '#d8a884', hair: '#8a8a8a', style: 'bald', shirt: '#f4f4f0', pants: '#4a4a4a', shoes: '#2a2a2a', apron: '#c83030', beard: true },
  manos: { skin: '#dca67e', hair: '#1a120e', style: 'long', shirt: '#2a3a3a', pants: '#2a2a2a', shoes: '#2a2a2a', apron: '#4a5a3a', beard: true },
  loukoumas: { kind: 'dog', skin: '#000', hair: '#e8c890', style: 'short', shirt: '#f2dcae', pants: '#000', shoes: '#000', jacket: '#3a7ad8' } } as unknown as Record<string, Look>;
Object.assign(LOOKS, cL);

interface N { id: string; name: string; look: string; plan: Plan; role: string; color: string; traits: string[]; talk: (g: Game, e: any) => Promise<void>; trainer?: TrainerDef; speed?: number; act?: any; cover?: string; card?: false; names?: string[]; hideIf?: string }
function person(n: N) {
  SCRIPTS['nb_' + n.id] = n.talk as any;
  add({ id: n.id, plan: n.plan, speed: n.speed, act: n.act, cover: n.cover, def: { id: n.id, x: 0, y: 0, dir: 'down', look: n.look, name: n.name, script: 'nb_' + n.id, trainer: n.trainer, hideIf: n.hideIf } });
  if (n.card !== false) PEOPLE.push({ key: n.id, name: n.name.toUpperCase(), look: n.look, role: n.role, color: n.color, names: n.names || [n.name.toUpperCase()], traits: n.traits });
}
const RED = '#d8483a', GOLD = '#e0a930', TEAL = '#2aa8b0', PURPLE = '#8a4ac8', GREEN = '#3aa860', ORANGE = '#e07a30', BLUE = '#3a7ad8', PINK = '#d85a9a';

// ------------------------------------------------------------------ the square
person({ id: 'angelos', name: 'Old Angus', look: 'angelos', role: 'Backgammon champion of the square.', color: GOLD, speed: 1.2,
  plan: [[0, null], [8, bench(X, 1, 'setting up the backgammon board')], [13, null], [17, bench(X, 1, 'waiting for his next victim')], [22, null]],
  traits: ['Undefeated at backgammon since 1981. He counts 1981 as a draw.', 'Plays for ten dollars. Says it\'s "for the honor". Keeps the ten dollars.', 'Mornings and evenings on the bench at the north end of the square.'],
  talk: async g => {
    const W = 'Old Angus', i = await g.ask(pick(['Sit. Ten dollars a game. I\'ll go easy on you. That\'s a lie.', 'You again? Good. My electricity bill came.', 'Backgammon isn\'t luck, boy. Luck is what losers call the dice.']), ['PLAY ($10)', 'JUST WATCH', 'BYE'], W, 2);
    if (i === 1) return g.say(pick(['Watch, then. Watching is free. Commenting is five dollars.', 'I played a tourist from Ohio once. Three days. He writes to me at Christmas.']), W);
    if (i !== 0) return; if (g.save.money < 10) return g.say('Ten dollars. Not ten promises.', W);
    let me = 0, him = 0; for (let r = 1; me < 2 && him < 2; r++) {
      sfx.play('tick'); const a = [1, 2].map(() => 1 + Math.floor(Math.random() * 6)), b = [1, 2].map(() => 1 + Math.floor(Math.random() * 6)), v = (q: number[]) => q[0] === q[1] ? q[0] * 4 : q[0] + q[1], A1 = v(a), B1 = v(b) + 0.5;
      if (A1 > B1) me++; else him++;
      await g.say(`(Round ${r}. You roll ${a.join('-')}${a[0] === a[1] ? ', doubles!' : ''}. He rolls ${b.join('-')}${b[0] === b[1] ? ', doubles.' : '.'} ${A1 > B1 ? 'You take it' : 'His round'}: ${me}-${him}.)`);
    }
    if (me > him) { g.addMoney(10); await g.say(pick(['...The board was tilted. The WIND was tilted. Take your money.', 'You played like a drunk goat and you won. That\'s backgammon.']), W); if (!today(g, 'tavliWin')) { g.set('tavliWin', g.day); respect(g, 1); } }
    else { g.addMoney(-10); await g.say(pick(['Thank you. That\'s the internet paid.', 'Ten dollars for a lesson. University costs more and teaches less.']), W); }
  } });
person({ id: 'katina', name: 'Trixie', look: 'katina', role: 'Lottery tickets. And opinions.', color: GREEN, speed: 1.9,
  plan: [[0, null], [8, spot(X, 24, 5, 'selling tickets outside the Rib Shack', { w: 1 })], [12, spot(X, 25, 15, 'selling tickets on the square', { w: 3 })], [15, spot(A, 20, 9, 'selling tickets on Grand Avenue', { w: 3 })], [19, spot(X, 27, 40, 'selling the last tickets', { w: 2 })], [22, null]],
  traits: ['Walks the whole neighborhood every day with a stick full of lottery tickets.', 'Sold the winning ticket in 2004. To her ex-husband. She doesn\'t talk about it. She talks about it constantly.', 'Scratch cards two dollars. Hope included.'],
  talk: async g => {
    const W = 'Trixie'; for (;;) {
      const i = await g.ask(pick(['Tickets! Fresh tickets! This one has your face on it. The number, I mean.', 'Two dollars. For two dollars you can\'t even buy a coffee, but you can buy a beach house.']), ['SCRATCH CARD ($2)', 'ANY GOSSIP?', 'BYE'], W, 2);
      if (i === 1) { await g.say(pick(['Peabody raised the building fees again. For the elevator. The building has no elevator.', 'Dolly told Walt she\'s leaving him. Third time this week. They were holding hands.', 'They say Johnny walks round the square at six every evening. Like a normal person! With Smiley behind him, like an umbrella.', 'Tommy the boxer cried at a film. I was there. I sold him the tissues.']), W); return; }
      if (i !== 0) return; if (g.save.money < 2) return g.say('Two dollars, my love. The lottery doesn\'t do credit.', W);
      g.addMoney(-2); await g.wait(0.3); const r = Math.random();
      if (r < 0.012) { g.addMoney(200); await g.say('(You scratch. A sun. A sun. A SUN.)'); await g.say('TWO HUNDRED! I SOLD IT! ME! TRIXIE! Where is my ex-husband? SOMEBODY CALL MY EX-HUSBAND!', W); respect(g, 2); return; }
      if (r < 0.10) { g.addMoney(15); await g.say('(Three cherries. Fifteen dollars.) '); } else if (r < 0.28) { g.addMoney(4); await g.say('(Two lemons. Four dollars. You feel like a businessman.)'); }
      else await g.say(pick(['(Nothing. A drawing of a sad donkey. It looks at you.)', '(Nothing. "TRY AGAIN", says the card. It sounds like your mother.)', '(So close! One more sun and... no, that\'s a fried egg.)']));
    }
  } });
person({ id: 'papadakis', name: 'Mr Peabody', look: 'papadakis', role: 'Building manager. Self-elected.', color: ORANGE, speed: 1.8,
  plan: [[0, null], [6, spot(X, 42, 41, 'sweeping your front door, loudly', { w: 1 })], [10, spot(X, 25, 40, 'reading other people\'s meters')], [13, null], [17, spot(X, 41, 42, 'waiting for people who owe building fees')], [22, spot(X, 41, 41, 'listening for music after quiet hours')], [23.5, null]],
  traits: ['Runs your building. Nobody voted. There is a sign that says there was a vote.', 'Collects the building fees. Knows who showers and for how long.', 'If you\'re paid up, he never saw you. The police find him very unhelpful.'],
  talk: async g => {
    const W = 'Mr Peabody';
    if (today(g, 'koinoPaid')) return g.say(pick(['Paid in full. A model tenant. I will tell nobody, it would ruin you.', 'I heard music last night. From YOUR apartment. It was good, I admit it.']), W);
    const i = await g.ask('Building fees! Twelve dollars. Heating, cleaning, light on the stairs, and the elevator.', ['PAY $12', 'WE HAVE NO ELEVATOR', 'LATER'], W, 2);
    if (i === 1) return g.say('And why do we have no elevator? Because nobody pays for the elevator!', W); if (i !== 0) return g.say('Later, he says. That\'s what it will say on this building\'s tombstone.', W);
    if (g.save.money < 12) return g.say('Your pockets are like the stairs. Dark and empty.', W);
    g.addMoney(-12); g.set('koinoPaid', g.day); respect(g, 1); if (g.wanted > 0) { g.addWanted(-1); await g.say('Correct! And if the police ask, I never saw you. I see EVERYONE. But not people who pay.', W); g.ui.toast('WANTED LEVEL -1'); } else await g.say('Correct! Sign here. And here. And here. This one is for my collection.', W);
  } });
person({ id: 'amara', name: 'Amara', look: 'amara', role: 'Three-pointers and big plans.', color: ORANGE, speed: 2.7,
  plan: [[0, null], [8, spot('petarSt', 14, 12, 'warming up', { w: 1 })], [11, null], [16, spot(X, 21, 26, 'shooting hoops at the playground', { w: 1 })], [20, spot(A, 26, 9, 'waiting for the training bus')], [22, null]],
  traits: ['Born and raised in Daybreak. Captain of the under-20s. Going pro, no question mark.', 'Bets five dollars a shot. Her mother thinks she collects coins.', 'Trains before breakfast. You were probably still awake.'],
  talk: async g => {
    const W = 'Amara', i = await g.ask(pick(['You and me. The bin is the basket. Five dollars. Scared?', 'Hoodie! You owe me a rematch and the hoodie owes me an apology.']), ['CLOSE SHOT ($5)', 'FROM THE BENCH ($5, PAYS 4x)', 'NO WAY'], W, 2);
    if (i === 2 || i < 0) return g.say(pick(['That\'s what I thought.', 'Smart. I haven\'t missed since breakfast.']), W); if (g.save.money < 5) return g.say('No coins, no court.', W);
    sfx.play('jump'); await g.wait(0.7); const hit = Math.random() < (i === 0 ? 0.52 : 0.24) * (g.zoapT > 0 ? 1.4 : 1);
    if (hit) { sfx.play('success'); g.addMoney(i === 0 ? 5 : 15); await g.say(i === 0 ? '(It bounces twice on the rim of the bin, thinks about its life, and drops in.)' : '(From the bench. Over the slide. Over a pigeon. IN. The playground goes silent.)'); await g.say(i === 0 ? 'Lucky. LUCKY.' : '...Okay. OKAY. Who ARE you?', W); if (i === 1 && !today(g, 'amaraWin')) { g.set('amaraWin', g.day); respect(g, 2); } }
    else { sfx.play('bump'); g.addMoney(-5); await g.say('(It hits the lamp post, the bench and a passing uncle.)'); await g.say('Five dollars, please. The uncle is free.', W); }
  } });
person({ id: 'bitcoin', name: 'Barry Bitcoin', look: 'bitcoin', role: 'Financial adviser. To himself, mostly.', color: GOLD, speed: 2.4,
  plan: [[0, spot('cafe', 9, 5, 'watching a graph go down')], [3, null], [12, spot(X, 14, 15, 'shouting into two phones across from Byte Me', { act: 'chat' })], [16, spot('netcafe', 3, 4, 'watching a graph')], [19, spot(A, 32, 9, 'explaining the future to a bus stop', { act: 'chat' })], [22, spot('cafe', 9, 5, 'watching a graph go down')]],
  traits: ['Bought at the top. Explains daily why that was genius.', 'Invents a new coin every week. Last week\'s was called BRISKET. It got eaten.', 'Give him twenty dollars today and see what they are tomorrow. Anything can happen. It usually does.'],
  talk: async g => {
    const W = 'Barry Bitcoin', inv = g.flag('btc') as { day: number; n: number } | null;
    if (inv) {
      if (g.day <= inv.day) return g.say(pick(['Your money is working! Don\'t disturb it! Come back tomorrow!', 'HODL, my friend. It means... it means wait.']), W);
      g.set('btc', null); const m = pick([0, 0, 0.5, 0.5, 1, 1.5, 2, 2, 3]), v = Math.round(inv.n * m);
      if (!v) return g.say('Good news and bad news. The bad news: it\'s all gone. The good news: you\'re an investor now. That\'s how it feels.', W);
      g.addMoney(v); return g.say(v > inv.n ? `TO THE MOON! ${v} dollars! Tell everyone! No, tell NOBODY! No, everyone!` : v === inv.n ? 'Exactly what you gave me. In this market, that\'s a miracle.' : `A small correction. Very healthy. Here\'s ${v} dollars of health.`, W);
    }
    const i = await g.ask(pick(['You\'re early. In five years you\'ll thank me. Or you won\'t find me.', 'New coin. PRETZEL. It has a hole in the middle, like the economy.']), ['INVEST $20', 'INVEST $100', 'NO THANKS'], W, 2);
    if (i > 1 || i < 0) return g.say('Have fun being poor! ...I\'m also poor. But I\'m having no fun.', W); const n = i ? 100 : 20;
    if (g.save.money < n) return g.say('You\'re even more broke than my clients.', W); g.addMoney(-n); g.set('btc', { day: g.day, n }); await g.say('Done. Come back tomorrow. Don\'t look at the graph. NEVER look at the graph.', W);
  } });
person({ id: 'lazarou', name: 'Professor Langley', look: 'lazarou', role: 'Archaeologist of rooftops.', color: TEAL, speed: 1.6,
  plan: [[0, null], [9, bench(P, 3, 'drawing the skyline')], [12, spot(X, 24, 21, 'staring at a rooftop', { d: 'up' })], [15, spot('themap', 4, 4, 'drinking bourbon with Mr BadLuck')], [18, spot(A, 53, 8, 'arguing with the museum')], [21, null]],
  traits: ['Forty years digging in the ground. Then he looked up.', 'Says the real archaeology of Port Mercy is on the roofs: antennas, cookie tins, secrets.', 'For fifteen dollars he marks a rooftop on your map where somebody left something today.'],
  talk: async g => {
    const W = 'Professor Langley', i = await g.ask('The ground is finished, young man. Everything good is on the roofs. I keep notes.', ['BUY A TIP ($15)', 'WHAT NOTES?', 'BYE'], W, 2);
    if (i === 1) return g.say('Tin boxes behind water tanks. Jars between flowerpots. People hide what they love and what they shouldn\'t. Often it\'s the same thing.', W); if (i !== 0) return;
    if (g.save.money < 15) return g.say('Science needs funding, my boy.', W);
    const L: { map: string; x: number; y: number }[] = []; for (const [m, d] of Object.entries(g.maps)) if (!d.indoor) for (const l of (d as any).loot || []) if (g.lootNow(l)) L.push({ map: m, x: l.x, y: l.y });
    if (!L.length) return g.say('Nothing today. The city is clean. It worries me. Keep your money.', W);
    const here = L.filter(l => l.map === g.save.map), t = pick(here.length ? here : L); g.addMoney(-15); g.set('noStoryGuide', false); g.set('wp', { ...t, label: 'Rooftop stash' });
    await g.say(`There. On your map. A roof ${t.map === g.save.map ? 'you can almost see from here' : `over by ${g.maps[t.map].name.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase())}`}. Find the ladder. Or fly, I don't judge.`, W); g.ui.toast('TRACKING: ROOFTOP STASH');
  } });
// Spyros & Voula: never apart, never agreeing
const couple = async (g: Game) => {
  const [a, b] = pick([
    [['Forty years I tell him, LEFT at the kiosk.', 'Dolly'], ['And forty years we arrive, don\'t we?', 'Walt']], [['She says I snore.', 'Walt'], ['The neighbors say he snores. In New Jersey.', 'Dolly']],
    [['We\'re getting divorced.', 'Dolly'], ['After lunch.', 'Walt']], [['He bought a boat. We live on a hill.', 'Dolly'], ['It was a very good price for a boat.', 'Walt']],
    [['Ask him what day it is today. Ask him!', 'Dolly'], ['...It\'s our anniversary. I have flowers at home. In the sink. I hope.', 'Walt']]]) as [string, string][];
  await g.say(a[0], a[1]); await g.say(b[0], b[1]);
  if (!today(g, 'coupleDay')) { g.set('coupleDay', g.day); const i = await g.ask('Young man! Tell us: who is right?', ['SHE IS', 'HE IS', 'YOU\'RE BOTH LOVELY'], 'Dolly', 2); if (i === 0) { await g.say('HA! Take a pretzel, my golden boy.', 'Dolly'); g.save.bag.koulouri = (g.save.bag.koulouri || 0) + 1; g.ui.toast('+1 PRETZEL'); } else if (i === 1) { await g.say('Finally! Here, five dollars. Don\'t tell her.', 'Walt'); g.addMoney(5); } else { await g.say('Ugh. A politician.', 'Dolly'); } }
};
const cp = (dx: number): Plan => [[0, null], [9, spot(X, 24 + dx, 36, 'arguing about directions', { act: 'chat' })], [13, spot('restaurant', 5 + dx, 8, 'having lunch and an argument', { act: 'chat' })], [16, spot(P, 30 + dx, 20, 'arguing in nature', { act: 'chat' })], [19, spot(X, 18 + dx, 21, 'taking their evening walk', { act: 'chat' })], [22, null]];
person({ id: 'spyros', name: 'Walt', look: 'spyros', role: 'Married 40 years. Allegedly happily.', color: PINK, speed: 1.6, plan: cp(0), names: ['WALT', 'DOLLY'], talk: couple, traits: ['Walt and Dolly do everything together, especially arguing.', 'He bought a boat. They live on a hill.', 'She announces the divorce every day around noon. Lunch usually fixes it.'] });
PEOPLE[PEOPLE.length - 1].name = 'WALT & DOLLY';
person({ id: 'voula', name: 'Dolly', look: 'voula', role: '', color: PINK, speed: 1.6, plan: cp(1), card: false, talk: couple, traits: [] });
person({ id: 'stamatia', name: 'Grandma Stella', look: 'stamatia', role: 'The heaviest shopping bags in Port Mercy.', color: PURPLE, speed: 1.1,
  plan: [[0, null], [7, spot(X, 6, 41, 'loading up at the market')], [10, spot(X, 14, 21, 'resting next to her bags')], [12, null], [17, spot('petarSt', 13, 6, 'visiting her sister', { act: 'chat' })], [20, null]],
  traits: ['Eighty-four. Carries more potatoes than a truck.', 'Pays in pie and blessings.', 'Knew your grandmother. Has notes.'],
  talk: async g => {
    const W = 'Grandma Stella'; if (today(g, 'bagsDay')) return g.say(pick(['You already helped me, my child. Go eat something.', 'Your grandmother would be proud. Surprised, but proud.']), W);
    const i = await g.ask('My child, these bags... My back is older than television.', ['CARRY THEM', 'I\'M BUSY'], W, 1); if (i !== 0) return g.say('Busy. In that hoodie. Go with God, busy boy.', W);
    g.set('bagsDay', g.day); await g.fadeTo(1); g.save.time += 20; await g.wait(0.5); await g.fadeTo(0); await g.say('(Four floors. Twenty-five pounds of potatoes. She walks ahead of you, telling you about 1967.)');
    g.save.bag.spanakopita = (g.save.bag.spanakopita || 0) + 1; g.ui.toast('+1 CHERRY PIE'); respect(g, 2); await g.say('Take this pie. And cut your hair. I can\'t see it, but cut it.', W);
  } });
// ------------------------------------------------------------------ fighters (they come back for more, see rematches in game.ts)
const T = (name: string, team: [string, number][], flag: string, money: number, intro: string, lose: string, after: string, range = 0): TrainerDef => ({ name, range, team, flag, money, intro, lose, after });
person({ id: 'thanasis', name: 'Tommy', look: 'thanasis', role: 'Boxer. Cries at films.', color: RED, speed: 3.4, act: 'box',
  trainer: T('TOMMY', [['hooligan', 13]], 'beatThanasis', 90, 'You want a round? One round. I\'ll be gentle. I\'m a gentle person. Ask my therapist.', 'Beautiful. BEAUTIFUL. Nobody\'s hit me like that since my cousin\'s wedding.', 'My nose is resting. Come back in a couple of days. I\'ll be better. You should worry.'),
  plan: [[0, null], [6, spot(P, 34, 24, 'shadow boxing at sunrise', { act: 'box' })], [10, spot(A, 25, 8, 'training outside the gym', { act: 'box' })], [14, spot('gyros', 1, 6, 'eating nine racks of ribs')], [16, spot(X, 25, 33, 'shadow boxing on the square', { act: 'box' })], [21, null]],
  traits: ['State amateur champion, 156 pounds. Once. The trophy holds his keys.', 'Up at six, boxing the air in Skyline Park. The air is losing.', 'Beat him and he\'ll thank you. Then he trains. Then he comes back.'], talk: async g => { await g.say('Left, left, right. The secret is breathing. And hitting people.', 'Tommy'); } });
person({ id: 'zoe', name: 'Zoey', look: 'zoe', role: 'Skater. The benches fear her.', color: PURPLE, speed: 3.2,
  trainer: T('ZOEY & THE BOARDS', [['graffiti', 10], ['graffiti', 10], ['hooligan', 11]], 'beatZoe', 70, 'This is our spot. You want to stand here? Land a trick or take a hit.', 'Ow. Okay. You can stand here. HERE. Not there.', 'We\'re healing. Skaters heal fast. See you in a few days, hoodie.', 2),
  plan: [[0, spot(A, 33, 23, 'grinding a loading ramp', { w: 1 })], [2, null], [14, spot(X, 25, 18, 'filming the same trick forty times', { w: 1 })], [18, spot(P, 38, 15, 'jumping over stoners', { w: 1 })], [22, spot(A, 33, 23, 'grinding a loading ramp', { w: 1 })]],
  traits: ['Broke two arms and one city bylaw.', 'Leads the Boards: three skaters, one working knee between them.', 'Moves all day: the square, the park, then the avenue at night.'], talk: async g => { await g.say('Did you film that? Tell me you filmed that.', 'Zoey'); } });
person({ id: 'pantelis', name: 'Brad', look: 'pantelis', role: 'Gym. Protein. Gym.', color: GOLD, speed: 2.4,
  trainer: T('BRAD & BROS', [['thug', 12], ['hooligan', 12]], 'beatPantelis', 85, 'Bro. Bro. Are you using this sidewalk? I need it for lunges. No? You\'re using it? BRO.', 'My... pump... it\'s gone...', 'I\'m on a rest week, bro. Muscles grow when you rest. In a few days: different story.', 2),
  plan: [[0, null], [9, spot(A, 27, 17, 'lifting a bin', { act: 'box' })], [13, spot('market', 7, 6, 'comparing yogurts')], [16, spot('kormazSt', 22, 11, 'lifting a Saint\'s motorbike')], [19, spot(X, 27, 9, 'flexing at a shop window')], [23, null]],
  traits: ['Skipped leg day once, in 2016. Still in counseling.', 'Eats fourteen yogurts a day. High protein. Obviously.', 'Says "bro" as a verb.'], talk: async g => { await g.say('Bro, do you even lift?', 'Brad'); } });
// ------------------------------------------------------------------ the avenue, the park, the night
person({ id: 'eleni', name: 'Ellen', look: 'eleni', role: 'Night-shift nurse.', color: BLUE, speed: 2.2,
  plan: [[0, spot(A, 48, 9, 'on a cigarette break from the night shift', { act: 'smoke' })], [6, spot(X, 26, 41, 'walking home')], [8, bench(X, 0, 'having a coffee before sleeping')], [10, null], [18, bench(P, 3, 'getting some air before work')], [21, spot(A, 48, 9, 'on her way to the hospital')]],
  traits: ['Works nights at the hospital off Grand Avenue. Sleeps when the sun is rude.', 'Patches people up for eight dollars. Free if you\'re half dead.', 'Knows by the bruise which of your friends you\'ve been fighting.'],
  talk: async g => {
    const W = 'Ellen', f = g.save.party[0], m = statOf(f, 'hp'); if (g.save.party.every(q => q.hp >= statOf(q, 'hp'))) return g.say(pick(['You look healthy. It\'s suspicious.', 'Drink water. Sleep eight hours. Ha! Ha ha. I can\'t even say it with a straight face.']), W);
    if (f.hp < m * 0.25) { await g.say('Sit. Don\'t talk. Who did this? Never mind, I know who did this. ...There. No charge. You scared me.', W); g.heal(); sfx.play('success'); g.ui.toast('CREW FULLY HEALED'); return; }
    const i = await g.ask('I have a first aid kit and eleven minutes. Eight dollars.', ['PATCH US UP ($8)', 'NO THANKS'], W, 1); if (i !== 0) return; if (g.save.money < 8) return g.say('The hospital doesn\'t pay me either. Come back with eight dollars.', W);
    g.addMoney(-8); g.heal(); sfx.play('success'); g.ui.toast('CREW FULLY HEALED'); await g.say('Done. Next time, duck.', W);
  } });
person({ id: 'rosa', name: 'Rosa', look: 'rosa', role: 'Flowers, for apologies and funerals.', color: RED, speed: 1.9,
  plan: [[0, spot('restaurant', 10, 7, 'selling roses table to table', { w: 1 })], [1, null], [9, spot(A, 46, 17, 'arranging buckets of flowers')], [14, spot('kritisSt', 8, 7, 'selling flowers on Creek St')], [18, spot(X, 27, 17, 'selling roses outside the restaurant')], [21, spot('restaurant', 10, 7, 'selling roses table to table', { w: 1 })]],
  traits: ['Can tell from your face what you did and which flower fixes it.', 'Sells Johnny a white rose every Friday. Nobody asks who it\'s for.', 'Her roses calm people down. Even policemen. Especially policemen.'],
  talk: async g => { const W = 'Rosa'; await g.say(pick(['Who did you upset? ...That many?', 'Red for love, white for sorry, yellow for "I crashed your car".']), W); await g.shop(['roses'], W); } });
ITEMS.roses = { name: 'Bunch of roses', price: 14, stars: 1, heal: undefined as any, desc: 'Nobody arrests a man carrying roses. -1 wanted star. Only works out of police sight.', icon: 'cup', color: '#d83a5a', brawl: false };
person({ id: 'vangelis', name: 'Old Vern', look: 'vangelis', role: 'Night watchman. Of what, unclear.', color: '#6a7aa0', speed: 1.6,
  plan: [[0, spot(A, 36, 17, 'walking his round', { w: 3 })], [3, spot(X, 26, 28, 'checking doors on the square', { w: 2 })], [6, spot('gyros', 7, 6, 'having breakfast. At the Smokehouse')], [8, null], [21, spot(A, 36, 17, 'walking his round', { w: 3 })]],
  traits: ['Has guarded the same warehouse since 1994. It\'s empty. He knows.', 'Works nights, sleeps days, has met the sun twice.', 'Tells you where the police are. He was one for a week.'],
  talk: async g => { const W = 'Old Vern'; if (g.wanted >= 1) { await g.say('They\'re looking for a hoodie. Go inside somewhere, or get in a dumpster and stay there. Second one is warmer.', W); return; } await g.say(pick(['Quiet night. I don\'t like it. I didn\'t like the loud one either.', 'You know what lives on the roofs at night? Cats. And at the last building, a man with a telescope. He waves.', 'Three o\'clock is the hour of the taxi drivers. Four o\'clock is the hour of the bakers. In between it\'s just you and me.']), W); } });
person({ id: 'dimitra', name: 'DJ Dee', look: 'dimitra', role: 'Plays The Map at night.', color: '#a8d830', speed: 2.2,
  plan: [[0, spot('themap', 12, 5, 'behind the decks at The Map', { act: 'chat' })], [4, null], [15, spot('kritisSt', 24, 12, 'carrying a crate of records')], [18, spot(P, 45, 25, 'recording birds for a remix')], [21, spot('themap', 12, 5, 'behind the decks at The Map', { act: 'chat' })]],
  traits: ['Vinyl only. Will fight you about it.', 'Records birds, buses and arguments and turns them into techno.', 'If the street respects you, the first beer is on her.'],
  talk: async g => { const W = 'DJ Dee'; if ((g.save.respect || 0) >= 15 && !today(g, 'djBeer')) { g.set('djBeer', g.day); await g.say('Mars! The street talks about you. Over my kick drum, sometimes. Here, on me.', W); g.save.bag.beer = (g.save.bag.beer || 0) + 1; g.ui.toast('+1 BEER'); return; } await g.say(pick(['That bus on Grand Avenue? 128 beats per minute between potholes. I sampled it.', 'No requests. ...What was the request? No.', 'Nile sends me beats at six in the morning. They\'re perfect. I hate him.']), W); } });
person({ id: 'loukoumas', name: 'Donut', look: 'loukoumas', role: 'Everybody\'s dog.', color: '#c8a060', speed: 2.8,
  plan: [[0, spot(X, 17, 20, 'asleep by the kiosk')], [8, spot(X, 17, 8, 'waiting outside the Rib Shack')], [11, spot(X, 20, 23, 'supervising the square', { w: 3 })], [15, spot('kritisSt', 13, 11, 'visiting Paris', { w: 1 })], [18, spot(X, 27, 15, 'waiting outside the restaurant')], [22, spot(X, 17, 20, 'asleep by the kiosk')]],
  traits: ['Blue collar, no owner, eleven names. This is the one he answers to.', 'Knows exactly when each kitchen closes.', 'Petting him makes everything a little better. Scientifically.'],
  talk: async g => { const n = 'Donut'; sfx.play('heart'); await g.say(pick(['(He leans his whole weight against your leg and sighs like a pensioner.)', '(Tail: yes. Ears: yes. Trust: complete.)', '(He gives you a paw. Then the other paw. Then he checks your pockets.)'])); if (!today(g, 'petDog')) { g.set('petDog', g.day); const f = g.save.party[0], m = statOf(f, 'hp'); f.hp = Math.min(m, f.hp + Math.round(m * 0.15)); g.ui.toast('YOU FEEL BETTER. +15% HP'); } const i = await g.ask('(He looks at your bag. Then at you. Then at your bag.)', ['GIVE HIM A PRETZEL', 'PAT HIS HEAD'], n, 1); if (i === 0) { if ((g.save.bag.koulouri || 0) > 0) { g.save.bag.koulouri--; await g.say('(Gone in one bite. You have a friend for life.)'); if (!today(g, 'feedDog')) { g.set('feedDog', g.day); respect(g, 1); } } else await g.say('(You have no pretzel. He forgives you. Slowly.)'); } } });
// ------------------------------------------------------------------ night shifts, so the shops never leave you hungry
const shift = (id: string, name: string, look: string, cover: string, talk: (g: Game) => Promise<void>, hideIf?: string) => person({ id, name, look, cover, card: false, hideIf, role: '', color: GREEN, traits: [], talk, plan: [[0, COVER[cover]]] });
const COVER: Record<string, any> = { kioskman: spot(X, 16, 18, 'on the night shift at the kiosk', { d: 'left' }), mkcashier: spot('market', 1, 6, 'on the night shift at the market'), cook: spot('gyros', 4, 2, 'on the late grill'), barista: spot('cafe', 8, 2, 'on the late shift at the coffeeshop') };
shift('takis', 'Toby', 'takis', 'kioskman', async g => { const i = await g.ask(pick(['Honey Bob is asleep. I\'m the nephew. Same prices, fewer stories.', 'Kiosk is open all night. The nephew is open all night. The nephew would like to go home.']), ['BUY', 'BYE'], 'Toby', 1); if (i === 0) await g.shop(['koulouri', 'frappe', 'cola', 'chips', 'beer', 'disguise'], 'Toby'); }, 'ch5Active');
shift('vasso', 'Vicky', 'vasso', 'mkcashier', async g => { await g.say(pick(['Night prices. They\'re the same prices. I just say it slower.', 'You, a hoodie, 3 a.m., chocolate. I could write a book.']), 'Vicky'); await g.shop(['koulouri', 'spanakopita', 'frappe', 'water', 'choco', 'beer', 'firstaid'], 'Vicky'); });
shift('grigoris', 'Greg', 'grigoris', 'cook', async g => { const i = await g.ask('Late grill. What\'s left is what\'s best. Full heal, $3.', ['YES', 'NO'], 'Greg', 1); if (i !== 0) return; if (g.save.money < 3) return g.say('Three dollars. Even at five in the morning.', 'Greg'); g.addMoney(-3); g.heal(); await g.say('Eat. Slowly. No? Fine. Fast, then. (Your crew is fully healed.)', 'Greg'); });
shift('manos', 'Manny', 'manos', 'barista', async g => { await g.say(pick(['Coffee at this hour? I don\'t judge. I pour.', 'Decaf? Get out. ...Joking. We don\'t have it.']), 'Manny'); await g.shop(['frappe', 'spanakopita'], 'Manny'); });
void HOOKS; (window as any).__scripts = SCRIPTS; (window as any).ITEMS_ = ITEMS;
