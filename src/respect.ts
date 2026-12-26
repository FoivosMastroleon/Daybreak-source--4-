// RESPECT: what the street thinks of you. Six ranks, and each one gives you something for good (as long as you keep it).
// You earn it by winning fights, doing jobs and favours; you lose it by losing fights, getting arrested and robbing the weak.
import { LW, LH, input } from './core';
import { Hi, UI_C, pill, wrapW, panel } from './ui';
import { sfx } from './sfx';
import type { Game } from './game';
import { hasFx } from './data';

export interface Rank { at: number; name: string; perk: string; color: string; short: string }
export const RANKS: Rank[] = [
  { at: 0, name: 'NOBODY', color: '#8a8e9a', short: 'NOTHING YET', perk: 'Nothing. People ask you to move because you\'re standing in front of the ATM.' },
  { at: 10, name: 'KNOWN FACE', color: '#4cc9f0', short: 'SHOPS 10% OFF', perk: '10% off in every shop, kiosk and vending machine (always at least a dollar).' },
  { at: 25, name: 'STREET NAME', color: '#3aa860', short: 'FEWER AMBUSHES', perk: 'Half the ambushes in the weeds, and people you rob hand it over instead of fighting.' },
  { at: 50, name: 'LOCAL LEGEND', color: '#e0a930', short: 'NOBODY SNITCHES', perk: 'Nobody snitches: crimes bring half the heat, and your wanted stars fade 60% faster.' },
  { at: 90, name: 'BOSS OF THE BLOCK', color: '#e07a30', short: 'CREW HITS 15% HARDER', perk: 'You and your crew hit 15% harder, and beaten rivals join you without a beer.' },
  { at: 150, name: 'KING OF DAYBREAK', color: '#d8483a', short: 'DAILY TRIBUTE + BACKUP', perk: '20% off everywhere, $40 from the shops every morning, and a local jumps in to help in every fight.' },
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
    hi.vec(c => { const gr = c.createLinearGradient(0, 0, 0, LH); gr.addColorStop(0, '#0d1013'); gr.addColorStop(1, '#0d1013'); c.fillStyle = gr; c.fillRect(0, 0, LW, LH); });
    // where you are
    pill(hi, 8, 18, Hi.width(R.name, 's', 900) + 12, 11, R.color); hi.text(14, 20.4, R.name, '#10121a', 's', 'left', undefined, undefined, 900);
    hi.text(LW - 8, 20, N ? `${r} / ${N.at}` : `${r}`, UI_C.text, 's', 'right', undefined, undefined, 800);
    const f = N ? (r - R.at) / (N.at - R.at) : 1; hi.vec(c => { c.fillStyle = 'rgba(255,255,255,0.1)'; c.beginPath(); c.rect(8, 32, LW - 16, 3); c.fill(); c.fillStyle = N ? N.color : R.color; c.beginPath(); c.roundRect(8, 32, Math.max(4, (LW - 16) * f * Math.min(1, this.t * 2.5)), 3, 0); c.fill(); });
    // the ladder
    let Y = 41; RANKS.slice(1).forEach((q, i) => {
      const y = Y; // (drawn later: keep this row's own position)
      const on = k >= i + 1, nx = k === i, ls = wrapW(q.perk, LW - 96, 'xs', 600), h = Math.max(15, 7 + ls.length * 6.4);
      panel(hi, 8, y, LW - 16, h, { r: 4, fill: on ? 'rgba(255,255,255,0.09)' : nx ? 'rgba(255,122,31,0.08)' : 'rgba(255,255,255,0.03)' });
      hi.vec(c => { c.fillStyle = q.color; c.globalAlpha = on ? 1 : 0.35; c.beginPath(); c.rect(8, y, 1.4, h); c.fill(); c.globalAlpha = 1; });
      hi.text(14, y + 3, q.name, on ? q.color : 'rgba(255,255,255,0.5)', 'xs', 'left', undefined, undefined, 900); hi.text(14, y + 9, on ? 'YOURS' : `at ${q.at}`, on ? '#4ade80' : 'rgba(255,255,255,0.35)', 'xs', 'left', undefined, undefined, 700);
      ls.forEach((l, j) => hi.text(82, y + 3.4 + j * 6.4, l, on ? 'rgba(240,242,250,0.95)' : 'rgba(240,242,250,0.45)', 'xs', 'left', undefined, undefined, 600)); Y += h + 2.5;
    });
    hi.text(8, LH - 15, '+  win fights (+1, rivals +3), jobs, favors, a Stogie on a bench', '#4ade80', 'xs', 'left', undefined, undefined, 700);
    hi.text(8, LH - 8, '−  lose a fight (-2), get arrested (-5), rob an old man (-3)', '#ff7a6a', 'xs', 'left', undefined, undefined, 700);
  }
}
void sfx;
