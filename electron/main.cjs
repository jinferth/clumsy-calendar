const { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const PREFS_PATH = path.join(app.getPath('userData'), 'desktop-prefs.json');

let mainWin = null;
let tray = null;
let isQuitting = false;

let state = {
  widgetMode: false,
  alwaysOnTop: false,
  autoLaunch: false,
  widgetX: undefined,
  widgetY: undefined,
};

function loadPrefs() {
  try {
    if (fs.existsSync(PREFS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(PREFS_PATH, 'utf8'));
      state = { ...state, ...parsed };
    }
  } catch {
    /* ignore */
  }
  try {
    const login = app.getLoginItemSettings();
    state.autoLaunch = Boolean(login.openAtLogin);
  } catch {
    /* ignore */
  }
}

function savePrefs() {
  try {
    fs.writeFileSync(PREFS_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    /* ignore */
  }
}

function broadcastState() {
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.webContents.send('desktop:state', {
      widgetMode: state.widgetMode,
      alwaysOnTop: state.alwaysOnTop,
      autoLaunch: state.autoLaunch,
    });
  }
  refreshTrayMenu();
}

function buildTrayIcon() {
  // Minimal 16x16 warm-paper & vermilion-dot icon via data URL SVG fallback
  const pngCandidate = path.join(__dirname, '..', 'dist', 'art', 'art_noodles.png');
  if (fs.existsSync(pngCandidate)) {
    const img = nativeImage.createFromPath(pngCandidate);
    if (!img.isEmpty()) return img.resize({ width: 16, height: 16 });
  }
  return nativeImage.createEmpty();
}

function createWindow() {
  Menu.setApplicationMenu(null);
  const isWidget = Boolean(state.widgetMode);

  const opts = isWidget
    ? {
        width: 390,
        height: 540,
        x: typeof state.widgetX === 'number' ? state.widgetX : undefined,
        y: typeof state.widgetY === 'number' ? state.widgetY : undefined,
        frame: false,
        transparent: true,
        backgroundColor: '#00000000',
        resizable: false,
        hasShadow: false,
        alwaysOnTop: Boolean(state.alwaysOnTop),
        title: '拙纸日历 · 桌面贴片',
        webPreferences: {
          contextIsolation: true,
          preload: path.join(__dirname, 'preload.cjs'),
        },
      }
    : {
        width: 1100,
        height: 860,
        minWidth: 420,
        minHeight: 560,
        backgroundColor: '#efeeea',
        alwaysOnTop: Boolean(state.alwaysOnTop),
        title: '拙纸日历',
        webPreferences: {
          contextIsolation: true,
          preload: path.join(__dirname, 'preload.cjs'),
        },
      };

  const win = new BrowserWindow(opts);
  const indexHtml = path.join(__dirname, '..', 'dist', 'index.html');
  win.loadFile(indexHtml, { query: isWidget ? { widget: '1' } : {} });

  if (isWidget) {
    win.on('moved', () => {
      if (!win.isDestroyed()) {
        const [x, y] = win.getPosition();
        state.widgetX = x;
        state.widgetY = y;
        savePrefs();
      }
    });
  }

  win.on('closed', () => {
    if (mainWin === win) mainWin = null;
  });

  mainWin = win;
  win.webContents.once('did-finish-load', () => broadcastState());
}

function toggleWidgetMode(nextWidget) {
  if (state.widgetMode === Boolean(nextWidget) && mainWin && !mainWin.isDestroyed()) return;
  state.widgetMode = Boolean(nextWidget);
  savePrefs();
  const oldWin = mainWin;
  createWindow();
  if (oldWin && !oldWin.isDestroyed()) {
    oldWin.destroy();
  }
  refreshTrayMenu();
}

function setAlwaysOnTop(enabled) {
  state.alwaysOnTop = Boolean(enabled);
  savePrefs();
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.setAlwaysOnTop(state.alwaysOnTop);
  }
  broadcastState();
}

function setAutoLaunch(enabled) {
  state.autoLaunch = Boolean(enabled);
  try {
    app.setLoginItemSettings({ openAtLogin: state.autoLaunch });
  } catch {
    /* ignore */
  }
  savePrefs();
  broadcastState();
}

function refreshTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    {
      label: '打开 / 置前拙纸日历',
      click: () => {
        if (!mainWin || mainWin.isDestroyed()) createWindow();
        else {
          mainWin.show();
          mainWin.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: '桌面贴片模式（透明无边框）',
      type: 'checkbox',
      checked: Boolean(state.widgetMode),
      click: () => toggleWidgetMode(!state.widgetMode),
    },
    {
      label: '窗口置顶',
      type: 'checkbox',
      checked: Boolean(state.alwaysOnTop),
      click: () => setAlwaysOnTop(!state.alwaysOnTop),
    },
    {
      label: '开机自动启动',
      type: 'checkbox',
      checked: Boolean(state.autoLaunch),
      click: () => setAutoLaunch(!state.autoLaunch),
    },
    { type: 'separator' },
    {
      label: '退出拙纸日历',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function setupTray() {
  tray = new Tray(buildTrayIcon());
  tray.setToolTip('拙纸日历');
  tray.on('double-click', () => {
    if (!mainWin || mainWin.isDestroyed()) createWindow();
    else {
      mainWin.show();
      mainWin.focus();
    }
  });
  refreshTrayMenu();
}

ipcMain.handle('desktop:getState', () => ({
  widgetMode: state.widgetMode,
  alwaysOnTop: state.alwaysOnTop,
  autoLaunch: state.autoLaunch,
}));
ipcMain.handle('desktop:setWidgetMode', (_e, enabled) => {
  toggleWidgetMode(enabled);
  return { widgetMode: state.widgetMode };
});
ipcMain.handle('desktop:setAlwaysOnTop', (_e, enabled) => {
  setAlwaysOnTop(enabled);
  return { alwaysOnTop: state.alwaysOnTop };
});
ipcMain.handle('desktop:setAutoLaunch', (_e, enabled) => {
  setAutoLaunch(enabled);
  return { autoLaunch: state.autoLaunch };
});

app.whenReady().then(() => {
  loadPrefs();
  createWindow();
  setupTray();
});

app.on('window-all-closed', () => {
  if (isQuitting) app.quit();
  else app.quit();
});
