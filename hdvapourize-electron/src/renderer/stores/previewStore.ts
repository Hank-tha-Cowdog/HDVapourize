/**
 * Preview Store - Centralized state for the preview system
 *
 * Manages zoom/pan, image filters, scope visibility, image sources,
 * and view mode. All preview components read from this single store.
 */

import { create } from 'zustand';

export type ViewMode = 'swipe' | 'sideBySide' | 'before' | 'after';
export type ChannelFilter = 'r' | 'g' | 'b' | null;

interface PreviewState {
  // --- Image sources ---
  beforeSrc: string | null;
  afterSrc: string | null;
  isLoading: boolean;
  error: string | null;

  // --- Image dimensions (for scale ratio calculation) ---
  beforeSize: { w: number; h: number };
  afterSize: { w: number; h: number };

  // --- Frame navigation ---
  currentFrame: number;
  totalFrames: number;
  frameRate: number;

  // --- View mode ---
  viewMode: ViewMode;

  // --- Zoom & Pan (shared between both sides) ---
  /** 0 = fit-to-container, otherwise absolute scale (1 = 100%) */
  zoom: number;
  panX: number;
  panY: number;

  // --- Image filters ---
  grayscale: boolean;
  invert: boolean;
  channelFilter: ChannelFilter;

  // --- Scope visibility ---
  showHistogram: boolean;
  showWaveform: boolean;
  showVectorscope: boolean;

  // --- Actions: Image sources ---
  setBeforeSrc: (src: string | null) => void;
  setAfterSrc: (src: string | null) => void;
  setBeforeSize: (w: number, h: number) => void;
  setAfterSize: (w: number, h: number) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearImages: () => void;

  // --- Actions: Frame navigation ---
  setCurrentFrame: (frame: number) => void;
  setTotalFrames: (total: number) => void;
  setFrameRate: (rate: number) => void;

  // --- Actions: View mode ---
  setViewMode: (mode: ViewMode) => void;

  // --- Actions: Zoom & Pan ---
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  resetView: () => void;

  // --- Actions: Image filters ---
  toggleGrayscale: () => void;
  toggleInvert: () => void;
  setChannelFilter: (channel: ChannelFilter) => void;
  clearFilters: () => void;

  // --- Actions: Scope visibility ---
  toggleHistogram: () => void;
  toggleWaveform: () => void;
  toggleVectorscope: () => void;
}

export const usePreviewStore = create<PreviewState>((set) => ({
  // Initial state
  beforeSrc: null,
  afterSrc: null,
  beforeSize: { w: 0, h: 0 },
  afterSize: { w: 0, h: 0 },
  isLoading: false,
  error: null,

  currentFrame: 0,
  totalFrames: 0,
  frameRate: 0,

  viewMode: 'swipe',

  zoom: 0, // 0 = fit mode
  panX: 0,
  panY: 0,

  grayscale: false,
  invert: false,
  channelFilter: null,

  showHistogram: false,
  showWaveform: false,
  showVectorscope: false,

  // Image source actions
  setBeforeSrc: (src) => set({ beforeSrc: src }),
  setAfterSrc: (src) => set({ afterSrc: src }),
  setBeforeSize: (w, h) => set({ beforeSize: { w, h } }),
  setAfterSize: (w, h) => set({ afterSize: { w, h } }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  clearImages: () => set({
    beforeSrc: null,
    afterSrc: null,
    beforeSize: { w: 0, h: 0 },
    afterSize: { w: 0, h: 0 },
    error: null,
  }),

  // Frame navigation actions
  setCurrentFrame: (frame) => set({ currentFrame: frame }),
  setTotalFrames: (total) => set({ totalFrames: total }),
  setFrameRate: (rate) => set({ frameRate: rate }),

  // View mode
  setViewMode: (mode) => set({ viewMode: mode }),

  // Zoom & Pan
  setZoom: (zoom) => set({ zoom }),
  setPan: (x, y) => set({ panX: x, panY: y }),
  resetView: () => set({ zoom: 0, panX: 0, panY: 0 }),

  // Filters
  toggleGrayscale: () =>
    set((s) => ({
      grayscale: !s.grayscale,
      // Grayscale is exclusive with channel filter
      channelFilter: !s.grayscale ? null : s.channelFilter,
    })),

  toggleInvert: () => set((s) => ({ invert: !s.invert })),

  setChannelFilter: (channel) =>
    set((s) => ({
      channelFilter: s.channelFilter === channel ? null : channel,
      // Channel filter is exclusive with grayscale
      grayscale: channel !== null ? false : s.grayscale,
    })),

  clearFilters: () => set({ grayscale: false, invert: false, channelFilter: null }),

  // Scope visibility
  toggleHistogram: () => set((s) => ({ showHistogram: !s.showHistogram })),
  toggleWaveform: () => set((s) => ({ showWaveform: !s.showWaveform })),
  toggleVectorscope: () => set((s) => ({ showVectorscope: !s.showVectorscope })),
}));
