import { del, get, patch, post } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";

export interface DemandSource {
  id: string;
  display_name: string;
  data_sources: any[];
  publish_target: any;
  description?: string;
  type: string;
  category: string;
  additional_config: {
    planning_flags: Record<string, any>;
    forecasting_parameters: Record<string, any>;
    adjustment_settings: Record<string, any>;
    table_config?: {
      historical_table: Record<string, string>;
      future_table: Record<string, string>;
    };
  };
  forecasting_models: any[];
  created_at?: string;
  /** When false, demand source was modified but generate forecast was not triggered */
  is_executed?: boolean;
  status?: string;
}

import { CreateBuilderPayload } from "@/utilities/transform-demand-source-payload";

export interface UpdateDemandSourcePayload extends CreateBuilderPayload {
  id: string;
}

export interface PaginatedBuildersData {
  builders: DemandSource[];
  page: number;
  page_size: number;
  total_count: number;
}

export type DemandSourcesSortBy = "display_name" | "created_at";
export type DemandSourcesSortOrder = "asc" | "desc";

interface UseDemandSourcesOptions {
  enabled?: boolean;
  page?: number;
  pageSize?: number;
  /** Search keyword sent to API as `search` query param */
  search?: string;
  sortBy?: DemandSourcesSortBy;
  sortOrder?: DemandSourcesSortOrder;
}

const DEMAND_SOURCES_PAGE_SIZE = 10;

// Hook to fetch demand sources list
export const useDemandSources = (options?: UseDemandSourcesOptions) => {
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? DEMAND_SOURCES_PAGE_SIZE;
  const search = options?.search?.trim() || undefined;
  const sortBy = options?.sortBy;
  const sortOrder = options?.sortOrder ?? "asc";

  return useQuery<MainResponse<PaginatedBuildersData>, Error>({
    queryKey: ["demand-sources-list", page, pageSize, search, sortBy, sortOrder],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("page_size", String(pageSize));
      if (search) params.set("search", search);
      if (sortBy) {
        params.set("sort_by", sortBy);
        params.set("sort_order", sortOrder);
      }
      return await get(
        `/ml-builder/builders/?${params.toString()}`,
        { useHorizonUrl: true }
      );
    },
    enabled: options?.enabled !== false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

interface UseDemandSourcesInfiniteOptions {
  enabled?: boolean;
  pageSize?: number;
}

// Hook to fetch demand sources with infinite scroll (e.g. for selectors)
export const useDemandSourcesInfinite = (
  options?: UseDemandSourcesInfiniteOptions
) => {
  const pageSize = options?.pageSize ?? DEMAND_SOURCES_PAGE_SIZE;

  return useInfiniteQuery<MainResponse<PaginatedBuildersData>, Error>({
    queryKey: ["demand-sources-list-infinite", pageSize],
    queryFn: async ({ pageParam }) => {
      return await get(
        `/ml-builder/builders/?page=${pageParam}&page_size=${pageSize}`,
        { useHorizonUrl: true }
      );
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { page, page_size, total_count } = lastPage.data;
      const nextPage = page + 1;
      if ((page - 1) * page_size + lastPage?.data?.builders?.length >= total_count)
        return undefined;
      return nextPage;
    },
    enabled: options?.enabled !== false,
    staleTime: 5 * 60 * 1000,
  });
};

// Hook to fetch a single demand source by ID
export const useGetDemandSource = (id: string | null) => {
  return useQuery<MainResponse<DemandSource>, Error>({
    queryKey: ["demand-source", id],
    queryFn: async () => {
      return await get(`/ml-builder/builders/${id}`, { useHorizonUrl: true });
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook to create a demand source
export const useCreateDemandSource = () => {
  return useMutation<MainResponse<DemandSource>, Error, CreateBuilderPayload>({
    mutationFn: async (data) => {
      return await post("/ml-builder/builders", data, { useHorizonUrl: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["demand-sources-list"] });
    },
  });
};

// Hook to update a demand source
export const useUpdateDemandSource = () => {
  return useMutation<
    MainResponse<DemandSource>,
    Error,
    UpdateDemandSourcePayload
  >({
    mutationFn: async (data) => {
      const { id, ...payload } = data;
      return await patch(`/ml-builder/builders/${id}`, payload, {
        useHorizonUrl: true,
      });
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["demand-sources-list"],
      });

      queryClient.setQueryData<MainResponse<DemandSource>>(
        ["demand-source", variables.id],
        response
      );
    },
  });
};

// Hook to delete a demand source
export const useDeleteDemandSource = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: async (id) => {
      return await del(`/ml-builder/builders/${id}`, undefined, {
        useHorizonUrl: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["demand-sources-list"] });
    },
  });
};
