import { AlertStageOptionsType, useAlert } from "@/contexts/alert-context";
import { AlertStatusFilter } from "./data-fetching/useAlerts";

// Re-export AlertStatusFilter for external use
export type { AlertStatusFilter };

// Re-export Alert interface from context
export type { Alert } from "@/contexts/alert-context";

export const alertStageOptions: AlertStageOptionsType[] = [
  { label: "All Types", value: "all" },
  { label: "Inventory Status", value: "INVENTORY_STATUS" },
  { label: "Shipment Issues", value: "SHIPMENT_ISSUES" },
];

export const alertSeverityOptions: AlertStageOptionsType[] = [
  { label: "All", value: "all" },
  { label: "Critical", value: "CRITICAL" },
  { label: "Warning", value: "WARNING" },
];

export const processStageOptions: AlertStageOptionsType[] = [
  { label: "All Stages", value: "all" },
  { label: "Customer Recommendation", value: "CUSTOMER_RECOMMENDATION_ALERT" },
  { label: "Shipment Delays", value: "SHIPMENT_DELAYS_ALERT" },
  { label: "Red Alert", value: "RED_ALERT" },
  { label: "Orange Alert", value: "ORANGE_ALERT" },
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
    handlePageChange,
    handlePageSizeChange,
    acknowledgeAlert,
    unacknowledgeAlert,
    updateAlertStatus,
    clearAcknowledgedAlerts,
    refetchAlerts: refetch,
    columnFilters,
    setColumnFilters,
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
    refetch,
    isUpdatingStatus,
    updateAlertStatusError,
    // Pagination properties
    pagination,
    currentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,
    activeAlerts,
    acknowledgedAlerts,
    setActiveAlerts,
    setAcknowledgedAlerts,
    columnFilters,
    setColumnFilters,
  };
};
