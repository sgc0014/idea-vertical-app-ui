import { get, post, put } from "@/lib/http-client";

import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { MainResponse } from "./types";
import { AlertSettingsPayload } from "@/contexts/alert-context";
import { useCubeQuery } from "@workspace/ui/hooks/data-fetching/useCubeQuery";
import {
  alertSeverityOptions,
  alertStageOptions,
  processStageOptions,
} from "../use-alert-management";
import { formatDate } from "date-fns";
import type { FilterConfig } from "@workspace/ui/components/filter-panel";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";
import { extractIfArrayString, parseMultiSelectValues } from "@/utilities/filter-utils";
import alertManifest from "@/public/json/alert_manifest.json";
export interface AlertTypeResponse {
  id: string;
  alert_type: string;
  status: boolean;
}

export interface GradingThreshold {
  id: string;
  grading_count: string;
  species_name: string;
  yield_loss_threshold: number;
  accepted_yield: number;
}

export interface CookingThreshold {
  id: string;
  cooking_sku: string;
  min_time: number;
  max_time: number;
  min_temp: number;
  max_temp: number;
}

export interface PackingThreshold {
  id: string;
  packing_sku: string;
  yield_loss_threshold: number;
  accepted_yield: number;
}

export interface SoakingThreshold {
  id: string;
  soaking_sku: string;
  min_time: number;
  max_time: number;
  min_temp: number;
  max_temp: number;
  yield_loss_threshold: number;
  accepted_yield: number;
}

export interface LevelRecipients {
  id: string;
  levels: string;
  [alertType: string]: any; // For direct alert type arrays like inventory_status
  status: boolean;
  selected_customer: string | null;
  recipients: {
    preferred_channel: "WHATSAPP" | "EMAIL";
    [alertType: string]:
      | {
          WHATSAPP: string[];
          EMAIL: string[];
        }
      | "WHATSAPP"
      | "EMAIL";
  };
  preferred_channel: "WHATSAPP" | "EMAIL";
}

export interface AlertLevels {
  [key: string]: {
    recipients: LevelRecipients;
  };
}

export interface AlertSettingsResponse {
  alert_status: AlertTypeResponse[];
  levels?: AlertLevels;
}

// Cube.js alert data interface
export interface AlertData {
  "ANOMALIES_DATA.title": string;
  "ANOMALIES_DATA.status": string;
  "ANOMALIES_DATA.anomaly_type": string;
  "ANOMALIES_DATA.anomaly_root_cause": string;
  "ANOMALIES_DATA.customer_po": string;
  "ANOMALIES_DATA.anomaly_severity": string;
  "ANOMALIES_DATA.process_stage": string;
  "ANOMALIES_DATA.message": string;
  "ANOMALIES_DATA.sku": string;
  "ANOMALIES_DATA.id": string;
  "ANOMALIES_DATA.updated_at": string;
  "ANOMALIES_DATA.fcst_wm_yr_wk_nbr": string;
}

// Get alert settings
export const useAlertSettings = (options?: { enabled?: boolean }) => {
  const { globalFilterValues, globalFilterOptions, globalFiltersLoading } =
    useDashboardStore();
  const demandSource = globalFilterValues["Demand Source"];
  const demandSourceParam =
    demandSource &&
    String(demandSource).trim() !== "" &&
    String(demandSource).toLowerCase() !== "all"
      ? (parseMultiSelectValues(demandSource)[0] ?? "")
      : undefined;

  return useQuery<MainResponse<AlertSettingsResponse>, Error>({
    queryKey: ["demand-alert-config", demandSourceParam],
    queryFn: async () => {
      return await get("/alert/config", {
        params: {
          ...getDemandSourceBody(),
        },
      });
    },
    enabled:
      Object.keys(globalFilterOptions).length > 0 &&
      !globalFiltersLoading &&
      !!demandSourceParam &&
      options?.enabled !== false,
  });
};

// Stage-specific pagination parameters interface
export interface StageConfigParams {
  page?: number;
  page_size?: number;
  total_count?: number;
  search?: string;
}

