import { InputType } from "@/components/ui/input-with-label";
import { get, post } from "@/lib/http-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { MainResponse } from "./types";
import { useToast } from "../use-toast";
interface LLM {
  display_name: string;
  id: string;
  is_active: boolean;
  model_code: string;
  model_provider: string;
}

export interface Tool {
  id: string;
  name: string;
  description: string;
  tool_group: string;
  tool_icon_uri: string;
  is_active: boolean;
  is_config_required: boolean;
}

export interface DynamicTool {
  id: string;
  mcp_manifest_id: string;
  mcp_icon_uri: string;
  name: string;
  description: string;
  is_active: boolean;
}

export interface ToolManifest {
  tool_manifest: {
    configs: ToolConfig[];
    tool_id: string;
    is_config_required: boolean;
    is_auth_required: boolean;
    auth_config: {
      scopes: string[];
      redirect_uri: string;
      response_type: string;
      required_fields: string[];
      set_value_fields: string[];
      token_generation_url: string;
      authorization_generation_url: string;
      grant_type: string;
    };
  };
}

export interface ToolConfig {
  id: string;
  type: InputType;
  label: string;
  tooltip: string;
  is_required: string;
  regex_validation: string;
  is_disabled?: boolean;
  read_only?: boolean;
  is_hidden?: boolean;
  options?: { label: string; value: string }[];
}

interface GenerateInstructionRequest {
  agent_name: string;
  agent_description: string;
  draft_instruction: string;
}

interface GenerateSampleQuestionRequest {
  agent_name: string;
  agent_description: string;
  agent_instruction: string;
  current_draft_question: string;
  other_sample_questions: string[];
}

export const useGetLLMs = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}) => {
  const {
    page,
    pageSize,
    search = "",
    sort_by = "",
    sort_order = "asc",
  } = options || {};

  // If page and pageSize are not provided, fetch all LLMs without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery<
    MainResponse<{ llms: LLM[]; pagination?: { totalCount: number } }>,
    Error
  >({
    queryKey: [
      "llms",
      page,
      pageSize,
      search,
      sort_by,
      sort_order,
      shouldFetchAll,
    ],
    queryFn: () => {
      if (shouldFetchAll) {
        // Fetch all LLMs without pagination params
        return get("/agent/llm");
      } else {
        // Fetch with pagination params
        return get("/agent/llm", {
          params: {
            page: String(page || 1),
            page_size: String(pageSize || 10),
            ...(search ? { search } : {}),
            ...(sort_by ? { sort_by } : {}),
            ...(sort_order ? { sort_order } : {}),
          },
        });
      }
    },
  });
};

export const useGetTools = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  agent_id?: string;
}) => {
  const {
    page = 1,
    pageSize = 10,
    search = "",
    sort_by = "",
    sort_order = "asc",
    agent_id = "",
  } = options || {};
  return useQuery<
    MainResponse<{
      tools: Tool[];
      pagination?: { totalCount: number };
      customizable_tools: DynamicTool[];
      customizable_tool_count: number;
    }>,
    Error
  >({
    queryKey: ["tools", page, pageSize, search, sort_by, sort_order, agent_id],
    queryFn: () =>
      get("/agent/tool", {
        params: {
          agent_id: agent_id === "new" ? "" : agent_id,
          page: String(page),
          page_size: String(pageSize),
          ...(search ? { search } : {}),
          ...(sort_by ? { sort_by } : {}),
          ...(sort_order ? { sort_order } : {}),
        },
      }),
  });
};

export const useGetToolManifest = (toolId?: string) => {
  return useQuery<MainResponse<ToolManifest>, Error>({
    queryKey: ["toolManifest", toolId],
    queryFn: () => get(`/agent/tool/${toolId}`),
    enabled: !!toolId,
  });
};

export const useGenerateAgentInstruction = () => {
  const controllerRef = useRef<AbortController | null>(null);

  const mutation = useMutation<
    MainResponse<{ generated_instruction: string; draft_instruction: string }>,
    Error,
    GenerateInstructionRequest
  >({
    mutationFn: async (data) => {
      // Abort any existing request
      if (controllerRef.current) {
        controllerRef.current.abort();
      }
      // Create new controller for this request
      controllerRef.current = new AbortController();
      return await post("/agent/llm/agent-instruction", data, {
        signal: controllerRef.current.signal,
      });
    },
    onSettled: () => {
      controllerRef.current = null;
    },
  });

  const cancelRequest = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.abort();
      controllerRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (controllerRef.current) {
        controllerRef.current.abort();
        controllerRef.current = null;
      }
    };
  }, []);

  return { ...mutation, cancelRequest };
};

