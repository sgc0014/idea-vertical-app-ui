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
  useAlertManifest,
  AlertManifest,
} from "@/hooks/data-fetching/useAlerts";

// Types for alert settings
export interface AlertType {
  alert_type: string;
  status: boolean;
}

export interface Recipients {
  add: string[];
  remove: string[];
}
export enum RowOp {
  Add = "add",
  Update = "update",
  Delete = "delete",
}

export interface GradingStage {
  id: string;
  grading_count: string;
  species_name: string;
  yield_loss_threshold: number;
  accepted_yield: number;
  operation?: RowOp;
}

export interface CookingStage {
  id: string;
  cooking_sku: string;
  min_time: number;
  max_time: number;
  min_temp: number;
  max_temp: number;
  operation?: RowOp;
}

export interface PackingStage {
  id: string;
  packing_sku: string;
  yield_loss_threshold: number;
  accepted_yield: number;
  operation?: RowOp;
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
  operation?: RowOp;
}
export interface AlertStageType {
  grading: {
    threshold: GradingStage[];
    recipients: RecipientEntry[];
  };
  cooking: {
    threshold: CookingStage[];
    recipients: RecipientEntry[];
  };
  packing: {
    threshold: PackingStage[];
    recipients: RecipientEntry[];
  };
  soaking: {
    threshold: SoakingStage[];
    recipients: RecipientEntry[];
  };
}
export interface AlertSettings {
  alert_status: AlertType[];
  stages: AlertStageType;
}

// Interface for the API payload structure
export interface AlertSettingsPayload {
  alert_status: Record<string, boolean>;
  stages: {
    grading: {
      threshold: Array<{
        operation: string;
        id?: string;
        grading_count: string;
        species_name: string;
        yield_loss_threshold: number;
        accepted_yield: number;
      }>;
      recipients: Array<{
        alert_type: string;
        value: {
          add: string[];
          remove: string[];
        };
      }>;
    };
    cooking: {
      threshold: Array<{
        operation: string;
        id?: string;
        cooking_sku: string;
        min_time: number;
        max_time: number;
        min_temp: number;
        max_temp: number;
      }>;
      recipients: Array<{
        alert_type: string;
        value: {
          add: string[];
          remove: string[];
        };
      }>;
    };
    packing: {
      threshold: Array<{
        operation: string;
        id?: string;
        packing_sku: string;
        yield_loss_threshold: number;
        accepted_yield: number;
      }>;
      recipients: Array<{
        alert_type: string;
        value: {
          add: string[];
          remove: string[];
        };
      }>;
    };
    soaking: {
      threshold: Array<{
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
      recipients: Array<{
        alert_type: string;
        value: {
          add: string[];
          remove: string[];
        };
      }>;
    };
  };
  cooking: {
    threshold: CookingStage[];
    recipients: RecipientEntry[];
  };
  packing: {
    threshold: PackingStage[];
    recipients: RecipientEntry[];
  };
  soaking: {
    threshold: SoakingStage[];
    recipients: RecipientEntry[];
  };
}
export interface AlertSettings {
  alert_status: AlertType[];
  stages: AlertStageType;
}

interface AlertContextType {
  // State
  alertSettings: AlertSettings;
  recipients: RecipientsState;
  isLoading: boolean;
  isSaving: boolean;

  // Actions
  updateAlertSettings: (settings: Partial<AlertSettings>) => void;
  saveAlertSettings: () => Promise<void>;

  // Alert type toggles
  toggleAlertType: (alertType: string, isActive: boolean) => void;

  // Stage management
  updateGradingStage: (stage: GradingStage) => void;
  updateCookingStage: (stage: CookingStage) => void;
  updatePackingStage: (stage: PackingStage) => void;
  updateSoakingStage: (stage: SoakingStage) => void;

  // Recipients management
  addRecipient: (stage: StageKey, alertType: string, phone: string) => void;
  removeRecipient: (stage: StageKey, alertType: string, phone: string) => void;
  updateRecipients: (recipients: RecipientsState) => void;

