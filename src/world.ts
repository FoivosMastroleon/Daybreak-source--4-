// Runtime map: pre-rendered layers, collision, NPCs, traffic.
import { T, D, GFX, LW, LH, Dir, DX, DY, hash } from './core';
import { roofH, roofItems } from './roofs';
import { mkCanvas, blit, drawGroundTile, drawWall, drawMat, drawBuilding, drawShutter, OBJ, objSize, objShadow, buildingShadow, drawCurb, roadPaint, groundVariation, R, ell, rr, weedsOverlay, carSprite, bikeTop, SIGN_W, Bld, SignDef } from './gfx';
import { charSprite, Look } from './sprites';
import { Vehicle, newVehicle, box, overlap, dir4, dims, bodyDims, touchesBody } from './vehicles';
import { LOOKS } from './data';
import type { MapDef, NpcDef } from './maps';
import { shapesOf, circleRect, BODY_R, Shape } from './shapes';
import { Traffic } from './traffic';
import { splatChar } from './r3d/surfaces';

export interface Ent {
  id: string; x: number; y: number; px: number; py: number; dir: Dir; look: Look;
  moving: boolean; fx: number; fy: number; t: number; speed: number; steps: number;
  def?: NpcDef; wanderT: number; home: { x: number; y: number };
  bubble?: string; bubbleT: number; hidden?: boolean; busy?: boolean;
  resolve?: () => void;
  jumpT?: number; jumpDur?: number; jumpH?: number;
  /** standing height (on a bench, a car roof...) and the height at the start of the current step */
  z?: number; zFrom?: number;
  /** roaming pedestrians: the route they're walking */
  roam?: { path: Dir[]; i: number; tries: number; speed: number };
}
export interface Car { id: number; x: number; y: number; dir: Dir; speed: number; color: string; w: number; h: number; stopT: number; honkT: number; police?: boolean; hx?: number; hy?: number }

/** props you can jump over */
const LOW = new Set(['hedge', 'bench', 'bin', 'fence', 'bush', 'seesaw', 'rider', 'cafetable', 'terrace', 'sandbox', 'crater', 'crack', 'log', 'fern']);
/** small street furniture a car just knocks over instead of crashing into */
const SOFT = new Set(['bin', 'plant', 'cafetable', 'terrace', 'bush', 'rider', 'seesaw', 'fence', 'amphora']);
/** things you can jump up onto and stand on (never water: no pools, fountains or boats), with the height of their top (3D units) */
export const PERCH: Record<string, number> = { bench: 0.37, hedge: 1.0, bin: 0.95, dumpster: 1.45, cafetable: 0.8, terrace: 0.8, counter: 1.08, table: 0.86, bush: 0.85, sandbox: 0.25, sofa: 0.55, bed: 0.72, seesaw: 0.55, log: 0.5, stump: 0.46, rock: 0.52, crates: 1.2, pipes: 0.76, container: 2.06, propane: 0.95, kiosk: 2.48,
  moonrock: 0.49, crater: 0.2, combrock: 0.86, crystal: 0.68, boulder: 1.25, barrier: 0.92, amanita: 1.0, beehive: 1.07, mooring: 0.54, grill: 0.95, decks: 0.84, laptop: 0.8, ballot: 0.9, beanbag: 0.5, ctable: 0.4, stove: 0.95, speaker: 1.5, fortunebox: 1.5, pump: 1.64,
  busstop: 2.32, stall: 2.16, trailer: 2.19, vending: 2.0, fridge: 1.9, bleachers: 0.9, rider: 0.75, scrap: 0.7, throne: 0.75,
  alebarrel: 1.0, minecart: 0.85, brazier: 1.02, pc: 0.8, plant: 0.55, sunstone: 0.6 };
/** how high a prop is under this very spot (stands have steps; two containers on top of each other are out of reach) */
export const topOf = (s: { t: string; y0: number; o?: any }, fy: number): number => s.t === 'bleachers' ? 0.46 + 0.42 * Math.max(0, Math.min(3, Math.round(((fy - (s.o.y + 1) * T) * 1.5 / T + 0.95) / 0.62))) : s.t === 'container' && !((s.o?.v || 0) % 2) ? 0 : PERCH[s.t] || 0;

const NONE: { w: World; dx: number; dy: number }[] = [];
export class World {
  /** set when the 3D renderer is active: skip painting props/buildings into 2D layers */
  static mode3d = false;

  crossTiles = new Set<string>(); warpTiles = new Set<string>();
  def: MapDef; w: number; h: number;
  solid: Uint8Array; low: Uint8Array; soft: Uint8Array; perch: Float32Array; knocked = new Map<number, number>(); base!: HTMLCanvasElement; over!: HTMLCanvasElement;
  signs: SignDef[] = []; lamps: { x: number; y: number }[] = []; wins: { x: number; y: number; w: number; h: number }[] = [];
  vehicles: Vehicle[] = [];
  ents: Ent[] = []; cars: Car[] = [];
  shutterBld?: Bld;
  policeActive = false;
  /** gives a passer-by somewhere to go (schedule.ts); false = just wander */
  goal: ((e: Ent) => boolean) | null = null;
  /** roof tiles with something on them too tall to jump over */
  roofTall = new Set<number>();
  traffic = new Traffic(this);
  /** buildings and walls (whole tiles) and the exact footprints of everything else */
  full!: Uint8Array; shapes: Shape[] = []; shapeAt: Shape[][] = []; diag = new Set<string>();
  /** things along the walls that only the 3D view knows about (bins, bags, flower pots): small round obstacles */
  decor: { x: number; y: number; r: number }[] = [];
  /** put the streets back. You came from somewhere else, or slept: all the drivers of this street are back, spread along it and moving.
   *  Cars shoved about or left standing on the road are gone (parked ones: back in their spot). What you parked on the pavement,
   *  mission cars and anything somebody's sitting in stay. `fresh` = away for a while or slept; after a quick visit next door
   *  the car you left outside is still where you left it */
  resetTraffic(keep?: Vehicle | null, fresh = true) {
    if (this.traffic.scramble || !this.traffic.started) { if (this.traffic.scramble) this.makeCars(); this.traffic.reset(); }
    for (const v of [...this.vehicles] as any[]) {
      if (v === keep || v.ai || v.rider || v.by || v.mine || (v.tag && v.tag !== 'lefteris')) continue; if (v.stolen && !fresh) continue;
      const onRoad = this.tile(Math.floor(v.x / T), Math.floor(v.y / T)) === 'r';
      if (!v.home) { if (onRoad || v.pursuit) this.vehicles.splice(this.vehicles.indexOf(v), 1); continue; }
      const moved = Math.hypot(v.x - v.home.x, v.y - v.home.y) > 4 || Math.abs(v.ang - v.home.ang) > 0.1;
      if (moved && (onRoad || !v.stolen)) { v.x = v.home.x; v.y = v.home.y; v.ang = v.home.ang; v.speed = 0; v.impact = 0; v.dents = 0; v.told = false; }
    }
  }
  activeCars(): Car[] { return this.traffic.cars(); }

