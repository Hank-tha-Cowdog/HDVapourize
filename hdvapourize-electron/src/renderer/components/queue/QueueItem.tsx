import type { QueueItem as QueueItemType } from '../../../shared/types/queue';

interface QueueItemProps {
  item: QueueItemType;
  isActive: boolean;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  isFirst: boolean;
  isLast: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-gray-500',
  processing: 'bg-blue-500 animate-pulse',
  completed: 'bg-green-500',
  failed: 'bg-red-500',
  cancelled: 'bg-yellow-500',
  paused: 'bg-orange-500',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
  paused: 'Paused',
};

export function QueueItemRow({
  item,
  isActive,
  onRemove,
  onRetry,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: QueueItemProps) {
  const canRetry = item.status === 'failed' || item.status === 'cancelled';
  const canRemove = item.status !== 'processing';
  const canReorder = item.status === 'pending';

  return (
    <div
      className={`
        p-3 rounded-lg border transition-colors
        ${isActive
          ? 'border-hd-accent-primary bg-hd-bg-tertiary/50'
          : 'border-hd-border bg-hd-bg-secondary'
        }
      `}
    >
      {/* Top row: filename + status */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-sm font-medium truncate flex-1" title={item.inputPath}>
          {item.filename}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`w-2 h-2 rounded-full ${STATUS_COLORS[item.status]}`} />
          <span className="text-xs text-hd-text-muted">{STATUS_LABELS[item.status]}</span>
        </div>
      </div>

      {/* Progress bar for active items */}
      {item.status === 'processing' && (
        <div className="mb-2">
          <div className="w-full bg-hd-bg-primary rounded-full h-1.5">
            <div
              className="bg-hd-accent-primary h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, item.progress.percentage)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-hd-text-muted mt-0.5">
            <span>{item.progress.stage}</span>
            <span>
              {item.progress.percentage.toFixed(1)}%
              {item.progress.fps > 0 ? ` | ${item.progress.fps.toFixed(1)} fps` : ''}
            </span>
          </div>
        </div>
      )}

      {/* Error message */}
      {item.status === 'failed' && item.error && (
        <p className="text-xs text-red-400 mb-2 truncate" title={item.error}>
          {item.error}
        </p>
      )}

      {/* Output path for completed */}
      {item.status === 'completed' && (
        <p className="text-xs text-green-400 mb-2 truncate" title={item.outputPath}>
          {item.outputPath.split('/').pop()}
        </p>
      )}

      {/* Action buttons */}
      <div className="flex items-center gap-1">
        {canReorder && (
          <>
            <button
              onClick={() => onMoveUp(item.id)}
              disabled={isFirst}
              className="p-1 text-hd-text-muted hover:text-hd-text-primary disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move up"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            </button>
            <button
              onClick={() => onMoveDown(item.id)}
              disabled={isLast}
              className="p-1 text-hd-text-muted hover:text-hd-text-primary disabled:opacity-30 disabled:cursor-not-allowed"
              title="Move down"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </>
        )}
        <div className="flex-1" />
        {canRetry && (
          <button
            onClick={() => onRetry(item.id)}
            className="px-2 py-0.5 text-xs text-blue-400 hover:text-blue-300 hover:bg-hd-bg-tertiary rounded"
          >
            Retry
          </button>
        )}
        {canRemove && (
          <button
            onClick={() => onRemove(item.id)}
            className="px-2 py-0.5 text-xs text-red-400 hover:text-red-300 hover:bg-hd-bg-tertiary rounded"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
