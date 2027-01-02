// Game controller: scenes, player control, script API, day/night, saving.
import { disk, desk } from './disk';
import { sfx } from './sfx';
import { walk, jump, roll, trail, unstick, carried, facing, turn, plan, inside, glide, topAt } from './walk';
import { circleRect } from './shapes';
import { noises } from './noises'; import { rumble } from './rumble'; import { ambient } from './ambient';
import { punch, streetTick, scatter, kick } from './punch';
import { flip } from './board';
import { streetArt, intoFight, inAir, word } from './streetarts';
import { artHud } from './arts';
import { looseOf, resetLoose, nearChair, putDown, looseTick, CHAIR, CHAIR_HITS, tipNear, Loose } from './loose';
import { WorldMap, PLACES, Pin, layout } from './worldmap';
import { isFull } from './screen';
import { T, LW, LH, NARROW, setWide, Dir, DX, DY, OPP, input, input2, pads, pollPads, clamp, ri, pick } from './core';
import { mkCanvas, R, P, doorTile, objSize, OBJ } from './gfx';
import { buildAvenue, addStreetSigns, addTheMap, addKritis, addVending } from './maps2';
import { music, Mood } from './audio';
import { D, GFX } from './core';
import { score, SONGS, mineToo } from './songs';
import { reopen, comeBack } from './screen';
import { World, Ent, makeEnt, PERCH } from './world';
import { Traffic } from './traffic';
import { RespectView, RANKS, rank, cost, lose, respectTick } from './respect';
import { buildXaravgi, buildInteriors, buildPanorama, buildKormaz, buildPetarSt, buildPetarHome, MapDef, NpcDef } from './maps';
import { LOOKS, ARCH, ITEMS, MOVES, GEAR, WEAPONS, Fighter, Slot, makeFighter, statOf, xpFor, xpNeed, biteOf, snackFor, SKILLS, SKILL_MAX, SLOTS, UPGRADES, SkillId, skill, skillPoints, gearStats, tidyGear } from './data';
import { UI, Hi, yBubble, UI_C, panel, pill, bar, starShape, rrect, wrapW, fontOf } from './ui';
import { ink, backdrop, glide as slideTo, hints, signAt, tag } from './kit';
import { PauseView, Tab } from './pause';
import { update as emotes, tickCrowd, render as emoteWheel } from './emotes';
import { Brawl } from './brawl';
export type BattleResult = 'win' | 'lose' | 'run';
import { SCRIPTS, HOOKS } from './story';
import { Vehicle, box, overlap, maxSpeed, label, angleWrap, dir4, stepAI, tc, outline, insideVeh, dims, touchesBody } from './vehicles';
import { questTarget, objectiveNow, Target } from './story2';
import { Law, tryCarjack, carInReach, spawnPeds, runOver, payFine, fightHeat } from './law';
import { crash } from './react';
import { InvView, Entry, gearIcon, gearColor } from './inventory';
import './shopview';
import { tuneFor } from './combat';
import { crewLevel, fixXp, foeLevel, gangK, levelUp, syncCrew } from './levels';
import { nearDrop, takeDrop, nameOf as dropName } from './drops';
import { playIntro, cineUpdate, cineCamera, cineWorldFx, cineUI, Cine } from './intro';

export interface Save {
  v: 1; name: string; map: string; x: number; y: number; dir: Dir;
  money: number; respect: number; party: Fighter[]; bag: Record<string, number>;
  flags: Record<string, any>; time: number; wanted?: number; gearBag?: Record<string, number>;
  /** 1: positions use the wider-street maps. 2: and Pinewood Ridge with its northern woods */
  wide?: number;
}
export const SAVE_KEY = "xaravgi-save-v2";
export const SHOPC_NAMES = ['FLOWER SHOP', 'VAPE SHOP', 'CREPERIE', 'PHONES & CASES', 'NAILS & LASHES', 'HOT DOG HOUSE', 'CBD STORE'];

import { R3D } from './r3d/index';
import { drawHud } from './hud';
import type { Coop } from './net/coop';
import { Campaign, SOLO, NORTH, fromFlat, saveView } from './net/campaign';
import { findMission, missionIntro } from './missions';
import { near, around, nearTick, city, joinCity, cross } from './near';
import { widenMaps, RM, tidyStreets, broaden, openUp, settle } from './widen';
import { addBarriers, addBusStops, stashSigns, placeSigns, addLamps } from './streets';
import { addRoofs, clearEntrances, lootNow } from './roofs';
import { PeopleView, meet } from './people';
import { dressPanorama } from './park';
import { World as WorldCls, bubble } from './world';

const BAD_NAMES = ['It Wears A Face', 'The Thing Under Grand Avenue', 'Not Your Mother', 'Teeth', 'The Watcher', 'Hollow Man', 'It Knows Your Name', 'Skin Collector', 'The Kiosk Demon', 'Many Eyes', 'Nobody', 'The One Behind You', 'Grinning Man', 'Dead Pigeon King'];
const LOVE_NAMES = ['Best Friend', 'Somebody Lovely', 'Old Friend (Just Met)', 'Beautiful Stranger', 'Great Listener', 'The Nicest Man Alive', 'Wonderful Jacket', 'Someone\'s Favorite', 'Good Hugger', 'Pure Heart', 'Soulmate, Possibly', 'Excellent Hands'];
const LSD_NAMES = ['Lizard King', 'The Melting Man', 'Captain Bourbon', 'Mr. Pigeon', 'Your Third Uncle', 'Sentient Brisket', 'Ancient Spirit', 'Cyber Grandma', 'Bob From Before', 'The Moon\'s Cousin', 'Santa (Off Duty)', 'Tax Inspector', 'A Very Tall Cat', 'Lincoln Jr.'];

interface Act { x: number; y: number; h: number; verb: string; run: () => void }
const VERB: Record<string, string> = { lonedoor: 'Knock', ledger: 'Read', bottles: 'Look', relay: 'Tune', deadsat: 'Look', meteorite: 'Touch', cactus: 'Look', bench: 'Sit', sofa: 'Sit', beanbag: 'Sit', throne: 'Sit', manhole: 'Climb', treehouse: 'Climb', container: 'Open', dumpster: 'Search', scrap: 'Search', beehive: 'Listen', wildhive: 'Take', amanita: 'Pick', kingcap: 'Pick', glassnode: 'Take', fishspot: 'Fish', vending: 'Buy', kiosk: 'Buy', busstop: 'Ride', telescope: 'Look', shelter: 'Look', mascot: 'Look', lighthouse: 'Look', lander: 'Look', moonqueen: 'Talk', pigeonking: 'Talk', forge: 'Forge', valve: 'Turn', cage: 'Play', dwarfhut: 'Knock', yogamat: 'Yoga', campfire: 'Warm up', prayerflags: 'Look', swings: 'Swing', slide: 'Slide', pizza: 'Eat', tv: 'Watch', pc: 'Look', laptop: 'Look', minecart: 'Look', traincar: 'Look', outflow: 'Look', sewergate: 'Look', bong: 'Smoke', bed: 'Sleep', stash: 'Look', weed: 'Look', lavalamp: 'Look', alebarrel: 'Drink', ctable: 'Look', fortunebox: 'Play', ballot: 'Vote', brazier: 'Look', sunstone: 'Pose', nightpost: 'Look', grotpool: 'Look', stack: 'Look', tent: 'Look', geode: 'Look', orrery: 'Look', lightstone: 'Look', teatable: 'Look', drums: 'Play', booth: 'Talk', chaistall: 'Talk', cavemouth: 'Go in', goldleaf: 'Take', auntie: 'Look', totem: 'Look', pedestal: 'Look', mandala: 'Look', decks: 'Play', backdoor: 'Open' };
/** people and things that only do business with one person: online, others can be in a scene meanwhile */
const FREE = new Set(['surprise', 'ptHost', 'ptRival', 'ptGuest', 'ptDJ', 'ptCrabb', 'kiosk', 'market', 'barista', 'gyros', 'seller', 'clubBartender', 'waiter', 'regular', 'neighbor', 'dog', 'moonkiosk', 'undeal', 'dealer', 'cosmiDealer', 'cavedeal']), FREE_OBJ = new Set(['tv', 'dumpster', 'swings', 'slide', 'bench', 'vending', 'lander', 'sofa', 'beanbag', 'throne', 'pizza', 'yogamat', 'decks', 'kiosk', 'pc', 'nightpost', 'lonedoor', 'manhole', 'booth', 'deadsat', 'relay', 'waterstand', 'lakesign', 'pieboard', 'cactus', 'meteorite', 'bigdish']);
export class Game {
  cv: HTMLCanvasElement; dg: CanvasRenderingContext2D;
  low = mkCanvas(LW, LH); ovl = mkCanvas(LW, LH); s = 3;
  hi = new Hi(); hiUI = new Hi(); ui = new UI();
  maps: Record<string, MapDef>; worlds: Record<string, World> = {}; worldLRU: string[] = [];
  world!: World;
  // ---------------- who is acting (co-op) ----------------
  // `player` and the personal parts of `save` belong to whoever is acting. During a frame that's the player at this PC. A story script
  // keeps running for the person who started it: its next lines always run between frames, never inside one, so update() and render()
  // switch to the local player and switch back when they're done.
  /** the player at this PC, who is acting now, and who the running script is for */
  me = SOLO; actor = SOLO; scriptActor = SOLO;
  /** playing online with others (net/coop.ts), or null */
  coop: Coop | null = null;
  /** sitting next to a friend who drives (his id) */
  riding: string | null = null; private rideT = 0;
  /** the car I'm in, whoever drives it */
  get wheels(): Vehicle | null { return this.drive || (this.riding && this.coop?.carOf(this.riding)) || null; }
  camp!: Campaign; private view!: Save; bodies: Record<string, Ent> = {};
  get player(): Ent { return this.bodies[this.actor] || this.bodies[this.me]; }
  set player(e: Ent) { this.bodies[this.actor] = e; }
  get save(): Save { return this.view; }
  /** a plain save becomes a single-player campaign */
  set save(s: Save) { this.useCampaign(fromFlat(JSON.parse(JSON.stringify(s))), SOLO); }
  useCampaign(c: Campaign, me: string) { this.camp = c; const b = this.bodies[this.me]; this.bodies = b ? { [me]: b } : {}; this.me = this.actor = this.scriptActor = me; this.view = saveView(c, () => this.actor); }
  /** run something as the player at this PC */
  private asMe<X>(f: () => X): X { this.actor = this.me; try { return f(); } finally { this.actor = this.scriptActor; } }
  scene: 'title' | 'world' | 'brawl' = 'title';
  brawl: Brawl | null = null; brawlHidden: Ent[] = [];
  follower: Ent | null = null;
  copT = 4; copSeq = 0; copMove = 0;
  chase: { ent: Ent; t: number; max: number; step: number; onCatch: () => Promise<void>; onFail: () => Promise<void> } | null = null;
  cam = { x: 0, y: 0 };
  fade = 1; fadeTarget = 0; fadeRes: (() => void) | null = null;
  flash = 0;
  busy = false;
  turnT = 0; lastTime = 0; clock = 0;
  titleCam = 0;
  waiters: { t: number; res: () => void }[] = [];
  dizzyT = 0;
  // ---------------- loading screen: a burning blunt while the next area bakes ----------------
  loading: { t: 0; a: number; line: string } | null = null as any;
  /** ride somewhere behind the loading screen: the new area is built and rendered underneath until it runs smoothly */
  async travelWithLoading(map: string, x: number, y: number, dir: Dir) {
    const lines = ['The bus driver is also baked.', 'Rolling the next street...', 'Grinding the textures. Gently.', 'Forty minutes late. As usual.', 'Loading pigeons, potholes and kiosks.', 'Sit back. Exhale.'];
    await this.fadeTo(1);
    this.loading = { t: 0, a: 0, line: lines[Math.floor(Math.random() * lines.length)] } as any;
    for (let i = 0; i < 50 && this.loading!.a < 1; i++) await this.wait(0.02);   // (it only moves while it's drawn: not in a minimised window)
    this.loadMap(map, x, y, dir);
    this.fade = 0; this.fadeTarget = 0;                       // the world renders behind the curtain (shaders, textures, shadows warm up)
    const f0 = this.r3d ? this.r3d.frameNo : 0;
    await this.wait(2.6);
    for (let i = 0; i < 100 && this.r3d && !document.hidden && this.r3d.frameNo - f0 < 24; i++) await this.wait(0.05);
    (this.loading as any).out = true;
    for (let i = 0; i < 50 && this.loading && this.loading.a > 0; i++) await this.wait(0.02);
    this.loading = null;
    this.ui.location(this.world.def.name);
  }
  drawLoading(hi: Hi) {
    const L = this.loading as any; if (!L) return;
    const now = performance.now(), dt = Math.min(0.1, (now - (L.last || now)) / 1000); L.last = now;
    L.t += dt; L.a = Math.max(0, Math.min(1, L.a + (L.out ? -1 : 1) * dt / 0.35));
    const t = L.t, a = L.a;
    hi.vec(g => {
      g.save(); g.globalAlpha = a;
      const bg = g.createRadialGradient(LW / 2, LH / 2, 10, LW / 2, LH / 2, LW * 0.75); bg.addColorStop(0, '#22201f'); bg.addColorStop(0.55, '#12151a'); bg.addColorStop(1, '#080a0c'); g.fillStyle = bg; g.fillRect(0, 0, LW, LH);
      // the blunt: a long brown cone, lying at an angle, ember at the right end
      const cx = LW / 2 - 6, cy = LH / 2 + 4, ang = -0.32, len = 74;
      g.save(); g.translate(cx, cy); g.rotate(ang);
      const wrap = g.createLinearGradient(0, -7, 0, 7); wrap.addColorStop(0, '#8a5a32'); wrap.addColorStop(0.45, '#6a4224'); wrap.addColorStop(1, '#3a2414'); g.fillStyle = wrap;
      g.beginPath(); g.moveTo(-len / 2, -3.2); g.lineTo(len / 2, -6); g.lineTo(len / 2, 6); g.lineTo(-len / 2, 3.2); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(30,16,8,0.5)'; g.lineWidth = 0.5; for (let i = 0; i < 9; i++) { const x = -len / 2 + 6 + i * 8; g.beginPath(); g.moveTo(x, -3.4 - i * 0.3); g.lineTo(x + 5, 3.6 + i * 0.3); g.stroke(); }
      g.fillStyle = '#e8dcc0'; g.fillRect(-len / 2 - 6, -3.2, 7, 6.4);                     // the filter tip
      g.fillStyle = '#9a9890'; g.fillRect(len / 2, -6, 4, 12);                           // ash
      const fl = 0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 7.3);
      const em = g.createRadialGradient(len / 2 + 5, 0, 0, len / 2 + 5, 0, 12 * fl); em.addColorStop(0, 'rgba(255,240,180,1)'); em.addColorStop(0.25, 'rgba(255,140,40,0.95)'); em.addColorStop(0.6, 'rgba(220,40,10,0.45)'); em.addColorStop(1, 'rgba(120,10,0,0)');
      g.fillStyle = em; g.beginPath(); g.arc(len / 2 + 5, 0, 12 * fl, 0, Math.PI * 2); g.fill();
      g.restore();
      // smoke curling up from the ember
      const ex = cx + Math.cos(ang) * (len / 2 + 5), ey = cy + Math.sin(ang) * (len / 2 + 5);
      for (let i = 0; i < 26; i++) {
        const ph = (t * 0.28 + i / 26) % 1, w = Math.sin(ph * 7 + i * 1.3) * (4 + ph * 16), x = ex + w + ph * 10, y = ey - ph * 80, r = 2.5 + ph * 15;
        const sm = g.createRadialGradient(x, y, 0, x, y, r); sm.addColorStop(0, `rgba(220,215,235,${0.22 * (1 - ph) * (ph < 0.08 ? ph / 0.08 : 1)})`); sm.addColorStop(1, 'rgba(220,215,235,0)');
        g.fillStyle = sm; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      // progress
      const k = Math.min(1, t / 2.8); g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.roundRect(LW / 2 - 40, LH - 26, 80, 3, 1.5); g.fill();
      const pg = g.createLinearGradient(LW / 2 - 40, 0, LW / 2 + 40, 0); pg.addColorStop(0, '#7aff3a'); pg.addColorStop(1, '#ffd23a'); g.fillStyle = pg; g.beginPath(); g.roundRect(LW / 2 - 40, LH - 26, 80 * k, 3, 1.5); g.fill();
      g.restore();
    });
    const dots = '.'.repeat(1 + Math.floor(t * 2.5) % 3);
    hi.text(LW / 2, 26, 'BAKING' + dots, `rgba(255,236,190,${a})`, 't', 'center', 'rgba(0,0,0,0.5)', undefined, 900, 0.06);
    hi.text(LW / 2, LH - 38, L.line, `rgba(220,215,235,${0.75 * a})`, 's', 'center', undefined, LW - 30, 600);
  }
  // ---------------- dodge roll ----------------
  bTap = -1; rollQueued = false;
  lean = { x: 0, y: 0, t: 0 }; leanCur = { x: 0, y: 0 };
  /** roll up to two tiles in the direction you're pushing (or facing); on the spot if something's in the way */
  roll() { roll(this); }
  // ---------------- rooftops ----------------
  climb: { lad: { x: number; y: number; h: number }; u: number; v: number; st: 'in' | 'on' | 'out'; to: 0 | 1; sx: number; sy: number; k: number; drop?: boolean } | null = null;
  ladderAt(x: number, y: number) { return this.world.def.ladders?.find(l => l.x === x && l.y === y); }
  fclimb: { lad: { x: number; y: number; h: number }; u: number; v: number; side: -1 | 1; wait: number } | null = null;
  startClimb(lad: { x: number; y: number; h: number }, down: boolean) {
    HOOKS.formOff?.(this);
    const p = this.player; this.climb = { lad, u: down ? 1 : 0, v: down ? -1 : 1, st: 'in', to: down ? 0 : 1, sx: p.px, sy: p.py, k: 0 };
    if (this.follower && !this.drive) this.fclimb = { lad, u: down ? 1 : 0, v: 0, side: down ? 1 : -1, wait: 0.35 };   // the crew climbs right after you
    p.moving = false; p.dir = 'up'; sfx.play('jump');
    if (!this.flag('ladderHint')) { this.set('ladderHint'); if (!down) this.ui.toast('CLIMBING: ROOFS HIDE STASHES'); }
  }
  /** where a body is on this ladder (u: 0 = the ground, 1 = the roof) */
  private rung(L: any, u: number): { py: number; z: number } {
    const gy = L.y * T, wy = L.y * T - 5.5 + (L.out || 0), ry = (L.y - 1) * T;
    if (u < 0.12) return { py: gy + (wy - gy) * (u / 0.12), z: 0 }; if (u < 0.86) return { py: wy, z: L.h * (u - 0.12) / 0.74 }; return { py: wy + (ry - wy) * ((u - 0.86) / 0.14), z: L.h };
  }
  /** up and down as you push; let go and he hangs there. Run = faster, jump = slide down */
  updateClimb(dt: number) {
    const c = this.climb!, p = this.player as any, L = c.lad, U = 1 / (0.5 + L.h * 0.36), idle = !!this.pause || this.ui.active || (this.busy && !(window as any).__autoClimb), y = idle ? 0 : input.vec().y;
    if (c.st === 'on') {
      if (!idle && input.hit('jump')) c.drop = true; const w = (window as any).__autoClimb ? (c.to ? 1 : -1) : c.drop ? -1 : y < -0.3 ? 1 : y > 0.3 ? -1 : 0; if (w) c.to = w > 0 ? 1 : 0;
      c.v += (w * (c.drop ? 3 : input.isHeld('b') || input.isHeld('run') ? 1.7 : 1) - c.v) * Math.min(1, dt * 14); c.u += c.v * U * dt; if (c.u >= 0.86 || c.u <= 0.13) { c.st = 'out'; c.to = c.u > 0.5 ? 1 : 0; }
    } else { const w = c.to ? 1 : -1; c.v = w; c.u += w * dt * (c.u < 0.13 ? 0.5 : c.u > 0.85 ? 0.42 : U); if (c.st === 'in' && (w > 0 ? c.u > 0.14 : c.u < 0.85)) c.st = 'on'; }
    c.u = Math.max(0, Math.min(1, c.u)); const q = this.rung(L, c.u); c.k = Math.min(1, c.k + dt * 7);
    p.px = c.sx + (L.x * T - c.sx) * c.k; p.py = c.k < 1 ? c.sy + (q.py - c.sy) * c.k : q.py; p.z = p.zFrom = q.z; p.dir = 'up'; p.faceA = undefined; p.climbing = c.u > 0.1 && c.u < 0.88;
    if (c.st === 'out' && (c.to ? c.u >= 1 : c.u <= 0)) {
      const down = !c.to; this.climb = null; p.climbing = false;
      p.x = L.x; p.y = down ? L.y : L.y - 1; p.z = p.zFrom = down ? 0 : L.h; p.px = p.x * T; p.py = p.y * T; if (c.drop) sfx.play('land', 0.6);
      if (down) p.dir = 'down';
    }
  }
  get day() { return Math.floor(this.save.time / 1440); }
  lootNow(l: any) { return lootNow(k => this.flag(k), this.day, l); }
  /** the follower goes up (or down) the same ladder a few rungs behind you, and waits when you wait */
  updateFollowerClimb(dt: number) {
    const c = this.fclimb!, f = this.follower as any; if (!f) { this.fclimb = null; return; }
    if (c.wait > 0) { c.wait -= dt; return; }
    const L = c.lad, me = this.climb && this.climb.lad === L ? this.climb : null, goal = me ? Math.max(0, Math.min(1, me.u + c.side * 0.3)) : (this.player.z || 0) > 2.5 ? 1 : 0, d = goal - c.u, U = 1.25 / (0.5 + L.h * 0.36), w = Math.sign(d) * Math.min(1, Math.abs(d) * 12); f.moving = false;
    if (me && (c.side < 0 ? me.u < 0.36 : me.u > 0.64) && (goal === 0 || goal === 1) && (c.u === 0 || c.u === 1)) return;   // not his turn yet
    c.u = Math.max(0, Math.min(1, c.u + w * dt * (c.u < 0.13 ? 0.6 : c.u > 0.85 ? 0.5 : U))); if (Math.abs(goal - c.u) < 0.004) c.u = goal; const q = this.rung(L, c.u); f.px += (L.x * T - f.px) * Math.min(1, dt * 12); f.py = q.py; f.z = f.zFrom = q.z; f.dir = 'up'; f.faceA = undefined; f.climbing = c.u > 0.1 && c.u < 0.88;
    if (!me && c.u === goal) {
      const down = goal === 0; this.fclimb = null; f.climbing = false;
      f.x = L.x; f.y = down ? L.y : L.y - 1; f.z = f.zFrom = down ? 0 : L.h; f.px = f.x * T; f.py = f.y * T; f.dir = down ? 'down' : 'up';
    }
  }
  lootCheck() {
    const p = this.player, l0 = this.world.def.loot?.find(q => q.x === p.x && q.y === p.y && this.lootNow(q));
    if (!l0) return;
    const now = this.lootNow(l0)!, l = { ...l0, item: now.item };
    this.set(now.key);
    this.runScript(async () => {
      sfx.play('success');
      if (ITEMS[l.item]) {
        const n = gearStats(this.save.party[0]).effects.has('loot') ? 2 : 1; this.save.bag[l.item] = (this.save.bag[l.item] || 0) + n; this.ui.toast(`+${n} ${ITEMS[l.item].name.toUpperCase()}`);
        const lines: Record<string, string> = {
          coke: '(Taped under a satellite dish: a tiny folded bag of white powder. Someone up here had a very productive week.)',
          lsd: '(In a cookie tin behind the water tank: a sheet of paper with one little smiling sun left on it.)',
          peyote: '(Drying on a towel next to the solar heater: a cactus button. Somebody\'s grandmother has interesting hobbies.)',
          mdma: '(Under a garden gnome: a napkin folded very small, with a few crystals in it. The napkin says "I love you, whoever you are".)',
          ecstasy: '(A mint tin on the wall, no mints. One pink pill with a duck on it. The duck looks like it knows a place.)',
          kalizoap: '(In a jar wedged between two flowerpots: a fat nug of Cali Zoap. Finders keepers.)',
        };
        await this.say(lines[l.item] || `(Somebody left a ${ITEMS[l.item].name} up here. Now it's yours.)`);
      } else if (GEAR[l.item]) {
        const bag = this.save.gearBag || (this.save.gearBag = {}); bag[l.item] = (bag[l.item] || 0) + 1;
        this.ui.toast(`+ ${GEAR[l.item].name.toUpperCase()}`);
        const lines: Record<string, string> = {
          tiedye: '(On a washing line nobody has checked since 2019: a tie-dye hoodie. Every color at once. It fits.)',
          crewhood: '(Folded on an old armchair, under a brick: a blood-red hoodie with REDLINE sprayed on the back.)',
          balaclava: '(Stuffed in a broken AC unit: a black balaclava. You don\'t want to know.)',
          gasmask: '(Hanging from a TV aerial: a gas mask. From the riots? From a party? Both, probably.)',
          rave: '(Next to an empty bottle: rave glasses with one cracked lens. Still works.)',
        };
        await this.say((lines[l.item] || `(You found: ${GEAR[l.item].name}.)`) + ' (Wear it: INVENTORY > GEAR.)');
      }
    });
  }
  /** Marmito's look for the 3D cast: what he's wearing changes it (cached per outfit) */
  lookCache = new Map<string, any>();
  playerLook() { const F = (this as any).form; return this.dress(this.save?.party?.[0]?.gear || {}, (this.save as any)?.face || 0, F ? F.id : ''); }
  /** somebody in these clothes: `face` = which of the co-op characters (0 = Mars), `beast` = the shape he's in */
  dress(g: Record<string, any>, face = 0, beast = '') {
    if (beast) { let b = this.lookCache.get(beast); if (!b) { b = { beast, kind: 'dog', skin: '#000', hair: '#000', style: 'short', shirt: '#000', pants: '#000', shoes: '#000', gearKey: 'beast' + beast }; this.lookCache.set(beast, b); } return b; }
    { const w: Record<string, string> = {}; for (const id of Object.values(g)) if (id && GEAR[id] && !w[GEAR[id].slot]) w[GEAR[id].slot] = id; g = w; }   // everything where it's worn, also for a friend whose campaign is old
    const key = SLOTS.map(q => q[0] === 'weapon' ? '' : g[q[0]] || '').join('|') + (face ? '|' + face : '');
    let lk = this.lookCache.get(key);
    if (!lk) {
      const col: Record<string, [string, string]> = { hoodie: ['#1e1e24', '#1e1e24'], tracksuit: ['#2a4aa8', '#2a4aa8'], leather: ['#2a1c16', '#1e1e24'], tiedye: ['#c84ad8', '#3ad0c0'], crewhood: ['#8a1a1a', '#8a1a1a'], cghood: ['#5a1a2a', '#5a1a2a'], puffer: ['#e8622a', '#e8622a'], bomber: ['#1f4a3a', '#e0a030'], jersey: ['#f4f2ea', '#1a5a3a'], hivis: ['#d8f03a', '#1e1e24'], raincoat: ['#f2b81a', '#f2b81a'], suit: ['#23262e', '#23262e'], robe: ['#8aa0b8', '#8aa0b8'], mail: ['#9aa2ae', '#9aa2ae'], varsity: ['#7a1a2a', '#efe6d2'] };
      const c = col[g.outfit || ''] || ['#1e1e24', '#1e1e24'];
      lk = { ...LOOKS.player, shirt: c[0], hood: c[1], cast: 'marmito', face, skinId: g.skin || '', cloak: g.cloak || '', outfit: g.outfit || '', acc: g.acc || '', headwear: g.head || '', back: g.back || '', legs: g.pants || '', eyes: g.eyes || '', fitem: g.face || '', gshoes: g.shoes || '', gearKey: key };
      this.lookCache.set(key, lk);
    }
    return lk;
  }
  // ---------------- other substances found on roofs ----------------
  /** how long the two tricks of a special weapon still need: the same in a fight and on the street */ artCd = [0, 0];
  drugT = { coke: 0, crash: 0, lsd: 0, pey: 0, dmt: 0, mdma: 0, xtc: 0 }; healAcc = 0;
  /** which of its rooms a DMT trip begins with: no two in a row have to look the same */ dmtSeed = 0;
  drugMax = { coke: 45, crash: 25, lsd: 75, pey: 90, dmt: 40, mdma: 60, xtc: 50 };
  async takeDrug(kind: 'coke' | 'lsd' | 'pey' | 'dmt' | 'mdma' | 'xtc'): Promise<boolean> {
    HOOKS.formOff?.(this);
    if (this.drive) { await this.say('(Not while driving.)'); return false; }
    if (this.drugT[kind] > 15) { await this.say('(You\'re still riding the last one. Patience.)'); return false; }
    const p = this.player as any; p.smokeT = 1.6; p.smokeBong = false; p.smokeKind = kind;
    sfx.play('open'); await this.wait(1.4);
    const lines = {
      coke: '(A key, a bump, a sniff. Your heart starts tapping out techno. You could balance the federal budget right now. Alone.)',
      lsd: '(The tab goes on your tongue. Nothing... nothing... then the sidewalk starts breathing, very politely.)',
      dmt: this.flag('dmtMet') ? '(One breath. The street folds in half, politely, along the dotted line. They\'re already waving.)' : '(One breath. It tastes like a burning shower curtain. You have time to think: well, that\'s not so ba)',
      mdma: '(It tastes like a battery that went to private school. You wait. Then somebody turns the heating on, inside your chest, and everyone on this street is doing SUCH a good job.)',
      xtc: '(The duck goes down. Quack. A minute later your feet ask politely if they can go first.)',
      pey: '(Bitter, like chewing an old shoe. Then the wind starts talking. It knows where things are hidden.)',
    };
    await this.say(lines[kind]);
    this.drugT[kind] = this.drugMax[kind]; if (kind === 'coke' || kind === 'mdma' || kind === 'xtc') this.drugT.crash = 0;
    this.ui.toast(kind === 'coke' ? 'COCAINE: FAST AND FURIOUS FOR 45s' : kind === 'lsd' ? 'LSD: NO PAIN FOR 75s' : kind === 'dmt' ? 'DMT: THE COMMITTEE WILL SEE YOU NOW. 40s' : kind === 'mdma' ? 'MDMA: NOBODY CAN BE MAD AT YOU FOR 60s' : kind === 'xtc' ? 'ECSTASY: HAPPY FEET FOR 50s. KEEP MOVING' : 'PEYOTE: SPIRIT SIGHT FOR 90s'); if (kind === 'dmt') { this.dmtSeed = Math.floor(Math.random() * 6); sfx.play('drone', 0.6); if (!this.flag('dmtMet')) { this.set('dmtMet'); await this.wait(2.2); for (const l of ['WELCOME! WELCOME! YOU MADE IT! LOOK WHAT WE MADE! LOOK! LOOK! NO, LOOK!', 'WE ARE THE COMMITTEE! WE POINT AT THINGS! FOLLOW THE ARROW!']) await this.say(l, 'THE COMMITTEE'); } }
    sfx.play('success');
    return true;
  }
  /** 0..1 strength of each trip (eased in and out), for the post effect */
  tripAmts(): Record<string, number> {
    const r = (t: number, max: number) => t > 0 ? Math.min(1, (max - t) / 4, t / 6) : 0;
    const a = this as any, d = this.drugT, mood = (this.world?.def as any)?.mood, M = (window as any).__morph, mk = M?.t > 0 ? M.kind : '', warp = a.warpK || 0, wk = a.warpKind || '', bad = a.badK || 0, up = (t: number, max: number) => t > 0 ? Math.max(0, Math.min(1, (max - t - 3) / 10)) : 0;   // (the patterns come later than the colours do)
    const ls = r(d.lsd, this.drugMax.lsd);
    return {
      zo: Math.max(r(this.zoapT, this.zoapMax), 0.55 * Math.min(1, (a.buruxiT || 0) / 8)), co: r(d.coke, this.drugMax.coke), cr: r(d.crash, this.drugMax.crash),
      ls: Math.max(ls, wk ? 0 : warp, mood === 'dream' ? 0.14 : mood === 'party' ? 0.3 : mood === 'cave' ? 0.10 + 0.05 * ((window as any).__psy?.layers || 0) : 0, mk === 'dream' ? 0.2 : 0), lp: Math.max(ls * up(d.lsd, this.drugMax.lsd), mood === 'cave' ? 0.05 * ((window as any).__psy?.layers || 0) : 0),
      pe: r(d.pey, this.drugMax.pey), md: r(d.mdma, this.drugMax.mdma), xt: Math.max(r(d.xtc, this.drugMax.xtc), mood === 'party' ? 0.3 : 0), am: Math.max(wk === 'dream' ? warp : 0, mood === 'dream' ? 0.3 : 0, mk === 'dream' ? 0.55 * Math.min(1, M.t / 5, (M.max - M.t) / 3) : 0), mh: Math.max(wk === 'moon' ? warp : 0, mood === 'moon' ? 0.22 : 0, mk === 'moon' ? 0.5 * Math.min(1, M.t / 5, (M.max - M.t) / 3) : 0), ps: Math.max(wk === 'dwarfs' ? warp : 0, mood === 'dwarfs' ? 0.3 : 0),
      al: Math.max(0.8 * r(a.aleT || 0, 75), 0.75 * Math.min(1, this.dizzyT / 6)), dm: d.dmt > 0 ? Math.min(1, (this.drugMax.dmt - d.dmt) / 3.5, d.dmt / 7) : 0, bt: bad };
  }
  /** Kali Zoap: seconds of superpowers left (colours, speed, super jump, heavy hits) */
  zoapT = 0; zoapMax = 90;
  /** smoke the stuff: a little animation, then the trip. From the bag, or at the bong at home */
  async smokeZoap(bong: boolean): Promise<boolean> {
    HOOKS.formOff?.(this);
    if (this.drive) { await this.say('(Not while driving. Even you have limits.)'); return false; }
    if (this.zoapT > 20) { await this.say('(You\'re already floating somewhere above Daybreak Square. Save some for later.)'); return false; }
    const p = this.player as any;
    p.smokeT = 2.6; p.smokeBong = bong; p.smokeKind = 'zoap';
    sfx.play('open');
    await this.wait(1.0); sfx.play('jump'); await this.wait(1.7);
    await this.say(bong ? '(Bubble bubble... You hold it in. Your eyes water. The wallpaper starts to breathe.)' : '(You roll a quick one and light up. The first pull tastes like grapes and gasoline. Oh. OH.)');
    this.zoapT = this.zoapMax; this.ui.toast('CALI ZOAP: SUPERPOWERS FOR 90s');
    sfx.play('success');
    if (!this.flag('zoapHelp')) { this.set('zoapHelp'); await this.say('(While it lasts: you run faster, jump higher, hit much harder and take less damage in fights. Enjoy the colors.)'); }
    return true;
  }
  invView: InvView | null = null; peopleView: PeopleView | null = null; respectView: RespectView | null = null; speedT = 0; lastObj: any = null;
  law = new Law(); steerS = 0; hiding: { x: number; y: number } | null = null; cine: Cine | null = null;
  playIntro() { this.coop?.playFilm(-1); return playIntro(this); }
  /** climb into a dumpster: invisible to the police until you climb out */
  hide() { this.hiding = { x: this.player.x, y: this.player.y }; this.player.hidden = true; if (this.follower) this.follower.hidden = true; sfx.play('close'); }
  unhide(quiet = false) {
    if (!this.hiding) return;
    this.hiding = null; this.player.hidden = false; if (this.follower) this.follower.hidden = false;
    if (!quiet) { sfx.play('open'); this.ui.toast('YOU CLIMB OUT'); }
  }
  driveMode: 'easy' | 'classic' = (() => { try { return localStorage.getItem('xaravgi-drive') === 'classic' ? 'classic' : 'easy'; } catch { return 'easy'; } })();
  drive: Vehicle | null = null; hitCool = 0; shakeT = 0; camLead = { x: 0, y: 0 };
  /** generic mission watcher: timers, tails, races, catches */
  watch: { label: string; t: number; max: number; tick?: () => string | null; bar?: () => number; onWin: () => Promise<void>; onFail: (why: string) => Promise<void> } | null = null;
  guideOverride: (() => { x: number; y: number } | null) | null = null;

