// The campaign: one shared story and world, and one profile per player. No drawing, no network, no browser APIs here, so
// it can be tested on its own.
//
// The rest of the game still reads and writes `g.save.money`, `g.save.bag`, `g.flag('x')`... `saveView()` gives it an
// object that looks like the old flat save, and sends every key to the right place: the profile of whoever is acting, or
// the shared part. Single player is a campaign with one founder, and its file on disk is still the old flat save.

export interface Shared { map: string; time: number; wanted?: number; flags: Record<string, any>; [k: string]: any }
export interface Profile { name: string; x: number; y: number; dir: string; money: number; respect: number; party: any[]; bag: Record<string, number>; gearBag?: Record<string, number>; flags: Record<string, any>; [k: string]: any }
export interface Founder { id: string; name: string }
export interface Campaign {
  v: 3; id: string;
  /** the original members, fixed for good when the campaign is made; the order also settles ties when a host is chosen */
  founders: Founder[]; created: number;
  /** which hosting this state comes from, and how many changes it has seen: the higher pair is the newer save */
  term: number; rev: number;
  shared: Shared; players: Record<string, Profile>;
}
export const MIN_ONLINE = 2, MAX_FOUNDERS = 3, SOLO = 'me';

/** parts of the save that belong to a person */
const PERSONAL = new Set(['name', 'x', 'y', 'dir', 'money', 'respect', 'party', 'bag', 'gearBag', 'box', 'face']);
/** flags that belong to a person: abilities, who they've met, what they follow on the map, their own bets, stashes and daily favours,
 *  and the hints they've already read. Everything else (story, jobs, doors, bosses, things picked up in the street) is shared. */
const PERSONAL_FLAGS = new Set([
  'forms', 'formLast', 'formPlus', 'formTalk', 'met', 'solo', 'crewPick', 'wp', 'activeJob', 'trackOff', 'playSecs',
  'btc', 'gfStash', 'gfWarned', 'gfSnitchAt', 'gfCalls', 'metGiorgaras', 'zoapStash', 'zoapDay', 'buruxiCount', 'buruxiAt', 'tribute', 'danceDay', 'taxDay', 'koinoPaid', 'coupleDay', 'bagsDay', 'swapDay',
  'nightGot', 'doorN', 'doorDay', 'satGot', 'tuneTip', 'fishN', 'fishDay', 'digN', 'digDay', 'derbyBest', 'ptWon', 'ptAte', 'ptTold', 'ptWins', 'ptIn', 'ptGift', 'skGlow', 'skb', 'skBest', 'skTip', 'skN', 'skPaid', 'skDeck',
  'emoteTip', 'zoapHelp', 'driveTut', 'driveTut2', 'ladderHint', 'roofEdgeHint', 'capHint', 'gatherHint', 'flameHint', 'balTip', 'wadeTip', 'fights',
]);
export const isPersonal = (k: string) => PERSONAL.has(k);
export const isPersonalFlag = (k: string) => PERSONAL_FLAGS.has(k) || k.startsWith('tip_') || k.startsWith('did_');   // everybody reads his own tips, and has done what he has done himself (together.ts)

/** an object whose keys live in one of two places */
function split<T extends object>(where: (k: string) => Record<string, any>, both: () => Record<string, any>[], special?: Record<string, () => any>): T {
  return new Proxy({}, {
    get: (_t, k) => typeof k !== 'string' ? undefined : special && k in special ? special[k]() : where(k)[k],
    set: (_t, k, v) => { if (typeof k === 'string') where(k)[k] = v; return true; },
    has: (_t, k) => typeof k === 'string' && (!!special && k in special || k in where(k)),
    deleteProperty: (_t, k) => { if (typeof k === 'string') delete where(k)[k]; return true; },
    ownKeys: () => [...new Set(both().flatMap(o => Object.keys(o)).concat(special ? Object.keys(special) : []))],
    getOwnPropertyDescriptor: (_t, k) => { if (typeof k !== 'string') return undefined; const sp = !!special && k in special, o = where(k); return sp || k in o ? { value: sp ? special![k]() : o[k], writable: true, enumerable: true, configurable: true } : undefined; },
  }) as T;
}
/** the campaign as the flat save the game code knows, seen by whoever `who()` says is acting right now */
export function saveView(c: Campaign, who: () => string): any {
  const me = () => c.players[who()] || c.players[c.founders[0].id];
  const flags = split<Record<string, any>>(k => isPersonalFlag(k) ? me().flags : c.shared.flags, () => [c.shared.flags, me().flags]);
  const all = split<any>(k => isPersonal(k) ? me() : c.shared, () => [c.shared, me()], { flags: () => flags });
  // `save.flags = {...}` replaces both halves
  return new Proxy(all, { set: (t, k, v) => { if (k === 'flags') { const f = splitFlags(v); c.shared.flags = f.shared; me().flags = f.own; return true; } t[k as any] = v; return true; } });
}
function splitFlags(f: Record<string, any>) { const shared: Record<string, any> = {}, own: Record<string, any> = {}; for (const k in f) (isPersonalFlag(k) ? own : shared)[k] = f[k]; return { shared, own }; }

