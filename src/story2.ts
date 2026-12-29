// Chapters 2–7 and the endings. Dark satire, GTA-style missions.
// These override/extend the base scripts in story.ts (they fall back to them when no chapter event applies).
import { RM } from './widen';
import type { Game } from './game';
import type { Ent } from './world';
import { SCRIPTS, HOOKS } from './story';
import { makeFighter, LOOKS } from './data';
import { T, Dir } from './core';
import { makeEnt } from './world';

type Script = (g: Game, e: Ent) => Promise<void>;
const ME = 'MARS';
const base: Record<string, Script> = { ...SCRIPTS };
const L = (g: Game) => g.save.party[0].level;
const sms = (g: Game, who: string, text: string) => g.say(`"${text}"`, `${who} (SMS)`);

/** the morning they find the inspector: down to the square, a crowd behind the tape, and him in the grass under somebody's tiger blanket */
async function crimeScene(g: Game): Promise<() => void> {
  g.set('ch2Tape'); if (g.coop?.guest) { g.refreshNpcs(); return () => {}; }
  await g.fadeTo(1); if (g.save.map !== 'xaravgi') g.loadMap('xaravgi', 17, 19, 'left'); const p = g.player as any; p.x = p.fx = 17; p.y = p.fy = 19; p.px = 17 * T; p.py = 19 * T; p.dir = 'left'; p.faceA = undefined; g.refreshNpcs();
  const w = g.world, add = (id: string, look: string, x: number, y: number, dir: Dir) => { const e = makeEnt(id, x, y, dir, LOOKS[look], { id, x, y, dir, look, name: '' } as any); w.ents.push(e); return e; };
  const him = add('crimeman', 'suit', 15, 19, 'down') as any; him.px = 14.5 * T; him.py = 18.6 * T; const crowd = [add('crowd1', 'guy', 17, 21, 'left'), add('crowd2', 'yiayia', 15, 21, 'up'), add('crowd3', 'woman', 17, 18, 'left')].filter(e => !!e.look);
  HOOKS.act?.(g, him, 'sit', 90); him.blanket = 'tiger'; await g.wait(0.4); await g.fadeTo(0); let i = 0; for (const e of crowd) HOOKS.act?.(g, e, ['point', 'whisper', 'think'][i++ % 3], 6);
  return () => { for (const e of [him, ...crowd]) { const k = w.ents.indexOf(e); if (k >= 0) w.ents.splice(k, 1); } };
}

