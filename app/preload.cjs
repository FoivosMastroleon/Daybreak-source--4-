// The only door between the game and the PC: named saves, the save folder, and leaving. The game page gets nothing else.
const { contextBridge, ipcRenderer } = require('electron');
const ask = (what, ...a) => { const r = ipcRenderer.sendSync('disk', what, ...a); if (r && r.error) throw new Error(r.error); return r ? r.value : null; };
contextBridge.exposeInMainWorld('desk', {
  get: k => ask('get', String(k)), set: (k, v) => { ask('set', String(k), String(v)); }, del: k => { ask('del', String(k)); }, keys: () => ask('keys'),
  folder: () => ipcRenderer.send('folder'), update: () => ipcRenderer.send('update'), full: v => ipcRenderer.send('full', !!v), onFull: f => { ipcRenderer.on('full', (_, v) => f(!!v)); ipcRenderer.send('full?'); }, quit: () => ipcRenderer.send('quit'), restart: () => ipcRenderer.send('restart'),
  log: line => ipcRenderer.send('log', String(line).slice(0, 4000)), logs: () => ipcRenderer.send('logs'),
});
