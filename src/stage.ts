// The stage: what people DO while they talk. Every line that is said is read here first: who says it (he turns to whoever
// he is talking to and moves his hands the way people do), what it is about (he holds the thing up, or hands it over),
// and whether it is one of the moments in CUES that are staged by hand: a blanket, a pot, ten crystals on a cloth.
// Gestures are emotes (e.emote, drawn by r3d/emo.ts), things are e.prop (drawn by r3d/stage3d.ts). Friends online see both.
import type { Game } from './game';
import type { Ent } from './world';
import { HOOKS } from './story';
import { T } from './core';
import { turn } from './walk';

type E = any;
const S = { /** somebody a stage direction is about: the camera takes him in for that line */ focus: null as E, touch: null as E, last: null as E, prev: null as E, used: new Set<E>(), quiet: 0, n: 0, ground: [] as { k: string; x: number; y: number }[], later: [] as { t: number; f: () => void }[] };
export const stage = S;
/** the one the scene is about: me, or (while one of his lines is being read) the friend whose scene it is. Who spoke last in a friend's scene is
 *  kept apart: my camera only knows mine */
let star: E = null; const theirs = new Map<string, any>();
const soon = (t: number, f: () => void) => { const who = star; S.later.push({ t, f: () => { const was = star; star = who; try { f(); } finally { star = was; } } }); };
const hero = (g: Game): E => star || g.player;

