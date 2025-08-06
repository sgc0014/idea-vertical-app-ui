import { get } from '@/lib/http-client';
import { useQuery } from '@tanstack/react-query';

export interface AgentObservability {
  id: string;
  name: string;
  createdBy: string;
  visibility: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  isMultiAgent: boolean;
}

export const useAgentsObservability = (options?: {
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  disabled?: boolean;
  createdBy?: string[];
  visibility?: string[];
  minInputTokens?: number;
  maxInputTokens?: number;
  minOutputTokens?: number;
  maxOutputTokens?: number;
  minCost?: number;
  maxCost?: number;
}) => {
  const {
    search = '',
    sort_by = '',
    sort_order = 'asc',
    disabled = false,
    createdBy = [],
    visibility = [],
    minInputTokens,
    maxInputTokens,
    minOutputTokens,
    maxOutputTokens,
    minCost,
    maxCost,
  } = options || {};

  return useQuery<{ agents: AgentObservability[]; total_count: number }, Error>({
    queryKey: [
      'observability-agents',
      search,
      sort_by,
      sort_order,
      createdBy,
      visibility,
      minInputTokens,
      maxInputTokens,
      minOutputTokens,
      maxOutputTokens,
      minCost,
      maxCost,
    ],
    queryFn: async () => {
      try {
        const params: Record<string, any> = {
          search,
          sort_by,
          sort_order,
        };
        if (createdBy.length) params.agent_user = createdBy;
        if (visibility.length) params.visibility = visibility;
        if (typeof minInputTokens === 'number') params.min_input_tokens = minInputTokens;
        if (typeof maxInputTokens === 'number') params.max_input_tokens = maxInputTokens;
        if (typeof minOutputTokens === 'number') params.min_output_tokens = minOutputTokens;
        if (typeof maxOutputTokens === 'number') params.max_output_tokens = maxOutputTokens;
        if (typeof minCost === 'number') params.min_cost = minCost;
        if (typeof maxCost === 'number') params.max_cost = maxCost;

        const res = await get<any>('observability/agent', { params });

        // Transform the API response to match our interface
        const agents: AgentObservability[] = (res.data?.agent_data || []).map((agent: any) => ({
          id: agent.agent_id,
          name: agent.agent_name,
          createdBy: agent.created_by?.user_email || agent.created_by?.user_id || 'Unknown',
          visibility: agent.visibility,
          inputTokens: agent.metrics?.input_tokens || 0,
          outputTokens: agent.metrics?.output_tokens || 0,
          cost: agent.metrics?.total_cost || 0,
          isMultiAgent: false, // This field is not in the API response, defaulting to false
        }));

        return {
          agents,
          total_count: agents.length,
        };
      } catch (e) {
        console.error('Error fetching agents observability data:', e);
        return {
          agents: [],
          total_count: 0,
        };
      }
    },
    enabled: !disabled,
  });
};

export const useGetAgentsMeta = () => {
  return useQuery({
    queryKey: ['observability-agents-meta'],
    queryFn: async () => {
      try {
        const res = await get<any>('observability/agents/meta');
        const data = res.data || {};

        const createdByOptions = Array.isArray(data.created_by)
          ? data.created_by.map((user: any) => ({
              label: user.email,
              value: user.id,
            }))
          : [];

        return {
          min_input_tokens: data.min_input_tokens || 0,
          max_input_tokens: data.max_input_tokens || 0,
          min_output_tokens: data.min_output_tokens || 0,
          max_output_tokens: data.max_output_tokens || 0,
          min_cost: data.min_cost || 0,
          max_cost: data.max_cost || 0,
          createdByOptions,
          visibilityOptions: Array.isArray(data.visibility)
            ? data.visibility.map((vis: string) => ({
                label: vis,
                value: vis,
              }))
            : [],
        };
      } catch (e) {
        console.error('Error fetching agents meta data:', e);
        return {
          min_input_tokens: 0,
          max_input_tokens: 0,
          min_output_tokens: 0,
          max_output_tokens: 0,
          min_cost: 0,
          max_cost: 0,
          createdByOptions: [],
          visibilityOptions: [],
        };
      }
    },
  });
};

export const useGetAgentsTotalCost = (
  filters: { createdBy?: string[]; visibility?: string[] } = {}
) => {
  return useQuery({
    queryKey: ['observability-agents-summary', filters],
    queryFn: async () => {
      try {
        const params: Record<string, any> = {};
        if (filters.createdBy && filters.createdBy.length) params.agent_user = filters.createdBy;
        if (filters.visibility && filters.visibility.length) params.visibility = filters.visibility;

        const res = await get<any>('observability/agents/summary', { params });
        const totalCost = res.data?.total_cost || '$0';

        // If it's a number, format it to 2 decimal places
        if (typeof totalCost === 'number') {
          return `$${totalCost.toFixed(2)}`;
        }

        // If it's already a string with $, return as is
        if (typeof totalCost === 'string' && totalCost.startsWith('$')) {
          return totalCost;
        }

        // If it's a string number, convert and format
        const numValue = parseFloat(totalCost);
        if (!isNaN(numValue)) {
          return `$${numValue.toFixed(2)}`;
        }

        return '$0.00';
      } catch (e) {
        console.error('Error fetching agents total cost:', e);
        return '$0.00';
      }
    },
  });
};
