// Wheels & side jobs: new main-story missions built around stealing and driving, the chop shop,
// and optional jobs (races, deliveries, fight night, bounties, a lost dog, Stavros' hot list).
import { RM } from './widen';
import { sfx } from './sfx';
import type { Game } from './game';
import type { Ent } from './world';
import type { MapDef } from './maps';
import { SCRIPTS, HOOKS } from './story';
import { LOOKS, GEAR, xpNeed } from './data';
import { Vehicle, newVehicle, label, tc } from './vehicles';
import { T, DX, DY, Dir } from './core';
import { makeEnt } from './world';
import { pathTo } from './schedule';
import { turn } from './walk';

type Script = (g: Game, e: Ent) => Promise<void>;
type Tgt = { map: string; x: number; y: number };
const ME = 'MARS';
const L = (g: Game) => g.save.party[0].level;
/** a target written in the original map coordinates (converted to the wider-street maps when read) */
const Tg = (map: string, x: number, y: number): Tgt => ({ map, get x() { return RM.x(map, x); }, get y() { return RM.y(map, y); } });
/** a target at a live position (already in current coordinates) */
const Tl = (map: string, x: number, y: number): Tgt => ({ map, x, y });
const AP = (p: { x: number; y: number }) => ({ x: RM.px('avenue', p.x), y: RM.py('avenue', p.y) });
const sms = (g: Game, who: string, text: string) => g.say(`"${text}"`, `${who} (SMS)`);
const f = (g: Game, k: string) => g.flag(k);
const prev: Record<string, Script> = { ...SCRIPTS };
const wrap = (name: string, fn: (g: Game, e: Ent, orig: Script) => Promise<void>) => { const o = prev[name] || (async () => {}); SCRIPTS[name] = (g, e) => fn(g, e, o); };
function giveGear(g: Game, id: string) { const b = g.save.gearBag || (g.save.gearBag = {}); b[id] = (b[id] || 0) + 1; g.ui.toast(`GOT: ${GEAR[id].name.toUpperCase()}`); g.coop?.gift({ gear: [id] }); }
function respect(g: Game, n: number) { g.save.respect += n; if (n) g.ui.toast(`RESPECT +${n}`); if (n > 0) g.coop?.gift({ respect: n }); }
const near = (g: Game, x: number, y: number, r: number) => { const p = g.player; return Math.hypot(p.px + 8 - x, p.py + 8 - y) < r; };
const vehOf = (g: Game, tag: string) => g.world.vehicles.find(v => v.tag === tag);
/** where a mission vehicle is now: this map first, then any other map still in memory (it stays where you left it) */
const vehT = (g: Game, tag: string): Tgt | null => {
  const v = vehOf(g, tag); if (v) return Tl(g.save.map, Math.floor(v.x / T), Math.floor(v.y / T));
  for (const [m, w] of Object.entries(g.worlds)) { if (m === g.save.map) continue; const o = (w as any).vehicles.find((q: Vehicle) => q.tag === tag); if (o) return Tl(m, Math.floor(o.x / T), Math.floor(o.y / T)); }
  return null;
};
const PAD = { get x() { return RM.px('avenue', 28 * T); }, get y() { return RM.py('avenue', 20.5 * T); } };   // Stavros' drop-off pad on the avenue
const onPad = (v: Vehicle) => Math.hypot(v.x - PAD.x, v.y - PAD.y) < 40;
(window as any).__pad = PAD;

// ---------------- extra map content ----------------
HOOKS.extendMaps = (maps: Record<string, MapDef>) => {
  maps.panorama.objs.push({ t: 'car', x: 2, y: 22, v: 2, c: '#3e6e4a', text: 'binocar' });
  maps.panorama.npcs.push(
    { id: 'lostdog', x: 35, y: 29, dir: 'left', look: 'dog2', script: 'lostdog', name: 'Biscuit', wander: 1, showIf: 'job_dog', hideIf: 'dogFound' },
    { id: 'bounty2', x: 50, y: 14, dir: 'left', look: 'dealer', name: 'Stan "the Fridge"', showIf: 'job_bounty', hideIf: 'beatBounty2',
      trainer: { name: 'THE FRIDGE', range: 4, team: [['boss', 13], ['dealer', 12], ['dealer', 12]], flag: 'beatBounty2', money: 120, intro: 'The old man sent you? For a few broken chairs? Bring it.', lose: 'Fine. FINE. I\'ll pay for the chairs.', after: 'Leave me alone, I\'m eating.' } },
  );
  maps.kormazSt.npcs.push({ id: 'bounty3', x: 2, y: 13, dir: 'right', look: 'pickpocket', name: 'Lenny Two-Phones', showIf: 'job_bounty', hideIf: 'beatBounty3',
    trainer: { name: 'LENNY TWO-PHONES', range: 4, team: [['pickpocket', 14], ['pickpocket', 14], ['thug', 15]], flag: 'beatBounty3', money: 140, intro: 'I didn\'t steal his phone. I stole BOTH his phones. Respect the craft.', lose: 'Okay! Here! Both phones! Take them!', after: 'I only have one phone now. Like an animal.' } });
  const nio = maps.xaravgi.npcs.find(n => n.id === 'nioE'); if (nio) nio.hideIf = 'ch5NioGone';
};

// ---------------- MAIN STORY: new missions ----------------
HOOKS.mainTarget = (g: Game): Tgt | null => {
  if (f(g, 'gameDone')) return null;
  if (f(g, 'ch2Wheels') && !f(g, 'ch2WheelsDone')) {
    if (g.drive) return Tg('kormazSt', 5, 8);
    const ride = g.world.vehicles.filter(v => !v.ai && !v.tag && !v.police).sort((a, b) => Math.hypot(a.x - g.player.px, a.y - g.player.py) - Math.hypot(b.x - g.player.px, b.y - g.player.py))[0];
    return ride ? Tl(g.save.map, Math.floor(ride.x / T), Math.floor(ride.y / T)) : Tg('xaravgi', 23, 10);
  }
  if (f(g, 'raidRun') && !g.drive && g.wanted >= 1 && g.save.map === 'kormazSt') { const v = g.world.vehicles.filter(v => !v.ai && !v.tag && !v.police).sort((a, b) => Math.hypot(a.x - g.player.px, a.y - g.player.py) - Math.hypot(b.x - g.player.px, b.y - g.player.py))[0]; if (v) return Tl('kormazSt', Math.floor(v.x / T), Math.floor(v.y / T)); }
  if (f(g, 'momCar') && !f(g, 'momCarDone')) {
    if (!f(g, 'momCarFree')) return Tg('avenue', 24, 18);
    if (g.drive?.tag === 'momcar') return Tg('petarSt', 11, 8);
    return vehT(g, 'momcar') || Tg('avenue', 30, 18);
  }
  if (f(g, 'binoCar') && !f(g, 'binoCarDone')) {
    if (g.drive?.tag === 'binocar') return Tg('avenue', 28, 20);
    return vehT(g, 'binocar') || Tg('panorama', 2, 22);
  }
  if (f(g, 'ch5Tail') && !f(g, 'ch5Tailed')) return Tg('avenue', 4, 13);
  if (f(g, 'ch6Card') && !f(g, 'ch6CardGot')) return Tg('avenue', 14, 7);
  if (f(g, 'ch7Ram') && !f(g, 'ch7Rammed')) {
    if (g.drive?.kind === 'car') return Tg('xaravgi', 28, 16);
    const ride = g.world.vehicles.filter(v => v.kind === 'car' && !v.ai && !v.tag).sort((a, b) => Math.hypot(a.x - g.player.px, a.y - g.player.py) - Math.hypot(b.x - g.player.px, b.y - g.player.py))[0];
    return ride ? Tl(g.save.map, Math.floor(ride.x / T), Math.floor(ride.y / T)) : Tg('xaravgi', 47, 36);
  }
  if (f(g, 'ch7Heat') && !f(g, 'ch7Cool')) return Tg('panorama', 30, 18);
  return null;
};

wrap('clubBartender', async (g, e, orig) => {
  if (f(g, 'hasGun') && !f(g, 'gunDone') && f(g, 'ch2Wheels') && !f(g, 'ch2WheelsDone')) { await g.say('(Not yet. Johnny\'s rule: getaway ride first. Steal something and park it across the street.)'); return; }
  return orig(g, e);
});
const binoGate = async (g: Game, e: Ent, orig: Script) => {
  if (f(g, 'ch4Start') && f(g, 'momCar') && !f(g, 'momCarDone')) { await g.say('I heard about the Fiat. Sort out Pete\'s mom first. I don\'t do business with distracted people. I\'m distracted enough for everybody.', 'Beans'); return; }
  return orig(g, e);
};
wrap('bino', binoGate); wrap('nek', binoGate);
wrap('binoDeal', async (g, e, orig) => {
  if (f(g, 'binoCar') && !f(g, 'binoCarDone')) { await g.say('The car first, pal. The "flour" doesn\'t deliver itself.', 'Beans'); return; }
  return orig(g, e);
});
// M4 · Chapter 5: tail Nio to the Panaz van
wrap('karaflodemon', async (g, e, orig) => {
  if (f(g, 'beatPanaz1') && f(g, 'beatPanaz2') && f(g, 'beatPanaz3') && !f(g, 'ch5Tailed')) {
    if (!f(g, 'ch5Tail')) {
      await g.say('You beat my children. Three crews. Impressive, for a vegetable.', 'Inkwell');
      await g.say('NITRO! Go to the van. Bring the bats. Bring the BIG bats.', 'Inkwell');
      await g.say('(Nitro jogs off towards the avenue, jumps on a bike and is gone.)');
      await g.say('Bro, if we find their van, we find everything they\'re bringing. Follow him. Not too close.', 'Tank');
      g.set('ch5Tail'); g.set('ch5NioGone'); g.refreshNpcs();
      g.objective('Get wheels and tail Nitro along Grand Avenue to the Redline van. Stay close enough not to lose him, far enough not to get spotted.');
      return;
    }
    await g.say('Why are you still here? Shouldn\'t you be following my brother, little detective?', 'Inkwell');
    return;
  }
  return orig(g, e);
});
wrap('giorgio', async (g, e, orig) => {
  if (f(g, 'ch7Heat') && !f(g, 'ch7Cool')) { await g.say('(Vincent waves you away from behind the glass, mouthing: "Not with HALF THE POLICE behind you! Lose them!")'); return; }
  return orig(g, e);
});

// ---------------- vehicle hooks ----------------
HOOKS.beforeSteal = async (g: Game, v: Vehicle): Promise<boolean | undefined> => {
  if (v.tag === 'momcar') {
    if (!f(g, 'momCarFree')) { await g.say('Hey! Hands off the merchandise, stoner!', 'Duke'); return false; }
    await g.say('(The keys are in it. Of course they are. It still smells of Pete\'s mom\'s perfume and fried peppers.)'); return true;
  }
  if (v.tag === 'binocar') {
    if (!(f(g, 'binoCar') && !f(g, 'binoCarDone'))) { await g.say('(A rusty green car. The trunk is held shut with a bungee cord and a prayer. Not your business.)'); return false; }
    await g.say('(The key is under the mat. The trunk smells like a pharmacy. Somewhere a police radio crackles.)');
    if (g.wanted < 2) g.save.wanted = 2; g.ui.toast('THE COPS ARE CURIOUS');
    return true;
  }
  if (v.tag === 'panazvan') { await g.say('(Redline van. Three padlocks, a dent shaped like a face, and a sticker: "HOW\'S MY DRIVING? RUN.".)'); return false; }
  if (v.tag === 'lefteris') { await g.say('Touch my car and I\'ll race you to the hospital.', 'Fast Larry'); return false; }
  if (v.tag === 'morello') {
    const m = g.world.ents.find(x => x.id === 'morello' && !x.hidden);
    if (m && !f(g, 'beatMorello')) {
      const i = await g.ask('Pinky\'s red CBR. Pinky is standing right next to it, polishing his rave glasses.', ['STEAL IT ANYWAY', 'LEAVE IT'], undefined, 1);
      if (i) return false;
      await g.say('Off. My. Bike.', 'Pinky');
      const r = await g.startBattle([['morello', L(g) + 2]], 'PINKY', 0, [m]);
      if (r !== 'win') return false;
      await g.say('...Take it. Enjoy it. I know where you live, Mars. I know where EVERYBODY lives.', 'Pinky');
      respect(g, 3); g.addWanted(1); g.set('stoleCBR');
      return true;
    }
  }
  return undefined;
};

