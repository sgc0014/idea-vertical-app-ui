import {
  AlertData,
  AlertManifest,
  AlertStatusFilter,
  StageConfigParams,
  useAcknowledgedAlertsQuery,
  useActiveAlertsQuery,
  useAlertManifest,
  useAlertSettings,
  useCookingConfig,
  useGradingConfig,
  usePackingConfig,
  useSaveCookingConfig,
  useSaveGradingConfig,
  useSavePackingConfig,
  useSaveSoakingConfig,
  useSoakingConfig,
  useUpdateAlertStatus,
} from "@/hooks/data-fetching/useAlerts";
import { DateRange } from "@workspace/ui/components/date-range-picker";
import { format } from "date-fns";
import { normalizeUnitId } from "@/utilities/alert-utils";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/router";

// Alert interface for the management system
export interface AlertStageOptionsType {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
}
export interface Alert {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "warning" | "info";
  type: string;
  time: string;
  lot?: string;
  stage: string;
  acknowledged: boolean;
  status?: string;
  customer_po?: string;
  product_sku?: string;
}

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
    GRADING_STAGE?: {
      YIELD_ANOMALIES?: {
        add: string[];
        remove: string[];
      };
      QUALITY_ISSUES?: {
        add: string[];
        remove: string[];
      };
      UNIT_RECIPIENTS?: Record<
        string,
        {
          add: string[];
          remove: string[];
        }
      >;
    };
    COOKING_STAGE?: {
      QUALITY_ISSUES?: {
        add: string[];
        remove: string[];
      };
      PROCESS_DELAYS?: {
        add: string[];
        remove: string[];
      };
      UNIT_RECIPIENTS?: Record<
        string,
        {
          add: string[];
          remove: string[];
        }
      >;
    };
    SOAKING_STAGE?: {
      YIELD_ANOMALIES?: {
        add: string[];
        remove: string[];
      };
      QUALITY_ISSUES?: {
        add: string[];
        remove: string[];
      };
      PROCESS_DELAYS?: {
        add: string[];
        remove: string[];
      };
      UNIT_RECIPIENTS?: Record<
        string,
        {
          add: string[];
          remove: string[];
        }
      >;
    };
    PACKING_STAGE?: {
      YIELD_ANOMALIES?: {
        add: string[];
        remove: string[];
      };
      QUALITY_ISSUES?: {
        add: string[];
        remove: string[];
      };
      UNIT_RECIPIENTS?: Record<
        string,
        {
          add: string[];
          remove: string[];
        }
      >;
    };
    // Legacy structure for backward compatibility
    grading?: {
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
    cooking?: {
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
    packing?: {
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
    soaking?: {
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

  // Actions
  updateAlertSettings: (settings: Partial<AlertSettings>) => void;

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

  // Alert management state
  alerts: Alert[];
  activeAlerts: Alert[];
  acknowledgedAlerts: Alert[];
  alertStatusFilter: AlertStatusFilter;
  alertStage: string;
  alertSeverity: string;
  processStage: string;
  selectedAlertStatusTab: string;
  dateRange: DateRange;
  columnFilters: Record<
    string,
    string | number | Array<string | number> | null
  >;
  isLoadingAlerts: boolean;
  alertError: Error | null;
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    pageSize: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  currentPage: number;
  pageSize: number;
  isUpdatingStatus: boolean;
  updateAlertStatusError: Error | null;

  // Alert management actions
  setAlertStatusFilter: (filter: AlertStatusFilter) => void;
  setAlertStage: (stage: string) => void;
  setAlertSeverity: (severity: string) => void;
  setProcessStage: (stage: string) => void;
  setSelectedAlertStatusTab: (tab: string) => void;
  setDateRange: (range: DateRange) => void;
  setColumnFilters: (
    filters: Record<string, string | number | Array<string | number> | null>
  ) => void;
  handlePageChange: (page: number) => void;
  handlePageSizeChange: (pageSize: number) => void;
  acknowledgeAlert: (alert: Alert, status: AlertStatusFilter) => void;
  unacknowledgeAlert: (alert: Alert, status: AlertStatusFilter) => void;
  updateAlertStatus: (alert: Alert, status: AlertStatusFilter) => void;
  clearAcknowledgedAlerts: () => void;
  refetchAlerts: () => void;
  setActiveAlerts: (alerts: Alert[]) => void;
  setAcknowledgedAlerts: (alerts: Alert[]) => void;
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

  // Alert management state
  const [alertStatusFilter, setAlertStatusFilter] =
    useState<AlertStatusFilter>("active");
  const [alertStage, setAlertStage] = useState<string>("all");
  const [alertSeverity, setAlertSeverity] = useState<string>("all");
  const [processStage, setProcessStage] = useState<string>("all");
  const [selectedAlertStatusTab, setSelectedAlertStatusTab] =
    useState<string>("active");
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const today = new Date();
    const lastWeek = new Date();
    lastWeek.setDate(today.getDate() - 7);
    return {
      from: lastWeek,
      to: today,
    };
  });
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Alert[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [columnFilters, setColumnFilters] = useState<
    Record<string, string | number | Array<string | number> | null>
  >({});

  // Stage-specific parameters for pagination and search
  const [stageParams, setStageParams] = useState<
    Record<StageKey, StageConfigParams>
  >({
    grading: { page: 1, page_size: 10, total_count: 1, search: "" },
    cooking: { page: 1, page_size: 10, total_count: 1, search: "" },
    packing: { page: 1, page_size: 10, total_count: 1, search: "" },
    soaking: { page: 1, page_size: 10, total_count: 1, search: "" },
  });

  // Check if we're on an alert-related page
  const router = useRouter();
  const isAlertPage = useMemo(() => {
    const pathname = router.pathname || router.asPath;
    return pathname?.includes("/alerts") || pathname?.includes("/alert");
  }, [router.pathname, router.asPath]);

  // Fetch alert settings - only on alert pages
  const { data: settingsData, isLoading } = useAlertSettings({
    enabled: isAlertPage,
  });

  // Fetch alert manifest - only on alert pages
  const { data: manifestData, isLoading: isManifestLoading } =
    useAlertManifest({
      enabled: isAlertPage,
    });

  // Alert management hooks - separate queries for active and acknowledged alerts
  // Only fetch on alert pages
  const {
    data: activeAlertsData,
    isLoading: isLoadingActiveAlerts,
    error: activeAlertsError,
    refetch: refetchActiveAlerts,
    pagination: activeAlertsPagination,
  } = useActiveAlertsQuery(
    isAlertPage
      ? {
          dateRange,
          alertStage,
          alertSeverity,
          processStage,
          page: currentPage,
          pageSize,
          columnFilters,
        }
      : undefined
  );

  const {
    data: acknowledgedAlertsData,
    isLoading: isLoadingAcknowledgedAlerts,
    error: acknowledgedAlertsError,
    refetch: refetchAcknowledgedAlerts,
    pagination: acknowledgedAlertsPagination,
  } = useAcknowledgedAlertsQuery(
    isAlertPage
      ? {
          dateRange,
          alertStage,
          alertSeverity,
          processStage,
          page: currentPage,
          pageSize,
          columnFilters,
        }
      : undefined
  );

  const updateAlertStatusMutation = useUpdateAlertStatus();

  // Combined refetch function for both active and acknowledged alerts
  const refetchAllAlerts = useCallback(() => {
    refetchActiveAlerts(true);
    refetchAcknowledgedAlerts(true);
  }, [refetchActiveAlerts, refetchAcknowledgedAlerts]);

  // Transform Cube.js data to our Alert interface - memoized for performance
  const transformCubeDataToAlerts = useCallback(
    (cubeData: AlertData[]): Alert[] => {
      return cubeData.map((item) => {
        const utcDate = new Date(item["ANOMALY_NUMBER.updated_at"] + "Z");

        const formatted = format(utcDate, "MMM d, yyyy, h:mm a");

        return {
          id: `${item["ANOMALY_NUMBER.id"]}`,
          title: item["ANOMALY_NUMBER.title"] || "Anomaly Detected",
          description:
            item["ANOMALY_NUMBER.message"] || "Anomaly detected in the process",
          severity: item["ANOMALY_NUMBER.anomaly_severity"]?.toLowerCase() as
            | "critical"
            | "warning"
            | "info",
          type: item["ANOMALY_NUMBER.anomaly_type"]?.toLowerCase(),
          time: formatted,
          status: item["ANOMALY_NUMBER.status"],
          lot: item["ANOMALY_NUMBER.lot_number"],
          stage: item["ANOMALY_NUMBER.process_stage"] || "Unknown",
          acknowledged: false,
          customer_po: item["ANOMALY_NUMBER.customer_po"],
          product_sku: item["ANOMALY_NUMBER.sku"],
        };
      });
    },
    []
  );

  // Use transformed Cube.js data from separate queries
  useEffect(() => {
    if (activeAlertsData && Array.isArray(activeAlertsData)) {
      const transformedActiveAlerts =
        transformCubeDataToAlerts(activeAlertsData);
      setActiveAlerts(transformedActiveAlerts);
    }
  }, [activeAlertsData, transformCubeDataToAlerts]);

  useEffect(() => {
    if (acknowledgedAlertsData && Array.isArray(acknowledgedAlertsData)) {
      const transformedAcknowledgedAlerts = transformCubeDataToAlerts(
        acknowledgedAlertsData
      );
      setAcknowledgedAlerts(transformedAcknowledgedAlerts);
    }
  }, [acknowledgedAlertsData, transformCubeDataToAlerts]);

  // Stage-specific data fetching
  const { data: gradingData, isLoading: gradingLoading } = useGradingConfig(
    stageParams.grading,
    isAlertPage
  );
  const { data: cookingData, isLoading: cookingLoading } = useCookingConfig(
    stageParams.cooking,
    isAlertPage
  );
  const { data: packingData, isLoading: packingLoading } = usePackingConfig(
    stageParams.packing,
    isAlertPage
  );
  const { data: soakingData, isLoading: soakingLoading } = useSoakingConfig(
    stageParams.soaking,
    isAlertPage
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
      const formatRecipientsForStage = (stageRecipients: any) => {
        const recipients: RecipientEntry[] = [];

        // Static alert types
        const staticTypes = [
          "yield_anomalies",
          "quality_issues",
          "process_delays",
        ];
        staticTypes.forEach((alertType) => {
          if (stageRecipients[alertType]) {
            recipients.push({
              alert_type: alertType,
              value: { add: stageRecipients[alertType] || [], remove: [] },
            });
          }
        });
        // Dynamic unit types (any key that matches unit_* pattern)
        Object.keys(stageRecipients).forEach((key) => {
          const normalizedKey = normalizeUnitId(key);
          if (
            normalizedKey.startsWith("unit") &&
            !staticTypes.some(
              (staticType) => normalizeUnitId(staticType) === normalizedKey
            )
          ) {
            // Normalize the alert_type to ensure consistency
            recipients.push({
              alert_type: normalizedKey,
              value: { add: stageRecipients[key] || [], remove: [] },
            });
          }
        });

        return recipients;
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
          // Update existing stage and move it to front
          updatedThreshold = [
            stage,
            ...stages.filter((s) => s.id !== stage.id),
          ];
        } else {
          // Add new stage
          updatedThreshold = [stage, ...stages];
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
    // Normalize alertType for comparison to handle unit ID inconsistencies
    const normalizedAlertType = normalizeUnitId(alertType);
    const idx = stageObj.recipients.findIndex(
      (r) => normalizeUnitId(r.alert_type) === normalizedAlertType
    );
    if (idx >= 0) return { idx, stageObj };

    // create if missing - normalize alertType to ensure consistency
    const newStageObj: StageRecipients = {
      recipients: [
        ...stageObj.recipients,
        { alert_type: normalizedAlertType, value: { add: [], remove: [] } },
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
          // Normalize alertType for lookup to handle unit ID inconsistencies
          const normalizedAlertType = normalizeUnitId(alertType);
          // Check all possible variations of the unit ID in the API data
          const wasInInitialData =
            stageRecipients &&
            Object.keys(stageRecipients).some(
              (key) =>
                normalizeUnitId(key) === normalizedAlertType &&
                (stageRecipients as any)[key]?.includes(phone)
            );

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
  // Alert management functions
  const updateAlertStatus = useCallback(
    (alert: Alert, status: AlertStatusFilter) => {
      setIsUpdatingStatus(true);

      updateAlertStatusMutation.mutate(
        {
          alertId: alert.id,
          status,
        },
        {
          onSuccess: () => {
            setIsUpdatingStatus(false);
            refetchAllAlerts();
          },
          onError: (error) => {
            setIsUpdatingStatus(false);
            // Revert optimistic update on error
            console.error(`Failed to update alert status to ${status}:`, error);
            // Revert the optimistic update by refetching data
            refetchAllAlerts();
          },
        }
      );
    },
    [updateAlertStatusMutation, refetchAllAlerts]
  );

  const acknowledgeAlert = useCallback(
    (alert: Alert, status: AlertStatusFilter) => {
      updateAlertStatus(alert, status);
    },
    [updateAlertStatus]
  );

  const unacknowledgeAlert = useCallback(
    (alert: Alert, status: AlertStatusFilter) => {
      updateAlertStatus(alert, status);
    },
    [updateAlertStatus]
  );

  const clearAcknowledgedAlerts = useCallback(() => {}, []);

  // Pagination control functions
  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handlePageSizeChange = useCallback((newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes
  }, []);

  // Reset page when filters change
  const handleSetAlertStage = useCallback((stage: string) => {
    setAlertStage(stage);
    setCurrentPage(1);
  }, []);

  const handleSetAlertSeverity = useCallback((severity: string) => {
    setAlertSeverity(severity);
    setCurrentPage(1);
  }, []);

  const handleSetProcessStage = useCallback((stage: string) => {
    setProcessStage(stage);
    setCurrentPage(1);
  }, []);

  const handleSetSelectedAlertStatusTab = useCallback((tab: string) => {
    setSelectedAlertStatusTab(tab);
    setCurrentPage(1);
  }, []);

  const handleSetDateRange = useCallback((range: DateRange) => {
    setDateRange(range);
    setCurrentPage(1);
  }, []);

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({
      alertSettings,
      recipients,
      isLoading,
      updateAlertSettings,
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
      // Alert management properties
      alerts: [...activeAlerts, ...acknowledgedAlerts], // Combined alerts for backward compatibility
      activeAlerts,
      acknowledgedAlerts,
      alertStatusFilter,
      alertStage,
      alertSeverity,
      processStage,
      selectedAlertStatusTab,
      dateRange,
      columnFilters,
      isLoadingAlerts:
        selectedAlertStatusTab === "active"
          ? isLoadingActiveAlerts
          : isLoadingAcknowledgedAlerts,
      alertError:
        selectedAlertStatusTab === "active"
          ? activeAlertsError
          : acknowledgedAlertsError,
      pagination:
        selectedAlertStatusTab === "active"
          ? activeAlertsPagination
          : acknowledgedAlertsPagination,
      currentPage,
      pageSize,
      isUpdatingStatus,
      updateAlertStatusError: updateAlertStatusMutation.error,
      setAlertStatusFilter,
      setAlertStage: handleSetAlertStage,
      setAlertSeverity: handleSetAlertSeverity,
      setProcessStage: handleSetProcessStage,
      setSelectedAlertStatusTab: handleSetSelectedAlertStatusTab,
      setDateRange: handleSetDateRange,
      setColumnFilters,
      handlePageChange,
      handlePageSizeChange,
      acknowledgeAlert,
      unacknowledgeAlert,
      updateAlertStatus,
      clearAcknowledgedAlerts,
      refetchAlerts: refetchAllAlerts,
      setActiveAlerts,
      setAcknowledgedAlerts,
    }),
    [
      alertSettings,
      recipients,
      isLoading,
      updateAlertSettings,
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
      // Alert management dependencies
      activeAlerts,
      acknowledgedAlerts,
      alertStatusFilter,
      alertStage,
      alertSeverity,
      processStage,
      selectedAlertStatusTab,
      dateRange,
      columnFilters,
      isLoadingActiveAlerts,
      isLoadingAcknowledgedAlerts,
      activeAlertsError,
      acknowledgedAlertsError,
      activeAlertsPagination,
      acknowledgedAlertsPagination,
      currentPage,
      pageSize,
      isUpdatingStatus,
      updateAlertStatusMutation.error,
      handleSetAlertStage,
      handleSetAlertSeverity,
      handleSetProcessStage,
      handleSetSelectedAlertStatusTab,
      handleSetDateRange,
      handlePageChange,
      handlePageSizeChange,
      acknowledgeAlert,
      unacknowledgeAlert,
      updateAlertStatus,
      clearAcknowledgedAlerts,
      refetchAllAlerts,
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
