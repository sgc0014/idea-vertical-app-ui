import {
  AlertTriangle,
  Zap,
  Clock,
  MessageCircle,
  Settings,
} from "lucide-react";
import {
  StageKey,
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

// Normalize unit ID to handle inconsistencies (Unit 1, Unit-2, unit_1, etc.)
export const normalizeUnitId = (unitId: string): string => {
  if (!unitId) return unitId;
  return (
    unitId
      .toLowerCase()
      .trim()
      // Replace spaces, dashes, and multiple underscores with single underscore
      .replace(/[\s\-_]+/g, "_")
      // Remove leading/trailing underscores
      .replace(/^_+|_+$/g, "")
  );
};

// Alert ID parsing utilities
export const splitAlertId = (alertId: string): [StageKey, string] => {
  const [stage, ...rest] = alertId.split("_");
  return [stage as StageKey, rest.join("_")];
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
export const getBucket = (
  recipients: RecipientsState,
  stage: StageKey,
  alertType: string
) => {
  const entries = recipients?.[stage]?.recipients ?? [];
  // Normalize alertType for comparison to handle unit ID inconsistencies
  const normalizedAlertType = normalizeUnitId(alertType);
  const entry = entries.find(
    (r: RecipientEntry) => normalizeUnitId(r.alert_type) === normalizedAlertType
  );
  return entry?.value ?? { add: [], remove: [] };
};

export const displayRecipients = (
  recipients: RecipientsState,
  stage: StageKey,
  alertType: string
) => {
  const { add, remove } = getBucket(recipients, stage, alertType);
  const addSet = new Set(add);
  (remove ?? []).forEach((p: string) => addSet.delete(p));
  return Array.from(addSet);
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
