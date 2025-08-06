import { useState } from 'react';
import { useAutomation } from '@/contexts/automation-context';
import { useReactFlow } from '@xyflow/react';
import { CompiledNodeConfig } from '@/contexts/automation-context';
import { CustomEdge } from '@/hooks/data-fetching/useAutomation';

interface NodeValidationState {
  isValid: boolean;
  errors: string[];
}

export function useAutomationConfiguration() {
  const { nodeValidationStates, updateNodeValidation, updateWorkflowConfig, workflowConfig } =
    useAutomation();
  const { getNodes, getEdges, getNode } = useReactFlow();
  const [nodeConfigurations, setNodeConfigurations] = useState<Record<string, any>>({});
  // Flag to prevent infinite recursion
  const [isTraversing, setIsTraversing] = useState(false);

  const compileConfiguration = (nodeData: any, currentValues: any) => {
    const type = nodeData?.component_type?.toLowerCase();

    if (type === 'trigger') {
      // For trigger nodes, extract all schedule-related properties from currentValues
      const properties = [];

      // Add schedule property
      if (currentValues.schedule) {
        properties.push({
          id: 'schedule',
          value: currentValues.schedule,
        });
      }

      // Add schedule_type property
      if (currentValues.schedule_type) {
        properties.push({
          id: 'schedule_type',
          value: currentValues.schedule_type,
        });
      }

      // Add minute property if exists
      if (currentValues.minute) {
        properties.push({
          id: 'minute',
          value: currentValues.minute,
        });
      }

      // Add time property if exists
      if (currentValues.time) {
        properties.push({
          id: 'time',
          value: currentValues.time,
        });
      }

      // Add day_of_week property if exists
      if (currentValues.day_of_week) {
        properties.push({
          id: 'day_of_week',
          value: currentValues.day_of_week,
        });
      }

      // Add day_of_month property if exists
      if (currentValues.day_of_month) {
        properties.push({
          id: 'day_of_month',
          value: currentValues.day_of_month,
        });
      }

      // Add timezone property (default to UTC if not provided)
      properties.push({
        id: 'timezone',
        value: currentValues.timezone || 'UTC',
      });

      return {
        predefined_properties: properties,
      };
    }

    if (type === 'conditional router' || type === 'ai-router') {
      return {
        predefined_properties: [
          {
            id: 'output_edges',
            extendable_component_properties: currentValues.paths?.map((path: any) => ({
              id: path.input_edge_id,
              name: path.name,
              input_edge_condition: path.conditions.input_edge_condition,
              input_edge_value: path.conditions.input_edge_value,
            })),
          },
        ],
      };
    }

    if (type === 'ai prompt' || type === 'static prompt') {
      return {
        predefined_properties: nodeData.predefined_properties.map((prop: any) => {
          if (prop.id === 'parameterized_brackets') {
            return {
              id: prop.id,
              prompt: currentValues[prop.id]?.[0]?.prompt,
              extendable_component_properties: (currentValues[prop.id] || []).map((val: any) => {
                return {
                  id: val.id,
                  name: val.name,
                  value: val.value,
                  prompt: val.prompt,
                };
              }),
            };
          }
          return {
            id: prop.id,
            value: currentValues[prop.id],
          };
        }),
      };
    }

    if (type === 'iterate') {
      return {
        predefined_properties: [],
      };
    }

    return {
      predefined_properties: nodeData?.predefined_properties?.map((prop: any) => ({
        id: prop.id,
        value: currentValues[prop.id],
      })),
    };
  };

  // New function to reverse compile configuration
  const reverseCompileConfiguration = (nodeData: any, compiledConfig: any) => {
    if (!compiledConfig?.predefined_properties) {
      return {};
    }

    const type = nodeData?.component_type?.toLowerCase();
    const initialValues: { [key: string]: any } = {};

    // First set default values from node definition
    nodeData?.predefined_properties?.forEach((prop: any) => {
      initialValues[prop.id] = prop.default_value ?? '';
    });

    // Handle specific node types
    if (type === 'trigger') {
      // Handle triggers - find the schedule value specifically
      const scheduleProp = compiledConfig.predefined_properties.find(
        (prop: any) => prop.id === 'schedule'
      );
      if (scheduleProp) {
        initialValues.schedule = scheduleProp.value;
      }

      // Extract schedule type
      const scheduleTypeProp = compiledConfig.predefined_properties.find(
        (prop: any) => prop.id === 'schedule_type'
      );
      if (scheduleTypeProp) {
        initialValues.schedule_type = scheduleTypeProp.value;
      }

      // Extract minute
      const minuteProp = compiledConfig.predefined_properties.find(
        (prop: any) => prop.id === 'minute'
      );
      if (minuteProp) {
        initialValues.minute = minuteProp.value;
      }

      // Extract time
      const timeProp = compiledConfig.predefined_properties.find((prop: any) => prop.id === 'time');
      if (timeProp) {
        initialValues.time = timeProp.value;
      }

      // Extract day_of_week
      const dayOfWeekProp = compiledConfig.predefined_properties.find(
        (prop: any) => prop.id === 'day_of_week'
      );
      if (dayOfWeekProp) {
        initialValues.day_of_week = dayOfWeekProp.value;
      }

      // Extract day_of_month
      const dayOfMonthProp = compiledConfig.predefined_properties.find(
        (prop: any) => prop.id === 'day_of_month'
      );
      if (dayOfMonthProp) {
        initialValues.day_of_month = dayOfMonthProp.value;
      }

      // Look for timezone value
      const timezoneProp = compiledConfig.predefined_properties.find(
        (prop: any) => prop.id === 'timezone'
      );
      if (timezoneProp) {
        initialValues.timezone = timezoneProp.value;
      } else {
        initialValues.timezone = 'UTC'; // Default timezone
      }

      // Handle any other properties
      compiledConfig.predefined_properties.forEach((prop: any) => {
        if (
          prop.id !== 'schedule' &&
          prop.id !== 'schedule_type' &&
          prop.id !== 'minute' &&
          prop.id !== 'time' &&
          prop.id !== 'day_of_week' &&
          prop.id !== 'day_of_month' &&
          prop.id !== 'timezone' &&
          prop.value !== undefined
        ) {
          initialValues[prop.id] = prop.value;
        }
      });
    } else if (type === 'conditional router' || type === 'ai-router') {
      // Handle routers - extract paths from output_edges
      const outputEdgesProp = compiledConfig.predefined_properties.find(
        (prop: any) => prop.id === 'output_edges'
      );

      if (outputEdgesProp?.extendable_component_properties) {
        initialValues.paths = outputEdgesProp.extendable_component_properties.map((prop: any) => ({
          input_edge_id: prop.id,
          name: prop.name,
          conditions: {
            input_edge_condition: prop.input_edge_condition,
            input_edge_value: prop.input_edge_value,
          },
          isValid: true,
        }));
      }
    } else if (type === 'ai prompt' || type === 'static prompt') {
      // Handle prompt nodes
      compiledConfig.predefined_properties.forEach((prop: any) => {
        if (prop.id === 'parameterized_brackets' && prop.extendable_component_properties) {
          initialValues[prop.id] = prop.extendable_component_properties.map((extProp: any) => ({
            id: extProp.id,
            name: extProp.name,
            value: extProp.value,
            prompt: extProp.prompt || prop.prompt,
            isValid: true,
          }));
        } else if (prop.value !== undefined) {
          initialValues[prop.id] = prop.value;
        }
      });
    } else {
      // Handle standard nodes
      compiledConfig.predefined_properties.forEach((prop: any) => {
        // Special handling for properties with extendable_component_properties
        if (prop.extendable_component_properties) {
          initialValues[prop.id] = prop.extendable_component_properties;
        } else if (prop.value !== undefined) {
          initialValues[prop.id] = prop.value;
        }
      });
    }

    return initialValues;
  };

  const validateNodeConnections = (nodeId: string, nodeData: any): NodeValidationState => {
    const nodes = getNodes();
    const edges = getEdges();
    const errors: string[] = [];

    // Get all incoming edges to this node
    const incomingEdges = edges.filter(edge => edge.target === nodeId);

    // Check each incoming connection
    incomingEdges.forEach(edge => {
      const sourceNode = nodes.find(node => node.id === edge.source);
      if (!sourceNode?.data) return;

      // Get the output types from source node
      const sourceOutputs = Array.isArray(sourceNode.data.outputs)
        ? sourceNode.data.outputs.map((output: any) => output.data_type).flat()
        : [];
      if (!sourceOutputs) return;

      // Get the supported input types for this node
      const supportedInputs = Array.isArray(nodeData.inputs)
        ? nodeData.inputs.map((input: any) => input.support_data_types).flat()
        : [];
      if (!supportedInputs) return;

      // Check if any output type is supported as input
      const hasCompatibleTypes = sourceOutputs.some((outputType: string) =>
        supportedInputs.includes(outputType)
      );

      if (!hasCompatibleTypes) {
        errors.push(
          `Invalid connection from ${sourceNode.data?.component_type || 'node'}: ` +
            `Output types [${sourceOutputs.join(', ')}] are not compatible with ` +
            `input types [${supportedInputs.join(', ')}]`
        );
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
    };
  };

  const validateConfiguration = (nodeData: any, compiledConfig: any) => {
    const type = nodeData?.component_type?.toLowerCase();

    // For trigger nodes, we mainly check if the schedule exists
    if (type === 'trigger') {
      return compiledConfig.predefined_properties?.some(
        (prop: any) => prop.id === 'schedule' && prop.value
      );
    }

    // For conditional router, check if at least 2 paths exist and are properly defined
    if (type === 'conditional router') {
      const paths = compiledConfig.predefined_properties?.find(
        (prop: any) => prop.id === 'output_edges'
      )?.extendable_component_properties;

      return (
        paths?.length >= 2 &&
        paths?.every(
          (path: any) => path.name && path.input_edge_condition && path.input_edge_value && path.id
        )
      );
    }

    // For AI router, check if at least 1 path exists and is properly defined
    if (type === 'ai-router') {
      const edges = compiledConfig.predefined_properties?.find(
        (prop: any) => prop.id === 'output_edges'
      )?.extendable_component_properties;

      return (
        edges?.length >= 1 &&
        edges?.every(
          (edge: any) => edge.id && edge.name && edge.input_edge_condition && edge.input_edge_value
        )
      );
    }

    // For AI prompt or static prompt
    if (type === 'ai prompt' || type === 'static prompt') {
      return compiledConfig.predefined_properties?.every((compiledProp: any) => {
        if (compiledProp.id === 'parameterized_brackets') {
          const connectors = compiledProp.extendable_component_properties || [];
          return (
            connectors.length > 0 &&
            connectors.every(
              (connector: any) =>
                connector.id && connector.name && connector.value && connector.prompt
            )
          );
        }

        // Check if this property is in the required properties of nodeData
        const matchingNodeDataProp = nodeData.predefined_properties?.find(
          (nodeProp: any) => nodeProp.id === compiledProp.id
        );

        // If the original property is required, check if it has a value
        const isRequired = matchingNodeDataProp?.is_required === true;

        if (isRequired) {
          return (
            compiledProp.value !== undefined &&
            compiledProp.value !== null &&
            compiledProp.value !== ''
          );
        }

        return true;
      });
    }

    if (type === 'iterate') {
      return true;
    }

    // For other node types, find required props from nodeData and check if they have values in compiledConfig
    const requiredProps =
      (nodeData?.predefined_properties || [])
        ?.filter((prop: any) => prop.is_required === true)
        ?.map((prop: any) => prop.id) || [];

    if (requiredProps.length === 0) {
      // If no required props, consider it valid
      return true;
    }

    const hasAllRequiredFields = requiredProps.every((propId: string) =>
      compiledConfig.predefined_properties?.some(
        (prop: any) =>
          prop.id === propId && prop.value !== undefined && prop.value !== null && prop.value !== ''
      )
    );

    return hasAllRequiredFields;
  };

  const updateIterativeNodeConfig = (nodeId: string, compiledConfig: any) => {
    const incomingEdges = getEdges().filter(edge => edge.target === nodeId);
    const sourceNodes = getNodes().filter(node =>
      incomingEdges.some(edge => edge.source === node.id)
    );
    if (sourceNodes.length > 0) {
      //filter the sourceNodes that are iterate nodes
      const iterateNode = sourceNodes.find(node =>
        (node.data as any)?.component_type?.toLowerCase().includes('iterate')
      );
      const incomingEdge: CustomEdge | any = incomingEdges.find(
        edge => edge.source === iterateNode?.id
      );

      if (iterateNode) {
        //add a new property as isIterative to the compiledConfig
        if (!incomingEdge?.isIterateOutput) {
          compiledConfig = {
            ...compiledConfig,
            component_id: nodeId,
            isIterative: true,
            iterate_node_id: iterateNode.id,
          };
        }
      }
      //else if the source node has isIterative true,
      else {
        sourceNodes?.forEach(sourceNode => {
          const existingConfig = workflowConfig?.config?.[sourceNode?.id];
          const incomingEdge: CustomEdge | any = incomingEdges.find(
            edge => edge.source === sourceNode?.id
          );

          if (existingConfig?.isIterative && !incomingEdge?.isIterateOutput) {
            compiledConfig = {
              ...compiledConfig,
              isIterative: true,
              iterate_node_id: (existingConfig as any).iterate_node_id,
            };
          }
        });
      }
    }
    return compiledConfig;
  };

  const updateNodeConfiguration = (nodeId: string, config: any) => {
    // Existing validation logic
    const nodeData = config.nodeData;
    const compiledProperties = compileConfiguration(nodeData, config.values);
    const isValid = validateConfiguration(nodeData, compiledProperties);
    const node = getNodes().find(node => node.id === nodeId);

    setNodeConfigurations(prev => ({
      ...prev,
      [nodeId]: config,
    }));

    const componentName =
      config.values?.name ||
      (node?.data as any)?.component_name?.default_value ||
      (nodeData as any)?.component_name?.default_value ||
      'Unnamed Component';

    // Create compiled config without inputs/outputs (will be set by traverseAndUpdateNodeConnections)
    let compiledConfig: CompiledNodeConfig = {
      component_type: nodeData?.component_type || '',
      component_name: componentName,
      component_id: nodeId,
      position: {
        x: node?.position.x ?? 100,
        y: node?.position.y ?? 100,
      },
      inputs: [],
      outputs: [],
      predefined_properties: compiledProperties.predefined_properties || [],
    };

    //evaluate the source node of the current node
    const incomingEdges = getEdges().filter(edge => edge.target === nodeId);
    const sourceNodes = getNodes().filter(node =>
      incomingEdges.some(edge => edge.source === node.id)
    );
    if (sourceNodes.length > 0) {
      //filter the sourceNodes that are iterate nodes
      const iterateNode = sourceNodes.find(node =>
        (node.data as any)?.component_type?.toLowerCase().includes('iterate')
      );
      const incomingEdge: CustomEdge | any = incomingEdges.find(
        edge => edge.source === iterateNode?.id
      );

      if (iterateNode) {
        //add a new property as isIterative to the compiledConfig
        if (!incomingEdge?.isIterateOutput) {
          compiledConfig = {
            ...compiledConfig,
            isIterative: true,
            iterate_node_id: iterateNode.id,
          };
        }
      }
      //else if the source node has isIterative true,
      else {
        sourceNodes?.forEach(sourceNode => {
          const existingConfig = workflowConfig?.config?.[sourceNode?.id];
          const incomingEdge: CustomEdge | any = incomingEdges.find(
            edge => edge.source === sourceNode?.id
          );

          if (existingConfig?.isIterative && !incomingEdge?.isIterateOutput) {
            compiledConfig = {
              ...compiledConfig,
              isIterative: true,
              iterate_node_id: (existingConfig as any).iterate_node_id,
            };
          }
        });
      }
    }

    // Update compiled config in context
    updateNodeValidation(nodeId, isValid);
    const updatedConfig = updateIterativeNodeConfig(nodeId, compiledConfig);
    updateWorkflowConfig(nodeId, updatedConfig);

    if (!isTraversing) {
      traverseAndUpdateNodeConnections(updatedConfig);
    }

    return compileConfiguration(nodeData, config.values);
  };

  const traverseAndUpdateNodeConnections = (currentConfig?: any, nodeToDelete?: string) => {
    if (isTraversing) return;

    setIsTraversing(true);

    try {
      const nodes = getNodes();
      const edges = getEdges();

      nodes.forEach(node => {
        const nodeId = node.id;
        if (!node?.data) return;
        if (node?.data?.isHandler) return;
        if (nodeToDelete && nodeId === nodeToDelete) return;

        const nodeData = node.data;
        const nodeComponentType =
          typeof nodeData.component_type === 'string' ? nodeData.component_type.toLowerCase() : '';
        const isRouter = nodeComponentType?.includes('router');
        const isIterate = nodeComponentType?.includes('iterate');

        const incomingEdges = edges.filter(
          edge => edge.target === nodeId && edge.source !== nodeToDelete
        );
        const inputsMap = new Map<
          string,
          {
            id: string;
            input_component_id: string;
            input_component_type: string;
            input_edge_id: string;
          }
        >();

        const modifiedConfig = updateIterativeNodeConfig(nodeId, currentConfig);

        // Group inputs by their ID to handle multiple edges per input
        if (Array.isArray(nodeData.inputs)) {
          nodeData.inputs.forEach((input: any) => {
            // Look for edges to this input
            const targetHandle = `${nodeId}-input-${input.id}`;
            const connectedEdges = incomingEdges.filter(
              e => e.targetHandle === targetHandle || e.data?.targetInputId === input.id
            );

            // Process each connected edge for this input
            connectedEdges.forEach(edge => {
              const inputNode = nodes.find(n => n.id === edge.source);
              if (!inputNode) return;

              // Add this connection to the inputs map
              inputsMap.set(`${input.id}-${edge.id}`, {
                id: input.id,
                input_component_id: edge.source,
                input_component_type: inputNode?.data?.component_type?.toString() || 'END',
                input_edge_id: edge.id,
              });
            });
          });
        }

        const formattedInputs = Array.from(inputsMap.values());

        // Handle outputs differently based on node type
        const outgoingEdges = edges.filter(
          edge => edge.source === nodeId && edge.target !== nodeToDelete
        );
        const outputsMap = new Map<
          string,
          {
            id: string;
            output_component_id: string;
            output_component_type: string;
            output_edge_id: string;
            path_node_id?: string;
            router_to_path_edge_id?: string;
          }
        >();

        if (isRouter) {
          // identify all path nodes connected to this router
          const pathNodes = nodes.filter(n => {
            return (
              outgoingEdges.some(e => e.target === n.id) &&
              (n.data?.component_type === 'path' ||
                n.type === 'path' ||
                (nodeComponentType?.includes('router') && !n.data?.isHandler))
            );
          });

          pathNodes.forEach(pathNode => {
            const pathNodeId = pathNode.id;
            const pathOutgoingEdges = edges.filter(e => e.source === pathNodeId);

            const routerToPathEdge = edges.find(
              e => e.source === nodeId && e.target === pathNodeId
            );
            if (!routerToPathEdge) {
              console.warn(`No edge found from router ${nodeId} to path node ${pathNodeId}`);
              return;
            }

            if (nodeComponentType?.includes('router') && pathOutgoingEdges.length === 0) {
              if (!Array.isArray(nodeData.outputs) || nodeData.outputs.length === 0) {
                const syntheticOutputId = pathNodeId;
                const key = `${syntheticOutputId}-direct-${routerToPathEdge.id}`;

                outputsMap.set(key, {
                  id: syntheticOutputId,
                  output_component_id: pathNodeId,
                  output_component_type: pathNode?.data?.isHandler
                    ? 'END'
                    : pathNode?.data?.component_type?.toString() || 'END',
                  output_edge_id: routerToPathEdge.id,
                  path_node_id: pathNodeId,
                });
              } else {
                nodeData.outputs.forEach((output: any) => {
                  const key = `${output.id}-direct-${routerToPathEdge.id}`;

                  outputsMap.set(key, {
                    id: output.id,
                    output_component_id: pathNodeId,
                    output_component_type: pathNode?.data?.isHandler
                      ? 'END'
                      : pathNode?.data?.component_type?.toString() || 'END',
                    output_edge_id: routerToPathEdge.id,
                    path_node_id: pathNodeId,
                  });
                });
              }
            } else {
              pathOutgoingEdges.forEach(pathEdge => {
                const targetNode = nodes.find(n => n.id === pathEdge.target);

                if (!targetNode) return;

                if (!Array.isArray(nodeData.outputs) || nodeData.outputs.length === 0) {
                  // Create a synthetic output for the router
                  const syntheticOutputId = pathNodeId;

                  // Create a unique key for this path connection
                  const key = `${syntheticOutputId}-${pathNodeId}-${pathEdge.id}`;

                  // Add this connection to outputs
                  outputsMap.set(key, {
                    id: syntheticOutputId,
                    output_component_id: pathEdge.target,
                    output_component_type: targetNode?.data?.isHandler
                      ? 'END'
                      : targetNode?.data?.component_type?.toString() || 'END',
                    output_edge_id: pathEdge.id,
                    // Include path information so it can be tracked
                    path_node_id: pathNodeId,
                    router_to_path_edge_id: routerToPathEdge.id,
                  });
                } else {
                  // For each output in the original router node
                  nodeData.outputs.forEach((output: any) => {
                    // Create a unique key that includes the path node
                    const key = `${output.id}-${pathNodeId}-${pathEdge.id}`;

                    // Create an output entry for this path's connection
                    outputsMap.set(key, {
                      id: output.id,
                      output_component_id: pathEdge.target,
                      output_component_type: targetNode?.data?.isHandler
                        ? 'END'
                        : targetNode?.data?.component_type?.toString() || 'END',
                      output_edge_id: pathEdge.id,
                      // Include path information so it can be tracked
                      path_node_id: pathNodeId,
                      router_to_path_edge_id: routerToPathEdge.id,
                    });
                  });
                }
              });
            }
          });
        } else {
          // Standard output handling for non-router nodes
          if (Array.isArray(nodeData.outputs)) {
            nodeData.outputs.forEach((output: any) => {
              // Look for edges from this output
              const sourceHandle = `${nodeId}-output-${output.id}`;
              const connectedEdges = outgoingEdges.filter(
                e =>
                  e.sourceHandle === sourceHandle ||
                  (!e.sourceHandle &&
                    output.id ===
                      (nodeData.outputs &&
                      Array.isArray(nodeData.outputs) &&
                      nodeData.outputs.length > 0
                        ? nodeData.outputs[0]?.id
                        : undefined))
              );

              // Process each connected edge for this output
              connectedEdges.forEach(edge => {
                const targetNode = nodes.find(n => n.id === edge.target);
                const sourceNode = nodes.find(n => n.id === edge.source);

                if (!sourceNode) return;
                const sourceNodeConfig = workflowConfig?.config?.[sourceNode?.id];

                let configToEvaluate = sourceNodeConfig || currentConfig;

                if (
                  !modifiedConfig?.component_id ||
                  (modifiedConfig?.component_id &&
                    modifiedConfig?.component_id === configToEvaluate?.component_id)
                ) {
                  configToEvaluate = { ...configToEvaluate, ...modifiedConfig };
                }
                if (!targetNode) return;
                // Add this connection to the outputs map
                outputsMap.set(`${output.id}-${edge.id}`, {
                  id: output.id,
                  output_component_id: (targetNode?.data?.isHandler
                    ? configToEvaluate?.isIterative
                      ? (configToEvaluate?.iterate_node_id as string) || edge.target
                      : edge.target
                    : edge.target) as string,
                  output_component_type: targetNode?.data?.isHandler
                    ? configToEvaluate?.isIterative
                      ? 'Iterate'
                      : 'END'
                    : targetNode?.data?.component_type?.toString() || 'END',
                  output_edge_id: edge.id,
                });
              });
            });
          }
        }

        const formattedOutputs = Array.from(outputsMap.values()) as Array<{
          id: string;
          output_component_id: string;
          output_component_type: string;
          output_edge_id: string;
          path_node_id?: string;
          router_to_path_edge_id?: string;
        }>;

        //if formattedOutputs is an empty array, add a default output
        if (formattedOutputs.length === 0) {
          formattedOutputs.push({
            id: 'default',
            output_component_id: 'END',
            output_component_type: 'END',
            output_edge_id: 'END',
          });
        }

        const existingConfig =
          currentConfig?.component_id === nodeId
            ? currentConfig
            : workflowConfig?.config?.[nodeId] || workflowConfig?.triggers?.[nodeId];

        if (existingConfig) {
          const updatedConfig = updateIterativeNodeConfig(nodeId, {
            ...existingConfig,
            inputs: formattedInputs,
            outputs: formattedOutputs,
          });

          // Add iterable_instances for iterate nodes
          if (isIterate) {
            // Get regular output edges (non-iterate output edges)

            let regularOutputEdges = edges.filter(
              (edge: CustomEdge) =>
                edge.source === nodeId &&
                !edge?.isIterateOutput &&
                edge.type !== 'loop' &&
                !nodes?.find(n => n.id === edge.target)?.data?.isHandler
            );

            if (nodeToDelete) {
              regularOutputEdges = regularOutputEdges.filter(
                edge => edge.source !== nodeToDelete && edge.target !== nodeToDelete
              );
            }

            // Get iterate output edges
            let iterateOutputEdges = edges.filter(
              (edge: CustomEdge) => edge.source === nodeId && edge?.isIterateOutput
            );

            if (nodeToDelete) {
              iterateOutputEdges = iterateOutputEdges.filter(
                edge => edge.source !== nodeToDelete && edge.target !== nodeToDelete
              );
            }

            // Set iterable_instances based on regular output edges
            const iterableInstances = regularOutputEdges.map(edge => {
              const targetNode = nodes.find(n => n.id === edge.target);
              return {
                id: 'start_node',
                component_id: edge.target,
                component_type: targetNode?.data?.isHandler
                  ? 'END'
                  : targetNode?.data?.component_type?.toString() || 'END',
              };
            });

            // Set outputs based on iterate output edges
            const iterateOutputs = iterateOutputEdges.map(edge => {
              if (edge.type !== 'loop') {
                const targetNode = nodes.find(n => n.id === edge.target);
                return {
                  id:
                    Array.isArray(node?.data?.outputs) && node.data.outputs.length > 0
                      ? node.data.outputs[0].id
                      : 'default',
                  output_component_id: edge.target,
                  output_component_type: targetNode?.data?.isHandler
                    ? 'END'
                    : targetNode?.data?.component_type?.toString() || 'END',
                  output_edge_id: edge.id,
                };
              }
            });

            updatedConfig.iterable_instances = iterableInstances;
            updatedConfig.outputs = iterateOutputs;
          }

          updateWorkflowConfig(nodeId, updatedConfig);
        }
      });
    } finally {
      // Always reset traversing flag when done
      setIsTraversing(false);
    }
  };

  const deleteNodeConfiguration = (nodeId: string) => {
    // Remove from local configurations state
    setNodeConfigurations(prev => {
      const updated = { ...prev };
      delete updated[nodeId];
      return updated;
    });

    // Delete node validation state
    updateNodeValidation(nodeId, false);
    if (!isTraversing) {
      traverseAndUpdateNodeConnections(null, nodeId);
    }
    // Remove from workflow configuration
    updateWorkflowConfig(nodeId, null);
  };

  const getNodeValidationState = (nodeId: string) => {
    return nodeValidationStates[nodeId] ?? false;
  };

  const getCompiledNodeConfiguration = (nodeId: string) => {
    const config = nodeConfigurations[nodeId];
    if (!config) return null;
    return compileConfiguration(config.nodeData, config.values);
  };

  const updateNodeName = (nodeId: string, newName: string) => {
    const currentConfig = workflowConfig?.config?.[nodeId] || workflowConfig?.triggers?.[nodeId];
    if (!currentConfig) return;

    const node = getNodes().find(node => node.id === nodeId);
    if (!node || !node.data) return;

    const nodeConfig = nodeConfigurations[nodeId];

    const updatedConfig = {
      ...currentConfig,
      component_name: newName,
    };
    const isValid = validateConfiguration(currentConfig, updatedConfig);
    updateNodeValidation(nodeId, isValid);

    if (!isTraversing) {
      traverseAndUpdateNodeConnections();
    }
    updateWorkflowConfig(nodeId, updatedConfig);

    if (nodeConfig) {
      const updatedLocalConfig = {
        ...nodeConfig,
        values: {
          ...nodeConfig.values,
          name: newName,
        },
      };

      setNodeConfigurations(prev => ({
        ...prev,
        [nodeId]: updatedLocalConfig,
      }));
    }
    return updatedConfig;
  };

  const getIterableDataType = (nodeData: any, id: string) => {
    const iterableInstance = nodeData?.iterable_instance || [];
    const iterableConfig = iterableInstance.find((item: any) => item.id === 'iterable');

    if (!iterableConfig || !iterableConfig.type_depends_on) return 'none';

    const [, inputId] = iterableConfig.type_depends_on.split('.');
    if (!inputId) return 'none';

    const edges = getEdges();
    const relevantEdge = edges.find(
      edge => edge.target === id && edge.targetHandle === `${id}-input-${inputId}`
    );

    if (!relevantEdge) return 'none';

    // Get source node's output type
    const sourceNode = getNode(relevantEdge.source) as any | null;
    if (!sourceNode?.data?.outputs?.[0]?.data_type) return 'none';

    const sourceType = sourceNode.data.outputs[0].data_type;
    const typeString = Array.isArray(sourceType) ? sourceType[0] : sourceType;
    const match = typeString.match(/list<([^>]+)>/);

    return match ? match[1] : typeString;
  };

  return {
    updateNodeConfiguration,
    deleteNodeConfiguration,
    getNodeValidationState,
    getCompiledNodeConfiguration,
    validateNodeConnections,
    reverseCompileConfiguration,
    validateConfiguration,
    traverseAndUpdateNodeConnections,
    updateNodeName,
    getIterableDataType,
  };
}
