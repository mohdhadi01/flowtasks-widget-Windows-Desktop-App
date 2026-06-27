const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  tasks: {
    get: () => ipcRenderer.invoke('tasks:get'),
    save: (tasks) => ipcRenderer.invoke('tasks:save', tasks),
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    save: (s) => ipcRenderer.invoke('settings:save', s),
    getAutoStart: () => ipcRenderer.invoke('settings:get-autostart'),
    canAutoStart: () => ipcRenderer.invoke('settings:can-autostart'),
  },
  win: {
    hide: () => ipcRenderer.send('win:hide'),
    quit: () => ipcRenderer.send('win:quit'),
    setCollapsed: (collapsed) => ipcRenderer.invoke('win:set-collapsed', collapsed),
    togglePin: () => ipcRenderer.invoke('win:toggle-pin'),
    getState: () => ipcRenderer.invoke('win:get-state'),
  },
});
