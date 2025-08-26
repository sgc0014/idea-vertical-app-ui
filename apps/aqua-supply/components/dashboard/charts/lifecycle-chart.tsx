import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  smartFormat,
  extractValueAndUnit,
} from "@/lib/value-formatting-service";
import {
  CheckCircle,
  Circle,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  Package,
} from "lucide-react";
import { FilterPanel, type FilterConfig } from "@/components/ui/filter-panel";

// Generic card data structure that matches the data morphing layer output
export interface LifecycleCardData {
  id: string;
  title: string;
  values: Record<string, any>; // Generic key-value pairs from field mappings
  metadata: Record<string, any>; // All additional data (labels, units, colors, etc.)
  yieldDirection?: "up" | "down" | "neutral";
  status?: "completed" | "in-progress" | "warning" | "pending";
  anomalies?: string[];
}

export interface LifecycleChartConfig {
  title?: string;
  titleIcon?: string; // Icon name to display beside the title
  subtitle?: string;
  cards: LifecycleCardData[];
  className?: string;
  style?: React.CSSProperties;
  // Loading flags
  filtersLoading?: boolean;
  cardsLoading?: boolean;
  // Individual filter loading states
  filterLoadingStates?: Record<string, boolean>;
  // Filters configuration - maximum of 3 filters
  filters?: FilterConfig[];
  // Filter options populated from dynamic-chart-renderer
  filterOptions?: Record<string, Array<{ label: string; value: string }>>;
  // Callback for filter value changes
  onFilterChange?: (filterLabel: string, newValue: string) => void;
  // Lazy loading callbacks for filter options
  onLoadMoreFilterOptions?: (
    filterLabel: string,
    page: number,
    limit: number,
    searchTerm?: string
  ) => Promise<{
    options: Array<{ label: string; value: string }>;
    hasMore: boolean;
    total?: number;
  }>;
  // Callback to update filter options (for lazy loading)
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>
  ) => void;
  // Recommendations configuration
  recommendations?: {
    title?: string;
    subtitle?: string;
    dataSource: {
      source: "api";
      apiEndpoint: string;
      method?: "GET" | "POST";
      headers?: Record<string, string>;
      body?: any;
    };
  };
  // Recommendations data and loading state (populated by dynamic-chart-renderer)
  recommendationsData?: any;
  recommendationsLoading?: boolean;
  // Configuration for rendering
  displayConfig?: {
    // Which values to display and their labels
    valueLabels?: Record<string, string>;
    // Which values should be treated as percentages
    percentageValues?: string[];
    // Which values should be treated as status indicators
    statusValues?: string[];
    // Color configuration
    colors?: {
      positive?: string;
      negative?: string;
      neutral?: string;
      status?: {
        completed?: string;
        "in-progress"?: string;
        warning?: string;
        pending?: string;
      };
    };
  };
  lifecycleConfig?: {
    borderColor?: string;
  };
}

export interface LifecycleChartProps {
  config: LifecycleChartConfig;
  className?: string;
  style?: React.CSSProperties;
}

