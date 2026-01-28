import { useParametersStore, usePipelineStore } from '../../../stores';
import { CollapsibleSection } from '../CollapsibleSection';
import { Checkbox, Select, Slider } from '../controls';
import { PARAMETER_OPTIONS, PARAMETER_RANGES } from '../../../../shared/types/parameters';

export function UpscalingGroup() {
  const { parameters } = useParametersStore();
  const store = useParametersStore();
  const isRunning = usePipelineStore((s) => s.status.isRunning);
  const upscaling = parameters.upscaling;

  return (
    <CollapsibleSection title="Upscaling (NNEDI3)">
      <div className="space-y-4">
        <p className="text-xs text-hd-text-muted mb-4">
          Neural network-based upscaling using NNEDI3. Doubles resolution while preserving detail.
        </p>

        {/* Enable/Disable Toggle */}
        <Checkbox
          label="Enable 2x Upscaling"
          checked={upscaling.enabled}
          onChange={store.setUpscalingEnabled}
          disabled={isRunning}
          tooltip="When disabled, output will be at the same resolution as the deinterlaced source"
        />

        {upscaling.enabled && (
          <>
            {/* Network Size */}
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Neural Network Size"
                value={upscaling.nnSize}
                onChange={store.setNNSize}
                options={PARAMETER_OPTIONS.nnSize}
                disabled={isRunning}
                tooltip="Size of the neural network (larger = better quality, slower)"
              />
              <Select
                label="Neuron Count"
                value={upscaling.neuronCount}
                onChange={store.setNeuronCount}
                options={PARAMETER_OPTIONS.neuronCount}
                disabled={isRunning}
                formatOption={(n) => n.toString()}
                tooltip="Number of neurons in the network"
              />
            </div>

            {/* Quality */}
            <Slider
              label="Quality Level"
              value={upscaling.qualityLevel}
              onChange={store.setQualityLevel}
              {...PARAMETER_RANGES.qualityLevel}
              disabled={isRunning}
              tooltip="Processing quality level (2 = maximum)"
            />

            {/* Edge Processing */}
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Edge Type"
                value={upscaling.edgeType}
                onChange={store.setEdgeType}
                options={PARAMETER_OPTIONS.edgeType}
                disabled={isRunning}
                tooltip="Edge detection method for the neural network"
              />
              <Select
                label="Field Processing"
                value={upscaling.fieldProcessing}
                onChange={store.setFieldProcessing}
                options={PARAMETER_OPTIONS.fieldProcessing}
                disabled={isRunning}
                tooltip="Which field to use for processing"
              />
            </div>

            <div className="bg-hd-bg-tertiary rounded-lg p-3 mt-4">
              <p className="text-xs text-hd-text-secondary">
                <strong>Note:</strong> Higher neuron counts and larger network sizes significantly increase
                processing time but produce sharper, more detailed results. For most content,
                32x6 with 256 neurons provides an excellent balance.
              </p>
            </div>
          </>
        )}
      </div>
    </CollapsibleSection>
  );
}
