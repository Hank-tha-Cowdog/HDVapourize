/**
 * PreviewToolbar - Zoom controls, image filter buttons, scope toggles
 * Cyberpunk styling with glow effects
 */

import { usePreviewStore } from '../../stores/previewStore';

const ZOOM_PRESETS = [
  { label: 'Fit', value: 0 },
  { label: '50%', value: 0.5 },
  { label: '100%', value: 1 },
  { label: '200%', value: 2 },
  { label: '400%', value: 4 },
] as const;

const ZOOM_STEP = 1.25;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 10;

export function PreviewToolbar() {
  const zoom = usePreviewStore((s) => s.zoom);
  const setZoom = usePreviewStore((s) => s.setZoom);
  const resetView = usePreviewStore((s) => s.resetView);
  const grayscale = usePreviewStore((s) => s.grayscale);
  const invert = usePreviewStore((s) => s.invert);
  const channelFilter = usePreviewStore((s) => s.channelFilter);
  const toggleGrayscale = usePreviewStore((s) => s.toggleGrayscale);
  const toggleInvert = usePreviewStore((s) => s.toggleInvert);
  const setChannelFilter = usePreviewStore((s) => s.setChannelFilter);
  const showHistogram = usePreviewStore((s) => s.showHistogram);
  const showWaveform = usePreviewStore((s) => s.showWaveform);
  const showVectorscope = usePreviewStore((s) => s.showVectorscope);
  const toggleHistogram = usePreviewStore((s) => s.toggleHistogram);
  const toggleWaveform = usePreviewStore((s) => s.toggleWaveform);
  const toggleVectorscope = usePreviewStore((s) => s.toggleVectorscope);

  const handleZoomIn = () => {
    const current = zoom === 0 ? 1 : zoom;
    setZoom(Math.min(MAX_ZOOM, current * ZOOM_STEP));
  };

  const handleZoomOut = () => {
    const current = zoom === 0 ? 1 : zoom;
    const newZoom = current / ZOOM_STEP;
    setZoom(Math.max(MIN_ZOOM, newZoom));
  };

  const displayZoom = zoom === 0 ? 'Fit' : `${Math.round(zoom * 100)}%`;

  const btnBase =
    'px-2.5 py-1 text-xs rounded-md font-medium transition-all duration-200';
  const btnOff =
    `${btnBase} text-hd-text-muted hover:text-hd-accent-primary hover:bg-hd-bg-tertiary hover:shadow-glow-sm active:scale-95`;
  const btnOn =
    `${btnBase} bg-hd-accent-primary text-black shadow-glow-sm`;

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {/* Zoom controls */}
      <div className="flex items-center gap-1 mr-2">
        <button onClick={handleZoomOut} className={btnOff} title="Zoom out">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>

        <span className="text-xs font-mono text-hd-accent-primary w-12 text-center select-none">
          {displayZoom}
        </span>

        <button onClick={handleZoomIn} className={btnOff} title="Zoom in">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>

        {/* Zoom presets */}
        {ZOOM_PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => {
              if (p.value === 0) {
                resetView();
              } else {
                setZoom(p.value);
              }
            }}
            className={zoom === p.value ? btnOn : btnOff}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Separator */}
      <div className="w-px h-5 bg-hd-border mx-1" />

      {/* Image filter buttons */}
      <div className="flex items-center gap-1 mr-2">
        <button onClick={toggleGrayscale} className={grayscale ? btnOn : btnOff} title="Grayscale">
          B/W
        </button>
        <button
          onClick={() => setChannelFilter('r')}
          className={channelFilter === 'r'
            ? `${btnBase} bg-red-500 text-white shadow-[0_0_15px_#ef444460]`
            : btnOff}
          title="Red channel"
        >
          R
        </button>
        <button
          onClick={() => setChannelFilter('g')}
          className={channelFilter === 'g'
            ? `${btnBase} bg-green-500 text-black shadow-[0_0_15px_#22c55e60]`
            : btnOff}
          title="Green channel"
        >
          G
        </button>
        <button
          onClick={() => setChannelFilter('b')}
          className={channelFilter === 'b'
            ? `${btnBase} bg-blue-500 text-white shadow-[0_0_15px_#3b82f660]`
            : btnOff}
          title="Blue channel"
        >
          B
        </button>
        <button
          onClick={toggleInvert}
          className={invert
            ? `${btnBase} bg-hd-accent-secondary text-white shadow-glow-magenta`
            : btnOff}
          title="Negative/Invert"
        >
          NEG
        </button>
      </div>

      {/* Separator */}
      <div className="w-px h-5 bg-hd-border mx-1" />

      {/* Scope toggles */}
      <div className="flex items-center gap-1">
        <button
          onClick={toggleHistogram}
          className={showHistogram ? btnOn : btnOff}
          title="Histogram"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </button>
        <button
          onClick={toggleWaveform}
          className={showWaveform ? btnOn : btnOff}
          title="Waveform"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        </button>
        <button
          onClick={toggleVectorscope}
          className={showVectorscope ? btnOn : btnOff}
          title="Vectorscope"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <circle cx="12" cy="12" r="9" strokeWidth={2} />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3" />
          </svg>
        </button>
      </div>
    </div>
  );
}