HOOKS.onPark = (g: Game, v: Vehicle) => {
  if (f(g, 'ch2Wheels') && !f(g, 'ch2WheelsDone') && g.save.map === 'kormazSt' && Math.hypot(v.x - RM.px('kormazSt', 5.5 * T), v.y - RM.py('kormazSt', 8 * T)) < 64) {
    g.set('ch2WheelsDone');
    return async () => {
      await g.say(`(You park the ${label(v)} across from the clubhouse. A biker looks at it, looks at you, decides it\'s not his problem.)`);
      await sms(g, 'SMILEY', 'Good. Now the towel. Behind the bar.');
      g.objective('Plant the gun behind the bar in the Saints clubhouse... or warn the Saints.');
    };
  }
  return null;
};

HOOKS.driveTick = (g: Game, v: Vehicle) => {
  const m = g.save.map;
  if (m === 'xaravgi' && f(g, 'ch7Ram') && !f(g, 'ch7Rammed') && Math.hypot(v.x - RM.px('xaravgi', 28 * T + 8), v.y - RM.py('xaravgi', 15 * T + 8)) < 44) {
    if (v.kind !== 'car') { if (!(g as any).__ramHint) { (g as any).__ramHint = true; g.ui.toast('YOU NEED A CAR FOR THIS'); } return null; }
    if (Math.max(Math.abs(v.speed), (v as any).impact || 0) < 70) { if (!(g as any).__ramHint) { (g as any).__ramHint = true; g.ui.toast('FASTER! BACK UP AND FLOOR IT'); } return null; }
    g.set('ch7Rammed');
    return async () => {
      g.shakeT = 0.6; g.flash = 1; await g.wait(0.12); g.flash = 0;
      await g.say('(CRUNCH. The car goes through the terrace railing, two plastic tables, a menu board and the steel shutter, and stops with its nose inside the restaurant.)');
      await g.say('MY TERRACE! Do you know what a terrace costs in this neighborhood?!', 'Johnny\'s guard');
      g.exitVehicle();
      g.world.vehicles = g.world.vehicles.filter(x => x !== v);
      g.addWanted(1);
      g.objective('The way into the Smokehouse is open. Take out the guards, then go in.');
    };
  }
  if (Math.hypot(v.x - RM.px('xaravgi', 28 * T + 8), v.y - RM.py('xaravgi', 15 * T + 8)) > 60) (g as any).__ramHint = false;
  if (m === 'petarSt' && v.tag !== 'momcar' && f(g, 'momCarFree') && !f(g, 'momCarDone') && !(g as any).__wrongCar) { (g as any).__wrongCar = true; g.ui.toast('WRONG CAR: SHE WANTS HER WHITE FIAT (PIN SHOWS WHERE IT IS)'); }
  if (m === 'petarSt' && v.tag === 'momcar' && f(g, 'momCarFree') && !f(g, 'momCarDone')) return momHome(g);
  return null;
};
function momHome(g: Game) {
  {
    return async () => {
      if (f(g, 'momCarDone')) return; g.set('momCarDone');   // (online two can arrive with it at once: it's handed over once)
      const v = vehOf(g, 'momcar') || g.drive, w = g.world; g.exitVehicle(); await g.wait(0.3);
      // she comes out of the front door, runs to the car and hugs the hood
      const p = g.player as any; let mom: any = null;
      if (v && !g.coop?.guest) {
        const door = w.def.warps.find(q => q.to === 'petarHome') || { x: p.x, y: p.y - 3 }, nose = { x: v.x + Math.cos(v.ang) * 19, y: v.y + Math.sin(v.ang) * 19 };
        mom = makeEnt('momout', door.x, door.y + (w.blocked(door.x, door.y, p) ? 1 : 0), 'down', LOOKS.petarMom, { id: 'momout', x: door.x, y: door.y, dir: 'down', look: 'petarMom', name: 'Pete\'s mom' } as any); w.ents.push(mom); sfx.play('door');
        const spots = [[0, 9], [0, -9], [9, 0], [-9, 0], [8, 8], [-8, 8]].map(([a, b]) => ({ x: nose.x + a, y: nose.y + b })).filter(q => !(window as any).__walk.inside(g, q.x, q.y, 2.5)).sort((a, b) => Math.hypot(a.x - mom.px, a.y - mom.py) - Math.hypot(b.x - mom.px, b.y - mom.py)), to = spots[0] || nose, tx = Math.floor(to.x / T), ty = Math.floor(to.y / T);
        const path = pathTo(w, mom.x, mom.y, tx, ty, mom, true) || [], pts = path.map(((x: number, y: number) => (d: Dir) => { x += DX[d]; y += DY[d]; return { x: x * T, y: y * T }; })(mom.x, mom.y)); pts.pop(); pts.push({ x: to.x - 8, y: to.y - 8.5 });
        let t = 0; mom.gait = 'run'; await g.play(dt => { t += dt; const q = pts[0]; if (!q || t > 9) return true; const dx = q.x - mom.px, dy = q.y - mom.py, l = Math.hypot(dx, dy), k = 92 * dt; if (l <= k) { mom.px = q.x; mom.py = q.y; pts.shift(); } else { mom.px += dx / l * k; mom.py += dy / l * k; turn(mom, Math.atan2(dy, dx)); } mom.x = mom.fx = Math.round(mom.px / T); mom.y = mom.fy = Math.round(mom.py / T); return undefined; });
        mom.gait = ''; turn(mom, Math.atan2(v.y - mom.py - 8, v.x - mom.px - 8)); HOOKS.act?.(g, mom, 'hug', 5); sfx.play('heart'); (v as any).shakeT = 0.25;
      }
      try {
      await g.say('(Pete\'s mom runs down the stairs in slippers and hugs the hood before she hugs anybody.)');
      await g.say('My baby! Not a scratch! ...Why is there a sticker that says "PROPERTY OF DUKE"?', 'Pete\'s mom');
      await g.say('You\'re a good boy, Mars. Here. And take some cherry pie. Take three. You\'re too thin. Is it the drugs? It\'s the drugs.', 'Pete\'s mom');
      g.reward(120); g.giveAll({ spanakopita: 3 }); g.ui.toast('+3 CHERRY PIE');
      respect(g, 2);
      } finally { if (mom) { await g.fadeTo(1); const i = w.ents.indexOf(mom); if (i >= 0) w.ents.splice(i, 1); HOOKS.stageOff?.(g); await g.fadeTo(0); } }
      g.objective(String(g.flag('objAfterMom') || 'Find out what happens next.'));
    };
  }
}
const tickMid = HOOKS.driveTick;
HOOKS.driveTick = (g: Game, v: Vehicle) => {
  const r = tickMid(g, v); if (r) return r;
  const m = g.save.map;
  if (m === 'avenue' && v.tag === 'binocar' && !f(g, 'binoCarDone') && onPad(v) && Math.abs(v.speed) < 40) {
    g.set('binoCarDone');
    return async () => {
      g.exitVehicle();
      await g.say('Beans\' cousin\'s car. Flour, he says?', 'Duke');
      await g.say('Flour.', ME);
      await g.say('Flour. Good. I love flour. I\'ll make a cake. A very expensive cake.', 'Duke');
      g.world.vehicles = g.world.vehicles.filter(x => x !== v);
      g.reward(150);
      g.objective(String(g.flag('objAfterBino') || 'Meet Beans at Skyline Park after 22:00.'));
    };
  }
  // chop shop: sell any other stolen ride on the pad
  if (m === 'avenue' && onPad(v) && Math.abs(v.speed) < 12 && !v.tag?.match(/momcar|binocar/) && !(g as any).__padLock) {
    (g as any).__padLock = true;
    return () => sellRide(g, v);
  }
  if (!onPad(v)) (g as any).__padLock = false;
  return null;
};

function price(v: Vehicle) {
  if (v.tag === 'morello') return 400;
  if (v.police) return 260;
  if (v.kind === 'car') return Math.round((v.sport ? 200 : 90) * (/red/.test(label(v)) ? 1.2 : 1));
  if (v.kind === 'bike') return v.sport ? 160 : 80;
  return 45;
}
async function sellRide(g: Game, v: Vehicle) {
  if (!f(g, 'momCarDone')) { await g.say('I don\'t buy from strangers. ...Well. I don\'t buy from strangers TODAY. Come talk to me first.', 'Duke'); return; }
  const p = price(v);
  const hot = f(g, 'job_hotlist') === 'active' ? hotItem(g, v) : null;
  const i = await g.ask(v.tag === 'morello' ? `Is that... PINKY\'S CBR?! $${p}, and I never saw you, I never saw it, I was never born.` : `A ${label(v)}. I\'ll give you $${p}${hot ? ' (and it\'s on my hot list!)' : ''}.`, ['SELL IT', 'KEEP IT'], 'Duke', 1);
  if (i) return;
  g.exitVehicle();
  g.world.vehicles = g.world.vehicles.filter(x => x !== v);
  g.addMoney(p);
  await g.say(['(Two mechanics appear from nowhere. Forty seconds later it\'s nine boxes of parts.)', '(The mechanic is already unscrewing the plates before you close the door.)', '(Duke counts the cash twice and then once more for luck.)'][Math.floor(Math.random() * 3)]);
  g.set('ridesSold', (g.flag('ridesSold') || 0) + 1);
  if (f(g, 'blOwlDeal') && !f(g, 'hasOwl')) { g.set('hasOwl'); await g.say('And as promised: the old sailor\'s dollar. Ugly bird on the back. Take it before I get attached.', 'Duke'); g.ui.toast('GOT: THE LUCKY DOLLAR'); }
  if (hot) { g.set('hot_' + hot); g.ui.toast('HOT LIST: ' + hot.toUpperCase()); await checkHotList(g); }
}

