/**
 * IPC channel definitions and types for Electron communication
 */

import type { ProcessingParameters } from './parameters';
import type { PipelineCommand, VideoInfo, PipelineStatus } from './pipeline';
import type { QueueItem, QueueCommand, QueueState } from './queue';
import type { Preset, PresetCommand } from './presets';

// IPC Channel names
export const IPC_CHANNELS = {
  // Pipeline channels
  PIPELINE_START: 'pipeline:start',
  PIPELINE_COMMAND: 'pipeline:command',
  PIPELINE_EVENT: 'pipeline:event',
  PIPELINE_STATUS: 'pipeline:status',
  PIPELINE_GET_VIDEO_INFO: 'pipeline:get-video-info',

  // Queue channels
  QUEUE_COMMAND: 'queue:command',
  QUEUE_STATE: 'queue:state',
  QUEUE_ITEM_UPDATE: 'queue:item-update',

  // Preset channels
  PRESET_COMMAND: 'preset:command',
  PRESET_LIST: 'preset:list',
  PRESET_LOAD: 'preset:load',

  // Preview channels
  PREVIEW_EXTRACT_FRAME: 'preview:extract-frame',
  PREVIEW_PROCESS_FRAME: 'preview:process-frame',
  PREVIEW_CLEAR_CACHE: 'preview:clear-cache',

  // Filesystem channels
  FS_SELECT_FILE: 'fs:select-file',
  FS_SELECT_DIRECTORY: 'fs:select-directory',
  FS_SCAN_DIRECTORY: 'fs:scan-directory',
  FS_CHECK_PATH: 'fs:check-path',
  FS_GET_VIDEO_FILES: 'fs:get-video-files',

  // App channels
  APP_GET_VERSION: 'app:get-version',
  APP_GET_PATHS: 'app:get-paths',
  APP_CHECK_DEPENDENCIES: 'app:check-dependencies',
  APP_OPEN_EXTERNAL: 'app:open-external',

  // Settings channels
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',

  // Window channels
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
} as const;

// Type-safe IPC request/response types
export interface IPCRequests {
  // Pipeline
  [IPC_CHANNELS.PIPELINE_START]: { parameters: ProcessingParameters };
  [IPC_CHANNELS.PIPELINE_COMMAND]: PipelineCommand;
  [IPC_CHANNELS.PIPELINE_GET_VIDEO_INFO]: { filePath: string };

  // Queue
  [IPC_CHANNELS.QUEUE_COMMAND]: QueueCommand;

  // Presets
  [IPC_CHANNELS.PRESET_COMMAND]: PresetCommand;
  [IPC_CHANNELS.PRESET_LOAD]: { presetId: string };

  // Preview
  [IPC_CHANNELS.PREVIEW_EXTRACT_FRAME]: { filePath: string; frameNumber: number };
  [IPC_CHANNELS.PREVIEW_PROCESS_FRAME]: { filePath: string; frameNumber: number; parameters: Omit<ProcessingParameters, 'io'> };

  // Filesystem
  [IPC_CHANNELS.FS_SELECT_FILE]: { filters?: FileFilter[]; title?: string; defaultPath?: string };
  [IPC_CHANNELS.FS_SELECT_DIRECTORY]: { title?: string; defaultPath?: string };
  [IPC_CHANNELS.FS_SCAN_DIRECTORY]: { dirPath: string; recursive: boolean; extensions?: string[] };
  [IPC_CHANNELS.FS_CHECK_PATH]: { path: string };
  [IPC_CHANNELS.FS_GET_VIDEO_FILES]: { dirPath: string; recursive: boolean };

  // App
  [IPC_CHANNELS.APP_OPEN_EXTERNAL]: { url: string };

  // Settings
  [IPC_CHANNELS.SETTINGS_GET]: { key: string };
  [IPC_CHANNELS.SETTINGS_SET]: { key: string; value: unknown };
}

