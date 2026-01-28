import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Select } from '../controls';
import { PARAMETER_OPTIONS } from '../../../../shared/types/parameters';

export function FormatGroup() {
  const { parameters } = useParametersStore();
  const store = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const format = parameters.format;

  return (
    <CollapsibleSection title="Internal Format">
      <div className="space-y-4">
        <Select
          label="Pixel Format"
          value={format.outputFormat}
          onChange={store.setOutputFormat}
          options={PARAMETER_OPTIONS.outputFormat}
          disabled={isRunning}
          tooltip="Internal processing pixel format (before encoding)"
        />

        <Select
          label="Dithering"
          value={format.dithering}
          onChange={store.setDithering}
          options={PARAMETER_OPTIONS.dithering}
          disabled={isRunning}
          tooltip="Dithering method for bit depth conversion"
        />

        {/* Format descriptions */}
        <div className="bg-hd-bg-tertiary rounded-lg p-3 mt-4">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium">Internal Processing Format</span>
          </div>
          <p className="text-xs text-hd-text-secondary mb-2">
            This sets the pixel format used by VapourSynth during processing.
            The final output format depends on your codec selection.
          </p>
          <div className="text-xs text-hd-text-muted space-y-1">
            <p><strong>YUV422P10:</strong> 10-bit 4:2:2 - Professional broadcast standard</p>
            <p><strong>YUV444P10:</strong> 10-bit 4:4:4 - Maximum chroma resolution</p>
            <p><strong>YUV420P10:</strong> 10-bit 4:2:0 - Consumer-oriented format</p>
          </div>
        </div>
      </div>
    </CollapsibleSection>
  );
}