// ---------------- SIDE JOBS ----------------
interface Job { id: string; title: string; giver: string; where: string; avail: (g: Game) => boolean; line: (g: Game) => string; target: (g: Game) => Tgt | null }
const SOUV: [Tgt, string][] = [
  [Tg('xaravgi', 38, 36), 'Mrs. Reed, the apartment under yours'], [Tg('kormazSt', 6, 8), 'the apartments across from the Saints'],
  [Tg('petarSt', 5, 8), 'Mrs. Kowalski on Pete\'s block'], [Tg('avenue', 52, 9), 'the old lady by the avenue apartments'],
];
const RACES: Record<number, { name: string; laps: number; speed: number; prize: number; gear: string }> = {
  1: { name: 'AVENUE SPRINT', laps: 1, speed: 96, prize: 150, gear: 'gloves' },
  2: { name: 'DOUBLE LOOP', laps: 2, speed: 110, prize: 250, gear: 'helmet' },
};
const JOBS: Job[] = [
  { id: 'dog', title: 'Lost Dog', giver: 'kioskman', where: 'Honey Bob, at the square kiosk', avail: g => !!f(g, 'ch1Done'),
    line: g => f(g, 'dogFound') ? 'Bring Biscuit back to Honey Bob.' : 'Find Honey Bob\'s dog, Biscuit, somewhere in Skyline Park.',
    target: g => f(g, 'dogFound') ? Tg('xaravgi', 15, 17) : Tg('panorama', 35, 29) },
  { id: 'souvlaki', title: 'Rib Rush', giver: 'cook', where: 'Grill Man, in the Rib Shack', avail: g => !!f(g, 'ch2Start'),
    line: g => { const s = g.flag('souvStep') || 0; return s >= SOUV.length ? 'Go back to the Grill Man.' : `Deliver order ${s + 1}/4 to ${SOUV[s][1]}. Fast!`; },
    target: g => { const s = g.flag('souvStep') || 0; return s >= SOUV.length ? Tg('gyros', 4, 2) : SOUV[s][0]; } },
  { id: 'hotlist', title: 'Duke\'s Hot List', giver: 'stavros', where: 'Duke, at Duke Auto on the avenue', avail: g => !!f(g, 'momCarDone'),
    line: g => `Sell Duke: ${['police', 'sportbike', 'red'].filter(k => !f(g, 'hot_' + k)).map(k => ({ police: 'a police car', sportbike: 'a sport bike', red: 'a red car' } as any)[k]).join(', ')}.`,
    target: () => Tg('avenue', 28, 20) },
  { id: 'races', title: 'Street Races', giver: 'lefteris', where: 'Fast Larry, at the gas station on the avenue', avail: g => !!f(g, 'ch2Start'),
    line: g => f(g, 'raceReady') ? 'Drive to the start line at the west end of Grand Avenue.' : `Talk to Fast Larry for race ${(f(g, 'race1') ? 2 : 1)}/2.`,
    target: g => f(g, 'raceReady') ? Tg('avenue', 4, 13) : Tg('avenue', 16, 15) },
  { id: 'fight', title: 'Fight Night', giver: 'kostas', where: 'Karl, outside Titan Boxing on the avenue', avail: g => !!f(g, 'ch3Start'),
    line: () => 'Win three rounds at Karl\' fight night outside Titan Boxing.', target: () => Tg('avenue', 39, 15) },
  { id: 'bounty', title: 'Bounties', giver: 'regular', where: 'the old regular, in the coffeeshop', avail: g => !!f(g, 'ch2Start'),
    line: g => { const n = [1, 2, 3].filter(i => f(g, 'beatBounty' + i)).length; return n >= 3 ? 'Collect your reward from the old regular in the coffeeshop.' : `Bounties ${n}/3: Big Mitch (avenue), "the Fridge" (Skyline Park), Lenny Two-Phones (Orchard St).`; },
    target: g => !f(g, 'beatBounty1') ? Tg('avenue', 56, 14) : !f(g, 'beatBounty2') ? Tg('panorama', 50, 14) : !f(g, 'beatBounty3') ? Tg('kormazSt', 2, 13) : Tg('cafe', 2, 4) },
];
const job = (id: string) => JOBS.find(j => j.id === id)!;
const jobState = (g: Game, id: string) => g.flag('job_' + id) as undefined | 'active' | 'done';
function startJob(g: Game, id: string) { g.set('job_' + id, 'active'); g.track('job:' + id); g.ui.toast('JOB STARTED: ' + job(id).title.toUpperCase()); g.refreshNpcs(); }
async function finishJob(g: Game, id: string, money: number, gear?: string, rp = 2) {
  g.set('job_' + id, 'done'); if (g.flag('activeJob') === id) g.set('activeJob', null);
  g.ui.toast('JOB COMPLETE: ' + job(id).title.toUpperCase()); sfx.play('success');
  g.reward(money); respect(g, rp); if (gear) giveGear(g, gear);
  const n = JOBS.filter(j => jobState(g, j.id) === 'done').length;
  if (n === JOBS.length) { await g.say('(Every job on the square, done. People nod at you in the street now. Some of them even mean it.)'); giveGear(g, 'crowbar'); }
}
HOOKS.jobTarget = (g: Game) => { const id = g.flag('activeJob'); return id && jobState(g, id) === 'active' ? job(id).target(g) : null; };
HOOKS.jobLine = (g: Game) => { const id = g.flag('activeJob'); return id && jobState(g, id) === 'active' ? job(id).line(g) : null; };
HOOKS.activeJobs = (g: Game) => JOBS.filter(j => jobState(g, j.id) === 'active').map(j => ({ id: j.id, title: j.title, line: j.line(g), target: j.target(g) }));
HOOKS.giverIds = (g: Game) => JOBS.filter(j => j.avail(g) && !jobState(g, j.id)).map(j => j.giver);
/** the Jobs section of the menu (pause.ts) */
HOOKS.jobsList = (g: Game) => JOBS.filter(j => j.avail(g) || jobState(g, j.id)).map(j => { const st = jobState(g, j.id); return { id: j.id, title: j.title, state: st === 'done' ? 'done' : st === 'active' ? 'active' : 'new', line: st === 'active' ? j.line(g) : '', where: j.where, giver: j.giver }; }).sort((p, q) => ['active', 'new', 'done'].indexOf(p.state) - ['active', 'new', 'done'].indexOf(q.state));
HOOKS.jobsTotal = JOBS.length;

// Lost dog — Agapoulas, the kiosk owner
wrap('kiosk', async (g, e, orig) => {
  const s = jobState(g, 'dog');
  if (s === 'active' && f(g, 'dogFound')) {
    await g.say('BISCUIT! My boy! Where were you? Skyline Park?! With the junkies?! ...He smells like a festival.', 'Honey Bob');
    await g.say('Take these. And from now on your pretzel is half price. No. Full price. But I\'ll smile.', 'Honey Bob');
    g.giveAll({ koulouri: 3 }); await finishJob(g, 'dog', 60);
    return;
  }
  if (!s && job('dog').avail(g) && await g.ui.choose(['TALK', 'ASK ABOUT WORK'], { cancel: 0, title: 'Honey Bob' }) === 1) {
    const i = await g.ask('Mars... you go to Skyline Park, yes? Everybody goes to Skyline Park. My dog Biscuit ran off there yesterday. Brown, small, judgmental.', ['I\'LL FIND HIM', 'NOT NOW'], 'Honey Bob', 1);
    if (i === 0) { startJob(g, 'dog'); g.ui.toast('TIP: MENU > JOBS'); }
    return;
  }
  return orig(g, e);
});
SCRIPTS.lostdog = async (g) => {
  await g.say('(A small brown dog looks at you like you owe it money. Its tag says BISCUIT.)');
  await g.say('Come on, buddy. Your dad is worried. He\'s also selling cigarettes to minors, but he\'s worried.', ME);
  await g.say('(Biscuit lets you pick him up. He weighs exactly as much as a bag of oranges.)');
  g.set('dogFound'); g.refreshNpcs();
};
// Souvlaki Rush — the Grill Man
wrap('gyros', async (g, e, orig) => {
  const s = jobState(g, 'souvlaki');
  if (s === 'active' && (g.flag('souvStep') || 0) >= SOUV.length) {
    await g.say('Four orders, all hot! You\'re hired. Not really. But take my old apron. It\'s grease-proof.', 'Grill Man');
    await finishJob(g, 'souvlaki', 40, 'apronArmor'); return;
  }
  if (s === 'active' && !g.watch) { await g.say('The orders are getting cold! Move!', 'Grill Man'); startSouvTimer(g); return; }
  if (!s && job('souvlaki').avail(g) && await g.ui.choose(['TALK', 'ASK ABOUT WORK'], { cancel: 0, title: 'Grill Man' }) === 1) {
    const i = await g.ask('My delivery boy quit. Well, he got arrested. Same thing. Four orders, 70 seconds each, $25 a bag. Got wheels?', ['DELIVER', 'NOT NOW'], 'Grill Man', 1);
    if (i === 0) {
      if (g.watch) { await g.say('You look busy. Come back when you\'re not being chased by something.', 'Grill Man'); return; }
      startJob(g, 'souvlaki'); g.set('souvStep', 0);
      await g.say('My scooter? Stolen. Last week. Steal another one, everybody does. Go! Go! Go!', 'Grill Man');
      startSouvTimer(g);
    }
    return;
  }
  return orig(g, e);
});
function startSouvTimer(g: Game) {
  g.watch = {
    label: 'DELIVERY', t: 70, max: 70,
    tick: () => { const s = g.flag('souvStep') || 0, t = SOUV[s]?.[0]; return t && g.save.map === t.map && Math.abs(g.player.x - t.x) + Math.abs(g.player.y - t.y) <= 1 ? 'win' : null; },
    onWin: async () => {
      const s = g.flag('souvStep') || 0;
      if (g.drive && Math.abs(g.drive.speed) > 20) g.drive.speed = 0;
      await g.say(['Is it still hot? It\'s still hot! Here, keep the change. There is no change.', 'You\'re not the usual boy. The usual boy had a face tattoo. I like you better.', 'Finally! I ordered it during the news. The NEWS, boy!', 'Bless you. Tell Grill Man the sauce is too much. No, don\'t tell him, he cries.'][s % 4], 'Customer');
      g.addMoney(25); g.set('souvStep', s + 1);
      if (s + 1 < SOUV.length) startSouvTimer(g); else g.ui.toast('ALL DELIVERED: BACK TO GRILL MAN');
    },
    onFail: async () => { await g.say('(Your phone buzzes: "ORDER CANCELLED. Customer rating: 1 star. Comment: cold, like my ex.") Talk to the Grill Man to try that order again.'); },
  };
}
// Bounties — the cafe regular
wrap('regular', async (g, e, orig) => {
  const s = jobState(g, 'bounty');
  if (s === 'active' && [1, 2, 3].every(i => f(g, 'beatBounty' + i))) {
    await g.say('All three? Mitch, the Fridge AND Lenny? ...I only posted those to feel important. Here, here. Take it before I change my mind.', 'Regular');
    await finishJob(g, 'bounty', 300, undefined, 4); return;
  }
  if (!s && job('bounty').avail(g) && await g.ui.choose(['TALK', 'ASK ABOUT WORK'], { cancel: 0, title: 'Regular' }) === 1) {
    const i = await g.ask('You fight, yes? Three animals owe this coffeeshop money: broken chairs, a stolen phone... two phones. I pay $100 a head. Interested?', ['TAKE THE BOUNTIES', 'NOT NOW'], 'Regular', 1);
    if (i === 0) startJob(g, 'bounty');
    return;
  }
  return orig(g, e);
});

// ---------------- the avenue ----------------
SCRIPTS.stavros = async (g) => {
  if (f(g, 'momCar') && !f(g, 'momCarFree')) {
    await g.say('A white Fiat? Mm. Nash\'s boys sold it to me. Fair and square. For two hundred dollars. In cash. In a sock.', 'Duke');
    const i = await g.ask('So it\'s mine now. Unless you buy it back. Or... you have another idea?', ['PAY $200', 'TAKE IT BACK (FIGHT)', 'LEAVE'], 'Duke', 2);
    if (i === 2) return;
    if (i === 0) {
      if (g.save.money < 200) { await g.say('You don\'t have two hundred dollars. You don\'t have twenty. I can smell poverty, it smells like weed.', 'Duke'); return; }
      g.addMoney(-200); await g.say('Pleasure doing business. Keys are in it. Tell your friend\'s mother the CD player was already gone.', 'Duke');
    } else {
      await g.say('Oh, a hero. BOYS!', 'Duke');
      const r = await g.startBattle([['thug', L(g) + 1], ['thug', L(g) + 1], ['boss', L(g) + 2]], 'DUKE AUTO', 80, [], {});
      if (r !== 'win') return;
      await g.say('Okay! OKAY! Take the Fiat! ...You know what, I like you. You fight like you have nothing to lose. Because you don\'t.', 'Duke');
      await g.say('But I already called a cousin at the police station. Just in case. Drive fast.', 'Duke');
      g.addWanted(2);
    }
    g.set('momCarFree');
    g.objective('Drive the white Fiat back to Pete\'s block (east of the square along Mill St).');
    return;
  }
  if (!f(g, 'momCarDone')) { await g.say('Duke Auto. We buy anything with wheels. No questions. No receipts. No mirrors, apparently.', 'Duke'); return; }
  const s = jobState(g, 'hotlist');
  const opts = ['HOW DOES THE CHOP SHOP WORK?', ...(!s ? ['ANY SPECIAL ORDERS?'] : []), 'BYE'];
  const i = await g.ask('My favorite stoner. Bring me wheels, I bring you money.', opts, 'Duke', opts.length - 1);
  if (opts[i] === 'HOW DOES THE CHOP SHOP WORK?') await g.say('You steal it, you drive it onto my pad (the stones by the yard), you stop. I pay. Scooters are cheap, sport bikes good, police cars... very good. And very stupid.', 'Duke');
  else if (opts[i] === 'ANY SPECIAL ORDERS?') {
    await g.say('My hot list: a police car, a sport bike, a red car. A client in Canada. Don\'t ask. Bring all three, I give you a bonus and my lucky crowbar.', 'Duke');
    startJob(g, 'hotlist');
  }
};
function hotItem(g: Game, v: Vehicle) {
  if (v.police && !f(g, 'hot_police')) return 'police';
  if (v.kind === 'bike' && v.sport && !f(g, 'hot_sportbike')) return 'sportbike';
  if (v.kind === 'car' && !v.police && /red/.test(label(v)) && !f(g, 'hot_red')) return 'red';
  return null;
}
async function checkHotList(g: Game) {
  if (['police', 'sportbike', 'red'].every(k => f(g, 'hot_' + k))) {
    await g.say('All three! The Canadian will be very happy. When he\'s happy he sends syrup. Here. And the crowbar. Treat her well.', 'Duke');
    await finishJob(g, 'hotlist', 300, 'crowbar');
  }
}
SCRIPTS.mechanic = async (g) => { await g.say(['Don\'t look at the plates. The plates are shy.', 'Brakes are optional. That\'s what my boss says. He has no brakes.', 'You want a car washed? We also wash cars. Sometimes. Mostly we wash history.'][Math.floor(Math.random() * 3)], 'Mechanic'); };
SCRIPTS.attendant = async (g) => { await g.say('Regular is six dollars a gallon. Or you can just push the car. Many people push the car now.', 'Gas attendant'); };
SCRIPTS.avenueCop = async (g) => { await g.say(g.wanted >= 1 ? 'Hm. You look familiar. ...No. I\'m on my break. Keep walking.' : 'Move along. Nothing to see. There is never anything to see on this avenue. That\'s the official position.', 'Police'); };
SCRIPTS.avOld = async (g) => { await g.say('In my day the avenue had streetcars and nobody stole cars. Because nobody had cars. Better times.', 'Old lady'); };
SCRIPTS.avKid = async (g) => { await g.say('My dad says the guy at Duke Auto can turn a stolen car into "legal parts" in an hour. I want to be him when I grow up.', 'Kid'); };

