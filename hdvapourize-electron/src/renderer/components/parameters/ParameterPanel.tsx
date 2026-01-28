import { PerformanceGroup } from './groups/PerformanceGroup';
import { SourceGroup } from './groups/SourceGroup';
import { QTGMCGroup } from './groups/QTGMCGroup';
import { ChromaGroup } from './groups/ChromaGroup';
import { UpscalingGroup } from './groups/UpscalingGroup';
import { FormatGroup } from './groups/FormatGroup';
import { CodecGroup } from './groups/CodecGroup';
import { ColorGroup } from './groups/ColorGroup';
import { HDRGroup } from './groups/HDRGroup';
import { FramerateGroup } from './groups/FramerateGroup';
import { AdvancedGroup } from './groups/AdvancedGroup';

export function ParameterPanel() {
  return (
    <div className="space-y-2">
      {/* Input Processing */}
      <PerformanceGroup />
      <SourceGroup />

      {/* Video Processing */}
      <QTGMCGroup />
      <ChromaGroup />
      <UpscalingGroup />
      <FramerateGroup />

      {/* Output Settings */}
      <FormatGroup />
      <CodecGroup />
      <ColorGroup />
      <HDRGroup />

      {/* Advanced */}
      <AdvancedGroup />
    </div>
  );
}
