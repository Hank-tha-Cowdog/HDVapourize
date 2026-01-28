import { useState, useRef, useCallback } from 'react';

interface BeforeAfterSliderProps {
  beforeSrc: string | null;
  afterSrc: string | null;
  isLoading: boolean;
}

export function BeforeAfterSlider({ beforeSrc, afterSrc, isLoading }: BeforeAfterSliderProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleMouseDown = useCallback(() => {
    isDragging.current = true;
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    setSliderPosition((x / rect.width) * 100);
  }, []);

  const hasImages = beforeSrc && afterSrc;

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black rounded-lg overflow-hidden cursor-col-resize select-none"
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onMouseMove={handleMouseMove}
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center z-20">
          <div className="w-8 h-8 border-2 border-hd-accent-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!hasImages && !isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-hd-text-muted">
          <svg className="w-16 h-16 mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm">Select a file and extract a frame to preview</p>
        </div>
      )}

      {hasImages && (
        <>
          {/* Before image (full width) */}
          <img
            src={beforeSrc}
            alt="Before"
            className="absolute inset-0 w-full h-full object-contain"
            draggable={false}
          />

          {/* After image (clipped) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ width: `${sliderPosition}%` }}
          >
            <img
              src={afterSrc}
              alt="After"
              className="absolute inset-0 w-full h-full object-contain"
              style={{ width: `${containerRef.current ? containerRef.current.clientWidth : 0}px` }}
              draggable={false}
            />
          </div>

          {/* Slider line */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg z-10 pointer-events-none"
            style={{ left: `${sliderPosition}%` }}
          >
            {/* Slider handle */}
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-gray-800" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
              </svg>
            </div>
          </div>

          {/* Labels */}
          <div className="absolute top-3 left-3 px-2 py-1 bg-black/70 rounded text-xs font-medium text-white z-10">
            After (Processed)
          </div>
          <div className="absolute top-3 right-3 px-2 py-1 bg-black/70 rounded text-xs font-medium text-white z-10">
            Before (Original)
          </div>
        </>
      )}
    </div>
  );
}
