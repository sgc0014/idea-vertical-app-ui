import { useState, useCallback } from "react";
import {
  useActiveAlerts,
  useAlertsByLot,
  useAlertsByCustomerPO,
  useAlertCountByLot,
  useAlertCountByCustomerPO,
  AlertData,
} from "./data-fetching/useAlerts";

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

export const useAlertManagement = (filterBy?: {
  type: "lot" | "customerPO";
  value: string;
}) => {
  // Fetch alerts based on filter type
  const {
    data: allAlerts,
    isLoading: isLoadingAll,
    error: errorAll,
  } = useActiveAlerts();
  const {
    data: lotAlerts,
    isLoading: isLoadingLot,
    error: errorLot,
  } = useAlertsByLot(filterBy?.type === "lot" ? filterBy.value : "");
  const {
    data: customerPOAlerts,
    isLoading: isLoadingCustomerPO,
    error: errorCustomerPO,
  } = useAlertsByCustomerPO(
    filterBy?.type === "customerPO" ? filterBy.value : ""
  );

  // Get counts for filtered data
  const { data: lotCount } = useAlertCountByLot(
    filterBy?.type === "lot" ? filterBy.value : ""
  );
  const { data: customerPOCount } = useAlertCountByCustomerPO(
    filterBy?.type === "customerPO" ? filterBy.value : ""
  );

  // Determine which data to use based on filter
  const cubeAlerts =
    filterBy?.type === "lot"
      ? lotAlerts
      : filterBy?.type === "customerPO"
        ? customerPOAlerts
        : allAlerts;

  const isLoading =
    filterBy?.type === "lot"
      ? isLoadingLot
      : filterBy?.type === "customerPO"
        ? isLoadingCustomerPO
        : isLoadingAll;

  const error =
    filterBy?.type === "lot"
      ? errorLot
      : filterBy?.type === "customerPO"
        ? errorCustomerPO
        : errorAll;

  // Transform Cube.js data to our Alert interface
  const transformCubeDataToAlerts = useCallback(
    (cubeData: AlertData[]): Alert[] => {
      return cubeData.map((item, index) => ({
        id: `${item["ANOMALY_NUMBER.lot_number"]}-${index}`,
        title: item["ANOMALY_NUMBER.title"] || "Anomaly Detected",
        description:
          item["ANOMALY_NUMBER.message"] || "Anomaly detected in the process",
        severity: item["ANOMALY_NUMBER.anomaly_severity"]?.toLowerCase() as "critical" | "warning" | "info",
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
  const alerts = cubeAlerts ? transformCubeDataToAlerts(cubeAlerts) : [];

  const [filter, setFilter] = useState<AlertFilter>("all");

  const acknowledgeAlert = useCallback((id: string) => {
    // This would need to be implemented with your backend API
    // For now, we'll just log the acknowledgment
    console.log(`Alert ${id} acknowledged`);
  }, []);

  const clearAcknowledgedAlerts = useCallback(() => {
    // This would need to be implemented with your backend API
    console.log("Clearing acknowledged alerts");
  }, []);

  const filteredAlerts = alerts.filter((alert) => {
    switch (filter) {
      case "active":
        return !alert.acknowledged;
      case "acknowledged":
        return alert.acknowledged;
      default:
        return true;
    }
  });

  const criticalCount = alerts.filter(
    (a) => a.type === "critical" && !a.acknowledged
  ).length;

  const warningCount = alerts.filter(
    (a) => a.type === "warning" && !a.acknowledged
  ).length;

  const activeAlerts = alerts.filter((a) => !a.acknowledged).length;
  const acknowledgedCount = alerts.filter((a) => a.acknowledged).length;

  // Get total count based on filter type
  const totalCount =
    filterBy?.type === "lot"
      ? lotCount
      : filterBy?.type === "customerPO"
        ? customerPOCount
        : alerts.length;

  return {
    alerts,
    filter,
    setFilter,
    acknowledgeAlert,
    clearAcknowledgedAlerts,
    filteredAlerts,
    criticalCount,
    warningCount,
    activeAlerts,
    acknowledgedCount,
    totalCount,
    isLoading,
    error,
    filterBy,
  };
};
