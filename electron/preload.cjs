const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clumsyDesktop', {
  isDesktop: true,
  getState: () => ipcRenderer.invoke('desktop:getState'),
  setWidgetMode: (enabled) => ipcRenderer.invoke('desktop:setWidgetMode', Boolean(enabled)),
  setAlwaysOnTop: (enabled) => ipcRenderer.invoke('desktop:setAlwaysOnTop', Boolean(enabled)),
  setAutoLaunch: (enabled) => ipcRenderer.invoke('desktop:setAutoLaunch', Boolean(enabled)),
  onStateChange: (cb) => {
    const handler = (_evt, state) => cb(state);
    ipcRenderer.on('desktop:state', handler);
    return () => ipcRenderer.removeListener('desktop:state', handler);
  },
});
