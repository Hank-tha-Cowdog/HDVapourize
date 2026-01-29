/**
 * useZoomPan - Synchronized zoom/pan logic for preview images
 *
 * Provides CSS transform string, mouse/wheel event handlers.
 * zoom=0 means fit-to-container (computed dynamically).
 * Wheel zooms toward cursor. Middle-click drags to pan.
 */

import { useCallback, useRef, CSSProperties } from 'react';
import { usePreviewStore } from '../stores/previewStore';

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 10;
const ZOOM_STEP = 1.15; // ~15% per wheel tick

interface ZoomPanResult {
  /** CSS transform + transform-origin to apply on the image wrapper */
  style: CSSProperties;
  /** Effective zoom (resolved from fit mode) */
  effectiveZoom: number;
  /** Attach to the overflow-hidden container */
  containerHandlers: {
    onWheel: (e: React.WheelEvent) => void;
    onMouseDown: (e: React.MouseEvent) => void;
    onMouseMove: (e: React.MouseEvent) => void;
    onMouseUp: (e: React.MouseEvent) => void;
    onMouseLeave: (e: React.MouseEvent) => void;
  };
}

/**
 * Compute the fit scale for a container of given size with a
 * natural image size. Returns the scale that fits the image
 * entirely within the container.
 */
function computeFitScale(
  containerW: number,
  containerH: number,
  imageW: number,
  imageH: number,
): number {
  if (containerW <= 0 || containerH <= 0 || imageW <= 0 || imageH <= 0) return 1;
  return Math.min(containerW / imageW, containerH / imageH);
}

export function useZoomPan(
  containerRef: React.RefObject<HTMLElement | null>,
  imageNaturalWidth: number,
  imageNaturalHeight: number,
): ZoomPanResult {
  const zoom = usePreviewStore((s) => s.zoom);
  const panX = usePreviewStore((s) => s.panX);
  const panY = usePreviewStore((s) => s.panY);
  const setZoom = usePreviewStore((s) => s.setZoom);
  const setPan = usePreviewStore((s) => s.setPan);

  const isPanning = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });

  // Compute effective zoom
  const getEffectiveZoom = useCallback((): number => {
    if (zoom !== 0) return zoom;
    const el = containerRef.current;
    if (!el) return 1;
    return computeFitScale(
      el.clientWidth,
      el.clientHeight,
      imageNaturalWidth,
      imageNaturalHeight,
    );
  }, [zoom, containerRef, imageNaturalWidth, imageNaturalHeight]);

  const effectiveZoom = getEffectiveZoom();

  // Build CSS transform
  const style: CSSProperties = {
    transformOrigin: '0 0',
    transform: `translate(${panX}px, ${panY}px) scale(${effectiveZoom})`,
    willChange: 'transform',
  };

  // Wheel: zoom toward cursor
  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const el = containerRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      // Cursor position relative to container
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      const oldZoom = getEffectiveZoom();
      const direction = e.deltaY < 0 ? 1 : -1;
      let newZoom = oldZoom * (direction > 0 ? ZOOM_STEP : 1 / ZOOM_STEP);
      newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom));

      // Adjust pan so the point under cursor stays fixed
      const currentPanX = usePreviewStore.getState().panX;
      const currentPanY = usePreviewStore.getState().panY;
      const scale = newZoom / oldZoom;
      const newPanX = cx - scale * (cx - currentPanX);
      const newPanY = cy - scale * (cy - currentPanY);

      setZoom(newZoom);
      setPan(newPanX, newPanY);
    },
    [containerRef, getEffectiveZoom, setZoom, setPan],
  );

  // Middle-click drag to pan
  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 1) {
        // Middle click
        e.preventDefault();
        isPanning.current = true;
        lastMouse.current = { x: e.clientX, y: e.clientY };
      }
    },
    [],
  );

  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isPanning.current) return;
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      lastMouse.current = { x: e.clientX, y: e.clientY };

      const currentPanX = usePreviewStore.getState().panX;
      const currentPanY = usePreviewStore.getState().panY;
      setPan(currentPanX + dx, currentPanY + dy);
    },
    [setPan],
  );

  const onMouseUp = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 1) {
        isPanning.current = false;
      }
    },
    [],
  );

  const onMouseLeave = useCallback(() => {
    isPanning.current = false;
  }, []);

  return {
    style,
    effectiveZoom,
    containerHandlers: {
      onWheel,
      onMouseDown,
      onMouseMove,
      onMouseUp,
      onMouseLeave,
    },
  };
}
