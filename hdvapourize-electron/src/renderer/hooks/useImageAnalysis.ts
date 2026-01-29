/**
 * useImageAnalysis - Computes histogram, waveform, and vectorscope data
 *
 * Loads an image to an offscreen canvas, reads pixel data via getImageData(),
 * and produces analysis arrays. Runs synchronously on the raw (unfiltered)
 * image data to match broadcast convention.
 *
 * BT.709 coefficients used for luma and CbCr conversion.
 */

import { useState, useEffect, useRef } from 'react';

// BT.709 luma coefficients
const KR = 0.2126;
const KG = 0.7152;
const KB = 0.0722;

export interface HistogramData {
  r: Uint32Array;
  g: Uint32Array;
  b: Uint32Array;
  luma: Uint32Array;
}

export interface WaveformData {
  /** columns × 256 array: waveform[col * 256 + lumaVal] = count */
  data: Uint32Array;
  width: number;
}

export interface VectorscopeData {
  /** 256×256 grid: vectorscope[cbBin * 256 + crBin] = count */
  data: Uint32Array;
}

export interface ImageAnalysis {
  histogram: HistogramData | null;
  waveform: WaveformData | null;
  vectorscope: VectorscopeData | null;
  imageWidth: number;
  imageHeight: number;
}

function analyzePixels(imageData: ImageData): Omit<ImageAnalysis, 'imageWidth' | 'imageHeight'> {
  const { data, width, height } = imageData;
  const pixelCount = width * height;

  // Histogram: 256 bins per channel
  const rHist = new Uint32Array(256);
  const gHist = new Uint32Array(256);
  const bHist = new Uint32Array(256);
  const lumaHist = new Uint32Array(256);

  // Waveform: per-column luma distribution
  const waveformData = new Uint32Array(width * 256);

  // Vectorscope: 256×256 CbCr grid
  const vectorscopeData = new Uint32Array(256 * 256);

  for (let i = 0; i < pixelCount; i++) {
    const offset = i * 4;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    // Skip fully transparent pixels
    if (data[offset + 3] === 0) continue;

    // Luma (BT.709)
    const y = KR * r + KG * g + KB * b;
    const yInt = Math.min(255, Math.max(0, Math.round(y)));

    // Histogram
    rHist[r]++;
    gHist[g]++;
    bHist[b]++;
    lumaHist[yInt]++;

    // Waveform: column index
    const col = i % width;
    waveformData[col * 256 + yInt]++;

    // Vectorscope: Cb, Cr (scaled to 0-255 range, centered at 128)
    const cb = Math.min(255, Math.max(0, Math.round(128 + (-0.1687 * r - 0.3313 * g + 0.5 * b))));
    const cr = Math.min(255, Math.max(0, Math.round(128 + (0.5 * r - 0.4187 * g - 0.0813 * b))));
    vectorscopeData[cb * 256 + cr]++;
  }

  return {
    histogram: { r: rHist, g: gHist, b: bHist, luma: lumaHist },
    waveform: { data: waveformData, width },
    vectorscope: { data: vectorscopeData },
  };
}

export function useImageAnalysis(src: string | null): ImageAnalysis {
  const [analysis, setAnalysis] = useState<ImageAnalysis>({
    histogram: null,
    waveform: null,
    vectorscope: null,
    imageWidth: 0,
    imageHeight: 0,
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!src) {
      setAnalysis({
        histogram: null,
        waveform: null,
        vectorscope: null,
        imageWidth: 0,
        imageHeight: 0,
      });
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      if (cancelled) return;

      if (!canvasRef.current) {
        canvasRef.current = document.createElement('canvas');
      }
      const canvas = canvasRef.current;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const result = analyzePixels(imageData);

      if (!cancelled) {
        setAnalysis({
          ...result,
          imageWidth: img.naturalWidth,
          imageHeight: img.naturalHeight,
        });
      }
    };

    img.onerror = () => {
      if (!cancelled) {
        setAnalysis({
          histogram: null,
          waveform: null,
          vectorscope: null,
          imageWidth: 0,
          imageHeight: 0,
        });
      }
    };

    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return analysis;
}
