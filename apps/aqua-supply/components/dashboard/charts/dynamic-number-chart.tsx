import React, { useMemo } from "react";
import { cn } from "@/lib/utils";
import { getIconComponent, IconConfig } from "@/lib/icon-mapper";
import { FilterPanel, type FilterConfig } from "@/components/ui/filter-panel";

export interface NumberChartConfig {
  // Display configuration
  title?: string;
  subtitle?: string;
  prefix?: string;
  suffix?: string;
  unit?: string;
  decimalPlaces?: number;
  showTrend?: boolean;
  trendValue?: number;
  trendDirection?: "up" | "down" | "neutral";
  trendDescription?: string;

  // Styling configuration
  size?: "sm" | "md" | "lg" | "xl";
  alignment?: "left" | "center" | "right";
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;

  // Typography configuration
  titleFontSize?: string;
  valueFontSize?: string;
  subtitleFontSize?: string;
  fontWeight?: "normal" | "medium" | "semibold" | "bold" | "extrabold";

  // Icon configuration
  icon?: IconConfig;

  // Animation configuration
  animateOnLoad?: boolean;
  animationDuration?: number;

  // Layout configuration
  padding?: string;
  margin?: string;
  width?: string;
  height?: string;

  // Filter configuration - maximum of 3 filters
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
  // Loading flags
  filtersLoading?: boolean;
  // Individual filter loading states
  filterLoadingStates?: Record<string, boolean>;
}

export interface DynamicNumberChartProps {
  data: number;
  config: NumberChartConfig;
  className?: string;
  style?: React.CSSProperties;
  onValueClick?: (value: number) => void;
  loading?: boolean;
  // Filter-related props
  filterOptions?: Record<string, Array<{ label: string; value: string }>>;
  filterValues?: Record<string, string>; // Add this prop to receive current filter values
  onFilterChange?: (filterLabel: string, newValue: string) => void;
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
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>
  ) => void;
}

// Skeleton loader component for number chart
const NumberChartSkeleton: React.FC<{ config: NumberChartConfig }> = ({
  config,
}) => {
  const size = config.size || "md";

  const sizeClasses = {
    sm: { container: "p-3", title: "h-3", value: "h-8", subtitle: "h-2" },
    md: { container: "p-4", title: "h-4", value: "h-12", subtitle: "h-3" },
    lg: { container: "p-6", title: "h-5", value: "h-16", subtitle: "h-4" },
    xl: { container: "p-8", title: "h-6", value: "h-20", subtitle: "h-5" },
  };

  return (
    <div
      className={cn(
        "relative rounded-lg transition-all duration-200 overflow-hidden w-full h-full",
        sizeClasses[size].container,
        "bg-background"
      )}
    >
      {/* Title and Icon Row Skeleton */}
      <div className="flex items-center justify-between mb-3">
        <div
          className={cn("bg-muted rounded", sizeClasses[size].title, "w-2/3")}
        />
        <div className={cn("bg-muted rounded", "w-5 h-5")} />
      </div>

      {/* Main Value Skeleton */}
      <div
        className={cn(
          "bg-muted rounded mb-2",
          sizeClasses[size].value,
          "w-3/4"
        )}
      />

      {/* Subtitle Skeleton */}
      <div
        className={cn("bg-muted rounded", sizeClasses[size].subtitle, "w-1/2")}
      />

      {/* Trend Indicator Skeleton */}
      {config.showTrend && (
        <div className="flex items-center gap-2 mt-2">
          <div className="w-3 h-3 bg-muted rounded" />
          <div className="w-12 h-3 bg-muted rounded" />
        </div>
      )}
    </div>
  );
};

