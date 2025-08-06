import { Button } from '@/components/ui/button';
import {
  CustomEdge,
  INITIAL_ACTION_NODE_DATA,
  INITIAL_TRIGGER_NODE_DATA,
  createEdgeData,
  useWorkflowById,
} from '@/hooks/data-fetching/useAutomation';
import { cn } from '@/lib/utils';
import {
  MANIFEST_NODE_FAMILIES,
  NODE_FAMILIES,
  NODE_TYPES,
} from '@/utilities/automation_constants';
import {
  Background,
  MiniMap,
  Node,
  OnEdgesChange,
  OnNodesChange,
  ReactFlow,
  ReactFlowProvider,
  applyEdgeChanges,
  applyNodeChanges,
  useReactFlow,
  useStoreApi,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Focus, LayoutGrid, Loader2, Map, ZoomIn, ZoomOut } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfigurationPanel } from './configuration-panel/configuration-panel';
import { PlusEdge } from './edges/plus-edge';
import { ActionNode } from './nodes/action-node';
import { PathNode } from './nodes/path-node';
import { TriggerNode } from './nodes/trigger-node';

import { useAutomation } from '@/contexts/automation-context';
import { useCreateWorkflow, useUpdateWorkflow } from '@/hooks/data-fetching/useAutomation';
import { useAutomationConfiguration } from '@/hooks/use-automation-configuration';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { LoopEdge } from './edges/loop-edge';
import ExpandedDialog from './ExpandedDialog';
import { IterateNode } from './nodes/iterate-node';
import { useProjectContext } from '@/contexts/project-context';

const EDGE_COLOR = 'hsl(var(--gray-400))';

const edgeTypes = {
  plus: PlusEdge,
  loop: LoopEdge,
};

const initialNodes: Node[] = [
  {
    id: 'trigger-handler-node-1',
    type: 'trigger',
    position: { x: 100, y: 100 },
    data: INITIAL_TRIGGER_NODE_DATA,
  },
  {
    id: 'action-handler-node-1',
    type: 'action',
    position: { x: 400, y: 125 },
    data: INITIAL_ACTION_NODE_DATA,
  },
];

const initialEdges: CustomEdge[] = [
  {
    ...createEdgeData('trigger-handler-node-1', 'action-handler-node-1'),
    style: { strokeWidth: 2, stroke: EDGE_COLOR },
  },
];

