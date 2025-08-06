import { del, get, post, put } from '@/lib/http-client';
import queryClient from '@/lib/query-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MainResponse } from './types';

export interface Condition {
  field: string;
  operator: string;
  value: string;
  mergeOperator?: 'and' | 'or';
}

export interface ConditionGroup {
  conditions: Condition[];
}

export interface Resource {
  id: string;
  name: string;
  description: string;
  entity_id: string;
  condition: {
    logic: string;
    rules: Array<{
      logic: string;
      rules: Array<{
        field: string;
        name: string;
        value: string;
        operator: string;
      }>;
    }>;
  };
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}

export interface ResourceMeta {
  entities: Array<{
    label: string;
    value: string;
  }>;
  fields: Array<{
    label: string;
    value: string;
  }>;
  operators: Array<{
    label: string;
    value: string;
  }>;
}

// Get all resources with pagination, search, and sorting
export const useResources = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  disabled?: boolean;
}) => {
  const {
    page,
    pageSize,
    search = '',
    sort_by = '',
    sort_order = 'asc',
    disabled = false,
  } = options || {};

  // If page and pageSize are not provided, fetch all resources without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery<
    MainResponse<{
      resources: Resource[];
      page: number;
      page_size: number;
      total_count: number;
    }>,
    Error
  >({
    queryKey: ['resources', page, pageSize, search, sort_by, sort_order, shouldFetchAll],
    queryFn: () => {
      if (shouldFetchAll) {
        // Fetch all resources without pagination params
        return get('/resources/fetch');
      } else {
        // Fetch with pagination params
        return get('/resources/fetch', {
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
    enabled: !disabled,
  });
};

// Add new resource
export const useAddResource = () => {
  return useMutation<
    MainResponse<Resource>,
    Error,
    {
      name: string;
      description: string;
      entity_id: string;
      condition: {
        logic: string;
        rules: Array<{
          logic: string;
          rules: Array<{
            field: string;
            name: string;
            value: string;
            operator: string;
          }>;
        }>;
      };
    }
  >({
    mutationFn: data => post('/resources/create', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
  });
};

// Update resource
export const useUpdateResource = () => {
  return useMutation<
    MainResponse<Resource>,
    Error,
    {
      id: string;
      data: {
        name?: string;
        description?: string;
        entity_id?: string;
        condition?: {
          logic: string;
          rules: Array<{
            logic: string;
            rules: Array<{
              field: string;
              name: string;
              value: string;
              operator: string;
            }>;
          }>;
        };
      };
    }
  >({
    mutationFn: ({ id, data }) => put(`/resources/${id}/update`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
  });
};

// Delete resource
export const useDeleteResource = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: id => del(`/resources/${id}/delete`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
  });
};

// Bulk delete resources
export const useBulkDeleteResources = () => {
  return useMutation<MainResponse<void>, Error, { resource_ids: string[] }>({
    mutationFn: async ({ resource_ids }) => {
      return await del('/resources/bulk_delete', { resource_ids });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
  });
};

export interface Entity {
  id: string;
  name: string;
  description: string;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}

export const useGetEntities = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  disabled?: boolean;
}) => {
  const { disabled = false } = options || {};

  // Always fetch all entities - pagination params are ignored
  return useQuery<MainResponse<{ entities: Entity[]; pagination?: { totalCount: number } }>, Error>(
    {
      queryKey: ['entities', 'all'],
      queryFn: () => get('/entities/fetch'),
      enabled: !disabled,
    }
  );
};

export interface EntityAttribute {
  id: string;
  attribute_id: string;
  attribute: string;
}

export const useGetEntityAttributes = (entityId?: string) => {
  return useQuery<MainResponse<{ attributes: EntityAttribute[] }>, Error>({
    queryKey: ['entity-attributes', entityId],
    queryFn: () => get(`/entities/${entityId}/attributes/fetch`),
    enabled: !!entityId,
  });
};

export interface AttributeCondition {
  id: string;
  entity_attribute_id: string;
  condition: string;
  data_type: 'STRING' | 'ARRAY';
  category: 'USER_INPUT' | 'API_DROP_DOWN';
  endpoint: string | null;
}

export const useGetAttributeConditions = (attributeId?: string) => {
  return useQuery<MainResponse<{ conditions: AttributeCondition[] }>, Error>({
    queryKey: ['attribute-conditions', attributeId],
    queryFn: () => {
      if (!attributeId || attributeId.trim() === '') {
        throw new Error('Attribute ID is required');
      }
      return get(`/entities/attributes/${attributeId}/conditions`);
    },
    enabled: !!attributeId && attributeId.trim() !== '',
  });
};

// Hook to fetch API dropdown data for conditions
export const useGetApiDropdownData = (endpoint?: string) => {
  return useQuery<
    MainResponse<{
      projects?: Array<{ id: string; name: string }>;
      data?: Array<{ id: string; name: string }>;
      [key: string]: any;
    }>,
    Error
  >({
    queryKey: ['api-dropdown-data', endpoint],
    queryFn: () => {
      if (!endpoint || endpoint.trim() === '') {
        throw new Error('Endpoint is required');
      }
      return get(endpoint);
    },
    enabled: !!endpoint && endpoint.trim() !== '',
  });
};
