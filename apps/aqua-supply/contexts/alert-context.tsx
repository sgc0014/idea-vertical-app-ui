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

interface AlertContextType {
  // State
  alertSettings: AlertSettings;
  recipients: RecipientsState;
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
  addRecipient: (stage: StageKey, alertType: string, phone: string) => void;
  removeRecipient: (stage: StageKey, alertType: string, phone: string) => void;
  updateRecipients: (recipients: RecipientsState) => void;

  // Alert manifest
  alertManifest: AlertManifest | null;
  initialAlertSettings: AlertSettings;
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
  const [initialAlertSettings, setInitialAlertSettings] =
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
      setInitialAlertSettings(settingsData.data);
      //before setting alert settings add operation field to each threshold with value "update". NOTE stages is an object with keys grading, cooking, packing, soaking. update dynamically for all stages threshold
      const updatedStages = {
        ...settingsData.data,
        stages: {
          ...settingsData.data.stages,
          grading: {
            ...settingsData.data.stages.grading,
            threshold: settingsData.data.stages.grading.threshold.map(
              (threshold) => ({
                ...threshold,
                operation: RowOp.Update as RowOp,
              })
            ),
          },
          cooking: {
            ...settingsData.data.stages.cooking,
            threshold: settingsData.data.stages.cooking.threshold.map(
              (threshold) => ({
                ...threshold,
                operation: RowOp.Update as RowOp,
              })
            ),
          },
          packing: {
            ...settingsData.data.stages.packing,
            threshold: settingsData.data.stages.packing.threshold.map(
              (threshold) => ({
                ...threshold,
                operation: RowOp.Update as RowOp,
              })
            ),
          },
          soaking: {
            ...settingsData.data.stages.soaking,
            threshold: settingsData.data.stages.soaking.threshold.map(
              (threshold) => ({
                ...threshold,
                operation: RowOp.Update as RowOp,
              })
            ),
          },
        },
      };
      setAlertSettings(updatedStages);

      // //set recipients from settings data
      // setRecipients({
      //   grading: { recipients: settingsData.data.stages.grading.recipients },
      //   cooking: { recipients: settingsData.data.stages.cooking.recipients },
      //   packing: { recipients: settingsData.data.stages.packing.recipients },
      //   soaking: { recipients: settingsData.data.stages.soaking.recipients },
      // });

      // Load recipients from API data if available
      // The API might return recipients as a separate field
      // const apiData = settingsData.data as any;
      // if (apiData.recipients) {
      //   setRecipients(apiData.recipients);
      // }
    }
  }, [settingsData]);

  // Update alert settings
  const updateAlertSettings = (settings: Partial<AlertSettings>) => {
    setAlertSettings({ ...alertSettings, ...settings });
  };

  // Save alert settings
  const saveAlertSettings = async () => {
    //in updatedStages add recipients to respective stages
    const updatedRecipients = {
      ...recipients,
      grading: {
        recipients: recipients.grading.recipients.map((r) => ({
          ...r,
          value: { add: r.value.add, remove: r.value.remove },
        })),
      },
      cooking: {
        recipients: recipients.cooking.recipients.map((r) => ({
          ...r,
          value: { add: r.value.add, remove: r.value.remove },
        })),
      },
      packing: {
        recipients: recipients.packing.recipients.map((r) => ({
          ...r,
          value: { add: r.value.add, remove: r.value.remove },
        })),
      },
      soaking: {
        recipients: recipients.soaking.recipients.map((r) => ({
          ...r,
          value: { add: r.value.add, remove: r.value.remove },
        })),
      },
    };
    //merge updatedRecipients with updatedStages stages without replacing values
    const updatedStages = {
      ...alertSettings,
      stages: {
        ...alertSettings.stages,
        grading: {
          ...alertSettings.stages.grading,
          threshold: alertSettings.stages.grading.threshold.map((threshold) => {
            if (threshold?.id.includes("temp_id")) {
              return { ...threshold, id: undefined };
            }
            return threshold;
          }),
          recipients: updatedRecipients.grading.recipients,
        },
        cooking: {
          ...alertSettings.stages.cooking,
          threshold: alertSettings.stages.cooking.threshold.map((threshold) => {
            if (threshold?.id.includes("temp_id")) {
              return { ...threshold, id: undefined };
            }
            return threshold;
          }),
          recipients: updatedRecipients.cooking.recipients,
        },
        packing: {
          ...alertSettings.stages.packing,
          threshold: alertSettings.stages.packing.threshold.map((threshold) => {
            if (threshold?.id.includes("temp_id")) {
              return { ...threshold, id: undefined };
            }
            return threshold;
          }),
          recipients: updatedRecipients.packing.recipients,
        },
        soaking: {
          ...alertSettings.stages.soaking,
          threshold: alertSettings.stages.soaking.threshold.map((threshold) => {
            if (threshold?.id.includes("temp_id")) {
              return { ...threshold, id: undefined };
            }
            return threshold;
          }),
          recipients: updatedRecipients.soaking.recipients,
        },
      },
    };

    await saveSettings(updatedStages as AlertSettings);
  };

  // Reset alert settings
  const resetAlertSettings = () => {
    if (settingsData?.data) {
      setAlertSettings(settingsData.data);
    }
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
        // was newly added → just undo the add
        add.delete(phone);
      } else {
        // schedule removal
        remove.add(phone);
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
        resetAlertSettings,
        toggleAlertType,
        updateGradingStage,
        updateCookingStage,
        updatePackingStage,
        updateSoakingStage,
        addRecipient,
        removeRecipient,
        updateRecipients,
        alertManifest,
        initialAlertSettings,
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
