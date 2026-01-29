/**
 * Waveform - Luma waveform monitor canvas
 *
 * Broadcast-style green phosphor dots showing per-column luma distribution.
 * Y axis: 0 (bottom) to 255 (top). Reference IRE lines shown.
 * ~156px tall.
 */

import { useRef, useEffect } from 'react';
import type { WaveformData } from '../../../hooks/useImageAnalysis';

interface WaveformProps {
  data: WaveformData | null;
  width?: number;
  height?: number;
}

const IRE_LEVELS = [
  { value: 0, label: '0' },
  { value: 16, label: '16' },    // Black level (broadcast)
  { value: 128, label: '128' },  // Mid gray
  { value: 235, label: '235' },  // White level (broadcast)
  { value: 255, label: '255' },
];

export function Waveform({ data, width = 256, height = 156 }: WaveformProps) {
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

    // IRE reference lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.font = '9px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.textAlign = 'right';
    for (const ire of IRE_LEVELS) {
      const y = height - (ire.value / 255) * height;
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(width, y);
      ctx.stroke();
      ctx.fillText(ire.label, 20, y + 3);
    }

    if (!data) {
      ctx.fillStyle = '#444';
      ctx.textAlign = 'center';
      ctx.font = '11px sans-serif';
      ctx.fillText('No data', width / 2, height / 2);
      return;
    }

    // Find max count for brightness scaling
    let maxCount = 0;
    for (let i = 0; i < data.data.length; i++) {
      if (data.data[i] > maxCount) maxCount = data.data[i];
    }
    if (maxCount === 0) return;

    // Plot area (leave room for labels)
    const plotLeft = 24;
    const plotWidth = width - plotLeft;

    // Draw phosphor dots
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    const srcCols = data.width;
    for (let col = 0; col < srcCols; col++) {
      const px = plotLeft + (col / srcCols) * plotWidth;
      const pxInt = Math.round(px * dpr);

      for (let luma = 0; luma < 256; luma++) {
        const count = data.data[col * 256 + luma];
        if (count === 0) continue;

        const intensity = Math.min(1, (count / maxCount) * 8);
        const py = height - (luma / 255) * height;
        const pyInt = Math.round(py * dpr);

        if (pxInt >= 0 && pxInt < canvas.width && pyInt >= 0 && pyInt < canvas.height) {
          const idx = (pyInt * canvas.width + pxInt) * 4;
          // Additive green phosphor
          const green = Math.min(255, pixels[idx + 1] + Math.round(intensity * 200));
          const rg = Math.min(255, pixels[idx] + Math.round(intensity * 40));
          pixels[idx] = rg;
          pixels[idx + 1] = green;
          pixels[idx + 2] = Math.min(255, pixels[idx + 2] + Math.round(intensity * 20));
          pixels[idx + 3] = 255;
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }, [data, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className="rounded border border-hd-border"
    />
  );
}
