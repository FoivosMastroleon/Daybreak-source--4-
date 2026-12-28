// What the story leaves lying around: the police tape in front of the kiosk (from the night they find the inspector until
// chapter 3 is over) and the inspector's lunchbox behind a chimney (until you take it). r3d/stage3d.ts draws the list,
// the tape is solid all the way round, and nobody strolls through the crime scene. Same for everybody online: it's all flags.
import { T } from './core';
import type { Game } from './game';
import { HOOKS } from './story';

export const TAPE = { x: 14, y: 18, w: 2, h: 3 }, LUNCH = { x: 41.3, y: 20.75 };
export const taped = (g: Game) => g.save.map === 'xaravgi' && (!!g.flag('ch2Done') || !!g.flag('ch2Tape')) && !g.flag('ch3Done');

HOOKS.dress = (g: Game) => {
  const out: any[] = []; if (!g.world || g.save.map !== 'xaravgi') return out;
  if (taped(g)) out.push({ k: 'tape', x: (TAPE.x + TAPE.w / 2) * T, y: (TAPE.y + TAPE.h / 2) * T, s: 1 });
  if (g.flag('o2Book') && !g.flag('o2Roof') && !g.flag('ch3Start')) { const l = (g.world.def.loot || []).find((q: any) => q.id === 'xaravgi:5') as any; if (l) out.push({ k: 'lunchlock', x: LUNCH.x * T, y: LUNCH.y * T, s: 1.25, h: l.h }); }
  return out;
};

/** called every frame (index.ts asks for the list anyway): keeps the walls of the tape in step with the story */
HOOKS.dressTick = (g: Game) => {
  const w = g.world as any; if (!w) return; const on = taped(g); if (!!w.tapeOn === on) return; w.tapeOn = on;
  w.decor = w.decor.filter((d: any) => !d.tape); w.noGo = null; if (!on) return;
  const x0 = TAPE.x * T + 1, y0 = TAPE.y * T + 1, x1 = (TAPE.x + TAPE.w) * T - 1, y1 = (TAPE.y + TAPE.h) * T - 1, add = (x: number, y: number) => w.decor.push({ x, y, r: 1.2, tape: true });
  for (let x = x0; x <= x1 + 0.1; x += 5) { add(x, y0); add(x, y1); } for (let y = y0; y <= y1 + 0.1; y += 5) { add(x0, y); add(x1, y); }
  w.noGo = new Set<number>(); for (let j = 0; j < TAPE.h; j++) for (let i = 0; i < TAPE.w; i++) w.noGo.add((TAPE.y + j) * w.w + TAPE.x + i);
  // whoever is inside right now steps out to the path
  for (const e of [...w.ents, g.player, g.follower]) if (e && e.id !== 'crimeman' && e.px + 8 > x0 - 4 && e.px + 8 < x1 + 4 && e.py + 8 > y0 - 4 && e.py + 8 < y1 + 4) { e.x = e.fx = TAPE.x + TAPE.w + 1; e.px = e.x * T; e.moving = false; }
};
