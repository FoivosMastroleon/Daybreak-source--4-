// Emotes: hold SELECT (Tab or G on a keyboard) for the wheel, pick with the stick or the arrows, let go or press A.
// People notice: they wave back, stop to watch you dance, and don't take a middle finger well.
import { T, LW, LH, Dir, input, pads } from './core';
import type { Game } from './game';
import type { Ent } from './world';
import { HOOKS } from './story';
import { PEDS } from './law';
import { streetFight } from './punch';
import { turn, facing } from './walk';
import { lose } from './respect';
import { Hi, UI_C, cutRect } from './ui';
import { sfx } from './sfx';
import { still } from './emoshots';

/** dur 0 = keeps going until you move */
export interface Emote { id: string; name: string; dur: number; face?: 'cam' | 'them'; at: number }
export const EMOTES: Emote[][] = [
  [{ id: 'wave', name: 'Wave', dur: 2.2, face: 'them', at: 0.6 }, { id: 'finger', name: 'Middle finger', dur: 2.6, face: 'them', at: 0.75 }, { id: 'point', name: 'Point', dur: 2.2, face: 'them', at: 0.5 }, { id: 'laugh', name: 'Laugh', dur: 3, face: 'them', at: 0.6 },
    { id: 'clap', name: 'Clap', dur: 2.8, face: 'them', at: 0.6 }, { id: 'shrug', name: 'Shrug', dur: 1.9, at: 0.4 }, { id: 'facepalm', name: 'Facepalm', dur: 2.4, at: 0.4 }, { id: 'salute', name: 'Salute', dur: 2, face: 'them', at: 0.5 }],
  [{ id: 'twostep', name: 'Two-step', dur: 0, face: 'cam', at: 1.6 }, { id: 'robot', name: 'Robot', dur: 0, face: 'cam', at: 1.6 }, { id: 'cheer', name: 'Cheer', dur: 2.6, face: 'cam', at: 0.6 }, { id: 'bow', name: 'Bow', dur: 1.9, face: 'them', at: 0.8 },
    { id: 'flex', name: 'Flex', dur: 0, face: 'cam', at: 1 }, { id: 'pushup', name: 'Push-ups', dur: 0, face: 'cam', at: 2.4 }, { id: 'sit', name: 'Sit down', dur: 0, face: 'cam', at: 99 }, { id: 'lotus', name: 'Lotus', dur: 0, face: 'cam', at: 2.4 }],
  [{ id: 'tree', name: 'The tree', dur: 0, face: 'cam', at: 2.4 }, { id: 'warrior', name: 'The warrior', dur: 0, face: 'cam', at: 2.4 }],
];
const PAGES = ['Talk', 'Moves', 'Yoga'];
type E = Ent & { emote?: any; panic?: number; seat?: any; walk?: any; downT?: number };
export const W = { on: false, page: 0, sel: -1, k: 0, moved: false, t: 0, sticky: false };
let freeT = 0;
const crowd: { e: E; t: number; done?: () => void }[] = [];
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const nm = (e: E) => (e.def as any)?.name || 'Passer-by';
const isCop = (e: E) => e.id.startsWith('cop'), isKid = (e: E) => /^kid|teen/.test(String((e.def as any)?.look || '')), isDog = (e: E) => (e.look as any)?.kind === 'dog';

