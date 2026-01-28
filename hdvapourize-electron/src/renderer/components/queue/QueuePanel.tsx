import { useQueueStore, useParametersStore } from '../../stores';
import { QueueItemRow } from './QueueItem';

export function QueuePanel() {
  const {
    items,
    isProcessing,
    isPaused,
    currentItemId,
    stats,
    settings,
    addItems,
    removeItems,
    clearItems,
    reorderItem,
    retryItems,
    startProcessing,
    pauseProcessing,
    resumeProcessing,
    stopProcessing,
    updateSettings,
  } = useQueueStore();

  const parameters = useParametersStore((s) => s.parameters);

  const pendingItems = items.filter((i) => i.status === 'pending');
  const activeItems = items.filter((i) => i.status === 'processing');
  const completedItems = items.filter((i) => i.status === 'completed');
  const failedItems = items.filter((i) => i.status === 'failed' || i.status === 'cancelled');

  const handleAddCurrentFile = () => {
    if (!parameters.io.inputPath) return;
    const { io, ...rest } = parameters;
    addItems([{
      inputPath: io.inputPath,
      outputPath: io.outputPath || io.inputPath.replace(/\.[^.]+$/, '_processed.mov'),
      parameters: rest,
    }]);
  };

  const handleAddBatchFiles = async () => {
    if (!parameters.io.inputPath) return;
    try {
      const result = await window.electron.fs.getVideoFiles(parameters.io.inputPath, parameters.io.recursive);
      if (!result.files || result.files.length === 0) return;

      const { io, ...rest } = parameters;
      const outputDir = io.outputPath || io.inputPath;

      addItems(
        result.files.map((file) => ({
          inputPath: file.path,
          outputPath: `${outputDir}/${file.filename.replace(/\.[^.]+$/, '_processed.mov')}`,
          parameters: rest,
        }))
      );
    } catch {
      // File system error handled by IPC
    }
  };

  const handleMoveUp = (id: string) => {
    const idx = items.findIndex((i) => i.id === id);
    if (idx > 0) reorderItem(id, idx - 1);
  };

  const handleMoveDown = (id: string) => {
    const idx = items.findIndex((i) => i.id === id);
    if (idx < items.length - 1) reorderItem(id, idx + 1);
  };

  return (
    <div className="space-y-4">
      {/* Queue Controls */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Processing Queue</h3>
          <div className="flex items-center gap-2">
            {!isProcessing ? (
              <button
                onClick={startProcessing}
                disabled={pendingItems.length === 0}
                className="btn-primary text-sm"
              >
                Start Queue
              </button>
            ) : isPaused ? (
              <button onClick={resumeProcessing} className="btn-primary text-sm">
                Resume
              </button>
            ) : (
              <button onClick={pauseProcessing} className="btn-secondary text-sm">
                Pause
              </button>
            )}
            {isProcessing && (
              <button onClick={stopProcessing} className="btn-secondary text-sm text-red-400">
                Stop
              </button>
            )}
          </div>
        </div>

        {/* Stats bar */}
        <div className="flex items-center gap-4 text-xs text-hd-text-muted mb-4">
          <span>{stats.totalItems} total</span>
          <span className="text-blue-400">{stats.pendingItems} pending</span>
          <span className="text-green-400">{stats.completedItems} done</span>
          {stats.failedItems > 0 && (
            <span className="text-red-400">{stats.failedItems} failed</span>
          )}
          {stats.processingItems > 0 && (
            <span className="text-yellow-400">{stats.processingItems} active</span>
          )}
        </div>

        {/* Add to queue */}
        <div className="flex items-center gap-2 mb-4">
          <button
            onClick={handleAddCurrentFile}
            disabled={!parameters.io.inputPath}
            className="btn-secondary text-sm flex-1"
          >
            Add Current File
          </button>
          {parameters.io.batchMode && (
            <button
              onClick={handleAddBatchFiles}
              disabled={!parameters.io.inputPath}
              className="btn-secondary text-sm flex-1"
            >
              Add Batch Files
            </button>
          )}
        </div>

        {/* Queue Settings */}
        <div className="flex items-center gap-4 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoStart}
              onChange={(e) => updateSettings({ autoStart: e.target.checked })}
              className="rounded border-hd-border"
            />
            <span className="text-hd-text-secondary">Auto-start</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.pauseOnError}
              onChange={(e) => updateSettings({ pauseOnError: e.target.checked })}
              className="rounded border-hd-border"
            />
            <span className="text-hd-text-secondary">Pause on error</span>
          </label>
        </div>
      </div>

      {/* Queue Items */}
      {items.length === 0 ? (
        <div className="card text-center py-8">
          <svg className="w-12 h-12 mx-auto text-hd-text-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <p className="text-hd-text-secondary text-sm">Queue is empty</p>
          <p className="text-hd-text-muted text-xs mt-1">Add files to start batch processing</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Active items */}
          {activeItems.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide mb-2">Processing</h4>
              <div className="space-y-2">
                {activeItems.map((item) => (
                  <QueueItemRow
                    key={item.id}
                    item={item}
                    isActive={item.id === currentItemId}
                    onRemove={(id) => removeItems([id])}
                    onRetry={(id) => retryItems([id])}
                    onMoveUp={handleMoveUp}
                    onMoveDown={handleMoveDown}
                    isFirst={true}
                    isLast={true}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Pending items */}
          {pendingItems.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Pending ({pendingItems.length})</h4>
                <button
                  onClick={() => clearItems('pending')}
                  className="text-xs text-red-400 hover:text-red-300"
                >
                  Clear pending
                </button>
              </div>
              <div className="space-y-2">
                {pendingItems.map((item, idx) => (
                  <QueueItemRow
                    key={item.id}
                    item={item}
                    isActive={false}
                    onRemove={(id) => removeItems([id])}
                    onRetry={(id) => retryItems([id])}
                    onMoveUp={handleMoveUp}
                    onMoveDown={handleMoveDown}
                    isFirst={idx === 0}
                    isLast={idx === pendingItems.length - 1}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Completed items */}
          {completedItems.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Completed ({completedItems.length})</h4>
                <button
                  onClick={() => clearItems('completed')}
                  className="text-xs text-hd-text-muted hover:text-hd-text-secondary"
                >
                  Clear
                </button>
              </div>
              <div className="space-y-2">
                {completedItems.map((item) => (
                  <QueueItemRow
                    key={item.id}
                    item={item}
                    isActive={false}
                    onRemove={(id) => removeItems([id])}
                    onRetry={(id) => retryItems([id])}
                    onMoveUp={handleMoveUp}
                    onMoveDown={handleMoveDown}
                    isFirst={true}
                    isLast={true}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Failed items */}
          {failedItems.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Failed ({failedItems.length})</h4>
                <div className="flex gap-2">
                  <button
                    onClick={() => retryItems(failedItems.map((i) => i.id))}
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Retry all
                  </button>
                  <button
                    onClick={() => clearItems('failed')}
                    className="text-xs text-red-400 hover:text-red-300"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {failedItems.map((item) => (
                  <QueueItemRow
                    key={item.id}
                    item={item}
                    isActive={false}
                    onRemove={(id) => removeItems([id])}
                    onRetry={(id) => retryItems([id])}
                    onMoveUp={handleMoveUp}
                    onMoveDown={handleMoveDown}
                    isFirst={true}
                    isLast={true}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
