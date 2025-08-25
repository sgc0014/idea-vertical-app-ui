import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
} from "react";
import {
  useAlertSettings,
  useSaveAlertSettings,
} from "@/hooks/data-fetching/useAlerts";

// Types for alert settings
export interface AlertType {
  alert_types: string;
  is_active: boolean;
}

export interface Recipients {
  add: string[];
  remove: string[];
}

export interface GradingStage {
  id: string;
  grading_count: string;
  species_name: string;
  yield_loss_threshold: number;
  accepted_yield: number;
  grading_yield_anomalies_recipients: Recipients;
  grading_quality_issues_recipients: Recipients;
  is_active: boolean;
}

export interface CookingStage {
  id: string;
  cooking_sku: string;
  min_time: number;
  max_time: number;
  min_temp: number;
  max_temp: number;
  cooking_process_delays_recipients: Recipients;
  cooking_quality_issues_recipients: Recipients;
  is_active: boolean;
}

export interface PackingStage {
  id: string;
  packing_sku: string;
  yield_loss_threshold: number;
  accepted_yield: number;
  packing_yield_anomalies_recipients: Recipients;
  packing_quality_issues_recipients: Recipients;
  is_active: boolean;
}

export interface SoakingStage {
  id: string;
  soaking_sku: string;
  min_time: number;
  max_time: number;
  min_temp: number;
  max_temp: number;
  yield_loss_threshold: number;
  accepted_yield: number;
  soaking_yield_anomalies_recipients: Recipients;
  soaking_process_delays_recipients: Recipients;
  soaking_quality_issues_recipients: Recipients;
  is_active: boolean;
}

export interface AlertSettings {
  alert_types: AlertType[];
  stages: {
    grading: GradingStage[];
    cooking: CookingStage[];
    packing: PackingStage[];
    soaking: SoakingStage[];
  };
}

interface AlertContextType {
  // State
  alertSettings: AlertSettings;
  isLoading: boolean;
  isSaving: boolean;

  // Actions
  updateAlertSettings: (settings: Partial<AlertSettings>) => void;
  saveAlertSettings: () => Promise<void>;
  resetAlertSettings: () => void;

  // Alert type toggles
  toggleAlertType: (alertType: string, isActive: boolean) => void;

  // Stage management
  updateGradingStage: (stage: GradingStage) => void;
  updateCookingStage: (stage: CookingStage) => void;
  updatePackingStage: (stage: PackingStage) => void;
  updateSoakingStage: (stage: SoakingStage) => void;

