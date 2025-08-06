import { del, get, post, put } from '@/lib/http-client';
import queryClient from '@/lib/query-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MainResponse } from './types';
import type { Edge, Node as RfNode } from '@xyflow/react';
import { useRouter } from 'next/router';
export interface Agent {
  id: string;
  name: string;
  description: string;
  sample_prompts: {
    prompt: string;
  }[];
  visibility: string;
  created_by: string;
  created_on: string;
  updated_by: string;
  updated_on: string;
  created_by_display_name: string;
  agent_icon_uri: string;
  langflow_flow_id: string;
  is_active: boolean;
  is_multi_agent: boolean;
  config: {
    is_langgraph_agent: boolean;
    is_ideaboxai_template_agent: boolean;
    is_knowledge_base_enabled: boolean;
    agents: AgentsConfig[];
    canvas_config: {
      nodes: RfNode[];
      edges: Edge[];
    };
  };

  is_ideaboxai_template_agent: boolean;
  is_knowledge_base_enabled: boolean;
  knowledge_base_id: string;
  agent_instruction: string;
  llm_id: string;
  tools: SavedTool[];
  is_langgraph_agent?: boolean;
  version: string;
  tags?: string[];
}

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  config: {
    is_ideaboxai_template_agent: boolean;
    is_knowledge_base_enabled: boolean;
    llms: string[];
    agent_instruction: string;
  };
}
export interface CreateAgentData {
  agent_id?: string;
  agent_name: string;
  agent_description: string;
  agent_instruction: string;
  sample_questions: string[];
  is_multi_agent: boolean;
  llm_id: string;
  knowledge_base_id?: string;
  temperature?: number;
  recursive_limit?: number;
  tools: SavedTool[];
  agent_profile_pic: string;
  agent_profile_pic_extension?: string;
  agents_config: AgentsConfig[];
  canvas_config: Record<string, unknown>;
  visibility: string;
  project_id?: string;
  tags?: string[];
}

// export interface CreateAgentData {
//   agent_id?: string;
//   agent_name: string;
//   agent_description: string;
//   sample_questions: string[];
//   agent_profile_pic_extension: string;
//   agent_profile_pic: string;
//   agents_config: AgentsConfig[];
//   canvas_config: Record<string, unknown>;
// }

export interface AgentsConfig {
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
  tools: SavedTool[];
  knowledge_base_id: string;
  sub_agents: AgentsConfig[];
  index?: number;
}

export interface SavedTool {
  tool_id: string;
  configs: Record<string, any>[];
  is_customizable_tool?: boolean;
}

export interface AgentVersion {
  id: string;
  agent_id: string;
  changes: {
    type: string;
    description: string;
    fields_changed: string[];
    summary: string;
    change_count: number;
  };
  version_number: string;
  user_id: string;
  user_display_name: string;
  created_on: string;
  updated_on: string;
  is_active: boolean;
}

export interface AgentVersionResponse {
  versions: AgentVersion[];
}

export interface AgentVersionRestore {
  agentId: string;
  versionId: string;
}

export const useGetAgents = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  disabled?: boolean;
  project_id?: string;
}) => {
  const {
    page,
    pageSize,
    search = '',
    sort_by = '',
    sort_order = 'asc',
    disabled = false,
    project_id,
  } = options || {};

  // If page and pageSize are not provided, fetch all agents without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery<MainResponse<{ agents: Agent[]; pagination?: { totalCount: number } }>, Error>({
    queryKey: ['agents', page, pageSize, search, sort_by, sort_order, shouldFetchAll, project_id],
    queryFn: () => {
      if (shouldFetchAll) {
        // Fetch all agents without pagination params
        return get('/agent', { params: { ...(project_id ? { project_id } : {}) } });
      } else {
        // Fetch with pagination params
        return get('/agent', {
          params: {
            page: String(page || 1),
            page_size: String(pageSize || 10),
            ...(search ? { search } : {}),
            ...(sort_by ? { sort_by } : {}),
            ...(sort_order ? { sort_order } : {}),
            ...(project_id ? { project_id } : {}),
          },
        });
      }
    },
    enabled: !disabled,
  });
};

