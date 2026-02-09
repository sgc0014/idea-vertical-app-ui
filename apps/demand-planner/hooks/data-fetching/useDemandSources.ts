import { del, get, patch, post } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";

export interface DemandSource {
  id: string;
  name: string;
  data_sources: any[];
  publish_target: any;
  description?: string;
  type: string;
  category: string;
  additional_config: {
    planning_flags: Record<string, any>;
    forecasting_parameters: Record<string, any>;
    adjustment_settings: Record<string, any>;
  };
  forecasting_models: any[];
  created_at?: string;
}

import { CreateBuilderPayload } from "@/utilities/transform-demand-source-payload";

export interface UpdateDemandSourcePayload extends CreateBuilderPayload {
  id: string;
}

// Hook to fetch demand sources list
export const useDemandSources = (options?: { enabled?: boolean }) => {
  return useQuery<MainResponse<DemandSource[]>, Error>({
    queryKey: ["demand-sources-list"],
    queryFn: async () => {
      return await get("/ml-engine/builders", { useHorizonUrl: true });
    },
    enabled: options?.enabled !== false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook to fetch a single demand source by ID
export const useGetDemandSource = (id: string | null) => {
  return useQuery<MainResponse<DemandSource>, Error>({
    queryKey: ["demand-source", id],
    queryFn: async () => {
      return await get(`/ml-engine/builders/${id}`, { useHorizonUrl: true });
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook to create a demand source
export const useCreateDemandSource = () => {
  return useMutation<MainResponse<DemandSource>, Error, CreateBuilderPayload>({
    mutationFn: async (data) => {
      return await post("/ml-engine/builders", data, { useHorizonUrl: true });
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
      return await patch(`/ml-engine/builders/${id}`, payload, {
        useHorizonUrl: true,
      });
    },
    onSuccess: (response, variables) => {
      // Update the list cache directly to preserve order
      queryClient.setQueryData<MainResponse<DemandSource[]>>(
        ["demand-sources-list"],
        (oldData) => {
          if (!oldData?.data || !Array.isArray(oldData.data)) return oldData;

          // Find and update the item in the list while preserving order
          const updatedList = oldData.data.map((item) =>
            item.id === variables.id ? response.data : item
          );

          return {
            ...oldData,
            data: updatedList,
          };
        }
      );

      // Update the specific demand source query cache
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
      return await del(`/ml-engine/builders/${id}`, undefined, {
        useHorizonUrl: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["demand-sources-list"] });
    },
  });
};
