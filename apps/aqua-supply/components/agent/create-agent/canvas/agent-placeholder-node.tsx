import { Handle, Position } from '@xyflow/react';
import { memo } from 'react';

import { useAgent } from '@/contexts/agent-context';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';

const AgentPlaceholderNode = ({ id, data }: { id: string; data: any }) => {
  const { setSelectedNode, selectedNode, setConfigurationPanelOpen } = useAgent();

  if (data.isRootLevel) {
    return (
      <div
        className={cn(
          'w-[240px] h-[80px] rounded-lg cursor-pointer',
          'bg-background',
          'border-2 relative',
          selectedNode?.id === id
            ? 'border-transparent border-[0px] bg-gradient-to-r from-automation-node-border-from to-automation-node-border-to p-[2px]'
            : 'border-border hover:border-[0px] hover:border-transparent hover:bg-gradient-to-r hover:from-automation-node-border-from hover:to-automation-node-border-to hover:p-[1px]',
          'trigger-node'
        )}
        onClick={e => {
          e.stopPropagation();
          setSelectedNode(data);
          setConfigurationPanelOpen({ id });
        }}
      >
        <div
          className={cn(
            `flex items-center w-full h-full rounded-[6px] bg-automation-trigger-bg px-3`,
            `flex-col items-start justify-center`
          )}
        >
          <div className="flex w-full justify-center items-center gap-1">
            <Plus className="text-sm font-medium text-gray-500 w-4 h-4" />
            <span className="text-sm font-medium text-gray-500"> Add Agent</span>
          </div>
        </div>

        <>
          <Handle
            id={id + '-left'}
            type="target"
            position={Position.Left}
            className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !z-[5]"
          />

          <Handle
            id={id + '-right'}
            type="source"
            position={Position.Right}
            className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !z-[5]"
          />

          <Handle
            id={id + '-bottom'}
            type="source"
            position={Position.Bottom}
            className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !z-[5]"
          />
        </>
      </div>
    );
  }

  return (
    <>
      <div
        className={cn(
          'w-6 h-6 rounded-[4px] cursor-pointer',
          'bg-white border border-gray-400',
          'flex items-center justify-center',
          'hover:border-[0px] hover:border-transparent hover:bg-gradient-to-r hover:from-automation-node-border-from hover:to-automation-node-border-to hover:p-[1.5px]'
        )}
        onClick={e => {
          e.stopPropagation();
          setSelectedNode(data);
          setConfigurationPanelOpen({ id });
        }}
      >
        <div
          className={cn(
            'w-full h-full rounded-[3px] bg-background flex items-center justify-center',
            selectedNode?.id === id && 'bg-gray-200'
          )}
        >
          <Plus className={cn('w-4 h-4 text-gray-400', selectedNode?.id === id && 'text-text')} />
        </div>
      </div>

      <Handle
        id={id + '-top'}
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !-z-[10] !top-2"
      />
    </>
  );
};

export default memo(AgentPlaceholderNode);
