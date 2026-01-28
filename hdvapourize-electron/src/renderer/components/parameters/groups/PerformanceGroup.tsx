import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Spinbox } from '../controls';
import { PARAMETER_RANGES } from '../../../../shared/types/parameters';

export function PerformanceGroup() {
  const { parameters, setThreadCount } = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const { threadCount } = parameters.performance;
  const range = PARAMETER_RANGES.threadCount;

  return (
    <CollapsibleSection title="Performance & Threading">
      <div className="space-y-4">
        <Spinbox
          label="Thread Count"
          value={threadCount}
          onChange={setThreadCount}
          min={range.min}
          max={range.max}
          disabled={isRunning}
          tooltip="Number of VapourSynth processing threads"
        />
        <p className="text-xs text-hd-text-muted ml-44">
          Recommended: {Math.max(1, navigator.hardwareConcurrency - 2)} threads for your system
        </p>
      </div>
    </CollapsibleSection>
  );
}
