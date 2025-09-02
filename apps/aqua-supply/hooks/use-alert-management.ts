import { useState, useCallback, useMemo } from "react";
import { useActiveAlerts, AlertData } from "./data-fetching/useAlerts";
import { Cog, Grid3X3, ShieldCheck, Sparkles, Timer } from "lucide-react";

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
}

export type AlertFilter = "all" | "active" | "acknowledged";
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

export const useAlertManagement = (
  filterBy?: { value: string },
  paginationOptions?: {
    page?: number;
    pageSize?: number;
  }
) => {
  // Fetch alerts with pagination support
  const {
    data: allAlerts,
    isLoading: isLoadingAll,
    error: errorAll,
  } = useActiveAlerts();

  // Determine which data to use based on filter
  const cubeAlerts = allAlerts;

  const isLoading = isLoadingAll;

  // Handle errors gracefully - provide fallback data
  const error = errorAll;

  // Transform Cube.js data to our Alert interface - memoized for performance
  const transformCubeDataToAlerts = useCallback(
    (cubeData: AlertData[]): Alert[] => {
      return cubeData.map((item, index) => ({
        id: `${item["ANOMALY_NUMBER.lot_number"]}-${index}`,
        title: item["ANOMALY_NUMBER.title"] || "Anomaly Detected",
        description:
          item["ANOMALY_NUMBER.message"] || "Anomaly detected in the process",
        severity: item["ANOMALY_NUMBER.anomaly_severity"]?.toLowerCase() as
          | "critical"
          | "warning"
          | "info",
        type: item["ANOMALY_NUMBER.anomaly_type"]?.toLowerCase(),
        time: "Recent", // You might want to add a timestamp field to your Cube.js data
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

  const [filter, setFilter] = useState<AlertFilter>("all");
  const [alertStage, setAlertStage] = useState<string>("all");
  const [selectedTab, setSelectedTab] = useState<string>("active");
  const acknowledgeAlert = useCallback((id: string) => {
    // This would need to be implemented with your backend API
    // For now, we'll just log the acknowledgment
    console.log(`Alert ${id} acknowledged`);
  }, []);

  const clearAcknowledgedAlerts = useCallback(() => {
    // This would need to be implemented with your backend API
    console.log("Clearing acknowledged alerts");
  }, []);

  // Memoize filtered alerts to prevent unnecessary recalculations
  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      switch (filter) {
        case "active":
          return !alert.acknowledged;
        case "acknowledged":
          return alert.acknowledged;
        default:
          return true;
      }
    });
  }, [alerts, filter]);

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
    filter,
    setFilter,
    acknowledgeAlert,
    clearAcknowledgedAlerts,
    filteredAlerts,
    criticalCount: counts.criticalCount,
    warningCount: counts.warningCount,
    activeAlerts: counts.activeAlerts,
    acknowledgedCount: counts.acknowledgedCount,
    totalCount,
    isLoading,
    error,
    filterBy,
    alertStage,
    setAlertStage,
    alertStageOptions,
    selectedTab,
    setSelectedTab,
    tabOptions,
  };
};
