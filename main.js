const {
  app, BrowserWindow, ipcMain, Tray, Menu,
  Notification, globalShortcut, nativeImage, screen
} = require('electron');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const Store = require('electron-store');

const isDev = process.env.NODE_ENV === 'development';

const store = new Store({
  name: 'flowtasks-config',
  defaults: {
    tasks: [],
    settings: { alwaysOnTop: false, autoStart: true, opacity: 1 },
  },
});

let mainWindow = null;
let tray = null;
let notificationTimers = [];
let userHidingToTray = false;
let programmaticResize = false;
const COLLAPSED_HEIGHT = 58;

if (process.platform === 'win32') {
  app.setAppUserModelId('com.flowtasks.widget');
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.exit(0);
} else {
  app.on('second-instance', () => showOrFocusWindow(true));
}

function canUseAutoStart() {
  return app.isPackaged;
}

/** Remove stale startup entries from dev mode or the old auto-launch package. */
function cleanupStaleAutoLaunchEntries() {
  if (process.platform !== 'win32') return;
  const runKey = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';

  for (const name of ['electron', 'FlowTasks']) {
    try {
      const out = execSync(
        `reg query "${runKey}" /v ${name}`,
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
      );
      const isDevElectron = name === 'electron' && /node_modules[\\/]electron/i.test(out);
      const isLegacyHidden = /--hidden/i.test(out);
      if (isDevElectron || isLegacyHidden) {
        execSync(`reg delete "${runKey}" /v ${name} /f`, { stdio: 'ignore' });
        console.log(`Removed stale startup entry: ${name}`);
      }
    } catch {
      // Key missing
    }
  }
}

function syncAutoLaunch(enabled) {
  if (!canUseAutoStart()) return { ok: false, reason: 'dev-mode' };
  try {
    app.setLoginItemSettings({
      openAtLogin: enabled,
      openAsHidden: false,
      path: process.execPath,
    });
    return { ok: true };
  } catch (e) {
    console.warn('AutoLaunch sync failed:', e.message);
    return { ok: false, reason: e.message };
  }
}

function isAutoLaunchEnabled() {
  if (!canUseAutoStart()) return false;
  try {
    return app.getLoginItemSettings().openAtLogin;
  } catch {
    return false;
  }
}

function getTrayIcon() {
  const candidates = [
    path.join(__dirname, 'assets', 'tray.png'),
    path.join(__dirname, 'assets', 'icon.png'),
  ];

  for (const iconPath of candidates) {
    if (!fs.existsSync(iconPath)) continue;
    const img = nativeImage.createFromPath(iconPath);
    if (!img.isEmpty()) return img.resize({ width: 16, height: 16 });
  }

  const fallback =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAA' +
    'H0lEQVQ4T2NkYGAwYqADYBw1gGE0YBgNgGFUAABAAAH//yH4Av0AAAAASUVORK5CYII=';
  return nativeImage.createFromDataURL(fallback);
}

function getDefaultSettings() {
  return { alwaysOnTop: false, autoStart: true, opacity: 1 };
}

/**
 * WINDOW FLOW (kept simple so the user never loses the widget):
 *
 *   PIN  📌  → window floats ABOVE every other app and survives Win+D / Show Desktop.
 *   UNPIN    → normal desktop window; other apps can cover it when focused,
 *              but it still lives on the desktop (default state).
 *   MINIMIZE − → COLLAPSES the widget into a slim bar in place. It stays exactly
 *              where it is on screen — never hidden — and expands again with one click.
 *   TRAY "Hide to Tray" → the only action that fully hides it (always recoverable).
 */
function applyPinLevel(pinned) {
  if (!mainWindow) return;

  if (pinned) {
    if (process.platform === 'win32') {
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
    } else if (process.platform === 'darwin') {
      mainWindow.setAlwaysOnTop(true, 'floating');
    } else {
      mainWindow.setAlwaysOnTop(true);
    }
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.moveTop();
  } else {
    // Normal desktop window — can be covered by other apps
    mainWindow.setAlwaysOnTop(false);
    if (!mainWindow.isVisible()) mainWindow.show();
  }
}

function setPinState(pinned) {
  if (!mainWindow) return;
  applyPinLevel(pinned);
  if (pinned) mainWindow.focus();
}

/** Collapse to a slim bar (or expand back). Resizes the window in place — never hides it. */
function setCollapsed(collapsed) {
  if (!mainWindow) return collapsed;

  const [w, h] = mainWindow.getSize();
  programmaticResize = true;

  if (collapsed) {
    if (h > COLLAPSED_HEIGHT + 40) store.set('windowExpandedHeight', h);
    mainWindow.setMinimumSize(280, COLLAPSED_HEIGHT);
    mainWindow.setSize(w, COLLAPSED_HEIGHT, true);
  } else {
    mainWindow.setMinimumSize(320, 420);
    const target = store.get('windowExpandedHeight', 640);
    mainWindow.setSize(w, target, true);
  }

  setTimeout(() => { programmaticResize = false; }, 250);
  return collapsed;
}

