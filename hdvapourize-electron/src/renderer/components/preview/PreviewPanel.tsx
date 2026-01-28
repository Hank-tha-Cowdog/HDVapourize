import { useState, useCallback } from 'react';
import { useParametersStore } from '../../stores';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { FrameSeeker } from './FrameSeeker';

export function PreviewPanel() {
  const parameters = useParametersStore((s) => s.parameters);

  const [currentFrame, setCurrentFrame] = useState(0);
  const [totalFrames, setTotalFrames] = useState(0);
  const [beforeSrc, setBeforeSrc] = useState<string | null>(null);
  const [afterSrc, setAfterSrc] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'before' | 'after'>('split');

  const hasInput = !!parameters.io.inputPath;

  const extractFrame = useCallback(async (frame: number) => {
    if (!hasInput) return;
    setIsLoading(true);
    setCurrentFrame(frame);

    try {
      // Get video info for total frame count if not yet known
      if (totalFrames === 0) {
        const infoResult = await window.electron.pipeline.getVideoInfo(parameters.io.inputPath);
        if (infoResult.success && infoResult.info) {
          setTotalFrames(infoResult.info.frameCount);
        }
      }

      // Extract original frame
      const original = await window.electron.preview.extractFrame(
        parameters.io.inputPath,
        frame
      );

      if (original.success && original.imagePath) {
        setBeforeSrc(`file://${original.imagePath}`);
      }

      // Extract processed frame
      const { io, ...paramWithoutIo } = parameters;
      const processed = await window.electron.preview.processFrame(
        parameters.io.inputPath,
        frame,
        paramWithoutIo
      );

      if (processed.success && processed.imagePath) {
        setAfterSrc(`file://${processed.imagePath}`);
      }
    } catch {
      // Error handled by IPC
    } finally {
      setIsLoading(false);
    }
  }, [hasInput, parameters]);

  const handleSeek = (frame: number) => {
    extractFrame(frame);
  };

  const handleClearCache = async () => {
    await window.electron.preview.clearCache();
    setBeforeSrc(null);
    setAfterSrc(null);
  };

  return (
    <div className="space-y-4">
      {/* Preview Header */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Frame Preview</h3>
          <div className="flex items-center gap-2">
            {/* View mode toggle */}
            <div className="flex bg-hd-bg-primary rounded-lg p-0.5">
              {(['before', 'split', 'after'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`
                    px-3 py-1 text-xs rounded-md transition-colors
                    ${viewMode === mode
                      ? 'bg-hd-accent-primary text-white'
                      : 'text-hd-text-muted hover:text-hd-text-primary'}
                  `}
                >
                  {mode === 'before' ? 'Original' : mode === 'after' ? 'Processed' : 'Compare'}
                </button>
              ))}
            </div>

            <button
              onClick={() => extractFrame(currentFrame)}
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

        {/* Comparison View */}
        {viewMode === 'split' ? (
          <BeforeAfterSlider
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
              <img src={beforeSrc} alt="Original" className="w-full h-full object-contain" />
            ) : viewMode === 'after' && afterSrc ? (
              <img src={afterSrc} alt="Processed" className="w-full h-full object-contain" />
            ) : !isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-hd-text-muted">
                <svg className="w-16 h-16 mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-sm">No frame extracted</p>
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