/** everybody close enough to see it, nearest first */
function around(g: Game, r: number): E[] {
  const p = g.player; return (g.world.ents as E[]).filter(e => !e.hidden && !((e.downT || 0) > 0) && !(e.panic! > 0) && Math.abs((e.z || 0) - (p.z || 0)) < 1.5 && Math.hypot(e.px - p.px, e.py - p.py) < r * T).sort((a, b) => Math.hypot(a.px - p.px, a.py - p.py) - Math.hypot(b.px - p.px, b.py - p.py));
}
/** who you mean: the nearest one, with a strong preference for whoever is in front of you */
function meant(g: Game): E | null {
  const p = g.player, a = facing(p), l = around(g, 5.5).filter(e => !!e.def); let best: E | null = null, bs = 1e9;
  for (const e of l) { const dx = e.px - p.px, dy = e.py - p.py, d = Math.hypot(dx, dy) || 1, s = d * (1.7 - (dx * Math.cos(a) + dy * Math.sin(a)) / d); if (s < bs) { bs = s; best = e; } }
  return best;
}
const look = (g: Game, e: E) => { if (!e.moving && !e.seat) turn(e, Math.atan2(g.player.py - e.py, g.player.px - e.px)); };
/** they stop and turn to you for a moment */
function hold(g: Game, e: E, t: number, emote?: string) {
  if (e.busy || e.seat || crowd.some(c => c.e === e)) return false; e.busy = true; crowd.push({ e, t }); (e as any).lookT = 0; if (emote) (e as any).emoteNext = emote; return true;
}

export function play(g: Game, m: Emote) {
  const p = g.player as any; if (p.moving) return; p.gait = ''; const who = m.face === 'them' ? meant(g) : null;
  if (who) turn(p, Math.atan2(who.py - p.py, who.px - p.px)); else if (m.face) turn(p, m.id === 'pushup' || m.id === 'warrior' ? 0 : Math.PI / 2);
  p.emote = { id: m.id, t: 0, dur: m.dur || 1, end: m.dur, at: m.at, who, seen: false }; sfx.play('tick');
}
export function stop(g: Game) { (g.player as any).emote = null; }

