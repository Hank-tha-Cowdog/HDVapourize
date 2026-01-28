/**
 * Queue Store - Manages batch processing queue with persistence
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { produce } from 'immer';
import { v4 as uuidv4 } from 'uuid';
import type {
  QueueItem,
  QueueItemStatus,
  QueueState,
  QueueSettings,
  QueueStats,
} from '../../shared/types/queue';
import type { ProcessingParameters } from '../../shared/types/parameters';
import type { PipelineProgress, PipelineStage } from '../../shared/types/pipeline';

interface QueueStoreState extends QueueState {
  // Actions
  addItems: (
    items: Array<{
      inputPath: string;
      outputPath: string;
      parameters: Omit<ProcessingParameters, 'io'>;
    }>,
    batchId?: string
  ) => void;
  removeItems: (itemIds: string[]) => void;
  clearItems: (filter?: QueueItemStatus) => void;
  reorderItem: (itemId: string, newIndex: number) => void;
  retryItems: (itemIds: string[]) => void;

  // Item updates
  updateItemStatus: (itemId: string, status: QueueItemStatus) => void;
  updateItemProgress: (itemId: string, progress: PipelineProgress) => void;
  setItemError: (itemId: string, error: string, stage?: PipelineStage) => void;
  setItemCompleted: (itemId: string, outputPath: string, durationMs: number) => void;

  // Queue control
  startProcessing: () => void;
  pauseProcessing: () => void;
  resumeProcessing: () => void;
  stopProcessing: () => void;
  setCurrentItem: (itemId: string | null) => void;

  // Settings
  updateSettings: (settings: Partial<QueueSettings>) => void;

  // Stats
  recalculateStats: () => void;
}

const DEFAULT_SETTINGS: QueueSettings = {
  autoStart: false,
  pauseOnError: false,
  maxRetries: 0,
  retryDelay: 1000,
};

const DEFAULT_STATS: QueueStats = {
  totalItems: 0,
  completedItems: 0,
  failedItems: 0,
  pendingItems: 0,
  processingItems: 0,
  totalProcessingTime: 0,
  averageProcessingTime: 0,
  estimatedTimeRemaining: 0,
};

export const useQueueStore = create<QueueStoreState>()(
  persist(
    (set, get) => ({
      items: [],
      isProcessing: false,
      isPaused: false,
      currentItemId: null,
      stats: DEFAULT_STATS,
      settings: DEFAULT_SETTINGS,

      // Add items to queue
      addItems: (items, batchId) => {
        const newBatchId = batchId || uuidv4();
        const timestamp = Date.now();

        const newItems: QueueItem[] = items.map((item, index) => ({
          id: uuidv4(),
          inputPath: item.inputPath,
          outputPath: item.outputPath,
          filename: item.inputPath.split('/').pop() || item.inputPath,
          parameters: item.parameters,
          status: 'pending' as const,
          progress: {
            stage: 'idle' as const,
            currentFrame: 0,
            totalFrames: 0,
            fps: 0,
            percentage: 0,
          },
          addedAt: timestamp + index, // Preserve order
          batchId: newBatchId,
          priority: timestamp + index,
        }));

        set(
          produce((state: QueueStoreState) => {
            state.items.push(...newItems);
          })
        );
        get().recalculateStats();
      },

      // Remove items from queue
      removeItems: (itemIds) => {
        set(
          produce((state: QueueStoreState) => {
            state.items = state.items.filter((item) => !itemIds.includes(item.id));
            if (state.currentItemId && itemIds.includes(state.currentItemId)) {
              state.currentItemId = null;
            }
          })
        );
        get().recalculateStats();
      },

      // Clear items by status
      clearItems: (filter) => {
        set(
          produce((state: QueueStoreState) => {
            if (filter) {
              state.items = state.items.filter((item) => item.status !== filter);
            } else {
              state.items = state.items.filter((item) => item.status === 'processing');
            }
          })
        );
        get().recalculateStats();
      },

      // Reorder item in queue
      reorderItem: (itemId, newIndex) => {
        set(
          produce((state: QueueStoreState) => {
            const currentIndex = state.items.findIndex((item) => item.id === itemId);
            if (currentIndex === -1 || currentIndex === newIndex) return;

            const [item] = state.items.splice(currentIndex, 1);
            state.items.splice(newIndex, 0, item);

            // Update priorities based on new order
            state.items.forEach((item, index) => {
              item.priority = index;
            });
          })
        );
      },

      // Retry failed items
      retryItems: (itemIds) => {
        set(
          produce((state: QueueStoreState) => {
            state.items.forEach((item) => {
              if (itemIds.includes(item.id) && (item.status === 'failed' || item.status === 'cancelled')) {
                item.status = 'pending';
                item.error = undefined;
                item.failedStage = undefined;
                item.result = undefined;
                item.progress = {
                  stage: 'idle',
                  currentFrame: 0,
                  totalFrames: 0,
                  fps: 0,
                  percentage: 0,
                };
              }
            });
          })
        );
        get().recalculateStats();
      },

      // Update item status
      updateItemStatus: (itemId, status) => {
        set(
          produce((state: QueueStoreState) => {
            const item = state.items.find((i) => i.id === itemId);
            if (item) {
              item.status = status;
              if (status === 'processing') {
                item.startedAt = Date.now();
              }
            }
          })
        );
        get().recalculateStats();
      },

      // Update item progress
      updateItemProgress: (itemId, progress) => {
        set(
          produce((state: QueueStoreState) => {
            const item = state.items.find((i) => i.id === itemId);
            if (item) {
              item.progress = progress;
            }
          })
        );
      },

      // Set item error
      setItemError: (itemId, error, stage) => {
        set(
          produce((state: QueueStoreState) => {
            const item = state.items.find((i) => i.id === itemId);
            if (item) {
              item.status = 'failed';
              item.error = error;
              item.failedStage = stage;
              item.completedAt = Date.now();
            }
          })
        );
        get().recalculateStats();
      },

      // Set item completed
      setItemCompleted: (itemId, outputPath, _durationMs) => {
        set(
          produce((state: QueueStoreState) => {
            const item = state.items.find((i) => i.id === itemId);
            if (item) {
              item.status = 'completed';
              item.completedAt = Date.now();
              item.outputPath = outputPath;
              item.progress = {
                stage: 'complete',
                currentFrame: item.progress.totalFrames,
                totalFrames: item.progress.totalFrames,
                fps: 0,
                percentage: 100,
              };
            }
          })
        );
        get().recalculateStats();
      },

      // Queue control
      startProcessing: () => {
        set({ isProcessing: true, isPaused: false });
      },

      pauseProcessing: () => {
        set({ isPaused: true });
      },

      resumeProcessing: () => {
        set({ isPaused: false });
      },

      stopProcessing: () => {
        set(
          produce((state: QueueStoreState) => {
            state.isProcessing = false;
            state.isPaused = false;
            state.currentItemId = null;
            // Mark processing items as cancelled
            state.items.forEach((item) => {
              if (item.status === 'processing') {
                item.status = 'cancelled';
              }
            });
          })
        );
        get().recalculateStats();
      },

      setCurrentItem: (itemId) => {
        set({ currentItemId: itemId });
      },

      // Update settings
      updateSettings: (settings) => {
        set(
          produce((state: QueueStoreState) => {
            state.settings = { ...state.settings, ...settings };
          })
        );
      },

      // Recalculate stats
      recalculateStats: () => {
        const { items } = get();

        const totalItems = items.length;
        const completedItems = items.filter((i) => i.status === 'completed').length;
        const failedItems = items.filter((i) => i.status === 'failed').length;
        const pendingItems = items.filter((i) => i.status === 'pending').length;
        const processingItems = items.filter((i) => i.status === 'processing').length;

        // Calculate processing time from completed items
        const completedWithTime = items.filter(
          (i) => i.status === 'completed' && i.startedAt && i.completedAt
        );
        const totalProcessingTime = completedWithTime.reduce(
          (sum, i) => sum + ((i.completedAt || 0) - (i.startedAt || 0)),
          0
        );
        const averageProcessingTime =
          completedWithTime.length > 0 ? totalProcessingTime / completedWithTime.length : 0;

        // Estimate remaining time
        const remainingItems = pendingItems + processingItems;
        const estimatedTimeRemaining = remainingItems * averageProcessingTime;

        set({
          stats: {
            totalItems,
            completedItems,
            failedItems,
            pendingItems,
            processingItems,
            totalProcessingTime,
            averageProcessingTime,
            estimatedTimeRemaining,
          },
        });
      },
    }),
    {
      name: 'hdvapourize-queue',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items.filter((i) => i.status !== 'processing'), // Don't persist processing items
        settings: state.settings,
      }),
    }
  )
);
