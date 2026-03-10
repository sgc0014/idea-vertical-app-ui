import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/http-client";
import { MainResponse } from "./types";

export interface ComparisonDataPoint {
  date: string;
  actual?: number;
  forecast?: number;
}

export interface ForecastTimeseriesItem {
  date: string;
  actual: number;
  type: "training" | "testing";
  forecast?: number;
}

export interface TableDataPoint {
  index: number;
  date: string;
  actual: number;
  forecast: number;
}

export interface ModelComparisonData {
  model_name: string;
  is_best_model: boolean;
  is_selected: boolean;
  error_metrics: {
    WAPE: number;
    MAPE: number;
    Bias: number;
    RMSE: number;
    weighted_score: number;
  };
  table_data: TableDataPoint[];
}

export interface ComparisonDataResponse {
  model_evaluations: ModelComparisonData[];
  weights: {
    MAPE: number;
    Bias: number;
    RMSE: number;
    WAPE: number;
  };
}



interface UseComparisonDataParams {
  mlBuilderId: string | null;
  runIdentifierId: string | null;
  yrWkNb: string | null;
  aggregatedColumn: string | null;
  enabled?: boolean;
}

export const useComparisonData = ({
  mlBuilderId,
  runIdentifierId,
  yrWkNb,
  aggregatedColumn,
  enabled = true,
}: UseComparisonDataParams) => {
  return useQuery<ComparisonDataResponse, Error>({
    queryKey: [
      "comparison-data",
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

      const endpoint = `/ml-builder/${mlBuilderId}/ml-runs/${runIdentifierId}/error-metrics/`;

      const response = await get<MainResponse<ComparisonDataResponse>>(
        endpoint,
        {
          params: {
            yr_wk_nb: yrWkNb,
            aggregated_column: aggregatedColumn,
          },
          useHorizonUrl: true,
        },
      );

      // Extract data from response
      let comparisonData: ComparisonDataResponse | null = null;
      if (response && typeof response === "object") {
        // Check if it's a MainResponse wrapper
        if ("data" in response && response.data) {
          comparisonData = response.data as ComparisonDataResponse;
        }
        // Check if it's the direct response structure
        else if ("model_evaluations" in response && "weights" in response) {
          comparisonData = response as ComparisonDataResponse;
        }
      }

      if (
        !comparisonData ||
        !comparisonData.model_evaluations ||
        comparisonData.model_evaluations.length === 0
      ) {
        return {
          model_evaluations: [],
          weights: {
            MAPE: 0.2,
            Bias: 0.4,
            RMSE: 0.2,
            WAPE: 0.2,
          },
        };
      }

      // Transform model evaluations to ensure proper structure
      const modelEvaluations: ModelComparisonData[] =
        comparisonData.model_evaluations.map((model) => ({
          model_name: model.model_name,
          is_best_model: model.is_best_model ?? false,
          is_selected: model.is_selected ?? false,
          error_metrics: model.error_metrics,
          table_data: model.table_data || [],
        }));

      return {
        model_evaluations: modelEvaluations,
        weights: comparisonData.weights || {
          MAPE: 0.2,
          Bias: 0.4,
          RMSE: 0.2,
          WAPE: 0.2,
        },
      };
    },
    enabled:
      enabled &&
      !!mlBuilderId &&
      !!runIdentifierId &&
      !!yrWkNb &&
      !!aggregatedColumn,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