/** what people make of it */
function react(g: Game, id: string, who: E | null) {
  const near = around(g, 6).filter(e => !!e.def && !e.busy && !e.seat), ped = near.filter(e => (e.def as any).ped !== undefined);
  if (id === 'finger') { insult(g, who); return; }
  if (id === 'wave' || id === 'salute' || id === 'bow') {
    if (!who || who.busy) return; look(g, who); if (isDog(who)) { g.ui.bark(nm(who), '(Tail goes left. Tail goes right.)'); return; }
    if (isCop(who)) { g.ui.bark(nm(who), id === 'salute' ? 'At ease, citizen. ...Did you just salute me? Nobody salutes me.' : pick(['Move along. Friendly people make me nervous.', 'I\'m on duty. Hi. But I\'m on duty.'])); return; }
    const t = PEDS[(who.def as any).ped]; hold(g, who, 2.4, t?.rob === 'fight' ? undefined : id === 'bow' ? 'bow' : 'wave');
    g.ui.bark(nm(who), t?.rob === 'fight' ? pick(['Do I know you?', 'What. WHAT.', 'Keep that hand where I can see it.']) : id === 'bow' ? pick(['Oh! A gentleman. In a hoodie.', 'Your Majesty.']) : pick(['Hey, Mars!', 'Hi! ...Who is that?', 'Morning! Or evening. Whatever this is.', 'Hello! Do I owe you money?'])); return;
  }
  if (id === 'point') { if (who && !who.busy) { look(g, who); g.ui.bark(nm(who), isCop(who) ? 'Point that somewhere else, sir.' : pick(['What? Is there something on my face?', 'Me? What did I do?', 'Rude. My mother pointed once. Look where she is now.'])); } return; }
  if (id === 'laugh') { if (who && !who.busy) { look(g, who); const t = PEDS[(who.def as any).ped]; if (t?.rob === 'fight' && Math.random() < 0.5) { g.ui.bark(nm(who), 'Something FUNNY?'); return; } g.ui.bark(nm(who), pick(['What\'s so funny? Tell me. I need this.', 'Ha! ...I have no idea what we\'re laughing at.', 'Is it the hat? It\'s the hat.'])); } return; }
  if (id === 'clap' || id === 'cheer') { for (const e of ped.slice(0, 2)) { look(g, e); hold(g, e, 2.2, Math.random() < 0.6 ? 'clap' : undefined); } if (ped[0]) g.ui.bark(nm(ped[0]), pick(['Who are we clapping for?', 'YEAH! ...What happened?', 'Finally, somebody appreciates this street.'])); return; }
  if (id === 'twostep' || id === 'robot') {
    const c = near.find(isCop); let n = 0; for (const e of ped) if (n < 4 && hold(g, e, 6 + Math.random() * 2, n === 1 ? id : n > 1 && Math.random() < 0.5 ? 'clap' : undefined)) { look(g, e); n++; }
    if (c) g.ui.bark(nm(c), 'Sir. Sir. This is a sidewalk, not a wedding.'); else if (ped[0]) g.ui.bark(nm(ped[0]), id === 'robot' ? pick(['He\'s broken. Somebody turn him off and on again.', 'Pay the man, he\'s silver on the inside.']) : pick(['Okay, he\'s actually good.', 'Go Mars! Go Mars!', 'My uncle danced like that. Once.']));
    if (n >= 2 && g.flag('danceDay') !== g.day) { g.set('danceDay', g.day); g.addMoney(n); g.ui.toast(`SOMEBODY THREW YOU $${n}`); g.save.respect = (g.save.respect || 0) + 1; }
    return;
  }
  if (id === 'flex') { if (ped[0]) { look(g, ped[0]); g.ui.bark(nm(ped[0]), pick(['Is that... it?', 'Careful, you\'ll pull something.', 'Wow. Both of them.'])); } return; }
  if (id === 'pushup') { if (ped[0]) { look(g, ped[0]); g.ui.bark(nm(ped[0]), pick(['That\'s one. That\'s... still one.', 'My grandma goes lower than that.', 'You know people spit there, right?'])); } return; }
  if (id === 'tree' || id === 'warrior' || id === 'lotus') { if (ped[0]) { look(g, ped[0]); g.ui.bark(nm(ped[0]), pick(['He\'s doing the yoga. In the street. Of course he is.', 'Shh. He\'s having a moment.', 'Is he okay? Should we call somebody?'])); } }
}
/** the middle finger: random people and cops come straight at you, people of the story remember it, kids film it */
function insult(g: Game, e: E | null) {
  if (!e) { g.ui.toast('NOBODY SAW IT. THE SKY DID.'); return; } const d = e.def as any, name = nm(e);
  if (isDog(e)) { g.ui.bark(name, '(He looks at the finger. He thinks it\'s a treat.)'); return; }
  if (isKid(e)) { look(g, e); g.ui.bark(name, 'I got that on VIDEO, old man!'); if (!(e as any).fingered) { (e as any).fingered = true; lose(g, 1, 'HE\'S A KID'); } return; }
  if (e.busy || (g as any).calmT > g.clock) return; look(g, e); (e as any).walk = null; (e as any).roam = undefined; HOOKS.standUp?.(g, e);
  if (isCop(e)) { g.runScript(async () => { g.ui.bark(name, pick(['Oh, that\'s how it is? THAT\'S how it is?', 'Put it down. The finger. PUT THE FINGER DOWN!', 'I went to the academy for this moment.'])); await g.wait(1.1); stop(g); g.addWanted(1); await g.trainerEncounter(e); }); return; }
  if (d.trainer && !g.flag(d.trainer.flag)) { g.runScript(async () => { g.ui.bark(name, 'You\'re dead.'); await g.wait(0.9); stop(g); await g.trainerEncounter(e); }); return; }
  if (d.ped === undefined) { g.ui.bark(name, pick(['Very nice. I\'ll tell your mother which one you used.', 'Put that away, you\'ll need it to type.', 'After everything I did for you. Which is nothing. But still.', 'Same to you, Mars. Same to you.'])); if (!(e as any).fingered) { (e as any).fingered = true; lose(g, 1, 'THAT WAS UNNECESSARY'); } return; }
  e.moving = false; e.px = e.x * T; e.py = e.y * T; e.bubble = '!'; e.bubbleT = 1; void Promise.resolve(g.runScript(async () => { await g.wait(0.55); stop(g); })).then(() => { if (!g.busy && g.scene === 'world') streetFight(g, e); });
}

