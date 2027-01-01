// ENCHANTMENTS: star iron, moonglass and dreamglass hammered into what you wear and what you hit with. Every piece remembers its own.
//   star iron  -> EMBER     hits burn            clothes: you take less damage
//   moonglass  -> FROST     hits slow and freeze  clothes: you're faster, dodges protect longer
//   dreamglass -> VERTIGO   hits make them dizzy, and feed you   clothes: HP comes back, special charges faster
//   all three  -> DAYBREAK  after the story: a little of everything, and every finisher sends out a wave
// Level 3 adds an ability, level 5 a stronger one. After the story it goes on to 10.
import { GEAR, Fighter } from './data';

export type El = 'star' | 'moon' | 'dream' | 'dawn';
export interface Ench { k: El; n: number }
export const EL: Record<El, { name: string; mat: string; color: string; hex: number; what: string }> = {
  star: { name: 'EMBER', mat: 'stariron', color: '#ff8a2a', hex: 0xff7a1a, what: 'Star Iron' }, moon: { name: 'FROST', mat: 'moonglass', color: '#7ad0ff', hex: 0x5abcff, what: 'Moonglass' },
  dream: { name: 'VERTIGO', mat: 'dreamglass', color: '#ff7ae0', hex: 0xff5ad6, what: 'Dreamglass' }, dawn: { name: 'DAYBREAK', mat: '', color: '#ffd23a', hex: 0xffc81a, what: 'one of each' } };
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
/** bare hands can be enchanted too */
export const itemOf = (f: Fighter, slot: string) => (f.gear as any)?.[slot] || (slot === 'weapon' ? 'fists' : '');
export const itemName = (id: string) => id === 'fists' ? 'Bare Hands' : GEAR[id]?.name || id;
export const enchOf = (f: Fighter | undefined, id: string): Ench | null => (f as any)?.ench?.[id] || null;
export const enchName = (e: Ench | null) => e ? `${EL[e.k].name} ${ROMAN[e.n]}` : '';
/** crystals and dollars for the next level */
export const PRICE = [3, 5, 8, 12, 16, 22, 28, 35, 45, 60], CASH = [60, 150, 350, 700, 1200, 2000, 3000, 4500, 6500, 9000];

export interface Power { weapon: Ench | null; dmg: number; burn: number; frost: number; freeze: number; dizzy: number; drink: number; wave: number; taken: number; pace: number; inv: number; meter: number; regen: number; again: boolean; jump: boolean; glow: { w: El | null; wn: number; b: El | null; bn: number } }
/** everything somebody's enchanted things add up to */
export function powerOf(f: Fighter): Power {
  const P: Power = { weapon: null, dmg: 1, burn: 0, frost: 0, freeze: 0, dizzy: 0, drink: 0, wave: 0, taken: 1, pace: 1, inv: 0, meter: 1, regen: 0, again: false, jump: false, glow: { w: null, wn: 0, b: null, bn: 0 } };
  if (!(f as any)?.ench) return P;
  const w = enchOf(f, itemOf(f, 'weapon')); if (w) {
    const n = w.n, h = w.k === 'dawn' ? 0.6 : 1, is = (k: El) => w.k === k || w.k === 'dawn'; P.weapon = w; P.dmg = 1 + 0.05 * n; P.glow.w = w.k; P.glow.wn = n; P.wave = n >= 3 || w.k === 'dawn' ? 1 + (n >= 5 ? 0.5 : 0) + (w.k === 'dawn' ? 0.5 : 0) : 0;
    if (is('star')) P.burn = (0.14 + 0.05 * n) * h; if (is('moon')) { P.frost = (0.25 + 0.05 * n) * h; P.freeze = (0.06 + 0.03 * n) * h; } if (is('dream')) { P.dizzy = (0.06 + 0.03 * n) * h; P.drink = (0.02 + 0.012 * n) * h; }
  }
  let less = 0; for (const s of ['outfit', 'shoes', 'acc', 'head', 'back', 'pants', 'eyes', 'face']) {
    const id = itemOf(f, s), e = id ? enchOf(f, id) : null; if (!e) continue; const h = e.k === 'dawn' ? 0.6 : 1, big = s === 'outfit' ? 1.6 : 1, is = (k: El) => e.k === k || e.k === 'dawn'; if (e.n > P.glow.bn || s === 'outfit') { P.glow.b = e.k; P.glow.bn = Math.max(e.n, s === 'outfit' ? 0 : P.glow.bn); }
    if (is('star')) less += (0.012 + 0.012 * e.n) * h * big; if (is('moon')) { P.pace += (0.006 + 0.006 * e.n) * h * big; P.inv += 0.008 * e.n * h * big; if (s === 'shoes' && e.n >= 3) P.jump = true; } if (is('dream')) { P.regen += (0.0004 + 0.0005 * e.n) * h * big; P.meter += (0.02 + 0.025 * e.n) * h * big; if (s === 'outfit' && e.n >= 3) P.again = true; }
  }
  P.taken = 1 - Math.min(0.45, less); P.pace = Math.min(1.25, P.pace); P.inv = Math.min(0.25, P.inv); P.regen = Math.min(0.012, P.regen); return P;
}
const pc = (v: number) => Math.round(v * 100) + '%';
/** what this would do, in words (id = the piece, slot = where it's worn) */
export function lines(slot: string, k: El, n: number): string[] {
  const f = { gear: { [slot]: slot === 'weapon' ? undefined : 'x' }, ench: { [slot === 'weapon' ? 'fists' : 'x']: { k, n } } } as any, P = powerOf(f), o: string[] = [];
  if (slot === 'weapon') {
    o.push(`+${pc(P.dmg - 1)} damage`); if (P.burn) o.push(`Hits burn for ${pc(P.burn)} more`); if (P.frost) o.push(`Hits slow them, ${pc(P.freeze)} freeze`); if (P.dizzy) o.push(`${pc(P.dizzy)} dizzy, ${pc(P.drink)} back as HP`);
    o.push(n >= 3 || k === 'dawn' ? { star: 'Finisher: a ring of fire', moon: 'Finisher: ice all round', dream: 'Finisher: they fall asleep', dawn: 'Finisher: a wave of daylight' }[k] : 'Level III: a new finisher'); return o;
  }
  if (P.taken < 1) o.push(`You take ${pc(1 - P.taken)} less damage`); if (P.pace > 1) o.push(`${pc(P.pace - 1)} faster, longer dodge`); if (P.regen) o.push(`HP comes back by itself`); if (P.meter > 1) o.push(`Special charges ${pc(P.meter - 1)} faster`);
  if (slot === 'shoes' && (k === 'moon' || k === 'dawn')) o.push(P.jump ? 'Moon jump: further, softer' : 'Level III: moon jump'); if (slot === 'outfit' && (k === 'dream' || k === 'dawn')) o.push(P.again ? 'Once a fight: back on your feet' : 'Level III: back on your feet');
  return o;
}
/** short code for friends online: what glows on you */
export const glowCode = (f: Fighter | undefined) => { if (!f) return ''; const G = powerOf(f).glow; return G.w || G.b ? `${G.w || '-'}${G.wn}.${G.b || '-'}${G.bn}` : ''; };
export function readGlow(s: string | undefined): Power['glow'] | null { const m = /^([a-z]+|-)(\d+)\.([a-z]+|-)(\d+)$/.exec(s || ''); if (!m) return null; const e = (x: string) => (x in EL ? x : null) as El | null; return { w: e(m[1]), wn: +m[2], b: e(m[3]), bn: +m[4] }; }
