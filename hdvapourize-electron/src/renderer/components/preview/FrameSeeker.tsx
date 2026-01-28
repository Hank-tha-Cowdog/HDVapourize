import { useState } from 'react';

interface FrameSeekerProps {
  currentFrame: number;
  totalFrames: number;
  onSeek: (frame: number) => void;
  disabled: boolean;
}

export function FrameSeeker({ currentFrame, totalFrames, onSeek, disabled }: FrameSeekerProps) {
  const [inputValue, setInputValue] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const frame = parseInt(e.target.value, 10);
    onSeek(frame);
  };

  const handleInputSubmit = () => {
    const frame = parseInt(inputValue, 10);
    if (!isNaN(frame) && frame >= 0 && frame < totalFrames) {
      onSeek(frame);
    }
    setIsEditing(false);
    setInputValue('');
  };

  const handleStep = (delta: number) => {
    const newFrame = Math.max(0, Math.min(totalFrames - 1, currentFrame + delta));
    onSeek(newFrame);
  };

  return (
    <div className="space-y-2">
      {/* Slider */}
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={Math.max(0, totalFrames - 1)}
          value={currentFrame}
          onChange={handleSliderChange}
          disabled={disabled || totalFrames === 0}
          className="slider flex-1"
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          {/* Step back 10 */}
          <button
            onClick={() => handleStep(-10)}
            disabled={disabled || currentFrame <= 0}
            className="p-1.5 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded disabled:opacity-30"
            title="Back 10 frames"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>

          {/* Step back 1 */}
          <button
            onClick={() => handleStep(-1)}
            disabled={disabled || currentFrame <= 0}
            className="p-1.5 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded disabled:opacity-30"
            title="Previous frame"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Frame counter */}
          {isEditing ? (
            <input
              type="number"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onBlur={handleInputSubmit}
              onKeyDown={(e) => e.key === 'Enter' && handleInputSubmit()}
              className="w-20 px-2 py-1 text-xs text-center bg-hd-bg-primary border border-hd-border rounded"
              autoFocus
              min={0}
              max={totalFrames - 1}
            />
          ) : (
            <button
              onClick={() => {
                setInputValue(String(currentFrame));
                setIsEditing(true);
              }}
              disabled={disabled}
              className="px-3 py-1 text-xs font-mono text-hd-text-secondary hover:bg-hd-bg-tertiary rounded"
            >
              {currentFrame} / {totalFrames}
            </button>
          )}

          {/* Step forward 1 */}
          <button
            onClick={() => handleStep(1)}
            disabled={disabled || currentFrame >= totalFrames - 1}
            className="p-1.5 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded disabled:opacity-30"
            title="Next frame"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Step forward 10 */}
          <button
            onClick={() => handleStep(10)}
            disabled={disabled || currentFrame >= totalFrames - 1}
            className="p-1.5 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded disabled:opacity-30"
            title="Forward 10 frames"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Quick jump buttons */}
        <div className="flex items-center gap-1 text-xs">
          <button
            onClick={() => onSeek(0)}
            disabled={disabled}
            className="px-2 py-1 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded"
          >
            Start
          </button>
          <button
            onClick={() => onSeek(Math.floor(totalFrames / 4))}
            disabled={disabled}
            className="px-2 py-1 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded"
          >
            25%
          </button>
          <button
            onClick={() => onSeek(Math.floor(totalFrames / 2))}
            disabled={disabled}
            className="px-2 py-1 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded"
          >
            50%
          </button>
          <button
            onClick={() => onSeek(Math.floor((totalFrames * 3) / 4))}
            disabled={disabled}
            className="px-2 py-1 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded"
          >
            75%
          </button>
          <button
            onClick={() => onSeek(Math.max(0, totalFrames - 1))}
            disabled={disabled}
            className="px-2 py-1 text-hd-text-muted hover:text-hd-text-primary hover:bg-hd-bg-tertiary rounded"
          >
            End
          </button>
        </div>
      </div>
    </div>
  );
}
