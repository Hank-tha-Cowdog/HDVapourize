import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Select, Checkbox, Slider, Spinbox } from '../controls';
import { PARAMETER_OPTIONS, PARAMETER_RANGES } from '../../../../shared/types/parameters';

export function FramerateGroup() {
  const { parameters } = useParametersStore();
  const store = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const framerate = parameters.framerate;

  return (
    <CollapsibleSection title="Framerate Conversion">
      <div className="space-y-4">
        <Select
          label="Mode"
          value={framerate.mode}
          onChange={store.setFramerateMode}
          options={PARAMETER_OPTIONS.framerateMode}
          disabled={isRunning}
          tooltip="Framerate conversion mode"
        />

        {framerate.mode !== 'keep' && (
          <>
            <Select
              label="Target Rate"
              value={framerate.targetFramerate}
              onChange={store.setTargetFramerate}
              options={PARAMETER_OPTIONS.targetFramerate}
              disabled={isRunning}
              tooltip="Target output framerate"
            />

            {framerate.targetFramerate === 'custom' && (
              <Spinbox
                label="Custom FPS"
                value={framerate.customFramerate}
                onChange={store.setCustomFramerate}
                min={PARAMETER_RANGES.customFramerate.min}
                max={PARAMETER_RANGES.customFramerate.max}
                step={0.001}
                disabled={isRunning}
                tooltip="Custom framerate value"
              />
            )}
          </>
        )}

        {/* Interpolation options */}
        {framerate.mode === 'interpolate' && (
          <div className="space-y-2 pt-2 border-t border-hd-border">
            <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Interpolation</h4>
            <Select
              label="Method"
              value={framerate.interpolationMethod}
              onChange={store.setInterpolationMethod}
              options={PARAMETER_OPTIONS.interpolationMethod}
              disabled={isRunning}
              tooltip="Frame interpolation algorithm"
            />
          </div>
        )}

        {/* Decimation options */}
        {framerate.mode === 'decimate' && (
          <div className="space-y-2 pt-2 border-t border-hd-border">
            <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Decimation</h4>
            <Select
              label="Method"
              value={framerate.decimateMethod}
              onChange={store.setDecimateMethod}
              options={PARAMETER_OPTIONS.decimateMethod}
              disabled={isRunning}
              tooltip="Frame removal algorithm"
            />

            {framerate.decimateMethod === 'pattern' && (
              <div className="flex items-center gap-4">
                <label className="text-sm text-hd-text-secondary w-40 shrink-0">
                  Pattern
                </label>
                <input
                  type="text"
                  value={framerate.decimatePattern}
                  onChange={(e) => store.setDecimatePattern(e.target.value)}
                  disabled={isRunning}
                  className="input-field flex-1"
                  placeholder="e.g., 2:3"
                />
              </div>
            )}
          </div>
        )}

        {/* Frame Deduplication */}
        <div className="space-y-2 pt-2 border-t border-hd-border">
          <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Frame Deduplication</h4>

          <Checkbox
            label="Deduplicate Frames"
            checked={framerate.deduplicateFrames}
            onChange={store.setDeduplicateFrames}
            disabled={isRunning}
            tooltip="Remove duplicate/similar frames (useful for 29.97 → 23.976)"
          />

          {framerate.deduplicateFrames && (
            <Slider
              label="Threshold"
              value={framerate.deduplicateThreshold}
              onChange={store.setDeduplicateThreshold}
              min={PARAMETER_RANGES.deduplicateThreshold.min}
              max={PARAMETER_RANGES.deduplicateThreshold.max}
              step={PARAMETER_RANGES.deduplicateThreshold.step}
              disabled={isRunning}
              tooltip="Similarity threshold (higher = more frames removed)"
              formatValue={(v) => `${(v * 100).toFixed(0)}%`}
            />
          )}
        </div>

        {/* Info Box */}
        <div className="bg-hd-bg-tertiary rounded-lg p-3 mt-4">
          <div className="text-xs text-hd-text-muted space-y-2">
            <div>
              <strong>Common Conversions:</strong>
            </div>
            <ul className="list-disc list-inside space-y-1 pl-2">
              <li><strong>PAL → NTSC:</strong> 25 → 23.976 (decimate or convert)</li>
              <li><strong>NTSC → Film:</strong> 29.97 → 23.976 (decimate 3:2)</li>
              <li><strong>Slow Motion:</strong> 25 → 50/60 (interpolate)</li>
              <li><strong>HFR → Standard:</strong> 50/60 → 24/25 (decimate)</li>
            </ul>

            {framerate.mode === 'interpolate' && (
              <div className="mt-3 pt-2 border-t border-hd-border">
                <strong>Interpolation Methods:</strong>
                <ul className="list-disc list-inside mt-1 pl-2">
                  <li><strong>MVTools:</strong> Motion-compensated, CPU-based</li>
                  <li><strong>RIFE:</strong> AI-based, requires GPU</li>
                  <li><strong>SVP:</strong> SmoothVideo project algorithm</li>
                  <li><strong>Blend:</strong> Simple frame blending</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </CollapsibleSection>
  );
}
