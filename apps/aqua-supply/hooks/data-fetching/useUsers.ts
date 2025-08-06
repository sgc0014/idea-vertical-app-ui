import { del, get, post, put } from '@/lib/http-client';
import queryClient from '@/lib/query-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MainResponse } from './types';
import { useInfiniteSelect, InfiniteSelectConfig } from '@/hooks/use-infinite-select';

export interface User {
  id: string;
  full_name: string;
  email: string;
  profile_image_url?: string;
  groups: { id: string; name: string }[];
  roles: { id: string; name: string }[];
  status: 'Active' | 'Inactive';
  last_modified: string;
}

// Get all users with pagination, search, sorting, and filters
export const useUsers = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  roles?: string[];
  groups?: string[];
  disabled?: boolean;
}) => {
  const {
    page,
    pageSize,
    search = '',
    sort_by = '',
    sort_order = 'asc',
    roles = [],
    groups = [],
    disabled = false,
  } = options || {};

  // If page and pageSize are not provided, fetch all users without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery<MainResponse<User[]>, Error>({
    queryKey: ['users', page, pageSize, search, sort_by, sort_order, roles, groups],
    queryFn: async () => {
      if (shouldFetchAll) {
        // Fetch all users without pagination params
        const response = await get<any>('/users/fetch');

        // Transform the response to match the expected structure
        const users = (response.data?.users || []).map((user: any) => ({
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          profile_image_url: user.profile_image_url,
          groups: (user.groups || []).map((g: any) => ({ id: g.id, name: g.name })),
          roles: (user.roles || []).map((r: any) => ({ id: r.id, name: r.name })),
          status: user.is_active ? 'Active' : 'Inactive',
          last_modified: user.updated_on || user.created_at || '',
        }));

        return {
          ...response,
          data: users,
          pagination: {
            totalCount:
              response.data?.pagination?.total_count || response.data?.total_count || users.length,
            page: response.data?.pagination?.page || 1,
            pageSize:
              response.data?.pagination?.pageSize ||
              response.data?.pagination?.page_size ||
              users.length,
            totalPages:
              response.data?.pagination?.totalPages || response.data?.pagination?.total_pages || 1,
          },
        } as MainResponse<User[]>;
      } else {
        // Fetch with pagination, search, sorting, and filter params
        const params: Record<string, any> = {
          page: String(page || 1),
          page_size: String(pageSize || 10),
          ...(search ? { search } : {}),
          ...(sort_by ? { sort_by } : {}),
          ...(sort_order ? { sort_order } : {}),
        };
        if (roles && roles.length > 0) params.roles = roles;
        if (groups && groups.length > 0) params.groups = groups;

        const response = await get<any>('/users/fetch', { params });

        // Transform the response to match the expected structure
        const users = (response.data?.users || []).map((user: any) => ({
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          profile_image_url: user.profile_image_url,
          groups: (user.groups || []).map((g: any) => ({ id: g.id, name: g.name })),
          roles: (user.roles || []).map((r: any) => ({ id: r.id, name: r.name })),
          status: user.is_active ? 'Active' : 'Inactive',
          last_modified: user.updated_on || user.created_at || '',
        }));

        return {
          ...response,
          data: users,
          pagination: {
            totalCount:
              response.data?.pagination?.totalCount ||
              response.data?.pagination?.total_count ||
              response.data?.total_count ||
              users.length,
            page: response.data?.pagination?.page || 1,
            pageSize:
              response.data?.pagination?.pageSize ||
              response.data?.pagination?.page_size ||
              users.length,
            totalPages:
              response.data?.pagination?.totalPages || response.data?.pagination?.total_pages || 1,
          },
        } as MainResponse<User[]>;
      }
    },
    enabled: !disabled,
  });
};

// Add new user
export const useAddUser = () => {
  return useMutation<
    MainResponse<User>,
    Error,
    { email: string; first_name: string; last_name: string; groups: string[]; roles: string[] }
  >({
    mutationFn: async data => {
      return await post('/users/create', { ...data, username: data.email });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

// Update user
export const useUpdateUser = () => {
  return useMutation<
    MainResponse<User>,
    Error,
    {
      id: string;
      data: {
        first_name?: string;
        last_name?: string;
        groups?: string[];
        roles?: string[];
        status?: 'Active' | 'Inactive';
        is_active?: boolean;
      };
    }
  >({
    mutationFn: async ({ id, data }) => {
      // If status is present, convert to isActive boolean
      let payload = { ...data };
      if ('status' in data) {
        payload = {
          ...payload,
          is_active: data.status === 'Active',
        };
        delete payload.status;
      }
      return await put(`/users/${id}/update`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

// Delete user
export const useDeleteUser = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: async id => {
      return await del(`/users/${id}/delete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

// Bulk delete users
export const useBulkDeleteUsers = () => {
  return useMutation<MainResponse<void>, Error, { user_ids: string[] }>({
    mutationFn: async ({ user_ids }) => {
      return await del('/users/bulk_delete', { user_ids });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

// Infinite users hook for multi-select dropdowns
export const useInfiniteUsers = () => {
  const infiniteConfig: InfiniteSelectConfig = {
    fetchData: async ({ page, page_size, search }) => {
      const response = await get<{
        data: {
          users: Array<{ id: string; full_name: string; profile_image_url?: string }>;
          pagination?: { totalCount: number };
        };
      }>('/users/fetch', {
        params: {
          page: String(page),
          page_size: String(page_size),
          ...(search ? { search } : {}),
        },
      });

      const hasMore = response.data.users.length === page_size;

      return {
        data: response.data.users.map(user => ({
          label: user.full_name,
          value: user.id,
          imageUrl: user.profile_image_url || undefined,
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
