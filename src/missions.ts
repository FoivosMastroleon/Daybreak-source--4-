// Mission intros: when a main-story mission starts, a short letterboxed film (like the opening) cuts between
// close-ups of the faces involved: whoever gave you the job, the people it's about, then Marmito, with the mission title.
// 2.5D only (the close-ups need the 3D cast); the 2D fallback skips them.
import type { Game } from './game';
import type { Ent } from './world';
import type { Cine } from './intro';
import { LOOKS } from './data';
import { sfx } from './sfx';
import { voice } from './voice';

interface Mission { key: string; match: string; title: string; cast: [string, string, string, string?][]; giver?: string[] }
const RED = '#c8343a', ORANGE = '#e0782a', PURPLE = '#8a3ad0', TEAL = '#1f9aa8', GREEN = '#3a9a4a', BLUE = '#2a5ad8', LILAC = '#8a7ac8', GOLD = '#c8a030';

export const MISSIONS: Mission[] = [
  { key: 'ray', match: 'Check on Tank', title: 'Checking on Ray', giver: [], cast: [['tamaloo', 'TANK', GREEN, 'Your neighbor. His cousin sat down this morning and did not get up.']] },
  { key: 'notebook', match: 'Get the health inspector', title: 'The Notebook', giver: [], cast: [['kiosk', 'HONEY BOB', GOLD, 'He has something for you. He would like to not have it.']] },
  { key: 'hat', match: 'Take the LSD tab', title: 'The Man in the Hat', giver: ['petar', 'petarP'], cast: [['petar', 'PETE', LILAC, 'He says there was a man in a hat. YOU said there was a man in a hat.'], ['hatman', 'THE MAN IN THE HAT', PURPLE, 'Real from four to six, mostly.']] },
  { key: 'somebody', match: 'Become a ', title: 'Become Somebody', giver: [], cast: [['kiosk', 'HONEY BOB', GOLD, 'The shop people do not talk to just anybody.'], ['thymios', 'OLD HANK', GOLD, 'Ten crystals. Whole, not ground.']] },
  { key: 'ten', match: 'Bring Old Hank 10', title: 'Ten Nights', giver: [], cast: [['thymios', 'OLD HANK', GOLD, 'Ten crystals. Whole, not ground.']] },
  { key: 'night', match: 'Watch the Smokehouse for one night', title: 'Night Shift', giver: [], cast: [['tamaloo', 'TANK', GREEN, 'Blanket: his. Snacks: yours. Rooftop: anybody\'s.'], ['gioni', 'JOHNNY', RED, 'Across the square. He has no idea.']] },
  { key: 'laptop', match: 'Steal the Saints laptop', title: 'The Laptop', giver: ['giorgio', 'giorgio2'], cast: [['biker2', 'THE RUST SAINTS', ORANGE, 'Bikers. North end of the square. They never let that laptop out of their sight.']] },
  { key: 'tools', match: 'Get the card cloner', title: 'Tools of the Trade', giver: ['giorgio', 'giorgio2'], cast: [['shopowner', 'THE GADGET SHOP', TEAL, 'A card cloner, under the counter, by the market.'], ['kid1', 'THE KID', GOLD, 'A Dolphin Zero. A kid at the playground has one. Kids have everything.']] },
  { key: 'bag', match: 'Get the bag from Pinky', title: 'The Bag', giver: ['giorgio', 'giorgio2'], cast: [['morello', 'PINKY', '#d83ab0', 'Pink glasses. Never says what is in the bag.'], ['gioni', 'JOHNNY', RED, 'He used to run this square. He wants it back.']] },
  { key: 'king', match: "Go to the Smokehouse. Johnny", title: 'The King Is Back', cast: [['gioni', 'JOHNNY', RED, 'He called. You go.'], ['chelo', 'SMILEY', RED, 'His right hand. Smiles a lot. Means none of it.']] },
  { key: 'rent', match: "Collect Johnny's \"rent\"", title: 'Rent Day', giver: ['gioni'], cast: [['kiosk', 'HONEY BOB', GOLD, 'The kiosk. Calls everybody honey. Pays nobody.'], ['barista', 'THE CAFE', TEAL, 'South end of the square. The regulars do not like visitors.']] },
  { key: 'plant', match: 'Plant the gun behind the bar', title: 'The Plant', giver: ['gioni'], cast: [['biker', 'THE RUST SAINTS CLUBHOUSE', ORANGE, 'North up Orchard St. A bar, a pool table, a lot of tattoos.']] },
  { key: 'wheels', match: 'Steal a car or a bike', title: 'Wheels', cast: [['biker2', 'THE RUST SAINTS', ORANGE, 'Park something across from their clubhouse. Let them see it.']] },
  { key: 'panorama', match: 'Take the bus to Skyline Park', title: 'Skyline Park', cast: [['nezoski', 'NASH', PURPLE, 'Glasses, suit, worse terms than your bank.'], ['junkie', "NASH'S RUNNER", PURPLE, 'Somewhere in Skyline Park. Fast when he wants to be.']] },
  { key: 'petar', match: 'Find Pete somewhere in Skyline Park', title: 'Pete', cast: [['petar', 'PETE', LILAC, 'Hood up. Knows everyone. Would you also like some skunk?']] },
  { key: 'home', match: 'Go with Pete to his place', title: 'Home Visit', giver: ['petarP'], cast: [['petarMom', "PETE'S MOM", LILAC, 'Three blocks east along Mill St. She has questions.']] },
  { key: 'momcar', match: "Get Pete's mom's white Fiat", title: "Mom's Car", giver: [], cast: [['petarMom', "PETE'S MOM", LILAC, 'Her white Fiat is gone.'], ['stavros', 'DUKE AUTO', GOLD, 'Grand Avenue. Buys anything with wheels. Asks nothing.']] },
  { key: 'bino', match: 'Talk to Beans', title: 'Beans', cast: [['bino', 'BEANS', GREEN, 'South end of the square. Gold chain, big plans, half a plan.']] },
  { key: 'deal', match: 'Meet Beans at Skyline Park after 22:00', title: 'The Deal', giver: ['bino'], cast: [['bino', 'BEANS', GREEN, 'Skyline Park, after ten at night. Come alone. Bring Pete.']] },
  { key: 'delivery', match: "Take Beans' cousin's green car", title: 'Delivery', cast: [['bino', 'BEANS', GREEN, "His cousin's green car. Don't ask whose it really is."], ['stavros', 'DUKE', GOLD, 'The drop-off pad on Grand Avenue.']] },
  { key: 'otherside', match: 'Take the bus to Pinewood Ridge', title: 'The Other Side', giver: [], cast: [['badluck', 'MR BADLUCK', BLUE, 'Something is coming. He feels it in the knee.'], ['thymios', 'OLD HANK', GOLD, 'Forty hives, one good eye. He prepares. You never pick your own.']] },
  { key: 'turf', match: 'Redline is taking the square', title: 'Turf War', cast: [['panaz', 'REDLINE', PURPLE, 'Red hoods. Three crews, three corners of the square.'], ['karaflodemon', 'INKWELL', PURPLE, 'Their boss. Waits at the playground with his brothers.']] },
  { key: 'tail', match: 'Get wheels and tail Nitro', title: 'The Tail', cast: [['nio', 'NITRO', PURPLE, 'Drives to the Redline van on Grand Avenue. Do not get spotted.']] },
  { key: 'shopc', match: 'Find out who the Landlord is', title: 'The Landlord', cast: [['shopowner', 'THE SHOP BY THE MARKET', TEAL, 'A new shop every week. Same landlord.']] },
  { key: 'drive', match: "Sneak into Vincent's office", title: 'The Hard Drive', cast: [['giorgio', 'VINCENT', TEAL, 'Byte Me. The back door. His office. His hard drive.']] },
  { key: 'courier', match: "Get the key card from Vincent's courier", title: 'The Courier', cast: [['courier', 'THE COURIER', TEAL, 'Breeze gas station, Grand Avenue. He will run.']] },
  { key: 'storm', match: "Storm the Smokehouse", title: 'The King Falls', cast: [['chelo', 'SMILEY', RED, 'Inside, behind the bar.'], ['gioni', 'JOHNNY', RED, 'The back room. End it.']] },
  { key: 'ram', match: "The Smokehouse is shuttered", title: 'Battering Ram', cast: [['gioni', 'JOHNNY', RED, 'Shutters down. The terrace is the way in. Fast.']] },
  { key: 'last', match: "One last thing: take the door handle", title: 'One Last Thing', cast: [['giorgio', 'VINCENT', TEAL, 'The nice suit. The Landlord. He has been waiting for you.']] },
];
export function findMission(text: string) { return MISSIONS.find(m => text.startsWith(m.match)); }

