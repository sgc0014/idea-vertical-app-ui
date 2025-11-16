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
  tabOptions,
} from "../use-alert-management";
import { formatDate } from "date-fns";

// TypeScript types based on the API response structure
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

export interface StageRecipients {
  yield_anomalies: string[];
  quality_issues: string[];
  process_delays: string[];
  [key: string]: string[];
}

export interface AlertStages {
  grading: {
    threshold: GradingThreshold[];
    recipients: StageRecipients;
  };
  cooking: {
    threshold: CookingThreshold[];
    recipients: StageRecipients;
  };
  packing: {
    threshold: PackingThreshold[];
    recipients: StageRecipients;
  };
  soaking: {
    threshold: SoakingThreshold[];
    recipients: StageRecipients;
  };
}

export interface AlertSettingsResponse {
  alert_status: AlertTypeResponse[];
  stages: AlertStages;
}

// Cube.js alert data interface
export interface AlertData {
  "ANOMALY_NUMBER.title": string;
  "ANOMALY_NUMBER.status": string;
  "ANOMALY_NUMBER.anomaly_type": string;
  "ANOMALY_NUMBER.anomaly_root_cause": string;
  "ANOMALY_NUMBER.lot_number": string;
  "ANOMALY_NUMBER.customer_po": string;
  "ANOMALY_NUMBER.anomaly_severity": string;
  "ANOMALY_NUMBER.process_stage": string;
  "ANOMALY_NUMBER.message": string;
  "ANOMALY_NUMBER.sku": string;
  "ANOMALY_NUMBER.id": string;
  "ANOMALY_NUMBER.updated_at": string;
}

// Get alert settings
export const useAlertSettings = (options?: { enabled?: boolean }) => {
  return useQuery<MainResponse<AlertSettingsResponse>, Error>({
    queryKey: ["alert-config"],
    queryFn: async () => {
      return await get("/alerts/config");
    },
    enabled: options?.enabled !== false,
  });
};

// Stage-specific pagination parameters interface
export interface StageConfigParams {
  page?: number;
  page_size?: number;
  total_count?: number;
  search?: string;
}

// Individual stage config hooks
export const useGradingConfig = (
  params?: StageConfigParams,
  enabled: boolean = true
) => {
  return useQuery<
    {
      threshold: GradingThreshold[];
      total_count?: number;
      page?: number;
      page_size?: number;
    },
    Error
  >({
    queryKey: [
      "grading-config",
      params?.page,
      params?.page_size,
      params?.search,
    ],
    queryFn: async () => {
      const response: any = await get(`/alerts/grading/config`, {
        params: {
          page: params?.page?.toString() ?? "1",
          page_size: params?.page_size?.toString() ?? "10",
          search: params?.search ?? "",
          sort_by: "updated_at",
          sort_order: "desc",
        },
      });
      return response?.data?.grading;
    },
    enabled: enabled !== false,
  });
};

export const useCookingConfig = (
  params?: StageConfigParams,
  enabled: boolean = true
) => {
  return useQuery<
    {
      threshold: CookingThreshold[];
      total_count?: number;
      page?: number;
      page_size?: number;
    },
    Error
  >({
    queryKey: [
      "cooking-config",
      params?.page,
      params?.page_size,
      params?.search,
    ],
    queryFn: async () => {
      const url = `/alerts/cooking/config`;
      const response: any = await get(url, {
        params: {
          page: params?.page?.toString() ?? "1",
          page_size: params?.page_size?.toString() ?? "10",
          search: params?.search ?? "",
          sort_by: "updated_at",
          sort_order: "desc",
        },
      });
      return response?.data?.cooking;
    },
    enabled: enabled !== false,
  });
};

export const usePackingConfig = (
  params?: StageConfigParams,
  enabled: boolean = true
) => {
  return useQuery<
    {
      threshold: PackingThreshold[];
      total_count?: number;
      page?: number;
      page_size?: number;
    },
    Error
  >({
    queryKey: [
      "packing-config",
      params?.page,
      params?.page_size,
      params?.search,
    ],
    queryFn: async () => {
      const url = `/alerts/packing/config`;
      const response: any = await get(url, {
        params: {
          page: params?.page?.toString() ?? "1",
          page_size: params?.page_size?.toString() ?? "10",
          search: params?.search ?? "",
          sort_by: "updated_at",
          sort_order: "desc",
        },
      });
      return response?.data?.packing;
    },
    enabled: enabled !== false,
  });
};

