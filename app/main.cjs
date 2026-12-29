// Daybreak as a Windows program: the same page as Daybreak.html in a window of its own, with the saves in real files.
const { app, BrowserWindow, Menu, dialog, ipcMain, shell, session, powerSaveBlocker, screen, net } = require('electron');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), { Files } = require('./files.cjs'), { Updater, places } = require('./update.cjs'), { spawn } = require('child_process');

app.setName('Daybreak'); if (process.env.DAYBREAK_HOME) app.setPath('userData', process.env.DAYBREAK_HOME);   // (tests: several players on one PC)
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('disable-component-update'); app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');   // friends in the same house find each other directly

const when = f => { try { const h = fs.openSync(f, 'r'), b = Buffer.alloc(4096); fs.readSync(h, b, 0, 4096, 0); fs.closeSync(h); const m = /<meta name="daybreak" content="(\d+)">/.exec(b.toString('latin1')); return m ? +m[1] : 0; } catch { return -1; } };   // when a page was built; 0 = not one of ours
const label = f => { try { return /<meta name="version" content="([\d.]+)">/.exec(fs.readFileSync(f, 'latin1').slice(0, 4096))?.[1] || ''; } catch { return ''; } };
/** an update is one file: a newer Daybreak.html in the program's own folder, or next to the .exe, is used instead of the one inside */
function page() {
  const inside = path.join(__dirname, 'Daybreak.html');
  let best = inside, t = when(inside); for (const d of new Set([app.getPath('userData'), process.env.PORTABLE_EXECUTABLE_DIR, path.dirname(app.getPath('exe'))])) { if (!d) continue; const f = path.join(d, 'Daybreak.html'), w = when(f); if (w > t) { best = f; t = w; } } return best;
}
function run() {
  const home = app.getPath('userData'), saves = path.join(home, 'saves'), look = path.join(home, 'window.json'); let win = null, files = null, bye = false, small = null;
  let repo = ''; try { repo = JSON.parse(fs.readFileSync(path.join(__dirname, 'updates.json'), 'utf8')).repo; } catch { /* no updates by itself then */ }
  const test = process.env.DAYBREAK_UPDATES, up = new Updater({ bases: /^http:\/\/127\.0\.0\.1:\d+\/$/.test(test || '') ? [test] : places(repo), home, when, version: app.getVersion(), fetch: (u, o) => net.fetch(u, o) });
  app.on('second-instance', () => { const w = win || small; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.on('window-all-closed', () => app.quit());
  const mine = e => !!win && e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame;
  // the log file: what went wrong, for whoever has to find out why (logs/daybreak.log next to the saves; the one before is daybreak.old.log)
  const logs = path.join(home, 'logs'), logF = path.join(logs, 'daybreak.log'); let logN = 0, logT = 0;
  const log = line => { try { const now = Date.now(); if (now - logT > 1000) { logT = now; logN = 0; } if (++logN > 60) return; fs.mkdirSync(logs, { recursive: true }); try { if (fs.statSync(logF).size > 2e6) fs.renameSync(logF, path.join(logs, 'daybreak.old.log')); } catch { /* new file */ } fs.appendFileSync(logF, new Date().toISOString() + '  ' + String(line).replace(/\r?\n/g, '\n    ').slice(0, 4000) + '\n'); } catch { /* a log must never stop the game */ } };
  log(`---- Daybreak ${app.getVersion()} starts (Electron ${process.versions.electron}, ${process.platform} ${require('os').release()}, ${Math.round(require('os').totalmem() / 1e9)} GB)`);
  ipcMain.on('log', (e, line) => { if (mine(e)) log(String(line)); });
  ipcMain.on('logs', e => { if (mine(e)) { try { fs.mkdirSync(logs, { recursive: true }); } catch { /* */ } void shell.openPath(logs); } });
  app.on('child-process-gone', (_, d) => log(`!! ${d.type} process gone: ${d.reason} (exit ${d.exitCode})${d.name ? ' ' + d.name : ''}`));
  process.on('uncaughtException', x => log('!! program error: ' + (x && x.stack || x)));
  ipcMain.on('disk', (e, what, ...a) => { try { if (!mine(e) || !['get', 'set', 'del', 'keys'].includes(what)) throw new Error('no'); e.returnValue = { value: files[what](...a.map(String)) ?? null }; } catch (x) { e.returnValue = { error: String(x.message || x) }; } });
  ipcMain.on('folder', e => { if (mine(e)) void shell.openPath(saves); }); ipcMain.on('update', async e => {
    if (!mine(e)) return; const r = await dialog.showOpenDialog(win, { title: 'Choose the new Daybreak.html', filters: [{ name: 'Daybreak', extensions: ['html'] }], properties: ['openFile'] }), f = r.filePaths[0]; if (r.canceled || !f) return;
    const t = when(f), now = when(page()); if (t < 1) { dialog.showErrorBox('Daybreak', 'That isn\'t a Daybreak file.'); return; } if (t <= now) { await dialog.showMessageBox(win, { message: t === now ? 'You already have this version.' : 'That one is older than what you have.' }); return; }
    try { fs.copyFileSync(f, path.join(home, 'Daybreak.html.new')); fs.renameSync(path.join(home, 'Daybreak.html.new'), path.join(home, 'Daybreak.html')); } catch (x) { dialog.showErrorBox('Daybreak', x.message); return; } void win.webContents.loadURL(pathToFileURL(page()).href);
  });
  const tellFull = () => win.webContents.send('full', win.isFullScreen());
  ipcMain.on('full', (e, v) => { if (mine(e)) win.setFullScreen(!!v); }); ipcMain.on('full?', e => { if (mine(e)) tellFull(); });
  ipcMain.on('quit', e => { if (mine(e)) win.close(); });
  ipcMain.on('restart', e => { if (mine(e)) { session.defaultSession.flushStorageData(); void win.webContents.loadURL(pathToFileURL(page()).href); } });   // the same window with the page fresh: a new picture style. The game has saved itself before it asks
  /** the small window before the game: looks for a newer one, gets it, and goes on. No internet, no answer or a bad file: the game that's here starts */
  async function launcher() {
    small = new BrowserWindow({ width: 760, height: 428, frame: false, resizable: false, maximizable: false, fullscreenable: false, center: true, backgroundColor: '#0a0c0e', title: 'Daybreak', show: false, icon: path.join(__dirname, 'icon.png'), webPreferences: { preload: path.join(__dirname, 'launcher-preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
    const w = small, s = {}; let play = () => {}, there = false; const tell = x => { Object.assign(s, x); if (there && !w.isDestroyed()) w.webContents.send('state', s); };
    w.on('closed', () => { if (!win) process.kill(process.pid, 'SIGKILL'); }); w.once('ready-to-show', () => w.show()); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => e.preventDefault());
    ipcMain.on('launcher', (e, what) => { if (w.isDestroyed() || e.sender !== w.webContents) return; if (what === 'close') w.close(); else if (what === 'play') play(); else { there = true; tell({}); } });
    void w.loadFile('launcher.html'); tell({ version: label(page()), say: 'Looking for a newer version', part: -1 });
    try {
      const j = await up.look(), want = j && up.need(j, when(page())), mb = n => (n / 1048576).toFixed(1), bar = (n, all) => tell({ say: `Getting the new version: ${mb(n)} of ${mb(all)} MB`, part: n / all }), notes = j && Array.isArray(j.notes) ? j.notes.slice(0, 12).map(x => String(x).slice(0, 200)) : [];
      const f = want === 'program' && process.platform === 'win32' && (tell({ notes }), await up.program(j, bar).catch(x => { console.error('program:', x.message); return ''; }));   // not there: the new game alone will do
      if (f) { tell({ say: 'Installing it. The game opens again by itself.', part: 1 }); spawn(f, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' }).unref(); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 1200); await new Promise(() => {}); }
      if (want && when(page()) < j.time) { await up.game(j, bar); tell({ version: label(page()), notes, say: 'You have the newest version.', part: -1, play: true }); if (notes.length) await Promise.race([new Promise(r => { play = r; }), new Promise(r => setTimeout(r, 15000))]); }
      else tell({ say: j ? 'You have the newest version.' : 'Could not check for a newer version. Starting the one you have.' });
    } catch (x) { console.error('update:', x.message); tell({ say: 'The new version could not be downloaded. Starting the one you have.', part: -1 }); }
    tell({ play: false, say: s.say.includes('Starting') ? s.say : 'Starting' });
  }
  app.whenReady().then(async () => {
    try { files = new Files(saves); } catch (x) { dialog.showErrorBox('Daybreak', `The save folder can't be used:\n${saves}\n\n${x.message}`); app.quit(); return; }
    Menu.setApplicationMenu(null); if (up.bases.length) await launcher(); up.starting(when(page())); session.defaultSession.setSpellCheckerEnabled(false); let W = { width: 1280, height: 760, max: true, full: true }; try { W = { ...W, ...JSON.parse(fs.readFileSync(look, 'utf8')) }; } catch { /* the first time */ }
    const on = typeof W.x === 'number' && screen.getAllDisplays().some(d => W.x < d.bounds.x + d.bounds.width - 80 && W.x + W.width > d.bounds.x + 80 && W.y >= d.bounds.y - 10 && W.y < d.bounds.y + d.bounds.height - 80);   // (that screen may be gone)
    win = new BrowserWindow({ width: W.width, height: W.height, ...(on ? { x: W.x, y: W.y } : {}), minWidth: 640, minHeight: 480, fullscreen: !!W.full, backgroundColor: '#0a0c0e', title: 'Daybreak', show: false, icon: path.join(__dirname, 'icon.png'),
      webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
    if (W.max && !W.full) win.maximize(); win.once('ready-to-show', () => { win.show(); if (small && !small.isDestroyed()) small.destroy(); }); powerSaveBlocker.start('prevent-display-sleep');   // a controller doesn't count as "somebody is here" for Windows
    const c = win.webContents, S = session.defaultSession, url = () => pathToFileURL(page()).href; c.setWindowOpenHandler(() => ({ action: 'deny' })); c.on('will-navigate', e => e.preventDefault());
    const may = ['clipboard-sanitized-write', 'clipboard-read', 'fullscreen', 'pointerLock']; S.setPermissionRequestHandler((_, p, cb) => cb(may.includes(p))); S.setPermissionCheckHandler((_, p) => may.includes(p));
    c.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || (k.key === 'Enter' && k.alt))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
    win.on('enter-full-screen', tellFull); win.on('leave-full-screen', tellFull);
    c.on('unresponsive', () => log('!! the game window stopped answering')); c.on('responsive', () => log('the game window answers again'));
    c.on('console-message', (...a) => { const m = a[1] && typeof a[1] === 'object' ? a[1] : { level: a[1], message: a[2], lineNumber: a[3] }; const lv = m.level; if (lv === 3 || lv === 'error') log('console error: ' + m.message); });
    c.on('render-process-gone', (_, d) => { log(`!! the game window crashed: ${d.reason} (exit ${d.exitCode})`); if (bye) return; const i = dialog.showMessageBoxSync(win, { type: 'error', message: 'The game stopped working.', detail: `Reason: ${d.reason}. Your last save is safe.`, buttons: ['Start it again', 'Close'], defaultId: 0 }); if (i === 0) void c.loadURL(url()); else app.exit(0); });
    // closing: friends get the game handed over first; a one-player game is asked about
    win.on('close', async e => {
      const b = win.getNormalBounds(); try { fs.writeFileSync(look, JSON.stringify({ ...b, max: win.isMaximized(), full: win.isFullScreen() })); } catch { /* it opens at its usual place then */ }
      if (bye) return; e.preventDefault(); let s = 'go'; try { s = await Promise.race([c.executeJavaScript('window.__leaving ? window.__leaving() : "go"'), new Promise(r => setTimeout(() => r('go'), 2500))]); } catch { /* it isn't answering */ }
      if (s === 'ask' || s === 'busy') { const o = s === 'ask' ? ['Save and close', 'Close without saving', 'Stay'] : ['Close', 'Stay'], i = (await dialog.showMessageBox(win, { type: 'question', message: s === 'ask' ? 'Save before you close?' : 'Close now?', detail: s === 'ask' ? '' : 'You are in the middle of a scene. It starts over from your last save.', buttons: o, defaultId: 0, cancelId: o.length - 1, noLink: true })).response; if (i === o.length - 1) return;
        if (s === 'ask' && i === 0 && !await c.executeJavaScript('window.__save()').catch(() => false)) { dialog.showErrorBox('Daybreak', 'It could not be saved. Is the disk full?'); return; } }
      bye = true; win.hide(); S.flushStorageData(); setTimeout(() => process.kill(process.pid, 'SIGKILL'), 350);   // everything is written. Shutting down politely can take 10 seconds, and until then the program couldn't be started again
    });
    void c.loadURL(url());
    const well = setInterval(() => { if (bye) return; c.executeJavaScript('!!(window.game && game.player && game.clock > 0.5)').then(v => { if (v) { clearInterval(well); up.started(); } }, () => {}); }, 1500);   // the new version works
  });
}
if (!app.requestSingleInstanceLock()) app.quit(); else run();
