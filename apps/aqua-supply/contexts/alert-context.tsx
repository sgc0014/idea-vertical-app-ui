import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import {
  useAlertSettings,
  useSaveAlertSettings,
  useAlertManifest,
  AlertManifest,
  useGradingConfig,
  useCookingConfig,
  usePackingConfig,
  useSoakingConfig,
  useSaveGradingConfig,
  useSaveCookingConfig,
  useSavePackingConfig,
  useSaveSoakingConfig,
  StageConfigParams,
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
    recipients: RecipientEntry[];
  };
  cooking: {
    recipients: RecipientEntry[];
  };
  packing: {
    recipients: RecipientEntry[];
  };
  soaking: {
    recipients: RecipientEntry[];
  };
}
export interface AlertSettings {
  alert_status: AlertType[];
  stages: AlertStageType;
}

// Interface for the API payload structure
export interface AlertSettingsPayload {
  alert_status?: Record<string, boolean>;
  stages?: {
    grading: {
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
    };
    cooking: {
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
    };
    packing: {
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
    };
    soaking: {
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
    };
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
  updateGenericThresholdStage: (stage: any, stageType: string) => void;
  // Recipients management
  addRecipient: (stage: StageKey, alertType: string, phone: string) => void;
  removeRecipient: (stage: StageKey, alertType: string, phone: string) => void;
  updateRecipients: (recipients: RecipientsState) => void;

  // Alert manifest
  alertManifest: AlertManifest | null;
  isManifestLoading: boolean;

  // Stage-specific hooks and parameters
  stageParams: Record<StageKey, StageConfigParams>;
  updateStageParams: (stage: StageKey, params: StageConfigParams) => void;
  saveStageConfig: (stage: StageKey) => Promise<void>;

  // Stage-specific data loading states
  stageLoadingStates: Record<StageKey, boolean>;
  stageSavingStates: Record<StageKey, boolean>;

  // Stage-specific data
  thresholdGradingStage: GradingStage[];
  thresholdCookingStage: CookingStage[];
  thresholdPackingStage: PackingStage[];
  thresholdSoakingStage: SoakingStage[];

  setGenericThresholdStage: (newData: any[], stageType: string) => void;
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
        recipients: [],
      },
      cooking: {
        recipients: [],
      },
      packing: {
        recipients: [],
      },
      soaking: {
        recipients: [],
      },
    },
  };

  const [alertSettings, setAlertSettings] =
    useState<AlertSettings>(defaultAlertSettings);

  const [thresholdGradingStage, setThresholdGradingStage] = useState<
    GradingStage[]
  >([]);
  const [thresholdCookingStage, setThresholdCookingStage] = useState<
    CookingStage[]
  >([]);
  const [thresholdPackingStage, setThresholdPackingStage] = useState<
    PackingStage[]
  >([]);
  const [thresholdSoakingStage, setThresholdSoakingStage] = useState<
    SoakingStage[]
  >([]);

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

  // Stage-specific parameters for pagination and search
  const [stageParams, setStageParams] = useState<
    Record<StageKey, StageConfigParams>
  >({
    grading: { page: 1, page_size: 10, total_count: 1, search: "" },
    cooking: { page: 1, page_size: 10, total_count: 1, search: "" },
    packing: { page: 1, page_size: 10, total_count: 1, search: "" },
    soaking: { page: 1, page_size: 10, total_count: 1, search: "" },
  });

  // Fetch alert settings
  const { data: settingsData, isLoading } = useAlertSettings();

  // Fetch alert manifest
  const { data: manifestData, isLoading: isManifestLoading } =
    useAlertManifest();

  // Save alert settings mutation
  const { mutateAsync: saveSettings, isPending: isSaving } =
    useSaveAlertSettings();

  // Stage-specific data fetching
  const { data: gradingData, isLoading: gradingLoading } = useGradingConfig(
    stageParams.grading
  );
  const { data: cookingData, isLoading: cookingLoading } = useCookingConfig(
    stageParams.cooking
  );
  const { data: packingData, isLoading: packingLoading } = usePackingConfig(
    stageParams.packing
  );
  const { data: soakingData, isLoading: soakingLoading } = useSoakingConfig(
    stageParams.soaking
  );

  // Stage-specific save mutations
  const { mutateAsync: saveGradingConfig, isPending: gradingSaving } =
    useSaveGradingConfig();
  const { mutateAsync: saveCookingConfig, isPending: cookingSaving } =
    useSaveCookingConfig();
  const { mutateAsync: savePackingConfig, isPending: packingSaving } =
    useSavePackingConfig();
  const { mutateAsync: saveSoakingConfig, isPending: soakingSaving } =
    useSaveSoakingConfig();

  // Aggregate loading and saving states
  const stageLoadingStates = useMemo(
    () => ({
      grading: gradingLoading,
      cooking: cookingLoading,
      packing: packingLoading,
      soaking: soakingLoading,
    }),
    [gradingLoading, cookingLoading, packingLoading, soakingLoading]
  );

  const stageSavingStates = useMemo(
    () => ({
      grading: gradingSaving,
      cooking: cookingSaving,
      packing: packingSaving,
      soaking: soakingSaving,
    }),
    [gradingSaving, cookingSaving, packingSaving, soakingSaving]
  );

  //set alert manifest to context
  useEffect(() => {
    if (manifestData?.data) {
      setAlertManifest(manifestData?.data);
    }
  }, [manifestData]);
  useEffect(() => {
    if (gradingData?.threshold) {
      setThresholdGradingStage(gradingData.threshold);
      setStageParams((prev) => ({
        ...prev,
        grading: {
          ...prev.grading,
          total_count: gradingData.total_count,
          page_size: gradingData.page_size,
          page: gradingData.page,
        },
      }));
    }
  }, [gradingData]);
  useEffect(() => {
    if (cookingData?.threshold) {
      setThresholdCookingStage(cookingData.threshold);
      setStageParams((prev) => ({
        ...prev,
        cooking: {
          ...prev.cooking,
          total_count: cookingData.total_count,
          page_size: cookingData.page_size,
          page: cookingData.page,
        },
      }));
    }
  }, [cookingData]);

  useEffect(() => {
    if (packingData?.threshold) {
      setThresholdPackingStage(packingData.threshold);
      setStageParams((prev) => ({
        ...prev,
        packing: {
          ...prev.packing,
          total_count: packingData.total_count,
          page_size: packingData.page_size,
          page: packingData.page,
        },
      }));
    }
  }, [packingData]);

  useEffect(() => {
    if (soakingData?.threshold) {
      setThresholdSoakingStage(soakingData.threshold);
      setStageParams((prev) => ({
        ...prev,
        soaking: {
          ...prev.soaking,
          total_count: soakingData.total_count,
          page_size: soakingData.page_size,
          page: soakingData.page,
        },
      }));
    }
  }, [soakingData]);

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
            recipients: formatRecipientsForStage(
              settingsData.data.stages.grading.recipients ?? []
            ),
          },
          cooking: {
            recipients: formatRecipientsForStage(
              settingsData.data.stages.cooking.recipients ?? []
            ),
          },
          packing: {
            recipients: formatRecipientsForStage(
              settingsData.data.stages?.packing?.recipients ?? []
            ),
          },
          soaking: {
            recipients: formatRecipientsForStage(
              settingsData.data.stages.soaking.recipients ?? []
            ),
          },
        },
      };

      setRecipients({
        grading: {
          recipients: formatRecipientsForStage(
            settingsData.data.stages?.grading?.recipients
          ),
        },
        cooking: {
          recipients: formatRecipientsForStage(
            settingsData.data.stages?.cooking?.recipients
          ),
        },
        packing: {
          recipients: formatRecipientsForStage(
            settingsData.data.stages?.packing?.recipients
          ),
        },
        soaking: {
          recipients: formatRecipientsForStage(
            settingsData.data.stages?.soaking?.recipients
          ),
        },
      });
      setAlertSettings(updatedStages);
    }
  }, [settingsData]);
  // Update alert settings - memoized to prevent re-renders
  const updateAlertSettings = useCallback(
    (settings: Partial<AlertSettings>) => {
      setAlertSettings((prev) => ({ ...prev, ...settings }));
    },
    []
  );

  // Save alert settings - memoized to prevent re-renders
  const saveAlertSettings = useCallback(async () => {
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

    // Build the payload according to the expected structure
    const payload = {
      alert_status: alertStatus,
      stages: {
        grading: {
          recipients: formatRecipients(recipients.grading.recipients),
        },
        cooking: {
          recipients: formatRecipients(recipients.cooking.recipients),
        },
        packing: {
          recipients: formatRecipients(recipients.packing.recipients),
        },
        soaking: {
          recipients: formatRecipients(recipients.soaking.recipients),
        },
      },
    };

    await saveSettings(payload as AlertSettingsPayload);
  }, [alertSettings, recipients, saveSettings]);

  // Toggle alert type - memoized to prevent re-renders
  const toggleAlertType = useCallback(
    (alertType: string, isActive: boolean) => {
      setAlertSettings((prev) => ({
        ...prev,
        alert_status: prev.alert_status.map((type) =>
          type.alert_type.toLowerCase() === alertType.toLowerCase()
            ? { ...type, status: isActive }
            : type
        ),
      }));
    },
    []
  );

  const updateGenericThresholdStage = useCallback(
    (stage: any, stageType: string) => {
      const getLatestState = (stages: any[], stage: any) => {
        const existingIndex = stages.findIndex((s) => s.id === stage.id);
        let updatedThreshold: any[];
        if (existingIndex >= 0) {
          // Update existing stage
          updatedThreshold = stages.map((s) => (s.id === stage.id ? stage : s));
        } else {
          // Add new stage
          updatedThreshold = [...stages, stage];
        }
        return updatedThreshold;
      };
      switch (stageType) {
        case "grading":
          setThresholdGradingStage((prev) => getLatestState(prev, stage));
          break;
        case "cooking":
          setThresholdCookingStage((prev) => getLatestState(prev, stage));
          break;
        case "packing":
          setThresholdPackingStage((prev) => getLatestState(prev, stage));
          break;
        case "soaking":
          setThresholdSoakingStage((prev) => getLatestState(prev, stage));
          break;
      }
    },
    []
  );

  const setGenericThresholdStage = useCallback(
    (newData: any[], stageType: string) => {
      switch (stageType) {
        case "grading":
          setThresholdGradingStage(newData);
          break;
        case "cooking":
          setThresholdCookingStage(newData);
          break;
        case "packing":
          setThresholdPackingStage(newData);
          break;
        case "soaking":
          setThresholdSoakingStage(newData);
          break;
      }
    },
    []
  );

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

  const addRecipient = useCallback(
    (stage: StageKey, alertType: string, phone: string) => {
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
    },
    []
  );

  const removeRecipient = useCallback(
    (stage: StageKey, alertType: string, phone: string) => {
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
          const stageRecipients =
            settingsData?.data?.stages?.[stage]?.recipients;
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
    },
    [settingsData]
  );

  const updateRecipients = useCallback((newRecipients: RecipientsState) => {
    setRecipients(newRecipients);
  }, []);

  // Update stage parameters (for pagination and search)
  const updateStageParams = useCallback(
    (stage: StageKey, params: StageConfigParams) => {
      setStageParams((prev) => ({
        ...prev,
        [stage]: { ...prev[stage], ...params },
      }));
    },
    []
  );

  // Save stage-specific configuration
  const saveStageConfig = useCallback(
    async (stage: StageKey) => {
      let stageData;
      switch (stage) {
        case "grading":
          stageData = thresholdGradingStage;
          break;
        case "cooking":
          stageData = thresholdCookingStage;
          break;
        case "packing":
          stageData = thresholdPackingStage;
          break;
        case "soaking":
          stageData = thresholdSoakingStage;
          break;
      }
      // Format threshold data based on stage type and group by operation
      const formatThreshold = (thresholds: any[], stageType: string) => {
        // Group thresholds by operation
        const groupedByOperation = thresholds.reduce(
          (acc, threshold) => {
            let operation = threshold.operation || "add";

            // Only add to "add" operation if it has temp_id
            if (operation === "add" && !threshold.id?.includes("temp_id")) {
              return acc; // Skip this threshold
            }
            //if id includes and temp and operation is update then operation should be add
            if (threshold.id?.includes("temp_id") && operation === "update") {
              operation = "add";
            }

            if (!acc[operation]) {
              acc[operation] = [];
            }
            acc[operation].push(threshold);
            return acc;
          },
          {} as Record<string, any[]>
        );

        // Convert grouped data to API format
        return Object.entries(groupedByOperation).map(([operation, items]) => {
          const typedItems = items as any[];
          if (operation === "delete") {
            // For delete operations, only include the id array
            return {
              operation,
              items: [
                {
                  id: typedItems
                    .map((item: any) => item.id)
                    .filter((id: any) => id && !id.includes("temp_id")),
                },
              ],
            };
          } else {
            // For add and update operations, include the full item data
            const formattedItems = typedItems.map((threshold: any) => {
              delete threshold.operation;
              // Remove temp_id items for add operations
              if (operation === "add" && threshold.id?.includes("temp_id")) {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { id, ...itemWithoutId } = threshold;
                return itemWithoutId;
              }

              switch (stageType) {
                case "grading":
                  return {
                    ...(threshold.id &&
                      !threshold.id.includes("temp_id") && {
                        id: threshold.id,
                      }),
                    species_name: threshold.species_name,
                    grading_count: threshold.grading_count,
                    yield_loss_threshold: threshold.yield_loss_threshold,
                    accepted_yield: threshold.accepted_yield,
                  };
                case "cooking":
                  return {
                    ...(threshold.id &&
                      !threshold.id.includes("temp_id") && {
                        id: threshold.id,
                      }),
                    cooking_sku: threshold.cooking_sku,
                    min_time: threshold.min_time,
                    max_time: threshold.max_time,
                    min_temp: threshold.min_temp,
                    max_temp: threshold.max_temp,
                  };
                case "packing":
                  return {
                    ...(threshold.id &&
                      !threshold.id.includes("temp_id") && {
                        id: threshold.id,
                      }),
                    packing_sku: threshold.packing_sku,
                    yield_loss_threshold: threshold.yield_loss_threshold,
                    accepted_yield: threshold.accepted_yield,
                  };
                case "soaking":
                  return {
                    ...(threshold.id &&
                      !threshold.id.includes("temp_id") && {
                        id: threshold.id,
                      }),
                    soaking_sku: threshold.soaking_sku,
                    min_time: threshold.min_time,
                    max_time: threshold.max_time,
                    min_temp: threshold.min_temp,
                    max_temp: threshold.max_temp,
                    yield_loss_threshold: threshold.yield_loss_threshold,
                    accepted_yield: threshold.accepted_yield,
                  };
                default:
                  return threshold;
              }
            });

            return {
              operation,
              items: formattedItems,
            };
          }
        });
      };

      const payload = {
        threshold: formatThreshold(stageData, stage),
      };

      // Call the appropriate save function based on stage
      switch (stage) {
        case "grading":
          await saveGradingConfig(payload as any);
          break;
        case "cooking":
          await saveCookingConfig(payload as any);
          break;
        case "packing":
          await savePackingConfig(payload as any);
          break;
        case "soaking":
          await saveSoakingConfig(payload as any);
          break;
      }
    },
    [
      thresholdGradingStage,
      thresholdCookingStage,
      thresholdPackingStage,
      thresholdSoakingStage,
      saveGradingConfig,
      saveCookingConfig,
      savePackingConfig,
      saveSoakingConfig,
    ]
  );

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({
      alertSettings,
      recipients,
      isLoading,
      isSaving,
      updateAlertSettings,
      saveAlertSettings,
      toggleAlertType,
      addRecipient,
      removeRecipient,
      updateRecipients,
      alertManifest,
      updateGenericThresholdStage,
      isManifestLoading,
      stageParams,
      updateStageParams,
      saveStageConfig,
      stageLoadingStates,
      stageSavingStates,
      thresholdGradingStage,
      thresholdCookingStage,
      thresholdPackingStage,
      thresholdSoakingStage,
      setGenericThresholdStage,
    }),
    [
      alertSettings,
      recipients,
      isLoading,
      isSaving,
      updateAlertSettings,
      saveAlertSettings,
      toggleAlertType,
      addRecipient,
      removeRecipient,
      updateRecipients,
      alertManifest,
      updateGenericThresholdStage,
      isManifestLoading,
      stageParams,
      updateStageParams,
      saveStageConfig,
      stageLoadingStates,
      stageSavingStates,
      thresholdGradingStage,
      thresholdCookingStage,
      thresholdPackingStage,
      thresholdSoakingStage,
      setGenericThresholdStage,
    ]
  );

  return (
    <AlertContext.Provider value={contextValue}>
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