  constructor(def: MapDef) {
    this.def = def; this.w = def.w; this.h = def.h;
    this.solid = new Uint8Array(this.w * this.h); this.low = new Uint8Array(this.w * this.h); this.soft = new Uint8Array(this.w * this.h); this.perch = new Float32Array(this.w * this.h);
    for (const w of def.warps) if (!w.seam) this.warpTiles.add(w.x + ',' + w.y);
    this.build();
    for (const n of def.npcs) this.ents.push(makeEnt(n.id, n.x, n.y, n.dir, typeof n.look === 'string' ? LOOKS[n.look] : n.look, n));
    for (const o of def.objs) {
      if (o.t === 'car') {
        const vert = !(o.v === 3 || o.v === 4);
        const ang = o.v === 2 ? -Math.PI / 2 : o.v === 3 ? Math.PI : o.v === 4 ? 0 : Math.PI / 2;
        this.vehicles.push(newVehicle({ kind: 'car', x: o.x * T + (vert ? 8 : 16), y: o.y * T + (vert ? 16 : 8), ang, color: o.c === 'police' ? '#f2f2f0' : (o.c || '#c83030'), police: o.c === 'police', tag: o.text, sport: o.text === 'lefteris' }));
      } else if (o.t === 'bike' || o.t === 'scooter') {
        const tag = o.text || (def.id === 'xaravgi' && o.x === 2 && o.y === 14 ? 'morello' : undefined);
        this.vehicles.push(newVehicle({ kind: o.t === 'bike' ? 'bike' : 'scooter', x: o.x * T + 8, y: o.y * T + 9, ang: Math.PI / 2, color: o.c || (o.t === 'bike' ? '#1e1e1e' : '#d83a3a'), sport: o.v === 1, tag }));
      }
    }
    for (const v of this.vehicles) v.home = { x: v.x, y: v.y, ang: v.ang };
    this.makeCars();
  }
  /** the drivers of these streets, each at the start of his round */
  makeCars() {
    const def = this.def; this.cars = []; let id = 0;
    for (const l of def.carLanes || []) {
      const vertical = l.dir === 'up' || l.dir === 'down';
      this.cars.push({ id: id++, x: vertical ? l.at * T : l.start * T, y: vertical ? l.start * T : l.at * T, dir: l.dir, speed: l.speed * 1.7 /* traffic a bit quicker than a running man */, color: l.color, w: vertical ? T : 2 * T, h: vertical ? 2 * T : T, stopT: 0, honkT: 0, police: l.color === 'police' }); { const c = this.cars[this.cars.length - 1]; c.hx = c.x; c.hy = c.y; }
    }
  }

