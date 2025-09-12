/**
 * Value Formatting Service
 * Provides consistent formatting for various types of values across the application
 */

export class ValueFormattingService {
  /**
   * Format numeric values with appropriate decimal places and comma separators
   * @param value - The numeric value to format
   * @param decimalPlaces - Number of decimal places (default: 2)
   * @param unit - Optional unit to append
   * @param useCommas - Whether to use comma separators for thousands (default: true)
   * @returns Formatted string
   */
  static formatNumber(
    value: number | string,
    decimalPlaces: number = 2,
    unit: string = "",
    useCommas: boolean = true
  ): string {
    const numValue = typeof value === "string" ? parseFloat(value) : value;

    if (isNaN(numValue)) {
      return `${value}${unit}`;
    }

    // Handle integers (no decimal places needed)
    if (Number.isInteger(numValue)) {
      const formatted = useCommas
        ? numValue.toLocaleString()
        : numValue.toString();
      return `${formatted}${unit}`;
    }

    // Format with specified decimal places
    const formatted = numValue.toFixed(decimalPlaces);

    // Remove trailing zeros after decimal point
    const trimmed = formatted.replace(/\.?0+$/, "");

    // Add comma separators if requested
    const finalFormatted = useCommas
      ? parseFloat(trimmed).toLocaleString()
      : trimmed;

    return `${finalFormatted}${unit}`;
  }

  /**
   * Format percentage values
   * @param value - The percentage value (can be decimal like 0.85 for 85%)
   * @param decimalPlaces - Number of decimal places (default: 2)
   * @param showSymbol - Whether to show % symbol (default: true)
   * @returns Formatted percentage string
   */
  static formatPercentage(
    value: number | string,
    decimalPlaces: number = 2,
    showSymbol: boolean = true
  ): string {
    const numValue = typeof value === "string" ? parseFloat(value) : value;

    if (isNaN(numValue)) {
      return `${value}${showSymbol ? "%" : ""}`;
    }

    // If value is already in percentage format (0-100), format directly
    if (Math.abs(numValue) <= 100) {
      return this.formatNumber(numValue, decimalPlaces, showSymbol ? "%" : "");
    }

    // If value is in decimal format (0-1), convert to percentage
    if (Math.abs(numValue) <= 1) {
      const percentage = numValue * 100;
      return this.formatNumber(
        percentage,
        decimalPlaces,
        showSymbol ? "%" : ""
      );
    }

    // For other cases, format as is
    return this.formatNumber(numValue, decimalPlaces, showSymbol ? "%" : "");
  }

  /**
   * Format weight values (kg, lbs, etc.)
   * @param value - The weight value
   * @param unit - Weight unit (default: "kg")
   * @param decimalPlaces - Number of decimal places (default: 2)
   * @returns Formatted weight string
   */
  static formatWeight(
    value: number | string,
    unit: string = "kg",
    decimalPlaces: number = 2
  ): string {
    return this.formatNumber(value, decimalPlaces, unit);
  }

  /**
   * Format count values (integers) with comma separators
   * @param value - The count value
   * @param unit - Optional unit
   * @param useCommas - Whether to use comma separators for thousands (default: true)
   * @returns Formatted count string
   */
  static formatCount(
    value: number | string,
    unit: string = "",
    useCommas: boolean = true
  ): string {
    const numValue = typeof value === "string" ? parseFloat(value) : value;

    if (isNaN(numValue)) {
      return `${value}${unit}`;
    }

    // For counts, always use integers
    const roundedValue = Math.round(numValue);
    const formatted = useCommas
      ? roundedValue.toLocaleString()
      : roundedValue.toString();
    return `${formatted}${unit}`;
  }

  /**
   * Format time values (hours, minutes, etc.)
   * @param value - The time value
   * @param unit - Time unit (default: "h")
   * @param decimalPlaces - Number of decimal places (default: 1)
   * @returns Formatted time string
   */
  static formatTime(
    value: number | string,
    unit: string = "h",
    decimalPlaces: number = 1
  ): string {
    return this.formatNumber(value, decimalPlaces, unit);
  }

