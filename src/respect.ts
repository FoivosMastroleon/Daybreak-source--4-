// RESPECT: what the street thinks of you. Six ranks, and each one gives you something for good (as long as you keep it).
// You earn it by winning fights, doing jobs and favours; you lose it by losing fights, getting arrested and robbing the weak.
import { LW, LH, input, pads } from './core';
import { Hi, UI_C, panel, bar, wrapW } from './ui';
import { ink, backdrop, heading, foot, sign, signAt, tag } from './kit';
import { sfx } from './sfx';
import type { Game } from './game';
import { hasFx } from './data';

export interface Rank { at: number; name: string; perk: string; color: string; short: string }
export const RANKS: Rank[] = [
  { at: 0, name: 'NOBODY', color: '#8a8e9a', short: 'NOTHING YET', perk: 'Nothing. People ask you to move because you\'re standing in front of the ATM.' },
  { at: 10, name: 'KNOWN FACE', color: '#4cc9f0', short: 'SHOPS 10% OFF', perk: '10% off in every shop, kiosk and vending machine (always at least a dollar).' },
  { at: 25, name: 'STREET NAME', color: '#3aa860', short: 'FEWER AMBUSHES', perk: 'Half the ambushes in the weeds, and people you rob hand it over instead of fighting.' },
  { at: 50, name: 'LOCAL LEGEND', color: '#e0a930', short: 'NOBODY SNITCHES', perk: 'Nobody snitches: crimes bring half the heat, and your wanted stars fade 60% faster.' },
  { at: 90, name: 'BOSS OF THE BLOCK', color: '#e07a30', short: 'CREW HITS 15% HARDER', perk: 'You and your crew hit 15% harder, beaten rivals join you without a beer, and you can call two of them into the same fight.' },
  { at: 150, name: 'KING OF DAYBREAK', color: '#d8483a', short: 'TRIBUTE + THREE CREW AT ONCE', perk: '20% off everywhere, $40 from the shops every morning, and your word is enough: you can call three of your crew into the same fight. Nobody comes unless you say so.' },
];
export const rank = (g: Game) => { const r = g.save.respect || 0; let k = 0; RANKS.forEach((q, i) => { if (r >= q.at) k = i; }); return k; };
/** what something costs you: friends of the street pay less */
export const cost = (g: Game, p: number) => { const k = rank(g), c = hasFx(g.save.party?.[0], 'charm') ? 0.9 : 1; return k < 1 && c === 1 ? p : Math.max(1, Math.floor(p * c * (k >= 5 ? 0.8 : k < 1 ? 1 : 0.9))); };
export function lose(g: Game, n: number, why: string) { const b = g.save.respect || 0; g.save.respect = Math.max(0, b - n); if (b > g.save.respect) g.ui.toast(`RESPECT -${b - g.save.respect}: ${why}`); }

let last = -1, lastG: any = null, day = -1;
/** new ranks and the morning envelope (called every frame from game.ts) */
export function respectTick(g: Game) {
  const k = rank(g);
  if (lastG !== g.save) { lastG = g.save; last = k; day = g.day; }   // new game or a loaded save: no fanfare
  if (k !== last) {
    if (k > last) { g.ui.chapter('RESPECT: NEW RANK', RANKS[k].name); g.ui.toast(RANKS[k].short); } else g.ui.toast(`YOU'RE BACK TO ${RANKS[k].name}`);
    last = k;
  }
  if (g.day !== day) { day = g.day; if (k >= 5 && g.flag('tribute') !== day) { g.set('tribute', day); g.addMoney(40); g.ui.bark('Honey Bob', 'An envelope for you, honey. From all the shops. Don\'t count it here.'); } }
}

/** the RESPECT page of the menu */
export class RespectView {
  done: (() => void) | null = null; t = 0;
  constructor(public g: Game) {}
  open(): Promise<void> { return new Promise(r => { this.done = r; }); }
  update(dt: number) { this.t += dt; if (this.done && this.t > 0.15 && (input.hit('a') || input.hit('b') || input.hit('start'))) { const d = this.done; this.done = null; d(); } }
  render(hi: Hi) {
    const g = this.g, r = g.save.respect || 0, k = rank(g), R = RANKS[k], N = RANKS[k + 1];
    if (!g.pause) backdrop(hi); const cs = (t: string) => t[0] + t.slice(1).toLowerCase();
    // where you are, and how far the next name is
    heading(hi, 10, 18, 'Respect'); signAt(hi, 'crown', LW - 14, 23.4, 4.2, R.color); hi.text(LW - 22, 17.6, cs(R.name), R.color, 'm', 'right', undefined, undefined, 900); hi.text(LW - 22, 27.4, N ? `${r} of ${N.at} for ${cs(N.name)}` : `${r}, the top`, ink(0.6), 'xs', 'right', undefined, undefined, 600);
    const f = N ? (r - R.at) / (N.at - R.at) : 1; bar(hi, 10, 34, LW - 20, 2.2, Math.max(0, Math.min(1, f * Math.min(1, this.t * 2.5))), N ? N.color : R.color);
    // the ladder
    let Y = 39.6; RANKS.slice(1).forEach((q, i) => {
      const y = Y, on = k >= i + 1, nx = k === i, ls = wrapW(q.perk, LW - 110, 's', 500), h = Math.max(16, 4.6 + ls.length * 6.6), a = Math.max(0, Math.min(1, this.t * 5 - i * 0.35)), x = 10 + (1 - a) * 6;
      panel(hi, x, y, LW - 20, h, { fill: on ? ink(0.075) : nx ? 'rgba(255,122,31,0.1)' : ink(0.03), glow: on ? q.color : nx ? UI_C.accent : ink(0.14) });
      hi.vec(c => { if (on) { c.globalAlpha = 0.16; c.fillStyle = q.color; c.beginPath(); c.arc(x + 11, y + h / 2, 5.4, 0, 7); c.fill(); c.globalAlpha = 1; } sign(c, on ? 'crown' : 'lock', x + 11, y + h / 2, on ? 3.4 : 2.9, on ? q.color : nx ? UI_C.accent : ink(0.3)); });
      hi.text(x + 20, y + h / 2 - 6.6, cs(q.name), on ? UI_C.text : nx ? UI_C.text : ink(0.5), 'd', 'left', undefined, undefined, 800); hi.text(x + 20, y + h / 2 + 0.9, on ? 'Yours' : `At ${q.at}`, on ? q.color : nx ? UI_C.accent : ink(0.36), 'xs', 'left', undefined, undefined, 700);
      ls.forEach((l, j) => hi.text(90, y + h / 2 - ls.length * 3.3 + 0.2 + j * 6.6, l, on ? UI_C.text : ink(nx ? 0.75 : 0.45), 's', 'left', undefined, undefined, 500)); Y += h + 1.8;
    });
    const wy = LH - 22.4; tag(hi, 10, wy, 'Goes up', { bg: 'rgba(169,210,92,0.17)', fg: UI_C.green, h: 7 }); hi.text(46, wy + 0.6, 'fights +1, rivals +3, jobs, favors, a Stogie on a bench', ink(0.7), 'xs', 'left', undefined, undefined, 600);
    tag(hi, 10, wy - 8.2, 'Goes down', { bg: 'rgba(224,82,62,0.2)', fg: '#ff8a76', h: 7 }); hi.text(46, wy - 7.6, 'losing a fight -2, getting arrested -5, robbing an old man -3', ink(0.7), 'xs', 'left', undefined, undefined, 600);
    foot(hi, [[pads.used ? 'B' : 'X', 'Back to the street']]);
  }
}
void sfx;