export interface CustomerRecommendationThreshold {
  id: string;
  customer_recommendation_select_customer: string;
  customer_recommendation_sku: string;
  customer_recommendation_wos: string;
  recipients_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Individual stage config hooks
export const useCustomerRecommendationConfig = (
  params?: StageConfigParams,
  options?: { enabled?: boolean },
) => {
  const { globalFilterValues, globalFilterOptions, globalFiltersLoading } =
    useDashboardStore();
  const demandSource = globalFilterValues["Demand Source"];
  const demandSourceParam =
    demandSource &&
    String(demandSource).trim() !== "" &&
    String(demandSource).toLowerCase() !== "all"
      ? (parseMultiSelectValues(demandSource)[0] ?? "")
      : undefined;

  return useQuery<
    {
      threshold: CustomerRecommendationThreshold[];
      total_count?: number;
      page?: number;
      page_size?: number;
    },
    Error
  >({
    queryKey: [
      "demand-customer-recommendation-config",
      params?.page,
      params?.page_size,
      params?.search,
      demandSourceParam,
    ],
    queryFn: async () => {
      const response: any = await get(`/alert/customer_recommendation/config`, {
        params: {
          page: params?.page?.toString() ?? "1",
          page_size: params?.page_size?.toString() ?? "10",
          search: params?.search ?? "",
          sort_by: "updated_at",
          sort_order: "desc",
          ...(demandSourceParam && { demand_source_id: demandSourceParam }),
        },
      });
      return response?.data?.customer_recommendation;
    },
    enabled:
      Object.keys(globalFilterOptions).length > 0 &&
      !globalFiltersLoading &&
      !!demandSourceParam &&
      options?.enabled !== false,
  });
};

export interface OrangeAlertThreshold {
  id: string;
  orange_select_customer: string;
  orange_sku: string;
  orange_wos: string;
  recipients_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useOrangeAlertConfig = (
  params?: StageConfigParams,
  options?: { enabled?: boolean },
) => {
  const { globalFilterValues, globalFilterOptions, globalFiltersLoading } =
    useDashboardStore();
  const demandSource = globalFilterValues["Demand Source"];
  const demandSourceParam =
    demandSource &&
    String(demandSource).trim() !== "" &&
    String(demandSource).toLowerCase() !== "all"
      ? (parseMultiSelectValues(demandSource)[0] ?? "")
      : undefined;

  return useQuery<
    {
      threshold: OrangeAlertThreshold[];
      total_count?: number;
      page?: number;
      page_size?: number;
    },
    Error
  >({
    queryKey: [
      "demand-orange-alert-config",
      params?.page,
      params?.page_size,
      params?.search,
      demandSourceParam,
    ],
    queryFn: async () => {
      const url = `/alert/orange/config`;
      const response: any = await get(url, {
        params: {
          page: params?.page?.toString() ?? "1",
          page_size: params?.page_size?.toString() ?? "10",
          search: params?.search ?? "",
          sort_by: "updated_at",
          sort_order: "desc",
          ...(demandSourceParam && { demand_source_id: demandSourceParam }),
        },
      });

      return response?.data?.orange;
    },
    enabled:
      Object.keys(globalFilterOptions).length > 0 &&
      !globalFiltersLoading &&
      !!demandSourceParam &&
      options?.enabled !== false,
  });
};

export interface RedAlertThreshold {
  id: string;
  red_select_customer: string;
  red_sku: string;
  red_wos: string;
  recipients_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useRedAlertConfig = (
  params?: StageConfigParams,
  options?: { enabled?: boolean },
) => {
  const { globalFilterValues, globalFilterOptions, globalFiltersLoading } =
    useDashboardStore();
  const demandSource = globalFilterValues["Demand Source"];
  const demandSourceParam =
    demandSource &&
    String(demandSource).trim() !== "" &&
    String(demandSource).toLowerCase() !== "all"
      ? (parseMultiSelectValues(demandSource)[0] ?? "")
      : undefined;

  return useQuery<
    {
      threshold: RedAlertThreshold[];
      total_count?: number;
      page?: number;
      page_size?: number;
    },
    Error
  >({
    queryKey: [
      "demand-red-alert-config",
      params?.page,
      params?.page_size,
      params?.search,
      demandSourceParam,
    ],
    queryFn: async () => {
      const url = `/alert/red/config`;
      const response: any = await get(url, {
        params: {
          page: params?.page?.toString() ?? "1",
          page_size: params?.page_size?.toString() ?? "10",
          search: params?.search ?? "",
          sort_by: "updated_at",
          sort_order: "desc",
          ...(demandSourceParam && { demand_source_id: demandSourceParam }),
        },
      });

      return response?.data?.red;
    },
    enabled:
      Object.keys(globalFilterOptions).length > 0 &&
      !globalFiltersLoading &&
      !!demandSourceParam &&
      options?.enabled !== false,
  });
};

/** Get demand_source value from global filter for inclusion in PUT/POST request bodies */
function getDemandSourceBody(): { demand_source: string } | object {
  const globalFilterValues = useDashboardStore.getState().globalFilterValues;
  const demandSource = globalFilterValues["Demand Source"];
  const value =
    demandSource &&
    String(demandSource).trim() !== "" &&
    String(demandSource).toLowerCase() !== "all"
      ? (parseMultiSelectValues(demandSource)[0] ?? "")
      : undefined;
  return value ? { demand_source_id: value } : {};
}

// Save alert settings with payload format
export const useSaveAlertSettings = () => {
  return useMutation<MainResponse<void>, Error, AlertSettingsPayload>({
    mutationFn: async (settings: AlertSettingsPayload) => {
      return await put("/alert/config/update", {
        ...settings,
        ...getDemandSourceBody(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["demand-alert-config"] });
    },
  });
};

// Stage-specific save mutations

export interface OrangeThreshold {
  operation: string;
  items: Array<{
    id: string;
    orange_select_customer: string;
    orange_sku: string;
    orange_wos: string;
  }>;
}

export const useSaveOrangeConfig = () => {
  return useMutation<MainResponse<void>, Error, OrangeThreshold>({
    mutationFn: async (settings) => {
      return await put("/alert/orange/update", {
        ...settings,
        ...getDemandSourceBody(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orange-config"] });
    },
  });
};

export interface RedThreshold {
  operation: string;
  items: Array<{
    id: string;
    red_select_customer: string;
    red_sku: string;
    red_wos: string;
  }>;
}

export const useSaveRedConfig = () => {
  return useMutation<MainResponse<void>, Error, RedThreshold>({
    mutationFn: async (settings) => {
      return await put("/alert/red/update", {
        ...settings,
        ...getDemandSourceBody(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["red-config"] });
    },
  });
};

export interface CustomerRecommendationThreshold {
  // convert to type
  threshold: Array<{
    operation: string;
    items: Array<{
      id: string;
      customer_recommendation_select_customer: string;
      customer_recommendation_sku: string;
      customer_recommendation_wos: string;
    }>;
  }>;
}

export const useSaveCustomerRecommendationConfig = () => {
  return useMutation<
    MainResponse<void>,
    Error,
    CustomerRecommendationThreshold
  >({
    mutationFn: async (settings) => {
      return await put("/alert/customer_recommendation/update", {
        ...settings,
        ...getDemandSourceBody(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["demand-customer-recommendation-config"],
      });
    },
  });
};

// Validate threshold entry
export const useValidateThresholdEntry = () => {
  return useMutation<
    MainResponse<{
      items: Array<{
        isExist: boolean;
        [key: string]: any;
      }>;
    }>,
    Error,
    {
      stageId: string;
      itemData: any;
    }
  >({
    mutationFn: async ({ stageId, itemData }) => {
      return await post(`/alert/${stageId}/validation`, {
        ...itemData,
        ...getDemandSourceBody(),
      });
    },
  });
};

// Get alert history
export const useAlertHistory = () => {
  const { globalFilterValues, globalFilterOptions, globalFiltersLoading } =
    useDashboardStore();
  const demandSource = globalFilterValues["Demand Source"];
  const demandSourceParam =
    demandSource &&
    String(demandSource).trim() !== "" &&
    String(demandSource).toLowerCase() !== "all"
      ? (parseMultiSelectValues(demandSource)[0] ?? "")
      : undefined;

  return useQuery<MainResponse<any[]>, Error>({
    queryKey: ["demand-alert-history", demandSourceParam],
    queryFn: async () => {
      return await get("/alert/history", {
        params: {
          demand_source_id: demandSourceParam ? demandSourceParam : "",
        },
      });
    },
    enabled:
      Object.keys(globalFilterOptions).length > 0 &&
      !globalFiltersLoading &&
      !!demandSourceParam,
  });
};

// Define the structure based on the new manifest
export interface Field {
  id: string;
  label: string;
  inputType: string;
  required?: boolean;
  min_count?: number;
  max_count?: number;
  minLimit?: number;
  maxLimit?: number;
  default?: any;
  shouldShowAllOption?: boolean;
  query?: {
    dimensions?: string[];
    timeDimensions?: string[];
    order?: Record<string, string>;
    filters?: Array<{
      member: string;
      operator: string;
      values?: string[];
    }>;
  };
}

export interface Section {
  id: string;
  title?: string;
  subtitle?: string;
  fields?: Field[];
  // Additional properties for field-like sections
  label?: string;
  inputType?: string;
  required?: boolean;
  minLimit?: number;
  maxLimit?: number;
}

export interface Action {
  id: string;
  label: string;
  type: string;
  dynamic?: boolean;
  icon?: string;
}

export interface Level {
  id: string;
  label: string;
  description: string;
  icon?: string;
  type: string;
  fields: Field[];
  sections: Section[];
  actions: Action[];
}

export interface LevelThresholdConfig {
  title: string;
  icon: string;
  type: string;
  label: string;
  default: boolean;
  tool_top: string;
  levels: Level[];
}

// Define the structure based on the manifest
interface AlertType {
  id: string;
  type: "toggle" | "phone_list";
  label: string;
  description?: string;
  default?: boolean;
  icon?: string;
  input?: {
    type: string;
    placeholder: string;
  };
  actions?: Array<{
    type: string;
    label: string;
    icon?: string;
  }>;
}

interface AlertStage {
  stage: string;
  alerts: AlertType[];
}

export interface AlertSection {
  type: string;
  title: string;
  icon?: string;
  items?: AlertType[];
  stages?: AlertStage[];
}

export interface AlertSettingsData {
  title: string;
  icon: string;
  sections: AlertSection[];
}

export interface AlertManifest {
  manifests: [
    {
      id: string;
      name: string;
      description: string;
      alert_manifest_json: {
        globalFilters?: FilterConfig[];
        level_threshold_config: LevelThresholdConfig;
        alert_settings_screen: AlertSettingsData;
      };
    },
  ];
}

/** Resolve filter dimension for chart queries. Supports cube-sourced (dimensions) and API-sourced (filterMember) filters. */
function getFilterDimension(
  filterConfig: FilterConfig | undefined,
  fallbackCubeName: string,
): string | null {
  const dataItem = filterConfig?.data?.[0] as
    | { cubeQuery?: { dimensions?: string[] }; filterMember?: string }
    | undefined;
  const cubeDim = dataItem?.cubeQuery?.dimensions?.[0];
  const filterMember = dataItem?.filterMember;
  if (cubeDim) {
    const fieldName = cubeDim.split(".")[1];
    /*speical case for customer_name rename it to selected_customer */
    if (fieldName === "customer_name") {
      return `${fallbackCubeName}.selected_customer`;
    }
    return `${fallbackCubeName}.${fieldName}`;
  }
  return filterMember ?? null;
}

/** Apply global filters (e.g. Demand Source) to alert cube query filters. Uses same store and extractIfArrayString as dynamic-chart-renderer so alert and dashboard stay in sync. */
function applyAlertGlobalFilters(
  baseFilters: Array<{ member: string; operator: string; values?: string[] }>,
  globalFilterValues: Record<string, string>,
  globalFilterConfigs: FilterConfig[],
  globalFilterOptions: Record<string, Array<{ label: string; value: string }>>,
  cubeName: string,
): Array<{ member: string; operator: string; values: string[] }> {
  const applied = baseFilters.map((f) => ({
    ...f,
    values: f.values ?? [],
  })) as Array<{ member: string; operator: string; values: string[] }>;

  Object.entries(globalFilterValues).forEach(([filterLabel, filterValue]) => {
    const availableOptions = globalFilterOptions[filterLabel] || [];
    let filterValuesToApply: string[] = [];
    if (
      !filterValue ||
      filterValue.toString().trim() === "" ||
      filterValue.toLowerCase() === "all"
    ) {
      if (availableOptions.length > 0) {
        filterValuesToApply = availableOptions.map((opt) =>
          String(extractIfArrayString(opt.value)),
        );
      } else return;
    } else {
      filterValuesToApply = parseMultiSelectValues(filterValue);
    }
    const filterConfig = globalFilterConfigs.find(
      (f) => f.label === filterLabel,
    );
    const dataItem = filterConfig?.data?.[0] as
      | { filterMember?: string }
      | undefined;
    const dim =
      getFilterDimension(filterConfig, cubeName) ?? dataItem?.filterMember;
    if (dim && filterValuesToApply.length > 0) {
      const existing = applied.find((f) => f.member === dim);
      if (!existing) {
        applied.push({
          member: dim,
          operator: "equals",
          values: filterValuesToApply,
        });
      } else {
        existing.values = filterValuesToApply;
      }
    }
  });
  return applied;
}

// Get alert manifest from API, overlaying globalFilters from the static JSON
// when the API response omits them. This keeps the alert page self-contained
// and avoids a dependency on the dashboard manifest for global filter config.
export const useAlertManifest = (options?: { enabled?: boolean }) => {
  return useQuery<MainResponse<AlertManifest>, Error>({
    queryKey: ["demand-alert-manifest"],
    queryFn: async (): Promise<MainResponse<AlertManifest>> => {
      return await get("/alert/manifest");
    },
    enabled: options?.enabled !== false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

// Acknowledge alert
export const useAcknowledgeAlert = () => {
  return useMutation<MainResponse<void>, Error, { alertId: string }>({
    mutationFn: async ({ alertId }) => {
      return await post(`/alert/${alertId}/acknowledge`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["demand-alert-history"] });
    },
  });
};

// Update alert status
export type AlertStatusFilter = "active" | "acknowledged";

export const useUpdateAlertStatus = () => {
  return useMutation<
    MainResponse<void>,
    Error,
    { alertId: string; status: AlertStatusFilter }
  >({
    mutationFn: async ({ alertId, status }) => {
      const capitalizedStatus = status.toUpperCase();
      return await put(`/alert/system-alerts/${alertId}`, {
        status: capitalizedStatus,
      });
    },
  });
};

// Helper function to map alert stage to anomaly type values
const mapAlertStageToAnomalyTypes = (alertStage: string): string[] => {
  if (alertStage === "all") {
    return alertStageOptions
      .filter((stage) => stage.value !== "all")
      .map((stage) => stage.value.toUpperCase());
  }
  return [alertStage.toUpperCase()];
};

// Helper function to map alert severity to severity values
const mapAlertSeverityToSeverityTypes = (alertSeverity: string): string[] => {
  if (alertSeverity === "all") {
    return alertSeverityOptions
      .filter((severity) => severity.value !== "all")
      .map((severity) => severity.value.toUpperCase());
  }
  return [alertSeverity.toUpperCase()];
};

// Helper function to map process stage to process stage values
const mapProcessStageToStageTypes = (processStage: string): string[] => {
  if (processStage === "all") {
    return processStageOptions
      .filter((stage) => stage.value !== "all")
      .map((stage) => stage.value.toUpperCase());
  }
  return [processStage];
};

// Get active alerts using useCubeQuery with dynamic filters
export const useActiveAlertsQuery = (filters?: {
  dateRange?: { from?: Date; to?: Date };
  alertStage?: string;
  alertSeverity?: string;
  processStage?: string;
  page?: number;
  pageSize?: number;
  columnFilters?: Record<
    string,
    string | number | Array<string | number> | null
  >;
}) => {
  const {
    globalFilterValues,
    globalFilterConfigs,
    globalFilterOptions,
    globalFiltersLoading,
  } = useDashboardStore();

  const demandSource = globalFilterValues["Demand Source"];
  const demandSourceParam =
    demandSource &&
    String(demandSource).trim() !== "" &&
    String(demandSource).toLowerCase() !== "all"
      ? (parseMultiSelectValues(demandSource)[0] ?? "")
      : undefined;

  // Memoize filter values to ensure stable references and prevent unnecessary re-renders
  const alertStage = useMemo(
    () => filters?.alertStage || "all",
    [filters?.alertStage],
  );
  const alertSeverity = useMemo(
    () => filters?.alertSeverity || "all",
    [filters?.alertSeverity],
  );
  const processStage = useMemo(
    () => filters?.processStage || "all",
    [filters?.processStage],
  );
  const columnFilters = useMemo(
    () => filters?.columnFilters || {},
    [filters?.columnFilters],
  );
  // Memoize date range strings to prevent object reference changes
  const fromDateString = formatDate(
    filters?.dateRange?.from || new Date(),
    "yyyy-MM-dd",
  );
  const toDateString = formatDate(
    filters?.dateRange?.to || new Date(),
    "yyyy-MM-dd",
  );

  // Memoize pagination values
  const page = useMemo(() => filters?.page || 1, [filters?.page]);
  const pageSize = useMemo(() => filters?.pageSize || 10, [filters?.pageSize]);

  const dateRangeValues = useMemo(() => {
    const fromDate = fromDateString || "2025-01-01";
    const toDate = toDateString || "2025-12-31";
    return [fromDate, toDate];
  }, [fromDateString, toDateString]);
  // Memoize the complete query configuration
  const queryConfig = useMemo(() => {
    const baseFilters: Array<{
      member: string;
      operator: string;
      values: string[];
    }> = [
      {
        member: "ANOMALIES_DATA.status",
        operator: "equals",
        values: ["ACTIVE"],
      },
      {
        member: "ANOMALIES_DATA.anomaly_type",
        operator: "equals",
        values: mapAlertStageToAnomalyTypes(alertStage),
      },
      {
        member: "ANOMALIES_DATA.anomaly_severity",
        operator: "equals",
        values: mapAlertSeverityToSeverityTypes(alertSeverity),
      },
      {
        member: "ANOMALIES_DATA.process_stage",
        operator: "equals",
        values: mapProcessStageToStageTypes(processStage),
      },
      {
        member: "ANOMALIES_DATA.updated_at",
        operator: "inDateRange",
        values: dateRangeValues,
      },
    ];

    const columnFilterArray: Array<{
      member: string;
      operator: string;
      values: string[];
    }> = [];

    const columnToDimensionMap: Record<string, string> = {
      severity: "ANOMALIES_DATA.anomaly_severity",
      type: "ANOMALIES_DATA.anomaly_type",
      stage: "ANOMALIES_DATA.process_stage",
      customer_po: "ANOMALIES_DATA.customer_po",
      product_sku: "ANOMALIES_DATA.sku",
      item_type: "ANOMALIES_DATA.item_type",
      item_number: "ANOMALIES_DATA.item_number",
      vendor_name: "ANOMALIES_DATA.vendor_name",
      fcst_wm_yr_wk_nbr: "ANOMALIES_DATA.fcst_wm_yr_wk_nbr",
    };

    Object.entries(columnFilters).forEach(([key, value]) => {
      const dimension = columnToDimensionMap[key];
      if (dimension && value != null) {
        if (Array.isArray(value) && value.length > 0) {
          columnFilterArray.push({
            member: dimension,
            operator: "equals",
            values: value.map(String),
          });
        } else if (!Array.isArray(value)) {
          columnFilterArray.push({
            member: dimension,
            operator: "equals",
            values: [String(value)],
          });
        }
      }
    });

    return {
      measures: [],
      dimensions: [
        "ANOMALIES_DATA.title",
        "ANOMALIES_DATA.status",
        "ANOMALIES_DATA.anomaly_type",
        "ANOMALIES_DATA.anomaly_root_cause",
        "ANOMALIES_DATA.customer_po",
        "ANOMALIES_DATA.anomaly_severity",
        "ANOMALIES_DATA.process_stage",
        "ANOMALIES_DATA.message",
        "ANOMALIES_DATA.sku",
        "ANOMALIES_DATA.updated_at",
        "ANOMALIES_DATA.id",
        "ANOMALIES_DATA.item_type",
        "ANOMALIES_DATA.item_number",
        "ANOMALIES_DATA.vendor_name",
        "ANOMALIES_DATA.fcst_wm_yr_wk_nbr",
      ],
      filters: applyAlertGlobalFilters(
        [...baseFilters, ...columnFilterArray],
        globalFilterValues,
        globalFilterConfigs,
        globalFilterOptions,
        "ANOMALIES_DATA",
      ),

      timeDimensions: [],
      order: {
        "ANOMALIES_DATA.updated_at": "desc" as const,
      },
      limit: pageSize,
      offset: (page - 1) * pageSize,
      renewQuery: true,
    };
  }, [
    alertStage,
    alertSeverity,
    processStage,
    dateRangeValues,
    page,
    pageSize,
    columnFilters,
    globalFilterValues,
    globalFilterConfigs,
    globalFilterOptions,
  ]);

  const columnFiltersString = useMemo(
    () => JSON.stringify(columnFilters),
    [columnFilters],
  );

  // Use primitive values as dependencies instead of objects
  const {
    data,
    loading,
    error,
    refetch: refetchAlerts,
  } = useCubeQuery(
    queryConfig,
    "active-alerts", // Use a specific chartType for data query
    filters?.dateRange?.from &&
      filters?.dateRange?.to &&
      Object.keys(globalFilterOptions).length > 0 &&
      !globalFiltersLoading &&
      !!demandSourceParam
      ? true
      : false,
    [
      alertStage,
      alertSeverity,
      processStage,
      fromDateString,
      toDateString,
      page,
      pageSize,
      columnFiltersString,
    ],
  );

  // Create a separate query to get total count for pagination
  const countQueryConfig = useMemo(() => {
    const baseFilters: Array<{
      member: string;
      operator: string;
      values: string[];
    }> = [
      {
        member: "ANOMALIES_DATA.status",
        operator: "equals",
        values: ["ACTIVE"],
      },
      {
        member: "ANOMALIES_DATA.anomaly_type",
        operator: "equals",
        values: mapAlertStageToAnomalyTypes(alertStage),
      },
      {
        member: "ANOMALIES_DATA.anomaly_severity",
        operator: "equals",
        values: mapAlertSeverityToSeverityTypes(alertSeverity),
      },
      {
        member: "ANOMALIES_DATA.process_stage",
        operator: "equals",
        values: mapProcessStageToStageTypes(processStage),
      },
      {
        member: "ANOMALIES_DATA.updated_at",
        operator: "inDateRange",
        values: dateRangeValues,
      },
    ];

    const columnFilterArray: Array<{
      member: string;
      operator: string;
      values: string[];
    }> = [];

    const columnToDimensionMap: Record<string, string> = {
      severity: "ANOMALIES_DATA.anomaly_severity",
      type: "ANOMALIES_DATA.anomaly_type",
      stage: "ANOMALIES_DATA.process_stage",
      customer_po: "ANOMALIES_DATA.customer_po",
      product_sku: "ANOMALIES_DATA.sku",
      item_type: "ANOMALIES_DATA.item_type",
      item_number: "ANOMALIES_DATA.item_number",
      vendor_name: "ANOMALIES_DATA.vendor_name",
      fcst_wm_yr_wk_nbr: "ANOMALIES_DATA.fcst_wm_yr_wk_nbr",
    };

    Object.entries(columnFilters).forEach(([key, value]) => {
      const dimension = columnToDimensionMap[key];
      if (dimension && value != null) {
        if (Array.isArray(value) && value.length > 0) {
          columnFilterArray.push({
            member: dimension,
            operator: "equals",
            values: value.map(String),
          });
        } else if (!Array.isArray(value)) {
          columnFilterArray.push({
            member: dimension,
            operator: "equals",
            values: [String(value)],
          });
        }
      }
    });

    return {
      measures: ["ANOMALIES_DATA.total_records"],
      dimensions: [],
      filters: applyAlertGlobalFilters(
        [...baseFilters, ...columnFilterArray],
        globalFilterValues,
        globalFilterConfigs,
        globalFilterOptions,
        "ANOMALIES_DATA",
      ),
      timeDimensions: [],
      order: {},
      renewQuery: true,
    };
  }, [
    alertStage,
    alertSeverity,
    processStage,
    dateRangeValues,
    columnFilters,
    globalFilterValues,
    globalFilterConfigs,
    globalFilterOptions,
  ]);

  // Get total count for pagination - separate query with different dependencies
  const {
    data: countData,
    loading: countLoading,
    refetch: refetchCount,
  } = useCubeQuery(
    countQueryConfig,
    "active-alerts-count", // Use a different chartType to ensure separate query key
    filters?.dateRange?.from &&
      filters?.dateRange?.to &&
      Object.keys(globalFilterOptions).length > 0 &&
      !globalFiltersLoading &&
      !!demandSourceParam
      ? true
      : false,
    [
      alertStage,
      alertSeverity,
      processStage,
      fromDateString,
      toDateString,
      columnFiltersString,
      // Note: page and pageSize are not needed for count query as it doesn't use pagination
    ],
  );

  // Extract total count from count query
  const totalCount = useMemo(() => {
    if (countData && Array.isArray(countData) && countData.length > 0) {
      return parseInt(countData[0]["ANOMALIES_DATA.total_records"] || "0");
    }
    return 0;
  }, [countData]);

  // Calculate pagination metadata
  const paginationMeta = useMemo(() => {
    const totalPages = Math.ceil(totalCount / pageSize);
    return {
      currentPage: page,
      totalPages,
      totalCount,
      pageSize,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }, [totalCount, page, pageSize]);

  return {
    data: data as AlertData[],
    isLoading: loading || countLoading,
    error: error ? new Error(error) : null,
    refetch: (bypassCache: boolean = false) => {
      refetchAlerts(bypassCache);
      refetchCount(bypassCache);
    },
    pagination: paginationMeta,
  };
};

// Get acknowledged alerts using useCubeQuery with dynamic filters
export const useAcknowledgedAlertsQuery = (filters?: {
  dateRange?: { from?: Date; to?: Date };
  alertStage?: string;
  alertSeverity?: string;
  processStage?: string;
  page?: number;
  pageSize?: number;
  columnFilters?: Record<
    string,
    string | number | Array<string | number> | null
  >;
}) => {
  const {
    globalFilterValues,
    globalFilterConfigs,
    globalFilterOptions,
    globalFiltersLoading,
  } = useDashboardStore();

  const demandSource = globalFilterValues["Demand Source"];
  const demandSourceParam =
    demandSource &&
    String(demandSource).trim() !== "" &&
    String(demandSource).toLowerCase() !== "all"
      ? (parseMultiSelectValues(demandSource)[0] ?? "")
      : undefined;

  // Memoize filter values to ensure stable references and prevent unnecessary re-renders
  const alertStage = useMemo(
    () => filters?.alertStage || "all",
    [filters?.alertStage],
  );
  const alertSeverity = useMemo(
    () => filters?.alertSeverity || "all",
    [filters?.alertSeverity],
  );
  const processStage = useMemo(
    () => filters?.processStage || "all",
    [filters?.processStage],
  );

  // Memoize date range strings to prevent object reference changes
  const fromDateString = formatDate(
    filters?.dateRange?.from || new Date(),
    "yyyy-MM-dd",
  );
  const toDateString = formatDate(
    filters?.dateRange?.to || new Date(),
    "yyyy-MM-dd",
  );

  // Memoize pagination values
  const page = useMemo(() => filters?.page || 1, [filters?.page]);
  const pageSize = useMemo(() => filters?.pageSize || 10, [filters?.pageSize]);

  const dateRangeValues = useMemo(() => {
    const fromDate = fromDateString || "2025-01-01";
    const toDate = toDateString || "2025-12-31";
    return [fromDate, toDate];
  }, [fromDateString, toDateString]);

  // Memoize column filters
  const columnFilters = useMemo(
    () => filters?.columnFilters || {},
    [filters?.columnFilters],
  );

  // Memoize the complete query configuration for acknowledged alerts
  const queryConfig = useMemo(() => {
    // Build base filters for acknowledged alerts only
    const baseFilters: Array<{
      member: string;
      operator: string;
      values: string[];
    }> = [
      {
        member: "ANOMALIES_DATA.status",
        operator: "equals",
        values: ["ACKNOWLEDGED"],
      },
      {
        member: "ANOMALIES_DATA.anomaly_type",
        operator: "equals",
        values: mapAlertStageToAnomalyTypes(alertStage),
      },
      {
        member: "ANOMALIES_DATA.anomaly_severity",
        operator: "equals",
        values: mapAlertSeverityToSeverityTypes(alertSeverity),
      },
      {
        member: "ANOMALIES_DATA.process_stage",
        operator: "equals",
        values: mapProcessStageToStageTypes(processStage),
      },
      {
        member: "ANOMALIES_DATA.updated_at",
        operator: "inDateRange",
        values: dateRangeValues,
      },
    ];

    // Add column filters if they exist
    const columnFilterArray: Array<{
      member: string;
      operator: string;
      values: string[];
    }> = [];

    // Map column filter keys to Cube dimensions
    const columnToDimensionMap: Record<string, string> = {
      severity: "ANOMALIES_DATA.anomaly_severity",
      type: "ANOMALIES_DATA.anomaly_type",
      stage: "ANOMALIES_DATA.process_stage",
      customer_po: "ANOMALIES_DATA.customer_po",
      product_sku: "ANOMALIES_DATA.sku",
      item_type: "ANOMALIES_DATA.item_type",
      item_number: "ANOMALIES_DATA.item_number",
      vendor_name: "ANOMALIES_DATA.vendor_name",
      fcst_wm_yr_wk_nbr: "ANOMALIES_DATA.fcst_wm_yr_wk_nbr",
    };

    Object.entries(columnFilters).forEach(([key, value]) => {
      const dimension = columnToDimensionMap[key];
      if (dimension && value != null) {
        if (Array.isArray(value) && value.length > 0) {
          columnFilterArray.push({
            member: dimension,
            operator: "equals",
            values: value.map(String),
          });
        } else if (!Array.isArray(value)) {
          columnFilterArray.push({
            member: dimension,
            operator: "equals",
            values: [String(value)],
          });
        }
      }
    });

    return {
      measures: [],
      dimensions: [
        "ANOMALIES_DATA.title",
        "ANOMALIES_DATA.status",
        "ANOMALIES_DATA.anomaly_type",
        "ANOMALIES_DATA.anomaly_root_cause",
        "ANOMALIES_DATA.customer_po",
        "ANOMALIES_DATA.anomaly_severity",
        "ANOMALIES_DATA.process_stage",
        "ANOMALIES_DATA.message",
        "ANOMALIES_DATA.sku",
        "ANOMALIES_DATA.updated_at",
        "ANOMALIES_DATA.id",
        "ANOMALIES_DATA.item_type",
        "ANOMALIES_DATA.item_number",
        "ANOMALIES_DATA.vendor_name",
        "ANOMALIES_DATA.fcst_wm_yr_wk_nbr",
      ],
      filters: applyAlertGlobalFilters(
        [...baseFilters, ...columnFilterArray],
        globalFilterValues,
        globalFilterConfigs,
        globalFilterOptions,
        "ANOMALIES_DATA",
      ),
      timeDimensions: [],
      order: {
        "ANOMALIES_DATA.updated_at": "desc" as const,
      },
      limit: pageSize,
      offset: (page - 1) * pageSize,
      renewQuery: true,
    };
  }, [
    alertStage,
    alertSeverity,
    processStage,
    dateRangeValues,
    page,
    pageSize,
    columnFilters,
    globalFilterValues,
    globalFilterConfigs,
    globalFilterOptions,
  ]);

  // Use primitive values as dependencies instead of objects
  const columnFiltersString = useMemo(
    () => JSON.stringify(columnFilters),
    [columnFilters],
  );

  const { data, loading, error, refetch } = useCubeQuery(
    queryConfig,
    "acknowledged-alerts",
    filters?.dateRange?.from &&
      filters?.dateRange?.to &&
      Object.keys(globalFilterOptions).length > 0 &&
      !globalFiltersLoading &&
      !!demandSourceParam
      ? true
      : false,
    [
      alertStage,
      alertSeverity,
      processStage,
      fromDateString,
      toDateString,
      page,
      pageSize,
      columnFiltersString,
    ],
  );

  // Create a separate query to get total count for pagination
  const countQueryConfig = useMemo(() => {
    // Build base filters for count query
    const baseFilters: Array<{
      member: string;
      operator: string;
      values: string[];
    }> = [
      {
        member: "ANOMALIES_DATA.status",
        operator: "equals",
        values: ["ACKNOWLEDGED"],
      },
      {
        member: "ANOMALIES_DATA.anomaly_type",
        operator: "equals",
        values: mapAlertStageToAnomalyTypes(alertStage),
      },
      {
        member: "ANOMALIES_DATA.anomaly_severity",
        operator: "equals",
        values: mapAlertSeverityToSeverityTypes(alertSeverity),
      },
      {
        member: "ANOMALIES_DATA.process_stage",
        operator: "equals",
        values: mapProcessStageToStageTypes(processStage),
      },
      {
        member: "ANOMALIES_DATA.updated_at",
        operator: "inDateRange",
        values: dateRangeValues,
      },
    ];

    // Add column filters if they exist
    const columnFilterArray: Array<{
      member: string;
      operator: string;
      values: string[];
    }> = [];

    // Map column filter keys to Cube dimensions
    const columnToDimensionMap: Record<string, string> = {
      severity: "ANOMALIES_DATA.anomaly_severity",
      type: "ANOMALIES_DATA.anomaly_type",
      stage: "ANOMALIES_DATA.process_stage",
      customer_po: "ANOMALIES_DATA.customer_po",
      product_sku: "ANOMALIES_DATA.sku",
      item_type: "ANOMALIES_DATA.item_type",
      item_number: "ANOMALIES_DATA.item_number",
      vendor_name: "ANOMALIES_DATA.vendor_name",
      fcst_wm_yr_wk_nbr: "ANOMALIES_DATA.fcst_wm_yr_wk_nbr",
    };

    Object.entries(columnFilters).forEach(([key, value]) => {
      const dimension = columnToDimensionMap[key];
      if (dimension && value != null) {
        if (Array.isArray(value) && value.length > 0) {
          columnFilterArray.push({
            member: dimension,
            operator: "equals",
            values: value.map(String),
          });
        } else if (!Array.isArray(value)) {
          columnFilterArray.push({
            member: dimension,
            operator: "equals",
            values: [String(value)],
          });
        }
      }
    });

    return {
      measures: ["ANOMALIES_DATA.total_records"],
      dimensions: [],
      filters: applyAlertGlobalFilters(
        [...baseFilters, ...columnFilterArray],
        globalFilterValues,
        globalFilterConfigs,
        globalFilterOptions,
        "ANOMALIES_DATA",
      ),

      timeDimensions: [],
      order: {},
      renewQuery: true,
    };
  }, [
    alertStage,
    alertSeverity,
    processStage,
    dateRangeValues,
    columnFilters,
    globalFilterValues,
    globalFilterConfigs,
    globalFilterOptions,
  ]);

  // Get total count for pagination - separate query with different dependencies
  const {
    data: countData,
    loading: countLoading,
    refetch: refetchCount,
  } = useCubeQuery(
    countQueryConfig,
    "acknowledged-alerts-count",
    filters?.dateRange?.from &&
      filters?.dateRange?.to &&
      Object.keys(globalFilterOptions).length > 0 &&
      !globalFiltersLoading &&
      !!demandSourceParam
      ? true
      : false,
    [
      alertStage,
      alertSeverity,
      processStage,
      fromDateString,
      toDateString,
      columnFiltersString,
    ],
  );

  // Extract total count from count query
  const totalCount = useMemo(() => {
    if (countData && Array.isArray(countData) && countData.length > 0) {
      return parseInt(countData[0]["ANOMALIES_DATA.total_records"] || "0");
    }
    return 0;
  }, [countData]);

  // Calculate pagination metadata
  const paginationMeta = useMemo(() => {
    const totalPages = Math.ceil(totalCount / pageSize);
    return {
      currentPage: page,
      totalPages,
      totalCount,
      pageSize,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }, [totalCount, page, pageSize]);

  return {
    data: data as AlertData[],
    isLoading: loading || countLoading,
    error: error ? new Error(error) : null,
    refetch: (bypassCache: boolean = false) => {
      refetch(bypassCache);
      refetchCount(bypassCache);
    },
    pagination: paginationMeta,
  };
};