  r3d: R3D | null = null;
  pj: (x: number, y: number, h?: number) => { x: number; y: number; z: number } = (x, y) => ({ x, y, z: 0 });
  constructor(cv: HTMLCanvasElement) {
    this.cv = cv; this.dg = cv.getContext('2d')!;
    try { const r = new R3D(cv); if (r.ok) { this.r3d = r; WorldCls.mode3d = true; } } catch (e) { console.warn('3D renderer failed, using 2D', e); }
    this.ui.face = (who: string) => this.faceOf(who);
    (window as any).LOOKS = LOOKS; (window as any).objSize = objSize; (window as any).OBJ = OBJ;
    const xa = buildXaravgi();
    const [kormazSt, clubhouse] = buildKormaz();
    this.maps = { xaravgi: xa, ...buildInteriors(xa), panorama: buildPanorama(), kormazSt, clubhouse, petarSt: buildPetarSt(), petarHome: buildPetarHome(), avenue: buildAvenue() };
    // road links: Plutonos St south to the avenue, the avenue east into Panorama
    for (const x of [9, 10]) xa.warps.push({ x, y: xa.h - 1, dir: 'down', to: 'avenue', tx: x, ty: 1, face: 'down' });
    for (const y of [4, 5]) this.maps.panorama.warps.push({ x: 0, y, dir: 'left', to: 'avenue', tx: 58, ty: y === 4 ? 11 : 12, face: 'left' });   // Kolokotroni St west end, by the bus stop
    addStreetSigns(this.maps);
    addTheMap(this.maps); addKritis(this.maps); addVending(this.maps);
    if (HOOKS.extendMaps) HOOKS.extendMaps(this.maps);
    widenMaps(this.maps); HOOKS.cityMaps?.(this.maps); broaden(this.maps, objSize); { const L = layout(this.maps), x0 = Math.min(...L.map(p => p.x)), y0 = Math.min(...L.map(p => p.y)); openUp(this.maps, L.map(p => ({ ...p, x: p.x - x0, y: p.y - y0 })), objSize); } stashSigns(this.maps); tidyStreets(this.maps, objSize); addRoofs(this.maps, objSize); dressPanorama(this.maps, objSize); clearEntrances(this.maps, objSize); addBarriers(this.maps, objSize); addBusStops(this.maps, objSize); placeSigns(this.maps, objSize); addLamps(this.maps, objSize);
    // long fences (one object several tiles long) were drawn in 3D as a single panel: the rest was an invisible wall.
    // Split them into one fence per tile so every blocked tile has a fence you can see.
    for (const m of Object.values(this.maps)) {
      const out: typeof m.objs = [];
      for (const o of m.objs) { if (o.t === 'fence' && ((o.w || 1) > 1 || (o.h || 1) > 1)) { for (let j = 0; j < (o.h || 1); j++) for (let i = 0; i < (o.w || 1); i++) out.push({ ...o, x: o.x + i, y: o.y + j, w: undefined, h: undefined, v: (o.h || 1) > 1 ? 1 : 0 }); } else out.push(o); }
      m.objs = out;
    } (window as any).RM = RM;
    for (const p of PLACES) { p.x = RM.x(p.map, p.x); p.y = RM.y(p.map, p.y); }
    joinCity(this.maps);
    settle(this.maps, objSize);
    Traffic.onHit = (c, v, dx, dy) => this.vehicleHit(c, v, dx, dy);
    this.newSave();
    this.loadMap('xaravgi', RM.x('xaravgi', 22), RM.y('xaravgi', 20), 'down');
    this.fade = 0;
    this.titleMenu();
  }

  // ---------------- state ----------------
  newSave() { score.reset(); this.save = this.freshSave(); }
  freshSave(): Save {
    return { v: 1, wide: 2, name: 'MARS', map: 'home', x: 1, y: 3, dir: 'down', money: 20, respect: 0, party: [{ ...makeFighter('rookie', 5, 'MARS'), gear: { outfit: 'hoodie' } }], bag: { koulouri: 3 }, flags: { v50: true }, time: 10 * 60, wanted: 0, gearBag: {} };
  }
  get hour() { return (this.save.time / 60) % 24; }
  get night() { const h = this.hour; return h >= 20.5 || h < 6; }
  shopC() {
    const cyc = Math.floor(this.save.time / 4320), t = this.save.time % 4320;
    if (this.flag('endingGive')) return { open: true, name: 'OPEN', cycle: cyc };   // you gave the door to the neighborhood
    return { open: t >= 2040 && t < 3840, name: SHOPC_NAMES[cyc % SHOPC_NAMES.length], cycle: cyc };
  }
  /** time passes. Online there's one clock for everybody, and coop.ts moves it */
  pass(min: number) { if (!this.coop) this.save.time += min; }
  flag(k: string) { return this.save.flags[k]; }
  set(k: string, v: any = true) { this.save.flags[k] = v; }
  get wanted() { return this.save.wanted || 0; }
  addWanted(n: number) {
    if (n > 0 && this.save.party[0]) { const fx = gearStats(this.save.party[0]).effects; if (fx.has('mask')) n *= 0.5; if (fx.has('quiet')) n *= 0.75; }
    const before = Math.floor(this.wanted);
    this.save.wanted = clamp(this.wanted + n, 0, 5);
    if (n > 0 && Math.floor(this.save.wanted) >= 1) { this.law.alarm(this); this.coop?.hunt(this.me); } if (before >= 1 && this.save.wanted < 1 && n < 0) this.ui.toast('THE POLICE LOST INTEREST');
    if (Math.floor(this.save.wanted) > before) this.ui.toast(`WANTED LEVEL: ${Math.floor(this.save.wanted)} STAR${Math.floor(this.save.wanted) > 1 ? 'S' : ''}`);
  }
  objective(text: string) {
    // a new story objective takes the pin back from any side job you were tracking (re-track it in JOBS)
    if (this.flag('obj') !== text && this.flag('activeJob')) this.set('activeJob', null);
    this.set('obj', text); this.set('noStoryGuide', false); this.set('trackOff', false); this.ui.toast('NEW OBJECTIVE'); this.ui.objective(text);
    const m = findMission(text); if (m && this.r3d && !this.flag('mi_' + m.key)) this.pendingIntro = { m, text };
  }
  pendingIntro: { m: any; text: string } | null = null;
  /** the host's next text message or scene, waiting until nobody is in the middle of one */
  beat: (() => Promise<void>) | null = null;
  addMoney(n: number) { this.save.money = Math.max(0, this.save.money + n); if (n) { this.ui.toast(`${n > 0 ? "+" : "-"}$${Math.abs(n)}`); sfx.play(n > 0 ? 'coin' : 'pay'); } }
  /** paid by the story: online, everybody who's there gets it, not only the one who did the talking */
  /** what a story hands out: everybody who's playing gets the same */
  giveAll(items: Record<string, number>) { const b = this.save.bag; for (const k in items) b[k] = (b[k] || 0) + items[k]; this.coop?.gift({ items }); }
  reward(n: number) { this.addMoney(n); const k = Math.max(0.3, Math.min(1, n / 300)); this.gainXp(xpNeed(this.save.party[0].level) * k); this.coop?.gift({ money: n, job: k }); }
  heal() { for (const f of this.save.party) { f.hp = statOf(f, 'hp'); f.moves.forEach(m => (m.pp = MOVES[m.id]?.pp ?? 10)); } }