export const useGenerateSampleQuestion = () => {
  const controllerRef = useRef<AbortController | null>(null);

  const mutation = useMutation<
    MainResponse<{ sample_question: string; current_draft_question: string }>,
    Error,
    GenerateSampleQuestionRequest
  >({
    mutationFn: async (data) => {
      // Abort any existing request
      if (controllerRef.current) {
        controllerRef.current.abort();
      }
      // Create new controller for this request
      controllerRef.current = new AbortController();
      return await post("/agent/llm/sample-question", data, {
        signal: controllerRef.current.signal,
      });
    },
    onSettled: () => {
      controllerRef.current = null;
    },
  });

  const cancelRequest = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.abort();
      controllerRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (controllerRef.current) {
        controllerRef.current.abort();
        controllerRef.current = null;
      }
    };
  }, []);

  return { ...mutation, cancelRequest };
};

// MCP Tools dynamic Manifest

// Define the type for the configuration data
export interface Config {
  id: string;
  type: "icon" | "text" | "textarea" | "select" | "jsonInput" | "switch";
  label: string;
  placeholder?: string;
  tooltip?: string;
  is_required: boolean;
  tab: string;
  options?: { value: string; label: string }[]; // For select options
  jsonDefaultValue?: string;
  toggle?: {
    should_show: boolean;
    toggle_label: string;
    toggle_tooltip: string;
  };
}

// Define the type for the tabs data
export interface Tab {
  id: string;
  label: string;
}

// Define the full data structure
export interface MCPManifestResponse {
  manifest: { tabs: Tab[]; configs: Config[] };
  id: string;
}

// Using the useQuery hook to fetch the data
export const useGetAllMCPManifest = (enabled: boolean) => {
  return useQuery<MainResponse<MCPManifestResponse[]>, Error>({
    queryKey: ["customToolManifest"],
    queryFn: () => get("/tools/get_all_mcp_manifest"),
    staleTime: 20 * 1000,
    enabled,
  });
};

// Add to MCP registry

export interface MCPRegistry {
  id?: string;
  mcp_manifest_id: string;
  mcp_icon_uri: string;
  name: string;
  description: string;
  mcp_server_config: Record<string, string>;
  tool_scope: string;
  is_json_config: boolean;
  is_active: boolean;
  mcp_type: string;
  agent_id: string;
}

export const useCreateMCPRegistry = () => {
  const queryClient = useQueryClient();
  return useMutation<MainResponse<MCPRegistry>, Error, MCPRegistry>({
    mutationFn: async (data) => await post("/tools/create_mcp_registry", data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["tools"],
      });
    },
  });
};

// MCP Registry details

export interface MCPRegistryDetail {
  id: string;
  mcp_manifest_id: string;
  mcp_icon_uri: string;
  name: string;
  description: string;
  mcp_server_config: Record<string, string>;
  tool_scope: "GLOBAL" | "LOCAL";
  is_json_config: boolean;
  is_active: boolean;
  mcp_type: string;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
  is_config_required?: boolean;
}

export const useGetMCPRegistryDetail = (id: string) => {
  return useQuery<MainResponse<MCPRegistryDetail>, Error>({
    queryKey: ["MCPRegistrydetail", id],
    queryFn: () => get("/tools/get_mcp_registry/" + id),
    enabled: !!id,
  });
};

export const useGetToolDetailsList = (ids: string) => {
  const query = encodeURIComponent(ids);
  return useQuery<MainResponse<MCPRegistryDetail[]>, Error>({
    queryKey: ["tools-mcp-ids", ids],
    queryFn: () =>
      get(`/tools/get_mcp_registry_by_ids?mcp_registry_ids=${query}`),
    enabled: !!query,
  });
};

// Validate MCP Json
export const useValidateMCPJson = () => {
  const { toast } = useToast();
  return useMutation<MainResponse<Record<string, any>>, Error, unknown>({
    mutationFn: async (data) =>
      await post("/tools/validate_mcp_server_config", data),

    onError: (e) => {
      toast({
        variant: "destructive",
        title: e.message,
      });
    },
  });
};

// Update MCP
// this is used primarily for updating tool_id on agent_id after "New" is created

interface UpdateMCP extends Partial<MCPRegistry> {
  mcp_registry_ids?: string[];
}

export const useUpdateMCPJson = () => {
  return useMutation<unknown, Error, UpdateMCP>({
    mutationFn: async (data) => await post("/tools/update_mcp_config", data),
  });
};
