// The opening film for a new game and the short films between chapters: letterboxed shots on the real maps, filmed with a
// camera down on the street (r3d filmCam), rain, a sepia flashback, prison bars, the narration as subtitles. Z = next shot, ENTER = skip.
import { HOOKS } from './story';
import { sink } from './seat';
import { RM } from './widen';
import { T, LW, LH, Dir, hash } from './core';
import type { Game } from './game';
import { makeEnt, Ent } from './world';
import { LOOKS } from './data';
import { Hi } from './ui';
import { sfx } from './sfx';
import { voice } from './voice';

export interface Cine {
  t: number; dur: number; from: { x: number; y: number }; to: { x: number; y: number };
  caps: { text: string; at: number }[]; title?: string; sub?: string; titleAt?: number; label?: string;
  sepia: number; rec?: boolean; jail: number; letter: number; rain: boolean; next: boolean; skip: boolean; follow?: Ent | null;
  /** 2.5D close-ups: a face in the world, or a character portrait on a backdrop */
  shot3d?: { kind: 'face'; ent: Ent; side?: number; talk?: boolean } | { kind: 'cam'; a: Rail; b?: Rail; follow?: Ent; hand?: number; key?: number; pts?: [number, number][]; open?: boolean } | { kind: 'portrait'; look: any; id: string; tint?: string } | null;
  titleY?: number;
}
/** where the film camera is and what it looks at, in tiles: x, height, y, then the same for the point it looks at, then how wide (degrees) */
export type Rail = [number, number, number, number, number, number, number];
const ease = (k: number) => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
const tile = (m: string, x: number, y: number) => ({ x: RM.x(m, x) * T + 8 - LW / 2, y: RM.y(m, y) * T + 8 - LH / 2 });

interface Shot { map: string; from: [number, number]; to: [number, number]; dur: number; caps: [string, number][]; title?: string; sub?: string; titleAt?: number; titleY?: number; label?: string; sepia?: boolean; jailEnd?: boolean;
  cast?: { look: string; x: number; y: number; dir: Dir; walk?: [Dir, number, number]; bench?: boolean | number; talk?: boolean; /** what he does and what he holds (emotes.ts, r3d/stage3d.ts) */ act?: string; prop?: string; pack?: boolean }[]; follow?: number; /** seen through somebody's phone */ rec?: boolean;
  /** the film camera (numbers in tiles of the map as it is now, or around the one it follows). Left out: it finds a good place by itself */
  cam?: { a: Rail; b: Rail; follow?: boolean; hand?: number; key?: number; open?: boolean }; clear?: boolean; /** the camera comes from the other side */ flip?: boolean; /** not much room in front of him: closer, with a wider lens */ close?: boolean; /** same place and people as the shot before: a straight cut */ cut?: boolean }
