/**
 * Histogram - Per-channel histogram canvas
 *
 * Renders overlapping R/G/B/Luma area plots with additive-style blending.
 * 256 bins horizontally, amplitude vertically. ~156px tall.
 */

import { useRef, useEffect } from 'react';
import type { HistogramData } from '../../../hooks/useImageAnalysis';

interface HistogramProps {
  data: HistogramData | null;
  width?: number;
  height?: number;
}

const COLORS = {
  r: 'rgba(255, 60, 60, 0.6)',
  g: 'rgba(60, 255, 60, 0.6)',
  b: 'rgba(60, 100, 255, 0.6)',
  luma: 'rgba(200, 200, 200, 0.4)',
};

function drawChannel(
  ctx: CanvasRenderingContext2D,
  bins: Uint32Array,
  maxVal: number,
  w: number,
  h: number,
  color: string,
) {
  if (maxVal === 0) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * w;
    const y = h - (bins[i] / maxVal) * h;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

export function Histogram({ data, width = 256, height = 156 }: HistogramProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, width, height);

    if (!data) {
      ctx.fillStyle = '#444';
      ctx.textAlign = 'center';
      ctx.font = '11px sans-serif';
      ctx.fillText('No data', width / 2, height / 2);
      return;
    }

    // Find global max for normalization (exclude extremes 0 and 255 which often spike)
    let maxVal = 0;
    for (let i = 1; i < 255; i++) {
      maxVal = Math.max(maxVal, data.r[i], data.g[i], data.b[i], data.luma[i]);
    }

    // Draw in back-to-front order with additive-like blending
    ctx.globalCompositeOperation = 'screen';
    drawChannel(ctx, data.luma, maxVal, width, height, COLORS.luma);
    drawChannel(ctx, data.b, maxVal, width, height, COLORS.b);
    drawChannel(ctx, data.g, maxVal, width, height, COLORS.g);
    drawChannel(ctx, data.r, maxVal, width, height, COLORS.r);
    ctx.globalCompositeOperation = 'source-over';

    // Reference lines at 25%, 50%, 75%
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (const pct of [0.25, 0.5, 0.75]) {
      const x = pct * width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
  }, [data, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className="rounded border border-hd-border"
    />
  );
}