  loadMap(id: string, x: number, y: number, dir: Dir, keepDrive = false) {
    if (this.drive && !keepDrive) { this.drive.rider = null; this.drive.speed = 0; this.drive = null; }
    if (this.world) (this.world as any).leftAt = this.clock; this.coop?.before(id);
    if (this.world) (this.world as any).beyond = null;
    this.world = this.worlds[id] || this.makeWorld(id); near(this).length = 0; (this as any).soon = []; this.keepWorlds([]);
    this.world.ents = this.world.ents.filter(e => !e.id.startsWith('cop'));
    { const q = this.player as any; this.player = makeEnt('player', x, y, dir, this.playerLook()); if (q?.skate && (!(this.world.def as any).indoor || (this.world.def as any).relief)) { (this.player as any).skate = 1; (this.player as any).deck = q.deck; } }   // (he rolls through the door of an area; in a house skate.ts takes the board from him)
    this.climb = null;
    // never start inside something (an old save, or a street that has changed since): take the nearest free tile
    { const w = this.world, bad = (a: number, b: number) => a < 0 || b < 0 || a >= w.w || b >= w.h || !!w.solid[b * w.w + a] || 'XW'.includes(w.tile(a, b)); if (bad(x, y) && !((w.perch[y * w.w + x] || 0) > 2.5)) find: for (let r = 1; r < 8; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (!bad(x + i, y + j) && !w.warpTiles.has((x + i) + ',' + (y + j))) { x += i; y += j; const p = this.player; p.x = p.fx = x; p.y = p.fy = y; p.px = x * T; p.py = y * T; break find; } }
    if (!this.world.def.indoor && this.world.solid[y * this.world.w + x] && this.world.perch[y * this.world.w + x] > 2.5) this.player.z = this.player.zFrom = this.world.perch[y * this.world.w + x];
    this.save.map = id; this.save.x = x; this.save.y = y; this.save.dir = dir;
    this.settleWorld(this.clock - ((this.world as any).leftAt ?? -1e9) > 90);
    this.placeFollower();
    if (this.drive) this.player.hidden = true;
    this.world.traffic.catchUp(5, this.player);
    HOOKS.arrived?.(this);
    this.coop?.moved(id, x, y, dir); around(this, true);
  }
  makeWorld(id: string) { const def = this.maps[id]; return this.worlds[id] = new World({ ...def, objs: def.objs.filter(o => !(o.hide && this.anyFlag(o.hide)) && (!o.show || this.anyFlag(o.show))) }); }
  /** painted maps are big: only the one you're in, the ones around you (near.ts) and the few you came from stay in memory */
  keepWorlds(ids: string[]) {
    const id = this.save.map, use = [Object.keys(this.worlds).find(k => this.worlds[k] === this.world) || id, ...ids]; this.worldLRU = [...use, ...this.worldLRU.filter(m => !use.includes(m) && this.worlds[m])]; const n = Math.max(6, use.length + 1);
    for (const m of this.worldLRU.slice(n)) delete this.worlds[m]; this.worldLRU = this.worldLRU.slice(0, n);
  }
  /** everybody who belongs in this street, where they should be at this hour, and the traffic moving */
  settleWorld(fresh: boolean) {
    // NPCs back to their spots, hide those whose condition fails
    this.world.ents = this.world.ents.filter(e => !!e.def && !!e.home && !e.id.startsWith('cop'));
    this.world.resetTraffic(this.drive, fresh);   // new traffic every time you come into a street
    if (fresh || !(this.world as any).loose) resetLoose(this.world); else for (const c of looseOf(this.world)) if (c.held) { c.held = null; [c.x, c.y, c.ang] = c.home; c.tip = 0; }   // the chairs: back at their tables after a while
    for (const e of this.world.ents) { e.x = e.home.x; e.y = e.home.y; e.px = e.x * T; e.py = e.y * T; e.moving = false; e.dir = e.def!.dir; e.busy = false; }
    spawnPeds(this);
    this.refreshNpcs();
    HOOKS.placeAll?.(this);   // everyone where they should be at this hour (schedule.ts)
    if ((this as any).elsewhere) this.world.traffic.catchUp(5, this.player);
  }
  dressing() { return HOOKS.dress ? HOOKS.dress(this) : []; } dressTick() { HOOKS.dressTick?.(this); }
  anyFlag(expr?: string) { return !!expr && expr.split('|').some(f => this.flag(f)); }
  /** Show/hide characters according to story flags */
  refreshNpcs() {
    if (this.coop?.pics && !this.coop.settling && !(this as any).elsewhere) { this.coop.refresh(); return; }
    for (const e of this.world.ents) {
      const d = e.def; if (!d) continue;
      e.hidden = this.anyFlag(d.hideIf) || (!!d.showIf && !this.anyFlag(d.showIf)) || !!(e as any).away;
    }
  }
  /** Story characters always get a place in the crew (max 6) */
  addToCrew(f: Fighter, gift = false) {
    if (!gift) this.coop?.gift({ crew: JSON.parse(JSON.stringify(f)) });
    const p = this.save.party;
    if (p.length >= 6) { const i = [...p.keys()].reverse().find(i => i > 1 && ARCH[p[i].arch].recruit > 0); p.splice(i ?? p.length - 1, 1); }
    f.level = Math.max(1, Math.min(f.level, crewLevel(p))); f.xp = xpFor(f.level); f.xv = 2; this.keepWalker(); p.push(f); syncCrew(p); this.placeFollower();
  }
  async upgradeMenu(who: string, priceMul = 1) {
    { const i = await this.ui.choose(['MAKE IT STRONGER ($)', 'ENCHANT IT (CRYSTALS)', 'BACK'], { cancel: 2, title: 'WHAT WILL IT BE?' }); if (i === 1) return (HOOKS as any).enchant(this, who); if (i !== 0) return; }
    const slots = SLOTS.filter(q => q[0] !== 'skin' && q[0] !== 'cloak'), price = (lv: number) => Math.round((UPGRADES[lv] || 0) * priceMul), top = UPGRADES.length;
    for (;;) {
      const p = this.save.party;
      const fi = await this.ui.choose([...p.map(f => f.name), 'DONE'], { cancel: p.length, title: `UPGRADE WHOSE GEAR? $${this.save.money}`, x: 2, y: 2 });
      if (fi === p.length) return;
      const f = p[fi]; f.gearLv = f.gearLv || {};
      const opts = slots.map(([k, n]) => { const lv = f.gearLv![k] || 0; return lv >= top ? `${n} MAX` : `${n} +${lv}  $${price(lv)}`; });
      const si = await this.ui.choose([...opts, 'BACK'], { cancel: slots.length, title: f.name });
      if (si === slots.length) continue;
      const k = slots[si][0], lv = f.gearLv[k] || 0, cost = price(lv);
      if (lv >= top) { await this.say('Can\'t make it any better than that. I can\'t. Somebody with crystals might.', who); continue; }
      if (this.save.money < cost) { await this.say('No money, no work.', who); continue; }
      this.save.money -= cost; f.gearLv[k] = lv + 1;
      await this.say(`${f.name}'s ${slots[si][1].toLowerCase()} is now +${lv + 1}. ${k === 'weapon' ? 'Hits harder.' : k === 'outfit' ? 'Takes hits better.' : k === 'shoes' ? 'Moves faster.' : 'A little better at everything.'}`, who);
    }
  }
  /** gear made better with crystals from the other side: further than any shop can take it */
  async glassUpgrade(who: string) { return (HOOKS as any).enchant(this, who); }
  /** GTA-style chase: catch the runner before the timer runs out */
  startChase(ent: Ent, secs: number, onCatch: () => Promise<void>, onFail: () => Promise<void>) {
    this.chase = { ent, t: secs, max: secs, step: 0, onCatch, onFail };
    ent.busy = true;
  }
  updateChase(dt: number) {
    const c = this.chase!; const p = this.player, e = c.ent;
    c.t -= dt;
    if (Math.abs(p.x - e.x) + Math.abs(p.y - e.y) <= 1 && !e.moving) {
      this.chase = null; e.busy = false; this.runScript(c.onCatch, 'must', e); return;
    }
    if (c.t <= 0) { this.chase = null; e.busy = false; this.runScript(c.onFail, 'must', e); return; }
    if (e.moving) return;
    c.step -= dt; if (c.step > 0) return; c.step = 0.02;
    // flee: pick the neighbour tile that is furthest from the player (and not a dead end)
    let best: Dir | null = null, bd = -1;
    for (const d of ['up', 'down', 'left', 'right'] as Dir[]) {
      const nx = e.x + DX[d], ny = e.y + DY[d];
      if (this.world.blocked(nx, ny, e) || (nx === p.x && ny === p.y)) continue;
      let exits = 0; for (const d2 of ['up', 'down', 'left', 'right'] as Dir[]) if (!this.world.blocked(nx + DX[d2], ny + DY[d2], e)) exits++;
      const dist = Math.hypot(nx - p.x, ny - p.y) + exits * 0.4 + Math.random() * 0.6;
      if (dist > bd) { bd = dist; best = d; }
    }
    if (best) this.world.step(e, best, 6.2);
  }
  /** how many of your people you can have in one fight: respect decides */
  crewMax() { const r = rank(this); return r >= 5 ? 3 : r >= 4 ? 2 : 1; }
  /** everybody but the leader; the one who walks with you comes first */
  crewList(): { f: Fighter; key: string }[] { const w = this.walker(), L = this.save.party.map((f, i) => ({ f, key: i + ':' + f.name })).slice(1); return w ? [...L.filter(c => c.f === w), ...L.filter(c => c.f !== w)] : L; }
  /** the one you asked to walk with you. Player 2 always plays the second in the list; a save from before you could choose keeps him too */
  walker(): Fighter | undefined {
    const P = this.save.party; if (pads.p2 !== null) return P[1]; if (this.flag('solo')) return undefined;
    return P.slice(1).find(f => (f as any).walk) || (this.flag('crewPick') ? undefined : P[1]);
  }
  /** choose who walks with you; nobody = they all stay around until you need them */
  walkWith(f: Fighter | null) { for (const q of this.save.party) if (q === f) (q as any).walk = 1; else delete (q as any).walk; this.set('crewPick'); this.set('solo', false); this.placeFollower(); }
  /** before somebody new comes in: whoever walks with you now stays the one, the new one doesn't just tag along */
  private keepWalker() { if (!this.flag('crewPick')) { const w = this.save.party[1]; if (w) (w as any).walk = 1; this.set('crewPick'); } }
  /** he goes back to his own life. What you gave him to wear comes back to you */
  letGoOf(f: Fighter) {
    const P = this.save.party, i = P.indexOf(f); if (i < 1) return false; const bag = this.save.gearBag || (this.save.gearBag = {}); for (const id of Object.values(f.gear || {})) if (id && GEAR[id]) bag[id] = (bag[id] || 0) + 1;
    this.keepWalker(); P.splice(i, 1); this.placeFollower(); return true;
  }
  /** the crew member you asked walks behind Marmito (player 2 controls them in fights) */
  placeFollower() {
    const f = this.walker();
    if (!f || this.coop || (this.world.def as any).dream) { this.follower = null; return; }
    const p = this.player, bx = p.x - DX[p.dir], by = p.y - DY[p.dir];
    const ok = !this.world.blocked(bx, by, p), pz = p.z || 0, roofOk = pz > 2.5 && Math.abs(this.world.perchAt(bx, by) - pz) < 0.6;
    this.follower = makeEnt('follower', ok || roofOk ? bx : p.x, ok || roofOk ? by : p.y, p.dir, f.look ? LOOKS[f.look] : ARCH[f.arch].look);
    if (pz > 0 && (roofOk || !ok)) this.follower.z = this.follower.zFrom = pz;
  }
  followStep(prevX: number, prevY: number, speed: number) {
    if (1) return;   // he walks in your footsteps now (walk.ts, trail)
    const f = this.follower; if (!f) return;
    if (f.x === prevX && f.y === prevY || this.fclimb) return;
    const dx = prevX - f.x, dy = prevY - f.y, far = Math.max(Math.abs(dx), Math.abs(dy));
    const z = this.player.zFrom || 0;   // the height of the tile Marmito just left
    if (far > 2) { f.x = prevX; f.y = prevY; f.px = f.x * T; f.py = f.y * T; f.z = f.zFrom = z; f.moving = false; return; }
    f.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    (f as any).diag = dx && dy ? { dx: Math.sign(dx), dy: Math.sign(dy) } : null;
    f.fx = f.x; f.fy = f.y; f.x = prevX; f.y = prevY; f.moving = true; f.t = 0; f.speed = speed; f.steps++;
    f.zFrom = f.z || 0; f.z = z;
    if (far === 2) { f.speed = 1.7; f.jumpT = f.jumpDur = 0.6; f.jumpH = 1.2; }   // a gap between roofs: he jumps it too
  }
  /** Tamaloo (Marmito's neighbour) joins the crew; player 2 always plays him */
  addTamaloo(gift = false) {
    const p = this.save.party;
    let t = p.find(f => f.arch === 'tamaloo');
    if (!t) { t = { ...makeFighter('tamaloo', p[0].level, 'TANK'), gear: { outfit: 'hoodie' } }; p.push(t); }
    if (!gift) this.coop?.gift({ tank: true, crew: JSON.parse(JSON.stringify(t)) });
    p.splice(p.indexOf(t), 1); p.splice(1, 0, t);
    this.set('tamalooJoined'); this.keepWalker(); for (const q of p) delete (q as any).walk; (t as any).walk = 1;
    const npc = this.world.ents.find(e => e.id === 'tamaloo'); if (npc) npc.hidden = true;
    this.placeFollower();
  }
  joinP2() {
    this.addTamaloo();
    this.ui.toast('PLAYER 2 JOINED: TANK');
  }
  /** old saves: the placeholder BUDDY becomes Tamaloo */
  migrate() {
    syncCrew(this.save.party); for (const f of this.save.party) f.hp = Math.min(f.hp, statOf(f, 'hp'));
    if ((this.save.map === 'moon' || this.save.map === 'dream' || this.save.map === 'dwarfs') && !this.save.flags.trip) { this.save.map = 'home'; this.save.x = 1; this.save.y = 4; }
    if (!this.save.wide) { this.save.x = RM.x(this.save.map, this.save.x); this.save.y = RM.y(this.save.map, this.save.y); this.save.wide = 2; }
    if (this.save.wide! < 2) { if (this.save.map === 'forest') this.save.y += NORTH; this.save.wide = 2; }
    for (const f of this.save.party) tidyGear(f, this.save.gearBag || (this.save.gearBag = {}));
    for (const f of this.save.party) if (f.name === 'BUDDY') { f.name = 'TANK'; f.arch = 'tamaloo'; delete f.look; this.set('tamalooJoined'); }
    // v5.0: the story moved to Port Mercy, so old saves learn the new names (every flag and map id stayed the same)
    const N: Record<string, string> = { MARMITO: 'MARS', TAMALOO: 'TANK', PETAR: 'PETE', NEK: 'ZEKE', 'THE FREAK': 'ZEKE', 'KORMAZ BIKER': 'RUST SAINT', PANAZ: 'REDLINE', 'GIONI GOON': 'JOHNNY GOON', 'GIONI GUNMAN': 'JOHNNY GUNMAN', RUFIAN: 'SNITCH' };
    for (const f of [...this.save.party, ...(((this.save as any).box || []) as Fighter[])]) if (N[f.name]) f.name = N[f.name];
    if (!this.flag('v50')) { this.set('v50'); if (this.flag('obj')) this.set('obj', objectiveNow(this)); }
  }
  /** Rebuild the current map (e.g. after an object was taken) */
  refreshWorld() {
    if (this.coop) { this.coop.rebuild(); return; }
    const p = this.player; delete this.worlds[this.save.map];
    this.loadMap(this.save.map, p.x, p.y, p.dir);
  }
  persist() {
    if (this.coop) { this.coop.persist(); return true; }   // it's already on every PC
    this.save.x = this.player.x; this.save.y = this.player.y; this.save.dir = this.player.dir;
    try { disk.set(SAVE_KEY, JSON.stringify(this.save)); return true; } catch { return false; }
  }
  /** write the game down and make sure it's really there, complete, before anybody relies on it */
  saveSure(): boolean {
    if (!this.persist()) return false; const s = this.readSave(); return !!s && s.time === this.save.time && s.map === this.save.map && s.money === this.save.money && s.party?.length === this.save.party.length && Object.keys(s.flags).length === Object.keys(JSON.parse(JSON.stringify(this.save.flags))).length;
  }
  /** a restart that comes back to exactly this moment (screen.ts, main.ts). false = it could not be saved or the game is still here after all */
  async restart(): Promise<'nosave' | 'stuck'> {
    if (this.coop || !this.saveSure()) return 'nosave'; const at = this.readSave()!.time; await this.fadeTo(1); await reopen(at); await this.fadeTo(0); return 'stuck';
  }
  readSave(): Save | null { try { const s = disk.get(SAVE_KEY); return s ? JSON.parse(s) : null; } catch { return null; } }

  // ---------------- script API ----------------
  wait(s: number) { return new Promise<void>(res => this.waiters.push({ t: s, res })); }
  /** a small game inside a scene (fishing, batting, balance): `step` runs inside every frame, while the buttons pressed in it still count, until it returns something.
   *  (Never read input.hit after `await g.wait(...)`: by then the frame is over and its presses are gone) */
  private minis: ((dt: number) => boolean)[] = [];
  play<X>(step: (dt: number) => X | undefined) { return new Promise<X>(res => this.minis.push(dt => { const r = step(dt); if (r === undefined) return false; res(r); return true; })); }
  say(text: string, who?: string) { if (who) meet(this, who); if (who && /^big gus$/i.test(who)) this.shakeT = Math.max(this.shakeT, 0.3); let q = agapoulize(text, who); if (this.coop) { q = this.coop.names(q); who = who && this.coop.names(who); this.coop.said(q, who); } (HOOKS as any).line?.(this, q, who); return this.ui.showText(q, who); }
  ask(text: string, opts: string[], who?: string, cancel = -1) { if (who) meet(this, who); let q = agapoulize(text, who); if (this.coop) { q = this.coop.names(q); opts = opts.map(o => this.coop!.names(o)); who = who && this.coop.names(who); this.coop.said(q, who); } (HOOKS as any).line?.(this, q, who); return this.ui.ask(q, opts, who, cancel); }
  /** fade the screen; if another fade was still running, its waiter finishes too (so no script can hang on a lost fade) */
  fadeTo(v: number) { return new Promise<void>(res => { const prev = this.fadeRes; this.fadeTarget = v; this.fadeRes = prev ? () => { prev(); res(); } : res; }); }
  npc(id: string) { const e = this.world.ents.find(e => e.id === id)!; if (e) this.coop?.drive(e); return e; }
  walk(e: Ent, dir: Dir, n = 1, speed = 4): Promise<void> {
    this.coop?.drive(e);
    return (async () => {
      for (let i = 0; i < n; i++) {
        await new Promise<void>(res => {
          let tries = 0; // never wait forever on something parked in the way
          const tryStep = () => { if (this.world.step(e, dir, speed)) e.resolve = res; else if (++tries > 8) res(); else { e.dir = dir; this.shoo(e.x + DX[dir], e.y + DY[dir], dir); this.wait(0.2).then(tryStep); } };
          tryStep();
        });
      }
    })();
  }
  /** the face for a speaker name in dialogue: Marmito, someone on this map, anyone in the game with that name, or a known look */
  faceCache = new Map<string, CanvasImageSource | null>();
  faceOf(who: string): CanvasImageSource | null {
    const n = who.replace(/\(.*?\)/g, '').replace(/[^A-Za-z0-9 '\-]/g, '').trim().toUpperCase();
    if (!n) return null;
    const mate = this.coop ? [...this.coop.others.values()].find(o => o.name.toUpperCase() === n) : null, mine = n === 'MARS' || n === 'ME' || n === 'YOU' || (!!this.coop && n === this.coop.myName.toUpperCase());
    const ck = this.save.map + '|' + n + (mine ? this.playerLook().gearKey || '' : mate ? (mate.b as any).lk || '' : '');
    if (this.faceCache.has(ck)) return this.faceCache.get(ck)!;
    let look: any = null, id = n.toLowerCase();
    if (mine) { look = this.playerLook(); id = 'player'; } else if (mate) { look = mate.b.look; id = 'mate' + ck; }
    if (!look) for (const e of this.world.ents) if ((e.def?.name || '').toUpperCase() === n || (e.def?.trainer?.name || '').toUpperCase() === n) { look = e.look; id = e.id; break; }
    if (!look) for (const m in this.maps) { const d = this.maps[m].npcs.find(q => (q.name || '').toUpperCase() === n || (q.trainer?.name || '').toUpperCase() === n); if (d) { look = typeof d.look === 'string' ? LOOKS[d.look] : d.look; id = d.id; break; } }
    if (!look) { const k = n.toLowerCase().replace(/[^a-z0-9]/g, ''); if (LOOKS[k]) { look = LOOKS[k]; id = k; } else { const k1 = n.split(' ')[0].toLowerCase(); if (LOOKS[k1]) { look = LOOKS[k1]; id = k1; } } }
    let img: CanvasImageSource | null = null;
    if (look) img = this.r3d ? this.r3d.faceCanvas(look, id) : null;
    this.faceCache.set(ck, img);
    return img;
  }
  /** a roaming passer-by standing on (x, y) steps out of the way of someone coming in direction d */
  shoo(x: number, y: number, d: Dir) {
    const e = this.world.entAt(x, y);
    if (!e || !((e.def as any)?.roam || (e as any).walk) || e.busy || e.moving || (e as any).seat) return;
    const side: Dir[] = d === 'up' || d === 'down' ? ['left', 'right'] : ['up', 'down'];
    if (Math.random() < 0.5) side.reverse();
    for (const sd of [...side, d]) if (this.world.roamOk(e.x + DX[sd], e.y + DY[sd]) && this.world.step(e, sd, 4)) { e.roam = undefined; e.wanderT = 1.5; return; }
  }
  async warp(map: string, x: number, y: number, dir: Dir) {
    if (this.coop) { const p = this.player; if (!await this.coop.leave(map, x, y, dir)) { p.px -= DX[p.dir] * 6; p.py -= DY[p.dir] * 6; return; } await this.entered(); return; }
    await this.fadeTo(1);
    const prev = this.save.map;
    this.loadMap(map, x, y, dir);
    await this.fadeTo(0);
    if (prev !== map) this.ui.location(this.world.def.name);
    if (SCRIPTS.onEnter) await SCRIPTS.onEnter(this, null as any);
  }
  /** you've arrived somewhere: the story may have something waiting here. Online, going somewhere is everybody's own business, so if it wasn't a scene that brought you here the story takes its turn afterwards */
  async entered() { if (!SCRIPTS.onEnter) return; if (this.coop && !this.coop.talking) { this.coop.enterSoon(); return; } if (this.coop?.othersJob()) return; await SCRIPTS.onEnter(this, null as any); }
  /** run this script as soon as the current one has finished */
  runLater(fn: () => Promise<void>) { this.later = fn; }
  later: (() => Promise<void>) | null = null;
  /** turn: only matters online. 'story' = one scene at a time in the whole group (refused if somebody else is in one), 'must' = the same, but it
   *  waits for its turn, 'free' = a shop or a passer-by: only the person you talk to has to be free. Nothing = it concerns nobody else (menus) */
  async runScript(fn: () => Promise<void>, turn: '' | 'story' | 'must' | 'free' = '', who: Ent | null = null) {
    if (this.busy) return;
    this.busy = true; this.scriptActor = this.actor; const c = turn ? this.coop : null; let mine = false;
    try { mine = !c || (turn === 'must' ? await c.must(who) : await c.take(who, turn === 'free')); if (mine) { await fn(); while (this.later) { const n = this.later as () => Promise<void>; this.later = null; await n(); } } } catch (e) { console.error(e); this.later = null; }
    if (c && mine && c === this.coop) c.release();
    this.busy = false; this.scriptActor = this.me; this.actor = this.me;
  }

  camera() {
    const C = (this.world as any).beyond ? city(this.maps) : null, me = C?.l.get(this.save.map), X0 = me ? -me.x * T : 0, Y0 = me ? -me.y * T : 0, W = (C ? C.W : this.world.w) * T, H = (C ? C.H : this.world.h) * T, snap = this.r3d ? (v: number) => v : Math.round;   // 3D: sub-pixel camera, no stepping
    if (!this.drive) { this.camLead.x *= 0.9; this.camLead.y *= 0.9; }
    const lx = this.camLead.x, ly = this.camLead.y;
    return {
      x: W <= LW ? Math.round((W - LW) / 2) : clamp(snap(this.player.px + 8 + lx - LW / 2), X0, X0 + W - LW),
      y: H <= LH ? Math.round((H - LH) / 2) - 8 : clamp(snap(this.player.py + 8 + ly - LH / 2), Y0, Y0 + H - LH),
    };
  }
  /** Real-time street brawl on the current screen. `ents` = NPCs who step in as the first fighters. */
  /** what I'm on, for a fight */
  fightMods() { const z = this.zoapT > 0, c = this.drugT.coke > 0, d = this.drugT.dmt > 0, l = this.drugT.lsd > 0 || d; const F = HOOKS.formMods?.() || { dmg: 1, kb: 1, taken: 1, haste: 1 }, al = (this as any).aleT > 0 ? 1.35 : 1; return { dmg: (z ? 1.8 : 1) * (c ? 1.25 : 1) * F.dmg * al, kb: (z ? 1.9 : 1) * F.kb, taken: (z ? 0.55 : 1) * (l ? 0.5 : 1) * (this.drugT.mdma > 0 ? 0.7 : 1) * (c ? 1.15 : 1) * F.taken, haste: (c ? 0.6 : d ? 0.8 : this.drugT.xtc > 0 ? 0.75 : 1) * F.haste, crew: rank(this) >= 4 ? 1.15 : 1 }; }
  beforeFight() { HOOKS.seatOff?.(this); HOOKS.flightOff?.(this); (this.player as any).emote = null; }
  async startBattle(team: [string, number][], trainer?: string, money = 0, ents: Ent[] = [], opts: { allies?: [string, number][]; street?: boolean; foe?: (f: Fighter, i: number) => void } = {}): Promise<BattleResult> {
    HOOKS.seatOff?.(this); HOOKS.flightOff?.(this);
    const open = !!this.r3d && !team.some(([a]) => (ARCH[a].boss || 0) > 0);   // only bosses lock the area
    if (!open) { this.flash = 1; await this.wait(0.1); this.flash = 0; }
    if (this.r3d && this.player.z! > 0 && this.player.z! < 2.4 && !this.player.moving) this.player.z = this.player.zFrom = 0;   // on a bush or a bench: the fight leaves him up there
    else if (this.player.z) { this.player.z = 0; this.player.zFrom = 0; this.player.moving = false; this.player.px = this.player.x * T; this.player.py = this.player.y * T; this.world.perch[this.player.y * this.world.w + this.player.x] = this.world.perch[this.player.y * this.world.w + this.player.x]; if (this.world.solid[this.player.y * this.world.w + this.player.x]) this.checkPerchForce(); }
    const cam = this.r3d ? { x: this.player.px + 8 - LW / 2, y: this.player.py + 8 - LH / 2 } : this.camera();
    const br = new Brawl(this.world, cam, this.save.bag, () => {}, open ? { w: 416, h: 320 } : this.r3d ? { w: 150, h: 104 } : undefined); br.free_ = open;
    const nf = (this.flag('fights') || 0) + 1; this.set('fights', nf);
    if (nf <= 4) { br.showHelp = true; br.banner = 2.4; }
    const p = this.player;
    const party = this.save.party.filter(f => f.hp > 0);
    if (!party.length) party.push(this.save.party[0]);
    br.addAlly(party[0], p.px + 8, p.py + 13, 'p1', p.dir); intoFight(this, br); (br.bodies[0] as any).eatT = (p as any).eatT || 0;
    { const cr = (p as any).heldChair as Loose | undefined, b1 = br.bodies[0] as any; if (cr) { b1.wpn0 = b1.weapon; b1.weapon = CHAIR; b1.chair = cr; cr.held = b1; (p as any).heldChair = null; } }   // the chair comes into the fight with you
    {   // the crew: nobody joins by himself. You call whom you want (Y), alone or online
      const fo = this.follower, w = this.walker(), P2 = pads.p2 !== null && !this.coop ? this.save.party[1] : undefined, fx = fo ? fo.px + 8 : p.x * T + 8 - DX[p.dir] * 12, fy = fo ? fo.py + 13 : p.y * T + 13 - DY[p.dir] * 12;
      if (P2 && P2.hp > 0) br.addAlly(P2, fx, fy, 'p2', p.dir);
      br.crew = this.crewList().filter(c => c.f !== P2 && c.f !== party[0]).map(c => (c.f === w && fo ? { ...c, x: fx, y: fy } : c)); br.crewMax = this.crewMax();
    }
    const L0 = crewLevel(this.save.party); br.gang = gangK(team.length); br.tune = tuneFor(this.save.party[0]);
    for (const [a, l] of opts.allies || []) { const f = makeFighter(a, Math.min(L0 + 1, Math.max(L0 - 2, l))); br.addAlly(f, p.x * T + 8 + (Math.random() - 0.5) * 30, p.y * T + 13 + (Math.random() - 0.5) * 20, 'ai', p.dir); }
    const foes = team.map(([a, l]) => makeFighter(a, foeLevel(a, l, L0))); if (opts.foe) foes.forEach(opts.foe);
    const guest = !!this.coop?.pics; if (guest) for (const e of ents) this.coop!.drive(e);
    foes.forEach((f, i) => { if (ents[i]) { const e = ents[i]; br.addFoe(f, { x: e.px + 8, y: e.py + 13, ent: e }); e.hidden = true; } });
    br.queueFoes(foes.slice(ents.length), Math.max(0, 3 - ents.length));
    this.brawlHidden = ents;
    br.slow = () => this.drugT.dmt > 0 ? 0.55 : 1; br.mods = () => this.fightMods();
    for (const b of br.bodies) if (b.f === this.save.party[0]) b.look = this.playerLook();
    if (this.r3d) br.k3 = 0.62;
    // traffic makes room: cars inside the arena drive off, the others wait outside until it's over
    if (open) scatter(this, p.px + 8, p.py + 8, 80); else if (!guest) this.world.traffic.clearFor({ x: br.bx0, y: br.by0, w: br.bx1 - br.bx0, h: br.by1 - br.by0 });
    this.brawl = br; this.scene = 'brawl';
    br.settle();
    const res = await br.run(); this.coop?.fights.finish(res.outcome);
    for (const b of br.bodies as any[]) if (b.chair) { const mate = b.net && this.coop?.others.get(b.net)?.b; if (b.ctl === 'p1' && b.state !== 'down' && b.chair.held === b) { (p as any).heldChair = b.chair; b.chair.held = p; } else if (mate && b.state !== 'down' && b.chair.held === b) { b.chair.held = mate; mate.heldChair = b.chair; } else br.dropChair(b, true); b.chair = null; if (b.wpn0) b.weapon = b.wpn0; }   // a friend keeps his chair too
    if (!open && !this.coop?.pics) this.world.traffic.reopen(); for (const w of [this.world, ...near(this).map(n => n.w)]) (w as any).fighters = null;
    this.scene = 'world'; this.brawl = null;
    for (const e of ents) { const d = e.def; e.hidden = !!d && (this.anyFlag(d.hideIf) || (!!d.showIf && !this.anyFlag(d.showIf))); }
    for (const b of res.foes) if (open && b.ent && (b.ent.def as any)?.ped !== undefined) { const q = b.ent, tx = Math.floor(b.x / T), ty = Math.floor((b.y - 4) / T); if (tx < 0 || ty < 0 || tx >= this.world.w || ty >= this.world.h) { this.moveOver(q, tx, ty); continue; } if (!this.world.solid[ty * this.world.w + tx] && !this.world.warpTiles.has(tx + ',' + ty)) { q.x = q.fx = tx; q.y = q.fy = ty; q.px = tx * T; q.py = ty * T; q.moving = false; } }   // they end up where the fight ended
    const a = res.allies[0];
    if (a && open) { p.px = a.x - 8; p.py = a.y - 13; p.x = Math.round(p.px / T); p.y = Math.round(p.py / T); p.z = p.zFrom = (a as any).h || 0; p.dir = a.dir; (p as any).faceA = undefined; HOOKS.seam?.(this); }   // (over a border by now? Then that's where he is)
    else if (a) { let best: number[] | null = null, bd = 1e9; const cx = Math.floor(a.x / T), cy = Math.floor((a.y + 4) / T);   // the nearest free tile to where he's standing
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const d = Math.hypot((cx + i) * T + 8 - a.x, (cy + j) * T + 8.5 - a.y - 5); if (d < bd && !this.world.blocked(cx + i, cy + j, p)) { bd = d; best = [cx + i, cy + j]; } }
      if (best) { p.x = best[0]; p.y = best[1]; p.px = p.x * T; p.py = p.y * T; } p.dir = a.dir; }
    this.placeFollower();
    if (res.outcome === 'run') {
      for (const al of res.allies) if (this.save.party.includes(al.f) && al.f.hp <= 0) al.f.hp = Math.ceil(al.max * 0.2);
      this.ui.toast('YOU GOT AWAY'); (this as any).calmT = this.clock + 9; return 'run';
    }
    if (res.outcome === 'lose') {
      await this.fadeTo(1); if (trainer === 'POLICE') lose(this, 5, 'ARRESTED'); else lose(this, 2, 'YOU LOST');
      const lost = Math.min(600, Math.floor(this.save.money * 0.2));   // a fifth of what you carry, never more than $600: saving up for something has to be possible
      this.save.money -= lost;
      this.heal();
      if (this.coop) {   // the others didn't lose: nobody goes home, and no night passes
        (this as any).calmT = this.clock + 9; if (trainer === 'POLICE') this.save.wanted = 0; await this.fadeTo(0);
        const pal = [...this.coop.others.values()].find(o => o.here)?.name; await this.say(`${pal ? `${pal} drags you out by the hood.` : 'You wake up on the ground.'} Everything hurts. Your wallet is $${lost} lighter.`); if (trainer === 'POLICE' && HOOKS.onArrest) await HOOKS.onArrest(this, lost); return 'lose';
      }
      this.loadMap('home', 1, 4, 'down');
      if (trainer === 'POLICE') {
        this.save.wanted = 0; this.save.time += 12 * 60;
        this.set('bailCount', (this.flag('bailCount') || 0) + 1);
        await this.fadeTo(0);
        await this.say(`ARRESTED. A night in a cell at the station, a cold toast, and $${lost} in "processing fees".`);
        await this.say('"I paid your bail, champ. Don\'t thank me. Just remember it. I will."', 'VINCENT (SMS)');
        await this.say('...He paid my bail. That\'s worse than the cell.', 'MARS');
        if (HOOKS.onArrest) await HOOKS.onArrest(this, lost);
        return 'lose';
      }
      await this.fadeTo(0);
      await this.say(`You wake up on your couch. Everything hurts. Your wallet is $${lost} lighter.`);
      await this.say('...Same as every Monday, really.');
      return 'lose';
    }
    const crew = res.allies.filter(b => this.save.party.includes(b.f));
    for (const al of crew) if (al.f.hp <= 0) al.f.hp = Math.ceil(al.max * 0.2);
    await this.rewards(res.foes.map(b => b.f), crew.map(b => b.f), trainer, money, open);
    return 'win';
  }
  /** the fight took somebody over the border: from now on he lives over there (online only the host moves people between areas) */
  private moveOver(e: Ent, tx: number, ty: number) {
    const q = this.world.beyond?.(tx, ty) as any; if (!q || this.coop?.pics || q.w.net?.pic || q.w.solid[q.y * q.w.w + q.x]) return; const i = this.world.ents.indexOf(e); if (i < 0) return;
    this.world.ents.splice(i, 1); e.x = e.fx = q.x; e.y = e.fy = q.y; e.px = q.x * T; e.py = q.y * T; e.moving = false; (e as any).walk = undefined; e.roam = undefined; if (e.home) { e.home.x -= q.n.dx; e.home.y -= q.n.dy; } q.w.ents.push(e); this.coop?.went('e', this.save.map, q.n.id, e.id);
  }
  /** a fight out in the street: the camera and the clock stay with you, and everybody else gets on with their evening */
  openFight(b: Brawl, dt: number) {
    b.update(dt); const me = b.bodies.find(q => q.ctl === 'p1'), p = this.player; if (me) { p.px = me.x - 8; p.py = me.y - 13; p.x = p.fx = Math.round(p.px / T); p.y = p.fy = Math.round(p.py / T); p.dir = me.dir; p.moving = false; }
    b.cam = { x: p.px + 8 - LW / 2, y: p.py + 8 - LH / 2 }; this.pass(dt); const guest = !!this.coop?.pics; (this.world as any).fighters = b.bodies.filter(q => !q.gone).map(q => ({ x: q.x, y: q.y - 4 }));
    this.world.update(dt, p, false, guest ? this.coop!.driven : undefined); streetTick(this, dt); looseTick(this.world, dt); nearTick(this, dt, false); if (me && Math.random() < dt * 0.7) scatter(this, me.x, me.y, 70);
  }
  private grew(f: Fighter) { sfx.play('success'); this.ui.toast(`${f.name}: LEVEL ${f.level}`); if (f === this.save.party[0] && f.level % 5 === 0) this.ui.toast('SKILL POINT! MENU > CREW > SKILLS'); }
  /** somebody else in the group won a fight of the story */
  gainXp(xp: number) {
    const p = this.save.party; for (const f of p) fixXp(f); xp = Math.max(1, Math.min(Math.round(xp), xpNeed(p[0].level)));   // (never more than a level at once: a friend may be far ahead)
    this.ui.toast(`+${xp} XP`); for (const f of p) { f.xp += xp; while (levelUp(f)) this.grew(f); } syncCrew(p);
  }
  /** the same error in every frame: get out of whatever is going on, back to the street */
  rescue() {
    const b = this.brawl; if (b) { if (b === this.coop?.fights.mirror) this.coop.fights.quit(); else { this.scene = 'world'; b.resolve?.({ outcome: 'run', foes: [], allies: [] }); } return; }
    if (this.coop) { const id = this.save.map, p = this.player; delete this.worlds[id]; try { this.loadMap(id, p.x, p.y, p.dir); } catch { /* nothing more to try */ } }
  }
  /** somebody else's fight, with me in it: the street goes on around us */
  helping(b: Brawl, dt: number) {
    const guest = !!this.coop?.pics, p = this.player; this.coop!.fights.mirrorFrame(dt); HOOKS.brawlTick?.(this, b, dt); (this.world as any).fighters = b.bodies.filter(q => !q.gone).map(q => ({ x: q.x, y: q.y - 4 }));
    this.world.update(dt, p, false, guest ? this.coop!.driven : undefined); streetTick(this, dt); looseTick(this.world, dt); nearTick(this, dt, false); if (!guest && Math.random() < dt * 0.7) scatter(this, p.px + 8, p.py + 8, 70);
  }
  async rewards(foes: Fighter[], allies: Fighter[], trainer: string | undefined, money: number, quick = false) {
    const tell = async (long: string, short: string) => { if (quick) this.ui.toast(short); else await this.say(long); };   // in the street the news comes as a note: no stopping
    this.save.respect += trainer ? 3 : 1;
    if (trainer === 'POLICE') this.addWanted(1);
    else if (!this.world.def.indoor && !(this.world.def as any).dream && !(this.world.def as any).wild) fightHeat(this, !!trainer);
    const xp = Math.max(1, Math.round(foes.reduce((s, f) => s + ARCH[f.arch].xp * f.level / 7, 0) * (trainer ? 1.5 : 1) * (1 + 0.06 * skill(this.save.party[0], 'smart'))));
    const L1 = this.save.party[0].level; let cash = trainer ? Math.round(money * (0.8 + L1 / 40)) : foes.reduce((s, f) => s + ri(3, 7) + Math.round(f.level * 0.7), 0); cash = Math.round(cash * ((window as any).__radio?.air(this) === 'fight' ? 1.5 : 1) * (1 + 0.06 * skill(this.save.party[0], 'smart')));
    if (allies.some(f => gearStats(f).effects.has('money'))) cash = Math.round(cash * 1.5);
    if (cash) this.addMoney(cash); if (this.coop) { if (trainer) this.coop.gift({ money: cash, xp }); else if (this.coop.fights.helpers.length) this.coop.gift({ money: cash, xp }, this.coop.fights.helpers); }   // a fight of the story counts for everybody who's there, any other one for those who helped
    await tell(`${allies.map(f => f.name).join(' and ')} gained ${xp} XP!${cash ? ` You picked up $${cash}.` : ''}`, `+${xp} XP${cash ? `  ·  +$${cash}` : ''}`);
    for (const f of allies) {
      fixXp(f); f.xp += xp;
      while (levelUp(f)) {
        if (quick) this.grew(f); else { await this.say(`${f.name} grew to Lv. ${f.level}! Stronger, faster, slightly more paranoid.`); if (f === this.save.party[0] && f.level % 5 === 0) this.ui.toast('SKILL POINT! MENU > CREW > SKILLS'); }
      }
    }
    syncCrew(this.save.party);
    // gear drops
    const bagG = this.save.gearBag || (this.save.gearBag = {});
    for (const f of foes) {
      const d = ARCH[f.arch].drop;
      if (d && Math.random() < d[1]) { bagG[d[0]] = (bagG[d[0]] || 0) + 1; await tell(`The ${f.name} dropped a ${GEAR[d[0]].name}! (Equip it from the CREW menu.)`, `DROPPED: ${GEAR[d[0]].name.toUpperCase()}`); }
    }
    // offer a beer to a beaten street random
    if (!trainer) {
      const cand = foes.find(f => ARCH[f.arch].recruit > 0);
      const boss = rank(this) >= 4;   // they follow a boss without being bribed
      if (cand && (boss || (this.save.bag.beer || 0) > 0)) {
        if (this.save.party.length >= 6) return;
        const i = await this.ask(`The ${cand.name} is sitting on the ground, groaning. ${boss ? 'He knows who you are. Take him in?' : 'Offer them a beer?'}`, [boss ? 'JOIN MY CREW' : 'OFFER A BEER', 'LEAVE'], undefined, 1);
        if (i === 0) {
          if (!boss) this.save.bag.beer--;
          if (boss || Math.random() < 0.25 + ARCH[cand.arch].recruit / 255 * 0.6) {
            cand.hp = Math.ceil(statOf(cand, 'hp') / 2); cand.xp = xpFor(cand.level); cand.xv = 2;
            this.keepWalker(); this.save.party.push(cand); this.placeFollower();
            await this.say(`"...Cheers." The ${cand.name} joined your crew!`);
            if (!this.coop && pads.p2 === null) { const w = this.walker(), k = await this.ask(`${cand.name}: now what?`, ['WAIT FOR MY CALL', w ? `WALK WITH ME INSTEAD OF ${w.name}` : 'WALK WITH ME'], undefined, 0); if (k === 1) this.walkWith(cand); }
          } else await this.say(`The ${cand.name} knocks the beer out of your hand and limps away. Rude.`);
        }
      }
    }
  }

  /** people you've beaten: when, and how often. After a few in-game days they want another go, and they've been training */
  rm(flag: string) { const a = (this.save.flags.rematch || (this.save.flags.rematch = {})) as Record<string, { t: number; n: number }>; return a[flag] || (a[flag] = { t: this.save.time, n: 1 }); }
  /** in-game minutes until this person is ready for a rematch (0 = now) */
  rematchIn(tr: { flag: string }) { if (tr.flag.startsWith('__')) return 1e9; const r = this.rm(tr.flag); let h = 0; for (const c of tr.flag) h = (h * 31 + c.charCodeAt(0)) % 997; return Math.max(0, r.t + (2 + h % 3) * 1440 - this.save.time); }   // 2 to 4 days
  /** true = you did fight */
  async rematch(e: Ent, spotted: boolean): Promise<boolean> {
    const tr = e.def!.trainer!, r = this.rm(tr.flag), L = this.save.party[0].level; HOOKS.standUp?.(this, e); e.busy = true;
    if (spotted) { e.bubble = '!'; e.bubbleT = 0.9; await this.wait(0.7); const dist = Math.abs(this.player.x - e.x) + Math.abs(this.player.y - e.y); if (dist > 1) await this.walk(e, e.dir, dist - 1, 5); this.player.dir = OPP[e.dir]; }
    const pk = (a: string[]) => a[Math.floor(Math.random() * a.length)];
    await this.say(pk(['You! I\'ve thought about you every night since. With the light on.', 'Look who it is. My teeth say hello. The ones that stayed.', `Last time doesn't count. The sun was in my eyes${this.night ? '. Yes, at night' : ''}.`, 'I trained. I ate eggs. I watched videos. Today is YOUR hospital day.', 'Remember me? My ribs remember you.']), tr.name);
    const i = await this.ask(`Rematch number ${r.n}. Right here, right now.`, ['FIGHT', 'NOT TODAY'], tr.name, 1);
    if (i !== 0) { const q = this.rm(tr.flag) as any; q.t = this.save.time; q.no = 1; await this.say(pk(['Fine. I won\'t ask again. You know where to find me.', 'Scared? Good. If you change your mind, come and talk to me.']), tr.name); e.busy = false; return false; }
    const team = tr.team.map(([a, lv], k) => [a, Math.max(lv + r.n * 2, L - 1 + (k % 2))] as [string, number]); if (r.n >= 2 && team.length < 4) team.push([team[0][0], team[0][1]]);   // from the second rematch they bring a friend
    const res = await this.startBattle(team, tr.name, Math.round((tr.money || 40) * (1 + 0.3 * Math.min(4, r.n))), [e]);
    const q = this.rm(tr.flag) as any; q.t = this.save.time; delete q.no;
    if (res === 'win') { q.n++; await this.say(pk(['...Again. AGAIN. Fine. See you in a few days.', 'I need better eggs.', 'Okay. You\'re good. I hate it. I\'ll be back.', tr.lose]), tr.name); }
    else if (res === 'lose') await this.say(pk(['HA! Write it down! Everybody write it down!', 'Balance is restored. Go home, hoodie.']), tr.name);
    e.busy = false; return true;
  }

  async trainerEncounter(e: Ent) {
    const tr = e.def!.trainer!;
    HOOKS.standUp?.(this, e); e.busy = true;
    e.bubble = '!'; e.bubbleT = 0.9; await this.wait(tr.name === 'POLICE' ? 0.4 : 0.9);
    // walk up to the player
    const dir = e.dir;
    let dist = Math.abs(this.player.x - e.x) + Math.abs(this.player.y - e.y);
    if (dist > 1) await this.walk(e, dir, dist - 1, 5);
    this.player.dir = OPP[dir];
    if (tr.name === 'POLICE' && this.wanted >= 1 && await payFine(this, e)) { e.busy = false; return; }
    if (tr.name !== 'POLICE') await this.say(tr.intro, tr.name);
    const gang = ((tr as any).gang || []).map((id: string) => this.world.ents.find(q => q.id === id && !q.hidden)).filter(Boolean) as Ent[];
    const r = await this.startBattle(tr.team, tr.name, tr.money, [e, ...gang], { allies: tr.allies });
    if (r === 'win') { this.set(tr.flag); this.rm(tr.flag).t = this.save.time; await this.say(tr.lose, tr.name); }
    e.busy = false;
  }

  async talk(e: Ent) {
    HOOKS.formOff?.(this, this.flag('formTalk') ? undefined : 'NOBODY TALKS TO AN ANIMAL'); if ((this as any).form === null && this.flag('forms')) this.set('formTalk');
    const d = e.def!;
    e.busy = true;
    if (d.name) meet(this, d.name);
    if (!(e as any).seat) e.dir = OPP[this.player.dir];
    if (HOOKS.offTalk && await HOOKS.offTalk(this, e)) { e.busy = false; return; }
    if (d.trainer) {
      if (this.flag(d.trainer.flag) && !d.trainer.flag.startsWith('__') && (this.rematchIn(d.trainer) <= 0 || (this.rm(d.trainer.flag) as any).no)) { if (await this.rematch(e, false) || !d.script || !SCRIPTS[d.script]) return; e.busy = true; await SCRIPTS[d.script](this, e); e.dir = d.dir; e.busy = false; return; }
      if (this.flag(d.trainer.flag)) { await this.say(d.trainer.after, d.trainer.name); { const m = this.rematchIn(d.trainer); if (m < 9000) this.ui.toast(m > 1440 ? `WANTS A REMATCH IN ${Math.ceil(m / 1440)} DAYS` : 'WANTS A REMATCH TOMORROW'); } if (d.script && SCRIPTS[d.script]) await SCRIPTS[d.script](this, e); }
      else { e.busy = false; await this.trainerEncounter(e); return; }
    } else if (d.script && SCRIPTS[d.script]) await SCRIPTS[d.script](this, e);
    else await this.say('...', d.name);
    if (d.trainer) e.dir = d.dir;
    e.busy = false;
  }

  // ---------------- menus ----------------
  /** the menu (pause.ts): nine sections, opened on any of them */
  pause: PauseView | null = null;
  startMenu() { return this.openPause('game'); }
  async openPause(tab: Tab) {
    if (this.pause) { this.pause.go(tab); return; }
    this.ui.barkMsg = null; this.ui.toasts = []; this.ui.loc = null; sfx.play(tab === 'map' ? 'map' : 'open');
    const v = this.pause = new PauseView(this, tab); pads.tabs = true;
    try { for (;;) { const a = await v.next(); if (!a) break; v.busy = true; const r = await a(); v.busy = false; if (r === 'close') break; } }
    finally { this.pause = null; pads.tabs = false; this.mapView = this.invView = this.peopleView = this.respectView = null; sfx.play('close'); }
  }
  async loadLast(v: PauseView): Promise<'close' | void> {
    if (this.coop) { await this.say('(Online, everybody always plays the newest save.)'); return; }
    const sv = this.readSave(); if (!sv) { await this.say('There\'s no saved game yet. Use Save game first.'); return; }
    if (await this.ask(`Go back to your last save (${this.stamp(sv)})? Everything since then is lost.`, ['LOAD IT', 'CANCEL'], undefined, 1) !== 0) return;
    v.hidden = true; await this.fadeTo(1); this.clean(); this.save = sv; this.migrate(); this.worlds = {}; this.scene = 'world'; this.loadMap(sv.map, sv.x, sv.y, sv.dir); sfx.play('start'); await this.fadeTo(0); this.ui.location(this.world.def.name); this.ui.toast('LAST SAVE LOADED'); return 'close';
  }
  async exitTitle(v: PauseView, noSave = false): Promise<'close' | void> {
    const o = this.coop ? ['EXIT', 'CANCEL'] : noSave ? ['EXIT WITHOUT SAVING', 'CANCEL'] : ['SAVE AND EXIT', 'EXIT WITHOUT SAVING', 'CANCEL'], k = o[await this.ask('Leave the square and go to the main menu?', o, undefined, o.length - 1)];
    if (k === 'CANCEL' || !k) return; if (k === 'SAVE AND EXIT' && !this.persist()) { await this.say("Couldn't save in this browser, so you're staying here."); return; }
    v.hidden = true; await this.fadeTo(1); this.toTitle = true; return 'close';
  }
  toTitle = false; private titleRows = 4;
  leaveCoop() { const c = this.coop; if (!c) return; this.coop = null; c.close(); }
  /** "day 3, 14:20" */
  stamp(sv: Save) { const m = Math.floor(sv.time), h = Math.floor(m / 60) % 24; return `day ${Math.floor(m / 1440) + 1}, ${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}, ${this.maps[sv.map]?.name || ''}`; }
  /** forget everything that belongs to the moment and not to the save: trips, chases, the car you're in... */
  clean() {
    HOOKS.seatOff?.(this); HOOKS.flightOff?.(this); if (this.drive) { this.drive.rider = null; this.drive.speed = 0; this.drive = null; }
    this.artCd = [0, 0]; this.zoapT = this.dizzyT = this.speedT = 0; this.drugT = { coke: 0, crash: 0, lsd: 0, pey: 0, dmt: 0, mdma: 0, xtc: 0 }; const a = this as any; a.buruxiT = 0; a.badK = 0;
    this.chase = null; this.watch = null; this.guideOverride = null; this.pendingIntro = null; this.hiding = null; this.climb = null; this.fclimb = null; this.brawl = null; this.law = new Law(); this.shakeT = 0; this.flash = 0;
    this.ui.toasts = []; this.ui.obj = null; this.ui.objSeen = ''; this.ui.objNew = false; this.ui.objT = 0; this.ui.loc = null; this.ui.barkMsg = null;
  }
  /** back to the title screen */
  goTitle() {
    this.toTitle = false; this.leaveCoop(); this.clean(); this.newSave(); this.worlds = {}; this.loadMap('xaravgi', RM.x('xaravgi', 22), RM.y('xaravgi', 20), 'down');
    this.scene = 'title'; this.titleCam = 0; this.fade = 1; this.fadeTarget = 0; void this.titleMenu();
  }
  // ---------------- city map ----------------
  mapView: WorldMap | null = null;
  /** an indoor spot, expressed as the street door that leads into it */
  outdoorOf(map: string, x: number, y: number): { map: string; x: number; y: number } | null {
    for (let n = 0; n < 4 && this.maps[map]?.indoor; n++) {
      let found = false;
      for (const [id, m] of Object.entries(this.maps)) { const w = m.warps.find(w => w.to === map); if (w) { map = id; x = w.x; y = w.y; found = true; break; } }
      if (!found) return null;
    }
    return this.maps[map] ? { map, x, y } : null;
  }
  mapPins(): Pin[] {
    const pins: Pin[] = [];
    const me = this.outdoorOf(this.save.map, this.player.x, this.player.y);
    if (me) pins.push({ ...me, label: 'You are here', sub: this.maps[this.save.map].indoor ? `Inside: ${this.maps[this.save.map].name}` : 'Pick a pin to see what it is, track it to follow the arrow.', cat: 'you' });
    // every job you've taken: any of them can be tracked from here
    for (const j of (HOOKS.activeJobs ? HOOKS.activeJobs(this) : []) as { id: string; title: string; line: string; target: { map: string; x: number; y: number } | null }[]) {
      const jt = j.target && this.outdoorOf(j.target.map, j.target.x, j.target.y);
      if (jt) pins.push({ ...jt, label: `Job: ${j.title}`, sub: j.line || '', cat: 'job', track: 'job:' + j.id });
    }
    const q = questTarget(this), qt = q && this.outdoorOf(q.map, q.x, q.y);
    if (qt && this.flag('obj')) pins.push({ ...qt, label: 'Story', sub: String(this.flag('obj')), cat: 'story', track: 'story' });
    for (const [id, m] of Object.entries(this.maps)) { const b = (m as any).bus; if (b && !m.indoor) pins.push({ map: id, x: b.x, y: b.y, label: 'Bus Stop', sub: 'The bus goes to every area. $1, and it comes "soon".', cat: 'place' }); }
    // people with work for you right now
    const givers: string[] = HOOKS.giverIds ? HOOKS.giverIds(this) : [];
    for (const [id, m] of Object.entries(this.maps)) for (const n of m.npcs) {
      if (!givers.includes(n.id) || (n.hideIf && this.anyFlag(n.hideIf)) || (n.showIf && !this.anyFlag(n.showIf))) continue;
      const at = HOOKS.findSpot ? HOOKS.findSpot(this, n.id) : undefined, o = at ? this.outdoorOf(at.m, at.x, at.y) : this.outdoorOf(id, n.x, n.y);   // wherever they are at this hour
      if (o) pins.push({ ...o, label: `${n.name || n.id}: new job`, giver: n.id, sub: at === null ? HOOKS.nowLine(this, n.id) || 'Not here now.' : 'Has work for you. Talk to them.', cat: 'job' });
    }
    for (const [id, m] of Object.entries(this.maps)) if (!m.indoor) for (const o of m.objs) if (o.t === 'vending') pins.push({ map: id, x: o.x, y: o.y, label: `Vending machine: ${['drinks', 'snacks', 'coffee'][o.v ?? 0]}`, sub: 'Buy something and use it on the spot to get your HP back.', cat: 'shop' });
    pins.push(...PLACES);
    for (const p of pins) if (!p.track && p.cat !== 'you') p.track = `place:${p.map},${p.x},${p.y}`;
    return pins;
  }
  /** what the guide arrow follows: a place you picked on the map, a job, the story, or nothing ('') */
  trackKey(): string {
    const wp = this.flag('wp') as { map: string; x: number; y: number } | null;
    if (wp) return `place:${wp.map},${wp.x},${wp.y}`;
    if (this.flag('trackOff')) return '';   // you said so
    const id = this.flag('activeJob'); if (id && this.flag('job_' + id) === 'active') return 'job:' + id;
    return this.flag('obj') ? 'story' : '';
  }
  /** the one place where tracking changes: the Jobs menu, the map and the scripts all come through here. '' = follow nothing */
  track(key: string, pin?: { map: string; x: number; y: number; label: string }) {
    if (key.startsWith('place:') && pin) this.set('wp', { map: pin.map, x: pin.x, y: pin.y, label: pin.label, ...((pin as any).job ? { job: (pin as any).job } : {}) });
    else { this.set('wp', null); this.set('activeJob', key.startsWith('job:') ? key.slice(4) : null); this.set('trackOff', !key); if (key) this.set('noStoryGuide', false); }
    (this as any).__lastTarget = null; this.ui.obj = null; this.ui.objT = key ? 6 : 0;   // the old line and the old arrow go at once
  }
  /** pressing the one you follow stops following it; anything else takes its place */
  toggleTrack(key: string, pin?: { map: string; x: number; y: number; label: string }): string {
    if (key !== this.trackKey()) { this.track(key, pin); this.ui.toast('TRACKING: ' + (pin?.label || (key === 'story' ? 'The story' : key.slice(4))).replace(/^Job: /, '').toUpperCase()); return this.trackKey(); }
    if (key.startsWith('place:')) this.set('wp', null); else this.track('');
    const k = this.trackKey(), id = k.startsWith('job:') ? k.slice(4) : ''; this.ui.toast(k ? `BACK TO: ${id ? ((HOOKS.jobsList?.(this) || []).find((j: any) => j.id === id)?.title || id).toUpperCase() : 'THE STORY'}` : 'STOPPED TRACKING'); return k;
  }
  setTrack(p: Pin): string { return this.toggleTrack(p.track!, p); }
  openMap(): Promise<void> { return this.openPause('map'); }
  /** your songs: play them all (in order or shuffled), pick one to repeat, add more, remove some */
  /** the whole songs that come with the game, for your own list too */
  async gameSongs() {
    const ids = ['mainwalk', 'upopsifio', 'losing', 'nature', 'gaia'].filter(id => score.has(id)), k = await this.ui.choose([...ids.map(id => SONGS[id].title), 'ALL OF THEM', 'BACK'], { cancel: ids.length + 1, title: 'SONGS BY DATA STRUCTURES', x: 92, y: 20 }); if (k < 0 || k > ids.length) return;
    const L: File[] = []; for (const id of k === ids.length ? ids : [ids[k]]) { const b = await score.file(id); if (b) L.push(new File([b], score.title(id) + '.webm', { type: 'audio/webm' })); } music.addFiles(L); mineToo(); this.ui.toast(L.length > 1 ? `${L.length} SONGS ADDED TO YOUR LIST` : 'ADDED TO YOUR LIST');
  }
  async playlistMenu() {
    const pickMusic = (window as any).pickMusic as (dir?: boolean) => void;
    for (;;) {
      const n = music.tracks.length, M = { all: 'ALL IN ORDER', shuffle: 'SHUFFLE', one: 'ONE SONG ON REPEAT' }[music.mode];
      if (!n) {
        const k = await this.ui.choose(['ADD SONG FILES', 'ADD A WHOLE FOLDER', 'ADD SONGS FROM THE GAME', 'BACK'], { cancel: 3, title: 'NO SONGS OF YOUR OWN YET', x: 92, y: 20 });
        if (k === 3 || k < 0) return; if (k === 2) { await this.gameSongs(); continue; }
        pickMusic(k === 1);
        await this.say(k === 1 ? '(Pick your music folder: every song in it joins the playlist. They stay on your device and in this browser only.)' : '(Pick one or more songs: MP3, M4A, OGG, WAV or FLAC. They stay on your device and in this browser only.)');
        continue;
      }
      const head = ['PLAY ALL IN ORDER', 'SHUFFLE ALL', 'NEXT SONG', 'ADD SONGS', 'ADD A FOLDER', 'REMOVE A SONG', 'CLEAR PLAYLIST', 'BACK', 'ADD SONGS FROM THE GAME'];
      const list = music.tracks.map((t, j) => `${j === music.cur ? '\u266B ' : '   '}${t.name}`.slice(0, 44));
      const opts = [...head, ...list];
      const title = `${M}  ·  NOW: ${music.name}`.slice(0, 46);
      const k = await this.ui.choose(opts, { cancel: 7, title, x: 92, y: 20 });
      if (k === 7 || k < 0) return; if (k === 8) { await this.gameSongs(); continue; }
      if (k === 0) { music.setMode('all', music.cur >= 0 ? music.cur : 0); this.ui.toast('PLAYING ALL SONGS'); }
      else if (k === 1) { music.setMode('shuffle'); this.ui.toast('SHUFFLE ON'); }
      else if (k === 2) { music.next(); this.ui.toast('\u266B ' + music.name.toUpperCase().slice(0, 30)); }
      else if (k === 3 || k === 4) { pickMusic(k === 4); await this.say(k === 4 ? '(Pick your music folder: every song in it joins the playlist.)' : '(Pick one or more songs to add.)'); }
      else if (k === 5) {
        const r = await this.ui.choose([...music.tracks.map(t => t.name.slice(0, 44)), 'BACK'], { cancel: n, title: 'REMOVE WHICH SONG?', x: 92, y: 20 });
        if (r >= 0 && r < n) { const nm = music.tracks[r].name; music.remove(r); this.ui.toast('REMOVED: ' + nm.toUpperCase().slice(0, 28)); }
      }
      else if (k === 6) { const c = await this.ui.choose(['YES, CLEAR IT', 'NO'], { cancel: 1, title: 'REMOVE ALL SONGS FROM THE GAME?', x: 92, y: 20 }); if (c === 0) { music.clear(); this.ui.toast('PLAYLIST CLEARED'); } }
      else { const j = k - head.length; music.setMode('one', j); this.ui.toast('ON REPEAT: ' + music.name.toUpperCase().slice(0, 28)); }
    }
  }
  async equipMenu(f: Fighter) {
    const slots = f === this.save.party[0] ? SLOTS : SLOTS.filter(q => q[0] !== 'cloak');   // the crew has its own coats
    for (;;) {
      const opts = [...slots.map(([k, n]) => `${n}: ${f.gear?.[k] ? GEAR[f.gear[k]!].name : '-'}`), 'BACK'];
      const si = await this.ui.choose(opts, { cancel: slots.length, title: `${f.name}'S GEAR`, x: 96, y: 40 });
      if (si === slots.length) return;
      const slot = slots[si][0];
      const bagG = this.save.gearBag || (this.save.gearBag = {});
      const owned = Object.keys(bagG).filter(k => bagG[k] > 0 && GEAR[k].slot === slot);
      const cur = f.gear?.[slot];
      const choices = [...owned.map(k => `${GEAR[k].name} x${bagG[k]}`), ...(cur ? ['REMOVE'] : []), 'BACK'];
      const ci = await this.ui.choose(choices, { cancel: choices.length - 1, title: slots[si][1] });
      if (ci === choices.length - 1) continue;
      f.gear = f.gear || {};
      if (cur) bagG[cur] = (bagG[cur] || 0) + 1;
      if (ci < owned.length) { const id = owned[ci]; bagG[id]--; f.gear[slot] = id; await this.say(`${f.name} equipped the ${GEAR[id].name}. ${GEAR[id].desc}`); }
      else { delete f.gear[slot]; await this.say(`${f.name} took it off.`); }
    }
  }
  async shopGear(ids: string[], who?: string) {
    for (;;) {
      const own = (k: string) => (this.save.gearBag?.[k] || 0) > 0 || this.save.party.some(f => f.gear?.[GEAR[k].slot] === k);
      const lv = this.save.party[0].level, need = (k: string) => (GEAR[k].lvl || 0) > lv, opts = [...ids.map(k => `${GEAR[k].name}  $${cost(this, GEAR[k].price)}${own(k) ? '  (OWNED)' : need(k) ? `  LEVEL ${GEAR[k].lvl}` : ''}`), 'DONE'];
      (this as any).tryOn = ids; const i = await this.ui.choose(opts, { cancel: opts.length - 1, x: 6, y: 4, rich: { kind: 'shop', title: who || 'FOR SALE', right: `$${this.save.money}`, rows: ids.map(k => ({ name: GEAR[k].name, icon: gearIcon(k), color: gearColor(k), price: `$${cost(this, GEAR[k].price)}`, lock: own(k) ? 'OWNED' : need(k) ? `LEVEL ${GEAR[k].lvl}` : undefined })) } }); (this as any).tryOn = null;
      if (i === opts.length - 1) return;
      const it = GEAR[ids[i]];
      if (need(ids[i])) { await this.say(`Not for you. Not yet. Come back at level ${it.lvl}.`, who); continue; }
      if (this.save.money < cost(this, it.price)) { await this.say("Come back with real money.", who); continue; }
      this.save.money -= cost(this, it.price); const bagG = this.save.gearBag || (this.save.gearBag = {}); bagG[ids[i]] = (bagG[ids[i]] || 0) + 1;
      sfx.play('coin'); const lead = this.save.party[0]; if (await this.ask(`${it.name}: yours. Put it on now?`, ['WEAR IT', 'LATER'], who, 1) === 0) { lead.gear = lead.gear || {}; const old = lead.gear[it.slot]; if (old) bagG[old] = (bagG[old] || 0) + 1; bagG[ids[i]]--; lead.gear[it.slot] = ids[i]; sfx.play('success'); }
    }
  }
  /** CREW > SKILLS: a point every five levels */
  async skillMenu() {
    const SK: Record<string, [number, string, string]> = { power: [4, '', '#ff7a4a'], tough: [5, '', '#6ac86a'], feet: [3, '', '#4cc9f0'], show: [15, '', '#ffd23a'], smart: [6, '', '#c88af0'] };
    const ids = Object.keys(SKILLS) as SkillId[];
    for (;;) {
      const f = this.save.party[0], n = skillPoints(f), i = await this.ui.choose([...ids.map(k => `${SKILLS[k][0]}  ${'*'.repeat(skill(f, k))}${'-'.repeat(SKILL_MAX - skill(f, k))}   ${SKILLS[k][1]}`), 'BACK'], { cancel: ids.length, rich: { kind: 'skills', title: `${f.name}'S SKILLS  ·  LEVEL ${f.level}`, right: String(n), foot: n ? 'A point goes in for good.' : `Next point at level ${(Math.floor(f.level / 5) + 1) * 5}`, rows: ids.map((k, j) => { const [a, u, c] = SK[k] || [0, '', '#e8a13a'], v = skill(f, k); return { name: SKILLS[k][0], icon: k, color: c, desc: SKILLS[k][1], pips: v, max: SKILL_MAX, now: v ? `+${a * v}%` : '0%', next: `+${a * (v + 1)}%${u}` }; }) } });
      if (i < 0 || i >= ids.length) return; const k = ids[i];
      if (skill(f, k) >= SKILL_MAX) { this.ui.toast('THAT ONE IS FULL'); continue; } if (!n) { this.ui.toast(`NEXT POINT AT LEVEL ${(Math.floor(f.level / 5) + 1) * 5}`); continue; }
      const was = statOf(f, 'hp'); f.skills = { ...(f.skills || {}), [k]: skill(f, k) + 1 }; f.hp += statOf(f, 'hp') - was; sfx.play('success'); this.ui.toast(`${SKILLS[k][0]} ${skill(f, k)}/${SKILL_MAX}`);
    }
  }
  // ---------------- inventory ----------------
  openInventory() { return this.openPause('items'); }
  async useEntry(e: Entry) {
    if (e.tab === 0) { if (await this.useItem(e.id)) this.save.bag[e.id]--; return; }
    if (e.tab === 2) { await this.say(e.desc); return; }
    const bagG = this.save.gearBag || (this.save.gearBag = {}), gd = GEAR[e.id];
    if (e.note) {
      const f = this.save.party.find(f => f.gear?.[gd.slot] === e.id); if (!f) return;
      delete f.gear![gd.slot]; bagG[e.id] = (bagG[e.id] || 0) + 1; await this.say(`${f.name} took off the ${gd.name}.`); return;
    }
    const p = this.save.party;
    const t = p.length === 1 || gd.slot === 'cloak' ? 0 : await this.ui.choose([...p.map(f => `${f.name}${f.gear?.[gd.slot] ? `  (now: ${GEAR[f.gear[gd.slot]!].name})` : ''}`), 'BACK'], { cancel: p.length, title: `EQUIP ${gd.name.toUpperCase()} ON?` });
    if (t >= p.length) return;
    const f = p[t]; f.gear = f.gear || {};
    const cur = f.gear[gd.slot]; if (cur) bagG[cur] = (bagG[cur] || 0) + 1;
    bagG[e.id]--; f.gear[gd.slot] = e.id;
    await this.say(`${f.name} equipped the ${gd.name}.${cur ? ` (${GEAR[cur].name} went back in the bag.)` : ''}`);
  }
  /** somebody of the crew eats this: his HP, a hand to the mouth, and how much it was over his head */
  fed(f: Fighter, id: string) {
    const max = statOf(f, 'hp'), was = f.hp, it = ITEMS[id]; f.hp = Math.min(max, f.hp + biteOf(f, id, max)); sfx.play('coin'); this.healed(f, f.hp - was); if (it.speed) { this.speedT = it.speed; this.ui.toast(`RUNNING FASTER FOR ${it.speed}s`); }
    const b = (f === this.save.party[0] ? this.player : f === this.walker() ? this.follower : null) as any; if (b) { b.smokeT = 1.5; b.smokeBong = false; b.smokeKind = 'food'; }
  }
  /** the green number over whoever feels better */
  healed(f: Fighter, n: number) { const b = f === this.save.party[0] ? this.player : f === this.walker() ? this.follower : null; if (n > 0 && b && !this.brawl) word(this, b, '+' + Math.round(n), '#7aff7a'); }
  /** V, or the left stick pressed in: eat something right here, without opening the bag. You first, then whoever of the crew needs it most */
  snack() {
    const party = this.save.party, p = this.player as any, hurt = (f: Fighter) => f.hp < statOf(f, 'hp'), k = (f: Fighter) => f.hp / statOf(f, 'hp'), f = hurt(party[0]) ? party[0] : party.slice(1).filter(hurt).sort((a, b) => k(a) - k(b))[0];
    if (!f) { this.ui.toast(party.length > 1 ? 'NOBODY IS HURT' : 'YOU\'RE NOT HURT'); return; } if (p.eatT > 0) { word(this, p, 'STILL CHEWING', '#ffd23a'); return; }
    const id = snackFor(this.save.bag, statOf(f, 'hp') - f.hp, statOf(f, 'hp')); if (!id) { sfx.play('bump'); this.ui.toast('NOTHING TO EAT. VENDING MACHINES AND KIOSKS SELL SNACKS'); return; }
    this.save.bag[id]--; p.eatT = 3; this.fed(f, id); this.ui.toast(`${ITEMS[id].name.toUpperCase()}: ${f.name} ${Math.round(f.hp)}/${statOf(f, 'hp')} HP. ${this.save.bag[id]} LEFT`);
  }
  /** use a consumable; returns true if one has to go out of the bag now (what heals takes itself out, at the moment it heals). Vending machines call it for "use it now". */
  async useItem(id: string): Promise<boolean> {
    const it = ITEMS[id], party = this.save.party;
    if (it.zoap) return this.smokeZoap(false);
    if (it.drug) return this.takeDrug(it.drug);
    if ((it as any).trip) return HOOKS.eat ? HOOKS.eat(this, (it as any).trip, !!(it as any).raw) : false;
    if ((it as any).ale) { const f0 = party[0]; HOOKS.formOff?.(this); for (const f of party) f.hp = Math.min(statOf(f, 'hp'), f.hp + Math.max(160, Math.round(statOf(f, 'hp') * 0.5))); (this as any).aleT = 75; sfx.play('success'); await this.say(`(It has a head like a pillow and hits like the wall behind the pillow. ${f0.name}'s fists feel heavier.)`); this.ui.toast('DWARF ALE: +35% DAMAGE FOR 75s'); return true; }
    if (it.recruit) { await this.say(it.desc); return false; }
    if (it.stars) {
      if (this.wanted < 1) { await this.say('(Nobody\'s looking for you. Save the disguise for when they are.)'); return false; }
      if (!this.law.evading) { await this.say('(Not while the police are watching you! Get out of sight first.)'); return false; }
      this.save.wanted = Math.max(0, this.wanted - 1); this.law.seenT = 0;
      await this.say('(Cap low, shades on, hoodie inside out. You\'re a completely different person. A tourist, maybe.)');
      this.ui.toast('DISGUISED: -1 STAR'); sfx.play('success'); return true;
    }
    if (it.party) {
      if (party.every(f => f.hp >= statOf(f, 'hp'))) { await this.say('(Everybody\'s fine. Keep the kit for a bad day.)'); return false; }
      for (const f of party) { const n = statOf(f, 'hp') - f.hp; f.hp = statOf(f, 'hp'); this.healed(f, n); }
      this.save.bag[id]--; sfx.play('success'); await this.say('(Bandages, iodine, one lollipop each. The whole crew is back to full HP.)'); return false;
    }
    const t = party.length === 1 ? 0 : await this.ui.choose([...party.map(f => `${f.name}  ${f.hp}/${statOf(f, 'hp')} HP`), 'BACK'], { cancel: party.length, title: `GIVE ${it.name.toUpperCase()} TO?` });
    if (t >= party.length) return false;
    const f = party[t], max = statOf(f, 'hp');
    if (f.hp >= max && !it.speed) { await this.say(`${f.name} is already at full HP.`); return false; }
    this.save.bag[id]--; this.fed(f, id);   // out of the bag at once, not when the message is closed
    await this.say(`${f.name} had the ${it.name}. HP ${f.hp}/${max}.`);
    return false;
  }
  async shop(items: string[], who?: string) {
    for (;;) {
      const opts = [...items.map(k => `${ITEMS[k].name}  $${cost(this, ITEMS[k].price)}`), 'DONE'];
      const i = await this.ui.choose(opts, { cancel: opts.length - 1, rich: { kind: 'shop', title: who || 'FOR SALE', right: `$${this.save.money}`, foot: 'Come back any time.', rows: items.map(k => ({ name: ITEMS[k].name, icon: ITEMS[k].icon, color: ITEMS[k].color, price: `$${cost(this, ITEMS[k].price)}`, lock: undefined, own: this.save.bag[k] || 0, desc: ITEMS[k].desc, stat: ITEMS[k].heal ? `+${ITEMS[k].heal} HP${ITEMS[k].speed ? ' · FAST' : ''}` : undefined })) } });
      if (i === opts.length - 1) return;
      const it = ITEMS[items[i]];
      if (this.save.money < cost(this, it.price)) { await this.say("You can't afford that.", who); continue; }
      this.save.money -= cost(this, it.price); this.save.bag[items[i]] = (this.save.bag[items[i]] || 0) + 1;
      await this.say(`Bought: ${it.name}. ${it.desc}`, who);
    }
  }

  resume(save: Save) {
    this.ui.choice = null; this.ui.say = null; this.busy = false;
    score.reset(); this.save = save; this.migrate(); this.scene = 'world'; this.worlds = {};
    this.loadMap(this.save.map, this.save.x, this.save.y, this.save.dir);
    this.fade = 0; this.fadeTarget = 0;
  }

  /** false on claude.ai, where a page may not connect to other PCs */
  online = false;
  async titleMenu(at = '') {
    const sv = comeBack(this.readSave()?.time); if (sv) { this.resume(this.readSave()!); this.ui.location(this.world.def.name); this.ui.toast('RESTARTED. EVERYTHING IS WHERE YOU LEFT IT'); return; }
    if (!at) await this.wait(0.3);
    const has = !!this.readSave();
    const opts = [...(has ? ['CONTINUE'] : []), 'NEW GAME', ...(this.online ? ['PLAY ONLINE'] : []), 'SETTINGS', ...(desk ? ['QUIT GAME'] : [])];
    this.titleRows = opts.length; const pick = this.ui.choose(opts, { x: 8, y: LH - 3 - opts.length * 14.5, big: true }); if (this.ui.choice) this.ui.choice.idx = Math.max(0, opts.indexOf(at)); const i = await pick;
    if (opts[i] === 'SETTINGS') { await this.openPause('settings'); if (this.scene === 'title') void this.titleMenu('SETTINGS'); return; }
    if (opts[i] === 'QUIT GAME') { desk!.quit(); void this.titleMenu(); return; }
    if (opts[i] === 'PLAY ONLINE') { this.openLobby('home'); return; }
    if (this.scene !== 'title') return; // resumed from a live update
    sfx.play('start');
    await this.fadeTo(1);
    if (has && i === 0) {
      this.save = this.readSave()!;
      this.migrate();
      this.worlds = {};
      this.scene = 'world';
      this.loadMap(this.save.map, this.save.x, this.save.y, this.save.dir);
      await this.fadeTo(0);
      this.ui.location(this.world.def.name);
    } else {
      this.newSave();
      this.scene = 'world';
      this.loadMap('home', 1, 3, 'down');
      await this.runScript(() => SCRIPTS.prologue(this, null as any));
    }
  }

  // ---------------- per-frame ----------------
  frame(now: number) {
    const dt = Math.min(0.05, (now - (this.lastTime || now)) / 1000);
    this.lastTime = now; const began = performance.now();
    pollPads(dt);
    while (pads.events.length) {
      const ev = pads.events.shift();
      if (this.scene === 'title') continue;
      if (ev === 'p2need') { this.ui.toast('PLAYER 2 NEEDS A SECOND CONTROLLER'); continue; }
      if (this.coop) { pads.p2 = null; if (ev !== 'p2leave') this.ui.toast('ONLINE: ONE PLAYER PER PC'); continue; }
      if (ev !== 'p2leave') { this.joinP2(); this.ui.toast(ev === 'p2lone' ? 'IN FIGHTS THE CONTROLLER IS TANK, THE KEYBOARD IS YOU' : 'TANK FOLLOWS YOU. PLAYER 2 PLAYS HIM IN FIGHTS'); } else { this.ui.toast('PLAYER 2 LEFT'); this.placeFollower(); }
    }
    this.update(dt);
    this.render();
    input.endFrame(); input2.endFrame(); (this as any).r3d?.pace?.spent(performance.now() - began);
  }

  /** What the music should do right now */
  mood(): Mood {
    if (this.scene === 'title' || !this.flag('obj') || this.ui.banner || (this.flag('gameDone') && this.busy)) return 'intro';
    if (this.ui.say) return 'dialogue';
    if (this.ui.choice || this.pause) return 'menu';
    if (this.scene === 'brawl') return 'fight';
    return 'game';
  }
  update(dt: number) { this.asMe(() => { const c = this.coop; if (c && !c.frame(dt)) { this.clock += dt; this.ui.t += dt; score.update(dt, this, 'menu'); music.update(dt, 'menu'); if (c.wantsInvite()) this.openLobby('invite'); return; } if (c) this.world.mates = c.host ? c.bodies() : []; this.updateMe(dt); if (this.scene === 'world') HOOKS.seam?.(this); HOOKS.tips?.(this, dt); }); }
  /** opens the co-op window (net/lobby.ts sets this) */
  openLobby: (page: string) => void = () => {};
  async filmFor(n: number) { if (n >= 0) return HOOKS.film(this, n); await playIntro(this); if (this.coop) await this.coop.home(); }
  async beginStory() { await this.runScript(() => SCRIPTS.prologue(this, null as any), 'story'); }
  private updateMe(dt: number) {
    this.updateInner(dt);
    // smooth walking: the time left over when a step ends goes into the next step straight away, so there's no
    // hitch at each tile when you keep walking
    for (const e of [this.follower]) {
      if (!e) continue; const c = (e as any).carry || 0;
      if (c > 0 && e.moving && e.t === 0) { e.t = Math.min(0.95, c * e.speed); e.px = (e.fx + (e.x - e.fx) * e.t) * T; e.py = (e.fy + (e.y - e.fy) * e.t) * T; }
      (e as any).carry = 0;
    }
  }
  updateInner(dt: number) {
    this.clock += dt;
    score.update(dt, this, this.mood()); music.update(dt, this.mood()); rumble(this, dt); ambient(this, dt);
    this.ui.hideObj = this.scene !== 'world' || this.busy || !!this.pause || !!this.cine || !!this.hiding;
    const jl = HOOKS.jobLine ? HOOKS.jobLine(this) : null;
    { const q = this.flag('wp') as any; if (q?.job && this.flag('job_' + q.job)) this.track('job:' + q.job); }   // the job behind that arrow has been taken, by you or by a friend: now it's about the job
    const wpL = this.flag('wp') as { label: string } | null;
    this.ui.objLine = HOOKS.tripLine?.(this) ? '> ' + HOOKS.tripLine(this) : wpL ? 'GO TO: ' + wpL.label : this.flag('trackOff') ? '' : jl ? 'JOB: ' + jl : this.flag('obj') ? '> ' + this.flag('obj') + (HOOKS.objNote?.(this) ? '  [' + HOOKS.objNote(this) + ']' : '') : '';
    this.ui.update(dt); HOOKS.dressTick?.(this); (HOOKS as any).stage?.(this, dt);
    if (this.pause) this.pause.update(dt); tickCrowd(this, dt);
    if (input.hit('obj') && this.scene === 'world' && !this.pause && !this.ui.active && !this.cine) this.ui.toggleObj();
    if (this.speedT > 0) this.speedT = Math.max(0, this.speedT - dt);
    for (const w of this.waiters) w.t -= dt;
    const done = this.waiters.filter(w => w.t <= 0); this.waiters = this.waiters.filter(w => w.t > 0); done.forEach(w => w.res());
    if (this.minis.length) { if (this.scene === 'title') this.minis = []; else if (!this.pause && !this.ui.active && !this.cine) this.minis = this.minis.filter(m => !m(Math.min(dt, 0.05))); }
    if (this.fade !== this.fadeTarget) {
      this.fade = this.fadeTarget > this.fade ? Math.min(this.fadeTarget, this.fade + dt * 4) : Math.max(this.fadeTarget, this.fade - dt * 4);
      if (this.fade === this.fadeTarget && this.fadeRes) { const r = this.fadeRes; this.fadeRes = null; r(); }
    } else if (this.fadeRes) { const r = this.fadeRes; this.fadeRes = null; r(); }

    if (this.scene !== 'title') this.save.flags.playSecs = (this.save.flags.playSecs || 0) + dt;
    if (this.toTitle && !this.busy) { this.goTitle(); return; }
    if (this.scene === 'title') { this.titleCam += dt * 12; this.world.update(dt, this.player, false); return; }
    if (this.scene === 'brawl') { const b = this.brawl; if (b && b === this.coop?.fights.mirror) { this.helping(b, dt); return; } if (b) { HOOKS.brawlTick?.(this, b, dt);  if (b.free_) this.openFight(b, dt); else { b.update(dt); if (!this.coop?.guest) this.world.traffic.step(dt, this.player, b.bodies.filter(q => !q.gone).map(q => ({ x: q.x, y: q.y - 4.5 }))); } } return; }

    for (const q of [this.player, ...this.world.vehicles] as any[]) if (q.shakeT > 0) q.shakeT = Math.max(0, q.shakeT - dt);
    if (this.dizzyT > 0) this.dizzyT = Math.max(0, this.dizzyT - dt);
    if (this.zoapT > 0 && !this.ui.active && !this.pause) { this.zoapT = Math.max(0, this.zoapT - dt); if (this.zoapT === 0) this.ui.toast('THE ZOAP WORE OFF. MUNCHIES INCOMING'); }
    for (const k of ['coke', 'crash', 'lsd', 'pey', 'dmt', 'mdma', 'xtc'] as const) if (this.drugT[k] > 0 && !this.ui.active && !this.pause) {
      this.drugT[k] = Math.max(0, this.drugT[k] - dt);
      if (this.drugT[k] === 0) { if (k === 'coke') { this.drugT.crash = 25; this.ui.toast('COMEDOWN: EVERYTHING IS SLOW AND SAD'); } else if (k === 'mdma' || k === 'xtc') { if (this.drugT.mdma <= 0 && this.drugT.xtc <= 0) { this.drugT.crash = Math.max(this.drugT.crash, 14); this.ui.toast('AND NOW IT\'S TUESDAY'); } } else this.ui.toast(k === 'lsd' ? 'THE WALLS STOP BREATHING' : k === 'pey' ? 'THE SPIRITS GO QUIET' : k === 'dmt' ? 'THE COMMITTEE WAVES. EVERYTHING UNFOLDS' : 'BACK TO NORMAL. ALMOST.'); }
    }
    if (this.drugT.pey > 0 || (this.drugT.xtc > 0 && (this.player.moving || this.brawl))) { this.healAcc += dt; if (this.healAcc > 0.4) { this.healAcc = 0; for (const f of this.save.party) f.hp = Math.min(statOf(f, 'hp'), f.hp + Math.max(1, Math.round(statOf(f, 'hp') / 160))); } }
    if (this.climb) this.updateClimb(dt);
    if (this.fclimb) this.updateFollowerClimb(dt);
    { const lk = this.playerLook(); if (this.player.look !== lk) this.player.look = lk; if (this.drive && this.drive.kind !== 'car' && this.drive.rider && this.drive.rider !== lk) this.drive.rider = lk; }
    { const L = this.lean, k = Math.min(1, dt * 10); if (L.t > 0) L.t -= dt; const tx = L.t > 0 && !this.player.moving ? L.x : 0, ty = L.t > 0 && !this.player.moving ? L.y : 0; this.leanCur.x += (tx - this.leanCur.x) * k; this.leanCur.y += (ty - this.leanCur.y) * k; }
    if (this.coop?.pics && !this.drive && !this.busy && this.scene === 'world' && !(this.player as any).hidden) for (const c of this.world.activeCars() as any[]) if ((c.v || 0) >= 14 && !((this.player.z || 0) > 0.6) && !((this.player as any).jumpT > 0) && circleRect(this.player.px + 8, this.player.py + 8.5, 4.4, c.x, c.y + 1, c.x + c.w, c.y + c.h - 1)) { const a = c.ang ?? { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[c.dir as Dir]; this.vehicleHit(c, c.v, Math.cos(a), Math.sin(a)); break; }   // a friend's street: its cars are pictures here, but they hit you like the real ones
    if ((this.player as any).rollT > 0) (this.player as any).rollT = Math.max(0, (this.player as any).rollT - dt);
    if ((this.player as any).smokeT > 0) (this.player as any).smokeT = Math.max(0, (this.player as any).smokeT - dt);
    this.pass(dt * ((window as any).__seat?.st === 'sit' ? 10 : 1));   // 1 real second = 1 game minute: a day lasts 24 minutes. On a bench the time flies
    this.world.policeActive = this.wanted >= 1;
    const frozen = (this.busy && !this.cine) || this.ui.active, guest = !!this.coop && this.coop.guest && (!this.cine || !!(this.cine as any).street), pics = guest && this.coop!.pics;   // (a film has a world of its own, a mission's intro happens right here) together, the world goes on while one of you talks or reads a menu
    nearTick(this, dt, !!this.cine || (frozen && !this.coop));
    this.world.update(dt, this.player, frozen && !this.coop, pics ? this.coop!.driven : undefined);
    if (this.cine) { cineUpdate(this, this.cine, dt, input.hit('a'), input.hit('start')); return; }
    if (this.pendingIntro && !this.busy && !this.ui.active && this.fade === 0 && this.scene === 'world') { const pi = this.pendingIntro; this.pendingIntro = null; this.coop?.introToo(pi.m.key); this.runScript(() => missionIntro(this, pi.m, pi.text)); return; }
    const fo = this.follower;
    if (fo && fo.jumpT && fo.jumpT > 0) fo.jumpT = Math.max(0, fo.jumpT - dt);
    if (fo && fo.moving && !this.fclimb) { fo.t = fo.t + dt * fo.speed; if (fo.t >= 1) { (fo as any).carry = Math.min(0.05, (fo.t - 1) / fo.speed); fo.t = 1; fo.moving = false; } fo.px = (fo.fx + (fo.x - fo.fx) * fo.t) * T; fo.py = (fo.fy + (fo.y - fo.fy) * fo.t) * T; }
    (this.world as any).crew = this.follower && !this.follower.hidden ? [this.follower] : []; carried(this); trail(this, dt); streetTick(this, dt); noises(this, dt);
    if (!pics && !(frozen && !this.coop) && this.fade === 0 && !(this.world.def as any).dream) { const q = this.coop && !guest ? this.coop.prey(frozen) : this; if (q && this.coop && !guest) this.coop.police(q, dt); else if (q) { (this.law as any).on = undefined; this.law.tick(q, dt); } }
    if (this.chase && !frozen && this.fade === 0) this.updateChase(dt);
    if (!frozen && this.fade === 0) for (const v of this.world.vehicles) if (v.ai && (pics ? (v as any).mine : !(v as any).by)) {
      // AI drivers (race rivals, Nio, the courier) can't drive through you or parked vehicles: they get held up behind
      const ox = v.x, oy = v.y, oa = v.ang, before = this.vehPen(v, ox, oy, oa).veh;
      const hold = v.tag === 'arman' && this.aiYield(v, dt);   // Arman brakes for traffic, parked cars and people
      if ((v as any).stun > 0) { (v as any).stun -= dt; v.speed = 0; continue; }
      stepAI(v, dt, hold);
      if (!this.drive && v.speed > 14 && touchesBody(v, this.player.px + 8, this.player.py + 8.5, 4)) { const sp = v.speed; v.x = ox; v.y = oy; v.speed = 0; (v as any).stun = 1.3; this.vehicleHit(v, sp, Math.cos(v.ang), Math.sin(v.ang)); continue; }
      if (this.vehPen(v, v.x, v.y, v.ang).veh > before + 0.01) { v.x = ox; v.y = oy; v.ang = oa; v.speed *= 0.5; }
    }
    if (this.watch && !frozen && this.fade === 0) this.updateWatch(dt);
    if (!frozen && this.fade === 0) respectTick(this);
    if (guest && !pics && !this.cine && this.fade === 0) HOOKS.lifeOver?.(this, dt);   // (a street I run myself: its people have a day to get through)
    if (guest) { if (!frozen && this.fade === 0) for (const f of HOOKS.own || []) { const h = f(this, dt); if (h) { this.runScript(h, 'story'); break; } } }
    else if (HOOKS.tick && !frozen && this.fade === 0 && this.scene === 'world') { const h = HOOKS.tick(this, dt); if (h && !this.coop) this.runScript(h); else if (h) this.beat = this.beat || h; }
    if (this.beat && !this.busy && !frozen && this.fade === 0 && (!this.coop || !this.coop.lock)) { const h = this.beat; this.beat = null; if (!guest) this.runScript(h, 'story'); }
    if (this.riding) { this.updateRide(dt); return; }
    if (frozen || this.fade > 0) return;
    if (this.drive) {
      if (input.hit('start')) { this.runScript(() => this.startMenu()); return; }
      if (input.hit('map')) { this.runScript(() => this.openMap()); return; }
      if (input.hit('inv')) { this.runScript(() => this.openInventory()); return; }
      if (input.hit('a') && Math.abs(this.drive.speed) < 35) { this.exitVehicle(); return; }
      if (input.hit('x')) { const d = this.drive; sfx.play('beep', d.kind === 'car' ? 1 : 0.7); scatter(this, d.x + Math.cos(d.ang) * 40, d.y + Math.sin(d.ang) * 40, 62); if (!this.flag('hornTip')) this.set('hornTip'); }
      this.updateDrive(dt); return;
    }
    const p = this.player;
    if (this.hiding) { if (input.hit('a') || input.hit('b') || input.hit('start')) this.unhide(); return; }
    if ((this.player as any).shakeT > 0.45 && !p.moving) return;   // still seeing stars
    if ((this.player as any).downT > 0) { const q = this.player as any; q.downT -= dt; if (q.downT <= 0) { q.downT = 0; q.crumple = 0.35; } return; }   // flat on your back: you get up in a moment
    if ((this.player as any).crumple > 0) { (this.player as any).crumple -= dt; return; }
    if (this.climb) return;
    if (HOOKS.seat && HOOKS.seat(this, dt)) return;       // on a bench (seat.ts)
    if (HOOKS.flight && HOOKS.flight(this, dt)) return;   // flying (flight.ts)
    if (emotes(this, dt)) return;                        // the emote wheel (emotes.ts)
    // the left stick: a click is a snack, holding it in is the skateboard (for whoever has one)
    if (HOOKS.boardKey?.(this, dt)) return;
    if ((p as any).castT > 0) return;   // busy with the trick of his weapon
    if (!p.moving && (p.z || 0) > 2.5) this.lootCheck();
    if (input.hit('jump')) { if (!p.moving && !(p.jumpT && p.jumpT > 0)) { this.jump(); return; } if (!(p.jumpT && p.jumpT > 0.2)) this.jumpQueued = true; }   // pressed a touch early: it counts when you land
    // tap the run button = dodge roll; hold it = run
    if (input.hit('b') || input.hit('run')) this.bTap = this.clock;
    if (this.bTap >= 0 && !input.isHeld('b') && !input.isHeld('run')) { if (this.clock - this.bTap < 0.22 && !((p as any).rollT > 0) && !(p as any).skate) this.rollQueued = true; this.bTap = -1; }
    if (this.rollQueued) { this.rollQueued = false; this.roll(); return; }
    if (this.jumpQueued && !p.moving && !(p.jumpT && p.jumpT > 0)) { this.jumpQueued = false; this.jump(); return; }
    if ((p as any).skate && (p.jumpT || 0) > 0.02) { if (input.hit('x')) flip(p, 1); else if (input.hit('a')) flip(p, 2); if (!p.moving) walk(this, dt); return; }   // on the board, in the air: that's a trick
    if ((input.hit('x') || input.hit('a')) && kick(this)) return; if ((p as any).kickT > 0) return;   // in the air: a flying kick
    if (p.moving) return;
    this.checkPerch();

    // trainers spotting you
    if (!this.chase && !(this.coop && (performance.now() / 1000 - this.coop.deniedAt < 2 || performance.now() / 1000 - this.coop.movedT > (this.wanted >= 1 ? 40 : 6))) && !((p.z || 0) > 2.5) && !((this as any).calmT > this.clock) && !(this.drugT.mdma > 0)) for (const e of this.world.ents) {
      const tr = e.def?.trainer;
      if (!tr || e.hidden || e.busy || e.moving || (e as any).seat) continue;
      const beaten = !!this.flag(tr.flag); if (beaten && (tr.range < 1 || this.rematchIn(tr) > 0 || (this.rm(tr.flag) as any).no)) continue;   // (you said no once: he waits until YOU come to him)
      if (this.sees(e, tr.range)) { this.runScript(async () => beaten ? void await this.rematch(e, true) : this.flag(tr.flag) ? Promise.resolve() : this.trainerEncounter(e), 'story', e); return; }
    }
    if (input.hit('start')) { this.runScript(() => this.startMenu()); return; }
    if (input.hit('map')) { this.runScript(() => this.openMap()); return; }
    if (input.hit('inv')) { this.runScript(() => this.openInventory()); return; }
    if (input.hit('a')) { this.interact(); return; }
    if (input.hit('x') && !HOOKS.formAct?.(this)) punch(this); if (streetArt(this, dt)) return;
    unstick(this);
    walk(this, dt);
    { const q = (p.z || 0) > 2.5 && !p.moving && !this.busy ? plan(this) : null; this.landing = q && (q.kind === 'drop' || (q.kind === 'roof' && q.d > 0)) ? { x: p.px + 8 + Math.cos(q.a) * q.d, y: p.py + 8.5 + Math.sin(q.a) * q.d, z: q.z, hurt: (q.dmg || 0) > 0 } : null; }
  }
  /** go through a door or off the edge of the map; false if it's shut */
  useWarp(w: any, d: Dir): boolean {
    const p = this.player; p.dir = d;
    if (w.cond && !this.anyFlag(w.cond)) { const msg = w.locked || 'Locked.'; p.py -= DY[d] * 4; p.px -= DX[d] * 4; this.runScript(() => w.script ? SCRIPTS[w.script](this, null as any) : this.say(msg)); return true; }
    if (w.to === 'shopC' && !this.shopC().open) {
      p.py -= DY[d] * 4;
      this.runScript(async () => {
        await this.say('The metal shutter is down. A paper taped on it says: FOR RENT.');
        if (this.flag('ch6Start') && !this.flag('ch6Proof')) { await this.say('(Under the tag, in small print: "Enquiries: BYTE ME LTD".)'); await SCRIPTS.ch6Proof(this, null as any); }
        else await this.say(`Somebody already sprayed a tag over it. (It opens again in about ${Math.ceil(((this.save.time % 4320 < 2040 ? 2040 : 6360) - this.save.time % 4320) / 60)} hours.)`);
      });
      return true;
    }
    { const v = p.dir, late = !!this.coop; let ok = false; void this.runScript(async () => { ok = true; await this.warp(w.to, w.tx, w.ty, w.face); }, 'free').then(() => { if (late && !ok) { p.px -= DX[v] * 6; p.py -= DY[v] * 6; } }); } return true;
  }

  /** F / LB: a jump in the direction you're heading: onto benches and cars, over hedges (hold run), from roof to roof, or down to the street */
  jumpQueued = false; padSeen = false;
  /** where a jump from this roof would land (the ring you see) */
  landing: { x: number; y: number; z: number; hurt: boolean } | null = null;
  lowG() { return !!HOOKS.lowG?.(this); }
  jump() { jump(this); }
  /** off a roof and onto the street: a hard landing, and it costs you if it was high */
  landed(dmg: number) {
    const p = this.player as any; this.shakeT = dmg ? 0.4 : 0.12; if (!dmg) return;
    const f = this.save.party[0]; f.hp = Math.max(1, f.hp - dmg); sfx.play('hit'); this.flash = 0.5; this.wait(0.08).then(() => this.flash = 0); p.crumple = 0.9; this.ui.toast([`-${dmg} HP. YOUR KNEES FILED A COMPLAINT`, `-${dmg} HP. GRAVITY: 1, MARS: 0`, `-${dmg} HP. A PIGEON SAW EVERYTHING`][dmg % 3]);
  }
  checkPerchForce() { const p = this.player, w = this.world; for (const d of ['down', 'left', 'right', 'up'] as Dir[]) { const nx = p.x + DX[d], ny = p.y + DY[d]; if (!w.blocked(nx, ny, p)) { p.x = nx; p.y = ny; p.px = nx * T; p.py = ny * T; return; } } }
  /** off the perch if what you stand on is gone (car driven away, bin knocked over) */
  checkPerch() {
    const p = this.player, w = this.world;
    if (!p.z || p.moving || w.perchAt(p.x, p.y) > 0 || topAt(w, p.px + 8, p.py + 8.5) > 0) return;   // (what counts is what's under his feet, not the tile he's nearest to: on the rim of a bush he used to fall into it)
    p.z = 0; p.zFrom = 0;
    if (w.solid[p.y * w.w + p.x] || w.blocked(p.x, p.y, p)) for (const d of ['down', 'left', 'right', 'up'] as Dir[]) { const nx = p.x + DX[d], ny = p.y + DY[d]; if (!w.blocked(nx, ny, p)) { p.x = nx; p.y = ny; p.px = nx * T; p.py = ny * T; break; } }
  }

  /** is something right in front of an AI rider? (traffic cars, parked cars, people) */
  hitCdT = -9;
  /** something with wheels ran into you: you both shake for a second and it costs you 10% of the HP you have left */
  vehicleHit(src: any, speed: number, dx: number, dy: number) {
    const p = this.player as any, W = this.world; src.shakeT = 1;
    if (this.clock - this.hitCdT < 1.6 || p.hidden || p.flying || (p.z || 0) > 0.6 || p.jumpT > 0 || (this as any).digging) return;
    { const F = (this as any).form?.id; if (F === 'golem' || F === 'bear') { this.hitCdT = this.clock; sfx.play('hit'); sfx.play('bump'); this.shakeT = 0.3; src.speed = 0; if ('v' in src) src.v = 0; src.stun = 2; this.ui.toast(F === 'golem' ? 'THE CAR HIT YOU. POOR CAR' : 'THE CAR HIT A BEAR. IT\'S THINKING ABOUT THAT'); return; } }
    this.hitCdT = this.clock; const f = this.save.party[0], hard = Math.min(1, Math.max(0, (speed - 14) / 80)), dmg = Math.max(0, Math.min(f.hp - 1, Math.max(1, Math.round(statOf(f, 'hp') * (0.05 + 0.13 * hard))))); f.hp -= dmg;
    p.shakeT = 1; this.shakeT = Math.max(this.shakeT, 0.35); sfx.play('bump'); sfx.play('hit'); HOOKS.seatOff?.(this);
    // off your feet: the faster it was, the further you fly and the longer you stay down
    { const A = Math.atan2(dy, dx), side = Math.sin(A) * -(p.px + 8 - (src.x + (src.w || 0) / 2)) + Math.cos(A) * (p.py + 8.5 - (src.y + (src.h || 0) / 2)) >= 0 ? 1 : -1; let best = { d: 0, a: A }; for (const o of [0.35, 0.8, 1.3, 1.57, 0, -0.35, -0.8, -1.3, -1.57]) { const a = A + o * side; let d = 0; for (let k = 2; k <= 14 + 26 * hard; k += 2) { if (inside(this, p.px + 8 + Math.cos(a) * k, p.py + 8.5 + Math.sin(a) * k) & ~4) break; d = k; } const X = p.px + 8 + Math.cos(a) * d, Y = p.py + 8.5 + Math.sin(a) * d; if (d > best.d + 3 && !inside(this, X, Y) && !W.warpTiles.has(Math.floor(X / T) + ',' + Math.floor(Y / T))) best = { d, a }; }
      turn(p, A + Math.PI); p.gait = ''; p.rollT = 0; p.punchT = 0; p.emote = null; p.downT = 0.85 + 0.75 * hard; if (best.d > 3) glide(this, p.px + Math.cos(best.a) * best.d, p.py + Math.sin(best.a) * best.d, 0, 0.32 + best.d * 0.004, 0.35 + 0.7 * hard, () => sfx.play('land')); }
    const arman = src.tag === 'arman';
    this.ui.toast(`${arman ? 'DASH' : src.police ? 'A POLICE CAR' : 'A CAR'} HIT YOU: -${dmg} HP`);
    this.ui.bark(arman ? 'Dash' : 'Driver', (arman ? ['Bro! BRO! The sauce!', 'Sorry bro! Johnny pays for the bandage. Probably.', 'I have right of way! I have brisket!'] : ['Look where you\'re going, pal!', 'My bumper! Do you know what a bumper costs?!', 'Are you blind or are you a tourist?!', 'I have a green light! ...I HAD a green light!'])[Math.floor(Math.random() * (arman ? 3 : 4))]);
    void speed;
  }
  aiYield(v: Vehicle, dt = 1 / 60): boolean {
    const a = v.ai; if (!a || (a.wait && a.wait > 0)) return false;
    const p = a.pts[a.i]; const ang = p ? Math.atan2(p.y - v.y, p.x - v.x) : v.ang;
    { const tr = this.world.traffic, ax = Math.abs(Math.cos(ang)) > 0.7 ? 'h' : 'v'; for (const j of tr.junctions) { const r = j.rect, X = v.x + Math.cos(ang) * 24, Y = v.y + Math.sin(ang) * 24, on = (x: number, y: number) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h; if (on(X, Y) && !on(v.x, v.y) && !on(v.x + Math.cos(ang) * 8, v.y + Math.sin(ang) * 8) && tr.light(j, ax as any) !== 'g') return true; } }   // Dash stops at red too
    const c = Math.cos(ang), s = Math.sin(ang), pts = [12, 18, 24, 30].map(d => ({ x: v.x + c * d, y: v.y + s * d }));
    (v as any).yieldTo = null;
    for (const car of this.world.activeCars()) {
      if (car.stopT > 2) continue;   // it's waiting for you: go
      if (pts.some(q => q.x > car.x - 3 && q.x < car.x + car.w + 3 && q.y > car.y - 3 && q.y < car.y + car.h + 3)) { (v as any).yieldTo = car.id; return true; }
    }
    for (const o of this.world.vehicles) if (o !== v && pts.some(q => touchesBody(o, q.x, q.y, 3))) return true;
    for (const e of this.world.mates) if (!e.hidden && pts.some(q => Math.hypot(q.x - (e.px + 8), q.y - (e.py + 8)) < 8)) return true;
    for (const e of this.world.ents) if (!e.hidden && pts.some(q => Math.hypot(q.x - (e.px + 8), q.y - (e.py + 8)) < 8)) return true;
    // you: he needs a moment to notice you stepping out
    const me = !this.player.hidden && !this.drive && pts.some(q => Math.hypot(q.x - (this.player.px + 8), q.y - (this.player.py + 8)) < 8); (v as any).seeT = me ? ((v as any).seeT || 0) + dt : 0;
    return me && ((v as any).seeT > 0.2 || v.speed < 22);
  }
  // ---------------- vehicles ----------------
  async tryVehicle(v: Vehicle) {
    HOOKS.formOff?.(this);
    if (!v.stolen) {
      const special = HOOKS.beforeSteal ? await HOOKS.beforeSteal(this, v) : undefined;
      if (special === false) return;
      if (special !== true) {
        const i = await this.ask(`Steal the ${label(v)}?`, ['HOTWIRE IT', 'LEAVE IT'], undefined, 1);
        if (i) return;
        const p = this.player;
        const seen = this.world.ents.filter(e => !e.hidden && !e.id.startsWith('cop') && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 6).length;
        const cop = this.world.ents.some(e => !e.hidden && (e.id.startsWith('cop') || e.def?.look === 'cop') && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 8);
        await this.say(v.kind === 'car' ? '(Elbow, window, two wires under the wheel... the engine coughs awake.)' : '(You kick off the ignition cover and touch two wires together. It purrs like it missed you.)');
        let heat = v.police ? 2 : 0; if (seen) heat += 1; if (cop) heat += 1;
        if (heat) { if (seen) await this.say(seen > 1 ? '(Somebody is already on the phone. Daybreak neighbors: faster than any alarm.)' : '(Somebody saw you. And they have a phone.)'); this.addWanted(heat); }
        this.set('stoleCount', (this.flag('stoleCount') || 0) + 1);
      }
    }
    this.enterVehicle(v);
    if (!this.flag('driveTut') || !this.flag('driveTut2')) await this.driveTutorial();
  }
  async driveTutorial() {
    if (this.flag('driveTut') && !this.flag('driveTut2')) { this.set('driveTut2'); await this.say('(Driving is new: point where you want to go and the car steers there. Hold {brake} to brake, and point behind you while braking to reverse. The old steering is in the menu, under Settings.)'); return; }
    this.set('driveTut'); this.set('driveTut2');
    await this.say(this.driveMode === 'easy'
      ? '(DRIVING: point {move} where you want to go and the car steers there. Hold {brake} to brake, and point behind you while braking to reverse. {use} gets you out when you\'re slow. {horn} is the horn.)'
      : '(DRIVING, CLASSIC: up is gas, down is brake and reverse, left and right steer. Hold {brake} for the handbrake. {use} gets you out when you\'re slow. {horn} is the horn.)');
    await this.say('(You can drive from one area to the next, the same roads you walk. There\'s another way to steer in the menu, under Settings.)');
  }
  enterVehicle(v: Vehicle) {
    if (this.coop) this.coop.took(v); sfx.play('door');
    v.stolen = true; v.rider = v.kind === 'car' ? null : this.playerLook(); v.speed = 0;
    this.drive = v; this.player.hidden = true; this.player.moving = false; this.player.z = 0; this.player.zFrom = 0;
  }
  exitVehicle() {
    const v = this.drive!; const p = this.player;
    sfx.play('door', 0.8); v.speed = 0; v.rider = null; this.drive = null; // stop counting as "driven" before testing tiles
    const at = this.spot(v.x, v.y, 2), best = at && { x: at[0], y: at[1] };
    if (!best) { this.drive = v; v.rider = v.kind === 'car' ? null : this.playerLook(); this.ui.toast('NO ROOM TO GET OUT'); return; }
    p.x = best.x; p.y = best.y; p.px = p.x * T; p.py = p.y * T; p.hidden = false; p.moving = false;
    this.coop?.left_(v); this.placeFollower();
    if (HOOKS.onPark) { const h = HOOKS.onPark(this, v); if (h) this.runScript(h, 'must'); }
  }
  /** What a vehicle at (x,y) facing ang would hit */
  /** How deep a vehicle at (x, y, ang) is pushed into walls / other vehicles / traffic (sum over its outline, px),
   *  and what it hit. Checked both ways: our corners inside them and their corners inside us. */
  vehPen(v: Vehicle, x: number, y: number, ang: number, pad = 0.5) {
    const r = this.penIn(this.world, v, x, y, ang, pad); for (const n of this.around(x, y)) { const q = this.penIn(n.w, v, x - n.dx * T, y - n.dy * T, ang, pad); r.wall += q.wall; r.veh += q.veh; r.car += q.car; r.total += q.total; r.hitV = r.hitV || q.hitV; r.hitC = r.hitC || q.hitC; } return r;
  }
  /** the areas next door that something this close to the border could touch */
  private around(x: number, y: number) { const w = this.world, m = 48; if (!(w as any).beyond || (x > m && y > m && x < w.w * T - m && y < w.h * T - m)) return []; return near(this).filter(n => x > n.dx * T - m && y > n.dy * T - m && x < (n.dx + n.w.w) * T + m && y < (n.dy + n.w.h) * T + m); }
  private penIn(W: World, v: Vehicle, x: number, y: number, ang: number, pad: number) {
    const pts = outline(v, x, y, ang, pad), me = { ...v, x, y, ang } as Vehicle;
    let wall = 0, veh = 0, car = 0, hitV: Vehicle | null = null, hitC: any = null;
    const hard = (tx: number, ty: number) => { if (tx < 0 || ty < 0 || tx >= W.w || ty >= W.h) return false; return !!W.full[ty * W.w + tx] || W.def.ground[ty][tx] === 'X'; };
    for (const q of pts) {
      const tx = Math.floor(q.x / T), ty = Math.floor(q.y / T);
      if (tx < 0 || ty < 0 || tx >= W.w || ty >= W.h) continue;
      if (hard(tx, ty)) {
        // depth = distance to the nearest edge that opens onto free ground (so pushing out always lowers it)
        let d = 2 * T;
        if (!hard(tx - 1, ty)) d = Math.min(d, q.x - tx * T); if (!hard(tx + 1, ty)) d = Math.min(d, (tx + 1) * T - q.x);
        if (!hard(tx, ty - 1)) d = Math.min(d, q.y - ty * T); if (!hard(tx, ty + 1)) d = Math.min(d, (ty + 1) * T - q.y);
        wall += 0.5 + d;
      }
    }
    const depthIn = (o: Vehicle, px: number, py: number) => { const { l, w } = dims(o), dx = px - o.x, dy = py - o.y, c = Math.cos(o.ang), sn = Math.sin(o.ang), a = Math.abs(dx * c + dy * sn), b = Math.abs(-dx * sn + dy * c); return a <= l && b <= w ? 0.5 + Math.min(l - a, w - b) : 0; };
    // props by their real outline: both our edge inside them and their corners inside us
    for (const q of W.shapes) {
      if (q.soft || q.x0 > x + 24 || q.x1 < x - 24 || q.y0 > y + 24 || q.y1 < y - 24) continue;
      const mx = (q.x0 + q.x1) / 2, my = (q.y0 + q.y1) / 2;
      for (const p of pts) if (p.x > q.x0 && p.x < q.x1 && p.y > q.y0 && p.y < q.y1) wall += 0.5 + Math.min(p.x - q.x0, q.x1 - p.x, p.y - q.y0, q.y1 - p.y);
      for (const [px, py] of [[q.x0, q.y0], [q.x1, q.y0], [q.x0, q.y1], [q.x1, q.y1], [mx, q.y0], [mx, q.y1], [q.x0, my], [q.x1, my], [mx, my]]) wall += depthIn(me, px, py);
    }
    for (const o of W.vehicles) {
      if (o === v) continue;
      if (Math.abs(o.x - x) > 40 || Math.abs(o.y - y) > 40) continue;
      let d = 0; for (const q of pts) d += depthIn(o, q.x, q.y); for (const q of outline(o, o.x, o.y, o.ang, 0.5)) d += depthIn(me, q.x, q.y);
      if (d > veh) hitV = o; veh += d;
    }
    for (const c of W.activeCars()) {
      const cx = c.x + c.w / 2, cy = c.y + c.h / 2; if (Math.abs(cx - x) > 40 || Math.abs(cy - y) > 40) continue;
      const r = { x: c.x + 0.5, y: c.y + 0.5, w: c.w - 1, h: c.h - 1 };
      let d = 0; for (const q of pts) if (q.x >= r.x && q.x < r.x + r.w && q.y >= r.y && q.y < r.y + r.h) d += 0.5 + Math.min(q.x - r.x, r.x + r.w - q.x, q.y - r.y, r.y + r.h - q.y);
      for (const [qx, qy] of [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h], [cx, r.y], [cx, r.y + r.h], [r.x, cy], [r.x + r.w, cy]]) d += depthIn(me, qx, qy);
      if (d > 0) hitC = c; car += d;
    }
    return { total: wall + veh + car, wall, veh, car, hitV, hitC };
  }
  vehHits(v: Vehicle, x: number, y: number, ang: number, rotating = false): { kind: string; ent?: Ent; veh?: Vehicle; car?: any } | null {
    const W = this.world;
    // a move is blocked if it pushes the vehicle deeper into anything; moving out of an overlap (a bike squeezed in a parking
    // row, a car a traffic car nosed into) is always allowed, but you can never drive *through* something.
    const now = this.vehPen(v, v.x, v.y, v.ang, 0.5), nxt = this.vehPen(v, x, y, ang, rotating ? 1.5 : 0.5);
    if (nxt.total > 0 && nxt.total >= now.total - 0.01) {
      if (nxt.wall > now.wall) return { kind: 'wall' };
      if (nxt.veh > now.veh) return { kind: 'veh', veh: nxt.hitV || undefined };
      if (nxt.car > now.car) return { kind: 'car', car: nxt.hitC };
      return { kind: nxt.wall ? 'wall' : nxt.veh ? 'veh' : 'car', veh: nxt.hitV || undefined, car: nxt.hitC };
    }
    if (rotating) return null;
    const pts = outline(v, x, y, ang, 0.5), inR = (q: { x: number; y: number }, r: { x: number; y: number; w: number; h: number }) => q.x >= r.x && q.x < r.x + r.w && q.y >= r.y && q.y < r.y + r.h;
    const startPts = outline(v, v.x, v.y, v.ang, 0.5);
    for (const [L, X, Y] of [[W.ents, 0, 0], ...this.around(x, y).map(n => [n.w.ents, n.dx * T, n.dy * T])] as [Ent[], number, number][]) for (const e of L) {
      if (e.hidden || (e as any).downT > 0) continue; const ex = e.px + X, ey = e.py + Y; if (Math.abs(ex + 8 - x) > 60 || Math.abs(ey + 8 - y) > 60) continue;
      const r = { x: ex + 3, y: ey + 3, w: 10, h: 10 };
      const hitNow = startPts.some(q => inR(q, r)) || insideVeh(v, ex + 8, ey + 8);
      if (!hitNow && (pts.some(q => inR(q, r)) || insideVeh({ ...v, x, y, ang } as Vehicle, ex + 8, ey + 8))) return { kind: 'ent', ent: e };
    }
    return null;
  }
  /** if a vehicle has ended up overlapping something (spawned that way, nudged by traffic), ease it out */
  depenetrate(v: Vehicle) {
    // in a friend's street the traffic is only a picture, and his picture of you is a moment old: a car waiting right behind that one must not push you down the road
    const pen = (x: number, y: number, a: number) => { const q = this.vehPen(v, x, y, a); return this.coop?.pics ? q.total - q.car : q.total; };
    let cur = pen(v.x, v.y, v.ang);
    for (let it = 0; it < 6 && cur > 0; it++) {
      let best = cur, bx = v.x, by = v.y, ba = v.ang;
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, x = v.x + Math.cos(a) * 1.5, y = v.y + Math.sin(a) * 1.5, q = pen(x, y, v.ang); if (q < best) { best = q; bx = x; by = y; ba = v.ang; } }
      for (const da of [-0.04, 0.04]) { const q = pen(v.x, v.y, v.ang + da); if (q < best) { best = q; bx = v.x; by = v.y; ba = v.ang + da; } }
      if (best >= cur) break;
      v.x = bx; v.y = by; v.ang = ba; cur = best;
    }
  }
  /** people on the pavement jump out of the way of a car coming at them */
  dive(v: Vehicle) {
    const W = this.world;
    if (Math.abs(v.speed) > 25) {
      const fx = Math.cos(v.ang) * Math.sign(v.speed), fy = Math.sin(v.ang) * Math.sign(v.speed);
      for (const e of W.ents) {
        if (e.hidden || e.moving || e.busy || !e.def) continue;
        const ex = e.px + 8 - v.x, ey = e.py + 8 - v.y, along = ex * fx + ey * fy, side = ex * -fy + ey * fx;
        if (along < 0 || along > 26 + Math.abs(v.speed) * 0.35 || Math.abs(side) > 14) continue;
        const sx = -fy * (side >= 0 ? 1 : -1), sy = fx * (side >= 0 ? 1 : -1);
        const dir: Dir = Math.abs(sx) > Math.abs(sy) ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up');
        const alt: Dir = OPP[dir];
        if (W.step(e, dir, 7) || W.step(e, alt, 7)) { e.jumpT = e.jumpDur = 0.3; e.jumpH = 0.6; e.bubble = '!'; e.bubbleT = 1.2; }
      }
    }
  }
  wedgeT = 0;
  updateDrive(dt: number) {
    const v = this.drive!, p = this.player, W = this.world;
    this.depenetrate(v);
    this.hitCool -= dt;
    const tile = W.tile(Math.floor(v.x / T), Math.floor(v.y / T));
    const mx = maxSpeed(v) * ((window as any).__radio?.air(this) === 'drive' ? 1.16 : 1) * ('.,"dn'.includes(tile) ? 0.55 : 1);
    // two control styles. EASY: point where you want to go. CLASSIC: up = gas, down = brake/reverse, left/right = steer.
    const iv = input.vec(), mag = Math.hypot(iv.x, iv.y);
    let gas = 0, steer = 0, brake = input.isHeld('b');
    if (this.driveMode === 'classic') { gas = -iv.y; steer = iv.x; }
    else if (mag > 0.3) {
      const tgt = Math.atan2(iv.y, iv.x), fwd = angleWrap(tgt - v.ang), back = angleWrap(tgt - v.ang - Math.PI);
      // the stick inside the ~100 degree cone behind the car means "go backwards": brake first, then reverse,
      // steering so the rear of the car follows the stick. Pointing sideways turns the car around instead.
      const behind = Math.abs(fwd) > 2.25 || (v.speed < -2 && Math.abs(fwd) > 1.6);
      if (behind) {
        if (v.speed > 6) gas = -1;
        else { gas = -Math.min(1, mag); steer = -clamp(back * 2, -1, 1); }
      } else { gas = Math.min(1, mag) * (Math.abs(fwd) > 1.4 ? 0.65 : 1); steer = clamp(fwd * 1.8, -1, 1); }
    }
    if (this.dizzyT > 0) steer += Math.sin(this.clock * 2.1) * 0.5 * Math.min(1, this.dizzyT / 6);
    const accel = v.kind === 'car' ? 118 : v.kind === 'bike' ? 140 : 85, REV = 44;
    if (brake) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), 330 * dt);
    else if (gas > 0.2) v.speed = v.speed < -1 ? Math.min(0, v.speed + 340 * dt) : Math.min(mx, v.speed + accel * gas * dt * (1 - 0.55 * (v.speed / mx) ** 2));
    else if (gas < -0.2) v.speed = v.speed > 4 ? v.speed - 300 * dt : Math.max(-REV, v.speed - 110 * dt);
    else v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), (38 + 0.35 * Math.abs(v.speed)) * dt);
    if (v.speed > mx) v.speed = Math.max(mx, v.speed - 220 * dt);
    // smooth steering: grip builds up with speed, a little less twitchy flat out, sharper on the handbrake
    this.steerS += (steer - this.steerS) * Math.min(1, dt * 12);
    const sp = Math.abs(v.speed);
    if (Math.abs(this.steerS) > 0.02 && sp > 1) {
      const grip = Math.min(1, sp / 38) * (1 - 0.25 * Math.min(1, sp / mx));
      const rate = (v.kind === 'car' ? 2.7 : 3.3) * grip * this.steerS * (v.speed < -1 ? -1 : 1) * (brake ? 1.35 : 1);
      const na = v.ang + rate * dt;
      if (!this.vehHits(v, v.x, v.y, na, true)) v.ang = na;
    }
    if (this.driveMode === 'classic' && Math.abs(steer) < 0.2 && sp > 30) {
      // gentle lane assist: only straightens you when you're already almost lined up with the street
      const snap = Math.round(v.ang / (Math.PI / 2)) * (Math.PI / 2), d = angleWrap(snap - v.ang);
      if (Math.abs(d) < 0.15) v.ang += Math.max(-0.8 * dt, Math.min(0.8 * dt, d));
    }
    const look = Math.max(0, v.speed) * 0.32;
    this.camLead.x += (Math.cos(v.ang) * look - this.camLead.x) * Math.min(1, dt * 2);
    this.camLead.y += (Math.sin(v.ang) * look - this.camLead.y) * Math.min(1, dt * 2);
    const dx = Math.cos(v.ang) * v.speed * dt, dy = Math.sin(v.ang) * v.speed * dt;
    // street exits: drive off the edge of the map
    const nb = box(v, v.x + dx, v.y + dy, v.ang, 1), MW = W.w * T, MH = W.h * T;
    const over = !!(W as any).beyond && outline(v, v.x + dx, v.y + dy, v.ang, 1).every(q => { const i = Math.floor(q.x / T), j = Math.floor(q.y / T); return (i >= 0 && j >= 0 && i < W.w && j < W.h) || !!(W as any).beyond(i, j); });   // the street goes on: near.ts
    const side = over ? null : nb.x < 0 ? 'left' : nb.x + nb.w > MW ? 'right' : nb.y < 0 ? 'up' : nb.y + nb.h > MH ? 'down' : null;
    // already hanging over the edge? moving back in is always fine
    const cb = box(v, v.x, v.y, v.ang, 1), out = (b: any) => over ? 0 : Math.max(0, -b.x) + Math.max(0, b.x + b.w - MW) + Math.max(0, -b.y) + Math.max(0, b.y + b.h - MH);
    // wedged against something with the stick held: shuffle the car round, the way you would with ten tiny turns
    if (mag > 0.3 && Math.abs(v.speed) < 9 && !brake) this.wedgeT += dt; else if (Math.abs(v.speed) > 16) this.wedgeT = 0;
    if (this.wedgeT > 0.8 && mag > 0.3 && this.driveMode !== 'classic') {
      const tgt = Math.atan2(iv.y, iv.x), d = angleWrap(tgt - v.ang), P = (x: number, y: number, a: number) => this.vehPen(v, x, y, a).total + out(box(v, x, y, a, 1)), now = P(v.x, v.y, v.ang), da = Math.sign(d) * Math.min(Math.abs(d), 1.5 * dt);
      if (P(v.x, v.y, v.ang + da) <= now + 0.001) { v.ang += da; if (Math.abs(d) < 0.3) this.wedgeT = 0.5; }
      else { let best = -9, bx = 0, by = 0; const s = 14 * dt; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, x = v.x + Math.cos(a) * s, y = v.y + Math.sin(a) * s; if (P(x, y, v.ang) > now + 0.001) continue; const q = Math.cos(a - tgt) + (P(x, y, v.ang + da * 3) <= now + 0.001 ? 2 : 0); if (q > best) { best = q; bx = x; by = y; } } if (best > -0.6) { v.x = bx; v.y = by; } }
    }
    if (side && !(out(cb) > 0 && out(nb) <= out(cb))) {
      const tx = Math.max(0, Math.min(W.w - 1, Math.floor(v.x / T))), ty = Math.max(0, Math.min(W.h - 1, Math.floor(v.y / T)));
      const w = W.def.warps.find(w => w.dir === side && !w.seam && !w.cond && !this.maps[w.to]?.indoor && (side === 'left' || side === 'right' ? w.y === ty && w.x === (side === 'left' ? 0 : W.w - 1) : w.x === tx && w.y === (side === 'up' ? 0 : W.h - 1))) || HOOKS.gate?.(this, side === 'left' ? 0 : side === 'right' ? W.w - 1 : tx, side === 'up' ? 0 : side === 'down' ? W.h - 1 : ty, side as Dir);
      if (w) { this.runScript(() => this.driveWarp(w), 'free'); return; }
      v.speed = 0; return;
    }
    let hit: { kind: string; ent?: Ent; veh?: Vehicle; car?: any } | null = null, hx: any = null, hy: any = null;
    // small sub-steps so fast cars can't skip through a thin obstacle or another car
    const nSub = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
    for (let k = 0; k < nSub; k++) {
      const sx = this.vehHits(v, v.x + dx / nSub, v.y, v.ang); if (!sx) v.x += dx / nSub; else { hx = sx; hit = sx; }
      const sy = this.vehHits(v, v.x, v.y + dy / nSub, v.ang); if (!sy) v.y += dy / nSub; else { hy = sy; hit = hit || sy; }
      if (hx && hy) break;
    }
    if (hit) {
      // what you hit reacts: parked vehicles get shoved, traffic stops and honks
      const push = Math.abs(v.speed) * 0.06 * Math.sign(v.speed);
      if (hit.veh && !hit.veh.ai && Math.abs(v.speed) > 18) {
        const o = hit.veh, ox = o.x, oy = o.y, oa = o.ang;
        o.x += Math.cos(v.ang) * push; o.y += Math.sin(v.ang) * push; o.ang += (Math.random() - 0.5) * 0.08 * Math.min(1, Math.abs(v.speed) / 60);
        const pen = this.vehPen(o, o.x, o.y, o.ang); if (pen.wall > 0 || pen.car > 0) { o.x = ox; o.y = oy; o.ang = oa; } else this.coop?.nudged(o);
      }
      if (hit.car && this.coop?.pics) this.coop.s.toHost({ k: 'honk', id: hit.car.id }); if (hit.car) { hit.car.stopT = Math.max(hit.car.stopT || 0, 1.5); hit.car.honkT = 1.6; }
      if (Math.abs(v.speed) > 25) sfx.play('bump');
      // slide along walls: lose the part of your speed that goes into the obstacle; bounce only off a head-on hit
      const into = hx && hy ? 1 : hx ? Math.abs(Math.cos(v.ang)) : Math.abs(Math.sin(v.ang)), impact = Math.abs(v.speed) * into;
      if (into > 0.8 && impact > 70) v.speed = -Math.sign(v.speed) * Math.min(14, impact * 0.12);
      else v.speed *= 1 - Math.min(0.9, into * 0.85 + dt * 2);
      (v as any).impact = impact; (v as any).impactT = 0.4;
      if (impact > 60) { this.shakeT = 0.18; if (hit.kind !== 'car') sfx.play(impact > 95 ? 'crash' : 'dent', Math.min(1, impact / 120)); }
      if (impact > 60 && this.hitCool <= 0) {
        this.hitCool = 1.2;
        if (hit.ent) { hit.ent.bubble = '!'; hit.ent.bubbleT = 1.4; if ((hit.ent.def as any)?.ped !== undefined) { if (this.coop?.pics) this.coop.bowl(hit.ent.id, v.ang, impact); else runOver(this, hit.ent, v.ang, impact); } this.addWanted(hit.ent.id.startsWith('cop') || hit.ent.def?.look === 'cop' ? 1 : 0.3); }
        else if (hit.kind === 'car' && hit.car) { sfx.play(impact > 85 ? 'crash' : 'dent', Math.min(1, impact / 120)); if (this.coop?.pics) this.coop.crash(hit.car.id, impact); else crash(this, hit.car, impact); }
      }
    }
    // bins, plants, café tables and fences get knocked flying instead of stopping the car
    if (Math.abs(v.speed) > 12) for (const q of outline(v, v.x, v.y, v.ang, 0.5)) {
      const tx = Math.floor(q.x / T), ty = Math.floor(q.y / T); if (tx < 0 || ty < 0 || tx >= W.w || ty >= W.h) continue;
      const k = ty * W.w + tx;
      if (W.soft[k] && !W.knocked.has(k)) { for (const q of W.shapeAt[k]) if (q.soft) for (const kk of q.tiles) { W.knocked.set(kk, v.ang); W.solid[kk] = 0; W.low[kk] = 0; W.perch[kk] = 0; } W.knocked.set(k, v.ang); W.solid[k] = 0; W.low[k] = 0; W.perch[k] = 0;   // it's lying in the gutter now: walk past it
        sfx.play('bump'); v.speed *= 0.88; this.shakeT = 0.1; }
    }
    // people on the pavement dive out of the way of a car coming at them
    if (!this.coop?.pics) this.dive(v);
    p.x = Math.max(0, Math.min(W.w - 1, Math.floor(v.x / T))); p.y = Math.max(0, Math.min(W.h - 1, Math.floor(v.y / T)));
    p.px = v.x - 8; p.py = v.y - 8; p.dir = dir4(v.ang); p.moving = false;
    // a stopped car next to a cop = you get pulled out
    if (Math.abs(v.speed) < 15) {
      const cop = W.ents.find(e => e.id.startsWith('cop') && !e.hidden && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 1);
      if (cop) { this.exitVehicle(); this.runScript(async () => { await this.say('Out of the car! Hands where I can see them!', 'Police'); await this.trainerEncounter(cop); }, 'must', cop); return; }
    }
    if ((v as any).impactT > 0) (v as any).impactT -= dt; else (v as any).impact = 0;
    if (HOOKS.driveTick) { const h = HOOKS.driveTick(this, v); if (h) this.runScript(h, 'must'); }
  }
  async driveWarp(w: { to: string; tx: number; ty: number; face: Dir }) {
    const v = this.drive!;
    if (this.coop) {
      const sp = v.speed; v.speed = 0; if (!await this.coop.leave(w.to, w.tx, w.ty, w.face)) { const back = sp < 0 ? 14 : -14; v.x += Math.cos(v.ang) * back; v.y += Math.sin(v.ang) * back; return; }
      await this.entered(); return;
    }
    await this.fadeTo(1);
    this.world.vehicles = this.world.vehicles.filter(o => o !== v);
    const prev = this.save.map;
    this.loadMap(w.to, w.tx, w.ty, w.face, true);
    const c = tc(w.tx, w.ty);
    v.ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[w.face];
    v.x = c.x + Math.cos(v.ang) * 10; v.y = c.y + Math.sin(v.ang) * 10;
    // never drop the car onto something solid
    for (let k = 0; k < 8 && this.vehHits(v, v.x, v.y, v.ang); k++) { v.x += Math.cos(v.ang) * 6; v.y += Math.sin(v.ang) * 6; }
    this.world.vehicles.push(v); this.drive = v; this.player.hidden = true;
    this.player.px = v.x - 8; this.player.py = v.y - 8;
    await this.fadeTo(0);
    if (prev !== w.to) this.ui.location(this.world.def.name);
    if (SCRIPTS.onEnter) await SCRIPTS.onEnter(this, null as any);
  }
  /** after a trip together: my car stands where the street begins, a little further in for every car that's already there */
  parkAt(v: Vehicle, x: number, y: number, face: Dir, i = 0) {
    const c = tc(x, y); v.ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[face]; v.speed = 0; let k = 10 + i * 36; const at = () => { v.x = c.x + Math.cos(v.ang) * k; v.y = c.y + Math.sin(v.ang) * k; }; at();
    const taken = () => this.world.vehicles.some(o => o !== v && Math.hypot(o.x - v.x, o.y - v.y) < 32) || !!this.vehHits(v, v.x, v.y, v.ang); for (let i = 0; i < 24 && taken(); i++) { k += 8; at(); }
    if (!this.world.vehicles.includes(v)) this.world.vehicles.push(v); this.drive = v; const p = this.player; p.hidden = true; p.px = v.x - 8; p.py = v.y - 8; p.x = Math.floor(v.x / T); p.y = Math.floor(v.y / T); this.coop?.took(v);
  }
  /** next to a friend in his car */
  ride(id: string) { this.riding = id; this.rideT = 0; this.player.hidden = true; this.player.moving = false; sfx.play('open'); this.ui.toast('{use}: GET OUT WHEN HE STOPS'); }
  private updateRide(dt: number) {
    let v = this.coop?.carOf(this.riding!); if (!v && !this.busy) { const n = this.coop?.carNear(this.riding!); if (n) { cross(this, n); v = this.coop!.carOf(this.riding!); } } const p = this.player; p.hidden = true; if (v) { this.rideT = 0; p.px = v.x - 8; p.py = v.y - 8; p.x = Math.max(0, Math.min(this.world.w - 1, Math.floor(v.x / T))); p.y = Math.max(0, Math.min(this.world.h - 1, Math.floor(v.y / T))); p.dir = dir4(v.ang); p.moving = false; } else if (!this.coop || this.coop.gone(this.riding!) || (this.rideT += dt) > (this.coop.others.get(this.riding!)?.here && this.coop.others.get(this.riding!)!.busy !== 'drive' ? 2.5 : 15)) {   // (his PC may still be loading the street)
      this.getOut(null); return; }
    if (this.busy || this.ui.active || this.fade > 0) return; if (input.hit('a')) { if (v && Math.abs(v.speed) < 35) this.getOut(v); else this.ui.toast('NOT WHILE IT\'S MOVING'); return; }
    if (input.hit('start')) this.runScript(() => this.startMenu()); else if (input.hit('map')) this.runScript(() => this.openMap()); else if (input.hit('inv')) this.runScript(() => this.openInventory());
  }
  /** where you stand when you get out at X, Y: the nearest free spot on this side of the wall or the fence */
  private spot(X: number, Y: number, R: number): number[] | null {
    const W = this.world, cx = Math.floor(X / T), cy = Math.floor(Y / T); let best: number[] | null = null, bd = 1e9; const shut = (x: number, y: number) => { for (let k = 1; k < 8; k++) { const qx = X + (x * T + 8 - X) * k / 8, qy = Y + (y * T + 8.5 - Y) * k / 8; if (W.full[Math.floor(qy / T) * W.w + Math.floor(qx / T)] || W.hitShapes(qx, qy, 1.5)) return true; } return false; };
    for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) { if (x < 0 || y < 0 || x >= W.w || y >= W.h || W.blocked(x, y, this.player) || W.warpTiles.has(x + ',' + y)) continue; const d = Math.hypot(x * T + 8 - X, y * T + 8 - Y) + (shut(x, y) ? 999 : 0); if (d < bd) { bd = d; best = [x, y]; } }
    return best;
  }
  getOut(v: Vehicle | null) {
    const p = this.player; this.riding = null; const best = this.spot(v ? v.x : p.px + 8, v ? v.y : p.py + 8.5, 4);
    if (best) { p.x = p.fx = best[0]; p.y = p.fy = best[1]; p.px = p.x * T; p.py = p.y * T; } p.hidden = false; p.moving = false; p.z = p.zFrom = 0;
  }
  updateWatch(dt: number) {
    const w = this.watch!;
    if (w.max > 0) w.t -= dt;
    const r = w.tick ? w.tick() : null;
    if (r === 'win') { this.watch = null; this.runScript(w.onWin, 'must'); return; }
    if (r) { this.watch = null; this.runScript(() => w.onFail(r), 'must'); return; }
    if (w.max > 0 && w.t <= 0) { this.watch = null; this.runScript(() => w.onFail('time'), 'must'); }
  }

  /** Next tile to head for on the CURRENT map, routing through doors, street exits and the bus */
  guideHop(t: Target): { x: number; y: number } | null {
    const cur = this.save.map;
    if (t.map === cur) return { x: t.x, y: t.y };
    // links between maps: every warp, plus the bus between the square and Panorama
    const links: { from: string; x: number; y: number; to: string }[] = [];
    for (const [id, m] of Object.entries(this.maps)) for (const w of m.warps) links.push({ from: id, x: w.x, y: w.y, to: w.to });
    if (!this.drive) for (const [id, to] of [['xaravgi', 'panorama'], ['panorama', 'xaravgi']]) { if (links.some(l => l.from === id && l.to === to)) continue; const b = (this.maps[id] as any).bus; if (b) links.push({ from: id, x: b.x, y: b.y, to }); }
    // BFS over maps from the target back to here
    const prev = new Map<string, string>([[cur, '']]); const q = [cur];
    while (q.length) { const m = q.shift()!; if (m === t.map) break; for (const l of links) if (l.from === m && !prev.has(l.to)) { prev.set(l.to, m); q.push(l.to); } }
    if (!prev.has(t.map)) return null;
    let step = t.map; while (prev.get(step) !== cur) step = prev.get(step)!;
    const exits = links.filter(l => l.from === cur && l.to === step);
    if (!exits.length) return null;
    const p = this.player;
    exits.sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.y - p.y) - Math.abs(b.x - p.x) - Math.abs(b.y - p.y));
    return exits[0];
  }
  /** The tile the guide points at on this map (a door, a street exit, or the person/thing itself) */
  guideTile(): { x: number; y: number } | null {
    const ov = this.guideOverride ? this.guideOverride() : null;
    if (ov) { (this as any).__lastTarget = { map: this.save.map, ...ov }; return ov; }
    const job = HOOKS.jobTarget ? HOOKS.jobTarget(this) : null;
    let wp = this.flag('wp') as { map: string; x: number; y: number; label: string } | null;
    { const q = wp as any; if (q?.giver && !((this.clock * 2 | 0) % 2)) { const at = HOOKS.findSpot?.(this, q.giver), e = this.world.ents.find(z => z.id === q.giver && !z.hidden), o = e ? { map: this.save.map, x: e.x, y: e.y } : at && at.m !== this.save.map ? this.outdoorOf(at.m, at.x, at.y) : null; if (o) Object.assign(q, o); } }   // he doesn't wait at one spot all day
    if (wp && wp.map === this.save.map && Math.abs(wp.x - this.player.x) + Math.abs(wp.y - this.player.y) <= 2) { this.set('wp', null); this.ui.toast('ARRIVED: ' + wp.label.toUpperCase()); sfx.play('select'); wp = null; }
    const pal = !this.chase && !wp && !this.flag('trackOff') ? this.coop?.palTarget() : null;   // a friend is racing, tailing or chasing somebody: that's where the arrow goes for all of us
    const t = this.chase ? { map: this.save.map, x: this.chase.ent.x, y: this.chase.ent.y } : wp ? { map: wp.map, x: wp.x, y: wp.y } : (this.flag('trackOff') ? null : pal || job || (this.flag('noStoryGuide') ? null : questTarget(this)));
    (this as any).__lastTarget = t; if (!t) return null;
    let hop = this.guideHop(t); if (!hop) return null;
    // a person who wanders: follow them, not the spot where they started
    if (t.map === this.save.map && !this.world.ents.some(e => !e.hidden && e.x === t.x && e.y === t.y)) { const e = this.world.ents.find(e => !e.hidden && e.def && e.def.x === t.x && e.def.y === t.y); if (e) hop = { x: e.x, y: e.y }; }
    return hop;
  }
  /** getting close to a street that leads to another area: a sign floats over it saying where it goes */
  drawExits(hi: Hi) {
    const ex = ((this.world.def as any).exits || []) as { name: string; side: string; x0: number; y0: number; x1: number; y1: number; cx: number; cy: number }[];
    if (!ex.length) return;
    const px = this.drive ? this.drive.x / T - 0.5 : this.player.x, py = this.drive ? this.drive.y / T - 0.5 : this.player.y;
    const air = ((this as any).flyH || 0) > 4, R = this.drive || air ? 9 : 6, near = air ? (['L', 'R', 'T', 'B'] as const).map(s => HOOKS.skyExit?.(this, s)) : [];
    for (const e0 of ex) {
      if (air && !near.includes(e0)) continue;   // in the air every part of a side leads out: the sign comes along with you
      const along = e0.side === 'L' || e0.side === 'R', e = !air ? e0 : along ? { ...e0, y0: 0, y1: this.world.h, cy: Math.max(4, Math.min(this.world.h - 5, py)) } : { ...e0, x0: 0, x1: this.world.w, cx: Math.max(4, Math.min(this.world.w - 5, px)) };
      const dx = Math.max(e.x0 - px, 0, px - e.x1), dy = Math.max(e.y0 - py, 0, py - e.y1), d = Math.hypot(dx, dy);
      if (d > R) continue;
      const a = Math.min(1, (R - d) / 2), pulse = Math.sin(this.clock * 4) * 1.2;
      const arrow = ({ L: '\u2190', R: '\u2192', T: '\u2191', B: '\u2193' } as Record<string, string>)[e.side];
      // stand the sign a couple of tiles inside the map so it's on screen
      const ix = e.side === 'L' ? 1.5 : e.side === 'R' ? this.world.w - 2.5 : e.cx, iy = e.side === 'T' ? 1.5 : e.side === 'B' ? this.world.h - 2.5 : e.cy;
      const q = this.pj(ix * T + 8, iy * T + 8, air ? ((this as any).flyH || 0) * 16 : 34);
      const ox = e.side === 'L' ? -pulse : e.side === 'R' ? pulse : 0, oy = e.side === 'T' ? -pulse : e.side === 'B' ? pulse : 0;
      const label = `${arrow}  TO ${e.name}`, w = Hi.width(label, 's', 800) + 14;
      const x = Math.max(w / 2 + 3, Math.min(LW - w / 2 - 3, q.x + ox)), y = Math.max(22, Math.min(LH - 30, q.y + oy));
      hi.vec(g => { g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 4; g.fillStyle = 'rgba(29,107,58,0.95)'; g.beginPath(); g.roundRect(x - w / 2, y - 5, w, 10, 1.4); g.fill();
        g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.7; g.beginPath(); g.roundRect(x - w / 2 + 1, y - 4, w - 2, 8, 0.8); g.stroke(); g.globalAlpha = 1; });
      hi.text(x, y - 3.4, label, `rgba(255,255,255,${a})`, 's', 'center', undefined, undefined, 800);
    }
  }
  /** "↑ CLIMB" over a nearby ladder, "↓ CLIMB DOWN" at the top; on peyote, the spirits mark every ladder and stash */
  drawRoofHints(hi: Hi) {
    const p = this.player, w = this.world.def, pey = this.drugT.pey > 0 || (this as any).form?.id === 'hawk', cur = p.z || 0;
    const tag = (x: number, y: number, h: number, text: string, bg: string, fg: string) => {
      const q = this.pj(x * T + 8, y * T + 9, h); if (q.x < -20 || q.x > LW + 20 || q.y < -8 || q.y > LH + 8) return;
      const tw = Hi.width(text, 'xs', 800) + 7;
      pill(hi, q.x - tw / 2 - 1, q.y - 3.4, tw + 2, 7, bg);
      hi.text(q.x, q.y - 2.4, text, fg, 'xs', 'center', undefined, undefined, 800);
    };
    const toPx = 16 / 1.5;
    for (const l of w.ladders || []) {
      if (!cur && !this.climb && Math.abs(l.x - p.x) + Math.abs(l.y - p.y) <= 3) tag(l.x, l.y, 30, l.x === p.x && l.y === p.y ? '\u2191 CLIMB' : 'LADDER', 'rgba(216,168,48,0.92)', '#1a1206');
      else if (cur > 2.5 && !this.climb && l.x === p.x && l.y - 1 === p.y) tag(l.x, l.y - 1, l.h * toPx + 30, '\u2193 CLIMB DOWN', 'rgba(216,168,48,0.92)', '#1a1206');
      else if (pey) tag(l.x, l.y, 30 + Math.sin(this.clock * 3) * 2, 'LADDER', 'rgba(210,140,60,0.85)', '#1e1008');
    }
    if (pey) for (const l of w.loot || []) if (this.lootNow(l)) tag(l.x, l.y, l.h * toPx + 26 + Math.sin(this.clock * 3 + l.x) * 2, '\u2726 STASH', 'rgba(210,140,60,0.9)', '#1e1008');
  }
  showNames = (() => { try { return localStorage.getItem('xaravgi-names') !== '0'; } catch { return true; } })();
  /** small name tags over people near Marmito: story characters within ~8 tiles, passers-by only up close */
  drawNames(hi: Hi) {
    if (HOOKS.vehLabel) for (const v of this.world.vehicles) {
      const t = HOOKS.vehLabel(this, v); if (!t || v === this.drive) continue;
      const q = this.pj(v.x, v.y, 26); if (q.x < -30 || q.x > LW + 30 || q.y < -8 || q.y > LH) continue;
      const w = Hi.width(t, 'xs', 800) + 8;
      pill(hi, q.x - w / 2 - 1, q.y - 3.4, w + 2, 7, 'rgba(100,185,198,0.95)');
      hi.text(q.x, q.y - 2.4, t, '#06222c', 'xs', 'center', undefined, undefined, 800);
    }
    for (const v of this.world.vehicles) {
      if (v.tag !== 'arman' || !v.rider) continue;
      const d = Math.hypot(v.x - this.player.px - 8, v.y - this.player.py - 8) / T; if (d > 8) continue;
      const a = Math.min(1, (8 - d) / 1.5), q = this.pj(v.x, v.y, 30), label = this.drugT.lsd > 0 ? ((this as any).badK > 0.4 ? 'The Rider With No Face' : 'The Patron Saint of Brisket') : 'Dash', w = Hi.width(label, 'xs', 700) + 6;
      nameTag(hi, q.x, q.y - 2.3, label, a, true); void w;
    }
    const p = this.player, givers: string[] = HOOKS.giverIds ? HOOKS.giverIds(this) : [];
    const fol = this.follower ? [this.follower] : [];
    if (this.coop) for (const o of this.coop.others.values()) if (o.here && (!o.b.hidden || o.busy === 'drive') && !this.coop.fights.inside(o.id) && this.riding !== o.id) { const q = this.pj(o.b.px + 8, o.b.py + 9, 26 + (o.b.z || 0) * T); if (q.x > -20 && q.x < LW + 20 && q.y > 0 && q.y < LH) mateTag(hi, q.x, q.y - 8, o.name, o.busy); }
    for (const e of [...this.world.ents, ...fol]) {
      const name = e.def?.name || (e === this.follower ? (this.walker()?.name || '') : '');
      if (e.hidden || !name || e === p) continue;
      const d = Math.hypot(e.px - p.px, e.py - p.py) / T, ped = !!(e.def as any)?.roam;
      const far = ped ? 3.5 : 8; if (d > far) continue;
      const a = Math.min(1, (far - d) / 1.5);
      const q = this.pj(e.px + 8, e.py + 9, 24 + (e.z || 0) * T);
      const y = q.y - (givers.includes(e.id) ? 18 : 6);
      if (q.x < -20 || q.x > LW + 20 || y < -6 || y > LH) continue;
      const nl = (this as any).badK > 0.4 ? BAD_NAMES : this.drugT.lsd > 0 ? LSD_NAMES : LOVE_NAMES, nm = (this.drugT.lsd > 0 || this.drugT.mdma > 0) && e.id !== 'hatman' ? nl[(e.id.length * 7 + e.id.charCodeAt(0) + e.id.charCodeAt(e.id.length - 1)) % nl.length] : name;
      const label = nm.length > 18 ? nm.slice(0, 17) + '…' : nm, w = Hi.width(label, 'xs', 700) + 6;
      nameTag(hi, q.x, y - 2.3, label, a, !ped); void w;
    }
  }
  drawGuide(g: CanvasRenderingContext2D, hi: Hi, cx: number, cy: number) {
    const givers: string[] = HOOKS.giverIds ? HOOKS.giverIds(this) : [];
    for (const e of this.world.ents) {
      if (e.hidden || !givers.includes(e.id)) continue;
      const q = this.pj(e.px + 8, e.py + 9, 30), x = q.x, y = q.y + Math.sin(this.clock * 4 + e.x) * 1.2;
      if (x < -10 || y < -10 || x > LW + 10 || y > LH + 10) continue;
      g.save(); g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 3; g.fillStyle = '#4cc9f0';
      g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); g.restore();
      g.fillStyle = '#0b2a36'; g.fillRect(x - 0.6, y - 2.6, 1.2, 3.2); g.fillRect(x - 0.6, y + 1.3, 1.2, 1.2);
    }
    const hop = this.guideTile(); if (!hop) return;
    const hq = this.pj(hop.x * T + 8, hop.y * T + 9, 0); let px = hq.x, py = hq.y - 6;
    // far away (or behind the camera, where a projected point comes out mirrored): the way there from where you stand
    { const me = this.drive || { x: this.player.px + 8, y: this.player.py + 9 }, X = hop.x * T + 8 - me.x, Y = hop.y * T + 9 - me.y, l = Math.hypot(X, Y); if (this.r3d && l > 110) { const a = this.pj(me.x, me.y, 0), b = this.pj(me.x + X / l * 40, me.y + Y / l * 40, 0), k = Math.hypot(b.x - a.x, b.y - a.y) || 1; if (hq.z > 1 || (hq.x - a.x) * (b.x - a.x) + (hq.y - a.y) * (b.y - a.y) < 0 || px < 6 || px > LW - 6 || py < 10 || py > LH - 18) { px = a.x + (b.x - a.x) / k * 900; py = a.y + (b.y - a.y) / k * 900; } } }
    const onScreen = px > 6 && px < LW - 6 && py > 10 && py < LH - 18;
    const pulse = 0.5 + 0.5 * Math.sin(this.clock * 5);
    if (onScreen) {
      // ground ring + bouncing pin over the target
      const by = py - 21 + Math.sin(this.clock * 5) * 1.6;
      g.save();
      g.strokeStyle = `rgba(255,122,31,${0.35 + 0.4 * pulse})`; g.lineWidth = 1.1;
      g.beginPath(); g.ellipse(px, py + 6, 6 + pulse * 1.5, 2.6 + pulse * 0.6, 0, 0, Math.PI * 2); g.stroke();
      g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 4; g.shadowOffsetY = 1;
      g.fillStyle = '#ff7a1f';
      g.beginPath(); g.moveTo(px, by - 4.6); g.lineTo(px + 4, by); g.lineTo(px, by + 6.6); g.lineTo(px - 4, by); g.closePath(); g.fill();
      g.shadowColor = 'transparent';
      g.fillStyle = '#180a02'; g.beginPath(); g.moveTo(px, by - 1.9); g.lineTo(px + 1.6, by); g.lineTo(px, by + 2.2); g.lineTo(px - 1.6, by); g.closePath(); g.fill();
      g.restore();
      return;
    }
    // off screen: a glowing chevron on the edge of the screen pointing the way
    const ox = LW / 2, oy = LH / 2, dx = px - ox, dy = py - oy;
    const k = Math.min((LW / 2 - 64) / Math.abs(dx || 1e-6), (dy < 0 ? LH / 2 - 48 : LH / 2 - 62) / Math.abs(dy || 1e-6));   // kept clear of the HUD corners
    const ax = ox + dx * k, ay = oy + dy * k, a = Math.atan2(dy, dx);
    g.save(); g.translate(ax, ay); g.rotate(a);
    g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 5; g.shadowOffsetY = 1;
    g.beginPath(); g.arc(0, 0, 7.5, 0, Math.PI * 2); g.fillStyle = 'rgba(14,16,26,0.78)'; g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#ff7a1f'; g.beginPath(); g.moveTo(4.8 + pulse, 0); g.lineTo(-2.6 + pulse, -4.4); g.lineTo(-0.8 + pulse, 0); g.lineTo(-2.6 + pulse, 4.4); g.closePath(); g.fill();
    g.restore();
  }

  /** At 2+ stars, police on foot hunt you down outdoors */
  /** First step of a shortest path (BFS on the tile grid, limited radius) */
  pathStep(sx: number, sy: number, tx: number, ty: number, self: Ent, R = 14): Dir | null {
    const w = this.world;
    const x0 = Math.max(0, Math.min(sx, tx) - R), y0 = Math.max(0, Math.min(sy, ty) - R);
    const x1 = Math.min(w.w - 1, Math.max(sx, tx) + R), y1 = Math.min(w.h - 1, Math.max(sy, ty) + R);
    const W = x1 - x0 + 1, H = y1 - y0 + 1;
    const prev = new Int32Array(W * H).fill(-1);
    const idx = (x: number, y: number) => (y - y0) * W + (x - x0);
    const q = [tx, ty]; prev[idx(tx, ty)] = idx(tx, ty);
    const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i = 0; i < q.length; i += 2) {
      const x = q[i], y = q[i + 1];
      for (const [ax, ay] of dirs) {
        const nx = x + ax, ny = y + ay;
        if (nx < x0 || ny < y0 || nx > x1 || ny > y1) continue;
        const k = idx(nx, ny); if (prev[k] >= 0) continue;
        if (nx === sx && ny === sy) { const ddx = x - sx, ddy = y - sy; return ddx > 0 ? 'right' : ddx < 0 ? 'left' : ddy > 0 ? 'down' : 'up'; }
        if (w.edgeBlocked(nx, ny, ax > 0 ? 'left' : ax < 0 ? 'right' : ay > 0 ? 'up' : 'down')) continue;
        if (w.blocked(nx, ny, self) && !(w.entAt(nx, ny) && ((w.entAt(nx, ny)!.def as any)?.roam || (w.entAt(nx, ny) as any).walk) && !w.solid[ny * w.w + nx])) continue;
        prev[k] = idx(x, y); q.push(nx, ny);
      }
    }
    return R < 200 ? this.pathStep(sx, sy, tx, ty, self, 200) : null;   // a longer way round (the far gate of a fence): look at the whole map
  }

  sees(e: Ent, range: number) {
    if (this.hiding) return false;
    const p = this.player;
    for (let i = 1; i <= range; i++) {
      const x = e.x + DX[e.dir] * i, y = e.y + DY[e.dir] * i;
      if (x === p.x && y === p.y) return true;
      if (this.world.blocked(x, y, e)) return false;
    }
    return false;
  }

  onStep() {
    const p = this.player;
    const enc = this.world.def.encounters;
    if (enc && !((p.z || 0) > 2.5) && this.world.tile(p.x, p.y) === '"' && Math.random() < enc.rate * (rank(this) >= 2 ? 0.5 : 1)) {
      const r = Math.random(), n = r < 0.55 ? 1 : r < 0.88 ? 2 : 3;
      const team: [string, number][] = [];
      for (let i = 0; i < n; i++) { const [arch, lo, hi] = pick(this.night ? enc.night : enc.day); team.push([arch, ri(lo, hi)]); }
      this.runScript(async () => { await this.startBattle(team); });
    }
  }

  /** what the action button would do right now: who or what it is, where to put the little button, and the deed itself */
  findAct(): Act | null {
    const p = this.player, a = facing(p), cx = p.px + 8, cy = p.py + 8.5, c = Math.cos(a), s = Math.sin(a), up = (p.z || 0) > 2.5;
    // somebody close by, roughly in front of you
    if (!up) {
      let best: Ent | null = null, bd = 1e9; for (const e of this.world.ents) { if (e.hidden || (e.z || 0) > 2.5) continue; const dx = e.px + 8 - cx, dy = e.py + 8.5 - cy, d = Math.hypot(dx, dy); if (d > 25) continue; const f = (dx * c + dy * s) / (d || 1); if (f < 0.35 && d > 9) continue; const side = Math.abs(-dx * s + dy * c); if ((e as any).seat ? side > 6 || f < 0.7 : side > 11) continue; const m = d + side * 0.8; if (m < bd) { bd = m; best = e; } }
      if (best && bd > 12) { const fx = p.x + DX[p.dir], fy = p.y + DY[p.dir]; if (this.world.def.objs.some(o => o.t === 'busstop' && fx >= o.x && fy >= o.y && fx < o.x + objSize(o).w && fy < o.y + objSize(o).h)) best = null; }   // facing the bus stop with somebody waiting beside it: the bus wins
      if (best) { const ent = best, dx = ent.px - p.px, dy = ent.py - p.py; return { ...this.actOf(ent), run: () => { turn(p, Math.atan2(dy, dx)); this.runScript(() => this.talk(ent), this.turnFor(ent), ent); } }; }
    }
    // something somebody put down
    if (!up && !this.drive) { const d = nearDrop(this, cx + c * 6, cy + s * 6, 11); if (d) return { x: d.x, y: d.y, h: 10, verb: 'Pick up ' + dropName(d), run: () => takeDrop(this, d) }; }
    if (up && !this.drive) { const r = (HOOKS as any).roofAct?.(this, cx + c * 8, cy + s * 8); if (r) return r; }
    if (!up && !this.drive) { const r = (HOOKS as any).riftAct?.(this, cx + c * 8, cy + s * 8); if (r) return r; }
    // a chair: pick it up, or put down the one you carry
    if (!up && !this.drive) {
      const cr = (p as any).heldChair as Loose | undefined; if (cr) return { x: cx + c * 10, y: cy + s * 10, h: 20, verb: 'Put down', run: () => { putDown(this.world, cr, cx + c * 9, cy + s * 9, Math.atan2(-c, -s) + Math.PI, false); (p as any).heldChair = null; sfx.play('bump'); } };
      const ch = nearChair(this.world, cx + c * 7, cy + s * 7, 12); if (ch) return { x: ch.x, y: ch.y, h: 14, verb: 'Pick up', run: () => { ch.held = p; ch.tip = 0; (p as any).heldChair = ch; sfx.play('select'); if (!this.flag('chairTip')) { this.set('chairTip'); this.ui.toast('{hit}: SWING IT  ·  {use}: PUT IT DOWN'); } } };
    }
    const seen = new Set<string>(), tiles: [number, number][] = [[p.x + DX[p.dir], p.y + DY[p.dir]]]; for (const [d, q] of [[11, 0], [17, 0], [12, 6], [12, -6]]) tiles.push([Math.floor((cx + c * d - s * q) / T), Math.floor((cy + s * d + c * q) / T)]);
    if ((this.world.def as any).dream || (this.world.def as any).wild) tiles.push([p.x, p.y]);   // crystals: standing right on one counts
    for (const [x, y] of tiles) { const k = x + ',' + y; if (seen.has(k)) continue; seen.add(k); const q = this.actAt(x, y); if (q) return q; }
    { const car = carInReach(this); if (car) return this.stealAct(car); }   // nothing in front: a car right next to you
    return null;
  }
  private stealAct(car: any): Act { return { x: car.x + car.w / 2, y: car.y + car.h / 2, h: 17, verb: 'Steal', run: () => { tryCarjack(this); } }; }
  interact() {
    const a = this.findAct(); if (!a) return;
    a.run();
  }
  /** shops and passers-by don't need the story to stand still for the others */
  private turnFor(e: Ent): 'story' | 'free' { const d = e.def as any; return !d || d.ped !== undefined || (!d.trainer && FREE.has(d.script || '')) ? 'free' : 'story'; }
  actOf(e: Ent): Act { return { x: e.px + 8, y: e.py + 9, h: e.id.startsWith('dog') || (e as any).look?.dog ? 20 : 33, verb: 'Talk', run: () => {} }; }
  actAt(fx: number, fy: number): Act | null {
    const p = this.player, tile = { x: fx * T + 8, y: fy * T + 8 };
    const pal = this.coop && !this.drive ? this.world.vehicles.find(v => v.kind === 'car' && this.coop!.driverOf(v) && overlap({ x: fx * T - 2, y: fy * T - 2, w: 20, h: 20 }, box(v))) : null;
    if (pal) { const id = this.coop!.driverOf(pal)!; return { x: pal.x, y: pal.y, h: 17, verb: `Ride with ${this.coop!.nameOf(id)}`, run: () => { if (Math.abs(pal.speed) < 35) this.ride(id); } }; }
    const veh = this.world.vehicles.find(v => !(this.coop && this.coop.driverOf(v)) && (!v.ai || v.tag === 'arman') && overlap(v.ai ? { x: fx * T - 2, y: fy * T - 2, w: 20, h: 20 } : { x: fx * T + 2, y: fy * T + 2, w: 12, h: 12 }, box(v)));
    if (veh && !this.world.entAt(fx, fy)) return { x: veh.x, y: veh.y, h: veh.kind === 'car' ? 17 : 14, verb: 'Get in', run: () => this.runScript(() => this.tryVehicle(veh), (veh as any).tag ? 'story' : 'free') };
    let e = this.world.entAt(fx, fy);
    if (!e && this.world.def.objs.some(o => (o.t === 'counter' || o.t === 'table') && fy === o.y && fx >= o.x && fx < o.x + objSize(o).w)) e = this.world.entAt(fx + DX[p.dir], fy + DY[p.dir]);
    if (e) { const ent = e; return { ...this.actOf(ent), run: () => this.runScript(() => this.talk(ent), this.turnFor(ent), ent) }; }
    const stop = this.world.def.objs.find(o => o.t === 'busstop' && fx >= o.x && fy >= o.y && fx < o.x + objSize(o).w && fy < o.y + objSize(o).h); if (stop) { const z = objSize(stop); return { x: stop.x * T + z.w * 8, y: stop.y * T + z.h * 8, h: Math.min(26, 5 + (PERCH[stop.t] || 1) * T / 1.5), verb: VERB[stop.t] || 'Use', run: () => { this.lastObj = stop; this.runScript(() => SCRIPTS.obj_busstop(this, null as any), 'free'); } }; }
    const car = carInReach(this); if (car && overlap({ x: fx * T - 3, y: fy * T - 3, w: T + 6, h: T + 6 }, car)) return this.stealAct(car);   // only the car on this spot: a bus stop or a bench in front of you comes first
    const lockedMsg = this.world.def.locked?.[`${fx},${fy}`];
    if (lockedMsg) return { ...tile, h: 14, verb: 'Look', run: () => this.runScript(() => this.say(lockedMsg)) };
    // doors you can't enter
    for (const b of this.world.def.blds) {
      const d = doorTile(b);
      if (d.x === fx && d.y === fy && !this.world.def.warps.some(w => w.x === fx && w.y === fy + 1))
        return { x: tile.x, y: fy * T + T, h: 16, verb: 'Knock', run: () => this.runScript(() => this.say(b.kind === 'school' ? 'The school is closed for the holidays.' : 'Locked. Somebody\'s home: you can hear a TV and a man yelling at a football game.').then()) };
    }
    const o = this.world.def.objs.find(o => { const z = objSize(o); return fx >= o.x && fy >= o.y && fx < o.x + z.w && fy < o.y + z.h && !!SCRIPTS['obj_' + o.t] && !(o as any).gone; });
    if (o) { const z = objSize(o); return { x: o.x * T + z.w * 8, y: o.y * T + z.h * 8, h: Math.min(26, 5 + (PERCH[o.t] || 1) * T / 1.5), verb: VERB[o.t] || 'Use', run: () => { this.lastObj = o; this.runScript(() => SCRIPTS['obj_' + o.t](this, null as any), FREE_OBJ.has(o.t) ? 'free' : 'story'); } }; }
    return null;
  }
  /** the little Y over whatever you can use */
  hint: (Act & { k: number }) | null = null; hintT = 0;
  drawHint(hi: Hi) {
    const p = this.player as any, on = this.scene === 'world' && !this.busy && !this.ui.active && !this.cine && this.fade === 0 && !this.drive && !this.climb && !this.hiding && !p.hidden && !p.moving && !((window as any).__seat && (window as any).__seat.st !== 'off') && !((this as any).flyH > 0.3) && !(p.crumple > 0);
    this.hintT -= 1; if (this.hintT <= 0 || !on) { this.hintT = 5; const q = on ? this.findAct() : null; if (q) this.hint = { ...q, k: this.hint && Math.hypot(this.hint.x - q.x, this.hint.y - q.y) < 10 ? this.hint.k : 0 }; else if (this.hint) { this.hint.verb = ''; } }
    const H = this.hint; if (!H) return; H.k += ((H.verb ? 1 : 0) - H.k) * 0.28; if (!H.verb && H.k < 0.05) { this.hint = null; return; }
    const q = this.pj(H.x, H.y, H.h), k = H.k, bob = Math.sin(this.clock * 4) * 0.7, x = Math.max(16, Math.min(LW - 30, q.x)), y = Math.max(20, q.y - 5 + bob + (1 - k) * 3), t = H.verb;
    const w = t ? Hi.width(t, 'xs', 800) + 15.5 : 11; yBubble(hi, x - w / 2, y - 5.5, w, t, k);
  }

  // ---------------- rendering ----------------
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const touch = document.getElementById('touch'), availW = window.innerWidth, availH = window.innerHeight - (touch?.offsetHeight || 0);   // the whole page is the game, only a phone has its buttons underneath
    { const w = Math.round(Math.max(NARROW, Math.min(420, LH * availW / Math.max(1, availH))) / 2) * 2; if (w !== LW) { setWide(w); for (const k of [this.low, this.ovl]) { k.c.width = w * D; k.g.setTransform(D, 0, 0, D, 0, 0); k.g.imageSmoothingEnabled = true; } } }   // the picture is as wide as the screen
    const css = Math.max(1, Math.min(availW / LW, availH / LH));
    const s = Math.max(2, Math.round(css * dpr));
    if (s !== this.s || this.cv.width !== LW * s) { this.s = s; this.cv.width = LW * s; this.cv.height = LH * s; }
    const w = `${Math.floor(LW * css)}px`;
    if (this.cv.style.width !== w) { this.cv.style.width = w; this.cv.style.height = `${Math.floor(LH * css)}px`; }
    this.ui.scale = s;
  }

  /** nobody's looking (the window is hidden) */
  blind = false;
  render() { if (this.blind) return; this.asMe(() => this.renderMe()); }
  private renderMe() {
    this.resize();
    const g = this.low.g, hi = this.hi;
    g.imageSmoothingEnabled = false;
    {
      let cx: number, cy: number;
      if (this.scene === 'title') { const sx = RM.x('xaravgi', 17) * T + 8, sy = RM.y('xaravgi', 22) * T + 8;   // the square's promenade, centred
        cx = sx - LW / 2; cy = sy - LH / 2 + Math.sin(this.titleCam / 90) * 110; if (!this.r3d) { cx = Math.round(cx); cy = Math.round(cy); } }
      else if (this.scene === 'brawl' && this.brawl) { cx = this.brawl.cam.x; cy = this.brawl.cam.y; if (this.brawl.shake > 0) { cx += Math.round((Math.random() - 0.5) * 3); cy += Math.round((Math.random() - 0.5) * 3); } }
      else if (this.cine) { const c = cineCamera(this, this.cine); cx = c.x; cy = c.y; if (this.shakeT > 0) { this.shakeT -= 1 / 60; cx += (Math.random() - 0.5) * 4; cy += (Math.random() - 0.5) * 4; } }
      else { const c = this.camera(); cx = c.x; cy = c.y; if (this.dizzyT > 0) { const k = Math.min(1, this.dizzyT / 6); cx += Math.sin(this.clock * 1.7) * 5 * k; cy += Math.cos(this.clock * 1.3) * 3.5 * k; } if (this.shakeT > 0) { this.shakeT -= 1 / 60; cx += (Math.random() - 0.5) * 3; cy += (Math.random() - 0.5) * 3; } }
      const shop = this.shopC();
      const hidePlayer = this.scene !== 'world';
      const pl = !hidePlayer ? this.player : { ...this.player, hidden: true, px: -999, py: -999 } as Ent;
      const r3 = this.r3d;
      if (r3) {
        // 2.5D: the world is drawn in 3D underneath; this layer only carries overlays placed by projection
        g.clearRect(0, 0, LW, LH);
        // 3D focus point (game px): like the 2D camera but not clamped to the map (the 3D camera clamps itself)
        let fx = cx + LW / 2, fy = cy + LH / 2;
        if (this.scene === 'brawl' && this.brawl) { const c = this.brawl.center(); fx = c.x; fy = c.y; }
        else if (this.cine) { const c = this.cine; if (c.follow) { fx = c.follow.px + 8; fy = c.follow.py + 8 - 10; } else { const k = Math.min(1, c.t / Math.max(0.01, c.dur)), e = k * k * (3 - 2 * k); fx = c.from.x + (c.to.x - c.from.x) * e + LW / 2; fy = c.from.y + (c.to.y - c.from.y) * e + LH / 2; } }
        else if (this.scene === 'world') { fx = this.player.px + 8 + this.camLead.x; fy = ((window as any).__seat?.swing ?? this.player.py) + 8 + this.camLead.y; if (this.shakeT > 0) { fx += (Math.random() - 0.5) * 3; fy += (Math.random() - 0.5) * 3; } }
        r3.render(this, fx - LW / 2, fy - LH / 2);
        this.pj = (x: number, y: number, h = 0) => r3.proj(x, y, h);
        const css = [] as string[];
        if (this.cine && this.cine.sepia > 0) css.push(`sepia(${0.85 * this.cine.sepia})`, `contrast(1.05)`);
        const f = css.join(' '); if (r3.canvas.style.filter !== f) r3.canvas.style.filter = f;
        const fol = this.follower && !hidePlayer && !this.drive ? [this.follower] : [];
        if (!this.cine?.shot3d) for (const e of [...this.world.ents, ...fol]) if (!e.hidden && e.bubbleT > 0 && e.bubble) { const q = this.pj(e.px + 8, e.py + 9, 25); bubble(g, q.x - 8, q.y - 15, e.bubble); }
        for (const c of this.world.activeCars()) if (c.honkT > 0.8 && Math.floor(this.clock * 4) % 2 === 0) { const q = this.pj(c.x + c.w / 2, c.y + c.h / 2, 18); bubble(g, q.x - 8, q.y - 15, 'honk'); }
        this.drawHint(hi);
        if (this.brawl) this.brawl.overlay(g, this.pj, this.clock);
        if (this.cine) cineWorldFx(g, this.cine, this.clock, true);
        if (this.brawl) { this.brawl.pj = this.pj; this.brawl.hud(g, hi, cx, cy); }
      } else {
      this.pj = (x: number, y: number, h = 0) => ({ x: x - cx, y: y - cy - h, z: 0 });
      { const f = this.zoapT > 0 ? `hue-rotate(${Math.round(this.clock * 90) % 360}deg) saturate(1.8)` : ''; if (this.cv.style.filter !== f) this.cv.style.filter = f; }
      this.world.render(g, cx, cy, pl, shop.open, this.clock, this.follower && !hidePlayer && !this.drive ? [this.follower] : []);
      if (this.brawl) this.brawl.render(g, cx, cy, this.clock);
      if (this.dizzyT > 0 && this.scene === 'world') {
        const k = Math.min(1, this.dizzyT / 6);
        g.save(); g.globalAlpha = 0.3 * k; g.drawImage(this.low.c, Math.sin(this.clock * 2.3) * 4 * k, Math.cos(this.clock * 1.9) * 2.5 * k, LW, LH); g.restore();
      }
      if (!this.world.def.indoor) this.tint(g, cx, cy);
      if (this.cine) cineWorldFx(g, this.cine, this.clock);
      if (this.brawl) this.brawl.hud(g, hi, cx, cy);
      // shop signs in crisp text
      for (const sg of this.world.signs) {
        let text = sg.text;
        if (sg.id === 'shopC') text = shop.open ? shop.name : '';
        if (!text) continue;
        hi.text(sg.x - cx + sg.w / 2, sg.y - cy + 1, text, sg.fg, 's', 'center', undefined, sg.w - 2);
      }
      }
      if (this.scene === 'world' && !this.cine && !this.drive && this.showNames) this.drawNames(hi);
      if (this.scene === 'world' && !this.cine && !this.drive) this.drawRoofHints(hi);
      if (this.scene === 'world' && !this.cine && !this.busy) this.drawExits(hi);
      if (this.scene === 'world' && !this.busy) this.drawGuide(g, hi, cx, cy);
      if ((this.scene === 'world' || this.brawl?.free_) && !this.cine && !(this.pause && !this.pause.hidden)) this.hud(g, hi);
      if (this.scene === 'world' && !this.cine && !this.pause) { for (const A of inAir(this)) for (const f of A.floaters) if (f.text[0] !== '\u200b') { const q = this.pj(f.x, f.y + 18, 38); hi.text(q.x, q.y, f.text, f.color, 's', 'center', 'rgba(0,0,0,0.7)', undefined, 800); }
        const w = WEAPONS[gearStats(this.save.party[0]).weapon], p = this.player as any; if (w?.arts && !this.busy && !this.drive && !(this as any).form && (p.armT > 0 || this.artCd.some(c => c > 0))) artHud(hi, w.arts, this.artCd, this.artCd, this.clock); }
      if (this.scene === 'world' && this.chase) {
        const c = this.chase, w = 120;
        const col = c.t < 5 ? UI_C.red : UI_C.accent, x = LW / 2 - w / 2; panel(hi, x, 28, w, 16, { glow: col }); signAt(hi, 'clock', x + 10, 36, 3.4, col);
        hi.text(x + 18, 30.6, 'Catch him!', UI_C.text, 'd', 'left', undefined, undefined, 800); hi.text(x + w - 8, 30.6, `${Math.ceil(c.t)}s`, col, 'd', 'right', undefined, undefined, 800); bar(hi, x + 18, 39.2, w - 26, 1.8, c.t / c.max, col);
      }
      if (this.scene === 'world' && this.watch && !this.chase) {
        const wt = this.watch, w = 132, pct = wt.bar ? wt.bar() : wt.max > 0 ? wt.t / wt.max : 1, low = wt.max > 0 && wt.t < 8;
        const col = low ? UI_C.red : UI_C.cyan, x = LW / 2 - w / 2; panel(hi, x, 28, w, 16, { glow: col }); signAt(hi, wt.max > 0 ? 'clock' : 'goal', x + 10, 36, 3.2, col);
        hi.text(x + 18, 30.6, wt.label, UI_C.text, 'd', 'left', undefined, w - (wt.max > 0 ? 44 : 26), 800); if (wt.max > 0) hi.text(x + w - 8, 30.6, `${Math.ceil(wt.t)}s`, col, 'd', 'right', undefined, undefined, 800); bar(hi, x + 18, 39.2, w - 26, 1.8, pct, col);
      }
      if (this.scene === 'world' && this.wheels && !this.busy) {
        const kmh = Math.round(Math.abs(this.wheels.speed) * 0.55), slow = Math.abs(this.wheels.speed) < 35;
        const sh = 'rgba(0,0,0,0.75)', uw = Hi.width('km/h', 'xs', 700);
        hi.text(LW - 5, LH - 10.4, 'km/h', 'rgba(243,238,226,0.7)', 'xs', 'right', sh, undefined, 700); hi.text(LW - 7 - uw, LH - 14, String(kmh), UI_C.text, 'm', 'right', sh, undefined, 900);
        if (slow) yBubble(hi, LW - 40, LH - 27, 36, 'Get out', 0.92);
      }
      if (this.scene === 'world' && pads.p2 !== null) tag(hi, LW / 2, 5, 'P2 on', { align: 'center', bg: UI_C.pink, fg: '#2a0a20', sign: 'person' });
      if (this.scene === 'title') this.titleOverlay(g, hi);
    }
    // overlay layer: fades + UI always sit above world text
    const o = this.ovl.g; o.clearRect(0, 0, LW, LH); o.imageSmoothingEnabled = false;
    if (this.flash > 0) { o.fillStyle = '#ffffff'; o.fillRect(0, 0, LW, LH); }
    if (this.fade > 0) { o.fillStyle = `rgba(0,0,0,${this.fade})`; o.fillRect(0, 0, LW, LH); }
    if (this.fade >= 0.99 || this.flash > 0 || (this.pause && !this.pause.hidden)) hi.cmds = [];
    if (this.scene === 'brawl' && !this.brawl?.free_) this.ui.toasts = [];
    const quietHud = !!this.pause && !this.pause.hidden; (this.ui as any).hudOn = this.scene === 'world' && !this.cine && !quietHud; (this.ui as any).wheelOn = !!(window as any).__emo?.W.on; (this.ui as any).speedOn = !!this.wheels; (this.ui as any).inFight = this.scene === 'brawl'; (this.ui as any).toastY = this.wanted >= 1 ? 31 : 24;
    if (!this.cine && !quietHud && this.scene === 'world') emoteWheel(this, this.hiUI);
    if (this.coop) { if (this.coop.stopped) this.coop.waiting(this.hiUI, LW, LH); else if (!quietHud) this.coop.hud(this.hiUI, LW, LH); }
    if (this.pause) this.pause.render(this.hiUI);
    this.ui.render(o, this.hiUI);
    if (this.cine) cineUI(this.hiUI, this.cine);
    if (this.loading) this.drawLoading(this.hiUI);
    if (HOOKS.overlay) HOOKS.overlay(this, this.hiUI);
    if (pads.setup) this.drawPadSetup(this.hiUI, pads.setup);
    if (this.hiding && !this.busy) {
      const hy = LH - 27, W = 156, X = (LW < 330 ? (LW + 50) / 2 : LW / 2) - W / 2; panel(this.hiUI, X, hy, W, 19, { glow: UI_C.green }); signAt(this.hiUI, 'lock', X + 12, hy + 9.5, 4, UI_C.green);
      this.hiUI.text(X + 22, hy + 2.6, 'Hiding in the dumpster', UI_C.text, 'd', 'left', undefined, undefined, 800);
      this.hiUI.text(X + 22, hy + 11, 'Stars fade faster in here.  {use}: climb out', UI_C.dim, 'xs', 'left', undefined, undefined, 600);
    }
    // upscale + crisp text passes
    const d = this.dg; d.imageSmoothingEnabled = this.s % D !== 0; (d as any).imageSmoothingQuality = 'high';
    if (this.r3d) d.clearRect(0, 0, this.cv.width, this.cv.height);
    d.drawImage(this.low.c, 0, 0, LW * this.s, LH * this.s);
    hi.flush(d, this.s);
    d.drawImage(this.ovl.c, 0, 0, LW * this.s, LH * this.s);
    this.hiUI.flush(d, this.s);
  }

  tint(g: CanvasRenderingContext2D, cx: number, cy: number) {
    const h = this.hour;
    const keys: [number, number[]][] = [[0, [80, 92, 168]], [5, [80, 92, 168]], [6.5, [255, 200, 170]], [8, [255, 255, 255]], [17, [255, 255, 255]], [18.8, [255, 196, 150]], [20.3, [120, 116, 190]], [21.3, [80, 92, 168]], [24, [80, 92, 168]]];
    let a = keys[0], b = keys[1];
    for (let i = 0; i < keys.length - 1; i++) if (h >= keys[i][0] && h <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; break; }
    const k = (h - a[0]) / Math.max(0.001, b[0] - a[0]);
    const c = a[1].map((v, i) => Math.round(v + (b[1][i] - v) * k));
    if (c[0] < 255 || c[1] < 255 || c[2] < 255) {
      g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(0, 0, LW, LH);
      g.globalCompositeOperation = 'source-over';
    }
    const dark = clamp((255 - c[2]) / 175 + (255 - c[0]) / 175, 0, 1);
    if (dark > 0.15) {
      g.globalCompositeOperation = 'lighter';
      // warm lit windows and shopfronts
      for (const w of this.world.wins) {
        const x = w.x - cx, y = w.y - cy; if (x < -20 || y < -20 || x > LW + 4 || y > LH + 4) continue;
        const gr = g.createLinearGradient(0, y, 0, y + w.h);
        gr.addColorStop(0, `rgba(255,190,110,${0.55 * dark})`); gr.addColorStop(1, `rgba(255,150,70,${0.3 * dark})`);
        g.fillStyle = gr; g.fillRect(x, y, w.w, w.h);
        const gl = g.createRadialGradient(x + w.w / 2, y + w.h / 2, 0, x + w.w / 2, y + w.h / 2, w.w);
        gl.addColorStop(0, `rgba(255,170,90,${0.16 * dark})`); gl.addColorStop(1, 'rgba(255,170,90,0)');
        g.fillStyle = gl; g.fillRect(x - w.w / 2, y - w.h / 2, w.w * 2, w.h * 2);
      }
      for (const l of this.world.lamps) {
        const x = l.x - cx, y = l.y - cy; if (x < -40 || y < -40 || x > LW + 40 || y > LH + 60) continue;
        const gr = g.createRadialGradient(x, y + 10, 2, x, y + 10, 34);
        gr.addColorStop(0, `rgba(255,210,120,${0.45 * dark})`); gr.addColorStop(1, 'rgba(255,210,120,0)');
        g.fillStyle = gr; g.fillRect(x - 34, y - 24, 68, 68);
      }
      g.globalCompositeOperation = 'source-over';
    }
  }

  hud(g: CanvasRenderingContext2D, hi: Hi) {
    drawHud(this, hi);   // weapon, time & money, minimap, portrait, burning-blunt health (hud.ts)
    { let y0 = this.speedT > 0 ? 43.5 : 34.5;
      const hue = (this.clock * 120) % 360;
      const pills: [string, number, string, string][] = [['OTHER WORLD', HOOKS.tripLeft ? HOOKS.tripLeft(this) : 0, `hsla(${hue},80%,62%,0.92)`, '#140a1e'], ['THE CITY CHANGED', (window as any).__morph?.t || 0, `hsla(${(hue + 120) % 360},80%,62%,0.92)`, '#140a1e'], ['DWARF ALE', (this as any).aleT || 0, 'rgba(224,150,50,0.94)', '#1a0e04'], ['FLAME', (this as any).flameT || 0, 'rgba(255,120,40,0.95)', '#1a0804'], ['CALI ZOAP', this.zoapT, `hsla(${hue},85%,55%,0.92)`, '#140a1e'], ['COCAINE', this.drugT.coke, 'rgba(240,244,255,0.92)', '#101420'], ['STOGIE: SLOW', (this as any).buruxiT || 0, 'rgba(120,170,90,0.94)', '#0c1408'], ['DMT', this.drugT.dmt, `hsla(${(hue * 3) % 360},95%,66%,0.94)`, '#14081e'], ['COMEDOWN', this.drugT.crash, 'rgba(90,96,110,0.92)', '#e8e8f0'], (this as any).badK > 0.3 ? ['BAD TRIP', this.drugT.lsd, `rgba(${150 + Math.round(60 * Math.abs(Math.sin(this.clock * 2.7)))},8,16,0.94)`, '#ffd8d8'] : ['LSD', this.drugT.lsd, `hsla(${(hue * 2) % 360},95%,60%,0.92)`, '#140a1e'], ['PEYOTE', this.drugT.pey, 'rgba(210,140,60,0.92)', '#1e1008'], ['MDMA', this.drugT.mdma, 'rgba(255,190,140,0.94)', '#2a1408'], ['ECSTASY', this.drugT.xtc, `hsla(${300 + 40 * Math.sin(this.clock * 2)},95%,70%,0.94)`, '#240a1c'], ['STOGIE', (this as any).buruxiT || 0, 'rgba(96,176,64,0.92)', '#0a1a06']];
      for (const [n, t, bg, fg] of pills) if (t > 0) { tag(hi, 4, y0, `${n}  ${Math.ceil(t)}s`, { bg, fg, h: 7 }); y0 += 8.5; }
      const wp = this.flag('wp') as { label: string } | null; HOOKS.formHudY?.(y0 + (wp ? 10 : 0));
      if (wp) { let t = wp.label; while (t.length > 6 && Hi.width(t, 'xs', 800) > 92) t = t.slice(0, -2); tag(hi, 4, y0, t === wp.label ? t : t.trim() + '..', { h: 7, sign: 'goal' }); } }
    if (this.speedT > 0) tag(hi, 4, 34.5, `Fast  ${Math.ceil(this.speedT)}s`, { h: 7, bg: 'rgba(84,204,120,0.94)', fg: '#0a1a10', sign: 'bolt' });
    const stars = Math.floor(this.wanted);
    if (stars > 0) {
      const flash = !this.law.evading || Math.floor(this.clock * 4) % 2 === 0, out = this.law.evading && this.law.outside(this), said = this.hiding ? 'HIDING' : this.world.def.indoor ? 'LYING LOW' : out ? 'GETTING AWAY' : this.law.evading ? 'THEY\'RE SEARCHING' : 'THEY SEE YOU', part = this.wanted - stars, sx = LW - 8 - 4 * 7.6;
      hi.vec(gg => { gg.shadowColor = 'rgba(0,0,0,0.6)'; gg.shadowBlur = 2 * gg.getTransform().a; for (let i = 0; i < 5; i++) { starShape(gg, sx + i * 7.6, 23.6, 3.5); gg.fillStyle = i < stars ? (flash ? '#ffffff' : UI_C.accent) : 'rgba(12,14,17,0.55)'; gg.fill(); } });
      if (this.law.evading || this.world.def.indoor) hi.vec(gg => { const w = 5 * 7.6 - 0.6, x = sx - 3.5; gg.fillStyle = 'rgba(12,14,17,0.6)'; gg.fillRect(x, 28.4, w, 1.5); gg.fillStyle = out || this.hiding ? UI_C.green : UI_C.accent; gg.fillRect(x, 28.4, w * Math.max(0.02, part), 1.5); });   // how long until the next star goes out
      hi.text(sx - 6, 21.2, said, this.law.evading || this.hiding ? UI_C.green : '#ff8a7a', 'xs', 'right', 'rgba(0,0,0,0.8)', undefined, 800);
    }
    if (HOOKS.hud) HOOKS.hud(this, hi);
  }

  private drawPadSetup(hi: Hi, s: NonNullable<typeof pads.setup>) {
    const x = LW / 2, [k, where] = s.step || ['', '']; backdrop(hi);
    hi.text(x, 26, 'Set up the controller', UI_C.text, 'b', 'center', undefined, undefined, 900);
    if (s.over) { hi.text(x, 78, s.over, UI_C.text, 'n', 'center', undefined, LW - 30, 700); hi.text(x, 96, 'Press any key or button', UI_C.dim, 's', 'center', undefined, undefined, 600); return; }
    const n = ({ SELECT: 'Select', START: 'Start', LS: 'Left stick', RS: 'Right stick', up: 'Up', down: 'Down', left: 'Left', right: 'Right' } as Record<string, string>)[k] || k;
    hi.text(x, 56, 'Press', UI_C.dim, 'n', 'center', undefined, undefined, 600); hi.text(x, 65, n, UI_C.accent, 't', 'center', undefined, undefined, 900); hi.text(x, 91, where, UI_C.text, 'n', 'center', undefined, undefined, 600);
    bar(hi, x - 60, 112, 120, 2.4, slideTo('padset', s.i / s.count, 10), UI_C.accent);
    hi.text(x, 122, `${s.i + 1} of ${s.count}`, UI_C.dim, 's', 'center', undefined, undefined, 600); hi.text(x, LH - 22, s.pad === null ? 'On the keyboard: Esc stops' : 'It has no such button? Wait a few seconds, or press Space. Esc stops', UI_C.dim, 's', 'center', undefined, LW - 20, 600);
  }

  titleOverlay(g: CanvasRenderingContext2D, hi: Hi) {
    // the drifting city with a dark sky on the left, the name like a highway sign, a sunrise line under it
    const vg = g.createLinearGradient(0, 0, Math.min(LW, 300), 0); vg.addColorStop(0, 'rgba(9,11,14,0.86)'); vg.addColorStop(0.55, 'rgba(9,11,14,0.35)'); vg.addColorStop(1, 'rgba(9,11,14,0.1)');
    g.fillStyle = vg; g.fillRect(0, 0, LW, LH); const lg = g.createLinearGradient(0, LH - 50, 0, LH); lg.addColorStop(0, 'rgba(9,11,14,0)'); lg.addColorStop(1, 'rgba(9,11,14,0.8)'); g.fillStyle = lg; g.fillRect(0, LH - 50, LW, 50);
    const rise = Math.min(1, this.clock * 0.8), e = 1 - Math.pow(1 - rise, 3);
    // the name sits as high as the menu under it needs; the button and the note about your songs are on the right, where no menu row ever comes
    const up = Math.max(0, 14.5 * Math.max(4, this.titleRows) - (LH - 3 - 110)) + 4;
    hi.vec(c => { const y = 79.4 - up, gr = c.createLinearGradient(14, 0, 14 + 150, 0); gr.addColorStop(0, '#ffb347'); gr.addColorStop(0.5, UI_C.accent); gr.addColorStop(1, 'rgba(232,70,40,0)'); c.fillStyle = gr; c.fillRect(0, y, 164 * e, 1.6); });
    // sparks from the barrels, drifting up past the letters
    hi.vec(c => { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const sp = 0.05 + (i * 37 % 17) / 260, ph = (this.clock * sp + (i * 61 % 100) / 100) % 1, x = ((i * 73 % 100) / 100) * LW * 0.75 + Math.sin(this.clock * 0.7 + i) * 5 + ph * 16, y = LH - ph * LH * 0.8, a = Math.sin(ph * Math.PI) * (0.35 + 0.3 * Math.sin(this.clock * 5 + i * 2)); if (a <= 0.02) continue; c.fillStyle = `rgba(255,${140 + (i % 4) * 20},60,${a * 0.8})`; c.beginPath(); c.arc(x, y, 0.35 + (i % 3) * 0.16, 0, 7); c.fill(); } c.restore(); });
    hi.text(14, 42 - up, 'Daybreak', UI_C.text, 'h', 'left', 'rgba(0,0,0,0.45)', undefined, 900);
    hi.text(15, 91 - up, 'Port Mercy, USA', UI_C.accent, 'n', 'left', undefined, undefined, 800);
    hi.text(15, 99.5 - up, 'From the hood, to the hood', UI_C.dim, 's', 'left', undefined, undefined, 500);
    hints(hi, LW - 10, LH - 13, [[pads.used ? 'A' : 'Z', 'Choose']], 'right'); if (!music.loaded) { const t = 'Play your own songs: Settings > Your songs', w = Hi.width(t, 'xs', 600); signAt(hi, 'note', LW - 14 - w, LH - 19.6, 2.3, UI_C.accent); hi.text(LW - 10, LH - 22, t, ink(0.55), 'xs', 'right', undefined, undefined, 600); }
  }
}

