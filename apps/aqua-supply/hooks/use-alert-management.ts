import { useState, useCallback, useMemo } from "react";
import {
  useActiveAlerts,
  AlertData,
  useUpdateAlertStatus,
  AlertStatusFilter,
} from "./data-fetching/useAlerts";

// Re-export AlertStatusFilter for external use
export type { AlertStatusFilter };
import { Cog, Grid3X3, ShieldCheck, Timer } from "lucide-react";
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

const alertStageOptions = [
  { label: "All Types", value: "all", icon: Grid3X3 },
  { label: "Yield Anomalies", value: "yield_anomalies", icon: Cog },
  { label: "Process Anomalies", value: "process_anomalies", icon: ShieldCheck },
  { label: "Quality Anomalies", value: "quality_anomalies", icon: Timer },
];
const tabOptions = [
  { label: "Active", value: "active" },
  { label: "Acknowledged", value: "acknowledged" },
];

export const useAlertManagement = (filterBy?: { value: string }) => {
  const { toast } = useToast();
  const [alertStatusFilter, setAlertStatusFilter] =
    useState<AlertStatusFilter>("active");
  const [alertStage, setAlertStage] = useState<string>("all");
  const [selectedAlertStatusTab, setSelectedAlertStatusTab] =
    useState<string>("active");
  const [dateRange, setDateRange] = useState<DateRange>({
    from: new Date(),
    to: new Date(),
  });
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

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
    selectedAlertStatusTab,
    page: currentPage,
    pageSize,
  });

  // Determine which data to use based on filter
  const cubeAlerts = allAlerts;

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
        acknowledged: false, // This would need to be managed separately
      }));
    },
    []
  );

  // Use transformed Cube.js data or fallback to empty array
  // Handle errors gracefully by providing empty array when data is unavailable
  const alerts = useMemo(() => {
    return cubeAlerts && Array.isArray(cubeAlerts)
      ? transformCubeDataToAlerts(cubeAlerts)
      : [];
  }, [cubeAlerts, transformCubeDataToAlerts]);

  const updateAlertStatusMutation = useUpdateAlertStatus();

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

            refetch();
            toast({
              title: "Success",
              description: "Alert updated successfully",
            });
          },
          onError: (error) => {
            setIsUpdatingStatus(false);

            console.error(`Failed to update alert status to ${status}:`, error);
            // You can add toast notification here if needed
            toast({
              title: "Error",
              description: "Failed to update alert status",
              variant: "destructive",
            });
          },
        }
      );
    },
    [updateAlertStatusMutation, refetch, toast]
  );

  const acknowledgeAlert = useCallback(
    (alert: Alert) => {
      updateAlertStatus(alert, "acknowledged");
    },
    [updateAlertStatus]
  );

  const clearAcknowledgedAlerts = useCallback(() => {}, []);

  // Pagination control functions
  const handlePageChange = useCallback((page: number) => {
    console.log("AlertManagement: Changing page to", page);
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

  const handleSetSelectedAlertStatusTab = useCallback((tab: string) => {
    setSelectedAlertStatusTab(tab);
    setCurrentPage(1);
  }, []);

  const handleSetDateRange = useCallback((range: DateRange) => {
    setDateRange(range);
    setCurrentPage(1);
  }, []);

  // Memoize counts to prevent unnecessary recalculations
  const counts = useMemo(() => {
    const criticalCount = alerts.filter(
      (a) => a.type === "critical" && !a.acknowledged
    ).length;

    const warningCount = alerts.filter(
      (a) => a.type === "warning" && !a.acknowledged
    ).length;

    const activeAlerts = alerts.filter((a) => !a.acknowledged).length;
    const acknowledgedCount = alerts.filter((a) => a.acknowledged).length;

    return { criticalCount, warningCount, activeAlerts, acknowledgedCount };
  }, [alerts]);

  // Get total count based on filter type
  const totalCount = alerts.length;

  return {
    alerts,
    alertStatusFilter,
    setAlertStatusFilter,
    acknowledgeAlert,
    updateAlertStatus, // Generic function to update alert status
    clearAcknowledgedAlerts,
    criticalCount: counts.criticalCount,
    warningCount: counts.warningCount,
    activeAlerts: counts.activeAlerts,
    acknowledgedCount: counts.acknowledgedCount,
    totalCount,
    isLoading,
    error,
    filterBy,
    alertStage,
    setAlertStage: handleSetAlertStage,
    alertStageOptions,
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
  };
};