// Custom toolbar component
export const CanvasToolbar = ({
  showMinimap,
  setShowMinimap,
  autoLayout = true,
}: {
  autoLayout?: boolean;
  showMinimap?: boolean;
  setShowMinimap?: (show: boolean) => void;
}) => {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const reactFlowInstance = useReactFlow();

  const handleAutoLayout = () => {
    const nodes = reactFlowInstance.getNodes();
    const edges = reactFlowInstance.getEdges();

    if (nodes.length <= 1) {
      // Just fit view if not enough nodes to layout
      reactFlowInstance.fitView({
        padding: 0.2,
        includeHiddenNodes: true,
        minZoom: 0.1,
        maxZoom: 1,
      });
      return;
    }

    // Find trigger node (root node) - usually first in flow
    const triggerNode = nodes.find(n => n.type === NODE_FAMILIES.TRIGGER);
    const startNodeId = triggerNode ? triggerNode.id : nodes[0].id;

    // Start position
    const startX = 100;
    const startY = 100;

    // Layout nodes in a tree-like structure
    const processedNodes = new Set<string>();
    const nodePositions: Record<string, { x: number; y: number }> = {};

    // Position the start node
    nodePositions[startNodeId] = { x: startX, y: startY };
    processedNodes.add(startNodeId);

    // Queue for breadth-first traversal
    const queue = [startNodeId];
    const nodeLevelPositions: Record<number, number> = { 0: startY };
    const nodeLevel: Record<string, number> = { [startNodeId]: 0 };

    // Track current X position
    let currentX = startX;
    const horizontalSpacing = 300;
    const verticalSpacing = 150;

    // Process nodes breadth-first
    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const level = nodeLevel[currentId];

      // Move to next horizontal position
      currentX += horizontalSpacing;

      // Find all children of this node
      const outgoingEdges = edges.filter(e => e.source === currentId);

      if (outgoingEdges.length > 0) {
        // Process each child
        outgoingEdges.forEach(edge => {
          const childId = edge.target;

          if (!processedNodes.has(childId)) {
            // Calculate child level
            const childLevel = level + 1;

            // Initialize level position if needed
            if (!nodeLevelPositions[childLevel]) {
              nodeLevelPositions[childLevel] = startY + childLevel * verticalSpacing;
            }

            // Position child node - align horizontally with increasing X
            const childX = currentX;
            const childY = nodeLevelPositions[childLevel];

            nodePositions[childId] = { x: childX, y: childY };
            processedNodes.add(childId);

            // Add to queue for further processing
            queue.push(childId);
            nodeLevel[childId] = childLevel;

            // Update Y position for this level for next node
            nodeLevelPositions[childLevel] += verticalSpacing;
          }
        });
      }
    }

    // Handle any remaining unprocessed nodes (disconnected)
    let disconnectedX = startX;
    const disconnectedY = startY + 500;

    nodes.forEach(node => {
      if (!processedNodes.has(node.id)) {
        nodePositions[node.id] = { x: disconnectedX, y: disconnectedY };
        disconnectedX += horizontalSpacing;
      }
    });

    // Apply calculated positions to nodes
    reactFlowInstance.setNodes(nodes =>
      nodes.map(node => ({
        ...node,
        position: nodePositions[node.id] || node.position,
      }))
    );

    // Fit view after layout is applied
    setTimeout(() => {
      reactFlowInstance.fitView({
        padding: 0.2,
        minZoom: 0.1,
        maxZoom: 1,
      });
    }, 50);
  };

  return (
    <div className="absolute left-4 bottom-[20px] flex flex-col gap-2 z-[100] bg-background rounded-md p-1 shadow-lg">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-text hover:bg-gray-100"
        onClick={() => zoomIn()}
        title="Zoom In"
      >
        <ZoomIn className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-text hover:bg-gray-100"
        onClick={() => zoomOut()}
        title="Zoom Out"
      >
        <ZoomOut className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-text hover:bg-gray-100"
        onClick={() => fitView({ padding: 0.2 })}
        title="Fit View"
      >
        <Focus className="h-4 w-4" />
      </Button>
      {autoLayout && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-text hover:bg-gray-100"
          onClick={handleAutoLayout}
          title="Auto Layout"
        >
          <LayoutGrid className="h-4 w-4" />
        </Button>
      )}
      {setShowMinimap && (
        <Button
          variant="ghost"
          size="icon"
          className={cn('h-8 w-8 hover:bg-gray-100', showMinimap ? 'text-primary' : 'text-text')}
          onClick={() => setShowMinimap && setShowMinimap(!showMinimap)}
          title={showMinimap ? 'Hide Minimap' : 'Show Minimap'}
        >
          <Map className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};
const MIN_DISTANCE = 90;

function AutomationCanvas() {
  const store = useStoreApi();
  const reactFlowInstance = useReactFlow();
  const [showMinimap, setShowMinimap] = useState(true);
  const {
    setActiveNodeFamily,
    activeNodeId,
    intermediateEdgeInfo,
    setIntermediateEdgeInfo,
    isConfigPanelOpen,
    setIsConfigPanelOpen,
    selectedNode,
    setCurrentNode,
    updateWorkflowConfig,
    updateWorkflowMetadata,
    updateNodeValidation,
    setSelectedEdgeId,
    setHighlightedHandle,
    nodes,
    setNodes,
    edges,
    setEdges,
  } = useAutomation();
  const [activeNode, setActiveNode] = useState<any | null>(null);
  const params = useParams();
  const workflowId = params?.automation as string;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { currentProjectId } = useProjectContext();

  // Fetch workflow data using the hook
  const { data: workflowData, isLoading: isWorkflowLoading } = useWorkflowById(
    workflowId !== 'new' ? workflowId : null
  );

  // Initialize mutation hooks at component level
  const createWorkflowMutation = useCreateWorkflow();
  const updateWorkflowMutation = useUpdateWorkflow(workflowId);

  // Get validateConfiguration from the hook
  const {
    validateConfiguration,
    traverseAndUpdateNodeConnections,
    getIterableDataType,
    updateNodeConfiguration,
  } = useAutomationConfiguration();

  // Function to validate a node's configuration using the hook's validateConfiguration
  const validateNodeConfiguration = useCallback(
    (nodeId: string, nodeData: any) => {
      try {
        const node = nodes.find(n => n.id === nodeId);

        if (!node) {
          updateNodeValidation(nodeId, false);
          return false;
        }

        // Get original node data (containing is_required flags) from the node in the flow
        const originalNodeData = node.data?.predefined_properties ? node.data : nodeData;

        const isValid = validateConfiguration(originalNodeData, {
          predefined_properties: nodeData.predefined_properties || [],
        });
        // Update the validation state in the context
        updateNodeValidation(nodeId, isValid);

        return isValid;
      } catch (error) {
        console.error(`Error validating node ${nodeId}:`, error);
        // If there's an error in validation, mark as invalid
        updateNodeValidation(nodeId, false);
        return false;
      }
    },
    [validateConfiguration, updateNodeValidation, nodes]
  );

  const nodeTypes = useMemo(
    () => ({
      trigger: TriggerNode,
      action: ActionNode,
      path: PathNode,
      iterate: IterateNode,
    }),
    []
  );

  // Track handlers and their offsets during drag operations
  const dragOffsets = useRef<Record<string, Record<string, { dx: number; dy: number }>>>({});

  // Track original positions for handler nodes
  const handlerOriginalPositions = useRef<Record<string, { x: number; y: number }>>({});

  const workflowLoaded = useRef(false);

  // Load workflow data when it becomes available
  useEffect(
    () => {
      if (workflowData?.workflow && workflowId !== 'new' && !workflowLoaded.current) {
        const { canvas_config, title, config, triggers, is_active } = workflowData.workflow;

        // Mark workflow as loaded to prevent repeated updates
        workflowLoaded.current = true;

        // Update nodes and edges from canvas_config
        if (canvas_config?.nodes && canvas_config?.edges) {
          setNodes(canvas_config.nodes);
          setEdges(canvas_config.edges);
        }

        // Update workflow config in context
        updateWorkflowMetadata({
          id: workflowId,
          title,
          config,
          triggers,
          status: is_active ? 'active' : 'inactive',
          canvas_config,
        });

        // Process trigger nodes
        if (triggers) {
          Object.entries(triggers).forEach(([nodeId, nodeData]) => {
            updateWorkflowConfig(nodeId, nodeData);

            const node = canvas_config?.nodes?.find(n => n.id === nodeId);

            if (node?.data) {
              const isValid = validateConfiguration(node.data, {
                predefined_properties: nodeData.predefined_properties || [],
              });

              // Update validation state
              updateNodeValidation(nodeId, isValid);
            } else {
              // Fall back to the regular validation function
              validateNodeConfiguration(nodeId, nodeData);
            }
          });
        }

        // Process action nodes
        if (config) {
          Object.entries(config).forEach(([nodeId, nodeData]) => {
            // Update workflow config with this node data
            updateWorkflowConfig(nodeId, nodeData);

            const node = canvas_config?.nodes?.find(n => n.id === nodeId);

            if (node?.data) {
              const isValid = validateConfiguration(node.data, {
                predefined_properties: nodeData.predefined_properties || [],
              });

              // Update validation state
              updateNodeValidation(nodeId, isValid);
            } else {
              validateNodeConfiguration(nodeId, nodeData);
            }
          });
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workflowData, workflowId, updateWorkflowMetadata, updateWorkflowConfig, setNodes, setEdges]
  );

  // Reset the loaded flag when workflow ID changes
  useEffect(() => {
    workflowLoaded.current = false;
  }, [workflowId]);

  // Initialize edges for new workflows
  useEffect(() => {
    if (workflowId === 'new' && nodes.length === initialNodes.length) {
      setEdges(initialEdges);
    }
  }, [workflowId, nodes.length, setEdges]);

  useEffect(() => {
    const node = nodes.find(n => n.id === activeNodeId);
    setActiveNode(node);
  }, [nodes, activeNodeId, selectedNode]);

  const onNodesChange: OnNodesChange = useCallback(
    changes => {
      setNodes(nds => applyNodeChanges(changes, nds));
      changes.forEach(change => {
        // Only process changes that have an id property

        if ('id' in change && change.type === 'dimensions') {
          const node = nodes.find(n => n.id === change.id);

          if (
            node?.data?.component_type &&
            typeof node.data.component_type === 'string' &&
            node.data.component_type.toLowerCase().includes('iterate')
          ) {
            updateNodeConfiguration(change.id, {
              nodeData: node.data,
              nodeId: change.id,
            });
          }
        }
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nodes, updateNodeConfiguration]
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    changes => setEdges(eds => applyEdgeChanges(changes, eds)),
    [setEdges]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const addNode = useCallback(
    (nodeData: any) => {
      // Check if this is an intermediate node addition
      if (intermediateEdgeInfo) {
        const { edgeId, sourceId, targetId } = intermediateEdgeInfo;

        const sourceNode = nodes.find(n => n.id === sourceId);
        const targetNode = nodes.find(n => n.id === targetId);

        if (sourceNode && targetNode) {
          const midX = (sourceNode.position.x + targetNode.position.x) / 2;
          const midY = (sourceNode.position.y + targetNode.position.y) / 2;

          const newNodeId = `${nodeData.component_type}-${Math.random()}`;
          nodeData.component_id = {
            ...nodeData.component_id,
            value: newNodeId,
          };

          const isIterateOutput = edges.find(e => e.id === edgeId)?.isIterateOutput;

          let sourceOutputType = null;

          //if sourceNode is iterate type and edge is iterateOuput
          if (
            typeof sourceNode?.data?.component_type === 'string' &&
            sourceNode.data.component_type.toLowerCase().includes('iterate') &&
            !isIterateOutput
          ) {
            sourceOutputType = getIterableDataType(sourceNode?.data, sourceNode?.id);
          }

          setNodes(nodes => [
            ...nodes,
            {
              id: newNodeId,
              type: 'action',
              position: { x: midX, y: midY },
              data: {
                ...nodeData,
                isHandler: false,
                isReplaced: true,
              },
            },
          ]);

          setEdges(edges => [
            ...edges.filter(e => e.id !== edgeId),
            {
              id: `e-${Math.random()}`,
              source: sourceId,
              target: newNodeId,
              type: 'plus',
              animated: false,
              style: { strokeWidth: 2, stroke: EDGE_COLOR },
              isIterateOutput: isIterateOutput,
              targetHandle: `${newNodeId}-input-${findCompatibleInputPort(
                sourceNode?.data,
                nodeData,
                sourceOutputType
              )}`,
              data: {
                sourceDataType: sourceOutputType || findNodeOutputDataType(sourceNode?.data),
                targetInputId: findCompatibleInputPort(
                  sourceNode?.data,
                  nodeData,
                  sourceOutputType
                ),
              },
            },
            {
              id: `e-${Math.random()}`,
              source: newNodeId,
              target: targetId,
              type: 'plus',
              animated: false,
              style: { strokeWidth: 2, stroke: EDGE_COLOR },
              targetHandle: `${targetId}-input-${findCompatibleInputPort(
                nodeData,
                targetNode?.data
              )}`,
              data: {
                sourceDataType: findNodeOutputDataType(nodeData),
                targetInputId: findCompatibleInputPort(nodeData, targetNode?.data),
              },
            },
          ]);

          // Clear stored edge info
          setIntermediateEdgeInfo(null);
          // After node is added, open config panel
          setCurrentNode(nodeData);
          setIsConfigPanelOpen(true);
          return;
        }
      }

      const isIterateType = nodeData.component_type?.toLowerCase().includes('iterate');
      const newNodeId = `${nodeData.component_type}-${Math.random()}`;

      // Existing addNode logic for other cases...
      if (!activeNode?.data?.isHandler) {
        console.log('Cannot add to non-handler node');
        return;
      }

      // Only allow adding nodes of the same family as the selected handler
      if (nodeData.component_family !== activeNode.data.component_family) {
        console.log('Can only add nodes of the same family');
        return;
      }

      if (nodeData.component_family === MANIFEST_NODE_FAMILIES.TRIGGER) {
        // Replace trigger handler node content

        nodeData.component_id = {
          ...nodeData.component_id,
          value: activeNode.id,
        };
        setNodes(nds =>
          nds.map(node => {
            if (node.id === activeNode.id) {
              return {
                ...node,
                data: {
                  ...nodeData,
                  isHandler: false,
                  isReplaced: true,
                },
              };
            }
            return node;
          })
        );
      } else {
        // Action node scenario
        const lastNodeX = activeNode.position.x;
        const lastNodeY = activeNode.position.y;
        const newHandlerId = `action-handler-${Math.random()}`;

        // Replace current handler with new action node and create new handler
        nodeData.component_id = {
          ...nodeData.component_id,
          value: newNodeId,
        };

        const newHandlerData = {
          ...INITIAL_ACTION_NODE_DATA,
          component_id: {
            ...INITIAL_ACTION_NODE_DATA.component_id,
            value: newHandlerId,
          },
        };

        const sourceEdge = edges.find(e => e.target === activeNode.id) as CustomEdge;
        const sourceNode = nodes.find(n => n.id === sourceEdge?.source);

        const isRouterType = nodeData.component_type?.toLowerCase().includes(NODE_TYPES.ROUTER);

        //check if the active node is handler with isIterateOutput= true for iterate nodes
        const isIterateOutput = sourceEdge?.isIterateOutput;

        //if it is, find the sourceHandle of the edge and use the same for the new edge
        const sourceHandle = edges.find(e => e.target === activeNode.id)?.sourceHandle;

        setNodes(nds => [
          ...nds.filter(n => n.id !== activeNode.id),
          {
            id: newNodeId,
            type: NODE_FAMILIES.ACTION,
            position: { x: lastNodeX, y: lastNodeY },
            data: {
              ...nodeData,
              isHandler: false,
              isReplaced: true,
            },
          },
          // Only add handler node if not a router or iterate type
          ...(isRouterType || isIterateType
            ? []
            : [
                {
                  id: newHandlerId,
                  type: NODE_FAMILIES.ACTION,
                  position: { x: lastNodeX + 300, y: lastNodeY },
                  data: newHandlerData,
                },
              ]),
        ]);

        let sourceOutputType = null;

        //if sourceNode is iterate type and edge is iterateOuput
        if (
          typeof sourceNode?.data?.component_type === 'string' &&
          sourceNode.data.component_type.toLowerCase().includes('iterate') &&
          !isIterateOutput
        ) {
          sourceOutputType = getIterableDataType(sourceNode?.data, sourceNode?.id);
        }

        setEdges(eds => [
          //filter out previous handler edge
          ...eds.filter(e => e.target !== activeNode.id),
          //create a new edge between the source node and current node
          {
            id: `e-${Math.random()}`,
            source: sourceNode?.id?.toString() || '',
            target: newNodeId,
            type: 'plus',
            animated: false,
            style: { strokeWidth: 2, stroke: EDGE_COLOR },
            //only add sourceHandle if its available,
            isIterateOutput: isIterateOutput,
            sourceHandle: isIterateOutput ? sourceHandle : undefined,
            targetHandle: `${newNodeId}-input-${findCompatibleInputPort(
              sourceNode?.data,
              nodeData,
              sourceOutputType
            )}`,
            data: {
              sourceDataType: sourceOutputType || findNodeOutputDataType(sourceNode?.data),
              targetInputId: findCompatibleInputPort(sourceNode?.data, nodeData, sourceOutputType),
            },
          },
          // Only add edge if not a router or iterate type
          ...(isRouterType || isIterateType
            ? []
            : [
                {
                  id: `e-${Math.random()}`,
                  source: newNodeId,
                  target: newHandlerId,
                  type: 'plus',
                  animated: false,
                  style: { strokeWidth: 2, stroke: EDGE_COLOR },
                },
              ]),
        ]);
      }

      // After node is added, open config panel
      setCurrentNode({
        ...nodeData,
        id: newNodeId,
        isHandler: false,
        isReplaced: true,
      });
      if (!isIterateType) {
        setIsConfigPanelOpen(true);
      }
    },
    // eslint-disable-next-line
    [
      activeNode,
      nodes,
      intermediateEdgeInfo,
      setIntermediateEdgeInfo,
      setNodes,
      setEdges,
      setCurrentNode,
      setIsConfigPanelOpen,
    ]
  );

  // Helper function to find a node's output data type
  const findNodeOutputDataType = useCallback((nodeData: any) => {
    if (!nodeData) return 'unknown';

    const outputs = nodeData?.outputs || [];
    if (Array.isArray(outputs) && outputs.length > 0 && outputs[0].data_type) {
      return outputs[0].data_type;
    }

    return 'unknown';
  }, []);

  // Helper function to find a compatible input port on the target node
  const findCompatibleInputPort = useCallback(
    (sourceNodeData: any, targetNodeData: any, sourceOutputDataType?: string) => {
      if (!sourceNodeData || !targetNodeData) return 'unknown';

      // Get source output type
      const sourceOutputs = sourceNodeData?.outputs || [];
      const sourceOutput =
        Array.isArray(sourceOutputs) && sourceOutputs.length > 0 ? sourceOutputs[0] : null;

      if (!sourceOutput || !sourceOutput.data_type) return 'unknown';

      const sourceOutputType = sourceOutputDataType || sourceOutput.data_type;

      // Check target input ports for compatibility
      const targetInputs = targetNodeData?.inputs || [];
      if (!Array.isArray(targetInputs) || targetInputs.length === 0) return 'unknown';

      // First try to find exact match
      const exactMatch = targetInputs.find((input: any) => {
        const supportedTypes = Array.isArray(input.support_data_types)
          ? input.support_data_types
          : [input.support_data_types];
        return supportedTypes.includes(sourceOutputType);
      });

      if (exactMatch) return exactMatch.id;

      // If no exact match, return the first input port id or 'unknown'
      return targetInputs[0]?.id || 'unknown';
    },
    // eslint-disable-next-line
    [nodes]
  );

  useEffect(() => {
    const handleAddNode = (event: CustomEvent<any>) => {
      addNode(event.detail);
    };

    window.addEventListener('addNode', handleAddNode as EventListener);
    return () => {
      window.removeEventListener('addNode', handleAddNode as EventListener);
    };
  }, [addNode, nodes]);

  useEffect(() => {
    const handleDuplicateNode = (event: CustomEvent) => {
      const { nodeData, position } = event.detail;

      const newNodeId = `${nodeData.component_type}-${Date.now()}`;
      const newHandlerId = `action-handler-${Date.now()}`;

      const newNode = {
        id: newNodeId,
        type:
          nodeData.component_family === MANIFEST_NODE_FAMILIES.TRIGGER
            ? NODE_FAMILIES.TRIGGER
            : NODE_FAMILIES.ACTION,
        position: position,
        data: {
          ...nodeData,
          component_id: {
            ...nodeData.component_id,
            value: newNodeId,
          },
          isHandler: false,
        },
      };

      // Create handler node
      const handlerNode = {
        id: newHandlerId,
        type: NODE_FAMILIES.ACTION,
        position: {
          x: position.x + 300,
          y: position.y,
        },
        data: {
          ...INITIAL_ACTION_NODE_DATA,
          component_id: {
            ...INITIAL_ACTION_NODE_DATA.component_id,
            value: newHandlerId,
          },
        },
      };

      // Add nodes and connect them
      setNodes(nodes => [...nodes, newNode, handlerNode]);
      setEdges(edges => [
        ...edges,
        {
          id: `e-${Math.random()}`,
          source: newNodeId,
          target: newHandlerId,
          type: 'plus',
          animated: false,
          style: { strokeWidth: 2, stroke: EDGE_COLOR },
        },
      ]);
    };

    document.addEventListener('duplicateNode', handleDuplicateNode as EventListener);
    return () => {
      document.removeEventListener('duplicateNode', handleDuplicateNode as EventListener);
    };
  }, [setNodes, setEdges]);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const nodeData = JSON.parse(event.dataTransfer.getData('application/reactflow'));
      const isRouterType = nodeData.component_type?.toLowerCase().includes(NODE_TYPES.ROUTER);
      const isIterateType = nodeData.component_type?.toLowerCase().includes(NODE_TYPES.ITERATE);
      // Get the drop position
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      // Check if dropping on a handler node
      const dropTargetElement = document.elementsFromPoint(event.clientX, event.clientY);
      const handlerNode = nodes.find(node => {
        const nodeElement = dropTargetElement.find(el => el.getAttribute('data-id') === node.id);
        return nodeElement && node.data.isHandler;
      });

      if (handlerNode) {
        // Dropping on a handler node
        if (nodeData.component_family !== handlerNode.data.component_family) {
          console.log('Can only add nodes of the same family');
          return;
        }

        if (nodeData.component_family === MANIFEST_NODE_FAMILIES.TRIGGER) {
          nodeData.component_id = {
            ...nodeData.component_id,
            value: handlerNode.id,
          };
          setNodes(nds =>
            nds.map(node => {
              if (node.id === handlerNode.id) {
                return {
                  ...node,
                  data: {
                    ...nodeData,
                    isHandler: false,
                    isReplaced: true,
                  },
                };
              }
              return node;
            })
          );
        } else {
          const newHandlerId = `action-handler-${Math.random()}`;
          const incomingEdge = edges.find(e => e.target === handlerNode.id) as CustomEdge;
          const sourceNode = nodes.find(n => n.id === incomingEdge?.source);

          const newNodeId = `${nodeData.component_type}-${Math.random()}`;

          nodeData.component_id = {
            ...nodeData.component_id,
            value: newNodeId,
          };
          const newHandlerData = {
            ...INITIAL_ACTION_NODE_DATA,
            component_id: {
              ...INITIAL_ACTION_NODE_DATA.component_id,
              value: newHandlerId,
            },
          };

          // Check for compatibility between source node outputs and the new node's inputs
          const areTypesCompatible = () => {
            if (!sourceNode?.data || !nodeData) return false;

            // Get source node's output data types
            const sourceOutputs = Array.isArray(sourceNode.data.outputs)
              ? sourceNode.data.outputs
              : [];
            let sourceOutputTypes: string[] = [];

            // Safely extract output data types
            if (sourceOutputs.length > 0 && sourceOutputs[0] && sourceOutputs[0].data_type) {
              if (
                typeof sourceNode?.data?.component_type === 'string' &&
                sourceNode?.data?.component_type?.toLowerCase()?.includes(NODE_TYPES.ITERATE) &&
                !incomingEdge?.isIterateOutput
              ) {
                const iterableDataType = getIterableDataType(sourceNode.data, incomingEdge?.source);
                sourceOutputTypes = [iterableDataType];
              } else if (Array.isArray(sourceOutputs[0].data_type)) {
                sourceOutputTypes = sourceOutputs[0].data_type;
              } else {
                sourceOutputTypes = [sourceOutputs[0].data_type];
              }
            }

            // Get target node's supported input data types
            const targetInputs = Array.isArray(nodeData.inputs) ? nodeData.inputs : [];
            if (targetInputs.length === 0) return false;

            // Check if any source output type is compatible with any target input type
            return targetInputs.some((input: any) => {
              if (!input || !input.support_data_types) return false;

              const supportedTypes: string[] = Array.isArray(input.support_data_types)
                ? input.support_data_types
                : [input.support_data_types];

              return sourceOutputTypes.some((sourceType: string) =>
                supportedTypes.includes(sourceType)
              );
            });
          };

          const typesAreCompatible = areTypesCompatible();

          if (typesAreCompatible) {
            // If types are compatible, replace the handler node
            setNodes(nds => [
              ...nds.filter(n => n.id !== handlerNode.id),
              {
                id: newNodeId,
                type: NODE_FAMILIES.ACTION,
                position: handlerNode.position,
                data: {
                  ...nodeData,
                  isHandler: false,
                  isReplaced: true,
                },
              },
              ...(isRouterType || isIterateType
                ? []
                : [
                    {
                      id: newHandlerId,
                      type: NODE_FAMILIES.ACTION,
                      position: {
                        x: handlerNode.position.x + 300,
                        y: handlerNode.position.y,
                      },
                      data: newHandlerData,
                    },
                  ]),
            ]);

            //check if the active node is handler with isIterateOutput= true for iterate nodes

            const isIterateOutput = incomingEdge?.isIterateOutput;

            let sourceOutputType = null;

            //if sourceNode is iterate type and edge is iterateOuput
            if (
              typeof sourceNode?.data?.component_type === 'string' &&
              sourceNode.data.component_type.toLowerCase().includes('iterate') &&
              !isIterateOutput
            ) {
              sourceOutputType = getIterableDataType(sourceNode?.data, sourceNode?.id);
            }

            //if it is, find the sourceHandle of the edge and use the same for the new edge
            const sourceHandle = edges.find(e => e.target === handlerNode?.id)?.sourceHandle;
            if (incomingEdge?.source) {
              setEdges(eds => [
                ...eds.filter(e => e.target !== handlerNode.id),
                {
                  id: `e-${Math.random()}`,
                  source: sourceNode?.id || '',
                  target: newNodeId,
                  type: 'plus',
                  animated: false,
                  style: { strokeWidth: 2, stroke: EDGE_COLOR },
                  isIterateOutput: isIterateOutput,
                  sourceHandle: isIterateOutput ? sourceHandle : undefined,
                  targetHandle: `${newNodeId}-input-${findCompatibleInputPort(
                    sourceNode?.data,
                    nodeData,
                    sourceOutputType
                  )}`,
                  data: {
                    sourceDataType: sourceOutputType || findNodeOutputDataType(sourceNode?.data),
                    targetInputId: findCompatibleInputPort(
                      sourceNode?.data,
                      nodeData,
                      sourceOutputType
                    ),
                  },
                },
                ...(isRouterType || isIterateType ? [] : [createEdgeData(newNodeId, newHandlerId)]),
              ]);
            }
          } else {
            const nodePosition = {
              x: handlerNode.position.x + 150,
              y: handlerNode.position.y + 100,
            };

            setNodes(nds => [
              ...nds,
              {
                id: newNodeId,
                type: NODE_FAMILIES.ACTION,
                position: nodePosition,
                data: {
                  ...nodeData,
                  isHandler: false,
                  isReplaced: true,
                },
              },
              ...(isRouterType || isIterateType
                ? []
                : [
                    {
                      id: newHandlerId,
                      type: NODE_FAMILIES.ACTION,
                      position: {
                        x: nodePosition.x + 300,
                        y: nodePosition.y,
                      },
                      data: newHandlerData,
                    },
                  ]),
            ]);

            // Only add an edge between the new node and its handler, not from source
            if (!isRouterType && !isIterateType) {
              setEdges(eds => [...eds, createEdgeData(newNodeId, newHandlerId)]);
            }

            console.log('Types are incompatible, added node without connecting to source');
          }
        }
        // Open config panel for node dropped on handler
        setCurrentNode({ ...nodeData, isHandler: false, isReplaced: true });

        if (!isIterateType) {
          setIsConfigPanelOpen(true);
        }
      } else {
        // Dropping on canvas (not on a handler)
        // Prevent trigger nodes from being dropped on canvas
        if (nodeData.component_family === MANIFEST_NODE_FAMILIES.TRIGGER) {
          console.log('Trigger nodes can only be dropped on trigger handler');
          return;
        }

        const newNodeId = `${nodeData.component_type}-${Math.random()}`;
        const newHandlerId = `action-handler-${Math.random()}`;

        nodeData.component_id = {
          ...nodeData.component_id,
          value: newNodeId,
        };
        const newHandlerData = {
          ...INITIAL_ACTION_NODE_DATA,
          component_id: {
            ...INITIAL_ACTION_NODE_DATA.component_id,
            value: newHandlerId,
          },
        };

        setNodes(nds => [
          ...nds,
          {
            id: newNodeId,
            type: NODE_FAMILIES.ACTION,
            position,
            data: {
              ...nodeData,
              isHandler: false,
              isReplaced: true,
            },
          },
          ...(isRouterType || isIterateType
            ? []
            : [
                {
                  id: newHandlerId,
                  type: NODE_FAMILIES.ACTION,
                  position: { x: position.x + 300, y: position.y },
                  data: newHandlerData,
                },
              ]),
        ]);

        setEdges(eds => [
          ...eds,
          ...(isRouterType || isIterateType ? [] : [createEdgeData(newNodeId, newHandlerId)]),
        ]);

        // Open config panel for node dropped on canvas
        setCurrentNode(nodeData);
        if (!isIterateType) {
          setIsConfigPanelOpen(true);
        }
      }
    },
    // eslint-disable-next-line
    [nodes, edges, reactFlowInstance, setCurrentNode, setIsConfigPanelOpen]
  );

  const onPaneClick = useCallback(() => {
    setCurrentNode(null);
    setSelectedEdgeId(null);
    setActiveNodeFamily(null);
  }, [setCurrentNode, setActiveNodeFamily, setSelectedEdgeId]);

  const onConnect = useCallback(
    (params: any) => {
      const sourceNode = nodes.find(n => n.id === params.source);
      const targetNode = nodes.find(n => n.id === params.target);

      // Don't allow connections to/from handler nodes
      if (sourceNode?.data.isHandler || targetNode?.data.isHandler) {
        return;
      }
      // Check if this is a connection to a specific input port
      const isInputPortConnection = params.targetHandle?.includes('-input-');

      // Variables for type checking and edge data
      let inputPortId: string | null = null;
      let sourceOutput: any = null;
      let isValidType = true;
      let targetPort: any = null;

      const isIterateOutput = params?.sourceHandle?.includes('-loop-end-handle');
      // Type validation for port connections
      if (isInputPortConnection) {
        // Extract the port ID from the targetHandle
        inputPortId = params.targetHandle.split('-input-')[1];

        // Find the target input port definition from the node data
        const targetInputs = targetNode?.data?.inputs || [];
        targetPort = Array.isArray(targetInputs)
          ? targetInputs.find((input: any) => input.id === inputPortId)
          : null;

        if (!targetPort) {
          console.warn('Target port not found:', inputPortId);
          return;
        }

        // Find the source node's output data type

        let sourceOutputType = null;

        //if sourceNode is iterate type and edge is iterateOuput
        if (
          typeof sourceNode?.data?.component_type === 'string' &&
          sourceNode.data.component_type.toLowerCase().includes('iterate') &&
          !isIterateOutput
        ) {
          sourceOutputType = getIterableDataType(sourceNode?.data, sourceNode?.id);
        }

        const sourceOutputs = sourceNode?.data?.outputs || [];
        sourceOutput =
          Array.isArray(sourceOutputs) && sourceOutputs.length > 0 ? sourceOutputs[0] : null;

        if (!sourceOutput || !sourceOutput.data_type) {
          console.warn('Source node has no output data type defined');
          return;
        }

        const finalSourceOutputType = sourceOutputType || sourceOutput.data_type;

        // Check if the source output data type is supported by the target input port
        const supportedTypes = Array.isArray(targetPort.support_data_types)
          ? targetPort.support_data_types
          : [];

        //if sourceOutput.data_type is an array, check if any of the types are supported by the target input port
        if (Array.isArray(finalSourceOutputType)) {
          isValidType = finalSourceOutputType.some((type: any) => supportedTypes.includes(type));
        } else {
          isValidType = supportedTypes.includes(finalSourceOutputType);
        }

        if (!isValidType) {
          console.warn(
            `Connection type mismatch: Source output type '${finalSourceOutputType}' is not compatible with target input '${
              targetPort.label
            }' which supports ${supportedTypes.join(', ')}`
          );
          return;
        }
      }

      // Validate connections - only allow specific component family combinations
      const isValidConnection =
        (sourceNode?.data.component_family === MANIFEST_NODE_FAMILIES.ACTION &&
          targetNode?.data.component_family === MANIFEST_NODE_FAMILIES.ACTION) ||
        targetNode?.data.component_family === MANIFEST_NODE_FAMILIES.ACTION;

      if (!isValidConnection) {
        return;
      }

      // Find the source node's handler edge and node (to remove them)
      const sourceHandlerEdge = edges.find(
        e =>
          e.source === params.source &&
          nodes.find(n => n.id === e.target)?.data.isHandler &&
          ((isIterateOutput && e.sourceHandle?.includes('-loop-end-handle')) || !isIterateOutput)
      ) as CustomEdge;
      const sourceHandlerId = sourceHandlerEdge?.target;

      // Remove the source node's handler node
      setNodes(nds => nds.filter(n => n.id !== sourceHandlerId));

      // Variable to store the edge ID that will be created
      let newEdgeId = `e-${Math.random()}`;

      if (isInputPortConnection) {
        // For port connections, create the edge with the specific handle information
        setEdges(eds => [
          ...eds.filter(e => e.target !== sourceHandlerId),
          {
            id: newEdgeId,
            source: params.source,
            target: params.target,
            targetHandle: params.targetHandle,
            sourceHandle: params.sourceHandle,
            type: 'plus',
            animated: false,
            isIterateOutput: isIterateOutput,
            style: { strokeWidth: 2, stroke: EDGE_COLOR },
            data: {
              sourceDataType: sourceOutput?.data_type || 'unknown',
              targetInputId: inputPortId || 'unknown',
            },
          },
        ]);
      } else {
        // For standard connections, create a standard edge
        const newEdge = createEdgeData(params.source, params.target);
        newEdgeId = newEdge.id;
        setEdges(eds => [...eds.filter(e => e.target !== sourceHandlerId), newEdge]);
      }

      // Dispatch a custom event after edge creation to notify other components
      const edgeConnectedEvent = new CustomEvent('edgeConnected', {
        detail: {
          sourceId: params.source,
          targetId: params.target,
          edgeId: newEdgeId,
          inputPortId: inputPortId,
          sourceDataType: sourceOutput?.data_type || 'unknown',
        },
      });
      document.dispatchEvent(edgeConnectedEvent);

      // Update all node connections to ensure input/output relationships are accurate
      setTimeout(() => traverseAndUpdateNodeConnections(), 0);
    },
    [nodes, edges, traverseAndUpdateNodeConnections, getIterableDataType, setEdges, setNodes]
  );

  const getClosestHandle = useCallback(
    (draggingNode: Node) => {
      const { nodeLookup } = store.getState();
      const internalDraggingNode = reactFlowInstance.getInternalNode(draggingNode.id);

      if (!internalDraggingNode?.internals?.positionAbsolute) return null;

      const draggingPos =
        internalDraggingNode.width && internalDraggingNode.height
          ? {
              x: internalDraggingNode.internals.positionAbsolute.x + internalDraggingNode.width / 2,
              y:
                internalDraggingNode.internals.positionAbsolute.y + internalDraggingNode.height / 2,
            }
          : internalDraggingNode.internals.positionAbsolute;

      let closest = {
        distance: Number.MAX_VALUE,
        nodeId: '',
        handleId: '',
      };

      for (const [nodeId, node] of nodeLookup) {
        if (nodeId === draggingNode.id) continue;

        const internals = node.internals;
        if (!internals?.handleBounds) continue;

        const handleBounds = [
          ...(internals.handleBounds.source || []),
          ...(internals.handleBounds.target || []),
        ];

        for (const handle of handleBounds) {
          const handleX = internals.positionAbsolute.x + handle.x + handle.width / 2;
          const handleY = internals.positionAbsolute.y + handle.y + handle.height / 2 - 20;

          const dx = handleX - draggingPos.x;
          const dy = handleY - draggingPos.y;
          const d = Math.sqrt(dx * dx + dy * 1.5 * (dy * 1.5));

          if (d < closest.distance && d < MIN_DISTANCE) {
            closest = {
              distance: d,
              nodeId,
              handleId: handle?.id || '',
            };
          }
        }
      }

      return closest.distance === Number.MAX_VALUE ? null : closest;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reactFlowInstance]
  );

  const onNodeDrag = useCallback(
    (event: React.MouseEvent, node: Node) => {
      // Get the latest nodes and edges
      const currentNodes = reactFlowInstance.getNodes();
      const currentEdges = reactFlowInstance.getEdges();

      const closeNode = getClosestHandle(node);
      // Only highlight if the closest handle is a valid connection
      let isValidConnection = false;
      if (closeNode) {
        const targetNode = currentNodes.find(n => n.id === closeNode.nodeId);
        const sourceNode = currentNodes.find(n => n.id === node.id);
        if (targetNode && sourceNode) {
          isValidConnection =
            (sourceNode.data.component_family === MANIFEST_NODE_FAMILIES.ACTION &&
              targetNode.data.component_family === MANIFEST_NODE_FAMILIES.ACTION) ||
            targetNode.data.component_family === MANIFEST_NODE_FAMILIES.ACTION;
        }
      }
      setHighlightedHandle(isValidConnection ? closeNode : null);

      // Skip if the node being dragged is a handler
      if (node.data.isHandler) return;

      // Find all edges where the dragged node is the source
      const handlerEdges = currentEdges.filter(edge => edge.source === node.id);

      if (handlerEdges.length === 0) return;

      // Find all handler nodes connected to this node
      const connectedHandlers = [];
      for (const edge of handlerEdges) {
        const targetNode = currentNodes.find(n => n.id === edge.target);
        if (targetNode && targetNode.data.isHandler) {
          connectedHandlers.push(targetNode);
        }
      }

      if (connectedHandlers.length === 0) return;

      // Initialize offsets for this drag if not already done
      if (!dragOffsets.current[node.id]) {
        const offsets: Record<string, { dx: number; dy: number }> = {};

        // Calculate initial offsets for each handler
        connectedHandlers.forEach(handlerNode => {
          offsets[handlerNode.id] = {
            dx: handlerNode.position.x - node.position.x,
            dy: handlerNode.position.y - node.position.y,
          };
        });

        dragOffsets.current[node.id] = offsets;
      }

      // Update the position of each handler node using the stored offsets
      connectedHandlers.forEach(handlerNode => {
        const offset = dragOffsets.current[node.id][handlerNode.id];

        reactFlowInstance.setNodes(nodes =>
          nodes.map(n => {
            if (n.id === handlerNode.id) {
              return {
                ...n,
                position: {
                  x: node.position.x + offset.dx,
                  y: node.position.y + offset.dy,
                },
              };
            }
            return n;
          })
        );
      });
    },
    [reactFlowInstance, getClosestHandle, setHighlightedHandle]
  );

  const onNodeDragStart = useCallback((event: React.MouseEvent, node: Node) => {
    // Clear any existing offsets for this node
    if (dragOffsets.current[node.id]) {
      delete dragOffsets.current[node.id];
    }

    // Store original position for handler nodes
    if (node.data.isHandler) {
      handlerOriginalPositions.current[node.id] = { ...node.position };
    }
  }, []);

  const onNodeDragStop = useCallback(
    (event: React.MouseEvent, node: Node) => {
      setHighlightedHandle(null);
      // Clear offsets when drag is complete
      if (dragOffsets.current[node.id]) {
        delete dragOffsets.current[node.id];
      }

      // Only process connection logic if the dragged node is a handler
      if (!node.data.isHandler) return;

      // Get the position of the dragged node
      const nodeElement = document.querySelector(`[data-id="${node.id}"]`);
      if (!nodeElement) return;

      const nodeBounds = nodeElement.getBoundingClientRect();
      const nodeCenterX = nodeBounds.left + 60; // 10px beyond left margin
      const nodeCenterY = nodeBounds.top + nodeBounds.height / 2;

      // Find nodes that this node is overlapping with
      const targetElements = document.elementsFromPoint(nodeCenterX, nodeCenterY);

      let targetNodeId = null;
      for (const el of targetElements) {
        const dataId = el.getAttribute('data-id');
        if (dataId && dataId !== node.id) {
          const targetNode = nodes.find(n => n.id === dataId);
          // Don't connect to other handler nodes or the same node
          if (targetNode && !targetNode.data.isHandler && targetNode.id !== node.id) {
            targetNodeId = dataId;
            break;
          }
        }
      }

      if (targetNodeId) {
        // Find the node that owns this handler
        const sourceNodeEdge = edges.find(e => e.target === node.id) as CustomEdge;
        if (!sourceNodeEdge) return;

        const sourceNodeId = sourceNodeEdge.source;
        const sourceNode = nodes.find(n => n.id === sourceNodeId);
        const targetNode = nodes.find(n => n.id === targetNodeId);

        // Don't allow connections to/from handler nodes
        if (targetNode?.data.isHandler) return;

        // Validate connections - only allow specific component family combinations
        const isValidConnection =
          (sourceNode?.data.component_family === MANIFEST_NODE_FAMILIES.ACTION &&
            targetNode?.data.component_family === MANIFEST_NODE_FAMILIES.ACTION) ||
          targetNode?.data.component_family === MANIFEST_NODE_FAMILIES.ACTION;

        if (!isValidConnection) {
          // Restore original position since we're dropping on an incompatible element
          const originalPosition = handlerOriginalPositions.current[node.id];
          if (originalPosition) {
            setNodes(nds =>
              nds.map(n => (n.id === node.id ? { ...n, position: originalPosition } : n))
            );
          }
          return;
        }

        // Check for type compatibility between source node outputs and target node inputs
        const areTypesCompatible = () => {
          if (!sourceNode?.data || !targetNode?.data) return false;

          // Get source node's output data types
          const sourceOutputs = Array.isArray(sourceNode.data.outputs)
            ? sourceNode.data.outputs
            : [];
          let sourceOutputTypes: string[] = [];

          // Safely extract output data types
          if (sourceOutputs.length > 0 && sourceOutputs[0] && sourceOutputs[0].data_type) {
            if (
              typeof sourceNode?.data?.component_type === 'string' &&
              sourceNode?.data?.component_type?.toLowerCase()?.includes(NODE_TYPES.ITERATE) &&
              !sourceNodeEdge?.isIterateOutput
            ) {
              const iterableDataType = getIterableDataType(sourceNode.data, sourceNodeEdge?.source);
              sourceOutputTypes = [iterableDataType];
            } else if (Array.isArray(sourceOutputs[0].data_type)) {
              sourceOutputTypes = sourceOutputs[0].data_type;
            } else {
              sourceOutputTypes = [sourceOutputs[0].data_type];
            }
          }

          // Get target node's supported input data types
          const targetInputs = Array.isArray(targetNode.data.inputs) ? targetNode.data.inputs : [];
          if (targetInputs.length === 0) return false;

          // Check if any source output type is compatible with any target input type
          return targetInputs.some((input: any) => {
            if (!input || !input.support_data_types) return false;

            const supportedTypes: string[] = Array.isArray(input.support_data_types)
              ? input.support_data_types
              : [input.support_data_types];

            return sourceOutputTypes.some((sourceType: string) =>
              supportedTypes.includes(sourceType)
            );
          });
        };

        const typesAreCompatible = areTypesCompatible();

        if (!typesAreCompatible) {
          console.log('Types are incompatible, cannot connect nodes');
          // Restore original position since we're dropping on an incompatible element
          const originalPosition = handlerOriginalPositions.current[node.id];
          if (originalPosition) {
            setNodes(nds =>
              nds.map(n => (n.id === node.id ? { ...n, position: originalPosition } : n))
            );
          }
          return;
        }

        // Remove the handler node
        setNodes(nds => nds.filter(n => n.id !== node.id));

        //check if the active node is handler with isIterateOutput= true for iterate nodes
        const isIterateOutput = sourceNodeEdge.isIterateOutput;

        //if it is, find the sourceHandle of the edge and use the same for the new edge
        const sourceHandle = edges.find(e => e.target === node.id)?.sourceHandle;

        let sourceOutputType = null;

        //if sourceNode is iterate type and edge is iterateOuput
        if (
          typeof sourceNode?.data?.component_type === 'string' &&
          sourceNode.data.component_type.toLowerCase().includes('iterate') &&
          !isIterateOutput
        ) {
          sourceOutputType = getIterableDataType(sourceNode?.data, sourceNode?.id);
        }
        // Create a new edge directly connecting the source node to the target node
        const newEdge = {
          id: `e-${Math.random()}`,
          source: sourceNodeId,
          target: targetNodeId,
          type: 'plus',
          animated: false,
          style: { strokeWidth: 2, stroke: EDGE_COLOR },
          isIterateOutput: isIterateOutput,
          sourceHandle: isIterateOutput ? sourceHandle : undefined,
          targetHandle: `${targetNodeId}-input-${findCompatibleInputPort(
            sourceNode?.data,
            targetNode?.data,
            sourceOutputType
          )}`,
          data: {
            sourceDataType: sourceOutputType || findNodeOutputDataType(sourceNode?.data),
            targetInputId: findCompatibleInputPort(
              sourceNode?.data,
              targetNode?.data,
              sourceOutputType
            ),
          },
        };

        setEdges(eds => [
          ...eds.filter(e => e.target !== node.id && e.source !== node.id),
          newEdge,
        ]);

        // Dispatch edgeConnected event to notify other components
        const edgeConnectedEvent = new CustomEvent('edgeConnected', {
          detail: {
            sourceId: sourceNodeId,
            targetId: targetNodeId,
            edgeId: newEdge.id,
          },
        });
        document.dispatchEvent(edgeConnectedEvent);
      }
      // Update all node connections to ensure input/output relationships are accurate
      setTimeout(() => traverseAndUpdateNodeConnections(), 0);
    },
    [
      nodes,
      edges,
      setNodes,
      setEdges,
      findCompatibleInputPort,
      findNodeOutputDataType,
      traverseAndUpdateNodeConnections,
      getIterableDataType,
      setHighlightedHandle,
    ]
  );

  const onNodeDoubleClick = useCallback(
    (event: React.MouseEvent, node: Node) => {
      event.stopPropagation();

      if (node.data.isHandler) return;
      if (
        typeof node.data.component_type === 'string' &&
        node.data.component_type?.toLowerCase().includes(NODE_TYPES.ITERATE)
      )
        return;
      if (node.data.component_type === 'path') return;

      const nodeFamily =
        node.type === NODE_FAMILIES.TRIGGER ? NODE_FAMILIES.TRIGGER : NODE_FAMILIES.ACTION;
      setActiveNodeFamily(nodeFamily);

      setCurrentNode(node.data);

      setIsConfigPanelOpen(true);
    },
    [setCurrentNode, setIsConfigPanelOpen, setActiveNodeFamily]
  );

  // Right before the return statement
  useEffect(() => {
    const handleRequestCanvasData = () => {
      document.dispatchEvent(
        new CustomEvent('canvasDataResponse', {
          detail: {
            nodes,
            edges,
          },
        })
      );
    };

    document.addEventListener('requestCanvasData', handleRequestCanvasData);
    return () => {
      document.removeEventListener('requestCanvasData', handleRequestCanvasData);
    };
  }, [nodes, edges]);

  // Add an event listener for the saveWorkflow event
  useEffect(() => {
    const handleSaveWorkflow = async (event: Event) => {
      // Cast to CustomEvent with the right type
      const customEvent = event as CustomEvent<{
        workflowConfig: any;
        automationName: string;
        automationId: string;
        isNew: boolean;
        silentSave?: boolean;
        callback: (success: boolean, message: string, id?: string, config?: any) => void;
      }>;

      const { workflowConfig, automationName, isNew, callback, silentSave } = customEvent.detail;

      try {
        // Create the config object with the current nodes and edges
        const config = {
          ...workflowConfig,
          title: automationName || 'New Automation',
          canvas_config: {
            nodes,
            edges,
          },
          project_id: currentProjectId || undefined,
        };

        // Use the mutation hooks instead of direct API calls
        let response;
        if (isNew) {
          // Create new workflow using mutation hook
          response = await createWorkflowMutation.mutateAsync(config);

          // Check response status and show appropriate toast
          if (response?.status_code === 200) {
            // Show success toast only if not a silent save
            if (!silentSave) {
              toast({
                title: 'Success',
                description: 'Automation created successfully',
              });
            }

            // Pre-populate the cache with workflow data to avoid loading state after creation
            if (response.data?.id) {
              // Add the workflow to the cache to avoid loading state on redirect
              queryClient.setQueryData(['workflow', response.data.id], {
                workflow: {
                  id: response.data.id,
                  title: automationName || 'New Automation',
                  config: config.config || {},
                  triggers: config.triggers || {},
                  canvas_config: {
                    nodes,
                    edges,
                  },
                  is_active: true,
                },
              });
            }

            callback(true, 'Automation created successfully', response.data?.id, config);
          } else {
            // Show error toast
            toast({
              title: response?.message || 'Failed to create automation',
              variant: 'destructive',
            });
            callback(false, response?.message || 'Failed to create automation');
          }
        } else {
          // Update existing workflow using mutation hook
          response = await updateWorkflowMutation.mutateAsync(config);

          // Check response status and show appropriate toast
          if (response?.status_code === 200) {
            // Show success toast only if not a silent save
            if (!silentSave) {
              toast({
                title: 'Success',
                description: 'Automation updated successfully',
              });
            }

            callback(true, 'Automation updated successfully', undefined, config);
          } else {
            // Show error toast
            toast({
              title: response?.message || 'Failed to update automation',
              variant: 'destructive',
            });
            callback(false, response?.message || 'Failed to update automation');
          }
        }
      } catch (error) {
        console.error('Error saving automation:', error);
        // Show error toast only if not a silent save
        if (!silentSave) {
          toast({
            title: 'Error',
            description: 'Failed to save automation',
            variant: 'destructive',
          });
        }
        // Return the error response
        callback(false, 'Failed to save automation');
      }
    };

    document.addEventListener('saveWorkflow', handleSaveWorkflow);

    return () => {
      document.removeEventListener('saveWorkflow', handleSaveWorkflow);
    };
  }, [
    nodes,
    edges,
    createWorkflowMutation,
    updateWorkflowMutation,
    toast,
    queryClient,
    currentProjectId,
  ]);

  return (
    <>
      {isWorkflowLoading && workflowId !== 'new' ? (
        <div className="flex items-center justify-center h-full w-full">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2 text-text">Loading automation...</span>
        </div>
      ) : (
        <>
          <div className="w-full h-full relative" onDragOver={onDragOver} onDrop={onDrop}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onPaneClick={onPaneClick}
              onConnect={onConnect}
              onNodeDragStop={onNodeDragStop}
              onNodeDrag={onNodeDrag}
              onNodeDragStart={onNodeDragStart}
              onNodeDoubleClick={onNodeDoubleClick}
              connectOnClick={false}
              defaultViewport={{ x: 380, y: 130, zoom: 0.9 }}
              defaultEdgeOptions={{
                type: 'plus',
                animated: false,
                style: { strokeWidth: 6, stroke: EDGE_COLOR },
              }}
            >
              <Background />
              {showMinimap && (
                <MiniMap
                  nodeStrokeWidth={3}
                  nodeColor={'hsl(var(--gray-400))'}
                  nodeBorderRadius={2}
                  position="bottom-left"
                  pannable={true}
                  maskColor={'hsl(var(--background))'}
                  style={{
                    width: 180,
                    height: 120,
                    marginLeft: 'calc(4rem)',
                    marginBottom: '20px',
                    borderRadius: '6px',
                    backgroundColor: 'hsl(var(--minimap-mask-color))',
                    boxShadow:
                      '0px 1px 10px 0px rgba(16, 24, 40, 0.1), 0px 1px 5px -1px rgba(0, 0, 0, 0.1)',
                  }}
                  maskStrokeColor="hsl(var(--primary))"
                  maskStrokeWidth={0.5}
                  className="custom-minimap"
                />
              )}
              <CanvasToolbar showMinimap={showMinimap} setShowMinimap={setShowMinimap} />
            </ReactFlow>
          </div>

          <ExpandedDialog />

          <ConfigurationPanel
            isOpen={isConfigPanelOpen}
            onClose={() => setIsConfigPanelOpen(false)}
            showBackdrop={false}
          />
        </>
      )}
    </>
  );
}

export default function WrappedAutomationCanvas() {
  return (
    <ReactFlowProvider>
      <AutomationCanvas />
    </ReactFlowProvider>
  );
}