  /** the ground picture. In 3D it's painted when the area is being built there, and let go once the graphics card has it (world3d.ts): it's 50 to 80 MB */
  paint(): HTMLCanvasElement {
    const { def, w, h } = this, base = mkCanvas(w * T, h * T, World.mode3d && GFX !== 'cur' && !!(def as any).past), g = base.g;
    const splat = World.mode3d && GFX !== 'cur';   // the 3D ground shader paints the surfaces; this canvas then only carries markings, kerbs and mats
    if (!splat) R(g, 0, 0, w * T, h * T, '#101014');
    const gr = def.ground;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = gr[y][x];
      if (ch === 'W') { drawWall(g, x * T, y * T, y, def.wall || '#e8dcc0', x); }
      else if ((!splat || !splatChar(ch)) && !(splat && (def as any).dream && ch === 'X')) drawGroundTile(g, (def as any).dream && ch === 'X' ? ((def as any).mood === 'moon' ? 'M' : (def as any).mood === 'dwarfs' ? 'd' : (def as any).mood === 'party' ? '.' : 'T') : ch, x * T, y * T, x, y);
    }
    if (!splat) groundVariation(g, gr, w, h);
    if (def.mat) drawMat(g, def.mat.x * T, def.mat.y * T, splat && splatChar(def.floor || 'w') ? '' : def.floor || 'w', def.mat.x, def.mat.y);
    // curbs where pavement meets road
    const past = (def as any).past as ((x: number, y: number) => string) | undefined, isRoad = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h ? gr[y][x] === 'r' : past?.(x, y) === 'r';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (gr[y][x] === 'r' || gr[y][x] === 'X') continue;
      const X = x * T, Y = y * T;
      if (isRoad(x, y + 1)) drawCurb(g, X, Y, 'down');
      if (isRoad(x, y - 1)) drawCurb(g, X, Y, 'up');
      if (isRoad(x + 1, y)) drawCurb(g, X, Y, 'right');
      if (isRoad(x - 1, y)) drawCurb(g, X, Y, 'left');
    }
    // lane markings (skip intersections and crossings)
    const crossTiles = this.crossTiles;
    for (const r of def.roads) {
      if (r.dir === 'v') {
        const cx = ((r as any).mid ?? r.x + r.w / 2) * T; if (cx < 2 || cx > w * T - 2) continue;
        for (let y = r.y; y < r.y + r.h; y++) {
          if ((r.x > 0 && isRoad(r.x - 1, y)) || (r.x + r.w < w && isRoad(r.x + r.w, y)) || crossTiles.has(r.x + ',' + y)) continue;
          roadPaint(g, cx - 0.8, y * T + 3, 1.6, 10, r.x * 131 + y);
        }
      } else if (r.h >= 7) {
        // boulevard: dashed lane lines and a double centre line
        for (let x = r.x; x < r.x + r.w; x++) {
          if (crossTiles.has(x + ',' + r.y)) continue;
          const q = r.h / 4, mid = ((r as any).mid ?? r.y + r.h / 2) * T;
          roadPaint(g, x * T + 3, (r.y + q) * T - 0.6, 10, 1.2, x * 7);
          roadPaint(g, x * T + 3, (r.y + 3 * q) * T - 0.6, 10, 1.2, x * 9);
          roadPaint(g, x * T, mid - 1.6, T, 1, x * 11); roadPaint(g, x * T, mid + 0.6, T, 1, x * 13);
        }
      } else {
        const cy = ((r as any).mid ?? r.y + r.h / 2) * T; if (cy < 2 || cy > h * T - 2) continue;
        for (let x = r.x; x < r.x + r.w; x++) {
          if ((r.y > 0 && isRoad(x, r.y - 1)) || (r.y + r.h < h && isRoad(x, r.y + r.h)) || crossTiles.has(x + ',' + r.y)) continue;
          roadPaint(g, x * T + 3, cy - 0.8, 10, 1.6, x * 131 + r.y);
        }
      }
    }
    for (const c of def.crossings) {
      if (c.dir === 'v') for (let px = c.x * T + 2; px < (c.x + c.w) * T - 1; px += 5) roadPaint(g, px, c.y * T + 2, 3, c.h * T - 4, px);
      else for (let py = c.y * T + 2; py < (c.y + c.h) * T - 1; py += 5) roadPaint(g, c.x * T + 2, py, c.w * T - 4, 3, py);
    }
    return base.c;
  }

  build() {
    const { def, w, h } = this;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (def.ground[y][x] === 'W') { this.solid[y * w + x] = 1; if (!def.indoor) this.perch[y * w + x] = 1.4; }
    for (const c of def.crossings) for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) this.crossTiles.add((c.x + i) + ',' + (c.y + j));
    const base = World.mode3d ? mkCanvas(1, 1).c : this.paint(), over = World.mode3d ? mkCanvas(1, 1) : mkCanvas(w * T, h * T), g = base.getContext('2d')!;
    // soft ground shadows: silhouettes on their own layer, composited once with a blur
    if (!World.mode3d) {
      const sh = mkCanvas(w * T, h * T);
      for (const o of def.objs) objShadow(sh.g, o);
      for (const b of def.blds) buildingShadow(sh.g, b);
      const off = 20000;
      g.save();
      g.shadowColor = def.indoor ? 'rgba(20,16,12,0.30)' : 'rgba(22,26,52,0.36)'; g.shadowBlur = 3 * D; g.shadowOffsetX = off;
      g.drawImage(sh.c, -off / D, 0, w * T, h * T);
      g.restore();
    }
    // objects + buildings, drawn top-to-bottom
    type DR = { y: number; f: () => void };
    const draws: DR[] = [];
    const objs: typeof def.objs = [];
    { // join neighbouring single hedge tiles into long hedges so they read as one plant
      const hset = new Map<string, any>();
      for (const o of def.objs) if (o.t === 'hedge' && !o.w && !o.h) hset.set(o.x + ',' + o.y, o);
      const used = new Set<string>();
      for (const o of def.objs) {
        if (o.t !== 'hedge' || o.w || o.h) { objs.push(o); continue; }
        const k = o.x + ',' + o.y; if (used.has(k)) continue;
        if (hset.has(o.x + ',' + (o.y - 1)) && !used.has(o.x + ',' + (o.y - 1))) { /* will be absorbed by the run above */ }
        let n = 0; while (hset.has(o.x + ',' + (o.y + n)) && !used.has(o.x + ',' + (o.y + n))) { used.add(o.x + ',' + (o.y + n)); n++; }
        if (n > 1) { objs.push({ ...o, h: n }); continue; }
        used.delete(k); let m = 0; while (hset.has((o.x + m) + ',' + o.y) && !used.has((o.x + m) + ',' + o.y)) { used.add((o.x + m) + ',' + o.y); m++; }
        objs.push({ ...o, w: m });
      }
    }
    for (const o of objs) {
      const d = OBJ[o.t]; if (!d) continue;
      if (o.t === 'car' || o.t === 'bike' || o.t === 'scooter') continue; // live vehicles, drawn every frame
      const sz = objSize(o);
      if ((o as any).up) continue;   // it stands on a roof (the roof is made below)
      if (d.solid) for (let j = 0; j < sz.h; j++) for (let i = 0; i < sz.w; i++) { const xx = o.x + i, yy = o.y + j; if (xx < w && yy < h) { const k = yy * w + xx, was = this.solid[k]; this.solid[k] = 1; if (LOW.has(o.t)) this.low[k] = 1; this.soft[k] = SOFT.has(o.t) && (!was || this.soft[k]) ? 1 : 0; if (PERCH[o.t]) this.perch[k] = topOf({ t: o.t, y0: 0, o }, o.y * T + 8 + j * T); } }
      draws.push({ y: o.y + sz.h, f: () => d.draw(g, o.x * T, o.y * T, o) });
      if (d.top) { const top = d.top; draws.push({ y: 999, f: () => top(over.g, o.x * T, o.y * T, o) }); }
      if (o.t === 'lamp') this.lamps.push({ x: o.x * T + 8, y: o.y * T - 14 });
      if (o.t === 'streetsign' && o.text) this.signs.push({ x: o.x * T + 8 - SIGN_W / 2 + 1, y: o.y * T - 11 + 1.3, w: SIGN_W - 2, h: 6, text: o.text, fg: '#ffffff', bg: o.v === 1 ? '#1d6b3a' : '#1f4fa8' });
    }
    for (const b of def.blds) {
      for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const k = (b.y + j) * w + b.x + i; this.solid[k] = 1; this.soft[k] = 0; this.perch[k] = def.indoor ? 0 : roofH(b); }
      draws.push({ y: b.y + b.h, f: () => drawBuilding(g, b, this.signs, this.wins) });
      if (b.shutterable) this.shutterBld = b;
    }
    this.buildShapes();
    if (!def.indoor && GFX !== 'cur') for (const o of roofItems(def)) if (o.solid) for (let i = 0; i < (o.w || 1); i++) { this.perch[o.y * w + o.x + i] = 0; if (o.t !== 'plants' && o.t !== 'ac') this.roofTall.add(o.y * w + o.x + i); }   // water heaters, stair huts, chimneys: you go round them
    for (const o of objs as any[]) if (o.up) for (let i = 0; i < objSize(o).w; i++) { this.perch[o.y * w + o.x + i] = 0; this.roofTall.add(o.y * w + o.x + i); }
    if (!World.mode3d) draws.sort((a, b) => a.y - b.y).forEach(d => d.f());
    this.base = base; this.over = over.c;
  }

  /** turn the measured footprints into walking rules: which tile centres are free, and which steps between them are cut */
  buildShapes() {
    const { def, w, h } = this, F = new Set(def.objs.filter(o => o.t === 'fence' && !(o as any).e).map(o => o.x + ',' + o.y));
    this.full = new Uint8Array(w * h); this.shapeAt = Array.from({ length: w * h }, () => []);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (def.ground[y][x] === 'W') this.full[y * w + x] = 1;
    for (const b of def.blds) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) this.full[(b.y + j) * w + b.x + i] = 1;
    if (!World.mode3d) { for (let k = 0; k < w * h; k++) if (this.solid[k]) this.full[k] = 1; return; }   // flat fallback: whole tiles
    const near = new Set<number>(), wide = new Set<number>();   // wide = the tiles next to a thing that is bigger than its own tiles
    for (const o of def.objs) {
      const d = OBJ[o.t]; if (!d || o.t === 'car' || o.t === 'bike' || o.t === 'scooter' || (!d.solid && o.t !== 'railing' && o.t !== 'gate')) continue; const z = objSize(o);
      const fh = F.has((o.x - 1) + ',' + o.y) || F.has((o.x + 1) + ',' + o.y), fv = F.has(o.x + ',' + (o.y - 1)) || F.has(o.x + ',' + (o.y + 1));
      for (const s of shapesOf(o, z.w, z.h, !!d.solid, SOFT.has(o.t), w, { h: fh || !fv, v: fv, l: F.has((o.x - 1) + ',' + o.y), r: F.has((o.x + 1) + ',' + o.y), u: F.has(o.x + ',' + (o.y - 1)), d: F.has(o.x + ',' + (o.y + 1)) } as any)) {
        this.shapes.push(s); if (o.t !== 'railing' && o.t !== 'gate') { for (const k of s.tiles) near.add(k); for (let y = Math.max(0, Math.floor(s.y0 / T)); y <= Math.min(h - 1, Math.floor(s.y1 / T)); y++) for (let x = Math.max(0, Math.floor(s.x0 / T)); x <= Math.min(w - 1, Math.floor(s.x1 / T)); x++) if (!near.has(y * w + x)) wide.add(y * w + x); }
        for (let y = Math.max(0, Math.floor((s.y0 - 1) / T)); y <= Math.min(h - 1, Math.floor((s.y1 + 1) / T)); y++) for (let x = Math.max(0, Math.floor((s.x0 - 1) / T)); x <= Math.min(w - 1, Math.floor((s.x1 + 1) / T)); x++) this.shapeAt[y * w + x].push(s);
      }
    }
    // (benches, hedges, fences and so on keep blocking their tile when their body really covers the middle of it)
    for (const k of near) if (!this.full[k]) { const x = k % w, y = (k - x) / w; this.solid[k] = this.hitShapes(x * T + 8, y * T + 8.5, BODY_R) ? 1 : 0; if (!this.solid[k]) this.low[k] = 0; }
    // a free step from tile to tile must not pass through anything (a trunk on the corner, the slide between two tiles)
    for (const k of wide) if (!near.has(k) && !this.full[k] && !this.solid[k]) { const x = k % w, y = (k - x) / w; if (this.hitShapes(x * T + 8, y * T + 8.5, BODY_R, true)) this.solid[k] = 1; near.add(k); }
    if (!this.fenceTile) this.buildFences();
    const cut = (x0: number, y0: number, x1: number, y1: number) => { for (let i = 1; i < 8; i++) if (this.hitShapes((x0 + (x1 - x0) * i / 8) * T + 8, (y0 + (y1 - y0) * i / 8) * T + 8.5, BODY_R - 0.5, true)) return true; return false; };
    const seen = new Set<string>();
    for (const k of near) { const x = k % w, y = (k - x) / w; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const [dx, dy, a, b] of [[1, 0, 'right', 'left'], [0, 1, 'down', 'up'], [1, 1, '', ''], [-1, 1, '', '']] as [number, number, string, string][]) {
      const X = x + i, Y = y + j, X2 = X + dx, Y2 = Y + dy, key = X + ',' + Y + ',' + dx + ',' + dy; if (seen.has(key) || X < 0 || Y < 0 || X >= w || Y >= h || X2 < 0 || X2 >= w || Y2 >= h) continue; seen.add(key);
      if (this.solid[Y * w + X] || this.solid[Y2 * w + X2] || !cut(X, Y, X2, Y2)) continue;
      if (a) { this.fenceEdges.add(X + ',' + Y + ',' + a); this.fenceEdges.add(X2 + ',' + Y2 + ',' + b); } else { this.diag.add(X + ',' + Y + ',' + dx + ',' + dy); this.diag.add(X2 + ',' + Y2 + ',' + -dx + ',' + -dy); }
    } }
  }
  /** a diagonal step that would clip a trunk or a post on the corner */
  diagCut(x: number, y: number, dx: number, dy: number) { return this.diag.has(x + ',' + y + ',' + dx + ',' + dy); }
  hitShapes(px: number, py: number, r: number, noRail = false) {
    for (let y = Math.max(0, Math.floor((py - r) / T)); y <= Math.min(this.h - 1, Math.floor((py + r) / T)); y++) for (let x = Math.max(0, Math.floor((px - r) / T)); x <= Math.min(this.w - 1, Math.floor((px + r) / T)); x++) for (const s of this.shapeAt[y * this.w + x]) {
      if (noRail && (s.t === 'railing' || s.t === 'gate')) continue; if (s.soft && this.knocked.has(s.tiles[0])) continue;
      if (circleRect(px, py, r, s.x0, s.y0, s.x1, s.y1)) return true;
    }
    return false;
  }
  /** is a round body (feet at px, py) inside anything solid? One test for fights, dodges and knockbacks */
  hits(px: number, py: number, r = BODY_R, people = true): boolean { return this.hits_(px, py, r, people, true) || this.next(px, py, r).some(n => n.w.hits_(px - n.dx * T, py - n.dy * T, r, people, false)); }
  /** the areas next door that a body here touches (near.ts) */
  sides: { w: World; dx: number; dy: number }[] | null = null;
  next(px: number, py: number, r: number): { w: World; dx: number; dy: number }[] { const m = r + 24; if (!this.sides?.length || (px > m && py > m && px < this.w * T - m && py < this.h * T - m)) return NONE; return this.sides.filter(n => px > n.dx * T - m && py > n.dy * T - m && px < (n.dx + n.w.w) * T + m && py < (n.dy + n.w.h) * T + m); }
  private hits_(px: number, py: number, r: number, people: boolean, home: boolean): boolean {
    for (let y = Math.floor((py - r) / T); y <= Math.floor((py + r) / T); y++) for (let x = Math.floor((px - r) / T); x <= Math.floor((px + r) / T); x++) {
      const out = x < 0 || y < 0 || x >= this.w || y >= this.h; if (out && (!home || this.beyond?.(x, y))) continue; if ((out || this.full[y * this.w + x] || this.def.ground[y][x] === 'X') && circleRect(px, py, r, x * T, y * T, x * T + T, y * T + T)) return true;
    }
    if (this.hitShapes(px, py, r)) return true;
    for (const v of this.vehicles) if (touchesBody(v, px, py, r)) return true;
    for (const c of this.activeCars()) if (circleRect(px, py, r, c.x, c.y, c.x + c.w, c.y + c.h)) return true;
    for (const d of this.decor) if ((d.x - px) ** 2 + (d.y - py) ** 2 < (d.r + r) ** 2) return true;
    if (people) for (const e of this.ents) if (!e.hidden && (e.px + 8 - px) ** 2 + (e.py + 8.5 - py) ** 2 < (r + 3) ** 2) return true;
    return false;
  }
  /** what lies past the edge (near.ts): the area next door, and the same tile over there */
  beyond: ((x: number, y: number) => { w: World; x: number; y: number; n: { dx: number; dy: number } } | null) | null = null;
  /** no way through on that tile past the edge: nothing there, or a wall, a tree, water */
  shut(x: number, y: number) { const q = this.beyond?.(x, y); return !q || !!q.w.solid[q.y * q.w.w + q.x] || q.w.def.ground[q.y][q.x] === 'X'; }
  /** walls, props and the edge of the map, for a body as wide as it looks (r for tall things, a bit less for a hedge or a bench) */
  bulky(px: number, py: number, r: number): boolean {
    for (let y = Math.floor((py - r) / T); y <= Math.floor((py + r) / T); y++) for (let x = Math.floor((px - r) / T); x <= Math.floor((px + r) / T); x++) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) { if (this.shut(x, y) && circleRect(px, py, 3.3, x * T, y * T, x * T + T, y * T + T)) return true; continue; }
      const k = y * this.w + x, pit = this.def.ground[y][x] === 'X';
      if ((this.full[k] || pit) && circleRect(px, py, pit ? 3.6 : r, x * T, y * T, x * T + T, y * T + T)) return true;
      for (const s of this.shapeAt[k]) if (!(s.soft && this.knocked.has(s.tiles[0])) && circleRect(px, py, s.tall ? Math.min(r, 5.6) : Math.min(r, 4.8), s.x0, s.y0, s.x1, s.y1)) return true;
    }
    return false;
  }
  /** which way to face so that falling over backwards doesn't put his head through a wall (a = where he's looking now) */
  layAngle(fx: number, fy: number, a: number): number {
    let best = a, bs = -1; for (const o of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1, 2.6, -2.6, 3.14]) {
      let s = 0; for (const d of [6, 10, 14, 18, 21]) { if (this.bulky(fx - Math.cos(a + o) * d, fy - Math.sin(a + o) * d, 3.6) || this.vehicles.some(v => touchesBody(v, fx - Math.cos(a + o) * d, fy - Math.sin(a + o) * d, 3))) break; s++; }
      if (s > bs) { bs = s; best = a + o; } if (s === 5) break;
    }
    return best;
  }
  /** how far to draw somebody aside so their legs don't stand in a flower pot by the wall */
  nudge(px: number, py: number) { let x = 0, y = 0; for (const d of this.decor) { const ax = px + x - d.x, ay = py + y - d.y, q = Math.hypot(ax, ay), m = d.r + 3; if (q < m) { const k = Math.min(4, m - q); if (q > 0.1) { x += ax / q * k * 0.35; y += Math.max(ay / q, 0.4) * k; } else y += k; } } return { x: Math.max(-3, Math.min(3, x)), y: Math.max(-2, Math.min(4.5, y)) }; }

  /** where a roaming pedestrian may walk: pavements, paths and grass; roads only on zebra crossings; never on doors/exits */
  roamOk(x: number, y: number) {
    if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1 || this.solid[y * this.w + x]) return false;
    const t = this.def.ground[y][x];
    if (t === 'X' || t === 'W') return false;
    if (t === 'r' && !this.crossTiles.has(x + ',' + y)) return false;
    return !this.warpTiles.has(x + ',' + y);
  }
  /** pedestrians wander the whole map: pick a far spot, walk there by the shortest route, linger, repeat */
  roamStep(e: Ent, player: Ent) {
    const r = e.roam;
    if (!r || r.i >= r.path.length) {
      if (e.wanderT > 0) return;
      const path = this.roamRoute(e.x, e.y, player);
      if (!path) { e.wanderT = 1 + Math.random() * 2; return; }
      e.roam = { path, i: 0, tries: 0, speed: 1.45 + Math.random() * 0.45 };
      return;
    }
    const dir = r.path[r.i], nx = e.x + DX[dir], ny = e.y + DY[dir];
    const near = Math.abs(player.x - nx) + Math.abs(player.y - ny), last = r.i === r.path.length - 1;
    const pBlock = (player.x === nx && player.y === ny) || (Math.abs(player.px - nx * T) < 9 && Math.abs(player.py - ny * T) < 9) || (player.moving && player.fx === nx && player.fy === ny) || (near <= 1 && !last && Math.abs(player.x - e.x) + Math.abs(player.y - e.y) > 1);
    if (!pBlock && this.roamOk(nx, ny) && !this.blocked(nx, ny, e) && !this.edgeBlocked(e.x, e.y, dir)) {
      e.dir = dir; e.fx = e.x; e.fy = e.y; e.x = nx; e.y = ny; e.moving = true; e.t = 0; e.speed = r.speed; e.steps++; e.zFrom = e.z || 0; r.i++; r.tries = 0;
      if (r.i >= r.path.length) e.wanderT = 2 + Math.random() * 6;   // arrived: hang around a bit
    } else {
      e.dir = dir; r.tries++; e.wanderT = 0.4;
      if (r.tries > 5) { e.roam = undefined; e.wanderT = 0.5 + Math.random(); }
    }
  }
  roamRoute(sx: number, sy: number, player?: Ent): Dir[] | null {
    // pick a random reachable destination 8-40 steps away (BFS over walkable tiles)
    const W = this.w, Hh = this.h, prev = new Int32Array(W * Hh).fill(-1), dist = new Int16Array(W * Hh);
    const q = [sy * W + sx]; prev[sy * W + sx] = sy * W + sx;
    const far: number[] = [];
    for (let i = 0; i < q.length; i++) {
      const k = q[i], x = k % W, y = (k / W) | 0;
      if (dist[k] >= 8 && dist[k] <= 40 && !this.crossTiles.has(x + ',' + y) && (!player || Math.abs(x - player.x) + Math.abs(y - player.y) > 4)) far.push(k);
      if (dist[k] > 40) continue;
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ax, ny = y + ay, nk = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= Hh || prev[nk] >= 0 || !this.roamOk(nx, ny)) continue;
        if (this.edgeBlocked(x, y, ax > 0 ? 'right' : ax < 0 ? 'left' : ay > 0 ? 'down' : 'up')) continue;
        prev[nk] = k; dist[nk] = dist[k] + 1; q.push(nk);
      }
    }
    if (!far.length) return null;
    let k = far[Math.floor(Math.random() * far.length)];
    const path: Dir[] = [];
    while (prev[k] !== k) { const p = prev[k], dx = (k % W) - (p % W), dy = ((k / W) | 0) - ((p / W) | 0); path.push(dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up'); k = p; }
    return path.reverse();
  }
  /** height you can stand at on this tile (0 = not a perch). Parked cars count. */
  perchAt(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    const k = y * this.w + x;
    if (this.knocked.has(k)) return 0;
    let h = this.perch[k];
    const tr = { x: x * T + 4, y: y * T + 4, w: T - 8, h: T - 8 };
    for (const v of this.vehicles) if (v.kind === 'car' && Math.abs(v.speed) < 1 && !(v as any).ai && overlap(tr, box(v, v.x, v.y, v.ang, 2))) h = Math.max(h, 1.33);
    for (const c of this.activeCars()) if (overlap(tr, c)) h = Math.max(h, 1.33);
    return h;
  }
  tile(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 'X' : this.def.ground[y][x]; }
  blocked(x: number, y: number, self?: Ent, npcRules = false): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return true;
    if (this.solid[y * this.w + x] || (this as any).noGo?.has(y * this.w + x)) return true;
    const t = this.def.ground[y][x];
    if (t === 'X') return true;
    if (npcRules && (t === 'r' || t === '"')) return true;
    for (const e of this.ents) {
      if (e === self || e.hidden || (e as any).downT > 0) continue;   // you can step over somebody lying there
      if ((e.x === x && e.y === y) || (e.moving && e.fx === x && e.fy === y)) return true;
    }
    if (self && self.def) for (const e of this.mates) if (!e.hidden && e.x === x && e.y === y) return true;
    // a vehicle blocks a tile only if its body really reaches into the middle of it (no invisible gap next to a car)
    // (measured against the 3D model, with the person's body as a small circle in the middle of the tile)
    for (const v of this.vehicles) if (v !== (this as any).ignoreVeh && touchesBody(v, x * T + 8, y * T + 8.5, BODY_R)) return true;
    for (const c of this.activeCars()) if (circleRect(x * T + 8, y * T + 8.5, BODY_R + 1, c.x, c.y, c.x + c.w, c.y + c.h)) return true;
    return false;
  }
  /** railings block only the tile edge they stand on: walk right up to them, never through */
  fenceEdges = new Set<string>(); fenceTile: Uint8Array | null = null;
  buildFences() {
    this.fenceTile = new Uint8Array(this.w * this.h);
    const add = (x: number, y: number, d: string) => this.fenceEdges.add(x + ',' + y + ',' + d);
    for (const o of this.def.objs) if (o.t === 'railing') {
      this.fenceTile[o.y * this.w + o.x] = 1;
      for (const sd of (o.c || 'n').split('')) {
        if (sd === 'n') { add(o.x, o.y, 'up'); add(o.x, o.y - 1, 'down'); }
        if (sd === 's') { add(o.x, o.y, 'down'); add(o.x, o.y + 1, 'up'); }
        if (sd === 'w') { add(o.x, o.y, 'left'); add(o.x - 1, o.y, 'right'); }
        if (sd === 'e') { add(o.x, o.y, 'right'); add(o.x + 1, o.y, 'left'); }
      }
    }
  }
  edgeBlocked(x: number, y: number, d: string) { if (!this.fenceTile) this.buildFences(); return this.fenceEdges.size > 0 && this.fenceEdges.has(x + ',' + y + ',' + d); }
  /** is a point (game px) right on a railing line? (for fights and cars) */
  onFence(px: number, py: number, pad = 2.5) {
    if (!this.fenceTile) this.buildFences();
    const tx = Math.floor(px / T), ty = Math.floor(py / T); if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h || !this.fenceTile![ty * this.w + tx]) return false;
    const o = this.def.objs.find(q => q.t === 'railing' && q.x === tx && q.y === ty); if (!o) return false;
    const lx = px - tx * T, ly = py - ty * T;
    for (const sd of (o.c || 'n').split('')) { if (sd === 'n' && ly < 1 + pad) return true; if (sd === 's' && ly > T - 1 - pad) return true; if (sd === 'w' && lx < 1 + pad) return true; if (sd === 'e' && lx > T - 1 - pad) return true; }
    return false;
  }
  /** is a point inside any parked vehicle's real outline (grown by `pad`)? */
  inVehicle(px: number, py: number, pad = 0) {
    for (const v of this.vehicles) { const { l, w } = bodyDims(v), c = Math.cos(v.ang), s = Math.sin(v.ang), dx = px - v.x, dy = py - v.y; if (Math.abs(dx * c + dy * s) < l + pad && Math.abs(-dx * s + dy * c) < w + pad) return true; }
    return false;
  }
  entAt(x: number, y: number) { return this.ents.find(e => !e.hidden && e.x === x && e.y === y); }

  /** Start a one-tile step. Returns false if blocked (entity still turns). */
  step(e: Ent, dir: Dir, speed: number, npcRules = false): boolean {
    e.dir = dir;
    const nx = e.x + DX[dir], ny = e.y + DY[dir];
    if (this.edgeBlocked(e.x, e.y, dir) || this.blocked(nx, ny, e, npcRules)) return false;
    e.fx = e.x; e.fy = e.y; e.x = nx; e.y = ny; e.moving = true; e.t = 0; e.speed = speed; e.steps++; e.zFrom = e.z || 0;
    return true;
  }

  /** co-op: the other players on this map. People step around them and drivers brake for them */
  mates: Ent[] = [];
  update(dt: number, player: Ent, frozen: boolean, only?: Ent[]) {
    const all = only ? [player, ...only] : [...this.ents, player];   // a guest only moves himself: everybody else comes from the host
    for (const e of all) if (e.jumpT && e.jumpT > 0) e.jumpT = Math.max(0, e.jumpT - dt);
    for (const e of all) {
      if (!e.moving) continue;
      if (e === player && e.t === 0) { e.fx = e.px / T; e.fy = e.py / T; if ((e as any).ex === undefined) (e as any).faceA = undefined; }   // from where he really stands
      const X = (e as any).ex ?? e.x * T, Y = (e as any).ey ?? e.y * T;
      e.t += dt * e.speed;
      if (e.t >= 1) { (e as any).carry = Math.min(0.05, (e.t - 1) / e.speed); e.t = 1; e.moving = false; }
      const kt = (e as any).ease ? e.t * (1.38 - 0.38 * e.t) : e.t; e.px = e.fx * T + (X - e.fx * T) * kt; e.py = e.fy * T + (Y - e.fy * T) * kt;
      if (!e.moving) { e.px = X; e.py = Y; (e as any).ease = false; (e as any).ex = (e as any).ey = undefined; const r = e.resolve; e.resolve = undefined; r && r(); }
    }
    if (only) return;
    for (const e of this.ents) {
      if (e.bubbleT > 0) e.bubbleT -= dt;
      if (frozen || e.busy || e.moving || (e as any).panic > 0 || (e as any).downT > 0) continue;
      const d = e.def; if (!d) continue;
      e.wanderT -= dt; const x = e as any; if (x.walk || x.seat) continue;   // on their way somewhere, or sitting (schedule.ts)
      if ((d as any).roam) { if ((!e.roam || e.roam.i >= e.roam.path.length) && e.wanderT <= 0 && this.goal && this.goal(e)) continue; this.roamStep(e, player); continue; }
      const wander = x.wr ?? d.wander;
      if (e.wanderT > 0) continue;
      e.wanderT = 1 + Math.random() * 3;
      if (wander) {
        const dirs: Dir[] = ['up', 'down', 'left', 'right'];
        const dir = dirs[Math.floor(Math.random() * 4)];
        const nx = e.x + DX[dir], ny = e.y + DY[dir];
        if (Math.abs(nx - e.home.x) <= wander && Math.abs(ny - e.home.y) <= wander && !(nx === player.x && ny === player.y)) this.step(e, dir, 2.0, true);
        else e.dir = dir;
      } else if (d.spin) {
        e.dir = (['up', 'down', 'left', 'right'] as Dir[])[Math.floor(Math.random() * 4)];
      }
    }
    this.traffic.step(dt, player, (this as any).fighters || null, frozen);   // (during a street fight the drivers watch out for everybody in it)
  }

  render(g: CanvasRenderingContext2D, cx: number, cy: number, player: Ent, shopOpen: boolean, time: number, extras: Ent[] = []) {
    g.fillStyle = '#101014'; g.fillRect(0, 0, LW, LH);
    this.layer(g, this.base, cx, cy);
    if (this.shutterBld && !shopOpen) {
      g.save(); g.translate(-cx, -cy); drawShutter(g, this.shutterBld, 0); g.restore();
    }
    type S = { y: number; f: () => void };
    const list: S[] = [];
    const all = [...this.ents.filter(e => !e.hidden), ...extras, player].filter(e => !e.hidden);
    for (const e of all) {
      const sx = Math.round((e.px - cx) * D) / D, sy = Math.round((e.py - cy) * D) / D;
      if (sx < -32 || sy < -32 || sx > LW + 16 || sy > LH + 32) continue;
      list.push({
        y: e.py + 1, f: () => {
          ell(g, sx + 7.4, sy + 14.4, 5.4, 2.2, 'rgba(14,16,28,0.32)'); ell(g, sx + 7.8, sy + 14.2, 3.4, 1.3, 'rgba(14,16,28,0.25)');
          const frame = e.moving ? (e.t < 0.5 ? (e.steps % 2 ? 1 : 2) : 0) : 0;
          blit(g, charSprite(e.look, e.dir, frame), sx - 2, sy - 7);
          if (this.tile(e.x, e.y) === '"' && !e.moving) weedsOverlay(g, sx, sy);
          if (e.bubbleT > 0 && e.bubble) bubble(g, sx, sy - 18, e.bubble);
        }
      });
    }
    for (const v of this.vehicles) {
      const vx = v.x - cx, vy = v.y - cy;
      if (vx < -40 || vy < -40 || vx > LW + 40 || vy > LH + 40) continue;
      list.push({ y: v.y + (v.kind === 'car' ? 4 : 2), f: () => {
        g.save(); g.translate(vx, vy); g.rotate(v.ang - Math.PI / 2);
        if (v.kind === 'car') blit(g, carSprite(v.police ? 'police' : v.color, 'down'), -9, -17);
        else blit(g, bikeTop(v.color, v.kind === 'scooter' ? 'scooter' : v.sport ? 'sport' : 'bike'), -6, -11);
        g.restore();
        if (v.police && (v.stolen || (v as any).pursuit)) { const on = Math.floor(time * 6) % 2 === 0; ell(g, vx, vy, 1.6, 1.6, on ? '#ff3030' : '#3a7aff'); }
        if (v.rider && v.kind !== 'car') blit(g, charSprite(v.rider, dir4(v.ang), 0), vx - 10, vy - 19);
      } });
    }
    for (const c of this.activeCars()) {
      const sx = Math.round((c.x - cx) * D) / D, sy = Math.round((c.y - cy) * D) / D;
      if (sx < -40 || sy < -40 || sx > LW + 8 || sy > LH + 8) continue;
      list.push({ y: c.y + c.h - T, f: () => {
        blit(g, carSprite(c.color, c.dir), sx - 1, sy - 1);
        if (c.police) {
          const on = Math.floor(time * 6) % 2 === 0, vx = c.w > c.h, mx = sx + c.w / 2, my = sy + c.h / 2;
          const glow = (x: number, y: number, col: string) => { const gr = g.createRadialGradient(x, y, 0, x, y, 7); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 7, y - 7, 14, 14); };
          g.globalCompositeOperation = 'lighter';
          glow(mx + (vx ? 0 : -2), my + (vx ? -2 : 0), on ? 'rgba(255,40,40,0.8)' : 'rgba(60,110,255,0.35)');
          glow(mx + (vx ? 0 : 2), my + (vx ? 2 : 0), on ? 'rgba(60,110,255,0.35)' : 'rgba(60,110,255,0.8)');
          g.globalCompositeOperation = 'source-over';
        }
        if (c.honkT > 0.8 && Math.floor(time * 4) % 2 === 0) bubble(g, sx + c.w / 2 - 8, sy - 14, 'honk');
      } });
    }
    list.sort((a, b) => a.y - b.y).forEach(s => s.f());
    this.layer(g, this.over, cx, cy);
  }
  /** Draw the visible part of a pre-rendered map layer */
  layer(g: CanvasRenderingContext2D, img: HTMLCanvasElement, cx: number, cy: number) {
    const sx = Math.max(0, Math.round(cx * D)), sy = Math.max(0, Math.round(cy * D));
    const sw = Math.min(img.width - sx, LW * D + D), sh = Math.min(img.height - sy, LH * D + D);
    if (sw <= 0 || sh <= 0) return;
    g.drawImage(img, sx, sy, sw, sh, sx / D - cx, sy / D - cy, sw / D, sh / D);
  }
}

