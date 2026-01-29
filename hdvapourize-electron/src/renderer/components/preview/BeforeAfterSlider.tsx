/**
 * BeforeAfterSlider - Swipe comparison with both images at same visual size
 *
 * The slider reveals/hides by clipping. Both images are scaled to fit the
 * container identically, so the comparison is pixel-aligned.
 */

import { useState, useRef, useCallback } from 'react';
import { usePreviewStore } from '../../stores/previewStore';
import { SVGFilterDefs, getCSSFilter } from './SVGFilterDefs';

interface BeforeAfterSliderProps {
  beforeSrc: string | null;
  afterSrc: string | null;
  isLoading: boolean;
}

export function BeforeAfterSlider({ beforeSrc, afterSrc, isLoading }: BeforeAfterSliderProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingSlider = useRef(false);

  const grayscale = usePreviewStore((s) => s.grayscale);
  const invert = usePreviewStore((s) => s.invert);
  const channelFilter = usePreviewStore((s) => s.channelFilter);
  const zoom = usePreviewStore((s) => s.zoom);
  const panX = usePreviewStore((s) => s.panX);
  const panY = usePreviewStore((s) => s.panY);
  const setZoom = usePreviewStore((s) => s.setZoom);
  const setPan = usePreviewStore((s) => s.setPan);
  const beforeSize = usePreviewStore((s) => s.beforeSize);
  const afterSize = usePreviewStore((s) => s.afterSize);
  const setBeforeSize = usePreviewStore((s) => s.setBeforeSize);
  const setAfterSize = usePreviewStore((s) => s.setAfterSize);

  const isPanning = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });

  const cssFilter = getCSSFilter(grayscale, invert, channelFilter);

  // Compute PAR correction for original image
  // If processed has different aspect ratio than original, original needs horizontal stretch
  const parCorrection = beforeSize.w > 0 && beforeSize.h > 0 && afterSize.w > 0 && afterSize.h > 0
    ? (afterSize.w / beforeSize.w) / (afterSize.h / beforeSize.h)
    : 1;

  // Compute transform style for zoom/pan
  const getTransformStyle = (applyPar: boolean) => {
    const parScale = applyPar && parCorrection !== 1 ? `scaleX(${parCorrection})` : '';
    if (zoom === 0) {
      if (panX !== 0 || panY !== 0 || (applyPar && parCorrection !== 1)) {
        return `translate(${panX}px, ${panY}px) ${parScale}`.trim() || undefined;
      }
      return parScale || undefined;
    }
    return `translate(${panX}px, ${panY}px) scale(${zoom}) ${parScale}`.trim();
  };

  const beforeTransform = getTransformStyle(true);  // Apply PAR to original
  const afterTransform = getTransformStyle(false);  // No PAR on processed (already correct)

  const handleSliderMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    isDraggingSlider.current = true;
  }, []);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (e.button === 0) {
      isDraggingSlider.current = false;
      isPanning.current = false;
    } else if (e.button === 1) {
      isPanning.current = false;
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDraggingSlider.current && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      setSliderPosition((x / rect.width) * 100);
      return;
    }
    if (isPanning.current) {
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      lastMouse.current = { x: e.clientX, y: e.clientY };
      setPan(panX + dx, panY + dy);
    }
  }, [panX, panY, setPan]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Left-click or middle-click to pan (slider drag is handled separately with stopPropagation)
    if (e.button === 0 || e.button === 1) {
      e.preventDefault();
      isPanning.current = true;
      lastMouse.current = { x: e.clientX, y: e.clientY };
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    isDraggingSlider.current = false;
    isPanning.current = false;
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const direction = e.deltaY < 0 ? 1 : -1;
    const currentZoom = zoom === 0 ? 1 : zoom;
    let newZoom = currentZoom * (direction > 0 ? 1.15 : 1 / 1.15);
    newZoom = Math.max(0.1, Math.min(10, newZoom));
    setZoom(newZoom);
  }, [zoom, setZoom]);

  const handleBeforeLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setBeforeSize(img.naturalWidth, img.naturalHeight);
  }, [setBeforeSize]);

  const handleAfterLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setAfterSize(img.naturalWidth, img.naturalHeight);
  }, [setAfterSize]);

  const hasImages = !!(beforeSrc && afterSrc);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black rounded-lg overflow-hidden select-none cursor-grab active:cursor-grabbing"
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      onWheel={handleWheel}
    >
      <SVGFilterDefs />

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
          {/* Before (Original) image - base layer, full container, with PAR correction */}
          <img
            src={beforeSrc}
            alt="Original"
            draggable={false}
            onLoad={handleBeforeLoad}
            className="absolute inset-0 w-full h-full object-contain"
            style={{
              filter: cssFilter,
              transform: beforeTransform,
              transformOrigin: 'center center',
            }}
          />

          {/* After (Processed) image - clipped by slider, no PAR needed */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ width: `${sliderPosition}%` }}
          >
            {/* Inner wrapper ensures image is positioned same as before image */}
            <div
              className="absolute inset-0"
              style={{
                width: containerRef.current ? `${containerRef.current.clientWidth}px` : '100vw',
              }}
            >
              <img
                src={afterSrc}
                alt="Processed"
                draggable={false}
                onLoad={handleAfterLoad}
                className="w-full h-full object-contain"
                style={{
                  filter: cssFilter,
                  transform: afterTransform,
                  transformOrigin: 'center center',
                }}
              />
            </div>
          </div>

          {/* Slider line */}
          <div
            className="absolute top-0 bottom-0 w-1 bg-hd-accent-primary shadow-glow-sm z-10 cursor-ew-resize hover:w-1.5 hover:shadow-glow-md transition-all duration-150"
            style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
            onMouseDown={handleSliderMouseDown}
          >
            {/* Slider handle */}
            <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-10 h-10 bg-hd-bg-primary border-2 border-hd-accent-primary rounded-full shadow-glow-md flex items-center justify-center cursor-ew-resize hover:scale-110 hover:shadow-glow-lg transition-all duration-200">
              <svg className="w-5 h-5 text-hd-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
              </svg>
            </div>
          </div>

          {/* Labels */}
          <div className="absolute top-3 left-3 px-2 py-1 bg-black/70 rounded text-xs font-medium text-white z-10 pointer-events-none">
            Processed
          </div>
          <div className="absolute top-3 right-3 px-2 py-1 bg-black/70 rounded text-xs font-medium text-white z-10 pointer-events-none">
            Original
          </div>
        </>
      )}
    </div>
  );
}