const NAMES: Record<string, string> = { gioni: 'JOHNNY' };
const SHOTS: Shot[] = [
  // over the roofs and down into the square
  { map: 'xaravgi', from: [17, 40], to: [17, 20], dur: 9, title: 'DAYBREAK', sub: 'FROM THE HOOD, TO THE HOOD', titleAt: 1.4, titleY: 58,
    cam: { a: [19, 13, 46, 21, 3, 24, 40], b: [20.4, 3.4, 31, 25, 2.6, 13, 40], open: true, hand: 0.7 },
    caps: [['Daybreak Square, Port Mercy. December.', 0.6]] },
  // years ago: Johnny and his people outside the Smokehouse, then his face
  { map: 'xaravgi', from: [26, 14], to: [30, 14], dur: 5.4, sepia: true, label: 'YEARS AGO',
    cast: [{ look: 'gioni', x: 28, y: 16, dir: 'down' }, { look: 'goon', x: 26, y: 15, dir: 'down' }, { look: 'goon', x: 30, y: 15, dir: 'down' }, { look: 'chelo', x: 27, y: 15, dir: 'right', talk: true }],
    cam: { a: [27.0, 0.5, 20.1, 29.3, 2.0, 15.6, 46], b: [28.8, 0.95, 19.6, 29.5, 1.6, 16.6, 42], hand: 0.8, key: 4 },
    caps: [['For years, Johnny Brisket ran this square from the back room of his barbecue place.', 0.3]] },
  { map: 'xaravgi', from: [28, 14], to: [28, 14], dur: 5.6, sepia: true, label: 'YEARS AGO', jailEnd: true, cut: true,
    cam: { a: [30.7, 1.3, 20.4, 29.5, 1.34, 17.5, 25], b: [30.0, 1.34, 19.7, 29.5, 1.38, 17.5, 22], key: 7 },
    caps: [['Drugs. Guns. Stolen cars. The occasional body in a dumpster. Great sauce.', 0.3]] },
  // the Rust Saints: along the bikes
  { map: 'kormazSt', from: [6, 8], to: [16, 7], dur: 9, cast: [{ look: 'biker', x: 17, y: 9, dir: 'down' }, { look: 'biker2', x: 18, y: 9, dir: 'left', talk: true }],
    cam: { a: [11.6, 0.6, 12.4, 15.2, 0.8, 9.4, 36], b: [16.8, 0.95, 12.9, 18.3, 1.3, 9.4, 32], hand: 0.8, key: 3.5 },
    caps: [['Then Johnny went to prison, and the Rust Saints moved in.', 0.4], ['Quietly. Politely. You keep your mouth shut, the Saints keep you safe.', 4.6]] },
  // people on benches who don't get up any more
  { map: 'panorama', from: [18, 21], to: [26, 20], dur: 9, cast: [{ look: 'ray', x: 24, y: 19, dir: 'down', bench: true }],
    cam: { a: [28.6, 1.7, 24.4, 24.9, 0.8, 19.4, 32], b: [25.9, 1.05, 22.0, 24.9, 0.86, 19.4, 27], key: 1.8 },
    caps: [['This winter, people started waking up empty.', 0.4], ['No dreams. No plans. They sit down somewhere, and they stay there.', 4.2]] },
  // the shop on Pluto Street: a new sign every time you look, and a light in the back that never goes out
  { map: 'xaravgi', from: [4, 30], to: [4, 28], dur: 10.4, clear: true, title: 'THE SHOP WITH NO NAME', sub: 'PLUTO STREET, NEXT TO THE MARKET', titleAt: 0.9, titleY: 108,
    cast: [{ look: 'yiayia', x: 6, y: 30, dir: 'up', act: 'cough' }],
    cam: { a: [0.4, 1.9, 8.2, -1.6, 2.3, -1.6, 47], b: [1.6, 1.5, 7.4, -1.4, 2.2, -1.6, 42], follow: true, hand: 0.8, key: 2, open: true },
    caps: [['Flowers in the spring, crepes in the fall, phones by Christmas. The owners change. The light in the back never goes out.', 0.4], ['Everybody on the square ends up in there once. Nobody can tell you what they went in for.', 5.6]] },
  // and then he comes walking up the street
  { map: 'xaravgi', from: [33, 26], to: [33, 26], dur: 8.8, clear: true, title: 'JOHNNY IS OUT', titleAt: 5.4, titleY: 106,
    cast: [{ look: 'gioni', x: 33, y: 18, dir: 'down', walk: ['down', 13, 0] }],
    cam: { a: [0.9, 0.45, 7.2, 0, 1.0, 0, 30], b: [0.35, 1.12, 2.5, 0, 1.22, 0, 27], follow: true, hand: 1.2, key: 1.5 },
    caps: [['And yesterday, Johnny got out.', 1.0]] },
  // you
  { map: 'home', from: [4, 4], to: [4, 4], dur: 6, cast: [{ look: 'player', x: 3, y: 4, dir: 'up' }],
    cam: { a: [-3.4, 2.5, -2.7, 0.2, 0.75, 0, 38], b: [-2.8, 1.9, -2.3, 0.1, 0.8, 0, 34], follow: true, key: 3 },
    caps: [['You slept through all of it.', 0.7]] },
  // who you are
  { map: 'home', from: [4, 4], to: [4, 4], dur: 7.6, cut: true, title: 'MARS', sub: 'PROFESSIONAL STONER', titleAt: 0.8, titleY: 108,
    cast: [{ look: 'player', x: 3, y: 4, dir: 'up' }], cam: { a: [1.6, 1.2, -2.3, 0, 0.95, 0, 32], b: [0.7, 1.15, -1.9, 0, 0.98, 0, 28], follow: true, key: 3 },
    caps: [['This is you. Mars. "Marcus Miller", but only in front of a judge.', 0.4], ['Nobody expects much from Mars. He has never let them down.', 4.1]] },
  // and who lives next door
  { map: 'xaravgi', from: [39, 38], to: [39, 38], dur: 7.8, clear: true, title: 'TANK', sub: 'THE NEIGHBOR', titleAt: 0.8, titleY: 108,
    cast: [{ look: 'tamaloo', x: 39, y: 37, dir: 'down', act: 'flex' }], cam: { a: [-1.8, 0.6, 3.6, 0, 1.0, 0, 36], b: [0.8, 1.0, 3.1, 0, 1.02, 0, 34], follow: true, hand: 0.8, key: 2 },
    caps: [['That\'s Tank. He lives next door, on energy drinks and other people\'s bad ideas.', 0.4], ['He has never started a fight. He has finished about two hundred.', 4.3]] },
  { map: 'xaravgi', from: [19, 18], to: [19, 18], dur: 7.4,
    cast: [{ look: 'tamaloo', x: 19, y: 18, dir: 'down', bench: 1, act: 'laugh' }, { look: 'player', x: 19, y: 18, dir: 'down', bench: -1, act: 'puff', prop: 'smoke' }],
    cam: { a: [-2.6, 0.9, 3.0, -0.45, 0.92, 0, 40], b: [0.4, 1.1, 2.9, -0.45, 0.95, 0, 40], follow: true, hand: 0.7, key: 2 },
    caps: [['They met on the 3:40 night bus. One had a lighter. The other one had everything else.', 0.4], ['That was six years ago. Nobody has checked the time since.', 4.6]] },
  // how it all went wrong: a backpack, fifty dollars, and a man with a phone. It began at that same door
  { map: 'xaravgi', from: [4, 30], to: [4, 30], dur: 7.8, sepia: true, label: 'THREE WEEKS AGO', clear: true,
    cast: [{ look: 'player', x: 4, y: 30, dir: 'up', act: 'think', pack: true }],
    cam: { a: [-1.9, 1.0, 3.9, 0.1, 1.15, 0, 38], b: [1.3, 1.35, 3.2, 0.1, 1.25, 0, 35], follow: true, hand: 0.7, key: 2 },
    caps: [['Mars went in too, once. Three weeks ago, at closing time, to pick up a backpack.', 0.4], ['He remembers the smell. Wet leaves, a whole forest of them, behind a counter with phone cases on it.', 4.0]] },
  { map: 'xaravgi', from: [17, 17], to: [17, 17], dur: 8.6, rec: true, label: 'THREE WEEKS AGO',
    cast: [{ look: 'player', x: 17, y: 13, dir: 'down', walk: ['down', 7, 0.1], pack: true }, { look: 'yiayia', x: 18, y: 17, dir: 'left', act: 'cough' }, { look: 'kid1', x: 19, y: 19, dir: 'left', act: 'point' }],
    cam: { a: [17.8, 1.35, 25.0, 18.5, 1.1, 15, 27], b: [18.3, 1.4, 24.9, 18.55, 1.0, 21.6, 34], hand: 2.2, key: 3, open: true },
    caps: [['Then, three weeks ago, a man gave Mars fifty dollars to carry a backpack across the square.', 0.3], ['Mars didn\'t ask what was in it. The backpack sort of told everybody by itself.', 4.6]] },
  { map: 'xaravgi', from: [4, 16], to: [4, 16], dur: 6.6, sepia: true, label: 'THREE WEEKS AGO', title: 'VINCENT', sub: 'BYTE ME, INTERNET CAFE', titleAt: 0.8, titleY: 108,
    cast: [{ look: 'giorgio', x: 5, y: 15, dir: 'down', act: 'read', prop: 'phone' }], cam: { a: [-1.6, 1.0, 3.7, 0, 1.05, 0, 36], b: [-0.5, 1.2, 2.9, 0, 1.08, 0, 32], follow: true, hand: 0.7, key: 2 },
    caps: [['The man was Vincent. He runs the internet cafe. He was also filming.', 0.4]] },
  { map: 'netcafe', from: [4, 5], to: [4, 5], dur: 8.4,
    cast: [{ look: 'giorgio', x: 4, y: 6, dir: 'right', act: 'offer', prop: 'phone', talk: true }, { look: 'player', x: 5, y: 6, dir: 'left', act: 'facepalm' }],
    cam: { a: [-0.9, 1.15, 4.0, 0.55, 1.1, 0, 36], b: [1.0, 1.3, 3.7, 0.55, 1.12, 0, 34], follow: true, hand: 0.7, key: 2.4 },
    caps: [['So now, when Vincent needs a favor, he doesn\'t ask. He presses play.', 0.4], ['And this morning, with Johnny back on the street, Vincent needs a lot of favors.', 4.4]] },
];
/** a shot without a camera of its own: low and close to the people in it, or, with nobody there, a crane coming down over the street */
function findCam(map: string, s: Shot, cast: Ent[], n: number): NonNullable<Cine['shot3d']> {
  if (cast.length) { const x = cast.reduce((a, e) => a + e.px / T + 0.5, 0) / cast.length, z = cast.reduce((a, e) => a + e.py / T + 0.55, 0) / cast.length, w = Math.max(...cast.map(e => Math.abs(e.px / T + 0.5 - x))), d = 3.1 + w * 1.5 - (s.close ? 1.7 : 0), wide = s.close ? 9 : 0, k = n % 2 ? -1 : 1, q = s.flip ? -k : k;
    return { kind: 'cam', a: [x - 2.1 * q, 0.8, z + d + 1.5, x, 1.05, z, 33 + wide], b: [x + 0.7 * q, 1.2, z + d - 0.2, x, 1.12, z, 30 + wide], hand: 0.8, key: 1.3 }; }
  const x0 = RM.x(map, s.from[0]), z0 = RM.y(map, s.from[1]), x1 = RM.x(map, s.to[0]), z1 = RM.y(map, s.to[1]);
  return { kind: 'cam', a: [x0, 6.5, z0 + 11, x0 + 1.5, 1.5, z0 - 1, 38], b: [x1 - 1, 2.6, z1 + 8, x1 + 1.5, 1.5, z1 - 2, 36], hand: 0.6, open: true };
}
/** film one shot. Returns the people in it, so that the next one can cut to them */
async function film(g: Game, c: Cine, s: Shot, n: number, old: Ent[]): Promise<Ent[]> {
  let cast = old;
  if (!s.cut) {
    g.loadMap(s.map, RM.x(s.map, s.from[0]), RM.y(s.map, s.from[1]), 'down'); (g.ui as any).loc = null; g.player.hidden = true; g.follower = null;
    for (const e of g.world.ents) if (e.id.startsWith('ped')) e.hidden = true;   // no extras in the close-ups
    const spots = (s.cast || []).map(m => [RM.x(s.map, m.x), RM.y(s.map, m.y)]); for (const e of g.world.ents) if (spots.some(([x, y]) => Math.hypot(e.x - x, e.y - y) < 2.5) || (s.cast || []).some(m => e.def?.look === m.look)) e.hidden = true;
    if (s.clear) { const T0 = g.world.traffic; T0.clearFor({ x: (spots[0][0] - 3) * T, y: (spots[0][1] - 8) * T, w: 7 * T, h: 34 * T }); }
    cast = (s.cast || []).map((m, i) => {
      const e = makeEnt('cine' + i, RM.x(s.map, m.x), RM.y(s.map, m.y), m.dir, m.look === 'player' ? g.playerLook() : LOOKS[m.look]) as any; e.voiceName = NAMES[m.look]; e.chatting = !!m.talk;
      if (m.act) e.emote = { id: m.act, t: 0, dur: 99, stage: true }; if (m.prop) e.prop = { k: m.prop }; if (m.pack) e.blanket = 'pack';
      if (m.bench) { const b = g.world.def.objs.filter(o => o.t === 'bench').sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y))[0]; if (b) { e.px = b.x * T + (typeof m.bench === 'number' ? 8 + m.bench * 6.5 : 15); e.py = b.y * T - 1.5; e.sitK = 1; e.sitPose = 2; e.busy = true; } }
      if (m.look === 'player' && s.map === 'home') { const b = g.world.def.objs.find(o => o.t === 'sofa'); if (b) { e.px = b.x * T + 14; e.py = b.y * T + sink(b); e.sitK = 1; e.sitPose = 0; e.busy = true; } }
      g.world.ents.push(e); return e; });
  }
  const k = s.cam, mid = cast.map(e => [e.px / T + 0.5, e.py / T + 0.55] as [number, number]);
  const shot: Cine['shot3d'] = !g.r3d ? null : k ? { kind: 'cam', a: k.a, b: k.b, follow: k.follow ? cast[0] : undefined, hand: k.hand, key: k.key, open: k.open, pts: k.open ? undefined : mid } : { ...findCam(s.map, s, cast, n), pts: cast.length ? mid : undefined } as any;
  Object.assign(c, { t: 0, dur: s.dur, from: tile(s.map, ...s.from), to: tile(s.map, ...s.to), caps: s.caps.map(([text, at]) => ({ text, at })), title: s.title, sub: s.sub, titleAt: s.titleAt ?? 0, titleY: s.titleY ?? (cast.length ? LH - 54 : undefined),
    label: s.label, sepia: s.sepia ? 1 : 0, rec: !!s.rec, jail: 0, next: false, follow: s.follow !== undefined ? cast[s.follow] : null, shot3d: shot });
  (s.cast || []).forEach((m, i) => { if (m.walk && !s.cut) { const [d, steps, delay] = m.walk; void g.wait(delay).then(() => g.walk(cast[i], d, steps, 1.7)); } });
  if (!s.cut) { await g.wait(0.12); c.t = 0; await g.fadeTo(0); }   // (the street is built while the picture is still black)
  if (s.title) sfx.play('map');
  let t0 = c.t; while (c.t < s.dur && !c.next && !c.skip) { await g.wait(0.02); for (const e of cast as any[]) if (e.emote) e.emote.t += Math.max(0, c.t - t0); t0 = c.t; if (s.jailEnd && c.t > s.dur - 1.3 && c.jail === 0) c.jail = 0.001; }
  if (s.jailEnd && !c.skip) {   // the cell door slams shut on the flashback, also when you ask for the next shot
    if (c.jail === 0) c.jail = 0.001; for (let i = 0; i < 150 && c.jail < 1 && !c.skip; i++) await g.wait(0.02);
    sfx.play('hit'); sfx.play('door'); g.shakeT = 0.25; await g.wait(0.7);
  }
  return cast;
}
async function roll(g: Game, c: Cine, shots: Shot[]) {
  let cast: Ent[] = []; const off = () => { for (const e of cast) { const i = g.world.ents.indexOf(e); if (i >= 0) g.world.ents.splice(i, 1); } for (const e of g.world.ents) if (e.id.startsWith('ped')) e.hidden = false; if (g.world.traffic.zone) g.world.traffic.reopen(); cast = []; };
  try { for (let i = 0; i < shots.length && !c.skip; i++) { cast = await film(g, c, shots[i], i, cast); if (!shots[i + 1]?.cut || c.skip) { await g.fadeTo(1); off(); } } }
  finally { off(); c.shot3d = null; }
}

