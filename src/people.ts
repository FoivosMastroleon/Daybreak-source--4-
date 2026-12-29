// PEOPLE (MENU: PEOPLE): the cast as cards. People you've met show their face, role and a few lines about them;
// the rest are face-down "?" cards. Meeting someone = they talk to you (dialogue, a fight intro, a text).
import { LW, LH, input, pads } from './core';
import { Hi, UI_C, panel, wrapW, cutRect } from './ui';
import { ink, backdrop, glide, since, slab, foot, tag, caption } from './kit';
import { LOOKS } from './data';
import type { Game } from './game';
import { sfx } from './sfx';
import { HOOKS } from './story';

export interface Person { key: string; name: string; look: string; role: string; color: string; names: string[]; traits: string[]; had?: (g: Game) => boolean }

const RED = '#d8483a', GOLD = '#e0a930', TEAL = '#2aa8b0', PURPLE = '#8a4ac8', GREEN = '#3aa860', LILAC = '#b08ad8', ORANGE = '#e07a30', BLUE = '#3a7ad8';
const f = (k: string) => (g: Game) => !!g.flag(k);

export const PEOPLE: Person[] = [
  { key: 'marmito', name: 'MARS', look: 'player', role: 'That\'s you. Professional stoner.', color: GREEN, names: ['MARS'], had: () => true, traits: [
    'Marcus Miller. Lives alone in an apartment on Daybreak Square. Black hoodie, hood up, always.',
    'Addicted to: Cali Zoap, the sofa, and avoiding responsibility.',
    'Criminal record: clean. Somehow.',
    'Special talent: getting dragged into everybody else\'s business.'] },
  { key: 'tamaloo', name: 'TANK', look: 'tamaloo', role: 'The neighbor. Player 2.', color: GREEN, names: ['TANK'], traits: [
    'Lives next door. Shares the last of the good stuff on the 3:40 night bus.',
    'Always ready for a fight he didn\'t start.',
    'Addicted to: energy drinks and other people\'s bad ideas.'] },
  { key: 'petar', name: 'PETE', look: 'petar', role: 'Best friend, since the shoe. Hood up.', color: LILAC, names: ['PETE'], had: f('petarJoined'), traits: [
    'Knows everyone in Skyline Park. Everyone owes him a favor or a fiver.',
    'Catchphrase: "Would you also like some skunk?"',
    'Grows "herbs" in his room. His mother has never once believed the word.',
    'Lives with his mother on Mill St.'] },
  { key: 'petarMom', name: 'PETE\'S MOM', look: 'petarMom', role: 'Feeds the whole block.', color: LILAC, names: ['PETE\'S MOM'], had: f('momCarDone'), traits: [
    'Drives a little white Fiat and loves it like a second son. A better son.',
    'Thinks everybody is too thin. The cure is always cherry pie.',
    'Screams on the phone so loud the whole street hears both sides.'] },
  { key: 'giorgio', name: 'VINCENT', look: 'giorgio', role: 'Boss of BYTE ME.', color: TEAL, names: ['VINCENT'], had: f('metGiorgio'), traits: [
    'Owns the internet cafe on Pluto St, and more of the square than anybody knows.',
    'Calls everybody "champ". Has never once asked anybody\'s name.',
    'Nice suit, bad eyes. Gets nervous every time somebody says "Johnny".'] },
  { key: 'morello', name: 'PINKY', look: 'morello', role: 'Vincent\'s shadow.', color: TEAL, names: ['PINKY'], had: f('toolsDelivered'), traits: [
    'White hair, rave glasses, and a red CBR he will fight you for.',
    'Says "Sweet dreams" right before the bad news.',
    'Knows where everybody lives. Mentions it a lot.'] },
  { key: 'gioni', name: 'JOHNNY', look: 'gioni', role: 'Mafia boss of the square.', color: RED, names: ['JOHNNY'], had: f('ch1Done'), traits: [
    'Ran Daybreak Square for years from the back room of the Smokehouse, his barbecue place: drugs, guns, stolen cars.',
    'Sentenced to five years in prison. Got out the day before this story starts.',
    'Wants his square back, his rent back, and respect. In that order.',
    'Short temper, long memory, very big gold chain.'] },
  { key: 'chelo', name: 'SMILEY', look: 'chelo', role: 'Johnny\'s right hand.', color: RED, names: ['SMILEY'], had: f('ch2Start'), traits: [
    'Smiles a lot. Means none of it.',
    'Kept Johnny\'s business "warm" while the boss was inside. Kept some of the money warm too.',
    'Blue tracksuit, white cap, fast hands.'] },
  { key: 'kiosk', name: 'HONEY BOB', look: 'kiosk', role: 'The kiosk on the square.', color: GOLD, names: ['HONEY BOB'], had: f('rentKiosk'), traits: [
    'Has sold pretzels and cigarettes on the square for thirty years.',
    'Calls everybody "honey". Pays nobody. Not even Johnny. Yet.',
    'Hears every rumor first, then sells those too.'] },
  { key: 'nezoski', name: 'NASH', look: 'nezoski', role: 'Kingpin of Skyline Park.', color: PURPLE, names: ['NASH'], traits: [
    'Glasses and a suit. Looks like your bank. Worse terms.',
    'His boys run the dealers in the park and sell stolen cars to Duke.',
    'Speaks very calmly. His accountants are very nervous people.'] },
  { key: 'bino', name: 'BEANS', look: 'bino', role: 'Hustler with big plans.', color: GREEN, names: ['BEANS', 'BEANS'], had: f('ch4Deal'), traits: [
    'Gold chain, big plans, no money.',
    'Owes everybody on the square 400 dollars. Everybody.',
    'Addicted to: coffee (three a morning) and "other things" (four).'] },
  { key: 'nek', name: 'ZEKE THE FREAK', look: 'nek', role: 'Beans\' partner in crime.', color: GREEN, names: ['ZEKE THE FREAK', 'ZEKE'], traits: [
    'People call him "the Freak" because of his... personality.',
    'Laughs at the wrong moments. Usually during the plan.',
    'Should never be left alone with a lighter.'] },
  { key: 'kormaz', name: 'SAINTS PRESIDENT', look: 'biker2', role: 'Boss of the Rust Saints MC.', color: ORANGE, names: ['SAINTS PRESIDENT'], traits: [
    'Moved in on the square while Johnny was in prison. Quietly. Politely.',
    'You keep your mouth shut, the Saints keep you safe. For a fee.',
    'Holds court at the clubhouse on Orchard St: a bar, a pool table, a lot of tattoos.'] },
  { key: 'karaflodemon', name: 'INKWELL', look: 'karaflodemon', role: 'Boss of the Redline crew.', color: PURPLE, names: ['INKWELL'], traits: [
    'Tattooed half of Redline with his own hands.',
    'Red hoods, three crews, three corners of the square.',
    'Fights with his brothers Nitro and Alejandro. Goes down like a falling statue.'] },
  { key: 'nio', name: 'NITRO', look: 'nio', role: 'Redline. The driver.', color: PURPLE, names: ['NITRO'], traits: [
    'Inkwell\'s brother. Drives the Redline van on Grand Avenue.',
    'Never leaves anybody behind. Except Alejandro, that one time.'] },
  { key: 'alejandro', name: 'ALEJANDRO', look: 'alejandro', role: 'Redline. The other brother.', color: PURPLE, names: ['ALEJANDRO'], traits: [
    'The third brother. Green shirt, black jacket, blond hair.',
    'Got left behind at the playground once. Still brings it up at dinner.'] },
  { key: 'stavros', name: 'DUKE', look: 'stavros', role: 'Chop shop, Grand Avenue.', color: GOLD, names: ['DUKE'], had: f('momCarFree'), traits: [
    'Duke Auto buys anything with wheels and asks nothing.',
    'No questions, no receipts, no mirrors.',
    'Has a cousin at the police station. Has a cousin everywhere.'] },
  { key: 'lefteris', name: 'FAST LARRY', look: 'lefteris', role: 'Street racer.', color: BLUE, names: ['FAST LARRY', 'LARRY'], traits: [
    'Undefeated on Grand Avenue. He will tell you himself.',
    'His lucky racing helmet smells of victory and garlic.',
    'Laughs so hard at losers that his sunglasses fall off.'] },
  { key: 'badluck', name: 'MR BADLUCK', look: 'badluck', role: 'Philosopher. Owner of The Map.', color: BLUE, names: ['MR BADLUCK'], traits: [
    'Seventy years young. Sailor, philosopher, owner of The Map cafe-bar.',
    'His mint-green 1974 Vespa has not moved since 1994. He says it\'s resting.',
    'Carries a silver dollar from 1794 he calls lucky. It isn\'t.',
    'Quotes Benjamin Franklin at the people who come to collect money from him.'] },
  { key: 'twins', name: 'ANDY & RANDY', look: 'twin', role: 'The twins at The Map.', color: BLUE, names: ['ANDY', 'RANDY'], traits: [
    'Mr BadLuck\'s helpers. Finish each other\'s jokes. Badly.',
    'Can carry a marble statue like a sleeping uncle.'] },
  { key: 'arman', name: 'DASH', look: 'arman', role: 'Johnny\'s delivery man. One of his best.', color: RED, names: ['DASH'], traits: [
    'Rides a white scooter with a red box round the square from morning to night. Thirty-two deliveries a day.',
    'Delivers brisket, ribs, coffee and envelopes. Never asks what\'s in the envelopes.',
    'Loyal to Johnny, but keeps out of the business. "I just deliver, bro."',
    'Knows every door on the Eastside and every dog behind them.'] },
  { key: 'giorgaras', name: 'BIG GUS', look: 'giorgaras', role: 'The kiosk at Skyline Park\'s east gate.', color: '#8a8a96', names: ['BIG GUS'], traits: [
    'Huge man, huge mustache, and a voice that comes up from somewhere under the city.',
    'Watches everybody who goes into the park and everybody who comes out. Writes it down. In pen.',
    'The rumor: he talks to the police. His version: the police talk to him.',
    'Stay in his sight too long and he picks up the phone. Get arrested after that, and your stuff ends up behind his counter.'] },
  { key: 'ferip', name: 'PHIL', look: 'ferip', role: 'Big Gus\' best friend. Always there.', color: '#8a8a96', names: ['PHIL'], traits: [
    'Has kept Big Gus company at the kiosk every day for thirty-one years. Sits on the right. Always the right.',
    'Wears the same blue tracksuit and the same sunglasses, day and night.',
    'Sees what Big Gus doesn\'t. Between them, nothing escapes. Including your face.',
    'Swears they don\'t know any police. Except Dave. And Steve. And the tall one.'] },
  { key: 'frank', name: 'FRANK', look: 'frank', role: 'Creek St hustler.', color: ORANGE, names: ['FRANK'], traits: [
    'Sells "vitamins". You don\'t ask, he doesn\'t tell.',
    'Owes two hundred dollars since March. Which March? Exactly.',
    'Very nervous man. Only calms down when his dog bites him.'] },
  { key: 'paris', name: 'PARIS', look: 'paris', role: 'Frank\'s dog. A good boy.', color: ORANGE, names: ['PARIS'], traits: [
    'Small, male, and bites thumbs on purpose.',
    'Wears a pink sweater with a tiny zip pocket. What\'s in the pocket is Frank\'s business.'] },
  { key: 'drlove', name: 'DRLOVE', look: 'drlove', role: 'Big House 43. The wild one.', color: '#e0282a', names: ['DRLOVE'], traits: [
    'The most unpredictable MC in the region. Nobody, including DrLove, knows what he\'ll do next.',
    'Shouts "STEEEEEL!" at random. Nobody knows why. Everybody shouts it back.',
    'Says love is the medicine and he is the doctor. No appointment necessary.',
    'Freestyles to pigeons, cops and vending machines. The vending machines respect him.'] },
  { key: 'soroupis', name: 'SYRUP', look: 'soroupis', role: 'Big House 43. Always 7 minutes away.', color: '#e0282a', names: ['SYRUP'], traits: [
    'Real stoner. Real late.',
    'Wherever you call him from, he\'ll be there "in exactly seven minutes". It has never once been seven minutes.',
    'Writes his best hooks on rolling papers. Then smokes the hooks.',
    'Lives at the Big House with Nile.'] },
  { key: 'nitsiokan', name: 'NILE', look: 'nitsiokan', role: 'Big House 43. "The Pharaoh".', color: '#e0282a', names: ['NILE'], traits: [
    'Known as the Pharaoh, for his Egyptian roots: his grandfather came over from Alexandria.',
    'Makes the beats. Calm as the Nile, until the drop.',
    'Stoner. Lives at the Big House with Syrup and pays the rent. Mostly.',
    'Wears his grandfather\'s gold cartouche chain. When it\'s around his neck, that is.'] },
];

