const { app, BrowserWindow, Menu, Notification, Tray, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('node:fs');
const path = require('node:path');
const { bins, schedule } = require('../schedule-data.js');

let mainWindow; let tray; let isQuitting = false; let reminderTimer; let preferences; let latestUpdateStatus = '';
const APP_ID = 'com.enterthevortex90.binify';
// Must be set before any window or toast notification is created. It matches the NSIS installer identity.
app.setAppUserModelId(APP_ID);
const defaults = { notifications: true, startupConfigured: false, notificationRegistrationSent: false, sentReminders: {} };
const storePath = () => path.join(app.getPath('userData'), 'preferences.json');
function loadPreferences() { try { return { ...defaults, ...JSON.parse(fs.readFileSync(storePath(), 'utf8')) }; } catch { return { ...defaults }; } }
function savePreferences(next) { preferences = { ...preferences, ...next }; fs.writeFileSync(storePath(), JSON.stringify(preferences, null, 2)); mainWindow?.webContents.send('preferences:changed', preferences); return preferences; }
function dateKey(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function binLabels(types) { return types.map(type => bins[type].label).join(', '); }
function flashReminder() {
  // This is an app-owned cue when Windows has suppressed its normal notification banner.
  mainWindow?.webContents.send('reminder:flash');
  if (mainWindow?.isVisible() === false) mainWindow.flashFrame(true);
  setTimeout(() => mainWindow?.flashFrame(false), 4_000);
}
function notify(title, body, key) { if (!preferences.notifications || preferences.sentReminders[key]) return; new Notification({ title, body, silent: false }).show(); flashReminder(); savePreferences({ sentReminders: { ...preferences.sentReminders, [key]: true } }); }
function registerNotifications() {
  if (!preferences.notifications || preferences.notificationRegistrationSent) return;
  new Notification({ title: 'Binify notifications are ready', body: 'You will be reminded at 18:00 the night before and 07:00 on collection day.', silent: false }).show();
  flashReminder();
  savePreferences({ notificationRegistrationSent: true });
}
function checkCollectionReminders() {
  const now = new Date(); const hour = now.getHours(); const today = schedule.find(item => item.date === dateKey(now));
  const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1); const tomorrowItem = schedule.find(item => item.date === dateKey(tomorrow));
  // Dedupe keys let a reminder be sent immediately if the PC starts later in its relevant window.
  if (hour >= 7 && hour < 12 && today) notify('Binify: collection today', `${binLabels(today.types)} collection today.`, `morning-${today.date}`);
  if (hour >= 18 && tomorrowItem) notify('Binify: bins out tonight', `${binLabels(tomorrowItem.types)} collection tomorrow.`, `evening-${tomorrowItem.date}`);
}
function createWindow() {
  mainWindow = new BrowserWindow({ width: 385, height: 430, minWidth: 385, minHeight: 430, maxWidth: 385, maxHeight: 430, resizable: false, alwaysOnTop: true, show: false, autoHideMenuBar: true, backgroundColor: '#071411', icon: path.join(__dirname, '../build/icon.ico'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false } });
  mainWindow.loadFile(path.join(__dirname, '../index.html'));
  mainWindow.webContents.on('did-finish-load', () => { if (latestUpdateStatus) mainWindow.webContents.send('updates:status', latestUpdateStatus); });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('close', event => { if (!isQuitting) { event.preventDefault(); mainWindow.hide(); } });
}
function refreshTrayMenu() { if (!tray) return; tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Show Binify', click: () => mainWindow.show() }, { type: 'separator' }, { label: 'Check for updates', click: () => { mainWindow.show(); checkForUpdates(true); } }, { label: 'Quit Binify', click: () => { isQuitting = true; app.quit(); } }])); }
function createTray() { tray = new Tray(path.join(__dirname, '../build/icon.ico')); tray.setToolTip('Binify - My Bin Collection'); tray.on('double-click', () => mainWindow.show()); refreshTrayMenu(); }
function updateStatus(text) { latestUpdateStatus = text; mainWindow?.webContents.send('updates:status', text); }
function checkForUpdates(manual = false) { if (!app.isPackaged) { if (manual) updateStatus('Updates are available in installed releases.'); return; } autoUpdater.checkForUpdates().catch(() => { if (manual) updateStatus('Could not check for updates right now.'); }); }
function configureUpdates() { autoUpdater.autoDownload = true; autoUpdater.autoInstallOnAppQuit = true; autoUpdater.on('checking-for-update', () => updateStatus('Checking for updates…')); autoUpdater.on('update-available', () => updateStatus('Downloading update…')); autoUpdater.on('update-not-available', () => updateStatus('Binify is up to date.')); autoUpdater.on('update-downloaded', () => { updateStatus('Update ready - choose Quit Binify from the tray to install it.'); new Notification({ title: 'Binify update ready', body: 'Choose Quit Binify from the tray to install the update.' }).show(); }); autoUpdater.on('error', () => updateStatus('Update check unavailable.')); }

app.whenReady().then(() => {
  preferences = loadPreferences();
  // Enable Windows startup once only. If the user later disables it in Windows Settings, Binify respects that choice.
  if (!preferences.startupConfigured) { app.setLoginItemSettings({ openAtLogin: true }); preferences.startupConfigured = true; fs.writeFileSync(storePath(), JSON.stringify(preferences, null, 2)); }
  createWindow(); createTray(); configureUpdates(); setTimeout(registerNotifications, 1_500); checkCollectionReminders(); reminderTimer = setInterval(checkCollectionReminders, 60_000); checkForUpdates(); setInterval(() => checkForUpdates(), 4 * 60 * 60 * 1000);
});
app.on('window-all-closed', event => event.preventDefault());
app.on('before-quit', () => { isQuitting = true; clearInterval(reminderTimer); });
ipcMain.handle('preferences:get', () => preferences);
ipcMain.handle('preferences:notifications', (_event, enabled) => savePreferences({ notifications: Boolean(enabled) }));
ipcMain.handle('updates:check', () => { checkForUpdates(true); return true; });
