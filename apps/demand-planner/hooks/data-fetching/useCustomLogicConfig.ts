import { useQuery, useMutation } from "@tanstack/react-query";
import { get,  put } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { MainResponse } from "./types";

export interface CustomLogicTypeConfig {
  id: string;
  item_type: string;
  alpha_value: number;
}

// Hook to fetch custom logic type configurations
export const useCustomLogicConfig = (
  endpoint?: string,
  options?: { enabled?: boolean }
) => {
  return useQuery<MainResponse<CustomLogicTypeConfig[]>, Error>({
    queryKey: ["custom-logic-config", endpoint],
    queryFn: async () => {
      if (!endpoint) {
        throw new Error("Endpoint is required");
      }
      return await get<MainResponse<CustomLogicTypeConfig[]>>(endpoint);
    },
    enabled: options?.enabled !== false && !!endpoint,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook to save custom logic type configurations
export const useSaveCustomLogicConfig = () => {
  return useMutation<
    MainResponse<CustomLogicTypeConfig[]>,
    Error,
    {
      endpoint: string;
      data: CustomLogicTypeConfig[];
    }
  >({
    mutationFn: async ({ endpoint, data }) => {
      // Use PUT to update existing configurations
      return await put<MainResponse<CustomLogicTypeConfig[]>>(
        endpoint + '/bulk',
        {type_configs:data}
      );
    },
    onSuccess: (_, variables) => {
      // Invalidate the query cache
      queryClient.invalidateQueries({
        queryKey: ["custom-logic-config", variables.endpoint],
      });
    },
  });
};
