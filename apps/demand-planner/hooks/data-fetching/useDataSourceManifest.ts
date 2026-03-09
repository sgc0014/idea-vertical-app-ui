import { useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";
import { get } from "@/lib/http-client";
import { staticDataSourceManifest } from "@/lib/manifests/data-source-manifest";

// Field types
export type FieldType =
  | "text"
  | "number"
  | "dropdown"
  | "toggle"
  | "time"
  | "query_config"
  | "json_object"
  | "textarea"
  | "target_column_array"
  | "grouping_column_array"
  | "csv_file_upload";

// Condition to control field visibility based on a root form field value
export interface VisibleWhen {
  field: string;
  value: string | string[];
}

// Query config sub-field definition
export interface QueryConfigField {
  id: string;
  type: FieldType;
  label: string;
  description?: string;
  tool_tip?: string;
  placeholder?: string;
  default?: string | boolean | number | any[];
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  target_column_type_options?: { value: string; label: string }[];
  visible_when?: VisibleWhen;
  accept?: string; // File types accepted, e.g. ".csv,.xls,.xlsx"
}

// Field definition
export interface Field {
  id: string;
  type: FieldType;
  label: string;
  description?: string;
  tool_tip?: string;
  placeholder?: string;
  default?: string | boolean;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  query_config_fields?: QueryConfigField[]; // Sub-fields for query_config type
  visible_when?: VisibleWhen;
  apiConfig?: {
    apiEndpoint: string;
    method?: "GET" | "POST";
    useHorizonUrl?: boolean;
    valueKey?: string;
    labelKey?: string;
  };
  query?: {
    dimensions: string[];
    filters?: Array<{
      values: string[];
      member: string;
      operator: string;
    }>;
  };
}

// Section definition
export interface Section {
  type: "section";
  title: string;
  tool_tip?: string;
  icon?: string;
  fields: Field[];
}

// Data source manifest JSON structure
export interface DataSourceManifestJson {
  data_source_setup_screen: {
    title: string;
    icon?: string;
    sections: Section[];
  };
}

// Manifest item
export interface DataSourceManifestItem {
  id: string;
  name: string;
  description: string;
  data_source_manifest_json: DataSourceManifestJson;
}

// Manifest response
export interface DataSourceManifest {
  manifest_json: DataSourceManifestItem;
}

// Hook to fetch data source manifest
export const useDataSourceManifest = (options?: { enabled?: boolean }) => {
  return useQuery<MainResponse<DataSourceManifest>, Error>({
    queryKey: ["data-source-manifest"],
    queryFn: async () => {
      return await get("/manifest/data_source");
    },
    enabled: options?.enabled !== false,
    staleTime: Infinity, // Static data doesn't need refetching
  });
};
