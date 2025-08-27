import { get, post, put } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";
import { AlertSettings } from "@/contexts/alert-context";

// Get alert settings
export const useAlertSettings = () => {
  return useQuery<MainResponse<AlertSettings>, Error>({
    queryKey: ["alert-config"],
    queryFn: async () => {
      return await get("/alerts/config");
    },
  });
};

// Save alert settings
export const useSaveAlertSettings = () => {
  return useMutation<MainResponse<void>, Error, AlertSettings>({
    mutationFn: async (settings: AlertSettings) => {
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
