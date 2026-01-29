import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

export interface ParameterInfo {
  description: string;
  range?: string;
  default?: string;
  tips?: string;
}

interface InfoTooltipProps {
  info: ParameterInfo;
}

interface PopoverPosition {
  top: number;
  left: number;
  above: boolean;
}

export function InfoTooltip({ info }: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<PopoverPosition>({ top: 0, left: 0, above: true });
  const iconRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (!iconRef.current) return;
    const rect = iconRef.current.getBoundingClientRect();
    const above = rect.top > 200;
    setPosition({
      top: above ? rect.top - 8 : rect.bottom + 8,
      left: rect.left + rect.width / 2,
      above,
    });
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        iconRef.current &&
        !iconRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Recalculate position when open
  useEffect(() => {
    if (open) updatePosition();
  }, [open, updatePosition]);

  const handleOpen = useCallback(() => {
    updatePosition();
    setOpen(true);
  }, [updatePosition]);

  return (
    <span className="inline-flex ml-1.5">
      <button
        ref={iconRef}
        type="button"
        onClick={() => { if (open) setOpen(false); else handleOpen(); }}
        onMouseEnter={handleOpen}
        onMouseLeave={() => setOpen(false)}
        className="w-4 h-4 rounded-full bg-hd-border text-hd-text-muted text-[10px] font-bold leading-none flex items-center justify-center hover:bg-hd-accent-primary hover:text-white transition-colors cursor-help shrink-0"
        aria-label="Parameter info"
      >
        i
      </button>

      {open && createPortal(
        <div
          ref={popoverRef}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          style={{
            position: 'fixed',
            top: position.above ? undefined : position.top,
            bottom: position.above ? window.innerHeight - position.top : undefined,
            left: position.left,
            transform: 'translateX(-50%)',
          }}
          className="z-[9999] w-72 p-3 rounded-lg shadow-xl border border-hd-border bg-hd-bg-tertiary text-xs"
        >
          {/* Arrow */}
          <div
            className={`absolute left-1/2 -translate-x-1/2 w-2 h-2 bg-hd-bg-tertiary border-hd-border rotate-45 ${
              position.above
                ? 'bottom-[-5px] border-r border-b'
                : 'top-[-5px] border-l border-t'
            }`}
          />

          <p className="text-hd-text-primary leading-relaxed">{info.description}</p>

          {(info.range || info.default) && (
            <div className="mt-2 pt-2 border-t border-hd-border/50 space-y-1">
              {info.range && (
                <p className="text-hd-text-muted">
                  <span className="text-hd-text-secondary font-medium">Range:</span> {info.range}
                </p>
              )}
              {info.default && (
                <p className="text-hd-text-muted">
                  <span className="text-hd-text-secondary font-medium">Default:</span> {info.default}
                </p>
              )}
            </div>
          )}

          {info.tips && (
            <div className="mt-2 pt-2 border-t border-hd-border/50">
              <p className="text-hd-accent-secondary leading-relaxed">{info.tips}</p>
            </div>
          )}
        </div>,
        document.body,
      )}
    </span>
  );
}
