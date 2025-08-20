import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { smartFormat } from "@/lib/value-formatting-service";

/**
 * LifecycleChart Component with Lazy Loading Filter Support
 *
 * This component now supports lazy loading for filter dropdowns using Cube.js pagination.
 *
 * To enable lazy loading, provide the following callbacks in the config:
 *
 * 1. onLoadMoreFilterOptions: Fetches more filter options with pagination
 * 2. onFilterOptionsUpdate: Updates the filter options in the parent component
 *
 * Example usage with lazy loading and search:
 *
 * ```tsx
 * const config: LifecycleChartConfig = {
 *   // ... other config
 *   onLoadMoreFilterOptions: async (filterLabel, page, limit, searchTerm) => {
 *     // Use Cube.js with limit and offset for pagination
 *     const offset = (page - 1) * limit;
 *
 *     // Build filters for search
 *     const filters = [];
 *     if (searchTerm) {
 *       filters.push({
 *         member: "GRADING_SOAKING.plant_lot_number",
 *         operator: "contains",
 *         values: [searchTerm]
 *       });
 *     }
 *
 *     const result = await executeCubeQuery({
 *       measures: ["GRADING_SOAKING.total_records"],
 *       dimensions: ["GRADING_SOAKING.plant_lot_number"],
 *       filters: filters,
 *       limit: limit,
 *       offset: offset,
 *       // ... other query params
 *     });
 *
 *     return {
 *       options: result.data.map(item => ({
 *         label: item.plant_lot_number,
 *         value: item.plant_lot_number
 *       })),
 *       hasMore: result.data.length === limit,
 *       total: result.total // if available from Cube.js
 *     };
 *   },
 *   onFilterOptionsUpdate: (filterLabel, newOptions) => {
 *     // Update your filter options state
 *     setFilterOptions(prev => ({
 *       ...prev,
 *       [filterLabel]: newOptions
 *     }));
 *   }
 * };
 * ```
 *
 * Features:
 * - Lazy loading with pagination (limit/offset)
 * - Search functionality with debouncing
 * - Scroll-based loading trigger
 * - Loading indicators and progress display
 * - Automatic duplicate removal
 * - Performance optimized with debounced search
 */