/** a friend's name: orange, and what he's busy with */
function mateTag(hi: Hi, x: number, y: number, t: string, busy: string) { if (busy === 'drive' || busy === 'ride') busy = ''; const w = Hi.width(t, 's', 800) + 7; pill(hi, x - w / 2, y - 1.6, w, 7.6, UI_C.accent); hi.text(x, y - 0.4, t, UI_C.accentDk, 's', 'center', undefined, undefined, 800); if (busy) hi.text(x, y + 6.6, busy === 'fight' ? 'in a fight' : busy === 'drive' ? 'driving' : busy === 'ride' ? 'passenger' : busy === 'talk' ? 'talking' : 'in the menu', UI_C.text, 'xs', 'center', 'rgba(0,0,0,0.85)', undefined, 700); }
/** a name over somebody's head: plain lettering with a dark edge, no box. People with a story are brighter and underlined */
function nameTag(hi: Hi, x: number, y: number, t: string, a: number, story: boolean) {
  if ((y < 30 && (x < 100 || x > LW - 52)) || (y > LH - 44 && x < 62)) return;   // not over the HUD
  const w = Hi.width(t, 'xs', 800);
  hi.vec(g => { g.save(); g.font = fontOf(800, 4.2); g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = 1.5; g.strokeStyle = `rgba(8,10,12,${0.78 * a})`; g.strokeText(t, x, y); if (story) { g.fillStyle = `rgba(255,122,31,${a})`; g.fillRect(x - w / 2, y + 5.6, w, 0.55); } g.restore(); });
  hi.text(x, y, t, story ? `rgba(243,238,226,${a})` : `rgba(214,212,204,${a * 0.9})`, 'xs', 'center', undefined, undefined, 800);
}

/** Agapoulas, the kiosk owner, says "agapoula" in every sentence. */
function agapoulize(t: string, who?: string) {
  if (!who || !/^honey bob/i.test(who) || /honey/i.test(t)) return t;
  const up = t === t.toUpperCase() && /[A-Z]/.test(t), word = up ? 'HONEY' : 'honey';
  const out = t.replace(/([^.!?]*?[A-Za-z0-9$)][^.!?]*?)([.!?]+)(?=\s|"|$)/g, (_m, body: string, punct: string) => `${body.replace(/[,\s]+$/, '')}, ${word}${punct}`);
  return out === t ? `${t.replace(/[\s,]+$/, '')}, ${word}` : out;
}

export type { NpcDef };
