import { Edge, Node as ReactFlowNode } from '@xyflow/react';
import { createContext, useContext, ReactNode, useState, useEffect, useCallback } from 'react';
import { useGetWorkflowComponentStatus } from '@/hooks/data-fetching/useAutomationLogs';
import {
  INITIAL_ACTION_NODE_DATA,
  INITIAL_TRIGGER_NODE_DATA,
  createEdgeData,
  useTriggerWorkflow,
} from '@/hooks/data-fetching/useAutomation';
import { toast } from '@/hooks/use-toast';

const EDGE_COLOR = 'hsl(var(--gray-400))';

export interface PredefinedProperties {
  auto_generated: boolean;
  default_value: string;
  id: string;
  is_required: false;
  label: string;
  regex_validation: string;
  tooltip: string;
  type: string;
  extendable_component_properties?: [];
}
export interface CompiledNodeConfig {
  component_type: string;
  component_name: string;
  component_id: string;
  position: {
    x: number;
    y: number;
  };
  predefined_properties: PredefinedProperties[];
  inputs: Array<{
    id: string;
    input_component_id: string;
    input_component_type: string;
    input_edge_id: string;
  }>;
  outputs: Array<{
    id: string;
    output_component_id: string;
    output_component_type: string;
    output_edge_id: string;
  }>;
  iterable_instance?: Array<{
    id: string;
    component_id: string;
    component_type: string;
    type_depends_on: string;
  }>;
  isIterative?: boolean;
  iterate_node_id?: string;
}

export interface WorkflowCompiledConfig {
  id?: string;
  title: string;
  description?: string;
  tags?: string[];
  status?: 'active' | 'inactive';
  config: {
    [key: string]: CompiledNodeConfig;
  };
  triggers: {
    [key: string]: CompiledNodeConfig;
  };
  canvas_config?: any;
}
export interface NodeExecutionType {
  execution_time: string;
  execution_message: string;
  status: string;
  component_id: string;
  component_name: string;
}
// Initial nodes and edges for the automation canvas
import { Node } from '@xyflow/react';
import { ComponentActivityType } from '@/hooks/data-fetching/useAutomationLogs';
import { FormattedLog } from '@/utilities/formatLogs';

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

export interface CustomEdge extends Edge {
  style?: any;
  isIterateOutput?: boolean;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  data?: any;
}

interface AutomationContextType {
  selectedTab: string;
  setSelectedTab: (tab: string) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  activeNodeFamily: string | null;
  setActiveNodeFamily: (nodeType: string | null) => void;
  activeNodeId: string | null;
  setActiveNodeId: (id: string | null) => void;
  intermediateEdgeInfo: {
    edgeId: string;
    sourceId: string;
    targetId: string;
  } | null;
  setIntermediateEdgeInfo: (
    info: { edgeId: string; sourceId: string; targetId: string } | null
  ) => void;
  isConfigPanelOpen: boolean;
  setIsConfigPanelOpen: (open: boolean) => void;
  selectedNode: any | null;
  setSelectedNode: (node: any | null) => void;
  setCurrentNode: (node: any) => void;
  setSelectedEdgeId: (edgeId: string | null) => void;
  selectedEdgeId: string | null;
  nodeValidationStates: Record<string, boolean>;
  updateNodeValidation: (nodeId: string, isValid: boolean | null) => void;
  workflowConfig: WorkflowCompiledConfig | null;
  updateWorkflowConfig: (nodeId: string, config: CompiledNodeConfig | null | undefined) => void;
  updateWorkflowMetadata: (metadata: Partial<WorkflowCompiledConfig>) => void;
  setIsExecutionRunning: (isRunning: boolean) => void;
  isExecutionRunning: boolean;
  setOpenExapandedDialog: (property: PredefinedProperties | null) => void;
  openExapandedDialog: PredefinedProperties | null;
  highlightedHandle: {
    nodeId: string;
    handleId: string;
  } | null;
  setHighlightedHandle: (
    data: {
      nodeId: string;
      handleId: string;
    } | null
  ) => void;
  // Add node execution state
  nodeExecutionState: Record<string, NodeExecutionType>;
  setNodeExecutionState: React.Dispatch<React.SetStateAction<Record<string, NodeExecutionType>>>;
  nodes: ReactFlowNode[];
  setNodes: React.Dispatch<React.SetStateAction<ReactFlowNode[]>>;
  edges: CustomEdge[];
  setEdges: React.Dispatch<React.SetStateAction<CustomEdge[]>>;
  executionId: string | null;
  setExecutionId: React.Dispatch<React.SetStateAction<string | null>>;
  nodeComponentActivityState: Record<string, ComponentActivityType>;
  setNodeComponentActivityState: React.Dispatch<
    React.SetStateAction<Record<string, ComponentActivityType>>
  >;
  nodeComponentLogsState: Record<string, { logs: FormattedLog[]; executionStatus: string }>;
  setNodeComponentLogsState: React.Dispatch<
    React.SetStateAction<Record<string, { logs: FormattedLog[]; executionStatus: string }>>
  >;
  handleTriggerExecution: (workflowId: string, endNodeId?: string) => Promise<void>;
  closeExecutionProgress: () => void;
  showTestProgress: boolean;
  isPending: boolean;
}