import {
  ChevronRight,
  ChevronDown,
  CheckCircle,
  Circle,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";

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
  // Filters configuration - maximum of 3 filters
  filters?: Array<{
    label: string;
    value: string;
    onChange?: (value: string) => void;
    options?: Array<{ label: string; value: string }>;
    data?: Array<{
      source: "cube" | "api" | "static";
      cubeQuery?: {
        measures: string[];
        dimensions: string[];
        filters: Array<{
          member: string;
          operator: string;
          values?: string[];
        }>;
        timeDimensions: Array<{
          dimension: string;
          dateRange?: [string, string];
          granularity?: string;
        }>;
        order?: Record<string, "asc" | "desc">;
        limit?: number;
      };
      apiEndpoint?: string;
      staticData?: Array<{ label: string; value: string }>;
    }>;
  }>;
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
      return "0";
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
        return `${getValuePrefix(value, key)}${smartFormat(value, key, unit)}`;
      }

      // For other values, use smart formatting based on key and context with the unit
      return smartFormat(value, key, unit);
    }

    return value;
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
      if (key.toLowerCase().includes("yield")) return false;
      return true;
    })
    .slice(0, 2); // Only take first 2 values for the vertical stack layout

  // Extract yield value
  const yieldValue = Object.entries(card.values || {}).find(([key]) =>
    key.toLowerCase().includes("yield")
  );

  // Get yield direction for arrow icon
  const getYieldArrow = () => {
    if (!yieldValue) return null;
    const [, value] = yieldValue;
    if (typeof value === "number") {
      if (value > 0) {
        return <TrendingUp className="w-5 h-5 text-green-600" />;
      } else if (value < 0) {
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
            const formattedValue = formatValue(value, key);

            return (
              <div key={key} className="text-start">
                <div className="text-xs text-gray-500 mb-1">{label}</div>
                <div className="text-2xl font-bold text-black">
                  {formattedValue}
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
            {formatValue(yieldValue[1], yieldValue[0])}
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

// Filter skeleton component
const FilterSkeleton: React.FC = () => {
  return (
    <div className="flex items-center gap-2">
      <div className="h-4 w-20 bg-muted rounded" />
      <div className="h-8 w-32 bg-muted rounded-lg" />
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
  const [openDropdowns, setOpenDropdowns] = useState<Record<string, boolean>>(
    {}
  );
  const [filterValues, setFilterValues] = useState<Record<string, string>>(
    () => {
      // Initialize with config values
      const initialValues: Record<string, string> = {};
      config.filters?.forEach((filter) => {
        initialValues[filter.label] = filter.value;
      });
      return initialValues;
    }
  );

  // Lazy loading state for filter options
  const [filterPagination, setFilterPagination] = useState<
    Record<
      string,
      {
        page: number;
        hasMore: boolean;
        loading: boolean;
        total?: number;
      }
    >
  >({});

  // Search state for filters
  const [filterSearchTerms, setFilterSearchTerms] = useState<
    Record<string, string>
  >({});

  // Search loading state
  const [filterSearchLoading, setFilterSearchLoading] = useState<
    Record<string, boolean>
  >({});

  const filterRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const toggleDropdown = (filterLabel: string) => {
    const isOpening = !openDropdowns[filterLabel];

    if (isOpening) {
      // Initialize pagination when opening dropdown
      initializeFilterPagination(filterLabel);
    }

    setOpenDropdowns((prev) => ({
      ...prev,
      [filterLabel]: !prev[filterLabel],
    }));
  };

  const handleFilterChange = (filterLabel: string, newValue: string) => {
    // Update local state
    setFilterValues((prev) => ({
      ...prev,
      [filterLabel]: newValue,
    }));

    // Call the onChange callback if provided
    const filter = config.filters?.find((f) => f.label === filterLabel);
    if (filter?.onChange) {
      filter.onChange(newValue);
    }

    // Call the onFilterChange callback from the renderer to update queries
    if (config.onFilterChange) {
      config.onFilterChange(filterLabel, newValue);
    }

    // Close dropdown after selection
    setOpenDropdowns((prev) => ({
      ...prev,
      [filterLabel]: false,
    }));
  };

  // Initialize pagination for a filter when dropdown opens
  const initializeFilterPagination = (filterLabel: string) => {
    if (!filterPagination[filterLabel]) {
      setFilterPagination((prev) => ({
        ...prev,
        [filterLabel]: {
          page: 1,
          hasMore: true,
          loading: false,
          total: undefined,
        },
      }));
    }
  };

  // Load more filter options for lazy loading
  const loadMoreFilterOptions = async (
    filterLabel: string,
    resetPagination: boolean = false
  ) => {
    if (!config.onLoadMoreFilterOptions) return;

    const currentPagination = filterPagination[filterLabel];
    if (!currentPagination || currentPagination.loading) return;

    if (resetPagination) {
      // Reset pagination for new search
      setFilterPagination((prev) => ({
        ...prev,
        [filterLabel]: {
          page: 1,
          hasMore: true,
          loading: false,
          total: undefined,
        },
      }));
    } else if (!currentPagination.hasMore) return;

    setFilterPagination((prev) => ({
      ...prev,
      [filterLabel]: { ...prev[filterLabel], loading: true },
    }));

    try {
      const limit = 50; // Default page size
      const searchTerm = filterSearchTerms[filterLabel] || "";
      const result = await config.onLoadMoreFilterOptions(
        filterLabel,
        resetPagination ? 1 : currentPagination.page,
        limit,
        searchTerm
      );

      setFilterPagination((prev) => ({
        ...prev,
        [filterLabel]: {
          ...prev[filterLabel],
          page: resetPagination ? 1 : currentPagination.page + 1, // Reset to page 1 for new searches
          hasMore: result.hasMore,
          loading: false,
          total: result.total,
        },
      }));

      // Update filter options with new data
      if (config.filterOptions) {
        let newOptions: Array<{ label: string; value: string }>;

        if (resetPagination) {
          // For search, replace all options with new results
          newOptions = result.options;
          console.log(`Search results for ${filterLabel}:`, result.options);
        } else {
          // For pagination, append new options to existing ones
          const currentOptions = config.filterOptions[filterLabel] || [];
          newOptions = [...currentOptions, ...result.options];
          console.log(`Pagination results for ${filterLabel}:`, result.options);
        }

        // Remove duplicates based on value
        const uniqueOptions = newOptions.filter(
          (option, index, self) =>
            index === self.findIndex((o) => o.value === option.value)
        );

        console.log(
          `Updating ${filterLabel} with ${uniqueOptions.length} options:`,
          uniqueOptions
        );

        // Clear search loading state
        setFilterSearchLoading((prev) => ({
          ...prev,
          [filterLabel]: false,
        }));

        // Call the parent component to update filter options
        if (config.onFilterOptionsUpdate) {
          config.onFilterOptionsUpdate(filterLabel, uniqueOptions);
        }
      }
    } catch (error) {
      console.error(`Failed to load more options for ${filterLabel}:`, error);
      setFilterPagination((prev) => ({
        ...prev,
        [filterLabel]: { ...prev[filterLabel], loading: false },
      }));

      // Clear search loading state on error
      setFilterSearchLoading((prev) => ({
        ...prev,
        [filterLabel]: false,
      }));
    }
  };

  // Handle scroll in filter dropdown for lazy loading
  const handleFilterDropdownScroll = (
    filterLabel: string,
    event: React.UIEvent<HTMLDivElement>
  ) => {
    const target = event.target as HTMLDivElement;
    const { scrollTop, scrollHeight, clientHeight } = target;

    // Load more when user scrolls to 80% of the dropdown
    if (scrollTop + clientHeight >= scrollHeight * 0.8) {
      loadMoreFilterOptions(filterLabel);
    }
  };

  // Debounced search handler
  const debouncedSearchRef = useRef<Record<string, NodeJS.Timeout>>({});

  const handleFilterSearch = (filterLabel: string, searchTerm: string) => {
    setFilterSearchTerms((prev) => ({
      ...prev,
      [filterLabel]: searchTerm,
    }));

    // Clear existing timeout
    if (debouncedSearchRef.current[filterLabel]) {
      clearTimeout(debouncedSearchRef.current[filterLabel]);
    }

    // If search term is empty, reset to initial options
    if (!searchTerm.trim()) {
      setFilterSearchLoading((prev) => ({
        ...prev,
        [filterLabel]: false,
      }));
      // Load initial options without search
      loadMoreFilterOptions(filterLabel, true);
      return;
    }

    // Set search loading state
    setFilterSearchLoading((prev) => ({
      ...prev,
      [filterLabel]: true,
    }));

    // Debounce search to avoid too many API calls
    debouncedSearchRef.current[filterLabel] = setTimeout(() => {
      console.log(`Searching for &quot;${searchTerm}&quot; in ${filterLabel}`);
      loadMoreFilterOptions(filterLabel, true);
    }, 300);
  };

  // Update filter values when config changes
  useEffect(() => {
    const newFilterValues: Record<string, string> = {};
    config.filters?.forEach((filter) => {
      newFilterValues[filter.label] = filter.value;
    });
    setFilterValues(newFilterValues);
  }, [config.filters]);

  // Update filter values when filter options are populated (set first option as default)
  useEffect(() => {
    if (config.filterOptions) {
      const newFilterValues: Record<string, string> = {};
      Object.entries(config.filterOptions).forEach(([filterLabel, options]) => {
        if (options.length > 0) {
          newFilterValues[filterLabel] = options[0].value;
        }
      });
      setFilterValues(newFilterValues);
    }
  }, [config.filterOptions]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      let shouldClose = true;

      Object.values(filterRefs.current).forEach((ref) => {
        if (ref && ref.contains(target)) {
          shouldClose = false;
        }
      });

      if (shouldClose) {
        setOpenDropdowns({});
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Cleanup debounced search timeouts
  useEffect(() => {
    const currentTimeouts = debouncedSearchRef.current;
    return () => {
      Object.values(currentTimeouts).forEach((timeout) => {
        if (timeout) clearTimeout(timeout);
      });
    };
  }, []);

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
                  "{lotNumber}",
                  filterValues["Lot Number"] || "Select Lot"
                )}
              </p>
            )}
          </div>

          {/* Filters */}
          {config.filters && config.filters.length > 0 && (
            <div className="flex items-center gap-4">
              {config.filtersLoading
                ? Array.from({
                    length: Math.min(3, config.filters.length),
                  }).map((_, i) => <FilterSkeleton key={i} />)
                : config.filters.slice(0, 3).map((filter, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        {filter.label}:
                      </span>
                      <div
                        className="relative overflow-visible"
                        ref={(el) => {
                          filterRefs.current[filter.label] = el;
                        }}
                      >
                        <button
                          onClick={() => toggleDropdown(filter.label)}
                          className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-lg text-sm text-text cursor-pointer hover:bg-muted/80 transition-colors min-w-[120px] justify-between"
                        >
                          <span className="truncate">
                            {filterValues[filter.label] || filter.value}
                          </span>
                          {openDropdowns[filter.label] ? (
                            <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-muted-foreground rotate-90 flex-shrink-0" />
                          )}
                        </button>

                        {/* Dropdown Menu */}
                        {openDropdowns[filter.label] && (
                          <div
                            className="fixed bg-background border border-border rounded-lg shadow-lg z-[9999] min-w-[200px] max-h-60 overflow-y-auto"
                            style={{
                              top:
                                (filterRefs.current[
                                  filter.label
                                ]?.getBoundingClientRect()?.bottom ?? 0) + 4,
                              left:
                                filterRefs.current[
                                  filter.label
                                ]?.getBoundingClientRect()?.left ?? 0,
                              transform: "translateX(-50%)",
                            }}
                            onScroll={(e) =>
                              handleFilterDropdownScroll(filter.label, e)
                            }
                          >
                            {/* Search Input */}
                            <div className="p-3 border-b border-border">
                              <input
                                type="text"
                                placeholder={`Search ${filter.label.toLowerCase()}...`}
                                value={filterSearchTerms[filter.label] || ""}
                                onChange={(e) =>
                                  handleFilterSearch(
                                    filter.label,
                                    e.target.value
                                  )
                                }
                                className="w-full px-2 py-1 text-sm border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                              />
                            </div>

                            {/* Debug: Show current filter options count */}
                            <div className="px-3 py-1 text-xs text-gray-500 border-b border-border">
                              {filterSearchLoading[filter.label] ? (
                                <div className="flex items-center gap-2">
                                  <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                  Searching...
                                </div>
                              ) : (
                                <>
                                  Showing{" "}
                                  {config.filterOptions?.[filter.label]
                                    ?.length || 0}{" "}
                                  options
                                  {filterSearchTerms[filter.label] && (
                                    <span>
                                      {" "}
                                      for &quot;
                                      {filterSearchTerms[filter.label]}&quot;
                                    </span>
                                  )}
                                </>
                              )}
                            </div>

                            {config.filterOptions?.[filter.label] &&
                            config.filterOptions[filter.label].length > 0 ? (
                              <>
                                {config.filterOptions[filter.label].map(
                                  (option, optionIndex) => (
                                    <button
                                      key={`${filter.label}-${option.value}-${filterSearchTerms[filter.label] || "default"}-${optionIndex}`}
                                      onClick={() =>
                                        handleFilterChange(
                                          filter.label,
                                          option.value
                                        )
                                      }
                                      className={`w-full text-left px-3 py-2 text-sm text-text hover:bg-muted transition-colors ${
                                        (filterValues[filter.label] ||
                                          filter.value) === option.value
                                          ? "bg-muted font-medium"
                                          : ""
                                      }`}
                                    >
                                      {option.label}
                                    </button>
                                  )
                                )}

                                {/* Loading indicator for lazy loading */}
                                {filterPagination[filter.label]?.loading && (
                                  <div className="flex items-center justify-center px-3 py-2 text-sm text-muted-foreground">
                                    <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin mr-2"></div>
                                    Loading more...
                                  </div>
                                )}

                                {/* Load more button (alternative to scroll-based loading) */}
                                {filterPagination[filter.label]?.hasMore &&
                                  !filterPagination[filter.label]?.loading && (
                                    <button
                                      onClick={() =>
                                        loadMoreFilterOptions(filter.label)
                                      }
                                      className="w-full text-left px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 transition-colors border-t border-border"
                                    >
                                      Load more options...
                                    </button>
                                  )}

                                {/* Total count display */}
                                {filterPagination[filter.label]?.total && (
                                  <div className="px-3 py-2 text-xs text-muted-foreground border-t border-border">
                                    Showing{" "}
                                    {config.filterOptions[filter.label].length}{" "}
                                    of {filterPagination[filter.label].total}{" "}
                                    options
                                  </div>
                                )}
                              </>
                            ) : (
                              <div className="px-3 py-2 text-sm text-text">
                                No options available
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
            </div>
          )}
        </div>

        {/* Cards */}
        <div className="flex flex-wrap items-center gap-4 w-full">
          {config.cardsLoading
            ? (config.cards?.length
                ? config.cards
                : Array.from({ length: 3 })
              ).map((_: any, index: number) => (
                <div key={index} className="flex-1 min-w-[280px] max-w-[400px]">
                  <LifecycleCardSkeleton animationDelay={index * 100} />
                </div>
              ))
            : config.cards.map((card, index) => (
                <React.Fragment key={card.id}>
                  <div className="flex-1 min-w-[280px] max-w-[400px]">
                    <LifecycleCard
                      key={`${card.id}-${filterValues["Lot Number"]}-${filterValues["Customer PO"]}`}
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
