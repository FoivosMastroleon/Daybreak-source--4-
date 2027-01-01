// The co-op window: who you are, your campaigns, inviting and joining with codes. Plain HTML over the game, because codes have to
// be copied and pasted.
import type { Game } from '../game';
import { Key } from './key';
import { RtcTransport } from './rtc';
import { Session } from './session';
import { Store } from './store';
import { Meet, newRoom, readRoom, roomOf } from './meet';
import { collect, restore } from './backup';
import { disk, desk } from '../disk';
import { Coop } from './coop';
import { fitNorth, Campaign, Founder, MAX_FOUNDERS, found, isFounder, sameCampaign } from './campaign';
import { FACES } from '../r3d/chars';
import { tidyGear } from '../data';
import { PadNav } from './padnav';

/** clothes of an old campaign, for everybody in it: each PC does the same with the same file, so they still agree */
const fitGear = (c: Campaign) => { for (const p of Object.values(c.players) as any[]) for (const f of p.party || []) tidyGear(f, p.gearBag || (p.gearBag = {})); return c; };
export const BUILD = '@@BUILD@@';   // build.mjs puts the fingerprint of the game here: both PCs need the same file
interface Row { id: string; names: string; at: number }
interface Guy { id: string; name: string; face: number }
const el = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const SORRY: Record<string, string> = { 'not-a-code': 'That isn\'t a Daybreak code. Copy the whole message, from DAYBREAK- to the end.', 'broken-code': 'The code arrived damaged. Copy it again, all of it.', 'that-is-an-answer': 'That is an answer. It goes to the player who made the invite.', 'that-is-an-invite': 'That is an invite. Use "Join a friend" for it.', 'your-own-code': 'That is your own invite. Send it to your friend.', 'old-code': 'That answer belongs to an older invite. Make a new invite and start again.' };

export class Lobby {
  box: HTMLElement; key!: Key; net: RtcTransport | null = null; page = ''; guys = new Map<string, Guy>(); private note = ''; private mine = ''; private campaign: Row | null = null; private onCode = ''; private room: Meet | null = null; private word = ''; private long = false; private seen: boolean | null = null; private reply = ''; private watch: any = 0;
  constructor(public g: Game) {
    this.box = el('div'); this.box.id = 'coop'; this.box.hidden = true; document.body.appendChild(this.box); for (const k of ['keydown', 'keyup', 'keypress']) this.box.addEventListener(k, e => { e.stopPropagation(); if ((e as KeyboardEvent).code === 'Escape' && k === 'keydown') this.back(); });
    g.openLobby = p => void this.open(p); this.nav = new PadNav(this.box, () => this.back());
  }
  nav: PadNav;
  // ---------------------------------------------------------------- what this PC remembers
  get name() { return (disk.get('daybreak-name') || '').trim(); } get face() { return Math.max(0, Math.min(FACES.length - 1, +(disk.get('daybreak-face') || 0) || 0)); }
  list(): Row[] { try { return JSON.parse(disk.get('daybreak-co-list') || '[]'); } catch { return []; } }
  private remember(c: Campaign) { disk.set('daybreak-co-list', JSON.stringify([{ id: c.id, names: c.founders.map(f => f.name).join(', '), at: Date.now() }, ...this.list().filter(r => r.id !== c.id)])); }
  private async whoAmI() { if (this.key) return; const k = disk.get('daybreak-key'); if (k) try { this.key = await Key.from(k); return; } catch { /* a damaged key can't be used */ } this.key = await Key.make(); disk.set('daybreak-key', this.key.keyFile()); }

  async open(page: string) { await this.whoAmI(); if (!this.g.coop) this.drop(); this.box.hidden = false; this.nav.start(); this.note = ''; if (page === 'invite') { this.show('invite'); if (this.long) void this.newCode(); } else this.show('home'); }
  hide() { this.nav.stop(); this.box.hidden = true; this.box.textContent = ''; (document.getElementById('screen') as HTMLElement)?.focus(); }
  /** out of here: back to the title, or back to the game */
  back() { if (this.g.coop) { this.hide(); return; } if (this.page === 'home') { this.drop(); this.hide(); void this.g.titleMenu(); } else { this.drop(); this.show('home'); } }
  private drop() { this.leave(); this.net?.close(); this.net = null; this.guys.clear(); this.mine = this.onCode = ''; }
  private line() { if (this.net) return this.net; const n = this.net = new RtcTransport(this.key); this.listen(n); return n; }

