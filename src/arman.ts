// Arman: one of Gioni's best men, but not in the story. He rides his delivery scooter round the square all day,
// double-parks at the shops, and stops to chat (or sell you a gyros) when you walk up to him.
import { T } from './core';
import { RM } from './widen';
import { HOOKS, SCRIPTS } from './story';
import type { Game } from './game';
import { Vehicle, newVehicle } from './vehicles';
import { LOOKS, ITEMS } from './data';
import { meet } from './people';

const ARMAN = 'Dash';
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const P = (x: number, y: number) => ({ x: RM.x('xaravgi', x) * T + 8, y: RM.y('xaravgi', y) * T + 8 });

/** the loop, clockwise round the square on the inner lanes (drive on the right); stops: [point index, seconds, what] */
const ROUTE: [number, number][] = [[10, 37], [10, 22], [10, 14], [10, 6], [14, 6], [28, 6], [33, 6], [33, 15], [33, 30], [33, 37], [20, 37], [10, 37]];
const STOPS: Record<number, [number, string]> = { 2: [11, 'BYTE ME'], 4: [10, 'the Rib Shack'], 7: [13, 'The Smokehouse'], 10: [9, 'the coffeeshop'] };

const LINES = [
  'Can\'t talk long, the brisket is getting cold. Johnny says a cold brisket is a declaration of war.',
  'Tip? You want a tip? Here\'s a tip: never deliver to Orchard St after midnight.',
  'Third time today somebody asked me for "extra sauce". Same three people. Same three faces. Bro. I just deliver.',
  'Helmet? My helmet is my faith, bro.',
  'Honey Bob ordered one pretzel. With delivery. He can see the bakery from his kiosk.',
  'If Johnny asks, I was here all day. If anyone else asks, I was never here.',
  'I know every door on the Eastside. And every dog. The dogs like me more than the people do.',
  'Thirty-two deliveries today. This scooter has done more laps of the square than the pigeons.',
  'A man on the fourth floor tipped me in lottery tickets. I lost. Twice: the tip and my faith in people.',
];

let stuckT = 0, lastX = 0, lastY = 0, barkT = 8;

function spawn(g: Game) {
  const pts = ROUTE.map(([x, y]) => P(x, y));
  const s = pts[0];
  const v = newVehicle({ kind: 'scooter', color: '#e8e8ec', x: s.x, y: s.y, ang: -Math.PI / 2, rider: LOOKS.arman, tag: 'arman' });
  v.ai = { pts, i: 1, speed: 78, loop: true, wait: 0, stops: Object.keys(STOPS).map(Number) };
  g.world.vehicles.push(v);
  return v;
}
const armanOf = (g: Game) => g.world.vehicles.find(v => v.tag === 'arman');

/** for his card in the People menu */
const elsePrev = HOOKS.whereElse; HOOKS.whereElse = (g: Game, key: string): string | null => {
  if (key !== 'arman') return elsePrev ? elsePrev(g, key) : null; if (g.flag('armanGone')) return null; const v = g.save.map === 'xaravgi' ? armanOf(g) : null;
  return v && v.ai?.wait && (v as any).at ? `Double-parked at ${(v as any).at.replace(/^The /, 'the ')}, Daybreak Square` : 'On his scooter, round and round Daybreak Square';
};
function tick(g: Game, dt: number) {
  if (g.save.map !== 'xaravgi' || g.cine || g.scene !== 'world') return;
  let v = armanOf(g);
  if (!v) { if (g.flag('armanGone')) return; v = spawn(g); }
  if (!v.ai || v.stolen) return;
  const a = v.ai;
  // a stop: double-park at the shop for a while
  if (!a.wait && (a as any).lastI !== a.i) {
    const prevI = (a.i + a.pts.length - 1) % a.pts.length, st = STOPS[prevI];
    (a as any).lastI = a.i;
    if (st && (a as any).stopAt !== prevI) { a.wait = st[0] + Math.random() * 4; (a as any).stopAt = prevI; (v as any).at = st[1]; }
  }
  if (a.wait && a.wait > 0) { stuckT = 0; }
  else {
    (a as any).stopAt = -1;
    // held up behind a parked car or a crowd for too long: when nobody's looking, he takes a shortcut
    const moved = Math.hypot(v.x - lastX, v.y - lastY);
    stuckT = moved < 0.4 ? stuckT + dt : 0;
    if (stuckT > 6 && Math.hypot(v.x - g.player.px, v.y - g.player.py) > 13 * T) { const p = a.pts[a.i]; v.x = p.x; v.y = p.y; stuckT = 0; }
  }
  lastX = v.x; lastY = v.y;
  // a word as you walk past while he's parked
  barkT -= dt;
  const d = Math.hypot(v.x - g.player.px - 8, v.y - g.player.py - 8) / T;
  if (a.wait && a.wait > 0 && d < 4 && barkT <= 0 && !g.drive) {
    barkT = 30 + Math.random() * 30;
    g.ui.bark(ARMAN, pick(['Delivery! Mind the scooter, bro.', 'Two minutes, I\'m double-parked.', 'Hot food coming through!', `One for ${(v as any).at || 'the square'}. Then fourteen more.`]));
  }
}

async function talk(g: Game, v: Vehicle) {
  const a = v.ai; const held = a ? a.wait || 0 : 0;
  if (a) a.wait = Math.max(held, 3);
  if (!g.flag('metArman')) {
    g.set('metArman'); meet(g, 'arman');
    await g.say('Whoa whoa, hands off the scooter, bro. Company property. The company is Johnny.', ARMAN);
    await g.say('Dash. I deliver. Brisket, ribs, coffee, envelopes. Don\'t ask what\'s in the envelopes.', ARMAN);
    await g.say('You\'re Mars, right? Johnny says you\'re "promising". From him that\'s practically a hug.', ARMAN);
  } else await g.say(pick(LINES), ARMAN);
  const i = await g.ask('Want something delivered? Brisket sandwich, five dollars, straight from the smoker.', ['ONE BRISKET ($5)', 'NO THANKS'], ARMAN, 1);
  if (i === 0) {
    if (g.save.money < 5) await g.say('Five dollars, bro. Not four. Not a "next time". Johnny does the books himself.', ARMAN);
    else { g.addMoney(-5); g.save.bag.gyros = (g.save.bag.gyros || 0) + 1; g.ui.toast('+1 BRISKET SANDWICH'); await g.say('Still hot. Sauce on the side. Trust me on the side part, bro.', ARMAN); }
  }
  if (a) a.wait = Math.max(held, 1.5);
}

ITEMS.gyros = { name: 'Brisket sandwich', price: 5, heal: 140, desc: 'Brisket, onion, pickles and too much sauce on white bread. Delivered by Dash. +140 HP.', icon: 'pie', color: '#d8a060' };

const stealPrev = HOOKS.beforeSteal;
HOOKS.beforeSteal = async (g: Game, v: Vehicle) => {
  if (v.tag === 'arman') { await talk(g, v); return false; }
  return stealPrev ? stealPrev(g, v) : undefined;
};
const tickPrev = HOOKS.tick;
HOOKS.tick = (g: Game, dt = 1 / 60) => { tick(g, dt); return tickPrev ? tickPrev(g, dt) : undefined; };
(window as any).__arman = { armanOf, talk };
(window as any).__bus = (g: any) => SCRIPTS.obj_busstop(g, null as any);
