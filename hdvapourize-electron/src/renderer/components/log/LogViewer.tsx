import { useEffect, useRef, useState } from 'react';
import { usePipelineStore } from '../../stores';

export function LogViewer() {
  const logs = usePipelineStore((s) => s.logs);
  const clearLogs = usePipelineStore((s) => s.clearLogs);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  // Detect manual scroll
  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      setAutoScroll(isAtBottom);
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour12: false });
  };

  const getLogClass = (level: string) => {
    switch (level) {
      case 'error':
        return 'log-entry-error';
      case 'warn':
        return 'log-entry-warn';
      case 'debug':
        return 'log-entry-debug';
      default:
        return 'log-entry-info';
    }
  };

  return (
    <div className={`border-t border-hd-border bg-hd-bg-primary transition-all ${isExpanded ? 'h-64' : 'h-32'}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-hd-bg-secondary border-b border-hd-border">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-hd-text-secondary">Log Output</span>
          <span className="text-xs text-hd-text-muted">({logs.length} entries)</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`text-xs px-2 py-0.5 rounded ${
              autoScroll ? 'bg-hd-accent-primary text-white' : 'bg-hd-border text-hd-text-secondary'
            }`}
            title={autoScroll ? 'Auto-scroll enabled' : 'Auto-scroll disabled'}
          >
            Auto
          </button>
          <button
            onClick={clearLogs}
            className="text-xs px-2 py-0.5 rounded bg-hd-border text-hd-text-secondary hover:bg-hd-border-light"
            title="Clear logs"
          >
            Clear
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs px-2 py-0.5 rounded bg-hd-border text-hd-text-secondary hover:bg-hd-border-light"
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? 'Collapse' : 'Expand'}
          </button>
        </div>
      </div>

      {/* Log content */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="h-[calc(100%-28px)] overflow-y-auto font-mono text-xs"
      >
        {logs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-hd-text-muted">
            No log entries yet
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className={`log-entry ${getLogClass(log.level)}`}>
              <span className="text-hd-text-muted mr-2">[{formatTimestamp(log.timestamp)}]</span>
              {log.source && (
                <span className="text-hd-accent-secondary mr-2">[{log.source}]</span>
              )}
              <span>{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