/** Bring the widget forward and focus it (respects current pin level). */
function showWidget(focus = true) {
  if (!mainWindow) return;
  if (!mainWindow.isVisible()) mainWindow.show();
  const pinned = store.get('settings.alwaysOnTop', false);
  applyPinLevel(pinned);
  if (!pinned) mainWindow.moveTop();
  if (focus) mainWindow.focus();
}

function getInitialBounds() {
  const saved = store.get('windowBounds');
  if (saved) return saved;
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;
  return {
    x: sw - 410,
    y: Math.max(40, Math.floor(sh * 0.08)),
    width: 390,
    height: 640,
  };
}

function createWindow() {
  const bounds = getInitialBounds();
  const settings = store.get('settings', getDefaultSettings());

  mainWindow = new BrowserWindow({
    ...bounds,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: false,
    skipTaskbar: true,
    resizable: true,
    minWidth: 320,
    maxWidth: 480,
    minHeight: 420,
    hasShadow: false,
    roundedCorners: true,
    show: false,
    focusable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      devTools: isDev,
    },
  });

  setPinState(!!settings.alwaysOnTop);

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    applyPinLevel(!!settings.alwaysOnTop);
    if (settings.alwaysOnTop) mainWindow.focus();
  });

  mainWindow.on('show', refreshTrayMenu);
  mainWindow.on('hide', refreshTrayMenu);

  // Block OS minimize (e.g. Win+D) for the pinned widget; instead keep it on top.
  // When unpinned the widget behaves like a normal window.
  mainWindow.on('minimize', (e) => {
    if (store.get('settings.alwaysOnTop', false)) {
      e.preventDefault();
      mainWindow.restore();
      mainWindow.moveTop();
    }
  });

  mainWindow.on('moved', () => {
    if (!mainWindow) return;
    const [x, y] = mainWindow.getPosition();
    const [width, height] = mainWindow.getSize();
    store.set('windowBounds', { x, y, width, height });
  });

  mainWindow.on('resized', () => {
    if (!mainWindow || programmaticResize) return;
    const [x, y] = mainWindow.getPosition();
    const [width, height] = mainWindow.getSize();
    if (height <= COLLAPSED_HEIGHT + 20) return; // ignore collapsed-bar size
    store.set('windowBounds', { x, y, width, height });
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

function createTray() {
  if (tray) return;

  tray = new Tray(getTrayIcon());
  tray.setToolTip('FlowTasks');
  tray.on('click', () => showOrFocusWindow(true));
  refreshTrayMenu();
}

function refreshTrayMenu() {
  if (!tray) return;
  const alwaysOnTop = store.get('settings.alwaysOnTop', false);
  const isVisible = mainWindow?.isVisible() ?? false;

  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'FlowTasks', enabled: false },
    { type: 'separator' },
    { label: 'Show Widget', click: () => showOrFocusWindow(true), enabled: !isVisible },
    { label: 'Hide to Tray', click: hideWindow, enabled: isVisible },
    { type: 'separator' },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: alwaysOnTop,
      click: (item) => {
        const next = { ...store.get('settings', getDefaultSettings()), alwaysOnTop: item.checked };
        store.set('settings', next);
        setPinState(item.checked);
        refreshTrayMenu();
      },
    },
    { type: 'separator' },
    { label: 'Quit FlowTasks', click: () => app.exit(0) },
  ]));
}

function showOrFocusWindow(focus = true) {
  showWidget(focus);
}

function hideWindow() {
  userHidingToTray = true;
  mainWindow?.hide();
  setTimeout(() => { userHidingToTray = false; }, 400);
}

async function bootstrapAutoStart() {
  if (!canUseAutoStart()) return;

  cleanupStaleAutoLaunchEntries();

  let settings = { ...getDefaultSettings(), ...store.get('settings', {}) };

  // First packaged run (fresh install): enable auto-start by default
  if (!store.get('_autoStartConfigured')) {
    settings.autoStart = true;
    store.set('settings', settings);
    store.set('_autoStartConfigured', true);
  }

  if (settings.autoStart) {
    syncAutoLaunch(true);
  }
}

const FIVE_MIN_MS = 5 * 60000;
const TWO_MIN_MS = 2 * 60000;

