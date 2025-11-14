import {
  AlertTriangle,
  Zap,
  Clock,
  MessageCircle,
  Settings,
} from "lucide-react";
import {
  LevelKey,
  RecipientsState,
  RecipientEntry,
} from "@/contexts/alert-context";

// Icon mapping utilities
export const getIconComponent = (iconUrl?: string) => {
  if (!iconUrl) return AlertTriangle;
  if (iconUrl.includes("triangle-alert")) return AlertTriangle;
  if (iconUrl.includes("zap")) return Zap;
  if (iconUrl.includes("clock")) return Clock;
  if (iconUrl.includes("message-circle")) return MessageCircle;
  if (iconUrl.includes("settings")) return Settings;
  return AlertTriangle;
};

// Alert ID parsing utilities
export const splitAlertId = (alertId: string): [LevelKey, string] => {
  // Handle new format: "levelId_groupName" (e.g., "red_alert_inventory_status")
  if (alertId.includes("_alert_")) {
    const parts = alertId.split("_alert_");
    if (parts.length === 2) {
      const levelKey = parts[0] + "_alert";
      const groupName = parts[1];
      return [levelKey, groupName];
    }
  }

  // Map alert IDs to level keys
  const levelKeyMap: Record<string, LevelKey> = {
    customer_recommendation_alert: "customer_recommendation_alert",
    orange_alert: "orange_alert",
    red_alert: "red_alert",
  };

  // Handle input IDs that start with alert names (e.g., "red_alert_name" -> "red_alert")
  if (alertId.startsWith("red_alert_")) {
    return ["red_alert", alertId];
  }
  if (alertId.startsWith("orange_alert_")) {
    return ["orange_alert", alertId];
  }
  if (alertId.startsWith("customer_recommendation_alert")) {
    return ["customer_recommendation_alert", alertId];
  }

  // Handle new manifest alert IDs
  if (alertId.includes("_red_alert")) {
    return ["red_alert", alertId];
  }
  if (alertId.includes("_orange_alert")) {
    return ["orange_alert", alertId];
  }
  if (alertId.includes("_customer_recommendation")) {
    return ["customer_recommendation_alert", alertId];
  }
  if (alertId.includes("_shipment_delays_alert")) {
    return ["shipment_delays_alert", alertId];
  }

  const levelKey = levelKeyMap[alertId] || (alertId as LevelKey);
  return [levelKey, alertId];
};

// Phone number validation
export const validatePhoneNumber = (
  phone: string,
  validation: string | undefined
): boolean => {
  //Phone number must have 10 digits
  if (phone.length < 10) {
    return false;
  }
  const phoneRegex = new RegExp(validation || "^[\+]?[1-9][\d]{0,15}$");
  return phoneRegex.test(phone.replace(/\s/g, ""));
};

// Recipients management utilities
export const getRecipientsForAlert = (
  recipients: RecipientsState,
  stage: LevelKey,
  alertType: string
) => {
  const alertKey = alertType.toUpperCase();
  const levelRecipients = recipients?.[stage]?.recipients || [];

  // Find the recipient object containing this alert type
  const recipientObj = levelRecipients.find((obj: any) =>
    obj.hasOwnProperty(alertKey)
  );

  return recipientObj?.[alertKey] ?? { WHATSAPP: [], EMAIL: [] };
};

export const displayRecipients = (
  recipients: RecipientsState,
  stage: LevelKey,
  alertType: string
) => {
  const alertRecipients = getRecipientsForAlert(recipients, stage, alertType);
  return [...alertRecipients.WHATSAPP, ...alertRecipients.EMAIL];
};

// Alert type styles
export const getAlertTypeStyles = (type: "critical" | "warning" | "info") => {
  switch (type) {
    case "critical":
      return "bg-destructive/5 border-destructive/30 dark:bg-destructive/10 dark:border-destructive/40";
    case "warning":
      return "bg-orange-50 border-orange-200 dark:bg-orange-950/20 dark:border-orange-800/40";
    case "info":
      return "bg-primary/5 border-primary/30 dark:bg-primary/10 dark:border-primary/40";
    default:
      return "bg-gray-50 border-gray-200 dark:bg-gray-800/50 dark:border-gray-700";
  }
};

// Stage badge styles
export const getStageBadgeVariant = (stage: string) => {
  switch (stage.toLowerCase()) {
    case "grading":
      return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800/40";
    case "soaking":
      return "bg-green-100 text-green-800 border-green-200 dark:bg-green-950/30 dark:text-green-300 dark:border-green-800/40";
    case "sorting":
      return "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-800/40";
    case "packaging":
      return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800/40";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800/50 dark:text-gray-300 dark:border-gray-700";
  }
};

// Field validation utilities
export const validateField = (
  field: {
    required?: boolean;
    inputType?: string;
    minLimit?: number;
    maxLimit?: number;
    label: string;
  },
  value: any
): { isValid: boolean; error?: string } => {
  if (
    field.required &&
    (value === "" || value === null || value === undefined)
  ) {
    return { isValid: false, error: `${field.label} is required` };
  }

  if (
    field.inputType === "number" &&
    value !== "" &&
    value !== null &&
    value !== undefined
  ) {
    const numValue = Number(value);
    if (isNaN(numValue)) {
      return { isValid: false, error: `${field.label} must be a valid number` };
    }

    if (field.minLimit !== undefined && numValue < field.minLimit) {
      return {
        isValid: false,
        error: `${field.label} must be at least ${field.minLimit}`,
      };
    }

    if (field.maxLimit !== undefined && numValue > field.maxLimit) {
      return {
        isValid: false,
        error: `${field.label} must be at most ${field.maxLimit}`,
      };
    }
  }

  return { isValid: true };
};

// Mock data for dropdowns
export const mockSKUOptions = [
  "3-5/SSOP1/S2S2/3-5/120Min",
  "4-6/SSOP1/S2S2/4-6/90Min",
  "5-7/SSOP1/S2S2/5-7/60Min",
];

export const mockSpeciesOptions = ["Vannamei", "Black Tiger", "Other"];

// Section title/subtitle templating
export const renderSectionTitle = (
  title: string,
  entry: Record<string, any>
) => {
  const entrySku =
    entry.sku ||
    entry.cooking_sku ||
    entry.packing_sku ||
    entry.soaking_sku ||
    "SKU";
  const range = entry.grading_count || "";
  const [minC, maxC] = range.includes("-") ? range.split("-") : ["", ""];

  return title
    .replace("{sku}", entrySku)
    .replace("{min_count}-{max_count}", range || "range")
    .replace("{min_count}", minC || "min")
    .replace("{max_count}", maxC || "max");
};

export const renderSectionSubtitle = (
  subtitle: string,
  entry: Record<string, any>
) => {
  return subtitle.replace("{species_name}", entry.species_name || "Species");
};
