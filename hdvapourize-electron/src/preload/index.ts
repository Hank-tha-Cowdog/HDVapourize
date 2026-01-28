/**
 * Preload script - Exposes secure IPC methods to renderer via contextBridge
 */

import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';
import { IPC_CHANNELS } from '../shared/types/ipc';
import type { ProcessingParameters } from '../shared/types/parameters';
import type { PipelineCommand, PipelineEvent, PipelineStatus, VideoInfo } from '../shared/types/pipeline';
import type { QueueCommand, QueueState, QueueItem } from '../shared/types/queue';
import type { Preset, PresetCommand } from '../shared/types/presets';
import type { FileFilter, VideoFileInfo, AppPaths, DependencyStatus } from '../shared/types/ipc';

// Type definitions for the exposed API
export interface ElectronAPI {
  // Pipeline
  pipeline: {
    start: (parameters: ProcessingParameters) => Promise<{ success: boolean; jobId?: string; error?: string }>;
    command: (command: PipelineCommand) => Promise<{ success: boolean; error?: string }>;
    getStatus: () => Promise<PipelineStatus>;
    getVideoInfo: (filePath: string) => Promise<{ success: boolean; info?: VideoInfo; error?: string }>;
    onEvent: (callback: (event: PipelineEvent) => void) => () => void;
  };

  // Queue
  queue: {
    command: (command: QueueCommand) => Promise<{ success: boolean; error?: string }>;
    getState: () => Promise<QueueState>;
    onStateChange: (callback: (state: QueueState) => void) => () => void;
    onItemUpdate: (callback: (item: QueueItem) => void) => () => void;
  };

  // Presets
  presets: {
    list: () => Promise<Preset[]>;
    load: (presetId: string) => Promise<{ success: boolean; preset?: Preset; error?: string }>;
    command: (command: PresetCommand) => Promise<{ success: boolean; preset?: Preset; error?: string }>;
  };

  // Preview
  preview: {
    extractFrame: (filePath: string, frameNumber: number) => Promise<{ success: boolean; imagePath?: string; error?: string }>;
    processFrame: (filePath: string, frameNumber: number, parameters: Omit<ProcessingParameters, 'io'>) => Promise<{ success: boolean; imagePath?: string; error?: string }>;
    clearCache: () => Promise<{ success: boolean; error?: string }>;
  };

  // Filesystem
  fs: {
    selectFile: (options?: { filters?: FileFilter[]; title?: string; defaultPath?: string }) => Promise<{ cancelled: boolean; filePath?: string }>;
    selectDirectory: (options?: { title?: string; defaultPath?: string }) => Promise<{ cancelled: boolean; dirPath?: string }>;
    scanDirectory: (dirPath: string, recursive: boolean, extensions?: string[]) => Promise<{ files: string[] }>;
    checkPath: (path: string) => Promise<{ exists: boolean; isFile: boolean; isDirectory: boolean }>;
    getVideoFiles: (dirPath: string, recursive: boolean) => Promise<{ files: VideoFileInfo[] }>;
  };

  // App
  app: {
    getVersion: () => Promise<{ version: string }>;
    getPaths: () => Promise<AppPaths>;
    checkDependencies: () => Promise<DependencyStatus>;
    openExternal: (url: string) => Promise<void>;
  };

  // Settings
  settings: {
    get: (key: string) => Promise<{ value: unknown }>;
    set: (key: string, value: unknown) => Promise<{ success: boolean }>;
  };

  // Window
  window: {
    minimize: () => void;
    maximize: () => void;
    close: () => void;
  };
}

