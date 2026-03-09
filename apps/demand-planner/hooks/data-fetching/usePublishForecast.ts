import { useMutation, useQuery } from "@tanstack/react-query";
import { get, post, del } from "@/lib/http-client";
import { MainResponse } from "./types";
import queryClient from "@/lib/query-client";

// Hook to publish forecast
export const usePublishForecast = () => {
  return useMutation<MainResponse<void>, Error, { mlBuilderId: string }>({
    mutationFn: async ({ mlBuilderId }) => {
      if (!mlBuilderId) {
        throw new Error("ML Builder ID is required");
      }
      return await post<MainResponse<void>>(
        `/ml-builder/${mlBuilderId}/publish`
      );
    },
    onSuccess: () => {
      // Invalidate forecast data queries to refetch after save
      queryClient.invalidateQueries({
        queryKey: ["publish-status"],
      });
    },
  });
};

// Hook to unpublish forecast
export const useUnpublishForecast = () => {
  return useMutation<MainResponse<void>, Error, { demandSourceId: string }>({
    mutationFn: async ({ demandSourceId }) => {
      if (!demandSourceId) {
        throw new Error("Demand Source ID is required");
      }
      return await del<MainResponse<void>>(`/ml-builder/unpublish`, {
        demand_source_id: demandSourceId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["publish-status"],
      });
    },
  });
};

interface PublishStatusResponse {
  is_published: boolean;
}

// Hook to check if forecast is already published
export const usePublishStatus = (
  mlBuilderId: string,
  options?: { enabled?: boolean }
) => {
  return useQuery<MainResponse<PublishStatusResponse>, Error>({
    queryKey: ["publish-status", mlBuilderId],
    queryFn: async () => {
      if (!mlBuilderId) {
        throw new Error("ML Builder ID is required");
      }
      return await get<MainResponse<PublishStatusResponse>>(
        `/ml-builder/${mlBuilderId}/is-published`
      );
    },
    enabled: options?.enabled !== false && !!mlBuilderId,
    staleTime: 30 * 1000, // 30 seconds
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });
};