export enum NodeExecutionStatus {
  NOT_STARTED = 'NOT_STARTED',
  FAILED = 'FAILED',
  PROCESSED = 'PROCESSED',
  IN_PROGRESS = 'IN_PROGRESS',
  REPROCESS = 'REPROCESS',
  QUEUED = 'QUEUED',
}

const AutomationContext = createContext<AutomationContextType | undefined>(undefined);

export function AutomationProvider({ children }: { children: ReactNode }) {
  const [executionId, setExecutionId] = useState<string | null>(null);

  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);
  const [selectedTab, setSelectedTab] = useState<string>('canvas');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [activeNodeFamily, setActiveNodeFamily] = useState<string | null>(null);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [intermediateEdgeInfo, setIntermediateEdgeInfo] = useState<{
    edgeId: string;
    sourceId: string;
    targetId: string;
  } | null>(null);
  const [isConfigPanelOpen, setIsConfigPanelOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState<any | null>(null);
  const [nodeValidationStates, setNodeValidationStates] = useState<Record<string, boolean>>({});
  const [workflowConfig, setWorkflowConfig] = useState<WorkflowCompiledConfig | null>(null);
  const [isExecutionRunning, setIsExecutionRunning] = useState<boolean>(false);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [openExapandedDialog, setOpenExapandedDialog] = useState<PredefinedProperties | null>(null);
  const [highlightedHandle, setHighlightedHandle] = useState<{
    nodeId: string;
    handleId: string;
  } | null>(null);
  // Add node execution state
  const [nodeExecutionState, setNodeExecutionState] = useState<Record<string, NodeExecutionType>>(
    {}
  );
  const [nodeComponentActivityState, setNodeComponentActivityState] = useState<
    Record<string, ComponentActivityType>
  >({});
  const [nodeComponentLogsState, setNodeComponentLogsState] = useState<
    Record<string, { logs: FormattedLog[]; executionStatus: string }>
  >({});
  const setCurrentNode = (node: any) => {
    setSelectedNode(node);
    setActiveNodeId(node?.component_id?.value);
  };

  const [showTestProgress, setShowTestProgress] = useState(false);
  const triggerWorkflow = useTriggerWorkflow();
  const pollingActive = !!executionId && showTestProgress;
  const { data: workflowComponentStatus } = useGetWorkflowComponentStatus(
    executionId,
    pollingActive,
    2000
  );

  useEffect(() => {
    if (workflowComponentStatus?.result && !!workflowComponentStatus?.result.length) {
      const newState: Record<string, NodeExecutionType> = {};
      workflowComponentStatus.result.forEach((node: NodeExecutionType) => {
        //show toast for error case
        if (node.status === NodeExecutionStatus.FAILED) {
          toast({
            title: 'Automation test failed',
            variant: 'destructive',
          });
        }
        newState[node.component_id] = {
          ...node,
        };
      });
      setNodeExecutionState(newState);
    }
    if (workflowComponentStatus?.workflow_execution_status === 'COMPLETED') {
      closeExecutionProgress();
      toast({
        title: 'Automation test completed',
        variant: 'default',
      });
    }
    if (workflowComponentStatus?.workflow_execution_status === 'FAILED') {
      closeExecutionProgress();
      toast({
        title: 'Automation test failed',
        variant: 'destructive',
      });
    }
  }, [workflowComponentStatus, setNodeExecutionState]);

  const handleTriggerExecution = useCallback(
    async (workflowId: string, endNodeId?: string) => {
      try {
        setIsExecutionRunning(true);
        if (!workflowConfig) return;
        if (nodes && nodes.length > 0 && edges && edges.length > 0 && endNodeId) {
          const startNodeId = workflowConfig.triggers
            ? Object.keys(workflowConfig.triggers)[0]
            : null;
          if (!startNodeId) {
            return;
          }
          const validCanvasData = findPathFromStartToEnd(startNodeId, endNodeId, nodes, edges);
          if (validCanvasData?.nodes.length === 0) {
            return;
          }
          if (
            validCanvasData &&
            validCanvasData.nodes &&
            validCanvasData.nodes.length > 0 &&
            validCanvasData.edges &&
            validCanvasData.edges.length > 0
          ) {
            // validNodesConfig is not used, so we do not assign it
            const firstNodeComponent = workflowConfig.config[validCanvasData.nodes[1].id];
            setNodeExecutionState({
              [firstNodeComponent.component_id]: {
                execution_time: '',
                execution_message: '',
                status: NodeExecutionStatus.IN_PROGRESS,
                component_id: firstNodeComponent.component_id,
                component_name: '',
              },
            });

            //validate workflowconfig. Only set nodes in config if they are present in validCanvasData
            const validNodesConfig: Record<string, CompiledNodeConfig> = {};
            validCanvasData.nodes.forEach(node => {
              const nodeConfig = workflowConfig.config[node.id];
              if (nodeConfig) {
                validNodesConfig[node.id] = nodeConfig;
              }
            });

            const updateNodeOutputType =
              validNodesConfig &&
              Object.values(validNodesConfig).map(node => {
                if (node.component_id === endNodeId && node.outputs && node.outputs.length > 0) {
                  return {
                    ...node,
                    outputs: [
                      {
                        ...node.outputs[0],
                        output_component_type: 'END',
                      },
                      ...node.outputs.slice(1),
                    ],
                  };
                }
                return node;
              });
            const finalConfig = Object.fromEntries(
              updateNodeOutputType.map(node => [node.component_id, node])
            );

            const response = await triggerWorkflow.mutateAsync({
              workflowId,
              nodes: validCanvasData.nodes,
              edges: validCanvasData.edges,
              config: finalConfig,
              triggers: workflowConfig.triggers,
            });
            setExecutionId(response.data.id);
          }
        } else {
          const firstNodeComponent = workflowConfig.config[nodes[1].id];
          setNodeExecutionState({
            [firstNodeComponent.component_id]: {
              execution_time: '',
              execution_message: '',
              status: NodeExecutionStatus.IN_PROGRESS,
              component_id: firstNodeComponent.component_id,
              component_name: '',
            },
          });
          const response = await triggerWorkflow.mutateAsync({
            workflowId,
          });
          setExecutionId(response.data.id);
        }
        setShowTestProgress(true);
      } catch (error) {
        setIsExecutionRunning(false);
        setShowTestProgress(false);
        console.error('Failed to trigger workflow:', error);
      }
    },
    [
      setIsExecutionRunning,
      workflowConfig,
      nodes,
      edges,
      setNodeExecutionState,
      setExecutionId,
      triggerWorkflow,
    ]
  );

  const closeExecutionProgress = () => {
    setShowTestProgress(false);
    setIsExecutionRunning(false);
  };

  const updateNodeValidation = (nodeId: string, isValid: boolean | null) => {
    setNodeValidationStates(prev => {
      // If isValid is null, remove the node from validation states
      if (isValid === null) {
        const newStates = { ...prev };
        delete newStates[nodeId];
        return newStates;
      }

      // Otherwise update as normal
      return {
        ...prev,
        [nodeId]: isValid,
      };
    });
  };

  const updateWorkflowConfig = (nodeId: string, config: CompiledNodeConfig | null | undefined) => {
    setWorkflowConfig(prev => {
      // If config is null or undefined, remove the node configuration
      if (config === null || config === undefined) {
        if (!prev) return null;

        // Create new config and triggers objects without the specified node
        const newConfig = { ...prev.config };
        const newTriggers = { ...prev.triggers };

        // Delete from both config and triggers (it will only exist in one of them)
        delete newConfig[nodeId];
        delete newTriggers[nodeId];

        return {
          ...prev,
          config: newConfig,
          triggers: newTriggers,
        };
      }

      // Normal update flow for existing config
      const isTrigger = config.component_type.toLowerCase() === 'trigger';
      const section = isTrigger ? 'triggers' : 'config';

      if (!prev) {
        return {
          title: '',
          config: isTrigger ? {} : { [nodeId]: config },
          triggers: isTrigger ? { [nodeId]: config } : {},
        };
      }

      return {
        ...prev,
        [section]: {
          ...prev[section],
          [nodeId]: config,
        },
      };
    });
  };

  const updateWorkflowMetadata = (metadata: Partial<WorkflowCompiledConfig>) => {
    setWorkflowConfig(prev => {
      if (!prev) return metadata as WorkflowCompiledConfig;
      return { ...prev, ...metadata };
    });
  };

  // const {
  //   handleTriggerExecution: originalHandleTriggerExecution,
  //   showTestProgress,
  //   executionId,
  //   isPending,
  // } = useWorkflowExecution(nodes, edges);

  return (
    <AutomationContext.Provider
      value={{
        selectedTab,
        setSelectedTab,
        isSidebarOpen,
        setIsSidebarOpen,
        activeNodeFamily,
        setActiveNodeFamily,
        activeNodeId,
        setActiveNodeId,
        intermediateEdgeInfo,
        setIntermediateEdgeInfo,
        isConfigPanelOpen,
        setIsConfigPanelOpen,
        selectedNode,
        setSelectedNode,
        setCurrentNode,
        nodeValidationStates,
        updateNodeValidation,
        workflowConfig,
        updateWorkflowConfig,
        updateWorkflowMetadata,
        setIsExecutionRunning,
        isExecutionRunning,
        selectedEdgeId,
        setSelectedEdgeId,
        openExapandedDialog,
        setOpenExapandedDialog,
        highlightedHandle,
        setHighlightedHandle,
        // Add node execution state to context value
        nodeExecutionState,
        setNodeExecutionState,
        nodes,
        setNodes,
        edges,
        setEdges,
        executionId,
        setExecutionId,
        nodeComponentActivityState,
        setNodeComponentActivityState,
        nodeComponentLogsState,
        setNodeComponentLogsState,
        handleTriggerExecution,
        closeExecutionProgress,
        showTestProgress,
        isPending: triggerWorkflow.isPending,
      }}
    >
      {children}
    </AutomationContext.Provider>
  );
}