export async function playIntro(g: Game) {
  const time0 = g.save.time;
  g.save.time = 46.5 * 60;                       // the film is shot at night, on an evening when the shop on Pluto Street is open
  const c: Cine = { t: 0, dur: 1, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, caps: [], sepia: 0, jail: 0, letter: 0, rain: true, next: false, skip: false };
  g.fade = 1; g.fadeTarget = 1; g.cine = c;
  try { await roll(g, c, SHOTS); } catch (e) { console.error(e); }   // whatever goes wrong in the film: the game still starts
  g.cine = null; g.player.hidden = false; g.save.time = time0; g.fade = 1; g.fadeTarget = 1;
}

/** per-frame state: time, input (Z = next shot, ENTER = skip), the bars sliding down */
export function cineUpdate(g: Game, c: Cine, dt: number, hitA: boolean, hitStart: boolean) {
  c.t += dt;
  c.letter = Math.min(1, c.letter + dt * 1.5);
  if (c.jail > 0 && c.jail < 1) c.jail = Math.min(1, c.jail + dt * 2.2);
  if (c.t < 0.6) return;                       // the key that started the game mustn't skip a shot
  if (hitStart) c.skip = true; else if (hitA) c.next = true;
}
export function cineCamera(g: Game, c: Cine) {
  const k = ease(c.t / c.dur);
  let x = c.from.x + (c.to.x - c.from.x) * k, y = c.from.y + (c.to.y - c.from.y) * k;
  if (c.follow) { x = c.follow.px + 8 - LW / 2; y = c.follow.py + 8 - LH / 2 - 10; }
  const W = g.world.w * T, H = g.world.h * T;
  const cx = Math.max(0, Math.min(W - LW, x)), cy = Math.max(0, Math.min(H - LH, y));
  return g.r3d ? { x: cx, y: cy } : { x: Math.round(cx), y: Math.round(cy) };   // 3D: no pixel snapping (it made the camera judder)
}
/** effects on the world layer: flashback sepia, rain, cell bars, vignette, letterbox */
export function cineWorldFx(g: CanvasRenderingContext2D, c: Cine, clock: number, three = false) {
  if (c.sepia > 0 && !three) {
    g.save();
    g.globalCompositeOperation = 'saturation'; g.fillStyle = `rgba(128,128,128,${0.85 * c.sepia})`; g.fillRect(0, 0, LW, LH);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f2c98e'; g.globalAlpha = 0.75 * c.sepia; g.fillRect(0, 0, LW, LH);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.07 * c.sepia;
    for (let i = 0; i < 140; i++) { g.fillStyle = hash(i, Math.floor(clock * 14)) > 0.5 ? '#000' : '#fff'; g.fillRect(hash(i, 3 + Math.floor(clock * 14)) * LW, hash(i, 7 + Math.floor(clock * 14)) * LH, 0.7, 0.7); }
    g.restore();
  }
  if (c.rain && !((window as any).game?.world?.def?.indoor)) {
    g.save(); g.strokeStyle = 'rgba(190,205,255,0.28)'; g.lineWidth = 0.5; g.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (hash(i, 1) * (LW + 40) + clock * 45) % (LW + 40) - 20, y = (hash(i, 2) * (LH + 20) + clock * (220 + hash(i, 5) * 80)) % (LH + 20) - 10;
      g.moveTo(x, y); g.lineTo(x - 1.6, y + 6);
    }
    g.stroke(); g.restore();
  }
  if (c.rec) {   // through a phone: the frame, a red dot, the time
    const x0 = 34, y0 = 30, x1 = LW - 34, y1 = LH - 40, s = 9; g.save(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1; g.beginPath(); for (const [x, y, a, b] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.moveTo(x + a * s, y); g.lineTo(x, y); g.lineTo(x, y + b * s); } g.stroke();
    if (Math.floor(c.t * 1.6) % 2 === 0) { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(x0 + 8, y0 + 8, 2.4, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.font = '700 6px Barlow, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('REC  00:' + String(12 + Math.floor(c.t)).padStart(2, '0'), x0 + 13, y0 + 8.4); g.restore();
  }
  if (c.jail > 0) {
    const y0 = -LH + ease(c.jail) * LH;
    g.save();
    for (let x = 8; x < LW; x += 20) {
      const gr = g.createLinearGradient(x - 3, 0, x + 3, 0);
      gr.addColorStop(0, '#2a2c30'); gr.addColorStop(0.45, '#9aa0a8'); gr.addColorStop(1, '#1a1c20');
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 2, y0, 5, LH);
      g.fillStyle = gr; g.fillRect(x - 3, y0, 6, LH);
    }
    const hb = (yy: number) => { const gr = g.createLinearGradient(0, yy, 0, yy + 6); gr.addColorStop(0, '#9aa0a8'); gr.addColorStop(1, '#2a2c30'); g.fillStyle = gr; g.fillRect(0, yy, LW, 6); };
    hb(y0 + LH * 0.3); hb(y0 + LH * 0.72);
    g.restore();
  }
  const v = g.createRadialGradient(LW / 2, LH / 2, LH * 0.35, LW / 2, LH / 2, LW * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = v; g.fillRect(0, 0, LW, LH);
}
/** letterbox, subtitles and titles: drawn above the fade, so text can sit on black */
export function cineUI(hi: Hi, c: Cine) {
  const bar = 19 * ease(c.letter);
  hi.vec(g => { g.fillStyle = '#000'; g.fillRect(0, 0, LW, bar); g.fillRect(0, LH - bar, LW, bar); });
  // subtitle: the latest caption that has started
  const cap = [...c.caps].reverse().find(k => c.t >= k.at);
  if (cap) {
    const a = Math.min(1, (c.t - cap.at) * 2.5);
    hi.text(LW / 2, LH - 15.5, cap.text, `rgba(244,245,250,${a})`, 's', 'center', 'rgba(0,0,0,0.9)', LW - 24, 600);
  }
  if (c.label) hi.text(10, 6.5, c.label, 'rgba(242,201,142,0.9)', 'xs', 'left', undefined, undefined, 800);
  if (c.title && c.titleAt !== undefined && c.t >= c.titleAt) {
    const k = c.t - c.titleAt, a = Math.min(1, k * 1.2) * Math.min(1, Math.max(0, (c.dur - c.t) * 1.5 + 0.2));
    const ty = c.titleY ?? (c.follow ? 30 : LH / 2 - 12);
    hi.text(LW / 2, ty, c.title, `rgba(255,255,255,${a})`, 'b', 'center', 'rgba(0,0,0,0.85)', LW - 20, 900);
    if (c.sub) hi.text(LW / 2, ty + 14, c.sub, `rgba(255,122,31,${a})`, 'xs', 'center', 'rgba(0,0,0,0.85)', LW - 20, 800);
  }
  hi.text(LW - 8, 6.5, '{ok}  next  ·  {menu}  skip', 'rgba(255,255,255,0.35)', 'xs', 'right', undefined, undefined, 600);
}

// ---------------- chapter films: "previously..." and "next..." between chapters ----------------
const RECAP: Record<number, Shot[]> = {
  1: [
    { map: 'xaravgi', from: [26, 14], to: [30, 14], dur: 6, label: 'PREVIOUSLY', sepia: true, cast: [{ look: 'gioni', x: 28, y: 15, dir: 'down' }, { look: 'chelo', x: 27, y: 16, dir: 'down' }],
      caps: [['A stolen laptop with a map of nowhere. A bag for Johnny, with a jar of Glass in it.', 0.4]] },
    { map: 'panorama', from: [18, 21], to: [26, 20], dur: 6, label: 'PREVIOUSLY', sepia: true, cast: [{ look: 'ray', x: 23, y: 20, dir: 'down' }], caps: [['Tank\'s cousin Ray used to want a boat. Now he doesn\'t want anything.', 0.4]] },
    { map: 'kormazSt', from: [5, 8], to: [15, 7], dur: 6.5, label: 'NEXT', title: 'CHAPTER 2', sub: 'THE KING IS BACK', titleAt: 2.4, caps: [['The king wants his square back. The Saints don\'t like sharing.', 0.3]] },
  ],
  2: [
    { map: 'xaravgi', from: [12, 18], to: [20, 18], dur: 6, label: 'PREVIOUSLY', sepia: true, cast: [{ look: 'kiosk', x: 15, y: 17, dir: 'down' }], caps: [['Johnny puts Glass in the sauce. The health inspector asked about it. Now he asks nothing.', 0.4]] },
    { map: 'xaravgi', from: [2, 29], to: [10, 29], dur: 6, label: 'PREVIOUSLY', sepia: true, caps: [['It comes at night, out of the shop by the market. The one with a forest in the closet.', 0.4]] },
    { map: 'panorama', from: [10, 20], to: [24, 18], dur: 6.5, label: 'NEXT', title: 'CHAPTER 3', sub: 'SKYLINE', titleAt: 2.4, caps: [['Nash sells it in Skyline Park. His runner steals from him, and knows too much.', 0.3]] },
  ],
  3: [
    { map: 'petarSt', from: [4, 8], to: [14, 8], dur: 6, label: 'PREVIOUSLY', sepia: true, close: true, cast: [{ look: 'petar', x: 11, y: 7, dir: 'down' }], caps: [['A whole bag of Glass in the face, and Mars stood up. Nobody ever stands up.', 0.4]] },
    { map: 'panorama', from: [30, 22], to: [40, 22], dur: 6, label: 'PREVIOUSLY', sepia: true, flip: true, cast: [{ look: 'hatman', x: 35, y: 22, dir: 'down' }], caps: [['Every dream leaves a crystal behind. Somebody digs them up and grinds them down.', 0.4]] },
    { map: 'xaravgi', from: [14, 34], to: [22, 33], dur: 6.5, label: 'NEXT', title: 'CHAPTER 4', sub: 'THE OTHER SIDE', titleAt: 2.4, cast: [{ look: 'bino', x: 18, y: 33, dir: 'down' }], caps: [['Beans wants to rob Johnny. Beans has a plan. That\'s the bad news.', 0.3]] },
  ],
  4: [
    { map: 'panorama', from: [26, 22], to: [36, 22], dur: 6, label: 'PREVIOUSLY', sepia: true, cast: [{ look: 'nek', x: 31, y: 22, dir: 'down' }], caps: [['Beans ran off with the crate and left Zeke behind. One crystal fell out. It snores.', 0.4]] },
    { map: 'forest', from: [17, 9], to: [25, 8], dur: 6, label: 'PREVIOUSLY', sepia: true, cast: [], caps: [['The Pigeon King saw Pinky digging. The queen on the Moon wants her door back.', 0.4]] },
    { map: 'xaravgi', from: [12, 22], to: [22, 22], dur: 6.5, label: 'NEXT', title: 'CHAPTER 5', sub: 'REDLINE', titleAt: 2.4, cast: [{ look: 'panaz', x: 16, y: 22, dir: 'down' }, { look: 'panaz', x: 18, y: 22, dir: 'down' }], caps: [['Redline\'s people are waking up empty too. They blame the square.', 0.3]] },
  ],
  5: [
    { map: 'xaravgi', from: [12, 24], to: [22, 24], dur: 6, label: 'PREVIOUSLY', sepia: true, cast: [{ look: 'karaflodemon', x: 17, y: 24, dir: 'down' }], caps: [['Inkwell came to burn the square down for his sister. Now he wants the man who digs.', 0.4]] },
    { map: 'xaravgi', from: [2, 29], to: [10, 29], dur: 6.5, label: 'NEXT', title: 'CHAPTER 6', sub: 'FOR RENT', titleAt: 2.4, caps: [['The shop with the forest in it pays rent to somebody. Everybody has a landlord.', 0.3]] },
  ],
  6: [
    { map: 'xaravgi', from: [2, 15], to: [10, 15], dur: 6, label: 'PREVIOUSLY', sepia: true, cast: [{ look: 'giorgio', x: 6, y: 15, dir: 'down' }], caps: [['The Landlord is Vincent. The shops only exist to hide a door that isn\'t his.', 0.4]] },
    { map: 'xaravgi', from: [26, 14], to: [30, 14], dur: 6.5, label: 'NEXT', title: 'CHAPTER 7', sub: 'LAST ORDER', titleAt: 2.4, cast: [{ look: 'gioni', x: 28, y: 15, dir: 'down' }], caps: [['Johnny knows you took the drive. He\'s waiting at the Smokehouse.', 0.3]] },
  ],
  // one night on a roof, watching the Smokehouse
  60: [
    { map: 'xaravgi', from: [27, 15], to: [29, 14], dur: 6.5, label: '23:10', cast: [{ look: 'arman', x: 28, y: 15, dir: 'down', walk: ['down', 2, 1] }, { look: 'goon', x: 26, y: 15, dir: 'down' }], caps: [['23:10. Dash. Thirty-two deliveries. All of them extra sauce.', 0.4]] },
    { map: 'xaravgi', from: [29, 14], to: [27, 14], dur: 6.5, label: '01:30', cast: [{ look: 'nezoski', x: 29, y: 16, dir: 'left' }, { look: 'goon', x: 27, y: 16, dir: 'right' }, { look: 'goon', x: 28, y: 17, dir: 'up' }], caps: [['01:30. Nash. Six crates. The streetlights dim when they go past.', 0.4]] },
    { map: 'xaravgi', from: [27, 15], to: [28, 13], dur: 8, label: '03:40', cast: [{ look: 'giorgio', x: 28, y: 16, dir: 'up' }, { look: 'morello', x: 26, y: 16, dir: 'right' }, { look: 'gioni', x: 28, y: 15, dir: 'down' }], caps: [['03:40. The Landlord himself. Nice suit.', 0.4], ['He takes a brass door handle out of his coat, and gives it to Johnny.', 3.6]] },
  ],
};

/** A short film after a chapter ends: two "previously" shots, then what's next. Marmito is put back where he was. */
export async function playChapterFilm(g: Game, n: number) {
  const shots = RECAP[n]; if (!shots) return;
  const keep = { fol: g.follower, map: g.save.map, x: g.player.x, y: g.player.y, dir: g.player.dir, z: g.player.z || 0, time: g.save.time };
  if (g.drive) return;                                                     // never yank you out of a car
  g.coop?.playFilm(n);
  const c: Cine = { t: 0, dur: 1, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, caps: [], sepia: 0, jail: 0, letter: 0, rain: false, next: false, skip: false };
  await g.fadeTo(1);
  g.save.time = Math.floor(g.save.time / 1440) * 1440 + (n === 60 ? 23.5 : 19.5) * 60;          // filmed at dusk
  g.cine = c;
  try { await roll(g, c, shots); } catch (e) { console.error(e); }
  g.cine = null;
  g.save.time = keep.time;
  g.player.hidden = false; g.follower = keep.fol;
  g.loadMap(keep.map, keep.x, keep.y, keep.dir); (g.ui as any).loc = null;
  if (keep.z) { g.player.z = g.player.zFrom = keep.z; }
  await g.fadeTo(0);
}
(window as any).__film = playChapterFilm;

HOOKS.film = playChapterFilm;
(window as any).__intro = playIntro;
