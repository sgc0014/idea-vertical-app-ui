import { get } from '@/lib/http-client';
import { useQuery } from '@tanstack/react-query';

export interface ModelObservability {
  id: string;
  name: string; // LLM name
  inputTokens: number;
  outputTokens: number;
  totalCost: number;
}

export const useModelsObservability = (options?: {
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  disabled?: boolean;
  minInputTokens?: number;
  maxInputTokens?: number;
  minOutputTokens?: number;
  maxOutputTokens?: number;
  minTotalCost?: number;
  maxTotalCost?: number;
}) => {
  const {
    search = '',
    sort_by = '',
    sort_order = 'asc',
    disabled = false,
    minInputTokens,
    maxInputTokens,
    minOutputTokens,
    maxOutputTokens,
    minTotalCost,
    maxTotalCost,
  } = options || {};

  return useQuery<{ models: ModelObservability[]; total_count: number }, Error>({
    queryKey: [
      'observability-models',
      search,
      sort_by,
      sort_order,
      minInputTokens,
      maxInputTokens,
      minOutputTokens,
      maxOutputTokens,
      minTotalCost,
      maxTotalCost,
    ],
    queryFn: async () => {
      try {
        const params: Record<string, any> = {
          search,
          sort_by,
          sort_order,
        };
        if (typeof minInputTokens === 'number') params.min_input_tokens = minInputTokens;
        if (typeof maxInputTokens === 'number') params.max_input_tokens = maxInputTokens;
        if (typeof minOutputTokens === 'number') params.min_output_tokens = minOutputTokens;
        if (typeof maxOutputTokens === 'number') params.max_output_tokens = maxOutputTokens;
        if (typeof minTotalCost === 'number') params.min_total_cost = minTotalCost;
        if (typeof maxTotalCost === 'number') params.max_total_cost = maxTotalCost;

        const res = await get<any>('observability/models', { params });

        // Transform the API response to match our interface
        const models: ModelObservability[] = (res.data?.model_data || []).map(
          (model: any, index: number) => ({
            id: model.model_name || `model-${index}`,
            name: model.model_name,
            inputTokens: model.input_tokens || 0,
            outputTokens: model.output_tokens || 0,
            totalCost: model.total_cost || 0,
          })
        );

        return {
          models,
          total_count: models.length,
        };
      } catch (e) {
        console.error('Error fetching models observability data:', e);
        return {
          models: [],
          total_count: 0,
        };
      }
    },
    enabled: !disabled,
  });
};

export const useGetModelsMeta = () => {
  return useQuery({
    queryKey: ['observability-models-meta'],
    queryFn: async () => {
      try {
        const res = await get<any>('observability/models/meta');
        const data = res.data || {};

        return {
          min_input_tokens: data.min_input_tokens || 0,
          max_input_tokens: data.max_input_tokens || 0,
          min_output_tokens: data.min_output_tokens || 0,
          max_output_tokens: data.max_output_tokens || 0,
          min_cost: data.min_cost || 0,
          max_cost: data.max_cost || 0,
        };
      } catch (e) {
        console.error('Error fetching models meta data:', e);
        return {
          min_input_tokens: 0,
          max_input_tokens: 0,
          min_output_tokens: 0,
          max_output_tokens: 0,
          min_cost: 0,
          max_cost: 0,
        };
      }
    },
  });
};

export const useGetModelsTotalCost = (
  filters: {
    minInputTokens?: number;
    maxInputTokens?: number;
    minOutputTokens?: number;
    maxOutputTokens?: number;
    minTotalCost?: number;
    maxTotalCost?: number;
  } = {}
) => {
  return useQuery({
    queryKey: ['observability-models-summary', filters],
    queryFn: async () => {
      try {
        const params: Record<string, any> = {};
        if (typeof filters.minInputTokens === 'number')
          params.min_input_tokens = filters.minInputTokens;
        if (typeof filters.maxInputTokens === 'number')
          params.max_input_tokens = filters.maxInputTokens;
        if (typeof filters.minOutputTokens === 'number')
          params.min_output_tokens = filters.minOutputTokens;
        if (typeof filters.maxOutputTokens === 'number')
          params.max_output_tokens = filters.maxOutputTokens;
        if (typeof filters.minTotalCost === 'number') params.min_total_cost = filters.minTotalCost;
        if (typeof filters.maxTotalCost === 'number') params.max_total_cost = filters.maxTotalCost;

        const res = await get<any>('observability/models/summary', { params });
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
        console.error('Error fetching models total cost:', e);
        return '$0.00';
      }
    },
  });
};