  /**
   * Extract unit from a formatted value string
   * @param formattedValue - The formatted value string
   * @returns Object with value and unit separated
   */
  static extractValueAndUnit(formattedValue: string): {
    value: string;
    unit: string;
  } {
    // Handle percentage values
    if (formattedValue.includes("%")) {
      const value = formattedValue.replace("%", "").trim();
      return { value, unit: "%" };
    }

    // Handle common units with regex
    const unitPattern = /([a-zA-Z%]+)$/;
    const match = formattedValue.match(unitPattern);

    if (match) {
      const unit = match[1];
      const value = formattedValue.replace(unit, "").trim();
      return { value, unit };
    }

    // No unit found
    return { value: formattedValue, unit: "" };
  }

  /**
   * Smart formatting based on value type and context
   * @param value - The value to format
   * @param key - The key/identifier for the value (used to determine format)
   * @param unit - Optional unit override
   * @returns Formatted string
   */
  static smartFormat(
    value: number | string,
    key: string,
    unit?: string
  ): string {
    const keyLower = key.toLowerCase();

    // Determine format based on key patterns
    if (keyLower.includes("yield") || keyLower.includes("percentage")) {
      return this.formatPercentage(value);
    }

    if (keyLower.includes("weight") || keyLower.includes("quantity")) {
      return this.formatWeight(value, unit || "kg");
    }

    if (keyLower.includes("count") || keyLower.includes("number")) {
      return this.formatCount(value, unit);
    }

    if (keyLower.includes("time") || keyLower.includes("duration")) {
      return this.formatTime(value, unit || "h");
    }

    // Default to number formatting
    return this.formatNumber(value, 2, unit);
  }

  /**
   * Format currency values
   * @param value - The currency value
   * @param currency - Currency symbol (default: "$")
   * @param decimalPlaces - Number of decimal places (default: 2)
   * @returns Formatted currency string
   */
  static formatCurrency(
    value: number | string,
    currency: string = "$",
    decimalPlaces: number = 2
  ): string {
    const numValue = typeof value === "string" ? parseFloat(value) : value;

    if (isNaN(numValue)) {
      return `${currency}${value}`;
    }

    return `${currency}${this.formatNumber(numValue, decimalPlaces)}`;
  }

  /**
   * Format large numbers with K, M, B suffixes
   * @param value - The number to format
   * @param decimalPlaces - Number of decimal places (default: 1)
   * @returns Formatted string with suffix
   */
  static formatLargeNumber(
    value: number | string,
    decimalPlaces: number = 1
  ): string {
    const numValue = typeof value === "string" ? parseFloat(value) : value;

    if (isNaN(numValue)) {
      return `${value}`;
    }

    if (numValue >= 1000000000) {
      return `${(numValue / 1000000000).toFixed(decimalPlaces)}B`;
    }

    if (numValue >= 1000000) {
      return `${(numValue / 1000000).toFixed(decimalPlaces)}M`;
    }

    if (numValue >= 1000) {
      return `${(numValue / 1000).toFixed(decimalPlaces)}K`;
    }

    return this.formatNumber(numValue, 0);
  }
}

// Export convenience functions
export const formatNumber = ValueFormattingService.formatNumber.bind(
  ValueFormattingService
);
export const formatPercentage = ValueFormattingService.formatPercentage.bind(
  ValueFormattingService
);
export const formatWeight = ValueFormattingService.formatWeight.bind(
  ValueFormattingService
);
export const formatCount = ValueFormattingService.formatCount.bind(
  ValueFormattingService
);
export const formatTime = ValueFormattingService.formatTime.bind(
  ValueFormattingService
);
export const smartFormat = ValueFormattingService.smartFormat.bind(
  ValueFormattingService
);
export const formatCurrency = ValueFormattingService.formatCurrency.bind(
  ValueFormattingService
);
export const formatLargeNumber = ValueFormattingService.formatLargeNumber.bind(
  ValueFormattingService
);
export const extractValueAndUnit =
  ValueFormattingService.extractValueAndUnit.bind(ValueFormattingService);

export default ValueFormattingService;
