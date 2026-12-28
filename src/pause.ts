// The menu: one screen, nine sections across the top. LB/RB (Q/E) or the arrows move between them.
// Game · Map · Items · Crew · Jobs · People · Respect · Settings · Controls
import { LW, LH, input, pads, GFX } from './core';
import { PadSetup, kindOf, readPad } from './padread';
import { fullOn, canFull, setFull } from './screen';
import type { Game } from './game';
import { Hi, UI_C, panel, bar, selRow, slant, cutRect, wrapW } from './ui';
import { WorldMap } from './worldmap';
import { InvView } from './inventory';
import { PeopleView } from './people';
import { RespectView, RANKS, rank } from './respect';
import { mannequin, wornWith } from './wearview';
import { ARCH, GEAR, WEAPONS, Fighter, gearStats, statOf, skillPoints, xpFor, xpNeed } from './data';
import { HOOKS } from './story';
import { music } from './audio';
import { sfx } from './sfx';
import { voice } from './voice';

export type Tab = 'game' | 'map' | 'items' | 'crew' | 'jobs' | 'people' | 'respect' | 'settings' | 'controls';
export const TABS: Tab[] = ['game', 'map', 'items', 'crew', 'jobs', 'people', 'respect', 'settings', 'controls'];
type Act = () => Promise<'close' | void>;
interface Row { label: string; value?: () => string; pct?: () => number; adj?: (d: number) => void; act?: Act; head?: string; off?: boolean }
const C0 = 'rgba(243,238,226,', store = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };

export class PauseView {
  tab: Tab; focus: 'tabs' | 'body' = 'body'; busy = false; hidden = false; t = 0; tt = 0; idx: Partial<Record<Tab, number>> = {}; dir = 1; page = 0;
  map: WorldMap | null = null; inv: InvView | null = null; people: PeopleView | null = null; respect: RespectView | null = null;
  private res: ((a: Act | null) => void) | null = null;
  constructor(public g: Game, tab: Tab) { this.tab = tab; this.enter(); }
  next(): Promise<Act | null> { return new Promise(r => { this.res = r; }); }
  private send(a: Act | null) { const r = this.res; this.res = null; r?.(a); }
  close() { this.send(null); }

  // ---------------------------------------------------------------- moving between sections
  go(tab: Tab, focus: 'tabs' | 'body' = 'body') { this.dir = TABS.indexOf(tab) >= TABS.indexOf(this.tab) ? 1 : -1; this.tab = tab; this.focus = focus; this.tt = 0; sfx.play('move'); this.enter(); }
  /** with the arrows you land on the section's name when the section uses the arrows itself: down goes in, left and right carry on */
  private step(d: number, how: 'tabs' | 'body' | 'arrows') { const t = TABS[(TABS.indexOf(this.tab) + d + TABS.length) % TABS.length]; this.go(t, how !== 'arrows' ? how : ['map', 'items', 'people', 'settings', 'controls'].includes(t) ? 'tabs' : 'body'); }
  private dream() { return !!(this.g.world.def as any).dream; }
  private enter() {
    const g = this.g;
    if (this.tab === 'map' && !this.map && !this.dream()) { const v = this.map = new WorldMap(g.maps, g.mapPins(), 0, () => this.close()); v.tracked = g.trackKey(); v.onTrack = p => g.setTrack(p); }
    if (this.tab === 'items' && !this.inv) { const v = this.inv = new InvView(g); const pump = () => { void v.next().then(e => { if (!e) { this.close(); return; } this.send(async () => { v.busy = true; await g.useEntry(e); v.busy = false; pump(); }); }); }; pump(); }
    if (this.tab === 'people' && !this.people) { this.people = new PeopleView(g); void this.people.open().then(() => this.close()); }
    if (this.tab === 'respect') { this.respect = new RespectView(g); }
    g.mapView = this.tab === 'map' ? this.map : null; g.invView = this.tab === 'items' ? this.inv : null; g.peopleView = this.tab === 'people' ? this.people : null; g.respectView = this.tab === 'respect' ? this.respect : null;
  }

