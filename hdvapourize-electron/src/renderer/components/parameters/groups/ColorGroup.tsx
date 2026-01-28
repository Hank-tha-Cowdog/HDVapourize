import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Select, Checkbox } from '../controls';
import { PARAMETER_OPTIONS } from '../../../../shared/types/parameters';

export function ColorGroup() {
  const { parameters } = useParametersStore();
  const store = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const color = parameters.color;

  return (
    <CollapsibleSection title="Color Space">
      <div className="space-y-4">
        {/* Source Color Space */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Source</h4>
          <Select
            label="Color Space"
            value={color.sourceColorSpace}
            onChange={store.setSourceColorSpace}
            options={PARAMETER_OPTIONS.sourceColorSpace}
            disabled={isRunning}
            tooltip="Source color primaries"
          />

          <Select
            label="Transfer"
            value={color.sourceTransfer}
            onChange={store.setSourceTransfer}
            options={PARAMETER_OPTIONS.transferFunction}
            disabled={isRunning}
            tooltip="Source transfer function (gamma curve)"
          />
        </div>

        {/* Target Color Space */}
        <div className="space-y-2 pt-2 border-t border-hd-border">
          <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Target</h4>
          <Select
            label="Color Space"
            value={color.targetColorSpace}
            onChange={store.setTargetColorSpace}
            options={PARAMETER_OPTIONS.targetColorSpace}
            disabled={isRunning}
            tooltip="Output color primaries"
          />

          <Select
            label="Transfer"
            value={color.targetTransfer}
            onChange={store.setTargetTransfer}
            options={PARAMETER_OPTIONS.transferFunction}
            disabled={isRunning}
            tooltip="Output transfer function (gamma curve)"
          />
        </div>

        {/* Processing Options */}
        <div className="space-y-2 pt-2 border-t border-hd-border">
          <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Processing</h4>

          <Checkbox
            label="Chroma Resample"
            checked={color.chromaResample}
            onChange={store.setChromaResample}
            disabled={isRunning}
            tooltip="Apply high-quality chroma resampling during conversion"
          />

          <Checkbox
            label="Tonemapping"
            checked={color.tonemapping}
            onChange={store.setTonemapping}
            disabled={isRunning}
            tooltip="Apply tonemapping for HDR to SDR conversion"
          />

          {color.tonemapping && (
            <Select
              label="Method"
              value={color.tonemappingMethod}
              onChange={store.setTonemappingMethod}
              options={PARAMETER_OPTIONS.tonemappingMethod}
              disabled={isRunning}
              tooltip="Tonemapping algorithm"
            />
          )}
        </div>

        {/* Color Space Info */}
        <div className="bg-hd-bg-tertiary rounded-lg p-3 mt-4">
          <div className="text-xs text-hd-text-muted space-y-2">
            <div>
              <strong>Common Workflows:</strong>
            </div>
            <ul className="list-disc list-inside space-y-1 pl-2">
              <li><strong>SD Archive:</strong> Rec.601 → Rec.709</li>
              <li><strong>HD Master:</strong> Rec.709 → Rec.709</li>
              <li><strong>Cinema DCP:</strong> Any → DCI-P3</li>
              <li><strong>UHD/HDR:</strong> Any → Rec.2020</li>
              <li><strong>Color Grading:</strong> Any → ACEScg (Linear)</li>
            </ul>
          </div>
        </div>
      </div>
    </CollapsibleSection>
  );
}
