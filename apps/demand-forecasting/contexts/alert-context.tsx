import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { useRouter } from "next/router";
import {
  useAlertSettings,
  AlertManifest,
  useCustomerRecommendationConfig,
  useOrangeAlertConfig,
  useRedAlertConfig,
  StageConfigParams,
  useActiveAlertsQuery,
  useAcknowledgedAlertsQuery,
  AlertData,
  useUpdateAlertStatus,
  AlertStatusFilter,
  useSaveOrangeConfig,
  useSaveRedConfig,
  useSaveCustomerRecommendationConfig,
} from "@/hooks/data-fetching/useAlerts";
import { DateRange } from "@workspace/ui/components/date-range-picker";
import { formatDateTime } from "@/lib/utils";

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
  fcst_wm_yr_wk_nbr?: string;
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

export interface CustomerRecommendationStage {
  id: string;
  customer_recommendation_wos: string;
  customer_recommendation_sku: string;
  customer_recommendation_select_customer?: string;
  select_customer: number;
  operation?: RowOp;
}

export interface OrangeAlertStage {
  id: string;
  customer_recommendation_wos: string;
  customer_recommendation_sku: string;
  orange_select_customer?: string;
  select_customer: number;
  operation?: RowOp;
}

export interface RedAlertStage {
  id: string;
  customer_recommendation_wos: string;
  customer_recommendation_sku: string;
  red_select_customer?: string;
  select_customer: number;
  operation?: RowOp;
}

export type RecipientObject = {
  [alertType: string]: {
    WHATSAPP: string[];
    EMAIL: string[];
  };
} & {
  preferred_channel: "WHATSAPP" | "EMAIL";
};

export interface AlertStageType {
  [key: string]: {
    recipients: RecipientObject[];
  };
}
export interface AlertSettings {
  alert_status: AlertType[];
  levels: AlertStageType;
}

// Interface for the API payload structure
export interface AlertSettingsPayload {
  alert_status?: Record<string, boolean>;
  level?: {
    [levelKey: string]: {
      recipients: {
        preferred_channel?: "WHATSAPP" | "EMAIL";
      } & {
        [alertType: string]: {
          WHATSAPP: string[];
          EMAIL: string[];
        };
      };
    };
  };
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

  // Level management
  updateGenericThresholdLevel: (level: any, levelType: string) => void;
  // Recipients management
  addRecipient: (level: LevelKey, alertType: string, phone: string) => void;
  removeRecipient: (level: LevelKey, alertType: string, phone: string) => void;
  clearRecipients: (level: LevelKey, alertType: string) => void;
  updateRecipients: (recipients: RecipientsState) => void;

  // Alert manifest
  alertManifest: AlertManifest | null;
  isManifestLoading: boolean;
  setAlertManifest: (manifest: AlertManifest | null) => void;
  setIsManifestLoading: (loading: boolean) => void;

  // Level-specific hooks and parameters
  levelParams: Record<LevelKey, StageConfigParams>;
  updateLevelParams: (level: LevelKey, params: StageConfigParams) => void;
  saveLevelConfig: (level: LevelKey) => Promise<void>;

  // Level-specific data loading states
  levelLoadingStates: Record<LevelKey, boolean>;
  levelSavingStates: Record<LevelKey, boolean>;

  // Stage-specific data
  thresholdCustomerRecommendationLevel: CustomerRecommendationStage[];
  thresholdOrangeAlertLevel: OrangeAlertStage[];
  thresholdRedAlertLevel: RedAlertStage[];

  setGenericThresholdLevel: (newData: any[], levelType: string) => void;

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
  handlePageChange: (page: number) => void;
  handlePageSizeChange: (pageSize: number) => void;
  acknowledgeAlert: (alert: Alert, status: AlertStatusFilter) => void;
  unacknowledgeAlert: (alert: Alert, status: AlertStatusFilter) => void;
  updateAlertStatus: (alert: Alert, status: AlertStatusFilter) => void;
  clearAcknowledgedAlerts: () => void;
  refetchAlerts: () => void;
  columnFilters: Record<
    string,
    string | number | Array<string | number> | null
  >;
  setColumnFilters: (
    filters: Record<string, string | number | Array<string | number> | null>
  ) => void;
  setActiveAlerts: (alerts: Alert[]) => void;
  setAcknowledgedAlerts: (alerts: Alert[]) => void;
}

