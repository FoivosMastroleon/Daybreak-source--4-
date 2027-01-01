// Dialogue & events. Story: Mars vs Johnny Brisket, Vincent Vale and the shop that keeps moving. Tone: dark satire.
// Each script is an async function: it can talk, ask, start battles, give items, set flags/objectives.
import { RM } from './widen';
import type { Game } from './game';
import type { Ent } from './world';

export type Script = (g: Game, e: Ent) => Promise<void>;
const ME = 'MARS';

/** Extension points filled by later modules (vehicles, side jobs) */
export const HOOKS: Record<string, any> = {};
export const SCRIPTS: Record<string, Script> = {
  // =============== PROLOGUE ===============
  async prologue(g) {
    await g.playIntro();                         // the opening film (intro.ts)
    g.loadMap('home', 1, 3, 'down');
    await g.fadeTo(0);
    g.ui.chapter('PROLOGUE', 'YESTERDAY');
    await g.wait(2.5);
    await g.say('*BZZZT* Your phone buzzes.');
    await g.say('"Mars! Champ! BYTE ME. Now. Or I make a little phone call to my friends in blue. Smiley face."', 'VINCENT (SMS)');
    await g.say('...Great. Just great. I was going to have such a productive day on this couch.', ME);
    await g.say('(The backpack. His video. And that shop next to the market where I picked it up. One day I\'m going back in there, and I\'m going to ask what\'s behind that door.)', ME);
    if (HOOKS.controlsCard && !(window as any).__noTips) await HOOKS.controlsCard(g);   // what the buttons do (tips.ts)
    g.objective('Go to BYTE ME, across Pluto St from the square.');
    g.ui.location(g.world.def.name);
  },

  // =============== COSMICON (B... the internet cafe) ===============
  async giorgio(g) {
    if (!g.flag('metGiorgio')) {
      await g.say('Mars! Champ! Sit. No, don\'t sit. Listen.', 'Vincent');
      await g.say('You remember our little movie? You, a backpack, a very green smell, from point A to point B? I watch it every night. Cinema.', 'Vincent');
      await g.say('Now. Johnny Brisket is out of prison. When Johnny is out, prices go up, people get nervous... and I need equipment.', 'Vincent');
      await g.say('The Rust Saints keep a laptop at their spot, the north end of the square. They never use it. They just WATCH it. Bring it to me.', 'Vincent');
      await g.say('The bikers?! They\'ll break my legs.', ME);
      await g.say('Or the police break your future. Choices, choices.', 'Vincent');
      await g.say('Pinky will keep an eye on you. Go get \'em, champ.', 'Vincent');
      g.set('metGiorgio');
      g.ui.chapter('CHAPTER 1', 'TECH SUPPORT');
      await g.wait(2);
      g.objective('Steal the Saints laptop at the north end of the square.');
      return;
    }
    if (!g.flag('hasLaptop')) { await g.say('The laptop, champ. The bikers. North end. Chop chop.', 'Vincent'); return; }
    if (!g.flag('laptopDelivered')) {
      await g.say('Ahh, look at all these stickers. "RIDE OR DIE". These bikers, so creative.', 'Vincent');
      await g.say('(He opens it. No photos, no emails. One file. A map: a forest that isn\'t on any map, a road that just stops, and under it... a moon. With house numbers.)');
      await g.say('What is THAT?', ME);
      await g.say('That, champ... is real estate.', 'Vincent');
      await g.say('(He closes the lid very gently, the way you close the door on a sleeping baby. Or a tiger.)');
      g.set('laptopDelivered'); g.reward(50);
      await g.say('Fifty dollars. Don\'t spend it all on "vegetables".', 'Vincent');
      await g.say('Now, my shopping list. One: a card cloner. The shop next to the market. The new owner keeps one behind the counter. Trust me.', 'Vincent');
      await g.say('How do you even know that?', ME);
      await g.say('I know everything that happens in that shop, champ. Everything.', 'Vincent');
      await g.say('Two: a Dolphin Zero. Little orange gadget, opens garages, cars, hotel minibars. A kid at the playground has one. Don\'t ask me how I know that either.', 'Vincent');
      await g.say('The shop opens tomorrow at ten. Go home, sleep. While you still sleep. Ha! Joke.', 'Vincent');
      g.objective('Get the card cloner (shop by the market, opens 10:00) and the Dolphin Zero (kid at the playground).');
      return;
    }
    if (!(g.flag('hasCloner') && g.flag('hasDolphin'))) {
      const left = [!g.flag('hasCloner') ? 'the card cloner from the shop by the market' : '', !g.flag('hasDolphin') ? 'the Dolphin Zero from the playground kid' : ''].filter(Boolean).join(' and ');
      await g.say(`Still waiting for ${left}. Tick tock, Mars.`, 'Vincent');
      return;
    }
    if (!g.flag('toolsDelivered')) {
      g.set('toolsDelivered');
      await g.say('A cloner AND a dolphin! You see? You have talent. Wasted on weed, but talent.', 'Vincent');
      g.reward(100);
      await g.say('This Dolphin Zero, though... cheap copy. I have three better ones. Keep it, a gift. It makes you feel like a hacker, no?', 'Vincent');
      const bag = g.save.gearBag || (g.save.gearBag = {}); bag.dolphin = (bag.dolphin || 0) + 1; g.coop?.gift({ gear: ['dolphin'] });
      await g.say('(Got the DOLPHIN ZERO accessory: your special move charges twice as fast. Equip it from the CREW menu.)');
      await g.say('One last little thing. Pinky has a bag outside. Take it to the Smokehouse across the square. Give it to the big man himself.', 'Vincent');
      await g.say('And champ? Don\'t open the bag.', 'Vincent');
      g.objective('Get the bag from Pinky outside BYTE ME and take it to the Smokehouse.');
      return;
    }
    if (!g.flag('ch1Done')) { await g.say('The bag, champ. Pinky. Smokehouse. It\'s not complicated.', 'Vincent'); return; }
    await g.say('Johnny says the price went up? Ha. Johnny always says that. Go home, champ. Somebody will call you.', 'Vincent');
  },
  async morello(g) {
    if (!g.flag('metGiorgio')) { await g.say('...', 'Pinky'); await g.say('Vincent\'s waiting. Inside. Don\'t touch the bike.', 'Pinky'); return; }
    if (g.flag('toolsDelivered') && !g.flag('hasBag') && !g.flag('ch1Done')) {
      await g.say('Here.', 'Pinky');
      await g.say('(Pinky hands you a heavy sports bag. It clinks a little, like a bag of wine glasses. And it\'s warm.)');
      await g.say('Straight to the restaurant. If you stop, I\'ll know. I always know.', 'Pinky');
      g.set('hasBag');
      g.objective('Take Pinky\'s bag to Johnny at the Smokehouse.');
      return;
    }
    if (g.flag('hasBag') && !g.flag('ch1Done')) { await g.say('Why are you still here? Smokehouse. Now.', 'Pinky'); return; }
    if (g.flag('hasLaptop') && !g.flag('laptopDelivered')) { await g.say('Nice laptop. Vincent will be pleased. I\'m never pleased.', 'Pinky'); return; }
    if (g.flag('ch1Done')) { await g.say('So now you know who we work for. Welcome to the family, errand boy.', 'Pinky'); return; }
    await g.say('I\'m watching you, Mars. Not in a good way.', 'Pinky');
    await g.say('(His rave glasses flash pink. It\'s the middle of the day.)');
  },
  async ncCashier(g) { await g.say('Two dollars an hour. Pay up front. Vincent\'s back room is... not for customers.', 'Cashier'); },

  // =============== C — the Kormaz hangout ===============
  async kormazPres(g) {
    if (g.flag('hasLaptop')) {
      await g.say('Our laptop walks off, and a stoner walks around smelling of guilt. Funny coincidence.', 'Saints President');
      await g.say('Run along, kid. We know where you live. Everybody knows where everybody lives.', 'Saints President');
      return;
    }
    await g.say('Rust Saints MC. We don\'t sell to kids, we don\'t shoot in daylight, and nobody calls the cops. That\'s the deal on this square.', 'Saints President');
    await g.say('Now Johnny\'s out and wants it all back. Tell your friends: the Saints aren\'t going anywhere.', 'Saints President');
  },
  async kormazGuy(g) { await g.say('These benches are for members. And grannies. You\'re neither.', 'Rust Saint'); },
  async prospect(g) {
    if (g.flag('hasLaptop')) { await g.say('You got lucky. Next time I bring the chain.', 'Prospect'); return; }
    await g.say('Club property, man. Don\'t even look at the laptop.', 'Prospect');
  },
  async obj_laptop(g) {
    if (!g.flag('metGiorgio')) { await g.say('A laptop covered in stickers: "RUST SAINTS MC — RIDE OR DIE". Not your problem. Yet.'); return; }
    const i = await g.ask('A laptop covered in Saints stickers. Grab it?', ['GRAB IT', 'LEAVE IT'], undefined, 1);
    if (i !== 0) return;
    const p = g.npc('prospect');
    p.bubble = '!'; p.bubbleT = 0.9; await g.wait(0.9);
    await g.say('HEY! That\'s club property, you little stoner!', 'Prospect');
    const r = await g.startBattle([['kormaz', 5]], 'PROSPECT', 0, [p]);
    if (r !== 'win') return;
    g.set('hasLaptop');
    g.addWanted(1.2);
    g.refreshWorld();
    await g.say('You grabbed the laptop!');
    await g.say('You have no idea what\'s on that thing, kid. I hope you never do.', 'Saints President');
    g.objective('Bring the laptop to Vincent at BYTE ME.');
  },

  // =============== A — Gioni's gyros restaurant ===============
  async goonOutside(g) {
    if (g.flag('hasBag') && !g.flag('ch1Done')) { await g.say('That\'s Vincent\'s bag. In. The boss is waiting. Don\'t make him wait more.', 'Goon'); return; }
    await g.say('Restaurant\'s open. Johnny\'s back. Order the brisket, compliment the sauce, leave.', 'Goon');
  },
  async gioni(g) {
    if (g.flag('hasBag') && !g.flag('ch1Done')) { await SCRIPTS.bagScene(g, g.npc('gioni')); return; }
    if (g.flag('ch1Done')) { await g.say('The errand boy. Tell Vincent the price went up. Every week, it goes up a little more.', 'Johnny'); return; }
    if (g.flag('metGioni')) { await g.say('Eat your brisket and go, stoner. I\'m busy being free.', 'Johnny'); return; }
    await g.say('You. The stoner. You know who I am?', 'Johnny');
    const i = await g.ask('You know who I am?', ['JOHNNY.', 'THE BARBECUE GUY?'], 'Johnny');
    if (i === 1) { await g.say('HAHAHA! The barbecue guy!', 'Smiley'); await g.say('...Smiley. Shut up.', 'Johnny'); }
    await g.say('Five years I was inside. Five years the bikers sat on my square like pigeons on a statue.', 'Johnny');
    await g.say('Now I\'m home. Tell everybody you see: the king is back.', 'Johnny');
    g.set('metGioni');
  },
  async bagScene(g) {
    await g.say('You put the bag on the table. Johnny unzips it without looking at you.', undefined);
    await g.say('(Inside: bundles of cash, stacks of shiny new bank cards with other people\'s names on them... and a pickle jar of powder that glitters like ground-up Christmas.)');
    await g.say('Vincent\'s weekly. Good. Fresh cards, fresh money, fresh Glass. Your friend with the computers is a good tenant.', 'Johnny');
    await g.say('...Tenant?', ME);
    await g.say('Everybody on this square pays me, stoner. The bikers forgot that. Vincent didn\'t. He works for me. Which means now... you work for me.', 'Johnny');
    await g.say('(The cards were made with the cloner you stole. The cash comes from the shop by the market. The powder comes from... nobody says. They all just look at the jar for a second too long.)');
    await g.say('Smiley. Let\'s see if the errand boy can take a punch.', 'Johnny');
    await g.say('With pleasure, boss. Boys!', 'Smiley');
    const r = await g.startBattle([['goon', 7], ['goon', 7], ['goon', 8]], 'JOHNNY\'S MEN', 0);
    if (r !== 'win') { await g.say('(Johnny\'s men threw you out on the street. The bag stayed with Johnny. Go back and finish what you started.)'); g.set('bagFightLost'); return; }
    g.set('ch1Done'); g.set('hasBag', false);
    await g.say('Heh. Not bad. Not good, but not bad.', 'Johnny');
    await g.say('Go tell Vincent: Johnny is back, and the price went up. And tell those bikers their holiday is over.', 'Johnny');
    g.reward(60); g.save.respect += 5; g.coop?.gift({ respect: 5 });
    await g.say('So that\'s it. Vincent blackmails me, Johnny owns Vincent, and I\'m the guy carrying the bags in between. And what the hell is Glass?', ME);
    await g.say('...I need a smoke. And a plan. Mostly a smoke.', ME);
    g.ui.chapter('END OF CHAPTER 1', 'TECH SUPPORT');
    await g.wait(3);
  },
  async chelo(g) { await g.say('Smiley. Remember the name. I\'ll be coming round for rent. Everybody pays rent. Even the pigeons.', 'Smiley'); },
  async waiter(g) { await g.say('Brisket sandwich, extra sauce. That\'s the whole menu now. Boss\'s orders. They come back every day. Same people. They stopped saying thank you, though.', 'Waiter'); },

  // =============== D — Bino the Greek & Nek the Freak ===============
  async bino(g) {
    await g.say('Who sent you? Johnny? JOHNNY SENT YOU?!', 'Beans');
    await g.say('*sniff* ...Sorry. Long night. Long week. Long life.', 'Beans');
    await g.say('We\'re a small business, you understand? Quiet. Discreet. Like the Saints, but with worse dental.', 'Beans');
  },
  async nek(g) {
    await g.say('Zeke the Freak. People call me that because of my... personality.', 'Zeke the Freak');
    await g.say('Beans is going to explode one day. I just want a front-row seat.', 'Zeke the Freak');
  },

  // =============== B — kiosk ===============
  async kiosk(g) {
    const i = await g.ask('What can I get you, kid?', ['BUY', 'GOSSIP', 'BYE'], 'Honey Bob', 2);
    if (i === 0) await g.shop(['koulouri', 'frappe', 'cola', 'chips', 'beer', 'disguise'], 'Honey Bob');
    else if (i === 1) {
      await g.say('Johnny\'s out, you heard? The whole square is holding its breath.', 'Honey Bob');
      await g.say('The bikers at the north end kept things quiet while he was gone. Now? Who knows.', 'Honey Bob');
      await g.say('Vincent from the internet cafe: nice suit, bad eyes. And that shop next to the market... opens, closes, opens, closes.', 'Honey Bob');
    }
  },

  // =============== shop C ===============
  async shopOwner(g) {
    const s = g.shopC();
    const lines: Record<string, string> = {
      'FLOWER SHOP': 'Fresh flowers! ...Business is slow. And the "fees" are high.',
      'VAPE SHOP': 'Mango ice, triple menthol, whatever you want. Just... don\'t tell anyone I\'m here.',
      'CREPERIE': 'Crepe with praline? Opened last week. I hope we last longer than the last guy.',
      'PHONES & CASES': 'Phone cases, chargers, screen repair. Every Friday a man comes for "rent". Not the landlord.',
      'NAILS & LASHES': 'Walk-ins welcome! The previous owner left all her stuff here. Weird, no?',
      'HOT DOG HOUSE': 'Best hot dogs in the square! Well... second best. Johnny\'s people told me to say that.',
      'CBD STORE': 'Totally legal, everything is legal here. Why are you looking at me like that?',
    };
    if (!g.flag('shopBack')) {   // the film showed him at this door; this is him coming back to it
      g.set('shopBack');
      await g.say('(You know this counter. Three weeks ago a different owner put a backpack on it and didn\'t look at you. The sign is new. The smell isn\'t: wet leaves.)');
      if (!g.flag('gameDone')) await g.say('(There\'s a door at the back, with light under it. A shop this small shouldn\'t have a back.)');
    }
    await g.say(lines[s.name] || 'Welcome! Welcome! ...Please buy something.', 'Owner');
    if (g.flag('laptopDelivered') && !g.flag('hasCloner')) {
      await g.say('(Behind the counter, half hidden under a pile of receipts: a card reader that definitely isn\'t for selling crepes.)');
      const i = await g.ask('Get the card cloner?', ['BUY IT ($80)', 'GRAB IT', 'SAY VINCENT SENT YOU', 'LEAVE'], undefined, 3);
      if (i === 0) {
        if (g.save.money < 80) { await g.say('Eighty dollars. You have... lint. Come back when you\'re rich, kid.', 'Owner'); return; }
        g.addMoney(-80);
        await g.say('A card reader? For eighty? Take it, take it. I never wanted it. Someone "lent" it to me.', 'Owner');
      } else if (i === 1) {
        await g.say('HEY! Put that down! KEVIIIN! BRANDOOON! There\'s a thief!', 'Owner');
        const r = await g.startBattle([['thug', 6], ['pickpocket', 6]], 'THE OWNER\'S NEPHEWS', 0);
        if (r !== 'win') return;
        g.addWanted(1.2);
        await g.say('Fine! Take it! I\'m calling... no. I\'m not calling anyone. Nobody calls anyone on this square.', 'Owner');
      } else if (i === 2) {
        await g.say('V-Vincent? ...Take it. Take it! And tell him I paid this week! I PAID!', 'Owner');
        await g.say('(Paid Vincent? For what? He\'s not the landlord... is he?)');
        g.set('clueGiorgioRent');
      } else return;
      g.set('hasCloner');
      await g.say('(Got the CARD CLONER. On the back there\'s a little sticker: "PROPERTY OF BYTE ME".)');
      g.set('clueNetZoneSticker');
      if (g.flag('hasDolphin')) g.objective('Bring the card cloner and the Dolphin Zero to Vincent at BYTE ME.');
      return;
    }
    await g.say(`(This place has had ${s.cycle + 1} different owner${s.cycle ? 's' : ''} since the game started.)`);
  },
  async oldman(g) {
    await g.say('That shop next to the market? Fifth owner this year. I swear it was on the other side of the market when I was a boy. New sign, big dreams, two weeks later: the shutter. Down it goes.', 'Old Man');
    await g.say('It always opens again. Somebody always thinks they\'ll be the lucky one.', 'Old Man');
  },

  // =============== services ===============
  async gyros(g) {
    const i = await g.ask('Ribs for the whole crew? Full heal, $3.', ['YES', 'NO'], 'Grill Man', 1);
    if (i !== 0) { await g.say('Your loss, my friend.', 'Grill Man'); return; }
    if (g.save.money < 3) { await g.say('No money, no ribs. Rules are rules.', 'Grill Man'); return; }
    g.addMoney(-3); g.heal();
    await g.say('With everything on it! No sauce. I make my own sauce, it\'s called salt. There you go. (Your crew is fully healed.)', 'Grill Man');
    await g.say('And don\'t tell Johnny you eat here. He takes it personally.', 'Grill Man');
  },
  async market(g) { await g.shop(['koulouri', 'spanakopita', 'frappe', 'water', 'choco', 'beer', 'firstaid'], 'Cashier'); },
  async barista(g) {
    const i = await g.ask('Cold brew? Or something else?', ['BUY', 'BYE'], 'Barista', 1);
    if (i === 0) await g.shop(['frappe'], 'Barista');
  },
  async regular(g) {
    await g.say('Beat somebody in the weeds by the south benches, then offer them a beer. Junkies, stoners, drunks...', 'Regular');
    await g.say('Half this square found friends that way. The other half found a lawyer.', 'Regular');
  },
  async obj_bed(g) {
    const i = await g.ask('Your bed. It knows you well.', ['NAP (2 HOURS)', 'SLEEP TILL 10:00', 'SLEEP TILL 22:00', 'NO'], undefined, 3);
    if (i === 3) return;
    await g.fadeTo(1);
    g.heal();
    for (const w of Object.values(g.worlds)) (w as any).resetTraffic?.();   // a new day: the streets are clear again
    g.world.traffic.catchUp(6, g.player);
    const day = Math.floor(g.save.time / 1440), m = g.save.time % 1440;
    if (i === 0) g.save.time += 120;
    else { const target = i === 1 ? 600 : 1320; g.save.time = (m < target ? day : day + 1) * 1440 + target; }
    const hot = g.wanted >= 1;
    if (hot) g.save.wanted = Math.max(0, g.wanted - (i === 0 ? 1 : 5));
    await g.wait(0.6);
    await g.fadeTo(0);
    await g.say(hot ? 'You slept it off and changed your hoodie. The cops are looking for someone else now. (Crew healed, wanted level down.)' : 'Zzz... You feel almost like a functioning adult. (Crew fully healed.)');
    if (g.shopC().open && g.flag('laptopDelivered') && !g.flag('hasCloner')) await g.say('(Through the window you hear a metal shutter rolling up across the square. The shop by the market is open.)');
    (g as any).slept = i;   // 0 = a nap, 1 = the whole night, 2 = till the evening
    if (SCRIPTS.onWake) await SCRIPTS.onWake(g, null as any);
  },
  async obj_tv(g) { await g.say('"...released yesterday after five years. Police say there is no reason for concern." Sure.'); },

  // =============== park & street flavour ===============
  async kid(g) {
    if (!(g.flag('laptopDelivered') && !g.flag('hasDolphin'))) { await g.say(g.flag('hasDolphin') ? 'Mom says I\'m not allowed to talk to you anymore.' : 'The punk took over the slide again!', 'Kid'); return; }
    await g.say('Look! A Dolphin Zero! I opened Mr. Peterson\'s garage with it. And a Voltra, and those have a PASSWORD. And the school bell.', 'Kid');
    const opts = ['TRADE A SNACK', 'JUST TAKE IT', 'LEAVE'];
    const i = await g.ask('The kid waves a little orange gadget at you.', opts, 'Kid', 2);
    if (i === 0) {
      const snack = ['koulouri', 'frappe', 'spanakopita'].find(k => (g.save.bag[k] || 0) > 0);
      if (!snack) { await g.say('You don\'t even have a pretzel? You\'re the worst criminal ever.', 'Kid'); return; }
      g.save.bag[snack]--;
      await g.say('A snack?! ...Okay, deal. Mom never buys me anything good.', 'Kid');
    } else if (i === 1) {
      await g.say('(You snatch the gadget out of a child\'s hands. In broad daylight. In a playground.)');
      await g.say('HEY! THAT MAN STOLE FROM MY SON! POLICE! SOMEBODY!', 'Mom');
      g.addWanted(1.6); g.save.respect = Math.max(0, g.save.respect - 3);
      await g.say('...New low, Mars. New low.', ME);
    } else return;
    g.set('hasDolphin');
    await g.say('(Got the DOLPHIN ZERO.)');
    if (g.flag('hasCloner')) g.objective('Bring the card cloner and the Dolphin Zero to Vincent at BYTE ME.');
  },
  async kid2(g) { await g.say('I\'m building a castle. It has a moat and a prison. Like Johnny.', 'Kid'); },
  async mom(g) { await g.say('That punk scares the children. Where are the Saints when you need them?', 'Mom'); },
  async shopper(g) { await g.say('A pretzel, two dollars! In my day it was a nickel and nobody got shot.', 'Shopper'); },
  async tamaloo(g) {
    await g.say('Mars. Bro. You look how I feel.', 'Tank');
    await g.say('Johnny\'s out, the bikers are nervous, Vincent\'s got you running errands... I can\'t even smoke on my own balcony without some gang beef.', 'Tank');
    const i = await g.ask('I\'m sick of all of it. Want some backup?', ['LET\'S GO', 'NOT NOW'], 'Tank', 1);
    if (i !== 0) { await g.say('Cool, cool. I\'ll be here. Being sick of it.', 'Tank'); return; }
    g.addTamaloo();
    await g.say('Tank joined the crew! (He fights next to you. A second player can control him: START on a 2nd controller.)');
  },
  async neighbor(g) { await g.say('Mars! You look terrible. Did you sleep, or did you just lie down?', 'Neighbor'); },
  async dog(g, e) { e.bubble = '♥'; e.bubbleT = 1.2; await g.say('Woof! (The only one on this square who doesn\'t want anything from you.)'); },

  // =============== Panorama ===============
  async panStoner(g) { await g.say('Bro. Bro. What if the trees are smoking US?', 'Stoner'); },
  async panStoner2(g) {
    await g.say('Nash\'s guys own this park now. The quality went up, the prices went up, the vibes went down.', 'Stoner');
    await g.say('There\'s this guy, Pete. Lives a few blocks from the square. He\'d lick a rusty bench for a joint. Legend.', 'Stoner');
  },
  async guitar(g) { await g.say('~ The song everybody with a guitar plays, but worse ~ ...Requests cost a cigarette.', 'Guitar guy'); },
  async pigeonLady(g) { await g.say('The pigeons know who the dealers are. They follow the crumbs. So do the police, eventually.', 'Pigeon lady'); },
  async jogger(g) { await g.say('Third lap. I jog here for my health. *cough* The air here is 40% oregano.', 'Jogger'); },

  async seller(g) {
    const i = await g.ask('Psst. Iron fists, blades, clubs, threads. No receipts, no questions.', ['BROWSE', 'NO THANKS'], 'Seller', 1);
    if (i === 0) await g.shopGear((await g.ui.choose(['WEAPONS', 'CLOTHES'], { cancel: 1, title: 'WHAT DO YOU NEED?' })) === 0 ? ['knuckles', 'pan', 'club', 'knife', 'chain', 'bat', 'nunchaku', 'golf', 'machete', 'taser', 'hammer'] : ['sneakers', 'tracksuit', 'leather', 'jeans', 'hoops', 'bandana', 'backpack', 'rave', 'kevlar', 'nightvis', 'signet'], 'Seller');
    else await g.say('Your loss. The square isn\'t getting any safer.', 'Seller');
  },

  // =============== Kormaz clubhouse ===============
  async kormazVP(g) {
    if (g.flag('hasLaptop')) { await g.say('Our laptop went missing. The President says it\'s "under investigation". Means someone\'s getting hurt.', 'Saints VP'); return; }
    await g.say('This is the Saints clubhouse. We fix bikes, we drink beer, we keep the square quiet. In that order.', 'Saints VP');
  },
  async clubBartender(g) {
    const i = await g.ask('Beer\'s for members. Non-members pay extra. You want one anyway?', ['BUY', 'NO'], 'Bartender', 1);
    if (i === 0) await g.shop(['beer'], 'Bartender');
  },
  async clubPool(g) { await g.say('Johnny\'s out, and the President wants us "calm". I\'m calm. Look how calm I am with this cue.', 'Rust Saint'); },

  // =============== Petar's block ===============
  async kyria(g) {
    await g.say('Pete? Third floor. He lives with his mother. Smokes like a chimney, that boy.', 'Neighbor');
    await g.say('And his mother has visitors. Two gentlemen in very nice shoes. They come for coffee. Very long coffees.', 'Neighbor');
  },

  async cop(g) { await g.say('You\'re the one from the description. Hands where I can see them!', 'Police'); },

  // =============== objects ===============
  async obj_bench(g) { await g.say('A green bench. The pigeons were here first.'); },
  async obj_dumpster(g) { await g.say('It\'s overflowing. It\'s been overflowing since 2019. Better not look too closely.'); },
  async obj_busstop(g) {
    // every area has a stop now: pick where to go
    const here = g.save.map;
    const dests = Object.entries(g.maps).filter(([id, m]: [string, any]) => !m.indoor && m.bus && id !== here).map(([id, m]: [string, any]) => ({ id, name: m.name as string }));
    const pretty = (n: string) => n.split(' ').map(w => /^\d|^MC$/.test(w) ? w : w[0] + w.slice(1).toLowerCase()).join(' ');
    const i = await g.ask('The timetable is a sticker with "SOON" written on it. Where to? ($1)', [...dests.map(d => pretty(d.name)), 'NOWHERE'], undefined, dests.length);
    if (i < 0 || i >= dests.length) return;
    if (g.save.money < 1) { await g.say('You check your pockets. Lint, a lighter, no dollar. You\'re walking nowhere.'); return; }
    const d = dests[i], b = (g.maps[d.id] as any).bus;
    g.addMoney(-1); g.set('tookBus');
    await g.say(((a: string[]) => a[Math.floor(Math.random() * a.length)])(['The bus arrives "soon"... which, today, means forty minutes.', 'Forty minutes later, a bus. The driver is eating a pretzel and steering with his knee.', 'The bus comes. It is full. You get on anyway. Public transit physics.']));
    g.save.time += 40;
    await g.travelWithLoading(d.id, b.ax, b.ay, 'down');
    await g.entered();
  },
  async obj_swings(g) { await g.say('The chains squeak. Every kid on the square learned to fly here.'); },
  async obj_slide(g) { await g.say('Somebody carved "RUST SAINTS 4 LIFE" into the slide.'); },
  async obj_bike(g) { await g.say('A motorbike. Touching it would be the last thing you touch.'); },
};