export const useGetAgent = (agentId: string, shouldNavigate?: boolean) => {
  const router = useRouter();
  return useQuery<MainResponse<Agent>, Error>({
    queryKey: ['agent', agentId],
    queryFn: () => get(`/agent/${agentId}/summary`),
    enabled: !!agentId && agentId !== 'new',
    // Avoid being called multiple times in a quick succession
    // Currently caches data for 10 seconds
    staleTime: 10 * 1000,
    select: data => {
      // if data is not found navigate to agents
      // Added extra flag when we don't need to navigate even if error occurs
      if (data.status_code === 404 && data.code === 1 && shouldNavigate) {
        router.replace('/dashboard/agents');
      }
      return data;
    },
  });
};

export const useCreateUpdateAgent = () => {
  return useMutation<MainResponse<Agent>, Error, CreateAgentData>({
    mutationFn: data => put('/agent', data),
    onSuccess: response => {
      if (response.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: ['agents'] });
        queryClient.invalidateQueries({ queryKey: ['agent', response.data.id] });
        queryClient.invalidateQueries({ queryKey: ['agent-versions'] });
      }
    },
  });
};

export const useDeleteAgent = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: id => del(`/agent/${id}`),
    onSuccess: response => {
      if (
        response &&
        typeof response === 'object' &&
        'status_code' in response &&
        response.status_code === 200
      ) {
        queryClient.invalidateQueries({ queryKey: ['agents'] });
      }
    },
  });
};

export interface BulkDeleteAgentResponse {
  successful: string[];
  failed: { agent_id: string; reason: string }[];
  template_agents: string[];
}

export const useBulkDeleteAgent = () => {
  return useMutation<
    MainResponse<BulkDeleteAgentResponse>,
    Error,
    {
      agent_ids: string[];
    }
  >({
    mutationFn: data => post(`/agent/bulk-delete`, data),
    onSuccess: response => {
      if (
        response &&
        typeof response === 'object' &&
        'status_code' in response &&
        response.status_code === 200
      ) {
        queryClient.invalidateQueries({ queryKey: ['agents'] });
      }
    },
  });
};

export const useGetAgentConfig = (agentId: string) => {
  return useQuery<MainResponse<AgentConfig>, Error>({
    queryKey: ['agentConfig', agentId],
    queryFn: () => get(`/agent/${agentId}/config`),
    enabled: !!agentId,
  });
};

export const useUpdateAgentConfig = () => {
  return useMutation<
    AgentConfig,
    Error,
    { id: string; description?: string; agent_instruction?: string }
  >({
    mutationFn: ({ id, agent_instruction, description }) =>
      put(`/agent/${id}/config`, { agent_instruction, description }),
  });
};

export const useGetAgentVersion = (agentId: string) => {
  return useQuery<MainResponse<AgentVersionResponse>, Error>({
    queryKey: ['agent-versions', agentId],
    queryFn: () => get(`/agent/${agentId}/versions`),
    enabled: !!agentId && agentId !== 'new',
  });
};

export const useRestoreAgentVersion = () => {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, AgentVersionRestore>({
    mutationFn: ({ agentId, versionId }) => post(`/agent/${agentId}/versions/${versionId}/restore`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-versions'] });
      queryClient.invalidateQueries({ queryKey: ['agent'] });
    },
  });
};

interface AgentVersionRename extends AgentVersionRestore {
  version_number: string;
}

export const useRenameAgentVersion = () => {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, AgentVersionRename>({
    mutationFn: ({ agentId, versionId, version_number }: AgentVersionRename) =>
      put(`/agent/${agentId}/version/${versionId}/update`, { version_number }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-versions'] });
    },
  });
};
export interface ShareResponse {
  share_conversation_uuid: string;
}

interface SharePayload {
  agent_id: string;
  session_id: string;
  expiry_time: string;
  user_id: string;
}

export const useShareAgent = () => {
  const queryClient = useQueryClient();
  return useMutation<MainResponse<ShareResponse>, Error, SharePayload>({
    mutationFn: data => post('/agent/share/', data),
    onSuccess: (data: MainResponse<ShareResponse>, payload: SharePayload) => {
      queryClient.setQueryData(['query-share-url', payload.agent_id, payload.expiry_time], data);
    },
  });
};

// Interface for limited agent information
export interface AgentListItem {
  id: string;
  name: string;
}

// Hook to fetch limited list of agents (name and id only)
export const useGetAgentsList = (options?: { disabled?: boolean; project_id?: string }) => {
  const { disabled = false, project_id } = options || {};

  return useQuery<MainResponse<{ agents: AgentListItem[] }>, Error>({
    queryKey: ['agents-list', project_id],
    queryFn: () => get('/agent/list', { params: { ...(project_id ? { project_id } : {}) } }),
    enabled: !disabled,
  });
};