function scheduleTaskReminder(task, now) {
  if (task.completed || !task.startTime) return;

  const [h, m] = task.startTime.split(':').map(Number);
  const taskTime = new Date();
  taskTime.setHours(h, m, 0, 0);

  const msUntilStart = taskTime - now;
  if (msUntilStart <= 0) return;

  const createdAt = task.createdAt ? new Date(task.createdAt) : now;
  const msCreatedBeforeStart = taskTime - createdAt;

  let notifyAt;
  let title;
  let body;

  if (msCreatedBeforeStart <= FIVE_MIN_MS) {
    notifyAt = taskTime;
    title = '🔔 Starting now!';
    body = task.title;
  } else {
    notifyAt = new Date(taskTime.getTime() - FIVE_MIN_MS);
    title = '⏰ Coming up';
    body = `${task.title} in 5 min`;
  }

  let delay = notifyAt - now;

  if (delay <= 0 && msUntilStart > 0) {
    delay = 0;
    if (msCreatedBeforeStart <= TWO_MIN_MS) {
      title = '🔔 Starting now!';
      body = task.title;
    } else {
      const minsLeft = Math.max(1, Math.ceil(msUntilStart / 60000));
      title = '🚨 Starting soon';
      body = `${task.title} in ${minsLeft} min`;
    }
  }

  if (delay >= 0) {
    notificationTimers.push(setTimeout(() => {
      const t = store.get('tasks', []).find((x) => x.id === task.id);
      if (t && !t.completed) fireNotification(title, body);
    }, delay));
  }

  const overdueDelay = msUntilStart + 10 * 60000;
  if (overdueDelay > 0) {
    notificationTimers.push(setTimeout(() => {
      const t = store.get('tasks', []).find((x) => x.id === task.id);
      if (t && !t.completed) {
        fireNotification('⚠️ Overdue', `${task.title} was due at ${task.startTime}`);
      }
    }, overdueDelay));
  }
}

function scheduleNotifications() {
  notificationTimers.forEach(clearTimeout);
  notificationTimers = [];

  const tasks = store.get('tasks', []);
  const now = new Date();
  tasks.forEach((task) => scheduleTaskReminder(task, now));
}

function fireNotification(title, body) {
  if (!Notification.isSupported()) return;
  const iconPath = path.join(__dirname, 'assets', 'icon.png');
  const n = new Notification({
    title,
    body,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
  });
  n.on('click', () => showOrFocusWindow(true));
  n.show();
}

ipcMain.handle('tasks:get', () => store.get('tasks', []));
ipcMain.handle('tasks:save', (_, tasks) => {
  store.set('tasks', tasks);
  scheduleNotifications();
  return { ok: true };
});

ipcMain.handle('settings:get', () => store.get('settings', getDefaultSettings()));

ipcMain.handle('settings:save', async (_, s) => {
  const prev = store.get('settings', getDefaultSettings());
  const merged = { ...getDefaultSettings(), ...s };
  store.set('settings', merged);

  if (merged.alwaysOnTop !== prev.alwaysOnTop) {
    setPinState(merged.alwaysOnTop);
    refreshTrayMenu();
  }

  if (merged.autoStart !== prev.autoStart) {
    syncAutoLaunch(merged.autoStart);
  }

  if (!mainWindow?.isVisible()) showWidget(true);
  return { ok: true, settings: merged };
});

ipcMain.handle('settings:get-autostart', () => isAutoLaunchEnabled());

ipcMain.handle('settings:can-autostart', () => ({ available: canUseAutoStart() }));

ipcMain.on('win:hide', () => hideWindow());
ipcMain.on('win:quit', () => app.exit(0));

// Minimize button → collapse to a slim bar in place (stays on screen)
ipcMain.handle('win:set-collapsed', (_, collapsed) => setCollapsed(!!collapsed));

ipcMain.handle('win:toggle-pin', () => {
  const settings = store.get('settings', getDefaultSettings());
  const next = !settings.alwaysOnTop;
  store.set('settings', { ...settings, alwaysOnTop: next });
  setPinState(next);
  refreshTrayMenu();
  return next;
});

ipcMain.handle('win:get-state', () => ({
  alwaysOnTop: store.get('settings.alwaysOnTop', false),
  visible: mainWindow?.isVisible() ?? false,
}));

app.whenReady().then(async () => {
  createWindow();
  createTray();
  await bootstrapAutoStart();
  scheduleNotifications();

  const registered = globalShortcut.register('CommandOrControl+Shift+T', () => showOrFocusWindow(true));
  if (!registered) console.warn('Global shortcut Ctrl+Shift+T could not be registered');
});

app.on('window-all-closed', (e) => e.preventDefault());

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  notificationTimers.forEach(clearTimeout);
});
