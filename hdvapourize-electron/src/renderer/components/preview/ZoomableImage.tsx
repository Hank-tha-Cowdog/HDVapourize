/**
 * ZoomableImage - Single image with zoom/pan and SVG filter overlay
 * Uses object-contain for base display, transforms for zoom/pan.
 */

import { useRef, useCallback } from 'react';
import { usePreviewStore } from '../../stores/previewStore';
import { SVGFilterDefs, getCSSFilter } from './SVGFilterDefs';

interface ZoomableImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ZoomableImage({ src, alt, className = '' }: ZoomableImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const grayscale = usePreviewStore((s) => s.grayscale);
  const invert = usePreviewStore((s) => s.invert);
  const channelFilter = usePreviewStore((s) => s.channelFilter);
  const zoom = usePreviewStore((s) => s.zoom);
  const panX = usePreviewStore((s) => s.panX);
  const panY = usePreviewStore((s) => s.panY);
  const setZoom = usePreviewStore((s) => s.setZoom);
  const setPan = usePreviewStore((s) => s.setPan);

  const isPanning = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });

  const cssFilter = getCSSFilter(grayscale, invert, channelFilter);

  // Compute transform style for zoom/pan
  const getTransformStyle = () => {
    if (zoom === 0) {
      return {
        transform: panX !== 0 || panY !== 0 ? `translate(${panX}px, ${panY}px)` : undefined,
      };
    }
    return {
      transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
      transformOrigin: 'center center',
    };
  };

  const transformStyle = getTransformStyle();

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

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden cursor-grab active:cursor-grabbing ${className}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onWheel={handleWheel}
    >
      <SVGFilterDefs />
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="w-full h-full object-contain"
        style={{ filter: cssFilter, ...transformStyle }}
      />
    </div>
  );
}