/** an old flat save becomes a campaign with one founder */
export function fromFlat(s: any, id = SOLO, name = s.name): Campaign {
  const shared: any = {}, own: any = {}; for (const k in s) if (k !== 'flags') (isPersonal(k) ? own : shared)[k] = s[k];
  const f = splitFlags(s.flags || {}); shared.flags = f.shared; own.flags = f.own;
  return { v: 3, id: SOLO, founders: [{ id, name }], created: 0, term: 0, rev: 0, shared, players: { [id]: own } };
}
/** the other way round: what one player's single-player save would look like */
export function toFlat(c: Campaign, who = c.founders[0].id): any { return JSON.parse(JSON.stringify(saveView(c, () => who))); }

/** a new campaign for the people in the room. Nobody can be added or replaced afterwards. */
export function found(id: string, founders: Founder[], start: (f: Founder, i: number) => any, now: number): Campaign {
  if (founders.length < MIN_ONLINE || founders.length > MAX_FOUNDERS) throw new Error(`a campaign has ${MIN_ONLINE} or ${MAX_FOUNDERS} founders, not ${founders.length}`);
  if (new Set(founders.map(f => f.id)).size !== founders.length) throw new Error('the same player twice');
  const solo = founders.map((f, i) => fromFlat(start(f, i), f.id, f.name));
  return { v: 3, id, founders: founders.map(f => ({ id: f.id, name: f.name })), created: now, term: 0, rev: 0, shared: solo[0].shared, players: Object.fromEntries(founders.map((f, i) => [f.id, solo[i].players[f.id]])) };
}
/** 9.1: Pinewood Ridge got this many rows of woods in the north (widen.ts), so everything in it moved down. A place saved before that moves along, once */
export const NORTH = 11;
export function fitNorth(c: Campaign) { if ((c.shared.wide || 1) >= 2) return c; if (c.shared.map === 'forest') for (const id in c.players) c.players[id].y += NORTH; c.shared.wide = 2; return c; }
export const isFounder = (c: Campaign, id: string) => c.founders.some(f => f.id === id);
/** is this the same campaign, with the same people? */
export const sameCampaign = (a: Campaign, b: Campaign) => a.id === b.id && a.created === b.created && JSON.stringify(a.founders) === JSON.stringify(b.founders);

export interface Head { term: number; rev: number }
/** > 0 when a is newer than b */
export const newer = (a: Head, b: Head) => a.term - b.term || a.rev - b.rev;

// ---------------------------------------------------------------- what changed since last time
/** one changed value: where it lives, and what it is now (absent = deleted) */
export type Op = [path: string[], value?: any];
/** remembers the last state it saw and tells the difference. It compares values, so no code has to announce what it changed. */
export class Differ {
  private seen = new Map<string, string>();
  constructor(c: Campaign) { this.reset(c); }
  private leaves(c: Campaign) {
    const out: [string[], any][] = [], part = (p: string[], o: Record<string, any>) => { for (const k in o) if (k === 'flags') for (const f in o.flags) out.push([[...p, 'flags', f], o.flags[f]]); else out.push([[...p, k], o[k]]); };
    part(['shared'], c.shared); for (const id in c.players) part(['players', id], c.players[id]); return out;
  }
  reset(c: Campaign) { this.seen.clear(); for (const [p, v] of this.leaves(c)) { const s = JSON.stringify(v); if (s !== undefined) this.seen.set(p.join('\u0000'), s); } }
  take(c: Campaign): Op[] {
    const ops: Op[] = [], left = new Set(this.seen.keys());
    for (const [p, v] of this.leaves(c)) { const k = p.join('\u0000'), s = JSON.stringify(v); if (s === undefined) continue; left.delete(k); if (this.seen.get(k) !== s) { this.seen.set(k, s); ops.push([p, JSON.parse(s)]); } }
    for (const k of left) { this.seen.delete(k); ops.push([k.split('\u0000')]); }
    return ops;
  }
}
const BAD = new Set(['__proto__', 'constructor', 'prototype']);
export function apply(c: Campaign, ops: Op[]) {
  for (const op of ops) {
    const p = op[0]; if (!Array.isArray(p) || p.length < 2 || p.some(k => typeof k !== 'string' || BAD.has(k)) || (p[0] !== 'shared' && p[0] !== 'players') || (p[0] === 'players' && (p.length < 3 || !isFounder(c, p[1])))) continue;
    let o: any = c; for (const k of p.slice(0, -1)) o = o[k] ?? (o[k] = {});
    if (op.length < 2 || op[1] === undefined) delete o[p[p.length - 1]]; else o[p[p.length - 1]] = op[1];
  }
}
export const copy = (c: Campaign): Campaign => JSON.parse(JSON.stringify(c));
