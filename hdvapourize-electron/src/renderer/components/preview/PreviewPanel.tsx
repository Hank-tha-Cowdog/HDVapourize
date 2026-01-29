import { useCallback, useEffect, useRef } from 'react';
import { useParametersStore } from '../../stores';
import { usePreviewStore } from '../../stores/previewStore';
import { useImageAnalysis } from '../../hooks/useImageAnalysis';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { SideBySideView } from './SideBySideView';
import { FrameSeeker } from './FrameSeeker';
import { PreviewToolbar } from './PreviewToolbar';
import { ZoomableImage } from './ZoomableImage';
import { Histogram } from './scopes/Histogram';
import { Waveform } from './scopes/Waveform';
import { Vectorscope } from './scopes/Vectorscope';

export function PreviewPanel() {
  const parameters = useParametersStore((s) => s.parameters);

  // Preview store state
  const beforeSrc = usePreviewStore((s) => s.beforeSrc);
  const afterSrc = usePreviewStore((s) => s.afterSrc);
  const isLoading = usePreviewStore((s) => s.isLoading);
  const error = usePreviewStore((s) => s.error);
  const currentFrame = usePreviewStore((s) => s.currentFrame);
  const totalFrames = usePreviewStore((s) => s.totalFrames);
  const frameRate = usePreviewStore((s) => s.frameRate);
  const viewMode = usePreviewStore((s) => s.viewMode);
  const showHistogram = usePreviewStore((s) => s.showHistogram);
  const showWaveform = usePreviewStore((s) => s.showWaveform);
  const showVectorscope = usePreviewStore((s) => s.showVectorscope);

  // Preview store actions
  const setBeforeSrc = usePreviewStore((s) => s.setBeforeSrc);
  const setAfterSrc = usePreviewStore((s) => s.setAfterSrc);
  const setIsLoading = usePreviewStore((s) => s.setIsLoading);
  const setError = usePreviewStore((s) => s.setError);
  const setCurrentFrame = usePreviewStore((s) => s.setCurrentFrame);
  const setTotalFrames = usePreviewStore((s) => s.setTotalFrames);
  const setFrameRate = usePreviewStore((s) => s.setFrameRate);
  const setViewMode = usePreviewStore((s) => s.setViewMode);
  const clearImages = usePreviewStore((s) => s.clearImages);

  // Image analysis for scopes
  const beforeAnalysis = useImageAnalysis(beforeSrc);
  const afterAnalysis = useImageAnalysis(afterSrc);

  const hasInput = !!parameters.io.inputPath;
  const lastProbedPath = useRef<string>('');

  // Load video info when input file changes
  useEffect(() => {
    if (!hasInput || parameters.io.inputPath === lastProbedPath.current) return;

    let cancelled = false;

    (async () => {
      try {
        const result = await window.electron.pipeline.getVideoInfo(parameters.io.inputPath);
        if (cancelled) return;
        if (result.success && result.info) {
          setTotalFrames(result.info.frameCount);
          setFrameRate(result.info.frameRate);
          lastProbedPath.current = parameters.io.inputPath;
          setCurrentFrame(0);
          clearImages();
        }
      } catch {
        // Probe failed - video info unavailable
      }
    })();

    return () => { cancelled = true; };
  }, [hasInput, parameters.io.inputPath, setTotalFrames, setFrameRate, setCurrentFrame, clearImages]);

  // Extract frame (only called by explicit button click)
  const handleExtract = useCallback(async () => {
    if (!hasInput) return;
    setIsLoading(true);
    setError(null);

    try {
      const original = await window.electron.preview.extractFrame(
        parameters.io.inputPath,
        currentFrame,
        frameRate || undefined,
      );

      if (original.success && original.imagePath) {
        const beforeUrl = `preview://${original.imagePath}?t=${Date.now()}`;
        setBeforeSrc(beforeUrl);
      } else {
        setError(original.error || 'Failed to extract original frame');
        setIsLoading(false);
        return;
      }

      // Extract processed frame
      const { io: _io, ...paramWithoutIo } = parameters;
      const processed = await window.electron.preview.processFrame(
        parameters.io.inputPath,
        currentFrame,
        paramWithoutIo,
      );

      if (processed.success && processed.imagePath) {
        const afterUrl = `preview://${processed.imagePath}?t=${Date.now()}`;
        setAfterSrc(afterUrl);
      } else {
        setError(processed.error || 'Failed to extract processed frame');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setError(msg);
      console.error('[Preview]', msg);
    } finally {
      setIsLoading(false);
    }
  }, [hasInput, parameters, currentFrame, frameRate, setBeforeSrc, setAfterSrc, setIsLoading, setError]);

  const handleSeek = (frame: number) => {
    setCurrentFrame(frame);
  };

  const handleClearCache = async () => {
    await window.electron.preview.clearCache();
    clearImages();
  };

  const anyScopeVisible = showHistogram || showWaveform || showVectorscope;
  const isCompareMode = viewMode === 'swipe' || viewMode === 'sideBySide';

  // View mode definitions for the toggle
  const viewModes = [
    { key: 'before', label: 'Original' },
    { key: 'swipe', label: 'Swipe' },
    { key: 'sideBySide', label: 'Side by Side' },
    { key: 'after', label: 'Processed' },
  ] as const;

  return (
    <div className="space-y-4">
      {/* Preview Header */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Frame Preview</h3>
          <div className="flex items-center gap-2">
            {/* View mode toggle */}
            <div className="flex bg-hd-bg-primary rounded-lg p-0.5">
              {viewModes.map((mode) => (
                <button
                  key={mode.key}
                  onClick={() => setViewMode(mode.key)}
                  className={`
                    px-3 py-1 text-xs rounded-md transition-colors
                    ${viewMode === mode.key
                      ? 'bg-hd-accent-primary text-white'
                      : 'text-hd-text-muted hover:text-hd-text-primary'}
                  `}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <button
              onClick={handleExtract}
              disabled={!hasInput || isLoading}
              className="btn-primary text-sm"
            >
              {isLoading ? 'Extracting...' : 'Extract Frame'}
            </button>

            <button
              onClick={handleClearCache}
              className="btn-secondary text-sm"
              title="Clear preview cache"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Toolbar: Zoom, Filters, Scopes */}
        <div className="mb-3">
          <PreviewToolbar />
        </div>

        {/* Error display */}
        {error && (
          <div className="mb-4 p-2 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-400">
            {error}
          </div>
        )}

        {/* Preview Views */}
        {viewMode === 'swipe' ? (
          <BeforeAfterSlider
            beforeSrc={beforeSrc}
            afterSrc={afterSrc}
            isLoading={isLoading}
          />
        ) : viewMode === 'sideBySide' ? (
          <SideBySideView
            beforeSrc={beforeSrc}
            afterSrc={afterSrc}
            isLoading={isLoading}
          />
        ) : (
          <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="w-8 h-8 border-2 border-hd-accent-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            {viewMode === 'before' && beforeSrc ? (
              <ZoomableImage src={beforeSrc} alt="Original" className="w-full h-full" />
            ) : viewMode === 'after' && afterSrc ? (
              <ZoomableImage src={afterSrc} alt="Processed" className="w-full h-full" />
            ) : !isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-hd-text-muted">
                <svg className="w-16 h-16 mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-sm">No frame extracted</p>
                <p className="text-xs mt-1 text-hd-text-muted">Seek to a frame and click Extract Frame</p>
              </div>
            )}
            {/* Label overlay */}
            {(viewMode === 'before' && beforeSrc) || (viewMode === 'after' && afterSrc) ? (
              <div className="absolute top-3 left-3 px-2 py-1 bg-black/70 rounded text-xs font-medium text-white z-10">
                {viewMode === 'before' ? 'Original' : 'Processed'}
              </div>
            ) : null}
          </div>
        )}

        {/* Scopes */}
        {anyScopeVisible && (beforeSrc || afterSrc) && (
          <div className="mt-4">
            {isCompareMode ? (
              /* Compare modes: two columns */
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-hd-text-muted">Original</div>
                  <ScopeColumn
                    showHistogram={showHistogram}
                    showWaveform={showWaveform}
                    showVectorscope={showVectorscope}
                    analysis={beforeAnalysis}
                  />
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-hd-text-muted">Processed</div>
                  <ScopeColumn
                    showHistogram={showHistogram}
                    showWaveform={showWaveform}
                    showVectorscope={showVectorscope}
                    analysis={afterAnalysis}
                  />
                </div>
              </div>
            ) : (
              /* Single mode: one column for active side */
              <div className="space-y-2">
                <ScopeColumn
                  showHistogram={showHistogram}
                  showWaveform={showWaveform}
                  showVectorscope={showVectorscope}
                  analysis={viewMode === 'before' ? beforeAnalysis : afterAnalysis}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Frame Seeker */}
      <div className="card">
        <FrameSeeker
          currentFrame={currentFrame}
          totalFrames={totalFrames}
          onSeek={handleSeek}
          disabled={!hasInput}
        />
      </div>

      {/* File info */}
      {!hasInput && (
        <div className="card text-center py-6">
          <p className="text-hd-text-secondary text-sm">Select an input file to enable preview</p>
        </div>
      )}
    </div>
  );
}

/** Helper component for a column of scope displays */
function ScopeColumn({
  showHistogram,
  showWaveform,
  showVectorscope,
  analysis,
}: {
  showHistogram: boolean;
  showWaveform: boolean;
  showVectorscope: boolean;
  analysis: ReturnType<typeof useImageAnalysis>;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {showHistogram && <Histogram data={analysis.histogram} />}
      {showWaveform && <Waveform data={analysis.waveform} />}
      {showVectorscope && <Vectorscope data={analysis.vectorscope} />}
    </div>
  );
}
