import { del, get, post, put } from '@/lib/http-client';
import queryClient from '@/lib/query-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MainResponse } from './types';
import { useInfiniteSelect, InfiniteSelectConfig } from '@/hooks/use-infinite-select';

export interface Group {
  id: string;
  name: string;
  description: string;
  users: {
    id: string;
    name: string;
    profile_image_url?: string;
  }[];
  roles: {
    id: string;
    name: string;
  }[];
  created_by?: string;
  created_at?: string;
  last_modified_at?: string;
  last_modified: string;
}

interface AddGroupData {
  name: string;
  description: string;
  users: string[];
  roles: string[];
}

// Get all groups with pagination, search, sorting, and filters
export const useGroups = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  users?: string[];
  roles?: string[];
  disabled?: boolean;
}) => {
  const {
    page,
    pageSize,
    search = '',
    sort_by = '',
    sort_order = 'asc',
    users = [],
    roles = [],
    disabled = false,
  } = options || {};

  // If page and pageSize are not provided, fetch all groups without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery<MainResponse<Group[]>, Error>({
    queryKey: ['groups', page, pageSize, search, sort_by, sort_order, users, roles],
    queryFn: async () => {
      if (shouldFetchAll) {
        // Fetch all groups without pagination params
        const response = await get<any>('/groups/fetch');

        // Transform the response to match the expected structure
        const groups = (response.data?.data || []).map((group: any) => ({
          id: group.id,
          name: group.name,
          description: group.description || '',
          users: Array.isArray(group.users)
            ? group.users.map((user: any) => ({
                id: user.id,
                name: user.name,
                profile_image_url: user.profile_image_url,
              }))
            : [],
          roles: Array.isArray(group.roles)
            ? group.roles.map((role: any) => ({ id: role.id, name: role.name }))
            : [],
          created_by: group.created_by,
          created_at: group.created_at,
          last_modified_at: group.last_modified_at,
          last_modified:
            group.last_modified_at ||
            group.updated_on ||
            group.created_at ||
            new Date().toISOString(),
        }));

        return {
          ...response,
          data: groups,
          pagination: {
            totalCount: response.data?.total_count || groups.length,
            page: response.data?.page || 1,
            pageSize: response.data?.page_size || groups.length,
            totalPages:
              response.data?.total_count && response.data?.page_size
                ? Math.ceil(response.data.total_count / response.data.page_size)
                : 1,
          },
        } as MainResponse<Group[]>;
      } else {
        // Fetch with pagination, search, sorting, and filter params
        const params: Record<string, any> = {
          page: String(page || 1),
          page_size: String(pageSize || 10),
          ...(search ? { search } : {}),
          ...(sort_by ? { sort_by } : {}),
          ...(sort_order ? { sort_order } : {}),
        };
        if (users && users.length > 0) params.users = users;
        if (roles && roles.length > 0) params.roles = roles;

        const response = await get<any>('/groups/fetch', { params });

        // Transform the response to match the expected structure
        const groups = (response.data?.data || []).map((group: any) => ({
          id: group.id,
          name: group.name,
          description: group.description || '',
          users: Array.isArray(group.users)
            ? group.users.map((user: any) => ({
                id: user.id,
                name: user.name,
                profile_image_url: user.profile_image_url,
              }))
            : [],
          roles: Array.isArray(group.roles)
            ? group.roles.map((role: any) => ({ id: role.id, name: role.name }))
            : [],
          created_by: group.created_by,
          created_at: group.created_at,
          last_modified_at: group.last_modified_at,
          last_modified:
            group.last_modified_at ||
            group.updated_on ||
            group.created_at ||
            new Date().toISOString(),
        }));

        return {
          ...response,
          data: groups,
          pagination: {
            totalCount: response.data?.total_count || groups.length,
            page: response.data?.page || 1,
            pageSize: response.data?.page_size || groups.length,
            totalPages:
              response.data?.total_count && response.data?.page_size
                ? Math.ceil(response.data.total_count / response.data.page_size)
                : 1,
          },
        } as MainResponse<Group[]>;
      }
    },
    enabled: !disabled,
  });
};

// Add new group
export const useAddGroup = () => {
  return useMutation<MainResponse<Group>, Error, AddGroupData>({
    mutationFn: data => post('/groups/create', data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['groups'] });
    },
  });
};

// Update group
export const useUpdateGroup = () => {
  return useMutation<
    MainResponse<Group>,
    Error,
    {
      id: string;
      data: Partial<AddGroupData>;
    }
  >({
    mutationFn: ({ id, data }) => put(`/groups/${id}/update`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
    },
  });
};

// Delete group
export const useDeleteGroup = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: id => del(`/groups/${id}/delete`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
    },
  });
};

// Bulk delete groups
export const useBulkDeleteGroups = () => {
  return useMutation<MainResponse<void>, Error, { group_ids: string[] }>({
    mutationFn: async ({ group_ids }) => {
      return await del('/groups/bulk_delete', { group_ids });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
    },
  });
};

// Infinite groups hook for multi-select dropdowns
export const useInfiniteGroups = () => {
  const infiniteConfig: InfiniteSelectConfig = {
    fetchData: async ({ page, page_size, search }) => {
      const response = await get<{
        data: {
          data: Array<{ id: string; name: string }>;
          pagination?: { totalCount: number };
        };
      }>('/groups/fetch', {
        params: {
          page: String(page),
          page_size: String(page_size),
          ...(search ? { search } : {}),
        },
      });

      const hasMore = response.data.data.length === page_size;

      return {
        data: response.data.data.map(group => ({
          label: group.name,
          value: group.id,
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
