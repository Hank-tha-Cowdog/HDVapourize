/**
 * Queue types for batch processing
 */

import type { ProcessingParameters } from './parameters';
import type { PipelineProgress, PipelineStage, JobResult } from './pipeline';

export type QueueItemStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'paused';

export interface QueueItem {
  id: string;
  inputPath: string;
  outputPath: string;
  filename: string;
  // Parameters without I/O since those are per-item
  parameters: Omit<ProcessingParameters, 'io'>;
  status: QueueItemStatus;
  progress: PipelineProgress;
  // Metadata
  addedAt: number;
  startedAt?: number;
  completedAt?: number;
  // Results
  result?: JobResult;
  error?: string;
  failedStage?: PipelineStage;
  // Batch info
  batchId?: string; // Groups items from same batch add
  priority: number; // Lower = higher priority
}

export interface QueueState {
  items: QueueItem[];
  isProcessing: boolean;
  isPaused: boolean;
  currentItemId: string | null;
  // Batch statistics
  stats: QueueStats;
  // Settings
  settings: QueueSettings;
}

export interface QueueStats {
  totalItems: number;
  completedItems: number;
  failedItems: number;
  pendingItems: number;
  processingItems: number;
  totalProcessingTime: number; // ms
  averageProcessingTime: number; // ms per item
  estimatedTimeRemaining: number; // ms
}

export interface QueueSettings {
  autoStart: boolean; // Start processing when items added
  pauseOnError: boolean; // Pause queue on item failure
  maxRetries: number; // Retry failed items
  retryDelay: number; // ms between retries
}

// Queue commands
export type QueueCommand =
  | { action: 'add'; items: Omit<QueueItem, 'id' | 'addedAt' | 'status' | 'progress' | 'priority'>[] }
  | { action: 'remove'; itemIds: string[] }
  | { action: 'clear'; filter?: QueueItemStatus }
  | { action: 'reorder'; itemId: string; newIndex: number }
  | { action: 'retry'; itemIds: string[] }
  | { action: 'start' }
  | { action: 'pause' }
  | { action: 'resume' }
  | { action: 'stop' }
  | { action: 'skip' }; // Skip current item

// Default queue settings
export const DEFAULT_QUEUE_SETTINGS: QueueSettings = {
  autoStart: false,
  pauseOnError: false,
  maxRetries: 0,
  retryDelay: 1000,
};

// Default queue stats
export const DEFAULT_QUEUE_STATS: QueueStats = {
  totalItems: 0,
  completedItems: 0,
  failedItems: 0,
  pendingItems: 0,
  processingItems: 0,
  totalProcessingTime: 0,
  averageProcessingTime: 0,
  estimatedTimeRemaining: 0,
};

// Helper to create a new queue item
export function createQueueItem(
  inputPath: string,
  outputPath: string,
  parameters: Omit<ProcessingParameters, 'io'>,
  batchId?: string
): Omit<QueueItem, 'id'> {
  const filename = inputPath.split('/').pop() || inputPath;
  return {
    inputPath,
    outputPath,
    filename,
    parameters,
    status: 'pending',
    progress: {
      stage: 'idle',
      currentFrame: 0,
      totalFrames: 0,
      fps: 0,
      percentage: 0,
    },
    addedAt: Date.now(),
    batchId,
    priority: Date.now(), // FIFO by default
  };
}