export interface IPCResponses {
  // Pipeline
  [IPC_CHANNELS.PIPELINE_START]: { success: boolean; jobId?: string; error?: string };
  [IPC_CHANNELS.PIPELINE_COMMAND]: { success: boolean; error?: string };
  [IPC_CHANNELS.PIPELINE_STATUS]: PipelineStatus;
  [IPC_CHANNELS.PIPELINE_GET_VIDEO_INFO]: { success: boolean; info?: VideoInfo; error?: string };

  // Queue
  [IPC_CHANNELS.QUEUE_COMMAND]: { success: boolean; error?: string };
  [IPC_CHANNELS.QUEUE_STATE]: QueueState;
  [IPC_CHANNELS.QUEUE_ITEM_UPDATE]: QueueItem;

  // Presets
  [IPC_CHANNELS.PRESET_COMMAND]: { success: boolean; preset?: Preset; error?: string };
  [IPC_CHANNELS.PRESET_LIST]: Preset[];
  [IPC_CHANNELS.PRESET_LOAD]: { success: boolean; preset?: Preset; error?: string };

  // Preview
  [IPC_CHANNELS.PREVIEW_EXTRACT_FRAME]: { success: boolean; imagePath?: string; error?: string };
  [IPC_CHANNELS.PREVIEW_PROCESS_FRAME]: { success: boolean; imagePath?: string; error?: string };

  // Filesystem
  [IPC_CHANNELS.FS_SELECT_FILE]: { cancelled: boolean; filePath?: string };
  [IPC_CHANNELS.FS_SELECT_DIRECTORY]: { cancelled: boolean; dirPath?: string };
  [IPC_CHANNELS.FS_SCAN_DIRECTORY]: { files: string[] };
  [IPC_CHANNELS.FS_CHECK_PATH]: { exists: boolean; isFile: boolean; isDirectory: boolean };
  [IPC_CHANNELS.FS_GET_VIDEO_FILES]: { files: VideoFileInfo[] };

  // App
  [IPC_CHANNELS.APP_GET_VERSION]: { version: string };
  [IPC_CHANNELS.APP_GET_PATHS]: AppPaths;
  [IPC_CHANNELS.APP_CHECK_DEPENDENCIES]: DependencyStatus;

  // Settings
  [IPC_CHANNELS.SETTINGS_GET]: { value: unknown };
  [IPC_CHANNELS.SETTINGS_SET]: { success: boolean };
}

// Helper types
export interface FileFilter {
  name: string;
  extensions: string[];
}

export interface VideoFileInfo {
  path: string;
  filename: string;
  size: number;
  modifiedAt: number;
}

export interface AppPaths {
  app: string;
  userData: string;
  resources: string;
  scripts: string;
  presets: string;
  logs: string;
}

export interface DependencyStatus {
  vspipe: { available: boolean; version?: string; path?: string };
  ffmpeg: { available: boolean; version?: string; path?: string };
  ffprobe: { available: boolean; version?: string; path?: string };
  vapoursynth: { available: boolean; version?: string };
  plugins: {
    lsmas: boolean;
    nnedi3: boolean;
    mvtools: boolean;
    eedi3: boolean;
    removegrain: boolean;
    fmtconv: boolean;
    tivtc: boolean;
  };
  pythonLibs: {
    havsfunc: boolean;
    mvsfunc: boolean;
    adjust: boolean;
  };
}

// Video file extensions
export const VIDEO_EXTENSIONS = [
  'avi', 'mkv', 'mp4', 'mov', 'mxf', 'mpg', 'mpeg',
  'm2v', 'ts', 'mts', 'm2ts', 'vob', 'wmv', 'flv', 'webm'
] as const;

export const VIDEO_FILE_FILTERS: FileFilter[] = [
  {
    name: 'Video Files',
    extensions: [...VIDEO_EXTENSIONS],
  },
  {
    name: 'All Files',
    extensions: ['*'],
  },
];