export const DynamicNumberChart: React.FC<DynamicNumberChartProps> = ({
  data,
  config,
  className,
  style,
  onValueClick,
  loading = false,
  filterOptions,
  filterValues,
  onFilterChange,
  onLoadMoreFilterOptions,
  onFilterOptionsUpdate,
}) => {
  // Debug filter props and component re-renders
  React.useEffect(() => {
    console.log("DynamicNumberChart render/update:", {
      data,
      loading,
      filters: config.filters,
      filterOptions: Object.keys(filterOptions || {}),
      filterValues,
      selectedFilterValues:
        filterValues ||
        (config.filters
          ? config.filters.reduce(
              (acc, filter) => {
                acc[filter.label] = filter.value;
                return acc;
              },
              {} as Record<string, string>
            )
          : {}),
    });
  }, [data, loading, config.filters, filterOptions, filterValues]);

  // Debug when loading state changes
  React.useEffect(() => {
    console.log("DynamicNumberChart loading state changed:", {
      loading,
      data,
      hasFilters: config.filters && config.filters.length > 0,
    });
  }, [loading, data, config.filters]);

  // Merge config with defaults - wrapped in useMemo to fix dependency issue
  const finalConfig = useMemo(
    () => ({
      size: "md",
      alignment: "left",
      color: "text-foreground",
      backgroundColor: "bg-background",
      borderColor: "border-border",
      titleFontSize: "text-sm",
      valueFontSize: "text-6xl",
      subtitleFontSize: "text-xs",
      showTrend: false,
      fontWeight: "semibold",
      animateOnLoad: true,
      animationDuration: 1000,
      padding: "1rem",
      borderRadius: 8,
      ...config,
    }),
    [config]
  );

  // Format the number based on configuration - moved before early return to fix conditional hook call
  const formattedValue = useMemo(() => {
    const {
      decimalPlaces = 0,
      prefix = "",
      suffix = "",
      unit = "",
    } = finalConfig;
    const formatted = Number(data).toFixed(decimalPlaces);
    return { value: `${prefix}${formatted}${suffix}`, unit };
  }, [data, finalConfig]);

  // Don't show skeleton for entire component - only show loading state for the number value
  // This keeps the filter panel and card structure stable while data loads

  // Size classes mapping
  const sizeClasses: Record<
    string,
    { container: string; title: string; value: string; subtitle: string }
  > = {
    sm: {
      container: "p-3",
      title: "text-xs font-medium",
      value: "text-4xl font-bold",
      subtitle: "text-xs",
    },
    md: {
      container: "p-4",
      title: "text-sm font-medium",
      value: "text-6xl font-bold",
      subtitle: "text-xs",
    },
    lg: {
      container: "p-6",
      title: "text-base font-medium",
      value: "text-8xl font-bold",
      subtitle: "text-sm",
    },
    xl: {
      container: "p-8",
      title: "text-lg font-medium",
      value: "text-9xl font-bold",
      subtitle: "text-base",
    },
  };

  // Alignment classes
  const alignmentClasses: Record<string, string> = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
  };

  // Font weight classes
  const fontWeightClasses: Record<string, string> = {
    normal: "font-normal",
    medium: "font-medium",
    semibold: "font-semibold",
    bold: "font-bold",
    extrabold: "font-extrabold",
  };

  // Trend indicator component
  const TrendIndicator = () => {
    if (!finalConfig.showTrend || finalConfig.trendValue === undefined)
      return null;

    const {
      trendDirection = "neutral",
      trendValue,
      trendDescription,
    } = finalConfig;

    const getTrendColor = () => {
      if (trendDirection === "up") return "text-green-600";
      if (trendDirection === "down") return "text-red-600";
      return "text-gray-600";
    };

    const getTrendIcon = () => {
      if (trendDirection === "up") return "↗";
      if (trendDirection === "down") return "↘";
      return "→";
    };

    return (
      <div className={cn("flex flex-col gap-1", getTrendColor())}>
        <div className="flex items-center gap-1">
          <span className="text-sm">{getTrendIcon()}</span>
          <span className="text-sm font-medium">
            {trendValue > 0 ? "+" : ""}
            {trendValue}%
          </span>
        </div>
        {trendDescription && (
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {trendDescription}
          </span>
        )}
      </div>
    );
  };

  // Animation styles
  const animationStyles = finalConfig.animateOnLoad
    ? {
        animation: `fadeInUp ${finalConfig.animationDuration}ms ease-out`,
      }
    : {};

  return (
    <>
      {config.filters && config.filters.length > 0 ? (
        // With filters - use container structure like lifecycle chart
        <div className={cn("w-full overflow-visible", className)} style={style}>
          {/* Container with background */}
          <div className="bg-background rounded-lg p-4 relative overflow-visible">
            {/* Filters positioned above the card */}
            <div className="mb-4 flex justify-end w-full">
              <div className="max-w-full overflow-hidden">
                <FilterPanel
                  filters={config.filters}
                  filterOptions={filterOptions || {}}
                  filterValues={
                    filterValues ||
                    config.filters.reduce(
                      (acc, filter) => {
                        acc[filter.label] = filter.value;
                        return acc;
                      },
                      {} as Record<string, string>
                    )
                  }
                  onFilterChange={onFilterChange || (() => {})}
                  onLoadMoreFilterOptions={onLoadMoreFilterOptions}
                  onFilterOptionsUpdate={onFilterOptionsUpdate}
                  loading={false}
                  filterLoadingStates={config.filterLoadingStates}
                  maxFilters={3}
                />
              </div>
            </div>

            {/* Number card container */}
            <div
              className={cn(
                "relative rounded-lg border transition-all duration-200 hover:shadow-md overflow-hidden w-full p-4",
                sizeClasses[finalConfig.size || "md"].container,
                alignmentClasses[finalConfig.alignment || "center"],
                fontWeightClasses[finalConfig.fontWeight || "semibold"]
              )}
              style={{
                backgroundColor: finalConfig.backgroundColor || undefined,
                borderColor: finalConfig.borderColor || undefined,
                borderRadius: `${finalConfig.borderRadius || 8}px`,
                padding: finalConfig.padding,
                margin: finalConfig.margin,
                width: finalConfig.width,
                height: finalConfig.height,
                color: finalConfig.color || undefined,
                ...animationStyles,
              }}
              onClick={() => onValueClick?.(data)}
            >
              {/* Title and Icon Row */}
              <div className="flex items-center justify-between mb-3">
                {finalConfig.title && (
                  <div
                    className={cn(
                      "text-gray-900 dark:text-gray-100",
                      !finalConfig.titleFontSize &&
                        sizeClasses[finalConfig.size || "md"].title
                    )}
                    style={{
                      fontSize: finalConfig.titleFontSize || undefined,
                    }}
                  >
                    {finalConfig.title}
                  </div>
                )}

                {/* Icon aligned with title */}
                {finalConfig.icon && finalConfig.icon.name && (
                  <div className="flex-shrink-0">
                    {(() => {
                      const IconComponent = getIconComponent(
                        finalConfig.icon.name
                      );
                      if (!IconComponent) return null;

                      return (
                        <IconComponent
                          size={finalConfig.icon.size || 20}
                          className={cn(
                            "text-gray-400 dark:text-gray-500",
                            finalConfig.icon.color &&
                              `text-[${finalConfig.icon.color}]`
                          )}
                        />
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Main Value */}
              <div
                className={cn(
                  "leading-tight text-gray-900 dark:text-gray-100 font-bold",
                  !finalConfig.valueFontSize &&
                    sizeClasses[finalConfig.size || "md"].value,
                  onValueClick && "cursor-pointer hover:opacity-80"
                )}
                style={{
                  fontSize: finalConfig.valueFontSize || undefined,
                }}
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-pulse bg-muted rounded h-16 w-32"></div>
                  </div>
                ) : (
                  <>
                    {formattedValue.value}
                    {formattedValue.unit && (
                      <span className="text-gray-600 ml-1">
                        {formattedValue.unit}
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Subtitle */}
              {finalConfig.subtitle && (
                <div
                  className={cn(
                    "mt-2 text-gray-600 dark:text-gray-400 font-normal",
                    !finalConfig.subtitleFontSize &&
                      sizeClasses[finalConfig.size || "md"].subtitle
                  )}
                  style={{
                    fontSize: finalConfig.subtitleFontSize || undefined,
                  }}
                >
                  {loading ? (
                    <div className="animate-pulse bg-muted rounded h-3 w-24"></div>
                  ) : (
                    finalConfig.subtitle
                  )}
                </div>
              )}

              {/* Trend Indicator */}
              {loading ? (
                <div className="mt-2">
                  <div className="animate-pulse bg-muted rounded h-3 w-16"></div>
                </div>
              ) : (
                <TrendIndicator />
              )}
            </div>
          </div>
        </div>
      ) : (
        // Without filters - render number card directly
        <div
          className={cn(
            "w-full h-full bg-background rounded-lg relative rounded-lg border transition-all duration-200 hover:shadow-md overflow-hidden p-4",
            sizeClasses[finalConfig.size || "md"].container,
            alignmentClasses[finalConfig.alignment || "center"],
            fontWeightClasses[finalConfig.fontWeight || "semibold"],
            className
          )}
          style={{
            backgroundColor: finalConfig.backgroundColor || undefined,
            borderColor: finalConfig.borderColor || undefined,
            borderRadius: `${finalConfig.borderRadius || 8}px`,
            padding: finalConfig.padding,
            margin: finalConfig.margin,
            width: finalConfig.width,
            height: finalConfig.height,
            color: finalConfig.color || undefined,
            ...animationStyles,
            ...style,
          }}
          onClick={() => onValueClick?.(data)}
        >
          {/* Title and Icon Row */}
          <div className="flex items-center justify-between mb-3">
            {finalConfig.title && (
              <div
                className={cn(
                  "text-gray-900 dark:text-gray-100",
                  !finalConfig.titleFontSize &&
                    sizeClasses[finalConfig.size || "md"].title
                )}
                style={{
                  fontSize: finalConfig.titleFontSize || undefined,
                }}
              >
                {finalConfig.title}
              </div>
            )}

            {/* Icon aligned with title */}
            {finalConfig.icon && finalConfig.icon.name && (
              <div className="flex-shrink-0">
                {(() => {
                  const IconComponent = getIconComponent(finalConfig.icon.name);
                  if (!IconComponent) return null;

                  return (
                    <IconComponent
                      size={finalConfig.icon.size || 20}
                      className={cn(
                        "text-gray-400 dark:text-gray-500",
                        finalConfig.icon.color &&
                          `text-[${finalConfig.icon.color}]`
                      )}
                    />
                  );
                })()}
              </div>
            )}
          </div>

          {/* Main Value */}
          <div
            className={cn(
              "leading-tight text-gray-900 dark:text-gray-100 font-bold",
              !finalConfig.valueFontSize &&
                sizeClasses[finalConfig.size || "md"].value,
              onValueClick && "cursor-pointer hover:opacity-80"
            )}
            style={{
              fontSize: finalConfig.valueFontSize || undefined,
            }}
          >
            {loading ? (
              <div className="flex items-center justify-center">
                <div className="animate-pulse bg-muted rounded h-16 w-32"></div>
              </div>
            ) : (
              <>
                {formattedValue.value}
                {formattedValue.unit && (
                  <span className="text-gray-600 ml-1">
                    {formattedValue.unit}
                  </span>
                )}
              </>
            )}
          </div>

          {/* Subtitle */}
          {finalConfig.subtitle && (
            <div
              className={cn(
                "mt-2 text-gray-600 dark:text-gray-400 font-normal",
                !finalConfig.subtitleFontSize &&
                  sizeClasses[finalConfig.size || "md"].subtitle
              )}
              style={{
                fontSize: finalConfig.subtitleFontSize || undefined,
              }}
            >
              {loading ? (
                <div className="animate-pulse bg-muted rounded h-3 w-24"></div>
              ) : (
                finalConfig.subtitle
              )}
            </div>
          )}

          {/* Trend Indicator */}
          {loading ? (
            <div className="mt-2">
              <div className="animate-pulse bg-muted rounded h-3 w-16"></div>
            </div>
          ) : (
            <TrendIndicator />
          )}
        </div>
      )}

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
    </>
  );
};

export default DynamicNumberChart;