// Create the API object
const electronAPI: ElectronAPI = {
  // Pipeline
  pipeline: {
    start: (parameters) =>
      ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_START, { parameters }),
    command: (command) =>
      ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_COMMAND, command),
    getStatus: () =>
      ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_STATUS),
    getVideoInfo: (filePath) =>
      ipcRenderer.invoke(IPC_CHANNELS.PIPELINE_GET_VIDEO_INFO, { filePath }),
    onEvent: (callback) => {
      const listener = (_event: IpcRendererEvent, pipelineEvent: PipelineEvent) => {
        callback(pipelineEvent);
      };
      ipcRenderer.on(IPC_CHANNELS.PIPELINE_EVENT, listener);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.PIPELINE_EVENT, listener);
      };
    },
  },

  // Queue
  queue: {
    command: (command) =>
      ipcRenderer.invoke(IPC_CHANNELS.QUEUE_COMMAND, command),
    getState: () =>
      ipcRenderer.invoke(IPC_CHANNELS.QUEUE_STATE),
    onStateChange: (callback) => {
      const listener = (_event: IpcRendererEvent, state: QueueState) => {
        callback(state);
      };
      ipcRenderer.on(IPC_CHANNELS.QUEUE_STATE, listener);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.QUEUE_STATE, listener);
      };
    },
    onItemUpdate: (callback) => {
      const listener = (_event: IpcRendererEvent, item: QueueItem) => {
        callback(item);
      };
      ipcRenderer.on(IPC_CHANNELS.QUEUE_ITEM_UPDATE, listener);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.QUEUE_ITEM_UPDATE, listener);
      };
    },
  },

  // Presets
  presets: {
    list: () =>
      ipcRenderer.invoke(IPC_CHANNELS.PRESET_LIST),
    load: (presetId) =>
      ipcRenderer.invoke(IPC_CHANNELS.PRESET_LOAD, { presetId }),
    command: (command) =>
      ipcRenderer.invoke(IPC_CHANNELS.PRESET_COMMAND, command),
  },

  // Preview
  preview: {
    extractFrame: (filePath, frameNumber) =>
      ipcRenderer.invoke(IPC_CHANNELS.PREVIEW_EXTRACT_FRAME, { filePath, frameNumber }),
    processFrame: (filePath, frameNumber, parameters) =>
      ipcRenderer.invoke(IPC_CHANNELS.PREVIEW_PROCESS_FRAME, { filePath, frameNumber, parameters }),
    clearCache: () =>
      ipcRenderer.invoke(IPC_CHANNELS.PREVIEW_CLEAR_CACHE),
  },

  // Filesystem
  fs: {
    selectFile: (options) =>
      ipcRenderer.invoke(IPC_CHANNELS.FS_SELECT_FILE, options || {}),
    selectDirectory: (options) =>
      ipcRenderer.invoke(IPC_CHANNELS.FS_SELECT_DIRECTORY, options || {}),
    scanDirectory: (dirPath, recursive, extensions) =>
      ipcRenderer.invoke(IPC_CHANNELS.FS_SCAN_DIRECTORY, { dirPath, recursive, extensions }),
    checkPath: (path) =>
      ipcRenderer.invoke(IPC_CHANNELS.FS_CHECK_PATH, { path }),
    getVideoFiles: (dirPath, recursive) =>
      ipcRenderer.invoke(IPC_CHANNELS.FS_GET_VIDEO_FILES, { dirPath, recursive }),
  },

  // App
  app: {
    getVersion: () =>
      ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),
    getPaths: () =>
      ipcRenderer.invoke(IPC_CHANNELS.APP_GET_PATHS),
    checkDependencies: () =>
      ipcRenderer.invoke(IPC_CHANNELS.APP_CHECK_DEPENDENCIES),
    openExternal: (url) =>
      ipcRenderer.invoke(IPC_CHANNELS.APP_OPEN_EXTERNAL, { url }),
  },

  // Settings
  settings: {
    get: (key) =>
      ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET, { key }),
    set: (key, value) =>
      ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, { key, value }),
  },

  // Window
  window: {
    minimize: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MINIMIZE),
    maximize: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MAXIMIZE),
    close: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_CLOSE),
  },
};

// Expose to renderer
contextBridge.exposeInMainWorld('electron', electronAPI);

// Type augmentation for window.electron
declare global {
  interface Window {
    electron: ElectronAPI;
  }
}
