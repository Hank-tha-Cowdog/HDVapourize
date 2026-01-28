import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { RadioGroup } from '../controls';
import { PARAMETER_OPTIONS } from '../../../../shared/types/parameters';

export function SourceGroup() {
  const { parameters, setSourceFilter } = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const { filter } = parameters.source;

  return (
    <CollapsibleSection title="Source Loading">
      <div className="space-y-4">
        <RadioGroup
          label="Source Filter"
          value={filter}
          onChange={setSourceFilter}
          options={PARAMETER_OPTIONS.sourceFilter}
          disabled={isRunning}
          tooltip="Method used to load source video files"
        />
        <p className="text-xs text-hd-text-muted ml-44">
          Auto-detect uses FFmpegSource2 with fallback to LSMASHSource
        </p>
      </div>
    </CollapsibleSection>
  );
}