const S: Record<string, Script> = {
  // =================== hooks ===================
  async onWake(g) {
    if (g.flag('gunDone') && !g.flag('ch2Done')) return S.ch2End(g, null as any);
    if (HOOKS.restWake) await HOOKS.restWake(g);           // between.ts: the days between the chapters
  },
  async onEnter(g) {
    const m = g.save.map;
    if (m === 'kormazSt' && g.flag('raidPending')) return S.raid(g, null as any);
    if (m === 'xaravgi' && g.flag('ambushPending')) return S.ambush(g, null as any);
    if (m === 'petarHome' && g.flag('petarJoined') && !g.flag('ch3Done')) return S.sofaScene(g, null as any);
    if (m === 'netcafe' && g.flag('hasDrive') && !g.flag('beatMorello')) return S.morelloBlocks(g, null as any);
    if (m === 'restaurant' && g.flag('ch7Start') && !g.flag('ch7Inside')) return S.cheloFight(g, null as any);
    if (m === 'backroom' && g.flag('ch7Inside') && !g.flag('ch7Gioni')) return S.finale(g, null as any);
  },

  // =================== CHAPTER 2: THE KING IS BACK ===================
  async ch2Intro(g) {
    await g.say('*BZZZT*');
    await sms(g, 'PINKY', 'Smokehouse. Now. The boss wants his errand boy.');
    await g.say('...I liked it better when my phone only buzzed for pizza.', ME);
    g.set('ch2Start'); g.refreshNpcs();
    g.ui.chapter('CHAPTER 2', 'THE KING IS BACK');
    await g.wait(2.5);
    g.objective('Go to the Smokehouse. Johnny Brisket is waiting.');
  },
  async gioni(g, e) {
    if (!g.flag('ch2Start') || g.flag('ch7Start')) return base.gioni(g, e);
    if (!g.flag('rentAssigned')) {
      await g.say('There he is. My new employee. Sit. No, stand. Employees stand.', 'Johnny');
      await g.say('Today is rent day. Smiley is busy breaking a man\'s fingers, so YOU collect.', 'Johnny');
      await g.say('The kiosk. The Rib Shack on Everett St. The coffeeshop at the south end. Everybody pays Johnny. Five years they forgot. Today they remember.', 'Johnny');
      g.set('rentAssigned');
      g.objective('Collect Johnny\'s "rent": the kiosk, the Rib Shack (north of Everett St) and the coffeeshop at the south end.');
      return;
    }
    if (!(g.flag('rentKiosk') && g.flag('rentSouvlaki') && g.flag('rentCafe'))) { await g.say('Kiosk. Ribs. Coffee. I can count to three, stoner. Can you?', 'Johnny'); return; }
    if (!g.flag('rentDone')) {
      g.set('rentDone');
      await g.say('You see? Everybody pays. It\'s like the weather. Here, your cut.', 'Johnny');
      g.reward(60);
      await g.say('(Behind him, Smiley unscrews a pickle jar and taps two spoons of glitter into a pot the size of a bathtub. The sauce stops bubbling for a second. Then it starts again, slower.)');
      await g.say('...What did he just put in the sauce?', ME);
      await g.say('Glass. Secret ingredient. You know what a man wants after my brisket? Nothing. He wants NOTHING. No complaints, no lawyers, no new restaurant across the street. He just comes back tomorrow.', 'Johnny');
      await g.say('That\'s not a customer. That\'s a chair.', ME);
      await g.say('And who ever got robbed by a chair? Now. The bikers. They think they protect this square. Smiley, the towel.', 'Johnny');
      await g.say('(Smiley hands you a heavy kitchen towel. There\'s a pistol wrapped inside it.)');
      await g.say('Their clubhouse, up Orchard St. Hide this behind the bar. The police will get an anonymous call. Very anonymous.', 'Johnny');
      g.set('hasGun');
      g.objective('Plant the gun behind the bar in the Saints clubhouse (north up Orchard St)... or warn the Saints.');
      return;
    }
    if (!g.flag('gunDone')) { await g.say('Behind the bar. Clubhouse. Why are you still smelling my brisket?', 'Johnny'); return; }
    if (g.flag('sidedGioni')) { await g.say('The bikers are finished. You did good, stoner. Smiley can get your gear "improved". For family prices.', 'Johnny'); return; }
    await g.say('I hear things, stoner. I hear the bikers are still drinking beer and laughing. Get out of my restaurant.', 'Johnny');
  },
  async chelo(g, e) {
    if (g.flag('sidedGioni') && !g.flag('ch7Start')) {
      const i = await g.ask('Family discount on weapons work. You want your stuff harder, better, scarier?', ['UPGRADE GEAR', 'NO'], 'Smiley', 1);
      if (i === 0) await g.upgradeMenu('Smiley', 0.8);
      return;
    }
    return base.chelo(g, e);
  },
  async kiosk(g, e) {
    if (g.flag('rentAssigned') && !g.flag('rentKiosk')) {
      await g.say('Johnny\'s rent? Again? Five years I was free... Here. Forty dollars and my dignity. Mostly the forty dollars.', 'Honey Bob');
      await g.say('You know what scares me? The Wilsons from the second floor. They fought every night for thirty years. This week: nothing. They sit at the window. Both of them. Like plants.', 'Honey Bob');
      g.set('rentKiosk'); await S.rentCheck(g, e); return;
    }
    if (g.flag('ch2Done') && !g.flag('ch3Done') && g.flag('o2Book')) { await g.say('They found the inspector in front of my kiosk. In FRONT. Thirty years I sell newspapers here. Now I am the newspaper.', 'Honey Bob'); return base.kiosk(g, e); }
    return base.kiosk(g, e);
  },
  async gyros(g, e) {
    if (g.flag('rentAssigned') && !g.flag('rentSouvlaki')) {
      await g.say('Rent? I\'m a ribs man, not a bank! ...Fine. Take it. Half my regulars eat at Johnny\'s now anyway. I said hello to one yesterday. He looked at me like I was a TV that was off.', 'Grill Man');
      g.set('rentSouvlaki'); await S.rentCheck(g, e); return;
    }
    return base.gyros(g, e);
  },
  async barista(g, e) {
    if (g.flag('rentAssigned') && !g.flag('rentCafe')) {
      await g.say('Rent for Johnny? No. We pay the Saints. The Saints protect us. Boys? This kid wants our money.', 'Barista');
      const r = await g.startBattle([['gambler', L(g)], ['drunk', L(g) + 1]], 'COFFEESHOP REGULARS', 0);
      if (r !== 'win') return;
      await g.say('Okay, okay! Take it. But the Saints will hear about this. Everybody hears about everything here.', 'Barista');
      g.save.respect = Math.max(0, g.save.respect - 1);
      g.set('rentCafe'); await S.rentCheck(g, e); return;
    }
    return base.barista(g, e);
  },
  async rentCheck(g) {
    if (g.flag('rentKiosk') && g.flag('rentSouvlaki') && g.flag('rentCafe')) g.objective('Bring the rent to Johnny at the Smokehouse.');
    else g.ui.toast('RENT COLLECTED');
  },
  async clubBartender(g, e) {
    if (!(g.flag('hasGun') && !g.flag('gunDone'))) {
      if (g.flag('sidedGioni')) { await g.say('...We know it was you. Get out before I remember I\'m a violent man.', 'Bartender'); return; }
      return base.clubBartender(g, e);
    }
    await g.say('(The bar. The bartender has his back to you, choosing a very loud song. The towel is heavy in your hoodie.)');
    const i = await g.ask('What do you do with the gun?', ['HIDE IT BEHIND THE BAR', 'TELL THEM EVERYTHING', 'NOT NOW'], undefined, 2);
    if (i === 2) return;
    g.set('gunDone'); g.set('hasGun', false);
    if (i === 0) {
      await g.say('(You slide the towel behind the beer crates. Nobody sees. The jukebox plays a song about running away. Ironic.)');
      g.set('sidedGioni'); g.set('raidPending');
      g.objective('Get out of the clubhouse.');
      return;
    }
    await g.say('I need to talk to the boss. Johnny sent me with a gun. To plant. Here.', ME);
    await g.say('...', 'Bartender');
    await g.say('(The music stops. Twelve bikers turn around. The VP walks in from the garage, wiping his hands.)');
    await g.say('Johnny sends a stoner to frame us, and the stoner walks in and confesses. That\'s either very stupid or very brave, kid.', 'Saints VP');
    await g.say('I\'m going with "tired". I\'m tired of everybody on this square owning me.', ME);
    await g.say('Ha! Okay, kid. From today the Saints have your back. And our garage can upgrade your gear. Take our prospect with you. He needs the exercise.', 'Saints VP');
    await g.say('And the laptop? The map on it?', ME);
    await g.say('...We drew that map in \'09. Six of us went in. Four of us came out, and two of those just sit in the garden now. We didn\'t keep it to find the place, kid. We kept it so nobody else would.', 'Saints VP');
    g.set('sidedKormaz'); g.set('prospectJoined');
    g.addToCrew({ ...makeFighter('kormaz', L(g), 'THE PROSPECT'), look: 'prospect' });
    await g.say('(THE PROSPECT joined your crew! The Saints garage now upgrades your gear: talk to the VP outside the clubhouse.)');
    g.set('ambushPending');
    g.objective('Johnny will find out. Head back to the square... carefully.');
  },
  async raid(g) {
    (HOOKS as any).flightOff?.(g);   // (you may have come by air)
    g.set('raidPending', false); g.set('raidRun'); g.set('raidDrove', false);
    await g.say('(You step outside. Six police cars come screaming up Orchard St.)');
    await g.say('POLICE! EVERYBODY ON THE FLOOR! We had a very anonymous call!', 'Police');
    await g.say('(Through the window you see them pull a towel out from behind the bar. The Saints VP is in cuffs before he finishes his beer.)');
    await g.say('Kid! The laptop! Whoever has that map, don\'t let them FIND it!', 'Saints VP');
    await g.say('...Hey! You! In the hoodie!', 'Police');
    g.addWanted(2.3);
    g.objective('Lose the cops: take the ride you parked across the street, or run for it.');
  },
  async ambush(g) {
    (HOOKS as any).flightOff?.(g);
    g.set('ambushPending', false);
    await g.say('Look who it is. The stoner who talks to bikers. Johnny sends his regards.', 'Johnny\'s goon');
    const r = await g.startBattle([['goon', L(g) + 1], ['goon', L(g) + 1], ['goon', L(g) + 2]], 'JOHNNY\'S AMBUSH', 50);
    if (r !== 'win') { g.set('ambushPending', false); }
    g.objective('Get home and sleep. Tomorrow will be worse.');
  },
  async kormazVP(g, e) {
    if (g.flag('sidedKormaz')) {
      const i = await g.ask('The garage is open for friends of the club.', ['UPGRADE GEAR', 'TALK', 'BYE'], 'Saints VP', 2);
      if (i === 0) { await g.upgradeMenu('Saints VP', 1); return; }
      if (i === 1) { await g.say(g.flag('ch6Proof') ? 'So the landlord had our map all along. We should have burned it. Bikers are sentimental, that\'s the problem.' : 'Johnny wants a war, he gets a war. Just not before lunch.', 'Saints VP'); }
      return;
    }
    if (g.flag('sidedGioni')) { await g.say('(The VP\'s spot is empty. Someone has written "RIDE OR DIE" on the wall, and under it: "RAT".)'); return; }
    return base.kormazVP(g, e);
  },
  async kormazPres(g, e) {
    if (g.flag('sidedKormaz')) { await g.say('The kid who brought us the gun. You\'re alright. Weird, but alright.', 'Saints President'); return; }
    return base.kormazPres(g, e);
  },
  async ch2End(g) {
    await g.say('*BZZZT*');
    await sms(g, 'TANK', 'Bro. Wake up. Cops at the kiosk. They found somebody. Come down.');
    const w0 = await crimeScene(g);
    await g.say('(The whole square is standing behind the police tape. It\'s the health inspector. He\'s alive. Eyes open. A napkin from the Smokehouse in his pocket. Somebody asks him his name, and he looks at the question like it\'s a very small bird, far away.)');
    await g.say('He was asking what\'s in the sauce.', ME);
    g.set('ch2Done'); g.refreshNpcs(); w0();
    g.ui.chapter('END OF CHAPTER 2', 'THE KING IS BACK');
    await g.wait(3);
  },
  async bodyCops(g) { await g.say('Move along. Nothing to see. ...Okay, there\'s something to see. But HE can\'t see it either, so move along.', 'Police'); },

  // =================== CHAPTER 3: SKYLINE ===================
  async ch3Intro(g) {
    await g.say('*BZZZT*');
    if (g.flag('sidedGioni')) await sms(g, 'JOHNNY', 'Nash moves my Glass in Skyline Park. His runner is skimming. Find him. Find out what he knows.');
    else await sms(g, 'SAINTS VP', 'It\'s not only the sauce. A man called Nash is selling the stuff straight in Skyline Park. Find his runner. Find out where it comes from.');
    g.set('ch3Start'); g.refreshNpcs();
    g.ui.chapter('CHAPTER 3', 'SKYLINE');
    await g.wait(2.5);
    g.objective('Take the bus to Skyline Park (bus stop on Everett St) and find Nash\'s runner.');
  },
  async runner(g, e) {
    await g.say('Huh? Who\'s asking? ...Oh no. You\'re the stoner from Daybreak. The one everybody talks about.', 'Runner');
    await g.say('(He bolts!)');
    g.startChase(e, 30, async () => {
      await g.say('Okay okay OKAY! Don\'t hit me! Or hit me gently!', 'Runner');
      const r = await g.startBattle([['junkie', L(g) + 1], ['pickpocket', L(g) + 1]], 'NASH\'S RUNNER', 30, [e]);
      if (r !== 'win') return;
      await g.say('Fine! Nash does his meetings at Pete\'s place! Pete\'s MOTHER\'s place! Three blocks from your square! Coffee and business!', 'Runner');
      await g.say('Who\'s Pete?', ME);
      await g.say('Everybody knows Pete. He\'s always here. Somewhere. Licking something. ...Hey. You ever tried the stuff?', 'Runner');
      await g.say('Tried what?', ME);
      await g.say('(He opens his hand and BLOWS. A whole fistful of Glass, straight in your face. It doesn\'t sting. It rings.)');
      g.set('runnerCaught'); g.set('glassTrip'); g.refreshNpcs();
      if (HOOKS.badTrip) HOOKS.badTrip(g, 26);
      g.objective('...find... Pete...?');
    }, async () => {
      await g.say('(He\'s gone, lost in the pines. He\'ll be back at his spot later: talk to him again.)');
      e.x = e.home.x; e.y = e.home.y; e.px = e.x * 16; e.py = e.y * 16;
    });
  },
  /** the first trip lets go of him (called from between.ts when it has worn off) */
  async afterGlass(g) {
    g.set('glassTrip', false); g.set('glassBack');
    await g.say('(It lets go. You\'re on your knees in the grass. Your mouth tastes like a doorbell.)');
    await g.say('There was a forest. And a man in a hat. He waved at me.', ME);
    await g.say('(Nobody answers. Two junkies are staring at you from behind a tree, very pale.)');
    await g.say('He took the whole bag. He took the WHOLE BAG and he stood up.', 'Junkie');
    await g.say('Nobody stands up.', 'Junkie');
    g.objective('Find Pete somewhere in Skyline Park.');
  },
  async petarMeet(g) {
    await g.say('Bro. BRO. I saw the whole thing. My neighbor took one PINCH of that and now he waters his television. You took a bag and you said "ow".', 'Pete');
    await g.say('Also, you got anything? A snack? A smoke? I\'ll lick your shoe for it. Either shoe. Your choice.', 'Pete');
    const i = await g.ask('Pete looks at your shoes with genuine love.', ['GIVE HIM A SNACK', 'LET HIM LICK THE SHOE', 'NO'], 'Pete', 2);
    if (i === 2) { await g.say('That\'s okay. I\'ll be here. I\'m always here.', 'Pete'); return; }
    let licked = i === 1;
    if (i === 0) {
      const k = ['koulouri', 'frappe', 'spanakopita'].find(k => (g.save.bag[k] || 0) > 0);
      if (!k) { await g.say('No snack? ...I already offered the shoe. A deal is a deal.', 'Pete'); licked = true; }
      else { g.save.bag[k]--; await g.say('(Pete eats it in one bite, including the paper.)'); }
    }
    if (licked) await g.say('(He actually does it. Slowly. Respectfully. You will never forget this.)');
    await g.say('You\'re my best friend now. What do you need?', 'Pete');
    await g.say('Nash.', ME);
    await g.say('Mr. Nash! He comes for coffee. My mom makes the best coffee. He comes a LOT. Come home with me, you\'ll see!', 'Pete');
    g.addToCrew({ ...makeFighter('petar', L(g), 'PETE'), look: 'petar' });
    g.set('petarJoined'); g.refreshNpcs();
    await g.say('(PETE joined your crew! Weak, fast, and completely shameless.)');
    g.objective('Go with Pete to his place: three blocks east of the square along Mill St.');
  },
  async petarMom(g) {
    if (g.flag('ch3Done')) { await g.say('Petey says you are a good influence. Are you? You look tired, sweetheart. Sit, eat.', 'Pete\'s mom'); g.heal(); await g.say('(She feeds the whole crew. Everyone is fully healed.)'); return; }
    await g.say('Petey! You brought a friend!', 'Pete\'s mom');
  },
  async sofaScene(g) {
    await g.say('Petey! You brought a friend! Sit, sit, I\'m making coffee!', 'Pete\'s mom');
    await g.say('(On the good sofa: Nash in a suit. Next to him, Smiley, eating cookies from the good plate.)');
    await g.say('(whispering) Behind the sofa, bro. They don\'t like surprises. Or stoners. Or me.', 'Pete');
    await g.fadeTo(0.6);
    await g.say('(You crouch behind the sofa. Pete\'s mom serves the coffee like it\'s a state visit.)');
    await g.say('Johnny wants more. Twenty jars a week. First the square, then the park, then the whole east side.', 'Smiley');
    await g.say('The Landlord can only dig so fast. He opens the door at night, he closes it before breakfast. Those are his rules.', 'Nash');
    await g.say('So who is he, this Landlord?', 'Smiley');
    await g.say('Nobody sees him. I get a text and a door number. The number is never the same twice.', 'Nash');
    await g.say('And Redline? From over the hill? Half their block doesn\'t get out of bed anymore. They know where it comes from.', 'Smiley');
    await g.say('Let them come. We bury them in the playground.', 'Nash');
    await g.say('More coffee, Mr. Nash?', 'Pete\'s mom');
    await g.say('For you, madam? Always.', 'Nash');
    await g.say('She\'s lovely, your mother, Pete.', 'Smiley');
    await g.say('Thanks... I think?', 'Pete');
    await g.say('...Hey. Why is there a hoodie sticking out from behind the sofa?', 'Smiley');
    await g.say('RUN!', ME);
    await g.fadeTo(1);
    g.loadMap('petarSt', RM.x('petarSt', 11), RM.y('petarSt', 7), 'down');
    await g.fadeTo(0);
    await g.say('(Nash\'s men are already waiting on the street. One of them has a gun.)');
    const r = await g.startBattle([['goon', L(g) + 1], ['goon', L(g) + 1], ['gunman', L(g) + 1]], 'NASH\'S MEN', 90);
    if (r !== 'win') return;
    await g.say('A landlord. A door that moves. And somebody DIGS the stuff. Digs it where?', ME);
    await g.say('My mom\'s going to be so mad about the sofa.', 'Pete');
    g.set('ch3Done'); g.refreshNpcs();
  },

  // =================== CHAPTER 4: THE OTHER SIDE ===================
  async ch4Intro(g) {
    await g.say('*BZZZT*');
    await sms(g, 'UNKNOWN NUMBER', 'Hoodie. It\'s Beans. South end of the square. We need to talk. Come alone. Actually bring people. I\'m scared.');
    g.set('ch4Start');
    g.ui.chapter('CHAPTER 4', 'THE OTHER SIDE');
    await g.wait(2.5);
    g.objective('Talk to Beans at the south end of the square.');
  },
  async bino(g, e) {
    if (!(g.flag('ch4Start') && !g.flag('ch4Deal'))) return base.bino(g, e);
    await g.say('Johnny wants HALF. *sniff* Half! Of my business! I built this from nothing. From LESS than nothing!', 'Beans');
    await g.say('So we hit him first. Tonight Smiley\'s boys pick up a crate in Skyline Park. Not powder. The ROCKS. The stuff before they grind it. You keep them busy, we take the crate, everybody wins. Mostly me.', 'Beans');
    await g.say('Beans has had three coffees and four... other things. But he\'s right.', 'Zeke the Freak');
    await g.say('I\'ve had it in my face and I\'ve seen it in the sauce. I want to see what it is before they grind it. Fine. I\'m in.', ME);
    g.set('ch4Deal'); g.refreshNpcs();
    g.objective('Meet Beans at Skyline Park after 22:00. (Your bed has a "sleep till 22:00" option.)');
  },
  async nek(g, e) {
    if (g.flag('ch4Start') && !g.flag('ch4Deal')) return S.bino(g, e);
    return base.nek(g, e);
  },
  async binoDeal(g) {
    const h = g.hour;
    if (h > 5 && h < 21.5) { await g.say('Not NOW! Night! Ten o\'clock! The scary ten o\'clock, bro! *sniff*', 'Beans'); return; }
    await g.say('*sniff* They\'re late. Are they late? I\'m early. Am I early? What time is it? What year?', 'Beans');
    await g.say('(Headlights between the pines. Smiley\'s men get out of a black car with a wooden crate. The crate is humming. In B flat.)');
    await g.say('HEY! JOHNNY IS A COLD BRISKET AND YOU ARE HIS SAD LITTLE PICKLES!!', 'Beans');
    await g.say('...Beans. No.', 'Zeke the Freak');
    await g.say('Kill them all.', 'Gunman');
    await g.say('I\'m out! Zeke, cover me! I\'m taking the car! And the crate! Love you bro!', 'Beans');
    const r = await g.startBattle([['goon', L(g) + 1], ['goon', L(g) + 1], ['gunman', L(g) + 1], ['gunman', L(g) + 2]], 'SMILEY\'S CREW', 120, [], { allies: [['nek', L(g)]] });
    if (r !== 'win') return;
    await g.say('He ran. My own brother. He took the car. And the crate. And my jacket.', 'Zeke the Freak');
    await g.say('(One rock fell out of the crate. It\'s a crystal, long as a finger. If you hold it to your ear, somebody very far away is snoring.)');
    await g.say('That\'s not a rock. That\'s somebody\'s night.', ME);
    await g.say('I\'m done with him. I\'m with you now, Mars. People call me the Freak, but I\'m very loyal. Very.', 'Zeke the Freak');
    g.addToCrew({ ...makeFighter('nek', L(g), 'ZEKE'), look: 'nek' });
    g.set('ch4Done'); g.refreshNpcs();
    await g.say('(ZEKE THE FREAK joined your crew!)');
    g.objective('Get out of the park before anybody counts the crates.');
  },

  // =================== CHAPTER 5: REDLINE ===================
  async ch5Intro(g) {
    await sms(g, 'TANK', 'Bro, the news: Beans got stopped at a checkpoint with everything in the trunk. He\'s singing to the cops like it\'s a talent show.');
    await g.say('*BZZZT* *BZZZT* *BZZZT*');
    await sms(g, 'HONEY BOB', 'THEY ARE HERE. THE RED HOODS. THE WHOLE SQUARE. THEY TOOK MY KIOSK. MY KIOSK!!!');
    g.set('ch5Start'); g.set('ch5Active'); g.refreshNpcs();
    g.ui.chapter('CHAPTER 5', 'REDLINE');
    await g.wait(2.5);
    g.objective('Redline is taking the square! Beat their crews at the north end, the kiosk and the south end, then face Inkwell at the playground.');
  },
  async karaflodemon(g) {
    if (!(g.flag('beatPanaz1') && g.flag('beatPanaz2') && g.flag('beatPanaz3'))) {
      await g.say('First you beat my soldiers, little stoner. Then we talk. Then I hurt you.', 'Inkwell'); return;
    }
    await g.say('My sister is nineteen. She used to paint. Last month she ate a sandwich on this square, and now she sits in a kitchen and watches the wall. I am Inkwell. And I am going to burn this place until somebody tells me why.', 'Inkwell');
    await g.say('Brother, he\'s just a kid in a hoodie.', 'Nitro');
    await g.say('A kid who just beat our whole crew.', 'Alejandro');
    await g.say('It\'s not the square. It\'s the sauce. We\'re on the same side, man.', ME);
    await g.say('There are no sides. There is my sister, and there is everybody else.', 'Inkwell');
    await g.say('(Behind you, Johnny\'s men and the Saints step out together. For one night, nobody owns the square. Everybody defends it.)');
    const ents = [g.npc('karaflodemon'), g.npc('nioE'), g.npc('alejandroE')];
    const r = await g.startBattle([['viking', L(g) + 3], ['nio', L(g) + 1], ['alejandro', L(g) + 1]], 'INKWELL', 200, ents, { allies: [['goon', L(g)], ['kormaz', L(g)]] });
    if (r !== 'win') return;
    await g.say('(Inkwell goes down into the sandbox like a falling statue. He doesn\'t get up. He just lies there and looks at the sky.)');
    await g.say('...Find who digs it. Find him, and give her back.', 'Inkwell');
    await g.say('(Nitro drags him to their car. The car leaves. Without Alejandro.)');
    await g.say('They left me. My own brothers. Left me bleeding in a sandbox. With a plastic bucket.', 'Alejandro');
    await g.say('She\'s my sister too, stoner. You need a Redline?', 'Alejandro');
    g.addToCrew({ ...makeFighter('alejandro', L(g), 'ALEJANDRO'), look: 'alejandro' });
    g.set('ch5Done'); g.set('ch5Active', false); g.refreshNpcs();
    await g.say('(ALEJANDRO joined your crew!)');
    await g.say('(By morning, Johnny\'s men and the Saints are back to glaring at each other. The truce lasted exactly one night.)');
    g.ui.chapter('END OF CHAPTER 5', 'REDLINE');
    await g.wait(3);
  },

  // =================== CHAPTER 6: FOR RENT ===================
  async ch6Intro(g) {
    await sms(g, 'HONEY BOB', 'HONEY. THE SHOP PEOPLE HAD A MEETING. IN MY KIOSK. ALL ELEVEN. THEY WILL TALK TO YOU NOW. ASK THEM WHO THEY PAY.');
    await g.say('(You turn it over in your head. A shop that\'s never in the same place. A door with a different number every night. A man nobody has ever seen, who gets paid by everybody.)');
    g.set('ch6Start');
    g.ui.chapter('CHAPTER 6', 'FOR RENT');
    await g.wait(2.5);
    g.objective('Find out who the Landlord is. Ask whoever runs the shop by the market this week, or read the notice on its shutter.');
  },
  async shopOwner(g, e) {
    if (g.flag('ch6Start') && !g.flag('ch6Proof')) {
      await g.say('The landlord? I never met him. I pay a company. Every month a man in rave glasses comes for the cash. And at night he brings men with shovels. Through MY back room. They go in clean and they come out dirty.', 'Owner');
      await g.say('And when I can\'t pay... my bank card suddenly "has problems". Everybody\'s card has problems here.', 'Owner');
      await g.say('(The owner shows you the lease. At the bottom: "LANDLORD: BYTE ME LTD".)');
      return S.ch6Proof(g, e);
    }
    return base.shopOwner(g, e);
  },
  async ch6Proof(g) {
    await g.say('The map on the laptop. The cloner with the BYTE ME sticker. The Glass in Pinky\'s bag. The shop that closes the moment its owner is broke, and opens again somewhere else.', ME);
    await g.say('It\'s not a shop with a door in it. The shop IS the door. That\'s why it keeps moving. And he RENTS it. To flower ladies. So nobody ever asks what\'s in the back.', ME);
    await g.say('Vincent. The Landlord is Vincent.', ME);
    await g.say('And everything is on his computer. Including my video.', ME);
    g.set('ch6Proof'); g.set('ch6Heist'); g.refreshNpcs();
    g.objective('Sneak into Vincent\'s office through the back door of BYTE ME and steal his hard drive.');
  },
  async ncCashier(g, e) {
    if (g.flag('ch6Heist') && !g.flag('hasDrive')) { await g.say('Vincent\'s out. The sticky note says "Back at 6". Don\'t touch the back door. ...Why are you looking at the back door?', 'Cashier'); return; }
    return base.ncCashier(g, e);
  },
  async obj_pc(g) {
    if (g.save.map !== 'office') { await g.say('Somebody is losing very loudly at an online shooter.'); return; }
    if (g.flag('hasDrive')) { await g.say('An empty USB port where the drive used to be. Oops.'); return; }
    await g.say('Vincent\'s computer. An external drive is plugged in, labelled "TAXES (NOT REALLY)".');
    g.set('hasDrive');
    await g.say('(Got VINCENT\'S HARD DRIVE. Folders: "DOOR SCHEDULE", "TENANTS", "GLASS, TONS PER MONTH", "JOHNNY 20%"... and "MARS_MOVIE.mp4".)');
    await g.say('(And a text file called PEOPLE WHO CAME BACK. It has one name in it. Yours. Next to it: "KEEP CLOSE".)');
    g.objective('Get out of BYTE ME with the drive.');
  },
  async morelloBlocks(g) {
    await g.say('(Pinky is leaning on the front door. Rave glasses. In the dark. There\'s pine dirt on his boots.)');
    await g.say('Going somewhere, errand boy? That drive belongs to my boss. And my boss\'s boss.', 'Pinky');
    const r = await g.startBattle([['morello', L(g) + 2], ['dealer', L(g) + 1]], 'PINKY', 120);
    if (r !== 'win') { g.set('hasDrive', false); await g.say('(When you wake up, the drive is back on Vincent\'s desk. Try again.)'); g.objective('Sneak into Vincent\'s office through the back door of BYTE ME and steal his hard drive.'); return; }
    g.set('beatMorello');
    await g.say('You know why I wear these? The glasses? Because over there it never gets dark. You close your eyes and it\'s still THERE. Sweet dreams, errand boy.', 'Pinky');
    await g.say('(He crawls out toward his bike. He\'ll be back. They always come back.)');
    g.ui.chapter('END OF CHAPTER 6', 'FOR RENT');
    await g.wait(3);
  },

  // =================== CHAPTER 7: LAST ORDER ===================
  async ch7Intro(g) {
    await sms(g, 'JOHNNY', 'Little stoner. Pinky told me what you took. Come to my restaurant. Tonight we finish this. Bring an appetite.');
    g.set('ch7Start'); g.refreshNpcs();
    g.ui.chapter('CHAPTER 7', 'LAST ORDER');
    await g.wait(2.5);
    g.objective('Storm the Smokehouse: the guards outside, Smiley inside, then Johnny in the back room. (Upgrade your gear first!)');
  },
  async cheloFight(g) {
    await g.say('Rent\'s due, stoner. Everybody pays. Tonight you pay with your teeth.', 'Smiley');
    const r = await g.startBattle([['chelo', L(g) + 3], ['goon', L(g) + 1], ['gunman', L(g) + 1]], 'SMILEY', 150, [g.npc('chelo')]);
    if (r !== 'win') return;
    await g.say('Ugh... the boss... is in the back. He\'s tasting the sauce. He never used to taste the sauce.', 'Smiley');
    g.set('ch7Inside'); g.refreshNpcs();
    g.objective('The back room (door at the end of the bar). End it.');
  },
  async finale(g) {
    if (!g.flag('beatBackroom1')) {
      await g.say('Come in, come in. You like brisket? I make it myself. Every morning. Twenty years.', 'Johnny');
      await g.say('Boss, let us handle the kid.', 'Nash');
      await g.say('...', 'Pinky');
      const r = await g.startBattle([['nezoski', L(g) + 3], ['morello', L(g) + 2], ['gunman', L(g) + 2]], 'NASH & PINKY', 150, [g.npc('nezoskiB'), g.npc('morelloB')]);
      if (r !== 'win') return;
      g.set('beatBackroom1'); g.refreshNpcs();
    }
    await g.say('Five years inside. You know what I dreamed about in there? This square. Every night. And now I can\'t dream it anymore. I tasted too much.', 'Johnny');
    await g.say('This square was never yours, Johnny. It\'s not anybody\'s. It\'s a square.', ME);
    await g.say('Then I go where I can have it all to myself.', 'Johnny');
    await g.say('(He takes a brass door handle out of his apron, sticks it on the walk-in freezer, and turns. There\'s no freezer. There\'s dust, and stars, and no sound at all.)');
    if (g.flag('o5String')) await g.say('(Hank\'s String is warm around your neck. You are still you. You go through.)');
    const bag = g.save.bag; if ((bag.moonglass || 0) + (bag.dreamglass || 0) < 3) { bag.moonglass = (bag.moonglass || 0) + 3; g.ui.toast('+3 MOONGLASS: SMASH THEM IN THE FIGHT ({items})'); }
    const back = { x: g.player.x, y: g.player.y };
    await HOOKS.moonFight.go(g);
    const J = HOOKS.moonFight.spawn(g);
    await g.say('(The Moon. Johnny is standing on it in his apron, holding a cleaver, with a jar of Glass under his arm. He tips the whole jar into his mouth.)');
    await g.say('LOOK AT IT! No rent! No bikers! No police! ALL MINE!', 'Johnny');
    await g.say('Who\'s going to eat the brisket, Johnny?', ME);
    await g.say('...', 'Johnny');
    await g.say('(His skin starts to shine. Nothing you do is going to get through that. Unless you break something he\'s made of. Smash a crystal in the fight: {items}.)');
    const r = await g.startBattle([['gioni', L(g) + 5]], 'KING JOHNNY', 500, [J]);
    if (r !== 'win') return;                                   // you wake up at home; the back room waits
    await g.say('(It goes out of him like light out of a fridge when you close it. He sits down in the dust. He looks around for something to want.)');
    await g.say('Well. Somebody left a man on my floor.', 'Melissa');
    await g.say('What happens to him?', ME);
    await g.say('He wanted a kingdom. I have forty thousand rooms and one broom. We\'ll see. Go home, little man. And tell the one with the nice suit that I want my door back.', 'Melissa');
    J.hidden = true;
    await HOOKS.moonFight.home(g, back.x, back.y);
    await g.say('(The freezer is a freezer again. The handle comes off in your hand. In the doorway, Smiley takes off his cap.)');
    await g.say('The king is gone. Long live... the stoner?', 'Smiley');
    g.set('ch7Gioni'); g.set('hasHandle'); g.addWanted(2); g.refreshNpcs();
    g.objective('One last thing: take the door handle and the hard drive to Vincent at BYTE ME.');
  },
  async giorgio(g, e) {
    if (!(g.flag('ch7Gioni') && !g.flag('gameDone'))) return base.giorgio(g, e);
    await g.say('Mars! Champ! The hero of Daybreak! I always believed in you. Always!', 'Vincent');
    await g.say('(You put the hard drive on his desk. Then the door handle.)');
    await g.say('The Glass. The cards. The rent. My video. One copy goes to the police, one to the Saints, and one to a lady on the Moon who wants her door back.', ME);
    await g.say('...You know what I did before this? I sold time-shares. Same thing. You find a place that\'s nobody\'s and you put a price on it. Those people were ASLEEP, champ. They weren\'t using it.', 'Vincent');
    await g.say('Delete the video.', ME);
    await g.say('*sigh* ...Deleted. So? That handle opens it anywhere. Any door you like. You\'re the only one who ever walked in and came back whole. What are you going to do with it?', 'Vincent');
    await g.say('So... what now, bro?', 'Tank');
    const i = await g.ask('The handle is warm in your hand. What now?', ['SMASH THE DOOR', 'TAKE OVER THE TRADE', 'GIVE IT TO THE NEIGHBORHOOD'], ME);
    await g.fadeTo(1);
    if (i === 0) {
      g.set('endingSmash'); g.set('endingBus');
      await g.say('You put the handle on the sidewalk outside BYTE ME and drop Dolly\'s cast-iron stove on it. Four times. It makes a sound like a whole city breathing in.');
      await g.say('On a bench in Skyline Park, a man named Ray stands up and says, to nobody: "I want a sandwich." He cries about it for ten minutes. Then he goes and gets one.');
      await g.say('In a kitchen over the hill, a girl looks at a white wall and asks where her brushes are.');
      await g.say('3:40 AM. The night bus. Mars and Tank in the back row, sharing the last of the good stuff. They ride it all the way around, and get off at the same stop.');
    } else if (i === 1) {
      g.set('endingTrade'); g.set('endingChair');
      await g.say('The back room smells of smoke and money. Mars sits down in Johnny\'s chair. It\'s still warm.');
      await g.say('Smiley stands by the door. Nash\'s accountants bring the books. Vincent brings coffee, and nobody calls anybody champ.');
      await g.say('...First rule. Nobody digs near the playground.', ME);
      await g.say('"And the second rule, boss?" somebody asks. Mars thinks about it for a while. On a bench in Skyline Park, a man named Ray thinks about nothing at all.');
    } else {
      g.set('endingGive');
      await g.say('You screw the handle into the front door of the shop by the market. Then you take the shutter down and leave it in the dumpster that\'s been full since 2019.');
      await g.say('One by one they go in, the ones from the benches. Honey Bob holds the door. Old Hank stands inside with a lantern and a list. "Yours is the third tree. Yours is under the rock. One each. Don\'t be greedy, Walt."');
      await g.say('One by one they come out again. Ray wants a boat. Everybody tells him it\'s a terrible idea. He\'s never been so happy.');
      await g.say('A week later there\'s a new sign. It says OPEN. For the first time in its life, it stays that way.');
    }
    g.ui.chapter('THE END', 'DAYBREAK');
    await g.wait(4);
    await g.say('DAYBREAK. Story and world: Foivos. Thanks for playing.');
    await g.say('The square is yours now: keep exploring, fighting and recruiting.');
    g.set('gameDone'); g.refreshNpcs();
    await g.fadeTo(0);
    g.objective('THE END. Free roam: the square is yours.');
  },
  async gioniFinal(g) { if (g.flag('ch7Inside') && !g.flag('ch7Gioni')) return S.finale(g, null as any); },

  // =================== misc overrides ===================
  async obj_backdoor(g) { await g.say(g.save.map === 'netcafe' ? 'A door marked PRIVATE.' : 'The back room door. It smells of smoke and bad decisions.'); },
};

