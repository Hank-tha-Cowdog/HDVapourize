/**
 * Vectorscope - CbCr color wheel canvas
 *
 * Circular scatter plot of CbCr values. Center = neutral.
 * Color target boxes at standard positions (R, G, B, Cy, Mg, Yl).
 * Crosshair at center. ~156px tall (square).
 */

import { useRef, useEffect } from 'react';
import type { VectorscopeData } from '../../../hooks/useImageAnalysis';

interface VectorscopeProps {
  data: VectorscopeData | null;
  size?: number;
}

// Standard color target positions (Cb, Cr) in 0-255 range
// Based on BT.709 75% color bars
const COLOR_TARGETS = [
  { label: 'R', cb: 100, cr: 212, color: 'rgba(255, 60, 60, 0.7)' },
  { label: 'G', cb: 72, cr: 58, color: 'rgba(60, 255, 60, 0.7)' },
  { label: 'B', cb: 212, cr: 114, color: 'rgba(60, 100, 255, 0.7)' },
  { label: 'Cy', cb: 156, cr: 44, color: 'rgba(0, 255, 255, 0.7)' },
  { label: 'Mg', cb: 184, cr: 198, color: 'rgba(255, 0, 255, 0.7)' },
  { label: 'Yl', cb: 44, cr: 142, color: 'rgba(255, 255, 0, 0.7)' },
];

export function Vectorscope({ data, size = 156 }: VectorscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const radius = (size / 2) - 4;

    // Background
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, size, size);

    // Circular boundary
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshair
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.moveTo(cx, 2);
    ctx.lineTo(cx, size - 2);
    ctx.moveTo(2, cy);
    ctx.lineTo(size - 2, cy);
    ctx.stroke();

    // Color target boxes
    for (const target of COLOR_TARGETS) {
      // Map Cb/Cr (0-255) to canvas coords
      const tx = cx + ((target.cr - 128) / 128) * radius;
      const ty = cy - ((target.cb - 128) / 128) * radius;

      ctx.strokeStyle = target.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(tx - 4, ty - 4, 8, 8);

      ctx.fillStyle = target.color;
      ctx.font = '8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(target.label, tx, ty - 6);
    }

    if (!data) {
      ctx.fillStyle = '#444';
      ctx.textAlign = 'center';
      ctx.font = '11px sans-serif';
      ctx.fillText('No data', cx, cy);
      return;
    }

    // Find max for intensity scaling
    let maxCount = 0;
    for (let i = 0; i < data.data.length; i++) {
      if (data.data[i] > maxCount) maxCount = data.data[i];
    }
    if (maxCount === 0) return;

    // Plot scatter dots
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    for (let cb = 0; cb < 256; cb++) {
      for (let cr = 0; cr < 256; cr++) {
        const count = data.data[cb * 256 + cr];
        if (count === 0) continue;

        // Map to canvas coords
        const px = cx + ((cr - 128) / 128) * radius;
        const py = cy - ((cb - 128) / 128) * radius;
        const pxInt = Math.round(px * dpr);
        const pyInt = Math.round(py * dpr);

        if (pxInt < 0 || pxInt >= canvas.width || pyInt < 0 || pyInt >= canvas.height) continue;

        const intensity = Math.min(1, (count / maxCount) * 12);
        const idx = (pyInt * canvas.width + pxInt) * 4;

        // Color the dot based on Cb/Cr position (approximate hue)
        const angle = Math.atan2(cb - 128, cr - 128);
        const hR = Math.max(0, Math.cos(angle - 0.0)) * 0.6 + 0.2;
        const hG = Math.max(0, Math.cos(angle - 2.09)) * 0.6 + 0.2;
        const hB = Math.max(0, Math.cos(angle + 2.09)) * 0.6 + 0.2;

        pixels[idx] = Math.min(255, pixels[idx] + Math.round(intensity * hR * 255));
        pixels[idx + 1] = Math.min(255, pixels[idx + 1] + Math.round(intensity * hG * 255));
        pixels[idx + 2] = Math.min(255, pixels[idx + 2] + Math.round(intensity * hB * 255));
        pixels[idx + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Re-draw target boxes on top of scatter data
    for (const target of COLOR_TARGETS) {
      const tx = cx + ((target.cr - 128) / 128) * radius;
      const ty = cy - ((target.cb - 128) / 128) * radius;

      ctx.strokeStyle = target.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(tx - 4, ty - 4, 8, 8);
    }
  }, [data, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="rounded border border-hd-border"
    />
  );
}
