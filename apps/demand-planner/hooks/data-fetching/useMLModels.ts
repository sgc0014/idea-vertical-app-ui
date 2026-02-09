import { useQuery } from "@tanstack/react-query";
import { get, post } from "@/lib/http-client";
import { MainResponse } from "./types";
import type { ForecastingModel } from "@/components/configure-sources/forecasting-models-selector";

export interface MLModelResponse {
  id: string;
  algorithm: string;
  default_parameters: any;
  type: "STATISTICAL" | "ML" | "HYBRID" | string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Transform API response to ForecastingModel format
const transformMLModel = (model: MLModelResponse): ForecastingModel => {
  return {
    id: model.id,
    name: model.algorithm,
    type: model.type,
    default_parameters: model.default_parameters || null,
  };
};

// Hook to fetch ML models from API
export const useMLModels = (
  apiConfig?: {
    apiEndpoint: string;
    method?: "GET" | "POST";
    headers?: Record<string, string>;
    requestBody?: Record<string, any>;
  },
  options?: { enabled?: boolean }
) => {
  return useQuery<ForecastingModel[], Error>({
    queryKey: ["ml-models", apiConfig?.apiEndpoint, apiConfig?.requestBody],
    queryFn: async () => {
      if (!apiConfig) {
        return [];
      }

      const method = apiConfig.method || "GET";
      const response = await (method === "POST"
        ? post<MainResponse<MLModelResponse[]>>(
            apiConfig.apiEndpoint,
            apiConfig.requestBody,
            {
              headers: apiConfig.headers,
              useHorizonUrl: true,
            }
          )
        : get<MainResponse<MLModelResponse[]>>(apiConfig.apiEndpoint, {
            headers: apiConfig.headers,
            useHorizonUrl: true,
          }));

      // Filter only active models and transform them
      const activeModels = (response.data || []).filter(
        (model) => model.is_active
      );
      return activeModels.map(transformMLModel);
    },
    enabled: options?.enabled !== false && !!apiConfig,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