Object.assign(SCRIPTS, S);

// =================== mission guidance ===================
// Where the player should go next, as a single source of truth for the guide arrow.
export type Target = { map: string; x: number; y: number };
export function questTarget(g: Game): Target | null {
  const f = (k: string) => g.flag(k);
  const T = (map: string, x: number, y: number) => ({ map, x: RM.x(map, x), y: RM.y(map, y) });
  const bed = T('home', 0, 2), giorgio = T('netcafe', 6, 3), gioni = T('restaurant', 12, 5);
  if (f('gameDone') || (HOOKS as any).noArrow?.(g)) return null;
  const ext = HOOKS.mainTarget ? HOOKS.mainTarget(g) : null; if (ext) return ext;
  if (!f('metGiorgio')) return giorgio;
  if (!f('hasLaptop')) return T('xaravgi', 21, 10);
  if (!f('laptopDelivered')) return giorgio;
  if (!f('hasCloner') && !f('hasDolphin')) return g.shopC().open ? T('shopC', 4, 2) : T('xaravgi', 16, 24);
  if (!f('hasCloner')) return g.shopC().open ? T('shopC', 4, 2) : bed;
  if (!f('hasDolphin')) return T('xaravgi', 16, 24);
  if (!f('toolsDelivered')) return giorgio;
  if (!f('ch1Done')) return f('hasBag') ? gioni : T('xaravgi', 3, 14);
  if (!f('ch2Start')) return bed;
  if (!f('rentAssigned')) return gioni;
  if (!f('rentKiosk')) return T('xaravgi', 15, 17);
  if (!f('rentSouvlaki')) return T('gyros', 4, 2);
  if (!f('rentCafe')) return T('cafe', 8, 2);
  if (!f('rentDone')) return gioni;
  if (!f('gunDone')) return T('clubhouse', 10, 2);
  if (f('raidPending')) return T('kormazSt', 17, 10);
  if (f('ambushPending')) return T('xaravgi', 43, 2);
  if (!f('ch2Done')) return bed;
  if (!f('ch3Start')) return bed;
  if (!f('runnerCaught')) return T('panorama', 38, 22);
  if (!f('petarJoined')) return T('panorama', 23, 17);
  if (!f('ch3Done')) return T('petarHome', 5, 5);
  if (!f('ch4Start')) return bed;
  if (!f('ch4Deal')) return T('xaravgi', 18, 33);
  if (!f('ch4Done')) return (g.hour > 5 && g.hour < 21.5) ? bed : T('panorama', 31, 22);
  if (!f('ch5Start')) return bed;
  if (!f('ch5Done')) return !f('beatPanaz1') ? T('xaravgi', 17, 11) : !f('beatPanaz2') ? T('xaravgi', 17, 17) : !f('beatPanaz3') ? T('xaravgi', 17, 33) : T('xaravgi', 17, 24);
  if (!f('ch6Start')) return bed;
  if (!f('ch6Proof')) return g.shopC().open ? T('shopC', 4, 2) : T('xaravgi', 4, 28);
  if (!f('hasDrive')) return T('office', 4, 2);
  if (!f('beatMorello')) return T('netcafe', 6, 6);
  if (!f('ch7Start')) return bed;
  if (!f('ch7Inside')) return T('restaurant', 7, 7);
  if (!f('ch7Gioni')) return T('backroom', 5, 3);
  return giorgio;
}

