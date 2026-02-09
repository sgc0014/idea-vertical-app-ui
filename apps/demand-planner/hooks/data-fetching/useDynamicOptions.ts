import { useQuery } from "@tanstack/react-query";
import { get, post } from "@/lib/http-client";
import { MainResponse } from "./types";

export interface OptionItem {
  value: string;
  label: string;
}

// Generic interface for API responses that can be transformed to options
interface ApiResponseItem {
  id: string;
  name?: string;
  label?: string;
  value?: string;
  [key: string]: any; // Allow other properties
}

// Transform API response to options format
// Supports multiple response formats:
// 1. { id, name } -> { value: id, label: name }
// 2. { id, label } -> { value: id, label: label }
// 3. { value, label } -> { value, label }
// 4. Array of strings -> { value: string, label: string }
const transformToOptions = (data: any[]): OptionItem[] => {
  if (!Array.isArray(data)) return [];

  return data.map((item: any) => {
    // If it's already in the correct format
    if (item.value && item.label) {
      return { value: String(item.value), label: String(item.label) };
    }
    
    // If it's a string, use it as both value and label
    if (typeof item === "string") {
      return { value: item, label: item };
    }
    
    // If it's an object with id and name/label
    if (item.id) {
      return {
        value: String(item.id),
        label: String(item.name || item.label || item.id),
      };
    }
    
    // Fallback: try to find common properties
    const keys = Object.keys(item);
    const valueKey = keys.find((k) => k.toLowerCase().includes("id") || k.toLowerCase().includes("value"));
    const labelKey = keys.find((k) => k.toLowerCase().includes("name") || k.toLowerCase().includes("label"));
    
    if (valueKey && labelKey) {
      return {
        value: String(item[valueKey]),
        label: String(item[labelKey]),
      };
    }
    
    // Last resort: use first property as value and second as label
    if (keys.length >= 2) {
      return {
        value: String(item[keys[0]]),
        label: String(item[keys[1]]),
      };
    }
    
    // If nothing matches, return id-based option
    return {
      value: String(item.id || JSON.stringify(item)),
      label: String(item.name || item.label || item.id || JSON.stringify(item)),
    };
  });
};

// Hook to fetch options dynamically from API using apiConfig
export const useDynamicOptions = (
  fieldId: string,
  apiConfig?: {
    apiEndpoint: string;
    method?: "GET" | "POST";
    headers?: Record<string, string>;
    requestBody?: Record<string, any>;
  },
  options?: { enabled?: boolean }
) => {
  return useQuery<OptionItem[], Error>({
    queryKey: ["dynamic-options", fieldId, apiConfig?.apiEndpoint, apiConfig?.requestBody],
    queryFn: async () => {
      if (!apiConfig) {
        return [];
      }

      const method = apiConfig.method || "GET";
      const response = await (method === "POST"
        ? post<MainResponse<ApiResponseItem[]>>(
            apiConfig.apiEndpoint,
            apiConfig.requestBody,
            {
              headers: apiConfig.headers,
              useHorizonUrl: true,
            }
          )
        : get<MainResponse<ApiResponseItem[]>>(apiConfig.apiEndpoint, {
            headers: apiConfig.headers,
            useHorizonUrl: true,
          }));

      // Transform response data to options format
      const data = response.data || [];
      return transformToOptions(data);
    },
    enabled: options?.enabled !== false && !!apiConfig,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