  // Recipients management
  addRecipient: (stage: string, alertType: string, email: string) => void;
  removeRecipient: (stage: string, alertType: string, email: string) => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export function AlertProvider({ children }: { children: ReactNode }) {
  // Initialize with default alert settings structure
  const defaultAlertSettings: AlertSettings = {
    alert_types: [
      { alert_types: "yield_anomalies", is_active: true },
      { alert_types: "process_delays", is_active: true },
      { alert_types: "quality_issues", is_active: true },
    ],
    stages: {
      grading: [],
      cooking: [],
      packing: [],
      soaking: [],
    },
  };

  const [alertSettings, setAlertSettings] =
    useState<AlertSettings>(defaultAlertSettings);

  // Fetch alert settings
  const { data: settingsData, isLoading } = useAlertSettings();

  // Save alert settings mutation
  const { mutateAsync: saveSettings, isPending: isSaving } =
    useSaveAlertSettings();

  // Update local state when data is fetched
  useEffect(() => {
    if (settingsData?.data) {
      setAlertSettings(settingsData.data);
    }
  }, [settingsData]);

  // Update alert settings
  const updateAlertSettings = (settings: Partial<AlertSettings>) => {
    setAlertSettings({ ...alertSettings, ...settings });
  };

  // Save alert settings
  const saveAlertSettings = async () => {
    console.log("alertSettings", alertSettings);
    await saveSettings(alertSettings);
  };

  // Reset alert settings
  const resetAlertSettings = () => {
    if (settingsData?.data) {
      setAlertSettings(settingsData.data);
    }
  };

  // Toggle alert type
  const toggleAlertType = (alertType: string, isActive: boolean) => {
    const updatedTypes = alertSettings.alert_types.map((type) =>
      type.alert_types === alertType ? { ...type, is_active: isActive } : type
    );
    setAlertSettings({ ...alertSettings, alert_types: updatedTypes });
  };

  // Update grading stage
  const updateGradingStage = (stage: GradingStage) => {
    const existingIndex = alertSettings.stages.grading.findIndex(
      (s) => s.id === stage.id
    );
    let updatedGrading;

    if (existingIndex >= 0) {
      // Update existing stage
      updatedGrading = alertSettings.stages.grading.map((s) =>
        s.id === stage.id ? stage : s
      );
    } else {
      // Add new stage
      updatedGrading = [...alertSettings.stages.grading, stage];
    }
    console.log("updatedGrading==>", updatedGrading);
    setAlertSettings((prev) => ({
      ...prev,
      stages: {
        ...alertSettings.stages,
        grading: updatedGrading,
      },
    }));
  };

  // Update cooking stage
  const updateCookingStage = (stage: CookingStage) => {
    const existingIndex = alertSettings.stages.cooking.findIndex(
      (s) => s.id === stage.id
    );
    let updatedCooking;

    if (existingIndex >= 0) {
      // Update existing stage
      updatedCooking = alertSettings.stages.cooking.map((s) =>
        s.id === stage.id ? stage : s
      );
    } else {
      // Add new stage
      updatedCooking = [...alertSettings.stages.cooking, stage];
    }

    setAlertSettings((prev) => ({
      ...prev,
      stages: {
        ...prev.stages,
        cooking: updatedCooking,
      },
    }));
  };

  // Update packing stage
  const updatePackingStage = (stage: PackingStage) => {
    const existingIndex = alertSettings.stages.packing.findIndex(
      (s) => s.id === stage.id
    );
    let updatedPacking;

    if (existingIndex >= 0) {
      // Update existing stage
      updatedPacking = alertSettings.stages.packing.map((s) =>
        s.id === stage.id ? stage : s
      );
    } else {
      // Add new stage
      updatedPacking = [...alertSettings.stages.packing, stage];
    }

    setAlertSettings((prev) => ({
      ...prev,
      stages: {
        ...prev.stages,
        packing: updatedPacking,
      },
    }));
  };

  // Update soaking stage
  const updateSoakingStage = (stage: SoakingStage) => {
    const existingIndex = alertSettings.stages.soaking.findIndex(
      (s) => s.id === stage.id
    );
    let updatedSoaking;

    if (existingIndex >= 0) {
      // Update existing stage
      updatedSoaking = alertSettings.stages.soaking.map((s) =>
        s.id === stage.id ? stage : s
      );
    } else {
      // Add new stage
      updatedSoaking = [...alertSettings.stages.soaking, stage];
    }

    setAlertSettings({
      ...alertSettings,
      stages: {
        ...alertSettings.stages,
        soaking: updatedSoaking,
      },
    });
  };

  // Add recipient
  const addRecipient = (stage: string, alertType: string, email: string) => {
    const stageKey = stage.toLowerCase() as keyof typeof alertSettings.stages;
    const updatedStages = { ...alertSettings.stages };

    if (stageKey === "grading") {
      const updatedGrading = updatedStages.grading.map((s) => {
        const recipientKey =
          `${stage}_${alertType}_recipients` as keyof typeof s;
        if (recipientKey in s) {
          const recipients = s[recipientKey] as Recipients;
          return {
            ...s,
            [recipientKey]: {
              ...recipients,
              add: [...recipients.add, email],
            },
          };
        }
        return s;
      });
      updatedStages.grading = updatedGrading;
    } else if (stageKey === "cooking") {
      const updatedCooking = updatedStages.cooking.map((s) => {
        const recipientKey =
          `${stage}_${alertType}_recipients` as keyof typeof s;
        if (recipientKey in s) {
          const recipients = s[recipientKey] as Recipients;
          return {
            ...s,
            [recipientKey]: {
              ...recipients,
              add: [...recipients.add, email],
            },
          };
        }
        return s;
      });
      updatedStages.cooking = updatedCooking;
    } else if (stageKey === "packing") {
      const updatedPacking = updatedStages.packing.map((s) => {
        const recipientKey =
          `${stage}_${alertType}_recipients` as keyof typeof s;
        if (recipientKey in s) {
          const recipients = s[recipientKey] as Recipients;
          return {
            ...s,
            [recipientKey]: {
              ...recipients,
              add: [...recipients.add, email],
            },
          };
        }
        return s;
      });
      updatedStages.packing = updatedPacking;
    } else if (stageKey === "soaking") {
      const updatedSoaking = updatedStages.soaking.map((s) => {
        const recipientKey =
          `${stage}_${alertType}_recipients` as keyof typeof s;
        if (recipientKey in s) {
          const recipients = s[recipientKey] as Recipients;
          return {
            ...s,
            [recipientKey]: {
              ...recipients,
              add: [...recipients.add, email],
            },
          };
        }
        return s;
      });
      updatedStages.soaking = updatedSoaking;
    }

    setAlertSettings({ ...alertSettings, stages: updatedStages });
  };

  // Remove recipient
  const removeRecipient = (stage: string, alertType: string, email: string) => {
    const stageKey = stage.toLowerCase() as keyof typeof alertSettings.stages;
    const updatedStages = { ...alertSettings.stages };

    if (stageKey === "grading") {
      const updatedGrading = updatedStages.grading.map((s) => {
        const recipientKey =
          `${stage}_${alertType}_recipients` as keyof typeof s;
        if (recipientKey in s) {
          const recipients = s[recipientKey] as Recipients;
          return {
            ...s,
            [recipientKey]: {
              ...recipients,
              remove: [...recipients.remove, email],
            },
          };
        }
        return s;
      });
      updatedStages.grading = updatedGrading;
    } else if (stageKey === "cooking") {
      const updatedCooking = updatedStages.cooking.map((s) => {
        const recipientKey =
          `${stage}_${alertType}_recipients` as keyof typeof s;
        if (recipientKey in s) {
          const recipients = s[recipientKey] as Recipients;
          return {
            ...s,
            [recipientKey]: {
              ...recipients,
              remove: [...recipients.remove, email],
            },
          };
        }
        return s;
      });
      updatedStages.cooking = updatedCooking;
    } else if (stageKey === "packing") {
      const updatedPacking = updatedStages.packing.map((s) => {
        const recipientKey =
          `${stage}_${alertType}_recipients` as keyof typeof s;
        if (recipientKey in s) {
          const recipients = s[recipientKey] as Recipients;
          return {
            ...s,
            [recipientKey]: {
              ...recipients,
              remove: [...recipients.remove, email],
            },
          };
        }
        return s;
      });
      updatedStages.packing = updatedPacking;
    } else if (stageKey === "soaking") {
      const updatedSoaking = updatedStages.soaking.map((s) => {
        const recipientKey =
          `${stage}_${alertType}_recipients` as keyof typeof s;
        if (recipientKey in s) {
          const recipients = s[recipientKey] as Recipients;
          return {
            ...s,
            [recipientKey]: {
              ...recipients,
              remove: [...recipients.remove, email],
            },
          };
        }
        return s;
      });
      updatedStages.soaking = updatedSoaking;
    }

    setAlertSettings({ ...alertSettings, stages: updatedStages });
  };

  return (
    <AlertContext.Provider
      value={{
        alertSettings,
        isLoading,
        isSaving,
        updateAlertSettings,
        saveAlertSettings,
        resetAlertSettings,
        toggleAlertType,
        updateGradingStage,
        updateCookingStage,
        updatePackingStage,
        updateSoakingStage,
        addRecipient,
        removeRecipient,
      }}
    >
      {children}
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const context = useContext(AlertContext);
  if (context === undefined) {
    throw new Error("useAlert must be used within an AlertProvider");
  }
  return context;
}
