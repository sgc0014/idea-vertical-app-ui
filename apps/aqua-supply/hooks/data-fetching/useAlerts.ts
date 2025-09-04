import { get, post, put } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { MainResponse } from "./types";
import { AlertSettingsPayload } from "@/contexts/alert-context";
import { useCubeQuery } from "./useCubeQuery";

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
export const useAlertSettings = () => {
  return useQuery<MainResponse<AlertSettingsResponse>, Error>({
    queryKey: ["alert-config"],
    queryFn: async () => {
      return await get("/alerts/config");
    },
  });
};

// Save alert settings with payload format
export const useSaveAlertSettings = () => {
  return useMutation<MainResponse<void>, Error, AlertSettingsPayload>({
    mutationFn: async (settings: AlertSettingsPayload) => {
      return await put("/alerts/update-config", settings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alert-config"] });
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
  minLimit?: number;
  maxLimit?: number;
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
export const useAlertManifest = () => {
  return useQuery<MainResponse<AlertManifest>, Error>({
    queryKey: ["alert-manifest"],
    queryFn: async () => {
      return await get("/alerts/manifest");
    },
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
  switch (alertStage) {
    case "yield_anomalies":
      return ["YIELD_ANOMALIES"];
    case "process_anomalies":
      return ["PROCESS_ISSUES"];
    case "quality_anomalies":
      return ["QUALITY_ISSUES"];
    case "all":
    default:
      return ["PROCESS_ISSUES", "QUALITY_ISSUES", "YIELD_ANOMALIES"];
  }
};

// Helper function to map alert severity to severity values
const mapAlertSeverityToSeverityTypes = (alertSeverity: string): string[] => {
  switch (alertSeverity) {
    case "critical":
      return ["CRITICAL"];
    case "warning":
      return ["WARNING"];
    case "info":
      return ["INFO"];
    case "all":
    default:
      return ["CRITICAL", "WARNING", "INFO"];
  }
};

// Helper function to map selected alert status tab to status values
const mapAlertStatusTabToStatus = (selectedTab: string): string[] => {
  switch (selectedTab) {
    case "active":
      return ["ACTIVE"];
    case "acknowledged":
      return ["ACKNOWLEDGED"];
    case "all":
    default:
      return ["ACTIVE", "ACKNOWLEDGED"];
  }
};

// Get all active alerts using useCubeQuery with dynamic filters
export const useActiveAlerts = (filters?: {
  dateRange?: { from?: Date; to?: Date };
  alertStage?: string;
  alertSeverity?: string;
  selectedAlertStatusTab?: string;
  page?: number;
  pageSize?: number;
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
  const selectedAlertStatusTab = useMemo(
    () => filters?.selectedAlertStatusTab || "active",
    [filters?.selectedAlertStatusTab]
  );

  // Memoize pagination values
  const page = useMemo(() => filters?.page || 1, [filters?.page]);
  const pageSize = useMemo(() => filters?.pageSize || 10, [filters?.pageSize]);

  // Memoize date range strings to prevent object reference changes
  const fromDateString = filters?.dateRange?.from?.toISOString().split("T")[0];
  const toDateString = filters?.dateRange?.to?.toISOString().split("T")[0];

  const dateRangeValues = useMemo(() => {
    const fromDate = fromDateString || "2025-01-01";
    const toDate = toDateString || "2025-12-31";
    return [fromDate, toDate];
  }, [fromDateString, toDateString]);

  // Memoize the complete query configuration
  const queryConfig = useMemo(
    () => ({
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
      filters: [
        {
          member: "ANOMALY_NUMBER.status",
          operator: "equals",
          values: mapAlertStatusTabToStatus(selectedAlertStatusTab),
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
          member: "ANOMALY_NUMBER.updated_at",
          operator: "inDateRange",
          values: dateRangeValues,
        },
      ],
      timeDimensions: [],
      order: {
        "ANOMALY_NUMBER.updated_at": "desc" as const,
      },
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }),
    [
      alertStage,
      alertSeverity,
      selectedAlertStatusTab,
      dateRangeValues,
      page,
      pageSize,
    ]
  );

  // Use primitive values as dependencies instead of objects
  const { data, loading, error, refetch } = useCubeQuery(
    queryConfig,
    undefined,
    filters?.dateRange?.from && filters?.dateRange?.to ? true : false,
    [
      alertStage,
      alertSeverity,
      selectedAlertStatusTab,
      fromDateString,
      toDateString,
      page,
      pageSize,
    ]
  );

  // Create a separate query to get total count for pagination
  const countQueryConfig = useMemo(
    () => ({
      measures: ["ANOMALY_NUMBER.total_records"],
      dimensions: [],
      filters: [
        {
          member: "ANOMALY_NUMBER.status",
          operator: "equals",
          values: mapAlertStatusTabToStatus(selectedAlertStatusTab),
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
          member: "ANOMALY_NUMBER.updated_at",
          operator: "inDateRange",
          values: dateRangeValues,
        },
      ],
      timeDimensions: [],
      order: {},
    }),
    [alertStage, alertSeverity, selectedAlertStatusTab, dateRangeValues]
  );

  // Get total count for pagination
  const { data: countData, loading: countLoading } = useCubeQuery(
    countQueryConfig,
    undefined,
    filters?.dateRange?.from && filters?.dateRange?.to ? true : false,
    [
      alertStage,
      alertSeverity,
      selectedAlertStatusTab,
      fromDateString,
      toDateString,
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
    refetch,
    pagination: paginationMeta,
  };
};
