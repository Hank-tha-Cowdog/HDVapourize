import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Select, Slider, Checkbox, RadioGroup } from '../controls';
import { PARAMETER_OPTIONS, PARAMETER_RANGES } from '../../../../shared/types/parameters';

export function QTGMCGroup() {
  const { parameters } = useParametersStore();
  const store = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const qtgmc = parameters.qtgmc;

  return (
    <CollapsibleSection title="Deinterlacing (QTGMC)">
      <div className="space-y-4">
        {/* Preset and Field Order */}
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Preset"
            value={qtgmc.preset}
            onChange={store.setQTGMCPreset}
            options={PARAMETER_OPTIONS.qtgmcPreset}
            disabled={isRunning}
            tooltip="Quality/speed trade-off preset"
          />
          <Select
            label="Field Order"
            value={qtgmc.fieldOrder}
            onChange={store.setFieldOrder}
            options={PARAMETER_OPTIONS.fieldOrder}
            disabled={isRunning}
            tooltip="Interlacing field order (TFF=Top Field First, BFF=Bottom Field First)"
          />
        </div>

        {/* Core parameters */}
        <Slider
          label="Source Matching"
          value={qtgmc.sourceMatching}
          onChange={store.setSourceMatching}
          {...PARAMETER_RANGES.sourceMatching}
          disabled={isRunning}
          tooltip="Level of source matching (higher = better quality, slower)"
        />

        <Slider
          label="Lossless Mode"
          value={qtgmc.losslessMode}
          onChange={store.setLosslessMode}
          {...PARAMETER_RANGES.losslessMode}
          disabled={isRunning}
          tooltip="Lossless processing mode (2 = maximum quality)"
        />

        <Slider
          label="Sharpening"
          value={qtgmc.sharpening}
          onChange={store.setSharpening}
          {...PARAMETER_RANGES.sharpening}
          disabled={isRunning}
          formatValue={(v) => v.toFixed(1)}
          tooltip="Output sharpening strength"
        />

        <Slider
          label="Match Enhancement"
          value={qtgmc.matchEnhancement}
          onChange={store.setMatchEnhancement}
          {...PARAMETER_RANGES.matchEnhancement}
          disabled={isRunning}
          formatValue={(v) => v.toFixed(2)}
          tooltip="Enhancement of matched frames"
        />

        {/* Temporal Radius */}
        <div className="border-t border-hd-border pt-4 mt-4">
          <h4 className="text-sm font-medium mb-3">Temporal Radius</h4>
          <div className="grid grid-cols-3 gap-4">
            <Slider
              label="TR0"
              value={qtgmc.tr0}
              onChange={store.setTR0}
              {...PARAMETER_RANGES.tr0}
              disabled={isRunning}
              tooltip="Temporal radius for motion analysis"
            />
            <Slider
              label="TR1"
              value={qtgmc.tr1}
              onChange={store.setTR1}
              {...PARAMETER_RANGES.tr1}
              disabled={isRunning}
              tooltip="Temporal radius for initial output"
            />
            <Slider
              label="TR2"
              value={qtgmc.tr2}
              onChange={store.setTR2}
              {...PARAMETER_RANGES.tr2}
              disabled={isRunning}
              tooltip="Temporal radius for final output"
            />
          </div>
        </div>

        {/* Noise Processing */}
        <div className="border-t border-hd-border pt-4 mt-4">
          <h4 className="text-sm font-medium mb-3">Noise Processing</h4>
          <Checkbox
            label="Enable Noise Processing"
            checked={qtgmc.enableNoiseProcessing}
            onChange={store.setEnableNoiseProcessing}
            disabled={isRunning}
            tooltip="Enable temporal noise processing"
          />

          {qtgmc.enableNoiseProcessing && (
            <div className="mt-4 space-y-4 ml-6">
              <Slider
                label="Noise Restoration"
                value={qtgmc.noiseRestoration}
                onChange={store.setNoiseRestoration}
                {...PARAMETER_RANGES.noiseRestoration}
                disabled={isRunning}
                formatValue={(v) => v.toFixed(2)}
                tooltip="Amount of noise to restore after processing"
              />
              <Slider
                label="EZ Denoise"
                value={qtgmc.ezDenoise}
                onChange={store.setEZDenoise}
                {...PARAMETER_RANGES.ezDenoise}
                disabled={isRunning}
                formatValue={(v) => v.toFixed(1)}
                tooltip="Easy denoise strength (0 = disabled)"
              />
            </div>
          )}
        </div>

        {/* Chroma Options */}
        <div className="border-t border-hd-border pt-4 mt-4">
          <h4 className="text-sm font-medium mb-3">Chroma Options</h4>
          <div className="grid grid-cols-3 gap-4">
            <Checkbox
              label="Chroma Motion"
              checked={qtgmc.chromaMotion}
              onChange={store.setChromaMotion}
              disabled={isRunning}
              tooltip="Process chroma for motion analysis"
            />
            <Checkbox
              label="Chroma Noise"
              checked={qtgmc.chromaNoise}
              onChange={store.setChromaNoise}
              disabled={isRunning}
              tooltip="Process chroma for noise"
            />
            <Checkbox
              label="Precise Mode"
              checked={qtgmc.preciseMode}
              onChange={store.setPreciseMode}
              disabled={isRunning}
              tooltip="Use precise calculations"
            />
          </div>
        </div>

        {/* Repair Settings */}
        <div className="border-t border-hd-border pt-4 mt-4">
          <h4 className="text-sm font-medium mb-3">Repair Settings</h4>
          <div className="grid grid-cols-2 gap-4">
            <Slider
              label="Primary Repair (Rep0)"
              value={qtgmc.rep0}
              onChange={store.setRep0}
              {...PARAMETER_RANGES.rep0}
              disabled={isRunning}
              tooltip="Primary repair strength for matched frames"
            />
            <Slider
              label="Secondary Repair (Rep2)"
              value={qtgmc.rep2}
              onChange={store.setRep2}
              {...PARAMETER_RANGES.rep2}
              disabled={isRunning}
              tooltip="Secondary repair strength for final output"
            />
          </div>
          <div className="mt-4">
            <Checkbox
              label="Border Handling"
              checked={qtgmc.borderHandling}
              onChange={store.setBorderHandling}
              disabled={isRunning}
              tooltip="Handle frame borders during processing"
            />
          </div>
        </div>

        {/* Frame Rate */}
        <div className="border-t border-hd-border pt-4 mt-4">
          <RadioGroup
            label="Frame Rate"
            value={qtgmc.frameRate}
            onChange={store.setFrameRate}
            options={PARAMETER_OPTIONS.frameRate}
            disabled={isRunning}
            tooltip="Output frame rate relative to source"
          />
          <p className="text-xs text-hd-text-muted ml-44 mt-1">
            "Convert to Half" outputs 1 frame per field (recommended for most cases)
          </p>
        </div>
      </div>
    </CollapsibleSection>
  );
}