// Street races — Fast Lefteris
SCRIPTS.lefteris = async (g) => {
  const n = f(g, 'race1') ? 2 : 1;
  if (f(g, 'race1') && f(g, 'race2')) { await g.say('You beat me twice. I\'m selling my car and buying a bicycle. With a little bell. Ding ding.', 'Fast Larry'); return; }
  if (f(g, 'raceReady')) { await g.say('The start line is at the west end of the avenue, by Pluto St. Come in something with wheels. I\'ll wait. I\'m very patient. For a racer.', 'Fast Larry'); return; }
  const r = RACES[n];
  const i = await g.ask(`Fast Larry. Undefeated on Grand Avenue since 2009. Race ${n}: the ${r.name}${r.laps > 1 ? ', two laps' : ''}. Avenue east, turn at the end, back west. $${r.prize} if you win. Nothing if you lose. Except shame.`, ['LET\'S RACE', 'NOT NOW'], 'Fast Larry', 1);
  if (i) return;
  if (!jobState(g, 'races')) startJob(g, 'races');
  g.track('job:races'); g.set('raceReady', n);
  await g.say('Bring a car or a bike to the start line at the west end. My Lancia doesn\'t like waiting. Neither do I.', 'Fast Larry');
};
function racePath(laps: number) {
  const east = 13 * T + 8, west = 10 * T + 8;
  const lap = [{ x: 20 * T, y: east }, { x: 38 * T, y: east }, { x: 55 * T, y: east }, { x: 57 * T, y: 12 * T }, { x: 54 * T, y: west }, { x: 36 * T, y: west }, { x: 18 * T, y: west }, { x: 4 * T, y: west }];
  const pts: { x: number; y: number }[] = [];
  for (let k = 0; k < laps; k++) { pts.push(...lap); if (k < laps - 1) pts.push({ x: 2.5 * T, y: 12 * T }, { x: 6 * T, y: east }); }
  return pts.map(AP);
}
async function startRace(g: Game) {
  const n = g.flag('raceReady') as number, r = RACES[n], v = g.drive!;
  g.set('raceReady', null);
  v.x = RM.px('avenue', 4 * T); v.y = RM.py('avenue', 13 * T + 8); v.ang = 0; v.speed = 0;
  const rival = newVehicle({ kind: n === 2 ? 'bike' : 'car', sport: true, color: '#d0282a', x: 4 * T, y: 12 * T + 4, ang: 0, rider: n === 2 ? LOOKS.lefteris : null, tag: 'rival' });
  Object.assign(rival, AP(rival));
  rival.ai = { pts: racePath(r.laps), i: 0, speed: r.speed, wait: 999 };
  const lv = vehOf(g, 'lefteris'); if (lv && n === 1) g.world.vehicles = g.world.vehicles.filter(x => x !== lv);
  g.world.vehicles.push(rival); clearRoute(g, rival, rival.ai!.pts);
  await g.say(`(${r.name}. Larry revs next to you and points at his eyes, then at you, then at the sky. You have no idea what it means.)`);
  for (const c of ['3', '2', '1']) { g.ui.toast(c); await g.wait(0.7); }
  g.ui.toast('GO!');
  rival.ai.wait = 0;
  const cps = racePath(r.laps).filter((_, i) => i % 1 === 0);
  let ci = 0;
  g.guideOverride = () => ({ x: Math.floor(cps[ci].x / T), y: Math.floor(cps[ci].y / T) });
  const end = (won: boolean) => async () => {
    g.guideOverride = null; g.world.vehicles = g.world.vehicles.filter(x => x !== rival);
    if (lv && n === 1) { lv.x = RM.px('avenue', 15 * T + 16); lv.y = RM.py('avenue', 14 * T + 8); lv.ang = 0; g.world.vehicles.push(lv); }
    if (won) {
      g.set('race' + n);
      await g.say(n === 1 ? 'Beginner\'s luck. Take your money. And these gloves. My hands are sweating too much to wear them anyway.' : 'TWO laps?! Who ARE you? ...Take my helmet. I need some time alone with my car.', 'Fast Larry');
      g.reward(r.prize); giveGear(g, r.gear); respect(g, 2);
      if (f(g, 'race1') && f(g, 'race2')) await finishJob(g, 'races', 0);
    } else {
      await g.say('Ha! Fast Larry remains undefeated! Talk to me when you\'ve learnt what the pedal on the right does.', 'Fast Larry');
    }
  };
  g.watch = {
    label: `${r.name}  ·  CHECKPOINT`, t: 0, max: 0, bar: () => ci / cps.length,
    tick: () => {
      g.watch && (g.watch.label = `${r.name}  ·  ${Math.min(ci + 1, cps.length)}/${cps.length}`);
      if (!g.drive) return 'out';
      if (Math.hypot(g.player.px + 8 - cps[ci].x, g.player.py + 8 - cps[ci].y) < 38) { ci++; if (ci >= cps.length) return 'win'; }
      if (rival.ai?.done) return 'lost';
      return null;
    },
    onWin: end(true), onFail: async (why) => { if (why === 'out') await g.say('(You got out of the car. Larry laughs so hard his sunglasses fall off.)'); await end(false)(); },
  };
}

// Fight night — Kostas
SCRIPTS.kostas = async (g) => {
  if (!f(g, 'ch3Start')) { await g.say('Titan Boxing. Members only. You\'re not a member. You\'re barely a person.', 'Karl'); return; }
  { const L = g.save.party[0].level, fee = 20 + L * 6, done = jobState(g, 'fight') === 'done', free = f(g, 'trainDay') !== g.day, k = await g.ask(done ? 'The champion of the parking lot! Here to sweat, or here to talk?' : 'You want to fight, or you want to learn how?', [free ? `TRAIN ($${fee})` : 'TRAIN (TOMORROW)', ...(done ? [] : ['FIGHT NIGHT']), 'LEAVE'], 'Karl', done ? 1 : 2);
    if (k === 0) {
      if (!free) { await g.say('Again? You can\'t feel your arms. I can see that you can\'t feel your arms. Tomorrow.', 'Karl'); return; }
      if (g.save.money < fee) { await g.say(`$${fee}. The bag doesn't hold itself.`, 'Karl'); return; }
      g.addMoney(-fee); g.set('trainDay', g.day); await g.fadeTo(1); sfx.play('hit'); await g.wait(0.35); sfx.play('hit'); await g.wait(0.25); sfx.play('hit'); await g.wait(0.6); g.save.time += 60; await g.fadeTo(0); g.gainXp(Math.round(xpNeed(L) * 0.3)); await g.say('Better. You only closed your eyes twice.', 'Karl'); return; }
    if (done || k !== 1) return; }
  const i = await g.ask('Fight night. Three rounds, here in the lot. Entry $30. Win all three: $250 and the belt. Lose: you bleed for free.', ['I\'M IN ($30)', 'NOT TONIGHT'], 'Karl', 1);
  if (i) return;
  if (g.save.money < 30) { await g.say('No thirty dollars, no fight. This is a business, not a charity. The charity is next door. It\'s also a business.', 'Karl'); return; }
  g.addMoney(-30); if (!jobState(g, 'fight')) startJob(g, 'fight');
  const l = L(g);
  const rounds: [string, [string, number][]][] = [
    ['ROUND 1: THE WARM-UP', [['thug', l], ['hooligan', l]]],
    ['ROUND 2: THE BROTHERS KOWALCZYK', [['boss', l + 1], ['thug', l + 1], ['thug', l + 1]]],
    ['ROUND 3: THE TITANS', [['kormaz', l + 1], ['goon', l + 1], ['boss', l + 2]]],
  ];
  for (const [name, team] of rounds) {
    await g.say(`(${name}. A crowd of twelve men and one grandmother starts chanting.)`);
    const r = await g.startBattle(team, name.split(':')[0], 0);
    if (r !== 'win') { await g.say('Next time, champ. Next time.', 'Karl'); return; }
    g.heal();
  }
  await g.say('THREE ROUNDS! The parking lot has a new champion! Here\'s your money and the belt. It\'s real leather. Probably.', 'Karl');
  await finishJob(g, 'fight', 250, 'belt', 3);
};