  // Alert manifest
  alertManifest: AlertManifest | null;
}

export type StageKey = "grading" | "cooking" | "packing" | "soaking";

export interface RecipientBucket {
  add: string[];
  remove: string[];
}

export interface RecipientEntry {
  alert_type: string; // e.g. "yield_anomalies"
  value: RecipientBucket; // { add:[], remove:[] }
}

export interface StageRecipients {
  recipients: RecipientEntry[]; // array-of-objects per stage
}

export type RecipientsState = Record<StageKey, StageRecipients>;

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export function AlertProvider({ children }: { children: ReactNode }) {
  // Initialize with default alert settings structure
  const defaultAlertSettings: AlertSettings = {
    alert_status: [
      { alert_type: "YIELD_ANOMALIES", status: true },
      { alert_type: "QUALITY_ISSUES", status: true },
      { alert_type: "PROCESS_DELAYS", status: true },
    ],
    stages: {
      grading: {
        threshold: [],
        recipients: [],
      },
      cooking: {
        threshold: [],
        recipients: [],
      },
      packing: {
        threshold: [],
        recipients: [],
      },
      soaking: {
        threshold: [],
        recipients: [],
      },
    },
  };

  const [alertSettings, setAlertSettings] =
    useState<AlertSettings>(defaultAlertSettings);

  const emptyRecipients: RecipientsState = {
    grading: { recipients: [] },
    cooking: { recipients: [] },
    packing: { recipients: [] },
    soaking: { recipients: [] },
  };

  const [recipients, setRecipients] =
    useState<RecipientsState>(emptyRecipients);

  const [alertManifest, setAlertManifest] = useState<AlertManifest | null>(
    null
  );

  // Fetch alert settings
  const { data: settingsData, isLoading } = useAlertSettings();

  // Fetch alert manifest
  const { data: manifestData, isLoading: isManifestLoading } =
    useAlertManifest();

  // Save alert settings mutation
  const { mutateAsync: saveSettings, isPending: isSaving } =
    useSaveAlertSettings();

  //set alert manifest to context
  useEffect(() => {
    if (manifestData?.data) {
      setAlertManifest(manifestData?.data);
    }
  }, [manifestData]);

  // Update local state when data is fetched
  useEffect(() => {
    if (settingsData?.data) {
      // Format and set recipients to ensure correct structure
      const formatRecipientsForStage = (stageRecipients: any) => {
        return [
          {
            alert_type: "yield_anomalies",
            value: { add: stageRecipients.yield_anomalies || [], remove: [] },
          },
          {
            alert_type: "quality_issues",
            value: { add: stageRecipients.quality_issues || [], remove: [] },
          },
          {
            alert_type: "process_delays",
            value: { add: stageRecipients.process_delays || [], remove: [] },
          },
        ];
      };

      // Add operation field to each threshold with value "update"
      const updatedStages: AlertSettings = {
        alert_status: settingsData.data.alert_status.map((status) => ({
          alert_type: status.alert_type,
          status: status.status,
        })),
        stages: {
          grading: {
            threshold: settingsData.data.stages.grading.threshold.map(
              (threshold) => ({
                ...threshold,
                operation: RowOp.Update as RowOp,
              })
            ),
            recipients: formatRecipientsForStage(
              settingsData.data.stages.grading.recipients
            ),
          },
          cooking: {
            threshold: settingsData.data.stages.cooking.threshold.map(
              (threshold) => ({
                ...threshold,
                operation: RowOp.Update as RowOp,
              })
            ),
            recipients: formatRecipientsForStage(
              settingsData.data.stages.cooking.recipients
            ),
          },
          packing: {
            threshold: settingsData.data.stages.packing.threshold.map(
              (threshold) => ({
                ...threshold,
                operation: RowOp.Update as RowOp,
              })
            ),
            recipients: formatRecipientsForStage(
              settingsData.data.stages.packing.recipients
            ),
          },
          soaking: {
            threshold: settingsData.data.stages.soaking.threshold.map(
              (threshold) => ({
                ...threshold,
                operation: RowOp.Update as RowOp,
              })
            ),
            recipients: formatRecipientsForStage(
              settingsData.data.stages.soaking.recipients
            ),
          },
        },
      };

      setRecipients({
        grading: {
          recipients: formatRecipientsForStage(
            settingsData.data.stages.grading.recipients
          ),
        },
        cooking: {
          recipients: formatRecipientsForStage(
            settingsData.data.stages.cooking.recipients
          ),
        },
        packing: {
          recipients: formatRecipientsForStage(
            settingsData.data.stages.packing.recipients
          ),
        },
        soaking: {
          recipients: formatRecipientsForStage(
            settingsData.data.stages.soaking.recipients
          ),
        },
      });
      setAlertSettings(updatedStages);
    }
  }, [settingsData]);
  console.log(recipients, "recipients");
  // Update alert settings
  const updateAlertSettings = (settings: Partial<AlertSettings>) => {
    setAlertSettings({ ...alertSettings, ...settings });
  };

  // Save alert settings
  const saveAlertSettings = async () => {
    // Format alert_status to match payload structure - dynamically build from all alert types
    const alertStatus = alertSettings.alert_status.reduce(
      (acc, status) => {
        // Convert alert_type to lowercase for the key
        const key = status.alert_type.toLowerCase();
        acc[key] = status.status;
        return acc;
      },
      {} as Record<string, boolean>
    );

    // Format recipients for each stage
    const formatRecipients = (stageRecipients: RecipientEntry[]) => {
      return stageRecipients.map((recipient) => ({
        alert_type: recipient.alert_type,
        value: {
          add: recipient.value.add,
          remove: recipient.value.remove,
        },
      }));
    };

    // Format threshold data for each stage
    const formatThreshold = (thresholds: any[], stageType: string) => {
      return thresholds.map((threshold) => {
        const baseThreshold = {
          operation: threshold.operation || "add",
          id: threshold.id?.includes("temp_id") ? undefined : threshold.id,
        };

        switch (stageType) {
          case "grading":
            return {
              ...baseThreshold,
              grading_count: threshold.grading_count,
              species_name: threshold.species_name,
              yield_loss_threshold: threshold.yield_loss_threshold,
              accepted_yield: threshold.accepted_yield,
            };
          case "cooking":
            return {
              ...baseThreshold,
              cooking_sku: threshold.cooking_sku,
              min_time: threshold.min_time,
              max_time: threshold.max_time,
              min_temp: threshold.min_temp,
              max_temp: threshold.max_temp,
            };
          case "packing":
            return {
              ...baseThreshold,
              packing_sku: threshold.packing_sku,
              yield_loss_threshold: threshold.yield_loss_threshold,
              accepted_yield: threshold.accepted_yield,
            };
          case "soaking":
            return {
              ...baseThreshold,
              soaking_sku: threshold.soaking_sku,
              min_time: threshold.min_time,
              max_time: threshold.max_time,
              min_temp: threshold.min_temp,
              max_temp: threshold.max_temp,
              yield_loss_threshold: threshold.yield_loss_threshold,
              accepted_yield: threshold.accepted_yield,
            };
          default:
            return baseThreshold;
        }
      });
    };

    // Build the payload according to the expected structure
    const payload = {
      alert_status: alertStatus,
      stages: {
        grading: {
          threshold: formatThreshold(
            alertSettings.stages.grading.threshold,
            "grading"
          ),
          recipients: formatRecipients(recipients.grading.recipients),
        },
        cooking: {
          threshold: formatThreshold(
            alertSettings.stages.cooking.threshold,
            "cooking"
          ),
          recipients: formatRecipients(recipients.cooking.recipients),
        },
        packing: {
          threshold: formatThreshold(
            alertSettings.stages.packing.threshold,
            "packing"
          ),
          recipients: formatRecipients(recipients.packing.recipients),
        },
        soaking: {
          threshold: formatThreshold(
            alertSettings.stages.soaking.threshold,
            "soaking"
          ),
          recipients: formatRecipients(recipients.soaking.recipients),
        },
      },
    };

    await saveSettings(payload as AlertSettingsPayload);
  };

  // Toggle alert type
  const toggleAlertType = (alertType: string, isActive: boolean) => {
    const updatedTypes = alertSettings.alert_status.map((type) =>
      type.alert_type.toLowerCase() === alertType.toLowerCase()
        ? { ...type, status: isActive }
        : type
    );
    setAlertSettings({ ...alertSettings, alert_status: updatedTypes });
  };

  // Update grading stage
  const updateGradingStage = (stage: GradingStage) => {
    const existingIndex = alertSettings.stages.grading.threshold.findIndex(
      (s) => s.id === stage.id
    );
    let updatedGrading;

    if (existingIndex >= 0) {
      // Update existing stage
      updatedGrading = alertSettings.stages.grading.threshold.map((s) =>
        s.id === stage.id ? stage : s
      );
    } else {
      // Add new stage
      updatedGrading = [...alertSettings.stages.grading.threshold, stage];
    }
    setAlertSettings((prev) => ({
      ...prev,
      stages: {
        ...alertSettings.stages,
        grading: {
          threshold: updatedGrading,
          recipients: recipients.grading.recipients,
        },
      },
    }));
  };

  // Update cooking stage
  const updateCookingStage = (stage: CookingStage) => {
    const existingIndex = alertSettings.stages.cooking.threshold.findIndex(
      (s) => s.id === stage.id
    );
    let updatedCooking;

    if (existingIndex >= 0) {
      // Update existing stage
      updatedCooking = alertSettings.stages.cooking.threshold.map((s) =>
        s.id === stage.id ? stage : s
      );
    } else {
      // Add new stage
      updatedCooking = [...alertSettings.stages.cooking.threshold, stage];
    }

    setAlertSettings((prev) => ({
      ...prev,
      stages: {
        ...prev.stages,
        cooking: {
          threshold: updatedCooking,
          recipients: recipients.cooking.recipients,
        },
      },
    }));
  };

  // Update packing stage
  const updatePackingStage = (stage: PackingStage) => {
    const existingIndex = alertSettings.stages.packing.threshold.findIndex(
      (s) => s.id === stage.id
    );
    let updatedPacking;

    if (existingIndex >= 0) {
      // Update existing stage
      updatedPacking = alertSettings.stages.packing.threshold.map((s) =>
        s.id === stage.id ? stage : s
      );
    } else {
      // Add new stage
      updatedPacking = [...alertSettings.stages.packing.threshold, stage];
    }

    setAlertSettings((prev) => ({
      ...prev,
      stages: {
        ...prev.stages,
        packing: {
          threshold: updatedPacking,
          recipients: recipients.packing.recipients,
        },
      },
    }));
  };

  // Update soaking stage
  const updateSoakingStage = (stage: SoakingStage) => {
    const existingIndex = alertSettings.stages.soaking.threshold.findIndex(
      (s) => s.id === stage.id
    );
    let updatedSoaking;

    if (existingIndex >= 0) {
      // Update existing stage
      updatedSoaking = alertSettings.stages.soaking.threshold.map((s) =>
        s.id === stage.id ? stage : s
      );
    } else {
      // Add new stage
      updatedSoaking = [...alertSettings.stages.soaking.threshold, stage];
    }

    setAlertSettings({
      ...alertSettings,
      stages: {
        ...alertSettings.stages,
        soaking: {
          threshold: updatedSoaking,
          recipients: recipients.soaking.recipients,
        },
      },
    });
  };

  const ensureEntryIndex = (
    stage: StageKey,
    alertType: string,
    state: RecipientsState
  ) => {
    const stageObj = state[stage] ?? { recipients: [] };
    const idx = stageObj.recipients.findIndex(
      (r) => r.alert_type === alertType
    );
    if (idx >= 0) return { idx, stageObj };

    // create if missing
    const newStageObj: StageRecipients = {
      recipients: [
        ...stageObj.recipients,
        { alert_type: alertType, value: { add: [], remove: [] } },
      ],
    };
    const newState = { ...state, [stage]: newStageObj };
    return {
      idx: newStageObj.recipients.length - 1,
      stageObj: newStageObj,
      newState,
    };
  };

  const addRecipient = (stage: StageKey, alertType: string, phone: string) => {
    setRecipients((prev) => {
      // ensure entry exists
      const { idx, stageObj, newState } = ensureEntryIndex(
        stage,
        alertType,
        prev
      );
      const base = newState ?? prev;

      const entry = stageObj.recipients[idx];
      const add = new Set(entry.value.add);
      const remove = new Set(entry.value.remove);

      remove.delete(phone); // cancel a scheduled removal
      add.add(phone); // add if not present

      const updatedEntry: RecipientEntry = {
        ...entry,
        value: { add: Array.from(add), remove: Array.from(remove) },
      };

      const updatedStage: StageRecipients = {
        recipients: stageObj.recipients.map((r, i) =>
          i === idx ? updatedEntry : r
        ),
      };

      return { ...base, [stage]: updatedStage };
    });
  };

  const removeRecipient = (
    stage: StageKey,
    alertType: string,
    phone: string
  ) => {
    setRecipients((prev) => {
      const { idx, stageObj, newState } = ensureEntryIndex(
        stage,
        alertType,
        prev
      );
      const base = newState ?? prev;

      const entry = stageObj.recipients[idx];
      const add = new Set(entry.value.add);
      const remove = new Set(entry.value.remove);

      if (add.has(phone)) {
        // Remove from add array
        add.delete(phone);

        // Check if this phone was in the initial API data
        // If it was in the initial data, it should be moved to remove array
        // If it was newly added, just remove it completely
        const stageRecipients = settingsData?.data?.stages?.[stage]?.recipients;
        const wasInInitialData =
          stageRecipients &&
          (stageRecipients as any)[alertType]?.includes(phone);

        if (wasInInitialData) {
          // It was in initial API data, so move to remove array
          remove.add(phone);
        }
        // If it wasn't in initial data, just leave it removed from add array
      }

      const updatedEntry: RecipientEntry = {
        ...entry,
        value: { add: Array.from(add), remove: Array.from(remove) },
      };

      const updatedStage: StageRecipients = {
        recipients: stageObj.recipients.map((r, i) =>
          i === idx ? updatedEntry : r
        ),
      };

      return { ...base, [stage]: updatedStage };
    });
  };

  const updateRecipients = (newRecipients: RecipientsState) => {
    setRecipients(newRecipients);
  };

  return (
    <AlertContext.Provider
      value={{
        alertSettings,
        recipients,
        isLoading,
        isSaving,
        updateAlertSettings,
        saveAlertSettings,
        toggleAlertType,
        updateGradingStage,
        updateCookingStage,
        updatePackingStage,
        updateSoakingStage,
        addRecipient,
        removeRecipient,
        updateRecipients,
        alertManifest,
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