const norm = (s: string) => s.replace(/\(.*?\)/g, '').trim().toUpperCase();
/** which card a speaker name belongs to */
export function personFor(who: string): Person | undefined { const n = norm(who); return n ? PEOPLE.find(p => p.names.includes(n)) : undefined; }
export function hasMet(g: Game, p: Person) { const m = g.save.flags.met as Record<string, boolean> | undefined; return !!(m && m[p.key]) || (p.had ? p.had(g) : false); }
/** remember someone you just met (toast the first time) */
export function meet(g: Game, who: string) {
  const p = personFor(who); if (!p) return;
  const m = (g.save.flags.met || (g.save.flags.met = {})) as Record<string, boolean>;
  if (m[p.key]) return; m[p.key] = true;
  if (p.key !== 'marmito') g.ui.toast('NEW CONTACT: ' + p.name + '  (MENU: PEOPLE)');
}

const NID: Record<string, string> = { kiosk: 'kioskman', kormaz: 'kormazPres', twins: 'andreas', soroupis: 'soroupisH', couple: 'spyros' };
/** where somebody is at this moment: with you, in the street, on the way, at home. null = nobody knows (the story has him somewhere) */
export function whereabouts(g: Game, p: Person): string | null {
  if (!HOOKS.nowLine || p.key === 'marmito' || (p as any).co) return null;
  const f = g.save.party.slice(1).find(q => p.names.includes(norm(q.name)));
  if (f) return g.walker() === f && !g.coop ? 'Walking with you' : 'In your crew. Comes when you call';
  if (HOOKS.whereElse) { const l = HOOKS.whereElse(g, p.key); if (l) return l; }
  const ids = [NID[p.key] || p.key]; for (const m of Object.values(g.maps)) for (const n of m.npcs) if (!ids.includes(n.id) && n.look === p.look && p.names.includes(norm(n.name || ''))) ids.push(n.id);
  const L = ids.map(id => HOOKS.nowLine(g, id) as string | null).filter(Boolean) as string[]; return L.find(l => !l.startsWith('At home')) || L[0] || null;
}