// ---------------- per-frame logic: tails, chases, races, the getaway ----------------
/** parked cars that happen to stand on a scripted rider's route are towed away first (one of them used to stop Nitro for good) */
function clearRoute(g: Game, me: Vehicle, pts: { x: number; y: number }[]) {
  const seg = (v: Vehicle, a: { x: number; y: number }, b: { x: number; y: number }) => { const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((v.x - a.x) * dx + (v.y - a.y) * dy) / L2)); return Math.hypot(v.x - a.x - dx * k, v.y - a.y - dy * k); };
  const all = [{ x: me.x, y: me.y }, ...pts];
  g.world.vehicles = g.world.vehicles.filter(v => v === me || v === g.drive || v.tag || v.ai || !all.some((q, i) => i > 0 && seg(v, all[i - 1], q) < 24));
}
function setupTail(g: Game) {
  g.world.vehicles = g.world.vehicles.filter(v => v.tag !== 'nio');
  const nio = newVehicle({ kind: 'bike', color: '#2a2a2a', x: 3 * T, y: 13 * T + 8, ang: 0, rider: LOOKS.nio, tag: 'nio' });
  nio.ai = { pts: [{ x: 12 * T, y: 13 * T + 8 }, { x: 24 * T, y: 13 * T + 8 }, { x: 36 * T, y: 13 * T + 8 }, { x: 46 * T, y: 13 * T + 8 }, { x: 52 * T, y: 14 * T + 6 }], i: 0, speed: 78, wait: 999 };
  Object.assign(nio, AP(nio)); nio.ai.pts = nio.ai.pts.map(AP); clearRoute(g, nio, nio.ai.pts);
  g.world.vehicles.push(nio);
  g.guideOverride = () => ({ x: Math.floor(nio.x / T), y: Math.floor(nio.y / T) });
  let far = 0, started = false, grace = 2, endT = 0;
  g.watch = {
    label: 'TAIL NITRO', t: 0, max: 0,
    bar: () => { const d = Math.hypot(g.player.px + 8 - nio.x, g.player.py + 8 - nio.y); return Math.max(0, Math.min(1, 1 - (d - 40) / 160)); },
    tick: () => {
      const d = Math.hypot(g.player.px + 8 - nio.x, g.player.py + 8 - nio.y);
      if (!started) { if (d < 170) { started = true; nio.ai!.wait = 0; g.ui.toast('HE\'S MOVING. KEEP YOUR DISTANCE'); } return null; }
      if (g.watch) g.watch.label = d < 50 ? 'TOO CLOSE!' : d > 170 ? 'LOSING HIM!' : 'TAIL NITRO';
      grace -= 1 / 60;
      if (d < 34 && grace <= 0) return 'spotted';
      far = d > 200 ? far + 1 / 60 : 0;
      if (far > 3) return 'lost';
      if (nio.ai!.done || (nio.ai!.i >= nio.ai!.pts.length - 1 && nio.speed < 8 && (endT += 1 / 60) > 1.5)) return 'win';
      return null;
    },
    onWin: async () => {
      g.guideOverride = null;
      if (g.drive) g.exitVehicle();
      await g.say('(Nitro parks next to a black van with a dented side and opens the back. Baseball bats. Dozens. A box of flares. A sound system the size of a fridge.)');
      await g.say('They\'re not coming to fight. They\'re coming to throw a PARTY on our square. With bats.', ME);
      const i = await g.ask('(Nitro walks into the gym to use the toilet. The van is open.)', ['LET THE AIR OUT OF THE TYRES', 'STEAL THE SPEAKER'], undefined);
      if (i === 0) await g.say('(Psssssss. Four flat tires. The van kneels like it\'s asking for forgiveness.)');
      else { await g.say('(You walk off with a speaker the size of a fridge. Nobody stops you. Confidence is everything.)'); g.reward(80); }
      g.world.vehicles = g.world.vehicles.filter(v => v !== nio);
      g.set('ch5Tailed'); g.set('ch5NioGone', false); g.refreshNpcs(); respect(g, 2);
      g.objective('Back to the playground: Inkwell is waiting with his brothers. Without their bats.');
    },
    onFail: async (why) => {
      await g.say(why === 'spotted' ? '(Nitro looks back. "YOU?!" He spins the bike around and laughs.) Nitro: "Try harder, detective. I\'ll go round again."' : '(Nitro disappears into the traffic. A minute later you see him back at the west end of the avenue, waiting at a light like a law-abiding citizen.)');
      setupTail(g);
    },
  };
}
function setupCourier(g: Game) {
  g.world.vehicles = g.world.vehicles.filter(v => v.tag !== 'courier');
  const c = newVehicle({ kind: 'scooter', color: '#3ad0ff', x: 14 * T, y: 5 * T, ang: Math.PI / 2, rider: LOOKS.courier, tag: 'courier' });
  const e = 13 * T + 8, w = 10 * T + 8;
  c.ai = { pts: [{ x: 14 * T, y: 9 * T + 8 }, { x: 14 * T, y: e }, { x: 30 * T, y: e }, { x: 56 * T, y: e }, { x: 57.5 * T, y: 12 * T }, { x: 54 * T, y: w }, { x: 30 * T, y: w }, { x: 4 * T, y: w }, { x: 2.5 * T, y: 12 * T }, { x: 6 * T, y: e }], i: 0, speed: 98, loop: true, wait: 999 };
  Object.assign(c, AP(c)); c.ai.pts = c.ai.pts.map(AP); clearRoute(g, c, c.ai.pts);
  g.world.vehicles.push(c);
  g.guideOverride = () => ({ x: Math.floor(c.x / T), y: Math.floor(c.y / T) });
  let started = false;
  g.watch = {
    label: 'VINCENT\'S COURIER', t: 0, max: 0,
    tick: () => {
      const d = Math.hypot(g.player.px + 8 - c.x, g.player.py + 8 - c.y);
      if (!started) { if (d < 64) { started = true; c.ai!.wait = 0; c.ai!.i = 0; if (g.watch) { g.watch.max = 75; g.watch.t = 75; g.watch.label = 'CATCH THE COURIER'; } g.ui.toast('HE\'S RUNNING!'); } return null; }
      return d < 22 ? 'win' : null;
    },
    onWin: async () => {
      g.guideOverride = null;
      if (g.drive) g.exitVehicle();
      c.ai = undefined; c.speed = 0; c.rider = null;
      await g.say('(You clip his back wheel. The courier rolls across the forecourt and lands in a stack of tires. The scooter keeps going without him for a while, out of pride.)');
      await g.say('I just deliver! I don\'t know anything! I don\'t even know what Vincent LOOKS like, he talks to me through a speaker!', 'Courier');
      await g.say('The lanyard. Now.', ME);
      await g.say('(Key card: BYTE ME - STAFF. Under it, a second card: "VINCENT\'S NEPHEW - ALWAYS LET IN". Cute.)');
      g.set('ch6CardGot'); g.set('ch6Heist'); respect(g, 1);
      g.objective('Sneak into Vincent\'s office through the back door of BYTE ME and steal his hard drive.');
    },
    onFail: async () => { await g.say('(The courier vanishes up Pluto St. Ten minutes later he\'s back at the pump, eating a bag of chips like nothing happened.)'); setupCourier(g); },
  };
}
wrap('onEnter', async (g, e, orig) => {
  if (g.save.map === 'restaurant' && f(g, 'ch7Ram') && !f(g, 'ch7Rammed')) {
    await g.say('(Steel shutters, bolted from the inside. Somebody inside laughs at you through the gap. You\'ll need something heavier than your shoulder. Like a car.)');
    await g.warp('xaravgi', RM.x('xaravgi', 28), RM.y('xaravgi', 15), 'down'); return;
  }
  await orig(g, e);
  if (g.save.map === 'avenue' && !g.watch) {
    if (f(g, 'ch5Tail') && !f(g, 'ch5Tailed')) setupTail(g);
    else if (f(g, 'ch6Card') && !f(g, 'ch6CardGot')) setupCourier(g);
  }
  if (g.save.map !== 'avenue' && g.watch && /TAIL|COURIER/.test(g.watch.label)) { g.watch = null; g.guideOverride = null; }
  if (g.save.map === 'avenue' && !f(g, 'seenAvenue')) { g.set('seenAvenue'); await g.say('(Grand Avenue. Four lanes of horns, a police station that\'s always asleep, and Duke Auto, where cars come in whole and leave as a rumor.)'); }
});
/** Story beats that follow other scenes. Checked every frame (when nothing else is running), so they
 *  fire no matter which conversation or fight set the flags. */
const BEATS: { when: (g: Game) => boolean; run: (g: Game) => Promise<void> }[] = [
  // away from the clubhouse, on wheels or on foot: both work, and Smiley has an opinion about both
  { when: g => { if (f(g, 'raidRun') && g.drive && !f(g, 'raidDrove')) g.set('raidDrove'); return !!f(g, 'raidRun') && g.wanted < 1 && !g.drive; }, run: async g => {
    g.set('raidRun', false);
    if (f(g, 'raidDrove')) await sms(g, 'SMILEY', 'You drive like a shopping cart. But you drove. Johnny says go home.'); else await sms(g, 'SMILEY', 'You RAN? With a car parked right outside? Johnny is laughing. I have not heard that sound in five years. I don\'t like it.');
    g.objective('Go home and sleep it off.');
  } },
  { when: g => f(g, 'rentDone') && f(g, 'hasGun') && !f(g, 'gunDone') && !f(g, 'ch2Wheels') && !f(g, 'ch2Done'), run: async g => {
    g.set('ch2Wheels');
    await g.say('One more thing. When the police come, you don\'t walk home like a tourist. You need wheels.', 'Johnny');
    await g.say('Steal a car. Not from MY street. Park it across from the clubhouse. If it goes bad, you drive away. If it goes good... you also drive away.', 'Johnny');
    await g.say('I\'ve never driven a car in my life. Can\'t I just run?', ME);
    await g.say('Nobody in this town has. Look at the traffic.', 'Smiley');
    await g.say('You want to run, run. But the car stays parked there. I sleep better when a plan has a second door.', 'Johnny');
    g.objective('Steal a car or a bike (walk up to one and press {use}) and park it on the sidewalk across from the Saints clubhouse, north up Orchard St.');
  } },
  { when: g => f(g, 'ch3Done') && !f(g, 'momCar') && !f(g, 'ch4Deal'), run: async g => {
    g.set('momCar'); g.set('objAfterMom', g.flag('obj') || '');
    const mom = g.world.ents.find(e => e.id === 'petarMom' && !e.hidden);
    if (mom) {
      await g.say('MY CAR! Pete! PETE! My FIAT!', 'Pete\'s mom');
      await g.say('(She is at the window with both hands in her hair. Down in the street there\'s a dry, car-shaped spot.)');
      await g.say('Nash\'s guys. While we were fighting they drove off in it. In a white Fiat. With a rosary on the mirror.', 'Pete');
    } else {
      await g.say('(Pete\'s phone rings. Even from here you can hear his mother screaming.)');
      await g.say('Her Fiat. While we were fighting, Nash\'s guys drove off in her little white Fiat.', 'Pete');
    }
    await g.say('They don\'t keep cars. They sell them. To Duke, on Grand Avenue. He strips anything with wheels in two hours.', 'Pete');
    await g.say('Two hours? Then we have... one hour and fifty minutes of me not running.', ME);
    g.objective('Get Pete\'s mom\'s white Fiat back from Duke Auto on Grand Avenue (south down Pluto St), then drive it back to Pete\'s block.');
  } },
  { when: g => f(g, 'ch4Deal') && !f(g, 'binoCar') && !f(g, 'ch4Done'), run: async g => {
    g.set('binoCar'); g.set('objAfterBino', g.flag('obj') || '');
    await sms(g, 'BEANS', 'Before tonight. My cousin\'s green car is parked at Skyline Park by the west road. Full of flour. Drive it to Duke on the avenue. Don\'t let the police look in the trunk.');
    await g.say('Why does every errand in this neighborhood end with "don\'t let the police look in the trunk"?', ME);
    g.objective('Take Beans\' cousin\'s green car from Skyline Park (west road) to Duke\'s drop-off pad on Grand Avenue.');
  } },
  { when: g => f(g, 'ch6Proof') && !f(g, 'ch6Card') && !f(g, 'hasDrive'), run: async g => {
    g.set('ch6Heist', false); g.set('ch6Card');
    await g.say('(But Vincent\'s back door has a key-card lock. Tank calls.)');
    await g.say('Bro. Vincent\'s courier. The kid on the blue scooter. He fills up at the Breeze gas station on the avenue, and the card is on his lanyard.', 'Tank (phone)');
    g.objective('Get the key card from Vincent\'s courier: he\'s at the Breeze gas station on Grand Avenue. He will run. Have wheels ready.');
  } },
  { when: g => f(g, 'ch7Start') && !f(g, 'ch7Ram') && !f(g, 'ch7Inside'), run: async g => {
    g.set('ch7Ram');
    await sms(g, 'TANK', 'Bro. Johnny knows. He pulled the steel shutters down on the Smokehouse. Bunker mode. Nobody walks in there any more.');
    await g.say('Nobody WALKS in.', ME);
    g.objective('The Smokehouse is shuttered. Steal a car and ram it through the terrace (the front door on the east side of the square). Fast.');
  } },
  { when: g => f(g, 'ch7Gioni') && !f(g, 'ch7Heat') && !f(g, 'gameDone'), run: async g => {
    g.set('ch7Heat'); g.save.wanted = 5; g.ui.toast('WANTED LEVEL: 5 STARS');
    await g.say('(Sirens. All of them. Every police car in Port Mercy has suddenly remembered where Daybreak Square is.)');
    g.objective('Lose the police (back to 0 stars). Steal something fast and drive: Skyline Park is a good place to disappear. Then go to BYTE ME.');
  } },
];
let skunkT = 50 + Math.random() * 60;
const tick3Prev = HOOKS.tick;   // (the town's daily routine and the rest run first, every frame)
HOOKS.tick = (g: Game, dt = 1 / 60) => { const r0 = tick3Prev ? tick3Prev(g, dt) : undefined; return r0 || tick3(g, dt); };
function tick3(g: Game, dt: number) {
  const mine = wheels(g); if (mine) return mine;
  if (g.save.party.some(m => m.arch === 'petar' || m.name === 'PETE')) {
    skunkT -= dt;
    if (skunkT <= 0) { skunkT = 80 + Math.random() * 120; g.ui.bark('Pete', 'Would you also like some skunk?'); }
  }
  for (const b of BEATS) if (b.when(g)) return () => b.run(g);
  if (f(g, 'ch7Heat') && !f(g, 'ch7Cool') && g.wanted < 0.05) {
    g.set('ch7Cool');
    return async () => {
      await sms(g, 'TANK', 'Bro... it\'s quiet. Like, quiet quiet. They lost you. Go see Vincent. Finish it.');
      g.objective('Go to BYTE ME. Vincent is waiting.');
    };
  }
  return null;
}
/** what hangs on where THIS player is and what he's driving: it runs on everybody's PC, not only the host's */
function wheels(g: Game) {
  if (f(g, 'raidRun') && g.drive && !f(g, 'raidDrove')) g.set('raidDrove');
  if (g.save.map === 'petarSt' && f(g, 'momCarFree') && !f(g, 'momCarDone') && !g.drive && vehOf(g, 'momcar')) return momHome(g);
  if (g.drive && g.save.map === 'avenue' && f(g, 'raceReady') && near(g, RM.px('avenue', 4 * T), RM.py('avenue', 13 * T), 40) && !g.watch) return async () => { if (f(g, 'raceReady') && g.drive) await startRace(g); };
  return null;
}
(HOOKS.own = HOOKS.own || []).push(wheels);
void tc; void Tg;


// =======================================================================================
// THE MAP: Mr BadLuck's cafe-bar on the corner of Panorama, and "The Voyages of Mr BadLuck"
// =======================================================================================
const wrapNow = (name: string, fn: (g: Game, e: Ent, orig: Script) => Promise<void>) => { const o = SCRIPTS[name] || (async () => {}); SCRIPTS[name] = (g, e) => fn(g, e, o); };
const BL = (g: Game) => (g.flag('bl') || 0) as number;
const buyer = (g: Game) => (g.flag('blBuyerNez') ? 'Nash' : 'Johnny');
const rnd = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const BADLUCK = 'Mr BadLuck';
/** maps whose props depend on this quest are rebuilt the next time you enter them */
const stale = (g: Game, ...ids: string[]) => { for (const id of ids) if (id !== g.save.map) delete g.worlds[id]; };

