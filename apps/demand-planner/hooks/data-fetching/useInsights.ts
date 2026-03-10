import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/http-client";
import { MainResponse } from "./types";

export interface InsightsData {
  insights: string;
  model_count: number;
  experiment_id: string;
  ml_builder_id: string;
  run_identifier_id: string;
  aggregated_column: string;
  yr_wk_nb: string;
}

interface UseInsightsParams {
  mlBuilderId: string | null;
  runIdentifierId: string | null;
  yrWkNb: string | null;
  aggregatedColumn: string | null;
  enabled?: boolean;
}

export const useInsights = ({
  mlBuilderId,
  runIdentifierId,
  yrWkNb,
  aggregatedColumn,
  enabled = true,
}: UseInsightsParams) => {
  const shouldEnable =
    enabled &&
    !!mlBuilderId &&
    !!runIdentifierId &&
    !!yrWkNb &&
    !!aggregatedColumn;
 
  return useQuery<MainResponse<InsightsData>, Error>({
    queryKey: [
      "insights",
      mlBuilderId,
      runIdentifierId,
      yrWkNb,
      aggregatedColumn,
    ],
    queryFn: async () => {
      if (!mlBuilderId || !runIdentifierId) {
        throw new Error("ML Builder ID and Run Identifier ID are required");
      }
      if (!yrWkNb || !aggregatedColumn) {
        throw new Error("Week number and aggregated column are required");
      }

      return await get<MainResponse<InsightsData>>(
        `/ml-builder/${mlBuilderId}/ml-runs/${runIdentifierId}/insights`,
        {
          params: {
            yr_wk_nb: yrWkNb,
            aggregated_column: aggregatedColumn,
          },
          useHorizonUrl: true,
        }
      );
    },
    enabled: shouldEnable,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
