/**
 * Pipeline Store - Manages pipeline state and log entries
 */

import { create } from 'zustand';
import { produce } from 'immer';
import { v4 as uuidv4 } from 'uuid';
import type {
  PipelineStatus,
  PipelineEvent,
  PipelineStage,
  PipelineProgress,
  LogEntry,
} from '../../shared/types/pipeline';

interface PipelineState {
  // Current pipeline status
  status: PipelineStatus;

  // Log entries
  logs: LogEntry[];
  maxLogs: number;

  // Batch progress
  batchProgress: {
    isActive: boolean;
    currentFile: number;
    totalFiles: number;
    currentFilename: string;
    completedDurations: number[];
  };

  // Actions
  setStatus: (status: Partial<PipelineStatus>) => void;
  setStage: (stage: PipelineStage) => void;
  setProgress: (progress: PipelineProgress) => void;
  setRunning: (isRunning: boolean) => void;
  setPaused: (isPaused: boolean) => void;
  setCurrentJobId: (jobId: string | null) => void;

  // Log actions
  addLog: (level: LogEntry['level'], message: string, source?: LogEntry['source']) => void;
  clearLogs: () => void;
  setMaxLogs: (max: number) => void;

  // Batch actions
  startBatch: (totalFiles: number) => void;
  updateBatchFile: (fileIndex: number, filename: string) => void;
  completeBatchFile: (durationMs: number) => void;
  endBatch: () => void;

  // Event handling
  handlePipelineEvent: (event: PipelineEvent) => void;

  // Reset
  reset: () => void;
}

