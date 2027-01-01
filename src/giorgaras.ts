// Giorgaras' kiosk by Panorama's east gate. Giorgaras (huge, mustache, a voice from the depths of hell) and his
// best friend Ferip watch everyone who goes in and out of the park. No mission: they work like a security camera.
// Stay in their sight and a bar fills; when it's full they phone the police. If the cops then arrest you,
// Giorgaras and Ferip "get their share": your stuff ends up behind their counter.
// Online every player has his own bar, his own phone call and his own stuff behind the counter; what the two of them say is heard by whoever is near.
import { T, LW } from './core';
import { HOOKS, SCRIPTS } from './story';
import type { Game } from './game';
import type { Ent } from './world';
import { LOOKS, ITEMS } from './data';
import { lineOfSight } from './law';
import { Hi, UI_C, panel } from './ui';
import { sfx } from './sfx';

const GG = 'Big Gus', FR = 'Phil';
const pick = <X>(a: X[]) => a[Math.floor(Math.random() * a.length)];
const DRUGS = ['coke', 'lsd', 'peyote', 'dmt', 'mdma', 'ecstasy', 'kalizoap', 'amanita', 'madhoney'];
const EYES = 7;            // tiles they can see
const FILL = 9;            // seconds of being watched before the phone call (less if you look guilty)

LOOKS.giorgaras = { skin: '#d8a47c', hair: '#2a2420', style: 'short', shirt: '#ece6d8', pants: '#3a3a44', shoes: '#2a2a2a', mustache: true, fat: true };
LOOKS.ferip = { skin: '#c89470', hair: '#a0a0a0', style: 'cap', cap: '#22305a', shirt: '#e8e8e8', jacket: '#2a3e7a', pants: '#2a3e7a', shoes: '#f4f4f4', shades: '#1a1a1a' };

/** one of them says something, loud enough for a friend who's near */
const bark = (g: Game, who: string, text: string) => { g.ui.bark(who, text); g.coop?.heard(text, who); };
let watch = 0, cool = 0, halfBark = false, lastSeer: Ent | null = null;
const guilty = (g: Game) => DRUGS.some(d => (g.save.bag[d] || 0) > 0) || g.zoapT > 0 || Object.values(g.drugT).some(t => t > 0);

/** their eyes follow whoever is nearest: me or a friend. Only where these people are mine to move */
function eyes(g: Game) {
  if (g.save.map !== 'panorama' || g.scene !== 'world' || g.cine || g.coop?.pics) return; const L = [g.player, ...(g.coop?.bodies() || [])].filter(p => !p.hidden);
  for (const e of g.world.ents) { if (e.hidden || e.moving || (e.id !== 'giorgaras' && e.id !== 'ferip') || g.busy) continue; let p: Ent | null = null, bd = EYES; for (const q of L) { const d = Math.hypot(e.x - q.x, e.y - q.y); if (d <= bd && lineOfSight(g, e.x, e.y, q.x, q.y)) { bd = d; p = q; } } if (p) e.dir = Math.abs(p.x - e.x) > Math.abs(p.y - e.y) ? (p.x > e.x ? 'right' : 'left') : (p.y > e.y ? 'down' : 'up'); }
}
function tick(g: Game, dt: number) {
  eyes(g);
  const here = g.save.map === 'panorama' && g.scene === 'world' && !g.cine && !g.busy && !g.drive && !g.hiding && !g.player.hidden;
  if (!here) { watch = Math.max(0, watch - dt / 4); return; }
  if (cool > 0) { cool -= dt; watch = 0; return; }
  const p = g.player;
  const seers = g.world.ents.filter(e => !e.hidden && (e.id === 'giorgaras' || e.id === 'ferip') && Math.hypot(e.x - p.x, e.y - p.y) <= EYES && lineOfSight(g, e.x, e.y, p.x, p.y));
  if (!seers.length) { watch = Math.max(0, watch - dt / 6); if (watch < 0.3) halfBark = false; return; }
  lastSeer = seers[0];
  if (!g.flag('gfWarned')) { g.set('gfWarned'); g.ui.toast('BIG GUS IS WATCHING YOU'); bark(g, GG, '...Mmmmh. I see you.'); sfx.play('growl'); }
  const rate = (1 / FILL) * (guilty(g) ? 1.6 : 1) * (g.wanted > 0 ? 2 : 1) * (seers.length > 1 ? 1.25 : 1);
  watch = Math.min(1, watch + rate * dt);
  if (watch > 0.55 && !halfBark) { halfBark = true; if (Math.random() < 0.5) bark(g, FR, pick(['Gus. The hoodie. Again.', 'He\'s looking at us, Gus.', 'Should I get the phone?'])); else { bark(g, GG, pick(['Mmmmmh. Suspicious.', 'Phil. The phone.', 'I don\'t like his eyes. Red.'])); sfx.play('growl'); } }
  if (watch >= 1) {
    watch = 0; cool = 75; halfBark = false;
    g.set('gfSnitchAt', g.save.time); g.set('gfCalls', (g.flag('gfCalls') || 0) + 1);
    if (g.wanted < 2) g.addWanted(2 - Math.floor(g.wanted));
    g.ui.toast('BIG GUS CALLED THE COPS'); sfx.play('growl');
    bark(g, GG, pick(['HELLO. POLICE. THE HOODIE IS BACK.', 'Officer. It\'s me. Yes. Him again. East gate.', 'POLICE? Big Gus. Come. Bring the big car.']));
  }
}