export const useSoakingConfig = (
  params?: StageConfigParams,
  enabled: boolean = true
) => {
  return useQuery<
    {
      threshold: SoakingThreshold[];
      total_count?: number;
      page?: number;
      page_size?: number;
    },
    Error
  >({
    queryKey: [
      "soaking-config",
      params?.page,
      params?.page_size,
      params?.search,
    ],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params?.page) searchParams.append("page", params.page.toString());
      if (params?.page_size)
        searchParams.append("page_size", params.page_size.toString());
      if (params?.search) searchParams.append("search", params.search);

      const queryString = searchParams.toString();
      const url = `/alerts/soaking/config${queryString ? `?${queryString}` : ""}`;
      const response: any = await get(url, {
        params: {
          page: params?.page?.toString() ?? "1",
          page_size: params?.page_size?.toString() ?? "10",
          search: params?.search ?? "",
          sort_by: "updated_at",
          sort_order: "desc",
        },
      });
      return response?.data?.soaking;
    },
    enabled: enabled !== false,
  });
};

// Save alert settings with payload format
export const useSaveAlertSettings = () => {
  return useMutation<MainResponse<void>, Error, AlertSettingsPayload>({
    mutationFn: async (settings: AlertSettingsPayload) => {
      return await put("/alerts/config/update", settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alert-config"] });
    },
  });
};

// Stage-specific save mutations
export const useSaveGradingConfig = () => {
  return useMutation<
    MainResponse<void>,
    Error,
    {
      threshold?: Array<{
        operation: string;
        id?: string;
        grading_count: string;
        species_name: string;
        yield_loss_threshold: number;
        accepted_yield: number;
      }>;
      recipients?: Array<{
        alert_type: string;
        value: {
          add: string[];
          remove: string[];
        };
      }>;
    }
  >({
    mutationFn: async (settings) => {
      return await put("/alerts/grading/update", settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["grading-config"] });
    },
  });
};

export const useSaveCookingConfig = () => {
  return useMutation<
    MainResponse<void>,
    Error,
    {
      threshold?: Array<{
        operation: string;
        id?: string;
        cooking_sku: string;
        min_time: number;
        max_time: number;
        min_temp: number;
        max_temp: number;
      }>;
      recipients?: Array<{
        alert_type: string;
        value: {
          add: string[];
          remove: string[];
        };
      }>;
    }
  >({
    mutationFn: async (settings) => {
      return await put("/alerts/cooking/update", settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cooking-config"] });
    },
  });
};

export const useSavePackingConfig = () => {
  return useMutation<
    MainResponse<void>,
    Error,
    {
      threshold?: Array<{
        operation: string;
        id?: string;
        packing_sku: string;
        yield_loss_threshold: number;
        accepted_yield: number;
      }>;
      recipients?: Array<{
        alert_type: string;
        value: {
          add: string[];
          remove: string[];
        };
      }>;
    }
  >({
    mutationFn: async (settings) => {
      return await put("/alerts/packing/update", settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["packing-config"] });
    },
  });
};

export const useSaveSoakingConfig = () => {
  return useMutation<
    MainResponse<void>,
    Error,
    {
      threshold?: Array<{
        operation: string;
        id?: string;
        soaking_sku: string;
        min_time: number;
        max_time: number;
        min_temp: number;
        max_temp: number;
        yield_loss_threshold: number;
        accepted_yield: number;
      }>;
      recipients?: Array<{
        alert_type: string;
        value: {
          add: string[];
          remove: string[];
        };
      }>;
    }
  >({
    mutationFn: async (settings) => {
      return await put("/alerts/soaking/update", settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["soaking-config"] });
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
      return await post(`/alerts/${stageId}/validation`, itemData);
    },
  });
};

