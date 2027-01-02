import { bindKeyboard, padButton, pads, input } from './core';
import { Game } from './game';
import { W as emo } from './emotes';
import { mineToo } from './songs';
import { music } from './audio';
import { Lobby, BUILD } from './net/lobby';
import { desk } from './disk';
import { glog, recent } from './log';
import { canFull, fullOn, setFull } from './screen';
import './story2';
import './story3'; // chapters 2–7
import './stoner';
import './casagrande';
import './arman';
import './giorgaras';
import './buruxi';
import './badtrip';
import './flight';
import './seat';
import './schedule';
import './plans';
import './neighbours';
import './otherside';
import './between';
import './forms';
import './mountain';
import './city';
import './sewers';
import './rasta';
import './trance';
import './outback';
import './surprises';
import './party';
import './radio';
import './skate';
import './wear';
import './arcane';
import './uses';
import './tips';
import './dressing';
import './stage';
import './dev';

bindKeyboard();
const cv = document.getElementById('screen') as HTMLCanvasElement;
cv.addEventListener('pointerdown', () => cv.focus());
// the mouse wheel moves through every list of the menu, like up and down
let roll = 0, rollT = 0; addEventListener('wheel', e => { const g = (window as any).game; if (!g || !(g.pause || g.ui?.choice || (window as any).__shopOpen)) return; e.preventDefault(); if (e.timeStamp - rollT > 300) roll = 0; rollT = e.timeStamp; roll += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 200 : e.deltaY;
  if (Math.abs(roll) < 40) return; const k = roll > 0 ? 'down' : 'up'; roll = 0; input.down(k, 'roll'); input.up(k, 'roll'); }, { passive: false });

// on-screen controls (phones / tablets)
document.querySelectorAll<HTMLElement>('[data-k]').forEach(el => {
  const k = el.dataset.k!;
  const on = (e: Event) => { e.preventDefault(); padButton(k, true, 'touch'); el.classList.add('on'); };
  const off = (e: Event) => { e.preventDefault(); padButton(k, false, 'touch'); el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
});

// music: the player's own song file. Browsers only start audio after an interaction.
const unlock = () => music.unlock();
(window as any).music = music;
addEventListener('keydown', unlock, true); addEventListener('pointerdown', unlock, true);
const pick = document.getElementById('musicFile') as HTMLInputElement | null;
const say = (t: string) => (window as any).game?.ui?.toast(t);
const folder = document.getElementById('musicFolder') as HTMLInputElement | null;
const added = (n: number) => (mineToo(), say)(n ? `ADDED ${n} SONG${n > 1 ? 'S' : ''}  ·  ${music.tracks.length} IN PLAYLIST` : 'NO SONGS FOUND THERE');
for (const inp of [pick, folder]) inp?.addEventListener('change', () => { const fs = Array.from(inp.files || []); if (fs.length) added(music.addFiles(fs)); inp.value = ''; });
(window as any).pickMusic = (dir = false) => { music.unlock(); (dir ? folder : pick)?.click(); };
for (const id of ['musicBtn2']) document.getElementById(id)?.addEventListener('click', e => { e.preventDefault(); music.unlock(); pick?.click(); });
addEventListener('keydown', e => { if (e.code !== 'KeyM' || e.repeat) return; const t = performance.now(); let other = false; const see = (q: KeyboardEvent) => { if (q.code !== 'KeyM') other = true; }; addEventListener('keydown', see, true); setTimeout(() => { removeEventListener('keydown', see, true); if (other && performance.now() - t < 900) return; if (!music.loaded) pick?.click(); else say(music.toggle() ? 'MUSIC ON' : 'MUSIC OFF'); }, 330); });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); const fs = Array.from(e.dataTransfer?.files || []); if (fs.length) added(music.addFiles(fs)); });

