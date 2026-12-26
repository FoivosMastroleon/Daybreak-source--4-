const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('launcher', { on: f => { ipcRenderer.on('state', (_, s) => f(s)); ipcRenderer.send('launcher', 'ready'); }, play: () => ipcRenderer.send('launcher', 'play'), close: () => ipcRenderer.send('launcher', 'close') });