export function findPathFromStartToEnd(
  startNodeId: string,
  endNodeId: string,
  nodes: ReactFlowNode[],
  edges: Edge[]
) {
  const graph = new Map();

  // Build adjacency list (source → list of targets)
  for (const edge of edges) {
    if (!graph.has(edge.source)) graph.set(edge.source, []);
    graph.get(edge.source).push(edge.target);
  }

  const visited = new Set();
  const pathIds: string[] = [];

  function dfs(currentId: string) {
    if (visited.has(currentId)) return false;
    visited.add(currentId);
    pathIds.push(currentId);

    if (currentId === endNodeId) return true;

    const neighbors = graph.get(currentId) || [];
    for (const neighbor of neighbors) {
      if (dfs(neighbor)) return true;
    }

    pathIds.pop(); // backtrack
    return false;
  }

  const found = dfs(startNodeId);
  if (!found) return null;

  const pathNodes: ReactFlowNode[] = pathIds
    .map(id => nodes.find(n => n.id === id))
    .filter((n): n is ReactFlowNode => n !== undefined);

  const pathEdges = [];
  for (let i = 0; i < pathIds.length - 1; i++) {
    const source = pathIds[i];
    const target = pathIds[i + 1];
    const edge = edges.find(e => e.source === source && e.target === target);
    if (edge) pathEdges.push(edge);
  }

  return {
    ids: pathIds,
    nodes: pathNodes,
    edges: pathEdges,
  };
}

export function useAutomation() {
  const context = useContext(AutomationContext);
  if (context === undefined) {
    throw new Error('useAutomation must be used within an AutomationProvider');
  }
  return context;
}
