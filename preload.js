const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fidic', {
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  attachFiles: (kind) => ipcRenderer.invoke('attach-files', kind),
  openAttachment: (stored) => ipcRenderer.invoke('open-attachment', stored),
  deleteAttachment: (stored) => ipcRenderer.invoke('delete-attachment', stored),
  savePDF: (name) => ipcRenderer.invoke('save-pdf', name),
  showDataFolder: () => ipcRenderer.invoke('show-data-folder'),
  onMenu: (cb) => ipcRenderer.on('menu', (_e, cmd, arg) => cb(String(cmd), arg == null ? undefined : String(arg))),
});
