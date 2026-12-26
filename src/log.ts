// The log: what went wrong and what happened around it. In the Windows program it goes to logs/daybreak.log (app/main.cjs);
// in a browser the last lines stay in the page and go into the error report.
import { desk } from './disk';

const ring: string[] = [];
export function glog(line: string) {
  const t = new Date().toISOString().slice(11, 19), s = String(line).slice(0, 4000);
  ring.push(t + '  ' + s); if (ring.length > 120) ring.shift();
  try { desk?.log?.(s); } catch { /* never stop the game for a log */ }
}
/** the last lines, for the error report */
export const recent = (n = 40) => ring.slice(-n).join('\n');
export const openLogs = () => desk?.logs?.();
export const hasLogFile = () => !!desk?.logs;
(window as any).__log = { glog, recent };
