import { Handle, Position } from '@xyflow/react';
import { memo, useMemo } from 'react';

import { useAgent } from '@/contexts/agent-context';
import { cn } from '@/lib/utils';
import SmallAgentSvg from '../../../../../public/images/smallAgentSvg';
import { AgentNodeToolbar } from './node-toolbar/node-toolbar';
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip';
import { TriangleAlert } from 'lucide-react';

const REQUIRED_FIELDS = [
  { id: 'agent_name', error: 'Agent name is required' },
  { id: 'agent_instruction', error: 'Agent Instruction is required' },
  { id: 'llm_id', error: 'Language model is required' },
];

const AgentNode = ({ id, data }: { id: string; data: any }) => {
  const { setSelectedNode, selectedNode, setConfigurationPanelOpen, setHoverAgent, canvasAgents } =
    useAgent();

  const validationErrors = useMemo(() => {
    const currentCanvasAgent = canvasAgents?.find(item => item.agent_id === id) ?? {};
    return REQUIRED_FIELDS.filter(
      field => !currentCanvasAgent[field.id as keyof typeof currentCanvasAgent]
    ).map(field => field.error);
  }, [canvasAgents, id]);

  return (
    <>
      <div
        className={cn(
          'w-[240px] h-[80px] rounded-lg cursor-pointer',
          'bg-background',
          'border-2',
          selectedNode?.id === id
            ? 'border-transparent border-[0px] bg-gradient-to-r from-automation-node-border-from to-automation-node-border-to p-[2px]'
            : 'border-border hover:border-[0px] hover:border-transparent hover:bg-gradient-to-r hover:from-automation-node-border-from hover:to-automation-node-border-to hover:p-[1px]',
          'trigger-node'
        )}
        onClick={e => {
          e.stopPropagation();
          setSelectedNode(data);
          setConfigurationPanelOpen({
            id,
          });
        }}
        onMouseEnter={() => {
          setHoverAgent(data);
        }}
        onMouseLeave={() => {
          setHoverAgent(null);
        }}
      >
        <div
          className={cn(
            `flex items-center w-full h-full rounded-[6px] bg-automation-trigger-bg px-3`,
            `flex-col items-start justify-center`
          )}
        >
          <div className="grid grid-cols-[minmax(0,1fr)_auto] w-full justify-center items-center gap-2">
            <div className="flex items-center justify-center gap-2 min-w-0">
              <SmallAgentSvg className="flex-shrink-0" width={18} />
              <span className="text-sm font-medium text-text overflow-hidden break-words line-clamp-3">
                {data.agentName}
              </span>
            </div>
            {validationErrors.length > 0 && (
              <Tooltip
                message={<p>{validationErrors.join(',\n')}</p>}
                side="bottom"
                className="bg-red-500 w-40"
                arrowClassName="fill-red-500"
              >
                <TooltipTrigger>
                  <div className="cursor-help flex items-center bottom-8 justify-center">
                    <TriangleAlert className="w-4 h-4 text-error" />
                  </div>
                </TooltipTrigger>
              </Tooltip>
            )}
          </div>
        </div>
      </div>
      <AgentNodeToolbar data={data || null} onDelete={() => {}} nodeId={id} />

      {data.isRootLevel ? (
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
      ) : (
        <>
          <Handle
            id={id + '-top'}
            type="target"
            position={Position.Top}
            className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !z-[5]"
          />
          <Handle
            id={id + '-bottom'}
            type="source"
            position={Position.Bottom}
            className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !z-[5]"
          />
        </>
      )}
    </>
  );
};

export default memo(AgentNode);