/** once a frame on foot. true = the wheel has the controls */
export function update(g: Game, dt: number): boolean {
  const p = g.player as any, was = p.emote;
  if (W.on) { wheel(g, dt); return true; }
  if (input.hit('emote')) { open(g); return true; }
  if (!g.flag('emoteTip') && (freeT += dt) > 6 && !g.ui.toasts.length) { g.set('emoteTip'); g.ui.toast(pads.used ? 'HOLD SELECT: EMOTES' : 'HOLD TAB: EMOTES'); g.ui.toast(pads.used ? 'CLICK THE RIGHT STICK: OBJECTIVE' : 'O: SHOW THE OBJECTIVE'); }
  if (was) {
    was.t += dt; if (!was.seen && was.t >= was.at) { was.seen = true; if (!g.coop?.guest) react(g, was.id, was.who && !was.who.hidden ? was.who : null); }
    const v = input.vec(); if ((v.x || v.y || ['jump', 'x', 'a', 'b', 'run', 'form'].some(k => input.hit(k))) && was.t > 0.12 || (was.end && was.t >= was.end)) { p.emote = null; if (input.hit('b') || input.hit('run')) input.pressed.delete('b'); }
  }
  return false;
}
/** everybody who stopped for you, every frame wherever you are */
export function tickCrowd(g: Game, dt: number) {
  const p = g.player as any; if (p.emote && (p.moving || p.punchT > 0 || p.hurtT > 0 || p.rollT > 0 || p.jumpT > 0 || g.drive || g.scene !== 'world')) p.emote = null; if (W.on && (g.busy || g.scene !== 'world')) W.on = false;
  W.k += ((W.on ? 1 : 0) - W.k) * Math.min(1, dt * 14);
  for (let i = crowd.length - 1; i >= 0; i--) {
    const c = crowd[i], e = c.e as any; c.t -= dt; e.lookT = (e.lookT || 0) + dt; if (!e.moving && !e.emote) look(g, c.e);
    if (e.emoteNext && e.lookT > 0.35 && !e.moving) { e.emote = { id: e.emoteNext, t: 0, dur: 2 }; e.emoteNext = undefined; } if (e.emote) e.emote.t += dt;
    if (c.t <= 0 || !g.world.ents.includes(c.e) || e.panic > 0 || e.hurtT > 0) { crowd.splice(i, 1); e.emote = null; e.emoteNext = undefined; if (!(e.panic > 0) && !(e.downT > 0)) e.busy = false; e.wanderT = 0.6; }
  }
}
export function open(g: Game) {
  const p = g.player as any; if (p.moving && !p.t) p.moving = false; if (g.drive || g.busy || (g as any).form || (p.jumpT || 0) > 0) { if ((g as any).form) g.ui.toast('NO HANDS. NO EMOTES.'); return; }
  W.on = true; W.sel = -1; W.moved = false; W.sticky = false; W.t = 0; sfx.play('open');
}
const slots = () => EMOTES[W.page].length;
function wheel(g: Game, dt: number) {
  W.t += dt; const n = slots(), close = (snd = true) => { W.on = false; if (snd) sfx.play('close'); }, go = () => { const m = EMOTES[W.page][W.sel]; close(false); if (m) play(g, m); };
  const st = input.rstick || input.stick;   // either stick picks
  if (st) { const a = Math.atan2(st.y, st.x), i = Math.round(((a + Math.PI / 2) / (Math.PI * 2)) * n); const s = ((i % n) + n) % n; if (s !== W.sel) { W.sel = s; sfx.play('move'); } W.moved = true; }
  else for (const [k, d] of [['left', -1], ['right', 1], ['up', -1], ['down', 1]] as [string, number][]) if (input.hit(k)) { W.sel = W.sel < 0 ? (k === 'left' ? n - 1 : k === 'right' ? 1 % n : k === 'up' ? 0 : Math.floor(n / 2)) : (W.sel + d + n) % n; W.moved = true; sfx.play('move'); }
  if (input.hit('x') || input.hit('tabr') || input.hit('tabl')) { W.page = (W.page + (input.hit('tabl') ? EMOTES.length - 1 : 1)) % EMOTES.length; W.sel = Math.min(W.sel, slots() - 1); sfx.play('select'); return; }
  if (input.hit('a') && W.sel >= 0) { go(); return; }
  if (input.hit('b') || input.hit('start') || input.hit('map')) { close(); return; }
  if (!input.isHeld('emote') && W.moved && W.sel >= 0 && !W.sticky) { go(); return; }
  if (!input.isHeld('emote') && !W.moved) W.sticky = true;   // let go without choosing: it stays open, A picks
  if (input.hit('emote')) close();
}
export function render(g: Game, hi: Hi) {
  if (W.k < 0.02) { if (!W.on) W.sticky = false; return; } const k = W.k, e = 1 - Math.pow(1 - k, 3), cx = LW / 2, cy = LH / 2 - 2, R = 58, L = EMOTES[W.page], n = L.length, step = Math.PI * 2 / n;
  const pics = L.map(m => still(g, m.id));
  hi.vec(c => {
    c.globalAlpha = e; c.fillStyle = 'rgba(8,9,11,0.55)'; c.fillRect(0, 0, LW, LH);
    for (let i = 0; i < n; i++) {
      const on = i === W.sel, a = -Math.PI / 2 + i * step, r0 = 25, r1 = R * (0.9 + 0.1 * e) + (on ? 3 : 0), g0 = Math.min(0.024, step * 0.1), h = Math.min(step / 2, 0.55);
      c.beginPath(); c.arc(cx, cy, r1, a - h + g0, a + h - g0); c.arc(cx, cy, r0, a + h - g0 * 2.2, a - h + g0 * 2.2, true); c.closePath(); c.fillStyle = on ? UI_C.accent : 'rgba(17,20,24,0.92)'; c.fill();
      const im = pics[i], x = cx + Math.cos(a) * (r0 + r1) / 2, y = cy + Math.sin(a) * (r0 + r1) / 2, s = on ? 34 : 30; if (im) { c.save(); c.beginPath(); c.arc(cx, cy, r1, a - h + g0, a + h - g0); c.arc(cx, cy, r0, a + h - g0, a - h + g0, true); c.closePath(); c.clip(); c.drawImage(im, x - s / 2, y - s / 2, s, s); c.restore(); }
    }
    c.fillStyle = 'rgba(12,14,17,0.94)'; c.beginPath(); c.arc(cx, cy, 23.4, 0, 7); c.fill();
  });
  const m = L[W.sel]; const col = `rgba(243,238,226,${e})`;
  if (m) { const w = m.name.split(' '); w.forEach((q, i) => hi.text(cx, cy - 4 - (w.length - 1) * 3.6 + i * 7.4, q, col, 'm', 'center', undefined, 40, 900)); } else hi.text(cx, cy - 3, 'EMOTES', col, 's', 'center', undefined, undefined, 800, 0.08);
  // pages
  const tw = PAGES.map(q => Hi.width(q.toUpperCase(), 's', 800) + 12), W0 = tw.reduce((a, b) => a + b, 0); let x = cx - W0 / 2; PAGES.forEach((q, i) => { const w = tw[i], X = x; if (i === W.page) hi.vec(c => { c.globalAlpha = e; cutRect(c, X, 8, w, 9, 2); c.fillStyle = UI_C.accent; c.fill(); }); hi.text(X + w / 2, 9.8, q.toUpperCase(), i === W.page ? UI_C.accentDk : `rgba(243,238,226,${0.7 * e})`, 's', 'center', undefined, undefined, 800); x += w; });
  hi.text(cx, LH - 12, pads.used ? 'Either stick: choose  ·  let go of Select or A: do it  ·  LB / RB: page  ·  B: close' : 'Arrows: choose  ·  let go of the key or Z: do it  ·  Q / E: page  ·  X: close', `rgba(243,238,226,${0.75 * e})`, 'xs', 'center', 'rgba(0,0,0,0.7)', LW - 12, 600);
}
void (0 as unknown as Dir);
(window as any).__emo = { W, EMOTES, play, open, crowd };
