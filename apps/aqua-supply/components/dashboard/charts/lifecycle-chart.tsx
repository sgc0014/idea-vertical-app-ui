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
  ChevronRight,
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
}> = ({ card, displayConfig, selectedLotNumber, animationDelay }) => {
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
        return <Circle className="w-5 h-5" style={{ color: iconColor }} />;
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

    // Use smart formatting service for consistent decimal handling
    if (typeof value === "number" || typeof value === "string") {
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

      // For other values, use smart formatting based on key and context with the unit
      const formattedValue = smartFormat(value, key, unit);
      return extractValueAndUnit(formattedValue);
    }

    return { value: String(value), unit: "" };
  };

  // Get card styling from metadata
  const cardStyle = card.metadata?.cardStyle || {};
  const borderColor = cardStyle.borderColor || "hsl(var(--border))";
  const backgroundColor = cardStyle.backgroundColor || "hsl(var(--background))";

  // Extract main values for the vertical stack layout
  const mainValues = Object.entries(card.values || {})
    .filter(([key]) => {
      // Skip status values and yield values as they're handled separately
      if (displayConfig?.statusValues?.includes(key)) return false;
      // Check if the measure name (after the last dot) contains "yield", not the cube name
      const measureName = key.split(".").pop() || "";
      if (measureName.toLowerCase().includes("yield")) return false;
      return true;
    })
    .slice(0, 2); // Only take first 2 values for the vertical stack layout

  // Extract yield value - check the measure name, not the cube name
  const yieldValue = Object.entries(card.values || {}).find(([key]) => {
    const measureName = key.split(".").pop() || "";
    return measureName.toLowerCase().includes("yield");
  });

  // Debug logging for packing card
  if (card.title === "Packing & Pouches") {
    console.log("Packing card debug:", {
      cardValues: card.values,
      mainValues,
      yieldValue,
      metadata: card.metadata,
      measureLabels: card.metadata?.measureLabels,
      measureUnits: card.metadata?.measureUnits,
    });
  }

  // Get yield direction for arrow icon
  const getYieldArrow = () => {
    if (!yieldValue) return null;
    const [, value] = yieldValue;
    if (typeof value === "number") {
      if (value >= 100) {
        return <TrendingUp className="w-5 h-5 text-green-600" />;
      } else if (value < 100) {
        return <TrendingDown className="w-5 h-5 text-red-600" />;
      }
    }
    return <Minus className="w-5 h-5 text-gray-600" />;
  };

  return (
    <div
      className="rounded-lg border p-4 relative bg-background border-border"
      style={{
        borderColor,
        backgroundColor,
        opacity: 0,
        transform: "translateY(20px)",
        animation: `fadeInUp 800ms ease-out ${animationDelay}ms forwards`,
      }}
    >
      {/* Status Icon */}
      <div className="absolute top-3 right-3">{getStatusIcon()}</div>

      {/* Header */}
      <div className="mb-4 pr-8">
        <h3 className="font-semibold text-black text-sm">{card.title}</h3>
        {selectedLotNumber && (
          <div className="inline-flex items-center px-2 py-1 rounded-full bg-gray-100 text-text text-xs mt-1">
            Lot: {selectedLotNumber}
          </div>
        )}
      </div>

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

            return (
              <div key={key} className="text-start">
                <div className="text-xs text-gray-500 mb-1">{label}</div>
                <div className="text-2xl font-bold text-black">
                  {formattedValue}
                  {unit && <span className="text-gray-600 ml-1">{unit}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Yield Value - Below main values, left-aligned */}
      {yieldValue && (
        <div className="flex items-center gap-2 mb-4">
          {getYieldArrow()}
          <span className="text-sm text-black">Yield:</span>
          <span
            className={cn(
              "text-lg font-bold",
              getValueColor(yieldValue[1], yieldValue[0])
            )}
          >
            {(() => {
              const { value, unit } = formatValue(yieldValue[1], yieldValue[0]);
              return (
                <>
                  {value}
                  {unit && <span className="text-gray-600 ml-1">{unit}</span>}
                </>
              );
            })()}
          </span>
        </div>
      )}

      {/* Anomalies */}
      {card.anomalies && card.anomalies.length > 0 && (
        <div className="mb-3">
          <div className="text-xs text-orange-600 mb-1">
            Detected Anomalies:
          </div>
          {card.anomalies.map((anomaly, index) => (
            <div
              key={index}
              className="inline-block bg-red-500 text-white text-xs px-2 py-1 rounded-md"
            >
              {anomaly}
            </div>
          ))}
        </div>
      )}

      {/* Last Updated */}
      {card.metadata?.lastUpdated && (
        <div className="text-xs text-black">
          Last updated: {card.metadata.lastUpdated}
        </div>
      )}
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
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span>
                  {data.anomalyCount} anomalies detected in current batch
                </span>
              </div>
            )}

            {/* Right side - AI Recommendations Button */}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-2 px-3 py-2 bg-cyan-500 hover:bg-cyan-600 text-cyan-900 text-sm rounded-lg transition-colors font-medium"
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
      className="rounded-lg p-4 relative bg-background"
      style={{
        opacity: 0,
        transform: "translateY(20px)",
        animation: `fadeInUp 800ms ease-out ${animationDelay}ms forwards`,
      }}
    >
      {/* Status Icon Skeleton */}
      <div className="absolute top-3 right-3">
        <div className="w-5 h-5 bg-muted rounded-full" />
      </div>

      {/* Header Skeleton */}
      <div className="mb-4 pr-8">
        <div className="h-4 w-2/3 bg-muted rounded mb-2" />
        <div className="h-3 w-1/3 bg-muted rounded" />
      </div>

      {/* Main Values Vertical Stack Skeleton */}
      <div className="space-y-4 mb-4">
        <div className="text-start">
          <div className="h-3 w-16 bg-muted rounded mb-2" />
          <div className="h-8 w-20 bg-muted rounded" />
        </div>
        <div className="text-start">
          <div className="h-3 w-16 bg-muted rounded mb-2" />
          <div className="h-8 w-20 bg-muted rounded" />
        </div>
      </div>

      {/* Yield Value Skeleton */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-5 h-5 bg-muted rounded" />
        <div className="h-4 w-16 bg-muted rounded" />
        <div className="h-6 w-20 bg-muted rounded" />
      </div>

      {/* Last Updated Skeleton */}
      <div className="h-3 w-1/3 bg-muted rounded" />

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
      <div className="bg-background rounded-lg p-4 relative overflow-visible">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            {config.title && (
              <h2 className="text-lg font-semibold text-text">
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
        <div className="flex flex-wrap items-center gap-4 w-full">
          {config.cardsLoading || !config.cards || config.cards.length === 0
            ? Array.from({ length: 3 }).map((_, index: number) => (
                <div key={index} className="flex-1 min-w-[280px] max-w-[400px]">
                  <LifecycleCardSkeleton animationDelay={index * 100} />
                </div>
              ))
            : config.cards.map((card, index) => (
                <React.Fragment key={card.id}>
                  <div className="flex-1 min-w-[280px] max-w-[400px]">
                    <LifecycleCard
                      key={`${card.id}-${filterValues["Lot Number"] || "no-lot"}-${filterValues["Customer PO"] || "no-po"}`}
                      card={card}
                      displayConfig={config.displayConfig}
                      selectedLotNumber={filterValues["Lot Number"]}
                      animationDelay={index * 100}
                    />
                  </div>
                  {index < config.cards.length - 1 && (
                    <ChevronRight className="w-6 h-6 text-muted-foreground flex-shrink-0" />
                  )}
                </React.Fragment>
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