JOBS.push({
  id: 'badluck', title: 'The Voyages of Mr BadLuck', giver: 'badluck', where: 'Mr BadLuck, at The Map cafe-bar (south-east corner of Skyline Park)', avail: g => !!f(g, 'ch2Start'),
  line: g => {
    switch (BL(g)) {
      case 1: return f(g, 'beatBustThieves') ? 'Bring the bust of Ben Franklin back to Mr BadLuck at The Map.' : 'Get Mr BadLuck\'s bust of Ben Franklin back from the junkies in the weeds, middle of Skyline Park.';
      case 2: return f(g, 'hasOwl') ? 'Bring the Lucky Dollar back to Mr BadLuck.' : f(g, 'blOwlDeal') ? 'Sell Duke any stolen car on his drop-off pad. He\'ll throw in the lucky dollar.' : 'Get the Lucky Dollar back from Duke, on Grand Avenue.';
      case 3: if (f(g, 'blMuseum')) return !f(g, 'blLoaded') ? 'Bring a car to the door of The Map so the twins can load the Founder.' : 'Drive the Founder to the City Museum, east end of Grand Avenue.';
        return `The Founder: the museum, or ${buyer(g)}'s money? Decide at The Map.`;
      case 4: return !f(g, 'blVespaAsked') ? 'Talk to Mr BadLuck.' : f(g, 'blCarb') ? 'Take the carburetor to Mr BadLuck.' : 'Find a 1974 Vespa carburetor. Duke\'s mechanic hoards strange parts.';
      default: return 'Talk to Mr BadLuck at The Map.';
    }
  },
  target: g => {
    const b = BL(g), home = Tg('themap', 3, 2);
    if (b === 1) return f(g, 'beatBustThieves') ? home : Tg('panorama', 34, 11);
    if (b === 2) return f(g, 'hasOwl') ? home : f(g, 'blOwlDeal') ? Tg('avenue', 28, 20) : Tg('avenue', 24, 18);
    if (b === 3 && f(g, 'blMuseum')) return !f(g, 'blLoaded') ? Tg('panorama', 45, 33) : Tg('avenue', 55, 9);
    if (b === 4 && f(g, 'blVespaAsked') && !f(g, 'blCarb')) return Tg('avenue', 22, 17);
    return home;
  },
});

const WISDOM = [
  'Mark Twain said the river is always changing. He never saw the river of moonshine my twins pour.',
  'Thoreau lived in a cabin and told the whole government to get lost. I live above a cafe and tell Johnny\'s men to get out of my doorway. Same thing.',
  'Emerson said trust yourself. I trusted myself with a ship once. Have a bourbon.',
  'Poe said it\'s all a dream within a dream. Look outside. Junkies, bikers, a man selling one shoe. Who would dream THAT?',
  'Ahab chased one whale for a whole book. My Vespa has taken thirty years to start. Respect the journey.',
  'I was a sailor for forty years. Nine shipwrecks. That\'s why they call me BadLuck. My real name is Lucky. Nobody believes it either.',
  'The Declaration says life, liberty and the pursuit. It never says you catch it. I have cheese, though.',
];
SCRIPTS.badluck = async (g) => {
  const b = BL(g);
  if (b === 0) {
    await g.say('AHOY! Welcome aboard The Map! Every table is a continent, every chair an island, and the toilet is Atlantis: nobody has found it in years.', BADLUCK);
    await g.say('I am BadLuck. Seventy years young. Sailor, philosopher, owner of a Vespa that has not moved since 1994.', BADLUCK);
    await g.say('You look like a young man with nothing to lose. Perfect. Benjamin Franklin flew a kite in a storm with a key on it. Nothing to lose either. Speaking of Franklin... somebody STOLE HIM.', BADLUCK);
    await g.say('My marble bust of Ben Franklin! Two junkies took him last night. They think they can sell wisdom at the flea market for fifty dollars. Wisdom is worth at least a hundred. His FACE is on it!', BADLUCK);
    const i = await g.ask('Bring Franklin home and The Map will owe you. I pay in money, drinks and philosophy. Mostly philosophy.', ['I\'LL BRING HIM BACK', 'NOT NOW'], BADLUCK, 1);
    if (i) { await g.say('Go then. "Early to bed, early to rise." I tried it once. Terrible. Go anyway.', BADLUCK); return; }
    g.set('bl', 1); g.set('blQ1'); startJob(g, 'badluck'); stale(g, 'panorama');
    await g.say('They were last seen in the tall weeds in the middle of Skyline Park, arguing with a pigeon. Go, young patriot!', BADLUCK);
    return;
  }
  if (b === 1) {
    if (!f(g, 'beatBustThieves')) { await g.say('Franklin is out there among the junkies. He said fish and visitors stink after three days. He never met THESE visitors. Hurry.', BADLUCK); return; }
    await g.say('BENJAMIN! Look at him! Not a scratch! Well. One scratch. He had it in 1790.', BADLUCK);
    await g.say('Here, sixty dollars. I said a hundred? A penny saved, my boy. HE said that.', BADLUCK); g.reward(60); respect(g, 1);
    await g.say('Now. The second treasure. The Lucky Dollar: solid silver, 1794, the first they ever made. I lost it.', BADLUCK);
    await g.say('To Duke. At backgammon. He rolled double sixes seven times. He rolls the dice with his mustache, I swear on every ship I sank.', BADLUCK);
    g.set('bl', 2);
    await g.say('He has the chop shop on Grand Avenue. Bring me back my dollar. The eagle is watching. The eagle is ALWAYS watching.', BADLUCK);
    return;
  }
  if (b === 2) {
    if (!f(g, 'hasOwl')) { await g.say('The dollar, my boy! Duke, Grand Avenue! The man has the soul of a carburetor.', BADLUCK); return; }
    await g.say('My eagle! Look at his eyes. Older than the city and still judging everybody. Here, a hundred dollars. And a moonshine. The twins will bring it. Many times.', BADLUCK);
    g.reward(100); respect(g, 1); g.set('bl', 3);
    await g.say('Now come closer. Closer. Last week the twins dug a wine cellar under the floor. Andy hit something with the shovel. Randy hit Andy. And then we found... HIM.', BADLUCK);
    await g.say('(Behind the bar, under a tablecloth, stands a marble statue of a young man with a ponytail and the smile of someone who knows a joke you don\'t.)');
    await g.say('THE FOUNDER. The man who built Port Mercy. Lost for a hundred and fifty years. In my cafe. Under the wine. God has a sense of humor, and it is exactly like mine.', BADLUCK);
    if (f(g, 'ch7Gioni')) g.set('blBuyerNez');
    g.set('blKouros'); g.refreshWorld();
    await g.say(`But word travels faster than my Vespa. ${buyer(g)}'s people came this morning. "${buyer(g) === 'Johnny' ? 'Mr Johnny' : 'Nash'} wants to expand the business," they said. "Into culture." Into old sh... into antiques.`, BADLUCK);
    await g.say('I don\'t work with any mafia. Not at the moment. Maybe never. Maybe Tuesday. So you decide, young one: your soul isn\'t tired yet.', BADLUCK);
    return SCRIPTS.badluckChoice(g, null as any);
  }
  if (b === 3) {
    if (f(g, 'blMuseum')) { await g.say(f(g, 'blLoaded') ? 'Drive, boy! The museum is at the end of Grand Avenue. Like Paul Revere, but with traffic lights.' : 'Bring a car to the door. A car, not a scooter: he\'s a founding father, not a pizza.', BADLUCK); return; }
    return SCRIPTS.badluckChoice(g, null as any);
  }
  if (b === 4) {
    if (!f(g, 'blVespaAsked')) {
      if (f(g, 'blSold')) await g.say('You sold him. To the gorilla. Patrick Henry said give me liberty or give me death. You said give me eight hundred dollars. ...Anyway, the twins had made a plaster copy in pottery class. You sold the copy. The real boy is in the cellar.', BADLUCK);
      else await g.say('A museum! My Founder in a museum! Room 13, next to a stuffed bear. I hope they get along. The bear always was a bit of a show-off.', BADLUCK);
      await g.say('One last thing. My Vespa outside. 1974. The carburetor died in 1994, the summer they cancelled the World Series. It never recovered. Neither did I.', BADLUCK);
      await g.say('Find me a carburetor. Duke\'s mechanic keeps old parts the way I keep old grudges.', BADLUCK);
      g.set('blVespaAsked'); return;
    }
    if (!f(g, 'blCarb')) { await g.say('The carburetor, boy! The Vespa is waiting. She has been waiting since 1994. She can wait a little more. But I cannot.', BADLUCK); return; }
    await g.say('(Mr BadLuck kneels by the Vespa with a spoon, a fork and the confidence of a man who once fixed a ship\'s engine with a sandal. Twenty minutes later, the Vespa coughs, shakes and PURRS.)');
    await g.say('SHE LIVES! Full steam ahead! ...She is yours. A sailor gives his ship to whoever deserves the sea. And my spare cap. Never sail without a cap.', BADLUCK);
    g.set('vespaFixed'); g.set('bl', 5);
    await finishJob(g, 'badluck', 150, 'sailorhat', 5);
    return;
  }
  await g.say(rnd(WISDOM), BADLUCK);
};
SCRIPTS.badluckChoice = async (g) => {
  const i = await g.ask('So? The Founder goes to the City Museum on Grand Avenue... or to the man with the gold chain and the money?', ['THE MUSEUM', `SELL IT TO ${buyer(g).toUpperCase()}`, 'LET ME THINK'], BADLUCK, 2);
  if (i === 2) return;
  if (i === 0) {
    g.set('blMuseum');
    await g.say('Good boy! Bring a car to the door. The twins will load him. And drive like he\'s the last one they\'ll ever make, because he is.', BADLUCK);
    await g.say(`${buyer(g) === 'Johnny' ? 'Johnny' : 'Nash'} won't like this. The gorilla is already on the phone. Watch your mirrors.`, BADLUCK);
  } else {
    g.set('blSellIntent');
    await g.say('...As you wish. Go talk to the gorilla in the corner. I will go and stare at the sea. There is no sea here. I will stare at the canteen.', BADLUCK);
  }
};
SCRIPTS.mapBuyer = async (g, e) => {
  const who = e?.def?.name || buyer(g);
  if (BL(g) !== 3 || f(g, 'blMuseum')) { await g.say(f(g, 'blMuseum') ? 'The museum? Ha. Good luck getting there in one piece, stoner.' : 'I\'m just having a coffee. A very long coffee.', who); return; }
  await g.say(`${who === 'Smiley' ? 'Mr Johnny' : 'I'} want${who === 'Smiley' ? 's' : ''} to diversify. Brisket, protection, cards... and now culture. People in Switzerland pay a lot for culture.`, who);
  const i = await g.ask('Eight hundred dollars for the stone boy. Cash. Today.', ['SELL FOR $800', 'NO DEAL'], who, 1);
  if (i) { await g.say('Your loss. The old man\'s loss. Everybody\'s loss except mine.', who); return; }
  g.reward(800); g.set('blSold'); g.set('blKourosGone'); g.set('bl', 4);
  await g.say('(Two of his men carry the Founder out to a van. Mr BadLuck doesn\'t look up from his glass. The twins exchange a strange little smile.)');
  g.refreshWorld();
};
SCRIPTS.curator = async (g) => {
  if (f(g, 'blDelivered')) { await g.say('Your Founder is in room 13 now. The school groups love him. The stuffed bear next to him is visibly jealous.', 'Museum curator'); return; }
  await g.say('The museum is closed. Unless you are carrying something older than me. You are not. Goodbye.', 'Museum curator');
};
SCRIPTS.twin = async (g, e) => {
  const me = e?.def?.name || 'Andy', other = me === 'Andy' ? 'Randy' : 'Andy';
  const n = (g.flag('twinTalks') || 0) as number; g.set('twinTalks', n + 1);
  if (g.dizzyT > 0) { await g.say(FREUD[(n * 2) % FREUD.length][0], me); return; }
  await g.say(rnd(['Welcome, welcome! You look thirsty. Everybody looks thirsty. Moonshine?', 'A friend of Mr BadLuck is a friend of the bottle! Sit, sit!', 'You again! My brother said you\'d be back. I said nobody comes back. He was right. He\'s always right, it\'s annoying.']), me);
  const offers = ['A little moonshine? Little. Tiny. Practically water.', 'Another one? For the road? You don\'t have a road? For the chair, then!', 'This one is from our uncle in Kentucky. Refusing it is an insult to the whole state.', 'Last one. The last one is always the best one. Also the first one. All of them.'];
  for (let k = 0; k < offers.length; k++) {
    const who = k % 2 ? other : me;
    const i = await g.ask(offers[k], ['YES', 'NO'], who);
    if (i === 1) await g.say(rnd(['"No" is just "on" backwards. So we\'re on. Cheers!', 'He said no! Ha! Pour him a double.', 'No means "I\'m shy". Here.', 'We don\'t know that word. We were raised in a bar. Cheers!']), k % 2 ? me : other);
    else await g.say('Cheers! ...*clink*', who);
  }
  g.dizzyT = 40; g.heal(); g.ui.toast('DIZZY (BUT HEALED)');
  await g.say('(The room tilts gently to the left, then to the right, then decides to stay a little bit in the middle. Your whole crew feels great. Wobbly, but great.)');
  const set = FREUD[n % FREUD.length];
  for (let k = 0; k < set.length; k++) await g.say(set[k], k % 2 ? other : me);
};
const FREUD = [
  ['You know what Freud would say about you stealing cars?', 'You\'re stealing back your mother\'s attention. Classic.', 'And the fighting in the street. All of it, about your father.', 'Everything is about your father. Even the weather. Especially the weather.'],
  ['Have you ever noticed you always walk towards the yellow arrow?', 'Freud would call it the "pleasure principle". The arrow is your mother.', 'Or your id. The arrow is your id. Who is to say.', 'Andy failed psychology twice. I failed it once. Together we are almost a psychologist.'],
  ['Freud said a cigar is sometimes just a cigar.', 'But a joint is never just a joint. A joint is a cry for help.', 'From the lungs.', 'And the lungs, as we know... are about your father.'],
  ['Do you dream about Johnny? Be honest.', 'In the dream he is a brisket in a smoker, turning, turning...', 'The smoke is the superego. The bun is society.', 'And the sauce? ...We don\'t know what\'s in the sauce. Nobody who knows is still talking.'],
];
SCRIPTS.mapDizzy = async (g) => {
  await g.say('(He has the thousand-yard stare of a man who came in for one coffee.)');
  await g.say('They asked if I wanted a drink. I said no. That was Friday. What day is it? Don\'t answer. They\'ll hear you and bring another one.', 'Customer');
};
wrapNow('stavros', async (g, e, orig) => {
  if (BL(g) === 2 && !f(g, 'hasOwl') && !f(g, 'blOwlDeal') && !(f(g, 'momCar') && !f(g, 'momCarFree'))) {
    await g.say('The lucky dollar? The old sailor bet it at backgammon and lost. Double sixes, seven times. Skill. Pure skill. And the mustache helps.', 'Duke');
    const opts = f(g, 'momCarDone') ? ['PAY $150', 'I\'LL BRING YOU A CAR', 'LATER'] : ['PAY $150', 'LATER'];
    const i = await g.ask('I could part with it. For a price. Or for a car, if we\'re friends.', opts, 'Duke', opts.length - 1);
    if (opts[i] === 'PAY $150') {
      if (g.save.money < 150) { await g.say('A hundred and fifty. You have less. Come back richer, or with a car.', 'Duke'); return; }
      g.addMoney(-150); g.set('hasOwl'); g.ui.toast('GOT: THE LUCKY DOLLAR');
      await g.say('There. One dollar. Tell the old pirate I\'ll win it back next week.', 'Duke');
    } else if (opts[i] === 'I\'LL BRING YOU A CAR') { g.set('blOwlDeal'); await g.say('Any car on my pad, and the dollar is yours. Plus the money for the car. I\'m generous on Thursdays.', 'Duke'); }
    return;
  }
  return orig(g, e);
});
wrapNow('mechanic', async (g, e, orig) => {
  if (BL(g) === 4 && f(g, 'blVespaAsked') && !f(g, 'blCarb')) {
    await g.say('A carburetor for a 1974 Vespa? I have three. Nobody knows why. Not even me. Especially not me.', 'Mechanic');
    const i = await g.ask('Sixty dollars. It works. Probably. It worked in 1994.', ['BUY $60', 'NOT NOW'], 'Mechanic', 1);
    if (i) return;
    if (g.save.money < 60) { await g.say('No sixty, no carburetor. That\'s engineering.', 'Mechanic'); return; }
    g.addMoney(-60); g.set('blCarb'); g.ui.toast('GOT: VESPA CARBURETOR'); return;
  }
  return orig(g, e);
});
// the Vespa: broken until the quest is done, then yours
const stealBase = HOOKS.beforeSteal;
HOOKS.beforeSteal = async (g: Game, v: Vehicle) => {
  if (v.tag === 'vespa') {
    if (f(g, 'vespaFixed')) { await g.say('(Your Vespa. Mint green, 1974, and finally running. Mr BadLuck waves from the window like a father at a harbor.)'); return true; }
    await g.say('(Mr BadLuck\'s Vespa. Mint green, 1974, and very much not working. A note on the seat: "Everything moves. Except this Vespa.")'); return false;
  }
  return stealBase(g, v);
};
// the museum run: load the kouros at The Map, survive the ambush, deliver at the museum
const tickBase = HOOKS.driveTick;
HOOKS.driveTick = (g: Game, v: Vehicle) => {
  const m = g.save.map;
  if (m === 'panorama' && BL(g) === 3 && f(g, 'blMuseum') && !f(g, 'blLoaded') && Math.hypot(v.x - RM.px('panorama', 45 * T + 8), v.y - RM.py('panorama', 33 * T + 8)) < 52 && Math.abs(v.speed) < 40) {
    if (v.kind !== 'car') { if (!(g as any).__kHint) { (g as any).__kHint = true; g.ui.toast('A STATUE NEEDS A CAR, NOT A SCOOTER'); } return null; }
    g.set('blLoaded'); g.set('blKourosGone'); stale(g, 'themap');
    return async () => {
      v.speed = 0;
      await g.say('(Andy and Randy carry the Founder out wrapped in a tablecloth and lay him across the back seat like a sleeping uncle.)');
      await g.say('Drive carefully! He\'s two hundred years old!', 'Andy');
      await g.say('Older than Andy\'s jokes!', 'Randy');
    };
  }
  if (Math.hypot(v.x - RM.px('panorama', 45 * T + 8), v.y - RM.py('panorama', 33 * T + 8)) > 80) (g as any).__kHint = false;
  if (m === 'avenue' && f(g, 'blLoaded') && !f(g, 'blDelivered') && Math.hypot(v.x - RM.px('avenue', 55 * T + 8), v.y - RM.py('avenue', 9 * T + 8)) < 56 && Math.abs(v.speed) < 45) {
    g.set('blDelivered'); g.set('bl', 4);
    return async () => {
      g.exitVehicle();
      await g.say('(The curator comes out in his slippers, lifts the tablecloth, and sits down on the sidewalk.)');
      await g.say('This is... the Founder. The original. Genuine. Lost since the great fire. Where... WHERE did you find this?', 'Museum curator');
      await g.say('Under a cafe. Behind the wine.', ME);
      await g.say('...Of course. Of course it was. Here, the finder\'s fee. And please, tell the owner the city thanks him. The city never thanks anybody, so frame it.', 'Museum curator');
      g.reward(300); respect(g, 5);
    };
  }
  return tickBase ? tickBase(g, v) : null;
};
wrapNow('onEnter', async (g, e, orig) => {
  await orig(g, e);
  if (g.save.map === 'avenue' && f(g, 'blLoaded') && !f(g, 'blDelivered') && !f(g, 'blAmbushed')) {
    g.set('blAmbushed');
    if (g.drive) g.exitVehicle(); (HOOKS as any).flightOff?.(g);
    await g.say(`(A black car swerves across all four lanes and stops in front of you. ${buyer(g) === 'Johnny' ? 'Johnny\'s' : 'Nash\'s'} men get out with baseball bats.)`);
    await g.say('Culture belongs to people who can afford it. Out of the car.', `${buyer(g)}'s man`);
    await g.startBattle([['goon', L(g) + 1], ['goon', L(g) + 1], ['thug', L(g) + 2]], 'ART DEALERS', 60);
  }
  if (g.save.map === 'xaravgi' && f(g, 'blRevenge') && !f(g, 'blRevengeDone')) {
    g.set('blRevengeDone');
    await g.say(`(${buyer(g)}'s men are waiting by the kiosk. One of them is holding a plaster foot.)`);
    await g.say('Made. In. Taiwan. It says it on the FOOT. You owe us eight hundred dollars of embarrassment.', `${buyer(g)}'s man`);
    const r = await g.startBattle([['goon', L(g) + 1], ['goon', L(g) + 2], ['boss', L(g) + 2]], 'ANGRY BUYERS', 0);
    if (r === 'win') await g.say('(They run. The plaster foot stays behind. You keep it. It\'s a good foot.)');
  }
});
BEATS.push(
  { when: g => !!f(g, 'beatBustThieves') && !f(g, 'blBustTaken') && g.save.map === 'panorama', run: async g => {
    g.set('blBustTaken');
    await g.say('(You lift Ben Franklin out of the weeds. He\'s heavier than he looks. Wisdom usually is.)');
    g.refreshWorld();
  } },
  { when: g => !!f(g, 'blSold') && !f(g, 'blPlaster') && g.save.map !== 'themap', run: async g => {
    g.set('blPlaster'); g.set('blRevenge');
    await sms(g, buyer(g).toUpperCase(), 'THE STATUE IS PLASTER. IT SAYS "MADE IN TAIWAN" UNDER THE FOOT. WE WILL TALK, STONER. WE WILL TALK A LOT.');
    await g.say('...The twins. The pottery class. Those beautiful idiots.', ME);
  } },
);


