import { useSidebar } from '@/components/ui/sidebar';
import { CompiledNodeConfig, useAutomation } from '@/contexts/automation-context';
import { cn } from '@/lib/utils';
import { Handle, Position, useReactFlow } from '@xyflow/react';
import { ChevronRight, Plus } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState, useCallback, useRef } from 'react';
import { NodeToolbar } from './node-toolbar/node-toolbar';
import { NodeWrapper } from './node-wrapper';
import { Tooltip } from '@/components/ui/tooltip';

import {
  createEdgeData,
  INITIAL_ACTION_NODE_DATA,
  CustomEdge,
} from '@/hooks/data-fetching/useAutomation';
import { ActionNodeContent } from './ActionNodeContent';
import { NODE_FAMILIES, NODE_TYPES } from '@/utilities/automation_constants';
import { useAutomationConfiguration } from '@/hooks/use-automation-configuration';

export function ActionNode({ id, data }: { id: string; data: any }) {
  const { theme } = useTheme();
  const { setOpen } = useSidebar();
  const { setActiveNodeFamily, activeNodeId, setCurrentNode, workflowConfig } = useAutomation();
  const { getIterableDataType } = useAutomationConfiguration();
  const { getNode, setEdges, setNodes, getEdges } = useReactFlow();
  const [compiledConfig, setCompiledConfig] = useState<CompiledNodeConfig>();
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasDescription, setHasDescription] = useState(false);
  const [inputPorts, setInputPorts] = useState<any[]>([]);
  const processedRef = useRef(false);
  const lastConfigRef = useRef<string>('');
  const timerRef = useRef<number | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const isHandler = data.isHandler;
  const isRouterType = data.component_type?.toLowerCase().includes('router');
  const isPromptType = data.component_type?.toLowerCase()?.includes('prompt');
  const isIterateType = data.component_type?.toLowerCase().includes('iterate');

  // Add state to track edge connection events
  const [connectionsUpdated, setConnectionsUpdated] = useState<number>(Date.now());

  const getNodeConfig = useCallback(() => {
    return workflowConfig?.config?.[id];
  }, [id, workflowConfig]);

  // Listen for edge connected events
  useEffect(() => {
    // Handler for the edgeConnected custom event
    const handleEdgeConnected = (event: CustomEvent) => {
      const { targetId, sourceId } = event.detail;

      // Check if this node is involved in the connection
      if (targetId === id || sourceId === id) {
        // Clear any existing timer
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }

        timerRef.current = window.setTimeout(() => {
          // Force the main effect to re-run by updating the timestamp
          setConnectionsUpdated(Date.now());

          timerRef.current = null;
        }, 100);
      }
    };

    // Add event listener
    document.addEventListener('edgeConnected', handleEdgeConnected as EventListener);

    // Clean up event listener on unmount
    return () => {
      document.removeEventListener('edgeConnected', handleEdgeConnected as EventListener);

      // Clear any pending timers
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [id, isRouterType]);

  // Effect to initialize the node's config and handle special node types
  useEffect(
    () => {
      const config = getNodeConfig();
      setCompiledConfig(config);

      const currentEdges = getEdges();
      const currentNodeEdges = currentEdges.filter(e => e.target === id || e.source === id);

      const nodeInputs = Array.isArray(data?.inputs) ? [...data.inputs] : [];
      setInputPorts(nodeInputs);

      // Handle router nodes
      if (isRouterType) {
        const currentNode = getNode(id);
        if (!currentNode || !config) return;

        // Extract paths from config for router nodes
        const pathsConfigForRouterNodes = config?.predefined_properties?.find(
          (prop: any) => prop.id === 'output_edges'
        );
        const paths = pathsConfigForRouterNodes?.extendable_component_properties || [];

        let pathNodeOutputType = 'none';

        const edgeDataTypeConfig = data?.predefined_properties?.find(
          (prop: any) => prop.id === 'output_edges' || prop.id === 'input_edges'
        );

        // Check for edge_data_type in multiple possible locations
        const edgeDataType =
          edgeDataTypeConfig?.edge_data_type ||
          (data as any)?.edge_data_type ||
          (config as any)?.edge_data_type;

        if (edgeDataType) {
          if (edgeDataType.includes('.')) {
            const [, inputId] = edgeDataType.split('.');

            // Make sure we have the node inputs available
            const inputs =
              nodeInputs.length > 0
                ? nodeInputs
                : Array.isArray(currentNode.data.inputs)
                ? currentNode.data.inputs
                : [];

            // Find the input port with this ID
            const inputPort = inputs.find((input: any) => input.id === inputId);

            // Check for a specific incoming edge connected to this input port
            // The targetHandle format is typically "${nodeId}-input-${inputId}"
            const relevantEdge = currentEdges.find(
              edge => edge.target === id && edge.data?.targetInputId === inputId
            );

            // If we find an edge with data, get source data type directly from it
            if (relevantEdge) {
              // First check if the edge has sourceDataType in its data
              if (relevantEdge.data && typeof relevantEdge.data.sourceDataType === 'string') {
                pathNodeOutputType = relevantEdge.data.sourceDataType;
              } else {
                // Fallback to finding the source node's output type
                const sourceNode = getNode(relevantEdge.source);
                if (
                  sourceNode &&
                  sourceNode.data &&
                  sourceNode.data.outputs &&
                  Array.isArray(sourceNode.data.outputs) &&
                  sourceNode.data.outputs.length > 0 &&
                  sourceNode.data.outputs[0]
                ) {
                  // Use the output data type from the connected source node
                  pathNodeOutputType = sourceNode.data.outputs[0].data_type || 'none';
                }
              }
            } else if (inputPort && inputPort.support_data_types) {
              // If no connected edge found, use the input port's supported data types
              pathNodeOutputType = Array.isArray(inputPort.support_data_types)
                ? inputPort.support_data_types[0]
                : inputPort.support_data_types;
            }
          } else {
            // Case 1: Direct type specification
            pathNodeOutputType = edgeDataType;
          }
        }

        // Create path nodes and their handlers only for new paths
        const newNodes = paths.flatMap((path: any, index: number) => {
          // Check if path node already exists with connections
          const pathNodeExists = currentNodeEdges.some(
            e => e.source === path.id || e.target === path.id
          );

          if (pathNodeExists) {
            // Update existing path node's output type
            const existingNode = getNode(path.id);
            if (existingNode) {
              // Get the current output type
              const existingOutputs = Array.isArray(existingNode.data?.outputs)
                ? existingNode.data.outputs
                : [];
              const existingOutputType =
                existingOutputs.length > 0 && existingOutputs[0]?.data_type
                  ? existingOutputs[0].data_type
                  : 'none';

              // Only update if the output type has changed
              if (existingOutputType !== pathNodeOutputType) {
                // Update the node with the new output type
                setNodes(nodes =>
                  nodes.map(node => {
                    if (node.id === path.id) {
                      return {
                        ...node,
                        data: {
                          ...node.data,
                          outputs: [
                            {
                              ...(existingOutputs.length > 0 ? existingOutputs[0] : {}),
                              id: 'path_output',
                              label: 'Path Output',
                              data_type: pathNodeOutputType,
                              tooltip: `Output from the '${
                                (currentNode.data?.component_name as any)?.default_value ||
                                'Conditional Router'
                              }' path`,
                            },
                          ],
                        },
                      };
                    }
                    return node;
                  })
                );
              }
            }
            return [];
          }

          // Create the path node with the determined output type
          const pathNode = {
            id: path.id,
            type: 'path',
            position: {
              x: currentNode.position.x + 300,
              y: currentNode.position.y + (index * 100 - (paths.length - 1) * 50),
            },
            data: {
              ...data,
              component_id: { value: path.id },
              component_type: NODE_TYPES.PATH,
              component_name: { default_value: path.name },
              outputs: [
                {
                  id: 'path_output',
                  label: 'Path Output',
                  data_type: pathNodeOutputType,
                  tooltip: `Output from the '${
                    (currentNode.data?.component_name as any)?.default_value || 'Conditional Router'
                  }' path`,
                },
              ],
            },
          };

          // Only create handler if path doesn't have outgoing edges
          const hasOutgoingEdges = currentNodeEdges.some(e => e.source === path.id);
          if (!hasOutgoingEdges) {
            const newHandlerId = `action-handler-${Math.random()}`;
            const handlerNode = {
              id: newHandlerId,
              type: 'action',
              position: {
                x: currentNode.position.x + 600,
                y: currentNode.position.y + (index * 100 - (paths.length - 1) * 50),
              },
              data: {
                ...INITIAL_ACTION_NODE_DATA,
                component_id: {
                  ...INITIAL_ACTION_NODE_DATA.component_id,
                  value: newHandlerId,
                },
              },
            };
            return [pathNode, handlerNode];
          }

          return [pathNode];
        });

        if (newNodes.length > 0) {
          setNodes(nodes => [...nodes, ...newNodes]);

          // Create edges only for new nodes
          const newEdges = paths
            .flatMap((path: any, index: number) => {
              const pathNode = newNodes[index * 2];
              const handlerNode = newNodes[index * 2 + 1];

              if (!pathNode) return [];

              const edges = [createEdgeData(id, pathNode.id)];
              if (handlerNode) {
                edges.push(createEdgeData(pathNode.id, handlerNode.id));
              }
              return edges;
            })
            .filter(Boolean); // Remove any empty arrays

          setEdges(eds => [...eds, ...newEdges]);
        }
      }

      // Handle iterate nodes
      if (isIterateType) {
        const currentNode = getNode(id);
        if (!currentNode) return;

        const loopNode = {
          ...currentNode,
          type: 'iterate',
          data: { ...currentNode.data, node_type: 'iterate' },
        };

        setNodes(nodes => [...nodes.map(node => (node.id === id ? loopNode : node))]);
      }

      // Check if config has changed - if so, reset the processedRef
      if (config) {
        const configString = JSON.stringify(config.predefined_properties);
        if (configString !== lastConfigRef.current) {
          processedRef.current = false;
          lastConfigRef.current = configString;
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      id,
      isRouterType,
      isIterateType,
      workflowConfig,
      getNodeConfig,
      getNode,
      setEdges,
      setNodes,
      getEdges,
      data?.inputs,
      connectionsUpdated,
    ]
  );

  // Separate effect to handle prompt connectors without causing re-render loops
  useEffect(() => {
    if (processedRef.current || !isPromptType) return;

    const config = getNodeConfig();
    if (!config) return;

    const parameterizedBrackets = config.predefined_properties?.find(
      (prop: any) => prop.id === 'parameterized_brackets'
    );

    const connectors = parameterizedBrackets?.extendable_component_properties || [];

    if (connectors.length > 0) {
      // Get the supported data types from config or node data

      const supportedDataTypes = (config as any)?.supported_edges_data_types ||
        data?.predefined_properties?.find((prop: any) => prop.id === 'parameterized_brackets')
          ?.supported_edges_data_types || ['message'];

      // Create prompt input ports in the standard format
      const promptPorts = connectors.map((connector: any) => ({
        id: connector.id,
        label: connector.name,
        support_data_types: supportedDataTypes,
        tooltip: `Input for ${connector.name} prompt variable`,
        isPromptConnector: true,
      }));

      // Get current node to ensure we have the latest inputs
      const currentNode = getNode(id);
      if (!currentNode) return;

      // Get all existing inputs from the node
      const existingInputs = Array.isArray(currentNode.data.inputs)
        ? [...currentNode.data.inputs]
        : [];

      // Filter out old prompt connectors to avoid duplicates
      const nonPromptInputs = existingInputs.filter((input: any) => !input.isPromptConnector);

      // Combine existing non-prompt inputs with new prompt connectors
      const updatedInputs = [...nonPromptInputs, ...promptPorts];

      // Only update if we have connectors to add
      if (promptPorts.length > 0) {
        // Update the node with the new combined inputs
        setNodes(nodes =>
          nodes.map(node => {
            if (node.id === id) {
              return {
                ...node,
                data: {
                  ...node.data,
                  inputs: updatedInputs,
                },
              };
            }
            return node;
          })
        );

        // Also update our local state for rendering
        setInputPorts(updatedInputs);
      }

      // Mark this node as processed for the current config
      processedRef.current = true;
    }
  }, [id, isPromptType, getNodeConfig, data, getNode, setNodes]);

  const handleDelete = () => {};

  const handleRename = () => {
    setIsRenaming(true);
  };

  const handleNameSave = (newName: string) => {
    // Update the node data directly
    data.component_name = {
      ...data.component_name,
      default_value: newName,
    };

    // Set the current node with updated data to refresh UI
    setCurrentNode({
      ...data,
      component_name: {
        ...data.component_name,
        default_value: newName,
      },
    });

    setIsRenaming(false);
  };

  const handleNameCancel = () => {
    setIsRenaming(false);
  };

  const getConnectorCount = () => {
    return inputPorts.length || 0;
  };

  const calculateNodeHeight = (connectorCount: number, hasDescription: boolean) => {
    const isPromptType =
      data.component_type?.toLowerCase()?.includes(NODE_TYPES.PROMPT) ||
      data.component_type?.toLowerCase()?.includes(NODE_TYPES.TEXT);

    if (!hasDescription) return 80;
    if (!isPromptType) return 40;
    if (connectorCount === 1) return 40;
    const baseHeight = 70;
    const additionalHeightPerConnector = isPromptType ? 35 : 25;
    const minConnectorSpace = connectorCount * additionalHeightPerConnector;
    return Math.max(baseHeight, minConnectorSpace + 45);
  };

  const nodeHeight = calculateNodeHeight(getConnectorCount(), hasDescription);

  if (isHandler) {
    return (
      <NodeWrapper nodeId={id} isHandler={data.isHandler}>
        <div className="group relative bg-a">
          {!data.isHandler && (
            <NodeToolbar
              nodeType={data.component_family}
              onDelete={handleDelete}
              nodeId={id}
              componentType={data.component_type}
              activeNodeId={activeNodeId || undefined}
            />
          )}
          <Handle
            type="target"
            position={Position.Left}
            className={`${
              data.isHandler
                ? '!w-3 !h-3 !rounded-sm !bg-transparent !border-transparent'
                : '!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !flex !items-center !justify-center'
            }`}
          >
            <ChevronRight
              className={`${data.isHandler ? 'text-transparent' : 'text-gray-500'} w-3 h-3`}
            />
          </Handle>

          <div
            className={cn(
              'w-6 h-6 rounded-[4px] cursor-pointer',
              'bg-white border border-gray-400',
              'flex items-center justify-center',
              'hover:border-[0px] hover:border-transparent hover:bg-gradient-to-r hover:from-automation-node-border-from hover:to-automation-node-border-to hover:p-[1.5px]'
            )}
            onClick={e => {
              e.stopPropagation();

              // For handlers, find the incoming edge to determine compatible components
              if (data.isHandler) {
                const edges = getEdges();
                const incomingEdge = edges.find(e => e.target === id) as CustomEdge;
                let sourceId = null;
                let sourceOutputTypes = null;

                if (incomingEdge?.source) {
                  sourceId = incomingEdge.source;
                  // Get source node from the flow
                  const sourceNode = getNode(sourceId);

                  // Extract output types from source node
                  if (
                    typeof sourceNode?.data?.component_type === 'string' &&
                    sourceNode?.data?.component_type?.toLowerCase()?.includes(NODE_TYPES.ITERATE) &&
                    !incomingEdge?.isIterateOutput
                  ) {
                    sourceOutputTypes = getIterableDataType(sourceNode.data, sourceId);
                  } else if (
                    sourceNode?.data?.outputs &&
                    Array.isArray(sourceNode.data.outputs) &&
                    sourceNode.data.outputs.length > 0
                  ) {
                    const sourceOutputType = sourceNode.data.outputs[0].data_type;
                    sourceOutputTypes = Array.isArray(sourceOutputType)
                      ? sourceOutputType
                      : [sourceOutputType];
                  }

                  // Dispatch custom event for handler node click
                  const event = new CustomEvent('handlerNodeClick', {
                    detail: {
                      handlerId: id,
                      sourceId,
                      sourceOutputTypes,
                    },
                  });
                  document.dispatchEvent(event);
                }
                setOpen(true);
              }

              setActiveNodeFamily(NODE_FAMILIES.ACTION);
              setCurrentNode(data);
            }}
          >
            <div
              className={cn(
                'w-full h-full rounded-[3px] bg-background flex items-center justify-center',
                activeNodeId === id && 'bg-gray-200'
              )}
            >
              <Plus
                className={cn(
                  'w-4 h-4',
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-400',
                  activeNodeId === id ? (theme === 'dark' ? 'text-text' : 'text-gray-400') : ''
                )}
              />
            </div>
          </div>
        </div>
      </NodeWrapper>
    );
  }

  // Find the output data type
  const outputs = data?.outputs || [];
  const outputTypes =
    outputs.length > 0 && outputs[0]?.data_type
      ? Array.isArray(outputs[0].data_type)
        ? outputs[0].data_type
        : [outputs[0].data_type]
      : ['none'];

  const outputTooltip = (
    <div className="p-2">
      <p className="text-sm flex items-center flex-wrap gap-1">
        Output type:
        {outputTypes.map((type: string, index: number) => (
          <span
            key={index}
            className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 py-0.5 px-2 rounded text-xs"
          >
            {type}
          </span>
        ))}
      </p>
      <p className="text-xs mt-2">Drag to connect compatible inputs</p>
    </div>
  );

  return (
    <div className="group relative">
      <NodeToolbar
        nodeType={data.component_family}
        onDelete={handleDelete}
        nodeId={id}
        componentType={data.component_type}
        onExpand={() => setIsExpanded(!isExpanded)}
        onRename={handleRename}
        isExpanded={isExpanded}
        activeNodeId={activeNodeId || undefined}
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
          minHeight: `${
            inputPorts.length > 1
              ? Math.max(80, 30 + inputPorts.length * (isPromptType ? 35 : 25))
              : nodeHeight
          }px`,
        }}
        onClick={e => {
          e.stopPropagation();
          if (data.isHandler) {
            setOpen(true);
          }
          setActiveNodeFamily(NODE_FAMILIES.ACTION);
          setCurrentNode(data);
        }}
      >
        <ActionNodeContent
          id={id}
          data={data}
          theme={theme || ''}
          compiledConfig={compiledConfig}
          isRenaming={isRenaming}
          handleNameSave={handleNameSave}
          handleNameCancel={handleNameCancel}
          setHasDescription={setHasDescription}
          nodeHeight={nodeHeight}
          inputPorts={inputPorts}
        />
      </div>
      {!data.isHandler && (
        <Tooltip message={outputTooltip} side="right" className="z-[9999999]">
          <Handle
            type="source"
            position={Position.Right}
            className="!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !z-[5]"
          />
        </Tooltip>
      )}
    </div>
  );
}
