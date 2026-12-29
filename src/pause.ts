// The menu: one screen, nine sections across the top. LB/RB (Q/E) or the arrows move between them.
// Game · Map · Items · Crew · Jobs · People · Respect · Settings · Controls
import { HARD, hardness } from './combat';
import { LW, LH, input, pads, GFX } from './core';
import { PadSetup, kindOf, readPad } from './padread';
import { fullOn, canFull, setFull } from './screen';
import type { Game } from './game';
import { Hi, UI_C, panel, bar, selRow, slant, cutRect, wrapW } from './ui';
import { ink, backdrop, veil, glide, cap, foot, sign, signAt, tag, toggle, slider, heading, caption, slab } from './kit';
import { drawIcon, gearIcon, gearColor } from './inventory';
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
interface Row { label: string; value?: () => string; pct?: () => number; adj?: (d: number) => void; act?: Act; head?: string; off?: boolean; sign?: string; face?: () => CanvasImageSource | null }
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
      if (g.coop) { const m = g.coop.s.missing().map(f => f.name); return [{ label: 'Resume', sign: 'play', act: async () => 'close' }, ...(m.length ? [{ label: 'Invite ' + m.join(' or '), sign: 'crew', act: async () => { g.openLobby('invite'); return 'close' as const; } }] : []), { label: 'Exit to main menu', sign: 'exit', act: () => g.exitTitle(this) }]; }   // together, it saves by itself
      return [{ label: 'Resume', sign: 'play', act: async () => 'close' }, { label: 'Save game', sign: 'save', act: async () => { if (up) { await g.say('(You can\'t save up here. The sky doesn\'t have a desk.)'); return; } const ok = g.persist(); this.saved = ok ? this.t : -9; if (!ok) await g.say("Couldn't save in this browser."); else sfx.play('success'); } },
        { label: 'Load last save', sign: 'load', act: () => g.loadLast(this) }, { label: 'Exit to main menu', sign: 'exit', act: () => g.exitTitle(this, up) }];
    }
    if (this.tab === 'crew') {
      const p = g.save.party, w = g.walker(), solo = !g.coop, L: Row[] = p.map((f, i) => ({ label: f.name, value: () => (solo && f === g.walker() ? 'With you' : i ? `Lv ${f.level}` : `Lv ${f.level}`), act: async () => {
        const story = f.arch === 'tamaloo', o = ['CHANGE GEAR', ...(i > 0 ? [...(solo ? [f === w ? 'STAY BACK' : 'WALK WITH ME'] : []), 'PUT IN FRONT', ...(story ? [] : ['SEND AWAY'])] : []), 'BACK'], k = o[await g.ui.choose(o, { cancel: o.length - 1, title: f.name, x: 96, y: 40 })];
        if (k === 'CHANGE GEAR') await g.equipMenu(f); else if (k === 'WALK WITH ME') { g.walkWith(f); sfx.play('success'); } else if (k === 'STAY BACK') { g.walkWith(null); sfx.play('close'); }
        else if (k === 'PUT IN FRONT') { const lead = p[0], was = g.walker(); p.splice(i, 1); p.unshift(f); this.idx.crew = 0; if (was === f) g.walkWith(lead); else g.placeFollower(); await g.say(`${f.name} now leads the crew.`); }
        else if (k === 'SEND AWAY') { if (await g.ask(`Send ${f.name} home for good? You get back the gear you gave out.`, ['NO, STAY', 'SEND AWAY'], undefined, 0) === 1 && g.letGoOf(f)) { this.idx.crew = 0; await g.say(`"No hard feelings." ${f.name} leaves the crew.`); } }
      } }));
      { L.push({ label: 'Skills', value: () => (skillPoints(p[0]) ? `${skillPoints(p[0])} point${skillPoints(p[0]) > 1 ? 's' : ''} to spend` : 'All spent'), act: () => g.skillMenu() }); }
      if (p.length > 1 && solo) { const turn = (d: number) => { const A = [null, ...p.slice(1)] as (Fighter | null)[], k = A.indexOf(g.walker() || null); g.walkWith(A[(k + (d || 1) + A.length) % A.length]); }; L.push({ label: 'Walks with you', value: () => g.walker()?.name || 'Nobody', adj: turn }); }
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
        { label: 'Fights', value: () => ({ easy: 'Relaxed', normal: 'Normal', hard: 'Hard' })[hardness()] + (g.coop ? ' (yours)' : ''), adj: d => { const k = HARD.indexOf(hardness()); store('daybreak-fights', HARD[(k + (d || 1) + 3) % 3]); } },
        { label: 'Objective box', value: () => (g.ui.objPin ? 'Always on' : 'Hides after 10 s'), adj: () => { g.ui.objPin = !g.ui.objPin; store('xaravgi-obj', g.ui.objPin ? 'on' : 'auto'); } },
        { label: 'Name tags', value: () => (g.showNames ? 'On' : 'Off'), adj: () => { g.showNames = !g.showNames; store('xaravgi-names', g.showNames ? '1' : '0'); } },
        { head: 'Picture', label: 'Depth blur', value: () => (r3?.tiltOn ? 'On' : 'Off'), adj: () => { if (r3) r3.tiltOn = !r3.tiltOn; } },
        ...(r3?.pace ? [{ label: 'Speed readout', value: () => (r3.pace.on ? 'On' : 'Off'), adj: () => r3.pace.show(!r3.pace.on) }] : []),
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
    backdrop(hi); const k = 1 - Math.pow(1 - Math.min(1, this.tt / 0.2), 3), dx = (1 - k) * 9 * this.dir;   // a new section comes in from the side it lies on
    if (this.tab === 'map') { if (this.map) this.map.render(hi); else hi.text(LW / 2, 80, 'You unfold the map. It shows a drawing of you, unfolding a map.', UI_C.dim, 'n', 'center', undefined, LW - 40, 500); }
    else hi.narrow(() => this.body(hi), dx);
    veil(hi, k); hi.vec(c => { c.fillStyle = '#07090b'; c.fillRect(0, 0, LW, 13); c.fillStyle = ink(0.1); c.fillRect(0, 13, LW, 0.35); }); hi.narrow(() => this.header(hi)); void g;
  }
  private body(hi: Hi) {
    if (this.tab === 'items') this.inv!.render(hi); else if (this.tab === 'people') this.people!.render(hi); else if (this.tab === 'respect') { this.respect!.t += 1 / 60; this.respect!.render(hi); }
    else if (this.tab === 'game') this.drawGame(hi); else if (this.tab === 'crew') this.drawCrew(hi); else if (this.tab === 'jobs') this.drawJobs(hi); else if (this.tab === 'settings') this.drawSettings(hi); else this.drawControls(hi);
  }
  private header(hi: Hi) {
    const pad = pads.used, w = TABS.map(t => Hi.width(t.toUpperCase(), 's', 800, 0.03) + 8.6), W = w.reduce((a, b) => a + b, 0); let x = (LW - W) / 2; const foc = this.focus === 'tabs';
    cap(hi, 3, 2.8, pad ? 'LB' : 'Q'); cap(hi, LW - 3 - (pad ? 10 : 7.6), 2.8, pad ? 'RB' : 'E');
    const at = TABS.indexOf(this.tab); let X0 = x; for (let i = 0; i < at; i++) X0 += w[i]; const X = glide('tabx', X0, 24), ww = glide('tabw', w[at], 24), f = glide('tabf', foc ? 1 : 0, 18);
    hi.vec(c => { slant(c, X, 2 - f, ww, 11 + f, 0.24); const gr = c.createLinearGradient(0, 1, 0, 13); gr.addColorStop(0, '#ff9142'); gr.addColorStop(1, '#ff7a1f'); c.fillStyle = gr; c.fill(); if (f > 0.02) { c.globalAlpha = f; c.fillStyle = UI_C.text; c.fillRect(X, 13, ww - 2, 0.9); } });
    TABS.forEach((t, i) => { hi.text(x + w[i] / 2, 4.1, t.toUpperCase(), i === at && Math.abs(X - X0) < w[at] * 0.4 ? UI_C.accentDk : ink(i === at ? 1 : 0.62), 's', 'center', undefined, undefined, 800, 0.03); x += w[i]; });
  }
  /** a keycap / button cap */
  private key(hi: Hi, x: number, y: number, t: string) { return cap(hi, x, y, t, { kb: true }); }
  /** the line of buttons at the bottom */
  private foot(hi: Hi, l: [string, string][]) { foot(hi, l); }
  private ok() { return pads.used ? 'A' : 'Z'; } private back() { return pads.used ? 'B' : 'X'; }
  private title(hi: Hi, t: string, sub?: string) { heading(hi, 10, 18, t, sub); }
  /** x: where the column starts, from: the number of its first row (a list can stand in two columns) */
  private list(hi: Hi, y0: number, w: number, L: Row[], rowH = 11, big = false, x = 0, from = 0, split = false) {
    const all = this.idx[this.tab] ?? 0, cur = split ? all - from : Math.min(all, L.length - 1), body = this.focus === 'body', Y: number[] = [], P = x + 10; let y = y0;
    L.forEach((r, i) => { if (r.head) { if (i) y += 5; caption(hi, P, y, r.head, w - 18); y += 7.4; } Y.push(y); y += rowH; });
    if (cur >= 0 && cur < L.length) { const gy = glide(`l${this.tab}${x}`, Y[cur], 24); if (body) selRow(hi, x ? x + 3 : -60, gy, x ? w - 3 : w + 60, rowH - 1); else hi.vec(c => { c.fillStyle = ink(0.08); c.fillRect(x ? x + 3 : 0, gy, w - 6, rowH - 1); }); }
    L.forEach((r, i) => {
      const yy = Y[i], on = i === cur && body, col = on ? UI_C.accentDk : UI_C.text, m = yy + (rowH - 1) / 2; let X = P;
      if (r.face) { const im = r.face(), fx = X; hi.vec(c => { c.save(); slant(c, fx - 1, yy + 0.7, rowH - 0.5, rowH - 2.4, 0.2); c.fillStyle = on ? 'rgba(24,10,2,0.3)' : ink(0.1); c.fill(); c.clip(); if (im) c.drawImage(im, fx - 2, yy - 0.4, rowH + 1.5, rowH + 1.5); c.restore(); }); X += rowH + 2; }
      if (r.sign) { signAt(hi, r.sign, X + 2.6, m, 2.7, on ? UI_C.accentDk : UI_C.accent); X += 10; }
      hi.text(X, m - (big ? 4.1 : 3.2), r.label, col, big ? 'n' : 'd', 'left', undefined, (x + w) * 0.62 - (X - P) * 0.5, big ? 800 : 600);
      if (r.pct) { const v = r.pct(); slider(hi, x + w - 60, m, 36, v, on, this.tab + (from + i)); hi.text(x + w - 9, m - 2.6, `${Math.round(v * 100)}`, on ? UI_C.accentDk : ink(0.75), 's', 'right', undefined, undefined, 700); }
      else if (r.value) { const v = r.value(); if (r.adj && (v === 'On' || v === 'Off')) toggle(hi, x + w - 22, m - 2.8, v === 'On', on, this.tab + (from + i)); else { const dim = v === 'Done'; hi.text(x + w - 9, m - 3.2, r.adj && on ? `\u2039  ${v}  \u203A` : v, on ? UI_C.accentDk : v === 'Tracking' ? UI_C.accent : v === 'New' ? UI_C.cyan : dim ? ink(0.4) : ink(0.75), 'd', 'right', undefined, w * 0.5, 600); } }
    });
    return y;
  }
  private drawGame(hi: Hi) {
    const g = this.g, s = g.save, ps = Math.floor(g.flag('playSecs') || 0), x = 118, R = RANKS[rank(g)];
    this.title(hi, 'Daybreak'); this.list(hi, 39, 106, this.rows(), 14.5, true);
    const sv = g.readSave(), just = this.t - this.saved < 4; hi.text(10, 104, just ? 'Saved.' : sv ? 'Last save: ' + g.stamp(sv) : 'Nothing saved yet.', just ? UI_C.green : ink(0.5), 'xs', 'left', undefined, 96, 600);
    // who you are right now
    mannequin(g, hi, x - 1, 18, 52, 108, wornWith(g, null), true);
    const X = x + 56, f = s.party[0], at = Math.max(0, f.xp - xpFor(f.level)), nx = xpNeed(f.level); hi.text(X, 18, f.name, UI_C.text, 'b', 'left', undefined, 62, 900); hi.text(X, 30.6, `Level ${f.level}`, ink(0.62), 's', 'left', undefined, undefined, 700); bar(hi, X, 37.6, LW - 10 - X, 1.4, f.level >= 100 ? 1 : at / nx, UI_C.accent);
    const rows: [string, string, string, string][] = [['cash', 'Money', `$${s.money}`, UI_C.green], ['crown', 'Respect', `${R.name[0]}${R.name.slice(1).toLowerCase()}, ${s.respect || 0}`, R.color], ['crew', 'Crew', `${s.party.length} of 6`, UI_C.text], ['clock', 'Day', `${g.day + 1}, ${String(Math.floor(g.hour)).padStart(2, '0')}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`, UI_C.text], ['play', 'Played', `${Math.floor(ps / 3600)}h ${String(Math.floor(ps / 60) % 60).padStart(2, '0')}m`, UI_C.text], ['pin', 'Place', g.world.def.name, UI_C.text]];
    rows.forEach(([sg, k, v, c], i) => { const y = 43.5 + i * 13.4; signAt(hi, sg, X + 2.6, y + 5, 2.7, c === UI_C.text ? ink(0.45) : c); hi.text(X + 9, y, k, ink(0.5), 'xs', 'left', undefined, undefined, 600); hi.text(X + 9, y + 4.8, v, c, 's', 'left', undefined, LW - 10 - X - 9, 700); });
    const o = String(g.flag('obj') || ''); if (o) { panel(hi, 10, 130, LW - 20, 27, { glow: UI_C.accent, fill: 'rgba(243,238,226,0.045)' }); signAt(hi, 'goal', 17.5, 136, 2.1, UI_C.accent); hi.label(22, 133.8, 'The story so far', UI_C.accent); wrapW(o, LW - 40, 'd', 500).slice(0, 2).forEach((l, i) => hi.text(17, 141 + i * 7.2, l, UI_C.text, 'd', 'left', undefined, undefined, 500)); }
    this.foot(hi, [[this.ok(), 'Choose'], [this.back(), 'Back to the street']]);
  }
  private drawCrew(hi: Hi) {
    const g = this.g, p = g.save.party, r3 = (g as any).r3d, pic = (q: Fighter) => (q === p[0] ? g.faceOf(q.name) || g.faceOf('MARS') : r3?.faceCanvas(q.look && (window as any).LOOKS?.[q.look] || ARCH[q.arch].look, 'crew-' + q.name)) as CanvasImageSource | null, L = this.rows().map((r, i): Row => i < p.length ? { ...r, face: () => pic(p[i]) } : { ...r, sign: r.label === 'Skills' ? 'star' : 'crew' });
    this.title(hi, 'Crew', `${p.length} of 6`); const end = this.list(hi, 38, 108, L, 12);
    // the empty places
    if (p.length < 6 && end < 132) { caption(hi, 10, end + 6, 'Room for more', 90, ink(0.45)); for (let i = 0; i < 6 - p.length; i++) hi.vec(c => { const x = 10 + i * 15.6; slant(c, x, end + 14, 14, 12.5, 0.2); c.fillStyle = ink(0.045); c.fill(); c.strokeStyle = ink(0.16); c.lineWidth = 0.4; c.setLineDash([1.2, 1.2]); c.stroke(); c.setLineDash([]); sign(c, 'person', x + 6.8, end + 20.4, 3.2, ink(0.14)); }); }
    const f: Fighter = p[this.idx.crew ?? 0] || p[0], A = ARCH[f.arch], gs = gearStats(f), x = 120, lead = f === p[0];
    if (lead) mannequin(g, hi, x, 18, 46, 90, wornWith(g, null), true);
    else { const im = pic(f); hi.vec(c => { slab(c, x, 20, 44, 52, UI_C.accent); c.save(); cutRect(c, x, 20, 44, 52, 4); c.clip(); if (im) c.drawImage(im, x - 4, 20.5, 52, 52); c.restore(); c.fillStyle = UI_C.accent; c.fillRect(x, 71, 40, 1); }); }
    const X = x + 50, W = LW - 10 - X; hi.text(X, 18, f.name, UI_C.text, 'b', 'left', undefined, 64, 900); hi.text(X, 30.4, `${A.name[0]}${A.name.slice(1).toLowerCase()}${A.type === 'NORMAL' ? '' : ', ' + A.type.toLowerCase()}`, ink(0.6), 's', 'left', undefined, 64, 600);
    const mx = statOf(f, 'hp'), B: [string, string, number, number, string][] = [['heart', 'Health', f.hp, mx, UI_C.green], ['fist', 'Attack', statOf(f, 'atk') + gs.atk, 160, UI_C.accent], ['shield', 'Defence', statOf(f, 'def') + gs.def, 160, UI_C.cyan], ['bolt', 'Speed', statOf(f, 'spd') + gs.spd, 160, UI_C.gold]];
    B.forEach(([sg, k, v, m, c], i) => { const y = 41 + i * 11.4; signAt(hi, sg, X + 2.2, y + 2.4, 2, c); hi.text(X + 7, y, k, ink(0.66), 'xs', 'left', undefined, undefined, 600); hi.text(LW - 10, y, i ? String(v) : `${Math.ceil(v)}/${m}`, UI_C.text, 'xs', 'right', undefined, undefined, 800); bar(hi, X, y + 6, W, 1.6, glide('cr' + i, v / m, 12), c); });
    { const y = 88, nx = xpNeed(f.level), at = Math.max(0, f.xp - xpFor(f.level)), top = f.level >= 100; hi.text(X, y, `Level ${f.level}`, UI_C.text, 'xs', 'left', undefined, undefined, 800); hi.text(LW - 10, y, top ? 'Max' : `${at}/${nx} XP`, ink(0.6), 'xs', 'right', undefined, undefined, 600); bar(hi, X, y + 6, W, 1.6, top ? 1 : at / nx, UI_C.text); }
    // what he has on: a slot for each piece
    caption(hi, x, 103, 'Gear', LW - 10 - x); const GH: Record<string, string> = { Outfit: 'shirt', Shoes: 'shoe', Extra: 'cap', Glasses: 'shades', Face: 'mask', Skin: 'shirt' }; const S: [string, string | undefined][] = [['Weapon', f.gear?.weapon], ['Outfit', f.gear?.outfit], ['Shoes', f.gear?.shoes], ['Extra', f.gear?.acc], ['Glasses', f.gear?.eyes], ['Face', f.gear?.face], ['Skin', f.gear?.skin]];
    S.forEach(([k, id], i) => { const cx = x + (i % 2) * 56, y = 109.6 + (i >> 1) * 12, nm = id ? GEAR[id].name : k === 'Weapon' ? WEAPONS[gs.weapon].name : 'Empty'; hi.vec(c => { cutRect(c, cx, y, 10.6, 10.6, 2); c.fillStyle = id || k === 'Weapon' ? ink(0.1) : ink(0.04); c.fill(); if (id) drawIcon(c, gearIcon(id), cx + 5.2, y + 5.2, 3.5, gearColor(id)); else if (k === 'Weapon') drawIcon(c, 'fist', cx + 5.2, y + 5.2, 3.3, '#e8bc94'); else { c.globalAlpha = 0.16; drawIcon(c, GH[k], cx + 5.2, y + 5.2, 3.3, '#c8c4ba'); c.globalAlpha = 1; } }); hi.text(cx + 13, y + 0.6, k, ink(0.45), 'xs', 'left', undefined, undefined, 600); hi.text(cx + 13, y + 5.2, nm, id || k === 'Weapon' ? UI_C.text : ink(0.28), 'xs', 'left', undefined, 41, 700); });
    this.foot(hi, [[this.ok(), 'Orders'], [this.back(), 'Back to the street']]);
  }
  private drawJobs(hi: Hi) {
    const g = this.g, L = this.rows(), J = (HOOKS.jobsList ? HOOKS.jobsList(g) : []) as any[], story = !!g.flag('obj'), i = Math.min(this.idx.jobs ?? 0, L.length - 1), done = J.filter(j => j.state === 'done').length, x = 132;
    const all = HOOKS.jobsTotal || J.length; this.title(hi, 'Jobs'); hi.text(118, 20.2, `${done} of ${all} side jobs`, ink(0.6), 's', 'right', undefined, undefined, 600); hi.vec(c => { const n = Math.max(1, all), w = Math.min(7, 70 / n); for (let k = 0; k < n; k++) { slant(c, 118 - (n - k) * w, 27.4, w - 1, 2.4, 0.4); c.fillStyle = k < done ? UI_C.green : ink(0.16); c.fill(); } });
    const max = 11, first = Math.max(0, Math.min(L.length - max, i - 5)), keep = this.idx.jobs; if (L.length > max) { this.idx.jobs = i - first; this.list(hi, 38, 122, L.slice(first, first + max), 11); this.idx.jobs = keep; if (first > 0) hi.text(118, 33, '\u25B2', UI_C.dim, 'xs', 'right'); if (first + max < L.length) hi.text(118, 38 + max * 11, '\u25BC', UI_C.dim, 'xs', 'right'); } else this.list(hi, 38, 122, L, 11);
    if (!L.length) hi.text(10, 42, 'No jobs yet. Talk to people.', UI_C.dim, 'd', 'left', undefined, undefined, 500);
    const j = story && i === 0 ? { title: 'The story', state: 'active', line: String(g.flag('obj')) } : J[i - (story ? 1 : 0)]; if (!j) return;
    const st = j.state === 'done' ? ['Done', UI_C.green, 'check'] : j.state === 'active' ? [this.rows()[i]?.value?.() === 'Tracking' ? 'Tracking' : 'Active', UI_C.accent, 'goal'] : ['New', UI_C.cyan, 'alert'];
    panel(hi, x, 20, LW - x - 10, 132, { fill: 'rgba(243,238,226,0.05)', glow: st[1] }); tag(hi, x + 6, 25, st[0], { bg: st[1], sign: st[2], fg: '#0d1206' }); const T = wrapW(j.title, LW - x - 24, 'm', 900).slice(0, 3); T.forEach((l, k) => hi.text(x + 7, 36 + k * 9, l, UI_C.text, 'm', 'left', undefined, undefined, 900));
    const y = 36 + 9 * T.length + 4, body = j.state === 'done' ? 'Done. Nice work.' : j.state === 'active' ? j.line : `Talk to ${j.where}. A blue marker shows who has work for you.`; hi.vec(c => { c.fillStyle = ink(0.12); c.fillRect(x + 7, y - 1.4, LW - x - 24, 0.4); });
    wrapW(body, LW - x - 24, 'd', 500).slice(0, 11).forEach((l, k) => hi.text(x + 7, y + 2.4 + k * 7.4, l, j.state === 'done' ? UI_C.dim : UI_C.text, 'd', 'left', undefined, undefined, 500));
    this.foot(hi, [[this.ok(), 'Track or stop tracking'], [this.back(), 'Back to the street']]);
  }
  private drawSettings(hi: Hi) {
    const L = this.rows(), k = L.findIndex(r => r.head === 'Play'); this.title(hi, 'Settings'); const y = this.list(hi, 38, 118, L.slice(0, k), 11.6, false, 0, 0, true); this.list(hi, 38, 118, L.slice(k), 11.6, false, 119, k, true);
    if (music.loaded) { caption(hi, 10, y + 7, 'Now playing', 100); wrapW(music.name, 90, 's', 600).slice(0, 2).forEach((l, i) => hi.text(19, y + 14.6 + i * 6.4, l, UI_C.text, 's', 'left', undefined, 90, 600)); signAt(hi, 'note', 13, y + 18, 2.6, UI_C.accent); }
    if (this.gfx !== GFX) hi.text(10, LH - 21.5, `Press ${this.ok()} on Graphics to restart with the new look.`, UI_C.accent, 's', 'left', undefined, undefined, 600);
    this.foot(hi, [[pads.used ? '\u2190 \u2192' : '\u2190 \u2192', 'Change'], [this.ok(), 'Open or switch'], [this.back(), 'Back to the street']]);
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
  private pages(hi: Hi, P: string[]) { let x = 78; P.forEach((t, k) => { const w = Hi.width(t, 's', 800) + 9, X = x, on = k === this.page; if (on) hi.vec(c => { slant(c, X, 19, w, 9); c.fillStyle = ink(0.92); c.fill(); }); hi.text(X + w / 2, 20.7, t, on ? '#0d1013' : C0 + '0.55)', 's', 'center', undefined, undefined, 800); x += w + 1; }); }
  private keyboard(hi: Hi, X = 82, Y0 = 34) {
      const K: [string[], string][][] = [
        [[['Arrows', 'WASD'], 'Walk'], [['Shift', 'B', 'X'], 'Run (hold), dodge (tap)'], [['F'], 'Jump'], [['Y', 'Z', 'Space'], 'Talk, take, open, get in a car'], [['C', 'L'], 'Punch'], [['Tab', 'N'], 'Map (tap Tab)'], [['Tab', 'G'], 'Emotes (hold Tab)'], [['O'], 'Show or hide the objective'], [['I'], 'Items'], [['T'], 'Change shape'], [['Enter', 'Esc'], 'Menu'], [['P', 'M'], 'Depth blur, music']],
        [[['Arrows', 'WASD'], 'Drive where you point'], [['B', 'X'], 'Brake'], [['Y', 'Z'], 'Get out (when slow)'], [['Tab', 'N'], 'Map'], [['O'], 'Show or hide the objective'], [['Enter', 'Esc'], 'Menu']],
        [[['Arrows', 'WASD'], 'Move'], [['C', 'Z'], 'Punch. When the bar is full, C is the special'], [['X', 'B'], 'Dodge, hold to run away'], [['F'], 'Jump. Then C: flying kick'], [['G'], 'Grab. G again: throw'], [['R'], 'Lock on. Q / E: next one'], [['V'], 'Call your crew, or eat'], [['T'], 'Change shape'], [['1', '2'], 'The two tricks of a special weapon']],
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
      { LS: 'Move', RS: 'Click: lock on. Push: next', DP: 'Move', A: 'Jump. Then X: flying kick', B: 'Tap: dodge. Hold: run away', X: 'Punch, special when full', Y: 'Call your crew, or eat', LB: '', LT: 'Special weapon: trick 1. Hold: trick 2', RB: 'Grab, then throw', RT: 'Change shape', SE: '', ST: '' },
      { LS: 'Move', RS: '', DP: 'Move', A: 'Choose', B: 'Back', X: 'Zoom map, switch items', Y: 'Choose', LB: 'Previous section', RB: 'Next section', RT: '', SE: 'Map', ST: 'Close the menu' }], t = T[P];
    const at: Record<string, [number, number]> = { LS: [-25, -7], DP: [-13, 7], RS: [13, 7], A: [25, -1.5], B: [30.5, -7], X: [19.5, -7], Y: [25, -12.5], LB: [-24, -20.5], RB: [24, -20.5], RT: [27, -25], LT: [-27, -25], SE: [-6, -8], ST: [6, -8] };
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
    lab('LT', X - 50, 34, 'right', 'LT', 34); lab('LB', X - 50, 44, 'right', 'LB', 30); lab('LS', X - 50, 72, 'right', 'Left stick', 32); lab('DP', X - 50, 106, 'right', 'D-pad', 32);
    lab('RT', X + 50, 34, 'left', 'RT', 30); lab('RB', X + 50, 50, 'left', 'RB', 30); lab('Y', X + 50, 66, 'left', 'Y', 30); lab('B', X + 50, 86, 'left', 'B', 30); lab('A', X + 50, 108, 'left', 'A', 30);
    lab('X', X + 32, 128, 'center', 'X', 44); lab('RS', X + 4, 142, 'center', 'Right stick', 40); lab('SE', X - 14, 34, 'center', 'Select', 40); lab('ST', X + 22, 34, 'center', 'Start', 30); hi.vec(c => { for (const [k, col] of [['A', '#3aa64a'], ['B', '#d63f34'], ['X', '#2f72d8'], ['Y', '#f0b41c']]) { c.fillStyle = col; c.beginPath(); c.arc(X + at[k][0], Y + at[k][1], 3.1, 0, 7); c.fill(); } }); caps();
  }
}