export async function missionIntro(g: Game, m: Mission, objective: string) {
  if (!g.r3d) return;
  g.set('mi_' + m.key);
  const p = g.player;
  const near = g.world.ents.filter(e => !e.hidden && e.def && !(e.def as any).ped && !e.id.startsWith('cop') && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 4)
    .sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
  const giver: Ent | undefined = near.find(e => m.giver?.includes(e.id)) || (m.giver ? undefined : near.find(e => m.cast.some(([look]) => e.def?.look === look)));   // a mission that came by phone has no stranger pointing at you
  const c: Cine = { t: 0, dur: 1, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, caps: [], sepia: 0, jail: 0, letter: 0, rain: false, next: false, skip: false, label: 'NEW MISSION' };
  (c as any).street = true; g.cine = c; g.ui.toasts = [];
  const shot = async (dur: number, s3: Cine['shot3d'], caps: [string, number][], extra: Partial<Cine> = {}) => {
    Object.assign(c, { t: 0, dur, shot3d: s3, caps: caps.map(([text, at]) => ({ text, at })), next: false, title: undefined, sub: undefined, titleAt: 0, titleY: undefined }, extra);
    while (c.t < dur && !c.next && !c.skip) await g.wait(0.02);
  };
  try {
    sfx.play('map');
    if (giver) {
      const dx = p.x - giver.x, dy = p.y - giver.y;
      if (!giver.moving) giver.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const room = !!g.world.def.indoor; if (room && !giver.moving) { giver.dir = 'down'; (giver as any).faceA = undefined; }
      const ax = giver.px / 16 + 0.5, az = giver.py / 16 + 0.55, bx = p.px / 16 + 0.5, bz = p.py / 16 + 0.55, mx = (ax + bx) / 2, mz = (az + bz) / 2, l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l, sg = Math.abs(ux) < 0.3 ? 1 : Math.sign(ux), nx = room ? 0 : -uz * sg, nz = room ? 1 : ux * sg;   // from the side, so you see both faces
      const at = (d0: number, s: number, h: number): any => { const d = d0 + Math.max(0, l - 1.6) * 0.75; return [mx + nx * d + (room ? 0 : ux * s), h, mz + nz * d + (room ? 0 : uz * s), mx, 1.05, mz, 31]; };
      if (!p.hidden && !g.drive) await shot(1.7, { kind: 'cam', a: at(3.3, 0.9, 1.15), b: at(2.8, 0.35, 1.25), hand: 0.8, key: g.world.def.indoor ? 0.8 : 1.3, pts: [[ax, az], [bx, bz]] }, []);
      if (!c.skip) { voice.speak((giver.def as any)?.name, objective, { max: 3 }); await shot(3.4, { kind: 'face', ent: giver, talk: true, side: 0.38 }, [[objective, 0.1]]); voice.hush(); }
    }
    for (const [look, name, tint, blurb] of m.cast) {
      if (c.skip || !LOOKS[look]) continue;
      await shot(2.8, { kind: 'portrait', look: LOOKS[look], id: 'portrait_' + look, tint }, blurb ? [[blurb, 0.45]] : [], { title: name, titleAt: 0.2, titleY: 20 });
    }
    if (!c.skip) {
      const title = 'MISSION: ' + m.title.toUpperCase();
      if (p.hidden || g.drive) await shot(3.0, { kind: 'portrait', look: LOOKS.player, id: 'portrait_player', tint: '#2f8a4a' }, [[objective, 0.5]], { title, sub: 'MARS', titleAt: 0.2, titleY: 20 });
      else { if (!p.moving) p.dir = 'down'; await shot(3.0, { kind: 'face', ent: p, side: -0.38 }, [[objective, 0.5]], { title, sub: 'MARS', titleAt: 0.2, titleY: 20 }); }
    }
  } finally { c.shot3d = null; g.cine = null; }
}
(window as any).__mi = missionIntro;