// ------------------------------------------------------------------ who
const ALIAS: Record<string, string[]> = { johnny: ['gioni'], smiley: ['chelo'], pete: ['petar'], tank: ['tamaloo'], pinky: ['morello'], vincent: ['giorgio'], nash: ['nezoski'] };
const clean = (s: string) => s.toLowerCase().replace(/\s*\(sms\)\s*$/, '').replace(/^the /, '').trim();
function person(g: Game, who?: string): E {
  if (!who) return null; const n = clean(who); if (n === 'mars') return hero(g).hidden ? null : hero(g); if (g.coop && n === clean(g.coop.myName)) return g.player.hidden ? null : g.player;
  if (g.coop) for (const o of g.coop.others.values()) if (o.here && clean(o.name) === n) return o.b;
  const f = g.follower; if (f && clean(g.walker()?.name || '') === n) return f;
  const p = hero(g), l = (g.world.ents as E[]).filter(e => !e.hidden && e.def && (clean(e.def.name || '') === n || (ALIAS[n] || []).includes(e.def.look) || clean(e.def.name || '').split(' ').includes(n)) && Math.hypot(e.px - p.px, e.py - p.py) < 200);
  return l.sort((a, b) => Math.hypot(a.px - p.px, a.py - p.py) - Math.hypot(b.px - p.px, b.py - p.py))[0] || null;
}
/** the one a stage direction is about: a name in it, "you", or else whoever spoke last */
function subject(g: Game, text: string): E {
  const t = text.replace(/^\(/, ''); if (/^(slowly\. )?you\b/i.test(t) || /^your\b/i.test(t)) return hero(g);
  for (const w of t.slice(0, 60).match(/\b[A-Z][a-z']+(?: [A-Z][a-z]+)?/g) || []) { if (/^(The|He|She|His|Her|It|A|An|Behind|Inside|There|From|Then|On|In|One|Two|Three)$/.test(w)) continue; const e = person(g, w) || person(g, w.split(' ')[0]); if (e) return e; }
  return S.last && S.last !== hero(g) ? S.last : S.prev && S.prev !== hero(g) ? S.prev : null;
}
/** online: everybody moves his own people. The host's PC plays the people of his street, a friend's PC his own body, and whoever is in a scene
 *  plays the people he's talking to: he says what their hands do, the others see it (coop.ts) */
const mine = (g: Game, e: E) => { const c = g.coop; if (!c || e === g.player) return true; if (!star && e) c.cast(e); return !c.bodies().includes(e) && (c.pics ? c.driven.includes(e) : !c.lent(e)); };
let G: Game;
const human = (e: E) => e && !e.look?.beast && e.look?.kind !== 'dog' && !e.hidden;

// ------------------------------------------------------------------ doing
/** a gesture for somebody. Seated people keep their seat, and anybody walking keeps walking */
export function act(g: Game, e: E, id: string, dur = 2, prop?: string | null) {
  G = g; if (!human(e)) return; if (e !== hero(g)) S.touch = e; if (!mine(g, e)) return; S.used.add(e); if (prop !== undefined) hold(e, prop);
  if (e === hero(g) && e.emote && !e.emote.stage) return; if (e.moving || e.sitK > 0 || e.climbing || (e.z || 0) > 2.4 && e.moving) return; e.emote = { id, t: 0, dur, stage: true };
}
export function hold(e: E, k: string | null) { if (!human(e) || !mine(G, e)) return; S.used.add(e); e.prop = k ? { k } : null; }
/** from his hand into the other's */
export function give(g: Game, a: E, b: E, k: string) { act(g, a, 'give', 2.4, k); look(a, b); soon(1.15, () => { if (a) hold(a, null); act(g, b, 'hold', 2.2, k); }); }
function look(a: E, b: E) { if (!a || !b || a === b || !mine(G, a) || a.moving || a.sitK > 0 || a.climbing || a.lie || a.hidden) return; const dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy); if (d > 1 && d < 110) turn(a, Math.atan2(dy, dx)); }
/** something on the ground next to somebody */
const put = (e: E, k: string, d = 13) => { if (e) S.ground.push({ k, x: e.px + 8 + (e.dir === 'left' ? -d : e.dir === 'right' ? d : 0), y: e.py + 9 + (e.dir === 'up' ? -d : e.dir === 'down' ? d : 0) }); };
export function clear(g: Game) {
  for (const e of S.used) { if (e.emote?.stage) e.emote = null; e.prop = null; if (e.lie) { e.lie = 0; e.blanket = ''; if (e === g.player) e.crumple = 0.35; } e.blanket = ''; }
  S.used.clear(); S.ground = []; S.later = []; S.last = S.prev = S.focus = null; S.n = 0; theirs.clear();
}

// ------------------------------------------------------------------ what a line is about
const THINGS: [RegExp, string][] = [
  [/hard drive|the drive\b|usb/i, 'drive'], [/door handle|brass handle|the handle/i, 'handle'], [/notebook|ledger|diary/i, 'notebook'], [/laptop/i, 'laptop'], [/\btowel/i, 'towel'], [/card reader|cloner|gadget|dolphin/i, 'gadget'], [/key ?card|bank card|\bcards?\b(?! game)/i, 'card'],
  [/\bkeys?\b(?!board)/i, 'key'], [/pickle jar|jar of|\bjar\b/i, 'jar'], [/spoon/i, 'spoon'], [/wooden cup|\bcup\b|\btea\b|coffee|frapp/i, 'cup'], [/\bbeer|bourbon|whisk|moonshine|\bdrink\b/i, 'beer'], [/crystal|moonglass|dreamglass/i, 'crystal'], [/\bcrate/i, 'crate'], [/\bsacks?\b|flour/i, 'sack'],
  [/sports bag|\bthe bag\b|\ba bag\b/i, 'bag'], [/envelope/i, 'envelope'], [/\bmap\b/i, 'map'], [/note\b|letter|paper|lease|contract|receipt|napkin|flyer|lyrics/i, 'paper'], [/phone|\bcall(ed|ing)?\b|text(ed)? me/i, 'phone'], [/pretzel|bagel/i, 'pretzel'], [/pie\b|cookie/i, 'pie'], [/\bribs?\b|brisket|\brack\b/i, 'ribs'],
  [/stogie|joint\b|smoke\b(?!house)|cigar/i, 'smoke'], [/\btab\b/i, 'tab'], [/feather/i, 'feather'], [/wrench|garage|engine/i, 'wrench'], [/hammer|anvil/i, 'hammer'], [/bat\b|bats\b/i, 'bat'], [/record\b|vinyl/i, 'record'], [/honeycomb|\bcomb\b/i, 'comb'], [/red hats?|mushroom|amanita|red caps?/i, 'shroom'], [/pizza/i, 'pizza'], [/dollar|\$\d|\bcash\b|\bmoney\b|your cut|\brent\b/i, 'cash'],
];
const thing = (t: string) => THINGS.find(([r]) => r.test(t))?.[1];
/** what the hands do with it when nothing else is going on */
const USE: Record<string, string> = { phone: 'phone', cup: 'drink', beer: 'drink', smoke: 'puff', notebook: 'read', paper: 'read', map: 'read', envelope: 'hold', pretzel: 'eat', pie: 'eat', ribs: 'eat', pizza: 'eat', bat: 'hold', hammer: 'hold', wrench: 'hold', crate: 'carry', sack: 'carry', laptop: 'carry', bag: 'carry' };
const OFFER = /^(here\b|take (it|this|these|them|the)|catch\b|for you\b|a present)|\b(here you (go|are)|take this|take these|here\. |put this on|i brought|this is for you)/i;
const COUNT = /\b(one|first)\b[^.]*[.,;:!]?.*\b(two|second|then)\b.*|\bi can count\b|\btwo things\b|\bthree (things|times|patches)\b/i;

/** a spoken line: gesture and thing for the speaker */
function speech(g: Game, e: E, text: string, to: E) {
  const t = text.trim(), k = thing(t), q = /\?["')]*$/.test(t), loud = /!/.test(t); let id = '', prop: string | null | undefined = undefined, dur = 2.2;
  if (OFFER.test(t) && k && k !== 'phone') { give(g, e, to || hero(g), k === 'cash' ? 'cash' : k); return; }
  if (/\b(ha){2,}|\bhaha|^ha!/i.test(t)) { id = 'laugh'; dur = 1.9; }
  else if (/^(shh|psst)|between (us|you and me)|nobody (knows|can know)|keep your voice|\bwhisper|don't tell/i.test(t)) { id = 'whisper'; dur = 3; }
  else if (k === 'phone' && /\b(i|he|she|they)('ll| will)? (call|text|phone)|on the phone|my phone/i.test(t)) { id = 'phone'; prop = 'phone'; dur = 3; }
  else if (COUNT.test(t)) { id = 'count'; dur = 2.8; }
  else if (/^(no|nope|never|don't|stop|forget it|absolutely not)\b/i.test(t)) { id = 'no'; dur = 1.5; }
  else if (/^(sorry|i'm sorry)|\b(miss (her|him|it|them)|is dead|he died|she died|i cried|gone forever)\b/i.test(t)) { id = 'sad'; dur = 3; }
  else if (k === 'cash' && !q) { id = 'cash'; dur = 1.8; }
  else if (k && USE[k] && !q && S.n % 2 === 0 && !/\b(no|never|not)\b/i.test(t.slice(0, 24)) && (k === 'cup' || k === 'beer' || k === 'smoke' || k === 'ribs' || k === 'pretzel' || k === 'pie' || k === 'pizza' ? /\b(my|i|this|good)\b/i.test(t) : false)) { id = USE[k]; prop = k; dur = 3; }
  else if (/\b(over there|that way|up (the )?(north|orchard|there)|north|south|east|west|across the|behind (you|me|the)|on the corner|that (door|house|car|bench|guy)|look at (that|him|her|them))\b/i.test(t) && !q) { id = 'there'; dur = 1.9; }
  else if (/^(you\b|you're|hey|and you)/i.test(t) && (loud || q)) { id = 'point'; dur = 1.4; }
  else if (/^\.\.\.|^(hm+|well|uh|um|let me think|i think)\b/i.test(t)) { id = 'think'; dur = 2.6; }
  else if (/^(yes|yeah|okay|ok|good|fine|exactly|right|sure|deal|true)\b/i.test(t) && !q) { id = 'nod'; dur = 1.3; }
  else if (q) { id = S.n % 3 === 1 ? 'open' : 'shrug'; dur = 1.6; }
  else if (loud) { id = 'big'; dur = 1.7; }
  else { id = ['explain', 'hips', 'explain', 'arms'][S.n % 4]; dur = id === 'explain' ? 2.4 : 4.5; }
  if (prop === undefined && e.prop && S.n - (e.propN || 0) > 1) prop = null; if (prop) e.propN = S.n; act(g, e, id, dur, prop);
}

// ------------------------------------------------------------------ the moments staged by hand
const lie = (g: Game, e: E, blanket = '') => { if (!e || !mine(g, e)) return; S.used.add(e); e.emote = null; e.prop = null; e.lie = 1; e.blanket = blanket; if (e === hero(g)) { e.dir = 'down'; e.faceA = undefined; } };
type Cue = [RegExp, (g: Game, e: E, text: string) => void];
const CUES: Cue[] = [
  [/blanket on you, and a bee/i, (g) => { lie(g, hero(g), 'bee'); const h = person(g, 'Old Hank'); look(h, hero(g)); act(g, h, 'lookdown', 6); }],
  [/unfolds a blanket with a tiger/i, (g, e) => { for (const q of [hero(g) as E, e || g.follower]) if (q) { act(g, q, 'sit', 60); if (mine(g, q)) q.blanket = 'tiger'; } if (e) hold(e, 'chips'); }],
  [/works (by|over) the fire/i, (g, e) => { act(g, e, 'stir', 9, 'spoon'); }],
  [/holds out a wooden cup/i, (g, e) => { look(e, hero(g)); act(g, e, 'offer', 12, 'cup'); }],
  [/^\(A spoon\. The honey/i, (g, e) => { look(e, hero(g)); act(g, e, 'offer', 12, 'honey'); }],
  [/lays the ten crystals on a cloth/i, (g, e) => { act(g, e, 'kneel', 14); put(e, 'cloth'); }],
  [/unscrews a pickle jar and taps/i, (g) => { act(g, person(g, 'Smiley'), 'stir', 7, 'jar'); }],
  [/hands you a heavy kitchen towel/i, (g) => { give(g, person(g, 'Smiley'), hero(g), 'towel'); }],
  [/slide the towel behind the beer/i, (g) => { act(g, hero(g), 'give', 2.2, 'towel'); soon(1.6, () => hold(hero(g), null)); }],
  [/choosing a very loud song/i, (g, e) => { hold(hero(g), 'towel'); const b = person(g, 'Bartender'); if (b && !b.moving) { b.dir = 'up'; b.faceA = undefined; } void e; }],
  [/opens his hand and BLOWS/i, (g, e) => { look(e, hero(g)); act(g, e, 'blow', 2.4); soon(0.7, () => { act(g, hero(g), 'cough', 2.6); (g as any).dust = { x: hero(g).px + 8, y: hero(g).py + 9, t: 1.6 }; }); }],
  [/eats it in one bite/i, (g, e) => { act(g, e, 'eat', 2.4, 'pretzel'); }],
  [/peels something off the back of his phone/i, (g, e) => { act(g, e, 'read', 2.2, 'phone'); soon(1.6, () => give(g, e, hero(g), 'tab')); }],
  [/lifts his hat/i, (g, e) => act(g, e, 'salute', 3)],
  [/bee lands on your sleeve/i, g => act(g, hero(g), 'read', 3.5, 'beenote')], [/^\("BRING ME TEN/i, g => act(g, hero(g), 'read', 6, 'beenote')],
  [/small black notebook/i, (g, e) => { if (e && e !== hero(g)) give(g, e, hero(g), 'notebook'); else act(g, hero(g), 'read', 4, 'notebook'); }], [/^\("SA/i, g => act(g, hero(g), 'read', 9, 'notebook')],
  [/lunchbox with a bicycle lock/i, g => { act(g, hero(g), 'kneel', 9, 'lunchbox'); }], [/^\(Inside, a jar of the Smokehouse sauce/i, g => act(g, hero(g), 'read', 9, 'jar')],
  [/^\(He opens it\. No photos/i, (g, e) => { act(g, e, 'carry', 8, 'laptop'); }],
  [/hands you a heavy sports bag/i, (g, e) => give(g, e, hero(g), 'bag')], [/^\(Inside: bundles of cash/i, g => act(g, hero(g), 'lookdown', 6, 'bag')],
  [/brass door handle/i, (g, e) => act(g, e, 'offer', 4, 'handle')], [/tips the whole jar into his mouth/i, (g, e) => act(g, e || person(g, 'Johnny'), 'drink', 4, 'jar')],
  [/put the hard drive on his desk/i, g => { act(g, hero(g), 'give', 2.4, 'drive'); soon(1.7, () => act(g, hero(g), 'give', 2.2, 'handle')); soon(3.6, () => hold(hero(g), null)); }],
  [/handle comes off in your hand/i, g => act(g, hero(g), 'lookdown', 3, 'handle')], [/takes off his cap/i, (g) => act(g, person(g, 'Smiley'), 'sad', 4)],
  [/ear on a manhole/i, (g, e) => { const w = person(g, 'Wanda') || e; if (w) act(g, w, 'kneel', 8); }], [/lying on the grass on top/i, (g) => lie(g, person(g, 'Syrup'))],
  [/kneels? by the Vespa/i, (g, e) => act(g, e, 'fix', 8, 'spoon')], [/tears open a sack with his teeth/i, (g, e) => act(g, e, 'eat', 3, 'sack')],
  [/hold out the chain/i, g => { const n = person(g, 'Nile'); give(g, hero(g), n, 'chain'); }], [/Tea from a dented kettle/i, g => act(g, hero(g), 'drink', 4, 'cup')],
  [/spins around twice and points/i, (g, e) => act(g, e, 'point', 2.4)], [/standing on a crate, shouting/i, (g, e) => act(g, e, 'big', 4)],
  [/One rock fell out|It's a crystal, long as a finger/i, g => act(g, hero(g), 'listen', 5, 'crystal')], [/lifts? the tablecloth|sits down on the sidewalk/i, (g, e) => act(g, e, 'sit', 8)],
  [/hugs the hood/i, () => { /* staged in story3.ts, with the car */ }], [/feather in your mouth/i, g => { lie(g, hero(g)); const h = person(g, 'Old Hank'); look(h, hero(g)); act(g, h, 'stir', 6, 'stick'); }],
  [/lying on your back|wake up on the (floor|ground)/i, g => lie(g, hero(g))],
];
/** a stage direction in brackets */
function direction(g: Game, text: string) {
  const e = subject(g, text), t = text.toLowerCase(), you = e === hero(g), k = thing(text);
  if (/\b(hands?|gives?|passes|slides|throws|tosses) you\b/.test(t)) { const a = you ? (S.last !== hero(g) ? S.last : null) : e; if (a && k) give(g, a, hero(g), k); else if (k) act(g, hero(g), 'hold', 2.6, k); return; }
  if (!human(e)) return; const D: [RegExp, string, number][] = [[/\blaugh/, 'laugh', 2], [/\bnods?\b/, 'nod', 1.6], [/shakes (his|her) head/, 'no', 1.6], [/\bshrugs?\b/, 'shrug', 1.6], [/\bpoints?\b/, 'there', 2], [/whisper|lowers his voice|leans (in|over|closer)/, 'whisper', 3], [/\bkneel|crouch/, 'kneel', 4], [/looks? up\b/, 'lookup', 2.5], [/looks? (down|at (his|her|your) (shoes|feet|hands))/, 'lookdown', 2.5], [/\bwaves?\b/, 'wave', 2], [/\bcr(y|ies)\b|wipes (his|her) (eyes|nose)|sighs?\b/, 'sad', 3], [/\bcoughs?|sneez/, 'cough', 2], [/\bdrinks?\b|sips?\b|swallow/, 'drink', 2.6], [/\beats?\b|bites?\b|chew/, 'eat', 2.6], [/lights? (one|it|a|up)|smokes?\b(?!house)|exhale/, 'puff', 3], [/writes?|signs? (it|the)/, 'write', 3], [/reads?\b/, 'read', 3], [/counts?\b/, 'count', 2.6], [/clap/, 'clap', 2], [/phone (buzz|ring)/, 'read', 3]];
  const d = D.find(([r]) => r.test(t)); if (d) { act(g, e, d[1], d[2], /phone (buzz|ring)/.test(t) ? 'phone' : ['drink', 'eat', 'puff', 'read', 'write'].includes(d[1]) ? k || ({ drink: 'cup', eat: 'pretzel', puff: 'smoke', read: 'paper', write: 'paper' } as any)[d[1]] : undefined); return; }
  if (k && you && /\b(take|pick|hold|grab|lift|find|got|open|put|carry|snatch)/.test(t)) act(g, e, USE[k] === 'carry' ? 'carry' : 'hold', 3, k); else if (k && !you && /\b(takes?|holds?|pulls?|shows?|unfolds?|opens?|puts?|lifts?)\b/.test(t)) { look(e, hero(g)); act(g, e, USE[k] === 'carry' ? 'carry' : 'offer', 3, k); }
}

/** every line goes through here, a friend's lines too (from = his id) */
export function line(g: Game, text: string, who?: string, from?: string) {
  G = g; if (g.scene !== 'world' || (g.cine && !(g.cine as any).street) || g.drive || !g.r3d) return; S.quiet = 0; S.n++; const own = { focus: S.focus, touch: S.touch, last: S.last, prev: S.prev };
  if (from) { const t = theirs.get(from); S.last = t?.last || null; S.prev = t?.prev || null; } S.focus = S.touch = null;
  try {
    star = from ? g.coop?.others.get(from)?.b || null : null; if (from && !star) return; const me: E = star || g.player;
    if (who && /\(sms\)\s*$/i.test(who)) { if (me && !me.hidden) { act(g, me, 'read', 30, 'phone'); S.last = me; } return; }
    const cue = CUES.find(([r]) => r.test(text)); if (cue) { const e = who ? person(g, who) : subject(g, text); cue[1](g, e, text); if (who && e) { S.prev = S.last; S.last = e; } else if (!S.last || S.last === hero(g)) { const o = [...S.used].find(q => q !== hero(g)); if (o) S.last = o; } if (!who && S.touch && S.touch !== S.last) S.focus = S.touch; return; }
    if (!who) { if (/^\(/.test(text)) direction(g, text); if (S.touch && S.touch !== S.last) S.focus = S.touch; return; }
    const e = person(g, who); if (!e) return; if (S.last !== e) { S.prev = S.last; S.last = e; } if (e.lie) return;
    const to = e === hero(g) ? (S.prev && S.prev !== e ? S.prev : null) : me; if (to) { look(e, to); if (!to.lie) look(to, e); } if (human(e)) speech(g, e, text, to);
  } catch (x) { console.warn('stage', x); }
  finally { star = null; if (from) { theirs.set(from, { last: S.last, prev: S.prev }); Object.assign(S, own); } }
}
export function tick(g: Game, dt: number) {
  for (const e of S.used) if (e.emote?.stage) { e.emote.t += dt; if (e.emote.t >= e.emote.dur) e.emote = null; else if (e.moving) e.emote = null; }
  if (S.later.length) { for (const q of S.later) q.t -= dt; const now = S.later.filter(q => q.t <= 0); S.later = S.later.filter(q => q.t > 0); for (const q of now) q.f(); }
  const d = (g as any).dust; if (d && (d.t -= dt) <= 0) (g as any).dust = null;
  if (!S.used.size && !S.ground.length) return; if (g.ui.active || g.coop?.hearing || (g.cine as any)?.street) { S.quiet = 0; return; } S.quiet += dt; if (S.quiet > (g.busy ? 1.4 : 0.25) || g.scene !== 'world') clear(g);
}
(HOOKS as any).line = line; (HOOKS as any).stage = tick; (HOOKS as any).act = act; (HOOKS as any).give = give; (HOOKS as any).stageOff = clear; (window as any).__stage = { S, line, act, hold, give, clear, person, CUES };
void T; export type { Ent };
