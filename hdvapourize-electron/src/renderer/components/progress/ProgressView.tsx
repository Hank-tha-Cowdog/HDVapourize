import { usePipelineStore, useParametersStore, useQueueStore } from '../../stores';

export function ProgressView() {
  const { status, batchProgress } = usePipelineStore();
  const parameters = useParametersStore((s) => s.parameters);
  const queueStats = useQueueStore((s) => s.stats);

  const handleStart = async () => {
    const result = await window.electron.pipeline.start(parameters);
    if (!result.success) {
      console.error('Failed to start pipeline:', result.error);
    }
  };

  const handleCancel = async () => {
    await window.electron.pipeline.command({ action: 'cancel' });
  };

  const handlePause = async () => {
    await window.electron.pipeline.command({ action: 'pause' });
  };

  const handleResume = async () => {
    await window.electron.pipeline.command({ action: 'resume' });
  };

  const canStart = !status.isRunning && parameters.io.inputPath && parameters.io.outputPath;

  // Calculate ETA
  const getETA = () => {
    if (!status.progress.fps || status.progress.fps === 0) return '--:--:--';
    const remainingFrames = status.progress.totalFrames - status.progress.currentFrame;
    const remainingSeconds = remainingFrames / status.progress.fps;
    const hours = Math.floor(remainingSeconds / 3600);
    const minutes = Math.floor((remainingSeconds % 3600) / 60);
    const seconds = Math.floor(remainingSeconds % 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="p-4 border-t border-hd-border bg-hd-bg-secondary">
      {/* Progress bars */}
      <div className="space-y-3 mb-4">
        {/* Rewrap progress (if active) */}
        {status.stage === 'rewrap' && (
          <div>
            <div className="flex justify-between text-xs text-hd-text-secondary mb-1">
              <span>Rewrapping...</span>
              <span>{status.progress.percentage.toFixed(1)}%</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-bar-fill bg-yellow-500"
                style={{ width: `${status.progress.percentage}%` }}
              />
            </div>
          </div>
        )}

        {/* File progress */}
        {(status.stage === 'processing' || status.stage === 'encoding') && (
          <div>
            <div className="flex justify-between text-xs text-hd-text-secondary mb-1">
              <span>
                {status.stage === 'processing' ? 'Processing' : 'Encoding'}: Frame{' '}
                {status.progress.currentFrame.toLocaleString()} / {status.progress.totalFrames.toLocaleString()}
              </span>
              <span>
                {status.progress.fps.toFixed(1)} fps | ETA: {getETA()} | {status.progress.percentage.toFixed(1)}%
              </span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-bar-fill"
                style={{ width: `${status.progress.percentage}%` }}
              />
            </div>
          </div>
        )}

        {/* Batch progress */}
        {batchProgress.isActive && batchProgress.totalFiles > 1 && (
          <div>
            <div className="flex justify-between text-xs text-hd-text-secondary mb-1">
              <span>
                Batch: File {batchProgress.currentFile + 1} / {batchProgress.totalFiles}
                {batchProgress.currentFilename && ` - ${batchProgress.currentFilename}`}
              </span>
              <span>
                {((batchProgress.currentFile / batchProgress.totalFiles) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-bar-fill bg-hd-accent-secondary"
                style={{ width: `${(batchProgress.currentFile / batchProgress.totalFiles) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Idle state */}
        {status.stage === 'idle' && !status.isRunning && (
          <div className="text-sm text-hd-text-muted text-center py-2">
            Ready to process
            {queueStats.pendingItems > 0 && ` (${queueStats.pendingItems} items in queue)`}
          </div>
        )}

        {/* Complete state */}
        {status.stage === 'complete' && (
          <div className="text-sm text-green-400 text-center py-2">
            Processing complete
          </div>
        )}

        {/* Failed state */}
        {status.stage === 'failed' && (
          <div className="text-sm text-red-400 text-center py-2">
            Processing failed - check logs for details
          </div>
        )}
      </div>

      {/* Control buttons */}
      <div className="flex justify-center gap-3">
        {!status.isRunning ? (
          <button
            onClick={handleStart}
            disabled={!canStart}
            className="btn-primary min-w-[120px]"
          >
            Start Processing
          </button>
        ) : (
          <>
            {status.isPaused ? (
              <button onClick={handleResume} className="btn-secondary min-w-[100px]">
                Resume
              </button>
            ) : (
              <button onClick={handlePause} className="btn-secondary min-w-[100px]">
                Pause
              </button>
            )}
            <button onClick={handleCancel} className="btn-secondary min-w-[100px] text-red-400 border-red-400/30 hover:bg-red-400/10">
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}
