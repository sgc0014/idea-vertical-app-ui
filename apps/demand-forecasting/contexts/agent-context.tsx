import {
  AgentsConfig,
  CreateAgentData,
  useCreateUpdateAgent,
  useGetAgent,
} from "@/hooks/data-fetching/useAgent";
import { toast } from "@/hooks/use-toast";
import { decode_auth_token } from "@/utilities/decode_auth_token";
import { useAuthToken } from "@/hooks/useAuthToken";
import { Edge, Node } from "@xyflow/react";
import { useRouter } from "next/router";
import {
  Dispatch,
  ReactNode,
  SetStateAction,
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { useProjectContext } from "@/contexts/project-context";
import { isEmpty } from "lodash";
import { create } from "zustand";
import {
  MCPRegistry,
  useUpdateMCPJson,
} from "@/hooks/data-fetching/useAgentMeta";

export interface AgentContextState extends Partial<CreateAgentData> {
  created_by_display_name: string;
  is_knowledge_base_enabled: boolean;
  is_ideaboxai_template_agent: boolean;
  agent_icon_uri?: string;
  agent_profile_pic_type?: string;
  draft_instruction?: string;
}

interface AgentContextType {
  agentState: AgentContextState;
  initialState: AgentContextState;
  setAgentState: Dispatch<SetStateAction<AgentContextState>>;
  isAgentsFetching: boolean;
  isAgentsCreating: boolean;
  isCreateAgent: boolean;
  handleInputChange: (
    field: string,
    value: string | number | undefined | string[],
    isMultiAgentForm?: boolean
  ) => void;
  handleSave: () => Promise<void>;
  selectedNode: any | null;
  setSelectedNode: (node: any | null) => void;
  intermediateEdgeInfo: {
    edgeId: string;
    sourceId: string;
    targetId: string;
  } | null;
  setIntermediateEdgeInfo: (
    info: { edgeId: string; sourceId: string; targetId: string } | null
  ) => void;
  canvasAgents?: AgentContextState[];
  setCanvasAgents: Dispatch<SetStateAction<AgentContextState[]>>;
  canvasAgentsPreview?: AgentContextState[];
  setCanvasAgentsPreview: Dispatch<SetStateAction<AgentContextState[]>>;
  configurationPanelOpen: {
    id: string | null;
  };
  setConfigurationPanelOpen: (configurationPanelOpen: {
    id: string | null;
  }) => void;
  isMultiAgent: boolean;
  setIsMultiAgent: (isOpen: boolean) => void;
  nodes: Node[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
  edges: Edge[];
  setEdges: Dispatch<SetStateAction<Edge[]>>;
  hoverAgent: Node | null;
  setHoverAgent: Dispatch<SetStateAction<Node | null>>;
  triggerLayout: boolean;
  setTriggerLayout: Dispatch<SetStateAction<boolean>>;
  agentMCPForm: MCPRegistry[] | undefined;

  setAgentMCPForm: Dispatch<SetStateAction<MCPRegistry[] | undefined>>;
  newToolId: string[] | undefined;
  setNewToolId: Dispatch<SetStateAction<string[] | undefined>>;
}

const AgentContext = createContext<AgentContextType | undefined>(undefined);

const defaultAgentState: AgentContextState = {
  agent_id: "",
  agent_name: "",
  agent_description: "",
  agent_instruction: "",
  sample_questions: [],
  llm_id: "",
  tools: [],
  agent_profile_pic: "",
  created_by_display_name: "",
  agent_icon_uri: "",
  is_knowledge_base_enabled: false,
  is_ideaboxai_template_agent: false,
  draft_instruction: "",
  knowledge_base_id: "",
  recursive_limit: 20,
  temperature: 0.2,
  is_multi_agent: false,
  visibility: "private",
  tags: [],
};

const NODE_START_ID = "node-start";
const NODE_AGENT_ID = "node-add-agent";
const NODE_AGENT_CHILD_ID = "node-add-agent-plus";
const NODE_END_ID = "node-end";

export const defaultNodes: Node[] = [
  {
    id: NODE_START_ID,
    data: {
      id: NODE_START_ID,
      markerType: "start",
      isSequenceNode: true,
    },
    position: { x: 0, y: 30 },
    type: "marker",
  },
  {
    id: NODE_AGENT_ID,
    data: {
      id: NODE_AGENT_ID,
      type: "agent",
      position: { x: 200, y: 0 },
      isRootLevel: true,
      isRoot: true,
      isSequenceNode: true,
      hasChild: true,
    },
    position: { x: 200, y: 0 },
    type: "agentPlaceholder",
  },
  {
    id: NODE_AGENT_CHILD_ID,
    data: {
      id: NODE_AGENT_CHILD_ID,
      type: "agentPlaceholder",
      position: { x: 308, y: 200 },
      isLeafNode: true,
      isOnlyChild: true,
      isParentRootLevel: true,
    },
    position: { x: 308, y: 200 },
    type: "agentPlaceholder",
  },
  {
    id: NODE_END_ID,
    data: {
      id: NODE_END_ID,
      markerType: "end",
      isSequenceNode: true,
    },
    position: { x: 600, y: 30 },
    type: "marker",
  },
];

export const defaultEdges: Edge[] = [
  {
    id: `edge-${NODE_START_ID}-${NODE_AGENT_ID}`,
    source: NODE_START_ID,
    target: NODE_AGENT_ID,
    type: "plus",
    animated: false,
    style: {
      strokeWidth: 6,
      stroke: "hsl(var(--gray-400))",
    },
    sourceHandle: `${NODE_START_ID}-right`,
    targetHandle: `${NODE_AGENT_ID}-left`,
  },
  {
    id: `edge-${NODE_AGENT_ID}-${NODE_AGENT_CHILD_ID}`,
    source: NODE_AGENT_ID,
    target: NODE_AGENT_CHILD_ID,
    type: "plus",
    animated: false,
    style: {
      strokeWidth: 6,
      stroke: "hsl(var(--gray-400))",
    },
    sourceHandle: `${NODE_AGENT_ID}-bottom`,
    targetHandle: `${NODE_AGENT_CHILD_ID}-top`,
  },
  {
    id: `edge-${NODE_AGENT_ID}-${NODE_END_ID}`,
    source: NODE_AGENT_ID,
    target: NODE_END_ID,
    type: "plus",
    animated: false,
    style: {
      strokeWidth: 6,
      stroke: "hsl(var(--gray-400))",
    },
    sourceHandle: `${NODE_AGENT_ID}-right`,
    targetHandle: `${NODE_END_ID}-left`,
  },
];

export function AgentProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const isCreateAgent = router.query.agent === "new";

  const { currentProjectId } = useProjectContext();

  const [agentState, setAgentState] =
    useState<AgentContextState>(defaultAgentState);
  const [canvasAgentsPreview, setCanvasAgentsPreview] = useState<
    AgentContextState[]
  >([]);
  const [canvasAgents, setCanvasAgents] = useState<AgentContextState[]>([]);
  const [hoverAgent, setHoverAgent] = useState<Node | null>(null);
  const [triggerLayout, setTriggerLayout] = useState<boolean>(false);
  const [initialState, setInitialState] = useState(defaultAgentState);
  const { mutateAsync: updateJsonMCP } = useUpdateMCPJson();

  const [agentMCPForm, setAgentMCPForm] = useState<MCPRegistry[]>();
  const [newToolId, setNewToolId] = useState<string[]>();

  const [nodes, setNodes] = useState(defaultNodes);
  const [edges, setEdges] = useState(defaultEdges);

  const [selectedNode, setSelectedNode] = useState<any | null>(null);

  const [intermediateEdgeInfo, setIntermediateEdgeInfo] = useState<{
    edgeId: string;
    sourceId: string;
    targetId: string;
  } | null>(null);

  const [configurationPanelOpen, setConfigurationPanelOpen] = useState<{
    id: string | null;
  }>({
    id: null,
  });

  const [isMultiAgent, setIsMultiAgent] = useState(false);

  const { data: agentResponse, isLoading } = useGetAgent(
    router.query.agent as string,
    true
  );
  const { mutateAsync: createUpdateAgent, isPending } = useCreateUpdateAgent();

  useEffect(() => {
    if (isEmpty(agentResponse?.data)) return;
    const agent = agentResponse.data;
    const convertedAgentData = convertAgentStructureToNodes(
      agent.config.agents,
      agent.is_multi_agent
    );

    const toolsData = convertedAgentData?.[0]?.tools;

    const commonState = {
      agent_id: agent.id,
      agent_name: agent.name,
      agent_description: agent.description,
      agent_instruction: agent.agent_instruction,
      sample_questions: agent.sample_prompts.map((p) => p.prompt),
      llm_id: agent.llm_id,
      agent_profile_pic: agent.agent_icon_uri,
      created_by_display_name: agent.created_by_display_name,
      agent_icon_uri: agent.agent_icon_uri,
      is_knowledge_base_enabled: agent.is_knowledge_base_enabled,
      is_ideaboxai_template_agent: agent.is_ideaboxai_template_agent,
      is_multi_agent: agent.is_multi_agent,
      knowledge_base_id: agent.knowledge_base_id,
      visibility: agent.visibility,
      tags: agent.tags || [],
    };

    if (agent.is_multi_agent) {
      const withDefaults = convertedAgentData.map((agent) => ({
        ...agent,
        temperature: agent.temperature ?? 0.2,
        recursive_limit: agent.recursive_limit ?? 20,
      }));
      setCanvasAgents(withDefaults);
      setCanvasAgentsPreview(withDefaults);

      setAgentState({
        ...commonState,
        tools: toolsData,
        agents_config: agent.config.agents,
        canvas_config: agent.config.canvas_config,
      });
      setInitialState({
        ...commonState,
        tools: toolsData,
        agents_config: agent.config.agents,
        canvas_config: agent.config.canvas_config,
      });

      if (agent.config.canvas_config) {
        setNodes(agent.config.canvas_config.nodes);
        setEdges(agent.config.canvas_config.edges);
      }
    } else {
      setAgentState({
        ...commonState,
        ...convertedAgentData?.[0],
        agent_id: agent.id,
        tools: toolsData,
      });
      setInitialState({
        ...commonState,
        ...convertedAgentData?.[0],
        agent_id: agent.id,
        tools: toolsData,
      });
    }

    setIsMultiAgent(agent.is_multi_agent);
  }, [agentResponse]);

  // Watch for token changes to re-decode user details
  const authToken = useAuthToken();

  useEffect(() => {
    const user = decode_auth_token();
    if (router.query.agent === "new") {
      setAgentState((prev) => ({
        ...prev,
        created_by_display_name: user?.name || user?.email || "",
      }));
      setInitialState((prev) => ({
        ...prev,
        created_by_display_name: user?.name || user?.email || "",
      }));
    }
  }, [router, authToken]); // Re-run when token changes

  const handleInputChange = (
    field: string,
    value: string | number | undefined | string[]
  ) => {
    if (isMultiAgent && !!configurationPanelOpen.id) {
      setCanvasAgentsPreview((prev) => {
        const existingAgent = prev.find(
          (agent) => agent.agent_id === configurationPanelOpen.id
        );

        if (existingAgent) {
          return prev.map((agent) => {
            if (agent.agent_id === configurationPanelOpen.id) {
              return {
                ...agent,
                [field]: value,
              };
            }
            return agent;
          });
        } else {
          return [
            ...prev,
            {
              agent_id: configurationPanelOpen.id,
              [field]: value,
              temperature: 0.2,
              recursive_limit: 20,
            } as any,
          ];
        }
      });
    } else {
      setAgentState((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  function validateAgent(
    agent: AgentContextState,
    canvasAgents: AgentContextState[] = [],
    isMultiAgent: boolean = false
  ): Record<string, string> {
    const errors: Record<string, string> = {};

    if (!agent.agent_name || agent.agent_name.trim() === "") {
      errors.agent_name = "Agent name is required";
    }

    if (isMultiAgent) {
      canvasAgents.forEach((config, index) => {
        const prefix = `agent_${index}`;
        const n = index + 1;
        if (!config.agent_name || config.agent_name.trim() === "") {
          errors[`${prefix}_name`] = `Name is required for agent ${n}`;
        }

        if (!config.llm_id || config.llm_id.trim() === "") {
          errors[`${prefix}_llm_id`] =
            `Language model is required for agent '${config.agent_name}'`;
        }
        if (
          !config.agent_instruction ||
          config.agent_instruction.trim() === ""
        ) {
          errors[`${prefix}_instruction`] =
            `Instruction is required for agent '${config.agent_name}'`;
        }
      });
    } else {
      if (!agent.agent_instruction || agent.agent_instruction.trim() === "") {
        errors.agent_instruction = "Agent instruction is required";
      }
      if (!agent.llm_id || agent.llm_id.trim() === "") {
        errors.llm_id = "Language model is required";
      }
    }

    return errors;
  }

  const handleSave = async () => {
    const errors = validateAgent(agentState, canvasAgents, isMultiAgent);

    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      toast({
        title: firstError,
        variant: "destructive",
      });
      return;
    }
    try {
      const agentData = {
        agent_name: agentState.agent_name,
        agent_description: agentState.agent_description,
        agent_profile_pic: agentState.agent_profile_pic,
        agent_profile_pic_extension: agentState.agent_profile_pic_extension,
        sample_questions: agentState.sample_questions,
        is_multi_agent: isMultiAgent,
        visibility: agentState.visibility,
        tags: agentState.tags,
        project_id: currentProjectId || undefined,
      } as CreateAgentData;

      if (!isCreateAgent && agentState.agent_id) {
        agentData.agent_id = agentState.agent_id;
      }

      if (isMultiAgent) {
        agentData.canvas_config = {
          nodes,
          edges,
        };
        agentData.agents_config = convertNodesToAgentStructure(
          nodes,
          edges,
          canvasAgents
        ).agents;
      } else {
        agentData.agents_config = [convertToAgentsConfig(agentState)];
      }

      const response = await createUpdateAgent(agentData);
      await updateJsonMCP({
        agent_id: response.data.id,
        mcp_registry_ids: newToolId,
      });

      if (response?.status_code === 200) {
        toast({
          title: "Agent saved",
        });
        const newAgentId = response?.data?.id;
        if (newAgentId && router.query.agent !== newAgentId) {
          router.replace(`/dashboard/agents/${newAgentId}`);
        }
      } else {
        toast({
          title: response?.message || "Error while saving agent",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error saving agent:", error);
      toast({
        title: "Error while saving. Try again",
        variant: "destructive",
      });
    }
  };
  return (
    <AgentContext.Provider
      value={{
        agentState,
        setAgentState,
        initialState,
        isAgentsFetching: isLoading,
        isAgentsCreating: isPending,
        isCreateAgent,
        handleInputChange,
        handleSave,
        selectedNode,
        setSelectedNode,
        intermediateEdgeInfo,
        setIntermediateEdgeInfo,
        configurationPanelOpen,
        setConfigurationPanelOpen,
        isMultiAgent,
        setIsMultiAgent,
        canvasAgents,
        setCanvasAgents,
        canvasAgentsPreview,
        setCanvasAgentsPreview,
        nodes,
        setNodes,
        edges,
        setEdges,
        hoverAgent,
        setHoverAgent,
        triggerLayout,
        setTriggerLayout,
        agentMCPForm,
        setAgentMCPForm,
        newToolId,
        setNewToolId,
      }}
    >
      {children}
    </AgentContext.Provider>
  );
}

export function useAgent() {
  const context = useContext(AgentContext);
  if (context === undefined) {
    throw new Error("useAgent must be used within an AgentProvider");
  }
  return context;
}

interface AgentNode {
  id: string;
  general: {
    name: string;
    description: string;
  };
  configs: {
    model_id: string;
    temperature: number;
    recursive_limit: number;
    instructions: string;
  };
  tools: any[];
  knowledge_base_id: string;
  sub_agents: AgentNode[];
  index?: number;
}

function convertNodesToAgentStructure(
  nodes: Node[],
  edges: Edge[],
  canvasAgents: AgentContextState[]
): { agents: AgentNode[] } {
  // Create a map of node id to node data for quick lookup
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  // Create a map of parent to children relationships using edges
  const parentToChildren = new Map<string, string[]>();
  edges.forEach((edge) => {
    if (!edge.source || !edge.target || edge.sourceHandle?.endsWith("-right"))
      return;
    if (!parentToChildren.has(edge.source)) {
      parentToChildren.set(edge.source, []);
    }
    parentToChildren.get(edge.source)?.push(edge.target);
  });

  // Helper function to build agent tree recursively
  function buildAgentTree(
    nodeId: string,
    currentIndex: number
  ): AgentNode | null {
    const node = nodeMap.get(nodeId);
    if (!node || node.type === "marker" || node.type === "agentPlaceholder")
      return null;

    const children = parentToChildren.get(nodeId) || [];
    const subAgents = children
      .map((childId, idx) => buildAgentTree(childId, idx))
      .filter((agent): agent is AgentNode => agent !== null);

    const agentData = canvasAgents.find((agent) => agent.agent_id === node.id);
    return {
      id: node.id,
      general: {
        name: agentData?.agent_name || "",
        description: agentData?.agent_description || "",
      },
      configs: {
        model_id: agentData?.llm_id || "",
        temperature: agentData?.temperature ?? 0.2,
        recursive_limit: agentData?.recursive_limit ?? 20,
        instructions: agentData?.agent_instruction || "",
      },
      tools: agentData?.tools || [],
      knowledge_base_id: agentData?.knowledge_base_id || "",
      sub_agents: subAgents,
      index: currentIndex,
    } as AgentNode;
  }

  // Find root level nodes (excluding markers)
  const rootNodes = nodes.filter(
    (node) =>
      node.type === "agent" && node.data.isRootLevel && !node.data.markerType
  );

  // Build agent tree for each root node
  const agents = rootNodes
    .map((node, index) => buildAgentTree(node.id, index))
    .filter((agent): agent is AgentNode => agent !== null);

  return { agents };
}

/**
 * Converts an array of AgentsConfig objects to AgentContextState objects.
 *
 * This function transforms the agent config structure (incomming agent data from the server) into the format required
 * by the agent context state. It maps properties from the input structure to the output structure,
 * handling both single and multi-agent scenarios.
 *
 * @param {AgentsConfig[]} input - Array of agent configs to convert
 * @param {boolean} isMultiAgent - Flag indicating if this is a multi-agent setup
 * @returns {AgentContextState[]} Array of agent context state objects
 *
 */
export const convertAgentStructureToNodes = (
  input: AgentsConfig[],
  isMultiAgent: boolean
): AgentContextState[] => {
  const result: AgentContextState[] = [];

  function processAgent(agent: AgentsConfig) {
    const convertedAgent: AgentContextState = {
      agent_id: isMultiAgent ? agent.id : undefined,
      agent_name: agent.general.name,
      agent_description: agent.general.description,
      agent_instruction: agent.configs.instructions,
      draft_instruction: "",
      knowledge_base_id: agent.knowledge_base_id,
      llm_id: agent.configs.model_id,
      temperature: agent.configs.temperature ?? 0.2,
      recursive_limit: agent.configs.recursive_limit ?? 20,
      tools: agent.tools.map((tool) => ({
        tool_id: tool.tool_id,
        configs: tool.configs,
        is_customizable_tool: !!tool.is_customizable_tool,
      })),
      created_by_display_name: "",
      is_knowledge_base_enabled: !!agent.knowledge_base_id,
      is_ideaboxai_template_agent: false,
    };

    result.push(convertedAgent);

    // Recursively process sub-agents
    if (agent.sub_agents && agent.sub_agents.length > 0) {
      agent.sub_agents.forEach((subAgent) => {
        processAgent(subAgent);
      });
    }
  }

  // Process all root agents (isRootLevel = true)
  input?.forEach((agent) => {
    processAgent(agent);
  });

  return result;
};

/**
 * Converts agent data from AgentContextState or CreateAgentData format to AgentsConfig format.
 *
 * This function transforms the raw agent data (agent data to be sent to the backend) into the standardized
 * AgentsConfig structure required by the application, setting default values for missing properties.
 *
 * This is useful for ensuring that the single agent data is in the correct format before sending it to the backend.
 *
 * @param {AgentContextState | CreateAgentData} raw - The raw agent data to convert
 * @returns {AgentsConfig} A properly formatted agent configuration object
 *
 */
export function convertToAgentsConfig(
  raw: AgentContextState | CreateAgentData
): AgentsConfig {
  const agentConfig = {
    id: "",
    general: {
      name: raw?.agent_name || "",
      description: raw?.agent_description || "",
    },
    configs: {
      model_id: raw?.llm_id || "",
      temperature: raw?.temperature ?? 0.2,
      recursive_limit: raw?.recursive_limit ?? 20,
      instructions: raw?.agent_instruction || "",
    },
    tools: raw?.tools || [],
    knowledge_base_id: raw?.knowledge_base_id || "",
    sub_agents: [],
  };
  return agentConfig;
}

// Agent MCP store

interface Store {
  name: string;
  description: string;
  scope: string;
  isJson: boolean;
  jsonContent: string;
  error: string | null;
  setName: (value: string) => void;
  setDescription: (value: string) => void;
  setScope: (value: string) => void;
  setIsJson: (flag: boolean) => void;
  setJsonContent: (content: string) => void;
  setError: (err: string | null) => void;
}
const useStore = create<Store>((set) => ({
  name: "",
  description: "",
  scope: "",
  isJson: true,
  jsonContent: JSON.stringify(
    {
      command: "",
      args: [""],
      env: {
        "": "",
      },
    },
    null,
    4
  ),
  error: null,

  setName: (value) => set({ name: value }),
  setDescription: (value) => set({ description: value }),
  setScope: (value) => set({ scope: value }),
  setIsJson: (flag) => set({ isJson: flag }),
  setJsonContent: (content) => set({ jsonContent: content }),
  setError: (err) => set({ error: err }),
}));

export { convertNodesToAgentStructure, useStore };