  update(dt: number) {
    this.t += dt; this.tt += dt; const g = this.g;
    if (this.inv) this.inv.t += this.tab === 'items' ? 0 : dt;
    if (this.busy || g.ui.active || !this.res || this.hidden) return;
    if (input.hit('tabl') || input.hit('tabr')) { this.step(input.hit('tabr') ? 1 : -1, 'body'); return; }
    if (input.hit('map') && this.tab !== 'items') { if (this.tab === 'map') this.close(); else this.go('map'); return; }
    if (input.hit('inv') && this.tab !== 'items') { this.go('items'); return; }
    if (input.hit('start') && this.t > 0.15) { this.close(); return; }
    if (this.focus === 'tabs') {
      if (input.hit('left')) this.step(-1, 'tabs'); else if (input.hit('right')) this.step(1, 'tabs');
      else if (input.hit('down') || input.hit('a')) { this.focus = 'body'; if (this.tab === 'items' && this.inv) this.inv.bar = true; sfx.play('tick'); }
      else if (input.hit('b')) this.close();
      return;
    }
    const top = () => { this.focus = 'tabs'; sfx.play('tick'); };
    if (this.tab === 'map') { if (!this.map) { if (input.hit('b')) this.close(); else if (input.hit('up')) top(); else if (input.hit('left')) this.step(-1, 'tabs'); else if (input.hit('right')) this.step(1, 'tabs'); return; } if (input.hit('up')) { const s = this.map.sel; this.map.update(dt); if (this.map.sel === s) top(); return; } this.map.update(dt); return; }
    if (this.tab === 'items') { const v = this.inv!; if (input.hit('up') && v.bar) { top(); return; } v.update(dt); return; }
    if (this.tab === 'people') { if (input.hit('up') && this.people!.sel < 4) { top(); return; } this.people!.update(dt); return; }
    if (input.hit('b')) { this.close(); return; }
    // plain lists
    const L = this.rows(), n = L.length; let i = Math.min(this.idx[this.tab] ?? 0, Math.max(0, n - 1)); const r = L[i];
    if (input.hit('up')) { let k = i - 1; while (k >= 0 && L[k].off) k--; if (k < 0) { top(); return; } i = k; sfx.play('move'); }
    else if (input.hit('down')) { let k = i + 1; while (k < n && L[k].off) k++; if (k < n) { i = k; sfx.play('move'); } else sfx.play('bump'); }
    else if (input.hit('left') || input.hit('right')) { const d = input.hit('right') ? 1 : -1; if (r?.adj) { r.adj(d); sfx.play('move'); } else if (this.tab === 'settings') sfx.play('bump'); else this.step(d, 'arrows'); }
    else if (this.tab === 'controls' && !r?.act && !r?.adj && (input.hit('a') || input.hit('x'))) { if (i === 5) this.tipPg++; else this.page = (this.page + 1) % 4; sfx.play('select'); }
    else if (input.hit('a') && r) { if (r.act) { sfx.play('select'); this.send(r.act); } else if (r.adj) { r.adj(1); sfx.play('select'); } else sfx.play('bump'); }
    this.idx[this.tab] = i;
  }

  // ---------------------------------------------------------------- what's in each list
  rows(): Row[] {
    const g = this.g;
    if (this.tab === 'game') {
      const up = ((g as any).flyH || 0) > 0;
      if (g.coop) { const m = g.coop.s.missing().map(f => f.name); return [{ label: 'Resume', act: async () => 'close' }, ...(m.length ? [{ label: 'Invite ' + m.join(' or '), act: async () => { g.openLobby('invite'); return 'close' as const; } }] : []), { label: 'Exit to main menu', act: () => g.exitTitle(this) }]; }   // together, it saves by itself
      return [{ label: 'Resume', act: async () => 'close' }, { label: 'Save game', act: async () => { if (up) { await g.say('(You can\'t save up here. The sky doesn\'t have a desk.)'); return; } const ok = g.persist(); this.saved = ok ? this.t : -9; if (!ok) await g.say("Couldn't save in this browser."); else sfx.play('success'); } },
        { label: 'Load last save', act: () => g.loadLast(this) }, { label: 'Exit to main menu', act: () => g.exitTitle(this, up) }];
    }
    if (this.tab === 'crew') {
      const p = g.save.party, L: Row[] = p.map((f, i) => ({ label: f.name, value: () => `Lv ${f.level}`, act: async () => { const o = ['CHANGE GEAR', ...(i > 0 ? ['PUT IN FRONT'] : []), 'BACK'], k = o[await g.ui.choose(o, { cancel: o.length - 1, title: f.name, x: 96, y: 40 })]; if (k === 'CHANGE GEAR') await g.equipMenu(f); else if (k === 'PUT IN FRONT') { p.splice(i, 1); p.unshift(f); this.idx.crew = 0; g.placeFollower(); await g.say(`${f.name} now leads the crew.`); } } }));
      { L.push({ label: 'Skills', value: () => (skillPoints(p[0]) ? `${skillPoints(p[0])} point${skillPoints(p[0]) > 1 ? 's' : ''} to spend` : 'All spent'), act: () => g.skillMenu() }); }
      if (p.length > 1) { const flip = () => { g.set('solo', !g.flag('solo')); g.placeFollower(); }; L.push({ label: 'Crew on the street', value: () => (g.flag('solo') ? 'Stay back' : 'Follow me'), adj: flip }); }
      return L;
    }
    if (this.tab === 'jobs') {
      const L: Row[] = [], st = () => { g.set('noStoryGuide', false); g.set('wp', null); g.set('activeJob', null); };
      if (g.flag('obj')) L.push({ label: 'The story', value: () => (g.trackKey() === 'story' ? 'Tracking' : ''), act: async () => { if (g.trackKey() === 'story') g.set('noStoryGuide', true); else st(); } });
      for (const j of (HOOKS.jobsList ? HOOKS.jobsList(g) : []) as any[]) L.push({ label: j.title, value: () => (j.state === 'done' ? 'Done' : j.state === 'active' ? (g.trackKey() === 'job:' + j.id ? 'Tracking' : 'Active') : 'New'), act: j.state === 'active' ? async () => { if (g.trackKey() === 'job:' + j.id) g.set('activeJob', null); else { g.set('wp', null); g.set('activeJob', j.id); } } : undefined });
      return L;
    }
    if (this.tab === 'settings') {
      const vol = (o: any, k: 'master' | 'vol', d: number) => { o.setVol(Math.max(0, Math.min(1, Math.round((o[k] + d * 0.1) * 10) / 10))); }, r3 = (g as any).r3d, G = ['cine', 'sharp', 'cur'], GN: any = { cine: 'Cinematic', sharp: 'Sharp', cur: 'Classic' };
      return [
        { head: 'Sound', label: 'Music', value: () => (music.enabled ? 'On' : 'Off'), adj: () => void music.toggle() }, { label: 'Music volume', pct: () => music.master, adj: d => vol(music, 'master', d) },
        { label: 'Your songs', value: () => (music.tracks.length ? `${music.tracks.length} song${music.tracks.length > 1 ? 's' : ''}` : 'Add songs'), act: () => g.playlistMenu() },
        { label: 'Sound effects', value: () => (sfx.enabled ? 'On' : 'Off'), adj: () => void sfx.toggle() }, { label: 'Effects volume', pct: () => sfx.vol, adj: d => vol(sfx, 'vol', d) },
        { label: 'Voices', value: () => (voice.on ? 'Mumbling' : 'Off'), adj: () => void voice.toggle() },
        { head: 'Play', label: 'Steering', value: () => (g.driveMode === 'easy' ? 'Point to go' : 'Classic'), adj: () => { g.driveMode = g.driveMode === 'easy' ? 'classic' : 'easy'; store('xaravgi-drive', g.driveMode); } },
        { label: 'Objective box', value: () => (g.ui.objPin ? 'Always on' : 'Hides after 10 s'), adj: () => { g.ui.objPin = !g.ui.objPin; store('xaravgi-obj', g.ui.objPin ? 'on' : 'auto'); } },
        { label: 'Name tags', value: () => (g.showNames ? 'On' : 'Off'), adj: () => { g.showNames = !g.showNames; store('xaravgi-names', g.showNames ? '1' : '0'); } },
        { head: 'Picture', label: 'Depth blur', value: () => (r3?.tiltOn ? 'On' : 'Off'), adj: () => { if (r3) r3.tiltOn = !r3.tiltOn; } },
        { label: 'Dev commands', value: () => (pads.used ? 'Open' : 'Press / on the street'), act: () => HOOKS.devMenu(g) },
        ...(canFull() ? [{ label: 'Full screen', value: () => (fullOn() ? 'On' : 'Off'), adj: () => setFull(!fullOn()), act: async () => { setFull(!fullOn()); } }] : []),
        { label: 'Graphics', value: () => GN[this.gfx] + (this.gfx !== GFX ? ' *' : ''), adj: d => { this.gfx = G[(G.indexOf(this.gfx) + d + 3) % 3]; }, act: async () => { if (this.gfx === GFX) { this.gfx = G[(G.indexOf(GFX) + 1) % 3]; return; } const k = await g.ui.choose([`SWITCH TO ${GN[this.gfx].toUpperCase()} AND RESTART`, 'CANCEL'], { cancel: 1, title: 'Needs a quick restart. Your game is saved first.', center: true, y: 70 }); if (k === 0) { store('xaravgi-gfx', this.gfx); g.persist(); location.reload(); } else this.gfx = GFX; } },
      ];
    }
    if (this.tab === 'controls') { const N = ['auto', 'xbox', 'keyboard'] as const, W = { auto: 'Automatic', xbox: 'Xbox', keyboard: 'Keyboard' }; return [{ label: 'Xbox controller' }, { label: 'Keyboard' }, { label: 'Two players' }, { label: 'Set up', act: async () => { pads.setup = new PadSetup(); } }, { label: 'Names', value: () => W[pads.names], adj: (d: number) => { pads.names = N[(N.indexOf(pads.names) + d + 3) % 3]; store('daybreak-names', pads.names); } }, { label: 'Tips' }]; }
    return [];
  }
  gfx = GFX; saved = -9;