// Get alert history
export const useAlertHistory = () => {
  return useQuery<MainResponse<any[]>, Error>({
    queryKey: ["alert-history"],
    queryFn: async () => {
      return await get("/alerts/history");
    },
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
  default?: any;
  query?: {
    dimensions?: string[];
    timeDimensions?: string[];
    order?: Record<string, string>;
  };
}

export interface Section {
  id: string;
  title: string;
  subtitle?: string;
  fields: Field[];
}

export interface Action {
  id: string;
  label: string;
  type: string;
  dynamic?: boolean;
  icon?: string;
}

export interface Stage {
  id: string;
  label: string;
  description: string;
  icon?: string;
  type: string;
  fields: Field[];
  sections: Section[];
  actions: Action[];
}

export interface StageThresholdConfig {
  title: string;
  icon: string;
  type: string;
  label: string;
  default: boolean;
  stages: Stage[];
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
      alert_manifest_json: {
        stage_threshold_config: StageThresholdConfig;
        alert_settings_screen: AlertSettingsData;
      };
    },
  ];
}

//Get alert manifest
export const useAlertManifest = (options?: { enabled?: boolean }) => {
  return useQuery<MainResponse<AlertManifest>, Error>({
    queryKey: ["alert-manifest"],
    queryFn: async () => {
      return await get("/alerts/manifest");
    },
    enabled: options?.enabled !== false,
  });
};

