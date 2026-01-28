/**
 * Preview IPC handlers
 * Handles communication for frame preview extraction
 */

import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/types/ipc';
import type { ProcessingParameters } from '../../shared/types/parameters';
import { PluginManager } from '../services/plugins/PluginManager';
import { PreviewService } from '../services/preview/PreviewService';

let previewService: PreviewService | null = null;

export function registerPreviewIPC(pluginManager: PluginManager): void {
  // Initialize preview service
  previewService = new PreviewService(pluginManager);

  // Extract a frame from source video
  ipcMain.handle(
    IPC_CHANNELS.PREVIEW_EXTRACT_FRAME,
    async (_event, { filePath, frameNumber }: { filePath: string; frameNumber: number }) => {
      if (!previewService) {
        return { success: false, error: 'Preview service not initialized' };
      }

      try {
        const imagePath = await previewService.extractFrame(filePath, frameNumber);
        return { success: true, imagePath };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: message };
      }
    }
  );

  // Process and extract a frame with current parameters
  ipcMain.handle(
    IPC_CHANNELS.PREVIEW_PROCESS_FRAME,
    async (
      _event,
      {
        filePath,
        frameNumber,
        parameters,
      }: {
        filePath: string;
        frameNumber: number;
        parameters: Omit<ProcessingParameters, 'io'>;
      }
    ) => {
      if (!previewService) {
        return { success: false, error: 'Preview service not initialized' };
      }

      try {
        const imagePath = await previewService.processFrame(filePath, frameNumber, parameters);
        return { success: true, imagePath };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: message };
      }
    }
  );

  // Clear preview cache
  ipcMain.handle(IPC_CHANNELS.PREVIEW_CLEAR_CACHE, async () => {
    if (!previewService) {
      return { success: false, error: 'Preview service not initialized' };
    }

    try {
      await previewService.clearCache();
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, error: message };
    }
  });
}

export function getPreviewService(): PreviewService | null {
  return previewService;
}
