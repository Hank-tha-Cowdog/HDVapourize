import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Select, Checkbox, Slider } from '../controls';
import { PARAMETER_OPTIONS, PARAMETER_RANGES } from '../../../../shared/types/parameters';

export function HDRGroup() {
  const { parameters } = useParametersStore();
  const store = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const hdr = parameters.hdr;

  return (
    <CollapsibleSection title="HDR Settings">
      <div className="space-y-4">
        <Checkbox
          label="Enable HDR Output"
          checked={hdr.enabled}
          onChange={store.setHDREnabled}
          disabled={isRunning}
          tooltip="Output in HDR format with appropriate metadata"
        />

        {hdr.enabled && (
          <>
            <Select
              label="HDR Format"
              value={hdr.format}
              onChange={store.setHDRFormat}
              options={PARAMETER_OPTIONS.hdrFormat}
              disabled={isRunning}
              tooltip="HDR standard to use"
            />

            <Select
              label="Mastering Display"
              value={hdr.masteringDisplay}
              onChange={store.setMasteringDisplay}
              options={PARAMETER_OPTIONS.hdrMasteringDisplay}
              disabled={isRunning}
              tooltip="Target mastering display characteristics"
            />

            <div className="space-y-2 pt-2 border-t border-hd-border">
              <h4 className="text-xs font-semibold text-hd-text-muted uppercase tracking-wide">Content Light Levels</h4>

              <Slider
                label="Max CLL (nits)"
                value={hdr.maxCLL}
                onChange={store.setMaxCLL}
                min={PARAMETER_RANGES.maxCLL.min}
                max={PARAMETER_RANGES.maxCLL.max}
                step={PARAMETER_RANGES.maxCLL.step}
                disabled={isRunning}
                tooltip="Maximum Content Light Level - peak brightness in nits"
              />

              <Slider
                label="Max FALL (nits)"
                value={hdr.maxFALL}
                onChange={store.setMaxFALL}
                min={PARAMETER_RANGES.maxFALL.min}
                max={PARAMETER_RANGES.maxFALL.max}
                step={PARAMETER_RANGES.maxFALL.step}
                disabled={isRunning}
                tooltip="Maximum Frame Average Light Level"
              />
            </div>

            <Checkbox
              label="Inject Metadata"
              checked={hdr.injectMetadata}
              onChange={store.setInjectMetadata}
              disabled={isRunning}
              tooltip="Embed HDR metadata in output stream"
            />
          </>
        )}

        {/* HDR Format Info */}
        <div className="bg-hd-bg-tertiary rounded-lg p-3 mt-4">
          <div className="text-xs text-hd-text-muted space-y-2">
            <div>
              <strong>HDR Formats:</strong>
            </div>
            <ul className="list-disc list-inside space-y-1 pl-2">
              <li><strong>HDR10:</strong> Static metadata, PQ transfer. Most compatible.</li>
              <li><strong>HDR10+:</strong> Dynamic metadata, frame-by-frame brightness.</li>
              <li><strong>HLG:</strong> Backwards compatible with SDR displays.</li>
              <li><strong>Dolby Vision:</strong> Premium dynamic HDR. Requires license.</li>
            </ul>

            {hdr.enabled && (
              <div className="mt-3 pt-2 border-t border-hd-border">
                <strong>Requirements:</strong>
                <ul className="list-disc list-inside mt-1 pl-2">
                  <li>Use H.265/HEVC codec for best HDR support</li>
                  <li>Target Rec.2020 color space</li>
                  <li>PQ (ST 2084) transfer for HDR10/10+</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </CollapsibleSection>
  );
}
