import { Alert } from "@/contexts/alert-context";
import { format } from "date-fns";

export interface AnomalyData {
  "ANOMALY_NUMBER.id": string;
  "ANOMALY_NUMBER.anomaly_root_cause": string;
  "ANOMALY_NUMBER.anomaly_severity": string;
  "ANOMALY_NUMBER.anomaly_type": string;
  "ANOMALY_NUMBER.customer_po": string;
  "ANOMALY_NUMBER.lot_number": string;
  "ANOMALY_NUMBER.message": string;
  "ANOMALY_NUMBER.process_stage": string;
  "ANOMALY_NUMBER.sku": string;
  "ANOMALY_NUMBER.status": string;
  "ANOMALY_NUMBER.title": string;
  "ANOMALY_NUMBER.updated_at": string;
}

export function transformAnomalyToAlert(anomalyData: AnomalyData): Alert {
  // Generate a unique ID from the anomaly data (matching the working pattern)
  const id = `${anomalyData["ANOMALY_NUMBER.id"]}`;

  // Use the same severity mapping as the working implementation
  const severity = anomalyData[
    "ANOMALY_NUMBER.anomaly_severity"
  ]?.toLowerCase() as "critical" | "warning" | "info";

  // Use stage as-is (matching the working pattern)
  const stage = anomalyData["ANOMALY_NUMBER.process_stage"] || "Unknown";

  // Use message as description (matching the working pattern)
  const description =
    anomalyData["ANOMALY_NUMBER.message"] || "Anomaly detected in the process";

  // Determine if alert is acknowledged based on status
  const acknowledged = anomalyData["ANOMALY_NUMBER.status"] === "ACKNOWLEDGED";

  // Use "Recent" as time (matching the working pattern)
  const utcDate = new Date(anomalyData["ANOMALY_NUMBER.updated_at"] + "Z");

  const formatted = format(utcDate, "MMM d, yyyy, h:mm a");

  const time = formatted;

  return {
    id,
    title: anomalyData["ANOMALY_NUMBER.title"] || "Anomaly Detected",
    description,
    severity,
    type: anomalyData["ANOMALY_NUMBER.anomaly_type"]?.toLowerCase(),
    time,
    lot: anomalyData["ANOMALY_NUMBER.lot_number"],
    stage,
    acknowledged,
    customer_po: anomalyData["ANOMALY_NUMBER.customer_po"],
    product_sku: anomalyData["ANOMALY_NUMBER.sku"],
    status: anomalyData["ANOMALY_NUMBER.status"],
  };
}

export function transformAnomaliesToAlerts(
  anomaliesData: AnomalyData[]
): Alert[] {
  return anomaliesData.map((item) => transformAnomalyToAlert(item));
}
