import { useMutation, useQuery } from "@tanstack/react-query";
import { get, post } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { MainResponse } from "./types";

export interface  ForecastDataItem {
  historical_forecast?: number;
  source_forecast?: number;
  customer_item_number: number;
  item_name: string;
  demand: number;
  yr_wk_number: string;
  sku: string;
  system_forecast: number;
  final_forecast: number;
  safety_stock: number;
  adjustments: number;
  promotions: boolean;
  is_locked: boolean;
  is_frozen: boolean;
  notes: string;
  batch_group_identifier: string;
  forcasted_week_number: number;  
  Seasonality: number;
  Replenishment: number;
  avg_13_week_sales: number;
  avg_52_week_fcst: number;
  store_count: number;
  avg_u_s_wk: number;
  adj_u_s_wk: number;
  holiday_weights: number;
  number_of_holidays: number;
  promotion_weights: number;

}

interface UseForecastDataParams {
  mlBuilderId: string | null;
  sku?: string | null;
  category: "history" | "future";
  enabled?: boolean;
  batchGroupIdentifier?: string | null;
  forecastedWeekNumber?: string | null;
}

export const useForecastData = ({
  mlBuilderId,
  sku,
  category,
  enabled = true,
  batchGroupIdentifier,
  forecastedWeekNumber,
}: UseForecastDataParams) => {
  // For history category, sku is required. For future, sku is optional.
  const isHistory = category === "history";
  const requiresSku = isHistory;
  // For future category, batchGroupIdentifier and forecastedWeekNumber are required
  const isFuture = category === "future";
  const requiresVersionParams =
    isFuture && !!batchGroupIdentifier && !!forecastedWeekNumber;
  const shouldEnable =
    enabled &&
    !!mlBuilderId &&
    (!requiresSku || !!sku) &&
    (!isFuture || requiresVersionParams);

  return useQuery<MainResponse<{ data: ForecastDataItem[] }>, Error>({
    queryKey: [
      "forecast-data",
      mlBuilderId,
      sku,
      category,
      batchGroupIdentifier,
      forecastedWeekNumber,
    ],
    queryFn: async () => {
      if (!mlBuilderId) {
        throw new Error("ML Builder ID is required");
      }
      if (requiresSku && !sku) {
        throw new Error("SKU is required for history category");
      }
      if (isFuture && (!batchGroupIdentifier || !forecastedWeekNumber)) {
        throw new Error(
          "batch_group_identifier and forcasted_week_number are required for future category"
        );
      }
      const params: Record<string, string> = {
        category,
      };
      // Only include sku in params if provided
      if (sku) {
        params.sku = sku;
      }
      // Include version params for future category
      if ((isFuture || isHistory) && batchGroupIdentifier && forecastedWeekNumber) {
        params.batch_group_identifier = batchGroupIdentifier;
        params.forcasted_week_number = forecastedWeekNumber;
      }
      return await get<MainResponse<{ data: ForecastDataItem[] }>>(
        `/ml-builder/${mlBuilderId}`,
        {
          params,
        }
      );
    },
    enabled: shouldEnable,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
};

export interface SaveForecastDataPayload {
  sku: string;
  data: ForecastDataItem[];
}

// Hook to save forecast data
export const useSaveForecastData = () => {
  return useMutation<
    MainResponse<void>,
    Error,
    { mlBuilderId: string; payload: SaveForecastDataPayload }
  >({
    mutationFn: async ({ mlBuilderId, payload }) => {
      if (!mlBuilderId) {
        throw new Error("ML Builder ID is required");
      }
      return await post<MainResponse<void>>(
        `/ml-builder/${mlBuilderId}`,
        payload
      );
    },
    onSuccess: (_, variables) => {
      // Invalidate forecast data queries to refetch after save
      queryClient.invalidateQueries({
        queryKey: ["forecast-data", variables.mlBuilderId],
      });
    },
  });
};
