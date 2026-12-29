// Full screen: in the Windows program through the program, in a browser through the page.
import { desk, disk } from './disk';
const el = document.documentElement;
let on = false;   // the program tells us
desk?.onFull?.(v => { on = v; });
/** the game has the whole window for itself */
export const isFull = () => desk ? true : !!document.fullscreenElement || (window.innerHeight >= screen.height - 1 && window.innerWidth >= screen.width - 1);
export const fullOn = () => desk ? on : isFull();
export const canFull = () => desk ? !!desk.full : !!document.fullscreenEnabled;
export function setFull(v: boolean) { if (desk) { desk.full?.(v); return; } if (v) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* not allowed here */ }); else if (document.fullscreenElement) void document.exitFullscreen(); }

// ---- a restart that comes back to the same moment. In a browser the page loads again. The Windows program has a command for it (app/main.cjs); one from
// before 8.7 blocks every page load, so there the game closes, and finds this note the next time it is opened
const NOTE = 'daybreak-resume';
export const canReopen = () => !desk || !!desk.restart;
/** never comes back if it worked; true = still here seconds later */
export async function reopen(time: number): Promise<boolean> {
  try { disk.set(NOTE, JSON.stringify({ time, at: Date.now() })); } catch { return true; }
  if (desk?.restart) desk.restart(); else if (desk) { (window as any).__going = true; desk.quit(); } else location.reload();
  await new Promise(r => setTimeout(r, 6000)); disk.del(NOTE); (window as any).__going = false; return true;
}
/** started by a restart? Only once, only for the save it was written for, and only the same day */
export function comeBack(time?: number): boolean {
  try { const s = disk.get(NOTE); if (!s) return false; disk.del(NOTE); const n = JSON.parse(s); return time !== undefined && n.time === time && Date.now() - n.at < 864e5; } catch { return false; }
}