  // ---------------------------------------------------------------- finding each other (meet.ts)
  private leave() { this.room?.close(); this.room = null; this.word = this.reply = ''; this.long = false; this.seen = null; clearInterval(this.watch); }
  private enter(word: string, may: (id: string) => boolean = () => true) { this.room?.close(); this.word = word; this.seen = null; const m = this.room = new Meet('room|' + word, this.line(), this.name, may); m.onLook = () => { if (this.room === m) this.look(m); }; m.wake(); }
  /** none of the meeting points answers: then it's done with codes, by hand */
  private look(m: Meet) { if (m.state === this.seen) return; this.seen = m.state; if (m.state === false && !this.long) { this.long = true; if (!this.mine && this.page !== 'join') void this.newCode(); } if (!this.box.hidden) this.show(); }
  private status() { const s = this.room?.state; return s === false ? 'The automatic way isn\'t reachable from here right now. Use the long codes.' : s ? 'Waiting for them...' : 'Connecting...'; }
  /** the members of a campaign look for whoever is missing, before and during the game */
  private seek(c: Coop) {
    this.leave(); const s = c.s, m = this.room = new Meet(roomOf(s.camp), this.net!, this.name, id => isFounder(s.camp, id)); m.onLook = () => { if (this.room === m) this.look(m); };
    const go = () => { if (this.g.coop !== c) { m.close(); if (this.room === m) this.leave(); return; } if (s.missing().length) m.wake(); else m.sleep(); }; this.watch = setInterval(go, 1000); if (s.missing().length && !this.net!.peers().length) m.wake();
  }

  // ---------------------------------------------------------------- before the game starts
  private listen(n: RtcTransport) {
    n.onNote = (id, w) => { if (w === 'failed') this.say(`No direct connection to ${this.guys.get(id)?.name || 'your friend'}. Some networks block it: try another internet connection. If a PC gets its internet through a phone, connect it straight to the router or the Wi-Fi.`); if (w === 'wrong-key') this.say('Somebody used a code that isn\'t theirs.'); };
    n.onPeer = (id, up) => { if (up) n.send(id, { lobby: 'me', name: this.name, face: this.face, build: BUILD }, true); else { this.guys.delete(id); this.show(); } };
    n.onMessage = (from, m) => this.hear(from, m);
  }
  private hear(from: string, m: any) {
    if (!m || !m.lobby) return; const n = this.net!;
    if (m.lobby === 'me') { if (m.build !== BUILD) { n.send(from, { lobby: 'sorry', why: 'You two have different versions of the game. You both need the newest one. The Windows game gets it when you close it and open it again.' }, true); this.say('Your friend has a different version of the game. You both need the newest one. The Windows game gets it when you close it and open it again.'); return; } this.guys.set(from, { id: from, name: String(m.name || 'Friend').slice(0, 12), face: Math.max(0, Math.min(FACES.length - 1, m.face | 0)) }); if (this.note === 'Connecting...') this.note = ''; if (this.page === 'host' && this.long && this.guys.size < MAX_FOUNDERS - 1) void this.newCode(); this.show(); }
    if (m.lobby === 'start') { const c = m.camp as Campaign; if (!c?.founders || !isFounder(c, this.key.id)) return; this.play(c); }
    if (m.lobby === 'sorry') this.say(String(m.why).slice(0, 160));
  }
  /** a brand-new campaign for everybody in the room */
  private begin() {
    const all: Guy[] = [{ id: this.key.id, name: this.name, face: this.face }, ...this.guys.values()].slice(0, MAX_FOUNDERS), names = new Set<string>(), F: Founder[] = all.map(q => { let n = q.name, k = 2; while (names.has(n.toLowerCase())) n = q.name + k++; names.add(n.toLowerCase()); return { id: q.id, name: n }; });
    const c = found('c' + Date.now().toString(36) + this.key.id.slice(0, 6), F, (f, i) => { const s = this.g.freshSave() as any; s.name = f.name.toUpperCase(); s.party[0].name = f.name.toUpperCase(); s.face = all[i].face; return s; }, Date.now());
    for (const q of all.slice(1)) this.net!.send(q.id, { lobby: 'start', camp: c }, true); this.play(c);
  }
  private play(given: Campaign) {
    const st = new Store(disk, given.id), had = st.load(), use = had && sameCampaign(had.camp, given) ? had : { camp: given, voted: given.term }, n = this.line(); let s: Session; try { s = new Session(n, st, fitGear(fitNorth(use.camp)), use.voted, BUILD); } catch { this.say('This campaign belongs to other players.'); return; }
    this.remember(use.camp); const c = this.g.coop = new Coop(this.g, s); n.onNote = (id, w) => { if (w === 'failed' && !this.box.hidden) this.say('No direct connection. Some networks block it: try another internet connection. If a PC gets its internet through a phone, connect it straight to the router or the Wi-Fi.'); void id; };
    s.onStray = (from, m) => { if (m.lobby !== 'me') return; if (m.build !== BUILD) n.send(from, { lobby: 'sorry', why: 'You two have different versions of the game. You both need the newest one. The Windows game gets it when you close it and open it again.' }, true); else if (!isFounder(s.camp, from)) n.send(from, { lobby: 'sorry', why: 'This campaign belongs to ' + s.camp.founders.map(f => f.name).join(' and ') + '. Nobody else can join it.' }, true); else n.send(from, { lobby: 'start', camp: s.camp }, true); };
    const was = s.onChange; let here = s.online().length; s.onChange = () => { was(); const k = s.online().length; if (k > here && !this.box.hidden) this.hide(); here = k; };
    this.g.scene = 'world'; this.seek(c); if (s.online().length >= 2 || n.peers().length) this.hide(); else if (!this.box.hidden) this.show('invite');
  }
  /** go on with a campaign that's on this PC */
  private resume(r: Row) { const k = new Store(disk, r.id).load(); if (!k) { this.say('The save of this campaign can\'t be read. Join your friend: they have it too.'); return; } this.play(k.camp); }