export function makeEnt(id: string, x: number, y: number, dir: Dir, look: Look, def?: NpcDef): Ent {
  return { id, x, y, px: x * T, py: y * T, dir, look, moving: false, fx: x, fy: y, t: 0, speed: 4, steps: 0, def, wanderT: Math.random() * 3, home: { x, y }, bubbleT: 0 };
}

export function bubble(g: CanvasRenderingContext2D, x: number, y: number, kind: string) {
  g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 2 * D; g.shadowOffsetY = 0.6 * D;
  rr(g, x, y, 16, 12, 4, '#ffffff');
  g.beginPath(); g.moveTo(x + 6, y + 11.5); g.lineTo(x + 8, y + 15); g.lineTo(x + 10.5, y + 11.5); g.fill();
  g.restore();
  if (kind === '!') { rr(g, x + 7, y + 2.2, 2, 5.4, 1, '#e8323a'); ell(g, x + 8, y + 9.4, 1.1, 1.1, '#e8323a'); }
  else if (kind === '...') { for (const dx of [4.5, 8, 11.5]) ell(g, x + dx, y + 6, 1.1, 1.1, '#3a3446'); }
  else if (kind === 'honk') { g.fillStyle = '#e8323a'; g.font = `bold 6px sans-serif`; g.textAlign = 'center'; g.fillText('HONK', x + 8, y + 8.2); }
  else if (kind === '♥') { g.fillStyle = '#e8325a'; g.beginPath(); g.moveTo(x + 8, y + 9.6); g.bezierCurveTo(x + 2, y + 5.6, x + 5, y + 1.4, x + 8, y + 4.2); g.bezierCurveTo(x + 11, y + 1.4, x + 14, y + 5.6, x + 8, y + 9.6); g.fill(); }
  void hash;
}
