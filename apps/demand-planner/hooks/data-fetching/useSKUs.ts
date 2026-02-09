import { useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";
import { get } from "@/lib/http-client";

export interface SKUItem {
  sku: string;
  item_number?: string;
  item_name?: string;
}

export interface SKUResponse {
  ml_builder_id: string;
  ml_builder_name: string;
  datasource_name: string;
  table_name: string;
  skus_details: SKUItem[];
  count: number;
}

// Hook to fetch SKUs for a specific ML builder (demand source)
export const useSKUs = (
  mlBuilderId: string | null,
  options?: { enabled?: boolean }
) => {
  return useQuery<MainResponse<SKUResponse>, Error>({
    queryKey: ["skus", mlBuilderId],
    queryFn: async () => {
      if (!mlBuilderId) {
        throw new Error("ML Builder ID is required");
      }
            
      // Original API call (commented out for now)
      return await get(`/ml-builder/${mlBuilderId}/skus`);
    },
    enabled: options?.enabled !== false && !!mlBuilderId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
