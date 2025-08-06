import { Button } from '@/components/ui/button';
import { useAgent } from '@/contexts/agent-context';
import {
  BaseEdge,
  Edge,
  EdgeLabelRenderer,
  EdgeProps,
  getSmoothStepPath,
  useReactFlow,
} from '@xyflow/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { uuid } from './agent-configuration-panel';

export function PlusEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  style = {},
  ...props
}: EdgeProps<Edge<{ startLabel: string; endLabel: string }>>) {
  const [isHovered, setIsHovered] = useState(false);
  const { setEdges, getEdges, getNodes, setNodes } = useReactFlow();
  const { setConfigurationPanelOpen, setSelectedNode } = useAgent();

  const edges = getEdges();
  const nodes = getNodes();

  const currentEdge = edges.find(node => node.id === id);
  const targetNode = nodes.find(node => node.id === currentEdge?.target);
  const isLeafNode = targetNode?.data?.isLeafNode;

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 8,
  });

  const handleAddIntermediateNode = () => {
    const currentEdge = edges.find(edge => edge.id === id);
    if (!currentEdge) return;

    const sourceNode = nodes.find(node => node.id === currentEdge.source);
    const targetNode = nodes.find(node => node.id === currentEdge.target);

    if (!sourceNode || !targetNode) return;

    const newAgentNodeId = uuid();

    const newAgentNode = {
      id: newAgentNodeId,
      type: 'agentPlaceholder',
      position: { x: (sourceX + targetX) / 2, y: sourceY - 40 },
      data: {
        // position: { x: (sourceX + targetX) / 2, y: sourceY },
        type: 'agentPlaceholder',
        isRootLevel: true,
        insertedAboveChild: !(sourceNode.data?.isSequenceNode && targetNode.data?.isSequenceNode),
        isSequenceNode: sourceNode.data?.isSequenceNode || false,
        isParentRootLevel: !sourceNode.data?.isSequenceNode,
        id: newAgentNodeId,
      },
    };

    const newEdge = {
      id: uuid(),
      source: newAgentNode.id,
      target: targetNode.id,
      type: 'plus',
    };

    setNodes(nodes => {
      return [...nodes, newAgentNode];
    });

    setEdges(edges => {
      const newEdges = edges.map(edge => {
        if (edge.id === id) {
          return {
            ...edge,
            sourceHandle: `${sourceNode.id}-right`,
            target: newAgentNode.id,
            targetHandle: `${newAgentNode.id}-left`,
          };
        }
        return edge;
      });
      return [...newEdges, newEdge];
    });
    setSelectedNode(newAgentNode.data);
    setConfigurationPanelOpen({ id: newAgentNode.data.id });
  };

  return (
    <g
      className="group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <BaseEdge
        path={edgePath}
        {...props}
        className="group"
        style={{
          ...style,
          strokeWidth: 2,
          stroke: `${isHovered ? 'hsl(var(--primary))' : 'hsl(var(--gray-400))'}`,
          pointerEvents: 'all',
        }}
      />

      <EdgeLabelRenderer>
        {data?.startLabel && (
          <EdgeLabel
            transform={`translate(-50%, 0%) translate(${sourceX}px,${sourceY}px)`}
            label={data.startLabel}
          />
        )}
        {data?.endLabel && (
          <EdgeLabel
            transform={`translate(-50%, -100%) translate(${targetX}px,${targetY}px)`}
            label={data.endLabel}
          />
        )}
      </EdgeLabelRenderer>
      <EdgeToolbar
        isVisible={!isLeafNode && isHovered}
        labelX={labelX}
        labelY={labelY}
        onAdd={handleAddIntermediateNode}
      />
    </g>
  );
}

function EdgeLabel({ transform, label }: { transform: string; label: string }) {
  return (
    <div
      className="absolute bg-gray-100/80 px-1 py-0.5 left-6 -top-2.5 text-xs font-medium rounded-sm nodrag nopan"
      style={{ transform }}
    >
      {label}
    </div>
  );
}

interface EdgeToolbarProps {
  isVisible: boolean;
  labelX: number;
  labelY: number;
  onAdd: () => void;
}

export function EdgeToolbar({ isVisible, labelX, labelY, onAdd }: EdgeToolbarProps) {
  if (!isVisible) return null;

  return (
    <>
      <foreignObject
        width={32}
        height={32}
        x={labelX - 16}
        y={labelY - 16}
        className="overflow-visible"
        requiredExtensions="http://www.w3.org/1999/xhtml"
      >
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 hover:bg-background-hover border border-border bg-automation-action-bg"
          onClick={onAdd}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </foreignObject>
    </>
  );
}
