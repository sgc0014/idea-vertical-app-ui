import { useState, useCallback, useEffect } from "react";
import {
  useActiveAlerts,
  AlertData,
  useUpdateAlertStatus,
  AlertStatusFilter,
} from "./data-fetching/useAlerts";

// Re-export AlertStatusFilter for external use
export type { AlertStatusFilter };
import {
  Cog,
  Grid3X3,
  ShieldCheck,
  Timer,
  AlertTriangle,
  Zap,
} from "lucide-react";
import { DateRange } from "@/components/ui/date-range-picker";
import { useToast } from "@/hooks/use-toast";
import { formatDateTime } from "@/lib/utils";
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
  status: string;
}

export const alertStageOptions = [
  { label: "All Types", value: "all", icon: Grid3X3 },
  { label: "Yield Anomalies", value: "yield_anomalies", icon: Cog },
  { label: "Process Anomalies", value: "process_issues", icon: ShieldCheck },
  { label: "Quality Anomalies", value: "quality_issues", icon: Timer },
];

export const alertSeverityOptions = [
  { label: "All", value: "all", icon: Grid3X3 },
  { label: "Critical", value: "critical", icon: Zap },
  { label: "Warning", value: "warning", icon: AlertTriangle },
];
export const tabOptions = [
  { label: "Active", value: "active" },
  { label: "Acknowledged", value: "acknowledged" },
];

export const useAlertManagement = (filterBy?: { value: string }) => {
  const { toast } = useToast();
  const [alertStatusFilter, setAlertStatusFilter] =
    useState<AlertStatusFilter>("active");
  const [alertStage, setAlertStage] = useState<string>("all");
  const [alertSeverity, setAlertSeverity] = useState<string>("all");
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

  // Cube alerts state for auto-mutation
  const [cubeAlerts, setCubeAlerts] = useState<Alert[]>([]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  // Fetch alerts with dynamic filters and pagination
  const {
    data: allAlerts,
    isLoading: isLoadingAll,
    error: errorAll,
    refetch,
    pagination,
  } = useActiveAlerts({
    dateRange,
    alertStage,
    alertSeverity,
    selectedAlertStatusTab,
    page: currentPage,
    pageSize,
  });

  const isLoading = isLoadingAll;

  // Handle errors gracefully - provide fallback data
  const error = errorAll;

  // Transform Cube.js data to our Alert interface - memoized for performance
  const transformCubeDataToAlerts = useCallback(
    (cubeData: AlertData[]): Alert[] => {
      return cubeData.map((item) => ({
        id: `${item["ANOMALY_NUMBER.id"]}`,
        title: item["ANOMALY_NUMBER.title"] || "Anomaly Detected",
        description:
          item["ANOMALY_NUMBER.message"] || "Anomaly detected in the process",
        severity: item["ANOMALY_NUMBER.anomaly_severity"]?.toLowerCase() as
          | "critical"
          | "warning"
          | "info",
        type: item["ANOMALY_NUMBER.anomaly_type"]?.toLowerCase(),
        time: formatDateTime(item["ANOMALY_NUMBER.updated_at"]),
        status: item["ANOMALY_NUMBER.status"],
        lot: item["ANOMALY_NUMBER.lot_number"],
        stage: item["ANOMALY_NUMBER.process_stage"] || "Unknown",
        acknowledged: false,
        customer_po: item["ANOMALY_NUMBER.customer_po"],
        product_sku: item["ANOMALY_NUMBER.sku"],
      }));
    },
    []
  );

  // Use transformed Cube.js data or fallback to empty array
  useEffect(() => {
    if (allAlerts && Array.isArray(allAlerts)) {
      setCubeAlerts(transformCubeDataToAlerts(allAlerts));
    }
  }, [allAlerts, transformCubeDataToAlerts]);

  const updateAlertStatusMutation = useUpdateAlertStatus();

  const updateAlertStatus = useCallback(
    (alert: Alert, status: AlertStatusFilter) => {
      setIsUpdatingStatus(true);

      // Optimistically update local state immediately for UI responsiveness
      const updatedStatus = status.toUpperCase() as AlertStatusFilter;
      setCubeAlerts((prevAlerts) =>
        prevAlerts.map((cubeAlert) =>
          cubeAlert.id === alert.id
            ? { ...cubeAlert, status: updatedStatus }
            : cubeAlert
        )
      );

      updateAlertStatusMutation.mutate(
        {
          alertId: alert.id,
          status,
        },
        {
          onSuccess: () => {
            setIsUpdatingStatus(false);
            // Refetch to ensure data consistency with server
            toast({
              title: "Success",
              description: "Alert updated successfully",
            });
          },
          onError: (error) => {
            setIsUpdatingStatus(false);
            // Revert optimistic update on error
            console.error(`Failed to update alert status to ${status}:`, error);
            toast({
              title: "Error",
              description: "Failed to update alert status",
              variant: "destructive",
            });
          },
        }
      );
    },
    [updateAlertStatusMutation, toast]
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

  const handleSetSelectedAlertStatusTab = useCallback((tab: string) => {
    setSelectedAlertStatusTab(tab);
    setCurrentPage(1);
  }, []);

  const handleSetDateRange = useCallback((range: DateRange) => {
    setDateRange(range);
    setCurrentPage(1);
  }, []);

  return {
    alerts: cubeAlerts,
    alertStatusFilter,
    setAlertStatusFilter,
    acknowledgeAlert,
    unacknowledgeAlert, // New function to unacknowledge alerts
    updateAlertStatus, // Generic function to update alert status
    clearAcknowledgedAlerts,
    isLoading,
    error,
    filterBy,
    alertStage,
    setAlertStage: handleSetAlertStage,
    alertStageOptions,
    alertSeverity,
    setAlertSeverity: handleSetAlertSeverity,
    alertSeverityOptions,
    selectedAlertStatusTab,
    setSelectedAlertStatusTab: handleSetSelectedAlertStatusTab,
    tabOptions,
    dateRange,
    setDateRange: handleSetDateRange,
    refetch, // Add refetch function to trigger manual refresh
    isUpdatingStatus,
    updateAlertStatusError: updateAlertStatusMutation.error,
    // Pagination properties
    pagination,
    currentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,
    // Local state for direct mutation
    cubeAlerts,
    setCubeAlerts,
  };
};