// =======================================================================================
// KRITIS ST: Frank, his chihuahua Paris, and the money that arrives (half of it) days later
// =======================================================================================
const FRANK = 'Frank';
const DAY = 1440;
type Debt = { amt: number; due: number };
const debts = (g: Game) => ((g.flag('frankDebts') || []) as Debt[]);
/** Frank promises `promised`. Half of it shows up two or three days later. The other half never does. */
function frankOwes(g: Game, promised: number) {
  const d = debts(g).slice(); d.push({ amt: Math.round(promised / 2), due: g.save.time + (2 + Math.random()) * DAY });
  g.set('frankDebts', d); g.set('frankPromised', ((g.flag('frankPromised') || 0) as number) + promised);
  g.ui.toast(`FRANK OWES YOU $${promised}`);
}
const FRANK_SMS = [
  'bro sent u ${n}. thats half. the other half is coming. spiritually. love frank & paris',
  'MONEY SENT. ${n}. i know i said {p}. inflation bro. its the fed. paris says hi',
  'here ${n}. dont count it. counting is for accountants. the rest next week. which week. a week',
  '${n} for u my brother. half now half later. later is a concept. ask the philosopher at the map',
];
const frankJob = (id: string, title: string, avail: (g: Game) => boolean, line: (g: Game) => string, target: (g: Game) => Tgt | null) =>
  JOBS.push({ id, title, giver: 'frank', where: 'Frank, on Creek St (south of Skyline Park)', avail, line, target });
const FRANK_HOME = Tg('kritisSt', 17, 7);
frankJob('frank1', 'Frank\'s Emergency', g => !!f(g, 'ch2Start'),
  g => f(g, 'frankPkg') ? 'Take Frank his "package" on Creek St.' : 'Find Louie Snowman, Frank\'s guy, by the old canteen in Skyline Park.',
  g => f(g, 'frankPkg') ? FRANK_HOME : Tg('panorama', 13, 15));
frankJob('frank2', 'Where Is Paris?', g => jobState(g, 'frank1') === 'done',
  g => f(g, 'frank2Caught') ? 'Bring Paris home to Frank.' : 'Catch Paris, the chihuahua in the pink sweater, somewhere in east Skyline Park.',
  g => f(g, 'frank2Caught') ? FRANK_HOME : (() => { const e = g.save.map === 'panorama' && g.npc('parisLost'); return e ? Tl('panorama', e.x, e.y) : Tg('panorama', 44, 22); })());
frankJob('frank3', 'The Bakery Van', g => jobState(g, 'frank2') === 'done',
  g => g.drive?.tag === 'frankvan' ? 'Drive the van to Frank on Creek St (south of Skyline Park).' : f(g, 'frank3Stolen') ? 'Get back in the white van and bring it to Frank.' : 'Steal the white "bakery" van parked across from the Saints clubhouse.',
  g => g.drive?.tag === 'frankvan' ? Tg('kritisSt', 17, 8) : f(g, 'frank3Stolen') ? (vehT(g, 'frankvan') || Tg('kormazSt', 11, 4)) : Tg('kormazSt', 11, 4));