  // ---------------------------------------------------------------- drawing
  render(hi: Hi) {
    if (this.hidden) return; const g = this.g;
    hi.vec(c => { c.fillStyle = this.tab === 'map' || this.tab === 'items' || this.tab === 'people' || this.tab === 'respect' ? '#0d1013' : 'rgba(13,16,19,0.93)'; c.fillRect(0, 0, LW, LH); });
    if (this.tab === 'map') { if (this.map) this.map.render(hi); else hi.text(LW / 2, 80, 'You unfold the map. It shows a drawing of you, unfolding a map.', UI_C.dim, 'n', 'center', undefined, LW - 40, 500); }
    else hi.narrow(() => this.body(hi));
    hi.vec(c => { c.fillStyle = '#07090b'; c.fillRect(0, 0, LW, 13); }); hi.narrow(() => this.header(hi)); void g;
  }
  private body(hi: Hi) {
    if (this.tab === 'items') this.inv!.render(hi); else if (this.tab === 'people') this.people!.render(hi); else if (this.tab === 'respect') { this.respect!.t += 1 / 60; this.respect!.render(hi); }
    else if (this.tab === 'game') this.drawGame(hi); else if (this.tab === 'crew') this.drawCrew(hi); else if (this.tab === 'jobs') this.drawJobs(hi); else if (this.tab === 'settings') this.drawSettings(hi); else this.drawControls(hi);
  }
  private header(hi: Hi) {
    const pad = pads.used, w = TABS.map(t => Hi.width(t.toUpperCase(), 's', 800, 0.03) + 8.6), W = w.reduce((a, b) => a + b, 0); let x = (LW - W) / 2; const foc = this.focus === 'tabs';
    hi.vec(c => { c.fillStyle = '#07090b'; c.fillRect(0, 0, LW, 13); });
    this.key(hi, 3, 2.6, pad ? 'LB' : 'Q'); this.key(hi, LW - 3 - (pad ? 10 : 7.4), 2.6, pad ? 'RB' : 'E');
    TABS.forEach((t, i) => {
      const on = t === this.tab, X = x, ww = w[i];
      if (on) hi.vec(c => { slant(c, X, foc ? 1 : 2, ww, foc ? 12 : 11, 0.24); c.fillStyle = UI_C.accent; c.fill(); if (foc) { c.fillStyle = UI_C.text; c.fillRect(X, 13, ww - 2, 0.9); } });
      hi.text(X + ww / 2, 4.1, t.toUpperCase(), on ? UI_C.accentDk : C0 + '0.62)', 's', 'center', undefined, undefined, 800, 0.03); x += ww;
    });
  }
  /** a keycap / button cap */
  private key(hi: Hi, x: number, y: number, t: string, w0 = 0) { const w = Math.max(w0, Hi.width(t, 'xs', 800) + 5); hi.vec(c => { c.fillStyle = 'rgba(243,238,226,0.14)'; c.fillRect(x, y, w, 7.6); c.fillStyle = 'rgba(243,238,226,0.3)'; c.fillRect(x, y + 7, w, 0.6); }); hi.text(x + w / 2, y + 1.4, t, UI_C.text, 'xs', 'center', undefined, undefined, 800); return w; }
  /** the line of buttons at the bottom */
  private foot(hi: Hi, l: [string, string][]) { let x = 10; for (const [k, t] of l) { x += this.key(hi, x, LH - 11, k) + 2.4; hi.text(x, LH - 9.7, t, C0 + '0.6)', 'xs', 'left', undefined, undefined, 600); x += Hi.width(t, 'xs', 600) + 7; } }
  private ok() { return pads.used ? 'A' : 'Z'; } private back() { return pads.used ? 'B' : 'X'; }
  private title(hi: Hi, t: string) { hi.text(10, 19, t, UI_C.text, 'b', 'left', undefined, undefined, 900); }
  private list(hi: Hi, y0: number, w: number, L: Row[], rowH = 11, big = false) {
    const cur = Math.min(this.idx[this.tab] ?? 0, L.length - 1), body = this.focus === 'body'; let y = y0;
    L.forEach((r, i) => {
      if (r.head) { if (i) y += 3.5; hi.label(10, y, r.head, UI_C.accent); y += 7; }
      const Y0 = y;
      const on = i === cur && body, col = on ? UI_C.accentDk : UI_C.text;
      if (on) selRow(hi, 0, y, w, rowH - 1); else if (i === cur) hi.vec(c => { c.fillStyle = C0 + '0.08)'; c.fillRect(0, Y0, w - 3, rowH - 1); });
      hi.text(10, y + (rowH - 1) / 2 - (big ? 4.1 : 3.2), r.label, col, big ? 'n' : 'd', 'left', undefined, w * 0.62, big ? 800 : 600);
      if (r.pct) { const X = w - 58, Y = y + rowH / 2 - 1.6; hi.vec(c => { for (let k = 0; k < 10; k++) { c.fillStyle = k < Math.round(r.pct!() * 10) ? (on ? UI_C.accentDk : UI_C.text) : on ? 'rgba(24,10,2,0.25)' : C0 + '0.18)'; c.fillRect(X + k * 5, Y, 3.8, 2.6); } }); }
      else if (r.value) { const v = r.value(), dim = v === 'Done' || v === 'Off'; hi.text(w - 9, y + (rowH - 1) / 2 - 3.2, r.adj && on ? `\u2039  ${v}  \u203A` : v, on ? UI_C.accentDk : v === 'Tracking' ? UI_C.accent : v === 'New' ? UI_C.cyan : dim ? C0 + '0.4)' : C0 + '0.75)', 'd', 'right', undefined, w * 0.5, 600); }
      y += rowH;
    });
    return y;
  }
  private drawGame(hi: Hi) {
    const g = this.g, s = g.save, ps = Math.floor(g.flag('playSecs') || 0), x = 118, R = RANKS[rank(g)];
    this.title(hi, 'Daybreak'); this.list(hi, 40, 104, this.rows(), 14, true);
    const sv = g.readSave(); hi.text(10, 102, this.t - this.saved < 4 ? 'Saved.' : sv ? 'Last save: ' + g.stamp(sv) : 'Nothing saved yet.', this.t - this.saved < 4 ? UI_C.green : UI_C.dim, 'xs', 'left', undefined, 96, 600);
    // who you are right now
    mannequin(g, hi, x, 20, 48, 104, wornWith(g, null), true);
    hi.text(x + 54, 20, s.party[0].name, UI_C.text, 'b', 'left', undefined, 62, 900); hi.text(x + 54, 32.6, `Level ${s.party[0].level}`, UI_C.dim, 's', 'left', undefined, undefined, 600);
    const rows: [string, string, string][] = [['Money', `$${s.money}`, UI_C.green], ['Respect', `${R.name} (${s.respect || 0})`, R.color], ['Crew', `${s.party.length} of 6`, UI_C.text], ['Day', `${g.day + 1}, ${String(Math.floor(g.hour)).padStart(2, '0')}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`, UI_C.text], ['Played', `${Math.floor(ps / 3600)}h ${String(Math.floor(ps / 60) % 60).padStart(2, '0')}m`, UI_C.text], ['Place', g.world.def.name, UI_C.text]];
    rows.forEach(([k, v, c], i) => { const y = 45 + i * 13; hi.text(x + 54, y, k, C0 + '0.5)', 'xs', 'left', undefined, undefined, 600); hi.text(x + 54, y + 4.8, v, c, 's', 'left', undefined, 60, 700); });
    const o = String(g.flag('obj') || ''); if (o) { hi.vec(c => { c.fillStyle = UI_C.accent; c.fillRect(10, 134, 1.1, 24); }); hi.label(15, 133.5, 'The story so far', UI_C.accent); wrapW(o, LW - 34, 'd', 500).slice(0, 2).forEach((l, i) => hi.text(15, 140.4 + i * 7.4, l, UI_C.text, 'd', 'left', undefined, undefined, 500)); }
    this.foot(hi, [[this.ok(), 'Choose'], [this.back(), 'Back to the street']]);
  }
  private drawCrew(hi: Hi) {
    const g = this.g, L = this.rows(), p = g.save.party; this.title(hi, 'Crew'); this.list(hi, 40, 104, L, 12);
    const f: Fighter = p[this.idx.crew ?? 0] || p[0], A = ARCH[f.arch], gs = gearStats(f), x = 122, lead = f === p[0], r3 = (g as any).r3d;
    if (lead) mannequin(g, hi, x, 20, 44, 92, wornWith(g, null), true);
    else { const im = r3?.faceCanvas(f.look && (window as any).LOOKS?.[f.look] || A.look, 'crew-' + f.name) as HTMLCanvasElement | null; hi.vec(c => { cutRect(c, x, 20, 44, 50); const gr = c.createLinearGradient(0, 20, 0, 70); gr.addColorStop(0, '#3a424c'); gr.addColorStop(1, '#191d22'); c.fillStyle = gr; c.fill(); c.save(); c.clip(); if (im) c.drawImage(im, x - 3, 20, 50, 50); c.restore(); }); }
    const X = x + 50; hi.text(X, 19, f.name, UI_C.text, 'b', 'left', undefined, 64, 900); hi.text(X, 31.4, `${A.name[0]}${A.name.slice(1).toLowerCase()}${A.type === 'NORMAL' ? '' : ', ' + A.type.toLowerCase()}`, UI_C.dim, 's', 'left', undefined, 64, 600);
    { const y = 84.6, nx = xpNeed(f.level), at = Math.max(0, f.xp - xpFor(f.level)), top = f.level >= 100; hi.text(X, y, `Level ${f.level}`, UI_C.text, 'xs', 'left', undefined, undefined, 800); hi.text(LW - 10, y, top ? 'MAX' : `${at}/${nx} XP`, C0 + '0.6)', 'xs', 'right', undefined, undefined, 600); bar(hi, X, y + 5.8, LW - 10 - X, 1.6, top ? 1 : at / nx, UI_C.accent); }
    const mx = statOf(f, 'hp'), B: [string, number, number, string][] = [['Health', f.hp, mx, UI_C.green], ['Attack', statOf(f, 'atk') + gs.atk, 160, UI_C.accent], ['Defence', statOf(f, 'def') + gs.def, 160, UI_C.cyan], ['Speed', statOf(f, 'spd') + gs.spd, 160, UI_C.text]];
    B.forEach(([k, v, m, c], i) => { const y = 42 + i * 10.6; hi.text(X, y, k, C0 + '0.6)', 'xs', 'left', undefined, undefined, 600); hi.text(LW - 10, y, i ? String(v) : `${Math.ceil(v)}/${m}`, UI_C.text, 'xs', 'right', undefined, undefined, 800); bar(hi, X, y + 5.8, LW - 10 - X, 1.6, v / m, c); });
    const nm: [string, string][] = [['Weapon', f.gear?.weapon ? GEAR[f.gear.weapon].name : WEAPONS[gs.weapon].name], ['Outfit', f.gear?.outfit ? GEAR[f.gear.outfit].name : '-'], ['Shoes', f.gear?.shoes ? GEAR[f.gear.shoes].name : '-'], ['Extra', f.gear?.acc ? GEAR[f.gear.acc].name : '-'], ['Glasses', f.gear?.eyes ? GEAR[f.gear.eyes].name : '-'], ['Face', f.gear?.face ? GEAR[f.gear.face].name : '-'], ['Skin', f.gear?.skin ? GEAR[f.gear.skin].name : '-']];
    nm.forEach(([k, v], i) => { const y = 112 + i * 6.9; hi.text(x, y, k, C0 + '0.5)', 's', 'left', undefined, undefined, 600); hi.text(x + 26, y, v, v === '-' ? C0 + '0.3)' : UI_C.text, 's', 'left', undefined, 82, 700); });
    this.foot(hi, [[this.ok(), 'Gear and order'], [this.back(), 'Back to the street']]);
  }
  private drawJobs(hi: Hi) {
    const g = this.g, L = this.rows(), J = (HOOKS.jobsList ? HOOKS.jobsList(g) : []) as any[], story = !!g.flag('obj'), i = Math.min(this.idx.jobs ?? 0, L.length - 1), done = J.filter(j => j.state === 'done').length, x = 132;
    this.title(hi, 'Jobs'); hi.text(118, 23.4, `${done} of ${HOOKS.jobsTotal || J.length} side jobs done`, UI_C.dim, 's', 'right', undefined, undefined, 600);
    const max = 11, first = Math.max(0, Math.min(L.length - max, i - 5)), keep = this.idx.jobs; if (L.length > max) { this.idx.jobs = i - first; this.list(hi, 38, 122, L.slice(first, first + max), 11); this.idx.jobs = keep; if (first > 0) hi.text(118, 33, '\u25B2', UI_C.dim, 'xs', 'right'); if (first + max < L.length) hi.text(118, 38 + max * 11, '\u25BC', UI_C.dim, 'xs', 'right'); } else this.list(hi, 38, 122, L, 11);
    if (!L.length) hi.text(10, 42, 'No jobs yet. Talk to people.', UI_C.dim, 'd', 'left', undefined, undefined, 500);
    const j = story && i === 0 ? { title: 'The story', state: 'active', line: String(g.flag('obj')) } : J[i - (story ? 1 : 0)]; if (!j) return;
    panel(hi, x, 20, LW - x - 8, 100, { fill: 'rgba(243,238,226,0.05)' }); wrapW(j.title, LW - x - 20, 'm', 900).slice(0, 2).forEach((l, k) => hi.text(x + 6, 24 + k * 9, l, UI_C.text, 'm', 'left', undefined, undefined, 900));
    const y = 24 + 9 * Math.min(2, wrapW(j.title, LW - x - 20, 'm', 900).length) + 3, body = j.state === 'done' ? 'Done. Nice work.' : j.state === 'active' ? j.line : `Talk to ${j.where}. A blue marker shows who has work for you.`;
    wrapW(body, LW - x - 20, 'd', 500).slice(0, 9).forEach((l, k) => hi.text(x + 6, y + k * 7.4, l, j.state === 'done' ? UI_C.dim : UI_C.text, 'd', 'left', undefined, undefined, 500));
    this.foot(hi, [[this.ok(), 'Track or stop tracking'], [this.back(), 'Back to the street']]);
  }
  private drawSettings(hi: Hi) {
    this.title(hi, 'Settings'); this.list(hi, 33, 176, this.rows(), 9.2);
    if (music.loaded) { hi.label(184, 34, 'Now playing', UI_C.accent); wrapW(music.name, 50, 's', 600).slice(0, 4).forEach((l, i) => hi.text(184, 41 + i * 6.4, l, UI_C.text, 's', 'left', undefined, 50, 600)); }
    if (this.gfx !== GFX) wrapW(`Press ${this.ok()} on Graphics to restart with the new look.`, 50, 's', 600).forEach((l, i) => hi.text(184, 134 + i * 6.4, l, UI_C.accent, 's', 'left', undefined, undefined, 600));
    this.foot(hi, [['\u2190\u2192', 'Change'], [this.ok(), 'Open or switch'], [this.back(), 'Back to the street']]);
  }
  private drawControls(hi: Hi) {
    const i = this.idx.controls ?? 0, P = ['On foot', 'In a car', 'In a fight', 'In menus']; this.title(hi, 'Controls'); this.list(hi, 40, 66, this.rows(), 12);
    if (i < 2) this.pages(hi, P);
    if (i === 1) this.keyboard(hi); else if (i === 0) this.controller(hi);
    else if (i === 4) wrapW('What the game calls the buttons on the screen. Automatic shows the names of whatever you touched last: the controller or the keyboard. It starts with the Xbox names.', 148, 'd', 500).forEach((l, q) => hi.text(82, 36 + q * 7.4, l, UI_C.text, 'd', 'left', undefined, undefined, 500));
    else if (i === 5) { const L = (HOOKS.seenTips ? HOOKS.seenTips(this.g) : []) as { title: string; text: string }[], n = L.length; if (!n) hi.text(82, 36, 'The game explains things the first time you meet them. You can read them again here.', UI_C.text, 'd', 'left', undefined, 148, 500); else { const per = 4, pg = this.tipPg % Math.ceil(n / per); let y = 30; for (const t of L.slice(pg * per, pg * per + per)) { hi.text(82, y, t.title, UI_C.accent, 'n', 'left', undefined, 148, 800); y += 8; for (const l of wrapW(t.text, 148, 's', 500)) { hi.text(82, y, l, UI_C.text, 's', 'left', undefined, undefined, 500); y += 6; } y += 3.4; } if (n > per) hi.text(230, 21, `${pg + 1} / ${Math.ceil(n / per)}`, UI_C.dim, 's', 'right', undefined, undefined, 700); } }
    else if (i === 3) this.padInfo(hi);
    else this.twoPlayers(hi);
    this.foot(hi, i < 2 ? [[this.ok(), 'On foot, car, fight, menus'], [this.back(), 'Back to the street']] : i === 5 ? [[this.ok(), 'More'], [this.back(), 'Back to the street']] : [[this.back(), 'Back to the street']]);
  }
  tipPg = 0;
  /** the card at the start of the story: the controller, or the keyboard if you ask for it */
  card(hi: Hi, kb: boolean) {
    this.page = 0; hi.text(10, 8, 'Controls', UI_C.text, 'b', 'left', undefined, undefined, 900); hi.text(10, 20.5, kb ? 'Keyboard' : 'Xbox controller', UI_C.accent, 'n', 'left', undefined, undefined, 800);
    if (kb) this.keyboard(hi, 80, 9); else this.controller(hi, 120);
    hi.text(10, LH - 21, 'In a car, in a fight, two players: it\'s all in the menu, under Controls.', UI_C.dim, 's', 'left', undefined, undefined, 600);
    this.foot(hi, [[pads.used ? 'A' : 'Z', 'Start'], [pads.used ? 'X' : 'C', kb ? 'Show the controller' : 'Show the keyboard']]);
  }
  private pages(hi: Hi, P: string[]) { let x = 78; P.forEach((t, k) => { const w = Hi.width(t, 's', 800) + 9, X = x, on = k === this.page; if (on) hi.vec(c => { slant(c, X, 19, w, 9); c.fillStyle = C0 + '0.92)'; c.fill(); }); hi.text(X + w / 2, 20.7, t, on ? '#0d1013' : C0 + '0.55)', 's', 'center', undefined, undefined, 800); x += w + 1; }); }
  private keyboard(hi: Hi, X = 82, Y0 = 34) {
      const K: [string[], string][][] = [
        [[['Arrows', 'WASD'], 'Walk'], [['Shift', 'B', 'X'], 'Run (hold), dodge (tap)'], [['F'], 'Jump'], [['Y', 'Z', 'Space'], 'Talk, take, open, get in a car'], [['C', 'L'], 'Punch'], [['Tab', 'N'], 'Map (tap Tab)'], [['Tab', 'G'], 'Emotes (hold Tab)'], [['O'], 'Show or hide the objective'], [['I'], 'Items'], [['T'], 'Change shape'], [['Enter', 'Esc'], 'Menu'], [['P', 'M'], 'Depth blur, music']],
        [[['Arrows', 'WASD'], 'Drive where you point'], [['B', 'X'], 'Brake'], [['Y', 'Z'], 'Get out (when slow)'], [['Tab', 'N'], 'Map'], [['O'], 'Show or hide the objective'], [['Enter', 'Esc'], 'Menu']],
        [[['Arrows', 'WASD'], 'Move'], [['C', 'Z'], 'Punch. When the bar is full, C is the special'], [['X', 'B'], 'Dodge, hold to run away'], [['F'], 'Jump. Then C: flying kick'], [['G'], 'Grab. G again: throw'], [['R'], 'Lock on. Q / E: next one'], [['V'], 'Call your crew, or eat'], [['T'], 'Change shape']],
        [[['Q', 'E'], 'Previous or next section'], [['Arrows'], 'Move'], [['Z', 'Space'], 'Choose'], [['X', 'Esc'], 'Back'], [['C'], 'Zoom the map, switch the items list'], [['Enter'], 'Close the menu']]];
      K[this.page].forEach(([ks, t], r) => { const y = Y0 + r * 10.4; let x = X; for (const k of ks) x += this.key(hi, x, y, k) + 1.6; hi.text(X + 54, y + 0.9, t, UI_C.text, 'd', 'left', undefined, 98, 600); hi.vec(c => { c.fillStyle = C0 + '0.07)'; c.fillRect(X, y + 9, 150, 0.4); }); });
  }
  private padInfo(hi: Hi) {
      const L = [...(navigator.getGamepads?.() || [])].filter((p): p is Gamepad => !!p), K: Record<string, string> = { own: 'You set this one up yourself.', standard: 'Known: Xbox layout.', xraw: 'Xbox layout.', dinput: 'Unusual button order. The game guesses it.' }; let y = 36;
      hi.text(82, y, 'Your controller', UI_C.accent, 'n', 'left', undefined, undefined, 800); y += 9; if (!L.length) { hi.text(82, y, 'None is connected, or no button was pressed yet.', UI_C.text, 'd', 'left', undefined, 148, 500); y += 9; }
      for (const p of L.slice(0, 3)) { hi.text(82, y, p.id.replace(/\s*\(.*$/, '').slice(0, 34) || 'Controller', UI_C.text, 'd', 'left', undefined, 148, 700); hi.text(82, y + 7, K[kindOf(p)], UI_C.dim, 'd', 'left', undefined, 148, 500); hi.text(82, y + 14, 'Pressed now: ' + ([...readPad(p)].join(', ') || 'nothing'), UI_C.text, 'd', 'left', undefined, 148, 500); y += 25; }
      wrapW(`Wrong buttons? Choose Set up and press each button once when the game asks. It is remembered.`, 148, 'd', 500).forEach((l, q) => hi.text(82, y + 4 + q * 7, l, UI_C.text, 'd', 'left', undefined, undefined, 500));
    }
  private twoPlayers(hi: Hi) {
    [['Joining', 'Connect a second controller and press Start on it. With one controller and the keyboard, hold both sticks in on the controller.'], ['On the street', 'Tank follows you by himself. If there is only one controller, it walks and drives for you, like the keyboard.'], ['In a fight', 'Player 2 is Tank, with the same buttons: X punch, B dodge, A jump, Y eat.'], ['Leaving', 'Hold both sticks in again. The crew member goes back to following you.']].forEach(([h, t], k) => { const y = 36 + k * 30; hi.text(82, y, h, UI_C.accent, 'n', 'left', undefined, undefined, 800); wrapW(t, 148, 'd', 500).slice(0, 3).forEach((l, q) => hi.text(82, y + 8 + q * 7, l, UI_C.text, 'd', 'left', undefined, undefined, 500)); });
  }
  /** a controller with every button named */
  private controller(hi: Hi, X = 156) {
    const Y = 92, P = this.page, T: Record<string, string>[] = [
      { LS: 'Walk', RS: 'Click: objective', DP: 'Walk', A: 'Jump', B: 'Hold: run. Tap: dodge', X: 'Punch', Y: 'Talk, take, get in', LB: 'Items', RB: 'Run', RT: 'Change shape', SE: 'Tap: map. Hold: emotes', ST: 'Menu' },
      { LS: 'Drive where you point', RS: 'Click: objective', DP: 'Drive', A: '', B: 'Brake', X: '', Y: 'Get out (when slow)', LB: 'Items', RB: '', RT: '', SE: 'Map', ST: 'Menu' },
      { LS: 'Move', RS: 'Click: lock on. Push: next', DP: 'Move', A: 'Jump. Then X: flying kick', B: 'Tap: dodge. Hold: run away', X: 'Punch, special when full', Y: 'Call your crew, or eat', LB: '', RB: 'Grab. Again: throw', RT: 'Change shape', SE: '', ST: '' },
      { LS: 'Move', RS: '', DP: 'Move', A: 'Choose', B: 'Back', X: 'Zoom map, switch items', Y: 'Choose', LB: 'Previous section', RB: 'Next section', RT: '', SE: 'Map', ST: 'Close the menu' }], t = T[P];
    const at: Record<string, [number, number]> = { LS: [-25, -7], DP: [-13, 7], RS: [13, 7], A: [25, -1.5], B: [30.5, -7], X: [19.5, -7], Y: [25, -12.5], LB: [-24, -20.5], RB: [24, -20.5], RT: [27, -25], SE: [-6, -8], ST: [6, -8] };
    hi.vec(c => {
      c.save(); c.translate(X, Y); c.fillStyle = '#2b3138'; for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 24 - 9, -27, 18, 10, 3); c.fill(); }
      c.fillStyle = '#3a424b'; for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 24 - 11, -22.4, 22, 7, 3); c.fill(); }
      const b = new Path2D('M-30 -19 C-18 -21 18 -21 30 -19 C40 -16 47 8 46 22 C45 32 36 32 31 23 C27 16 23 14.5 17 14.5 L-17 14.5 C-23 14.5 -27 16 -31 23 C-36 32 -45 32 -46 22 C-47 8 -40 -16 -30 -19 Z'); const gr = c.createLinearGradient(0, -20, 0, 30); gr.addColorStop(0, '#e9e4d8'); gr.addColorStop(1, '#b9b3a6'); c.fillStyle = gr; c.fill(b);
      const st = (x: number, y: number) => { c.fillStyle = '#23282e'; c.beginPath(); c.arc(x, y, 5.6, 0, 7); c.fill(); c.fillStyle = '#4a535d'; c.beginPath(); c.arc(x, y, 3.9, 0, 7); c.fill(); }; st(-25, -7); st(13, 7);
      c.fillStyle = '#23282e'; c.beginPath(); c.roundRect(-18.4, 5, 10.8, 4, 0.8); c.fill(); c.beginPath(); c.roundRect(-15, 1.6, 4, 10.8, 0.8); c.fill(); for (const x of [-6, 6]) { c.beginPath(); c.roundRect(x - 2.2, -9.3, 4.4, 2.6, 1.3); c.fill(); }
      for (const [k, col] of [['A', '#3aa64a'], ['B', '#d63f34'], ['X', '#2f72d8'], ['Y', '#f0b41c']]) { const [x, y] = at[k]; c.fillStyle = col; c.beginPath(); c.arc(x, y, 3.1, 0, 7); c.fill(); } c.restore();
    });
    const caps = () => { for (const k of ['A', 'B', 'X', 'Y']) hi.text(X + at[k][0], Y + at[k][1] - 2.5, k, k === 'Y' ? '#2a1c00' : '#ffffff', 'xs', 'center', undefined, undefined, 800); };
    // callouts: left column, right column, and two underneath
    const lab = (k: string, x: number, y: number, al: 'left' | 'right' | 'center', name: string, w: number) => {
      const v = t[k]; if (!v) return; const [a, b] = at[k], sx = al === 'left' ? x - 1.5 : al === 'right' ? x + 1.5 : x, sy = al === 'center' ? (y > Y ? y - 1 : y + 12) : y + 3; hi.vec(c => { c.strokeStyle = C0 + '0.45)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(X + a, Y + b); c.lineTo(sx, sy); c.stroke(); if (!'ABXY'.includes(k)) { c.fillStyle = C0 + '0.9)'; c.beginPath(); c.arc(X + a, Y + b, 0.8, 0, 7); c.fill(); } });
      hi.text(x, y, name, UI_C.accent, 'xs', al, undefined, undefined, 800); wrapW(v, w, 's', 600).slice(0, 3).forEach((l, i) => hi.text(x, y + 5.4 + i * 5.8, l, UI_C.text, 's', al, undefined, undefined, 600));
    };
    lab('LB', X - 50, 44, 'right', 'LB', 30); lab('LS', X - 50, 72, 'right', 'Left stick', 32); lab('DP', X - 50, 106, 'right', 'D-pad', 32);
    lab('RT', X + 50, 34, 'left', 'RT', 30); lab('RB', X + 50, 50, 'left', 'RB', 30); lab('Y', X + 50, 66, 'left', 'Y', 30); lab('B', X + 50, 86, 'left', 'B', 30); lab('A', X + 50, 108, 'left', 'A', 30);
    lab('X', X + 32, 128, 'center', 'X', 44); lab('RS', X + 4, 142, 'center', 'Right stick', 40); lab('SE', X - 14, 34, 'center', 'Select', 40); lab('ST', X + 22, 34, 'center', 'Start', 30); hi.vec(c => { for (const [k, col] of [['A', '#3aa64a'], ['B', '#d63f34'], ['X', '#2f72d8'], ['Y', '#f0b41c']]) { c.fillStyle = col; c.beginPath(); c.arc(X + at[k][0], Y + at[k][1], 3.1, 0, 7); c.fill(); } }); caps();
  }
}
