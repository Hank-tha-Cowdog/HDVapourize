import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Select, Slider, Checkbox } from '../controls';
import { PARAMETER_OPTIONS, PARAMETER_RANGES } from '../../../../shared/types/parameters';

export function ChromaGroup() {
  const { parameters } = useParametersStore();
  const store = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const chroma = parameters.chroma;

  return (
    <CollapsibleSection title="Chroma Cleanup">
      <div className="space-y-4">
        <p className="text-xs text-hd-text-muted mb-4">
          Temporal chroma smoothing to reduce color bleeding and artifacts from interlaced content.
        </p>

        {/* Temporal Weights */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium">Temporal Blending</h4>
          <Slider
            label="Previous Frame Weight"
            value={chroma.prevFrameWeight}
            onChange={store.setPrevFrameWeight}
            {...PARAMETER_RANGES.prevFrameWeight}
            disabled={isRunning}
            formatValue={(v) => v.toFixed(2)}
            tooltip="Weight given to the previous frame for temporal smoothing"
          />
          <Slider
            label="Two-Frame Weight"
            value={chroma.twoFrameWeight}
            onChange={store.setTwoFrameWeight}
            {...PARAMETER_RANGES.twoFrameWeight}
            disabled={isRunning}
            formatValue={(v) => v.toFixed(2)}
            tooltip="Weight for two-frame average blending"
          />
        </div>

        {/* Vertical Processing */}
        <div className="border-t border-hd-border pt-4 mt-4">
          <h4 className="text-sm font-medium mb-3">Vertical Processing</h4>
          <Select
            label="Vertical Strength"
            value={chroma.verticalStrength}
            onChange={store.setVerticalStrength}
            options={PARAMETER_OPTIONS.verticalStrength}
            disabled={isRunning}
            tooltip="Strength of vertical chroma convolution"
          />
          <div className="mt-4">
            <Slider
              label="Aggressive Threshold"
              value={chroma.aggressiveModeThresh}
              onChange={store.setAggressiveModeThresh}
              {...PARAMETER_RANGES.aggressiveModeThresh}
              disabled={isRunning}
              tooltip="Threshold for aggressive chroma correction mode"
            />
          </div>
        </div>

        {/* Horizontal Processing */}
        <div className="border-t border-hd-border pt-4 mt-4">
          <h4 className="text-sm font-medium mb-3">Horizontal Processing</h4>
          <Checkbox
            label="Enable Horizontal Smoothing"
            checked={chroma.horizontalSmoothing}
            onChange={store.setHorizontalSmoothing}
            disabled={isRunning}
            tooltip="Enable horizontal chroma smoothing"
          />
          {chroma.horizontalSmoothing && (
            <div className="mt-4 ml-6">
              <Slider
                label="Horizontal Blend"
                value={chroma.horizontalBlend}
                onChange={store.setHorizontalBlend}
                {...PARAMETER_RANGES.horizontalBlend}
                disabled={isRunning}
                formatValue={(v) => v.toFixed(2)}
                tooltip="Blend weight for horizontal smoothing"
              />
            </div>
          )}
        </div>
      </div>
    </CollapsibleSection>
  );
}