const FRANK_IDLE = [
  'Paris is shaking. No, that\'s normal. Chihuahuas shake. It\'s their whole thing. I also shake. We\'re a team.',
  'I named him Paris because he\'s expensive, French and he has never once been nice to me.',
  'You know what my doctor says? "Frank." That\'s it. He just says my name and looks at the ceiling.',
  'I was a DJ in Miami. 2003. Very famous. Ask anybody. Don\'t ask anybody.',
];
SCRIPTS.frank = async (g) => {
  const s1 = jobState(g, 'frank1'), s2 = jobState(g, 'frank2'), s3 = jobState(g, 'frank3');
  const pending = debts(g).reduce((a, d) => a + d.amt, 0);
  // returns
  if (s1 === 'active' && f(g, 'frankPkg')) {
    await g.say('THE PACKAGE! My brother! My saviour! Paris, look, the boy is a hero! Paris doesn\'t care. He never cares.', FRANK);
    await g.say('A hundred and twenty dollars, I owe you. On my honor. On Paris\'s honor, which is bigger than mine.', FRANK);
    await g.say('When?', ME);
    await g.say('Soon. Thursday. A Thursday. Don\'t worry about which.', FRANK);
    frankOwes(g, 120); await finishJob(g, 'frank1', 0, undefined, 1); return;
  }
  if (s2 === 'active' && f(g, 'frank2Caught')) {
    g.set('frank2Lost', false); g.refreshNpcs();
    await g.say('PARIS! My baby! My little croissant! Did the bad boy chase you? Good. You deserved it.', FRANK);
    await g.say('(Frank unzips a tiny pocket in the pink sweater, checks it, and looks deeply relieved. Paris bites his thumb. He looks even more relieved.)');
    await g.say('Two hundred dollars. You\'ll get it. Frank always pays. Frank pays half, but Frank always pays half.', FRANK);
    frankOwes(g, 200); await finishJob(g, 'frank2', 0, undefined, 2); return;
  }
  if (s3 === 'active') {
    if (!f(g, 'frank3Stolen')) await g.say('The van, brother. White. Says BAKERY on it. Bakery! Who drives bread around at three in the morning? Nobody. Criminals.', FRANK);
    else await g.say('Where\'s the van? You don\'t lose a van. A van is big. It\'s the biggest thing you can lose.', FRANK);
    return;
  }
  if (s1 === 'active') { await g.say('Louie, my brother. By the old canteen. Bright white tracksuit, you can\'t miss him. Sometimes you can\'t see anything else.', FRANK); return; }
  if (s2 === 'active') { await g.say('He was going east! Towards the rich part of the park! He has expensive taste!', FRANK); return; }
  // offers
  if (!s1 && job('frank1').avail(g)) {
    await g.say('Psst. PSST. You. Yes. You look like a man who knows things. I\'m Frank. This is Paris. Paris, say hello. ...He doesn\'t say hello.', FRANK);
    await g.say('Listen. My guy, Louie, hasn\'t answered his phone in three hours. THREE HOURS. That has never happened. Not even when he was in the hospital.', FRANK);
    const i = await g.ask('Go to Skyline Park and find him. Bring me my... vitamins. I\'ll pay you a hundred and twenty dollars. Full price. Paris is my witness.', ['FINE, FRANK', 'NO'], FRANK, 1);
    if (i) { await g.say('No? NO? Paris, he said no. ...Paris agrees with him. Traitor.', FRANK); return; }
    startJob(g, 'frank1'); return;
  }
  if (s1 === 'done' && !s2) {
    await g.say('BROTHER. Catastrophe. Paris ran away. He saw a pigeon and something in him snapped. And the worst part...', FRANK);
    await g.say('...I keep my emergency vitamins in a little pocket in his sweater. It was a genius idea. Until thirty minutes ago.', FRANK);
    const i = await g.ask('Bring him back. Two hundred dollars. Paris is worth more, but the vitamins are worth less, so it balances.', ['I\'LL FIND HIM', 'NOT NOW'], FRANK, 1);
    if (i) return;
    g.set('frank2Lost'); startJob(g, 'frank2'); stale(g, 'panorama'); return;
  }
  if (s2 === 'done' && !s3) {
    await g.say('Brother, listen. Louie told me everything. Nash\'s people moved the whole operation into a white BAKERY van. Parked right across from the Saints bikers. The bikers think it\'s bread!', FRANK);
    const i = await g.ask('Bring me that van. Four hundred dollars. And Paris will love you forever. He won\'t, but I will.', ['I\'LL GET THE VAN', 'NOT NOW'], FRANK, 1);
    if (i) return;
    g.set('frank3'); startJob(g, 'frank3'); stale(g, 'kormazSt'); return;
  }
  if (pending) { await g.say(rnd(['The money? It\'s coming. Half of it is already on its way. The other half is... thinking about it.', 'Your money is with my cousin. My cousin is a bank. A small bank. With legs.', 'I paid you! ...I didn\'t? Then I\'ll pay you. Half. Soon.']), FRANK); return; }
  if (s3 === 'done') { await g.say(rnd(['Frank & Paris Pretzels, opening soon! Sesame, no sugar. Paris does quality control.', 'Day nine without vitamins. I sleep. I EAT. Bread tastes like... bread. Who knew?', 'You still owe me nothing and I still owe you half of everything. That\'s friendship.']), FRANK); return; }
  await g.say(rnd(FRANK_IDLE), FRANK);
};
SCRIPTS.paris = async (g, e) => { if (e) { e.bubble = '!'; e.bubbleT = 1; } await g.say(rnd(['(Paris looks at you, shaking with rage or cold. Probably both.)', '(Paris growls. Eleven pounds of pure hatred in a pink sweater.)', 'Yip. YIP. Yip yip.']), 'Paris'); };
SCRIPTS.kritisGran = async (g) => {
  await g.say(rnd(['Frank? He\'s a good boy. Loud. Sleeps in the day, sings at night. Pays nobody. But a good boy.', 'That dog bit my husband in 2021. My husband deserved it, but still.', 'Frank borrowed twenty dollars from me in 2019. Last year he gave me back ten. With a card! Such manners.']), 'Mrs. Sullivan');
};
SCRIPTS.lakis = async (g) => {
  if (jobState(g, 'frank1') !== 'active' || f(g, 'frankPkg')) { await g.say(rnd(['I\'m not here. I\'m a ghost. A very white ghost.', 'Tell Frank I\'m on vacation. In my head.']), 'Louie Snowman'); return; }
  await g.say('Frank sent you? FRANK? Frank owes me two hundred dollars. Since March. Which March? Exactly.', 'Louie Snowman');
  await g.say('I turned off my phone so he\'d stop calling. He called the phone anyway. It\'s off and it still rings. That\'s Frank.', 'Louie Snowman');
  const i = await g.ask('So. You pay for his "vitamins", or you go home.', ['PAY $80', 'TAKE IT FROM HIM', 'LATER'], 'Louie Snowman', 2);
  if (i === 2) return;
  if (i === 0) {
    if (g.save.money < 80) { await g.say('Eighty. You have less than eighty. You\'re Frank\'s friend, all right.', 'Louie Snowman'); return; }
    g.addMoney(-80); g.set('frankPkg');
    await g.say('Pleasure. Tell Frank: cash next time. And tell the dog I\'m sorry. He knows why.', 'Louie Snowman'); return;
  }
  await g.say('Oh, you want to dance? BOYS!', 'Louie Snowman');
  const r = await g.startBattle([['dealer', L(g)], ['junkie', L(g)], ['dealer', L(g) + 1]], 'LOUIE SNOWMAN', 40);
  if (r !== 'win') return;
  g.set('frankPkg');
  await g.say('Fine! FINE! Take it! It\'s cut with baby powder anyway. Frank never notices. Frank notices nothing.', 'Louie Snowman');
};
SCRIPTS.parisLost = async (g, e) => {
  await g.say('(A tiny chihuahua in a pink sweater stares at you, then at a pigeon, then back at you. He chooses violence. He RUNS.)');
  g.startChase(e!, 25, async () => {
    g.set('frank2Caught'); g.refreshNpcs();
    await g.say('(You scoop him up. He bites your finger, then your other finger, then sighs and lets you carry him like a tiny furious baguette.)');
  }, async () => {
    await g.say('(He vanishes under a bench, then under another bench. Chihuahuas don\'t get tired, they get angrier. He\'ll stop somewhere nearby.)');
    e!.x = e!.home.x; e!.y = e!.home.y; e!.px = e!.x * 16; e!.py = e!.y * 16;
  });
};
{
  const base = HOOKS.beforeSteal;
  HOOKS.beforeSteal = async (g: Game, v: Vehicle) => {
    if (v.tag === 'frankvan' && !f(g, 'frank3Stolen')) {
      g.set('frank3Stolen');
      await g.say('(The van says PATTERSON BAKERY · SINCE 1962. Through the back window: rows and rows of white sacks.)');
      return undefined;
    }
    return base ? base(g, v) : undefined;
  };
  const tick = HOOKS.driveTick;
  HOOKS.driveTick = (g: Game, v: Vehicle) => {
    if (g.save.map === 'kritisSt' && v.tag === 'frankvan' && jobState(g, 'frank3') === 'active' && !f(g, 'frank3Done') && Math.hypot(v.x - RM.px('kritisSt', 17 * T + 8), v.y - RM.py('kritisSt', 8.5 * T)) < 56 && Math.abs(v.speed) < 45) {
      g.set('frank3Done');
      return async () => {
        g.exitVehicle();
        await g.say('Four hundred dollars, my brother. FOUR HUNDRED. Open it, open it!', FRANK);
        await g.say('(Two dealers in white tracksuits come running down Creek St, out of breath.)');
        await g.say('That\'s... *wheeze* ...Nash\'s van! You\'re dead! *wheeze* ...After we sit down for a second.', 'Dealer');
        const r = await g.startBattle([['dealer', L(g) + 1], ['dealer', L(g) + 1], ['thug', L(g) + 2]], 'NASH\'S BAKERS', 50);
        if (r !== 'win') return;
        await g.say('(Frank tears open a sack with his teeth. A white cloud covers him from head to slippers. He tastes it.)');
        await g.say('...', FRANK);
        await g.say('It\'s flour.', FRANK);
        await g.say('It\'s... FLOUR. Four hundred pounds of flour. Nash\'s people stole a REAL bakery van. They are worse criminals than me!', FRANK);
        await g.say('(Paris sneezes. Then he sits on a sack and refuses to move. Frank looks at him for a long time.)');
        await g.say('You know what, Paris? You\'re right. You\'re always right. We\'re going to make pretzels. Frank & Paris Pretzels. No more vitamins.', FRANK);
        await g.say('Brother. Four hundred dollars, as promised. Coming soon. And here: Paris wants you to have my glasses. I don\'t need them anymore. My eyes are open now.', FRANK);
        frankOwes(g, 400); await finishJob(g, 'frank3', 0, 'frankshades', 4);
        g.giveAll({ koulouri: 2 });
      };
    }
    return tick ? tick(g, v) : null;
  };
}
BEATS.push({ when: g => debts(g).some(d => d.due <= g.save.time), run: async g => {
  const due = debts(g).filter(d => d.due <= g.save.time), sum = due.reduce((a, d) => a + d.amt, 0);
  g.set('frankDebts', debts(g).filter(d => d.due > g.save.time));
  const n = ((g.flag('frankSms') || 0) as number); g.set('frankSms', n + 1);
  await sms(g, 'FRANK', FRANK_SMS[n % FRANK_SMS.length].replace('{n}', String(sum)).replace('{p}', String(sum * 2)));
  g.addMoney(sum);
  g.set('frankPaid', ((g.flag('frankPaid') || 0) as number) + sum);
} });

/** name tags over the vehicles a mission is about */
HOOKS.vehLabel = (g: Game, v: Vehicle): string | null => {
  if (v.tag === 'momcar' && f(g, 'momCar') && !f(g, 'momCarDone')) return 'MOM\'S WHITE FIAT';
  if (v.tag === 'binocar' && f(g, 'binoCar') && !f(g, 'binoCarDone')) return 'BEANS\' COUSIN\'S CAR';
  if (v.tag === 'frankvan' && jobState(g, 'frank3') === 'active' && !f(g, 'frank3Done')) return 'BAKERY VAN';
  return null;
};

export { JOBS, job, jobState, startJob, finishJob, Tg, wrap, respect, giveGear, sms, L, f as flagOf };
