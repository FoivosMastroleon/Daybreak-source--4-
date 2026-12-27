// LEVELS, 1 to 100.
// - You: XP from every fight and every finished job. A level takes about two fair rivals at the start and nine or ten near the top;
//   every fifth level gives a skill point (SKILLS in data.ts).
// - Everybody else goes by the leader. Rivals keep a little of their own rank (a street kid stays a bit below you, a boss a bit
//   above), but nobody is ever further away than a few levels. The crew is never more than two levels behind you.
// - Damage and health grow at the same speed, so a fair fight feels the same at any level.
import { ARCH, Fighter, MAX_LEVEL, statOf, xpFor, xpNeed } from './data';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** the level everything is measured by: the leader of the crew, or the strongest in it */
export const crewLevel = (party: Fighter[]) => party.reduce((m, f) => Math.max(m, f.level), 1);
/** the level a rival really has when he fights somebody of level L */
export function foeLevel(arch: string, lv: number, L: number): number {
  const b = ARCH[arch]?.boss || 0;
  return Math.round(clamp(b >= 2 ? clamp(lv, L + 1, L + 3) : b ? clamp(lv, L, L + 2) : clamp(lv, L - 3, L < 12 ? L : L + 2), 2, MAX_LEVEL));
}
/** how much health one of a gang of n has: three at once are each easier than one alone */
export const gangK = (n: number) => [1, 1, 0.82, 0.7, 0.62][Math.min(4, Math.max(0, n))] ?? 0.62;
/** saves from before level 100 counted XP differently: same level, same way along to the next one */
export function fixXp(f: Fighter) {
  if (f.xv === 2) return; const l = clamp(Math.round(f.level || 1), 1, MAX_LEVEL), a = l ** 3, b = (l + 1) ** 3, k = clamp(((f.xp || a) - a) / (b - a), 0, 0.99); f.level = l; f.xp = Math.round(xpFor(l) + k * xpNeed(l)); f.xv = 2;
}
/** one level up if there's enough XP for it */
export function levelUp(f: Fighter): boolean {
  if (f.level >= MAX_LEVEL || f.xp < xpFor(f.level + 1)) return false; const was = statOf(f, 'hp'); f.level++; f.hp += statOf(f, 'hp') - was; return true;
}
/** the crew keeps up with the leader. Returns who grew */
export function syncCrew(party: Fighter[]): Fighter[] {
  const L = crewLevel(party), out: Fighter[] = [];
  for (const f of party) { fixXp(f); if (f.level < L - 2) { const k = f.hp / Math.max(1, statOf(f, 'hp')); f.level = L - 2; f.xp = Math.max(f.xp, xpFor(f.level)); f.hp = Math.round(statOf(f, 'hp') * k); out.push(f); } }
  return out;
}
(window as any).__levels = { foeLevel, gangK, syncCrew, levelUp, crewLevel };
