/**
 * Pipeline IPC handlers
 * Handles communication between renderer and pipeline service
 */

import { ipcMain, BrowserWindow } from 'electron';
import { IPC_CHANNELS } from '../../shared/types/ipc';
import type { ProcessingParameters } from '../../shared/types/parameters';
import type { PipelineCommand } from '../../shared/types/pipeline';
import { PluginManager } from '../services/plugins/PluginManager';
import { PipelineService } from '../services/pipeline/PipelineService';

let pipelineService: PipelineService | null = null;

export function registerPipelineIPC(pluginManager: PluginManager): void {
  // Initialize pipeline service
  pipelineService = new PipelineService(pluginManager);

  // Forward pipeline events to renderer
  pipelineService.on('event', (event) => {
    const windows = BrowserWindow.getAllWindows();
    windows.forEach((win) => {
      win.webContents.send(IPC_CHANNELS.PIPELINE_EVENT, event);
    });
  });

  // Start pipeline
  ipcMain.handle(
    IPC_CHANNELS.PIPELINE_START,
    async (_event, { parameters }: { parameters: ProcessingParameters }) => {
      if (!pipelineService) {
        return { success: false, error: 'Pipeline service not initialized' };
      }

      try {
        const jobId = await pipelineService.startJob(parameters);
        return { success: true, jobId };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: message };
      }
    }
  );

  // Pipeline commands (pause, resume, cancel)
  ipcMain.handle(
    IPC_CHANNELS.PIPELINE_COMMAND,
    async (_event, command: PipelineCommand) => {
      if (!pipelineService) {
        return { success: false, error: 'Pipeline service not initialized' };
      }

      try {
        switch (command.action) {
          case 'pause':
            await pipelineService.pauseJob(command.jobId);
            break;
          case 'resume':
            await pipelineService.resumeJob(command.jobId);
            break;
          case 'cancel':
            await pipelineService.cancelJob(command.jobId);
            break;
          default:
            return { success: false, error: `Unknown action: ${command.action}` };
        }
        return { success: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: message };
      }
    }
  );

  // Get pipeline status
  ipcMain.handle(IPC_CHANNELS.PIPELINE_STATUS, async () => {
    if (!pipelineService) {
      return {
        isRunning: false,
        isPaused: false,
        currentJobId: null,
        stage: 'idle',
        progress: {
          stage: 'idle',
          currentFrame: 0,
          totalFrames: 0,
          fps: 0,
          percentage: 0,
        },
        startTime: null,
        estimatedEndTime: null,
      };
    }

    return pipelineService.getStatus();
  });

  // Get video file info
  ipcMain.handle(
    IPC_CHANNELS.PIPELINE_GET_VIDEO_INFO,
    async (_event, { filePath }: { filePath: string }) => {
      if (!pipelineService) {
        return { success: false, error: 'Pipeline service not initialized' };
      }

      try {
        const info = await pipelineService.getVideoInfo(filePath);
        return { success: true, info };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: message };
      }
    }
  );
}

export function getPipelineService(): PipelineService | null {
  return pipelineService;
}