function drawBar(g: Game, hi: Hi) {
  if (watch < 0.02 || g.save.map !== 'panorama' || g.scene !== 'world' || g.cine) return;
  const w = 118, x = LW / 2 - w / 2, y = 29, k = watch;
  panel(hi, x, y, w, 15, { r: 7 });
  const who = lastSeer?.id === 'ferip' ? 'PHIL' : 'BIG GUS';
  hi.text(x + 7, y + 2.3, `\u25C9 ${who} IS WATCHING`, k > 0.7 ? '#ff6a6a' : UI_C.text, 'xs', 'left', undefined, w - 14, 800);
  hi.vec(c => {
    c.fillStyle = 'rgba(243,238,226,0.16)'; c.beginPath(); c.rect(x + 7, y + 9.8, w - 14, 2.2); c.fill();
    const hue = 40 - 40 * k; c.fillStyle = `hsl(${hue},90%,${55 + Math.sin(g.clock * 10) * (k > 0.7 ? 8 : 0)}%)`;
    c.beginPath(); c.rect(x + 7, y + 9.8, (w - 14) * k, 2.2); c.fill();
  });
}

// ---------------- talking to them ----------------
SCRIPTS.giorgaras = async (g: Game) => {
  if (!g.flag('metGiorgaras')) {
    g.set('metGiorgaras');
    await g.say('...Mmmmmmh. New face.', GG);
    await g.say('I know every face that goes into this park. And every face that comes out. Usually they are different faces.', GG);
    await g.say('This is Phil. Phil, say hello.', GG);
    await g.say('Hello.', FR);
    await g.say('(His voice comes up from somewhere under the kiosk. Under the street. Under the city.)');
  } else await g.say(pick(['Mmmmh. You again.', 'Buy something or walk. Standing is suspicious.', 'Phil, write down: the hoodie, four-fifteen.', 'I am watching the gate. The gate is watching you.']), GG);
  const stash = g.flag('gfStash') as { money: number; items: Record<string, number> } | null;
  const haveStash = !!stash && Object.values(stash.items).some(n => n > 0);
  for (;;) {
    const opts = ['BUY SOMETHING', 'ASK ABOUT THE RUMORS', ...(haveStash ? ['ASK ABOUT YOUR STUFF'] : []), 'LEAVE'];
    const i = await g.ask('Mmmmh?', opts, GG, opts.length - 1);
    const o = opts[i];
    if (!o || o === 'LEAVE') { await g.say(pick(['Go. I see you anyway.', 'Mmmh. Bye bye.']), GG); return; }
    if (o === 'BUY SOMETHING') { await g.say('Cigarettes, water, newspapers. And lottery. Nobody wins. I win.', GG); await g.shop(['water', 'cola', 'chips', 'choco', 'beer'], GG); continue; }
    if (o === 'ASK ABOUT THE RUMORS') {
      await g.say('Rumors? People say we talk to the police.', GG);
      await g.say('We don\'t talk to the police.', FR);
      await g.say('Mmmmh. The police talk to US. Different thing.', GG);
      await g.say('(Phil nods slowly, like a man agreeing with the weather.)');
      continue;
    }
    if (o === 'ASK ABOUT YOUR STUFF' && stash) {
      await g.say('Your stuff? Ah. The "lost and found". Very lucky. Somebody found it. Somebody gave it to us. For safety.', GG);
      for (;;) {
        const ids = Object.keys(stash.items).filter(k => stash.items[k] > 0 && ITEMS[k]);
        if (!ids.length) { await g.say('Finished. Everything back. Now we are friends, mmmh? No. But okay.', GG); g.set('gfStash', null); break; }
        const list = [...ids.map(k => `${ITEMS[k].name} x${stash.items[k]}  $10 each`), 'NO THANKS'];
        const k = await g.ui.choose(list, { cancel: list.length - 1, rich: { kind: 'shop', title: `"FINDER'S FEE"`, right: `$${g.save.money}`, foot: '"Everything safe."', rows: ids.map(q => ({ name: ITEMS[q].name, icon: ITEMS[q].icon, color: ITEMS[q].color, price: '$10', own: `${stash.items[q]} LEFT`, desc: ITEMS[q].desc })) } });
        if (k < 0 || k >= ids.length) break;
        if (g.save.money < 10) { await g.say('Ten dollars. Finder\'s fee. Phil found it personally.', GG); break; }
        const id = ids[k]; g.addMoney(-10); stash.items[id]--; g.save.bag[id] = (g.save.bag[id] || 0) + 1; g.set('gfStash', stash); g.ui.toast(`+1 ${ITEMS[id].name.toUpperCase()} (YOURS ANYWAY)`);
      }
      if (stash.money > 0) await g.say(`And your $${stash.money}? What money. Phil, you saw money?`, GG), await g.say('No money.', FR);
      continue;
    }
  }
};
SCRIPTS.ferip = async (g: Game) => {
  await g.say(pick([
    'Big Gus sees everything. I see what Big Gus doesn\'t see. Between us: nothing escapes.',
    'Backgammon? No. I don\'t play with people who lose to the police.',
    'Thirty-one years we sit here. Big Gus on the left, me on the right. One time we switched. Terrible day.',
    'Police? We don\'t know any police. Except Dave. And Steve. And the tall one.',
    'You know what is the best thing in the world? A chair, in the shade, and somebody else\'s problem.',
  ]), FR);
};
SCRIPTS.obj_shelter = async (g: Game) => {
  await g.say('(You sit on the bench under the wooden shelter at the top of the hill. Antennas, balconies, laundry, and far away the harbor bridge, glowing like it\'s on a phone screen.)');
  if (g.zoapT > 0 || Object.values(g.drugT).some(t => t > 0)) await g.say('(The city breathes in. The city breathes out. You were here the whole time.)');
  const i = await g.ask('Stay a while?', ['REST HALF AN HOUR', 'GET UP'], undefined, 1);
  if (i === 0) { g.save.time += 30; g.heal(); g.ui.toast('RESTED: CREW HEALED'); }
};
// the kiosk itself: Giorgaras at Panorama; at the square the kiosk is Agapoulas'
const kioskPrev = SCRIPTS.obj_kiosk;
SCRIPTS.obj_kiosk = async (g: Game, e: any) => {
  if (g.save.map === 'panorama') return SCRIPTS.giorgaras(g, e);
  if (kioskPrev) return kioskPrev(g, e);
  const k = g.world.ents.find(x => x.id === 'kiosk' && !x.hidden);
  if (k && k.def?.script && SCRIPTS[k.def.script]) return SCRIPTS[k.def.script](g, k);
};