{ const F = (document as any).fonts; if (F?.load) Promise.all(['500 16px "PM Text"', '600 16px "PM Text"', '700 16px "PM Text"', '700 16px "PM Sign"', 'italic 800 16px "PM Sign"'].map(f => F.load(f))).catch(() => 0).finally(start); else start(); }
function start() {
  const game = new Game(cv);
  pads.wheel = () => emo.on; pads.ctx = () => game.ui.active || game.cine || emo.on || game.scene === 'title' || game.hiding ? 'ui' : game.scene === 'brawl' ? 'fight' : game.busy ? 'ui' : game.drive || game.riding ? 'drive' : 'foot';
  (window as any).game = game; (window as any).__input = input; (window as any).__pads = pads;
  game.online = location.protocol === 'file:' && typeof RTCPeerConnection !== 'undefined' && !!globalThis.crypto?.subtle; (window as any).__lobby = new Lobby(game);
  // a hidden window gets no frames, but the others still need this PC: a small worker keeps the game going without drawing it
  let beat: Worker | null = null; setInterval(() => { if (game.coop && !beat) try { beat = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)']))); beat.onmessage = () => { if (document.hidden && game.coop && !(window as any).__pause) { game.blind = true; game.frame(performance.now()); game.blind = false; } }; } catch { /* then it pauses while hidden */ } else if (!game.coop && beat) { beat.terminate(); beat = null; } }, 1000);
  // the Windows program asks before it closes (app/main.cjs): friends get the game handed over, a one-player game may want saving
  if (desk) { document.body.classList.add('desk'); (window as any).__save = () => game.persist(); (window as any).__leaving = async () => { if ((window as any).__going) return 'go'; if (game.coop) { game.coop.close(); await new Promise(r => setTimeout(r, 650)); return 'go'; } return game.scene === 'title' ? 'go' : game.scene !== 'world' || game.busy && !game.pause || game.cine ? 'busy' : 'ask'; }; }
  if (!desk && canFull()) { addEventListener('keydown', e => { if (e.key === 'Enter' && e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) setFull(!fullOn()); } }, true); }
  addEventListener('pagehide', () => game.coop?.close(true));
  // keep progress across live page updates
  const hot = (window as any).claude?.hot;
  try {
    hot?.snapshot?.(() => (game.scene === 'world' && !game.busy ? { save: JSON.parse(JSON.stringify({ ...game.save, x: game.player.x, y: game.player.y, dir: game.player.dir })) } : {}));
    hot?.ready?.((d: any) => { if (d?.save) game.resume(d.save); });
  } catch { /* not running inside claude.ai */ }
  // one mistake somewhere must not freeze the whole game: it goes on with the next frame, and says what happened
  const seen = new Map<string, number>(); let row = 0; const box = document.getElementById('oops')!, rep = () => `Daybreak ${BUILD}, ${game.coop ? (game.coop.host ? 'online, host' : 'online, guest') : 'alone'}, ${game.save?.map}, ${game.scene}\n` + [...seen].map(([k, n]) => `${n}x ${k}`).join('\n\n').slice(0, 4000) + '\n\nLast lines of the log:\n' + recent(30);
  const oops = (e: any) => { const k = String(e?.stack || e).split('\n').slice(0, 7).join('\n').replace(/file:\S*\/|https?:\S*\//g, ''); seen.set(k, (seen.get(k) || 0) + 1); { const n = seen.get(k)!; if (n === 1 || n === 10 || n === 100 || n % 1000 === 0) glog(`!! error (${n}x) in ${game.save?.map}, ${game.scene}${game.coop ? game.coop.host ? ', online host' : ', online guest' : ''}: ${k}`); } if (seen.size <= 8 && seen.get(k) === 1) { console.error(e); box.hidden = false; } };
  document.getElementById('oopsCopy')!.onclick = async e => { const b = e.target as HTMLElement; try { await navigator.clipboard.writeText(rep()); b.textContent = 'Copied'; } catch { prompt('Copy this:', rep()); } setTimeout(() => { box.hidden = true; b.textContent = 'Copy report'; }, 1200); (document.getElementById('screen') as HTMLElement)?.focus(); };
  document.getElementById('oopsNo')!.onclick = () => { box.hidden = true; }; (window as any).__oops = oops;
  addEventListener('error', e => { if (e.error) oops(e.error); else glog('!! page error: ' + (e.message || 'unknown')); });
  addEventListener('unhandledrejection', e => oops(e.reason || 'a promise failed'));
  // freezes: a frame that comes seconds after the one before (while the window is visible) is written down, and so is the memory now and then
  let lastT = 0, memT = 0; const mem = () => { const m = (performance as any).memory; return m ? Math.round(m.usedJSHeapSize / 1e6) + ' MB' : '?'; };
  glog(`game ${BUILD} ready, ${navigator.userAgent.replace(/.*(Chrome\/[\d.]+).*/, '$1')}, memory ${mem()}`);
  let boot = document.getElementById('boot'), shown = 0;
  const loop = (t: number) => { requestAnimationFrame(loop); if (lastT && t > 15000 && t - lastT > 2500 && !document.hidden) glog(`!! the game stood still for ${((t - lastT) / 1000).toFixed(1)} s in ${game.save?.map}, ${game.scene}${game.coop ? ', online' : ''} (memory ${mem()})`); lastT = t; if (t - memT > 300000) { memT = t; glog(`memory ${mem()}, ${game.save?.map}, ${game.scene}`); } if ((window as any).__pause) return; try { game.frame(t); row = 0; if (boot && ++shown > 2) { const b = boot; boot = null; b.classList.add('gone'); setTimeout(() => b.remove(), 600); } } catch (e) { oops(e); if (++row > 40) { row = 0; game.rescue(); } } };   // __pause: tests step the game themselves
  requestAnimationFrame(loop);
}
