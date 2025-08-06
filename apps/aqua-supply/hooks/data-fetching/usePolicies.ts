import { del, get, post, put } from '@/lib/http-client';
import queryClient from '@/lib/query-client';
import { useMutation, useQuery, UseQueryResult } from '@tanstack/react-query';
import { MainResponse } from './types';
import { useInfiniteSelect, InfiniteSelectConfig } from '@/hooks/use-infinite-select';

interface Policy {
  id: string;
  name: string;
  description: string;
  resource_entity: { id: string; name: string };
  entity_type: 'agent' | 'workflow' | 'dashboard' | 'knowledge_base';
  actions: string[];
  roles: Array<{ id: string; name: string }>;
  last_modified: string;
}

interface AddPolicyData {
  name: string;
  description: string;
  resource_id: string;
  actions: string[];
  roles: string[];
}

// Get all policies with pagination, search, sorting, and filters
export const usePolicies = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  resource_entity?: string[];
  actions?: string[];
  roles?: string[];
  disabled?: boolean;
}): UseQueryResult<MainResponse<any>, Error> => {
  const {
    page,
    pageSize,
    search = '',
    sort_by = '',
    sort_order = 'asc',
    resource_entity,
    actions,
    roles,
    disabled = false,
  } = options || {};

  // If page and pageSize are not provided, fetch all policies without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery<MainResponse<any>, Error>({
    queryKey: [
      'policies',
      page,
      pageSize,
      search,
      sort_by,
      sort_order,
      resource_entity,
      actions,
      roles,
    ],
    queryFn: async () => {
      if (shouldFetchAll) {
        // Fetch all policies without pagination params
        const response = await get<any>('/policy/fetch');

        // Transform the response to match the expected structure
        const policies = (response.data?.data || []).map((policy: any) => ({
          id: policy.id,
          name: policy.name,
          description: policy.description || '',
          resource_entity: policy.Resources
            ? { id: policy.Resources.id, name: policy.Resources.name }
            : { id: '', name: '' },
          entity_type: policy.entity?.name?.toLowerCase() as
            | 'agent'
            | 'workflow'
            | 'dashboard'
            | 'knowledge_base',
          actions: policy.actions || [],
          roles: Array.isArray(policy.roles)
            ? policy.roles.map((role: any) => ({ id: role.id, name: role.name }))
            : [],
          last_modified: policy.last_modified || new Date().toISOString(),
        }));

        return {
          ...response,
          data: policies,
          pagination: {
            totalCount: response.data?.total_count || policies.length,
            page: response.data?.page || 1,
            pageSize: response.data?.page_size || policies.length,
            totalPages:
              response.data?.total_count && response.data?.page_size
                ? Math.ceil(response.data.total_count / response.data.page_size)
                : 1,
          },
        } as MainResponse<any>;
      } else {
        // Fetch with pagination, search, sorting, and filter params
        // Build params with arrays as multiple query params
        const params: Record<string, any> = {
          page: String(page || 1),
          page_size: String(pageSize || 10),
          ...(search ? { search } : {}),
          ...(sort_by ? { sort_by } : {}),
          ...(sort_order ? { sort_order } : {}),
        };
        if (resource_entity && resource_entity.length > 0) params.resource_entity = resource_entity;
        if (actions && actions.length > 0) params.actions = actions;
        if (roles && roles.length > 0) params.roles = roles;
        const response = await get<any>('/policy/fetch', { params });

        // Transform the response to match the expected structure
        const policies = (response.data?.data || []).map((policy: any) => ({
          id: policy.id,
          name: policy.name,
          description: policy.description || '',
          resource_entity: policy.Resources
            ? { id: policy.Resources.id, name: policy.Resources.name }
            : { id: '', name: '' },
          entity_type: policy.entity?.name?.toLowerCase() as
            | 'agent'
            | 'workflow'
            | 'dashboard'
            | 'knowledge_base',
          actions: policy.actions || [],
          roles: Array.isArray(policy.roles)
            ? policy.roles.map((role: any) => ({ id: role.id, name: role.name }))
            : [],
          last_modified: policy.last_modified || new Date().toISOString(),
        }));

        return {
          ...response,
          data: policies,
          pagination: {
            totalCount: response.data?.total_count || policies.length,
            page: response.data?.page || 1,
            pageSize: response.data?.page_size || policies.length,
            totalPages:
              response.data?.total_count && response.data?.page_size
                ? Math.ceil(response.data.total_count / response.data.page_size)
                : 1,
          },
        } as MainResponse<any>;
      }
    },
    enabled: !disabled,
  });
};

// Add new policy
export const useAddPolicy = () => {
  return useMutation<MainResponse<Policy>, Error, AddPolicyData>({
    mutationFn: data => post('/policy/create', data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['policies'] });
    },
  });
};

// Update policy
export const useUpdatePolicy = () => {
  return useMutation<
    MainResponse<Policy>,
    Error,
    {
      id: string;
      data: Partial<AddPolicyData>;
    }
  >({
    mutationFn: ({ id, data }) => put(`/policy/${id}/update`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['policies'] });
    },
  });
};

// Delete policy
export const useDeletePolicy = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: id => del(`/policy/${id}/delete`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['policies'] });
    },
  });
};

// Bulk delete policies
export const useBulkDeletePolicies = () => {
  return useMutation<MainResponse<void>, Error, { policy_ids: string[] }>({
    mutationFn: async ({ policy_ids }) => {
      return await del('/policy/bulk_delete', { policy_ids });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['policies'] });
    },
  });
};

// Available actions for policies
export const AVAILABLE_ACTIONS = ['create', 'update', 'view', 'converse', 'delete'];

// Infinite policies hook for multi-select dropdowns
export const useInfinitePolicies = () => {
  const infiniteConfig: InfiniteSelectConfig = {
    fetchData: async ({ page, page_size, search }) => {
      const response = await get<{
        data: {
          data: Array<{ id: string; name: string }>;
          pagination?: { totalCount: number };
        };
      }>('/policy/fetch', {
        params: {
          page: String(page),
          page_size: String(page_size),
          ...(search ? { search } : {}),
        },
      });

      const hasMore = response.data.data.length === page_size;

      return {
        data: response.data.data.map(policy => ({
          label: policy.name,
          value: policy.id,
        })),
        hasMore,
        total: response.data.pagination?.totalCount,
      };
    },
    pageSize: 10,
    searchDebounceMs: 300,
    enableSearch: true,
    loadOnInit: true,
  };

  return useInfiniteSelect(infiniteConfig);
};
