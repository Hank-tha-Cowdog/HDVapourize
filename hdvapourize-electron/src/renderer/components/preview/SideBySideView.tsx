/**
 * SideBySideView - Two images displayed side by side with synchronized zoom/pan
 *
 * Accounts for scale ratio between original and processed (upscaled) images.
 * When zooming, both show the same "area" even though processed is larger.
 */

import { useRef, useCallback } from 'react';
import { usePreviewStore } from '../../stores/previewStore';
import { SVGFilterDefs, getCSSFilter } from './SVGFilterDefs';

interface SideBySideViewProps {
  beforeSrc: string | null;
  afterSrc: string | null;
  isLoading: boolean;
}

export function SideBySideView({ beforeSrc, afterSrc, isLoading }: SideBySideViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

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

  // Compute scale ratio between before and after
  const scaleRatio = beforeSize.w > 0 && afterSize.w > 0 ? afterSize.w / beforeSize.w : 1;

  // Compute PAR correction for original image
  // If processed has different aspect ratio than original, original needs stretch
  // PAR factor = (afterW/beforeW) / (afterH/beforeH)
  const parCorrection = beforeSize.w > 0 && beforeSize.h > 0 && afterSize.w > 0 && afterSize.h > 0
    ? (afterSize.w / beforeSize.w) / (afterSize.h / beforeSize.h)
    : 1;

  // Base transform for zoom/pan (relative to "before" image space)
  // Includes PAR correction (horizontal stretch) for non-square pixel sources
  const getBeforeTransform = () => {
    const parScale = parCorrection !== 1 ? `scaleX(${parCorrection})` : '';
    if (zoom === 0) {
      if (panX !== 0 || panY !== 0 || parCorrection !== 1) {
        return `translate(${panX}px, ${panY}px) ${parScale}`.trim();
      }
      return parScale || undefined;
    }
    return `translate(${panX}px, ${panY}px) scale(${zoom}) ${parScale}`.trim();
  };

  // After image uses scaled pan to show same area
  const getAfterTransform = () => {
    if (zoom === 0) {
      const scaledPanX = panX * scaleRatio;
      const scaledPanY = panY * scaleRatio;
      return scaledPanX !== 0 || scaledPanY !== 0
        ? `translate(${scaledPanX}px, ${scaledPanY}px)`
        : undefined;
    }
    // Scale pan by ratio so both images show same "area"
    const scaledPanX = panX * scaleRatio;
    const scaledPanY = panY * scaleRatio;
    return `translate(${scaledPanX}px, ${scaledPanY}px) scale(${zoom})`;
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Left-click or middle-click to pan
    if (e.button === 0 || e.button === 1) {
      e.preventDefault();
      isPanning.current = true;
      lastMouse.current = { x: e.clientX, y: e.clientY };
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning.current) {
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      lastMouse.current = { x: e.clientX, y: e.clientY };
      setPan(panX + dx, panY + dy);
    }
  }, [panX, panY, setPan]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (e.button === 0 || e.button === 1) {
      isPanning.current = false;
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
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

  return (
    <div
      ref={containerRef}
      className="flex gap-2 select-none cursor-grab active:cursor-grabbing"
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      onWheel={handleWheel}
    >
      <SVGFilterDefs />

      {/* Before (Original) panel */}
      <div className="flex-1 relative aspect-video bg-black rounded-lg overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center z-20">
            <div className="w-6 h-6 border-2 border-hd-accent-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        {beforeSrc ? (
          <img
            src={beforeSrc}
            alt="Original"
            draggable={false}
            onLoad={handleBeforeLoad}
            className="w-full h-full object-contain"
            style={{
              filter: cssFilter,
              transform: getBeforeTransform(),
              transformOrigin: 'center center',
            }}
          />
        ) : !isLoading && (
          <div className="absolute inset-0 flex items-center justify-center text-hd-text-muted">
            <span className="text-xs">No original</span>
          </div>
        )}
        <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/70 rounded text-xs font-medium text-white z-10 pointer-events-none">
          Original
          {beforeSize.w > 0 && (
            <span className="ml-1 text-hd-text-muted">
              {beforeSize.w}×{beforeSize.h}
            </span>
          )}
        </div>
      </div>

      {/* After (Processed) panel */}
      <div className="flex-1 relative aspect-video bg-black rounded-lg overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center z-20">
            <div className="w-6 h-6 border-2 border-hd-accent-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        {afterSrc ? (
          <img
            src={afterSrc}
            alt="Processed"
            draggable={false}
            onLoad={handleAfterLoad}
            className="w-full h-full object-contain"
            style={{
              filter: cssFilter,
              transform: getAfterTransform(),
              transformOrigin: 'center center',
            }}
          />
        ) : !isLoading && (
          <div className="absolute inset-0 flex items-center justify-center text-hd-text-muted">
            <span className="text-xs">No processed</span>
          </div>
        )}
        <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/70 rounded text-xs font-medium text-white z-10 pointer-events-none">
          Processed
          {afterSize.w > 0 && (
            <span className="ml-1 text-hd-text-muted">
              {afterSize.w}×{afterSize.h}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
