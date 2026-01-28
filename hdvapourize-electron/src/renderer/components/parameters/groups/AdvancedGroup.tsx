import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Checkbox } from '../controls';

export function AdvancedGroup() {
  const { parameters } = useParametersStore();
  const store = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const advanced = parameters.advanced;

  return (
    <CollapsibleSection title="Advanced Options" defaultOpen={false}>
      <div className="space-y-4">
        <Checkbox
          label="Debug Output"
          checked={advanced.debugOutput}
          onChange={store.setDebugOutput}
          disabled={isRunning}
          tooltip="Enable verbose debug output in logs"
        />

        <Checkbox
          label="GPU Memory Monitoring"
          checked={advanced.gpuMonitoring}
          onChange={store.setGPUMonitoring}
          disabled={isRunning}
          tooltip="Monitor and log GPU memory usage (NVIDIA only)"
        />

        <Checkbox
          label="Performance Profiling"
          checked={advanced.performanceProfiling}
          onChange={store.setPerformanceProfiling}
          disabled={isRunning}
          tooltip="Enable performance profiling and timing statistics"
        />

        <div className="bg-hd-bg-tertiary rounded-lg p-3 mt-4">
          <p className="text-xs text-hd-text-secondary">
            These options generate additional diagnostic information useful for troubleshooting
            and performance optimization. Enable only when needed as they may impact processing speed.
          </p>
        </div>
      </div>
    </CollapsibleSection>
  );
}