const DEFAULT_STATUS: PipelineStatus = {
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

export const usePipelineStore = create<PipelineState>((set, get) => ({
  status: DEFAULT_STATUS,
  logs: [],
  maxLogs: 1000,
  batchProgress: {
    isActive: false,
    currentFile: 0,
    totalFiles: 0,
    currentFilename: '',
    completedDurations: [],
  },

  // Status actions
  setStatus: (status) =>
    set(
      produce((state: PipelineState) => {
        state.status = { ...state.status, ...status };
      })
    ),

  setStage: (stage) =>
    set(
      produce((state: PipelineState) => {
        state.status.stage = stage;
        state.status.progress.stage = stage;
      })
    ),

  setProgress: (progress) =>
    set(
      produce((state: PipelineState) => {
        state.status.progress = progress;
        // Update estimated end time based on progress
        if (progress.fps > 0 && progress.totalFrames > 0) {
          const remainingFrames = progress.totalFrames - progress.currentFrame;
          const remainingSeconds = remainingFrames / progress.fps;
          state.status.estimatedEndTime = Date.now() + remainingSeconds * 1000;
        }
      })
    ),

  setRunning: (isRunning) =>
    set(
      produce((state: PipelineState) => {
        state.status.isRunning = isRunning;
        if (isRunning) {
          state.status.startTime = Date.now();
        } else {
          state.status.estimatedEndTime = null;
        }
      })
    ),

  setPaused: (isPaused) =>
    set(
      produce((state: PipelineState) => {
        state.status.isPaused = isPaused;
      })
    ),

  setCurrentJobId: (jobId) =>
    set(
      produce((state: PipelineState) => {
        state.status.currentJobId = jobId;
      })
    ),

  // Log actions
  addLog: (level, message, source) =>
    set(
      produce((state: PipelineState) => {
        const entry: LogEntry = {
          id: uuidv4(),
          timestamp: Date.now(),
          level,
          message,
          source,
        };
        state.logs.push(entry);
        // Trim logs if exceeding max
        if (state.logs.length > state.maxLogs) {
          state.logs = state.logs.slice(-state.maxLogs);
        }
      })
    ),

  clearLogs: () => set({ logs: [] }),

  setMaxLogs: (max) => set({ maxLogs: max }),

  // Batch actions
  startBatch: (totalFiles) =>
    set(
      produce((state: PipelineState) => {
        state.batchProgress = {
          isActive: true,
          currentFile: 0,
          totalFiles,
          currentFilename: '',
          completedDurations: [],
        };
      })
    ),

  updateBatchFile: (fileIndex, filename) =>
    set(
      produce((state: PipelineState) => {
        state.batchProgress.currentFile = fileIndex;
        state.batchProgress.currentFilename = filename;
      })
    ),

  completeBatchFile: (durationMs) =>
    set(
      produce((state: PipelineState) => {
        state.batchProgress.completedDurations.push(durationMs);
      })
    ),

  endBatch: () =>
    set(
      produce((state: PipelineState) => {
        state.batchProgress.isActive = false;
      })
    ),

  // Event handling
  handlePipelineEvent: (event) => {
    const state = get();

    switch (event.type) {
      case 'job:started':
        set(
          produce((s: PipelineState) => {
            s.status.isRunning = true;
            s.status.currentJobId = event.jobId;
            s.status.stage = 'processing';
            s.status.startTime = Date.now();
            s.status.progress = {
              stage: 'processing',
              currentFrame: 0,
              totalFrames: event.totalFrames,
              fps: 0,
              percentage: 0,
            };
          })
        );
        state.addLog('info', `Started processing: ${event.inputFile}`, 'system');
        break;

      case 'job:completed':
        set(
          produce((s: PipelineState) => {
            s.status.isRunning = false;
            s.status.stage = 'complete';
            s.status.progress.stage = 'complete';
            s.status.progress.percentage = 100;
          })
        );
        state.addLog('info', `Completed: ${event.outputFile} (${(event.durationMs / 1000).toFixed(1)}s)`, 'system');
        break;

      case 'job:failed':
        set(
          produce((s: PipelineState) => {
            s.status.isRunning = false;
            s.status.stage = 'failed';
            s.status.progress.stage = 'failed';
          })
        );
        state.addLog('error', `Failed at ${event.stage}: ${event.error}`, 'system');
        break;

      case 'job:cancelled':
        set(
          produce((s: PipelineState) => {
            s.status.isRunning = false;
            s.status.stage = 'idle';
          })
        );
        state.addLog('warn', `Job cancelled: ${event.jobId}`, 'system');
        break;

      case 'progress:rewrap':
        set(
          produce((s: PipelineState) => {
            s.status.stage = 'rewrap';
            s.status.progress = {
              stage: 'rewrap',
              currentFrame: event.currentFrame,
              totalFrames: event.totalFrames,
              fps: 0,
              percentage: event.percentage,
            };
          })
        );
        break;

      case 'progress:processing':
      case 'progress:encoding':
        set(
          produce((s: PipelineState) => {
            const stage = event.type === 'progress:processing' ? 'processing' : 'encoding';
            s.status.stage = stage;
            s.status.progress = {
              stage,
              currentFrame: event.currentFrame,
              totalFrames: event.totalFrames,
              fps: event.fps,
              percentage: event.percentage,
            };
          })
        );
        break;

      case 'batch:started':
        state.startBatch(event.totalFiles);
        state.addLog('info', `Starting batch processing: ${event.totalFiles} files`, 'system');
        break;

      case 'batch:file-started':
        state.updateBatchFile(event.fileIndex, event.filename);
        state.addLog('info', `Processing file ${event.fileIndex + 1}/${event.totalFiles}: ${event.filename}`, 'system');
        break;

      case 'batch:file-completed':
        state.completeBatchFile(event.durationMs);
        break;

      case 'batch:completed':
        state.endBatch();
        state.addLog(
          'info',
          `Batch complete: ${event.successCount}/${event.totalFiles} succeeded, ${event.failCount} failed`,
          'system'
        );
        break;

      case 'log:info':
        state.addLog('info', event.message);
        break;

      case 'log:warn':
        state.addLog('warn', event.message);
        break;

      case 'log:error':
        state.addLog('error', event.message);
        break;

      case 'log:debug':
        state.addLog('debug', event.message);
        break;
    }
  },

  // Reset
  reset: () =>
    set({
      status: DEFAULT_STATUS,
      logs: [],
      batchProgress: {
        isActive: false,
        currentFile: 0,
        totalFiles: 0,
        currentFilename: '',
        completedDurations: [],
      },
    }),
}));
