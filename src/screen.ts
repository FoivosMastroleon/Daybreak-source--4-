// Full screen: in the Windows program through the program, in a browser through the page.
import { desk } from './disk';
const el = document.documentElement;
let on = false;   // the program tells us
desk?.onFull?.(v => { on = v; });
/** the game has the whole window for itself */
export const isFull = () => desk ? true : !!document.fullscreenElement || (window.innerHeight >= screen.height - 1 && window.innerWidth >= screen.width - 1);
export const fullOn = () => desk ? on : isFull();
export const canFull = () => desk ? !!desk.full : !!document.fullscreenEnabled;
export function setFull(v: boolean) { if (desk) { desk.full?.(v); return; } if (v) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* not allowed here */ }); else if (document.fullscreenElement) void document.exitFullscreen(); }
