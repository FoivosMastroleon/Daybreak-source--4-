// HOW HARD A FIGHT IS, in one place. Nothing here multiplies everything by a number: each kind of person fights his own way, they get
// braver and smarter with your level, and what you wear and carry helps you without making the whole city fall over.
import { ARCH, Fighter, WEAPONS, gearStats, skill, statOf } from './data';
import { powerOf } from './enchant';

export interface Style {
  hp: number; dmg: number;
  /** out of 10 punches he sees coming: how many he blocks, how many he slips */
  block: number; dodge: number;
  /** hits in a row, and how soon he comes again (1 = normal, less = sooner) */
  combo: number; pace: number;
  /** how long he shows it before he hits */
  wind: number;
  /** goes round you when somebody else has you busy */
  flank?: boolean;
}
const TYPE: Record<string, Style> = {
  MUSCLE: { hp: 1.12, dmg: 1.12, block: 0.42, dodge: 0.03, combo: 2, pace: 1.1, wind: 1.1 },              // stands there, hands up, hits like a door
  STREET: { hp: 0.94, dmg: 0.92, block: 0.05, dodge: 0.36, combo: 3, pace: 0.82, wind: 0.95, flank: true },  // never where you punch, and behind you when you look
  BRAINS: { hp: 0.92, dmg: 0.95, block: 0.08, dodge: 0.24, combo: 1, pace: 0.9, wind: 1 },                  // keeps away, throws twice, slips off when you get close
  NORMAL: { hp: 1.05, dmg: 1, block: 0.2, dodge: 0.12, combo: 2, pace: 1, wind: 1 },
};
const OWN: Record<string, Partial<Style>> = {
  cop: { block: 0.58, hp: 1.15 }, junkie: { hp: 0.82, dmg: 0.78, combo: 4, pace: 0.62 }, drunk: { hp: 1.3, dmg: 1.2, block: 0, dodge: 0, combo: 1, pace: 1.15, wind: 1.25 },
  pickpocket: { dodge: 0.46 }, gunman: { dmg: 0.62 }, nek: { block: 0.05, combo: 4, pace: 0.6, hp: 1.1 }, stoner: { block: 0.1, dodge: 0.02, pace: 1.4, hp: 1.25 }, kormaz: { combo: 3 }, petar: { dodge: 0.5, dmg: 0.8 },
};
export const styleOf = (arch: string): Style => ({ ...(TYPE[ARCH[arch]?.type] || TYPE.NORMAL), ...(OWN[arch] || {}) });

/** 0 = the first street kids, 1 = people who have heard about you (level 45 and up) */
export const grit = (lv: number) => Math.max(0, Math.min(1, (lv - 4) / 41));
/** how much more somebody deals than the same person bare-handed */
export function edge(f: Fighter): number {
  const g = gearStats(f), w = WEAPONS[g.weapon] || WEAPONS.fists, A0 = statOf(f, 'atk'), A = A0 + g.atk, D = 2 * 52 * f.level / 100 + 5;
  return Math.max(1, Math.pow(Math.max(1, w.kind === 'gun' || w.kind === 'throw' ? 1 : w.dmg / w.dur / (7 / 0.24)), 0.85) * (A / (A + D)) / (A0 / (A0 + D)) * powerOf(f).dmg * (1 + 0.04 * skill(f, 'power')));
}
/** how much less he feels it */
export function armor(f: Fighter): number { const g = gearStats(f), D0 = statOf(f, 'def'), D = D0 + g.def, A = 2 * 60 * f.level / 100 + 5; return Math.max(1, (A / (A + D0)) / (A / (A + D)) / Math.max(0.3, powerOf(f).taken)); }

export const HARD = ['easy', 'normal', 'hard'] as const;
const LVL = { easy: { hp: 0.72, dmg: 0.7, react: 0.55 }, normal: { hp: 1, dmg: 1, react: 1 }, hard: { hp: 1.2, dmg: 1.22, react: 1.3 } };
export const hardness = (): (typeof HARD)[number] => { try { const v = localStorage.getItem('daybreak-fights') as any; return HARD.includes(v) ? v : 'normal'; } catch { return 'normal'; } };

export interface Tune { grit: number; hp: number; dmg: number; react: number }
/** what this fight is measured by: whoever starts it (online that's the one PC that counts the hits, so everybody gets the same numbers) */
export function tuneFor(f: Fighter): Tune {
  const G = grit(f.level), d = LVL[hardness()];
  return { grit: G, hp: d.hp * Math.pow(edge(f), 0.62), dmg: d.dmg * Math.pow(armor(f), 0.6), react: d.react };   // better things always win you something: about a third of what they add
}
export const PLAIN: Tune = { grit: 0, hp: 1, dmg: 1, react: 1 };
/** health on top of the plain numbers in data.ts: ordinary people, and bosses (whose own `boss` number still says which of them is the tougher) */
export const BODY_HP = (G: number) => 1.52 + 0.4 * G, BOSS_HP = (G: number) => 1.75 + 0.65 * G;
/** no single blow takes more than this share of somebody: a boss can't be deleted, only beaten */
export const MOST = { boss: 0.05, body: 0.42 };
/** more people on our side, more to beat. [players] and what one called crew member adds */
export const TOUGH = [1, 1, 1.9, 2.6], TOUGH_BOSS = [1, 1, 2.1, 3], CREW_ADDS = 0.22;
(window as any).__combat = { styleOf, grit, edge, armor, tuneFor, hardness, BODY_HP, BOSS_HP };