// Acknowledge alert
export const useAcknowledgeAlert = () => {
  return useMutation<MainResponse<void>, Error, { alertId: string }>({
    mutationFn: async ({ alertId }) => {
      return await post(`/alerts/${alertId}/acknowledge`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alert-history"] });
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
      return await put(`/alerts/system-alerts/${alertId}`, {
        status: capitalizedStatus,
      });
    },
    onSuccess: () => {},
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

// Helper function to map selected alert status tab to status values
const mapAlertStatusTabToStatus = (selectedTab: string): string[] => {
  if (selectedTab === "all") {
    return tabOptions
      .filter((tab) => tab.value !== "all")
      .map((tab) => tab.value.toUpperCase());
  }
  return [selectedTab.toUpperCase()];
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
  // Memoize filter values to ensure stable references and prevent unnecessary re-renders
  const alertStage = useMemo(
    () => filters?.alertStage || "all",
    [filters?.alertStage]
  );
  const alertSeverity = useMemo(
    () => filters?.alertSeverity || "all",
    [filters?.alertSeverity]
  );
  const processStage = useMemo(
    () => filters?.processStage || "all",
    [filters?.processStage]
  );

  // Memoize date range strings to prevent object reference changes
  const fromDateString = formatDate(
    filters?.dateRange?.from || new Date(),
    "yyyy-MM-dd"
  );
  const toDateString = formatDate(
    filters?.dateRange?.to || new Date(),
    "yyyy-MM-dd"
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
    [filters?.columnFilters]
  );

  // Memoize the complete query configuration for active alerts
  const queryConfig = useMemo(() => {
    // Build base filters for active alerts only
    const baseFilters: Array<{
      member: string;
      operator: string;
      values: string[];
    }> = [
      {
        member: "ANOMALY_NUMBER.status",
        operator: "equals",
        values: ["ACTIVE"], // Only active alerts
      },
      {
        member: "ANOMALY_NUMBER.anomaly_type",
        operator: "equals",
        values: mapAlertStageToAnomalyTypes(alertStage),
      },
      {
        member: "ANOMALY_NUMBER.anomaly_severity",
        operator: "equals",
        values: mapAlertSeverityToSeverityTypes(alertSeverity),
      },
      {
        member: "ANOMALY_NUMBER.process_stage",
        operator: "equals",
        values: mapProcessStageToStageTypes(processStage),
      },
      {
        member: "ANOMALY_NUMBER.source_created_at",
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
      severity: "ANOMALY_NUMBER.anomaly_severity",
      type: "ANOMALY_NUMBER.anomaly_type",
      stage: "ANOMALY_NUMBER.process_stage",
      lot: "ANOMALY_NUMBER.lot_number",
      customer_po: "ANOMALY_NUMBER.customer_po",
      product_sku: "ANOMALY_NUMBER.sku",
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
        "ANOMALY_NUMBER.title",
        "ANOMALY_NUMBER.status",
        "ANOMALY_NUMBER.anomaly_type",
        "ANOMALY_NUMBER.anomaly_root_cause",
        "ANOMALY_NUMBER.lot_number",
        "ANOMALY_NUMBER.customer_po",
        "ANOMALY_NUMBER.anomaly_severity",
        "ANOMALY_NUMBER.process_stage",
        "ANOMALY_NUMBER.message",
        "ANOMALY_NUMBER.sku",
        "ANOMALY_NUMBER.updated_at",
        "ANOMALY_NUMBER.id",
      ],
      filters: [...baseFilters, ...columnFilterArray],
      timeDimensions: [],
      order: {
        "ANOMALY_NUMBER.updated_at": "desc" as const,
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
  ]);

  // Use primitive values as dependencies instead of objects
  const columnFiltersString = useMemo(
    () => JSON.stringify(columnFilters),
    [columnFilters]
  );

  const { data, loading, error, refetch } = useCubeQuery(
    queryConfig,
    "active-alerts", // Use a specific chartType for active alerts query
    filters?.dateRange?.from && filters?.dateRange?.to ? true : false,
    [
      alertStage,
      alertSeverity,
      processStage,
      fromDateString,
      toDateString,
      page,
      pageSize,
      columnFiltersString,
    ]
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
        member: "ANOMALY_NUMBER.status",
        operator: "equals",
        values: ["ACTIVE"], // Only active alerts
      },
      {
        member: "ANOMALY_NUMBER.anomaly_type",
        operator: "equals",
        values: mapAlertStageToAnomalyTypes(alertStage),
      },
      {
        member: "ANOMALY_NUMBER.anomaly_severity",
        operator: "equals",
        values: mapAlertSeverityToSeverityTypes(alertSeverity),
      },
      {
        member: "ANOMALY_NUMBER.process_stage",
        operator: "equals",
        values: mapProcessStageToStageTypes(processStage),
      },
      {
        member: "ANOMALY_NUMBER.source_created_at",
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
      severity: "ANOMALY_NUMBER.anomaly_severity",
      type: "ANOMALY_NUMBER.anomaly_type",
      stage: "ANOMALY_NUMBER.process_stage",
      lot: "ANOMALY_NUMBER.lot_number",
      customer_po: "ANOMALY_NUMBER.customer_po",
      product_sku: "ANOMALY_NUMBER.sku",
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
      measures: ["ANOMALY_NUMBER.total_records"],
      dimensions: [],
      filters: [...baseFilters, ...columnFilterArray],
      timeDimensions: [],
      order: {},
      renewQuery: true,
    };
  }, [alertStage, alertSeverity, processStage, dateRangeValues, columnFilters]);

  // Get total count for pagination - separate query with different dependencies
  const {
    data: countData,
    loading: countLoading,
    refetch: refetchCountQuery,
  } = useCubeQuery(
    countQueryConfig,
    "active-alerts-count", // Use a different chartType to ensure separate query key
    filters?.dateRange?.from && filters?.dateRange?.to ? true : false,
    [
      alertStage,
      alertSeverity,
      processStage,
      fromDateString,
      toDateString,
      columnFiltersString,
      // Note: page and pageSize are not needed for count query as it doesn't use pagination
    ]
  );

  // Extract total count from count query
  const totalCount = useMemo(() => {
    if (countData && Array.isArray(countData) && countData.length > 0) {
      return parseInt(countData[0]["ANOMALY_NUMBER.total_records"] || "0");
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
      refetchCountQuery(bypassCache);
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
  // Memoize filter values to ensure stable references and prevent unnecessary re-renders
  const alertStage = useMemo(
    () => filters?.alertStage || "all",
    [filters?.alertStage]
  );
  const alertSeverity = useMemo(
    () => filters?.alertSeverity || "all",
    [filters?.alertSeverity]
  );
  const processStage = useMemo(
    () => filters?.processStage || "all",
    [filters?.processStage]
  );

  // Memoize date range strings to prevent object reference changes
  const fromDateString = formatDate(
    filters?.dateRange?.from || new Date(),
    "yyyy-MM-dd"
  );
  const toDateString = formatDate(
    filters?.dateRange?.to || new Date(),
    "yyyy-MM-dd"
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
    [filters?.columnFilters]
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
        member: "ANOMALY_NUMBER.status",
        operator: "equals",
        values: ["ACKNOWLEDGED"], // Only acknowledged alerts
      },
      {
        member: "ANOMALY_NUMBER.anomaly_type",
        operator: "equals",
        values: mapAlertStageToAnomalyTypes(alertStage),
      },
      {
        member: "ANOMALY_NUMBER.anomaly_severity",
        operator: "equals",
        values: mapAlertSeverityToSeverityTypes(alertSeverity),
      },
      {
        member: "ANOMALY_NUMBER.process_stage",
        operator: "equals",
        values: mapProcessStageToStageTypes(processStage),
      },
      {
        member: "ANOMALY_NUMBER.source_created_at",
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
      severity: "ANOMALY_NUMBER.anomaly_severity",
      type: "ANOMALY_NUMBER.anomaly_type",
      stage: "ANOMALY_NUMBER.process_stage",
      lot: "ANOMALY_NUMBER.lot_number",
      customer_po: "ANOMALY_NUMBER.customer_po",
      product_sku: "ANOMALY_NUMBER.sku",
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
        "ANOMALY_NUMBER.title",
        "ANOMALY_NUMBER.status",
        "ANOMALY_NUMBER.anomaly_type",
        "ANOMALY_NUMBER.anomaly_root_cause",
        "ANOMALY_NUMBER.lot_number",
        "ANOMALY_NUMBER.customer_po",
        "ANOMALY_NUMBER.anomaly_severity",
        "ANOMALY_NUMBER.process_stage",
        "ANOMALY_NUMBER.message",
        "ANOMALY_NUMBER.sku",
        "ANOMALY_NUMBER.updated_at",
        "ANOMALY_NUMBER.id",
      ],
      filters: [...baseFilters, ...columnFilterArray],
      timeDimensions: [],
      order: {
        "ANOMALY_NUMBER.updated_at": "desc" as const,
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
  ]);

  // Use primitive values as dependencies instead of objects
  const columnFiltersString = useMemo(
    () => JSON.stringify(columnFilters),
    [columnFilters]
  );

  const { data, loading, error, refetch } = useCubeQuery(
    queryConfig,
    "acknowledged-alerts", // Use a specific chartType for acknowledged alerts query
    filters?.dateRange?.from && filters?.dateRange?.to ? true : false,
    [
      alertStage,
      alertSeverity,
      processStage,
      fromDateString,
      toDateString,
      page,
      pageSize,
      columnFiltersString,
    ]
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
        member: "ANOMALY_NUMBER.status",
        operator: "equals",
        values: ["ACKNOWLEDGED"], // Only acknowledged alerts
      },
      {
        member: "ANOMALY_NUMBER.anomaly_type",
        operator: "equals",
        values: mapAlertStageToAnomalyTypes(alertStage),
      },
      {
        member: "ANOMALY_NUMBER.anomaly_severity",
        operator: "equals",
        values: mapAlertSeverityToSeverityTypes(alertSeverity),
      },
      {
        member: "ANOMALY_NUMBER.process_stage",
        operator: "equals",
        values: mapProcessStageToStageTypes(processStage),
      },
      {
        member: "ANOMALY_NUMBER.source_created_at",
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
      severity: "ANOMALY_NUMBER.anomaly_severity",
      type: "ANOMALY_NUMBER.anomaly_type",
      stage: "ANOMALY_NUMBER.process_stage",
      lot: "ANOMALY_NUMBER.lot_number",
      customer_po: "ANOMALY_NUMBER.customer_po",
      product_sku: "ANOMALY_NUMBER.sku",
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
      measures: ["ANOMALY_NUMBER.total_records"],
      dimensions: [],
      filters: [...baseFilters, ...columnFilterArray],
      timeDimensions: [],
      order: {},
      renewQuery: true,
    };
  }, [alertStage, alertSeverity, processStage, dateRangeValues, columnFilters]);

  // Get total count for pagination - separate query with different dependencies
  const {
    data: countData,
    loading: countLoading,
    refetch: refetchCountQuery,
  } = useCubeQuery(
    countQueryConfig,
    "acknowledged-alerts-count", // Use a different chartType to ensure separate query key
    filters?.dateRange?.from && filters?.dateRange?.to ? true : false
  );

  // Extract total count from count query
  const totalCount = useMemo(() => {
    if (countData && Array.isArray(countData) && countData.length > 0) {
      return parseInt(countData[0]["ANOMALY_NUMBER.total_records"] || "0");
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
      refetchCountQuery(bypassCache);
    },
    pagination: paginationMeta,
  };
};
