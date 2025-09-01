import { get, post, put } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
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

// Get alerts by lot number using useCubeQuery
export const useAlertsByLot = (lotNumber: string) => {
  const queryConfig = lotNumber
    ? {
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
        ],
        filters: [
          {
            member: "ANOMALY_NUMBER.status",
            operator: "equals",
            values: ["ACTIVE"],
          },
          {
            member: "ANOMALY_NUMBER.lot_number",
            operator: "equals",
            values: [lotNumber],
          },
        ],
        timeDimensions: [],
        order: {
          "ANOMALY_NUMBER.total_records": "desc" as const,
        },
      }
    : null;

  const { data, loading, error } = useCubeQuery(
    queryConfig,
    undefined,
    !!lotNumber,
    [lotNumber]
  );

  return {
    data: data as AlertData[],
    isLoading: loading,
    error: error ? new Error(error) : null,
  };
};

// Get alert count by lot number using useCubeQuery
export const useAlertCountByLot = (lotNumber: string) => {
  const queryConfig = lotNumber
    ? {
        measures: ["ANOMALY_NUMBER.total_records"],
        dimensions: [],
        filters: [
          {
            member: "ANOMALY_NUMBER.status",
            operator: "equals",
            values: ["ACTIVE"],
          },
          {
            member: "ANOMALY_NUMBER.lot_number",
            operator: "equals",
            values: [lotNumber],
          },
        ],
        timeDimensions: [],
        order: {
          "ANOMALY_NUMBER.created_at": "asc" as const,
        },
      }
    : null;

  const { data, loading, error } = useCubeQuery(
    queryConfig,
    undefined,
    !!lotNumber,
    [lotNumber]
  );

  return {
    data: data?.[0]?.["ANOMALY_NUMBER.total_records"] || 0,
    isLoading: loading,
    error: error ? new Error(error) : null,
  };
};

// Get alerts by customer PO using useCubeQuery
export const useAlertsByCustomerPO = (customerPO: string) => {
  const queryConfig = customerPO
    ? {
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
        ],
        filters: [
          {
            member: "ANOMALY_NUMBER.status",
            operator: "equals",
            values: ["ACTIVE"],
          },
          {
            member: "ANOMALY_NUMBER.customer_po",
            operator: "equals",
            values: [customerPO],
          },
        ],
        timeDimensions: [],
        order: {
          "ANOMALY_NUMBER.total_records": "desc" as const,
        },
      }
    : null;

  const { data, loading, error } = useCubeQuery(
    queryConfig,
    undefined,
    !!customerPO,
    [customerPO]
  );

  return {
    data: data as AlertData[],
    isLoading: loading,
    error: error ? new Error(error) : null,
  };
};

// Get alert count by customer PO using useCubeQuery
export const useAlertCountByCustomerPO = (customerPO: string) => {
  const queryConfig = customerPO
    ? {
        measures: ["ANOMALY_NUMBER.total_records"],
        dimensions: [],
        filters: [
          {
            member: "ANOMALY_NUMBER.status",
            operator: "equals",
            values: ["ACTIVE"],
          },
          {
            member: "ANOMALY_NUMBER.customer_po",
            operator: "equals",
            values: [customerPO],
          },
        ],
        timeDimensions: [],
        order: {
          "ANOMALY_NUMBER.created_at": "asc" as const,
        },
      }
    : null;

  const { data, loading, error } = useCubeQuery(
    queryConfig,
    undefined,
    !!customerPO,
    [customerPO]
  );

  return {
    data: data?.[0]?.["ANOMALY_NUMBER.total_records"] || 0,
    isLoading: loading,
    error: error ? new Error(error) : null,
  };
};

// Get all active alerts using useCubeQuery
export const useActiveAlerts = () => {
  const queryConfig = {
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
    ],
    filters: [
      {
        member: "ANOMALY_NUMBER.status",
        operator: "equals",
        values: ["ACTIVE"],
      },
    ],
    timeDimensions: [],
    order: {
      "ANOMALY_NUMBER.total_records": "desc" as const,
    },
  };

  const { data, loading, error } = useCubeQuery(queryConfig);

  return {
    data: data as AlertData[],
    isLoading: loading,
    error: error ? new Error(error) : null,
  };
};
