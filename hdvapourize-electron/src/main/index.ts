/**
 * Electron main process entry point
 */

import { app, BrowserWindow, ipcMain, shell, protocol, net } from 'electron';
import { join } from 'path';
import { pathToFileURL } from 'url';
import { PluginManager } from './services/plugins/PluginManager';
import { registerPipelineIPC } from './ipc/pipeline.ipc';
import { registerPresetsIPC } from './ipc/presets.ipc';
import { registerPreviewIPC } from './ipc/preview.ipc';
import { registerFilesystemIPC } from './ipc/filesystem.ipc';
import { IPC_CHANNELS } from '../shared/types/ipc';

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

// Disable sandbox in development (Linux SUID sandbox issue)
if (isDev && process.platform === 'linux') {
  app.commandLine.appendSwitch('no-sandbox');
}

// Register custom protocol scheme for serving preview images
// This must be called before app 'ready' event
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'preview',
    privileges: {
      secure: true,
      supportFetchAPI: true,
      bypassCSP: true,
      stream: true,
    },
  },
]);

let mainWindow: BrowserWindow | null = null;
let pluginManager: PluginManager | null = null;

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'HDVapourize',
    backgroundColor: '#0a0a0f',
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false, // Required for child_process in preload
    },
  });

  // Show window when ready to avoid visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Load the app
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function initializeApp(): Promise<void> {
  // Initialize plugin manager
  pluginManager = new PluginManager(app.isPackaged);

  try {
    await pluginManager.initialize();
    console.log('PluginManager initialized successfully');

    // Log dependency status
    const status = await pluginManager.checkDependencies();
    console.log('Dependency status:', JSON.stringify(status, null, 2));
  } catch (error) {
    console.error('Failed to initialize PluginManager:', error);
  }

  // Register IPC handlers
  registerPipelineIPC(pluginManager);
  registerPresetsIPC();
  registerPreviewIPC(pluginManager);
  registerFilesystemIPC();
  registerAppIPC();
  registerWindowIPC();
}

function registerAppIPC(): void {
  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => {
    return { version: app.getVersion() };
  });

  ipcMain.handle(IPC_CHANNELS.APP_GET_PATHS, () => {
    const resourcesPath = app.isPackaged
      ? join(process.resourcesPath)
      : join(__dirname, '../../..');

    return {
      app: app.getAppPath(),
      userData: app.getPath('userData'),
      resources: resourcesPath,
      scripts: join(resourcesPath, 'scripts'),
      presets: join(resourcesPath, 'presets'),
      logs: join(app.getPath('userData'), 'logs'),
    };
  });

  ipcMain.handle(IPC_CHANNELS.APP_CHECK_DEPENDENCIES, async () => {
    if (!pluginManager) {
      return {
        vspipe: { available: false },
        ffmpeg: { available: false },
        ffprobe: { available: false },
        vapoursynth: { available: false },
        plugins: { lsmas: false, nnedi3: false, mvtools: false },
        pythonLibs: { havsfunc: false, mvsfunc: false, adjust: false },
      };
    }
    return pluginManager.checkDependencies();
  });

  ipcMain.handle(IPC_CHANNELS.APP_OPEN_EXTERNAL, async (_event, { url }: { url: string }) => {
    await shell.openExternal(url);
  });
}

function registerWindowIPC(): void {
  ipcMain.on(IPC_CHANNELS.WINDOW_MINIMIZE, () => {
    mainWindow?.minimize();
  });

  ipcMain.on(IPC_CHANNELS.WINDOW_MAXIMIZE, () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });

  ipcMain.on(IPC_CHANNELS.WINDOW_CLOSE, () => {
    mainWindow?.close();
  });
}

// App lifecycle
app.whenReady().then(async () => {
  // Register protocol handler for preview:// URLs
  // Maps preview://path/to/file to local filesystem
  protocol.handle('preview', (request) => {
    const url = new URL(request.url);
    const filePath = decodeURIComponent(url.pathname);
    return net.fetch(pathToFileURL(filePath).href);
  });

  await initializeApp();
  createWindow();

  app.on('activate', () => {
    // On macOS, re-create window when dock icon clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // On macOS, keep app running until explicit quit
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  // Cleanup plugin manager
  pluginManager?.cleanup();
});

// Export for IPC handlers
export function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}

export function getPluginManager(): PluginManager | null {
  return pluginManager;
}
