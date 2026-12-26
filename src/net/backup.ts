// Everything this PC knows about you, in one file: to move to another PC or into the Windows program, or just to keep a copy.
import { disk } from '../disk';
import { Store } from './store';
import { newer } from './campaign';
import { SAVE_KEY } from '../game';

const MINE = /^(daybreak-|xaravgi-save)/;
export function collect() { const d: Record<string, string> = {}; for (const k of disk.keys()) if (MINE.test(k)) { const v = disk.get(k); if (v !== null) d[k] = v; } return JSON.stringify({ daybreak: 'saves', at: new Date().toISOString(), d }); }
/** bring a file in. Nothing newer that's already here is overwritten, and nothing is replaced without asking. Returns what to tell the player */
export function restore(text: string, ask: (q: string) => boolean): string {
  let j: any; try { j = JSON.parse(text); } catch { return 'That isn\'t a Daybreak file.'; }
  if (j?.kty && j.d && j.x) j = { daybreak: 'saves', d: { 'daybreak-key': JSON.stringify(j) } };   // the older "daybreak-key.json"
  const d = j?.daybreak === 'saves' && j.d && typeof j.d === 'object' ? j.d as Record<string, string> : null; if (!d) return 'That isn\'t a Daybreak file.'; const has = (k: string) => typeof d[k] === 'string';
  try {
    const key = disk.get('daybreak-key'), camps = (l: string | null): any[] => { try { return JSON.parse(l || '[]'); } catch { return []; } };
    if (has('daybreak-key') && key !== d['daybreak-key']) {
      if (key && camps(disk.get('daybreak-co-list')).length && !ask('There are online campaigns on this PC that belong to a different player key. If you bring in this file, you become the player in the file, and you can\'t continue those any more. Go on?')) return 'Nothing was changed.';
      disk.set('daybreak-key', d['daybreak-key']);
    }
    for (const k of ['daybreak-name', 'daybreak-face']) if (has(k)) disk.set(k, d[k]);
    let n = 0; const list = camps(disk.get('daybreak-co-list')); for (const r of camps(d['daybreak-co-list'] ?? null)) {
      if (typeof r?.id !== 'string') continue; const theirs = new Store({ get: k => d[k] ?? null, set: () => {} }, r.id).load(); if (!theirs) continue; const st = new Store(disk, r.id), mine = st.load();
      if (!mine || newer(theirs.camp, mine.camp) > 0) st.save({ camp: theirs.camp, voted: Math.max(theirs.voted, mine?.voted || 0) }); if (!list.some(q => q.id === r.id)) list.push(r); n++;
    }
    disk.set('daybreak-co-list', JSON.stringify(list.sort((a, b) => (b.at || 0) - (a.at || 0)))); let solo = '';
    if (has(SAVE_KEY) && disk.get(SAVE_KEY) !== d[SAVE_KEY] && (!disk.get(SAVE_KEY) || ask('There is already a one-player game on this PC. Replace it with the one in the file?'))) { disk.set(SAVE_KEY, d[SAVE_KEY]); solo = ' Your one-player game too.'; }
    return n ? `Done: ${n} campaign${n > 1 ? 's' : ''}.${solo}` : solo ? 'Done: your one-player game.' : 'Done. You are that player now.';
  } catch { return 'This PC wouldn\'t save it. Is the disk full?'; }
}