// ---------------- the share: arrested after their call = your stuff goes to them ----------------
const arrestPrev = HOOKS.onArrest;
HOOKS.onArrest = async (g: Game, lost: number) => {
  if (arrestPrev) await arrestPrev(g, lost);
  const at = g.flag('gfSnitchAt'); if (at === undefined || at === null || g.save.time - at > 36 * 60) return;
  g.set('gfSnitchAt', null);
  const stash = (g.flag('gfStash') as { money: number; items: Record<string, number> } | null) || { money: 0, items: {} };
  let took = 0;
  for (const d of DRUGS) { const n = g.save.bag[d] || 0; if (n > 0) { stash.items[d] = (stash.items[d] || 0) + n; g.save.bag[d] = 0; took += n; } }
  stash.money += lost; g.set('gfStash', stash);
  await g.say(`(${g.coop ? 'An hour later' : 'Next morning'} the whole street knows: Big Gus and Phil got "a little thank-you" from the station.${took ? ' Your stash. ' : ' '}Your $${lost}. Behind their counter now.)`);
  await g.say('Snitches. I KNEW it. That fat... I\'m going to Skyline Park.', 'MARS');
};

const tickPrev = HOOKS.tick;
HOOKS.tick = (g: Game, dt = 1 / 60) => { tick(g, dt); return tickPrev ? tickPrev(g, dt) : undefined; };
(HOOKS.own = HOOKS.own || []).push(tick);   // a co-op guest is watched too
const hudPrev = HOOKS.hud;
HOOKS.hud = (g: Game, hi: Hi) => { if (hudPrev) hudPrev(g, hi); drawBar(g, hi); };
(window as any).__gf = { get watch() { return watch; }, set watch(v: number) { watch = v; }, get cool() { return cool; } };
void T;
(window as any).__hooks = HOOKS;