export class PeopleView {
  sel = 0; scroll = 0; t = 0; done: (() => void) | null = null;
  faces = new Map<string, CanvasImageSource | null>();
  /** online: you and your friends first, as they look now */
  L: Person[];
  constructor(public g: Game) {
    const c = (g as any).coop; this.L = PEOPLE;
    if (c?.s?.camp) { const s = c.s, F = s.camp.founders as { id: string; name: string }[], P = s.camp.players || {};
      const mine = F.map(f => { const q = P[f.id] || {}, me = f.id === s.me, lv = q.party?.[0]?.level; return { key: 'co_' + f.id, name: f.name.toUpperCase(), look: '', role: me ? 'That\'s you.' : 'Your friend, on another PC.', color: me ? GREEN : BLUE, names: [], had: () => true, traits: [lv ? `Level ${lv}.` : 'Just started.', `$${q.money || 0} in the pocket.`, `Respect ${q.respect || 0}.`], co: { face: q.face || 0, gear: q.party?.[0]?.gear || {}, me } } as Person & { co: any }; });
      this.L = [...mine, ...PEOPLE.filter(p => p.key !== 'marmito')]; }
  }
  open(): Promise<void> { return new Promise(r => { this.done = r; }); }
  face(p: Person) {
    if (this.faces.has(p.key)) return this.faces.get(p.key)!;
    const co = (p as any).co, look = co ? (co.me ? this.g.playerLook() : this.g.dress(co.gear, co.face)) : p.key === 'marmito' ? this.g.playerLook() : LOOKS[p.look];
    const img = this.g.r3d && look ? this.g.r3d.faceCanvas(look, co ? 'codex-' + p.key + '-' + co.face : p.key === 'marmito' ? 'player' : 'codex-' + p.key) : null;
    this.faces.set(p.key, img); return img;
  }
  update(dt: number) {
    this.t += dt;
    if (!this.done) return;
    const C = 4, N = this.L.length;
    if (input.hit('left')) { if (this.sel % C > 0) { this.sel--; sfx.play('move'); } else sfx.play('bump'); }
    else if (input.hit('right')) { if (this.sel % C < C - 1 && this.sel < N - 1) { this.sel++; sfx.play('move'); } else sfx.play('bump'); }
    else if (input.hit('up')) { if (this.sel >= C) { this.sel -= C; sfx.play('move'); } else sfx.play('bump'); }
    else if (input.hit('down')) { if (this.sel + C < N) { this.sel += C; sfx.play('move'); } else if (Math.floor(this.sel / C) < Math.floor((N - 1) / C)) { this.sel = N - 1; sfx.play('move'); } else sfx.play('bump'); }
    else if (input.hit('b') || input.hit('start') || input.hit('a')) { const d = this.done; this.done = null; d(); return; }
    const row = Math.floor(this.sel / C); if (row < this.scroll) this.scroll = row; if (row > this.scroll + 2) this.scroll = row - 2;
  }
  render(hi: Hi) {
    const g = this.g, C = 4, cw = 29.4, ch = 38.6, gx = 8, gy = 27, gap = 2.8, N = this.L.length, met = this.L.filter(p => hasMet(g, p)).length;
    if (!g.pause) backdrop(hi);
    hi.text(8, 16.8, `${met} of ${N} met`, ink(0.62), 's', 'left', undefined, undefined, 700); hi.vec(c => { c.fillStyle = ink(0.12); c.fillRect(54, 19.4, 78, 1.4); c.fillStyle = UI_C.accent; c.fillRect(54, 19.4, 78 * met / Math.max(1, N), 1.4); });
    // the wall of faces
    for (let i = this.scroll * C; i < Math.min(N, (this.scroll + 3) * C); i++) {
      const p = this.L[i], r = Math.floor(i / C) - this.scroll, on = i === this.sel, up = glide('pc' + i, on ? 1 : 0, 18), x = gx + (i % C) * (cw + gap), y = gy + r * (ch + gap) - up * 1.4, known = hasMet(g, p), img = known ? this.face(p) : null;
      hi.vec(c => {
        const s = c.getTransform().a; if (up > 0.02) { c.save(); c.shadowColor = `rgba(255,122,31,${0.6 * up})`; c.shadowBlur = 6 * s; cutRect(c, x, y, cw, ch, 4); c.fillStyle = '#171b20'; c.fill(); c.restore(); }
        if (known) { slab(c, x, y, cw, ch, p.color); c.save(); cutRect(c, x, y, cw, ch, 4); c.clip(); if (img) c.drawImage(img, x - 1 - up * 0.8, y + 0.6 - up * 0.8, cw + 2 + up * 1.6, cw + 2 + up * 1.6); else { c.fillStyle = ink(0.8); c.font = '800 12px PM Sign, Arial'; c.textAlign = 'center'; c.fillText(p.name[0], x + cw / 2, y + 20); } const q = c.createLinearGradient(0, y + ch - 16, 0, y + ch - 6); q.addColorStop(0, 'rgba(10,12,15,0)'); q.addColorStop(1, 'rgba(10,12,15,0.92)'); c.fillStyle = q; c.fillRect(x, y + ch - 16, cw, 16); c.fillStyle = p.color; c.fillRect(x, y + ch - 0.9, cw - 3.6, 0.9); c.restore(); }
        else { cutRect(c, x, y, cw, ch, 4); c.fillStyle = ink(0.04); c.fill(); c.save(); c.clip(); c.fillStyle = ink(0.075); c.beginPath(); c.arc(x + cw / 2, y + 15, 7.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + cw / 2, y + 36, 12.4, 12.6, 0, 0, 7); c.fill(); c.restore(); }
        cutRect(c, x, y, cw, ch, 4); c.lineWidth = 0.4 + 0.7 * up; c.strokeStyle = up > 0.5 ? UI_C.accent : ink(known ? 0.2 : 0.09); c.stroke();
      });
      if (!known) hi.text(x + cw / 2, y + 10, '?', ink(0.4), 'b', 'center', undefined, undefined, 900);
      const nm = known ? (p.name.length > 11 ? (/^(MR|KYR|DJ|YIAYIA|PROFESSOR) /.test(p.name) ? p.name.split(' ').pop()! : p.name.split(/[ &]/)[0]) : p.name) : '???';
      hi.text(x + cw / 2, y + ch - 7.6, nm, known ? '#ffffff' : ink(0.3), 'xs', 'center', undefined, cw - 4, 800);
    }
    const rows = Math.ceil(N / C);
    if (rows > 3) { const h = 3 * (ch + gap) - gap, bh = h * 3 / rows, by = glide('pcs', gy + h * this.scroll / rows, 18); hi.vec(c => { c.fillStyle = ink(0.1); c.fillRect(gx + C * (cw + gap) - 0.6, gy, 1.2, h); c.fillStyle = UI_C.accent; c.fillRect(gx + C * (cw + gap) - 0.6, by, 1.2, bh); }); }
    foot(hi, [['\u2190 \u2192 \u2191 \u2193', 'Look around'], [pads.used ? 'B' : 'X', 'Back to the street']]);
    // the file on the one you picked
    const p = this.L[this.sel], known = hasMet(g, p), X = 142, Y = 17, W = LW - 142 - 8, H = 144, k0 = since('pf' + p.key, 0.2);
    panel(hi, X, Y, W, H, { fill: 'rgba(243,238,226,0.05)' });
    hi.vec(c => {
      c.save(); cutRect(c, X, Y, W, H, 4); c.clip(); const gr = c.createLinearGradient(0, Y, 0, Y + 58); gr.addColorStop(0, known ? p.color : '#39414b'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.5; c.fillStyle = gr; c.fillRect(X, Y, W, 58); c.globalAlpha = 1;
      const img = known ? this.face(p) : null; if (img) { const z = 54; c.save(); c.beginPath(); c.rect(X, Y, W, 47); c.clip(); c.globalAlpha = 0.35 + 0.65 * k0; c.drawImage(img, X + W / 2 - z / 2, Y + 1.5 + (1 - k0) * 3, z, z); c.restore(); }
      else { c.fillStyle = ink(0.1); c.beginPath(); c.arc(X + W / 2, Y + 22, 11, 0, 7); c.fill(); c.beginPath(); c.ellipse(X + W / 2, Y + 53, 18, 17, 0, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(12,15,19,0.94)'; c.beginPath(); c.moveTo(X, Y + 47); c.lineTo(X + W, Y + 44.4); c.lineTo(X + W, Y + H); c.lineTo(X, Y + H); c.closePath(); c.fill(); c.fillStyle = known ? p.color : ink(0.25); c.beginPath(); c.moveTo(X, Y + 46.4); c.lineTo(X + W, Y + 43.8); c.lineTo(X + W, Y + 44.8); c.lineTo(X, Y + 47.4); c.closePath(); c.fill(); c.restore();
    });
    if (!known) {
      hi.text(X + W / 2, Y + 14, '?', ink(0.5), 't', 'center', undefined, undefined, 900);
      hi.text(X + W / 2, Y + 51, 'Not met yet', UI_C.text, 'm', 'center', undefined, undefined, 900);
      wrapW('You haven\'t met this person yet. Keep playing: in this neighborhood, everybody finds you eventually.', W - 14, 's').forEach((l, i) => hi.text(X + W / 2, Y + 65 + i * 7.4, l, ink(0.6), 's', 'center', undefined, undefined, 600));
      return;
    }
    hi.text(X + 6, Y + 49.6, p.name, '#ffffff', 'm', 'left', undefined, W - 12, 900);
    hi.text(X + 6, Y + 59.6, p.role, p.color === GREEN || !p.color ? UI_C.green : p.color, 's', 'left', undefined, W - 12, 700);
    let yy = Y + 69;
    const now = whereabouts(g, p);
    if (now) { const ls = wrapW(now, W - 26, 'xs', 700).slice(0, 2); { const y1 = yy; hi.vec(c => { cutRect(c, X + 4, y1 - 1.6, W - 8, ls.length * 6.4 + 2.4, 2); c.fillStyle = 'rgba(255,122,31,0.13)'; c.fill(); }); } hi.label(X + 6.5, yy, 'Now', UI_C.accent); ls.forEach((l, i) => hi.text(X + 20, yy + i * 6.4, l, UI_C.accent, 'xs', 'left', undefined, undefined, 700)); yy += ls.length * 6.4 + 4.4; }
    for (const t of p.traits) {
      const lines = wrapW(t, W - 16, 'xs', 600);
      if (yy + lines.length * 6.6 > Y + H - 3) break;
      const by = yy; hi.vec(c => { c.fillStyle = p.color; c.fillRect(X + 6, by + 1.9, 1.5, 1.5); });
      lines.forEach((l, i) => hi.text(X + 10, yy + i * 6.6, l, ink(0.88), 'xs', 'left', undefined, undefined, 600));
      yy += lines.length * 6.6 + 3;
    }
  }
}

void tag; void caption;
(window as any).__people = { PEOPLE, whereabouts };
