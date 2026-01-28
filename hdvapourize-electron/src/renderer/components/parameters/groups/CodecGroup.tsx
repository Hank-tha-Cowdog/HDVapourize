import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Select, Slider } from '../controls';
import { PARAMETER_OPTIONS, PARAMETER_RANGES } from '../../../../shared/types/parameters';

export function CodecGroup() {
  const { parameters } = useParametersStore();
  const store = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const codec = parameters.codec;

  return (
    <CollapsibleSection title="Output Codec" defaultOpen={true}>
      <div className="space-y-4">
        <Select
          label="Codec"
          value={codec.codec}
          onChange={store.setCodec}
          options={PARAMETER_OPTIONS.codec}
          disabled={isRunning}
          tooltip="Output video codec"
        />

        <Select
          label="Container"
          value={codec.container}
          onChange={store.setContainer}
          options={PARAMETER_OPTIONS.container}
          disabled={isRunning}
          tooltip="Output container format"
        />

        {/* ProRes-specific options */}
        {codec.codec === 'prores' && (
          <Select
            label="ProRes Profile"
            value={codec.proresProfile}
            onChange={store.setProResProfile}
            options={PARAMETER_OPTIONS.proresProfile}
            disabled={isRunning}
            tooltip="ProRes quality profile"
          />
        )}

        {/* DNx-specific options */}
        {(codec.codec === 'dnxhd' || codec.codec === 'dnxhr') && (
          <Select
            label="DNx Profile"
            value={codec.dnxProfile}
            onChange={store.setDNxProfile}
            options={PARAMETER_OPTIONS.dnxProfile}
            disabled={isRunning}
            tooltip="DNxHD/DNxHR quality profile"
          />
        )}

        {/* FFV1-specific options */}
        {codec.codec === 'ffv1' && (
          <Select
            label="Slices"
            value={codec.ffv1Slices}
            onChange={store.setFFV1Slices}
            options={PARAMETER_OPTIONS.ffv1Slices}
            disabled={isRunning}
            tooltip="Number of slices for parallel encoding"
          />
        )}

        {/* H.264/H.265-specific options */}
        {(codec.codec === 'h264' || codec.codec === 'h265') && (
          <>
            <Select
              label="Preset"
              value={codec.h26xPreset}
              onChange={store.setH26xPreset}
              options={PARAMETER_OPTIONS.h26xPreset}
              disabled={isRunning}
              tooltip="Encoding speed/quality tradeoff"
            />

            <Slider
              label="CRF"
              value={codec.h26xCrf}
              onChange={store.setH26xCrf}
              min={PARAMETER_RANGES.h26xCrf.min}
              max={PARAMETER_RANGES.h26xCrf.max}
              step={PARAMETER_RANGES.h26xCrf.step}
              disabled={isRunning || codec.h26xBitrate > 0}
              tooltip="Constant Rate Factor (0=lossless, 51=worst). Lower = better quality"
            />

            <Slider
              label="Bitrate (kbps)"
              value={codec.h26xBitrate}
              onChange={store.setH26xBitrate}
              min={0}
              max={PARAMETER_RANGES.h26xBitrate.max}
              step={PARAMETER_RANGES.h26xBitrate.step}
              disabled={isRunning}
              tooltip="Target bitrate (0 = use CRF instead)"
              formatValue={(v) => v === 0 ? 'CRF' : `${v}`}
            />

            <Select
              label="Tune"
              value={codec.h26xTune}
              onChange={store.setH26xTune}
              options={PARAMETER_OPTIONS.h26xTune}
              disabled={isRunning}
              tooltip="Tune encoding for specific content type"
            />
          </>
        )}

        {/* Codec descriptions */}
        <div className="bg-hd-bg-tertiary rounded-lg p-3 mt-4">
          <div className="text-xs text-hd-text-muted space-y-1">
            {codec.codec === 'prores' && (
              <p><strong>ProRes:</strong> Apple intermediate codec. Excellent for editing workflows. HQ recommended for archival.</p>
            )}
            {(codec.codec === 'dnxhd' || codec.codec === 'dnxhr') && (
              <p><strong>DNxHD/HR:</strong> Avid intermediate codec. Wide compatibility with professional NLEs.</p>
            )}
            {codec.codec === 'ffv1' && (
              <p><strong>FFV1:</strong> Mathematically lossless. Best for archival where quality is paramount.</p>
            )}
            {codec.codec === 'h264' && (
              <p><strong>H.264:</strong> Excellent compression. Use CRF 18-23 for high quality delivery.</p>
            )}
            {codec.codec === 'h265' && (
              <p><strong>H.265/HEVC:</strong> Better compression than H.264. Supports 10-bit and HDR.</p>
            )}
          </div>
        </div>
      </div>
    </CollapsibleSection>
  );
}
