import { get } from "@/lib/http-client";
import { useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";

// Field types
export type FieldType =
  | "text"
  | "number"
  | "dropdown"
  | "toggle"
  | "multi_select"
  | "forecasting_models_selector"
  | "model_configuration"
  | "table_config";

// Field definition
export interface Field {
  id: string;
  type: FieldType;
  label: string;
  description?: string;
  tool_tip?: string;
  placeholder?: string;
  default?:
    | string
    | boolean
    | string[]
    | Record<string, Record<string, string>>;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  models?: Array<{
    id: string;
    name: string;
    type: "STATISTICAL" | "ML" | "HYBRID" | string;
  }>;
  apiConfig?: {
    apiEndpoint: string;
    method?: "GET" | "POST";
    headers?: Record<string, string>;
    requestBody?: Record<string, any>;
  };
  query?: {
    dimensions: string[];
    filters?: Array<{
      values: string[];
      member: string;
      operator: string;
    }>;
  };
  adjustment_config?: {
    key_prefix?: string;
    add_button_label?: string;
    remove_button_label?: string;
    min_count?: number;
    section_label: string;
    default_new_label: string;
  };
  /** Whether changing this field requires re-execution. Defaults to true if omitted. */
  re_execution?: boolean;
}

// Section definition
export interface Section {
  type: "section";
  title: string;
  tool_tip?: string;
  icon?: string;
  fields: Field[];
}

// Source manifest JSON structure
export interface SourceManifestJson {
  source_setup_screen: {
    title: string;
    icon?: string;
    sections: Section[];
  };
}

// Manifest item
export interface SourceManifestItem {
  id: string;
  name: string;
  description: string;
  source_manifest_json: SourceManifestJson;
  is_active: boolean;
}

// Manifest response
export interface SourceManifest {
  id: string;
  name: string;
  description: string;
  manifest_json: SourceManifestItem;
  is_active: boolean;
}

// Hook to fetch source manifest
export const useSourceManifest = (options?: { enabled?: boolean }) => {
  return useQuery<MainResponse<SourceManifest>, Error>({
    queryKey: ["source-manifest"],
    queryFn: async () => {
      return await get("/manifest/demand_source");
    },
    enabled: options?.enabled !== false,
  });
};
