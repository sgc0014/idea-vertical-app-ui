import { del, get, post, put } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";
import {
  useInfiniteSelect,
  InfiniteSelectConfig,
} from "@/hooks/use-infinite-select";

export interface Role {
  id: string;
  name: string;
  description: string;
  access_config?: Array<{
    name: string;
    values: string[];
  }>;
  users: {
    id: string;
    name: string;
    avatar?: string;
  }[];
  policies: {
    id: string;
    name: string;
  }[];
  groups: {
    id: string;
    name: string;
  }[];
  last_modified: string;
}

interface AddRoleData {
  name: string;
  description: string;
  users: string[];
  policies: string[];
  groups: string[];
}

// Get all roles (no mocks, always use API)
export const useRoles = (options?: {
  page?: number;
  pageSize?: number;
  search?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  users?: string[];
  policies?: string[];
  groups?: string[];
  disabled?: boolean;
}) => {
  const {
    page,
    pageSize,
    search = "",
    sort_by = "",
    sort_order = "asc",
    users = [],
    policies = [],
    groups = [],
    disabled = false,
  } = options || {};

  // If page and pageSize are not provided, fetch all roles without pagination
  const shouldFetchAll = page === undefined && pageSize === undefined;

  return useQuery<MainResponse<Role[]>, Error>({
    queryKey: [
      "roles",
      page,
      pageSize,
      search,
      sort_by,
      sort_order,
      users,
      policies,
      groups,
    ],
    queryFn: async () => {
      if (shouldFetchAll) {
        // Fetch all roles without pagination params, but include filter params
        const params: any = {};

        // Add filter params if provided
        if (users.length > 0) {
          users.forEach((userId) => {
            params.users = params.users || [];
            params.users.push(userId);
          });
        }
        if (policies.length > 0) {
          policies.forEach((policyId) => {
            params.policies = params.policies || [];
            params.policies.push(policyId);
          });
        }
        if (groups.length > 0) {
          groups.forEach((groupId) => {
            params.groups = params.groups || [];
            params.groups.push(groupId);
          });
        }

        const response = await get<any>("/roles/fetch", {
          params: Object.keys(params).length > 0 ? params : undefined,
        });
        const roles = (response.data?.data || []).map((role: any) => ({
          id: role.id,
          name: role.name,
          description: role.description,
          access_config: role.access_config || [],
          users: role.users || [],
          policies: role.policies || [],
          groups: role.groups || [],
          last_modified:
            role.last_modified_at ||
            role.updated_on ||
            role.created_at ||
            new Date().toISOString(),
        }));
        return {
          ...response,
          data: roles,
          pagination: {
            totalCount: response.data?.total_count || roles.length,
            page: response.data?.page || 1,
            pageSize: response.data?.page_size || roles.length,
            totalPages:
              response.data?.total_count && response.data?.page_size
                ? Math.ceil(response.data.total_count / response.data.page_size)
                : 1,
          },
        };
      } else {
        // Fetch with pagination params
        const params: any = {
          page: String(page || 1),
          page_size: String(pageSize || 10),
          ...(search ? { search } : {}),
          ...(sort_by ? { sort_by } : {}),
          ...(sort_order ? { sort_order } : {}),
        };

        // Add filter params if provided
        if (users.length > 0) {
          users.forEach((userId) => {
            params.users = params.users || [];
            params.users.push(userId);
          });
        }
        if (policies.length > 0) {
          policies.forEach((policyId) => {
            params.policies = params.policies || [];
            params.policies.push(policyId);
          });
        }
        if (groups.length > 0) {
          groups.forEach((groupId) => {
            params.groups = params.groups || [];
            params.groups.push(groupId);
          });
        }

        const response = await get<any>("/roles/fetch", { params });
        const roles = (response.data?.data || []).map((role: any) => ({
          id: role.id,
          name: role.name,
          description: role.description,
          access_config: role.access_config || [],
          users: role.users || [],
          policies: role.policies || [],
          groups: role.groups || [],
          last_modified:
            role.last_modified_at ||
            role.updated_on ||
            role.created_at ||
            new Date().toISOString(),
        }));
        return {
          ...response,
          data: roles,
          pagination: {
            totalCount: response.data?.total_count || roles.length,
            page: response.data?.page || 1,
            pageSize: response.data?.page_size || roles.length,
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

// Add new role
export const useAddRole = () => {
  return useMutation<MainResponse<Role>, Error, AddRoleData>({
    mutationFn: async (data) => {
      const response = await post("/roles/create", data);
      return response as MainResponse<Role>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
};

// Update role
export const useUpdateRole = () => {
  return useMutation<
    MainResponse<Role>,
    Error,
    {
      id: string;
      data: Partial<AddRoleData>;
    }
  >({
    mutationFn: async ({ id, data }) => {
      const response = await put(`/roles/${id}/update`, data);
      return response as MainResponse<Role>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
};

// Delete role
export const useDeleteRole = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: async (id) => {
      const response = await del(`/roles/${id}/delete`);
      return response as MainResponse<void>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
};

// Bulk delete roles
export const useBulkDeleteRoles = () => {
  return useMutation<MainResponse<void>, Error, { role_ids: string[] }>({
    mutationFn: async ({ role_ids }) => {
      return await del("/roles/bulk_delete", { role_ids });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
  });
};

// Infinite roles hook for multi-select dropdowns
export const useInfiniteRoles = () => {
  const infiniteConfig: InfiniteSelectConfig = {
    fetchData: async ({ page, page_size, search }) => {
      const response = await get<{
        data: {
          data: Array<{ id: string; name: string }>;
          pagination?: { totalCount: number };
        };
      }>("/roles/fetch", {
        params: {
          page: String(page),
          page_size: String(page_size),
          ...(search ? { search } : {}),
        },
      });

      const hasMore = response.data.data.length === page_size;

      return {
        data: response.data.data.map((role) => ({
          label: role.name,
          value: role.id,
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
