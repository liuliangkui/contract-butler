/**
 * AI管家 - Desktop Application (macOS / Windows)
 * Electron main process with integrated Express server.
 */

const { app, BrowserWindow, Menu, dialog, nativeImage, Tray } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');

// ─── Production mode ──────────────────────────────────────────────────────
process.env.NODE_ENV = 'production';

// Ensure writable database directory in user's app data folder
const userDataPath = app.getPath('userData');
process.env.DATABASE_DIR = path.join(userDataPath, 'data');

// Set cwd to userData so the server doesn't try to write into the .app bundle
try { process.chdir(userDataPath); } catch (_) {}

// Attempt to set DISABLE_HMR to prevent Vite watcher errors
process.env.DISABLE_HMR = 'true';

// ─── Embedded Express Server ──────────────────────────────────────────────
let serverError = '';
function startServer() {
  try {
    const serverPath = path.join(__dirname, 'dist', 'server.cjs');
    if (!fs.existsSync(serverPath)) {
      serverError = `Server bundle not found at ${serverPath}. Run "npm run build" first.`;
      return false;
    }
    require(serverPath);
    return true;
  } catch (err) {
    serverError = err.message || String(err);
    console.error('Failed to launch server:', err);
    return false;
  }
}

// ─── Health Check: poll until Express is ready ────────────────────────────
function waitForServer(url, maxAttempts = 30, intervalMs = 400) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      http.get(url, (res) => {
        if (res.statusCode === 200) {
          resolve(true);
        } else if (attempts < maxAttempts) {
          setTimeout(check, intervalMs);
        } else {
          reject(new Error(`Server returned ${res.statusCode} after ${maxAttempts} attempts`));
        }
      }).on('error', (err) => {
        if (attempts < maxAttempts) {
          setTimeout(check, intervalMs);
        } else {
          reject(new Error(`Server not reachable after ${maxAttempts} attempts: ${err.message}`));
        }
      });
    };
    check();
  });
}

// ─── App Window State Persistence ─────────────────────────────────────────
const stateFile = path.join(userDataPath, 'window-state.json');

function loadWindowState() {
  try {
    if (fs.existsSync(stateFile)) {
      return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    }
  } catch (_) {}
  return { width: 1280, height: 850 };
}

function saveWindowState(win) {
  try {
    const bounds = win.getBounds();
    fs.writeFileSync(stateFile, JSON.stringify({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      isMaximized: win.isMaximized(),
    }), 'utf8');
  } catch (_) {}
}

// ─── macOS Native Menu ────────────────────────────────────────────────────
function buildMenu(win) {
  const isMac = process.platform === 'darwin';
  const template = [
    // App menu (macOS only)
    ...(isMac ? [{
      label: app.getName(),
      submenu: [
        { role: 'about', label: '关于 AI管家' },
        { type: 'separator' },
        { role: 'hide', label: '隐藏' },
        { role: 'hideOthers', label: '隐藏其他' },
        { role: 'unhide', label: '显示全部' },
        { type: 'separator' },
        { role: 'quit', label: '退出 AI管家' },
      ],
    }] : []),
    // File
    {
      label: '文件',
      submenu: [
        {
          label: '数据导出备份',
          accelerator: 'CmdOrCtrl+E',
          click: () => win.webContents.executeJavaScript('window.__electronExport?.()'),
        },
        { type: 'separator' },
        isMac ? { role: 'close', label: '关闭窗口' } : { role: 'quit', label: '退出' },
      ],
    },
    // Edit
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' },
      ],
    },
    // View
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '重新加载' },
        { role: 'forceReload', label: '强制重新加载' },
        { role: 'toggleDevTools', label: '开发者工具' },
        { type: 'separator' },
        { role: 'resetZoom', label: '重置缩放' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全屏' },
      ],
    },
    // Window
    {
      label: '窗口',
      submenu: [
        { role: 'minimize', label: '最小化' },
        { role: 'zoom', label: '缩放' },
        ...(isMac ? [
          { type: 'separator' },
          { role: 'front', label: '全部置于顶层' },
        ] : [{ role: 'close', label: '关闭' }]),
      ],
    },
    // Help
    {
      label: '帮助',
      submenu: [
        {
          label: '关于 AI管家',
          click: () => {
            dialog.showMessageBox(win, {
              type: 'info',
              title: '关于 AI管家',
              message: 'AI管家 v1.0.0',
              detail: '企业级合同台账、收付核销与容差平账系统\n\n基于 Electron + React + SQLite\n完全离线运行，无需网络连接',
            });
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// ─── Create Main Window ───────────────────────────────────────────────────
let mainWindow;

function createWindow() {
  const state = loadWindowState();

  const isMac = process.platform === 'darwin';

  mainWindow = new BrowserWindow({
    width: state.width || 1280,
    height: state.height || 850,
    minWidth: 1024,
    minHeight: 700,
    title: 'AI管家 SaaS 综合台账大厅',
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  // Position if saved
  if (state.x !== undefined && state.y !== undefined) {
    mainWindow.setPosition(state.x, state.y);
  }
  if (state.isMaximized) {
    mainWindow.maximize();
  }

  // Build native menu
  buildMenu(mainWindow);

  // Load the app once server is ready
  const serverUrl = 'http://localhost:3000';
  const healthUrl = `${serverUrl}/api/health`;

  waitForServer(healthUrl)
    .then(() => {
      mainWindow.loadURL(serverUrl);
      mainWindow.once('ready-to-show', () => {
        mainWindow.show();
      });
    })
    .catch((err) => {
      console.error('Failed to connect to local server:', err);
      const detail = serverError ? `${serverError}` : (err.message || '未知错误');
      mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(`
        <html><body style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;background:#121215;color:#fff;flex-direction:column;gap:16px;">
          <h1>⚠️ 服务启动失败</h1>
          <p style="color:#999;max-width:400px;text-align:center;">${detail}</p>
          <button onclick="location.reload()" style="margin-top:8px;padding:8px 24px;border-radius:8px;border:none;background:#3370FF;color:#fff;cursor:pointer;">重试</button>
        </body></html>
      `)}`);
      mainWindow.show();
    });

  // Save window state on resize/move
  mainWindow.on('resize', () => saveWindowState(mainWindow));
  mainWindow.on('move', () => saveWindowState(mainWindow));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ─── App Lifecycle ────────────────────────────────────────────────────────
app.whenReady().then(() => {
  // Start Express server
  const serverStarted = startServer();
  if (!serverStarted) {
    dialog.showErrorBox('启动失败', '无法启动本地服务，请确认已执行 npm run build 编译服务端。');
    app.quit();
    return;
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // On macOS, keep app in Dock unless Cmd+Q
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  // Cleanup
});
