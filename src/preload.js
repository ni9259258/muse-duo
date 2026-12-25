// preload：只暴露最小 IPC，渲染进程无 Node 权限
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('museduo', {
  getState: () => ipcRenderer.invoke('get-state'),
  switchAccount: (id) => ipcRenderer.invoke('switch-account', id),
  addAccount: (name) => ipcRenderer.invoke('add-account', name),
  removeAccount: (id) => ipcRenderer.invoke('remove-account', id),
  setSplit: (on, right) => ipcRenderer.invoke('set-split', { on, right }),
  setSplitRatio: (ratio) => ipcRenderer.invoke('set-split-ratio', ratio),
  nav: (action) => ipcRenderer.invoke('nav', action),
  setOverlay: (open) => ipcRenderer.invoke('set-overlay', open),
  onState: (cb) => ipcRenderer.on('state', (_e, s) => cb(s)),
});
