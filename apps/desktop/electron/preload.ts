import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('atfuta', {
  bootstrap: () => ipcRenderer.invoke('host:bootstrap'),
  saveApiKey: (key: string) => ipcRenderer.invoke('host:save-api-key', key),
  openDisplay: (id?: number) => ipcRenderer.invoke('host:open-display', id),
  searchYouTube: (query: string) => ipcRenderer.invoke('host:search-youtube', query),
  youtubeSelection: () => ipcRenderer.invoke('host:youtube-selection'),
  addYouTubeSelection: () => ipcRenderer.invoke('host:youtube-add'),
  backup: () => ipcRenderer.invoke('host:backup'),
  restore: () => ipcRenderer.invoke('host:restore'),
  diagnostics: (entry: { type: string; detail?: string }) => ipcRenderer.invoke('host:diagnostics', entry),
});
