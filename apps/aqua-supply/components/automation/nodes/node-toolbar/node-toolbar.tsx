import { Button } from '@/components/ui/button';
import { Trash2, MoreHorizontal, Scan } from 'lucide-react';
import { useState, useRef } from 'react';
import { NodeContextMenu } from './node-context-menu';
import { cn } from '@/lib/utils';
import { MarkerType, useReactFlow } from '@xyflow/react';
import { HANDLE_SUFFIXES, MARKER_PROPERTIES, NODE_FAMILIES } from '@/utilities/constants';
import {
  INITIAL_TRIGGER_NODE_DATA,
  INITIAL_ACTION_NODE_DATA,
  createEdgeData,
  useWorkflowManifest,
  CustomEdge,
} from '@/hooks/data-fetching/useAutomation';
import { useAutomation } from '@/contexts/automation-context';
import { useAutomationConfiguration } from '@/hooks/use-automation-configuration';
import { PROMPT_NODES } from '@/utilities/automation_constants';

interface NodeToolbarProps {
  onDelete: () => void;
  nodeType: string;
  nodeId: string;
  componentType?: string;
  onExpand?: () => void;
  onRename?: () => void;
  isExpanded?: boolean;
  activeNodeId?: string;
}

export function NodeToolbar({
  nodeType,
  nodeId,
  componentType,
  onRename,
  isExpanded,
  activeNodeId,
}: NodeToolbarProps) {
  const [isContextMenuOpen, setIsContextMenuOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string>();
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { getNodes, setNodes, getEdges, setEdges } = useReactFlow();
  const { setIsConfigPanelOpen, setCurrentNode, updateNodeValidation, setOpenExapandedDialog } =
    useAutomation();
  const { data: manifestResponse } = useWorkflowManifest();
  const nodes = manifestResponse?.data.result.manifest || [];
  const { getNodeValidationState, validateNodeConnections, deleteNodeConfiguration } =
    useAutomationConfiguration();

  const node = getNodes().find(n => n.id === nodeId);
  const isConfigValid = getNodeValidationState(nodeId);
  const connectionValidation = validateNodeConnections(nodeId, node?.data);
  const isValid = isConfigValid && connectionValidation.isValid;
  const showExpandButton = PROMPT_NODES.includes(componentType || '') && isValid;

  const handleDelete = () => {
    const nodes = getNodes();
    const edges = getEdges();
    const currentNode = nodes.find(n => n.id === nodeId);

    if (!currentNode) return;

    if (!currentNode.data.isHandler) {
      deleteNodeConfiguration(nodeId);
    }

    updateNodeValidation(nodeId, null);

    if (currentNode.data.component_family === NODE_FAMILIES.ACTION) {
      const isRouterType = currentNode.data.component_type
        ?.toString()
        .toLowerCase()
        .includes('router');

      const actionNodes = nodes.filter(
        n => n.data.component_family === NODE_FAMILIES.ACTION && !n.data.isHandler
      );

      if (actionNodes.length === 1) {
        const triggerNode = nodes.find(n => n.data.component_family === NODE_FAMILIES.TRIGGER);

        let updatedNodes = nodes.filter(n => n.data.component_family !== NODE_FAMILIES.ACTION);

        const triggerHandlerEdges = edges.filter(e => e.source === triggerNode!.id);
        updatedNodes = updatedNodes.filter(
          n =>
            n.data.component_family !== NODE_FAMILIES.ACTION ||
            !triggerHandlerEdges.some(edge => edge.target === n.id)
        );

        updatedNodes.push({
          id: 'action-handler-node-1',
          type: 'action',
          position: {
            x: triggerNode!.position.x + 300,
            y: triggerNode!.position.y,
          },
          data: INITIAL_ACTION_NODE_DATA,
        });

        const newEdges = [createEdgeData(triggerNode!.id, 'action-handler-node-1')];

        setNodes(updatedNodes);
        setEdges(newEdges);
      } else {
        const incomingEdges = edges.filter(e => e.target === nodeId);
        const currentNodePosition = nodes.find(n => n.id === nodeId)?.position;

        if (isRouterType) {
          const connectedEdges = edges.filter(e => e.source === nodeId);
          const pathNodeIds = connectedEdges.map(e => e.target);

          const pathHandlerEdges = edges.filter(e => pathNodeIds.includes(e.source));
          const handlerNodeIds = pathHandlerEdges
            .map(e => e.target)
            .filter(targetId => nodes.find(n => n.id === targetId)?.data.isHandler);

          setNodes(nodes =>
            nodes.filter(
              n => n.id !== nodeId && !pathNodeIds.includes(n.id) && !handlerNodeIds.includes(n.id)
            )
          );

          setEdges(edges =>
            edges.filter(
              e =>
                e.source !== nodeId &&
                e.target !== nodeId &&
                !pathNodeIds.includes(e.source) &&
                !pathNodeIds.includes(e.target) &&
                !handlerNodeIds.includes(e.target)
            )
          );

          setCurrentNode(null);
        } else {
          const handlerEdges = edges.filter(
            e => e.source === nodeId && nodes.find(n => n.id === e.target)?.data.isHandler
          );

          const handlerNodeIds = handlerEdges.map(e => e.target);

          setNodes(nodes.filter(n => n.id !== nodeId && !handlerNodeIds.includes(n.id)));

          setEdges(
            edges.filter(
              e => e.source !== nodeId && e.target !== nodeId && !handlerNodeIds.includes(e.target)
            )
          );
        }

        if (incomingEdges.length > 0 && currentNodePosition) {
          const newHandlerNodes: Array<{
            id: string;
            type: string;
            position: { x: number; y: number };
            data: any;
          }> = [];
          const newHandlerEdges: Array<any> = [];

          incomingEdges.forEach((incomingEdge: CustomEdge) => {
            if (incomingEdge.source) {
              const sourceNode = nodes.find(n => n.id === incomingEdge.source);
              if (!sourceNode) return;
              if (incomingEdge?.type === 'loop') return;

              if (sourceNode.data.component_type?.toString().toLowerCase().includes('iterate')) {
                const newHandlerId = `action-handler-${Math.random()}`;
                const newHandlerStartData = {
                  ...INITIAL_ACTION_NODE_DATA,
                  component_id: {
                    ...INITIAL_ACTION_NODE_DATA.component_id,
                    value: newHandlerId,
                  },
                };

                const handlerNode = {
                  id: newHandlerId,
                  type: 'action',
                  position: {
                    x: currentNode.position.x + 10,
                    y: currentNode.position.y + 10,
                  },
                  data: newHandlerStartData,
                };

                setNodes(nodes => [...nodes, handlerNode]);
                setEdges(eds => [
                  ...eds,
                  createEdgeData(sourceNode?.id, handlerNode.id, {
                    sourceHandle: incomingEdge?.isIterateOutput
                      ? incomingEdge?.sourceHandle
                      : sourceNode?.id + HANDLE_SUFFIXES.LOOP_START,
                    isIterateOutput: incomingEdge?.isIterateOutput,
                  }),
                  createEdgeData(sourceNode?.id, handlerNode.id, {
                    sourceHandle: sourceNode?.id + HANDLE_SUFFIXES.LOOP_TOP,
                    type: 'loop',
                    targetHandle: handlerNode.id + HANDLE_SUFFIXES.LOOP_BOTTOM,
                    markerEnd: {
                      type: MarkerType.Arrow,
                      color: 'hsl(var(--gray-400))',
                      width: MARKER_PROPERTIES.WIDTH,
                      height: MARKER_PROPERTIES.HEIGHT,
                      markerUnits: 'strokeWidth',
                    },
                  }),
                ]);
              }
              // Get handler node IDs to avoid connecting to them
              const handlerIds = edges
                .filter(
                  e => e.source === nodeId && nodes.find(n => n.id === e.target)?.data.isHandler
                )
                .map(e => e.target);

              const sourceHasOtherEdges = edges.some(
                e =>
                  e.source === incomingEdge.source &&
                  e.target !== nodeId &&
                  nodes.find(n => n.id === e.target) &&
                  !handlerIds.includes(e.target)
              );

              if (!sourceHasOtherEdges) {
                const offsetY = newHandlerNodes.length * 100; // Space handlers 100px apart vertically

                const newHandlerId = `action-handler-${Math.random()}`;
                const newHandlerData = {
                  ...INITIAL_ACTION_NODE_DATA,
                  component_id: {
                    ...INITIAL_ACTION_NODE_DATA.component_id,
                    value: newHandlerId,
                  },
                };

                newHandlerNodes.push({
                  id: newHandlerId,
                  type: 'action',
                  position: {
                    x: currentNodePosition.x,
                    y: currentNodePosition.y + offsetY,
                  },
                  data: newHandlerData,
                });

                newHandlerEdges.push(createEdgeData(incomingEdge.source, newHandlerId));
              }
            }
          });

          // Add all new handler nodes and edges at once
          if (newHandlerNodes.length > 0) {
            setNodes(nodes => [...nodes, ...newHandlerNodes]);
            setEdges(edges => [...edges, ...newHandlerEdges]);
          }
        }
      }
    } else {
      setNodes(
        nodes.map(node => {
          if (node.id === nodeId) {
            return {
              ...node,
              data: INITIAL_TRIGGER_NODE_DATA,
            };
          }
          return node;
        })
      );
    }
    setCurrentNode(null);
  };

  const handleOpen = () => {
    const node = getNodes().find(n => n.id === nodeId);
    setSelectedOption('open');
    setCurrentNode(node?.data);
    setIsConfigPanelOpen(true);
  };

  const handleRename = () => {
    setIsContextMenuOpen(false);
    setSelectedOption('rename');
    if (onRename) {
      onRename();
    } else {
      // For backwards compatibility, if onRename isn't provided
      const node = getNodes().find(n => n.id === nodeId);
      setSelectedOption('rename');
      setCurrentNode(node?.data);
      setIsConfigPanelOpen(true);
    }
  };

  const handleDuplicate = () => {
    const currentNode = getNodes().find(n => n.id === nodeId);
    if (!currentNode) return;

    const nodeData = nodes
      .flatMap(group => group.components)
      .find(component => component.component_type === currentNode.data.component_type);

    if (!nodeData) return;

    // Dispatch custom event with node data
    const event = new CustomEvent('duplicateNode', {
      detail: {
        nodeData: {
          ...nodeData,
          icon: {
            light: nodeData.component_icon_light,
            dark: nodeData.component_icon_dark,
          },
        },
        position: {
          x: currentNode.position.x + 50,
          y: currentNode.position.y + 50,
        },
      },
    });
    document.dispatchEvent(event);
    setIsContextMenuOpen(false);
  };
  const handleExpandDialog = () => {
    const findTextAreaComponent = Array.isArray(node?.data?.predefined_properties)
      ? node.data.predefined_properties.find(
          (property: any) =>
            property?.type === 'text_area' || property?.type === 'extendable_component_by_bracket'
        )
      : undefined;
    setOpenExapandedDialog(findTextAreaComponent);
  };
  return (
    <div
      ref={toolbarRef}
      className={cn(
        'absolute -top-10 right-0 bg-transparent flex items-center gap-2 py-1 transition-opacity z-50',
        nodeId === activeNodeId ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
      )}
      onMouseLeave={() => {
        setIsContextMenuOpen(false);
        setSelectedOption(undefined);
      }}
    >
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 hover:bg-background-hover border border-border bg-automation-action-bg"
        onClick={handleDelete}
        title="Delete Node"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      {showExpandButton && (
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'h-8 hover:bg-background-hover border border-border bg-automation-action-bg w-8'
          )}
          onClick={handleExpandDialog}
          title={isExpanded ? 'Collapse Node' : 'Expand Node'}
        >
          <Scan className="h-4 w-4 text-gray-900" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          'h-8 w-8 hover:bg-background-hover border border-border bg-automation-action-bg',
          isContextMenuOpen && 'bg-primary/10'
        )}
        onClick={() => setIsContextMenuOpen(!isContextMenuOpen)}
        title="More Options"
      >
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {isContextMenuOpen && (
        <div className="absolute top-full right-0 mt-0">
          <NodeContextMenu
            componentType={componentType}
            componentFamily={nodeType}
            isOpen={isContextMenuOpen}
            onOpen={handleOpen}
            onRename={handleRename}
            onDuplicate={handleDuplicate}
            selectedOption={selectedOption}
          />
        </div>
      )}
    </div>
  );
}
