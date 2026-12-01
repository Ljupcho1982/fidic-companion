const { app, BrowserWindow, shell, ipcMain, Menu, dialog, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Only these hosts may be opened in the user's browser.
const ALLOWED_HOSTS = new Set(['fidic.org', 'www.fidic.org']);

function isAllowedExternal(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && ALLOWED_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 620,
    title: 'FIDIC Companion',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1c1c1e' : '#f5f5f7',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Never open new windows in-app; send allowed links to the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternal(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (isAllowedExternal(url)) shell.openExternal(url);
    }
  });
}

ipcMain.handle('open-external', (_e, url) => {
  if (isAllowedExternal(url)) return shell.openExternal(url);
  return false;
});

// ---------- Attachments: files are copied into the app's data folder ----------
const attachDir = () => path.join(app.getPath('userData'), 'attachments');

// Resolve a stored file name safely: only plain names inside attachDir are allowed.
function safeStored(stored) {
  if (typeof stored !== 'string' || !/^[a-z0-9]+-[^\\/:*?"<>|]+$/i.test(stored)) return null;
  const full = path.join(attachDir(), stored);
  return path.dirname(full) === attachDir() ? full : null;
}

ipcMain.handle('attach-files', async (e, kind) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const filters = kind === 'report'
    ? [{ name: 'Documents and images', extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'jpg', 'jpeg', 'png', 'heic', 'txt'] }, { name: 'All files', extensions: ['*'] }]
    : [{ name: 'Contract documents', extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt'] }, { name: 'All files', extensions: ['*'] }];
  const res = await dialog.showOpenDialog(win, { title: 'Attach files', properties: ['openFile', 'multiSelections'], filters });
  if (res.canceled) return [];
  await fs.promises.mkdir(attachDir(), { recursive: true });
  const out = [];
  for (const src of res.filePaths) {
    const name = path.basename(src).replace(/[\\/:*?"<>|]/g, '_');
    const stored = `${crypto.randomUUID().replace(/-/g, '')}-${name}`;
    await fs.promises.copyFile(src, path.join(attachDir(), stored));
    const { size } = await fs.promises.stat(path.join(attachDir(), stored));
    out.push({ name, stored, size, added: new Date().toISOString() });
  }
  return out;
});

ipcMain.handle('open-attachment', async (_e, stored) => {
  const full = safeStored(stored);
  if (!full || !fs.existsSync(full)) return 'File not found';
  return shell.openPath(full); // '' on success
});

ipcMain.handle('delete-attachment', async (_e, stored) => {
  const full = safeStored(stored);
  if (!full) return false;
  await fs.promises.rm(full, { force: true });
  return true;
});

// Save the current print layout (#printArea) straight to a PDF file.
ipcMain.handle('save-pdf', async (e, name) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const base = String(name || 'Report').replace(/[\\/:*?"<>|]/g, '_').slice(0, 120) || 'Report';
  const res = await dialog.showSaveDialog(win, {
    title: 'Save as PDF', defaultPath: path.join(app.getPath('documents'), `${base}.pdf`),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (res.canceled || !res.filePath) return { saved: false };
  // Chromium paints the page margins with the window background, so make it white while printing.
  const bg = win.getBackgroundColor();
  try {
    win.setBackgroundColor('#ffffff');
    const data = await e.sender.printToPDF({ pageSize: 'A4', printBackground: true, margins: { marginType: 'default' } });
    await fs.promises.writeFile(res.filePath, data);
    return { saved: true };
  } catch (err) {
    return { saved: false, error: err.message };
  } finally {
    win.setBackgroundColor(bg);
  }
});

ipcMain.handle('show-data-folder', () => shell.openPath(app.getPath('userData')));

// ---------- Native menu: every command is reachable here, with standard shortcuts ----------
const send = (cmd, arg) => (_item, win) => { if (win) win.webContents.send('menu', cmd, arg); };
const SECTIONS = [
  ['Overview', 'home'], ['Projects', 'projects'], ['Deadlines', 'tracker'],
  ['Time-bar Calculator', 'calc'], ['Which Book?', 'chooser'], ['Contract Books', 'books'],
  ['Clause Explorer', 'clauses'], ['Other Time Limits', 'limits'], ['Glossary', 'glossary'],
];
const FIDIC_LINKS = [
  ['FIDIC Home', 'https://fidic.org/'],
  ['Contracts Bookshop', 'https://fidic.org/bookshop'],
  ['Training and Events', 'https://fidic.org/events'],
  ['News', 'https://fidic.org/news'],
];
Menu.setApplicationMenu(
  Menu.buildFromTemplate([
    { label: 'File', submenu: [
      { label: 'New Project', accelerator: 'CmdOrCtrl+N', click: send('newProject') },
      { type: 'separator' },
      { label: 'Export Backup...', accelerator: 'CmdOrCtrl+E', click: send('exportBackup') },
      { label: 'Import Backup...', click: send('importBackup') },
      { label: 'Export Deadlines to Calendar...', click: send('exportCalendar') },
      { type: 'separator' },
      { label: 'Show Data Folder', click: () => shell.openPath(app.getPath('userData')) },
      { type: 'separator' },
      { role: 'quit' },
    ] },
    { role: 'editMenu' },
    { label: 'View', submenu: [
      { label: 'Toggle Sidebar', accelerator: 'CmdOrCtrl+Alt+S', click: send('toggleSidebar') },
      { type: 'separator' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
      { type: 'separator' },
      { role: 'togglefullscreen' },
      { role: 'reload' }, { role: 'toggleDevTools' },
    ] },
    { label: 'Go', submenu: SECTIONS.map(([label, v], i) => ({ label, accelerator: `CmdOrCtrl+${i + 1}`, click: send('go', v) })) },
    { role: 'windowMenu' },
    { role: 'help', submenu: [
      ...FIDIC_LINKS.map(([label, url]) => ({ label, click: () => shell.openExternal(url) })),
      { type: 'separator' },
      { label: 'About FIDIC Companion', click: (_i, win) => dialog.showMessageBox(win, {
        type: 'info', title: 'About FIDIC Companion', message: `FIDIC Companion ${app.getVersion()}`,
        detail: 'An unofficial, offline guide to the FIDIC contract suite. Not affiliated with FIDIC. Not legal advice.',
      }) },
    ] },
  ])
);

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