  // ---------------------------------------------------------------- codes
  private async newCode() { this.mine = ''; this.show(); try { this.mine = await this.line().invite(this.name); } catch { this.say('This browser can\'t connect to other PCs.'); } this.show(); }
  private async take(text: string) { this.note = ''; try { if (this.page === 'join') { this.onCode = 'Working...'; this.show(); const r = await this.line().join(text, this.name); this.onCode = r.answer; } else { await this.line().accept(text); this.say('Connecting...'); } } catch (e: any) { this.onCode = ''; this.say(SORRY[e?.message] || 'That code didn\'t work. Try again.'); return; } this.show(); }
  private say(t: string) { this.note = t; this.show(); }

  // ---------------------------------------------------------------- drawing it
  private btn(text: string, f: () => void, cls = '') { const b = el('button', cls, text) as HTMLButtonElement; b.type = 'button'; b.onclick = f; return b; }
  private code(text: string) { const w = el('div', 'code'), t = el('textarea') as HTMLTextAreaElement; t.readOnly = true; t.value = text || 'Making a code...'; t.rows = 3; t.onfocus = () => t.select(); const b = this.btn('Copy', async () => { try { await navigator.clipboard.writeText(text); } catch { t.select(); document.execCommand('copy'); } b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1500); }, 'main'); b.disabled = !text; w.append(t, b); return w; }
  private paste(label: string) { const w = el('div', 'code'), t = el('textarea') as HTMLTextAreaElement; t.rows = 3; t.placeholder = label; t.oninput = () => { const r = this.page === 'join' ? readRoom(t.value) : null; if (r) { t.value = ''; this.note = ''; this.enter(r); this.show(); return; } if (/DAYBREAK-\S{40}/.test(t.value.replace(/\s+/g, ''))) { const v = t.value; t.value = ''; void this.take(v); } }; w.append(t); return w; }
  show(page = this.page) {
    if (this.box.hidden) { this.page = page; return; } const typing = document.activeElement as HTMLTextAreaElement | null, keep = typing && this.box.contains(typing) && typing.tagName === 'TEXTAREA' && !typing.readOnly ? typing.value : null; this.page = page; const spot = this.nav.mark(), b = this.box, p = el('div', 'in'); b.textContent = ''; b.append(p);
    const h = (t: string) => p.append(el('h2', '', t)), say = (t: string, c = '') => p.append(el('p', c, t)), row = (...x: HTMLElement[]) => { const r = el('div', 'row'); r.append(...x); p.append(r); };
    if (page === 'home') {
      h('Play online'); say('For 2 or 3 friends, each on your own PC. Free: the PCs talk directly to each other.');
      const n = el('input') as HTMLInputElement; n.maxLength = 12; n.value = this.name; n.placeholder = 'Your name'; n.oninput = () => { disk.set('daybreak-name', n.value.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 12)); for (const x of p.querySelectorAll('button.need')) (x as HTMLButtonElement).disabled = !this.name; }; const lab = el('label', '', 'Your name'); lab.append(n); p.append(lab);
      const f = el('div', 'faces'); FACES.forEach((_, i) => { const q = this.btn('', () => { disk.set('daybreak-face', String(i)); this.show(); }, i === this.face ? 'on' : ''); q.title = 'Look ' + (i + 1); const im = this.g.r3d?.faceCanvas(this.g.dress({ outfit: 'hoodie' }, i), 'lobby' + i); if (im) { const c = el('canvas') as HTMLCanvasElement; c.width = c.height = 112; c.getContext('2d')!.drawImage(im as any, 0, 0, 112, 112); q.append(c); } else q.textContent = String(i + 1); f.append(q); }); p.append(f);
      const a = this.btn('Start a new campaign', () => { this.drop(); this.enter(newRoom(), () => this.guys.size < MAX_FOUNDERS - 1); this.show('host'); }, 'main need') as HTMLButtonElement, j = this.btn('Join a friend', () => { this.drop(); this.show('join'); }, 'main need') as HTMLButtonElement; a.disabled = j.disabled = !this.name; row(a, j);
      const L = this.list(); if (L.length) { h('Your campaigns'); for (const r of L.slice(0, 5)) row(el('span', '', r.names), this.btn('Continue', () => { this.campaign = r; this.resume(r); })); }
      row(this.btn('Back', () => this.back()), this.btn('Copy my saves to a file', () => { const u = URL.createObjectURL(new Blob([collect()], { type: 'application/json' })), k = el('a') as HTMLAnchorElement; k.href = u; k.download = 'daybreak-saves.json'; k.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }), this.btn('Bring in a file', () => { const i = el('input') as HTMLInputElement; i.type = 'file'; i.accept = '.json'; i.onchange = async () => { const r = restore(await i.files![0].text(), q => confirm(q)); this.key = null as any; await this.whoAmI(); this.drop(); this.say(r); }; i.click(); }), ...(desk ? [this.btn('Open the save folder', () => desk!.folder()), ...(desk.logs ? [this.btn('Open the log folder', () => desk!.logs!())] : []), this.btn('Update from a file', () => desk!.update())] : []));
      if (desk) say('Update from a file: when you get a newer Daybreak.html, choose it here. You don\'t have to install anything again.', 'small');
      say('The file holds your campaigns, your one-player game and the key that proves it\'s you. Use it to move to another PC or to the Windows program, and keep a copy: nobody can take your place in a campaign without the key, not even you. Don\'t give it to anybody.', 'small');
    } else if (page === 'host') {
      h('New campaign'); say('Give this code to your friends. They choose "Join a friend" and type it in.'); p.append(this.big(this.word)); if (this.guys.size < MAX_FOUNDERS - 1) say(this.status(), 'small'); this.codes(p);
      h('Players'); row(...[{ name: this.name + ' (you)', face: this.face }, ...this.guys.values()].map(q => this.who(q.name, q.face))); say(this.guys.size === 0 ? 'You need at least one friend.' : this.guys.size === 1 ? 'You can start with two, or invite a third one with the new code above.' : 'Three players: the campaign is full.');
      const s = this.btn(this.guys.size ? `Start with these ${this.guys.size + 1} players` : 'Start', () => this.begin(), 'main') as HTMLButtonElement; s.disabled = !this.guys.size; row(s, this.btn('Back', () => this.back())); say('The players of a campaign are fixed once it starts.', 'small');
    } else if (page === 'join') {
      h('Join a friend'); const got = this.guys.size > 0; if (got) { say('Connected. The game starts when your friend starts it.', 'good'); row(this.who(this.name + ' (you)', this.face), ...[...this.guys.values()].map(q => this.who(q.name, q.face))); }
      if (!got && this.word && this.room?.state !== false) { say('Looking for the player with the code ' + this.word + '.'); say(this.room?.state ? 'Waiting for them... Both windows have to stay open.' : 'Connecting...', 'small'); row(this.btn('Another code', () => { this.drop(); this.show(); })); }
      else if (!got && !this.onCode) { say(this.word ? this.status() + ' Ask your friend for the long one.' : 'Type the code you got from your friend.'); p.append(this.paste(this.word ? 'Paste the long code' : 'For example K7MP-4XQD')); if (!this.word) { const t = p.querySelector('textarea')!; t.rows = 1; t.className = 'word'; setTimeout(() => t.focus(), 0); } }
      else if (!got) { say('That was a long code. Send this answer back. The game starts when your friend starts it.'); p.append(this.code(this.onCode === 'Working...' ? '' : this.onCode)); } row(this.btn('Back', () => this.back()));
    } else if (page === 'invite') {
      const s = this.g.coop?.s, who = s ? s.missing().map(f => f.name).join(' and ') || 'a friend' : 'a friend'; h('Looking for ' + who); say('They choose Play online and press Continue next to this campaign. Nobody has to send anything: you find each other by yourselves.'); say(this.status(), 'small'); this.codes(p, true);
      row(this.btn('Close', () => this.back()), ...(s && !s.playable ? [this.btn('Leave the campaign', () => { this.leave(); this.hide(); this.net = null; this.g.goTitle(); })] : []));
    }
    if (this.nav.used) say('Controller: stick or arrows to move  ·  A: choose, or type in a box  ·  B: back', 'small');
    if (this.note) say(this.note, 'note'); this.nav.restore(spot); if (keep !== null) { const t = p.querySelector('textarea:not([readonly])') as HTMLTextAreaElement | null; if (t) { t.value = keep; t.focus(); } }
  }
  /** a player: the face he chose, and his name */
  private who(name: string, face: number) { const t = el('span', 'tag who'), im = this.g.r3d?.faceCanvas(this.g.dress({ outfit: 'hoodie' }, face), 'lobby' + face); if (im) { const c = el('canvas') as HTMLCanvasElement; c.width = c.height = 64; c.getContext('2d')!.drawImage(im as any, 0, 0, 64, 64); t.append(c); } t.append(document.createTextNode(name)); return t; }
  private big(text: string) { const w = el('div', 'code big'), t = el('span', '', text); w.append(t, this.btn('Copy', async () => { try { await navigator.clipboard.writeText(text); } catch { const r = document.createRange(); r.selectNodeContents(t); getSelection()!.removeAllRanges(); getSelection()!.addRange(r); document.execCommand('copy'); } }, 'main')); return w; }
  /** the way that always works: long codes, sent by hand through any chat */
  private codes(p: HTMLElement, both = false) {
    if (!this.long) { p.append(this.btn('They don\'t show up? Use long codes', () => { this.long = true; this.show(); void this.newCode(); }, 'link')); return; }
    p.append(el('h2', '', 'With long codes'), el('p', '', '1. Send this invite in any chat.' + (both ? ' Only one of you needs to.' : '')), this.code(this.mine), el('p', '', both ? '2. Paste the answer.' : '2. Your friend pastes it at "Join a friend" and sends back an answer. Paste it here.'), this.paste('Paste the answer')); if (both) p.append(el('p', 'small', 'Got an invite instead? Paste it here.'), this.pasteInvite());
  }
  private pasteInvite() {
    if (this.reply) { const w = el('div'); w.append(this.code(this.reply), el('p', 'good', 'Send this answer back.')); return w; }
    const w = this.paste('Paste the invite'), t = w.querySelector('textarea')!; t.oninput = () => { if (!/DAYBREAK-\S{40}/.test(t.value.replace(/\s+/g, ''))) return; const v = t.value; t.value = ''; void this.line().join(v, this.name).then(r => { this.reply = r.answer; this.note = ''; this.show(); }, e => this.say(SORRY[e?.message] || 'That code didn\'t work.')); }; return w;
  }
}
