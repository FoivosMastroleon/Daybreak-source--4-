// PEOPLE (MENU: PEOPLE): the cast as cards. People you've met show their face, role and a few lines about them;
// the rest are face-down "?" cards. Meeting someone = they talk to you (dialogue, a fight intro, a text).
import { LW, LH, input } from './core';
import { Hi, UI_C, pill, wrapW, cutRect } from './ui';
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
    const g = this.g, C = 4, cw = 29, ch = 39, gx = 7, gy = 24, gap = 3;
    const met = this.L.filter(p => hasMet(g, p)).length;
    hi.vec(c => { const gr = c.createLinearGradient(0, 0, 0, LH); gr.addColorStop(0, '#101317'); gr.addColorStop(1, '#0d1013'); c.fillStyle = gr; c.fillRect(0, 0, LW, LH); });
    hi.text(8, 15.6, `Met ${met} of ${this.L.length}`, UI_C.dim, 'xs', 'left', undefined, undefined, 700);
    // the grid of cards
    for (let i = this.scroll * C; i < Math.min(this.L.length, (this.scroll + 3) * C); i++) {
      const p = this.L[i], r = Math.floor(i / C) - this.scroll, x = gx + (i % C) * (cw + gap), y = gy + r * (ch + gap) - (i === this.sel ? 1.5 : 0), on = i === this.sel, known = hasMet(g, p);
      const img = known ? this.face(p) : null;
      hi.vec(c => {
        const s = c.getTransform().a;
        c.save(); c.shadowColor = on ? 'rgba(255,122,31,0.5)' : 'rgba(0,0,0,0.5)'; c.shadowBlur = (on ? 6 : 3) * s;
        cutRect(c, x, y, cw, ch, 4);
        if (known) { const gr = c.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, p.color); gr.addColorStop(1, '#141622'); c.fillStyle = gr; } else c.fillStyle = '#1b1e2c';
        c.fill(); c.restore();
        c.save(); c.beginPath(); c.rect(x + 1.5, y + 1.5, cw - 3, ch - 11.5); c.clip();
        if (known) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y, cw, ch); if (img) c.drawImage(img, x + 2 - 2, y + 2 - 1, cw, cw); else { c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = `800 ${12}px PM Sign, Arial`; c.textAlign = 'center'; c.fillText(p.name[0], x + cw / 2, y + 18); } }
        else {
          const gr = c.createLinearGradient(x, y, x + cw, y + ch); gr.addColorStop(0, '#262a3c'); gr.addColorStop(1, '#171a26'); c.fillStyle = gr; c.fillRect(x, y, cw, ch);
          c.strokeStyle = 'rgba(255,255,255,0.05)'; c.lineWidth = 1; for (let k = -ch; k < cw; k += 5) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + k + ch, y + ch); c.stroke(); }
        }
        c.restore();
        c.lineWidth = on ? 1.1 : 0.5; c.strokeStyle = on ? UI_C.accent : known ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.1)'; cutRect(c, x, y, cw, ch, 4); c.stroke();
      });
      if (!known) hi.text(x + cw / 2, y + 7, '?', 'rgba(255,255,255,0.55)', 't', 'center', undefined, undefined, 900);
      const nm = known ? (p.name.length > 11 ? (/^(MR|KYR|DJ|YIAYIA|PROFESSOR) /.test(p.name) ? p.name.split(' ').pop()! : p.name.split(/[ &]/)[0]) : p.name) : '???';
      hi.text(x + cw / 2, y + ch - 8.4, nm, known ? '#ffffff' : 'rgba(255,255,255,0.4)', 'xs', 'center', undefined, cw - 2, 800);
    }
    // scroll hint
    const rows = Math.ceil(this.L.length / C);
    if (rows > 3) { const h = 3 * (ch + gap) - gap, bh = h * 3 / rows, by = gy + h * this.scroll / rows; hi.vec(c => { c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(gx + C * (cw + gap) - 1, gy, 1.2, h); c.fillStyle = UI_C.accent; c.fillRect(gx + C * (cw + gap) - 1, by, 1.2, bh); }); }
    // the big card for the selected person
    const p = this.L[this.sel], known = hasMet(g, p), X = 136, Y = 18, W = 97, H = 150;
    hi.vec(c => {
      const s = c.getTransform().a;
      c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 8 * s; cutRect(c, X, Y, W, H, 7);
      const gr = c.createLinearGradient(0, Y, 0, Y + H); gr.addColorStop(0, known ? p.color : '#2a2e40'); gr.addColorStop(0.42, '#181b28'); gr.addColorStop(1, '#12141e'); c.fillStyle = gr; c.fill(); c.restore();
      c.lineWidth = 0.6; c.strokeStyle = 'rgba(255,255,255,0.18)'; cutRect(c, X, Y, W, H, 7); c.stroke();
      // portrait frame
      const px = X + W / 2 - 22, py = Y + 6;
      c.save(); c.beginPath(); c.rect(px, py, 44, 44); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill(); c.clip();
      const img = known ? this.face(p) : null;
      if (img) c.drawImage(img, px - 4, py - 2, 52, 52);
      c.restore();
      c.lineWidth = 1; c.strokeStyle = known ? UI_C.accent : 'rgba(255,255,255,0.2)'; c.beginPath(); c.rect(px, py, 44, 44); c.stroke();
    });
    if (!known) {
      hi.text(X + W / 2, Y + 15, '?', 'rgba(255,255,255,0.5)', 't', 'center', undefined, undefined, 900);
      hi.text(X + W / 2, Y + 56, '???', UI_C.text, 'n', 'center', undefined, undefined, 800);
      wrapW('You haven\'t met this person yet. Keep playing: in this neighborhood, everybody finds you eventually.', W - 14, 's').forEach((l, i) => hi.text(X + W / 2, Y + 70 + i * 8, l, UI_C.dim, 's', 'center', undefined, undefined, 600));
      return;
    }
    hi.text(X + W / 2, Y + 54, p.name, '#ffffff', p.name.length > 14 ? 's' : 'n', 'center', undefined, W - 6, 800);
    const role = p.role, rw = Math.min(W - 8, Hi.width(role, 'xs', 800) + 8);
    pill(hi, X + W / 2 - rw / 2, Y + 63, rw, 8, p.color);
    hi.text(X + W / 2, Y + 64.5, role, '#0e1018', 'xs', 'center', undefined, W - 10, 800);
    let yy = Y + 76;
    const NID: Record<string, string> = { petarMom: 'petarMom', kiosk: 'kioskman', kormaz: 'kormazPres', twins: 'andreas', soroupis: 'soroupisH', couple: 'spyros' }, now = HOOKS.nowLine ? HOOKS.nowLine(g, NID[p.key] || p.key) : null;
    if (now) { const ls = wrapW(now, W - 26, 'xs', 700).slice(0, 2); pill(hi, X + 5, yy - 1.5, 13, 7, UI_C.accent); hi.text(X + 11.5, yy, 'NOW', '#14161f', 'xs', 'center', undefined, undefined, 900); ls.forEach((l, i) => hi.text(X + 21, yy + i * 6.4, l, UI_C.accent, 'xs', 'left', undefined, undefined, 700)); yy += ls.length * 6.4 + 4; }
    for (const t of p.traits) {
      const lines = wrapW(t, W - 16, 'xs', 600);
      if (yy + lines.length * 6.6 > Y + H - 3) break;
      const by = yy; hi.vec(c => { c.fillStyle = p.color; c.beginPath(); c.arc(X + 7, by + 2.6, 1.1, 0, Math.PI * 2); c.fill(); });
      lines.forEach((l, i) => hi.text(X + 10, yy + i * 6.6, l, 'rgba(235,238,248,0.92)', 'xs', 'left', undefined, undefined, 600));
      yy += lines.length * 6.6 + 3;
    }
  }
}