const LifecycleCard: React.FC<{
  card: LifecycleCardData;
  displayConfig?: LifecycleChartConfig["displayConfig"];
  selectedLotNumber?: string;
  animationDelay?: number;
  stepNumber?: number;
}> = ({
  card,
  displayConfig,
  selectedLotNumber,
  animationDelay,
  stepNumber,
}) => {
  const getStatusIcon = () => {
    // Get status from card.status or from values.value4 (status value)
    const status = (card.status || card.values?.value4 || "pending") as
      | "completed"
      | "in-progress"
      | "warning"
      | "pending";
    const statusColors = displayConfig?.colors?.status;
    const iconColor = statusColors?.[status] || "#6b7280";

    switch (status) {
      case "completed":
        return <CheckCircle className="w-5 h-5" style={{ color: iconColor }} />;
      case "in-progress":
        return <Circle className="w-5 h-5" style={{ color: iconColor }} />;
      case "warning":
        return (
          <AlertTriangle className="w-5 h-5" style={{ color: iconColor }} />
        );
      default:
        return <></>;
    }
  };

  const getValueColor = (value: any, key: string) => {
    if (typeof value !== "number") return "text-black";

    const colors = displayConfig?.colors;
    if (!colors) return "text-black";

    if (displayConfig.percentageValues?.includes(key)) {
      if (value > 0)
        return colors.positive ? `text-[${colors.positive}]` : "text-green-600";
      if (value < 0)
        return colors.negative ? `text-[${colors.negative}]` : "text-red-600";
      return colors.neutral ? `text-[${colors.neutral}]` : "text-black";
    }

    return "text-black";
  };

  const getValuePrefix = (value: any, key: string) => {
    if (
      typeof value === "number" &&
      displayConfig?.percentageValues?.includes(key)
    ) {
      return value > 0 ? "+" : "";
    }
    return "";
  };

  const formatValue = (value: any, key: string) => {
    // Handle null, undefined, or empty values - show 0 instead of N/A
    if (value === null || value === undefined || value === "") {
      return { value: "0", unit: "" };
    }

    // Get the unit from metadata
    const unit =
      card.metadata?.measureUnits?.[key] ||
      card.metadata?.[`${key}_unit`] ||
      "";

    // For percentage values, use percentage formatting
    if (displayConfig?.percentageValues?.includes(key)) {
      const formattedValue = `${getValuePrefix(value, key)}${smartFormat(value, key, unit)}`;
      return extractValueAndUnit(formattedValue);
    }

    // For temperature values, handle specially to avoid double units
    if (
      key.toLowerCase().includes("temperature") ||
      key.toLowerCase().includes("temp") ||
      unit.includes("°")
    ) {
      // For temperature, just format the number and use the configured unit
      const formattedValue =
        typeof value === "number" ? value.toFixed(2) : String(value);
      return { value: formattedValue, unit };
    }

    // For other values, use smart formatting for the value but keep the configured unit
    if (typeof value === "number" || typeof value === "string") {
      // Use smart formatting for consistent decimal handling
      const formattedValue = smartFormat(value, key, unit);
      // Extract the formatted value but use our configured unit
      const { value: extractedValue } = extractValueAndUnit(formattedValue);

      return { value: extractedValue, unit };
    }

    return { value: String(value), unit };
  };

  // Get card styling from metadata
  const cardStyle = card.metadata?.cardStyle || {};
  const backgroundColor = cardStyle.backgroundColor || "hsl(var(--background))";

  // Extract main values for the side-by-side layout
  const mainValues = Object.entries(card.values || {})
    .filter(([key]) => {
      // Skip status values only
      if (displayConfig?.statusValues?.includes(key)) return false;
      return true;
    })
    .slice(0, 3); // Take first 3 values to include yield values

  // Get yield direction for arrow icon
  const getYieldArrow = (value: number, key: string) => {
    // For yield-related values, green only if above 100%
    if (key.toLowerCase().includes("yield")) {
      if (value > 100) {
        return <TrendingUp className="w-7 h-7 text-green-600" />;
      } else if (value < 0) {
        return <TrendingDown className="w-7 h-7 text-red-600" />;
      }
      return <TrendingDown className="w-7 h-7 text-red-600" />;
    }

    // For other percentage values, always show red downward trend
    return <TrendingDown className="w-7 h-7 text-red-600" />;
  };

  // Check if a value is a percentage
  const isPercentageValue = (key: string, value: any) => {
    const unit = card.metadata?.measureUnits?.[key] || "";

    // Debug logging
    console.log("isPercentageValue debug:", {
      key,
      value,
      unit,
      measureUnits: card.metadata?.measureUnits,
      hasYield: key.toLowerCase().includes("yield"),
      isNumeric: typeof value === "number",
    });

    // Exclude temperature values (they have degree symbols and shouldn't show trend icons)
    if (
      key.toLowerCase().includes("temperature") ||
      key.toLowerCase().includes("temp") ||
      unit.includes("°")
    ) {
      return false;
    }

    // Check if unit is explicitly "%" - this is the primary indicator
    if (unit === "%") {
      console.log("Detected as percentage by unit:", key);
      return true;
    }

    // Convert string values to numbers for comparison
    const numericValue = typeof value === "string" ? parseFloat(value) : value;
    const isNumericValue =
      typeof numericValue === "number" && !isNaN(numericValue);

    // Only apply yield logic if there's NO unit specified (fallback case)
    // This prevents treating "kg" values as percentages just because they have "yield" in the key
    if (!unit && isNumericValue && key.toLowerCase().includes("yield")) {
      // Check if the value falls within percentage range (0-100)
      if (numericValue >= 0 && numericValue <= 100) {
        console.log("Detected as percentage by yield logic (no unit):", key);
        return true;
      }
    }

    console.log("Not detected as percentage:", key, value, unit);
    return false;
  };

  // Debug: Log card data structure
  console.log("LifecycleCard render debug:", {
    cardId: card.id,
    cardTitle: card.title,
    values: card.values,
    metadata: card.metadata,
    measureUnits: card.metadata?.measureUnits,
    measureLabels: card.metadata?.measureLabels,
  });

  return (
    <div
      className="rounded-lg p-1 border border-border relative bg-background overflow-hidden"
      style={{
        opacity: 0,
        transform: "translateY(20px)",
        animation: `fadeInUp 800ms ease-out ${animationDelay}ms forwards`,
      }}
    >
      {/* Header Section with Colored Background */}
      <div
        className="p-3 text-white relative rounded-lg mb-4"
        style={{ backgroundColor: backgroundColor }}
      >
        {/* Process Step Number */}
        {stepNumber && (
          <div className="inline-flex items-center justify-center w-6 h-6 bg-black text-white text-sm font-bold rounded-full mr-3">
            {stepNumber}
          </div>
        )}

        {/* Title */}
        <span className="font-semibold text-sm text-black">{card.title}</span>

        {/* Status Icon */}
        <div className="absolute top-3 right-3">{getStatusIcon()}</div>
      </div>

      {/* Body Section with White Background */}
      <div className="p-4">
        {/* Main Values - Vertical Stack Layout */}
        {mainValues.length > 0 && (
          <div className="space-y-4 mb-4">
            {mainValues.map(([key, value]) => {
              const label =
                card.metadata?.measureLabels?.[key] ||
                displayConfig?.valueLabels?.[key] ||
                card.metadata?.[`${key}_label`] ||
                key;
              const { value: formattedValue, unit } = formatValue(value, key);
              const isPercentage = isPercentageValue(key, value);

              console.log(
                "IS PERCENTAGE",
                isPercentage,
                key,
                value,
                typeof value
              );

              return (
                <div key={key} className="flex items-end justify-between">
                  <div className="text-start">
                    <div className="text-xs text-gray-500 mb-1">{label}</div>
                    <div
                      className={cn(
                        "text-2xl font-bold text-text",
                        isPercentage
                          ? (() => {
                              const numericValue =
                                typeof value === "string"
                                  ? parseFloat(value)
                                  : value;
                              // For yield-related values, green only if above 100%
                              if (key.toLowerCase().includes("yield")) {
                                if (numericValue > 100) return "text-green-600";
                                if (numericValue < 0) return "text-red-600";
                                return "text-red-600";
                              }
                              // For other percentage values, always use red
                              return "text-red-600";
                            })()
                          : ""
                      )}
                    >
                      {isPercentage &&
                        key.toLowerCase().includes("yield") &&
                        (typeof value === "string"
                          ? parseFloat(value)
                          : value) > 100 &&
                        "+"}
                      {formattedValue}
                      {unit && (
                        <span
                          className={cn(
                            "ml-1",
                            isPercentage
                              ? (() => {
                                  const numericValue =
                                    typeof value === "string"
                                      ? parseFloat(value)
                                      : value;
                                  // For yield-related values, green only if above 100%
                                  if (key.toLowerCase().includes("yield")) {
                                    if (numericValue > 100)
                                      return "text-green-600";
                                    if (numericValue < 0) return "text-red-600";
                                    return "text-red-600";
                                  }
                                  // For other percentage values, always use red
                                  return "text-red-600";
                                })()
                              : "text-gray-600"
                          )}
                        >
                          {unit}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Show trend icon for percentage values */}
                  {isPercentage && (
                    <div className="flex-shrink-0">
                      {getYieldArrow(
                        typeof value === "string" ? parseFloat(value) : value,
                        key
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Yield Value - Below main values with trend icon */}
        {/* Removed yield value and trend icon section */}
      </div>
    </div>
  );
};

// Recommendations component for AI insights
const LifecycleRecommendations: React.FC<{
  config: LifecycleChartConfig["recommendations"];
  data?: any;
  loading?: boolean;
}> = ({ config, data, loading }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!config) return null;

  return (
    <div className="bg-muted/50 rounded-lg p-4 border border-border">
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin"></div>
          Loading recommendations...
        </div>
      ) : data ? (
        <>
          <div className="flex items-center justify-between">
            {/* Left side - Anomaly Count */}
            {data.anomalyCount && (
              <div className="flex items-center gap-2 text-sm text-text">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                <span>
                  {data.anomalyCount} anomalies detected in current batch
                </span>
              </div>
            )}

            {/* Right side - AI Recommendations Button */}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-2 px-3 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-sm rounded-lg transition-colors font-medium"
            >
              {isExpanded
                ? "Hide AI Recommendations"
                : "Show AI Recommendations"}
            </button>
          </div>

          {/* Expandable Recommendations Section */}
          {isExpanded && data && (
            <div className="mt-4 bg-background-first rounded-lg p-6 shadow-sm border border-border">
              {/* Header */}
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border">
                <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                  <div className="w-3 h-3 bg-white rounded-full"></div>
                </div>
                <h3 className="text-lg font-semibold text-primary">
                  {data.title || "AI Root Cause Analysis & Recommendations"}
                </h3>
              </div>

              {/* Main Analysis Card */}
              {data.analysis && (
                <div className="mb-6">
                  <div className="flex items-start justify-between mb-4">
                    <h4 className="text-xl font-bold text-text">
                      {data.analysis.title || "Analysis"}
                    </h4>
                    {data.analysis.improvement && (
                      <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 text-sm rounded-full">
                        <span className="text-lg text-text">↗</span>
                        <span>{data.analysis.improvement}</span>
                      </div>
                    )}
                  </div>

                  {/* Issue Section */}
                  {data.analysis.issue && (
                    <div className="mb-4">
                      <h5 className="font-bold text-red-600 mb-2">Issue:</h5>
                      <p className="text-text">{data.analysis.issue}</p>
                    </div>
                  )}

                  {/* Potential Causes Section */}
                  {data.analysis.potentialCauses &&
                    data.analysis.potentialCauses.length > 0 && (
                      <div className="mb-4">
                        <h5 className="font-bold text-orange-600 mb-2">
                          Potential Causes:
                        </h5>
                        <ul className="list-disc list-inside space-y-1 text-text">
                          {data.analysis.potentialCauses.map(
                            (cause: string, index: number) => (
                              <li key={index}>{cause}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                  {/* Recommendations Section */}
                  {data.analysis.recommendations &&
                    data.analysis.recommendations.length > 0 && (
                      <div className="mb-4">
                        <h5 className="font-bold text-blue-600 mb-2">
                          Recommendations:
                        </h5>
                        <ul className="list-disc list-inside space-y-1 text-text">
                          {data.analysis.recommendations.map(
                            (recommendation: string, index: number) => (
                              <li key={index}>{recommendation}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                  {/* Follow-up Section */}
                  {data.analysis.followUp && (
                    <div>
                      <h5 className="font-bold text-text mb-2">Follow-up:</h5>
                      <p className="text-text">{data.analysis.followUp}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Additional Process Flow Section */}
              {data.processFlow && (
                <div className="pt-4 border-t border-border">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-semibold text-text">
                      {data.processFlow.title}
                    </h4>
                    {data.processFlow.riskReduction && (
                      <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 text-sm rounded-full">
                        <span className="text-lg">↗</span>
                        <span>{data.processFlow.riskReduction}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Additional Data Display */}
              {data.additionalData && (
                <div className="pt-4 border-t border-border">
                  <div className="space-y-2">
                    {Object.entries(data.additionalData).map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span className="font-medium text-muted-foreground capitalize">
                          {key.replace(/([A-Z])/g, " $1").trim()}:
                        </span>
                        <span className="text-text">{String(value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="text-sm text-muted-foreground">
          No recommendations available
        </div>
      )}
    </div>
  );
};

// Lifecycle card skeleton component
const LifecycleCardSkeleton: React.FC<{ animationDelay?: number }> = ({
  animationDelay = 0,
}) => {
  return (
    <div
      className="rounded-lg border border-border relative bg-background overflow-hidden"
      style={{
        opacity: 0,
        transform: "translateY(20px)",
        animation: `fadeInUp 800ms ease-out ${animationDelay}ms forwards`,
      }}
    >
      {/* Header Section Skeleton */}
      <div className="p-3 bg-blue-200 relative rounded-lg mb-3.2">
        <div className="flex items-center">
          <div className="w-6 h-6 bg-gray-400 rounded-full mr-3" />
          <div className="h-4 w-24 bg-gray-400 rounded" />
        </div>
        <div className="absolute top-3 right-3 w-5 h-5 bg-gray-400 rounded-full" />
      </div>

      {/* Body Section Skeleton */}
      <div className="p-4">
        {/* Main Values Vertical Stack Skeleton */}
        <div className="space-y-3 mb-3">
          <div className="flex items-end justify-between">
            <div className="text-start">
              <div className="h-3 w-16 bg-gray-300 rounded mb-1" />
              <div className="h-6 w-20 bg-gray-300 rounded" />
            </div>
            {/* Only show trend icon placeholder for percentage-like values */}
            <div className="w-6 h-6 bg-gray-300 rounded flex-shrink-0" />
          </div>
          <div className="flex items-end justify-between">
            <div className="text-start">
              <div className="h-3 w-16 bg-gray-300 rounded mb-1" />
              <div className="h-6 w-20 bg-gray-300 rounded" />
            </div>
            {/* Only show trend icon placeholder for percentage-like values */}
            <div className="w-6 h-6 bg-gray-300 rounded flex-shrink-0" />
          </div>
          <div className="flex items-end justify-between">
            <div className="text-start">
              <div className="h-3 w-16 bg-gray-300 rounded mb-1" />
              <div className="h-6 w-20 bg-gray-300 rounded" />
            </div>
            {/* Only show trend icon placeholder for percentage-like values */}
            <div className="w-6 h-6 bg-gray-300 rounded flex-shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
};

// Recommendations skeleton component
const RecommendationsSkeleton: React.FC = () => {
  return (
    <div className="bg-muted/50 rounded-lg p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin"></div>
        Loading recommendations...
      </div>
    </div>
  );
};

export const LifecycleChart: React.FC<LifecycleChartProps> = ({
  config,
  className,
  style,
}) => {
  // Debug logging to see what's being passed
  console.log("LifecycleChart config:", config);
  console.log("LifecycleChart titleIcon:", config.titleIcon);
  console.log("LifecycleChart title:", config.title);

  const [filterValues, setFilterValues] = useState<Record<string, string>>(
    () => {
      // Initialize with empty values - let user choose
      const initialValues: Record<string, string> = {};
      config.filters?.forEach((filter) => {
        initialValues[filter.label] = ""; // Start with empty values
      });
      return initialValues;
    }
  );

  // Function to get the title icon component
  const getTitleIcon = (iconName?: string) => {
    console.log("getTitleIcon called with:", iconName);
    if (!iconName) {
      console.log("No icon name provided");
      return null;
    }

    const iconMap: Record<string, React.ComponentType<any>> = {
      BarChart3: BarChart3,
      Package: Package,
      // Add more icons as needed
    };

    console.log("Available icons:", Object.keys(iconMap));
    console.log("Looking for icon:", iconName);
    const IconComponent = iconMap[iconName];
    console.log("IconComponent found:", IconComponent);

    if (IconComponent) {
      const iconElement = <IconComponent className="w-5 h-5 mr-2" />;
      console.log("Icon element created:", iconElement);
      return iconElement;
    } else {
      console.log("No icon component found for:", iconName);
      return null;
    }
  };

  const handleFilterChange = (filterLabel: string, newValue: string) => {
    console.log(`Lifecycle chart: filter changed ${filterLabel} = ${newValue}`);

    // Update local state
    setFilterValues((prev) => {
      const newValues = {
        ...prev,
        [filterLabel]: newValue,
      };
      console.log("Lifecycle chart: new filter values:", newValues);
      return newValues;
    });

    // Call the onFilterChange callback from the renderer to update queries
    if (config.onFilterChange) {
      console.log("Lifecycle chart: calling onFilterChange callback");
      config.onFilterChange(filterLabel, newValue);
    }
  };

  // Update filter values when config changes
  useEffect(() => {
    const newFilterValues: Record<string, string> = {};
    config.filters?.forEach((filter) => {
      newFilterValues[filter.label] = filter.value;
    });
    setFilterValues(newFilterValues);
  }, [config.filters]);

  // Don't set default filter values - let user choose
  // useEffect(() => {
  //   if (config.filterOptions) {
  //     console.log(
  //       "Lifecycle chart: filter options updated:",
  //       config.filterOptions
  //     );
  //     const newFilterValues: Record<string, string> = {};
  //     Object.entries(config.filterOptions).forEach(([filterLabel, options]) => {
  //       if (options.length > 0) {
  //         newFilterValues[filterLabel] = options[0].value;
  //       }
  //     });
  //     console.log(
  //       "Lifecycle chart: setting new filter values:",
  //       newFilterValues
  //     );
  //     setFilterValues(newFilterValues);
  //   }
  // }, [config.filterOptions]);

  return (
    <div className={cn("w-full overflow-visible", className)} style={style}>
      {/* Container with background */}
      <div
        className="bg-background-second rounded-xl border p-4 relative overflow-visible"
        style={{
          borderColor:
            config.lifecycleConfig?.borderColor || "hsl(var(--border))",
          borderWidth: "1px",
        }}
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            {config.title && (
              <h2 className="text-lg font-semibold text-text flex items-center">
                {(() => {
                  console.log(
                    "About to call getTitleIcon with:",
                    config.titleIcon
                  );
                  const icon = getTitleIcon(config.titleIcon);
                  console.log("Icon returned from getTitleIcon:", icon);
                  console.log("Icon type:", typeof icon);
                  console.log("Icon props:", icon?.props);
                  return icon;
                })()}
                {config.title}
              </h2>
            )}
            {config.subtitle && (
              <p className="text-sm text-text">
                {config.subtitle.replace(
                  "{{lotNumber}}",
                  filterValues["Lot Number"] || "(No Lot Selected)"
                )}
              </p>
            )}
          </div>

          {/* Filters */}
          {config.filters && config.filters.length > 0 && (
            <div className="max-w-full overflow-hidden">
              <FilterPanel
                filters={config.filters}
                filterOptions={config.filterOptions}
                filterValues={filterValues}
                onFilterChange={handleFilterChange}
                onLoadMoreFilterOptions={config.onLoadMoreFilterOptions}
                onFilterOptionsUpdate={config.onFilterOptionsUpdate}
                loading={config.filtersLoading}
                filterLoadingStates={config.filterLoadingStates}
                maxFilters={3}
              />
            </div>
          )}
        </div>

        {/* Cards */}
        <div className="flex overflow-x-auto gap-4 w-full pb-2 mb-4 scrollbar-hide hover:scrollbar-default">
          {config.cardsLoading || !config.cards || config.cards.length === 0
            ? Array.from({ length: 6 }).map((_, index: number) => (
                <div key={index} className="flex-shrink-0 w-[260px]">
                  <LifecycleCardSkeleton animationDelay={index * 100} />
                </div>
              ))
            : config.cards.map((card, index) => (
                <div key={card.id} className="flex-shrink-0 w-[260px]">
                  <LifecycleCard
                    key={`${card.id}-${filterValues["Lot Number"] || "no-lot"}-${filterValues["Customer PO"] || "no-po"}`}
                    card={card}
                    displayConfig={config.displayConfig}
                    selectedLotNumber={filterValues["Lot Number"]}
                    animationDelay={index * 100}
                    stepNumber={index + 1} // Pass step number
                  />
                </div>
              ))}
        </div>

        {/* Recommendations */}
        {config.recommendations && (
          <div className="w-full mt-6">
            {config.recommendationsLoading ? (
              <RecommendationsSkeleton />
            ) : (
              <LifecycleRecommendations
                config={config.recommendations}
                data={config.recommendationsData}
                loading={config.recommendationsLoading}
              />
            )}
          </div>
        )}
      </div>

      {/* Animation keyframes */}
      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default LifecycleChart;