export type LevelKey = string;

export interface RecipientBucket {
  add: string[];
  remove: string[];
  phone?: string[];
  email?: string[];
}

export interface RecipientEntry {
  alert_type: string; // e.g. "yield_anomalies"
  value: RecipientBucket; // { add:[], remove:[] }
}

export interface StageRecipients {
  recipients: RecipientObject[];
}

export type RecipientsState = Record<string, StageRecipients>;

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export function AlertProvider({ children }: { children: ReactNode }) {
  // Initialize with default alert settings structure
  const defaultAlertSettings: AlertSettings = {
    alert_status: [
      { alert_type: "INVENTORY_STATUS", status: true },
      { alert_type: "SHIPMENT_DELAYS", status: true },
    ],
    levels: {
      customer_recommendation: {
        recipients: [],
      },
      orange_alert: {
        recipients: [],
      },
      red_alert: {
        recipients: [],
      },
    },
  };

  const [alertSettings, setAlertSettings] =
    useState<AlertSettings>(defaultAlertSettings);

  const [customerRecommendationLevel, setCustomerRecommendationLevel] =
    useState<CustomerRecommendationStage[]>([]);
  const [orangeAlertLevel, setOrangeAlertLevel] = useState<OrangeAlertStage[]>(
    []
  );
  const [redAlertLevel, setRedAlertLevel] = useState<RedAlertStage[]>([]);

  const emptyRecipients: RecipientsState = {
    customer_recommendation_alert: { recipients: [] },
    orange_alert: { recipients: [] },
    red_alert: { recipients: [] },
    shipment_delays_alert: { recipients: [] },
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
  const [levelParams, setLevelParams] = useState<
    Record<LevelKey, StageConfigParams>
  >({});

  // Check if we're on an alert-related page
  const router = useRouter();
  const isAlertPage = useMemo(() => {
    const pathname = router.pathname || router.asPath;
    return pathname?.includes("/alerts") || pathname?.includes("/alert");
  }, [router.pathname, router.asPath]);

  // Fetch alert settings
  const { data: settingsData, isLoading } = useAlertSettings({
    enabled: isAlertPage,
  });

  // Manifest loading state (will be set from alert page)
  const [isManifestLoading, setIsManifestLoading] = useState(false);

  // Alert management hooks - separate queries for active and acknowledged alerts
  const {
    data: activeAlertsData,
    isLoading: isLoadingActiveAlerts,
    error: activeAlertsError,
    refetch: refetchActiveAlerts,
    pagination: activeAlertsPagination,
  } = useActiveAlertsQuery({
    dateRange,
    alertStage,
    alertSeverity,
    processStage,
    page: currentPage,
    pageSize,
    columnFilters,
  });

  const {
    data: acknowledgedAlertsData,
    isLoading: isLoadingAcknowledgedAlerts,
    error: acknowledgedAlertsError,
    refetch: refetchAcknowledgedAlerts,
    pagination: acknowledgedAlertsPagination,
  } = useAcknowledgedAlertsQuery({
    dateRange,
    alertStage,
    alertSeverity,
    processStage,
    page: currentPage,
    pageSize,
    columnFilters,
  });

  const updateAlertStatusMutation = useUpdateAlertStatus();

  // Transform Cube.js data to our Alert interface - memoized for performance
  const transformCubeDataToAlerts = useCallback(
    (cubeData: AlertData[]): Alert[] => {
      return cubeData.map((item) => {
        const status = item["ANOMALIES_DATA.status"];
        const normalizedStatus = status?.toLowerCase() ?? "active";

        return {
          id: `${item["ANOMALIES_DATA.id"]}`,
          title: item["ANOMALIES_DATA.title"] || "Anomaly Detected",
          description:
            item["ANOMALIES_DATA.message"] || "Anomaly detected in the process",
          severity: item["ANOMALIES_DATA.anomaly_severity"]?.toLowerCase() as
            | "critical"
            | "warning"
            | "info",
          type: item["ANOMALIES_DATA.anomaly_type"]?.toLowerCase(),
          time: formatDateTime(item["ANOMALIES_DATA.updated_at"]),
          status,
          stage: item["ANOMALIES_DATA.process_stage"] || "Unknown",
          acknowledged: normalizedStatus === "acknowledged",
          customer_po: item["ANOMALIES_DATA.customer_po"],
          product_sku: item["ANOMALIES_DATA.sku"],
          fcst_wm_yr_wk_nbr: item["ANOMALIES_DATA.fcst_wm_yr_wk_nbr"],
        };
      });
    },
    []
  );

  // Use transformed Cube.js data from separate queries
  useEffect(() => {
    if (activeAlertsData && Array.isArray(activeAlertsData)) {
      setActiveAlerts(transformCubeDataToAlerts(activeAlertsData));
    }
  }, [activeAlertsData, transformCubeDataToAlerts]);

  useEffect(() => {
    if (acknowledgedAlertsData && Array.isArray(acknowledgedAlertsData)) {
      setAcknowledgedAlerts(transformCubeDataToAlerts(acknowledgedAlertsData));
    }
  }, [acknowledgedAlertsData, transformCubeDataToAlerts]);

  // Combined refetch function for both active and acknowledged alerts
  const refetchAllAlerts = useCallback(() => {
    refetchActiveAlerts(true);
    refetchAcknowledgedAlerts(true);
  }, [refetchActiveAlerts, refetchAcknowledgedAlerts]);

  // Stage-specific data fetching
  const {
    data: customerRecommendationData,
    isLoading: customerRecommendationLoading,
    refetch: refetchCustomerRecommendation,
  } = useCustomerRecommendationConfig(
    levelParams.customer_recommendation_alert,
    { enabled: isAlertPage }
  );
  const {
    data: orangeAlertData,
    isLoading: orangeAlertLoading,
    refetch: refetchOrangeAlert,
  } = useOrangeAlertConfig(levelParams.orange_alert, { enabled: isAlertPage });
  const {
    data: redAlertData,
    isLoading: redAlertLoading,
    refetch: refetchRedAlert,
  } = useRedAlertConfig(levelParams.red_alert, { enabled: isAlertPage });

  // Stage-specific save mutations
  const { mutateAsync: saveOrangeConfig, isPending: orangeSaving } =
    useSaveOrangeConfig();
  const { mutateAsync: saveRedConfig, isPending: redSaving } =
    useSaveRedConfig();
  const {
    mutateAsync: saveCustomerRecommendationConfig,
    isPending: customerRecommendationSaving,
  } = useSaveCustomerRecommendationConfig();

  // Aggregate loading and saving states
  const levelLoadingStates = useMemo(
    () => ({
      customer_recommendation_alert: customerRecommendationLoading,
      orange_alert: orangeAlertLoading,
      red_alert: redAlertLoading,
      shipment_delays_alert: false, // Add default loading state
    }),
    [customerRecommendationLoading, orangeAlertLoading, redAlertLoading]
  );

  const levelSavingStates = useMemo(
    () => ({
      customer_recommendation_alert: customerRecommendationSaving,
      orange_alert: orangeSaving,
      red_alert: redSaving,
      shipment_delays_alert: false, // Add default saving state
    }),
    [customerRecommendationSaving, orangeSaving, redSaving]
  );

  // Initialize levelParams dynamically from manifest when manifest changes
  useEffect(() => {
    if (alertManifest) {
      const initialLevelParams: Record<LevelKey, StageConfigParams> = {};
      alertManifest?.manifests?.[0]?.alert_manifest_json?.alert_settings_screen?.sections?.forEach(
        (section: any) => {
          section.levels?.forEach((level: any) => {
            initialLevelParams[level.id] = {
              page: 1,
              page_size: 10,
              total_count: 1,
              search: "",
            };
          });
        }
      );
      setLevelParams(initialLevelParams);
    }
  }, [alertManifest]);
  useEffect(() => {
    if (customerRecommendationData?.threshold) {
      setCustomerRecommendationLevel(
        customerRecommendationData.threshold as unknown as CustomerRecommendationStage[]
      );
      setLevelParams((prev) => ({
        ...prev,
        customer_recommendation_alert: {
          ...prev.customer_recommendation_alert,
          total_count: customerRecommendationData.total_count,
          page_size: customerRecommendationData.page_size,
          page: customerRecommendationData.page,
        },
      }));
    }
  }, [customerRecommendationData]);
  useEffect(() => {
    if (orangeAlertData?.threshold) {
      setOrangeAlertLevel(
        orangeAlertData.threshold as unknown as OrangeAlertStage[]
      );
      setLevelParams((prev) => ({
        ...prev,
        orange_alert: {
          ...prev.orange_alert,
          total_count: orangeAlertData.total_count,
          page_size: orangeAlertData.page_size,
          page: orangeAlertData.page,
        },
      }));
    }
  }, [orangeAlertData]);

  useEffect(() => {
    if (redAlertData?.threshold) {
      setRedAlertLevel(redAlertData.threshold as unknown as RedAlertStage[]);
      setLevelParams((prev) => ({
        ...prev,
        red_alert: {
          ...prev.red_alert,
          total_count: redAlertData.total_count,
          page_size: redAlertData.page_size,
          page: redAlertData.page,
        },
      }));
    }
  }, [redAlertData]);

  useEffect(() => {
    if (settingsData?.data) {
      const formatRecipientsForLevel = (levelData: any) => {
        const alertTypes = new Set<string>();
        alertManifest?.manifests?.[0]?.alert_manifest_json?.alert_settings_screen?.sections?.forEach(
          (section: any) => {
            section.levels?.forEach((level: any) => {
              level.alerts?.forEach((alert: any) => {
                if (alert.group) {
                  alertTypes.add(alert.group);
                }
              });
            });
          }
        );

        // Create recipient array structure
        const recipientsArray: RecipientObject[] = [];

        // Check if we have recipients data in the new API format (array)
        if (levelData?.recipients && Array.isArray(levelData.recipients)) {
          // New API format with array structure
          recipientsArray.push(...levelData.recipients);
        } else {
          // Handle old format or create default structure
          const recipientsStructure: Record<
            string,
            { WHATSAPP: string[]; EMAIL: string[] }
          > = {};

          Array.from(alertTypes).forEach((group) => {
            // Check if we have recipients data in the old API format
            const recipientsData = levelData?.recipients?.[group.toUpperCase()];
            const directData = levelData?.[group]; // For backward compatibility with direct arrays

            if (recipientsData) {
              // Old API format with WHATSAPP/EMAIL structure
              recipientsStructure[group.toUpperCase()] = {
                WHATSAPP: recipientsData.WHATSAPP || [],
                EMAIL: recipientsData.EMAIL || [],
              };
            } else if (directData) {
              // Very old format with direct array - separate by type
              const whatsappNumbers: string[] = [];
              const emails: string[] = [];

              directData.forEach((recipient: string) => {
                if (recipient.includes("@")) {
                  emails.push(recipient);
                } else {
                  whatsappNumbers.push(recipient);
                }
              });

              recipientsStructure[group.toUpperCase()] = {
                WHATSAPP: whatsappNumbers,
                EMAIL: emails,
              };
            } else {
              // Default empty structure
              recipientsStructure[group.toUpperCase()] = {
                WHATSAPP: [],
                EMAIL: [],
              };
            }
          });

          // Convert old structure to new array format
          if (Object.keys(recipientsStructure).length > 0) {
            recipientsArray.push({
              ...recipientsStructure,
              preferred_channel: levelData?.preferred_channel || "WHATSAPP",
            });
          }
        }

        return {
          recipients: recipientsArray,
        };
      };

      const levelData = settingsData.data.levels;

      if (!levelData) {
        const levelKeys: Record<string, any> = {};
        alertManifest?.manifests?.[0]?.alert_manifest_json?.alert_settings_screen?.sections?.forEach(
          (section: any) => {
            section.levels?.forEach((level: any) => {
              const emptyFormattedData = formatRecipientsForLevel({});
              levelKeys[level.id] = {
                recipients: emptyFormattedData.recipients,
              };
            });
          }
        );

        const emptyLevels: AlertSettings = {
          alert_status: settingsData.data.alert_status || [],
          levels: levelKeys,
        };

        // Create recipients structure dynamically
        const recipientsStructure: any = {};
        alertManifest?.manifests?.[0]?.alert_manifest_json?.alert_settings_screen?.sections?.forEach(
          (section: any) => {
            section.levels?.forEach((level: any) => {
              const emptyFormattedData = formatRecipientsForLevel({});
              recipientsStructure[level.id] = {
                recipients: emptyFormattedData.recipients,
              };
            });
          }
        );

        setRecipients(recipientsStructure);
        setAlertSettings(emptyLevels);
        return;
      }

      // Add operation field to each threshold with value "update"

      // Create levels structure dynamically based on manifest
      const dynamicLevels: Record<string, any> = {};
      const dynamicRecipients: Record<string, any> = {};

      alertManifest?.manifests?.[0]?.alert_manifest_json?.alert_settings_screen?.sections?.forEach(
        (section: any) => {
          section.levels?.forEach((level: any) => {
            // Map level.id to levelData keys (convert to uppercase for API response)
            const levelDataKey = level.id.toUpperCase();
            const fullLevelData = levelData?.[levelDataKey] ?? {};

            const formattedData = formatRecipientsForLevel(fullLevelData);

            dynamicLevels[level.id] = {
              recipients: formattedData.recipients,
            };

            dynamicRecipients[level.id] = {
              recipients: formattedData.recipients,
            };
          });
        }
      );

      const updatedLevels: AlertSettings = {
        alert_status: settingsData.data.alert_status.map((status) => ({
          alert_type: status.alert_type,
          status: status.status,
        })),
        levels: dynamicLevels,
      };

      setRecipients(dynamicRecipients);
      setAlertSettings(updatedLevels);
    }
  }, [settingsData, alertManifest]);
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

  const updateGenericThresholdLevel = useCallback(
    (level: any, levelType: string) => {
      const getLatestState = (levels: any[], level: any) => {
        const existingIndex = levels.findIndex((l) => l.id === level.id);
        let updatedThreshold: any[];

        if (existingIndex >= 0) {
          // Update existing level and move it to front
          updatedThreshold = [
            level,
            ...levels.filter((l) => l.id !== level.id),
          ];
        } else {
          // Add new level
          updatedThreshold = [level, ...levels];
        }
        return updatedThreshold;
      };
      switch (levelType) {
        case "customer_recommendation_alert":
          setCustomerRecommendationLevel((prev) => getLatestState(prev, level));
          break;
        case "orange_alert":
          setOrangeAlertLevel((prev) => getLatestState(prev, level));
          break;
        case "red_alert":
          setRedAlertLevel((prev) => getLatestState(prev, level));
          break;
      }
    },
    []
  );

  const setGenericThresholdLevel = useCallback(
    (newData: any[], levelType: string) => {
      switch (levelType) {
        case "customer_recommendation_alert":
          setCustomerRecommendationLevel(newData);
          break;
        case "orange_alert":
          setOrangeAlertLevel(newData);
          break;
        case "red_alert":
          setRedAlertLevel(newData);
          break;
      }
    },
    []
  );

  const addRecipient = useCallback(
    (level: LevelKey, alertType: string, phone: string) => {
      setRecipients((prev) => {
        const levelObj = prev[level] ?? { recipients: [] };
        const alertKey = alertType.toUpperCase();

        // Find existing recipient object or create new one
        let recipientObj = levelObj.recipients.find((obj: RecipientObject) =>
          obj.hasOwnProperty(alertKey)
        );

        if (!recipientObj) {
          // Create new recipient object
          recipientObj = {
            [alertKey]: {
              WHATSAPP: [],
              EMAIL: [],
            },
            preferred_channel: "WHATSAPP",
          } as RecipientObject;
          levelObj.recipients.push(recipientObj);
        }

        // Determine if it's email or phone number
        const isEmail = phone.includes("@");
        const channel = isEmail ? "EMAIL" : "WHATSAPP";

        // Add to the appropriate channel if not already present
        if (
          recipientObj &&
          recipientObj[alertKey] &&
          !recipientObj[alertKey][channel].includes(phone)
        ) {
          recipientObj[alertKey][channel] = [
            ...recipientObj[alertKey][channel],
            phone,
          ];
        }

        const updatedLevel = {
          ...levelObj,
          recipients: [...levelObj.recipients],
        };

        return { ...prev, [level]: updatedLevel };
      });
    },
    []
  );

  const removeRecipient = useCallback(
    (level: LevelKey, alertType: string, phone: string) => {
      setRecipients((prev) => {
        const levelObj = prev[level] ?? { recipients: [] };
        const alertKey = alertType.toUpperCase();

        // Find the recipient object containing this alert type
        const recipientObjIndex = levelObj.recipients.findIndex(
          (obj: RecipientObject) => obj.hasOwnProperty(alertKey)
        );

        if (recipientObjIndex === -1) {
          return prev; // Nothing to remove
        }

        const recipientObj = levelObj.recipients[recipientObjIndex];

        // Determine if it's email or phone number
        const isEmail = phone.includes("@");
        const channel = isEmail ? "EMAIL" : "WHATSAPP";

        // Remove from the appropriate channel
        recipientObj[alertKey][channel] = recipientObj[alertKey][
          channel
        ].filter((recipient: string) => recipient !== phone);

        // If both channels are empty, remove the entire alert type
        if (
          recipientObj[alertKey].WHATSAPP.length === 0 &&
          recipientObj[alertKey].EMAIL.length === 0
        ) {
          delete recipientObj[alertKey];
        }

        // If the recipient object has no alert types left, remove it from the array
        const hasAlertTypes = Object.keys(recipientObj).some(
          (key) => key !== "preferred_channel"
        );
        if (!hasAlertTypes) {
          levelObj.recipients.splice(recipientObjIndex, 1);
        }

        const updatedLevel = {
          ...levelObj,
          recipients: [...levelObj.recipients],
        };

        return { ...prev, [level]: updatedLevel };
      });
    },
    []
  );

  const clearRecipients = useCallback((level: LevelKey, alertType: string) => {
    setRecipients((prev) => {
      const levelObj = prev[level] ?? { recipients: [] };
      const alertKey = alertType.toUpperCase();

      // Find the recipient object containing this alert type
      const recipientObjIndex = levelObj.recipients.findIndex(
        (obj: RecipientObject) => obj.hasOwnProperty(alertKey)
      );

      if (recipientObjIndex !== -1) {
        const recipientObj = levelObj.recipients[recipientObjIndex];

        // Clear all recipients for this alert type
        recipientObj[alertKey] = {
          WHATSAPP: [],
          EMAIL: [],
        };
      }

      const updatedLevel = {
        ...levelObj,
        recipients: [...levelObj.recipients],
      };

      return { ...prev, [level]: updatedLevel };
    });
  }, []);

  const updateRecipients = useCallback((newRecipients: RecipientsState) => {
    setRecipients(newRecipients);
  }, []);

  // Set alert manifest from external source (alert page)
  const handleSetAlertManifest = useCallback(
    (manifest: AlertManifest | null) => {
      setAlertManifest(manifest);
    },
    []
  );

  // Set manifest loading state from external source (alert page)
  const handleSetIsManifestLoading = useCallback((loading: boolean) => {
    setIsManifestLoading(loading);
  }, []);

  // Update level parameters (for pagination and search)
  const updateLevelParams = useCallback(
    (level: LevelKey, params: StageConfigParams) => {
      setLevelParams((prev) => ({
        ...prev,
        [level]: { ...prev[level], ...params },
      }));
    },
    []
  );

  // Save level-specific configuration
  const saveLevelConfig = useCallback(
    async (level: LevelKey) => {
      let levelData;
      switch (level) {
        case "customer_recommendation_alert":
          levelData = customerRecommendationLevel;
          break;
        case "orange_alert":
          levelData = orangeAlertLevel;
          break;
        case "red_alert":
          levelData = redAlertLevel;
          break;
      }

      // Format threshold data based on level type and group by operation
      const formatThreshold = (thresholds: any[], levelType: string) => {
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

            // If entry has a real ID (not temp_id) and no operation is set, it should be "update"
            if (
              !operation &&
              threshold.id &&
              !threshold.id.includes("temp_id")
            ) {
              operation = "update";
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
              // Remove temp_id items for add operations
              if (operation === "add" && threshold.id?.includes("temp_id")) {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { id, ...itemWithoutId } = threshold;

                const data = {
                  ...itemWithoutId,
                  sku:
                    itemWithoutId.customer_recommendation_sku ||
                    itemWithoutId.orange_sku ||
                    itemWithoutId.red_sku,
                };

                return data;
              }

              let itemData;
              switch (levelType) {
                case "customer_recommendation_alert":
                  itemData = {
                    ...(threshold.id &&
                      !threshold.id.includes("temp_id") && {
                        id: threshold.id,
                      }),
                    selected_customer: threshold.selected_customer,
                    sku: threshold.customer_recommendation_sku,
                    min_wos: threshold.min_wos,
                    max_wos: threshold.max_wos,
                  };
                  break;
                case "orange_alert":
                  itemData = {
                    ...(threshold.id &&
                      !threshold.id.includes("temp_id") && {
                        id: threshold.id,
                      }),
                    selected_customer: threshold.selected_customer,
                    sku: threshold.sku,
                    min_wos: threshold.min_wos,
                    max_wos: threshold.max_wos,
                  };
                  break;
                case "red_alert":
                  itemData = {
                    ...threshold,
                  };
                  break;
                default:
                  itemData = threshold;
              }
              return itemData;
            });

            return {
              operation,
              items: formattedItems,
            };
          }
        });
      };

      const payload = {
        threshold: formatThreshold(levelData as any[], level),
      };
      // Call the appropriate save function based on level
      switch (level) {
        case "customer_recommendation_alert":
          await saveCustomerRecommendationConfig(payload as any);
          refetchCustomerRecommendation();
          break;
        case "orange_alert":
          await saveOrangeConfig(payload as any);
          refetchOrangeAlert();
          break;
        case "red_alert":
          await saveRedConfig(payload as any);
          refetchRedAlert();
          break;
      }

      // Invalidate and refetch active alerts after saving threshold configuration
    },
    [
      customerRecommendationLevel,
      orangeAlertLevel,
      redAlertLevel,
      saveCustomerRecommendationConfig,
      saveOrangeConfig,
      saveRedConfig,
      refetchCustomerRecommendation,
      refetchOrangeAlert,
      refetchRedAlert,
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
            console.error(`Failed to update alert status to ${status}:`, error);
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

  const isLoadingAlertsValue =
    selectedAlertStatusTab === "active"
      ? isLoadingActiveAlerts
      : isLoadingAcknowledgedAlerts;

  const alertErrorValue =
    selectedAlertStatusTab === "active"
      ? activeAlertsError
      : acknowledgedAlertsError;

  const paginationValue =
    selectedAlertStatusTab === "active"
      ? activeAlertsPagination
      : acknowledgedAlertsPagination;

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
      clearRecipients,
      updateRecipients,
      alertManifest,
      updateGenericThresholdLevel,
      isManifestLoading,
      setAlertManifest: handleSetAlertManifest,
      setIsManifestLoading: handleSetIsManifestLoading,
      levelParams,
      updateLevelParams,
      saveLevelConfig,
      levelLoadingStates,
      levelSavingStates,
      thresholdCustomerRecommendationLevel: customerRecommendationLevel,
      thresholdOrangeAlertLevel: orangeAlertLevel,
      thresholdRedAlertLevel: redAlertLevel,
      setGenericThresholdLevel,
      // Alert management properties
      alerts: [...activeAlerts, ...acknowledgedAlerts],
      activeAlerts,
      acknowledgedAlerts,
      alertStatusFilter,
      alertStage,
      alertSeverity,
      processStage,
      selectedAlertStatusTab,
      dateRange,
      columnFilters,
      isLoadingAlerts: isLoadingAlertsValue,
      alertError: alertErrorValue,
      pagination: paginationValue,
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
      handlePageChange,
      handlePageSizeChange,
      acknowledgeAlert,
      unacknowledgeAlert,
      updateAlertStatus,
      clearAcknowledgedAlerts,
      refetchAlerts: refetchAllAlerts,
      setColumnFilters,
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
      clearRecipients,
      updateRecipients,
      alertManifest,
      updateGenericThresholdLevel,
      isManifestLoading,
      handleSetAlertManifest,
      handleSetIsManifestLoading,
      levelParams,
      updateLevelParams,
      saveLevelConfig,
      levelLoadingStates,
      levelSavingStates,
      customerRecommendationLevel,
      orangeAlertLevel,
      redAlertLevel,
      setGenericThresholdLevel,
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
      isLoadingAlertsValue,
      alertErrorValue,
      paginationValue,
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
      setColumnFilters,
      setActiveAlerts,
      setAcknowledgedAlerts,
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
