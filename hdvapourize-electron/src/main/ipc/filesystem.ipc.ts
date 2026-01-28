/**
 * Filesystem IPC handlers
 * Handles file and directory selection and scanning
 */

import { ipcMain, dialog, BrowserWindow } from 'electron';
import { existsSync, statSync, readdirSync } from 'fs';
import { join, extname, basename } from 'path';
import { IPC_CHANNELS, VIDEO_EXTENSIONS } from '../../shared/types/ipc';
import type { FileFilter, VideoFileInfo } from '../../shared/types/ipc';

export function registerFilesystemIPC(): void {
  // Select file dialog
  ipcMain.handle(
    IPC_CHANNELS.FS_SELECT_FILE,
    async (
      _event,
      { filters, title, defaultPath }: { filters?: FileFilter[]; title?: string; defaultPath?: string }
    ) => {
      const window = BrowserWindow.getFocusedWindow();

      const result = await dialog.showOpenDialog(window!, {
        properties: ['openFile'],
        title: title || 'Select File',
        defaultPath,
        filters: filters || [
          {
            name: 'Video Files',
            extensions: [...VIDEO_EXTENSIONS],
          },
          {
            name: 'All Files',
            extensions: ['*'],
          },
        ],
      });

      if (result.canceled || result.filePaths.length === 0) {
        return { cancelled: true };
      }

      return { cancelled: false, filePath: result.filePaths[0] };
    }
  );

  // Select directory dialog
  ipcMain.handle(
    IPC_CHANNELS.FS_SELECT_DIRECTORY,
    async (_event, { title, defaultPath }: { title?: string; defaultPath?: string }) => {
      const window = BrowserWindow.getFocusedWindow();

      const result = await dialog.showOpenDialog(window!, {
        properties: ['openDirectory', 'createDirectory'],
        title: title || 'Select Directory',
        defaultPath,
      });

      if (result.canceled || result.filePaths.length === 0) {
        return { cancelled: true };
      }

      return { cancelled: false, dirPath: result.filePaths[0] };
    }
  );

  // Scan directory for files
  ipcMain.handle(
    IPC_CHANNELS.FS_SCAN_DIRECTORY,
    async (
      _event,
      {
        dirPath,
        recursive,
        extensions,
      }: {
        dirPath: string;
        recursive: boolean;
        extensions?: string[];
      }
    ) => {
      const files: string[] = [];
      const allowedExtensions = extensions || [...VIDEO_EXTENSIONS];

      function scanDir(dir: string): void {
        try {
          const entries = readdirSync(dir, { withFileTypes: true });

          for (const entry of entries) {
            const fullPath = join(dir, entry.name);

            if (entry.isDirectory() && recursive) {
              scanDir(fullPath);
            } else if (entry.isFile()) {
              const ext = extname(entry.name).toLowerCase().slice(1);
              if (allowedExtensions.includes(ext)) {
                files.push(fullPath);
              }
            }
          }
        } catch (error) {
          console.error(`Error scanning directory ${dir}:`, error);
        }
      }

      scanDir(dirPath);

      // Sort by filename
      files.sort((a, b) => basename(a).localeCompare(basename(b)));

      return { files };
    }
  );

  // Check path existence and type
  ipcMain.handle(IPC_CHANNELS.FS_CHECK_PATH, async (_event, { path }: { path: string }) => {
    try {
      if (!existsSync(path)) {
        return { exists: false, isFile: false, isDirectory: false };
      }

      const stats = statSync(path);
      return {
        exists: true,
        isFile: stats.isFile(),
        isDirectory: stats.isDirectory(),
      };
    } catch {
      return { exists: false, isFile: false, isDirectory: false };
    }
  });

  // Get video files with metadata
  ipcMain.handle(
    IPC_CHANNELS.FS_GET_VIDEO_FILES,
    async (_event, { dirPath, recursive }: { dirPath: string; recursive: boolean }) => {
      const files: VideoFileInfo[] = [];

      function scanDir(dir: string): void {
        try {
          const entries = readdirSync(dir, { withFileTypes: true });

          for (const entry of entries) {
            const fullPath = join(dir, entry.name);

            if (entry.isDirectory() && recursive) {
              scanDir(fullPath);
            } else if (entry.isFile()) {
              const ext = extname(entry.name).toLowerCase().slice(1);
              if (VIDEO_EXTENSIONS.includes(ext as (typeof VIDEO_EXTENSIONS)[number])) {
                try {
                  const stats = statSync(fullPath);
                  files.push({
                    path: fullPath,
                    filename: entry.name,
                    size: stats.size,
                    modifiedAt: stats.mtimeMs,
                  });
                } catch {
                  // Skip files we can't stat
                }
              }
            }
          }
        } catch (error) {
          console.error(`Error scanning directory ${dir}:`, error);
        }
      }

      scanDir(dirPath);

      // Sort by filename
      files.sort((a, b) => a.filename.localeCompare(b.filename));

      return { files };
    }
  );
}
