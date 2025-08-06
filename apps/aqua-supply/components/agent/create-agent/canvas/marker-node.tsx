import { ExtraSmall } from '@/components/ui/typography';
import { Handle, Position } from '@xyflow/react';

export function MarkerNode({ id, data }: { id: string; data: any }) {
  const markerType = data.markerType;

  return (
    <div className="bg-gray-200 p-1 rounded">
      <Handle
        className="!bg-gray-200 -z-10 !left-1"
        type="target"
        position={Position.Left}
        id={id + '-left'}
      />

      <ExtraSmall className="text-black">{markerType === 'start' ? 'Start' : 'End'}</ExtraSmall>

      <Handle
        className="!bg-gray-200 -z-10 !right-1"
        type="source"
        position={Position.Right}
        id={id + '-right'}
      />
    </div>
  );
}
