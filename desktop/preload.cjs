const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('binifyDesktop', {
  getPreferences: () => ipcRenderer.invoke('preferences:get'),
  setNotifications: enabled => ipcRenderer.invoke('preferences:notifications', enabled),
  checkForUpdates: () => ipcRenderer.invoke('updates:check'),
  onPreferencesChanged: callback => ipcRenderer.on('preferences:changed', (_event, preferences) => callback(preferences)),
  onUpdateStatus: callback => ipcRenderer.on('updates:status', (_event, status) => callback(status)),
  onReminderFlash: callback => ipcRenderer.on('reminder:flash', () => callback()),
});
