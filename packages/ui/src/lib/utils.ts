import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export function roundToTwo(value: number): number {
  return Math.round(value * 100) / 100;
}
export function formatDateTime(
  dateInput: string | number | Date | null | undefined
): string {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function deepEqual(a: any, b: any): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (typeof a !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    if (!deepEqual(a[key], b[key])) return false;
  }
  return true;
}

export function formatBytesLocal(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

/**
 * Format a number value with proper decimal places and thousand separators
 * Handles both string and number inputs, and rounds to remove floating-point errors
 *
 * @param value - The value to format (can be string, number, or other)
 * @param maxDecimalPlaces - Maximum number of decimal places (default: 2)
 * @returns Formatted string with thousand separators and limited decimals
 *
 * @example
 * formatNumber(5266.66000000007) // "5,266.66"
 * formatNumber("3575.6300000000001") // "3,575.63"
 * formatNumber(246057) // "246,057"
 * formatNumber(3239.69, 1) // "3,239.7"
 */
export function formatNumber(value: any, maxDecimalPlaces: number = 2): string {
  // Handle null/undefined
  if (value == null) return "-";

  // Convert to number if it's a string
  const numValue =
    typeof value === "string"
      ? parseFloat(value)
      : typeof value === "number"
        ? value
        : null;

  // If not a valid number, return original value as string
  if (numValue === null || isNaN(numValue)) {
    return String(value);
  }

  // Round to specified decimal places to handle floating point errors
  const multiplier = Math.pow(10, maxDecimalPlaces);
  const rounded = Math.round(numValue * multiplier) / multiplier;

  // Check if it's an integer after rounding
  if (Number.isInteger(rounded)) {
    return rounded.toLocaleString();
  }

  // Format with specified decimal places
  return rounded.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimalPlaces,
  });
}
