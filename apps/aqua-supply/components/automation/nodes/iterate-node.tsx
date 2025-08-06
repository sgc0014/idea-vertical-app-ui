import { useSidebar } from '@/components/ui/sidebar';
import { useAutomation } from '@/contexts/automation-context';
import { useIterateNode } from '@/hooks/use-iterate-node';
import { cn } from '@/lib/utils';
import { HANDLE_SUFFIXES } from '@/utilities/constants';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { useTheme } from 'next-themes';
import { NodeToolbar } from './node-toolbar/node-toolbar';
import { Tooltip } from '@/components/ui/tooltip';
import { useState, useEffect, useMemo } from 'react';
import { NODE_TYPES } from '@/utilities/automation_constants';
import { ActionNodeContent } from './ActionNodeContent';

interface NodeOutput {
  data_type: string | string[];
}

interface NodeData {
  outputs?: NodeOutput[];
}

interface SourceNode {
  data: NodeData;
}

interface LoopEdgeOffsets {
  horizontal: number;
  vertical: number;
}

interface LoopEdgeData {
  offsets?: LoopEdgeOffsets;
}

export function IterateNode({ id, data }: { id: string; data: any }) {
  const { theme } = useTheme();
  const { setOpen } = useSidebar();
  const { setActiveNodeFamily, activeNodeId, setCurrentNode } = useAutomation();
  const [inputPorts, setInputPorts] = useState<any[]>([]);
  const { getEdges, getNode } = useReactFlow();

  useIterateNode({ id });

  // Get the loop edge data and its offsets
  const loopEdgeData = useMemo(() => {
    const edges = getEdges();
    const loopEdge = edges.find(
      edge => edge.source === id && edge.target === id && edge.type === 'loop'
    ) as { data?: LoopEdgeData } | undefined;
    return loopEdge?.data?.offsets || { horizontal: 0, vertical: 0 };
  }, [id, getEdges]);

  useEffect(() => {
    const nodeInputs = Array.isArray(data?.inputs) ? [...data.inputs] : [];
    setInputPorts(nodeInputs);
  }, [data?.inputs]);

  const outputs = data?.outputs || [];
  const outputTypes =
    outputs.length > 0 && outputs[0]?.data_type
      ? Array.isArray(outputs[0].data_type)
        ? outputs[0].data_type
        : [outputs[0].data_type]
      : ['none'];

  const getIterableDataType = useMemo(() => {
    // Get the iterable instance configuration
    const iterableInstance = data?.iterable_instance || [];
    const iterableConfig = iterableInstance.find((item: any) => item.id === 'iterable');

    if (!iterableConfig || !iterableConfig.type_depends_on) return 'none';

    // Extract input ID from the dot notation
    const [, inputId] = iterableConfig.type_depends_on.split('.');
    if (!inputId) return 'none';

    // Find edge connected to this input
    const edges = getEdges();
    const relevantEdge = edges.find(
      edge => edge.target === id && edge.targetHandle === `${id}-input-${inputId}`
    );

    if (!relevantEdge) return 'none';

    // Get source node's output type
    const sourceNode = getNode(relevantEdge.source) as SourceNode | null;
    if (!sourceNode?.data?.outputs?.[0]?.data_type) return 'none';

    const sourceType = sourceNode.data.outputs[0].data_type;
    const typeString = Array.isArray(sourceType) ? sourceType[0] : sourceType;
    const match = typeString.match(/list<([^>]+)>/);
    return match ? match[1] : typeString;
  }, [data?.iterable_instance, id, getEdges, getNode]);

  const loopStartTooltip = (
    <div className="p-2">
      <p className="text-sm flex items-center flex-wrap gap-1">
        Loop Item Output:
        <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 py-0.5 px-2 rounded text-xs">
          {getIterableDataType}
        </span>
      </p>
      <p className="text-xs mt-2">Current iteration item</p>
    </div>
  );

  const loopEndTooltip = (
    <div className="p-2">
      <p className="text-sm flex items-center flex-wrap gap-1">
        Loop Complete Output:
        {outputTypes.map((type: string, index: number) => (
          <span
            key={index}
            className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 py-0.5 px-2 rounded text-xs"
          >
            {type}
          </span>
        ))}
      </p>
      <p className="text-xs mt-2">Results after all iterations</p>
    </div>
  );

  const getConnectorCount = () => {
    return inputPorts.length || 0;
  };

  const calculateNodeHeight = () => {
    const connectorCount = getConnectorCount();
    const isPromptType = data.component_type?.toLowerCase()?.includes(NODE_TYPES.PROMPT);

    // For single connector or no connectors
    if (connectorCount <= 1) return 80;

    // For multiple connectors
    const baseHeight = 70;
    const additionalHeightPerConnector = isPromptType ? 35 : 25;
    const minConnectorSpace = connectorCount * additionalHeightPerConnector;
    return Math.max(baseHeight, minConnectorSpace + 45);
  };

  const nodeHeight = calculateNodeHeight();

  return (
    <div className="group relative">
      <NodeToolbar
        componentType={data.component_type}
        nodeType={data.component_family}
        onDelete={() => {}}
        nodeId={id}
      />

      <div
        className={cn(
          `w-[240px] rounded-lg cursor-pointer h-full`,
          'bg-automation-action-bg',
          'border-2 relative',
          activeNodeId === id
            ? 'border-transparent border-[0px] bg-gradient-to-r from-automation-node-border-from to-automation-node-border-to p-[2px]'
            : 'border-border hover:border-[0px] hover:border-transparent hover:bg-gradient-to-r hover:from-automation-node-border-from hover:to-automation-node-border-to hover:p-[1px]'
        )}
        style={{
          minHeight:
            getConnectorCount() > 1
              ? `${Math.max(
                  80,
                  30 +
                    getConnectorCount() *
                      (data.component_type?.toLowerCase()?.includes(NODE_TYPES.PROMPT) ? 35 : 25)
                )}px`
              : `${nodeHeight}px`,
        }}
        onClick={e => {
          e.stopPropagation();
          if (data.isHandler) {
            setOpen(true);
          }
          setActiveNodeFamily('action');
          setCurrentNode(data);
        }}
      >
        <ActionNodeContent
          id={id}
          data={data}
          theme={theme || ''}
          compiledConfig={null}
          isRenaming={false}
          handleNameSave={() => {}}
          handleNameCancel={() => {}}
          setHasDescription={() => {}}
          nodeHeight={nodeHeight}
          inputPorts={inputPorts}
        />
      </div>

      <Tooltip message={loopStartTooltip} side="right" className="z-[9999999]">
        <Handle
          type="source"
          position={Position.Right}
          className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !flex !items-center !justify-center"
          id={id + '-loop-start-handle'}
        />
      </Tooltip>

      <Tooltip message="Loop body input" side="top" className="z-[9999999]">
        <Handle
          type="source"
          position={Position.Top}
          className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !flex !items-center !justify-center"
          id={id + '-loop-top'}
        />
      </Tooltip>

      <Tooltip message="Loop body return" side="bottom" className="z-[9999999]">
        <Handle
          type="target"
          position={Position.Bottom}
          className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !flex !items-center !justify-center !z-[5]"
          id={id + '-loop-bottom'}
        />
      </Tooltip>

      <Tooltip message={loopEndTooltip} side="right" className="z-[9999999]">
        <Handle
          id={id + HANDLE_SUFFIXES.LOOP_END}
          type="source"
          position={Position.Right}
          className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !flex !items-center !justify-center !z-[5]"
          style={{
            transform: `translate(${
              loopEdgeData.horizontal === 0 ? 386 : loopEdgeData.horizontal - 115
            }px, 0px)`,
          }}
        />
      </Tooltip>
    </div>
  );
}
