import { useState, useCallback } from "react";

export interface Alert {
  id: string;
  title: string;
  description: string;
  type: "critical" | "warning" | "info";
  time: string;
  lot?: string;
  stage: string;
  acknowledged: boolean;
}

export type AlertFilter = "all" | "active" | "acknowledged";

export const useAlertManagement = () => {
  const [alerts, setAlerts] = useState<Alert[]>([
    {
      id: "1",
      title: "Abnormal Weight Loss Detected",
      description:
        "Grading stage showing 6.6% yield loss, exceeding 5% threshold",
      type: "critical",
      time: "2 mins ago",
      lot: "5P2-464",
      stage: "Grading",
      acknowledged: false,
    },
    {
      id: "2",
      title: "Process Timing Deviation",
      description: "Soaking duration extended beyond recommended 17 minutes",
      type: "warning",
      time: "15 mins ago",
      lot: "5P2-464",
      stage: "Soaking",
      acknowledged: false,
    },
    {
      id: "3",
      title: "Equipment Maintenance Due",
      description: "Laser grading machine requires scheduled calibration",
      type: "info",
      time: "1 hour ago",
      stage: "Grading",
      acknowledged: false,
    },
  ]);

  const [filter, setFilter] = useState<AlertFilter>("all");

  const acknowledgeAlert = useCallback((id: string) => {
    setAlerts((prev) =>
      prev.map((alert) =>
        alert.id === id ? { ...alert, acknowledged: true } : alert
      )
    );
  }, []);

  const clearAcknowledgedAlerts = useCallback(() => {
    setAlerts((prev) => prev.filter((alert) => !alert.acknowledged));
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
  };
};