/** the right objective for wherever the story is (old saves get their text from here when names change) */
export function objectiveNow(g: Game): string {
  const f = (k: string) => g.flag(k);
  if (f('gameDone')) return 'THE END. Free roam: the square is yours.';
  const steps: [boolean, string][] = [
    [!f('metGiorgio'), 'Go to BYTE ME, across Pluto St from the square.'], [!f('hasLaptop'), 'Steal the Saints laptop at the north end of the square.'], [!f('laptopDelivered'), 'Bring the laptop to Vincent at BYTE ME.'],
    [!f('hasCloner') || !f('hasDolphin'), 'Get the card cloner (shop by the market, opens 10:00) and the Dolphin Zero (kid at the playground).'], [!f('toolsDelivered'), 'Bring the card cloner and the Dolphin Zero to Vincent at BYTE ME.'],
    [!f('ch1Done') && !f('hasBag'), 'Get the bag from Pinky outside BYTE ME and take it to the Smokehouse.'], [!f('ch1Done'), 'Take Pinky\'s bag to Johnny at the Smokehouse.'], [!f('ch2Start'), 'Go home and sleep.'],
    [!f('rentAssigned'), 'Go to the Smokehouse. Johnny Brisket is waiting.'], [!f('rentKiosk') || !f('rentSouvlaki') || !f('rentCafe'), 'Collect Johnny\'s "rent": the kiosk, the Rib Shack (north of Everett St) and the coffeeshop at the south end.'], [!f('rentDone'), 'Bring the rent to Johnny at the Smokehouse.'],
    [!!f('ch2Wheels') && !f('ch2WheelsDone'), 'Steal a car or a bike (walk up to one and press {use}) and park it on the sidewalk across from the Saints clubhouse, north up Orchard St.'], [!f('gunDone'), 'Plant the gun behind the bar in the Saints clubhouse... or warn the Saints.'], [!f('ch2Done'), 'Get home and sleep. Tomorrow will be worse.'],
    [!f('ch3Start'), 'Go home and sleep.'], [!f('runnerCaught'), 'Take the bus to Skyline Park (bus stop on Everett St) and find Nash\'s runner.'], [!f('petarJoined'), 'Find Pete somewhere in Skyline Park.'], [!f('ch3Done'), 'Go with Pete to his place: three blocks east of the square along Mill St.'],
    [!!f('momCar') && !f('momCarDone'), 'Get Pete\'s mom\'s white Fiat back from Duke Auto on Grand Avenue (south down Pluto St), then drive it back to Pete\'s block.'], [!f('ch4Deal'), 'Talk to Beans at the south end of the square.'],
    [!!f('binoCar') && !f('binoCarDone'), 'Take Beans\' cousin\'s green car from Skyline Park (west road) to Duke\'s drop-off pad on Grand Avenue.'], [!f('ch4Done'), 'Meet Beans at Skyline Park after 22:00. (Your bed has a "sleep till 22:00" option.)'],
    [!!f('forestStart') && !f('forestDone'), 'Take the bus to Pinewood Ridge and find Old Hank, the beekeeper.'], [!f('ch5Start'), 'Go home and sleep.'], [!f('ch5Done'), 'Redline is taking the square! Beat their crews at the north end, the kiosk and the south end, then face Inkwell at the playground.'],
    [!f('ch6Start'), 'Go home and sleep.'], [!f('ch6Proof'), 'Find out who the Landlord is. Ask whoever runs the shop by the market this week, or read the notice on its shutter.'], [!!f('ch6Card') && !f('ch6CardGot') && !f('hasDrive'), 'Get the key card from Vincent\'s courier: he\'s at the Breeze gas station on Grand Avenue. He will run. Have wheels ready.'],
    [!f('hasDrive'), 'Sneak into Vincent\'s office through the back door of BYTE ME and steal his hard drive.'], [!f('beatMorello'), 'Get out of BYTE ME with the drive.'], [!f('ch7Start'), 'Go home and sleep.'], [!!f('ch7Ram') && !f('ch7Rammed'), 'The Smokehouse is shuttered. Steal a car and ram it through the terrace (the front door on the east side of the square). Fast.'],
    [!f('ch7Inside'), 'Storm the Smokehouse: the guards outside, Smiley inside, then Johnny in the back room.'], [!f('ch7Gioni'), 'The back room (door at the end of the bar). End it.'], [true, 'Take the hard drive to Vincent at BYTE ME.'] ];
  return steps.find(s => s[0])![1];
}
