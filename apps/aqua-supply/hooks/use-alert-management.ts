import { AlertStageOptionsType, useAlert } from "@/contexts/alert-context";
import { AlertStatusFilter } from "./data-fetching/useAlerts";
import {
  Cog,
  Grid3X3,
  ShieldCheck,
  Timer,
  AlertTriangle,
  Zap,
  Package,
  CookingPot,
  SearchCheck,
  Droplets,
} from "lucide-react";

// Re-export AlertStatusFilter for external use
export type { AlertStatusFilter };

// Re-export Alert interface from context
export type { Alert } from "@/contexts/alert-context";

export const alertStageOptions: AlertStageOptionsType[] = [
  { label: "All Types", value: "all", icon: Grid3X3 },
  { label: "Yield Anomalies", value: "yield_anomalies", icon: Cog },
  { label: "Process Anomalies", value: "process_delays", icon: ShieldCheck },
  { label: "Quality Anomalies", value: "quality_issues", icon: Timer },
];

export const alertSeverityOptions = [
  { label: "All", value: "all", icon: Grid3X3 },
  { label: "Critical", value: "critical", icon: Zap },
  { label: "Warning", value: "warning", icon: AlertTriangle },
];

export const processStageOptions: AlertStageOptionsType[] = [
  { label: "All Stages", value: "all", icon: Grid3X3 },
  { label: "Cooking Stage", value: "COOKING_STAGE", icon: CookingPot },
  { label: "Packing Stage", value: "PACKING_STAGE", icon: Package },
  { label: "Grading Stage", value: "GRADING_STAGE", icon: SearchCheck },
  { label: "Soaking Stage", value: "SOAKING_STAGE", icon: Droplets },
];

export const tabOptions = [
  { label: "Active", value: "active" },
  { label: "Acknowledged", value: "acknowledged" },
];

export const useAlertManagement = (filterBy?: { value: string }) => {
  const {
    // Alert data and state
    alerts,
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
    setCubeAlerts,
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
    // Local state for direct mutation
    cubeAlerts: alerts,
    setCubeAlerts,
  };
};
