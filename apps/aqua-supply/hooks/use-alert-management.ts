import { AlertStageOptionsType, useAlert } from "@/contexts/alert-context";
import { AlertStatusFilter } from "./data-fetching/useAlerts";

// Re-export AlertStatusFilter for external use
export type { AlertStatusFilter };

// Re-export Alert interface from context
export type { Alert } from "@/contexts/alert-context";

export const alertStageOptions: AlertStageOptionsType[] = [
  { label: "All Types", value: "all" },
  { label: "Yield Anomalies", value: "yield_anomalies" },
  { label: "Process Anomalies", value: "process_delays" },
  { label: "Quality Anomalies", value: "quality_issues" },
];

export const alertSeverityOptions: AlertStageOptionsType[] = [
  { label: "All", value: "all" },
  { label: "Critical", value: "critical" },
  { label: "Warning", value: "warning" },
];

export const processStageOptions: AlertStageOptionsType[] = [
  { label: "All Stages", value: "all" },
  { label: "Cooking Stage", value: "COOKING_STAGE" },
  { label: "Packing Stage", value: "PACKING_STAGE" },
  { label: "Grading Stage", value: "GRADING_STAGE" },
  { label: "Soaking Stage", value: "SOAKING_STAGE" },
];

export const tabOptions = [
  { label: "Active", value: "active" },
  { label: "Acknowledged", value: "acknowledged" },
];

export const useAlertManagement = (filterBy?: { value: string }) => {
  const {
    // Alert data and state
    alerts,
    activeAlerts,
    acknowledgedAlerts,
    alertStatusFilter,
    alertStage,
    alertSeverity,
    processStage,
    selectedAlertStatusTab,
    dateRange,
    columnFilters,
    isLoadingAlerts: isLoading,
    alertError: error,
    pagination,
    currentPage,
    pageSize,
    isUpdatingStatus,
    updateAlertStatusError,

    // Alert actions
    setAlertStatusFilter,
    setAlertStage,
    setAlertSeverity,
    setProcessStage,
    setSelectedAlertStatusTab,
    setDateRange,
    setColumnFilters,
    handlePageChange,
    handlePageSizeChange,
    acknowledgeAlert,
    unacknowledgeAlert,
    updateAlertStatus,
    clearAcknowledgedAlerts,
    refetchAlerts: refetch,
    setActiveAlerts,
    setAcknowledgedAlerts,
  } = useAlert();

  // Enhanced updateAlertStatus with toast notifications
  const updateAlertStatusWithToast = (
    alert: any,
    status: AlertStatusFilter
  ) => {
    updateAlertStatus(alert, status);

    // Note: Toast notifications are now handled in the context
    // The context will handle success/error states and can be extended
    // to include toast notifications if needed
  };
  return {
    alerts,
    alertStatusFilter,
    setAlertStatusFilter,
    acknowledgeAlert,
    unacknowledgeAlert,
    updateAlertStatus: updateAlertStatusWithToast,
    clearAcknowledgedAlerts,
    isLoading,
    error,
    filterBy,
    alertStage,
    setAlertStage,
    alertStageOptions,
    alertSeverity,
    setAlertSeverity,
    alertSeverityOptions,
    processStage,
    setProcessStage,
    processStageOptions,
    selectedAlertStatusTab,
    setSelectedAlertStatusTab,
    tabOptions,
    dateRange,
    setDateRange,
    columnFilters,
    setColumnFilters,
    refetch,
    isUpdatingStatus,
    updateAlertStatusError,
    // Pagination properties
    pagination,
    currentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,
    // Local state for direct mutation
    cubeAlerts: alerts,
    activeAlerts,
    acknowledgedAlerts,
    setActiveAlerts,
    setAcknowledgedAlerts,
  };
};
