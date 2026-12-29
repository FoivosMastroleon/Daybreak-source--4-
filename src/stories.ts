// The missions of the main story in order: what the Jobs menu lists under "Story missions". Nothing here moves the story on; it only reads
// the same flags the scripts set. Every one of these is a gate: the next one doesn't start without it. Everything in story3's JOBS is a favour.
import type { Game } from './game';
import { MISSIONS } from './missions';

type Is = (g: Game) => boolean;
const f = (...k: string[]): Is => g => k.every(q => !!g.flag(q));
/** key of missions.ts, when it has begun, when it's done */
const STEPS: [key: string, title: string, on: Is, done: Is][] = [
  ['call', 'Vincent Calls', () => true, f('metGiorgio')],
  ['laptop', '', f('metGiorgio'), f('laptopDelivered')], ['tools', '', f('laptopDelivered'), f('toolsDelivered')], ['bag', '', f('toolsDelivered'), f('ch1Done')],
  ['ray', '', f('o1Start'), f('o1Done')],
  ['king', '', f('ch2Start'), f('rentAssigned')], ['rent', '', f('rentAssigned'), f('rentDone')], ['wheels', '', f('ch2Wheels'), f('ch2WheelsDone')], ['plant', '', f('rentDone'), f('gunDone')], ['getaway', 'Getting Away', f('gunDone'), f('ch2Done')],
  ['notebook', '', f('o2Start'), f('o2Done')],
  ['panorama', '', f('ch3Start'), f('runnerCaught')], ['petar', '', f('runnerCaught'), f('petarJoined')], ['home', '', f('petarJoined'), f('ch3Done')], ['momcar', '', f('momCar'), f('momCarDone')], ['hat', '', f('o3Start'), f('o3Done')],
  ['bino', '', f('ch4Start'), f('ch4Deal')], ['delivery', '', f('binoCar'), f('binoCarDone')], ['deal', '', f('ch4Deal'), f('ch4Done')], ['otherside', '', f('forestStart'), f('forestDone')],
  ['tail', '', f('ch5Tail'), f('ch5Tailed')], ['turf', '', f('ch5Start'), f('ch5Done')], ['somebody', '', f('o5Start'), g => !!g.flag('o5String') || !!g.flag('o5Need') && (g.save.respect || 0) >= g.flag('o5Need')], ['ten', '', f('o5Start'), f('o5String')],
  ['shopc', '', f('ch6Start'), f('ch6Proof')], ['courier', '', f('ch6Card'), f('ch6CardGot')], ['drive', '', f('ch6Proof'), f('beatMorello')], ['night', '', f('o6Start'), f('o6Done')],
  ['ram', '', f('ch7Ram'), f('ch7Rammed')], ['storm', '', f('ch7Start'), f('ch7Gioni')], ['last', '', f('ch7Gioni'), f('gameDone')],
];
export interface Step { key: string; title: string; state: 'done' | 'active'; line: string }
export const STORY_N = STEPS.length;
/** what's done, and the one that's on now (null between two chapters, when nobody has called yet) */
export function storySteps(g: Game): { now: Step | null; done: Step[]; waiting: boolean } {
  const name = (s: typeof STEPS[0]) => s[1] || MISSIONS.find(m => m.key === s[0])?.title || s[0], D = STEPS.map(s => s[3](g) || !!g.flag('gameDone')); let last = D.lastIndexOf(true); if (g.flag('gameDone')) last = STEPS.length - 1;
  // an old save may have come past a mission that didn't exist yet: whatever lies behind a finished one is finished
  const later = (i: number) => D.slice(i + 1).some((d, k) => d && !['tail', 'courier', 'ram', 'wheels', 'delivery', 'somebody'].includes(STEPS[i + 1 + k][0])), fin = STEPS.map((_, i) => D[i] || (i < last && !STEPS[i][2](g) && later(i)));
  const i = STEPS.findIndex((s, k) => !fin[k] && s[2](g)), done = STEPS.filter((_, k) => fin[k] && k !== i).map(s => ({ key: s[0], title: name(s), state: 'done' as const, line: '' })).reverse(), obj = String(g.flag('obj') || '');
  return { now: i < 0 || g.flag('gameDone') ? null : { key: STEPS[i][0], title: name(STEPS[i]), state: 'active', line: obj }, done, waiting: i < 0 && !g.flag('gameDone') };
}
(window as any).__stories = { storySteps, STEPS };
